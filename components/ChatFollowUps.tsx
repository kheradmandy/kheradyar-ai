
import React, { useRef, useState, useEffect, useId } from 'react';
import { Language, LanguageContent, ToolKey, ResponseMode, StoredFile, AgentMode } from '../types';
import { SparklesIcon, LanguagesIcon, BookIcon, BrainwaveIcon, GraduationCapIcon, ScaleIcon, MicroscopeIcon, PaperclipIcon, ChartBarIcon, XIcon, LibraryIcon, PlusIcon, DocumentTextIcon } from './Icons';
import { QuestionSourceOptionsBar } from './QuestionSourceOptionsBar';
import { getDefaultLiveSearchEnabled, setDefaultLiveSearchEnabled } from '../services/localAiService';

export const DeepExamGraderFollowUps: React.FC<{
    lang: Language;
    onUploadNextStudent: (files: File[]) => void;
    onGenerateReport: () => void;
}> = ({ lang, onUploadNextStudent, onGenerateReport }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            onUploadNextStudent(Array.from(e.target.files));
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <div className="flex items-start gap-3 my-4 flex-row w-full max-w-none ml-auto mr-auto animate-fadeIn">
            <div className="chat-icon-container flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-[var(--color-bg-lighter)] shadow-sm">
                <GraduationCapIcon className="w-5 h-5 text-[var(--color-primary-accent)]" />
            </div>
            <div className="flex flex-col gap-3 w-full">
                <div className="chat-bubble rounded-bl-none p-5 text-base border-t-4 border-t-[var(--color-ai-accent)] shadow-md">
                    <p className="font-bold mb-3 text-[var(--color-text-primary)]">
                        {lang === 'fa' ? 'عملیات تکمیلی تصحیح اوراق' : 'Grading Follow-up Actions'}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <input 
                            type="file" 
                            multiple 
                            ref={fileInputRef} 
                            onChange={handleFileChange} 
                            className="hidden" 
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="stop-generating-button !rounded-lg !justify-start !text-left !gap-3 !p-3 flex-1 hover:!bg-green-600/10 hover:!border-green-500 transition-colors shadow-sm"
                        >
                            <PaperclipIcon className="w-5 h-5 text-green-500 flex-shrink-0" />
                            <span className="font-semibold text-sm text-[var(--color-text-primary)]">
                                {lang === 'fa' ? 'بارگذاری پاسخنامه دانشجوی بعدی' : 'Upload Next Student Paper'}
                            </span>
                        </button>
                        <button
                            onClick={onGenerateReport}
                            className="stop-generating-button !rounded-lg !justify-start !text-left !gap-3 !p-3 flex-1 hover:!bg-blue-600/10 hover:!border-blue-500 transition-colors shadow-sm"
                        >
                            <ChartBarIcon className="w-5 h-5 text-blue-500 flex-shrink-0" />
                            <span className="font-semibold text-sm text-[var(--color-text-primary)]">
                                {lang === 'fa' ? 'دریافت گزارش کامل عملکرد کلاس' : 'Generate Full Class Report'}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export type FollowUpActionKey = ToolKey | 'deepAnalysis' | 'practicalDissection' | 'proceduralDeficiencies';

export const FollowUpActions: React.FC<{
    onActionClick: (targetToolKey: FollowUpActionKey) => void;
    activeToolKey?: ToolKey;
    content: LanguageContent['status'];
    lang?: Language;
    loadingAction?: FollowUpActionKey | null;
    className?: string;
}> = ({ onActionClick, activeToolKey, content, lang = 'fa', loadingAction, className = '' }) => {
    const isFa = lang === 'fa';
    
    const getPotentialActions = (): { 
        label: string; 
        key: FollowUpActionKey; 
        icon: React.FC<{ className?: string }>; 
        isPrimary?: boolean;
        badge?: string;
        description?: string;
    }[] => {
        const actions: { 
            label: string; 
            key: FollowUpActionKey; 
            icon: React.FC<{ className?: string }>; 
            isPrimary?: boolean;
            badge?: string;
            description?: string;
        }[] = [
            {
                label: isFa ? 'تدوین بخش کاربردی: کالبدشکافی قضاییِ دعوای فرضی' : 'Formulate Phase 2: Forensic Case Dissection',
                key: 'practicalDissection',
                icon: ScaleIcon,
                isPrimary: true,
                badge: isFa ? 'فاز دوم پاسخ' : 'Phase 2',
                description: isFa 
                    ? 'شامل فرض مسئله، دادنامه بدوی، دادنامه تجدیدنظر، نقد آرا، ترمینولوژی قضایی و توصیه‌های محاکم و وکلا'
                    : 'Hypothetical scenario, trial judgment, appellate ruling, decision critique, terminology & directives'
            },
            { 
                label: content?.deepAnalysis || (isFa ? 'آغاز بسط دکترینال عمیق' : 'Deep Doctrinal Expansion'), 
                key: 'deepAnalysis', 
                icon: MicroscopeIcon,
                description: isFa ? 'واکاوی عمیق مبانی نظری و نظریات اساتید' : 'Deep dive into theoretical foundations'
            },
            { 
                label: content?.analyzeComparatively || (isFa ? 'انجام تحلیل تطبیقی' : 'Comparative Analysis'), 
                key: 'comparativeAnalysis', 
                icon: LanguagesIcon,
                description: isFa ? 'مقایسه هنجاری با نظام‌های حقوقی معتبر' : 'Cross-jurisdictional comparative analysis'
            },
            { 
                label: content?.critiqueArgument || (isFa ? 'اعمال نقد دیالکتیکی' : 'Dialectical Critique'), 
                key: 'dialecticalReasoning', 
                icon: SparklesIcon,
                description: isFa ? 'استخراج تز، آنتی‌تز و چالش‌های استدلالی' : 'Thesis, antithesis & synthesis critique'
            },
            { 
                label: content?.analyzeLegislativeIntent || (isFa ? 'تحلیل اراده قانون‌گذار' : 'Legislative Intent Analysis'), 
                key: 'legislativeIntentAnalysis', 
                icon: BookIcon,
                description: isFa ? 'مشروح مذاکرات و غایت وضع هنجار' : 'Legislative history and statutory intent'
            },
            { 
                label: content?.analyzeDomestically || (isFa ? 'تحقیق در قوانین و رویه قضایی داخلی' : 'Domestic Law & Court Precedents'), 
                key: 'mainLegalResearch', 
                icon: BrainwaveIcon,
                description: isFa ? 'تمرکز بر مقررات موضوعه و آراء وحدت رویه' : 'Substantive domestic statutes & precedents'
            },
        ];
        
        return actions.filter(action => action.key !== activeToolKey);
    };

    const actions = getPotentialActions();

    return (
        <div className={`w-full my-4 rounded-2xl bg-gradient-to-b from-[var(--color-bg-light)] to-[var(--color-bg)] border border-[var(--color-border)] p-4 sm:p-5 shadow-lg select-none animate-fadeIn ${className}`}>
            <div className="flex items-center justify-between gap-3 mb-3.5 pb-2.5 border-b border-[var(--color-border)]/70">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex-shrink-0">
                        <SparklesIcon className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-black text-[var(--color-text-primary)] truncate">
                            {content?.followUpActions || (isFa ? 'ادامه‌های تحلیلی پیشنهادی' : 'Suggested Analytical Follow-ups')}
                        </h4>
                        <p className="text-[11px] sm:text-xs text-[var(--color-text-tertiary)] truncate">
                            {isFa ? 'مسیرهای تحلیلی تکمیلی جهت کالبدشکافی عمیق‌تر پاسخ:' : 'Select an analytical track to deepen the inquiry:'}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {actions.map(({ label, key, icon: Icon, isPrimary, badge, description }) => {
                    const isLoading = loadingAction === key;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => onActionClick(key)}
                            disabled={!!loadingAction}
                            className={`group relative text-right rtl:text-right ltr:text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-start gap-3 ${
                                isPrimary
                                    ? 'bg-gradient-to-r from-amber-500/15 via-slate-800/80 to-blue-500/10 border-amber-500/50 hover:border-amber-400 shadow-md md:col-span-2'
                                    : 'bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] border-[var(--color-border)] hover:border-[var(--color-ai-accent)]/50'
                            }`}
                        >
                            <div className={`p-2 rounded-lg flex-shrink-0 mt-0.5 ${
                                isPrimary
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : 'bg-[var(--color-bg-light)] text-[var(--color-primary-accent)]'
                            }`}>
                                {isLoading ? (
                                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                                ) : (
                                    <Icon className="w-4 h-4" />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className={`text-xs sm:text-sm font-black truncate ${
                                        isPrimary ? 'text-amber-300 group-hover:text-amber-200' : 'text-[var(--color-text-primary)] group-hover:text-[var(--color-primary-accent)]'
                                    }`}>
                                        {label}
                                    </span>
                                    {badge && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                            {badge}
                                        </span>
                                    )}
                                </div>
                                {description && (
                                    <p className="text-[11px] text-[var(--color-text-tertiary)] mt-0.5 line-clamp-1">
                                        {description}
                                    </p>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export interface FollowUpSubmitOptions {
    useKnowledgeBase?: boolean;
    knowledgeBaseScope?: 'all' | 'part';
    selectedKnowledgeBaseFiles?: string[];
    useLiveSearch?: boolean;
    overrideFiles?: File[];
}

export const NewQuestionBox: React.FC<{
    lang: Language;
    onSendMessage: (text: string, options?: FollowUpSubmitOptions) => void;
    activeToolKey?: ToolKey;
    knowledgeBaseFiles?: StoredFile[];
    onKnowledgeBaseFilesChange?: (files: FileList | null) => void;
    knowledgeBaseBatchProgress?: { processed: number; total: number } | null;
    agentMode?: AgentMode;
    setAgentMode?: (mode: AgentMode) => void;
    forceLiveSearch?: boolean;
    isLoading?: boolean;
}> = ({
    lang,
    onSendMessage,
    activeToolKey,
    knowledgeBaseFiles = [],
    onKnowledgeBaseFilesChange,
    knowledgeBaseBatchProgress = null,
    agentMode,
    setAgentMode,
    forceLiveSearch = false,
    isLoading = false,
}) => {
    const isFa = lang === 'fa';
    const [inputValue, setInputValue] = useState('');
    const [attachedFiles, setAttachedFiles] = useState<{ file: File; isActive: boolean }[]>([]);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [isDragOver, setIsDragOver] = useState(false);

    const docFileInputId = useId();
    const libraryFileInputId = useId();
    const docFileInputRef = useRef<HTMLInputElement>(null);
    const libraryFileInputRef = useRef<HTMLInputElement>(null);

    const [useKnowledgeBase, setUseKnowledgeBase] = useState<boolean>(() => {
        try {
            const saved = localStorage.getItem('kheradyar_pref_use_kb');
            return saved !== null ? saved === 'true' : true;
        } catch {
            return true;
        }
    });

    const [knowledgeBaseScope, setKnowledgeBaseScope] = useState<'all' | 'part'>(() => {
        try {
            const saved = localStorage.getItem('kheradyar_pref_kb_scope');
            return saved === 'part' ? 'part' : 'all';
        } catch {
            return 'all';
        }
    });

    const [selectedFileNames, setSelectedFileNames] = useState<string[]>(() => {
        try {
            const saved = localStorage.getItem('kheradyar_pref_selected_files');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const [useLiveSearch, setUseLiveSearch] = useState<boolean>(() => getDefaultLiveSearchEnabled());

    useEffect(() => {
        const syncPrefs = () => {
            setUseLiveSearch(getDefaultLiveSearchEnabled());
        };
        window.addEventListener('kheradyar_live_search_pref_changed', syncPrefs);
        return () => window.removeEventListener('kheradyar_live_search_pref_changed', syncPrefs);
    }, []);

    useEffect(() => {
        try { localStorage.setItem('kheradyar_pref_use_kb', String(useKnowledgeBase)); } catch {}
    }, [useKnowledgeBase]);

    useEffect(() => {
        try { localStorage.setItem('kheradyar_pref_kb_scope', knowledgeBaseScope); } catch {}
    }, [knowledgeBaseScope]);

    useEffect(() => {
        try { localStorage.setItem('kheradyar_pref_selected_files', JSON.stringify(selectedFileNames)); } catch {}
    }, [selectedFileNames]);

    useEffect(() => {
        setDefaultLiveSearchEnabled(useLiveSearch);
    }, [useLiveSearch]);

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const handleAttachDocuments = (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        const incoming = Array.from(fileList);

        const emptyFile = incoming.find(f => f.size === 0);
        if (emptyFile) {
            setUploadError(
                isFa
                    ? `فایل «${emptyFile.name}» خالی و بدون محتوا است و قابل بارگذاری نیست.`
                    : `File "${emptyFile.name}" is empty and cannot be uploaded.`
            );
            return;
        }

        setUploadError(null);
        setAttachedFiles(prev => {
            const existingKeys = new Set(prev.map(item => `${item.file.name}_${item.file.size}_${item.file.lastModified}`));
            const additions = incoming
                .filter(f => !existingKeys.has(`${f.name}_${f.size}_${f.lastModified}`))
                .map(file => ({ file, isActive: true }));
            return [...prev, ...additions];
        });

        if (docFileInputRef.current) {
            docFileInputRef.current.value = '';
        }
    };

    const handleUploadToLibrary = (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0 || !onKnowledgeBaseFilesChange) return;
        const incoming = Array.from(fileList);
        const emptyFile = incoming.find(f => f.size === 0);
        if (emptyFile) {
            setUploadError(
                isFa
                    ? `فایل «${emptyFile.name}» خالی است و به کتابخانه اضافه نشد.`
                    : `File "${emptyFile.name}" is empty and cannot be added to the library.`
            );
            return;
        }
        setUploadError(null);
        onKnowledgeBaseFilesChange(fileList);
        setUseKnowledgeBase(true);
        const addedNames = incoming.map(f => f.name);
        setSelectedFileNames(prev => Array.from(new Set([...prev, ...addedNames])));
        if (libraryFileInputRef.current) {
            libraryFileInputRef.current.value = '';
        }
    };

    const activeAttachedFiles = attachedFiles.filter(item => item.isActive).map(item => item.file);

    const buildSubmitOptions = (): FollowUpSubmitOptions => ({
        useKnowledgeBase,
        knowledgeBaseScope,
        selectedKnowledgeBaseFiles: selectedFileNames,
        useLiveSearch: forceLiveSearch || useLiveSearch,
        overrideFiles: activeAttachedFiles.length > 0 ? activeAttachedFiles : undefined,
    });

    const handleSubmit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (isLoading) return;
        const trimmed = inputValue.trim();
        if (!trimmed && activeAttachedFiles.length === 0) return;

        const finalPrompt = trimmed || (
            isFa
                ? 'لطفاً منابع و مستندات جدید پیوست‌شده را با دقت بررسی، استخراج و در ادامه تحلیل قبلی واکاوی فرمایید.'
                : 'Please examine and analyze the newly attached documents and sources in continuation of the preceding analysis.'
        );

        onSendMessage(finalPrompt, buildSubmitOptions());
        setInputValue('');
        setAttachedFiles([]);
        setUploadError(null);
    };

    const handleChipClick = (chipPrompt: string) => {
        if (isLoading) return;
        onSendMessage(chipPrompt, buildSubmitOptions());
        setAttachedFiles([]);
        setUploadError(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isDragOver) setIsDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleAttachDocuments(e.dataTransfer.files);
        }
    };

    const quickChips = isFa ? [
        { label: '🏛️ استراتژی دفاع و تنظیم لایحه', prompt: 'بر اساس استدلال‌های حقوقی فوق و مستندات پیوست‌شده، استراتژی دفاعی مؤثر و متن پیش‌نویس لایحه مستدل (بدوی یا تجدیدنظر) را تنظیم فرمایید.' },
        { label: '📋 خلاصه اجرایی و نکات کلیدی', prompt: 'لطفاً یک جمع‌بندی اجرایی ساختاریافته شامل رئوس مطالب، مستندات قانونی اصلی و نتیجه نهایی پرونده از تحلیل فوق ارائه دهید.' },
        { label: '🛡️ پیش‌بینی دفاعیات طرف مقابل', prompt: 'طرف مقابل یا مرجع رسیدگی چه ایرادات ماهوی و پاسخ‌های احتمالی ممکن است علیه این استدلال مطرح کند و راهکار خنثی‌سازی هر یک چیست؟' },
    ] : [
        { label: '🏛️ Defense Strategy & Pleading Draft', prompt: 'Formulate an actionable defense strategy and structured pleading draft based on the preceding legal analysis and attached documents.' },
        { label: '📋 Executive Summary & Key Takeaways', prompt: 'Provide a structured executive summary highlighting the governing statutes, core reasoning, and bottom-line conclusions.' },
        { label: '🛡️ Anticipate Opposing Arguments', prompt: 'What counter-arguments or substantive defenses might opposing counsel raise against this position, and how should each be rebutted?' },
    ];

    const acceptDocuments = activeToolKey === 'multimediaAnalysis'
        ? 'audio/*,video/*'
        : '.pdf,.docx,.txt,.pptx,.rtf,.json,.csv,image/*,audio/*,video/*';

    return (
        <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`w-full my-6 rounded-2xl bg-gradient-to-b from-[var(--color-bg-light)] to-[var(--color-bg)] border transition-all animate-fadeIn shadow-xl p-4 sm:p-5 ${
                isDragOver
                    ? 'border-2 border-dashed border-amber-400 ring-4 ring-amber-400/20 bg-amber-500/5'
                    : 'border-[var(--color-border)] hover:border-amber-500/40'
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-2.5 border-b border-[var(--color-border)]">
                <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-amber-500/15 text-amber-400 text-lg">✍️</span>
                    <div>
                        <h4 className="text-sm sm:text-base font-black text-[var(--color-text-primary)]">
                            {isFa ? 'طرح پرسش جدید یا تحلیل تکمیلی' : 'Ask a New Question or Follow-up Query'}
                        </h4>
                        <p className="text-[11px] sm:text-xs text-[var(--color-text-tertiary)]">
                            {isFa
                                ? 'پرسش خود را بنویسید، مستندات یا منابع جدید بارگذاری/رها کنید یا از گزینه‌های تحلیلی زیر استفاده نمایید:'
                                : 'Type your query, attach or drop new documents/sources, or pick a quick analytical track below:'}
                        </p>
                    </div>
                </div>

                {knowledgeBaseBatchProgress && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[11px] font-bold">
                        <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                        <span>
                            {isFa
                                ? `در حال نمایه‌سازی منابع جدید (${knowledgeBaseBatchProgress.processed} از ${knowledgeBaseBatchProgress.total})...`
                                : `Indexing new sources (${knowledgeBaseBatchProgress.processed}/${knowledgeBaseBatchProgress.total})...`}
                        </span>
                    </div>
                )}
            </div>

            {/* Source & Library Options Bar (Personal Library All/Part + Add Library Source + Online Search) */}
            <div className="mb-3">
                <QuestionSourceOptionsBar
                    lang={lang}
                    knowledgeBaseFiles={knowledgeBaseFiles}
                    onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                    useKnowledgeBase={useKnowledgeBase}
                    setUseKnowledgeBase={setUseKnowledgeBase}
                    knowledgeBaseScope={knowledgeBaseScope}
                    setKnowledgeBaseScope={setKnowledgeBaseScope}
                    selectedFileNames={selectedFileNames}
                    setSelectedFileNames={setSelectedFileNames}
                    useLiveSearch={forceLiveSearch || useLiveSearch}
                    setUseLiveSearch={setUseLiveSearch}
                    forceLiveSearch={forceLiveSearch}
                    agentMode={agentMode}
                    setAgentMode={setAgentMode}
                    compact
                />
            </div>

            {/* Validation Error Notice */}
            {uploadError && (
                <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-2">
                    <span>{uploadError}</span>
                    <button
                        type="button"
                        onClick={() => setUploadError(null)}
                        className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-300 cursor-pointer shrink-0"
                    >
                        <XIcon className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Newly Attached Documents/Sources List */}
            {attachedFiles.length > 0 && (
                <div className="mb-3 p-2.5 rounded-xl bg-[var(--color-bg)] border border-amber-500/30 space-y-1.5 max-h-36 overflow-y-auto">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-400 px-1 pb-1 border-b border-[var(--color-border)]/50">
                        <span>
                            {isFa
                                ? `مستندات و فایل‌های جدید پیوست‌شده (${activeAttachedFiles.length} مورد فعال):`
                                : `Newly Attached Documents (${activeAttachedFiles.length} active):`}
                        </span>
                        <button
                            type="button"
                            onClick={() => setAttachedFiles([])}
                            className="text-rose-400 hover:text-rose-300 text-[11px] font-semibold cursor-pointer"
                        >
                            {isFa ? 'حذف همه' : 'Clear all'}
                        </button>
                    </div>
                    {attachedFiles.map((item, idx) => (
                        <div
                            key={`${item.file.name}-${item.file.lastModified}-${idx}`}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-all ${
                                item.isActive
                                    ? 'bg-[var(--color-bg-light)] border-[var(--color-primary-accent)]/35 text-[var(--color-text-primary)]'
                                    : 'bg-[var(--color-bg-light)]/40 border-[var(--color-border)] text-[var(--color-text-tertiary)] opacity-60'
                            }`}
                        >
                            <input
                                type="checkbox"
                                checked={item.isActive}
                                onChange={() => {
                                    setAttachedFiles(prev =>
                                        prev.map((entry, i) => (i === idx ? { ...entry, isActive: !entry.isActive } : entry))
                                    );
                                }}
                                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 cursor-pointer shrink-0"
                                title={isFa ? 'فعال / غیرفعال برای ارسال' : 'Toggle active'}
                            />
                            <DocumentTextIcon className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className={`flex-1 truncate font-medium ${!item.isActive ? 'line-through' : ''}`} title={item.file.name}>
                                {item.file.name}
                            </span>
                            <span className="text-[10px] text-[var(--color-text-tertiary)] font-mono shrink-0">
                                {formatFileSize(item.file.size)}
                            </span>
                            <button
                                type="button"
                                onClick={() => setAttachedFiles(prev => prev.filter((_, i) => i !== idx))}
                                className="p-1 rounded-full text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
                                title={isFa ? 'حذف فایل' : 'Remove file'}
                            >
                                <XIcon className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <form onSubmit={handleSubmit} className="relative">
                <textarea
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={3}
                    disabled={isLoading}
                    placeholder={
                        isDragOver
                            ? (isFa ? 'فایل‌های مستندات را اینجا رها کنید...' : 'Drop documents here to attach...')
                            : (isFa
                                ? 'پرسش جدید، استفسار قانونی، تحلیل تکمیلی یا توضیحات مربوط به مستندات جدید را اینجا بنویسید... (Enter برای ارسال)'
                                : 'Write your follow-up question or instructions for newly attached documents here... (Press Enter to send)')
                    }
                    className="w-full p-3.5 sm:p-4 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 text-[var(--color-text-primary)] placeholder-[var(--color-text-tertiary)] text-xs sm:text-sm resize-none outline-none leading-relaxed transition-all"
                />

                {/* Hidden File Inputs */}
                <input
                    id={docFileInputId}
                    ref={docFileInputRef}
                    type="file"
                    multiple
                    onChange={(e) => handleAttachDocuments(e.target.files)}
                    className="hidden"
                    disabled={isLoading}
                />
                {onKnowledgeBaseFilesChange && (
                    <input
                        id={libraryFileInputId}
                        ref={libraryFileInputRef}
                        type="file"
                        multiple
                        onChange={(e) => handleUploadToLibrary(e.target.files)}
                        className="hidden"
                        disabled={isLoading}
                    />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Attach new documents for this follow-up query */}
                        <label
                            htmlFor={docFileInputId}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-xs ${
                                isLoading
                                    ? 'opacity-50 cursor-not-allowed border-[var(--color-border)] text-[var(--color-text-tertiary)]'
                                    : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/35 hover:border-amber-400'
                            }`}
                            title={isFa ? 'بارگذاری فایل یا تصویر جدید (PDF، Word، عکس، صوت، ویدئو) برای این پرسش' : 'Attach new documents or images for this query'}
                        >
                            <PaperclipIcon className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>{isFa ? 'بارگذاری مستندات جدید' : 'Attach Documents'}</span>
                        </label>

                        {/* Upload permanent sources into Personal Library */}
                        {onKnowledgeBaseFilesChange && (
                            <label
                                htmlFor={libraryFileInputId}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-xs ${
                                    isLoading
                                        ? 'opacity-50 cursor-not-allowed border-[var(--color-border)] text-[var(--color-text-tertiary)]'
                                        : 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border-blue-500/35 hover:border-blue-400'
                                }`}
                                title={isFa ? 'افزودن کتاب، مقاله یا منبع جدید به کتابخانه شخصی برای بهره‌گیری در تحلیل' : 'Upload new book/article to Personal Library'}
                            >
                                <LibraryIcon className="w-4 h-4 text-blue-400 shrink-0" />
                                <PlusIcon className="w-3 h-3 text-blue-400 -ms-1 shrink-0" />
                                <span>{isFa ? 'افزودن منبع به کتابخانه' : 'Add Source to Library'}</span>
                            </label>
                        )}

                        <span className="text-[10px] text-[var(--color-text-tertiary)] hidden md:inline">
                            {isFa ? 'یا فایل را روی باکس رها کنید • Shift+Enter خط جدید' : 'Or drag & drop files • Shift+Enter new line'}
                        </span>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading || (!inputValue.trim() && activeAttachedFiles.length === 0)}
                        className="ms-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                    >
                        <span>
                            {!inputValue.trim() && activeAttachedFiles.length > 0
                                ? (isFa ? 'ارسال و تحلیل مستندات جدید' : 'Send & Analyze Attachments')
                                : (isFa ? 'ارسال پرسش جدید' : 'Submit Query')}
                        </span>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 rtl:rotate-180">
                            <path d="M3.105 2.289a.75.75 0 0 0-.826.95l1.414 4.925A1.5 1.5 0 0 0 5.135 9.25h6.115a.75.75 0 0 1 0 1.5H5.135a1.5 1.5 0 0 0-1.442 1.086l-1.414 4.926a.75.75 0 0 0 .826.95 28.896 28.896 0 0 0 15.293-7.154.75.75 0 0 0 0-1.115A28.897 28.897 0 0 0 3.105 2.289Z" />
                        </svg>
                    </button>
                </div>
            </form>

            <div className="mt-3 pt-2.5 border-t border-[var(--color-border)]/60 flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1 me-1">
                    <SparklesIcon className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isFa ? 'پیشنهادهای هوشمند:' : 'Quick Options:'}</span>
                </span>
                {quickChips.map((chip, idx) => (
                    <button
                        key={idx}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleChipClick(chip.prompt)}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-[var(--color-bg)] hover:bg-amber-500/10 text-[var(--color-text-secondary)] hover:text-amber-300 border border-[var(--color-border)] hover:border-amber-500/30 transition-all cursor-pointer font-medium disabled:opacity-50"
                    >
                        {chip.label}
                    </button>
                ))}
            </div>
        </div>
    );
};

export const ResponseModeNotice: React.FC<{
    responseMode: ResponseMode;
    onModeSwitch: (mode: ResponseMode) => void;
    content: LanguageContent;
}> = ({ responseMode, onModeSwitch, content }) => {
    const noticeTemplate = content.status.responseModeNotice;
    const currentModeName = content.responseModes[responseMode].title;
    const otherMode: ResponseMode = responseMode === 'academic' ? 'judicial' : 'academic';
    const otherModeName = content.responseModes[otherMode].title;

    const message = noticeTemplate
        .replace('{currentMode}', currentModeName)
        .replace('{otherMode}', otherModeName);

    const ModeIcon = responseMode === 'academic' ? GraduationCapIcon : ScaleIcon;
    const isAcademic = responseMode === 'academic';

    const handleToggle = () => {
        onModeSwitch(otherMode);
    };
    
    return (
        <div className={`
            relative flex items-center gap-4 max-w-none mx-auto my-6 p-4 sm:p-5
            rounded-2xl border-l-4 sm:border-l-8 
            ${isAcademic ? 'border-l-blue-500 bg-blue-500/10' : 'border-l-purple-500 bg-purple-500/10'}
            border-t border-b border-r border-white/5 backdrop-blur-md shadow-lg animate-fadeIn
        `}>
            <button 
                onClick={handleToggle}
                className={`
                    flex-shrink-0 p-3 rounded-xl cursor-pointer hover:scale-110 active:scale-95 transition-all
                    ${isAcademic ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'}
                    shadow-sm ring-1 ring-white/10
                `}
                title={content.status.switchTo + " " + otherModeName}
            >
                <ModeIcon className="w-8 h-8" />
            </button>
            <p className={`
                text-base sm:text-lg font-semibold leading-relaxed 
                ${isAcademic ? 'text-blue-100/90' : 'text-purple-100/90'}
            `}>
                {message}
            </p>
        </div>
    );
};

export const TranslatorActions: React.FC<{
    messageText: string;
    onAction: (tool: ToolKey, prompt: string) => void;
    content: LanguageContent['status'];
}> = ({ messageText, onAction, content }) => {
    const actions = [
        { key: 'mainLegalResearch' as ToolKey, label: content.detailedDiscussion, icon: BrainwaveIcon },
        { key: 'comparativeAnalysis' as ToolKey, label: content.comparativeDiscussion, icon: LanguagesIcon },
    ];

    return (
        <div className="flex items-start gap-3 my-4 flex-row w-full max-w-none ml-auto mr-auto">
            <div className="chat-icon-container flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-[var(--color-bg-lighter)]">
                <SparklesIcon className="w-5 h-5 text-[var(--color-ai-accent)]" />
            </div>
            <div className="flex flex-col gap-3 w-full">
                <div className="chat-bubble rounded-bl-none p-4 text-base">
                    <p className="font-bold mb-3 text-[var(--color-text-primary)]">{content.followUpActions}</p>
                    <div className="flex flex-col sm:flex-row gap-2">
                        {actions.map(({ key, label, icon: Icon }) => (
                            <button
                                key={key}
                                onClick={() => onAction(key, messageText)}
                                className="stop-generating-button !rounded-lg !justify-start !text-left !gap-3 !p-3 flex-1 hover:!bg-blue-600/10 hover:!border-blue-500 transition-colors"
                            >
                                <Icon className="w-5 h-5 text-[var(--color-primary-accent)] flex-shrink-0" />
                                <span className="font-semibold text-sm text-[var(--color-text-primary)]">{label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
