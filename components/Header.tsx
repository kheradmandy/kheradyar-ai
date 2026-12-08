import React, { useState, useRef, useEffect } from 'react';
import { LanguageContent, Language, Theme, ResponseMode, AIEngineConfig, ResponseLanguage } from '../types';
import { 
    Bars3Icon, KheradyarIcon, ComputerDesktopIcon, DevicePhoneMobileIcon, 
    WrenchScrewdriverIcon, HomeIcon, SunIcon, MoonIcon, UKFlagIcon, IranFlagIcon, 
    LibraryIcon, ClipboardDocumentCheckIcon, GraduationCapIcon, ScaleIcon, SignalIcon, 
    InsightGuideIcon, ArrowDownTrayIcon, CpuChipIcon, SparklesIcon, EllipsisHorizontalIcon,
    XIcon, DatabaseIcon, ShieldCheckIcon, EnterpriseWorkbenchIcon, GlobeIcon
} from './Icons';
import { countries, RESPONSE_LANGUAGES } from '../constants';
import { getAIModelById } from '../services/aiModelCatalog';
import { getDefaultLiveSearchEnabled, setDefaultLiveSearchEnabled } from '../services/localAiService';
import { usePWAInstall } from '../utils/usePWAInstall';

interface HeaderProps {
    content: LanguageContent;
    onTitleClick: () => void;
    lang: Language;
    setLang: (lang: Language) => void;
    theme: Theme;
    setTheme: (theme: Theme) => void;
    isRightSidebarOpen: boolean;
    setIsRightSidebarOpen: (isOpen: boolean) => void;
    isLeftSidebarOpen?: boolean;
    onToggleLeftSidebar: () => void;
    simulateMobile: boolean;
    setSimulateMobile: (simulate: boolean) => void;
    appTitle: string;
    appSubtitle?: string;
    onHomeClick: () => void;
    onResearchSourcesClick: () => void;
    onDirectivesClick: () => void;
    onToolsReportClick?: () => void;
    onInstallClick?: () => void;
    onOpenOfflineCenter?: () => void;
    onModeSwitch: (mode: ResponseMode) => void;
    onLiveConsultationClick?: () => void;
    selectedCountry: string;
    setSelectedCountry: (country: string) => void;
    responseLanguage?: ResponseLanguage;
    setResponseLanguage?: (rl: ResponseLanguage) => void;
    isJudicial?: boolean;
    aiEngineConfig?: AIEngineConfig;
    onOpenAIEngineModal?: () => void;
    onSelectAIModel?: (modelId: string, engineType?: 'cloud' | 'local') => void;
    onOpenLegalCorpusModal?: () => void;
    onOpenComplianceModal?: () => void;
    onOpenEnterpriseWorkbench?: (tab?: 'vault' | 'workflows' | 'playbooks' | 'governance') => void;
}

export const Header: React.FC<HeaderProps> = ({ 
    content, 
    onTitleClick, 
    lang, 
    setLang,
    theme,
    setTheme,
    isRightSidebarOpen, 
    setIsRightSidebarOpen, 
    isLeftSidebarOpen = true,
    onToggleLeftSidebar, 
    simulateMobile, 
    setSimulateMobile, 
    appTitle,
    appSubtitle,
    onHomeClick,
    onResearchSourcesClick,
    onDirectivesClick,
    onToolsReportClick,
    onInstallClick,
    onOpenOfflineCenter,
    onModeSwitch,
    onLiveConsultationClick,
    selectedCountry,
    setSelectedCountry,
    responseLanguage = 'fa',
    setResponseLanguage,
    isJudicial: isJudicialProp,
    aiEngineConfig,
    onOpenAIEngineModal,
    onSelectAIModel,
    onOpenLegalCorpusModal,
    onOpenComplianceModal,
    onOpenEnterpriseWorkbench
}) => {
    const isJudicial = isJudicialProp ?? (appTitle.includes('قضایی') || appTitle.includes('Judicial'));
    const otherMode: ResponseMode = isJudicial ? 'academic' : 'judicial';
    const isFa = lang === 'fa';

    // Unified dropdown menu state for touch & desktop
    const [activeDropdown, setActiveDropdown] = useState<'jurisdiction' | 'model' | 'more' | null>(null);
    const [liveSearchEnabled, setLiveSearchEnabled] = useState<boolean>(() => getDefaultLiveSearchEnabled());
    const controlsContainerRef = useRef<HTMLDivElement>(null);

    const isMoreMenuOpen = activeDropdown === 'more';
    const { isInstallable, isStandalone, isIOS, isOnline, isManualOffline, install } = usePWAInstall();

    useEffect(() => {
        const syncLiveSearch = () => {
            setLiveSearchEnabled(getDefaultLiveSearchEnabled());
        };
        window.addEventListener('kheradyar_live_search_pref_changed', syncLiveSearch);
        return () => window.removeEventListener('kheradyar_live_search_pref_changed', syncLiveSearch);
    }, []);

    // Close open dropdown when clicking outside or pressing Escape
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (controlsContainerRef.current && !controlsContainerRef.current.contains(event.target as Node)) {
                setActiveDropdown(null);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setActiveDropdown(null);
            }
        };

        if (activeDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [activeDropdown]);

    return (
        <header className={`flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)]/85 backdrop-blur-md sticky top-0 z-50 h-14 sm:h-16 md:h-20 ${simulateMobile ? 'px-2 gap-1' : 'px-2 sm:px-6 gap-1.5 sm:gap-4'} overflow-visible`}>
            {/* Left/Start: Branding, Sidebar Toggle & Active Mode Badge */}
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
                {/* Left (Chats) Sidebar Toggle */}
                <button 
                    onClick={onToggleLeftSidebar} 
                    className={`icon-btn !p-1.5 sm:!p-2 flex-shrink-0 transition-colors ${!isLeftSidebarOpen ? 'bg-[var(--color-primary-accent)]/15 text-[var(--color-primary-accent)] border border-[var(--color-primary-accent)]/40 shadow-sm' : ''}`}
                    aria-label={isFa ? (isLeftSidebarOpen ? 'بستن ستون چت‌ها' : 'نمایش ستون چت‌ها') : (isLeftSidebarOpen ? 'Close Chats' : 'Show Chats')}
                    title={isFa ? (isLeftSidebarOpen ? 'بستن ستون چت‌ها و گفتگوها' : 'نمایش ستون چت‌ها و گفتگوها') : (isLeftSidebarOpen ? 'Close Chats & History' : 'Show Chats & History')}
                >
                    <Bars3Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
                
                {/* Official Application Logo & Branding */}
                <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">
                    <div className="relative flex-shrink-0">
                        <KheradyarIcon
                            className={`rounded-xl ${simulateMobile ? 'w-8 h-8' : 'w-9 h-9 sm:w-11 sm:h-11 md:w-12 md:h-12'}`}
                            expandable
                            lang={lang}
                            onOpenAbout={onTitleClick}
                            title={isFa ? 'مشاهده لوگو در ابعاد بزرگتر' : 'View logo in larger size'}
                        />
                        <span className="pointer-events-none absolute -top-1 -right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400 ring-2 ring-[var(--color-bg)] animate-pulse"></span>
                    </div>
                    <button 
                        type="button"
                        onClick={onTitleClick} 
                        className="flex flex-col justify-center hover:opacity-90 transition-opacity text-right rtl:text-right ltr:text-left min-w-0 flex-1 overflow-hidden group cursor-pointer bg-transparent border-0 p-0"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            <h1 className={`font-black font-lalezar text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 leading-tight truncate ${simulateMobile ? 'text-xs' : 'text-xs sm:text-xl lg:text-2xl'}`}>
                                {appTitle}
                            </h1>
                        </div>
                        {!simulateMobile && (
                            <p className="hidden lg:block w-full text-[11px] text-[var(--color-text-secondary)] font-medium opacity-90 truncate">
                                {appSubtitle || content.subtitle}
                            </p>
                        )}
                    </button>
                </div>
            </div>

            {/* Right/End: Streamlined Primary Controls & Consolidated Workspace Menu */}
            <div ref={controlsContainerRef} className="flex items-center gap-1 sm:gap-2 flex-shrink-0 justify-end flex-nowrap overflow-visible py-1 z-20">
                
                {/* 0. Always-Visible Mode Switcher: Kheradyar Research <-> Kheradyar Judicial */}
                <div
                    role="group"
                    aria-label={isFa ? 'تغییر وضعیت بین خردیار پژوهشی و خردیار قضایی' : 'Switch between Research and Judicial modes'}
                    className="flex items-center p-0.5 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] shadow-xs flex-shrink-0"
                >
                    <button
                        type="button"
                        onClick={() => {
                            if (isJudicial) onModeSwitch('academic');
                        }}
                        aria-pressed={!isJudicial}
                        title={isFa ? 'ورود / تغییر به بخش «خردیار پژوهشی»' : 'Switch to KheradYar Research Mode'}
                        className={`flex items-center gap-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                            simulateMobile ? 'px-1.5 py-1 text-[10px]' : 'px-1.5 sm:px-2.5 py-1 text-[10px] sm:text-xs'
                        } ${
                            !isJudicial
                                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg)]'
                        }`}
                    >
                        <GraduationCapIcon className={`${simulateMobile ? 'w-3 h-3' : 'w-3 h-3 sm:w-3.5 sm:h-3.5'} flex-shrink-0`} />
                        <span className={simulateMobile ? 'inline' : 'inline lg:hidden'}>
                            {isFa ? 'پژوهشی' : 'Research'}
                        </span>
                        {!simulateMobile && (
                            <span className="hidden lg:inline">
                                {isFa ? 'خردیار پژوهشی' : 'Research'}
                            </span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (!isJudicial) onModeSwitch('judicial');
                        }}
                        aria-pressed={isJudicial}
                        title={isFa ? 'ورود / تغییر به بخش «خردیار قضایی»' : 'Switch to KheradYar Judicial Mode'}
                        className={`flex items-center gap-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                            simulateMobile ? 'px-1.5 py-1 text-[10px]' : 'px-1.5 sm:px-2.5 py-1 text-[10px] sm:text-xs'
                        } ${
                            isJudicial
                                ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg)]'
                        }`}
                    >
                        <ScaleIcon className={`${simulateMobile ? 'w-3 h-3' : 'w-3 h-3 sm:w-3.5 sm:h-3.5'} flex-shrink-0`} />
                        <span className={simulateMobile ? 'inline' : 'inline lg:hidden'}>
                            {isFa ? 'قضایی' : 'Judicial'}
                        </span>
                        {!simulateMobile && (
                            <span className="hidden lg:inline">
                                {isFa ? 'خردیار قضایی' : 'Judicial'}
                            </span>
                        )}
                    </button>
                </div>

                {/* 1. Primary Control: Governing Legal Jurisdiction */}
                <div className="relative flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => setActiveDropdown(prev => prev === 'jurisdiction' ? null : 'jurisdiction')}
                        aria-expanded={activeDropdown === 'jurisdiction'}
                        className={`flex items-center gap-1 sm:gap-1.5 bg-[var(--color-bg-light)] border px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-xl shadow-xs transition-all text-[11px] sm:text-xs font-bold cursor-pointer text-[var(--color-text-primary)] ${activeDropdown === 'jurisdiction' ? 'border-amber-400 ring-1 ring-amber-400/30' : 'border-[var(--color-border)] hover:border-amber-400/60'}`}
                        title={isFa ? `قلمرو حقوقی حاکم: ${selectedCountry} (کلیک جهت تغییر)` : `Governing Jurisdiction: ${selectedCountry}`}
                    >
                        <span className="text-amber-400">⚖️</span>
                        <span className={`whitespace-nowrap ${simulateMobile ? 'hidden' : 'hidden sm:inline'}`}>{isFa ? 'قلمرو' : 'Jurisdiction'}</span>
                        <span className="text-[10px] text-amber-300 font-normal hidden xl:inline-block max-w-[70px] truncate">
                            {countries.find(c => c.key === selectedCountry)?.[isFa ? 'labelFa' : 'labelEn'] || selectedCountry}
                        </span>
                        <span className="text-[9px] sm:text-[10px] opacity-60">▼</span>
                    </button>

                    {/* Floating Dropdown Menu */}
                    {activeDropdown === 'jurisdiction' && (
                        <div className="fixed sm:absolute top-14 sm:top-full mt-1 sm:mt-2 inset-x-2 sm:inset-x-auto sm:end-0 z-[100] sm:w-64 bg-slate-900/98 border border-slate-700 rounded-2xl p-1.5 shadow-2xl backdrop-blur-xl text-right rtl:text-right ltr:text-left animate-fadeIn">
                            <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-800 flex items-center justify-between">
                                <span>{isFa ? 'انتخاب قلمرو حقوقی حاکم' : 'Select Jurisdiction'}</span>
                                <span className="text-amber-400 text-[10px]">⚖️ {selectedCountry}</span>
                            </div>
                            <div className="max-h-60 overflow-y-auto no-scrollbar py-1 space-y-0.5">
                                {countries.map(c => {
                                    const isSelected = c.key === selectedCountry;
                                    return (
                                        <button
                                            key={c.key}
                                            type="button"
                                            onClick={() => {
                                                setSelectedCountry(c.key);
                                                setActiveDropdown(null);
                                            }}
                                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                                isSelected 
                                                    ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40' 
                                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                            }`}
                                        >
                                            <span className="truncate">{isFa ? c.labelFa : c.labelEn}</span>
                                            {isSelected && <span className="text-amber-400 text-xs font-bold">✓</span>}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Quota / subscription status is rendered in the dedicated bottom SubscriptionStatusBanner */}

                {/* 2. Unified Gemini 4 & Live Google Search Control */}
                {onOpenAIEngineModal && (() => {
                    const activeModelId = aiEngineConfig?.selectedModelId || 'gemini-4-hydrogen';
                    const activeModel = getAIModelById(activeModelId);
                    const isAutoActive = !aiEngineConfig?.isManualSelection || !!aiEngineConfig?.autoSelectModel;

                    const quickModels = [
                        { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (High)', tag: isFa ? 'پیش‌فرض دکتری' : 'Flagship High' },
                        { id: 'gemini-4-hydrogen-xhigh', label: 'Gemini 4 Hydrogen X-High', tag: isFa ? 'تحلیل غامض و عامل خودمختار' : 'X-High Deep' },
                        { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite', tag: isFa ? 'سریع کمکی' : 'Fast Aux' }
                    ];

                    return (
                        <div className="relative flex-shrink-0">
                            <button 
                                type="button"
                                onClick={() => setActiveDropdown(prev => prev === 'model' ? null : 'model')} 
                                aria-expanded={activeDropdown === 'model'}
                                className="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border transition-all cursor-pointer shadow-xs text-[11px] sm:text-xs font-bold bg-gradient-to-r from-amber-500/15 via-blue-500/10 to-emerald-500/15 text-amber-300 border-amber-500/40 hover:border-amber-400 shadow-sm"
                                aria-label={isFa ? 'موتور هوش مصنوعی جمینای ۴' : 'Google Gemini 4 Engine'}
                                title={isFa 
                                    ? `موتور فعال: ${activeModel.name} | جستجوی برخط: ${liveSearchEnabled ? 'فعال' : 'غیرفعال'} — کلیک جهت تنظیم` 
                                    : `Active Engine: ${activeModel.name} | Live Search: ${liveSearchEnabled ? 'Active' : 'Off'} — Click to configure`}
                            >
                                <SparklesIcon className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                                <GlobeIcon className={`w-3 h-3 flex-shrink-0 ${liveSearchEnabled ? 'text-emerald-400' : 'text-slate-400 opacity-60'}`} />
                                <span className={`whitespace-nowrap ${simulateMobile ? 'hidden' : 'hidden sm:inline lg:hidden'}`}>
                                    {isFa ? 'جمینای ۴' : 'Gemini 4'}
                                </span>
                                <span className={`whitespace-nowrap ${simulateMobile ? 'hidden' : 'hidden lg:inline'}`}>
                                    {liveSearchEnabled
                                        ? (isFa ? `جمینای ۴ · جستجوی برخط` : `Gemini 4 · Live Search`)
                                        : (isFa ? 'جمینای ۴' : 'Gemini 4')}
                                </span>
                                <span className="text-[9px] sm:text-[10px] opacity-60">▼</span>
                            </button>

                            {/* Floating Unified Dropdown for Gemini Models & Live Google Search */}
                            {activeDropdown === 'model' && (
                                <div className="fixed sm:absolute top-14 sm:top-full mt-1 sm:mt-2 inset-x-2 sm:inset-x-auto sm:end-0 z-[100] sm:w-80 bg-slate-900/98 border border-slate-700 rounded-2xl p-2 shadow-2xl backdrop-blur-xl text-right rtl:text-right ltr:text-left animate-fadeIn">
                                    <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-800 flex items-center justify-between">
                                        <span>{isFa ? 'موتور هوش مصنوعی (Google Gemini 4)' : 'AI Engine (Google Gemini 4)'}</span>
                                        <span className="text-amber-400 text-[10px] truncate max-w-[130px]">{activeModel.version || activeModel.name}</span>
                                    </div>
                                    <div className="py-1.5 space-y-1 max-h-[70vh] overflow-y-auto custom-scrollbar">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActiveDropdown(null);
                                                if (onSelectAIModel) {
                                                    onSelectAIModel('auto', 'cloud');
                                                } else if (onOpenAIEngineModal) {
                                                    onOpenAIEngineModal();
                                                }
                                            }}
                                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                                isAutoActive
                                                    ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40'
                                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5">
                                                <span>⚡</span>
                                                <span>{isFa ? 'انتخاب خودکار هوشمند' : 'Smart Auto-Select'}</span>
                                            </div>
                                            {isAutoActive && <span className="text-amber-400 text-xs font-bold">✓</span>}
                                        </button>

                                        {quickModels.map(m => {
                                            const isSelected = !isAutoActive && activeModelId === m.id;
                                            return (
                                                <button
                                                    key={m.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setActiveDropdown(null);
                                                        if (onSelectAIModel) {
                                                            onSelectAIModel(m.id, 'cloud');
                                                        } else if (onOpenAIEngineModal) {
                                                            onOpenAIEngineModal();
                                                        }
                                                    }}
                                                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                                        isSelected 
                                                            ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40' 
                                                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                                    }`}
                                                >
                                                    <span className="truncate">
                                                        {m.label} <span className="text-[10px] text-slate-400">({m.tag})</span>
                                                    </span>
                                                    {isSelected && <span className="text-amber-400 text-xs font-bold">✓</span>}
                                                </button>
                                            );
                                        })}

                                        <div className="border-t border-slate-800 my-1.5"></div>

                                        {/* Integrated Gemini Live Search Toggle Section */}
                                        <div className="px-2 py-1.5 rounded-xl bg-slate-800/60 border border-slate-700/70">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    <GlobeIcon className={`w-3.5 h-3.5 shrink-0 ${liveSearchEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />
                                                    <span className="text-[11px] font-bold text-slate-200 truncate">
                                                        {isFa ? 'جستجوی برخط جمینای (Google Search)' : 'Gemini Live Search'}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const next = !liveSearchEnabled;
                                                        setLiveSearchEnabled(next);
                                                        setDefaultLiveSearchEnabled(next);
                                                    }}
                                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer shrink-0 ${
                                                        liveSearchEnabled
                                                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30'
                                                            : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                                                    }`}
                                                >
                                                    {liveSearchEnabled ? (isFa ? 'فعال' : 'Active') : (isFa ? 'غیرفعال' : 'Off')}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-800 my-1"></div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActiveDropdown(null);
                                                onOpenAIEngineModal();
                                            }}
                                            className="w-full text-center py-1.5 text-[11px] font-bold text-amber-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                        >
                                            {isFa ? '⚙️ تنظیمات پیشرفته هسته Gemini 4...' : '⚙️ Gemini 4 Engine Settings...'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })()}

                {/* 3. Primary Control: Theme Switcher (Desktop/Tablet) */}
                <button 
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
                    className={`icon-btn flex-shrink-0 ${simulateMobile ? 'hidden' : 'hidden sm:flex'}`} 
                    aria-label={isFa ? 'تغییر تم' : 'Toggle Theme'}
                    title={isFa ? 'تغییر تم (روشن / تاریک)' : 'Toggle Theme (Light / Dark)'}
                >
                    {theme === 'dark' ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
                </button>

                {/* 4. Primary Control: UI Language Switcher (Desktop/Tablet) */}
                <button 
                    onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')} 
                    className={`icon-btn flex-shrink-0 ${simulateMobile ? 'hidden' : 'hidden sm:flex'}`} 
                    aria-label={isFa ? 'تغییر زبان رابط کاربری' : 'Switch UI Language'} 
                    title={isFa ? `زبان رابط کاربری: فارسی (کلیک جهت انگلیسی)` : `UI Language: English (Click for Persian)`}
                >
                    {lang === 'fa' ? <UKFlagIcon className="w-5 h-5 rounded-sm" /> : <IranFlagIcon className="w-5 h-5 rounded-sm" />}
                </button>

                {/* 4.5 Enterprise Legal Workbench Quick Launch (Icon-only Desktop) */}
                {onOpenEnterpriseWorkbench && !simulateMobile && (
                    <button
                        type="button"
                        onClick={() => onOpenEnterpriseWorkbench('vault')}
                        className="hidden md:flex icon-btn !text-amber-300 border border-amber-500/40 bg-slate-800/90 hover:bg-slate-700 hover:!border-amber-400 flex-shrink-0"
                        aria-label={isFa ? 'فرامیز حقوقی سازمانی خِرَدیار' : 'Enterprise Legal Workbench'}
                        title={isFa ? 'فرامیز حقوقی سازمانی خزانه اسناد، جدول مرور، جریان کار و ردگیری تغییرات قرارداد' : 'Enterprise Legal Workbench (Vault · Workflows · Track Changes)'}
                    >
                        <EnterpriseWorkbenchIcon className="w-5 h-5 text-amber-400 flex-shrink-0" />
                    </button>
                )}

                {/* 4.6 Unified Written/Multimedia Forensics & Live Voice Courtroom Launch (Icon-only Desktop) */}
                {onLiveConsultationClick && !simulateMobile && (
                    <button
                        type="button"
                        onClick={onLiveConsultationClick}
                        className="hidden md:flex icon-btn !text-rose-400 border border-rose-500/40 bg-slate-800/90 hover:bg-rose-500/15 hover:!border-rose-400 flex-shrink-0"
                        aria-label={isFa ? 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی' : 'Written & Multimedia Forensics & Voice Courtroom'}
                        title={isFa ? 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی (کارگاه یکپارچه ادله + ۵ تالار صوتی)' : 'Written & Multimedia Forensics & Live Voice Courtroom'}
                    >
                        <SignalIcon className="w-5 h-5 text-rose-400 flex-shrink-0" />
                    </button>
                )}

                {/* 4.7 Quick Offline Mode & Instant Options Panel */}
                {!simulateMobile && (onOpenOfflineCenter || onInstallClick) && (
                    <button
                        type="button"
                        onClick={() => {
                            if (onOpenOfflineCenter) {
                                onOpenOfflineCenter();
                            } else {
                                onInstallClick?.();
                            }
                        }}
                        className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex-shrink-0 shadow-xs ${
                            !isOnline
                                ? 'bg-amber-500/25 text-amber-200 border-amber-400/70 hover:bg-amber-500/35'
                                : 'bg-[var(--color-bg-light)] text-emerald-300 border-emerald-500/40 hover:border-amber-400/60'
                        }`}
                        aria-label={isFa ? 'گزینه‌های حالت آفلاین و بسته دانش هوش مصنوعی' : 'Offline Mode Options & AI Pack'}
                        title={
                            !isOnline
                                ? (isManualOffline
                                    ? (isFa ? 'حالت آفلاین فعال است — کلیک جهت مشاهده گزینه‌های آفلاین' : 'Offline Active — Click for Offline Options')
                                    : (isFa ? 'اینترنت قطع است — جهت مشاهده مرکز آفلاین کلیک کنید' : 'No Network — Click for Offline Center'))
                                : (isFa ? 'کلیک برای نمایش فوری گزینه‌های حالت آفلاین و دانلود بسته دانش هوش مصنوعی' : 'Open Offline Options & Compressed AI Pack')
                        }
                    >
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${!isOnline ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                        <span className="hidden sm:inline whitespace-nowrap">
                            {!isOnline
                                ? (isFa ? 'آفلاین فعال' : 'Offline On')
                                : (isFa ? 'حالت آفلاین' : 'Offline Mode')}
                        </span>
                    </button>
                )}

                {onInstallClick && !simulateMobile && (
                    <button
                        type="button"
                        onClick={() => {
                            if (isInstallable && isOnline && !isStandalone) {
                                void install().then((accepted) => {
                                    if (!accepted) onInstallClick();
                                });
                            } else {
                                onInstallClick();
                            }
                        }}
                        className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex-shrink-0 shadow-xs ${
                            !isOnline
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30'
                                : isInstallable
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30'
                                : 'bg-[var(--color-bg-light)] text-amber-300 border-[var(--color-border)] hover:border-amber-400/60'
                        }`}
                        aria-label={isFa ? 'نصب اپلیکیشن و بسته دانش آفلاین' : 'Install App & Offline Pack'}
                        title={
                            !isOnline
                                ? (isFa ? 'مرکز آفلاین، بسته دانش و نصب اپلیکیشن' : 'Offline Center & AI Knowledge Pack')
                                : isInstallable
                                ? (isFa ? 'نصب مستقیم اپلیکیشن خردیار همراه با منابع آفلاین' : 'Install KheradYar App + Offline Pack')
                                : isIOS
                                ? (isFa ? 'راهنمای نصب در آیفون / آیپد و قابلیت آفلاین' : 'iOS Install & Offline Readiness')
                                : (isFa ? 'نصب اپلیکیشن و دانلود منابع آفلاین' : 'Install PWA & Download Offline Resources')
                        }
                    >
                        <ArrowDownTrayIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden md:inline whitespace-nowrap">
                            {!isOnline
                                ? (isFa ? 'مرکز آفلاین' : 'Offline Center')
                                : isInstallable
                                ? (isFa ? 'نصب برنامه' : 'Install App')
                                : (isFa ? 'نصب / بسته آفلاین' : 'Install / Offline Pack')}
                        </span>
                    </button>
                )}

                {/* 5. Primary Control: Home Button (Desktop/Tablet) */}
                <button 
                    onClick={onHomeClick} 
                    className={`icon-btn flex-shrink-0 ${simulateMobile ? 'hidden' : 'hidden sm:flex'}`} 
                    aria-label={isFa ? 'صفحه اصلی' : 'Home'} 
                    title={isFa ? 'بازگشت به صفحه اصلی خردیار' : 'Back to Home'}
                >
                    <HomeIcon className="w-5 h-5" />
                </button>

                {/* 6. CONSOLIDATED WORKSPACE UTILITIES MENU */}
                <div className="relative flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => setActiveDropdown(prev => prev === 'more' ? null : 'more')}
                        aria-expanded={isMoreMenuOpen}
                        className={`icon-btn !p-1.5 sm:!p-2.5 flex-shrink-0 transition-all ${
                            isMoreMenuOpen 
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50 shadow-sm' 
                                : 'hover:border-amber-400/40'
                        }`}
                        aria-label={isFa ? 'سایر امکانات و راهنما' : 'More Tools & Options'}
                        title={isFa ? 'سایر امکانات، راهنماها و تنظیمات سامانه' : 'More Tools & Workspace Options'}
                    >
                        <EllipsisHorizontalIcon className="w-5 h-5 text-current" />
                    </button>

                    {/* Dropdown Menu Modal / Popover */}
                    {isMoreMenuOpen && (
                        <div className="fixed sm:absolute top-14 sm:top-full mt-1 sm:mt-2 inset-x-2 sm:inset-x-auto sm:end-0 z-[120] sm:w-80 bg-slate-900/98 border border-slate-700/80 rounded-2xl p-2 shadow-2xl backdrop-blur-2xl text-right rtl:text-right ltr:text-left animate-fadeIn">
                            <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between">
                                <span className="text-xs font-black text-amber-400">
                                    {isFa ? 'امکانات و ابزارهای تکمیلی' : 'Workspace Options'}
                                </span>
                                <button 
                                    onClick={() => setActiveDropdown(null)}
                                    className="text-slate-400 hover:text-white p-1 rounded-lg"
                                >
                                    <XIcon className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="py-1.5 space-y-1 max-h-[75vh] overflow-y-auto custom-scrollbar">
                                {/* Mobile Quick Controls Row (Theme, Language, Home) */}
                                <div className={`grid grid-cols-3 gap-1.5 pb-1.5 mb-1 border-b border-slate-800 ${simulateMobile ? 'grid' : 'sm:hidden'}`}>
                                    <button
                                        type="button"
                                        onClick={() => { setActiveDropdown(null); onHomeClick(); }}
                                        className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-200 text-[10px] font-bold"
                                    >
                                        <HomeIcon className="w-4 h-4 text-amber-400" />
                                        <span>{isFa ? 'خانه' : 'Home'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setTheme(theme === 'dark' ? 'light' : 'dark'); setActiveDropdown(null); }}
                                        className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-200 text-[10px] font-bold"
                                    >
                                        {theme === 'dark' ? <SunIcon className="w-4 h-4 text-amber-400" /> : <MoonIcon className="w-4 h-4 text-blue-400" />}
                                        <span>{isFa ? (theme === 'dark' ? 'تم روشن' : 'تم تاریک') : 'Theme'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setLang(lang === 'fa' ? 'en' : 'fa'); setActiveDropdown(null); }}
                                        className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-200 text-[10px] font-bold"
                                    >
                                        {lang === 'fa' ? <UKFlagIcon className="w-4 h-4 rounded-sm" /> : <IranFlagIcon className="w-4 h-4 rounded-sm" />}
                                        <span>{lang === 'fa' ? 'English' : 'فارسی'}</span>
                                    </button>
                                </div>

                                {/* Unified Forensics & Voice Courtroom */}
                                {onLiveConsultationClick && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDropdown(null);
                                            onLiveConsultationClick();
                                        }}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
                                    >
                                        <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 flex-shrink-0">
                                            <SignalIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="font-bold">{isFa ? 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی' : 'Forensics & Live Voice Courtroom'}</span>
                                            <span className="text-[10px] text-rose-400/80">{isFa ? 'کارگاه یکپارچه ادله + ۵ تالار صوتی دادرسی' : 'Written/Media Forensics + 5 Voice Halls'}</span>
                                        </div>
                                    </button>
                                )}

                                {/* Switch Academic/Judicial Mode */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveDropdown(null);
                                        onModeSwitch(otherMode);
                                    }}
                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                                >
                                    <div className={`p-1.5 rounded-lg flex-shrink-0 ${isJudicial ? 'bg-blue-500/20 text-blue-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                        {isJudicial ? <GraduationCapIcon className="w-4 h-4" /> : <ScaleIcon className="w-4 h-4" />}
                                    </div>
                                    <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                        <span className="font-bold">
                                            {isJudicial 
                                                ? (isFa ? 'تغییر به بخش «پژوهش‌های حقوقی»' : 'Switch to Legal Research')
                                                : (isFa ? 'تغییر به بخش «تحلیل قضایی»' : 'Switch to Judicial Analytics')}
                                        </span>
                                        <span className="text-[10px] text-slate-400">{isFa ? 'تغییر وضعیت و زاویه تحلیل سامانه' : 'Switch workspace mode'}</span>
                                    </div>
                                </button>

                                {/* Directives Modal */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveDropdown(null);
                                        onDirectivesClick();
                                    }}
                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                                >
                                    <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 flex-shrink-0">
                                        <ClipboardDocumentCheckIcon className="w-4 h-4" />
                                    </div>
                                    <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                        <span className="font-bold">{isFa ? 'موازین و فرمان‌های اجرایی (Directives)' : 'Master Directives'}</span>
                                        <span className="text-[10px] text-slate-400">{isFa ? 'سند دائمی منع توهم و اصول معماری' : 'Zero-hallucination protocols'}</span>
                                    </div>
                                </button>

                                {/* Tools Report Modal */}
                                {onToolsReportClick && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDropdown(null);
                                            onToolsReportClick();
                                        }}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                                    >
                                        <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 flex-shrink-0">
                                            <InsightGuideIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="font-bold">{isFa ? 'شناسنامه و گزارش فوق‌تخصصی ابزارها' : 'Specialized Tools Report'}</span>
                                            <span className="text-[10px] text-slate-400">{isFa ? 'مشخصات روش‌شناسی و استانداردهای ابزارها' : 'Full tool architecture specs'}</span>
                                        </div>
                                    </button>
                                )}

                                {/* Research Sources / Personal Library */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveDropdown(null);
                                        onResearchSourcesClick();
                                    }}
                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                                >
                                    <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 flex-shrink-0">
                                        <LibraryIcon className="w-4 h-4" />
                                    </div>
                                    <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                        <span className="font-bold">{isFa ? 'کتابخانه و منابع پژوهشی' : 'Personal Library & Sources'}</span>
                                        <span className="text-[10px] text-slate-400">{isFa ? 'پایگاه دانش محلی و اسناد کاربر' : 'Knowledge base & uploaded files'}</span>
                                    </div>
                                </button>

                                {/* Verified Legal Corpus & Anti-Hallucination Engine (Path 2) */}
                                {onOpenLegalCorpusModal && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDropdown(null);
                                            onOpenLegalCorpusModal();
                                        }}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-emerald-500/15 hover:text-emerald-200 transition-colors"
                                    >
                                        <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 flex-shrink-0">
                                            <DatabaseIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="font-bold">{isFa ? 'مخزن منقح قوانین و آرای وحدت رویه' : 'Verified Legal Corpus & Verifier'}</span>
                                            <span className="text-[10px] text-emerald-400/80">{isFa ? 'مغز ضدتوهم، ثبت آرا و ممیزی استنادی' : 'Anti-hallucination registry & auditor'}</span>
                                        </div>
                                    </button>
                                )}

                                {/* Zero-Retention Privacy & Legal Compliance Charter (Path 3) */}
                                {onOpenComplianceModal && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDropdown(null);
                                            onOpenComplianceModal();
                                        }}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-sky-300 hover:bg-sky-500/15 hover:text-sky-200 transition-colors"
                                    >
                                        <div className="p-1.5 rounded-lg bg-sky-500/20 text-sky-400 flex-shrink-0">
                                            <ShieldCheckIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="font-bold">{isFa ? 'حریم خصوصی (ZDR) و انطباق حقوقی' : 'Zero-Retention Privacy & Compliance'}</span>
                                            <span className="text-[10px] text-sky-400/80">{isFa ? 'سپر ناشناس‌سازی محلی و منشور محرمانگی' : 'PII Shield & legal compliance charter'}</span>
                                        </div>
                                    </button>
                                )}

                                {onOpenEnterpriseWorkbench && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDropdown(null);
                                            onOpenEnterpriseWorkbench('vault');
                                        }}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-amber-500/15 hover:text-amber-200 transition-colors"
                                    >
                                        <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 flex-shrink-0">
                                            <EnterpriseWorkbenchIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="font-bold">{isFa ? 'فرامیز حقوقی سازمانی خِرَدیار' : 'Enterprise Legal Workbench'}</span>
                                            <span className="text-[10px] text-amber-400/80">{isFa ? 'خزانه پرونده، جدول مرور همزمان و کتابچه معیارهای قراردادی' : 'Vaults, Review Tables, Playbooks & Governance'}</span>
                                        </div>
                                    </button>
                                )}

                                {/* Independent AI Output Language (Four-Variable Principle) */}
                                {setResponseLanguage && (
                                    <div className="px-3 py-2 rounded-xl bg-slate-800/60 border border-slate-700/60 mt-1">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-[11px] font-bold text-blue-400">
                                                {isFa ? '🌐 زبان خروجی پاسخ هوش مصنوعی:' : '🌐 AI Response Language:'}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-mono">
                                                {responseLanguage.toUpperCase()}
                                            </span>
                                        </div>
                                        <select
                                            value={responseLanguage}
                                            onChange={(e) => setResponseLanguage(e.target.value as ResponseLanguage)}
                                            className="w-full text-xs font-medium bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-2 text-slate-200 outline-none focus:border-amber-400 cursor-pointer"
                                        >
                                            {RESPONSE_LANGUAGES.map(rl => (
                                                <option key={rl.key} value={rl.key} className="bg-slate-900 text-slate-200">
                                                    {rl.flag} {isFa ? rl.labelFa : rl.labelEn}
                                                </option>
                                            ))}
                                        </select>
                                        <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                                            {isFa ? 'مستقل از زبان رابط کاربری، طبق اصل استقلال چهارگانه متغیرها' : 'Independent of UI language per Four-Variable Independence'}
                                        </p>
                                    </div>
                                )}

                                {/* Mobile Simulator Toggle */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSimulateMobile(!simulateMobile);
                                        setActiveDropdown(null);
                                    }}
                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                                >
                                    <div className="p-1.5 rounded-lg bg-teal-500/20 text-teal-400 flex-shrink-0">
                                        {simulateMobile ? <ComputerDesktopIcon className="w-4 h-4" /> : <DevicePhoneMobileIcon className="w-4 h-4" />}
                                    </div>
                                    <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                        <span className="font-bold">
                                            {simulateMobile 
                                                ? (isFa ? 'تغییر به نمای رایانه (Desktop)' : 'Switch to Desktop View') 
                                                : (isFa ? 'شبیه‌ساز نمای موبایل (Mobile)' : 'Switch to Mobile Simulator')}
                                        </span>
                                        <span className="text-[10px] text-slate-400">
                                            {simulateMobile ? (isFa ? 'بازگشت به پهنای کامل' : 'Full width') : (isFa ? 'مشاهده در ابعاد گوشی همراه' : 'Test responsive phone frame')}
                                        </span>
                                    </div>
                                </button>


                                {/* Offline Mode Center inside Menu */}
                                {(onOpenOfflineCenter || onInstallClick) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDropdown(null);
                                            if (onOpenOfflineCenter) {
                                                onOpenOfflineCenter();
                                            } else {
                                                onInstallClick?.();
                                            }
                                        }}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                                    >
                                        <div className={`p-1.5 rounded-lg flex-shrink-0 ${!isOnline ? 'bg-amber-500/25 text-amber-300' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                            <span className={`block w-3.5 h-3.5 rounded-full ${!isOnline ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                                        </div>
                                        <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="font-bold">
                                                {isFa ? 'گزینه‌های حالت آفلاین و بسته دانش' : 'Offline Options & AI Pack'}
                                            </span>
                                            <span className="text-[10px] text-slate-400">
                                                {!isOnline
                                                    ? (isFa ? 'حالت آفلاین فعال است (مدیریت یا بازگشت به آنلاین)' : 'Offline active (manage or switch online)')
                                                    : (isFa ? 'فعال‌سازی آفلاین و دریافت بسته بسیار فشرده هوش مصنوعی' : 'Enable offline & download compressed AI pack')}
                                            </span>
                                        </div>
                                    </button>
                                )}

                                {/* PWA Install (Available for all unlocked users) */}
                                {onInstallClick && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDropdown(null);
                                            onInstallClick();
                                        }}
                                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                                    >
                                        <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 flex-shrink-0">
                                            <ArrowDownTrayIcon className="w-4 h-4" />
                                        </div>
                                        <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="font-bold">{isFa ? 'نصب اپلیکیشن و دانلود منابع آفلاین' : 'Install App & Offline Pack'}</span>
                                            <span className="text-[10px] text-slate-400">{isFa ? 'نصب مستقل + بسته دانش هوش مصنوعی و منابع' : 'Standalone install + AI knowledge pack'}</span>
                                        </div>
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className={`w-px h-6 bg-[var(--color-border)] mx-0.5 sm:mx-1 flex-shrink-0 ${simulateMobile ? 'hidden' : 'hidden sm:block'}`}></div>

                {/* 7. Primary Action: Specialized Tools Sidebar Toggle (Icon-only) */}
                <button 
                    onClick={() => {
                        if (!isRightSidebarOpen && (window.innerWidth <= 768 || simulateMobile)) {
                            if (isLeftSidebarOpen) onToggleLeftSidebar();
                        }
                        setIsRightSidebarOpen(!isRightSidebarOpen);
                    }} 
                    className={`icon-btn !p-2 sm:!p-2.5 border transition-all cursor-pointer shadow-xs flex-shrink-0 ${
                        isRightSidebarOpen 
                            ? 'bg-amber-500 text-slate-900 border-amber-400 shadow-md shadow-amber-500/30' 
                            : 'bg-amber-500/15 text-amber-400 border-amber-500/40 hover:bg-amber-500/25'
                    }`} 
                    aria-label={isFa ? 'ابزارهای تخصصی' : 'Specialized Tools'}
                    title={isFa ? 'ابزارهای تخصصی (نمایش و انتخاب ابزارها)' : 'Specialized Tools (Show & Select Tools)'}
                >
                    <WrenchScrewdriverIcon className="w-5 h-5 flex-shrink-0 text-current" />
                </button>
            </div>
        </header>
    );
};
