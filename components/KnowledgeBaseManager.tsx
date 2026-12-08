import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { 
    Language, 
    StoredFile, 
    LanguageContent, 
    Message, 
    Role, 
    Part, 
    Content, 
    QuestionSourceOptions, 
    LegalFolderCategory 
} from '../types';
import { 
    DatabaseIcon, 
    PaperclipIcon, 
    XIcon, 
    CheckIcon, 
    BrainwaveIcon, 
    SparklesIcon, 
    TrashIcon, 
    BookIcon, 
    FolderIcon, 
    FolderPlusIcon, 
    ChevronDownIcon, 
    ChevronRightIcon, 
    ChevronLeftIcon,
    ArrowDownTrayIcon, 
    ArrowUpTrayIcon, 
    MagnifyingGlassIcon,
    ScaleIcon,
    ShieldCheckIcon,
    ArrowPathIcon,
    SendIcon
} from './Icons';
import { RESEARCH_FOLDER_DEFINITIONS } from '../services/researchAgentService';
import { scoreNormalizedFields, extractBestSearchSnippet } from '../utils/searchUtils';
import { updateFileCategoryInDB, exportDatabase, importDatabase, triggerSafeDownload, BackupProgress } from '../db';
import { ChatMessage } from './ChatMessage';
import ThinkingIndicator from './ThinkingIndicator';
import { streamGeminiResponse, MODEL_ULTRA } from '../services/geminiService';
import { generateUUID } from '../utils/uuid';
import { stripMarkdownSymbols, copyTextToClipboard } from '../utils/markdownProcessor';
import { ConfirmModal } from './ConfirmModal';
import type { ResponseLanguage, InputDocumentLanguage } from '../types';
import { getIndependentLegalInferenceDirective } from '../instructions';

interface KnowledgeBaseManagerProps {
    knowledgeBaseFiles: StoredFile[];
    onFilesChange: (files: FileList | null) => void;
    onFileRemove: (storedFile: StoredFile) => void;
    onReanalyzeFile?: (storedFile: StoredFile) => void;
    onReanalyzeFailedFiles?: () => void;
    onToggleFileActive?: (storedFile: StoredFile) => void;
    onSelectAllFiles?: () => void;
    onDeselectAllFiles?: () => void;
    content: LanguageContent['status'];
    lang: Language;
    selectedCountry?: string;
    responseLanguage?: ResponseLanguage;
    inputDocLanguage?: InputDocumentLanguage;
    batchProgress?: { processed: number; total: number } | null;
    onSlideShowView?: (text: string) => void;
    userId?: string;
    onOpenLegalCorpusModal?: () => void;
}

interface CustomFolder {
    key: string;
    titleFa: string;
    titleEn: string;
}

const isFileNeedingReanalysis = (file: StoredFile): boolean => {
    if (file.processingStatus === 'error') return true;
    if (file.processingStatus === 'queued' || file.processingStatus === 'saving' || file.processingStatus === 'extracting' || file.processingStatus === 'analyzing') {
        return false;
    }
    const textMissing = !(file.textContent || '').trim();
    const summaryMissing = !file.analysis?.summary || file.analysis.summary === 'تحلیل انجام نشد.' || file.analysis.summary === 'Analysis failed.';
    const topicsMissing = !file.analysis?.keyTopics || file.analysis.keyTopics.length === 0;
    return textMissing || summaryMissing || topicsMissing;
};

export const KnowledgeBaseManager: React.FC<KnowledgeBaseManagerProps> = ({ 
    knowledgeBaseFiles, 
    onFilesChange, 
    onFileRemove, 
    onReanalyzeFile,
    onReanalyzeFailedFiles,
    onToggleFileActive,
    onSelectAllFiles,
    onDeselectAllFiles,
    content, 
    lang, 
    selectedCountry = 'Iran',
    responseLanguage,
    inputDocLanguage = 'auto',
    batchProgress,
    onSlideShowView,
    userId = 'default_user',
    onOpenLegalCorpusModal
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const restoreInputRef = useRef<HTMLInputElement>(null);
    const isRtl = lang === 'fa';

    // Selected file & detail tab state
    const [selectedFile, setSelectedFile] = useState<StoredFile | null>(null);
    const [detailTab, setDetailTab] = useState<'analysis' | 'text' | 'chat'>('analysis');
    const [sourceChat, setSourceChat] = useState<Record<string, Message[]>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const stopGenerationRef = useRef(false);
    const [copiedState, setCopiedState] = useState<{ id: string | null; type: 'text' | 'markdown' | null }>({ id: null, type: null });

    // Active Category Filter
    const [selectedCategory, setSelectedCategory] = useState<'all' | string>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [isFoldersDrawerOpen, setIsFoldersDrawerOpen] = useState(false);

    // Tree View accordion collapse state
    const [isCasesGroupOpen, setIsCasesGroupOpen] = useState(true);
    const [isDoctrineGroupOpen, setIsDoctrineGroupOpen] = useState(true);
    const [isCustomGroupOpen, setIsCustomGroupOpen] = useState(true);

    // Custom Folders State (persisted in localStorage)
    const [customFolders, setCustomFolders] = useState<CustomFolder[]>(() => {
        try {
            const saved = localStorage.getItem('kheradyar_custom_library_folders');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });
    const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
    const [newFolderNameInput, setNewFolderNameInput] = useState('');

    // Drag-and-Drop state
    const [draggedFileName, setDraggedFileName] = useState<string | null>(null);
    const [hoveredFolder, setHoveredFolder] = useState<string | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Backup & Restore Progress State
    const [backupProgress, setBackupProgress] = useState<BackupProgress | null>(null);
    const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);

    // Confirm Modal state
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        fileName: string;
        file: StoredFile | null;
    }>({
        isOpen: false,
        fileName: '',
        file: null
    });

    const mgrContent = content.knowledgeBaseManager;

    const showToast = useCallback((msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 4000);
    }, []);

    // Save custom folders
    const handleCreateCustomFolder = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = newFolderNameInput.trim();
        if (!trimmed) return;
        const key = `custom_${Date.now()}`;
        const newFolder: CustomFolder = {
            key,
            titleFa: trimmed,
            titleEn: trimmed
        };
        const updated = [...customFolders, newFolder];
        setCustomFolders(updated);
        try {
            localStorage.setItem('kheradyar_custom_library_folders', JSON.stringify(updated));
        } catch {}
        setNewFolderNameInput('');
        setIsNewFolderModalOpen(false);
        setSelectedCategory(key);
        showToast(isRtl ? `پوشه اختصاصی «${trimmed}» با موفقیت ایجاد گردید.` : `Folder "${trimmed}" created.`);
    };

    const handleDeleteCustomFolder = (folderKey: string) => {
        const updated = customFolders.filter(f => f.key !== folderKey);
        setCustomFolders(updated);
        try {
            localStorage.setItem('kheradyar_custom_library_folders', JSON.stringify(updated));
        } catch {}
        if (selectedCategory === folderKey) setSelectedCategory('all');
    };

    // File selection
    const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
        onFilesChange(e.target.files);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // Drag and Drop reclassification
    const handleDragStart = (e: React.DragEvent, fileName: string) => {
        e.dataTransfer.setData('text/plain', fileName);
        setDraggedFileName(fileName);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragEnd = () => {
        setDraggedFileName(null);
        setHoveredFolder(null);
    };

    const handleFolderDrop = async (e: React.DragEvent, targetCategoryKey: string) => {
        e.preventDefault();
        e.stopPropagation();
        setHoveredFolder(null);
        const fileName = e.dataTransfer.getData('text/plain') || draggedFileName;
        if (!fileName) return;

        const targetFile = knowledgeBaseFiles.find(f => f.name === fileName);
        if (!targetFile) return;

        try {
            targetFile.folderCategory = targetCategoryKey as LegalFolderCategory;
            await updateFileCategoryInDB(targetFile.name, targetFile.userId || userId, targetCategoryKey);
            
            // Resolve target folder name for feedback
            const standardCat = RESEARCH_FOLDER_DEFINITIONS[targetCategoryKey as LegalFolderCategory];
            const customCat = customFolders.find(f => f.key === targetCategoryKey);
            const folderTitle = standardCat 
                ? (isRtl ? standardCat.titleFa : standardCat.titleEn) 
                : (customCat ? (isRtl ? customCat.titleFa : customCat.titleEn) : targetCategoryKey);

            showToast(isRtl 
                ? `سند «${targetFile.name}» با موفقیت به پوشه «${folderTitle}» منتقل شد.` 
                : `Document "${targetFile.name}" moved to "${folderTitle}".`
            );
            // Trigger local state re-render
            setSelectedCategory(prev => prev);
        } catch (err) {
            console.error("Error moving file to folder:", err);
        } finally {
            setDraggedFileName(null);
        }
    };

    // Full-Text, Normalized & Synonym-Aware Relevance Search
    const filteredFiles = useMemo(() => {
        const query = searchQuery.trim();
        const catFiltered = knowledgeBaseFiles.filter(file => {
            const fileCat = file.folderCategory || 'law_books';
            return selectedCategory === 'all' || fileCat === selectedCategory;
        });

        if (!query) return catFiltered;

        return catFiltered
            .map(file => {
                const { score } = scoreNormalizedFields(
                    query,
                    [
                        { text: file.name, weight: 12 },
                        { text: file.analysis?.keyTopics?.join(' '), weight: 9 },
                        { text: file.analysis?.chapterAxes?.join(' '), weight: 8 },
                        { text: file.analysis?.citedAuthorities?.join(' '), weight: 7 },
                        { text: file.analysis?.summary, weight: 6 },
                        { text: file.textContent, weight: 2.5 },
                    ],
                    { enableLegalSynonyms: true }
                );
                return { file, score };
            })
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .map(item => item.file);
    }, [knowledgeBaseFiles, selectedCategory, searchQuery]);

    const failedOrIncompleteCount = useMemo(
        () => knowledgeBaseFiles.filter(isFileNeedingReanalysis).length,
        [knowledgeBaseFiles]
    );

    // Keep selectedFile synced when background re-analysis completes
    useEffect(() => {
        if (!selectedFile) return;
        const fresh = knowledgeBaseFiles.find(f => f.name === selectedFile.name && f.userId === selectedFile.userId);
        if (fresh && fresh !== selectedFile) {
            setSelectedFile(fresh);
        }
    }, [knowledgeBaseFiles, selectedFile]);

    // Folder counts
    const folderCounts = useMemo(() => {
        const counts: Record<string, number> = { all: knowledgeBaseFiles.length };
        knowledgeBaseFiles.forEach(file => {
            const cat = file.folderCategory || 'law_books';
            counts[cat] = (counts[cat] || 0) + 1;
        });
        return counts;
    }, [knowledgeBaseFiles]);

    // Categories partitioning
    const caseCategories = [
        RESEARCH_FOLDER_DEFINITIONS.civil_cases,
        RESEARCH_FOLDER_DEFINITIONS.criminal_cases,
        RESEARCH_FOLDER_DEFINITIONS.commercial_cases,
        RESEARCH_FOLDER_DEFINITIONS.administrative_cases,
        RESEARCH_FOLDER_DEFINITIONS.court_rulings,
    ].filter(Boolean);

    const doctrineCategories = [
        RESEARCH_FOLDER_DEFINITIONS.law_books,
        RESEARCH_FOLDER_DEFINITIONS.articles,
        RESEARCH_FOLDER_DEFINITIONS.statutes,
        RESEARCH_FOLDER_DEFINITIONS.theses,
        RESEARCH_FOLDER_DEFINITIONS.personal_research,
        RESEARCH_FOLDER_DEFINITIONS.general,
    ].filter(Boolean);

    // Copy handler
    const handleCopy = useCallback((text: string, messageId: string, type: 'text' | 'markdown') => {
        const textToCopy = type === 'text' ? stripMarkdownSymbols(text) : text;
        copyTextToClipboard(textToCopy);
        setCopiedState({ id: messageId, type });
        setTimeout(() => setCopiedState({ id: null, type: null }), 2000);
    }, []);

    // Grounded Chat Execution
    const executeGroundedResponse = async (prompt: string, sourceFile: StoredFile, options?: QuestionSourceOptions) => {
        if (!sourceFile.textContent) return;
        setIsLoading(true);
        stopGenerationRef.current = false;
        
        const fileId = sourceFile.name;
        const history = sourceChat[fileId] || [];
        const modelMessageId = generateUUID();

        const updateMessageText = (newText: string) => {
            setSourceChat(prev => {
                const messages = [...(prev[fileId] || [])];
                const msgIndex = messages.findIndex(m => m.id === modelMessageId);
                if (msgIndex > -1) {
                    messages[msgIndex] = { ...messages[msgIndex], text: newText };
                    return { ...prev, [fileId]: messages };
                }
                return prev;
            });
        };
        
        const useSearch = options?.useLiveSearch !== false;
        const shouldConsultOtherSources = options?.useKnowledgeBase !== false;
        
        const targetRespLang = responseLanguage || (lang === 'en' ? 'en' : 'fa');
        let systemInstruction = `You are a high-level doctoral legal research assistant.
[FOUR-VARIABLE INDEPENDENCE DIRECTIVE]:
- UI Language: ${lang}
- Authoritative Legal Jurisdiction: ${selectedCountry || 'Iran'} (Do not conflate legal systems)
- Input Document Language Hint: ${inputDocLanguage || 'auto'}
- MANDATORY OUTPUT RESPONSE LANGUAGE CODE: ${targetRespLang} (Draft your entire substantive analysis, headings, and citations exclusively in language '${targetRespLang}', keeping statutory citations and primary terms verbatim where appropriate).

${getIndependentLegalInferenceDirective(targetRespLang, lang)}

Your analytical grounding is centered on the following source document:
Document: ${sourceFile.name}
"""
${sourceFile.textContent}
"""
`;
        
        if (useSearch) {
            systemInstruction += `\n[GEMINI LIVE SEARCH GROUNDING]: Live Google Search grounding is active for verifying statutory currency, cross-examining precedents, and modernizing citations.\n`;
        }

        const promptParts: Part[] = [];

        if (shouldConsultOtherSources && knowledgeBaseFiles.length > 1) {
            let otherFiles = knowledgeBaseFiles.filter(f => f.name !== sourceFile.name && f.isActive !== false && f.textContent);
            if (options?.knowledgeBaseScope === 'part' && options.selectedKnowledgeBaseFiles && options.selectedKnowledgeBaseFiles.length > 0) {
                const selectedSet = new Set(options.selectedKnowledgeBaseFiles);
                otherFiles = otherFiles.filter(f => selectedSet.has(f.name));
            }
            if (otherFiles.length > 0) {
                const extraSources = otherFiles.slice(0, 5).map(f => `--- SOURCE: ${f.name} ---\n${f.textContent?.substring(0, 8000)}\n--- END ---`).join('\n\n');
                promptParts.push({ text: `ADDITIONAL SOURCES:\n${extraSources}\n` });
            }
        }

        promptParts.push({ text: prompt });
        const historyContent: Content[] = history.map(msg => ({ role: msg.role, parts: [{ text: msg.text }] }));
        
        try {
            const stream = await streamGeminiResponse({ 
                model: MODEL_ULTRA, 
                contents: [...historyContent, { role: 'user', parts: promptParts }], 
                system_instruction: { parts: [{ text: systemInstruction }] },
                tools: useSearch ? [{ googleSearch: {} }] : undefined
            });
            let fullText = '';
            for await (const chunk of stream) {
                if (stopGenerationRef.current) break;
                if (chunk.text) {
                    fullText += chunk.text;
                    updateMessageText(fullText);
                }
            }
        } catch (e: any) {
            console.error("Source Chat Error:", e);
            updateMessageText(isRtl ? "خطا در پردازش پاسخ." : "Error processing response.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendMessage = (prompt: string, options?: QuestionSourceOptions) => {
        if (!selectedFile) return;
        const fileId = selectedFile.name;
        const newUserMessage: Message = { id: generateUUID(), reasoningId: generateUUID(), role: Role.USER, text: prompt };
        const modelMessage: Message = { id: generateUUID(), reasoningId: generateUUID(), role: Role.MODEL, text: '' };
        
        setSourceChat(prev => ({
            ...prev,
            [fileId]: [...(prev[fileId] || []), newUserMessage, modelMessage]
        }));
        
        setInputValue('');
        setDetailTab('chat');
        executeGroundedResponse(prompt, selectedFile, options);
    };

    // Direct High-Stability Backup with Real-Time Progress
    const handleDirectBackup = async () => {
        setIsBackupModalOpen(true);
        setIsRestoring(false);
        try {
            const blob = await exportDatabase((prog) => {
                setBackupProgress(prog);
            });
            triggerSafeDownload(blob, `KheradYar_Library_Backup_${new Date().toISOString().slice(0, 10)}.kheradyar`);
            showToast(isRtl ? "پشتیبان‌گیری کامل با موفقیت انجام و ذخیره گردید." : "Backup downloaded successfully.");
        } catch (err: any) {
            console.error("Direct backup failed:", err);
            showToast(isRtl ? `خطا در پشتیبان‌گیری: ${err.message || 'خطای نامشخص'}` : "Backup failed.");
        }
    };

    // Direct Restore from Backup
    const handleDirectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsBackupModalOpen(true);
        setIsRestoring(true);
        try {
            const targetScope = userId && userId !== 'default_user' ? userId : undefined;
            const summary = await importDatabase(file, (prog) => {
                setBackupProgress(prog);
            }, targetScope);
            showToast(
                isRtl
                    ? `✅ بازیابی تکمیل شد: ${summary.restoredFiles.toLocaleString('fa-IR')} سند کتابخانه، ${summary.restoredCases.toLocaleString('fa-IR')} پرونده و ${summary.restoredChats.toLocaleString('fa-IR')} گفتگو بازیابی شدند.`
                    : `✅ Restored ${summary.restoredFiles} library docs, ${summary.restoredCases} cases, and ${summary.restoredChats} chats.`
            );
        } catch (err: any) {
            console.error("Direct restore failed:", err);
            setIsBackupModalOpen(false);
            setBackupProgress(null);
            showToast(isRtl ? `خطا در بازیابی: ${err.message || 'خطای فایل'}` : "Restore failed.");
        } finally {
            if (restoreInputRef.current) restoreInputRef.current.value = '';
        }
    };

    return (
        <div className="flex-1 flex flex-col min-h-0 bg-[var(--color-bg)] select-none font-[Vazirmatn]">
            {/* Top Toolbar */}
            <div className="px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/50 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 flex-shrink-0 z-10">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/30 flex-shrink-0">
                        <BookIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-black text-[var(--color-text-primary)] truncate font-lalezar tracking-wide">
                            {isRtl ? 'کتابخانه شخصی و مخزن اسناد حقوقی خِرَدیار' : 'KheradYar Personal Legal Library & Repository'}
                        </h2>
                        <span className="text-xs text-[var(--color-text-secondary)] block truncate">
                            {isRtl 
                                ? `مجموع اسناد ذخیره‌شده: ${knowledgeBaseFiles.length} سند • پوشه‌بندی درختی، کشیدن و رها کردن و جستجوی آنی` 
                                : `Total Documents: ${knowledgeBaseFiles.length} • Tree View, Drag & Drop, Live Search`}
                        </span>
                    </div>
                </div>

                {/* Search & Actions Strip */}
                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto">
                    {/* Live Search Input */}
                    <div className="relative flex items-center min-w-0 flex-1 sm:flex-initial sm:min-w-[240px]">
                        <MagnifyingGlassIcon className="w-4 h-4 text-[var(--color-text-tertiary)] absolute right-3 rtl:right-3 ltr:left-3 pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={isRtl ? 'جستجوی آنی در عنوان، متن و مفاهیم...' : 'Search document titles, content & topics...'}
                            className="w-full text-xs py-2 pr-9 pl-7 rtl:pr-9 rtl:pl-7 ltr:pl-9 ltr:pr-7 bg-[var(--color-bg)] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-xl outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition-all font-[Vazirmatn]"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute left-2.5 rtl:left-2.5 ltr:right-2.5 text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] p-0.5 rounded-full"
                            >
                                <XIcon className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {/* New Folder Button */}
                    <button
                        type="button"
                        onClick={() => setIsNewFolderModalOpen(true)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-primary)] border border-[var(--color-border)] text-xs font-bold transition-all shadow-xs cursor-pointer"
                        title={isRtl ? 'ایجاد پوشه موضوعی یا پرونده‌ای جدید' : 'New Folder'}
                    >
                        <FolderPlusIcon className="w-4 h-4 text-amber-500" />
                        <span className="hidden md:inline">{isRtl ? 'پوشه جدید' : 'New Folder'}</span>
                    </button>

                    {/* Batch Re-analyze Failed/Incomplete Button */}
                    {onReanalyzeFailedFiles && failedOrIncompleteCount > 0 && (
                        <button
                            type="button"
                            onClick={onReanalyzeFailedFiles}
                            disabled={!!batchProgress}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                            title={isRtl ? 'استخراج و بررسی مجدد تمام اسناد خطادار یا فاقد محور مباحث' : 'Re-analyze all failed or incomplete documents'}
                        >
                            <ArrowPathIcon className="w-4 h-4 text-rose-400" />
                            <span>
                                {isRtl
                                    ? `بررسی مجدد خطادارها (${failedOrIncompleteCount})`
                                    : `Re-analyze Failed (${failedOrIncompleteCount})`}
                            </span>
                        </button>
                    )}

                    {/* Direct Upload Button */}
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={!!batchProgress}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
                        title={isRtl ? 'بارگذاری اسناد جدید (PDF، Word، Text، Audio)' : 'Upload Documents'}
                    >
                        <PaperclipIcon className="w-4 h-4" />
                        <span>{isRtl ? 'بارگذاری اسناد' : 'Upload Files'}</span>
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileSelection} className="hidden" multiple />

                    {/* Direct High-Stability Backup Button */}
                    <button
                        type="button"
                        onClick={handleDirectBackup}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all shadow-xs cursor-pointer"
                        title={isRtl ? 'پشتیبان‌گیری کامل و پایدار از کل اسناد و پایگاه داده' : 'Direct Backup'}
                    >
                        <ArrowDownTrayIcon className="w-4 h-4 text-emerald-400" />
                        <span className="hidden sm:inline">{isRtl ? 'پشتیبان‌گیری' : 'Backup'}</span>
                    </button>

                    {/* Verified Legal Corpus Button (Unified with Personal Library & Document Vault) */}
                    {onOpenLegalCorpusModal && (
                        <button
                            type="button"
                            onClick={onOpenLegalCorpusModal}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-all shadow-xs cursor-pointer"
                            title={isRtl ? 'باز کردن بانک منقح قوانین و آرای وحدت رویه (همگام با کتابخانه شخصی)' : 'Open Verified Legal Corpus & Rulings Registry'}
                        >
                            <ScaleIcon className="w-4 h-4 text-emerald-400" />
                            <span className="hidden lg:inline">{isRtl ? 'بانک منقح قوانین و آراء' : 'Verified Legal Corpus'}</span>
                        </button>
                    )}

                    {/* Direct Restore Button */}
                    <button
                        type="button"
                        onClick={() => restoreInputRef.current?.click()}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 border border-blue-500/30 text-xs font-bold transition-all shadow-xs cursor-pointer"
                        title={isRtl ? 'بازیابی اسناد از فایل پشتیبان' : 'Restore'}
                    >
                        <ArrowUpTrayIcon className="w-4 h-4 text-blue-400" />
                        <span className="hidden sm:inline">{isRtl ? 'بازیابی' : 'Restore'}</span>
                    </button>
                    <input type="file" ref={restoreInputRef} onChange={handleDirectRestoreFile} className="hidden" accept=".json,.kheradyar" />
                </div>
            </div>

            {/* Toast Notification */}
            {toastMessage && (
                <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-amber-300 border border-amber-500/40 shadow-2xl px-5 py-2.5 rounded-2xl flex items-center gap-2.5 backdrop-blur-md animate-fadeIn text-xs sm:text-sm font-bold">
                    <SparklesIcon className="w-4 h-4 text-amber-400 animate-pulse flex-shrink-0" />
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Main Workspace Body */}
            <div className="flex-1 flex min-h-0 relative overflow-hidden">
                {/* Mobile Folders Drawer Backdrop */}
                {isFoldersDrawerOpen && (
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden"
                        onClick={() => setIsFoldersDrawerOpen(false)}
                    />
                )}

                {/* 1. Hierarchical Tree View Panel (Slide-over drawer on mobile, static sidebar on lg+) */}
                <aside className={`${isFoldersDrawerOpen ? 'translate-x-0' : 'translate-x-full rtl:translate-x-full ltr:-translate-x-full lg:translate-x-0 lg:rtl:translate-x-0 lg:ltr:translate-x-0'} fixed lg:static inset-y-0 start-0 z-40 w-72 max-w-[85vw] lg:w-72 xl:w-80 border-l rtl:border-l ltr:border-r border-[var(--color-border)] bg-[var(--color-bg)] flex flex-col flex-shrink-0 min-h-0 transition-transform duration-200 shadow-2xl lg:shadow-none`}>
                    <div className="p-3 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-bg-light)]/30 gap-2">
                        <span className="text-xs font-black text-[var(--color-text-secondary)] uppercase tracking-wider truncate">
                            {isRtl ? 'درخت پوشه‌ها و دسته‌بندی‌ها' : 'Folders & Category Tree'}
                        </span>
                        <button
                            type="button"
                            onClick={() => setIsFoldersDrawerOpen(false)}
                            className="lg:hidden p-1 rounded-lg hover:bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)]"
                            aria-label={isRtl ? 'بستن پوشه‌ها' : 'Close Folders'}
                        >
                            <XIcon className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-1">
                            {onSelectAllFiles && (
                                <button
                                    onClick={onSelectAllFiles}
                                    className="text-[10px] text-amber-500 hover:underline font-bold px-1"
                                    title={isRtl ? 'فعال‌سازی همه اسناد برای هوش مصنوعی' : 'Select All'}
                                >
                                    {isRtl ? 'انتخاب همه' : 'Select All'}
                                </button>
                            )}
                            {onDeselectAllFiles && (
                                <button
                                    onClick={onDeselectAllFiles}
                                    className="text-[10px] text-[var(--color-text-tertiary)] hover:underline font-medium px-1"
                                    title={isRtl ? 'غیرفعال‌سازی همه اسناد' : 'Deselect All'}
                                >
                                    {isRtl ? 'لغو همه' : 'Clear All'}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-3">
                        {/* Root: All Documents */}
                        <div
                            onClick={() => { setSelectedCategory('all'); setIsFoldersDrawerOpen(false); }}
                            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                            onDragEnter={() => setHoveredFolder('all')}
                            onDragLeave={() => setHoveredFolder(null)}
                            onDrop={(e) => handleFolderDrop(e, 'all')}
                            className={`flex items-center justify-between p-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                selectedCategory === 'all'
                                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-black'
                                    : hoveredFolder === 'all'
                                    ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/40 text-amber-400'
                                    : 'bg-[var(--color-bg-light)]/40 hover:bg-[var(--color-bg-light)] text-[var(--color-text-primary)] border-transparent'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <DatabaseIcon className="w-4 h-4 text-current" />
                                <span>{isRtl ? 'همه اسناد کتابخانه' : 'All Library Documents'}</span>
                            </div>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                                selectedCategory === 'all' ? 'bg-slate-950 text-amber-400' : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
                            }`}>
                                {folderCounts.all || 0}
                            </span>
                        </div>

                        {/* Branch 1: Case Files (دعاوی و پرونده‌های قضایی) */}
                        <div className="space-y-1">
                            <button
                                type="button"
                                onClick={() => setIsCasesGroupOpen(!isCasesGroupOpen)}
                                className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-black text-rose-400 hover:text-rose-300 transition-colors uppercase tracking-wider"
                            >
                                <div className="flex items-center gap-1.5">
                                    <ScaleIcon className="w-3.5 h-3.5 text-rose-400" />
                                    <span>{isRtl ? 'پرونده‌ها و دعاوی قضایی' : 'Case Files & Litigation'}</span>
                                </div>
                                <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${isCasesGroupOpen ? '' : '-rotate-90 rtl:rotate-90'}`} />
                            </button>

                            {isCasesGroupOpen && (
                                <div className="space-y-0.5 rtl:pr-2 ltr:pl-2 border-r-2 rtl:border-r-2 ltr:border-l-2 border-rose-500/20">
                                    {caseCategories.map(cat => {
                                        const count = folderCounts[cat.key] || 0;
                                        const isSelected = selectedCategory === cat.key;
                                        const isHovered = hoveredFolder === cat.key;

                                        return (
                                            <div
                                                key={cat.key}
                                                onClick={() => { setSelectedCategory(cat.key); setIsFoldersDrawerOpen(false); }}
                                                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                                                onDragEnter={() => setHoveredFolder(cat.key)}
                                                onDragLeave={() => setHoveredFolder(null)}
                                                onDrop={(e) => handleFolderDrop(e, cat.key)}
                                                className={`flex items-center justify-between p-2 rounded-xl text-xs font-medium transition-all cursor-pointer border ${
                                                    isSelected
                                                        ? 'bg-rose-500 text-white border-rose-400 shadow-sm font-bold'
                                                        : isHovered
                                                        ? 'bg-rose-500/20 border-rose-400 ring-2 ring-rose-400/40 text-rose-300'
                                                        : 'hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border-transparent'
                                                }`}
                                                title={isRtl ? cat.descriptionFa : (cat.titleEn || cat.descriptionFa)}
                                            >
                                                <div className="flex items-center gap-2 truncate">
                                                    <FolderIcon className={`w-3.5 h-3.5 flex-shrink-0 ${isSelected ? 'text-white' : 'text-rose-400'}`} />
                                                    <span className="truncate">{isRtl ? cat.titleFa : cat.titleEn}</span>
                                                </div>
                                                <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                                                    isSelected ? 'bg-white/20 text-white font-bold' : 'text-[var(--color-text-tertiary)]'
                                                }`}>
                                                    {count}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Branch 2: Legal Literature & Doctrine (منابع دکترین و پژوهش) */}
                        <div className="space-y-1">
                            <button
                                type="button"
                                onClick={() => setIsDoctrineGroupOpen(!isDoctrineGroupOpen)}
                                className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-black text-blue-400 hover:text-blue-300 transition-colors uppercase tracking-wider"
                            >
                                <div className="flex items-center gap-1.5">
                                    <BookIcon className="w-3.5 h-3.5 text-blue-400" />
                                    <span>{isRtl ? 'منابع دکترین، قوانین و مقالات' : 'Doctrinal & Scholarly Sources'}</span>
                                </div>
                                <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${isDoctrineGroupOpen ? '' : '-rotate-90 rtl:rotate-90'}`} />
                            </button>

                            {isDoctrineGroupOpen && (
                                <div className="space-y-0.5 rtl:pr-2 ltr:pl-2 border-r-2 rtl:border-r-2 ltr:border-l-2 border-blue-500/20">
                                    {doctrineCategories.map(cat => {
                                        const count = folderCounts[cat.key] || 0;
                                        const isSelected = selectedCategory === cat.key;
                                        const isHovered = hoveredFolder === cat.key;

                                        return (
                                            <div
                                                key={cat.key}
                                                onClick={() => { setSelectedCategory(cat.key); setIsFoldersDrawerOpen(false); }}
                                                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                                                onDragEnter={() => setHoveredFolder(cat.key)}
                                                onDragLeave={() => setHoveredFolder(null)}
                                                onDrop={(e) => handleFolderDrop(e, cat.key)}
                                                className={`flex items-center justify-between p-2 rounded-xl text-xs font-medium transition-all cursor-pointer border ${
                                                    isSelected
                                                        ? 'bg-blue-600 text-white border-blue-400 shadow-sm font-bold'
                                                        : isHovered
                                                        ? 'bg-blue-500/20 border-blue-400 ring-2 ring-blue-400/40 text-blue-300'
                                                        : 'hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border-transparent'
                                                }`}
                                                title={isRtl ? cat.descriptionFa : (cat.titleEn || cat.descriptionFa)}
                                            >
                                                <div className="flex items-center gap-2 truncate">
                                                    <FolderIcon className={`w-3.5 h-3.5 flex-shrink-0 ${isSelected ? 'text-white' : 'text-blue-400'}`} />
                                                    <span className="truncate">{isRtl ? cat.titleFa : cat.titleEn}</span>
                                                </div>
                                                <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                                                    isSelected ? 'bg-white/20 text-white font-bold' : 'text-[var(--color-text-tertiary)]'
                                                }`}>
                                                    {count}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Branch 3: User Custom Folders */}
                        <div className="space-y-1">
                            <button
                                type="button"
                                onClick={() => setIsCustomGroupOpen(!isCustomGroupOpen)}
                                className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-black text-purple-400 hover:text-purple-300 transition-colors uppercase tracking-wider"
                            >
                                <div className="flex items-center gap-1.5">
                                    <FolderPlusIcon className="w-3.5 h-3.5 text-purple-400" />
                                    <span>{isRtl ? 'پوشه‌های اختصاصی شما' : 'Custom Folders'}</span>
                                </div>
                                <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${isCustomGroupOpen ? '' : '-rotate-90 rtl:rotate-90'}`} />
                            </button>

                            {isCustomGroupOpen && (
                                <div className="space-y-0.5 rtl:pr-2 ltr:pl-2 border-r-2 rtl:border-r-2 ltr:border-l-2 border-purple-500/20">
                                    {customFolders.map(folder => {
                                        const count = folderCounts[folder.key] || 0;
                                        const isSelected = selectedCategory === folder.key;
                                        const isHovered = hoveredFolder === folder.key;

                                        return (
                                            <div
                                                key={folder.key}
                                                onClick={() => { setSelectedCategory(folder.key); setIsFoldersDrawerOpen(false); }}
                                                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                                                onDragEnter={() => setHoveredFolder(folder.key)}
                                                onDragLeave={() => setHoveredFolder(null)}
                                                onDrop={(e) => handleFolderDrop(e, folder.key)}
                                                className={`group flex items-center justify-between p-2 rounded-xl text-xs font-medium transition-all cursor-pointer border ${
                                                    isSelected
                                                        ? 'bg-purple-600 text-white border-purple-400 shadow-sm font-bold'
                                                        : isHovered
                                                        ? 'bg-purple-500/20 border-purple-400 ring-2 ring-purple-400/40 text-purple-300'
                                                        : 'hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border-transparent'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                                                    <FolderIcon className={`w-3.5 h-3.5 flex-shrink-0 ${isSelected ? 'text-white' : 'text-purple-400'}`} />
                                                    <span className="truncate">{isRtl ? folder.titleFa : folder.titleEn}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                                                        isSelected ? 'bg-white/20 text-white font-bold' : 'text-[var(--color-text-tertiary)]'
                                                    }`}>
                                                        {count}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteCustomFolder(folder.key);
                                                        }}
                                                        className="opacity-0 group-hover:opacity-100 p-0.5 text-rose-400 hover:text-rose-300 transition-opacity"
                                                        title={isRtl ? 'حذف این پوشه' : 'Delete folder'}
                                                    >
                                                        <TrashIcon className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <button
                                        type="button"
                                        onClick={() => setIsNewFolderModalOpen(true)}
                                        className="w-full text-right rtl:text-right ltr:text-left py-1.5 px-2 text-[11px] font-bold text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 rounded-lg transition-colors flex items-center gap-1.5"
                                    >
                                        <span>+</span>
                                        <span>{isRtl ? 'ایجاد پوشه جدید...' : 'Create folder...'}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </aside>

                {/* 2. Middle Panel: Document Cards Grid / List */}
                <main className="flex-1 flex flex-col min-h-0 min-w-0 bg-[var(--color-bg-light)]/20 overflow-y-auto">
                    {/* Header info bar */}
                    <div className="p-3 sm:px-6 border-b border-[var(--color-border)]/60 bg-[var(--color-bg)] flex items-center justify-between gap-2 text-xs flex-shrink-0 flex-wrap">
                        <div className="flex items-center gap-2 text-[var(--color-text-secondary)] font-medium min-w-0 flex-wrap">
                            <button
                                type="button"
                                onClick={() => setIsFoldersDrawerOpen(true)}
                                className="lg:hidden flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold text-xs cursor-pointer"
                            >
                                <FolderIcon className="w-3.5 h-3.5" />
                                <span>{isRtl ? 'پوشه‌ها' : 'Folders'}</span>
                            </button>
                            <span className="text-[var(--color-text-primary)] font-bold truncate">
                                {selectedCategory === 'all' 
                                    ? (isRtl ? 'همه اسناد کتابخانه' : 'All Documents')
                                    : (isRtl ? `پوشه فعال: ${selectedCategory}` : `Folder: ${selectedCategory}`)}
                            </span>
                            <span>•</span>
                            <span>{isRtl ? `نمایش ${filteredFiles.length} از ${knowledgeBaseFiles.length} سند` : `Showing ${filteredFiles.length} of ${knowledgeBaseFiles.length}`}</span>
                            {searchQuery && (
                                <span className="text-amber-500 font-bold bg-amber-500/10 px-2 py-0.5 rounded-md">
                                    {isRtl ? `فیلتر با جستجو: «${searchQuery}»` : `Filter: "${searchQuery}"`}
                                </span>
                            )}
                        </div>
                        <div className="text-[11px] text-[var(--color-text-tertiary)] hidden sm:block">
                            {isRtl ? 'راهنما: کارت سند را بکشید و روی هر پوشه در ستون رها کنید' : 'Tip: Drag document card to any folder in the tree'}
                        </div>
                    </div>

                    {/* Files Container */}
                    <div className="flex-1 p-4 sm:p-6 min-h-0">
                        {filteredFiles.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-[var(--color-text-secondary)]">
                                <DatabaseIcon className="w-16 h-16 mb-4 text-amber-500/40 animate-pulse" />
                                <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-1">
                                    {searchQuery 
                                        ? (isRtl ? 'هیچ سندی مطابق جستجو یافت نشد' : 'No matching documents found')
                                        : (isRtl ? 'این پوشه خالی است' : 'This folder is empty')}
                                </h3>
                                <p className="text-xs text-[var(--color-text-tertiary)] max-w-sm mb-4">
                                    {isRtl 
                                        ? 'می‌توانید اسناد جدید بارگذاری کنید یا اسناد دیگر را با کشیدن و رها کردن (Drag & Drop) به این پوشه منتقل نمایید.' 
                                        : 'Upload documents or drag existing documents onto this folder.'}
                                </p>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                                >
                                    {isRtl ? 'بارگذاری سند جدید' : 'Upload File'}
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
                                {filteredFiles.map((file, idx) => {
                                    const isCurrentActive = file.isActive !== false;
                                    const isSelected = selectedFile?.name === file.name;
                                    const fileCat = file.folderCategory || 'law_books';
                                    const catMeta = RESEARCH_FOLDER_DEFINITIONS[fileCat] || { titleFa: fileCat, titleEn: fileCat, defaultPath: fileCat };
                                    const isDraggingThis = draggedFileName === file.name;
                                    const isBusy = file.processingStatus === 'queued' || file.processingStatus === 'saving' || file.processingStatus === 'extracting' || file.processingStatus === 'analyzing';
                                    const needsReanalysis = isFileNeedingReanalysis(file);

                                    return (
                                        <div
                                            key={`${file.name}-${idx}`}
                                            draggable={true}
                                            onDragStart={(e) => handleDragStart(e, file.name)}
                                            onDragEnd={handleDragEnd}
                                            onClick={() => setSelectedFile(file)}
                                            className={`relative flex flex-col p-4 rounded-2xl border transition-all cursor-pointer select-none group ${
                                                isDraggingThis
                                                    ? 'opacity-40 border-dashed border-amber-500 scale-95'
                                                    : isSelected
                                                    ? 'bg-[var(--color-bg)] border-amber-500 shadow-xl ring-2 ring-amber-500/20'
                                                    : needsReanalysis
                                                    ? 'bg-[var(--color-bg)] border-rose-500/50 hover:border-rose-400 shadow-xs'
                                                    : 'bg-[var(--color-bg)] border-[var(--color-border)] hover:border-amber-400/60 shadow-xs hover:shadow-md'
                                            } ${isCurrentActive ? '' : 'opacity-70'}`}
                                        >
                                            {/* Card Top: Checkbox, Name, and Trash */}
                                            <div className="flex items-start gap-2.5 justify-between">
                                                <div className="flex items-start gap-2.5 min-w-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={isCurrentActive}
                                                        onChange={(e) => {
                                                            e.stopPropagation();
                                                            if (onToggleFileActive) onToggleFileActive(file);
                                                        }}
                                                        className="mt-1 w-4 h-4 text-amber-500 bg-transparent border-[var(--color-border)] rounded focus:ring-amber-500 cursor-pointer flex-shrink-0"
                                                        title={isRtl ? (isCurrentActive ? 'فعال در هوش مصنوعی' : 'غیرفعال') : (isCurrentActive ? 'Active' : 'Inactive')}
                                                    />
                                                    <div className="min-w-0">
                                                        <h4 className={`text-sm font-bold text-[var(--color-text-primary)] leading-snug line-clamp-2 ${
                                                            isCurrentActive ? '' : 'line-through text-[var(--color-text-tertiary)]'
                                                        }`} title={file.name}>
                                                            {file.name}
                                                        </h4>
                                                        <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--color-text-tertiary)] flex-wrap">
                                                            {file.pageCount ? <span>{isRtl ? `${file.pageCount} صفحه` : `${file.pageCount} pages`}</span> : null}
                                                            {file.pageCount ? <span>•</span> : null}
                                                            <span className="font-mono">{file.file?.size ? `${Math.round(file.file.size / 1024)} KB` : (isRtl ? 'متن استخراج‌شده' : 'Text extracted')}</span>
                                                            {isBusy && (
                                                                <span className="text-amber-400 font-bold animate-pulse">
                                                                    • {isRtl ? 'در حال تحلیل و دسته‌بندی...' : 'Indexing...'}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setConfirmState({
                                                            isOpen: true,
                                                            fileName: file.name,
                                                            file: file
                                                        });
                                                    }}
                                                    className="p-1.5 text-[var(--color-text-tertiary)] hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors flex-shrink-0"
                                                    title={isRtl ? 'حذف سند' : 'Delete'}
                                                >
                                                    <TrashIcon className="w-4 h-4" />
                                                </button>
                                            </div>

                                            {/* Error / Incomplete Alert Banner on Card */}
                                            {needsReanalysis && (
                                                <div className="mt-2.5 p-2 rounded-lg bg-rose-500/10 border border-rose-500/35 flex items-center justify-between gap-2">
                                                    <span className="text-[11px] text-rose-300 font-bold truncate" title={file.processingError || ''}>
                                                        {file.processingError || (isRtl ? 'تحلیل موضوعی ناقص یا خطای پردازش' : 'Processing / Indexing failed')}
                                                    </span>
                                                    {onReanalyzeFile && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onReanalyzeFile(file);
                                                            }}
                                                            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-black flex-shrink-0 cursor-pointer"
                                                        >
                                                            <ArrowPathIcon className="w-3 h-3" />
                                                            <span>{isRtl ? 'بررسی مجدد' : 'Re-analyze'}</span>
                                                        </button>
                                                    )}
                                                </div>
                                            )}

                                            {/* Card Search Match Snippet OR Summary Preview */}
                                            {searchQuery.trim() && file.textContent ? (
                                                <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2 mt-2.5 line-clamp-3 leading-relaxed">
                                                    {extractBestSearchSnippet(file.textContent, searchQuery.trim(), 190)}
                                                </p>
                                            ) : file.analysis?.summary && !needsReanalysis ? (
                                                <p className="text-xs text-[var(--color-text-secondary)] mt-2.5 line-clamp-2 leading-relaxed">
                                                    {file.analysis.summary}
                                                </p>
                                            ) : null}

                                            {/* Topics / Badges */}
                                            {file.analysis?.keyTopics && file.analysis.keyTopics.length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-2.5">
                                                    {file.analysis.keyTopics.slice(0, 3).map((topic, i) => (
                                                        <span key={i} className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                                                            {topic}
                                                        </span>
                                                    ))}
                                                    {file.analysis.keyTopics.length > 3 && (
                                                        <span className="text-[10px] text-[var(--color-text-tertiary)]">
                                                            +{file.analysis.keyTopics.length - 3}
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            {/* Bottom Metadata, Category & Re-analyze trigger */}
                                            <div className="mt-3 pt-2.5 border-t border-[var(--color-border)]/60 flex items-center justify-between text-xs gap-2">
                                                <div className="flex items-center gap-1.5 truncate text-[11px] text-amber-500 font-bold">
                                                    <FolderIcon className="w-3.5 h-3.5 flex-shrink-0" />
                                                    <span className="truncate">{isRtl ? catMeta.titleFa : catMeta.titleEn}</span>
                                                </div>
                                                <div className="flex items-center gap-2 flex-shrink-0">
                                                    {onReanalyzeFile && !needsReanalysis && !isBusy && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onReanalyzeFile(file);
                                                            }}
                                                            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--color-bg-light)] hover:bg-amber-500/15 text-[10px] text-[var(--color-text-secondary)] hover:text-amber-400 border border-[var(--color-border)] cursor-pointer transition-colors"
                                                            title={isRtl ? 'بررسی مجدد محتوا، دسته‌بندی و محور مباحث' : 'Re-analyze & re-index'}
                                                        >
                                                            <ArrowPathIcon className="w-3 h-3" />
                                                            <span>{isRtl ? 'بررسی مجدد' : 'Re-analyze'}</span>
                                                        </button>
                                                    )}
                                                    <span className="text-[10px] text-[var(--color-text-tertiary)] font-bold opacity-75">⋮⋮</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </main>

                {/* 3. Detail & Grounded Chat Studio (Fullscreen Overlay on mobile, Right Drawer on lg+) */}
                {selectedFile && (
                    <aside className="fixed inset-0 lg:static lg:inset-auto w-full lg:w-[28rem] xl:w-[32rem] border-r rtl:border-r ltr:border-l border-[var(--color-border)] bg-[var(--color-bg)] flex flex-col flex-shrink-0 min-h-0 z-50 lg:z-20 shadow-2xl animate-fadeIn">
                        {/* Drawer Header */}
                        <div className="p-3.5 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/50 flex items-center justify-between flex-shrink-0">
                            <div className="flex items-center gap-2 min-w-0">
                                <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/30 flex-shrink-0">
                                    <SparklesIcon className="w-4 h-4" />
                                </div>
                                <h3 className="text-sm font-black text-[var(--color-text-primary)] truncate" title={selectedFile.name}>
                                    {selectedFile.name}
                                </h3>
                            </div>
                            <button
                                onClick={() => setSelectedFile(null)}
                                className="p-1.5 rounded-lg hover:bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-colors"
                            >
                                <XIcon className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Tabs Bar */}
                        <div className="flex border-b border-[var(--color-border)] bg-[var(--color-bg)] flex-shrink-0 text-xs font-bold">
                            <button
                                onClick={() => setDetailTab('analysis')}
                                className={`flex-1 py-2.5 text-center border-b-2 transition-all cursor-pointer ${
                                    detailTab === 'analysis'
                                        ? 'border-amber-500 text-amber-500 bg-amber-500/5'
                                        : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                }`}
                            >
                                {isRtl ? 'تحلیل مفهومی' : 'Analysis'}
                            </button>
                            <button
                                onClick={() => setDetailTab('text')}
                                className={`flex-1 py-2.5 text-center border-b-2 transition-all cursor-pointer ${
                                    detailTab === 'text'
                                        ? 'border-amber-500 text-amber-500 bg-amber-500/5'
                                        : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                }`}
                            >
                                {isRtl ? 'متن کامل سند' : 'Full Text'}
                            </button>
                            <button
                                onClick={() => setDetailTab('chat')}
                                className={`flex-1 py-2.5 text-center border-b-2 transition-all cursor-pointer ${
                                    detailTab === 'chat'
                                        ? 'border-amber-500 text-amber-500 bg-amber-500/5'
                                        : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                }`}
                            >
                                {isRtl ? 'کاوش و چت' : 'Grounded Chat'}
                            </button>
                        </div>

                        {/* Drawer Content */}
                        <div className="flex-1 overflow-y-auto p-4 min-h-0">
                            {detailTab === 'analysis' && (
                                <div className="space-y-4 text-xs">
                                    {/* Category Selector + Re-analyze Control */}
                                    <div className="p-3 rounded-xl bg-[var(--color-bg-light)]/40 border border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                                                {isRtl ? 'دسته‌بندی:' : 'Category:'}
                                            </span>
                                            <select
                                                value={selectedFile.folderCategory || 'law_books'}
                                                onChange={async (e) => {
                                                    const newCat = e.target.value as LegalFolderCategory;
                                                    selectedFile.folderCategory = newCat;
                                                    await updateFileCategoryInDB(selectedFile.name, selectedFile.userId || userId, newCat);
                                                    setSelectedFile({ ...selectedFile, folderCategory: newCat });
                                                    showToast(isRtl ? 'دسته‌بندی سند به‌روزرسانی شد.' : 'Document category updated.');
                                                }}
                                                className="text-[11px] font-bold bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg px-2 py-1 text-[var(--color-text-primary)] outline-none focus:border-amber-500"
                                            >
                                                {Object.values(RESEARCH_FOLDER_DEFINITIONS).map((def) => (
                                                    <option key={def.key} value={def.key}>
                                                        {isRtl ? def.titleFa : def.titleEn}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        {onReanalyzeFile && (
                                            <button
                                                type="button"
                                                onClick={() => onReanalyzeFile(selectedFile)}
                                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 text-[11px] font-bold cursor-pointer transition-colors"
                                            >
                                                <ArrowPathIcon className="w-3.5 h-3.5" />
                                                <span>{isRtl ? 'بررسی و نمایه‌سازی مجدد' : 'Re-analyze Document'}</span>
                                            </button>
                                        )}
                                    </div>

                                    {selectedFile.processingStatus === 'error' && (
                                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 space-y-2">
                                            <div className="font-bold">
                                                {isRtl ? 'خطا یا نقص در پردازش سند:' : 'Document Processing Error:'}
                                            </div>
                                            <div className="text-[11px] text-rose-200/90">
                                                {selectedFile.processingError || (isRtl ? 'تجزیه محتوا با مشکل مواجه شد.' : 'Text extraction or analysis failed.')}
                                            </div>
                                        </div>
                                    )}

                                    {selectedFile.analysis?.summary ? (
                                        <div className="space-y-4">
                                            <div className="p-4 rounded-xl bg-[var(--color-bg-light)]/50 border border-[var(--color-border)]">
                                                <h4 className="font-black text-sm text-[var(--color-text-primary)] mb-2">
                                                    {isRtl ? 'خلاصه ماهوی و عصاره سند' : 'Substantive Summary'}
                                                </h4>
                                                <p className="text-[var(--color-text-secondary)] leading-relaxed">
                                                    {selectedFile.analysis.summary}
                                                </p>
                                            </div>

                                            {selectedFile.analysis.keyTopics && selectedFile.analysis.keyTopics.length > 0 && (
                                                <div>
                                                    <h5 className="font-bold text-[var(--color-text-primary)] mb-2">
                                                        {isRtl ? 'محورها و مفاهیم بنیادین ثبت‌شده:' : 'Indexed Core Subject Axes:'}
                                                    </h5>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {selectedFile.analysis.keyTopics.map((topic, i) => (
                                                            <span key={i} className="px-2.5 py-1 bg-amber-500/10 text-amber-400 font-bold rounded-lg border border-amber-500/20">
                                                                {topic}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {selectedFile.analysis.chapterAxes && selectedFile.analysis.chapterAxes.length > 0 && (
                                                <div>
                                                    <h5 className="font-bold text-[var(--color-text-primary)] mb-2">
                                                        {isRtl ? 'سرفصل‌ها و محور مباحث فصول سند:' : 'Document Chapter & Structural Axes:'}
                                                    </h5>
                                                    <ul className="space-y-1.5 list-disc list-inside text-[var(--color-text-secondary)] bg-[var(--color-bg-light)]/30 p-3 rounded-xl border border-[var(--color-border)]">
                                                        {selectedFile.analysis.chapterAxes.map((axis, i) => (
                                                            <li key={i} className="leading-relaxed">{axis}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            {selectedFile.analysis.citedAuthorities && selectedFile.analysis.citedAuthorities.length > 0 && (
                                                <div>
                                                    <h5 className="font-bold text-[var(--color-text-primary)] mb-2">
                                                        {isRtl ? 'نصوص قانونی، آراء و مراجع استنادی کلیدی:' : 'Key Cited Authorities:'}
                                                    </h5>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {selectedFile.analysis.citedAuthorities.map((auth, i) => (
                                                            <span key={i} className="px-2 py-0.5 bg-sky-500/10 text-sky-300 font-semibold rounded-md border border-sky-500/25">
                                                                {auth}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {selectedFile.analysis.suggestedQuestions && selectedFile.analysis.suggestedQuestions.length > 0 && (
                                                <div>
                                                    <h5 className="font-bold text-[var(--color-text-primary)] mb-2">
                                                        {isRtl ? 'پرسش‌های پیشنهادی جهت کاوش عمیق:' : 'Suggested Questions:'}
                                                    </h5>
                                                    <div className="space-y-1.5">
                                                        {selectedFile.analysis.suggestedQuestions.map((q, i) => (
                                                            <button
                                                                key={i}
                                                                onClick={() => {
                                                                    setInputValue(q);
                                                                    handleSendMessage(q);
                                                                }}
                                                                className="w-full text-right rtl:text-right ltr:text-left p-2.5 rounded-xl bg-[var(--color-bg)] hover:bg-amber-500/10 text-[var(--color-text-primary)] hover:text-amber-400 border border-[var(--color-border)] hover:border-amber-400/50 transition-all font-medium flex items-center justify-between gap-2"
                                                            >
                                                                <span>{q}</span>
                                                                <span className="text-amber-500 font-bold">←</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center py-10 space-y-3 text-[var(--color-text-tertiary)]">
                                            <p>{isRtl ? 'تحلیل مفهومی و محور مباحث این سند هنوز ثبت نشده است.' : 'No conceptual analysis available.'}</p>
                                            {onReanalyzeFile && (
                                                <button
                                                    type="button"
                                                    onClick={() => onReanalyzeFile(selectedFile)}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                                                >
                                                    <ArrowPathIcon className="w-4 h-4" />
                                                    <span>{isRtl ? 'اجرای تحلیل و استخراج محورها' : 'Run Analysis & Indexing'}</span>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {detailTab === 'text' && (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] pb-2 border-b border-[var(--color-border)]">
                                        <span>{isRtl ? `حجم متن: ${(selectedFile.textContent || '').length} کاراکتر` : `Length: ${(selectedFile.textContent || '').length} chars`}</span>
                                        <button
                                            onClick={() => {
                                                if (selectedFile.textContent) {
                                                    navigator.clipboard.writeText(selectedFile.textContent);
                                                    showToast(isRtl ? 'متن کامل با موفقیت کپی شد.' : 'Copied to clipboard.');
                                                }
                                            }}
                                            className="px-2.5 py-1 bg-[var(--color-bg-light)] hover:bg-[var(--color-bg)] text-[var(--color-text-primary)] rounded-lg border border-[var(--color-border)] font-bold text-xs"
                                        >
                                            {isRtl ? 'کپی متن کامل' : 'Copy Text'}
                                        </button>
                                    </div>
                                    <div data-allow-copy="true" className="p-3 bg-[var(--color-bg-light)]/40 rounded-xl border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] leading-relaxed whitespace-pre-wrap select-text font-mono max-h-[60vh] overflow-y-auto">
                                        {selectedFile.textContent || (isRtl ? 'متنی در این سند یافت نشد.' : 'No text content available.')}
                                    </div>
                                </div>
                            )}

                            {detailTab === 'chat' && (
                                <div className="flex flex-col h-full space-y-3">
                                    <div className="flex-1 space-y-3 overflow-y-auto">
                                        {(sourceChat[selectedFile.name] || []).map((msg, index) => (
                                            <ChatMessage 
                                                key={msg.id} 
                                                lang={lang} 
                                                message={msg}
                                                copiedState={copiedState} 
                                                onCopy={handleCopy}
                                                onSendMessage={() => {}} 
                                                relatedTopicsTitle=""
                                                onDeleteMessage={(msgId) => {
                                                    const fileId = selectedFile.name;
                                                    setSourceChat(prev => ({
                                                        ...prev,
                                                        [fileId]: (prev[fileId] || []).filter(m => m.id !== msgId)
                                                    }));
                                                }}
                                                activeToolKey="researchMySources"
                                                statusContent={content}
                                                isLastMessage={index === (sourceChat[selectedFile.name]?.length || 0) - 1}
                                                agentMode="non-autonomous"
                                                onUpgradeToAgent={() => {}}
                                                onSlideShowView={onSlideShowView}
                                            />
                                        ))}
                                        {isLoading && <ThinkingIndicator lang={lang} />}
                                    </div>

                                    {/* Mini Chat Input for Document */}
                                    <div className="pt-2 border-t border-[var(--color-border)] flex-shrink-0">
                                        <div className="relative flex items-center">
                                            <input
                                                type="text"
                                                value={inputValue}
                                                onChange={(e) => setInputValue(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && inputValue.trim() && !isLoading) {
                                                        handleSendMessage(inputValue.trim());
                                                    }
                                                }}
                                                placeholder={isRtl ? 'پرسش خود را درباره این سند مطرح کنید...' : 'Ask question about this document...'}
                                                className="w-full text-xs py-2.5 pr-3 pl-10 rtl:pr-3 rtl:pl-10 ltr:pl-3 ltr:pr-10 bg-[var(--color-bg-light)] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-xl outline-none focus:border-amber-500 font-[Vazirmatn]"
                                                disabled={isLoading}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (inputValue.trim() && !isLoading) {
                                                        handleSendMessage(inputValue.trim());
                                                    }
                                                }}
                                                disabled={!inputValue.trim() || isLoading}
                                                className="absolute left-1.5 rtl:left-1.5 ltr:right-1.5 p-1.5 bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors disabled:opacity-40"
                                            >
                                                <SendIcon className="w-3.5 h-3.5 rtl:rotate-180" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </aside>
                )}
            </div>

            {/* New Folder Creation Modal */}
            {isNewFolderModalOpen && (
                <div className="fixed inset-0 bg-slate-950/80 z-[1000] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
                    <form onSubmit={handleCreateCustomFolder} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                            <div className="flex items-center gap-2 text-purple-400 font-bold">
                                <FolderPlusIcon className="w-5 h-5" />
                                <span>{isRtl ? 'ایجاد پوشه موضوعی یا پرونده جدید' : 'Create New Folder'}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsNewFolderModalOpen(false)}
                                className="text-slate-400 hover:text-white"
                            >
                                <XIcon className="w-4 h-4" />
                            </button>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                {isRtl ? 'نام پوشه (مثال: پرونده موکل الف، یا حقوق تجارت الکترونیک):' : 'Folder Name:'}
                            </label>
                            <input
                                type="text"
                                value={newFolderNameInput}
                                onChange={(e) => setNewFolderNameInput(e.target.value)}
                                placeholder={isRtl ? 'نام پوشه جدید را وارد کنید...' : 'Enter folder name...'}
                                className="w-full text-xs p-3 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-purple-500"
                                autoFocus
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setIsNewFolderModalOpen(false)}
                                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                            >
                                {isRtl ? 'انصراف' : 'Cancel'}
                            </button>
                            <button
                                type="submit"
                                disabled={!newFolderNameInput.trim()}
                                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-lg disabled:opacity-40"
                            >
                                {isRtl ? 'ایجاد پوشه' : 'Create Folder'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Real-Time Backup / Restore Animated Progress Modal */}
            {isBackupModalOpen && backupProgress && (
                <div className="fixed inset-0 bg-slate-950/85 z-[1100] flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn">
                    <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 text-right rtl:text-right ltr:text-left">
                        <div className="flex items-center gap-3">
                            <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-emerald-500/20 border border-amber-500/30 text-amber-400">
                                <ShieldCheckIcon className="w-8 h-8 animate-pulse" />
                            </div>
                            <div>
                                <h3 className="text-base sm:text-lg font-black text-white font-lalezar tracking-wide">
                                    {isRestoring 
                                        ? (isRtl ? 'در حال بازیابی اطلاعات و اسناد کتابخانه...' : 'Restoring Library Data...')
                                        : (isRtl ? 'پشتیبان‌گیری پایدار با متد چانک‌های جریانی' : 'Creating High-Stability Streaming Backup...')}
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {backupProgress.stageText}
                                </p>
                            </div>
                        </div>

                        {/* Animated Progress Bar */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-mono font-bold">
                                <span className="text-emerald-400">
                                    {backupProgress.percentage}%
                                </span>
                                <span className="text-slate-400">
                                    {backupProgress.current} / {backupProgress.total}
                                </span>
                            </div>
                            <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
                                <div 
                                    className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 rounded-full transition-all duration-300 shadow-sm"
                                    style={{ width: `${Math.min(100, Math.max(0, backupProgress.percentage))}%` }}
                                ></div>
                            </div>
                        </div>

                        {/* Current File Display */}
                        {backupProgress.currentFileName && (
                            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center gap-2 text-xs font-mono text-slate-300 truncate">
                                <span className="text-amber-400 font-bold">{isRtl ? 'سند در حال پردازش:' : 'Processing:'}</span>
                                <span className="truncate">{backupProgress.currentFileName}</span>
                            </div>
                        )}

                        {backupProgress.percentage === 100 && (
                            <div className="pt-2 flex justify-end">
                                <button
                                    onClick={() => {
                                        setIsBackupModalOpen(false);
                                        setBackupProgress(null);
                                    }}
                                    className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-lg cursor-pointer"
                                >
                                    {isRtl ? 'تأیید و بازگشت' : 'Done'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Document Deletion Confirm Modal */}
            <ConfirmModal
                isOpen={confirmState.isOpen}
                title={isRtl ? 'حذف سند از کتابخانه' : 'Delete Document'}
                message={isRtl 
                    ? `آیا از حذف سند «${confirmState.fileName}» اطمینان دارید؟\nاین فایل به طور کامل از دیتابیس محلی شما حذف خواهد شد.` 
                    : `Are you sure you want to delete "${confirmState.fileName}"?\nThis file will be permanently removed.`}
                onConfirm={() => {
                    if (confirmState.file) {
                        onFileRemove(confirmState.file);
                        if (selectedFile?.name === confirmState.fileName) {
                            setSelectedFile(null);
                        }
                    }
                    setConfirmState(prev => ({ ...prev, isOpen: false, file: null }));
                }}
                onCancel={() => setConfirmState(prev => ({ ...prev, isOpen: false, file: null }))}
                lang={lang}
            />
        </div>
    );
};

export default KnowledgeBaseManager;
