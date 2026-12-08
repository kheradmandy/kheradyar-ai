import React, { useState, useRef } from 'react';
import { Language, StoredFile, AgentMode } from '../types';
import { GlobeIcon, LibraryIcon, CheckIcon, ChevronDownIcon, XIcon, PlusIcon, PaperclipIcon, BrainwaveIcon } from './Icons';

export interface QuestionSourceOptionsBarProps {
    lang: Language;
    knowledgeBaseFiles?: StoredFile[];
    onKnowledgeBaseFilesChange?: (files: FileList | null) => void;
    useKnowledgeBase: boolean;
    setUseKnowledgeBase: (val: boolean) => void;
    knowledgeBaseScope: 'all' | 'part';
    setKnowledgeBaseScope: (val: 'all' | 'part') => void;
    selectedFileNames: string[];
    setSelectedFileNames: React.Dispatch<React.SetStateAction<string[]>>;
    useLiveSearch: boolean;
    setUseLiveSearch: (val: boolean) => void;
    agentMode?: AgentMode;
    setAgentMode?: (mode: AgentMode) => void;
    compact?: boolean;
    className?: string;
    forceLiveSearch?: boolean;
}

export const QuestionSourceOptionsBar: React.FC<QuestionSourceOptionsBarProps> = ({
    lang,
    knowledgeBaseFiles = [],
    onKnowledgeBaseFilesChange,
    useKnowledgeBase,
    setUseKnowledgeBase,
    knowledgeBaseScope,
    setKnowledgeBaseScope,
    selectedFileNames,
    setSelectedFileNames,
    useLiveSearch,
    setUseLiveSearch,
    agentMode,
    setAgentMode,
    compact = false,
    className = '',
    forceLiveSearch = false
}) => {
    const effectiveLiveSearch = forceLiveSearch || useLiveSearch;
    const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const uploadInputRef = useRef<HTMLInputElement>(null);

    const isRtl = lang === 'fa';
    const totalFilesCount = knowledgeBaseFiles.length;
    const activeSelectedCount = knowledgeBaseScope === 'all' 
        ? totalFilesCount 
        : selectedFileNames.filter(name => knowledgeBaseFiles.some(f => f.name === name)).length;

    // Filter files for modal
    const filteredFiles = knowledgeBaseFiles.filter(f => 
        !searchQuery || f.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleSelectAll = () => {
        setSelectedFileNames(knowledgeBaseFiles.map(f => f.name));
    };

    const handleDeselectAll = () => {
        setSelectedFileNames([]);
    };

    const handleToggleFileName = (name: string) => {
        setSelectedFileNames(prev => {
            if (prev.includes(name)) {
                return prev.filter(n => n !== name);
            } else {
                return [...prev, name];
            }
        });
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && onKnowledgeBaseFilesChange) {
            onKnowledgeBaseFilesChange(e.target.files);
            // Also select newly uploaded files if in partial mode
            const newNames = Array.from(e.target.files).map((f: File) => f.name);
            setSelectedFileNames(prev => [...prev, ...newNames]);
        }
        if (uploadInputRef.current) uploadInputRef.current.value = '';
    };

    return (
        <>
            <div className={`question-source-options-bar flex items-center gap-2 flex-wrap text-xs select-none ${className}`}>
                {/* Agent Mode (if provided) */}
                {setAgentMode && (
                    <button
                        type="button"
                        onClick={() => setAgentMode(agentMode === 'autonomous' ? 'non-autonomous' : 'autonomous')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all shadow-sm border ${
                            agentMode === 'autonomous'
                                ? 'bg-indigo-500/10 text-indigo-600 border-indigo-500/40 dark:text-indigo-400 ring-1 ring-indigo-500/30'
                                : 'bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-bg-lighter)]'
                        }`}
                        title={isRtl ? 'حالت عامل خودمختار (تحلیل چندمرحله‌ای و تصمیم‌گیری عمیق)' : 'Autonomous Agent Mode (Deep Multi-Step Analysis)'}
                    >
                        <BrainwaveIcon className={`w-3.5 h-3.5 ${agentMode === 'autonomous' ? 'text-indigo-500' : ''}`} />
                        <span>{isRtl ? 'دستیار خودمختار' : 'Autonomous Agent'}</span>
                    </button>
                )}

                {/* OPTION 1: استفاده از تمام یا بخشی از کتابخانه شخصی (کتاب‌ها و مقالات دانلود شده) */}
                <div className="inline-flex items-center rounded-xl shadow-sm border transition-all overflow-hidden bg-[var(--color-bg-light)] border-[var(--color-border)]">
                    <button
                        type="button"
                        onClick={() => {
                            if (!useKnowledgeBase) {
                                setUseKnowledgeBase(true);
                            } else {
                                setUseKnowledgeBase(false);
                            }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-bold transition-colors ${
                            useKnowledgeBase
                                ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                                : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-lighter)]'
                        }`}
                        title={
                            isRtl 
                                ? (useKnowledgeBase ? 'کلیک برای غیرفعال‌سازی کتابخانه شخصی' : 'کلیک برای فعال‌سازی استفاده از کتابخانه شخصی')
                                : (useKnowledgeBase ? 'Click to disable Personal Library' : 'Click to enable Personal Library')
                        }
                    >
                        <LibraryIcon className={`w-3.5 h-3.5 ${useKnowledgeBase ? 'text-blue-600 dark:text-blue-400' : ''}`} />
                        <span>
                            {isRtl ? 'کتابخانه شخصی (کتب و مقالات): ' : 'Personal Library: '}
                            <span className={useKnowledgeBase ? 'font-extrabold underline decoration-blue-500/50' : 'font-normal opacity-80'}>
                                {useKnowledgeBase 
                                    ? (knowledgeBaseScope === 'all' 
                                        ? (isRtl ? `تمام منابع (${totalFilesCount})` : `All Sources (${totalFilesCount})`)
                                        : (isRtl ? `بخشی از منابع (${activeSelectedCount})` : `Selected (${activeSelectedCount})`))
                                    : (isRtl ? 'غیرفعال' : 'Off')
                                }
                            </span>
                        </span>
                    </button>

                    {/* Quick Config Button for Library (تمام یا بخشی) */}
                    <button
                        type="button"
                        onClick={() => setIsLibraryModalOpen(true)}
                        className={`px-2 py-1.5 border-l border-[var(--color-border)] rtl:border-l-0 rtl:border-r hover:bg-[var(--color-bg-lighter)] transition-colors flex items-center gap-1 text-[11px] ${
                            useKnowledgeBase ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-[var(--color-text-tertiary)]'
                        }`}
                        title={isRtl ? 'تنظیم نحوه استفاده: تمام یا بخشی از کتابخانه شخصی' : 'Configure: All or part of Personal Library'}
                    >
                        <span>{isRtl ? (knowledgeBaseScope === 'all' ? 'تمام' : 'بخشی') : (knowledgeBaseScope === 'all' ? 'All' : 'Part')}</span>
                        <ChevronDownIcon className="w-3 h-3 opacity-70" />
                    </button>
                </div>

                {/* OPTION 2: جستجوی برخط جمینای (Gemini Live Google Search Grounding) */}
                <button
                    type="button"
                    onClick={() => {
                        if (!forceLiveSearch) {
                            setUseLiveSearch(!useLiveSearch);
                        }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl shadow-sm border font-bold transition-all ${
                        effectiveLiveSearch
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                            : 'bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-bg-lighter)]'
                    } ${forceLiveSearch ? 'cursor-default' : 'cursor-pointer'}`}
                    title={
                        forceLiveSearch
                            ? (isRtl
                                ? 'جستجوی برخط جمینای (Google Search) برای انطباق با آخرین مقررات روز به‌صورت خودکار فعال است'
                                : 'Gemini Live Google Search grounding is automatically enabled for this tool')
                            : (isRtl
                                ? 'فعال یا غیرفعال‌سازی جستجوی برخط Google Search در هسته جمینای ۴ برای قوانین و آرای روز'
                                : 'Toggle Gemini 4 Live Google Search grounding for statutes and recent precedents')
                    }
                >
                    <GlobeIcon className={`w-3.5 h-3.5 ${effectiveLiveSearch ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--color-text-tertiary)]'}`} />
                    <span>
                        {compact
                            ? (isRtl ? 'جستجوی برخط جمینای: ' : 'Gemini Search: ')
                            : (isRtl ? 'جستجوی زنده جمینای: ' : 'Gemini Live Search: ')}
                        <span className={effectiveLiveSearch ? 'font-extrabold text-emerald-800 dark:text-emerald-200' : 'font-normal opacity-80'}>
                            {forceLiveSearch
                                ? (isRtl ? 'فعال خودکار' : 'Always On')
                                : effectiveLiveSearch
                                    ? (isRtl ? 'فعال' : 'Active')
                                    : (isRtl ? 'غیرفعال' : 'Off')}
                        </span>
                    </span>
                </button>
            </div>

            {/* MODAL: انتخاب تمام یا بخشی از کتابخانه شخصی (کتاب‌ها و مقالات دانلود شده) */}
            {isLibraryModalOpen && (
                <div 
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
                    onClick={() => setIsLibraryModalOpen(false)}
                >
                    <div 
                        className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]"
                        onClick={(e) => e.stopPropagation()}
                        dir={isRtl ? 'rtl' : 'ltr'}
                    >
                        {/* Header */}
                        <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-bg-light)]">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500">
                                    <LibraryIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                                        {isRtl ? 'تنظیم منابع کتابخانه شخصی' : 'Personal Library Sources Settings'}
                                    </h3>
                                    <p className="text-[11px] text-[var(--color-text-tertiary)]">
                                        {isRtl ? 'استفاده از تمام یا بخشی از کتاب‌ها و مقالات دانلود شده' : 'Use all or specific parts of your downloaded books & articles'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsLibraryModalOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-lighter)] transition-colors"
                            >
                                <XIcon className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-4 overflow-y-auto space-y-4 flex-1">
                            {/* Toggle Master */}
                            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)]">
                                <div>
                                    <span className="font-bold text-xs text-[var(--color-text-primary)]">
                                        {isRtl ? 'فعال‌سازی استفاده از کتابخانه شخصی' : 'Enable Personal Library Grounding'}
                                    </span>
                                    <p className="text-[11px] text-[var(--color-text-tertiary)] mt-0.5">
                                        {isRtl 
                                            ? 'در صورت فعال بودن، هوش مصنوعی پاسخ را مستند به منابع منتخب شما ارائه می‌دهد.'
                                            : 'When active, the AI will ground answers on your selected library files.'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setUseKnowledgeBase(!useKnowledgeBase)}
                                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                        useKnowledgeBase ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                                    }`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                            useKnowledgeBase ? (isRtl ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'
                                        }`}
                                    />
                                </button>
                            </div>

                            {/* Scope Selector: تمام یا بخشی */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-[var(--color-text-primary)]">
                                    {isRtl ? 'دامنه استفاده از منابع:' : 'Library Scope:'}
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setKnowledgeBaseScope('all');
                                            setUseKnowledgeBase(true);
                                        }}
                                        className={`flex flex-col items-start p-3 rounded-xl border text-right rtl:text-right ltr:text-left transition-all ${
                                            knowledgeBaseScope === 'all'
                                                ? 'bg-blue-500/10 border-blue-500/50 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/30'
                                                : 'bg-[var(--color-bg-light)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-lighter)]'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between w-full mb-1">
                                            <span className="font-bold text-xs">{isRtl ? 'تمام کتابخانه شخصی' : 'All Personal Library'}</span>
                                            {knowledgeBaseScope === 'all' && <CheckIcon className="w-3.5 h-3.5 text-blue-500" />}
                                        </div>
                                        <span className="text-[11px] opacity-80">
                                            {isRtl ? `مراجعه به تمامی ${totalFilesCount} کتاب و مقاله موجود` : `Consult all ${totalFilesCount} stored books & articles`}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setKnowledgeBaseScope('part');
                                            setUseKnowledgeBase(true);
                                        }}
                                        className={`flex flex-col items-start p-3 rounded-xl border text-right rtl:text-right ltr:text-left transition-all ${
                                            knowledgeBaseScope === 'part'
                                                ? 'bg-blue-500/10 border-blue-500/50 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/30'
                                                : 'bg-[var(--color-bg-light)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-lighter)]'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between w-full mb-1">
                                            <span className="font-bold text-xs">{isRtl ? 'بخشی از کتابخانه شخصی' : 'Selected Sources (Part)'}</span>
                                            {knowledgeBaseScope === 'part' && <CheckIcon className="w-3.5 h-3.5 text-blue-500" />}
                                        </div>
                                        <span className="text-[11px] opacity-80">
                                            {isRtl ? `انتخاب گزینشی منابع (${activeSelectedCount} منبع فعال)` : `Custom selection (${activeSelectedCount} sources active)`}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Detailed List of Files (when in partial mode or to inspect library) */}
                            <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-[var(--color-text-primary)]">
                                        {isRtl ? 'فهرست کتاب‌ها و مقالات موجود:' : 'Books & Articles in Library:'}
                                    </span>
                                    {knowledgeBaseFiles.length > 0 && knowledgeBaseScope === 'part' && (
                                        <div className="flex items-center gap-2 text-[11px]">
                                            <button
                                                type="button"
                                                onClick={handleSelectAll}
                                                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                                            >
                                                {isRtl ? 'انتخاب همه' : 'Select All'}
                                            </button>
                                            <span className="text-[var(--color-text-tertiary)]">|</span>
                                            <button
                                                type="button"
                                                onClick={handleDeselectAll}
                                                className="text-rose-500 hover:underline font-medium"
                                            >
                                                {isRtl ? 'لغو همه' : 'Deselect All'}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {knowledgeBaseFiles.length === 0 ? (
                                    <div className="p-4 rounded-xl border border-dashed border-[var(--color-border)] text-center space-y-3 bg-[var(--color-bg-light)]">
                                        <PaperclipIcon className="w-6 h-6 mx-auto text-[var(--color-text-tertiary)]" />
                                        <p className="text-xs text-[var(--color-text-secondary)]">
                                            {isRtl 
                                                ? 'هنوز کتاب یا مقاله‌ای در کتابخانه شخصی بارگذاری نشده است.' 
                                                : 'No books or articles are currently uploaded in your personal library.'}
                                        </p>
                                        {onKnowledgeBaseFilesChange && (
                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => uploadInputRef.current?.click()}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow transition-all cursor-pointer"
                                                >
                                                    <PlusIcon className="w-3.5 h-3.5" />
                                                    <span>{isRtl ? 'بارگذاری کتاب یا مقاله' : 'Upload Book / Article'}</span>
                                                </button>
                                                <input
                                                    ref={uploadInputRef}
                                                    type="file"
                                                    onChange={handleFileUpload}
                                                    multiple
                                                    className="hidden"
                                                />
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        {knowledgeBaseFiles.length > 5 && (
                                            <input
                                                type="text"
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                placeholder={isRtl ? 'جستجو در نام کتاب‌ها و مقالات...' : 'Filter files...'}
                                                className="w-full px-3 py-1.5 rounded-lg text-xs bg-[var(--color-bg-light)] border border-[var(--color-border)] focus:outline-none focus:border-blue-500"
                                            />
                                        )}

                                        <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1 rtl:pr-0 rtl:pl-1">
                                            {filteredFiles.map((file) => {
                                                const isSelected = knowledgeBaseScope === 'all' 
                                                    ? true 
                                                    : selectedFileNames.includes(file.name);
                                                return (
                                                    <div
                                                        key={file.name}
                                                        onClick={() => {
                                                            if (knowledgeBaseScope === 'part') {
                                                                handleToggleFileName(file.name);
                                                            }
                                                        }}
                                                        className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs transition-all ${
                                                            knowledgeBaseScope === 'part' ? 'cursor-pointer' : 'opacity-90'
                                                        } ${
                                                            isSelected
                                                                ? 'bg-blue-500/10 border-blue-500/40 text-[var(--color-text-primary)]'
                                                                : 'bg-[var(--color-bg-light)] border-[var(--color-border)] text-[var(--color-text-secondary)] opacity-60'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            disabled={knowledgeBaseScope === 'all'}
                                                            onChange={() => handleToggleFileName(file.name)}
                                                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                        />
                                                        <PaperclipIcon className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                                                        <span className="truncate flex-grow font-medium" title={file.name}>
                                                            {file.name}
                                                        </span>
                                                        {file.analysis?.keyTopics && file.analysis.keyTopics.length > 0 && (
                                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-tertiary)] flex-shrink-0">
                                                                {file.analysis.keyTopics[0]}
                                                            </span>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {onKnowledgeBaseFilesChange && (
                                            <div className="pt-2">
                                                <button
                                                    type="button"
                                                    onClick={() => uploadInputRef.current?.click()}
                                                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-dashed border-[var(--color-border)] hover:bg-[var(--color-bg-light)] text-xs text-[var(--color-text-secondary)] font-semibold transition-colors cursor-pointer"
                                                >
                                                    <PlusIcon className="w-3.5 h-3.5" />
                                                    <span>{isRtl ? 'افزودن کتاب یا مقاله جدید به کتابخانه' : 'Add New Book/Article to Library'}</span>
                                                </button>
                                                <input
                                                    ref={uploadInputRef}
                                                    type="file"
                                                    onChange={handleFileUpload}
                                                    multiple
                                                    className="hidden"
                                                />
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-bg-light)] flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setIsLibraryModalOpen(false)}
                                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md transition-colors"
                            >
                                {isRtl ? 'تأیید و بازگشت به سؤال' : 'Apply & Return to Question'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
