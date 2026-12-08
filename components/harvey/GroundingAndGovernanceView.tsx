import React, { useState, useEffect, useMemo } from 'react';
import FileSaver from 'file-saver';
import type {
    Language,
    ResponseMode,
    MatterVault,
    VaultDocument,
    ReviewTable,
    ReviewCell,
    GroundingAndBenchReport,
    CommandCenterAuditEntry,
    PrivilegeLogEntry,
} from '../../types';
import { verifyGroundingBenchApi } from '../../services/harveyService';
import { saveMatterVault, listCommandAudits, appendCommandAudit } from '../../services/harveyDb';
import { maskSensitiveLegalIdentifiers } from '../../utils/privacyGuard';
import { downloadPrivilegeLogCsv } from '../../utils/redlineDocxExporter';
import { getCategoryDefinition, sortVaultDocuments } from '../../utils/vaultDocClassifier';

interface Props {
    lang: Language;
    responseMode?: ResponseMode;
    userId: string;
    jurisdiction: string;
    vault: MatterVault | null;
    docs: VaultDocument[];
    tables: ReviewTable[];
    onRefreshVaultData: () => Promise<void>;
}

export const GroundingAndGovernanceView: React.FC<Props> = ({
    lang,
    responseMode = 'judicial',
    userId,
    jurisdiction,
    vault,
    docs,
    tables,
    onRefreshVaultData,
}) => {
    const isFa = lang === 'fa';
    const isResearchMode = responseMode === 'academic';
    const sortedDocs = useMemo(() => sortVaultDocuments(docs, 'canonical'), [docs]);
    const [textToAudit, setTextToAudit] = useState('');
    const [benchReport, setBenchReport] = useState<GroundingAndBenchReport | null>(null);
    const [isAuditing, setIsAuditing] = useState(false);
    const [benchRunSeq, setBenchRunSeq] = useState(0);
    const [dismissedBenchSeq, setDismissedBenchSeq] = useState(0);
    const [manualFsBench, setManualFsBench] = useState(false);
    const [auditError, setAuditError] = useState<string | null>(null);

    const [auditEntries, setAuditEntries] = useState<CommandCenterAuditEntry[]>([]);
    const [auditSearch, setAuditSearch] = useState('');

    // Ethical Wall inputs
    const [restrictedInput, setRestrictedInput] = useState('');
    const [authorizedInput, setAuthorizedInput] = useState('');
    const [wallReasonInput, setWallReasonInput] = useState('');

    // Batch eDiscovery PII Redaction & Privilege Log Studio state
    const [selectedPiiDocIds, setSelectedPiiDocIds] = useState<string[]>([]);
    const [defaultPrivCategory, setDefaultPrivCategory] = useState<PrivilegeLogEntry['privilegeCategory']>('privacy_redaction');
    const [privilegeEntries, setPrivilegeEntries] = useState<PrivilegeLogEntry[]>([]);
    const [piiRunSeq, setPiiRunSeq] = useState(0);
    const [dismissedPiiSeq, setDismissedPiiSeq] = useState(0);
    const [manualFsPii, setManualFsPii] = useState(false);
    const [piiError, setPiiError] = useState<string | null>(null);

    const loadAudits = async () => {
        const items = await listCommandAudits(userId);
        setAuditEntries(items);
    };

    useEffect(() => {
        loadAudits();
    }, [userId]);

    useEffect(() => {
        if (vault) {
            setRestrictedInput((vault.ethicalWall?.restrictedPrincipals || []).join(', '));
            setAuthorizedInput((vault.ethicalWall?.authorizedReviewers || []).join(', '));
            setWallReasonInput(vault.ethicalWall?.wallReason || '');
        }
    }, [vault?.id]);

    useEffect(() => {
        setSelectedPiiDocIds(sortedDocs.map((d) => d.id));
        setPrivilegeEntries([]);
        setPiiError(null);
    }, [vault?.id, sortedDocs.length]);

    const handleRunBenchVerification = async () => {
        setIsAuditing(true);
        setManualFsBench(false);
        setBenchRunSeq((s) => s + 1);
        setAuditError(null);
        try {
            const cellsPayload: Array<{
                docId: string;
                docName: string;
                columnTitle: string;
                value: string;
                reasoning: string;
                clauseQuote: string;
                pageOrSectionRef: string;
            }> = [];
            const docNameById = new Map<string, string>(sortedDocs.map((d) => [d.id, d.name]));

            for (const tbl of tables) {
                for (const cell of Object.values(tbl.cells) as ReviewCell[]) {
                    const col = tbl.columns.find((c) => c.id === cell.columnId);
                    cellsPayload.push({
                        docId: cell.docId,
                        docName: docNameById.get(cell.docId) || 'Doc',
                        columnTitle: col?.title || cell.columnId,
                        value: cell.value,
                        reasoning: cell.reasoning,
                        clauseQuote: cell.clauseQuote,
                        pageOrSectionRef: cell.pageOrSectionRef,
                    });
                }
            }

            const report = await verifyGroundingBenchApi({
                textToAudit,
                jurisdiction,
                vaultDocs: sortedDocs.map((d) => ({ id: d.id, name: d.name, textContent: d.textContent })),
                reviewCells: cellsPayload,
            });
            setBenchReport(report);

            await appendCommandAudit({
                userId,
                vaultId: vault?.id,
                vaultTitle: vault?.title,
                actionType: 'grounding_audit_run',
                summary: isFa
                    ? `ممیزی استنادی و تطبیق نقل‌قول‌ها: ${report.citationAudit.totalCitationsDetected} استناد و ${report.totalCellsAudited} سلول بررسی شد.`
                    : `Bench & Citation Audit: ${report.citationAudit.totalCitationsDetected} citations & ${report.totalCellsAudited} extracted quotes audited.`,
                jurisdiction,
            });
            await loadAudits();
        } catch (err: any) {
            setAuditError(err?.message || 'Verification failed.');
        } finally {
            setIsAuditing(false);
        }
    };

    const handleToggleViewOnly = async () => {
        if (!vault) return;
        const nextVal = !vault.viewOnlyRestricted;
        await saveMatterVault({ ...vault, viewOnlyRestricted: nextVal, updatedAt: Date.now() });
        await appendCommandAudit({
            userId,
            vaultId: vault.id,
            vaultTitle: vault.title,
            actionType: 'view_only_toggled',
            summary: isFa
                ? `حالت محدودیت «فقط-مشاهده» برای پرونده «${vault.title}» ${nextVal ? 'فعال' : 'غیرفعال'} شد.`
                : `View-Only Restricted mode ${nextVal ? 'ENABLED' : 'DISABLED'} for Vault "${vault.title}".`,
        });
        await onRefreshVaultData();
        await loadAudits();
    };

    const handleSaveEthicalWall = async () => {
        if (!vault) return;
        const splitList = (s: string) =>
            s
                .split(/[,،\n]/)
                .map((x) => x.trim())
                .filter(Boolean);
        await saveMatterVault({
            ...vault,
            ethicalWall: {
                enabled: true,
                restrictedPrincipals: splitList(restrictedInput),
                authorizedReviewers: splitList(authorizedInput),
                wallReason: wallReasonInput.trim() || (isFa ? 'پیشگیری از تعارض منافع موکلین' : 'Client Conflict Prevention Wall'),
                updatedAt: Date.now(),
            },
            updatedAt: Date.now(),
        });
        await appendCommandAudit({
            userId,
            vaultId: vault.id,
            vaultTitle: vault.title,
            actionType: 'ethical_wall_updated',
            summary: isFa
                ? `سیاست دیوار اخلاقی برای پرونده «${vault.title}» به‌روزرسانی شد.`
                : `Updated Ethical Wall conflict isolation rules for Vault "${vault.title}".`,
        });
        await onRefreshVaultData();
        await loadAudits();
    };

    const handleExportAuditCsv = () => {
        const header = 'Timestamp,Action,Vault,Jurisdiction,Summary\n';
        const rows = auditEntries
            .map((e) =>
                [
                    new Date(e.timestamp).toISOString(),
                    e.actionType,
                    e.vaultTitle || '-',
                    e.jurisdiction || '-',
                    e.summary,
                ]
                    .map((v) => `"${String(v).replace(/"/g, '""')}"`)
                    .join(',')
            )
            .join('\n');
        const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
        FileSaver.saveAs(blob, `KheradYar_CommandCenter_Audit.csv`);
    };

    const handleTogglePiiDoc = (docId: string) => {
        setSelectedPiiDocIds((prev) =>
            prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
        );
    };

    const getPrivilegeLegalBasis = (cat: PrivilegeLogEntry['privilegeCategory']): string => {
        if (isFa) {
            switch (cat) {
                case 'attorney_client':
                    return isResearchMode
                        ? 'حریم خصوصی شرکت‌کنندگان، مصاحبه‌شوندگان و داده‌های میدانی پژوهش'
                        : 'محرمانگی ارتباط وکیل و موکل و مصونیت اسرار حرفه‌ای وکالت';
                case 'work_product':
                    return isResearchMode
                        ? 'یادداشت‌های پژوهشی منتشرنشده و یافته‌های محرمانه تیم تحقیق'
                        : 'حاصل کار پژوهشی و استدلالی وکیل جهت دفاع در دادرسی';
                case 'trade_secret':
                    return isResearchMode
                        ? 'حفظ مالکیت فکری پیش‌نویس مقاله، کتاب و طرح تحقیق پیش از انتشار'
                        : 'اسرار تجاری، قراردادها و اطلاعات حساس مالی شرکت';
                default:
                    return 'حفاظت از داده‌های هویتی و بانکی اشخاص (کد ملی، شبا، تلفن، شماره کلاسه)';
            }
        }
        switch (cat) {
            case 'attorney_client':
                return isResearchMode ? 'Research Participant & Field Data Confidentiality' : 'Attorney-Client Privileged Communication';
            case 'work_product':
                return isResearchMode ? 'Unpublished Academic Work Product' : 'Attorney Work Product Prepared in Anticipation of Litigation';
            case 'trade_secret':
                return isResearchMode ? 'Pre-Publication Manuscript IP Protection' : 'Confidential Commercial & Trade Secret Protection';
            default:
                return 'Statutory Privacy & PII Identifier Redaction (National ID / IBAN / Contact)';
        }
    };

    const handleRunBatchPiiRedaction = async () => {
        setPiiError(null);
        const targets = docs.filter((d) => selectedPiiDocIds.includes(d.id));
        if (targets.length === 0) {
            setPiiError(
                isFa
                    ? 'حداقل یک سند را از خزانه برای پالایش داده‌های محرمانه انتخاب کنید.'
                    : 'Please select at least one Vault document to redact.'
            );
            return;
        }

        const nextEntries: PrivilegeLogEntry[] = targets.map((doc) => {
            const res = maskSensitiveLegalIdentifiers(doc.textContent || '');
            const uniqueKinds = Array.from(new Set(res.replacements.map((r) => r.kind)));
            return {
                id: doc.id,
                docName: doc.name,
                privilegeCategory: defaultPrivCategory,
                redactionCount: res.maskedCount,
                redactedTypes: uniqueKinds,
                legalBasis: getPrivilegeLegalBasis(defaultPrivCategory),
                maskedPreview: res.maskedText.slice(0, 260),
                maskedFullText: res.maskedText,
            };
        });

        setPrivilegeEntries(nextEntries);
        setManualFsPii(false);
        setPiiRunSeq((s) => s + 1);
        const totalRedactions = nextEntries.reduce((sum, e) => sum + e.redactionCount, 0);
        await appendCommandAudit({
            userId,
            vaultId: vault?.id,
            vaultTitle: vault?.title,
            actionType: 'pii_redacted',
            summary: isFa
                ? `پالایش گروهی داده‌های محرمانه و تولید جدول اسناد محرمانه روی ${nextEntries.length} سند (${totalRedactions} شناسه حساس پنهان شد).`
                : `Batch PII redaction across ${nextEntries.length} documents (${totalRedactions} identifiers masked).`,
            jurisdiction,
        });
        await loadAudits();
    };

    const handleUpdatePrivilegeCategory = (
        entryId: string,
        nextCategory: PrivilegeLogEntry['privilegeCategory']
    ) => {
        setPrivilegeEntries((prev) =>
            prev.map((e) =>
                e.id === entryId
                    ? {
                          ...e,
                          privilegeCategory: nextCategory,
                          legalBasis: getPrivilegeLegalBasis(nextCategory),
                      }
                    : e
            )
        );
    };

    const handleDownloadRedactedDocTxt = async (entry: PrivilegeLogEntry) => {
        if (vault?.viewOnlyRestricted) {
            await appendCommandAudit({
                userId,
                vaultId: vault.id,
                vaultTitle: vault.title,
                actionType: 'blocked_by_governance',
                summary: isFa
                    ? `خروجی متن پالایش‌شده «${entry.docName}» به دلیل حالت «فقط-مشاهده» مسدود شد.`
                    : `Blocked redacted text download for "${entry.docName}" due to View-Only Restriction.`,
            });
            setPiiError(
                isFa
                    ? 'خروجی فایل در این پرونده به دلیل فعال بودن «حالت محدودیت فقط-مشاهده» مسدود است.'
                    : 'Exports are disabled on this Matter due to View-Only Restriction.'
            );
            await loadAudits();
            return;
        }
        const blob = new Blob([entry.maskedFullText], { type: 'text/plain;charset=utf-8' });
        const cleanName = entry.docName.replace(/\.[^.]+$/, '');
        FileSaver.saveAs(blob, `${cleanName}_REDACTED.txt`);
    };

    const handleExportPrivilegeCsv = async () => {
        if (privilegeEntries.length === 0) return;
        if (vault?.viewOnlyRestricted) {
            await appendCommandAudit({
                userId,
                vaultId: vault.id,
                vaultTitle: vault.title,
                actionType: 'blocked_by_governance',
                summary: isFa
                    ? 'خروجی جدول اسناد محرمانه به دلیل حالت «فقط-مشاهده» مسدود شد.'
                    : 'Blocked Privilege Log CSV export due to View-Only Restriction.',
            });
            setPiiError(
                isResearchMode
                    ? isFa
                        ? 'خروجی فایل در این پروژه پژوهشی به دلیل فعال بودن «حالت محدودیت فقط-مشاهده» مسدود است.'
                        : 'Exports are disabled on this Research Project due to View-Only Restriction.'
                    : isFa
                    ? 'خروجی فایل در این پرونده به دلیل فعال بودن «حالت محدودیت فقط-مشاهده» مسدود است.'
                    : 'Exports are disabled on this Matter due to View-Only Restriction.'
            );
            await loadAudits();
            return;
        }
        downloadPrivilegeLogCsv(privilegeEntries, vault?.title || 'Matter');
    };

    const filteredAudits = auditEntries.filter((e) => {
        if (!auditSearch.trim()) return true;
        const q = auditSearch.toLowerCase();
        return (
            e.summary.toLowerCase().includes(q) ||
            e.actionType.toLowerCase().includes(q) ||
            (e.vaultTitle || '').toLowerCase().includes(q)
        );
    });

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-0 overflow-y-auto">
            {/* Left: Grounding & Shepard-Style Citation Audit + Quote Verification Bench */}
            <div className="lg:col-span-6 space-y-4">
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-3">
                    <div>
                        <h3 className="text-sm font-bold text-slate-100">
                            {isResearchMode
                                ? (isFa ? 'مرکز اعتبارسنجی پاورقی، اصالت منابع و مقابله با توهم استنادی' : 'Citation Integrity & Anti-Hallucination Bench')
                                : (isFa ? 'مرکز راستی‌آزمایی استنادات و ارزیابی عدم توهم' : 'Authority Grounding & Quote Verification Bench')}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-1">
                            {isResearchMode
                                ? (isFa
                                    ? 'ممیزی اعتبار نصوص قانونی و منابع علمی استنادشده در پژوهش (نسخ/اصلاح) و انطباق دقیق نقل‌قول‌های ماتریس ادبیات تحقیق با متن مبدأ.'
                                    : 'Verifies statutory currency of scholarly citations and audits exact verbatim matches across Literature Matrix quotes.')
                                : (isFa
                                    ? 'بررسی اعتبار فعلی قوانین و آرای وحدت رویه (معتبر / اصلاح‌شده / منسوخ) به همراه تطبیق واقعی تک‌تک نقل‌قول‌های جدول مرور با متن اسناد مبدأ.'
                                    : 'Audits statutory/ruling currency (in-force vs amended/repealed) and measures real verbatim substring matches across all extracted Review Table quotes.')}
                        </p>
                    </div>

                    <textarea
                        rows={4}
                        dir="auto"
                        value={textToAudit}
                        onChange={(e) => setTextToAudit(e.target.value)}
                        placeholder={
                            isResearchMode
                                ? (isFa
                                    ? 'متن مقاله، فصل رساله یا پاورقی‌ها برای بررسی اصالت استناد (اختیاری — همراه با نقل‌قول‌های مخزن بررسی می‌شود)...'
                                    : 'Optional manuscript draft/footnotes to verify citations (also audits Literature Matrix quotes)...')
                                : (isFa
                                    ? 'متن لایحه یا یادداشت حقوقی دلخواه برای ممیزی استنادات (اختیاری — همراه با تمام سلول‌های جدول مرور بررسی می‌شود)...'
                                    : 'Optional draft brief/memo to cross-verify citations (also audits all Review Table extracted cells)...')
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                    />

                    <button
                        type="button"
                        disabled={isAuditing}
                        onClick={handleRunBenchVerification}
                        className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                        {isAuditing
                            ? isFa
                                ? 'در حال ممیزی استنادات و تطبیق منابع...'
                                : 'Running Citation & Source-Quote Audit...'
                            : isResearchMode
                            ? (isFa ? 'اجرای ممیزی اصالت استنادات و پاورقی‌های پژوهش' : 'Run Citation & Anti-Hallucination Audit')
                            : (isFa ? 'اجرای ممیزی اعتبار استنادات و انطباق نقل‌قول‌ها' : 'Run Grounding & Bench Verification')}
                    </button>

                    {auditError && (
                        <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
                            {auditError}
                        </div>
                    )}

                    {benchReport && (
                        <div className="space-y-3 pt-2 border-t border-slate-800">
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={() => setManualFsBench(true)}
                                    className="px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-bold text-amber-300 cursor-pointer"
                                >
                                    {isFa ? 'نمایش تمام‌صفحه' : 'Full Screen'}
                                </button>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
                                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                                    <div className="text-[10px] text-slate-400">{isFa ? 'استناد شناسایی‌شده' : 'Citations Detected'}</div>
                                    <div className="text-base font-black text-slate-100">{benchReport.citationAudit.totalCitationsDetected}</div>
                                </div>
                                <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/30">
                                    <div className="text-[10px] text-emerald-400">{isFa ? 'معتبر و لازم‌الاجرا' : 'Verified In-Force'}</div>
                                    <div className="text-base font-black text-emerald-300">{benchReport.citationAudit.verifiedCount}</div>
                                </div>
                                <div className="p-2.5 rounded-lg bg-slate-950 border border-rose-500/30">
                                    <div className="text-[10px] text-rose-400">{isFa ? 'هشدار اصلاح/نسخ' : 'Amended/Repealed'}</div>
                                    <div className="text-base font-black text-rose-300">{benchReport.citationAudit.warningCount}</div>
                                </div>
                                <div className="p-2.5 rounded-lg bg-slate-950 border border-amber-500/30">
                                    <div className="text-[10px] text-amber-300">{isFa ? 'نقل‌قول منطبق‌شده' : 'Quotes Matched'}</div>
                                    <div className="text-base font-black text-amber-200">
                                        {benchReport.quotesVerifiedExact + benchReport.quotesVerifiedNormalized}/{benchReport.totalCellsAudited}
                                    </div>
                                </div>
                            </div>

                            {benchReport.citationAudit.items.length > 0 && (
                                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                    {benchReport.citationAudit.items.map((item, i) => (
                                        <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] space-y-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-slate-100">{item.rawCitation}</span>
                                                <span
                                                    className={
                                                        item.verdict === 'verified_in_force'
                                                            ? 'text-emerald-400 font-bold'
                                                            : item.verdict === 'warning_amended_or_repealed'
                                                            ? 'text-rose-400 font-bold'
                                                            : 'text-amber-300'
                                                    }
                                                >
                                                    {item.verdict}
                                                </span>
                                            </div>
                                            <div className="text-slate-400">{isFa ? item.noteFa : item.noteEn}</div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {benchReport.cellChecks.length > 0 && (
                                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                    <div className="text-[11px] font-bold text-slate-300">
                                        {isFa ? 'نتیجه ممیزی نقل‌قول‌های ماتریس مرور:' : 'Review Table Source-Quote Checks:'}
                                    </div>
                                    {benchReport.cellChecks.map((cc, idx) => (
                                        <div key={idx} className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="font-semibold text-slate-200 truncate">
                                                    {cc.docName} · {cc.columnTitle} ({cc.pageOrSectionRef})
                                                </div>
                                                <div className="text-slate-400 truncate">«{cc.quotedText}»</div>
                                            </div>
                                            <span
                                                className={`flex-shrink-0 font-bold ${
                                                    cc.matchedExactInSource || cc.matchedNormalizedInSource ? 'text-emerald-400' : 'text-amber-300'
                                                }`}
                                            >
                                                {cc.matchedExactInSource
                                                    ? 'EXACT'
                                                    : cc.matchedNormalizedInSource
                                                    ? 'MATCHED'
                                                    : 'CHECK'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Batch eDiscovery PII Auto-Redactor & Privilege Log Studio */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="text-sm font-bold text-slate-100">
                                {isResearchMode
                                    ? (isFa ? 'پالایش داده‌های مصاحبه‌شوندگان و اصالت اخلاق پژوهش' : 'Research Data Anonymizer & IRB Ethics Log')
                                    : (isFa ? 'پالایش گروهی داده‌های محرمانه و جدول اسناد محرمانه' : 'Batch eDiscovery PII Redactor & Privilege Log Studio')}
                            </h3>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                {isResearchMode
                                    ? (isFa
                                        ? 'ناشناس‌سازی خودکار کد ملی، شماره تماس، شبا و مشخصات اصحاب دعوا یا مصاحبه‌شوندگان پیش از انتشار مقاله و تولید سیاهه اخلاق پژوهش.'
                                        : 'Auto-anonymizes personal IDs, contact details, and case identifiers from field research corpora prior to academic publication.')
                                    : (isFa
                                        ? 'پالایش خودکار کد ملی، شماره شبا، کارت بانکی، ایمیل، تلفن و کلاسه پرونده پیش از تبادل اسناد + صدور جدول محرمانگی دادرسی.'
                                        : 'Auto-redacts National IDs, IBANs, bank cards, emails, phone numbers, and docket IDs locally and generates a Privilege Log CSV.')}
                            </p>
                        </div>
                        {privilegeEntries.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setManualFsPii(true)}
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold text-[11px] cursor-pointer"
                                >
                                    {isFa ? 'نمایش تمام‌صفحه' : 'Full Screen'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleExportPrivilegeCsv}
                                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer"
                                >
                                    {isResearchMode
                                        ? (isFa ? 'خروجی سیاهه اخلاق پژوهش (.csv)' : 'Export Research Ethics Log (.csv)')
                                        : (isFa ? 'خروجی جدول اسناد محرمانه' : 'Export Privilege Log (.csv)')}
                                </button>
                            </div>
                        )}
                    </div>

                    {docs.length === 0 ? (
                        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                            {isResearchMode
                                ? (isFa ? 'ابتدا در زبانه ۱ منابع علمی را به خزانه اضافه کنید.' : 'Ingest sources in Tab 1 to run anonymization.')
                                : (isFa ? 'ابتدا در تب ۱ اسناد پرونده را به خزانه اضافه کنید.' : 'Ingest documents in Tab 1 to run batch PII redaction.')}
                        </div>
                    ) : (
                        <>
                            <div className="space-y-1.5 max-h-36 overflow-y-auto p-2 rounded-lg bg-slate-950 border border-slate-800">
                                {sortedDocs.map((d) => {
                                    const cat = getCategoryDefinition(d.documentCategory);
                                    return (
                                        <label key={d.id} className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer py-0.5">
                                            <input
                                                type="checkbox"
                                                checked={selectedPiiDocIds.includes(d.id)}
                                                onChange={() => handleTogglePiiDoc(d.id)}
                                                className="accent-amber-500"
                                            />
                                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold flex-shrink-0 ${cat.badgeClass}`}>
                                                {isFa ? cat.labelFa : cat.labelEn}
                                            </span>
                                            <span className="truncate flex-1">{d.name}</span>
                                            <span className="text-[10px] text-slate-500 tabular-nums">{d.pageCount}p</span>
                                        </label>
                                    );
                                })}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <select
                                    value={defaultPrivCategory}
                                    onChange={(e) =>
                                        setDefaultPrivCategory(e.target.value as PrivilegeLogEntry['privilegeCategory'])
                                    }
                                    className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none"
                                >
                                    <option value="privacy_redaction">{isFa ? 'محرمانگی داده‌های هویتی و بانکی' : 'Privacy & PII Identifier Redaction'}</option>
                                    <option value="attorney_client">
                                        {isResearchMode ? (isFa ? 'حریم خصوصی مصاحبه‌شوندگان' : 'Participant Confidentiality') : (isFa ? 'مصونیت ارتباط وکیل و موکل' : 'Attorney-Client Privilege')}
                                    </option>
                                    <option value="work_product">
                                        {isResearchMode ? (isFa ? 'یادداشت‌های پژوهشی منتشرنشده' : 'Unpublished Research Notes') : (isFa ? 'حاصل کار پژوهشی وکیل' : 'Attorney Work Product')}
                                    </option>
                                    <option value="trade_secret">
                                        {isResearchMode ? (isFa ? 'مالکیت فکری دست‌نوشته علمی' : 'Manuscript Intellectual Property') : (isFa ? 'اسرار تجاری و مالی شرکت' : 'Commercial Trade Secret')}
                                    </option>
                                </select>

                                <button
                                    type="button"
                                    onClick={handleRunBatchPiiRedaction}
                                    className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                                >
                                    {isResearchMode
                                        ? (isFa ? 'ناشناس‌سازی منابع و ثبت اخلاق پژوهش' : 'Anonymize & Build Ethics Log')
                                        : (isFa ? 'پالایش گروهی و ساخت جدول محرمانگی' : 'Redact & Build Privilege Log')}
                                </button>
                            </div>
                        </>
                    )}

                    {piiError && (
                        <div className="p-2 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
                            {piiError}
                        </div>
                    )}

                    {privilegeEntries.length > 0 && (
                        <div className="space-y-2 max-h-60 overflow-y-auto pt-1">
                            {privilegeEntries.map((entry) => (
                                <div
                                    key={entry.id}
                                    className={`p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-2 text-[11px] ${
                                        vault?.viewOnlyRestricted ? 'select-none' : ''
                                    }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-bold text-slate-100 truncate max-w-[200px]">{entry.docName}</span>
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold tabular-nums">
                                                {entry.redactionCount} {isFa ? 'مورد پالایش‌شده' : 'redacted'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleDownloadRedactedDocTxt(entry)}
                                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold cursor-pointer"
                                            >
                                                {isFa ? 'دانلود متن پالایش‌شده (.txt)' : 'Download Redacted (.txt)'}
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <select
                                            value={entry.privilegeCategory}
                                            onChange={(e) =>
                                                handleUpdatePrivilegeCategory(
                                                    entry.id,
                                                    e.target.value as PrivilegeLogEntry['privilegeCategory']
                                                )
                                            }
                                            className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-200"
                                        >
                                            <option value="privacy_redaction">{isFa ? 'پالایش هویتی (PII)' : 'Privacy / PII'}</option>
                                            <option value="attorney_client">
                                                {isResearchMode ? (isFa ? 'مصاحبه‌شوندگان' : 'Participants') : (isFa ? 'وکیل و موکل' : 'Attorney-Client')}
                                            </option>
                                            <option value="work_product">
                                                {isResearchMode ? (isFa ? 'یافته پژوهشی' : 'Research Notes') : (isFa ? 'محصول کار وکیل' : 'Work Product')}
                                            </option>
                                            <option value="trade_secret">
                                                {isResearchMode ? (isFa ? 'مالکیت فکری' : 'Academic IP') : (isFa ? 'اسرار تجاری' : 'Trade Secret')}
                                            </option>
                                        </select>
                                        <span className="text-slate-400">
                                            {entry.redactedTypes.length > 0 ? entry.redactedTypes.join(', ') : (isFa ? 'بدون شناسه حساس' : 'No PII matched')}
                                        </span>
                                    </div>
                                    {entry.maskedPreview && (
                                        <div className="p-2 rounded bg-slate-900/70 text-slate-400 truncate">
                                            {entry.maskedPreview}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Right: Ethical Wall, View-Only Governance & Command Center Audit Log */}
            <div className="lg:col-span-6 space-y-4">
                {vault && (
                    <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                            <div>
                                <h3 className="text-sm font-bold text-slate-100">
                                    {isResearchMode
                                        ? (isFa ? 'حفاظت مالکیت فکری و دسترسی پروژه پژوهشی' : 'Research IP Protection & Access Governance')
                                        : (isFa ? 'دیوار اخلاقی و حاکمیت دسترسی پرونده' : 'Ethical Wall & View-Only Matter Governance')}
                                </h3>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                    {vault.title} · {vault.matterCode}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleToggleViewOnly}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                                    vault.viewOnlyRestricted
                                        ? 'bg-rose-600/20 border-rose-500 text-rose-200'
                                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-400'
                                }`}
                            >
                                {vault.viewOnlyRestricted
                                    ? isFa
                                        ? 'فقط-مشاهده فعال (خروجی/کپی قفل است)'
                                        : 'View-Only Restricted: ON'
                                    : isFa
                                    ? 'فعال‌سازی محدودیت فقط-مشاهده'
                                    : 'Enable View-Only Mode'}
                            </button>
                        </div>

                        <div className="space-y-2 text-xs">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    {isResearchMode
                                        ? (isFa ? 'افراد یا ناشران فاقد مجوز دسترسی به پیش‌نویس:' : 'Restricted / Unauthorized Parties:')
                                        : (isFa ? 'اشخاص یا طرف‌های متعارض مسدودشده:' : 'Conflicted / Walled-Off Principals:')}
                                </label>
                                <input
                                    type="text"
                                    dir="auto"
                                    value={restrictedInput}
                                    onChange={(e) => setRestrictedInput(e.target.value)}
                                    placeholder={isResearchMode
                                        ? (isFa ? 'مثلاً: داور ناشناس، دسترسی عمومی پیش از دفاع' : 'e.g. Uninvited Reviewers')
                                        : (isFa ? 'مثلاً: شرکت رقیب، وکیل طرف مقابل' : 'e.g. Opposing Counsel, Conflicted Group')}
                                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    {isResearchMode
                                        ? (isFa ? 'پژوهشگران و اساتید راهنمای مجاز:' : 'Authorized Scholars & Supervisors:')
                                        : (isFa ? 'وکلا / اعضای مجاز به دسترسی:' : 'Authorized Reviewers:')}
                                </label>
                                <input
                                    type="text"
                                    dir="auto"
                                    value={authorizedInput}
                                    onChange={(e) => setAuthorizedInput(e.target.value)}
                                    placeholder={isResearchMode
                                        ? (isFa ? 'نام استاد راهنما یا ایمیل اعضای تیم پژوهش' : 'Authorized researchers / emails')
                                        : (isFa ? 'نام وکیل ارشد یا ایمیل اعضای تیم مجاز' : 'Authorized counsel emails / names')}
                                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    {isResearchMode
                                        ? (isFa ? 'مبنا یا علت حفاظت از پژوهش:' : 'Research IP Governance Rationale:')
                                        : (isFa ? 'مستند یا علت ایجاد دیوار اخلاقی:' : 'Ethical Wall Reason / Mandate:')}
                                </label>
                                <input
                                    type="text"
                                    dir="auto"
                                    value={wallReasonInput}
                                    onChange={(e) => setWallReasonInput(e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleSaveEthicalWall}
                                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                            >
                                {isResearchMode
                                    ? (isFa ? 'ذخیره و اعمال حفاظت پژوهش' : 'Apply Research Governance Policy')
                                    : (isFa ? 'ذخیره و اعمال دیوار اخلاقی' : 'Apply Ethical Wall Policy')}
                            </button>
                        </div>
                    </div>
                )}

                {/* Command Center Audit Log */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-100">
                            {isFa ? 'گزارش ممیزی مرکز فرماندهی' : 'Command Center Audit Trail'}
                        </h3>
                        <button
                            type="button"
                            onClick={handleExportAuditCsv}
                            className="px-2.5 py-1 rounded-md border border-slate-700 bg-slate-950 hover:bg-slate-800 text-[11px] text-slate-200 cursor-pointer"
                        >
                            {isFa ? 'خروجی CSV ممیزی' : 'Export Audit CSV'}
                        </button>
                    </div>

                    <input
                        type="text"
                        dir="auto"
                        value={auditSearch}
                        onChange={(e) => setAuditSearch(e.target.value)}
                        placeholder={isFa ? 'جستجو در رویدادهای ممیزی...' : 'Filter audit events...'}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none focus:border-amber-400 select-text caret-amber-400"
                    />

                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-slate-950">
                        {filteredAudits.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-500">
                                {isFa ? 'هنوز رویدادی ثبت نشده است.' : 'No audit events recorded yet.'}
                            </div>
                        ) : (
                            filteredAudits.slice(0, 60).map((entry) => (
                                <div key={entry.id} className="p-2.5 text-[11px] space-y-0.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold text-amber-300">{entry.actionType}</span>
                                        <span className="text-slate-500 tabular-nums">
                                            {new Date(entry.timestamp).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="text-slate-200">{entry.summary}</div>
                                    {entry.vaultTitle && (
                                        <div className="text-[10px] text-slate-500">
                                            {entry.vaultTitle} · {entry.jurisdiction || '-'}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Full-Screen Citation & Source-Quote Audit Overlay */}
            {((isAuditing || Boolean(benchReport)) &&
                (manualFsBench || (benchRunSeq > 0 && dismissedBenchSeq !== benchRunSeq))) && (
                <div
                    className="fixed inset-0 z-[95] flex flex-col bg-slate-950 text-slate-100 animate-fadeIn"
                    dir={isFa ? 'rtl' : 'ltr'}
                >
                    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-md">
                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedBenchSeq(benchRunSeq);
                                    setManualFsBench(false);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                            >
                                {isFa ? 'بازگشت به نمای عادی' : 'Return to Normal View'}
                            </button>
                            <span className="text-sm font-bold text-amber-300">
                                {isResearchMode ? (isFa ? 'گزارش ممیزی اصالت منابع و پاورقی‌های پژوهش' : 'Citation Integrity Report') : (isFa ? 'گزارش راستی‌آزمایی استنادات و نقل‌قول‌ها' : 'Authority Grounding Report')}
                            </span>
                        </div>
                    </header>
                    <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6">
                        <div className="max-w-5xl mx-auto space-y-4">
                            {isAuditing || !benchReport ? (
                                <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
                                    <span className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></span>
                                    <p className="text-sm font-bold text-emerald-400">
                                        {isFa ? 'در حال ممیزی استنادات و تطبیق منابع...' : 'Running Citation & Source-Quote Audit...'}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
                                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                                            <div className="text-xs text-slate-400">{isFa ? 'استناد شناسایی‌شده' : 'Citations Detected'}</div>
                                            <div className="text-lg font-black text-slate-100">{benchReport.citationAudit.totalCitationsDetected}</div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/30">
                                            <div className="text-xs text-emerald-400">{isFa ? 'معتبر و لازم‌الاجرا' : 'Verified In-Force'}</div>
                                            <div className="text-lg font-black text-emerald-300">{benchReport.citationAudit.verifiedCount}</div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-slate-900 border border-rose-500/30">
                                            <div className="text-xs text-rose-400">{isFa ? 'هشدار اصلاح/نسخ' : 'Amended/Repealed'}</div>
                                            <div className="text-lg font-black text-rose-300">{benchReport.citationAudit.warningCount}</div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-slate-900 border border-amber-500/30">
                                            <div className="text-xs text-amber-300">{isFa ? 'نقل‌قول منطبق‌شده' : 'Quotes Matched'}</div>
                                            <div className="text-lg font-black text-amber-200">{benchReport.quotesVerifiedExact + benchReport.quotesVerifiedNormalized}/{benchReport.totalCellsAudited}</div>
                                        </div>
                                    </div>
                                    {benchReport.citationAudit.items.map((item, i) => (
                                        <div key={i} className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-slate-100">{item.rawCitation}</span>
                                                <span className={item.verdict === 'verified_in_force' ? 'text-emerald-400 font-bold' : item.verdict === 'warning_amended_or_repealed' ? 'text-rose-400 font-bold' : 'text-amber-300'}>{item.verdict}</span>
                                            </div>
                                            <div className="text-slate-300 leading-relaxed">{isFa ? item.noteFa : item.noteEn}</div>
                                        </div>
                                    ))}
                                    {benchReport.cellChecks.map((cc, idx) => (
                                        <div key={idx} className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs flex items-center justify-between gap-3">
                                            <div className="min-w-0 space-y-1">
                                                <div className="font-bold text-slate-200">{cc.docName} · {cc.columnTitle} ({cc.pageOrSectionRef})</div>
                                                <div className="text-slate-400">«{cc.quotedText}»</div>
                                            </div>
                                            <span className={`font-bold shrink-0 ${cc.matchedExactInSource || cc.matchedNormalizedInSource ? 'text-emerald-400' : 'text-amber-300'}`}>
                                                {cc.matchedExactInSource ? 'EXACT' : cc.matchedNormalizedInSource ? 'MATCHED' : 'CHECK'}
                                            </span>
                                        </div>
                                    ))}
                                </>
                            )}
                        </div>
                    </main>
                </div>
            )}

            {/* Full-Screen Privacy Redaction & Ethics/Privilege Log Overlay */}
            {(privilegeEntries.length > 0 &&
                (manualFsPii || (piiRunSeq > 0 && dismissedPiiSeq !== piiRunSeq))) && (
                <div
                    className="fixed inset-0 z-[95] flex flex-col bg-slate-950 text-slate-100 animate-fadeIn"
                    dir={isFa ? 'rtl' : 'ltr'}
                >
                    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-md">
                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedPiiSeq(piiRunSeq);
                                    setManualFsPii(false);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                            >
                                {isFa ? 'بازگشت به نمای عادی' : 'Return to Normal View'}
                            </button>
                            <span className="text-sm font-bold text-amber-300">
                                {isResearchMode ? (isFa ? 'گزارش ناشناس‌سازی و اخلاق پژوهش' : 'Research Anonymizer & Ethics Log') : (isFa ? 'گزارش پالایش داده‌های محرمانه' : 'PII Redaction & Privilege Log')}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleExportPrivilegeCsv}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer"
                        >
                            {isResearchMode ? (isFa ? 'خروجی سیاهه اخلاق پژوهش (.csv)' : 'Export Ethics Log (.csv)') : (isFa ? 'خروجی جدول محرمانگی (.csv)' : 'Export Privilege Log (.csv)')}
                        </button>
                    </header>
                    <main className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6 ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}>
                        <div className="max-w-5xl mx-auto space-y-3">
                            {privilegeEntries.map((entry) => (
                                <div key={entry.id} className="p-4 rounded-xl border border-slate-800 bg-slate-900/70 space-y-2 text-xs">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-bold text-slate-100">{entry.docName}</span>
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold tabular-nums">
                                                {entry.redactionCount} {isFa ? 'مورد پالایش‌شده' : 'redacted'}
                                            </span>
                                            <button type="button" onClick={() => handleDownloadRedactedDocTxt(entry)} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold cursor-pointer">
                                                {isFa ? 'دانلود متن پالایش‌شده (.txt)' : 'Download Redacted (.txt)'}
                                            </button>
                                        </div>
                                    </div>
                                    <div className="text-slate-300">{entry.legalBasis}</div>
                                    {entry.maskedPreview && <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 whitespace-pre-wrap">{entry.maskedFullText || entry.maskedPreview}</div>}
                                </div>
                            ))}
                        </div>
                    </main>
                </div>
            )}
        </div>
    );
};
