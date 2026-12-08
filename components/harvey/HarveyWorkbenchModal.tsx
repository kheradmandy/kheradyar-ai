import React, { useState, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import type {
    Language,
    ResponseMode,
    ResponseLanguage,
    InputDocumentLanguage,
    MatterVault,
    VaultDocument,
    ReviewTable,
    MatterMemoryProfile,
    StoredFile,
} from '../../types';
import { countries, RESPONSE_LANGUAGES } from '../../constants';
import { generateUUID } from '../../utils/uuid';
import {
    listMatterVaults,
    saveMatterVault,
    deleteMatterVault,
    listVaultDocuments,
    listReviewTables,
    listMatterMemories,
    appendCommandAudit,
} from '../../services/harveyDb';
import { LegalVaultAndReviewTable } from './LegalVaultAndReviewTable';
import { WorkflowBuilderView } from './WorkflowBuilderView';
import { PlaybookRedlinerView } from './PlaybookRedlinerView';
import { MatterIntelligenceView } from './MatterIntelligenceView';
import { GroundingAndGovernanceView } from './GroundingAndGovernanceView';
import { sortVaultDocuments } from '../../utils/vaultDocClassifier';
import { EnterpriseWorkbenchIcon, HomeIcon, XIcon, InsightGuideIcon, BookIcon, SparklesIcon, PencilIcon, TrashIcon, CheckIcon } from '../Icons';

export type EnterpriseWorkbenchTab = 'vault' | 'workflows' | 'playbooks' | 'intelligence' | 'governance';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onGoHome?: () => void;
    onTriggerDetailedTutorial?: (toolKey: string, subToolKey: string | null, title: string) => void;
    lang: Language;
    responseMode?: ResponseMode;
    userId: string;
    selectedCountry: string;
    setSelectedCountry: (c: string) => void;
    responseLanguage: ResponseLanguage;
    setResponseLanguage: (rl: ResponseLanguage) => void;
    inputDocLanguage: InputDocumentLanguage;
    setInputDocLanguage: (idl: InputDocumentLanguage) => void;
    knowledgeBaseFiles: StoredFile[];
    initialTab?: EnterpriseWorkbenchTab;
}

export const HarveyWorkbenchModal: React.FC<Props> = ({
    isOpen,
    onClose,
    onGoHome,
    onTriggerDetailedTutorial,
    lang,
    responseMode = 'judicial',
    userId,
    selectedCountry,
    setSelectedCountry,
    responseLanguage,
    setResponseLanguage,
    inputDocLanguage,
    setInputDocLanguage,
    knowledgeBaseFiles,
    initialTab = 'vault',
}) => {
    const isFa = lang === 'fa';
    const isResearchMode = responseMode === 'academic';
    const [activeTab, setActiveTab] = useState<EnterpriseWorkbenchTab>(initialTab);
    const [showTutorial, setShowTutorial] = useState(false);
    const [vaults, setVaults] = useState<MatterVault[]>([]);
    const [activeVaultId, setActiveVaultId] = useState<string>('');
    const [docs, setDocs] = useState<VaultDocument[]>([]);
    const [tables, setTables] = useState<ReviewTable[]>([]);
    const [memories, setMemories] = useState<MatterMemoryProfile[]>([]);

    const [showNewMatterBar, setShowNewMatterBar] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newClient, setNewClient] = useState('');
    const [newOpposing, setNewOpposing] = useState('');

    const [isEditingMatterTitle, setIsEditingMatterTitle] = useState(false);
    const [editMatterTitleInput, setEditMatterTitleInput] = useState('');
    const [confirmDeleteMatterId, setConfirmDeleteMatterId] = useState<string | null>(null);
    const [isMutatingMatter, setIsMutatingMatter] = useState(false);

    useEffect(() => {
        if (isOpen && initialTab) {
            setActiveTab(initialTab);
        }
    }, [isOpen, initialTab]);

    const refreshData = useCallback(async (preferredVaultId?: string) => {
        if (!userId) return;
        const vList = await listMatterVaults(userId);
        setVaults(vList);

        const targetId = preferredVaultId !== undefined ? preferredVaultId : activeVaultId;
        const chosenId = targetId && vList.some((v) => v.id === targetId) ? targetId : vList[0]?.id || '';
        if (chosenId !== activeVaultId) setActiveVaultId(chosenId);

        if (chosenId) {
            const [dList, tList, mList] = await Promise.all([
                listVaultDocuments(userId, chosenId),
                listReviewTables(userId, chosenId),
                listMatterMemories(userId),
            ]);
            setDocs(sortVaultDocuments(dList, 'canonical'));
            setTables(tList);
            setMemories(mList);
        } else {
            setDocs([]);
            setTables([]);
            setMemories(await listMatterMemories(userId));
        }
    }, [userId, activeVaultId]);

    useEffect(() => {
        if (isOpen) {
            refreshData();
        }
    }, [isOpen, refreshData]);

    useEffect(() => {
        setIsEditingMatterTitle(false);
        setConfirmDeleteMatterId(null);
    }, [activeVaultId]);

    const handleCreateVault = async (title: string, clientName: string, opposingParty: string) => {
        const now = Date.now();
        const matterCode = `KY-${new Date().getFullYear()}-${String(vaults.length + 1).padStart(3, '0')}`;
        const created: MatterVault = {
            id: generateUUID(),
            userId,
            matterCode,
            title,
            jurisdiction: selectedCountry,
            clientName: clientName || undefined,
            opposingParty: opposingParty || undefined,
            viewOnlyRestricted: false,
            ethicalWall: {
                enabled: false,
                restrictedPrincipals: [],
                authorizedReviewers: [],
                wallReason: '',
                updatedAt: now,
            },
            documentCount: 0,
            createdAt: now,
            updatedAt: now,
        };
        await saveMatterVault(created);
        await appendCommandAudit({
            userId,
            vaultId: created.id,
            vaultTitle: created.title,
            actionType: 'vault_created',
            summary: isResearchMode
                ? (isFa
                    ? `خزانه پژوهشی «${created.title}» (${matterCode}) با قلمرو ${selectedCountry} ایجاد شد.`
                    : `Created Research Vault "${created.title}" (${matterCode}) under ${selectedCountry}.`)
                : (isFa
                    ? `خزانه پرونده «${created.title}» (${matterCode}) با قلمرو ${selectedCountry} ایجاد شد.`
                    : `Created Matter Vault "${created.title}" (${matterCode}) under ${selectedCountry}.`),
            jurisdiction: selectedCountry,
        });
        setActiveVaultId(created.id);
        setShowNewMatterBar(false);
        await refreshData(created.id);
    };

    const handleRenameActiveVault = async () => {
        if (!activeVault || isMutatingMatter) return;
        const trimmed = editMatterTitleInput.trim();
        if (!trimmed || trimmed === activeVault.title) {
            setIsEditingMatterTitle(false);
            return;
        }
        setIsMutatingMatter(true);
        try {
            const oldTitle = activeVault.title;
            await saveMatterVault({
                ...activeVault,
                title: trimmed,
                updatedAt: Date.now(),
            });
            await appendCommandAudit({
                userId,
                vaultId: activeVault.id,
                vaultTitle: trimmed,
                actionType: 'vault_renamed',
                summary: isResearchMode
                    ? (isFa
                        ? `عنوان پروژه پژوهشی از «${oldTitle}» به «${trimmed}» اصلاح شد.`
                        : `Renamed Research Vault from "${oldTitle}" to "${trimmed}".`)
                    : (isFa
                        ? `عنوان پرونده از «${oldTitle}» به «${trimmed}» اصلاح شد.`
                        : `Renamed Matter Vault from "${oldTitle}" to "${trimmed}".`),
                jurisdiction: selectedCountry,
            });
            setIsEditingMatterTitle(false);
            await refreshData(activeVault.id);
        } finally {
            setIsMutatingMatter(false);
        }
    };

    const handleDeleteActiveVault = async () => {
        if (!activeVault || isMutatingMatter) return;
        setIsMutatingMatter(true);
        try {
            const deletingId = activeVault.id;
            const deletingTitle = activeVault.title;
            const deletingCode = activeVault.matterCode;
            await deleteMatterVault(deletingId, userId);
            await appendCommandAudit({
                userId,
                vaultId: deletingId,
                vaultTitle: deletingTitle,
                actionType: 'vault_deleted',
                summary: isResearchMode
                    ? (isFa
                        ? `خزانه پژوهشی «${deletingTitle}» (${deletingCode}) و منابع وابسته حذف شد.`
                        : `Deleted Research Vault "${deletingTitle}" (${deletingCode}) and associated sources.`)
                    : (isFa
                        ? `خزانه پرونده «${deletingTitle}» (${deletingCode}) و اسناد وابسته حذف شد.`
                        : `Deleted Matter Vault "${deletingTitle}" (${deletingCode}) and associated documents.`),
                jurisdiction: selectedCountry,
            });
            setConfirmDeleteMatterId(null);
            await refreshData('');
        } finally {
            setIsMutatingMatter(false);
        }
    };

    if (!isOpen) return null;

    const activeVault = vaults.find((v) => v.id === activeVaultId) || null;
    const activeMemory =
        memories.find((m) => m.vaultId && m.vaultId === activeVault?.id) ||
        memories.find((m) => !m.vaultId) ||
        memories[0];

    const tabs: Array<{ key: EnterpriseWorkbenchTab; labelFa: string; labelEn: string }> = isResearchMode
        ? [
              { key: 'vault', labelFa: '۱. خزانه منابع علمی و ماتریس ادبیات تحقیق', labelEn: '1. Scholarly Vault & Literature Matrix' },
              { key: 'workflows', labelFa: '۲. زنجیره‌های پژوهش خودکار و نگارش علمی', labelEn: '2. Research & Literature Pipelines' },
              { key: 'playbooks', labelFa: '۳. شیوه‌نامه نشریات و پالایش دست‌نوشته', labelEn: '3. Journal Standards & Manuscript Redliner' },
              { key: 'intelligence', labelFa: '۴. تبارشناسی دکترین، سیر تقنین و شکاف علمی', labelEn: '4. Doctrinal Genealogy & Legislative Evolution' },
              { key: 'governance', labelFa: '۵. ممیزی اصالت منابع و اخلاق پژوهش', labelEn: '5. Citation Grounding & Research Ethics' },
          ]
        : [
              { key: 'vault', labelFa: '۱. خزانه اسناد پرونده و جدول مرور قراردادها', labelEn: '1. Case Vault & Contract Review Tables' },
              { key: 'workflows', labelFa: '۲. سازنده جریان کار دادرسی و قراردادها', labelEn: '2. Litigation & Deal Workflows' },
              { key: 'playbooks', labelFa: '۳. کتابچه معیارها و ردگیری تغییرات قرارداد', labelEn: '3. Playbooks & Word Redliner' },
              { key: 'intelligence', labelFa: '۴. گاه‌شمار وقایع، تناقضات و مواعد قانونی', labelEn: '4. Chronology, Contradictions & Deadlines' },
              { key: 'governance', labelFa: '۵. راستی‌آزمایی استنادات، دیوار اخلاقی و محرمانگی', labelEn: '5. Grounding, Ethical Wall & Privilege' },
          ];

    const handleReturnHome = () => {
        onClose();
        if (onGoHome) {
            onGoHome();
        }
    };

    return (
        <div
            className="fixed inset-0 z-[75] bg-slate-950/95 backdrop-blur-md flex flex-col text-slate-100 font-[Vazirmatn]"
            dir={isFa ? 'rtl' : 'ltr'}
        >
            {/* Top Navigation Bar: Prominent Title, Tutorial, Home & Close at First Glance */}
            <div className="border-b border-slate-800 bg-slate-900/98 px-4 sm:px-6 py-2.5 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex-shrink-0">
                            <EnterpriseWorkbenchIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm sm:text-base font-black text-amber-400 truncate">
                                    {isResearchMode
                                        ? (isFa ? 'فرامیز پژوهشی و پژوهش‌نامه کلان خِرَدیار' : 'KheradYar Academic Research & Treatise Workbench')
                                        : (isFa ? 'فرامیز حقوقی سازمانی خِرَدیار' : 'KheradYar Enterprise Legal Workbench')}
                                </h2>
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${isResearchMode ? 'bg-sky-500/15 border-sky-400/40 text-sky-300' : 'bg-amber-500/15 border-amber-400/40 text-amber-300'}`}>
                                    {isResearchMode ? (isFa ? 'وضعیت پژوهشی' : 'Research Mode') : (isFa ? 'وضعیت قضایی و وکالت' : 'Judicial Mode')}
                                </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                                {isResearchMode
                                    ? (isFa
                                        ? 'معماری عمودی پژوهش‌محور دکتری · مرور نظام‌مند ادبیات تحقیق، شیوه‌نامه نشریات و راستی‌آزمایی استنادات'
                                        : 'Vertical Doctoral Scholarship Architecture · Literature Matrices, Manuscript Standards & Citation Grounding')
                                    : (isFa
                                        ? 'معماری عمودی پرونده‌محور دعاوی و قراردادها · Gemini 4 Hydrogen + 3.1 Flash-Lite'
                                        : 'Vertical Matter-Centric Litigation & Deal Architecture · Gemini 4 Hydrogen + 3.1 Flash-Lite')}
                            </div>
                        </div>
                    </div>

                    {/* Top-Corner Prominent Action Cluster: Tutorial, Home, Close */}
                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowTutorial(true)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-500/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-bold text-xs cursor-pointer transition-colors shadow-xs"
                            title={isResearchMode
                                ? (isFa ? 'آموزش جامع کار با فرامیز پژوهشی و پژوهش‌نامه کلان' : 'Academic Research Workbench Tutorial & Guide')
                                : (isFa ? 'آموزش جامع کار با فرامیز حقوقی سازمانی' : 'Enterprise Workbench Tutorial & Guide')}
                        >
                            <InsightGuideIcon className="w-4 h-4 text-sky-300" />
                            <span>{isFa ? 'آموزش فرامیز' : 'Tutorial'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleReturnHome}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-bold text-xs cursor-pointer transition-colors shadow-xs"
                            title={isFa ? 'بستن فرامیز و بازگشت مستقیم به صفحه اصلی' : 'Close Workbench & Return to Home Page'}
                        >
                            <HomeIcon className="w-4 h-4 text-amber-300" />
                            <span>{isFa ? 'صفحه اصلی' : 'Home'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-rose-500/60 bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 font-black text-xs cursor-pointer transition-colors shadow-sm"
                            aria-label={isFa ? 'بستن فرامیز' : 'Close Workbench'}
                            title={isFa ? 'بستن فرامیز و بازگشت به محیط قبلی' : 'Close Enterprise Workbench'}
                        >
                            <XIcon className="w-4 h-4" />
                            <span>{isFa ? 'بستن' : 'Close'}</span>
                        </button>
                    </div>
                </div>

                {/* Second Strip: Active Matter Vault Selector & Four-Variable Independence Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                        {isEditingMatterTitle && activeVault ? (
                            <div className="flex items-center gap-1.5">
                                <input
                                    type="text"
                                    dir="auto"
                                    value={editMatterTitleInput}
                                    onChange={(e) => setEditMatterTitleInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleRenameActiveVault();
                                        if (e.key === 'Escape') setIsEditingMatterTitle(false);
                                    }}
                                    autoFocus
                                    placeholder={isResearchMode
                                        ? (isFa ? 'عنوان جدید پروژه پژوهشی...' : 'New research project title...')
                                        : (isFa ? 'عنوان جدید پرونده...' : 'New matter title...')}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-400 text-xs font-bold text-slate-100 outline-none w-52 sm:w-64 select-text caret-amber-400"
                                />
                                <button
                                    type="button"
                                    disabled={isMutatingMatter || !editMatterTitleInput.trim()}
                                    onClick={handleRenameActiveVault}
                                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-black cursor-pointer"
                                    title={isFa ? 'ذخیره عنوان' : 'Save Title'}
                                >
                                    <CheckIcon className="w-3.5 h-3.5" />
                                    <span>{isFa ? 'ذخیره' : 'Save'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsEditingMatterTitle(false)}
                                    className="px-2 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs cursor-pointer"
                                    title={isFa ? 'انصراف' : 'Cancel'}
                                >
                                    <XIcon className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ) : (
                            <>
                                <select
                                    value={activeVaultId}
                                    onChange={(e) => setActiveVaultId(e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-slate-100 outline-none focus:border-amber-400 max-w-[240px]"
                                >
                                    {vaults.length === 0 ? (
                                        <option value="">
                                            {isResearchMode
                                                ? (isFa ? 'خزانه پژوهشی وجود ندارد' : 'No Research Vaults')
                                                : (isFa ? 'خزانه‌ای وجود ندارد' : 'No Matter Vaults')}
                                        </option>
                                    ) : (
                                        vaults.map((v) => (
                                            <option key={v.id} value={v.id}>
                                                {v.matterCode} · {v.title}
                                            </option>
                                        ))
                                    )}
                                </select>
                                {activeVault && confirmDeleteMatterId !== activeVault.id && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setConfirmDeleteMatterId(null);
                                                setEditMatterTitleInput(activeVault.title);
                                                setIsEditingMatterTitle(true);
                                            }}
                                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-sky-400 hover:text-sky-300 text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
                                            title={isResearchMode
                                                ? (isFa ? 'ویرایش عنوان پروژه پژوهشی' : 'Rename selected Research Project')
                                                : (isFa ? 'ویرایش عنوان پرونده انتخاب‌شده' : 'Rename selected Matter')}
                                        >
                                            <PencilIcon className="w-3.5 h-3.5" />
                                            <span>{isFa ? 'ویرایش عنوان' : 'Rename'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsEditingMatterTitle(false);
                                                setConfirmDeleteMatterId(activeVault.id);
                                            }}
                                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer transition-colors"
                                            title={isResearchMode
                                                ? (isFa ? 'حذف پروژه پژوهشی و منابع آن' : 'Delete selected Research Project')
                                                : (isFa ? 'حذف پرونده انتخاب‌شده و اسناد آن' : 'Delete selected Matter')}
                                        >
                                            <TrashIcon className="w-3.5 h-3.5" />
                                            <span>{isResearchMode ? (isFa ? 'حذف پروژه' : 'Delete') : (isFa ? 'حذف پرونده' : 'Delete')}</span>
                                        </button>
                                    </>
                                )}
                                {activeVault && confirmDeleteMatterId === activeVault.id && (
                                    <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-500/60 bg-rose-950/60">
                                        <span className="text-[11px] font-bold text-rose-200">
                                            {isFa ? `حذف «${activeVault.title}»؟` : `Delete "${activeVault.title}"?`}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={isMutatingMatter}
                                            onClick={handleDeleteActiveVault}
                                            className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-[11px] font-black cursor-pointer"
                                        >
                                            {isFa ? 'بله، حذف شود' : 'Confirm Delete'}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isMutatingMatter}
                                            onClick={() => setConfirmDeleteMatterId(null)}
                                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                                        >
                                            {isFa ? 'انصراف' : 'Cancel'}
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                        <button
                            type="button"
                            onClick={() => setShowNewMatterBar((s) => !s)}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-bold cursor-pointer"
                        >
                            {isResearchMode
                                ? (isFa ? '+ پروژه پژوهشی جدید' : '+ New Research Project')
                                : (isFa ? '+ پرونده جدید' : '+ New Matter')}
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={selectedCountry}
                            onChange={(e) => setSelectedCountry(e.target.value)}
                            title={isFa ? 'قلمرو حقوقی حاکم' : 'Legal Jurisdiction'}
                            className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-amber-200 font-semibold outline-none"
                        >
                            {countries.map((c) => (
                                <option key={c.key} value={c.key}>
                                    {isFa ? c.labelFa : c.labelEn}
                                </option>
                            ))}
                        </select>

                        <select
                            value={responseLanguage}
                            onChange={(e) => setResponseLanguage(e.target.value as ResponseLanguage)}
                            title={isFa ? 'زبان خروجی پاسخ (مستقل از UI)' : 'Response Output Language'}
                            className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-sky-200 font-semibold outline-none"
                        >
                            {RESPONSE_LANGUAGES.map((rl) => (
                                <option key={rl.key} value={rl.key}>
                                    {isFa ? `خروجی: ${rl.labelFa}` : `Out: ${rl.labelEn}`}
                                </option>
                            ))}
                        </select>

                        <select
                            value={inputDocLanguage}
                            onChange={(e) => setInputDocLanguage(e.target.value as InputDocumentLanguage)}
                            title={isFa ? 'زبان سند ورودی' : 'Input Document Language'}
                            className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-300 font-semibold outline-none"
                        >
                            <option value="auto">{isFa ? 'سند: تشخیص خودکار' : 'Doc: Auto'}</option>
                            <option value="fa">{isFa ? 'سند: فارسی' : 'Doc: Persian'}</option>
                            <option value="en">{isFa ? 'سند: انگلیسی' : 'Doc: English'}</option>
                            <option value="ar">{isFa ? 'سند: عربی' : 'Doc: Arabic'}</option>
                            <option value="fr">{isFa ? 'سند: فرانسوی' : 'Doc: French'}</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Built-in Interactive Workbench Tutorial Full-Screen Overlay */}
            {showTutorial && (typeof document !== 'undefined' ? ReactDOM.createPortal(
                <div
                    className="fixed inset-0 w-screen h-screen z-[1200] bg-slate-950 flex flex-col overflow-hidden animate-fadeIn"
                    dir={isFa ? 'rtl' : 'ltr'}
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="w-full h-full bg-slate-900 flex flex-col overflow-hidden">
                        <div className="px-5 sm:px-8 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/90 shrink-0 shadow-md">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-400">
                                    <BookIcon className="w-6 h-6" />
                                </div>
                                <h3 className="text-base sm:text-xl font-black text-sky-200">
                                    {isResearchMode
                                        ? (isFa ? 'راهنما و آموزش جامع فرامیز پژوهشی و پژوهش‌نامه کلان خِرَدیار' : 'KheradYar Academic Research Workbench Tutorial')
                                        : (isFa ? 'راهنما و آموزش جامع فرامیز حقوقی سازمانی خِرَدیار' : 'KheradYar Enterprise Legal Workbench Tutorial')}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowTutorial(false)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white text-xs sm:text-sm font-bold cursor-pointer border border-slate-700 transition-colors"
                                aria-label={isFa ? 'بستن آموزش' : 'Close tutorial'}
                            >
                                <XIcon className="w-4 h-4" />
                                <span>{isFa ? 'بستن آموزش و بازگشت' : 'Close & Return'}</span>
                            </button>
                        </div>
                        <div className="flex-1 p-5 sm:p-8 overflow-y-auto">
                            <div className="max-w-6xl mx-auto w-full space-y-5 text-xs sm:text-sm leading-relaxed text-slate-200">
                            <p className="text-slate-200 text-sm sm:text-base">
                                {isResearchMode
                                    ? (isFa
                                        ? 'فرامیز پژوهشی خِرَدیار یک محیط معماری عمودی پژوهش‌محور در تراز دکتری و هیئت علمی است که پنج چرخه اصلی تحقیق، نگارش علمی، داوری پیش‌نویس و ممیزی اصالت استنادات را با کنترل کامل قلمرو حقوقی، زبان خروجی و استناد به شماره صفحه در یک فضا یکپارچه می‌سازد:'
                                        : 'KheradYar Academic Research Workbench unites scholarly literature synthesis, research pipelines, journal redlining, doctrinal genealogy, and citation grounding with strict Four-Variable Independence:')
                                    : (isFa
                                        ? 'فرامیز حقوقی سازمانی خِرَدیار یک محیط معماری عمودی پرونده‌محور است که پنج چرخه کلیدی وکالت، قضاوت و پژوهش کلان را با کنترل کامل قلمرو حقوقی، زبان خروجی و استنادات صفحه‌محور در یک فضا یکپارچه می‌سازد:'
                                        : 'KheradYar Enterprise Legal Workbench is a vertical Matter-Centric AI environment uniting core workflows with strict Four-Variable Independence (UI Language, Response Language, Input Document Language, and Governing Jurisdiction):')}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-1.5">
                                    <div className="font-black text-amber-300">
                                        {isResearchMode
                                            ? (isFa ? '۱. خزانه منابع علمی و ماتریس ادبیات تحقیق' : '1. Scholarly Vault & Literature Matrix')
                                            : (isFa ? '۱. خزانه اسناد و جدول مرور همزمان' : '1. Legal Vault & Review Tables')}
                                    </div>
                                    <p className="text-xs text-slate-300">
                                        {isResearchMode
                                            ? (isFa
                                                ? 'ایجاد پروژه پژوهشی مجزا، بارگذاری انبوه کتب، مقالات و رساله‌ها یا انتقال از کتابخانه شخصی، دسته‌بندی خودکار موضوعی و استخراج همزمان فرضیه‌ها، روش تحقیق و شکاف‌های علمی در ماتریس ادبیات تحقیق.'
                                                : 'Create isolated Research Vaults, bulk-ingest books/articles or sync from Personal Library, and populate Literature Review Matrices with exact page citations.')
                                            : (isFa
                                                ? 'ایجاد پرونده مجزا، بارگذاری انبوه فایل‌های پی‌دی‌اف، ورد، آرشیو فشرده و ایمیل یا انتقال از کتابخانه شخصی، و استخراج خودکار ستون‌های جدول مرور همزمان با ارجاع به نام فایل و شماره صفحه.'
                                                : 'Create isolated Matter Vaults, bulk-ingest PDF/DOCX/ZIP/EML or sync from your Personal Library, and auto-extract synchronized multi-document Review Table columns with exact page citations.')}
                                    </p>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-sky-500/30 space-y-1.5">
                                    <div className="font-black text-sky-300">
                                        {isResearchMode
                                            ? (isFa ? '۲. زنجیره‌های پژوهش خودکار و نگارش علمی' : '2. Research & Literature Pipelines')
                                            : (isFa ? '۲. سازنده جریان کار چندمرحله‌ای' : '2. Conditional Agentic Workflows')}
                                    </div>
                                    <p className="text-xs text-slate-300">
                                        {isResearchMode
                                            ? (isFa
                                                ? 'اجرای زنجیره‌های چندمرحله‌ای مرور نظام‌مند ادبیات تحقیق (SLR)، شناسایی شکاف پژوهشی، نگارش فصل کتاب یا مقاله و ممیزی پیش از دفاع متصل به حافظه دائمی پژوهشگر.'
                                                : 'Run multi-step Systematic Literature Review (SLR), gap routing, doctoral synthesis, and pre-defense audit chains anchored in Scholarly Memory.')
                                            : (isFa
                                                ? 'اجرای زنجیره‌های استدلالی گام‌به‌گام (کشف تعارضات، استخراج شروط خطرناک، تحلیل رویه قضایی و تدوین گزارش اجرایی) متصل به حافظه دائمی پرونده.'
                                                : 'Execute multi-step conditional reasoning pipelines (contradiction audits, risk sweeps, precedent mapping, and executive briefs) grounded in persistent Matter Memory.')}
                                    </p>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 space-y-1.5">
                                    <div className="font-black text-emerald-300">
                                        {isResearchMode
                                            ? (isFa ? '۳. شیوه‌نامه نشریات و پالایش دست‌نوشته' : '3. Journal Standards & Manuscript Redliner')
                                            : (isFa ? '۳. کتابچه معیارها، مقایسه دو نسخه و ردگیری تغییرات ورد' : '3. Playbooks, V1/V2 Blackline & Word Redliner')}
                                    </div>
                                    <p className="text-xs text-slate-300">
                                        {isResearchMode
                                            ? (isFa
                                                ? 'داوری و ویرایش علمی دست‌نوشته بر اساس ضوابط نشریات (ISC/OSCOLA/Bluebook)، مقایسه دو نسخه ویرایش‌شده مقاله همراه با کشف شکاف‌های مباحث، و خروجی ورد با تغییرات ردیابی‌شده.'
                                                : 'Evaluate manuscripts against academic style sheets, compare draft revisions for conceptual gaps, and export Word Track Changes.')
                                            : (isFa
                                                ? 'ممیزی قرارداد بر اساس کتابچه معیارها، مقایسه دو نسخه پیش‌نویس همراه با کشف بندهای مفقوده، و خروجی واقعی ورد با ردگیری تغییرات.'
                                                : 'Apply firm Playbooks, compare V1 vs V2 drafts with Missing-Clause Gap Detection, and export native Word (.docx) Track Changes.')}
                                    </p>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-rose-500/30 space-y-1.5">
                                    <div className="font-black text-rose-300">
                                        {isResearchMode
                                            ? (isFa ? '۴. تبارشناسی دکترین، سیر تقنین و شکاف علمی' : '4. Doctrinal Genealogy & Legislative Evolution')
                                            : (isFa ? '۴. گاه‌شمار وقایع، تناقضات و تقویم مواعد قانونی' : '4. Case Chronology, Contradictions & Deadlines (.ics)')}
                                    </div>
                                    <p className="text-xs text-slate-300">
                                        {isResearchMode
                                            ? (isFa
                                                ? 'استخراج سیر تطور تاریخی نظریات و تحولات قوانین از دل منابع، ردیابی تعارض آراء دکترینال و طرح پرسش‌های نقادانه پژوهشی به همراه نقشه راه اصلاح قوانین.'
                                                : 'Trace diachronic doctrinal & legislative evolution across sources, pinpoint scholarly disagreements, and map de lege ferenda reform milestones.')
                                            : (isFa
                                                ? 'ساخت خودکار گاه‌شمار وقایع پرونده با کشف تناقض در اظهارات طرفین، تدوین پرسش‌های تقابلی دادگاه و خروجی تقویم مواعد قانونی.'
                                                : 'Build dated cross-document timelines, isolate factual contradictions with cross-examination questions, and export statutory deadlines to .ics calendars.')}
                                    </p>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-purple-500/30 space-y-1.5 sm:col-span-2">
                                    <div className="font-black text-purple-300">
                                        {isResearchMode
                                            ? (isFa ? '۵. ممیزی اصالت منابع و اخلاق پژوهش' : '5. Citation Grounding & Research Ethics')
                                            : (isFa ? '۵. راستی‌آزمایی، دیوار اخلاقی، پالایش داده‌های محرمانه و جدول محرمانگی' : '5. Grounding, Ethical Walls & Batch PII / Privilege Log')}
                                    </div>
                                    <p className="text-xs text-slate-300">
                                        {isResearchMode
                                            ? (isFa
                                                ? 'راستی‌آزمایی استنادات و پاورقی‌ها برای جلوگیری از توهم استنادی، تطبیق نقل‌قول‌های ماتریس با متن کتاب یا مقاله، حفاظت مالکیت فکری دست‌نوشته و ناشناس‌سازی داده‌های میدانی پیش از انتشار.'
                                                : 'Verify scholarly footnotes for zero-hallucination accuracy, cross-check verbatim Matrix quotes, protect manuscript IP, and anonymize field research identifiers.')
                                            : (isFa
                                                ? 'اعمال دیوار اخلاقی و حالت فقط-مشاهده، ممیزی ادعا به تفکیک صفحه، پالایش خودکار داده‌های محرمانه (کد ملی، شبا، تلفن و کلاسه) و خروجی جدول اسناد محرمانه.'
                                                : 'Enforce Ethical Walls & view-only locks, run claim-to-page grounding audits, batch-redact sensitive identifiers, and export Privilege Log CSVs.')}
                                    </p>
                                </div>
                            </div>
                            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                                <div className="font-bold">
                                    {isFa ? 'ترتیب پیشنهادی شروع سریع:' : 'Recommended Quick Start:'}
                                </div>
                                <p>
                                    {isResearchMode
                                        ? (isFa
                                            ? 'ابتدا روی «+ پروژه پژوهشی جدید» کلیک کنید ← از زبانه ۱ کتب و مقالات را وارد کرده و ماتریس ادبیات تحقیق بسازید ← سپس با زبانه‌های ۲ و ۳ زنجیره پژوهش و پالایش دست‌نوشته را اجرا کنید و از دکمه‌های بالای صفحه («صفحه اصلی» یا «بستن») در هر لحظه بازگردید.'
                                            : '1) Click "+ New Research Project" → 2) Upload articles/treatises & populate a Literature Matrix in Tab 1 → 3) Run SLR Pipelines or Journal Manuscript Redlining in Tabs 2 & 3 → 4) Use "Home" or "Close" anytime.')
                                        : (isFa
                                            ? 'ابتدا روی «+ پرونده جدید» کلیک کنید ← از زبانه ۱ اسناد پرونده را وارد کرده و جدول مرور بسازید ← سپس با زبانه‌های ۲ و ۳ تحلیل جریان کار و اصلاح خط‌به‌خط قرارداد را اجرا کنید و از دکمه‌های بالای صفحه («صفحه اصلی» یا «بستن») در هر لحظه بازگردید.'
                                            : '1) Click "+ New Matter" → 2) Upload documents & run a Review Table in Tab 1 → 3) Run Agentic Workflows or Playbook DOCX Redlining in Tabs 2 & 3 → 4) Use "Home" or "Close" at the top corner anytime.')}
                                </p>
                            </div>
                            </div>
                        </div>
                        <div className="px-5 sm:px-8 py-4 border-t border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
                            {onTriggerDetailedTutorial ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowTutorial(false);
                                        onTriggerDetailedTutorial(
                                            'enterpriseWorkbench',
                                            null,
                                            isResearchMode
                                                ? (isFa ? 'فرامیز پژوهشی و پژوهش‌نامه کلان خِرَدیار' : 'Academic Research Workbench')
                                                : (isFa ? 'فرامیز حقوقی سازمانی خِرَدیار' : 'Enterprise Legal Workbench')
                                        );
                                    }}
                                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs sm:text-sm font-bold cursor-pointer"
                                >
                                    <SparklesIcon className="w-4 h-4" />
                                    <span>{isFa ? 'دریافت آموزش تفصیلی تعاملی با هوش مصنوعی' : 'Open Interactive AI Deep Tutorial'}</span>
                                </button>
                            ) : <span />}
                            <button
                                type="button"
                                onClick={() => setShowTutorial(false)}
                                className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-black cursor-pointer"
                            >
                                {isFa ? 'متوجه شدم، ادامه کار' : 'Got it, Continue'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            ) : null)}

            {/* Quick New Matter / Research Project Bar */}
            {showNewMatterBar && (
                <div className="px-4 sm:px-6 py-3 bg-slate-900 border-b border-amber-500/30 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                        type="text"
                        dir="auto"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder={
                            isResearchMode
                                ? (isFa ? 'عنوان پروژه، کتاب یا رساله پژوهشی جدید...' : 'New Research Project / Book / Thesis Title...')
                                : (isFa ? 'عنوان پرونده جدید...' : 'New Matter Title...')
                        }
                        className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                    />
                    <input
                        type="text"
                        dir="auto"
                        value={newClient}
                        onChange={(e) => setNewClient(e.target.value)}
                        placeholder={
                            isResearchMode
                                ? (isFa ? 'پژوهشگر / استاد راهنما (اختیاری)' : 'Lead Scholar / Supervisor (optional)')
                                : (isFa ? 'موکل (اختیاری)' : 'Client (optional)')
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                    />
                    <div className="flex gap-2">
                        <input
                            type="text"
                            dir="auto"
                            value={newOpposing}
                            onChange={(e) => setNewOpposing(e.target.value)}
                            placeholder={
                                isResearchMode
                                    ? (isFa ? 'نظام تطبیقی / نشریه مقصد' : 'Comparative Regime / Target Journal')
                                    : (isFa ? 'طرف مقابل' : 'Counterparty')
                            }
                            className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                        />
                        <button
                            type="button"
                            disabled={!newTitle.trim()}
                            onClick={() => {
                                handleCreateVault(newTitle.trim(), newClient.trim(), newOpposing.trim());
                                setNewTitle('');
                                setNewClient('');
                                setNewOpposing('');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs cursor-pointer"
                        >
                            {isFa ? 'ایجاد' : 'Create'}
                        </button>
                    </div>
                </div>
            )}

            {/* Primary Navigation Tabs */}
            <div className="px-4 sm:px-6 py-2 border-b border-slate-800 bg-slate-950 flex flex-wrap gap-2">
                {tabs.map((tab) => {
                    const active = activeTab === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                active
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                        >
                            {isFa ? tab.labelFa : tab.labelEn}
                        </button>
                    );
                })}
            </div>

            {/* Active Workspace Body */}
            <div className="flex-1 min-h-0 p-4 sm:p-6 overflow-y-auto">
                {activeTab === 'vault' && (
                    <LegalVaultAndReviewTable
                        lang={lang}
                        responseMode={responseMode}
                        userId={userId}
                        jurisdiction={selectedCountry}
                        responseLanguage={responseLanguage}
                        inputDocLanguage={inputDocLanguage}
                        vault={activeVault}
                        docs={docs}
                        tables={tables}
                        knowledgeBaseFiles={knowledgeBaseFiles}
                        onRefreshVaultData={refreshData}
                        onCreateVault={handleCreateVault}
                    />
                )}

                {activeTab === 'workflows' && (
                    <WorkflowBuilderView
                        lang={lang}
                        responseMode={responseMode}
                        userId={userId}
                        jurisdiction={selectedCountry}
                        responseLanguage={responseLanguage}
                        inputDocLanguage={inputDocLanguage}
                        vault={activeVault}
                        docs={docs}
                        matterMemory={activeMemory}
                    />
                )}

                {activeTab === 'playbooks' && (
                    <PlaybookRedlinerView
                        lang={lang}
                        responseMode={responseMode}
                        userId={userId}
                        jurisdiction={selectedCountry}
                        responseLanguage={responseLanguage}
                        inputDocLanguage={inputDocLanguage}
                        vault={activeVault}
                        docs={docs}
                        matterMemory={activeMemory}
                        onMemorySaved={refreshData}
                    />
                )}

                {activeTab === 'intelligence' && (
                    <MatterIntelligenceView
                        lang={lang}
                        responseMode={responseMode}
                        userId={userId}
                        jurisdiction={selectedCountry}
                        responseLanguage={responseLanguage}
                        inputDocLanguage={inputDocLanguage}
                        vault={activeVault}
                        docs={docs}
                    />
                )}

                {activeTab === 'governance' && (
                    <GroundingAndGovernanceView
                        lang={lang}
                        responseMode={responseMode}
                        userId={userId}
                        jurisdiction={selectedCountry}
                        vault={activeVault}
                        docs={docs}
                        tables={tables}
                        onRefreshVaultData={refreshData}
                    />
                )}
            </div>
        </div>
    );
};
