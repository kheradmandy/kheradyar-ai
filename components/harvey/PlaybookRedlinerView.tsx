import React, { useState, useEffect, useRef, useMemo } from 'react';
import type {
    Language,
    ResponseMode,
    ResponseLanguage,
    InputDocumentLanguage,
    MatterVault,
    VaultDocument,
    LegalPlaybook,
    PlaybookRule,
    MatterMemoryProfile,
    ContractRedlineReport,
    RedlineDecisionState,
    BlacklineCompareReport,
} from '../../types';
import { generateUUID } from '../../utils/uuid';
import { extractTextFromFile } from '../../utils/fileExtractor';
import { copyTextToClipboard } from '../../utils/markdownProcessor';
import {
    listPlaybooks,
    savePlaybook,
    deletePlaybook,
    saveMatterMemory,
    listRedlineReports,
    saveRedlineReport,
    appendCommandAudit,
} from '../../services/harveyDb';
import { redlineContractApi, compareContractVersionsApi } from '../../services/harveyService';
import {
    downloadRedlinedContractDocx,
    downloadBlacklineCompareDocx,
} from '../../utils/redlineDocxExporter';
import { getCategoryDefinition, sortVaultDocuments } from '../../utils/vaultDocClassifier';

interface Props {
    lang: Language;
    responseMode?: ResponseMode;
    userId: string;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    vault: MatterVault | null;
    docs: VaultDocument[];
    matterMemory?: MatterMemoryProfile;
    onMemorySaved: () => Promise<void>;
}

export const PlaybookRedlinerView: React.FC<Props> = ({
    lang,
    responseMode = 'judicial',
    userId,
    jurisdiction,
    responseLanguage,
    inputDocLanguage,
    vault,
    docs,
    matterMemory,
    onMemorySaved,
}) => {
    const isFa = lang === 'fa';
    const isResearchMode = responseMode === 'academic';
    const contractFileRef = useRef<HTMLInputElement>(null);
    const v1FileRef = useRef<HTMLInputElement>(null);
    const v2FileRef = useRef<HTMLInputElement>(null);

    const [playbooks, setPlaybooks] = useState<LegalPlaybook[]>([]);
    const [selectedPlaybookId, setSelectedPlaybookId] = useState<string>('');
    const [partySide, setPartySide] = useState<'first_party' | 'counterparty' | 'neutral_arbitrator'>('first_party');
    const [selectedDocId, setSelectedDocId] = useState<string>('');
    const [customContractTitle, setCustomContractTitle] = useState<string>('');
    const [contractText, setContractText] = useState<string>('');

    const [activeSubPanel, setActiveSubPanel] = useState<'redline' | 'compare' | 'playbook_editor' | 'memory'>('redline');
    const [reports, setReports] = useState<ContractRedlineReport[]>([]);
    const [activeReport, setActiveReport] = useState<ContractRedlineReport | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [redlineRunSeq, setRedlineRunSeq] = useState(0);
    const [dismissedRedlineSeq, setDismissedRedlineSeq] = useState(0);
    const [manualFsRedline, setManualFsRedline] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // V1 vs V2 Blackline & Missing-Clause Gap state
    const [v1DocId, setV1DocId] = useState<string>('');
    const [v1CustomTitle, setV1CustomTitle] = useState<string>('');
    const [v1Text, setV1Text] = useState<string>('');
    const [v2DocId, setV2DocId] = useState<string>('');
    const [v2CustomTitle, setV2CustomTitle] = useState<string>('');
    const [v2Text, setV2Text] = useState<string>('');
    const [compareReport, setCompareReport] = useState<BlacklineCompareReport | null>(null);
    const [isComparing, setIsComparing] = useState(false);
    const [compareRunSeq, setCompareRunSeq] = useState(0);
    const [dismissedCompareSeq, setDismissedCompareSeq] = useState(0);
    const [manualFsCompare, setManualFsCompare] = useState(false);
    const [copiedGapIdx, setCopiedGapIdx] = useState<number | null>(null);

    // Playbook new rule fields
    const [newRuleCat, setNewRuleCat] = useState('');
    const [newRuleStd, setNewRuleStd] = useState('');
    const [newRuleRed, setNewRuleRed] = useState('');
    const [newRuleFallback, setNewRuleFallback] = useState('');

    // Matter Memory form state
    const [memFirm, setMemFirm] = useState(matterMemory?.firmOrLawyerName || '');
    const [memTone, setMemTone] = useState(matterMemory?.draftingTone || '');
    const [memCite, setMemCite] = useState(matterMemory?.citationConvention || '');
    const [memStanding, setMemStanding] = useState(matterMemory?.standingInstructions || '');
    const [memBanned, setMemBanned] = useState(matterMemory?.bannedPhrases || '');
    const [memorySavedNotice, setMemorySavedNotice] = useState(false);

    const lastSyncedMemKeyRef = useRef<string>('');

    const sortedDocs = useMemo(() => sortVaultDocuments(docs, 'canonical'), [docs]);

    const loadAll = async () => {
        const pbs = await listPlaybooks(userId, lang, jurisdiction, isResearchMode ? 'academic' : 'judicial');
        setPlaybooks(pbs);
        if (!pbs.some((p) => p.id === selectedPlaybookId) && pbs.length > 0) {
            setSelectedPlaybookId(pbs[0].id);
        }

        const rpts = await listRedlineReports(userId, vault?.id);
        setReports(rpts);
        if (!activeReport && rpts.length > 0) setActiveReport(rpts[0]);
    };

    useEffect(() => {
        loadAll();
    }, [userId, lang, jurisdiction, vault?.id, responseMode]);

    useEffect(() => {
        const key = `${vault?.id || ''}::${matterMemory?.id || ''}::${matterMemory?.updatedAt || 0}`;
        if (lastSyncedMemKeyRef.current === key) return;
        lastSyncedMemKeyRef.current = key;
        setMemFirm(matterMemory?.firmOrLawyerName || '');
        setMemTone(matterMemory?.draftingTone || '');
        setMemCite(matterMemory?.citationConvention || '');
        setMemStanding(matterMemory?.standingInstructions || '');
        setMemBanned(matterMemory?.bannedPhrases || '');
    }, [vault?.id, matterMemory]);

    const activePlaybook = playbooks.find((p) => p.id === selectedPlaybookId) || playbooks[0] || null;

    const handleUploadContractFile = async (file: File | undefined) => {
        if (!file) return;
        setErrorMsg(null);
        try {
            const text = await extractTextFromFile(file);
            setCustomContractTitle(file.name);
            setSelectedDocId('');
            setContractText(text);
        } catch (err: any) {
            setErrorMsg(err?.message || 'Failed to read contract file.');
        }
    };

    const handleRunRedline = async () => {
        if (!activePlaybook) return;
        const chosenDoc = docs.find((d) => d.id === selectedDocId);
        const textToAnalyze = chosenDoc ? chosenDoc.textContent : contractText;
        const docTitle = chosenDoc
            ? chosenDoc.name
            : customContractTitle ||
              (isResearchMode
                  ? (isFa ? 'پیش‌نویس دست‌نوشته علمی' : 'Draft Manuscript')
                  : (isFa ? 'پیش‌نویس قرارداد' : 'Draft Agreement'));

        if (!textToAnalyze.trim()) {
            setErrorMsg(
                isResearchMode
                    ? (isFa ? 'لطفاً یک منبع از خزانه انتخاب کنید یا متن مقاله/دست‌نوشته را وارد یا بارگذاری نمایید.' : 'Please select a Vault source or paste/upload a manuscript.')
                    : (isFa ? 'لطفاً یک سند از خزانه انتخاب کنید یا متن قرارداد را وارد/بارگذاری نمایید.' : 'Please select a Vault doc or paste/upload a contract.')
            );
            return;
        }

        setIsRunning(true);
        setManualFsRedline(false);
        setRedlineRunSeq((s) => s + 1);
        setErrorMsg(null);
        try {
            const res = await redlineContractApi({
                documentName: docTitle,
                contractText: textToAnalyze,
                playbookName: activePlaybook.name,
                rules: activePlaybook.rules,
                partySide,
                matterMemory,
                jurisdiction,
                responseLanguage,
                inputDocLanguage,
                uiLang: lang,
            });

            const newReport: ContractRedlineReport = {
                id: generateUUID(),
                userId,
                vaultId: vault?.id,
                documentName: docTitle,
                playbookId: activePlaybook.id,
                playbookName: activePlaybook.name,
                partySide,
                jurisdiction,
                responseLanguage,
                executiveSummary: res.executiveSummary,
                clauses: res.clauses,
                modelUsed: res.modelUsed,
                createdAt: Date.now(),
            };

            await saveRedlineReport(newReport);
            await appendCommandAudit({
                userId,
                vaultId: vault?.id,
                vaultTitle: vault?.title,
                actionType: 'contract_redlined',
                summary: isFa
                    ? `ویرایش و ممیزی قرارداد «${docTitle}» بر اساس «${activePlaybook.name}» (${res.clauses.length} بند).`
                    : `Redlined "${docTitle}" against "${activePlaybook.name}" (${res.clauses.length} clauses).`,
                jurisdiction,
                responseLanguage,
                modelUsed: res.modelUsed,
            });

            setActiveReport(newReport);
            await loadAll();
        } catch (err: any) {
            setErrorMsg(err?.message || 'Contract redline failed.');
        } finally {
            setIsRunning(false);
        }
    };

    const handleClauseDecision = async (clauseId: string, decision: RedlineDecisionState) => {
        if (!activeReport) return;
        const updated: ContractRedlineReport = {
            ...activeReport,
            clauses: activeReport.clauses.map((c) => (c.clauseId === clauseId ? { ...c, decision } : c)),
        };
        setActiveReport(updated);
        await saveRedlineReport(updated);
    };

    const handleExportTrackChangesDocx = async () => {
        if (!activeReport) return;
        if (vault?.viewOnlyRestricted) {
            await appendCommandAudit({
                userId,
                vaultId: vault.id,
                vaultTitle: vault.title,
                actionType: 'blocked_by_governance',
                summary: isFa
                    ? 'خروجی Word Track Changes به دلیل سیاست «فقط-مشاهده (View-Only)» مسدود شد.'
                    : 'Blocked Track-Changes DOCX export due to View-Only Restriction.',
            });
            setErrorMsg(
                isFa
                    ? 'خروجی فایل Word در این پرونده به دلیل فعال بودن «حالت محدودیت فقط-مشاهده» غیرفعال است.'
                    : 'Export is disabled on this Matter due to View-Only Restriction.'
            );
            return;
        }
        await downloadRedlinedContractDocx(activeReport, lang);
        await appendCommandAudit({
            userId,
            vaultId: vault?.id,
            vaultTitle: vault?.title,
            actionType: 'docx_redline_exported',
            summary: isFa
                ? `فایل Word با تغییرات ردیابی‌شده (Track Changes) برای «${activeReport.documentName}» دریافت شد.`
                : `Exported Track Changes DOCX for "${activeReport.documentName}".`,
        });
    };

    const handleUploadVersionFile = async (version: 'v1' | 'v2', file: File | undefined) => {
        if (!file) return;
        setErrorMsg(null);
        try {
            const text = await extractTextFromFile(file);
            if (version === 'v1') {
                setV1DocId('');
                setV1CustomTitle(file.name);
                setV1Text(text);
            } else {
                setV2DocId('');
                setV2CustomTitle(file.name);
                setV2Text(text);
            }
        } catch (err: any) {
            setErrorMsg(err?.message || 'Failed to read contract version file.');
        }
    };

    const handleRunVersionCompare = async () => {
        const d1 = docs.find((d) => d.id === v1DocId);
        const d2 = docs.find((d) => d.id === v2DocId);
        const text1 = d1 ? d1.textContent : v1Text;
        const text2 = d2 ? d2.textContent : v2Text;
        const name1 = d1 ? d1.name : v1CustomTitle || (isFa ? 'نسخه اول (مبنا)' : 'Version 1 (Baseline)');
        const name2 = d2 ? d2.name : v2CustomTitle || (isFa ? 'نسخه دوم (طرف مقابل)' : 'Version 2 (Counterparty)');

        if (!text1.trim() || !text2.trim()) {
            setErrorMsg(
                isFa
                    ? 'برای مقایسه دو نسخه، لطفاً هر دو متن نسخه اول و نسخه دوم را انتخاب، بارگذاری یا وارد نمایید.'
                    : 'Please select, upload, or paste both Version 1 and Version 2 texts to compare.'
            );
            return;
        }

        setIsComparing(true);
        setManualFsCompare(false);
        setCompareRunSeq((s) => s + 1);
        setErrorMsg(null);
        try {
            const res = await compareContractVersionsApi({
                docV1Name: name1,
                docV1Text: text1,
                docV2Name: name2,
                docV2Text: text2,
                partySide,
                jurisdiction,
                responseLanguage,
                inputDocLanguage,
                uiLang: lang,
            });
            const built: BlacklineCompareReport = {
                docV1Name: name1,
                docV2Name: name2,
                overallRiskShift: res.overallRiskShift,
                executiveSummary: res.executiveSummary,
                clauseChanges: res.clauseChanges,
                missingClauses: res.missingClauses,
                deterministicDiffStats: res.deterministicDiffStats,
                modelUsed: res.modelUsed,
                createdAt: Date.now(),
            };
            setCompareReport(built);
            await appendCommandAudit({
                userId,
                vaultId: vault?.id,
                vaultTitle: vault?.title,
                actionType: 'version_compared',
                summary: isResearchMode
                    ? isFa
                        ? `مقایسه علمی پیش‌نویس «${name1}» با «${name2}»: ${res.clauseChanges.length} تغییر بخش و ${res.missingClauses.length} شکاف مباحثی شناسایی شد.`
                        : `Compared draft "${name1}" vs "${name2}": ${res.clauseChanges.length} section changes, ${res.missingClauses.length} analytical gaps.`
                    : isFa
                    ? `مقایسه نسخه «${name1}» با «${name2}»: ${res.clauseChanges.length} تغییر بند و ${res.missingClauses.length} خلأ حفاظتی شناسایی شد.`
                    : `Compared "${name1}" vs "${name2}": ${res.clauseChanges.length} clause changes, ${res.missingClauses.length} missing clause gaps.`,
                jurisdiction,
                responseLanguage,
                modelUsed: res.modelUsed,
            });
        } catch (err: any) {
            setErrorMsg(err?.message || 'Blackline version comparison failed.');
        } finally {
            setIsComparing(false);
        }
    };

    const handleExportBlacklineDocx = async () => {
        if (!compareReport) return;
        if (vault?.viewOnlyRestricted) {
            await appendCommandAudit({
                userId,
                vaultId: vault.id,
                vaultTitle: vault.title,
                actionType: 'blocked_by_governance',
                summary: isFa
                    ? 'خروجی Word مقایسه دو نسخه به دلیل سیاست «فقط-مشاهده (View-Only)» مسدود شد.'
                    : 'Blocked Blackline Compare DOCX export due to View-Only Restriction.',
            });
            setErrorMsg(
                isResearchMode
                    ? isFa
                        ? 'خروجی فایل Word در این پروژه پژوهشی به دلیل فعال بودن «حالت محدودیت فقط-مشاهده» غیرفعال است.'
                        : 'Export is disabled on this Research Project due to View-Only Restriction.'
                    : isFa
                    ? 'خروجی فایل Word در این پرونده به دلیل فعال بودن «حالت محدودیت فقط-مشاهده» غیرفعال است.'
                    : 'Export is disabled on this Matter due to View-Only Restriction.'
            );
            return;
        }
        await downloadBlacklineCompareDocx(compareReport, lang);
    };

    const handleCopySuggestedClause = async (clauseText: string, idx: number) => {
        if (vault?.viewOnlyRestricted) {
            await appendCommandAudit({
                userId,
                vaultId: vault.id,
                vaultTitle: vault.title,
                actionType: 'blocked_by_governance',
                summary: isFa
                    ? 'کپی بند پیشنهادی به دلیل سیاست «فقط-مشاهده (View-Only)» مسدود شد.'
                    : 'Blocked suggested clause copy due to View-Only Restriction.',
            });
            setErrorMsg(
                isFa
                    ? 'کپی متن در این پرونده به دلیل فعال بودن «حالت محدودیت فقط-مشاهده» غیرفعال است.'
                    : 'Copying is disabled on this Matter due to View-Only Restriction.'
            );
            return;
        }
        const ok = await copyTextToClipboard(clauseText);
        if (ok) {
            setCopiedGapIdx(idx);
            setTimeout(() => setCopiedGapIdx(null), 2000);
        }
    };

    const handleAddPlaybookRule = async () => {
        if (!activePlaybook || !newRuleCat.trim() || !newRuleStd.trim() || !newRuleRed.trim()) return;
        const nextRule: PlaybookRule = {
            id: generateUUID(),
            clauseCategory: newRuleCat.trim(),
            standardPosition: newRuleStd.trim(),
            redLine: newRuleRed.trim(),
            fallbackPosition: newRuleFallback.trim() || newRuleStd.trim(),
            severity: 'high',
        };
        await savePlaybook({
            ...activePlaybook,
            isBuiltIn: false,
            rules: [...activePlaybook.rules, nextRule],
            updatedAt: Date.now(),
        });
        setNewRuleCat('');
        setNewRuleStd('');
        setNewRuleRed('');
        setNewRuleFallback('');
        await loadAll();
    };

    const handleSaveMemoryProfile = async () => {
        const mem: MatterMemoryProfile = {
            id: matterMemory?.id || (vault ? `mem-${vault.id}` : `mem-global-${userId}`),
            userId,
            vaultId: vault?.id,
            firmOrLawyerName: memFirm.trim(),
            draftingTone: memTone.trim(),
            citationConvention: memCite.trim(),
            standingInstructions: memStanding.trim(),
            bannedPhrases: memBanned.trim(),
            updatedAt: Date.now(),
        };
        await saveMatterMemory(mem);
        await onMemorySaved();
        setMemorySavedNotice(true);
        setTimeout(() => setMemorySavedNotice(false), 2500);
    };

    return (
        <div className="flex flex-col gap-4 h-full min-h-0">
            <input
                ref={contractFileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                    handleUploadContractFile(e.target.files?.[0]);
                    e.target.value = '';
                }}
            />
            <input
                ref={v1FileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                    handleUploadVersionFile('v1', e.target.files?.[0]);
                    e.target.value = '';
                }}
            />
            <input
                ref={v2FileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                    handleUploadVersionFile('v2', e.target.files?.[0]);
                    e.target.value = '';
                }}
            />

            {/* Sub-Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveSubPanel('redline')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            activeSubPanel === 'redline' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                    >
                        {isResearchMode
                            ? (isFa ? 'پالایش و ممیزی دست‌نوشته علمی' : 'Manuscript Peer-Audit & Redliner')
                            : (isFa ? 'ویرایش و ردگیری تغییرات قرارداد' : 'Contract Redliner & Track Changes')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSubPanel('compare')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            activeSubPanel === 'compare' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                    >
                        {isResearchMode
                            ? (isFa ? 'مقایسه دو نسخه پیش‌نویس و شکاف مباحث' : 'Draft Comparison & Section Gap Audit')
                            : (isFa ? 'مقایسه دو نسخه و خلأهای بندها' : 'Blackline V1 vs V2 & Gap Audit')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSubPanel('playbook_editor')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            activeSubPanel === 'playbook_editor' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                    >
                        {isResearchMode
                            ? (isFa ? `شیوه‌نامه‌ها و استانداردهای داوری علمی (${activePlaybook?.rules.length || 0})` : `Editorial & Peer-Review Standards (${activePlaybook?.rules.length || 0})`)
                            : (isFa ? `تنظیم کتابچه معیارها و خطوط قرمز (${activePlaybook?.rules.length || 0})` : `Playbook Rules (${activePlaybook?.rules.length || 0})`)}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSubPanel('memory')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            activeSubPanel === 'memory' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                    >
                        {isResearchMode
                            ? (isFa ? 'حافظه دائمی پژوهشگر و شیوه نگارش' : 'Persistent Scholarly Style Memory')
                            : (isFa ? 'حافظه دائمی دفتر و پرونده' : 'Persistent Matter Memory')}
                    </button>
                </div>

                {activeReport && activeSubPanel === 'redline' && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setManualFsRedline(true)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold text-xs cursor-pointer transition-colors"
                        >
                            {isFa ? 'نمایش تمام‌صفحه' : 'Full Screen'}
                        </button>
                        <button
                            type="button"
                            onClick={handleExportTrackChangesDocx}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition-colors"
                        >
                            {isFa ? 'دریافت فایل ورد با ردگیری تغییرات' : 'Export Word Track Changes (.docx)'}
                        </button>
                    </div>
                )}

                {compareReport && activeSubPanel === 'compare' && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setManualFsCompare(true)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold text-xs cursor-pointer transition-colors"
                        >
                            {isFa ? 'نمایش تمام‌صفحه' : 'Full Screen'}
                        </button>
                        <button
                            type="button"
                            onClick={handleExportBlacklineDocx}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition-colors"
                        >
                            {isResearchMode
                                ? (isFa ? 'دریافت فایل ورد مقایسه نسخ و شکاف‌های علمی' : 'Export Revision Compare (.docx)')
                                : (isFa ? 'دریافت فایل ورد مقایسه و خلأها' : 'Export Blackline Compare (.docx)')}
                        </button>
                    </div>
                )}
            </div>

            {errorMsg && (
                <div className="px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-950/40 text-rose-200 text-xs">
                    {errorMsg}
                </div>
            )}

            {/* Sub-Panel 1: Contract Redliner */}
            {activeSubPanel === 'redline' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
                    {/* Input Config */}
                    <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 overflow-y-auto">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                {isResearchMode
                                    ? (isFa ? '۱. شیوه‌نامه داوری و استاندارد علمی:' : '1. Active Editorial Standard:')
                                    : (isFa ? '۱. کتابچه معیارهای مذاکره:' : '1. Active Playbook:')}
                            </label>
                            <select
                                value={activePlaybook?.id || ''}
                                onChange={(e) => setSelectedPlaybookId(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400"
                            >
                                {playbooks.map((pb) => (
                                    <option key={pb.id} value={pb.id}>
                                        {pb.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                {isResearchMode
                                    ? (isFa ? '۲. جایگاه ارزیابی و رویکرد علمی:' : '2. Scholarly Perspective / Role:')
                                    : (isFa ? '۲. سمت موکل در این قرارداد:' : '2. Party Side Represented:')}
                            </label>
                            <select
                                value={partySide}
                                onChange={(e) => setPartySide(e.target.value as any)}
                                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400"
                            >
                                {isResearchMode ? (
                                    <>
                                        <option value="first_party">{isFa ? 'نویسنده / پژوهشگر (تکمیل و تقویت استدلال)' : 'Author / Researcher (Strengthen Thesis)'}</option>
                                        <option value="counterparty">{isFa ? 'داور سخت‌گیر نشریه علمی (کشف ایرادات روش‌شناختی)' : 'Strict Peer Reviewer (Expose Flaws)'}</option>
                                        <option value="neutral_arbitrator">{isFa ? 'استاد راهنما / ویراستار تطبیقی متعادل' : 'Doctoral Advisor / Balanced Editor'}</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="first_party">{isFa ? 'طرف اول / کارفرما / موکل ما' : 'First Party / Client'}</option>
                                        <option value="counterparty">{isFa ? 'طرف دوم / پیمانکار / فروشنده' : 'Counterparty'}</option>
                                        <option value="neutral_arbitrator">{isFa ? 'داور / تنظیم توازن دوطرفه' : 'Neutral / Balanced Counsel'}</option>
                                    </>
                                )}
                            </select>
                        </div>

                        {sortedDocs.length > 0 && (
                            <div>
                                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    {isFa ? '۳. انتخاب از اسناد خزانه یا بارگذاری جدید:' : '3. Select Vault Doc or Paste/Upload:'}
                                </label>
                                <select
                                    value={selectedDocId}
                                    onChange={(e) => setSelectedDocId(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text"
                                >
                                    <option value="">{isFa ? '-- متن دستی یا بارگذاری فایل --' : '-- Manual Text / Upload --'}</option>
                                    {sortedDocs.map((d) => {
                                        const cat = getCategoryDefinition(d.documentCategory);
                                        return (
                                            <option key={d.id} value={d.id}>
                                                [{isFa ? cat.labelFa : cat.labelEn}] {d.name} ({d.pageCount}p)
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>
                        )}

                        {!selectedDocId && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <input
                                        type="text"
                                        dir="auto"
                                        value={customContractTitle}
                                        onChange={(e) => setCustomContractTitle(e.target.value)}
                                        placeholder={isResearchMode ? (isFa ? 'عنوان مقاله یا فصل رساله...' : 'Manuscript / Chapter Title...') : (isFa ? 'عنوان قرارداد...' : 'Contract Title...')}
                                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => contractFileRef.current?.click()}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-amber-300 font-semibold cursor-pointer"
                                    >
                                        {isFa ? 'بارگذاری فایل' : 'Upload File'}
                                    </button>
                                </div>
                                <textarea
                                    rows={7}
                                    dir="auto"
                                    value={contractText}
                                    onChange={(e) => setContractText(e.target.value)}
                                    placeholder={
                                        isResearchMode
                                            ? (isFa ? 'متن دست‌نوشته، فصل رساله یا مقاله علمی را برای پالایش و ارزیابی جای‌گذاری کنید...' : 'Paste manuscript, article section, or thesis chapter here...')
                                            : (isFa ? 'متن قرارداد طرف مقابل را اینجا جای‌گذاری کنید...' : 'Paste counterparty contract text here...')
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none focus:border-amber-400 select-text caret-amber-400"
                                />
                            </div>
                        )}

                        <button
                            type="button"
                            disabled={isRunning || !activePlaybook}
                            onClick={handleRunRedline}
                            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs cursor-pointer transition-colors"
                        >
                            {isRunning
                                ? isResearchMode
                                    ? (isFa ? 'در حال ممیزی ساختار علمی و نگارش پیشنهاد اصلاح...' : 'Auditing Manuscript & Generating Revisions...')
                                    : (isFa ? 'در حال تطبیق با کتابچه معیارها و نگارش اصلاحیه...' : 'Auditing Clauses & Generating Redlines...')
                                : isResearchMode
                                ? (isFa ? 'اجرای داوری علمی و پالایش خط‌به‌خط دست‌نوشته' : 'Run Editorial Audit & Manuscript Redline')
                                : (isFa ? 'اجرای ممیزی و تولید اصلاحیه خط‌به‌خط' : 'Run Playbook Audit & Generate Redlines')}
                        </button>

                        {reports.length > 0 && (
                            <div className="pt-2 border-t border-slate-800 space-y-1.5">
                                <div className="text-[11px] font-bold text-slate-400">
                                    {isResearchMode
                                        ? (isFa ? 'تاریخچه گزارش‌های پالایش و داوری:' : 'Saved Editorial Reports:')
                                        : (isFa ? 'تاریخچه گزارش‌های اصلاح خط‌به‌خط:' : 'Saved Redline Reports:')}
                                </div>
                                {reports.slice(0, 5).map((r) => (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => setActiveReport(r)}
                                        className={`w-full text-start px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                                            activeReport?.id === r.id
                                                ? 'border-amber-400 bg-amber-500/10 text-amber-200 font-bold'
                                                : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                                        }`}
                                    >
                                        <div className="truncate">{r.documentName}</div>
                                        <div className="text-[10px] text-slate-500 tabular-nums">
                                            {r.clauses.length} {isResearchMode ? (isFa ? 'بخش/بند' : 'sections') : (isFa ? 'بند' : 'clauses')} · {new Date(r.createdAt).toLocaleDateString()}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Interactive Clause-by-Clause Diff Inspector */}
                    <div className={`lg:col-span-8 rounded-xl border border-slate-800 bg-slate-950/85 p-4 overflow-y-auto space-y-4 ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}>
                        {!activeReport ? (
                            <div className="py-16 text-center text-xs text-slate-400">
                                {isResearchMode
                                    ? (isFa
                                        ? 'یک مقاله، فصل رساله یا دست‌نوشته را بارگذاری یا انتخاب کنید تا پالایش خط‌به‌خط، انطباق با شیوه‌نامه نشریه و متن پیشنهادی جایگزین نمایش داده شود.'
                                        : 'Select or upload a manuscript to inspect section-by-section Editorial Redlines, Journal Style compliance, and revision alternatives.')
                                    : (isFa
                                        ? 'یک قرارداد را بارگذاری یا انتخاب کنید تا تغییرات خط‌کشیده‌شده (حذف/اضافه)، نقض خطوط قرمز و گزینه‌های جایگزین نمایش داده شود.'
                                        : 'Select or upload a contract to inspect clause-by-clause Track Changes, Red Line flags, and Fallback options.')}
                            </div>
                        ) : (
                            <>
                                <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/70 space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="text-sm font-bold text-slate-100">{activeReport.documentName}</h4>
                                        <span className="text-[11px] text-slate-400 tabular-nums">
                                            {activeReport.playbookName} · {activeReport.modelUsed}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-300 leading-relaxed">{activeReport.executiveSummary}</p>
                                </div>

                                <div className="space-y-3">
                                    {activeReport.clauses.map((clause) => {
                                        const isViolation = clause.status === 'red_line_violation';
                                        const isNeg = clause.status === 'negotiate';
                                        return (
                                            <div
                                                key={clause.clauseId}
                                                className={`p-4 rounded-xl border space-y-2.5 ${
                                                    isViolation
                                                        ? 'border-rose-500/40 bg-rose-950/15'
                                                        : isNeg
                                                        ? 'border-amber-500/35 bg-amber-950/10'
                                                        : 'border-emerald-500/30 bg-emerald-950/10'
                                                }`}
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="text-xs font-bold text-slate-100">
                                                        {clause.clauseTitle}{' '}
                                                        <span className="text-[11px] font-normal text-slate-400">
                                                            ({clause.pageOrParagraphRef})
                                                        </span>
                                                    </div>
                                                    <span
                                                        className={`text-[11px] font-bold ${
                                                            isViolation ? 'text-rose-400' : isNeg ? 'text-amber-300' : 'text-emerald-400'
                                                        }`}
                                                    >
                                                            {isViolation
                                                            ? isResearchMode
                                                                ? (isFa ? 'تعارض با استاندارد علمی نشریه' : 'JOURNAL STANDARD VIOLATION')
                                                                : (isFa ? 'نقض خط قرمز کتابچه معیارها' : 'RED LINE VIOLATION')
                                                            : isNeg
                                                            ? isResearchMode
                                                                ? (isFa ? 'نیازمند تکمیل و ویرایش علمی' : 'REVISION ADVISED')
                                                                : (isFa ? 'نیازمند اصلاح و مذاکره' : 'NEGOTIATE')
                                                            : isFa
                                                            ? 'منطبق با استاندارد'
                                                            : 'ACCEPTABLE'}
                                                    </span>
                                                </div>

                                                {/* Diff Display: Original (Strikethrough) vs Proposed / Fallback */}
                                                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2 text-xs leading-relaxed">
                                                    {clause.originalText && clause.status !== 'acceptable' && (
                                                        <div className="text-rose-300 line-through opacity-85">
                                                            {clause.originalText}
                                                        </div>
                                                    )}
                                                    <div className="text-emerald-300 font-medium underline decoration-emerald-500/40 underline-offset-4">
                                                        {clause.decision === 'fallback_selected' && clause.fallbackText
                                                            ? clause.fallbackText
                                                            : clause.proposedText}
                                                    </div>
                                                </div>

                                                <div className="text-[11px] text-slate-300 leading-relaxed">
                                                    <strong className="text-sky-300">
                                                        {isResearchMode ? (isFa ? 'استدلال علمی و دکترینال:' : 'Scholarly Rationale:') : (isFa ? 'استدلال حقوقی:' : 'Legal Rationale:')}
                                                    </strong>{' '}
                                                    {clause.legalRationale}
                                                </div>

                                                {clause.fallbackText && (
                                                    <div className="text-[11px] text-slate-400 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                                                        <strong className="text-amber-300">
                                                            {isResearchMode ? (isFa ? 'نگارش جایگزین پیشنهادی:' : 'Alternative Phrasing:') : (isFa ? 'پیشنهاد جایگزین (موضع میانی):' : 'Fallback Option:')}
                                                        </strong>{' '}
                                                        {clause.fallbackText}
                                                    </div>
                                                )}

                                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleClauseDecision(clause.clauseId, 'accepted')}
                                                        className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer border ${
                                                            clause.decision === 'accepted'
                                                                ? 'bg-emerald-600 text-white border-emerald-500'
                                                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-emerald-500'
                                                        }`}
                                                    >
                                                        {isFa ? 'تأیید متن اصلاحی' : 'Accept Redline'}
                                                    </button>
                                                    {clause.fallbackText && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleClauseDecision(clause.clauseId, 'fallback_selected')}
                                                            className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer border ${
                                                                clause.decision === 'fallback_selected'
                                                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400'
                                                            }`}
                                                        >
                                                            {isResearchMode ? (isFa ? 'استفاده از نگارش جایگزین' : 'Use Alternative') : (isFa ? 'استفاده از بند جایگزین' : 'Use Fallback')}
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleClauseDecision(clause.clauseId, 'rejected')}
                                                        className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer border ${
                                                            clause.decision === 'rejected'
                                                                ? 'bg-rose-700 text-white border-rose-500'
                                                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-rose-500'
                                                        }`}
                                                    >
                                                        {isResearchMode ? (isFa ? 'رد اصلاح (ابقای متن اصلی)' : 'Keep Original Text') : (isFa ? 'رد تغییر (ابقای اصل بند)' : 'Reject Change')}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Sub-Panel 1B: V1 vs V2 Blackline Compare & Missing-Clause Gap Audit */}
            {activeSubPanel === 'compare' && (
                <div className="flex flex-col gap-4 flex-1 min-h-0 overflow-y-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* V1 Card */}
                        <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-rose-300">
                                    {isFa ? 'نسخه اول (متن مبنا / قبل)' : 'Version 1 (Baseline / Prior Draft)'}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => v1FileRef.current?.click()}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-amber-300 font-semibold cursor-pointer"
                                >
                                    {isFa ? 'بارگذاری فایل' : 'Upload V1'}
                                </button>
                            </div>
                            {sortedDocs.length > 0 && (
                                <select
                                    value={v1DocId}
                                    onChange={(e) => setV1DocId(e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text"
                                >
                                    <option value="">{isFa ? '-- متن دستی یا بارگذاری فایل --' : '-- Manual Text / Upload --'}</option>
                                    {sortedDocs.map((d) => {
                                        const cat = getCategoryDefinition(d.documentCategory);
                                        return (
                                            <option key={d.id} value={d.id}>
                                                [{isFa ? cat.labelFa : cat.labelEn}] {d.name} ({d.pageCount}p)
                                            </option>
                                        );
                                    })}
                                </select>
                            )}
                            {!v1DocId && (
                                <>
                                    <input
                                        type="text"
                                        dir="auto"
                                        value={v1CustomTitle}
                                        onChange={(e) => setV1CustomTitle(e.target.value)}
                                        placeholder={isFa ? 'عنوان نسخه اول (اختیاری)' : 'Version 1 title (optional)'}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                                    />
                                    <textarea
                                        rows={6}
                                        dir="auto"
                                        value={v1Text}
                                        onChange={(e) => setV1Text(e.target.value)}
                                        placeholder={isResearchMode
                                            ? (isFa ? 'متن نسخه اول دست‌نوشته یا فصل رساله را اینجا قرار دهید...' : 'Paste Version 1 manuscript text here...')
                                            : (isFa ? 'متن نسخه اول قرارداد را اینجا قرار دهید...' : 'Paste Version 1 text here...')}
                                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none focus:border-amber-400 select-text caret-amber-400"
                                    />
                                </>
                            )}
                        </div>

                        {/* V2 Card */}
                        <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-emerald-300">
                                    {isResearchMode
                                        ? (isFa ? 'نسخه دوم (پیش‌نویس ویرایش‌شده / جدید)' : 'Version 2 (Revised Manuscript)')
                                        : (isFa ? 'نسخه دوم (پیش‌نویس طرف مقابل / جدید)' : 'Version 2 (Counterparty / Revised Draft)')}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => v2FileRef.current?.click()}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-amber-300 font-semibold cursor-pointer"
                                >
                                    {isFa ? 'بارگذاری فایل' : 'Upload V2'}
                                </button>
                            </div>
                            {sortedDocs.length > 0 && (
                                <select
                                    value={v2DocId}
                                    onChange={(e) => setV2DocId(e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text"
                                >
                                    <option value="">{isFa ? '-- متن دستی یا بارگذاری فایل --' : '-- Manual Text / Upload --'}</option>
                                    {sortedDocs.map((d) => {
                                        const cat = getCategoryDefinition(d.documentCategory);
                                        return (
                                            <option key={d.id} value={d.id}>
                                                [{isFa ? cat.labelFa : cat.labelEn}] {d.name} ({d.pageCount}p)
                                            </option>
                                        );
                                    })}
                                </select>
                            )}
                            {!v2DocId && (
                                <>
                                    <input
                                        type="text"
                                        dir="auto"
                                        value={v2CustomTitle}
                                        onChange={(e) => setV2CustomTitle(e.target.value)}
                                        placeholder={isFa ? 'عنوان نسخه دوم (اختیاری)' : 'Version 2 title (optional)'}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                                    />
                                    <textarea
                                        rows={6}
                                        dir="auto"
                                        value={v2Text}
                                        onChange={(e) => setV2Text(e.target.value)}
                                        placeholder={isResearchMode
                                            ? (isFa ? 'متن نسخه دوم مقاله یا رساله را اینجا قرار دهید...' : 'Paste Version 2 manuscript text here...')
                                            : (isFa ? 'متن نسخه دوم قرارداد را اینجا قرار دهید...' : 'Paste Version 2 text here...')}
                                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none focus:border-amber-400 select-text caret-amber-400"
                                    />
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-800 bg-slate-900/70">
                        <div className="flex items-center gap-2 text-xs">
                            <span className="text-slate-300 font-bold">
                                {isResearchMode ? (isFa ? 'رویکرد ارزیابی:' : 'Review Lens:') : (isFa ? 'سمت نمایندگی:' : 'Party Side:')}
                            </span>
                            <select
                                value={partySide}
                                onChange={(e) => setPartySide(e.target.value as any)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none"
                            >
                                {isResearchMode ? (
                                    <>
                                        <option value="first_party">{isFa ? 'نویسنده / پژوهشگر' : 'Author / Scholar'}</option>
                                        <option value="counterparty">{isFa ? 'داور سخت‌گیر نشریه علمی' : 'Strict Journal Referee'}</option>
                                        <option value="neutral_arbitrator">{isFa ? 'استاد راهنما / ویراستار متعادل' : 'Doctoral Supervisor'}</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="first_party">{isFa ? 'طرف اول / کارفرما / موکل ما' : 'First Party / Client'}</option>
                                        <option value="counterparty">{isFa ? 'طرف دوم / پیمانکار / فروشنده' : 'Counterparty'}</option>
                                        <option value="neutral_arbitrator">{isFa ? 'داور / تنظیم توازن دوطرفه' : 'Neutral / Balanced Counsel'}</option>
                                    </>
                                )}
                            </select>
                        </div>

                        <button
                            type="button"
                            disabled={isComparing}
                            onClick={handleRunVersionCompare}
                            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs cursor-pointer transition-colors"
                        >
                            {isComparing
                                ? isFa
                                    ? 'در حال مقایسه خط‌به‌خط و تحلیل خلأها...'
                                    : 'Running Blackline & Gap Audit...'
                                : isResearchMode
                                ? (isFa ? 'مقایسه دو نسخه پیش‌نویس و کشف شکاف‌های علمی' : 'Compare Manuscript Drafts & Section Gaps')
                                : (isFa ? 'اجرای مقایسه دو نسخه و کشف بندهای مفقوده' : 'Run V1 vs V2 Blackline & Gap Audit')}
                        </button>
                    </div>

                    {compareReport && (
                        <div className={`space-y-4 ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}>
                            {/* Diff Stats & Overall Risk Shift Summary */}
                            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
                                        <span className="px-2.5 py-1 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300">
                                            +{compareReport.deterministicDiffStats.addedLines} {isFa ? 'خط افزوده' : 'Added'}
                                        </span>
                                        <span className="px-2.5 py-1 rounded bg-rose-950/60 border border-rose-500/40 text-rose-300">
                                            -{compareReport.deterministicDiffStats.removedLines} {isFa ? 'خط حذف‌شده' : 'Removed'}
                                        </span>
                                        <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700 text-slate-300">
                                            {compareReport.deterministicDiffStats.unchangedLines} {isFa ? 'خط بدون تغییر' : 'Unchanged'}
                                        </span>
                                    </div>
                                    <span
                                        className={`px-3 py-1 rounded-md text-xs font-black border ${
                                            compareReport.overallRiskShift === 'favorable'
                                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                                : compareReport.overallRiskShift === 'unfavorable'
                                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                                : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                        }`}
                                    >
                                        {compareReport.overallRiskShift === 'favorable'
                                            ? isResearchMode
                                                ? (isFa ? 'برآیند تغییر: ارتقای اتقان علمی' : 'Revision Impact: Strengthened')
                                                : (isFa ? 'برآیند تغییر: به نفع موکل' : 'Risk Shift: Favorable')
                                            : compareReport.overallRiskShift === 'unfavorable'
                                            ? isResearchMode
                                                ? (isFa ? 'برآیند تغییر: تضعیف استدلال علمی' : 'Revision Impact: Weakened')
                                                : (isFa ? 'برآیند تغییر: افزایش ریسک و به زیان موکل' : 'Risk Shift: Unfavorable')
                                            : isFa ? 'برآیند تغییر: متعادل / خنثی' : 'Risk Shift: Neutral'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-200 leading-relaxed">{compareReport.executiveSummary}</p>
                            </div>

                            {/* Clause Changes Diff Cards */}
                            <div className="space-y-3">
                                <h4 className="text-xs font-black text-slate-200">
                                    {isResearchMode
                                        ? (isFa ? `تغییرات بخش‌ها و بندهای علمی (${compareReport.clauseChanges.length})` : `Section-Level Changes (${compareReport.clauseChanges.length})`)
                                        : (isFa ? `تغییرات بندهای متنی (${compareReport.clauseChanges.length})` : `Clause-Level Changes (${compareReport.clauseChanges.length})`)}
                                </h4>
                                {compareReport.clauseChanges.map((chg, idx) => (
                                    <div key={idx} className="p-4 rounded-xl border border-slate-800 bg-slate-950/85 space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-slate-100">{chg.clauseTitle}</span>
                                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase">
                                                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">{chg.changeType}</span>
                                                <span
                                                    className={`px-2 py-0.5 rounded ${
                                                        chg.riskDelta === 'degraded'
                                                            ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40'
                                                            : chg.riskDelta === 'improved'
                                                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                                                            : 'bg-slate-800 text-slate-300'
                                                    }`}
                                                >
                                                    {chg.riskDelta === 'degraded'
                                                        ? isResearchMode ? (isFa ? 'تضعیف استدلال' : 'WEAKENED') : (isFa ? 'افزایش ریسک' : 'DEGRADED')
                                                        : chg.riskDelta === 'improved'
                                                        ? isResearchMode ? (isFa ? 'تقویت علمی' : 'IMPROVED') : (isFa ? 'بهبود حفاظت' : 'IMPROVED')
                                                        : isFa ? 'خنثی' : 'NEUTRAL'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5 text-xs leading-relaxed">
                                            {chg.v1Excerpt && (
                                                <div className="text-rose-300 line-through opacity-85">{chg.v1Excerpt}</div>
                                            )}
                                            {chg.v2Excerpt && (
                                                <div className="text-emerald-300 font-medium underline decoration-emerald-500/40 underline-offset-4">
                                                    {chg.v2Excerpt}
                                                </div>
                                            )}
                                        </div>

                                        <div className="text-[11px] text-slate-300 leading-relaxed">
                                            <strong className="text-sky-300">
                                                {isResearchMode ? (isFa ? 'تحلیل اثر علمی و استدلالی:' : 'Scholarly Impact:') : (isFa ? 'تحلیل اثر حقوقی:' : 'Legal Impact:')}
                                            </strong>{' '}
                                            {chg.legalImpactAnalysis}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Missing Clauses / Gap Audit Cards */}
                            {compareReport.missingClauses.length > 0 && (
                                <div className="space-y-3">
                                    <h4 className="text-xs font-black text-amber-300">
                                        {isResearchMode
                                            ? (isFa
                                                ? `محورهای مفقوده و خلأهای علمی پیش‌نویس (${compareReport.missingClauses.length})`
                                                : `Missing Sections & Analytical Gaps (${compareReport.missingClauses.length})`)
                                            : (isFa
                                                ? `بندهای مفقوده و خلأهای حفاظتی قرارداد (${compareReport.missingClauses.length})`
                                                : `Missing Clauses & Protective Gaps (${compareReport.missingClauses.length})`)}
                                    </h4>
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                        {compareReport.missingClauses.map((gap, idx) => (
                                            <div key={idx} className="p-4 rounded-xl border border-amber-500/35 bg-amber-950/10 space-y-2 text-xs">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-bold text-slate-100">{gap.clauseTitle}</span>
                                                    <span
                                                        className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${
                                                            gap.importance === 'critical'
                                                                ? 'bg-rose-600/25 text-rose-300'
                                                                : gap.importance === 'high'
                                                                ? 'bg-amber-500/20 text-amber-300'
                                                                : 'bg-sky-500/20 text-sky-300'
                                                        }`}
                                                    >
                                                        {gap.importance}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-300 leading-relaxed">{gap.statutoryRationale}</p>
                                                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-[11px] font-bold text-emerald-300">
                                                            {isResearchMode
                                                                ? (isFa ? 'متن پیشنهادی آماده الحاق به دست‌نوشته:' : 'Suggested Section Text:')
                                                                : (isFa ? 'متن پیشنهادی آماده الحاق:' : 'Suggested Model Clause:')}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopySuggestedClause(gap.suggestedModelClause, idx)}
                                                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-sky-300 font-bold cursor-pointer"
                                                        >
                                                            {copiedGapIdx === idx
                                                                ? isFa ? 'کپی شد ✓' : 'Copied ✓'
                                                                : isFa ? 'کپی متن' : 'Copy'}
                                                        </button>
                                                    </div>
                                                    <div className="text-[11px] text-slate-200 leading-relaxed whitespace-pre-wrap">
                                                        {gap.suggestedModelClause}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Sub-Panel 2: Playbook Rules Editor */}
            {activeSubPanel === 'playbook_editor' && activePlaybook && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 overflow-y-auto">
                    <div className="lg:col-span-7 space-y-2.5">
                        {activePlaybook.rules.map((r) => (
                            <div key={r.id} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/70 space-y-1.5 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-amber-300">{r.clauseCategory}</span>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            await savePlaybook({
                                                ...activePlaybook,
                                                isBuiltIn: false,
                                                rules: activePlaybook.rules.filter((x) => x.id !== r.id),
                                                updatedAt: Date.now(),
                                            });
                                            await loadAll();
                                        }}
                                        className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                                    >
                                        {isFa ? 'حذف' : 'Remove'}
                                    </button>
                                </div>
                                <div className="text-slate-200">
                                    <strong className="text-emerald-300">{isFa ? 'موضع استاندارد:' : 'Standard:'}</strong> {r.standardPosition}
                                </div>
                                <div className="text-rose-200">
                                    <strong className="text-rose-400">{isFa ? 'خط قرمز (غیرقابل‌پذیرش):' : 'Red Line:'}</strong> {r.redLine}
                                </div>
                                <div className="text-slate-300">
                                    <strong className="text-amber-200">{isFa ? 'موضع میانی و جایگزین:' : 'Fallback:'}</strong> {r.fallbackPosition}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="lg:col-span-5 p-4 rounded-xl border border-slate-800 bg-slate-900/80 space-y-3 h-fit">
                        <h4 className="text-xs font-bold text-slate-100">
                            {isResearchMode
                                ? (isFa ? 'افزودن ضابطه جدید به شیوه‌نامه علمی' : 'Add Standard Rule to Journal Playbook')
                                : (isFa ? 'افزودن قاعده جدید به کتابچه معیارها' : 'Add Playbook Rule')}
                        </h4>
                        <input
                            type="text"
                            dir="auto"
                            value={newRuleCat}
                            onChange={(e) => setNewRuleCat(e.target.value)}
                            placeholder={isResearchMode
                                ? (isFa ? 'محور داوری (مثلاً: صحت پاورقی الگوی طلایی)' : 'Editorial Criterion (e.g. Citation Integrity)')
                                : (isFa ? 'عنوان بند (مثلاً: محرمانگی و عدم رقابت)' : 'Clause Category (e.g. Non-Compete)')}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                        <textarea
                            rows={2}
                            dir="auto"
                            value={newRuleStd}
                            onChange={(e) => setNewRuleStd(e.target.value)}
                            placeholder={isResearchMode
                                ? (isFa ? 'معیار استاندارد نشریه یا رساله...' : 'Standard scholarly criterion...')
                                : (isFa ? 'موضع استاندارد موکل...' : 'Standard preferred position...')}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                        <textarea
                            rows={2}
                            dir="auto"
                            value={newRuleRed}
                            onChange={(e) => setNewRuleRed(e.target.value)}
                            placeholder={isResearchMode
                                ? (isFa ? 'خطای علمی غیرقابل‌پذیرش (مثلاً: ارجاع نامطمئن)...' : 'Rejectable scholarly flaw...')
                                : (isFa ? 'خط قرمز مطلق (غیرقابل‌پذیرش)...' : 'Non-negotiable Red Line...')}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                        <textarea
                            rows={2}
                            dir="auto"
                            value={newRuleFallback}
                            onChange={(e) => setNewRuleFallback(e.target.value)}
                            placeholder={isResearchMode
                                ? (isFa ? 'پیشنهاد اصلاحی جایگزین...' : 'Acceptable editorial revision...')
                                : (isFa ? 'موضع میانی و جایگزین...' : 'Acceptable fallback position...')}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={handleAddPlaybookRule}
                                className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                            >
                                {isResearchMode
                                    ? (isFa ? 'ذخیره در شیوه‌نامه نشریه' : 'Save Rule to Editorial Standard')
                                    : (isFa ? 'ذخیره در کتابچه معیارها' : 'Save Rule to Playbook')}
                            </button>
                            {!activePlaybook.isBuiltIn && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        await deletePlaybook(activePlaybook.id);
                                        setSelectedPlaybookId('');
                                        await loadAll();
                                    }}
                                    className="px-3 py-2 rounded-lg border border-rose-500/40 text-rose-300 text-xs cursor-pointer"
                                >
                                    {isResearchMode ? (isFa ? 'حذف شیوه‌نامه' : 'Delete') : (isFa ? 'حذف کتابچه' : 'Delete')}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Sub-Panel 3: Persistent Matter Memory */}
            {activeSubPanel === 'memory' && (
                <div className="max-w-2xl p-5 rounded-xl border border-slate-800 bg-slate-900/80 space-y-3">
                    <div>
                        <h4 className="text-sm font-bold text-slate-100">
                            {isResearchMode
                                ? (isFa ? 'حافظه دائمی پژوهشگر و شیوه نگارش علمی' : 'Persistent Scholarly & Editorial Memory')
                                : (isFa ? 'حافظه دائمی دفتر حقوقی و پرونده' : 'Persistent Firm & Matter Memory')}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">
                            {isResearchMode
                                ? (isFa
                                    ? 'سبک نگارش علمی، استاندارد ارجاع پاورقی، چارچوب روش‌شناختی و واژگان ممنوعه پژوهشگر به‌صورت خودکار در پالایش دست‌نوشته‌ها و جریان‌های تحقیق لحاظ می‌شوند.'
                                    : 'Saved academic tone, footnote citation rules, and methodological standing instructions automatically guide Manuscript Redlining and Research Workflows.')
                                : (isFa
                                    ? 'ترجیحات نگارشی وکیل، شیوه استناد، اصطلاحات ممنوعه و دستورالعمل‌های ثابت این پرونده به‌طور خودکار به تمام اصلاحیه‌های قراردادی و جریان‌های کار تزریق می‌شوند.'
                                    : 'Saved drafting tone, citation standards, and standing instructions are automatically injected into Playbook Redlining and Workflows.')}
                        </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                {isResearchMode ? (isFa ? 'نام پژوهشگر / مؤسسه یا کرسی علمی:' : 'Scholar / Department:') : (isFa ? 'نام وکیل / دفتر حقوقی:' : 'Firm / Lead Counsel:')}
                            </label>
                            <input
                                type="text"
                                dir="auto"
                                value={memFirm}
                                onChange={(e) => setMemFirm(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                {isFa ? 'لحن و سبک نگارش:' : 'Drafting Tone:'}
                            </label>
                            <input
                                type="text"
                                dir="auto"
                                value={memTone}
                                onChange={(e) => setMemTone(e.target.value)}
                                placeholder={isResearchMode
                                    ? (isFa ? 'علمی-پژوهشی، عینی، تراز دکتری' : 'Scholarly, objective, doctoral')
                                    : (isFa ? 'رسمی قضایی، تراز دکتری و صریح' : 'Formal, precise, pro-client')}
                                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                            />
                        </div>
                    </div>
                    <div className="text-xs">
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            {isResearchMode ? (isFa ? 'استاندارد استناد علمی و شیوه‌نامه پاورقی:' : 'Academic Citation Style:') : (isFa ? 'استاندارد استناد قانونی و قراردادنامه‌ها:' : 'Citation Convention:')}
                        </label>
                        <input
                            type="text"
                            dir="auto"
                            value={memCite}
                            onChange={(e) => setMemCite(e.target.value)}
                            placeholder={isResearchMode
                                ? (isFa ? 'الگوی پاورقی ۴ خطی طلایی + شیوه‌نامه ISC / OSCOLA' : 'Golden Pattern 4-line footnotes + OSCOLA / Bluebook')
                                : (isFa ? 'ماده دقیق قانونی + شماره رأی وحدت رویه + الگوی پاورقی ۴ خطی' : 'Exact statutory articles + Bluebook/OSCOLA')}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                    </div>
                    <div className="text-xs">
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            {isResearchMode ? (isFa ? 'رهنمودهای دائمی پژوهش و روش تحقیق:' : 'Standing Research Guidelines:') : (isFa ? 'دستورالعمل‌های دائمی پرونده:' : 'Standing Matter Instructions:')}
                        </label>
                        <textarea
                            rows={3}
                            dir="auto"
                            value={memStanding}
                            onChange={(e) => setMemStanding(e.target.value)}
                            placeholder={isResearchMode
                                ? (isFa ? 'مثلاً: همواره مبنای تحلیل حقوق ایران باشد و حقوق فرانسه در بند مستقل تطبیقی بررسی شود.' : 'e.g. Isolate domestic doctrine from comparative sections.')
                                : (isFa ? 'مثلاً: همواره داوری در تهران پیش‌بینی شود و خسارت عدم‌النفع مستثنی گردد.' : 'e.g. Always require 30-day cure period and mutual confidentiality.')}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                    </div>
                    <div className="text-xs">
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            {isFa ? 'عبارات و ساختارهای ممنوعه:' : 'Forbidden Phrases / Carve-outs:'}
                        </label>
                        <input
                            type="text"
                            dir="auto"
                            value={memBanned}
                            onChange={(e) => setMemBanned(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handleSaveMemoryProfile}
                            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                        >
                            {isResearchMode ? (isFa ? 'ذخیره حافظه پژوهشگر' : 'Save Scholarly Memory') : (isFa ? 'ذخیره حافظه دائمی' : 'Save Matter Memory')}
                        </button>
                        {memorySavedNotice && (
                            <span className="text-xs text-emerald-400 font-bold">
                                {isFa ? 'ذخیره شد ✓' : 'Saved ✓'}
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* Full-Screen Redline Overlay */}
            {activeSubPanel === 'redline' &&
                (isRunning || Boolean(activeReport)) &&
                (manualFsRedline || (redlineRunSeq > 0 && dismissedRedlineSeq !== redlineRunSeq)) && (
                <div
                    className="fixed inset-0 z-[95] flex flex-col bg-slate-950 text-slate-100 animate-fadeIn"
                    dir={isFa ? 'rtl' : 'ltr'}
                >
                    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-md">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedRedlineSeq(redlineRunSeq);
                                    setManualFsRedline(false);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shrink-0"
                            >
                                {isFa ? 'بازگشت به نمای عادی' : 'Return to Normal View'}
                            </button>
                            <span className="text-sm font-bold text-slate-100 truncate">
                                {activeReport?.documentName || (isResearchMode ? (isFa ? 'نتیجه ممیزی دست‌نوشته' : 'Manuscript Redline Report') : (isFa ? 'نتیجه ممیزی قرارداد' : 'Contract Redline Report'))}
                            </span>
                        </div>
                        {activeReport && (
                            <button
                                type="button"
                                onClick={handleExportTrackChangesDocx}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
                            >
                                {isFa ? 'دریافت فایل ورد با ردگیری تغییرات' : 'Export Word Track Changes (.docx)'}
                            </button>
                        )}
                    </header>
                    <main className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6 ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}>
                        <div className="max-w-5xl mx-auto space-y-4">
                            {isRunning || !activeReport ? (
                                <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
                                    <span className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></span>
                                    <p className="text-sm font-bold text-amber-400">
                                        {isResearchMode
                                            ? (isFa ? 'در حال ممیزی ساختار علمی و نگارش پیشنهادهای اصلاح...' : 'Auditing Manuscript & Generating Revisions...')
                                            : (isFa ? 'در حال تطبیق با کتابچه معیارها و نگارش اصلاحیه...' : 'Auditing Clauses & Generating Redlines...')}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h4 className="text-base font-bold text-slate-100">{activeReport.documentName}</h4>
                                            <span className="text-xs text-slate-400">{activeReport.playbookName} · {activeReport.modelUsed}</span>
                                        </div>
                                        <p className="text-sm text-slate-200 leading-relaxed">{activeReport.executiveSummary}</p>
                                    </div>
                                    {activeReport.clauses.map((clause) => {
                                        const isViolation = clause.status === 'red_line_violation';
                                        const isNeg = clause.status === 'negotiate';
                                        return (
                                            <div key={clause.clauseId} className={`p-4 rounded-2xl border space-y-2.5 ${isViolation ? 'border-rose-500/40 bg-rose-950/15' : isNeg ? 'border-amber-500/35 bg-amber-950/10' : 'border-emerald-500/30 bg-emerald-950/10'}`}>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="text-sm font-bold text-slate-100">{clause.clauseTitle} <span className="text-xs font-normal text-slate-400">({clause.pageOrParagraphRef})</span></div>
                                                    <span className={`text-xs font-bold ${isViolation ? 'text-rose-400' : isNeg ? 'text-amber-300' : 'text-emerald-400'}`}>
                                                        {isViolation ? (isResearchMode ? (isFa ? 'تعارض با استاندارد علمی نشریه' : 'STANDARD VIOLATION') : (isFa ? 'نقض خط قرمز' : 'RED LINE VIOLATION')) : isNeg ? (isFa ? 'نیازمند اصلاح' : 'NEGOTIATE') : (isFa ? 'منطبق با استاندارد' : 'ACCEPTABLE')}
                                                    </span>
                                                </div>
                                                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs sm:text-sm leading-relaxed">
                                                    {clause.originalText && clause.status !== 'acceptable' && <div className="text-rose-300 line-through opacity-85">{clause.originalText}</div>}
                                                    <div className="text-emerald-300 font-medium">{clause.decision === 'fallback_selected' && clause.fallbackText ? clause.fallbackText : clause.proposedText}</div>
                                                </div>
                                                <div className="text-xs text-slate-300 leading-relaxed"><strong className="text-sky-300">{isResearchMode ? (isFa ? 'استدلال علمی:' : 'Rationale:') : (isFa ? 'استدلال حقوقی:' : 'Rationale:')}</strong> {clause.legalRationale}</div>
                                                {clause.fallbackText && (
                                                    <div className="text-xs text-slate-400 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800"><strong className="text-amber-300">{isFa ? 'جایگزین پیشنهادی:' : 'Fallback:'}</strong> {clause.fallbackText}</div>
                                                )}
                                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                                    <button type="button" onClick={() => handleClauseDecision(clause.clauseId, 'accepted')} className={`px-3 py-1 rounded text-xs font-bold cursor-pointer border ${clause.decision === 'accepted' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>{isFa ? 'تأیید متن اصلاحی' : 'Accept'}</button>
                                                    {clause.fallbackText && <button type="button" onClick={() => handleClauseDecision(clause.clauseId, 'fallback_selected')} className={`px-3 py-1 rounded text-xs font-bold cursor-pointer border ${clause.decision === 'fallback_selected' ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>{isFa ? 'استفاده از جایگزین' : 'Fallback'}</button>}
                                                    <button type="button" onClick={() => handleClauseDecision(clause.clauseId, 'rejected')} className={`px-3 py-1 rounded text-xs font-bold cursor-pointer border ${clause.decision === 'rejected' ? 'bg-rose-700 text-white border-rose-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>{isFa ? 'رد تغییر' : 'Reject'}</button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </>
                            )}
                        </div>
                    </main>
                </div>
            )}

            {/* Full-Screen Version Compare Overlay */}
            {activeSubPanel === 'compare' &&
                (isComparing || Boolean(compareReport)) &&
                (manualFsCompare || (compareRunSeq > 0 && dismissedCompareSeq !== compareRunSeq)) && (
                <div
                    className="fixed inset-0 z-[95] flex flex-col bg-slate-950 text-slate-100 animate-fadeIn"
                    dir={isFa ? 'rtl' : 'ltr'}
                >
                    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-md">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedCompareSeq(compareRunSeq);
                                    setManualFsCompare(false);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shrink-0"
                            >
                                {isFa ? 'بازگشت به نمای عادی' : 'Return to Normal View'}
                            </button>
                            <span className="text-sm font-bold text-slate-100 truncate">
                                {compareReport ? `${compareReport.docV1Name} ↔ ${compareReport.docV2Name}` : (isFa ? 'مقایسه تطبیقی دو نسخه' : 'Version Compare Report')}
                            </span>
                        </div>
                        {compareReport && (
                            <button
                                type="button"
                                onClick={handleExportBlacklineDocx}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
                            >
                                {isFa ? 'دریافت فایل ورد مقایسه' : 'Export Compare (.docx)'}
                            </button>
                        )}
                    </header>
                    <main className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6 ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}>
                        <div className="max-w-5xl mx-auto space-y-4">
                            {isComparing || !compareReport ? (
                                <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
                                    <span className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></span>
                                    <p className="text-sm font-bold text-amber-400">
                                        {isFa ? 'در حال مقایسه خط‌به‌خط و استخراج شکاف‌های دو نسخه...' : 'Running Blackline & Gap Audit...'}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 space-y-2.5">
                                        <p className="text-sm text-slate-200 leading-relaxed">{compareReport.executiveSummary}</p>
                                    </div>
                                    {compareReport.clauseChanges.map((chg, idx) => (
                                        <div key={idx} className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-2">
                                            <div className="text-sm font-bold text-slate-100">{chg.clauseTitle}</div>
                                            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs sm:text-sm leading-relaxed">
                                                {chg.v1Excerpt && <div className="text-rose-300 line-through opacity-85">{chg.v1Excerpt}</div>}
                                                {chg.v2Excerpt && <div className="text-emerald-300 font-medium">{chg.v2Excerpt}</div>}
                                            </div>
                                            <p className="text-xs text-slate-300 leading-relaxed">{chg.legalImpactAnalysis}</p>
                                        </div>
                                    ))}
                                    {compareReport.missingClauses.length > 0 && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {compareReport.missingClauses.map((gap, idx) => (
                                                <div key={idx} className="p-4 rounded-2xl border border-amber-500/35 bg-amber-950/10 space-y-2 text-xs">
                                                    <div className="font-bold text-slate-100">{gap.clauseTitle}</div>
                                                    <p className="text-slate-300 leading-relaxed">{gap.statutoryRationale}</p>
                                                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 whitespace-pre-wrap">{gap.suggestedModelClause}</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </main>
                </div>
            )}
        </div>
    );
};
