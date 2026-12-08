import React, { useEffect, useState } from 'react';
import FileSaver from 'file-saver';
import {
    CitationAuditSummary,
    Language,
    LegalCorpusEntry,
    LegalCorpusStats,
    LegalNormStatus,
    LegalNormType,
    SecurityPostureInfo,
    StoredFile,
} from '../types';
import {
    CheckIcon,
    ClipboardIcon,
    DatabaseIcon,
    DocumentTextIcon,
    FileWordIcon,
    LibraryIcon,
    MagnifyingGlassIcon,
    PlusIcon,
    ScaleIcon,
    ShieldCheckIcon,
    ShieldExclamationIcon,
    TrashIcon,
    XIcon,
} from './Icons';
import {
    CORE_VERIFIED_LEGAL_CORPUS,
    deleteCorpusEntryOnServer,
    fetchCorpusList,
    fetchSecurityPosture,
    importJsonCorpusOnServer,
    importRawCorpusTextOnServer,
    upsertCorpusEntryOnServer,
    verifyCitationsOnServer,
} from '../utils/legalCorpusEngine';
import {
    isPrivacyMaskingEnabled,
    maskSensitiveLegalIdentifiers,
    PiiMaskResult,
    setPrivacyMaskingEnabled,
    unmaskSensitiveLegalIdentifiers,
} from '../utils/privacyGuard';
import {
    ComplianceCharterDoc,
    formatCharterForExport,
    LEGAL_COMPLIANCE_CHARTERS,
} from '../utils/legalComplianceDocs';
import {
    copyTextToClipboard,
    downloadTextAsWordDocx,
    processMarkdown,
} from '../utils/markdownProcessor';

interface LegalCorpusModalProps {
    isOpen: boolean;
    onClose: () => void;
    lang: Language;
    selectedCountry?: string;
    knowledgeBaseFiles?: StoredFile[];
    initialTab?: 'corpus' | 'privacy' | 'compliance';
    onPrivacyShieldChange?: (enabled: boolean) => void;
    isAdmin?: boolean;
}

export const LegalCorpusModal: React.FC<LegalCorpusModalProps> = ({
    isOpen,
    onClose,
    lang,
    selectedCountry = 'Iran',
    knowledgeBaseFiles = [],
    initialTab = 'corpus',
    onPrivacyShieldChange,
    isAdmin = false,
}) => {
    const isFa = lang === 'fa';
    const [activeTab, setActiveTab] = useState<'corpus' | 'privacy' | 'compliance'>(initialTab);
    const [corpusSubMode, setCorpusSubMode] = useState<'browse' | 'import' | 'audit'>('browse');

    // Corpus state
    const [entries, setEntries] = useState<LegalCorpusEntry[]>(CORE_VERIFIED_LEGAL_CORPUS);
    const [stats, setStats] = useState<LegalCorpusStats | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<LegalNormType | 'all'>('all');
    const [filterStatus, setFilterStatus] = useState<LegalNormStatus | 'all'>('all');
    const [isLoadingData, setIsLoadingData] = useState(false);

    // Import sub-tab mode
    const [importMode, setImportMode] = useState<'smart_text' | 'single' | 'library' | 'json'>('smart_text');
    const [rawImportText, setRawImportText] = useState('');
    const [rawCodeName, setRawCodeName] = useState('قانون مدنی');
    const [rawDefaultType, setRawDefaultType] = useState<LegalNormType>('statute');
    const [rawDefaultStatus, setRawDefaultStatus] = useState<LegalNormStatus>('in_force');
    const [rawOfficialSource, setRawOfficialSource] = useState('qavanin.ir');

    // Single entry form
    const [singleType, setSingleType] = useState<LegalNormType>('unified_ruling');
    const [singleJurisdiction, setSingleJurisdiction] = useState(selectedCountry || 'Iran');
    const [singleCodeName, setSingleCodeName] = useState('هیئت عمومی دیوان عالی کشور');
    const [singleNumber, setSingleNumber] = useState('');
    const [singleTitle, setSingleTitle] = useState('');
    const [singleDate, setSingleDate] = useState('');
    const [singleStatus, setSingleStatus] = useState<LegalNormStatus>('in_force');
    const [singleAmendNote, setSingleAmendNote] = useState('');
    const [singleSource, setSingleSource] = useState('rrk.ir');
    const [singleKeywords, setSingleKeywords] = useState('');
    const [singleExactText, setSingleExactText] = useState('');

    // JSON bulk import
    const [bulkJsonText, setBulkJsonText] = useState('');
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Citation Audit Sandbox
    const [auditInputText, setAuditInputText] = useState('');
    const [auditResult, setAuditResult] = useState<CitationAuditSummary | null>(null);
    const [isAuditing, setIsAuditing] = useState(false);

    // Privacy Shield & Security Posture
    const [shieldEnabled, setShieldEnabled] = useState<boolean>(() => isPrivacyMaskingEnabled());
    const [posture, setPosture] = useState<SecurityPostureInfo | null>(null);
    const [piiSampleText, setPiiSampleText] = useState(
        isFa
            ? 'موکل با کد ملی ۰۰۱۳۵۴۸۹۶۲ و تلفن ۰۹۱۲۳۴۵۶۷۸۹ در پرونده کلاسه ۹۹۰۹۹۷۰۲۲۵۱۰۱۴۲۰ مطالبه وجه به شماره شبا IR062960000000100324200001 را مطرح نموده است.'
            : 'Client ID 0013548962, Phone 09123456789, Docket No. 1403-CV-8821, IBAN IR062960000000100324200001.'
    );
    const [piiPreview, setPiiPreview] = useState<PiiMaskResult | null>(null);

    // Compliance Charters
    const [selectedCharterId, setSelectedCharterId] = useState<ComplianceCharterDoc['id']>('zdr');
    const [copiedCharterId, setCopiedCharterId] = useState<string | null>(null);

    const loadAllData = async () => {
        setIsLoadingData(true);
        try {
            const [{ entries: fetchedEntries, stats: fetchedStats }, postureData] = await Promise.all([
                fetchCorpusList({
                    q: searchQuery.trim() || undefined,
                    type: filterType,
                    status: filterStatus,
                    limit: 120,
                }),
                fetchSecurityPosture(),
            ]);
            setEntries(fetchedEntries);
            if (fetchedStats) setStats(fetchedStats);
            if (postureData) {
                setPosture(postureData);
                if (!fetchedStats && postureData.corpusStats) {
                    setStats(postureData.corpusStats);
                }
            }
        } finally {
            setIsLoadingData(false);
        }
    };

    useEffect(() => {
        if (!isOpen) return;
        setActiveTab(initialTab);
        setShieldEnabled(isPrivacyMaskingEnabled());
        loadAllData();
        const onEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onEsc);
        return () => document.removeEventListener('keydown', onEsc);
    }, [isOpen, initialTab]);

    useEffect(() => {
        if (isOpen && activeTab === 'corpus' && corpusSubMode === 'browse') {
            const timer = setTimeout(() => {
                loadAllData();
            }, 180);
            return () => clearTimeout(timer);
        }
    }, [searchQuery, filterType, filterStatus]);

    if (!isOpen) return null;

    const typeLabels: Record<LegalNormType, { fa: string; en: string }> = {
        constitutional_principle: { fa: 'اصول قانون اساسی', en: 'Constitutional Principles' },
        statute: { fa: 'قوانین و مقررات', en: 'Statutes & Codes' },
        unified_ruling: { fa: 'آرای وحدت رویه', en: 'Unified Rulings' },
        advisory_opinion: { fa: 'نظریات مشورتی', en: 'Advisory Opinions' },
    };

    const statusLabels: Record<LegalNormStatus, { fa: string; en: string; colorClass: string }> = {
        in_force: { fa: 'نافذ و لازم‌الاجرا', en: 'In Force', colorClass: 'text-emerald-400' },
        amended: { fa: 'اصلاح‌شده', en: 'Amended', colorClass: 'text-amber-400' },
        repealed: { fa: 'منسوخ', en: 'Repealed', colorClass: 'text-rose-400' },
        superseded: { fa: 'جایگزین‌شده', en: 'Superseded', colorClass: 'text-rose-400' },
    };

    const handleToggleShield = (next: boolean) => {
        setShieldEnabled(next);
        setPrivacyMaskingEnabled(next);
        if (onPrivacyShieldChange) onPrivacyShieldChange(next);
    };

    const handleSmartRawImport = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!rawImportText.trim() || !rawCodeName.trim()) return;
        setIsSubmitting(true);
        setFeedback(null);
        try {
            const res = await importRawCorpusTextOnServer({
                rawText: rawImportText,
                codeName: rawCodeName.trim(),
                defaultType: rawDefaultType,
                jurisdiction: selectedCountry || 'Iran',
                officialSource: rawOfficialSource.trim() || undefined,
                defaultStatus: rawDefaultStatus,
                verifiedBy: 'admin_import',
            });
            setRawImportText('');
            setFeedback({
                type: 'success',
                text: isFa
                    ? `${res.importedCount} ماده / رأی با موفقیت تفکیک و در بانک منقح سرور ثبت شد.`
                    : `Successfully parsed & indexed ${res.importedCount} entries into server corpus.`,
            });
            await loadAllData();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err?.message || (isFa ? 'خطا در تفکیک و ثبت متن' : 'Import error') });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddSingleEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!singleCodeName.trim() || !singleNumber.trim() || !singleExactText.trim()) return;
        setIsSubmitting(true);
        setFeedback(null);
        try {
            await upsertCorpusEntryOnServer({
                type: singleType,
                jurisdiction: singleJurisdiction.trim() || 'Iran',
                codeName: singleCodeName.trim(),
                articleOrRulingNumber: singleNumber.trim(),
                title: singleTitle.trim() || undefined,
                exactText: singleExactText.trim(),
                status: singleStatus,
                effectiveDate: singleDate.trim() || undefined,
                amendedOrSupersededBy: singleAmendNote.trim() || undefined,
                officialSource: singleSource.trim() || undefined,
                keywords: singleKeywords.split(/[،,]/).map(k => k.trim()).filter(Boolean),
            });
            setSingleNumber('');
            setSingleTitle('');
            setSingleDate('');
            setSingleAmendNote('');
            setSingleKeywords('');
            setSingleExactText('');
            setFeedback({
                type: 'success',
                text: isFa ? 'رکورد با موفقیت در بانک منقح سرور ثبت شد.' : 'Entry saved to verified corpus.',
            });
            await loadAllData();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err?.message || (isFa ? 'خطا در ثبت رکورد' : 'Save failed') });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleExtractFromLibraryFile = async (file: StoredFile) => {
        if (!file.textContent) return;
        setIsSubmitting(true);
        setFeedback(null);
        try {
            const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
            const res = await importRawCorpusTextOnServer({
                rawText: file.textContent.slice(0, 250000),
                codeName: cleanTitle,
                defaultType: /وحدت\s*رویه/.test(file.textContent) ? 'unified_ruling' : 'statute',
                jurisdiction: selectedCountry || 'Iran',
                officialSource: `${isFa ? 'کتابخانه شخصی' : 'Personal Library'}: ${file.name}`,
                defaultStatus: 'in_force',
                verifiedBy: 'library_extract',
            });
            setFeedback({
                type: 'success',
                text: isFa
                    ? `${res.importedCount} ماده/بند معتبر از «${file.name}» استخراج و نمایه‌سازی شد.`
                    : `Extracted & indexed ${res.importedCount} entries from "${file.name}".`,
            });
            await loadAllData();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err?.message || (isFa ? 'خطا در استخراج از منبع' : 'Extraction error') });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleBulkJsonImport = async () => {
        if (!bulkJsonText.trim()) return;
        setIsSubmitting(true);
        setFeedback(null);
        try {
            const parsed = JSON.parse(bulkJsonText);
            const arr = Array.isArray(parsed) ? parsed : [parsed];
            const res = await importJsonCorpusOnServer(arr);
            setBulkJsonText('');
            setFeedback({
                type: 'success',
                text: isFa
                    ? `${res.importedCount} رکورد JSON با موفقیت وارد مخزن سرور شد.`
                    : `Imported ${res.importedCount} JSON records.`,
            });
            await loadAllData();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err?.message || (isFa ? 'ساختار JSON نامعتبر است.' : 'Invalid JSON') });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteEntry = async (id: string) => {
        setFeedback(null);
        try {
            await deleteCorpusEntryOnServer(id);
            await loadAllData();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err?.message || (isFa ? 'حذف انجام نشد.' : 'Delete failed') });
        }
    };

    const handleDownloadJsonTemplate = () => {
        const template = [
            {
                type: 'unified_ruling',
                jurisdiction: 'Iran',
                codeName: 'هیئت عمومی دیوان عالی کشور',
                articleOrRulingNumber: '820',
                title: 'رأی وحدت رویه شماره ۸۲۰',
                effectiveDate: '1401/05/18',
                status: 'in_force',
                officialSource: 'rrk.ir',
                keywords: ['کلیدواژه ۱', 'کلیدواژه ۲'],
                exactText: 'متن دقیق و مصوب رأی وحدت رویه از روزنامه رسمی...',
            },
        ];
        const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json;charset=utf-8' });
        FileSaver.saveAs(blob, 'kheradyar-legal-corpus-template.json');
    };

    const handleRunAuditSandbox = async () => {
        if (!auditInputText.trim()) return;
        setIsAuditing(true);
        try {
            const libSummary = knowledgeBaseFiles
                .filter(f => f.isActive !== false && f.textContent)
                .map(f => ({ name: f.name, textContent: f.textContent?.slice(0, 60000) }));
            const res = await verifyCitationsOnServer(auditInputText, selectedCountry || 'Iran', libSummary);
            setAuditResult(res);
        } finally {
            setIsAuditing(false);
        }
    };

    const selectedCharter =
        LEGAL_COMPLIANCE_CHARTERS.find(c => c.id === selectedCharterId) || LEGAL_COMPLIANCE_CHARTERS[0];
    const libraryFilesWithText = knowledgeBaseFiles.filter(f => f.textContent && f.textContent.trim().length > 0);

    return (
        <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fadeIn">
            <div
                dir={isFa ? 'rtl' : 'ltr'}
                className="w-full max-w-5xl max-h-[92vh] bg-[var(--color-bg)] border border-[var(--color-border)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex-shrink-0">
                            <ShieldCheckIcon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-black text-[var(--color-text-primary)] truncate">
                                {isFa
                                    ? 'مرکز منقح ضدتوهم، سپر محرمانگی و انطباق حقوقی'
                                    : 'Verified Legal Corpus, Privacy Shield & Compliance Center'}
                            </h2>
                            <p className="text-xs text-[var(--color-text-secondary)] truncate">
                                {isFa
                                    ? 'پایگاه نصوص و آرای وحدت رویه · گمنام‌سازی محلی داده‌های حساس · منشور ZDR و اسناد حاکمیتی'
                                    : 'Authoritative statutory & ruling registry · Reversible PII shield · Zero-Data-Retention governance'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-xl hover:bg-[var(--color-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                        aria-label={isFa ? 'بستن' : 'Close'}
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Primary 3-Track Segmented Navigation */}
                <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-b border-[var(--color-border)] bg-[var(--color-bg)]/70">
                    <button
                        type="button"
                        onClick={() => setActiveTab('corpus')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'corpus'
                                ? 'bg-amber-500 text-slate-950 shadow-sm'
                                : 'bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <ScaleIcon className="w-4 h-4" />
                        <span>{isFa ? '۱. بانک منقح قوانین و آرا (ضدتوهم)' : '1. Verified Legal Corpus'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('privacy')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'privacy'
                                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                : 'bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <ShieldCheckIcon className="w-4 h-4" />
                        <span>
                            {isFa ? '۲. سپر محرمانگی و وضعیت سرور' : '2. Privacy Shield & Server Posture'}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('compliance')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'compliance'
                                ? 'bg-blue-500 text-white shadow-sm'
                                : 'bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <DocumentTextIcon className="w-4 h-4" />
                        <span>{isFa ? '۳. مستندات حقوقی و انطباق (ZDR / DPA)' : '3. Legal & Compliance Charters'}</span>
                    </button>

                    <div className="ms-auto hidden md:flex items-center gap-2 text-[11px] text-[var(--color-text-tertiary)]">
                        <span>{isFa ? `مقیاس مخزن: ${stats?.total ?? entries.length} نص` : `${stats?.total ?? entries.length} indexed norms`}</span>
                        <span aria-hidden="true">·</span>
                        <span className={shieldEnabled ? 'text-emerald-400 font-bold' : 'text-[var(--color-text-secondary)]'}>
                            {shieldEnabled
                                ? (isFa ? 'سپر PII: فعال' : 'PII Shield: Active')
                                : (isFa ? 'سپر PII: غیرفعال' : 'PII Shield: Off')}
                        </span>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                    {/* TAB 1: VERIFIED LEGAL CORPUS */}
                    {activeTab === 'corpus' && (
                        <>
                            {/* Quiet Unboxed Editorial Metrics Row */}
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pb-3 border-b border-[var(--color-border)]">
                                <div>
                                    <span className="text-[11px] text-[var(--color-text-tertiary)] block">
                                        {isFa ? 'کل نصوص منقح' : 'Total Verified Norms'}
                                    </span>
                                    <span className="text-lg font-black text-amber-400">{stats?.total ?? entries.length}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-[var(--color-text-tertiary)] block">
                                        {isFa ? 'اصول و قوانین' : 'Statutes & Constitution'}
                                    </span>
                                    <span className="text-lg font-black text-emerald-400">
                                        {(stats?.byType.constitutional_principle ?? 0) + (stats?.byType.statute ?? 0) ||
                                            entries.filter(r => r.type === 'statute' || r.type === 'constitutional_principle').length}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-[var(--color-text-tertiary)] block">
                                        {isFa ? 'آرای وحدت رویه' : 'Unified Rulings'}
                                    </span>
                                    <span className="text-lg font-black text-blue-400">
                                        {stats?.byType.unified_ruling ?? entries.filter(r => r.type === 'unified_ruling').length}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-[var(--color-text-tertiary)] block">
                                        {isFa ? 'نظریات مشورتی' : 'Advisory Opinions'}
                                    </span>
                                    <span className="text-lg font-black text-indigo-400">
                                        {stats?.byType.advisory_opinion ?? entries.filter(r => r.type === 'advisory_opinion').length}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-[var(--color-text-tertiary)] block">
                                        {isFa ? 'هشدار منسوخ / اصلاحی' : 'Repealed / Amended'}
                                    </span>
                                    <span className="text-lg font-black text-rose-400">
                                        {stats?.repealedOrAmended ?? entries.filter(r => r.status !== 'in_force').length}
                                    </span>
                                </div>
                            </div>

                            {/* Sub-navigation for Corpus */}
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCorpusSubMode('browse')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                                        corpusSubMode === 'browse'
                                            ? 'bg-[var(--color-bg-light)] border border-amber-500/60 text-amber-400'
                                            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                    }`}
                                >
                                    <DatabaseIcon className="w-4 h-4" />
                                    <span>{isFa ? 'مرور و جستجو' : 'Browse & Search'}</span>
                                </button>
                                {isAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => setCorpusSubMode('import')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                                            corpusSubMode === 'import'
                                                ? 'bg-[var(--color-bg-light)] border border-amber-500/60 text-amber-400'
                                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                        }`}
                                    >
                                        <PlusIcon className="w-4 h-4" />
                                        <span>{isFa ? 'افزودن متن قانون / رأی وحدت رویه' : 'Import Statutes & Rulings'}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setCorpusSubMode('audit')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                                        corpusSubMode === 'audit'
                                            ? 'bg-[var(--color-bg-light)] border border-amber-500/60 text-amber-400'
                                            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                    }`}
                                >
                                    <ShieldCheckIcon className="w-4 h-4" />
                                    <span>{isFa ? 'آزمایشگر راستی‌آزمایی استنادات' : 'Citation Verifier Sandbox'}</span>
                                </button>
                                {!isAdmin && (
                                    <span className="ms-auto text-[11px] text-[var(--color-text-tertiary)]">
                                        {isFa ? 'حالت مشاهده عمومی (اسناد شخصی در کتابخانه شخصی)' : 'Read-only public corpus (upload yours in Personal Library)'}
                                    </span>
                                )}
                            </div>

                            {corpusSubMode === 'browse' && (
                                <div className="space-y-4">
                                    <div className="flex flex-col sm:flex-row gap-2.5">
                                        <div className="relative flex-1">
                                            <MagnifyingGlassIcon className="w-4 h-4 text-[var(--color-text-tertiary)] absolute top-1/2 -translate-y-1/2 start-3" />
                                            <input
                                                type="text"
                                                value={searchQuery}
                                                onChange={e => setSearchQuery(e.target.value)}
                                                placeholder={isFa ? 'جستجو با شماره ماده، شماره رأی وحدت رویه، کلیدواژه یا متن...' : 'Search by article, ruling number, keyword, or text...'}
                                                className="w-full ps-9 pe-3 py-2 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] outline-none focus:border-amber-400"
                                            />
                                        </div>
                                        <select
                                            value={filterType}
                                            onChange={e => setFilterType(e.target.value as LegalNormType | 'all')}
                                            className="px-3 py-2 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-primary)] outline-none focus:border-amber-400"
                                        >
                                            <option value="all">{isFa ? 'همه انواع هنجار' : 'All Norm Types'}</option>
                                            <option value="constitutional_principle">{typeLabels.constitutional_principle[lang]}</option>
                                            <option value="statute">{typeLabels.statute[lang]}</option>
                                            <option value="unified_ruling">{typeLabels.unified_ruling[lang]}</option>
                                            <option value="advisory_opinion">{typeLabels.advisory_opinion[lang]}</option>
                                        </select>
                                        <select
                                            value={filterStatus}
                                            onChange={e => setFilterStatus(e.target.value as LegalNormStatus | 'all')}
                                            className="px-3 py-2 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-primary)] outline-none focus:border-amber-400"
                                        >
                                            <option value="all">{isFa ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
                                            <option value="in_force">{statusLabels.in_force[lang]}</option>
                                            <option value="amended">{statusLabels.amended[lang]}</option>
                                            <option value="repealed">{statusLabels.repealed[lang]}</option>
                                            <option value="superseded">{statusLabels.superseded[lang]}</option>
                                        </select>
                                    </div>

                                    {isLoadingData ? (
                                        <div className="text-center py-8 text-xs text-[var(--color-text-secondary)]">
                                            {isFa ? 'در حال بارگذاری مخزن منقح...' : 'Loading verified corpus...'}
                                        </div>
                                    ) : entries.length === 0 ? (
                                        <div className="text-center py-8 rounded-2xl border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-secondary)] space-y-2">
                                            <p>{isFa ? 'موردی با این فیلتر یافت نشد.' : 'No entries matched your filter.'}</p>
                                            {isAdmin && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCorpusSubMode('import')}
                                                    className="text-amber-400 font-bold hover:underline cursor-pointer"
                                                >
                                                    {isFa ? '+ ورود متن قانون یا رأی وحدت رویه' : '+ Import statutes or unified rulings'}
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {entries.map(entry => {
                                                const statusMeta = statusLabels[entry.status] || statusLabels.in_force;
                                                return (
                                                    <div
                                                        key={entry.id}
                                                        className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] hover:border-amber-400/40 transition-colors"
                                                    >
                                                        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                                                            <div className="min-w-0">
                                                                <h3 className="text-xs sm:text-sm font-black text-amber-400">
                                                                    {entry.title}
                                                                </h3>
                                                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--color-text-tertiary)] mt-0.5">
                                                                    <span>{typeLabels[entry.type]?.[lang] || entry.type}</span>
                                                                    <span aria-hidden="true">·</span>
                                                                    <span>{entry.codeName}</span>
                                                                    {entry.effectiveDate && (
                                                                        <>
                                                                            <span aria-hidden="true">·</span>
                                                                            <span className="font-mono">{entry.effectiveDate}</span>
                                                                        </>
                                                                    )}
                                                                    <span aria-hidden="true">·</span>
                                                                    <span className={`font-bold ${statusMeta.colorClass}`}>
                                                                        {statusMeta[lang]}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 flex-shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => copyTextToClipboard(`${entry.title}\n${entry.exactText}`)}
                                                                    className="p-1.5 rounded-lg hover:bg-[var(--color-bg)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                                                                    title={isFa ? 'کپی متن رسمی' : 'Copy verbatim text'}
                                                                >
                                                                    <ClipboardIcon className="w-3.5 h-3.5" />
                                                                </button>
                                                                {isAdmin && entry.verifiedBy !== 'core_anchor' && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDeleteEntry(entry.id)}
                                                                        className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--color-text-tertiary)] hover:text-rose-400 cursor-pointer"
                                                                        title={isFa ? 'حذف از مخزن' : 'Delete entry'}
                                                                    >
                                                                        <TrashIcon className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--color-text-primary)]">
                                                            «{entry.exactText}»
                                                        </p>
                                                        {entry.amendedOrSupersededBy && (
                                                            <p className="text-[11px] text-amber-400 mt-1.5">
                                                                {isFa ? `تذکر وضعیت: ${entry.amendedOrSupersededBy}` : `Note: ${entry.amendedOrSupersededBy}`}
                                                            </p>
                                                        )}
                                                        <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[var(--color-border)]/60 text-[10px] text-[var(--color-text-tertiary)]">
                                                            <span>
                                                                {isFa ? 'مرجع:' : 'Source:'} {entry.officialSource || '—'} · {entry.jurisdiction}
                                                            </span>
                                                            {entry.keywords.length > 0 && (
                                                                <span>{entry.keywords.slice(0, 5).join(' · ')}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {isAdmin && corpusSubMode === 'import' && (
                                <div className="space-y-4">
                                    {feedback && (
                                        <div
                                            className={`rounded-xl p-3 text-xs font-bold border ${
                                                feedback.type === 'success'
                                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                            }`}
                                        >
                                            {feedback.text}
                                        </div>
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setImportMode('smart_text')}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                                importMode === 'smart_text'
                                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                                    : 'bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                            }`}
                                        >
                                            {isFa ? 'تجزیه هوشمند متن قانون / آرا' : 'Smart Bulk Text Parser'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setImportMode('library')}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                                importMode === 'library'
                                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                                    : 'bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                            }`}
                                        >
                                            {isFa ? `استخراج از کتابخانه شخصی (${libraryFilesWithText.length})` : `Extract from Library (${libraryFilesWithText.length})`}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setImportMode('single')}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                                importMode === 'single'
                                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                                    : 'bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                            }`}
                                        >
                                            {isFa ? 'ثبت تکی دقیق' : 'Single Entry'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setImportMode('json')}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                                importMode === 'json'
                                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                                    : 'bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                            }`}
                                        >
                                            {isFa ? 'ورود دسته‌ای JSON' : 'Bulk JSON'}
                                        </button>
                                    </div>

                                    {importMode === 'smart_text' && (
                                        <form onSubmit={handleSmartRawImport} className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                            <h3 className="text-sm font-black text-[var(--color-text-primary)]">
                                                {isFa ? 'چسباندن متن کامل قانون یا آرای وحدت رویه (تفکیک خودکار مواد)' : 'Paste Raw Statute or Unified Rulings (Auto-Splitter)'}
                                            </h3>
                                            <p className="text-[11px] text-[var(--color-text-secondary)]">
                                                {isFa
                                                    ? 'متن رسمی را از سایت qavanin.ir یا rrk.ir کپی کنید؛ موتور سامانه سرصفحه‌های «ماده ...»، «اصل ...»، «رأی وحدت رویه شماره ...» و «نظریه مشورتی ...» را به صورت خودکار تفکیک و وضعیت نسخ صریح داخل متن را تشخیص می‌دهد.'
                                                    : 'Paste authoritative text from official portals. The parser automatically splits articles, rulings, and advisory opinions and detects explicit repeal tags.'}
                                            </p>
                                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                                                <input
                                                    type="text"
                                                    required
                                                    value={rawCodeName}
                                                    onChange={e => setRawCodeName(e.target.value)}
                                                    placeholder={isFa ? 'نام قانون / مرجع (مثلاً قانون تجارت)' : 'Code / Authority Name'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                                <select
                                                    value={rawDefaultType}
                                                    onChange={e => setRawDefaultType(e.target.value as LegalNormType)}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                >
                                                    <option value="statute">{typeLabels.statute[lang]}</option>
                                                    <option value="unified_ruling">{typeLabels.unified_ruling[lang]}</option>
                                                    <option value="advisory_opinion">{typeLabels.advisory_opinion[lang]}</option>
                                                    <option value="constitutional_principle">{typeLabels.constitutional_principle[lang]}</option>
                                                </select>
                                                <select
                                                    value={rawDefaultStatus}
                                                    onChange={e => setRawDefaultStatus(e.target.value as LegalNormStatus)}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                >
                                                    <option value="in_force">{statusLabels.in_force[lang]}</option>
                                                    <option value="amended">{statusLabels.amended[lang]}</option>
                                                    <option value="repealed">{statusLabels.repealed[lang]}</option>
                                                </select>
                                                <input
                                                    type="text"
                                                    value={rawOfficialSource}
                                                    onChange={e => setRawOfficialSource(e.target.value)}
                                                    placeholder={isFa ? 'منبع رسمی (مثلاً qavanin.ir)' : 'Official Source'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                            </div>
                                            <textarea
                                                required
                                                rows={6}
                                                value={rawImportText}
                                                onChange={e => setRawImportText(e.target.value)}
                                                placeholder={isFa ? 'ماده ۲۱۹- عقودی که بر طبق قانون واقع شده باشد...\nماده ۲۲۰- عقود نه فقط متعاملین را...' : 'Article 1 - ...\nArticle 2 - ...'}
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] leading-relaxed"
                                            />
                                            <button
                                                type="submit"
                                                disabled={isSubmitting || !rawImportText.trim()}
                                                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
                                            >
                                                {isSubmitting
                                                    ? (isFa ? 'در حال تفکیک و نمایه‌سازی...' : 'Parsing & Indexing...')
                                                    : (isFa ? 'تفکیک خودکار و ثبت در مخزن ضدتوهم' : 'Auto-Split & Persist to Corpus')}
                                            </button>
                                        </form>
                                    )}

                                    {importMode === 'library' && (
                                        <div className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                            <div className="flex items-center gap-2">
                                                <LibraryIcon className="w-4 h-4 text-amber-400" />
                                                <h3 className="text-sm font-black text-[var(--color-text-primary)]">
                                                    {isFa ? 'استخراج مواد و آرا از فایل‌های کتابخانه شخصی' : 'Extract Norms from Personal Library Files'}
                                                </h3>
                                            </div>
                                            {libraryFilesWithText.length === 0 ? (
                                                <p className="text-xs text-[var(--color-text-secondary)]">
                                                    {isFa
                                                        ? 'هنوز فایلی با متن استخراج‌شده در کتابخانه شخصی شما بارگذاری نشده است. می‌توانید مجموعه‌های قوانین یا آرا را در «کتابخانه و منابع پژوهشی» بارگذاری و با یک کلیک وارد بانک منقح کنید.'
                                                        : 'No extracted text files found in your Personal Library yet.'}
                                                </p>
                                            ) : (
                                                <div className="space-y-2">
                                                    {libraryFilesWithText.map(f => (
                                                        <div key={f.name} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                                                            <div className="min-w-0">
                                                                <div className="text-xs font-bold text-[var(--color-text-primary)] truncate">{f.name}</div>
                                                                <div className="text-[10px] text-[var(--color-text-tertiary)]">
                                                                    {Math.round((f.textContent?.length || 0) / 1000).toLocaleString()}K {isFa ? 'کاراکتر آماده تفکیک' : 'chars ready'}
                                                                </div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                disabled={isSubmitting}
                                                                onClick={() => handleExtractFromLibraryFile(f)}
                                                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex-shrink-0"
                                                            >
                                                                {isFa ? 'نمایه‌سازی در مخزن' : 'Index into Corpus'}
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {importMode === 'single' && (
                                        <form onSubmit={handleAddSingleEntry} className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                            <h3 className="text-sm font-black text-[var(--color-text-primary)]">
                                                {isFa ? 'ثبت تکی مقرره یا رأی وحدت رویه مستند' : 'Add Single Verified Statute or Ruling'}
                                            </h3>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <select
                                                    value={singleType}
                                                    onChange={e => setSingleType(e.target.value as LegalNormType)}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                >
                                                    <option value="unified_ruling">{typeLabels.unified_ruling[lang]}</option>
                                                    <option value="statute">{typeLabels.statute[lang]}</option>
                                                    <option value="advisory_opinion">{typeLabels.advisory_opinion[lang]}</option>
                                                    <option value="constitutional_principle">{typeLabels.constitutional_principle[lang]}</option>
                                                </select>
                                                <input
                                                    type="text"
                                                    required
                                                    value={singleNumber}
                                                    onChange={e => setSingleNumber(e.target.value)}
                                                    placeholder={isFa ? 'شماره ماده یا رأی (مثلاً ۸۲۰) *' : 'Article / Ruling No. *'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                                <select
                                                    value={singleStatus}
                                                    onChange={e => setSingleStatus(e.target.value as LegalNormStatus)}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                >
                                                    <option value="in_force">{statusLabels.in_force[lang]}</option>
                                                    <option value="amended">{statusLabels.amended[lang]}</option>
                                                    <option value="repealed">{statusLabels.repealed[lang]}</option>
                                                    <option value="superseded">{statusLabels.superseded[lang]}</option>
                                                </select>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                                <input
                                                    type="text"
                                                    required
                                                    value={singleCodeName}
                                                    onChange={e => setSingleCodeName(e.target.value)}
                                                    placeholder={isFa ? 'نام قانون / مرجع *' : 'Code / Authority *'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                                <input
                                                    type="text"
                                                    value={singleTitle}
                                                    onChange={e => setSingleTitle(e.target.value)}
                                                    placeholder={isFa ? 'عنوان کامل (اختیاری)' : 'Full Title (optional)'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                                <input
                                                    type="text"
                                                    value={singleDate}
                                                    onChange={e => setSingleDate(e.target.value)}
                                                    placeholder={isFa ? 'تاریخ تصویب (اختیاری)' : 'Effective Date'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                                <input
                                                    type="text"
                                                    value={singleJurisdiction}
                                                    onChange={e => setSingleJurisdiction(e.target.value)}
                                                    placeholder={isFa ? 'قلمرو (پیش‌فرض Iran)' : 'Jurisdiction'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <input
                                                    type="text"
                                                    value={singleSource}
                                                    onChange={e => setSingleSource(e.target.value)}
                                                    placeholder={isFa ? 'منبع رسمی (rrk.ir / qavanin.ir)' : 'Official Source'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                                <input
                                                    type="text"
                                                    value={singleKeywords}
                                                    onChange={e => setSingleKeywords(e.target.value)}
                                                    placeholder={isFa ? 'کلیدواژه‌ها (با ویرگول)' : 'Keywords (comma-separated)'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                                <input
                                                    type="text"
                                                    value={singleAmendNote}
                                                    onChange={e => setSingleAmendNote(e.target.value)}
                                                    placeholder={isFa ? 'توضیح نسخ یا اصلاح (در صورت وجود)' : 'Repeal / amendment note'}
                                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                />
                                            </div>
                                            <textarea
                                                required
                                                rows={3}
                                                value={singleExactText}
                                                onChange={e => setSingleExactText(e.target.value)}
                                                placeholder={isFa ? 'متن مصوب و دقیق ماده قانونی یا رأی وحدت رویه...' : 'Exact verbatim legal norm text...'}
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] leading-relaxed"
                                            />
                                            <button
                                                type="submit"
                                                disabled={isSubmitting}
                                                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
                                            >
                                                {isSubmitting ? (isFa ? 'در حال ثبت...' : 'Saving...') : (isFa ? 'ثبت در مخزن سرور' : 'Save Entry')}
                                            </button>
                                        </form>
                                    )}

                                    {importMode === 'json' && (
                                        <div className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <h3 className="text-sm font-black text-[var(--color-text-primary)]">
                                                        {isFa ? 'ورود دسته‌ای دیتاست آرای وحدت رویه و قوانین (JSON)' : 'Bulk JSON Dataset Import'}
                                                    </h3>
                                                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                                                        {isFa ? 'آرایه JSON شامل فیلدهای استاندارد را جایگذاری کنید.' : 'Paste a JSON array matching the corpus schema.'}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleDownloadJsonTemplate}
                                                    className="px-3 py-1.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-amber-400 text-xs font-bold text-amber-400 cursor-pointer"
                                                >
                                                    {isFa ? 'دانلود الگوی JSON' : 'Download JSON Template'}
                                                </button>
                                            </div>
                                            <textarea
                                                rows={5}
                                                value={bulkJsonText}
                                                onChange={e => setBulkJsonText(e.target.value)}
                                                dir="ltr"
                                                placeholder='[{"type":"unified_ruling","codeName":"هیئت عمومی دیوان عالی کشور","articleOrRulingNumber":"820","status":"in_force","exactText":"..."}]'
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs font-mono text-[var(--color-text-primary)]"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleBulkJsonImport}
                                                disabled={isSubmitting || !bulkJsonText.trim()}
                                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                                            >
                                                {isFa ? 'بارگذاری و نمایه‌سازی دسته‌ای' : 'Import JSON Entries'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {corpusSubMode === 'audit' && (
                                <div className="space-y-4">
                                    <div className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                                            {isFa
                                                ? 'متن لایحه، دادنامه یا پاسخ حقوقی را وارد کنید تا ارجاعات قانونی و آرای وحدت رویه با بانک منقح سرور و کتابخانه شخصی شما تطبیق قطعی داده شوند:'
                                                : 'Paste legal prose to cross-check citations deterministically against the verified server corpus and your Personal Library:'}
                                        </p>
                                        <textarea
                                            rows={5}
                                            value={auditInputText}
                                            onChange={e => setAuditInputText(e.target.value)}
                                            placeholder={isFa ? 'مثلاً: مستند به ماده ۱۹۰ قانون مدنی و اصل ۱۶۶ قانون اساسی و رأی وحدت رویه شماره ۸۱۰...' : 'Paste text containing statutory or ruling citations...'}
                                            className="w-full px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] leading-relaxed"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleRunAuditSandbox}
                                            disabled={!auditInputText.trim() || isAuditing}
                                            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
                                        >
                                            {isAuditing
                                                ? (isFa ? 'در حال ممیزی...' : 'Verifying...')
                                                : (isFa ? 'اجرای راستی‌آزمایی قطعی استنادات' : 'Run Citation Verification')}
                                        </button>
                                    </div>

                                    {auditResult && (
                                        <div className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                            <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                                                <span className="text-[var(--color-text-primary)]">
                                                    {isFa ? `شناسایی‌شده: ${auditResult.totalCitationsDetected}` : `Detected: ${auditResult.totalCitationsDetected}`}
                                                </span>
                                                <span aria-hidden="true">·</span>
                                                <span className="text-emerald-400">
                                                    {isFa ? `تأییدشده و نافذ: ${auditResult.verifiedCount}` : `Verified In-Force: ${auditResult.verifiedCount}`}
                                                </span>
                                                <span aria-hidden="true">·</span>
                                                <span className="text-rose-400">
                                                    {isFa ? `هشدار نسخ/اصلاح: ${auditResult.warningCount}` : `Warnings: ${auditResult.warningCount}`}
                                                </span>
                                                <span aria-hidden="true">·</span>
                                                <span className="text-amber-400">
                                                    {isFa ? `نیازمند تطبیق با روزنامه رسمی: ${auditResult.unverifiedExternalCount}` : `Check Official Gazette: ${auditResult.unverifiedExternalCount}`}
                                                </span>
                                            </div>

                                            <div className="space-y-2">
                                                {auditResult.items.length === 0 ? (
                                                    <p className="text-xs text-[var(--color-text-secondary)]">
                                                        {isFa ? 'استناد صریحی به شماره ماده یا رأی وحدت رویه در متن یافت نشد.' : 'No explicit numbered statutory or ruling citations detected.'}
                                                    </p>
                                                ) : (
                                                    auditResult.items.map((item, idx) => (
                                                        <div key={idx} className="rounded-xl p-3 bg-[var(--color-bg)] border border-[var(--color-border)] flex items-start gap-2.5">
                                                            {item.verdict === 'verified_in_force' ? (
                                                                <CheckIcon className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                                            ) : item.verdict === 'warning_amended_or_repealed' ? (
                                                                <ShieldExclamationIcon className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                                                            ) : (
                                                                <DocumentTextIcon className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                                                            )}
                                                            <div className="min-w-0 flex-1 space-y-1">
                                                                <div className="text-xs font-bold text-[var(--color-text-primary)]">
                                                                    {item.rawCitation}
                                                                </div>
                                                                <div className="text-[11px] text-[var(--color-text-secondary)]">
                                                                    {isFa ? item.noteFa : item.noteEn}
                                                                </div>
                                                                {item.matchedEntry && (
                                                                    <div className="text-[11px] text-[var(--color-text-tertiary)] pt-1 border-t border-[var(--color-border)]/50">
                                                                        «{item.matchedEntry.exactText}»
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {/* TAB 2: PRIVACY SHIELD & ZDR SERVER POSTURE */}
                    {activeTab === 'privacy' && (
                        <div className="space-y-5">
                            {/* Client-Side Privacy Shield Toggle */}
                            <div className="rounded-xl p-4 sm:p-5 bg-[var(--color-bg-light)] border border-[var(--color-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <h3 className="text-sm font-black text-[var(--color-text-primary)]">
                                        {isFa
                                            ? 'سپر محرمانگی و گمنام‌سازی محلی داده‌های حساس (Client-Side PII Redaction)'
                                            : 'Client-Side Reversible PII & Docket Redaction Shield'}
                                    </h3>
                                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                                        {isFa
                                            ? 'در صورت فعال‌سازی، پیش از ارسال هر پیام به درگاه هوش مصنوعی، کدهای ملی، شماره شبا، کارت بانکی، تلفن همراه، ایمیل و شماره پرونده/دادنامه به صورت محلی در مرورگر به برچسب‌های امن تبدیل شده و پس از دریافت پاسخ فقط در مرورگر شما بازیابی می‌شوند.'
                                            : 'When enabled, National IDs, IBANs, bank cards, phone numbers, emails, and docket numbers are masked in the browser before transmission and restored locally.'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleToggleShield(!shieldEnabled)}
                                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex-shrink-0 ${
                                        shieldEnabled
                                            ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                            : 'bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                    }`}
                                >
                                    {shieldEnabled
                                        ? (isFa ? '✓ سپر محرمانگی فعال است' : '✓ Privacy Shield Active')
                                        : (isFa ? 'فعال‌سازی سپر محرمانگی' : 'Enable Privacy Shield')}
                                </button>
                            </div>

                            {/* Live Redaction Tester */}
                            <div className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                <h3 className="text-sm font-black text-[var(--color-text-primary)]">
                                    {isFa ? 'آزمایش زنده گمنام‌سازی پیش از ارسال به سرور' : 'Interactive Pre-Transmission Redaction Preview'}
                                </h3>
                                <textarea
                                    rows={3}
                                    value={piiSampleText}
                                    onChange={e => setPiiSampleText(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                />
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setPiiPreview(maskSensitiveLegalIdentifiers(piiSampleText))}
                                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                                    >
                                        {isFa ? 'شبیه‌سازی ماسک‌گذاری محلی' : 'Preview Local Redaction'}
                                    </button>
                                </div>
                                {piiPreview && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                                        <div className="rounded-xl p-3 bg-[var(--color-bg)] border border-[var(--color-border)] space-y-1">
                                            <div className="text-[11px] font-bold text-amber-400">
                                                {isFa ? `متن ارسالی به هوش مصنوعی (${piiPreview.maskedCount} شناسه پنهان شد):` : `Payload Sent to AI (${piiPreview.maskedCount} masked):`}
                                            </div>
                                            <p className="text-xs text-[var(--color-text-primary)] leading-relaxed">{piiPreview.maskedText}</p>
                                        </div>
                                        <div className="rounded-xl p-3 bg-[var(--color-bg)] border border-[var(--color-border)] space-y-1">
                                            <div className="text-[11px] font-bold text-emerald-400">
                                                {isFa ? 'متن بازیابی‌شده در مرورگر شما:' : 'Restored Locally in Browser:'}
                                            </div>
                                            <p className="text-xs text-[var(--color-text-primary)] leading-relaxed">
                                                {unmaskSensitiveLegalIdentifiers(piiPreview.maskedText, piiPreview.replacements)}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Live Server Security Posture */}
                            <div className="rounded-xl p-4 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-3">
                                <h3 className="text-sm font-black text-[var(--color-text-primary)]">
                                    {isFa ? 'وضعیت لحظه‌ای امنیت و عدم نگهداری داده در سرور (ZDR Posture)' : 'Live Server Zero-Data-Retention Posture'}
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                                    <div className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                                        <div className="text-[11px] text-[var(--color-text-tertiary)]">{isFa ? 'حالت نگهداری در سرور' : 'Server Data Retention'}</div>
                                        <div className="font-bold text-emerald-400 mt-0.5">
                                            {posture?.zeroRetentionMode ? (isFa ? 'فرّار و بدون ذخیره‌سازی متن' : 'Strict Ephemeral (ZDR)') : '—'}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                                        <div className="text-[11px] text-[var(--color-text-tertiary)]">{isFa ? 'ثبت پرامپت و اسناد روی دیسک' : 'Disk Prompt Logging'}</div>
                                        <div className="font-bold text-emerald-400 mt-0.5">
                                            {posture?.noDiskPromptLogging ? (isFa ? 'مطلقاً غیرفعال (۰ فایل)' : 'Disabled (Zero Logs)') : '—'}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                                        <div className="text-[11px] text-[var(--color-text-tertiary)]">{isFa ? 'عمر بافر موقت فایل‌های حجیم' : 'Chunk Buffer RAM TTL'}</div>
                                        <div className="font-bold text-[var(--color-text-primary)] mt-0.5">
                                            {posture ? `${posture.chunkBufferTtlSeconds} ${isFa ? 'ثانیه (پاک‌سازی خودکار)' : 'seconds auto-purge'}` : '120s'}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                                        <div className="text-[11px] text-[var(--color-text-tertiary)]">{isFa ? 'انزوای کلیدهای API' : 'API Key Isolation'}</div>
                                        <div className="font-bold text-emerald-400 mt-0.5">
                                            {posture?.serverSideProxyOnly ? (isFa ? 'پروکسی اختصاصی سمت سرور' : 'Server-Side Proxy Only') : '—'}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                                        <div className="text-[11px] text-[var(--color-text-tertiary)]">{isFa ? 'سرآیندهای امنیت HTTP' : 'HTTP Privacy Headers'}</div>
                                        <div className="font-bold text-emerald-400 mt-0.5">
                                            {posture?.securityHeadersActive ? 'no-store · no-referrer · nosniff' : '—'}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                                        <div className="text-[11px] text-[var(--color-text-tertiary)]">{isFa ? 'درگاه‌های فعال سرور' : 'Active AI Gateways'}</div>
                                        <div className="font-bold text-[var(--color-text-primary)] mt-0.5">
                                            {posture
                                                ? (posture.activeProviders?.gemini
                                                    ? 'Google Gemini 4 (Proxy Active)'
                                                    : (isFa ? 'کلید شخصی Google Gemini (BYOK)' : 'Personal Google Gemini Key (BYOK)'))
                                                : '—'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 3: LEGAL COMPLIANCE CHARTERS */}
                    {activeTab === 'compliance' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                {LEGAL_COMPLIANCE_CHARTERS.map(doc => (
                                    <button
                                        key={doc.id}
                                        type="button"
                                        onClick={() => setSelectedCharterId(doc.id)}
                                        className={`p-3 rounded-xl border text-start transition-all cursor-pointer ${
                                            selectedCharterId === doc.id
                                                ? 'bg-blue-500/15 border-blue-500/50 text-[var(--color-text-primary)]'
                                                : 'bg-[var(--color-bg-light)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                        }`}
                                    >
                                        <div className="text-xs font-black">{isFa ? doc.titleFa : doc.titleEn}</div>
                                        <div className="text-[10px] text-[var(--color-text-tertiary)] mt-1 line-clamp-2">
                                            {isFa ? doc.subtitleFa : doc.subtitleEn}
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <div className="rounded-xl p-5 bg-[var(--color-bg-light)] border border-[var(--color-border)] space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-border)]">
                                    <div>
                                        <h3 className="text-sm sm:text-base font-black text-[var(--color-text-primary)]">
                                            {isFa ? selectedCharter.titleFa : selectedCharter.titleEn}
                                        </h3>
                                        <p className="text-xs text-[var(--color-text-secondary)]">
                                            {isFa ? selectedCharter.subtitleFa : selectedCharter.subtitleEn}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                await copyTextToClipboard(formatCharterForExport(selectedCharter, lang));
                                                setCopiedCharterId(selectedCharter.id);
                                                setTimeout(() => setCopiedCharterId(null), 1800);
                                            }}
                                            className="px-3 py-1.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-blue-400 text-xs font-bold text-[var(--color-text-primary)] flex items-center gap-1.5 cursor-pointer"
                                        >
                                            {copiedCharterId === selectedCharter.id ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                                            <span>{copiedCharterId === selectedCharter.id ? (isFa ? 'کپی شد' : 'Copied') : (isFa ? 'کپی متن سند' : 'Copy')}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                downloadTextAsWordDocx(
                                                    formatCharterForExport(selectedCharter, lang),
                                                    `kheradyar-${selectedCharter.id}-charter.docx`,
                                                    lang
                                                )
                                            }
                                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <FileWordIcon className="w-3.5 h-3.5" />
                                            <span>{isFa ? 'دریافت فایل Word' : 'Export Word (.docx)'}</span>
                                        </button>
                                    </div>
                                </div>

                                <div
                                    className="prose-content text-xs sm:text-sm leading-relaxed text-[var(--color-text-primary)]"
                                    dangerouslySetInnerHTML={{
                                        __html: processMarkdown(isFa ? selectedCharter.bodyFa : selectedCharter.bodyEn),
                                    }}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LegalCorpusModal;
