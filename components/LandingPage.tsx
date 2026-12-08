
import React, { useState, useRef, useEffect } from 'react';
import { 
    KheradyarIcon, GavelIcon, BrainwaveIcon, SunIcon, MoonIcon, UKFlagIcon, IranFlagIcon, 
    LibraryIcon, SignalIcon, ClipboardDocumentCheckIcon, InsightGuideIcon,
    SparklesIcon, CpuChipIcon, EllipsisHorizontalIcon, XIcon, ShieldCheckIcon, EnterpriseWorkbenchIcon, GlobeIcon 
} from './Icons';
import { Language, Theme, AIEngineConfig, GuestTrialInfo, FreeDailyQuotaStatus, PaymentCallbackNotice } from '../types';
import { countries } from '../constants';
import { getAIModelById } from '../services/aiModelCatalog';
import { getDefaultLiveSearchEnabled, setDefaultLiveSearchEnabled } from '../services/localAiService';
import { usePWAInstall } from '../utils/usePWAInstall';
import { BanknotesIcon, ArrowDownTrayIcon, CheckCircleIcon, KeyIcon } from './Icons';

interface LandingPageProps {
    onNavigate: (path: string) => void;
    lang: Language;
    setLang: (lang: Language) => void;
    theme: Theme;
    setTheme: (theme: Theme) => void;
    onTitleClick?: () => void;
    onPersonalLibraryClick?: () => void;
    simulateMobile?: boolean;
    setSimulateMobile?: (simulate: boolean) => void;
    onLiveConsultationClick?: () => void;
    selectedCountry: string;
    setSelectedCountry: (country: string) => void;
    onDirectivesClick?: () => void;
    onToolsReportClick?: () => void;
    onInstallClick?: () => void;
    onOpenOfflineCenter?: () => void;
    isMaster?: boolean;
    onOpenAIEngineModal?: () => void;
    aiEngineConfig?: AIEngineConfig;
    onSelectAIModel?: (modelId: string, engineType?: 'cloud' | 'local') => void;
    onOpenLegalCorpusModal?: () => void;
    onOpenComplianceModal?: () => void;
    onOpenOwnerManager?: () => void;
    onOpenEnterpriseWorkbench?: (tab?: 'vault' | 'workflows' | 'playbooks' | 'governance') => void;
    onOpenSubscriptionPage?: () => void;
    onOpenManagerLogin?: () => void;
    isPaid?: boolean;
    freeQuota?: FreeDailyQuotaStatus | null;
    guestTrial?: GuestTrialInfo | null;
    paymentNotice?: PaymentCallbackNotice | null;
    onDismissPaymentNotice?: () => void;
    onTrialAuthenticated?: (trial: GuestTrialInfo) => void;
}



const content = {
    fa: {
        title: "خِـــرَدیــار هــوشمــند",
        intro: "پژوهش عمیق حقوقی، تحلیل هوشمند پرونده‌ها و نگارش حرفه‌ای اسناد قضایی",
        slogan: "اندیشه از آنِ انسان است و هوش مصنوعی، یار هوشمند آن؛ برای ژرفای بیشتر در پژوهش و تحلیل، استواری در استدلال و سنجیدگی در تصمیم",
        legalResearch: "خِرَدیار پژوهش‌های حقوقی",
        legalDesc: "دستیار هوشمند برای تحلیل عمیق و تحقیقات تطبیقی",
        enterLegal: "ورود به بخش پژوهشی",
        judicialResearch: "خِرَدیار تحلیل قضایی",
        judicialDesc: "سامانه هوشمند تحلیل پرونده و ارزیابی تخصصی دعاوی",
        enterJudicial: "ورود به بخش قضایی",
        copyright: "© ۲۰۲۵ خردیار هوشمند. تمامی حقوق محفوظ است.",
        personalLibrary: "کتابخانه شخصی"
    },
    en: {
        title: "KheradYar AI",
        intro: "Deep Legal Research, Intelligent Case Analytics, and Professional Judicial Drafting",
        slogan: "Thought belongs to humans, and AI is its intelligent companion; for greater depth in research, firmness in reasoning, and prudence in judgment.",
        legalResearch: "KheradYar Legal Research",
        legalDesc: "Intelligent Assistant for Deep Analysis and Comparative Legal Studies",
        enterLegal: "Enter Legal Section",
        judicialResearch: "KheradYar Judicial Analytics",
        judicialDesc: "Intelligent Platform for Case Analysis and Litigation Assessment",
        enterJudicial: "Enter Judicial Section",
        copyright: "© 2025 KheradYar AI. All rights reserved.",
        personalLibrary: "Personal Library"
    }
};

const LandingPage: React.FC<LandingPageProps> = React.memo(({ 
    onNavigate, lang, setLang, theme, setTheme, onTitleClick, 
    onPersonalLibraryClick, simulateMobile = false, setSimulateMobile, 
    onLiveConsultationClick, selectedCountry, setSelectedCountry, 
    onDirectivesClick, onToolsReportClick, onInstallClick, onOpenOfflineCenter,
    isMaster = false, onOpenAIEngineModal, aiEngineConfig,
    onSelectAIModel, onOpenLegalCorpusModal, onOpenComplianceModal, onOpenOwnerManager, onOpenEnterpriseWorkbench,
    onOpenSubscriptionPage, onOpenManagerLogin, isPaid = false, freeQuota = null,
    guestTrial = null, paymentNotice = null, onDismissPaymentNotice
}) => {
    const t = content[lang];
    const isRtl = lang === 'fa';
    const isDark = theme === 'dark';

    const [openMenu, setOpenMenu] = useState<'jurisdiction' | 'model' | 'mobileMore' | null>(null);
    const [liveSearchEnabled, setLiveSearchEnabled] = useState<boolean>(() => getDefaultLiveSearchEnabled());
    const controlsRef = useRef<HTMLDivElement>(null);
    const { isOnline } = usePWAInstall();

    useEffect(() => {
        const syncLiveSearch = () => {
            setLiveSearchEnabled(getDefaultLiveSearchEnabled());
        };
        window.addEventListener('kheradyar_live_search_pref_changed', syncLiveSearch);
        return () => window.removeEventListener('kheradyar_live_search_pref_changed', syncLiveSearch);
    }, []);

    useEffect(() => {
        if (!openMenu) return;
        const handleOutside = (e: MouseEvent) => {
            if (controlsRef.current && !controlsRef.current.contains(e.target as Node)) {
                setOpenMenu(null);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpenMenu(null);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [openMenu]);

    const activeModelId = aiEngineConfig?.selectedModelId || 'gemini-4-hydrogen';
    const activeModel = getAIModelById(activeModelId);

    return (
        <div className={`h-full w-full flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)] relative overflow-y-auto overflow-x-hidden font-[Vazirmatn] select-none ${isRtl ? 'rtl' : 'ltr'}`}>
            
            {/* Background Decorations */}
            <div className={`absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none ${isDark ? 'opacity-10' : 'opacity-[0.07]'}`}>
                <div className="absolute -top-20 -left-20 w-96 h-96 bg-blue-600 rounded-full blur-[120px]"></div>
                <div className="absolute top-1/2 right-0 w-80 h-80 bg-indigo-600 rounded-full blur-[100px]"></div>
                <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-teal-600 rounded-full blur-[100px]"></div>
            </div>

            {/* Header / Controls Area */}
            <div className={`z-30 w-full px-3 py-3 sm:px-6 sm:py-3.5 flex-shrink-0 border-b border-[var(--color-border)]/50 bg-[var(--color-bg)]/85 backdrop-blur-md`}>
                <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3 w-full">
                    {/* Branding (Compact & Elegant) */}
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
                        <div className="relative flex-shrink-0">
                            <KheradyarIcon
                                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl"
                                expandable
                                lang={lang}
                                onOpenAbout={onTitleClick}
                                title={lang === 'fa' ? 'مشاهده لوگو در ابعاد بزرگتر' : 'View logo in larger size'}
                            />
                            <span className="pointer-events-none absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[var(--color-bg)] animate-pulse"></span>
                        </div>
                        <button 
                            type="button"
                            onClick={onTitleClick}
                            className="flex flex-col items-start text-right rtl:text-right ltr:text-left hover:opacity-90 transition-all cursor-pointer bg-transparent border-none p-0 min-w-0 flex-1 overflow-hidden"
                            aria-label={lang === 'fa' ? 'درباره خردیار' : 'About KheradYar'}
                        >
                            <h1 className="font-black font-lalezar text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 leading-tight tracking-wide text-base sm:text-xl xl:text-2xl whitespace-nowrap">
                                {t.title}
                            </h1>
                            <p className="hidden xl:block w-full font-bold text-amber-400/90 text-xs tracking-normal leading-tight truncate">
                                {t.intro}
                            </p>
                        </button>
                    </div>

                    {/* Quick Controls Bar - Responsive wrap prevents horizontal clipping */}
                    <div ref={controlsRef} className="flex items-center gap-1 sm:gap-1.5 flex-wrap xl:flex-nowrap justify-end flex-shrink xl:flex-shrink-0 max-w-full">
                        {/* Compact Jurisdiction Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setOpenMenu(prev => prev === 'jurisdiction' ? null : 'jurisdiction')}
                                aria-expanded={openMenu === 'jurisdiction'}
                                className={`flex items-center gap-1 sm:gap-1.5 bg-[var(--color-bg-light)] border px-2 sm:px-2.5 py-1.5 rounded-xl shadow-xs transition-all text-[11px] sm:text-xs font-bold cursor-pointer text-[var(--color-text-primary)] ${openMenu === 'jurisdiction' ? 'border-amber-400 ring-1 ring-amber-400/30' : 'border-[var(--color-border)] hover:border-amber-400/60'}`}
                                title={lang === 'fa' ? `قلمرو حقوقی حاکم: ${selectedCountry} (کلیک جهت تغییر)` : `Governing Jurisdiction: ${selectedCountry}`}
                            >
                                <span className="text-amber-400">⚖️</span>
                                <span className="whitespace-nowrap">{lang === 'fa' ? 'قلمرو' : 'Jurisdiction'}</span>
                                <span className="text-[10px] text-amber-300 font-normal hidden lg:inline-block max-w-[70px] truncate">
                                    {countries.find(c => c.key === selectedCountry)?.[lang === 'fa' ? 'labelFa' : 'labelEn'] || selectedCountry}
                                </span>
                                <span className="text-[10px] opacity-60">▼</span>
                            </button>

                            {/* Floating Dropdown Menu */}
                            {openMenu === 'jurisdiction' && (
                                <div className="absolute top-full mt-2 end-0 z-[100] w-56 sm:w-64 max-w-[calc(100vw-1rem)] bg-slate-900/98 border border-slate-700 rounded-2xl p-1.5 shadow-2xl backdrop-blur-xl text-right rtl:text-right ltr:text-left animate-fadeIn">
                                    <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-800 flex items-center justify-between">
                                        <span>{lang === 'fa' ? 'انتخاب قلمرو حقوقی حاکم' : 'Select Jurisdiction'}</span>
                                        <span className="text-amber-400 text-[10px]">⚖️ {selectedCountry}</span>
                                    </div>
                                    <div className="max-h-64 overflow-y-auto no-scrollbar py-1 space-y-0.5">
                                        {countries.map(c => {
                                            const isSelected = c.key === selectedCountry;
                                            return (
                                                <button
                                                    key={c.key}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedCountry(c.key);
                                                        setOpenMenu(null);
                                                    }}
                                                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                                        isSelected 
                                                            ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40' 
                                                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                                    }`}
                                                >
                                                    <span className="truncate">{lang === 'fa' ? c.labelFa : c.labelEn}</span>
                                                    {isSelected && <span className="text-amber-400 text-xs font-bold">✓</span>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Compact Google Gemini Flagship & Integrated Live Search Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setOpenMenu(prev => prev === 'model' ? null : 'model')}
                                aria-expanded={openMenu === 'model'}
                                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer shadow-xs text-[11px] sm:text-xs font-bold bg-gradient-to-r from-amber-500/15 via-blue-500/10 to-emerald-500/15 text-amber-300 border-amber-500/40 hover:border-amber-400"
                                title={lang === 'fa'
                                    ? `موتور فعال: ${activeModel.name} | جستجوی برخط: ${liveSearchEnabled ? 'فعال' : 'غیرفعال'} (کلیک جهت تنظیم)`
                                    : `Active Engine: ${activeModel.name} | Live Search: ${liveSearchEnabled ? 'Active' : 'Off'} (Click to configure)`}
                            >
                                <SparklesIcon className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                                <GlobeIcon className={`w-3 h-3 flex-shrink-0 ${liveSearchEnabled ? 'text-emerald-400' : 'text-slate-400 opacity-60'}`} />
                                <span className="whitespace-nowrap">{lang === 'fa' ? 'جمینای ۴' : 'Gemini 4'}</span>
                                <span className="text-[10px] opacity-60">▼</span>
                            </button>

                            {/* Floating Dropdown Menu for Models */}
                            {openMenu === 'model' && (
                                <div className="absolute top-full mt-2 end-0 z-[100] w-64 sm:w-72 max-w-[calc(100vw-1rem)] bg-slate-900/98 border border-slate-700 rounded-2xl p-1.5 shadow-2xl backdrop-blur-xl text-right rtl:text-right ltr:text-left animate-fadeIn">
                                    <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-800 flex items-center justify-between">
                                        <span>{lang === 'fa' ? 'مدل هوش مصنوعی منتخب' : 'Selected AI Model'}</span>
                                        <span className="text-amber-400 text-[10px]">{activeModel.version || activeModel.name}</span>
                                    </div>
                                    <div className="py-1 space-y-0.5 max-h-[65vh] overflow-y-auto custom-scrollbar">
                                        {/* Auto-Select Option */}
                                        {(() => {
                                            const isAutoActive = !aiEngineConfig?.isManualSelection || !!aiEngineConfig?.autoSelectModel;
                                            return (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenMenu(null);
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
                                                        <div className="text-right rtl:text-right ltr:text-left">
                                                            <div className="text-xs font-bold">{lang === 'fa' ? 'انتخاب خودکار هوشمند' : 'Smart Auto-Select'}</div>
                                                            <div className="text-[10px] text-slate-400">{lang === 'fa' ? 'متناسب با پرسش و ابزار انتخابی' : 'Matches query & tool'}</div>
                                                        </div>
                                                    </div>
                                                    {isAutoActive && <span className="text-amber-400 text-xs font-bold">✓</span>}
                                                </button>
                                            );
                                        })()}

                                        <div className="border-t border-slate-800 my-1"></div>

                                        {/* Quick Popular Models */}
                                        {(() => {
                                            const isAutoActive = !aiEngineConfig?.isManualSelection || !!aiEngineConfig?.autoSelectModel;
                                            const quickModels = [
                                                { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (High)', tag: lang === 'fa' ? 'پیش‌فرض دکتری' : 'Flagship High' },
                                                { id: 'gemini-4-hydrogen-xhigh', label: 'Gemini 4 Hydrogen X-High', tag: lang === 'fa' ? 'تحلیل غامض / عامل' : 'X-High Deep' },
                                                { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite', tag: lang === 'fa' ? 'سریع کمکی' : 'Fast Aux' }
                                            ];

                                            return quickModels.map(m => {
                                                const isSelected = !isAutoActive && activeModelId === m.id;
                                                return (
                                                    <button
                                                        key={m.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setOpenMenu(null);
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
                                                        <span className="truncate">{m.label} <span className="text-[10px] text-slate-400">({m.tag})</span></span>
                                                        {isSelected && <span className="text-amber-400 text-xs font-bold">✓</span>}
                                                    </button>
                                                );
                                            });
                                        })()}

                                        <div className="border-t border-slate-800 my-1.5"></div>

                                        {/* Integrated Gemini Live Search Toggle Section */}
                                        <div className="px-2 py-1.5 rounded-xl bg-slate-800/60 border border-slate-700/70">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    <GlobeIcon className={`w-3.5 h-3.5 shrink-0 ${liveSearchEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />
                                                    <span className="text-[11px] font-bold text-slate-200 truncate">
                                                        {lang === 'fa' ? 'جستجوی برخط جمینای (Google Search)' : 'Gemini Live Search'}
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
                                                    {liveSearchEnabled ? (lang === 'fa' ? 'فعال' : 'Active') : (lang === 'fa' ? 'غیرفعال' : 'Off')}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-800 my-1"></div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOpenMenu(null);
                                                if (onOpenAIEngineModal) onOpenAIEngineModal();
                                            }}
                                            className="w-full text-center py-1.5 text-[11px] font-bold text-amber-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                        >
                                            {lang === 'fa' ? '⚙️ مرکز اختصاصی هسته Google Gemini 4...' : '⚙️ Google Gemini 4 Engine Hub...'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Desktop Full Utility Buttons */}
                        <div className="hidden md:flex items-center gap-1.5">
                            {onLiveConsultationClick && (
                                <button 
                                    onClick={onLiveConsultationClick}
                                    className="icon-btn !text-rose-500 hover:!border-rose-400 hover:!bg-rose-500/10 flex-shrink-0"
                                    title={lang === 'fa' ? 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی' : 'Written & Multimedia Forensics & Live Voice Courtroom'}
                                >
                                    <SignalIcon />
                                </button>
                            )}

                            {onDirectivesClick && (
                                <button 
                                    onClick={onDirectivesClick} 
                                    className="icon-btn !text-blue-500 flex-shrink-0"
                                    title={lang === 'fa' ? 'فرمان‌های اجرایی دائمی' : 'Permanent Executive Directives'}
                                    aria-label={lang === 'fa' ? 'فرمان‌های اجرایی دائمی' : 'Permanent Executive Directives'}
                                >
                                    <ClipboardDocumentCheckIcon />
                                </button>
                            )}

                            {onToolsReportClick && (
                                <button 
                                    onClick={onToolsReportClick} 
                                    className="icon-btn !text-amber-500 flex-shrink-0"
                                    title={lang === 'fa' ? 'شناسنامه و گزارش فوق‌تخصصی ابزارها' : 'Specialized Tools Identity & Report'}
                                    aria-label={lang === 'fa' ? 'شناسنامه و گزارش فوق‌تخصصی ابزارها' : 'Specialized Tools Identity & Report'}
                                >
                                    <InsightGuideIcon />
                                </button>
                            )}

                            <button 
                                onClick={onPersonalLibraryClick} 
                                className="icon-btn flex-shrink-0"
                                title={lang === 'fa' ? 'کتابخانه شخصی، مخزن اسناد و بانک منقح قوانین و آراء' : 'Personal Library, Document Vault & Verified Legal Corpus'}
                                aria-label={lang === 'fa' ? 'کتابخانه شخصی و بانک منقح قوانین' : 'Personal Library & Legal Corpus'}
                            >
                                <LibraryIcon />
                            </button>

                            {onOpenComplianceModal && (
                                <button
                                    onClick={onOpenComplianceModal}
                                    className="icon-btn !text-sky-400 hover:!border-sky-400 hover:!bg-sky-500/10 flex-shrink-0"
                                    title={lang === 'fa' ? 'حریم خصوصی (ZDR)، سپر محرمانگی و انطباق حقوقی' : 'Zero-Retention Privacy & Compliance'}
                                    aria-label={lang === 'fa' ? 'حریم خصوصی و انطباق حقوقی' : 'Privacy & Compliance'}
                                >
                                    <ShieldCheckIcon />
                                </button>
                            )}

                            {(onOpenOfflineCenter || onInstallClick) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (onOpenOfflineCenter) {
                                            onOpenOfflineCenter();
                                        } else {
                                            onInstallClick?.();
                                        }
                                    }}
                                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border transition-all text-xs font-bold cursor-pointer flex-shrink-0 whitespace-nowrap ${
                                        !isOnline
                                            ? 'bg-amber-500/25 text-amber-200 border-amber-400/70 hover:bg-amber-500/35'
                                            : 'bg-slate-800/70 text-emerald-300 border-emerald-500/40 hover:border-amber-400/60'
                                    }`}
                                    title={
                                        !isOnline
                                            ? (lang === 'fa' ? 'حالت آفلاین فعال — کلیک جهت مشاهده گزینه‌های آفلاین' : 'Offline Active — Click for Offline Options')
                                            : (lang === 'fa' ? 'نمایش فوری گزینه‌های حالت آفلاین و دریافت بسته دانش هوش مصنوعی' : 'Open Offline Options & Compressed AI Pack')
                                    }
                                >
                                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${!isOnline ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                                    <span>
                                        {!isOnline
                                            ? (lang === 'fa' ? 'آفلاین فعال' : 'Offline On')
                                            : (lang === 'fa' ? 'حالت آفلاین' : 'Offline Mode')}
                                    </span>
                                </button>
                            )}

                            {onInstallClick && (
                                <button 
                                    onClick={onInstallClick} 
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 transition-all text-xs font-bold cursor-pointer flex-shrink-0 whitespace-nowrap"
                                    title={lang === 'fa' ? 'نصب اپلیکیشن و دانلود بسته دانش آفلاین' : 'Install App & Download Offline Pack'}
                                >
                                    {lang === 'fa' ? 'نصب / آفلاین' : 'App / Offline'}
                                </button>
                            )}
                        </div>

                        {/* Quota / subscription status is rendered cleanly at bottom of screen */}

                        {isMaster && onOpenOwnerManager && (
                            <button
                                type="button"
                                onClick={onOpenOwnerManager}
                                className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/50 transition-all text-xs font-bold cursor-pointer flex-shrink-0 shadow-xs"
                                title={lang === 'fa' ? 'مدیریت کاربران، مشترکین و فیش‌ها' : 'Manage Users & Subscribers'}
                            >
                                <SparklesIcon className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />
                                <span className="whitespace-nowrap">{lang === 'fa' ? 'مدیریت کاربران' : 'Manage Users'}</span>
                            </button>
                        )}

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button 
                                type="button"
                                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                                className="icon-btn flex items-center gap-1 !px-2.5 !py-1.5 flex-shrink-0"
                                title={lang === 'fa' ? 'تغییر وضعیت روشن و تیره' : 'Toggle Light / Dark Theme'}
                                aria-label={lang === 'fa' ? 'تغییر وضعیت روشن و تیره' : 'Toggle Theme'}
                            >
                                {theme === 'dark' ? <SunIcon className="w-4 h-4 text-amber-400" /> : <MoonIcon className="w-4 h-4 text-blue-500" />}
                            </button>

                            <button 
                                type="button"
                                onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
                                className="icon-btn flex items-center gap-1.5 !px-2.5 !py-1.5 flex-shrink-0 text-xs font-bold"
                                title={lang === 'fa' ? 'تغییر زبان به انگلیسی' : 'Switch Language to Persian'}
                                aria-label={lang === 'fa' ? 'تغییر زبان' : 'Switch Language'}
                            >
                                {lang === 'fa' ? (
                                    <>
                                        <UKFlagIcon className="w-4 h-3 rounded-xs flex-shrink-0" />
                                        <span className="text-[11px] font-bold whitespace-nowrap">EN</span>
                                    </>
                                ) : (
                                    <>
                                        <IranFlagIcon className="w-4 h-3 rounded-xs flex-shrink-0" />
                                        <span className="text-[11px] font-bold whitespace-nowrap">فا</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Mobile & Tablet Compact Overflow Menu */}
                        <div className="relative md:hidden">
                            <button
                                type="button"
                                onClick={() => setOpenMenu(prev => prev === 'mobileMore' ? null : 'mobileMore')}
                                aria-expanded={openMenu === 'mobileMore'}
                                className={`icon-btn !p-1.5 sm:!p-2.5 flex-shrink-0 ${openMenu === 'mobileMore' ? 'border-amber-400 text-amber-400' : ''}`}
                                aria-label={lang === 'fa' ? 'سایر امکانات' : 'More Options'}
                                title={lang === 'fa' ? 'سایر امکانات' : 'More Options'}
                            >
                                <EllipsisHorizontalIcon className="w-5 h-5" />
                            </button>

                            {openMenu === 'mobileMore' && (
                                <div className="absolute top-full mt-2 end-0 z-[100] w-64 max-w-[calc(100vw-1rem)] bg-slate-900/98 border border-slate-700 rounded-2xl p-2 shadow-2xl backdrop-blur-xl text-right rtl:text-right ltr:text-left animate-fadeIn space-y-1">
                                    <div className="px-2.5 py-1.5 border-b border-slate-800 flex items-center justify-between">
                                        <span className="text-xs font-bold text-amber-400">
                                            {lang === 'fa' ? 'امکانات خردیار' : 'KheradYar Menu'}
                                        </span>
                                        <button type="button" onClick={() => setOpenMenu(null)} className="text-slate-400 hover:text-white p-1">
                                            <XIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                    {onLiveConsultationClick && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onLiveConsultationClick(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
                                        >
                                            <SignalIcon className="w-4 h-4 text-rose-400" />
                                            <span>{lang === 'fa' ? 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی' : 'Forensics & Live Voice Courtroom'}</span>
                                        </button>
                                    )}
                                    {onPersonalLibraryClick && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onPersonalLibraryClick(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800"
                                        >
                                            <LibraryIcon className="w-4 h-4 text-indigo-400" />
                                            <span>{lang === 'fa' ? 'کتابخانه شخصی و بانک منقح قوانین' : 'Personal Library & Legal Corpus'}</span>
                                        </button>
                                    )}
                                    {onDirectivesClick && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onDirectivesClick(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800"
                                        >
                                            <ClipboardDocumentCheckIcon className="w-4 h-4 text-blue-400" />
                                            <span>{lang === 'fa' ? 'فرمان‌های اجرایی دائمی' : 'Executive Directives'}</span>
                                        </button>
                                    )}
                                    {onToolsReportClick && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onToolsReportClick(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800"
                                        >
                                            <InsightGuideIcon className="w-4 h-4 text-amber-400" />
                                            <span>{lang === 'fa' ? 'شناسنامه و گزارش ابزارها' : 'Tools Identity & Report'}</span>
                                        </button>
                                    )}
                                    {onOpenComplianceModal && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onOpenComplianceModal(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-sky-300 hover:bg-sky-500/15"
                                        >
                                            <ShieldCheckIcon className="w-4 h-4 text-sky-400" />
                                            <span>{lang === 'fa' ? 'حریم خصوصی (ZDR) و انطباق حقوقی' : 'Privacy (ZDR) & Compliance'}</span>
                                        </button>
                                    )}
                                    {onOpenEnterpriseWorkbench && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onOpenEnterpriseWorkbench('vault'); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-amber-500/15"
                                        >
                                            <EnterpriseWorkbenchIcon className="w-4 h-4 text-amber-400" />
                                            <span>{lang === 'fa' ? 'فرامیز حقوقی سازمانی خِرَدیار' : 'Enterprise Legal Workbench'}</span>
                                        </button>
                                    )}
                                    {isMaster && onOpenOwnerManager && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onOpenOwnerManager(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-200 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20"
                                        >
                                            <SparklesIcon className="w-4 h-4 text-amber-400" />
                                            <span>{lang === 'fa' ? 'مدیریت کاربران' : 'Manage Users'}</span>
                                        </button>
                                    )}
                                    {(onOpenOfflineCenter || onInstallClick) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOpenMenu(null);
                                                if (onOpenOfflineCenter) {
                                                    onOpenOfflineCenter();
                                                } else {
                                                    onInstallClick?.();
                                                }
                                            }}
                                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                                                !isOnline ? 'text-amber-200 bg-amber-500/15 hover:bg-amber-500/25' : 'text-emerald-300 hover:bg-emerald-500/15'
                                            }`}
                                        >
                                            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${!isOnline ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                                            <span>
                                                {lang === 'fa' ? 'گزینه‌های حالت آفلاین و بسته دانش' : 'Offline Options & AI Pack'}
                                            </span>
                                        </button>
                                    )}
                                    {onInstallClick && (
                                        <button
                                            type="button"
                                            onClick={() => { setOpenMenu(null); onInstallClick(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-emerald-500/15"
                                        >
                                            <span>{lang === 'fa' ? 'نصب اپلیکیشن و دانلود بسته آفلاین' : 'Install App & Offline Pack'}</span>
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className={`flex-1 flex flex-col items-center w-full px-4 py-4 sm:px-8 sm:py-6 z-10 min-h-0`}>
                <div className={`my-auto flex flex-col items-center w-full ${simulateMobile ? 'max-w-md' : 'max-w-5xl'}`}>
                    
                    {/* Majestic Central Slogan Badge */}
                    <div className="text-center mb-6 sm:mb-8 max-w-3xl px-4 animate-fadeIn">
                        <p className={`font-medium tracking-normal leading-relaxed text-xs sm:text-sm md:text-base ${isDark ? 'text-slate-300' : 'text-slate-600'} italic`}>
                            {t.slogan}
                        </p>
                    </div>

                    {/* Portal Cards Grid */}
                    <div className={`grid grid-cols-1 gap-5 w-full items-stretch ${simulateMobile ? '' : 'md:grid-cols-2 sm:gap-8'}`}>
                        
                        {/* Legal Research Card */}
                        <button 
                            onClick={() => onNavigate('/legal-research')}
                            className={`group relative flex flex-col items-center justify-between p-6 sm:p-7 md:p-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-light)]/50 hover:bg-[var(--color-bg-light)]/90 hover:border-blue-500 transition-all duration-300 shadow-lg hover:shadow-2xl backdrop-blur-md overflow-hidden min-h-[240px] sm:min-h-[270px] hover:-translate-y-1.5 cursor-pointer text-center`}
                        >
                            <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-blue-400 to-blue-600 transform origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-300"></div>
                            
                            <div className="flex flex-col items-center w-full">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 mb-3 sm:mb-4 rounded-2xl bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-all duration-300 group-hover:scale-110 shadow-inner">
                                    <BrainwaveIcon className="w-6 h-6 sm:w-8 sm:h-8 text-blue-500" />
                                </div>
                                
                                <h2 className={`text-xl sm:text-2xl md:text-3xl font-black mb-2 group-hover:text-blue-500 transition-colors tracking-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                    {t.legalResearch}
                                </h2>
                                <p className={`text-center text-xs sm:text-sm leading-relaxed mb-4 max-w-sm opacity-85 group-hover:opacity-100 transition-opacity ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                    {t.legalDesc}
                                </p>
                            </div>
                            
                            <div className="mt-3 px-6 py-2.5 sm:px-8 sm:py-2.5 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-primary)] text-xs sm:text-sm font-bold group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-500 transition-all shadow-md">
                                {t.enterLegal}
                            </div>
                        </button>

                        {/* Judicial Research Card */}
                        <button 
                            onClick={() => onNavigate('/judicial-research')}
                            className={`group relative flex flex-col items-center justify-between p-6 sm:p-7 md:p-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-light)]/50 hover:bg-[var(--color-bg-light)]/90 hover:border-purple-500 transition-all duration-300 shadow-lg hover:shadow-2xl backdrop-blur-md overflow-hidden min-h-[240px] sm:min-h-[270px] hover:-translate-y-1.5 cursor-pointer text-center`}
                        >
                            <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-purple-400 to-purple-600 transform origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-300"></div>
                            
                            <div className="flex flex-col items-center w-full">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 mb-3 sm:mb-4 rounded-2xl bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-all duration-300 group-hover:scale-110 shadow-inner">
                                    <GavelIcon className="w-6 h-6 sm:w-8 sm:h-8 text-purple-500" />
                                </div>
                                
                                <h2 className={`text-xl sm:text-2xl md:text-3xl font-black mb-2 group-hover:text-purple-500 transition-colors tracking-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                    {t.judicialResearch}
                                </h2>
                                <p className={`text-center text-xs sm:text-sm leading-relaxed mb-4 max-w-sm opacity-85 group-hover:opacity-100 transition-opacity ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                    {t.judicialDesc}
                                </p>
                            </div>
                            
                            <div className="mt-3 px-6 py-2.5 sm:px-8 sm:py-2.5 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-primary)] text-xs sm:text-sm font-bold group-hover:bg-purple-600 group-hover:text-white group-hover:border-purple-500 transition-all shadow-md">
                                {t.enterJudicial}
                            </div>
                        </button>

                    </div>

                    {/* Enterprise Vertical Legal AI Workbench Launch Bar */}
                    {onOpenEnterpriseWorkbench && (
                        <div className="w-full mt-6 p-4 sm:p-5 rounded-2xl border border-amber-500/35 bg-[var(--color-bg-light)]/70 backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
                            <div className="flex items-start gap-3 text-start">
                                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex-shrink-0 hidden sm:flex">
                                    <EnterpriseWorkbenchIcon className="w-6 h-6" />
                                </div>
                                <div className="space-y-1 text-start">
                                    <h3 className={`text-sm sm:text-base font-black ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                                        {lang === 'fa'
                                            ? 'فرامیز حقوقی سازمانی خِرَدیار (خزانه اسناد، جریان کار و ویرایش قرارداد)'
                                            : 'KheradYar Enterprise Legal Workbench (Vault · Workflows · Playbook Redlining)'}
                                    </h3>
                                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {lang === 'fa'
                                        ? 'مخزن پرونده‌محور انبوه اسناد، جدول مرور همزمان با همگام‌سازی خودکار، سازنده جریان کار شرطی، کتابچه معیارهای قراردادی و خروجی ردگیری تغییرات ورد، دیوار اخلاقی و مرکز ممیزی.'
                                        : 'Matter-centric Document Vaults, auto-synced Review Tables, conditional Agentic Workflows, Playbook DOCX Track Changes, Ethical Walls & Grounding Bench.'}
                                </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => onOpenEnterpriseWorkbench('vault')}
                                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer transition-colors"
                                >
                                    {lang === 'fa' ? 'ورود به فرامیز سازمانی و خزانه' : 'Open Enterprise Workbench'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onOpenEnterpriseWorkbench('playbooks')}
                                    className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] hover:border-amber-400 text-[var(--color-text-primary)] font-bold text-xs cursor-pointer transition-colors"
                                >
                                    {lang === 'fa' ? 'کتابچه معیارها و اصلاح قرارداد' : 'Playbooks & Redline'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Payment Callback Notice if redirected back to Home */}
                    {paymentNotice && (
                        <div
                            className={`w-full mt-5 p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-bold ${
                                paymentNotice.status === 'success'
                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                    : paymentNotice.status === 'canceled'
                                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                                    : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                            }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <CheckCircleIcon className="w-5 h-5 flex-shrink-0" />
                                <span className="text-start">{paymentNotice.message}</span>
                            </div>
                            {onDismissPaymentNotice && (
                                <button
                                    type="button"
                                    onClick={onDismissPaymentNotice}
                                    className="p-1.5 rounded-lg hover:bg-black/15 cursor-pointer flex-shrink-0"
                                >
                                    <XIcon className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    )}

                    {/* Dedicated Single-Button Subscription & Offline Gemini Pack Launch Bar (Body Only) */}
                    <div
                        className={`w-full mt-6 p-5 sm:p-6 rounded-3xl border backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl ${
                            isDark
                                ? 'border-amber-500/35 bg-[var(--color-bg-light)]/75'
                                : 'border-amber-300 bg-white/90'
                        }`}
                    >
                        <div className="space-y-1.5 text-start flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <BanknotesIcon className="w-5 h-5 text-amber-500 flex-shrink-0" />
                                <h3 className={`text-sm sm:text-base font-black ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                                    {lang === 'fa'
                                        ? 'اشتراک ویژه خِرَدیار هوشمند (۱ ماهه تا ۱ ساله) و دانلود آفلاین منابع جمینای'
                                        : 'KheradYar AI Subscriptions (1 Month to 1 Year) & Offline Gemini Resources'}
                                </h3>
                            </div>
                            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                {isMaster
                                    ? (lang === 'fa'
                                        ? 'شما با حساب مدیر وب‌سایت وارد شده‌اید؛ کلیه بخش‌ها بدون نیاز به اشتراک و بدون محدودیت فعال است.'
                                        : 'Signed in as Site Manager; all capabilities are unlocked with zero limits.')
                                    : isPaid && guestTrial
                                    ? (lang === 'fa'
                                        ? `اشتراک پولی شما فعال است • امکان تمدید زودهنگام یا دانلود بسته آفلاین منابع هوش مصنوعی جمینای فراهم می‌باشد.`
                                        : 'Your paid subscription is active. Renew anytime or download the Offline Gemini AI resource bundle.')
                                    : (lang === 'fa'
                                        ? `استفاده از سایر ابزارها بدون اشتراک تا ۳ بار در ۲۴ ساعت رایگان است (${freeQuota ? `${freeQuota.remaining} از ${freeQuota.limit} باقیمانده` : '۳ از ۳ باقیمانده'}). برای امکانات آفلاین، پژوهش و نگارش کتاب، فرامیز حقوقی و فرامیز پژوهشی اشتراک تهیه نمایید.`
                                        : `General tools are free up to 3 times per 24h (${freeQuota ? `${freeQuota.remaining}/${freeQuota.limit} remaining` : '3/3 remaining'}). Offline AI packs, Book Writing & Enterprise Workbenches require an active subscription.`)}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0 w-full md:w-auto">
                            {onOpenOfflineCenter && (
                                <button
                                    type="button"
                                    onClick={onOpenOfflineCenter}
                                    className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-sky-500/45 bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 font-black text-xs transition-all cursor-pointer whitespace-nowrap"
                                >
                                    <ArrowDownTrayIcon className="w-4 h-4 flex-shrink-0" />
                                    <span>
                                        {lang === 'fa'
                                            ? 'دانلود آفلاین منابع جمینای'
                                            : 'Download Offline Gemini Pack'}
                                    </span>
                                </button>
                            )}
                            {onOpenSubscriptionPage && (
                                <button
                                    type="button"
                                    onClick={onOpenSubscriptionPage}
                                    className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-amber-500/20 transition-all cursor-pointer whitespace-nowrap"
                                >
                                    <BanknotesIcon className="w-4 h-4 flex-shrink-0" />
                                    <span>
                                        {lang === 'fa' ? 'خرید اشتراک / تمدید' : 'Buy / Renew Subscription'}
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Copyright Footer + Subtle Manager Login Trigger */}
            <div className={`w-full text-center py-3 px-4 text-[10px] sm:text-xs font-medium tracking-wider z-10 flex-shrink-0 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                <p className="opacity-60">{t.copyright}</p>
                {!isMaster && onOpenManagerLogin && (
                    <button
                        type="button"
                        onClick={onOpenManagerLogin}
                        className="inline-flex items-center gap-1 opacity-75 hover:opacity-100 text-amber-400 hover:underline cursor-pointer"
                    >
                        <KeyIcon className="w-3 h-3" />
                        <span>{lang === 'fa' ? 'ورود مدیر سایت' : 'Site Manager Login'}</span>
                    </button>
                )}
            </div>
        </div>
    );
});

export default LandingPage;
