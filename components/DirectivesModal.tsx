
import React, { useEffect, useRef } from 'react';
import { Language, LanguageContent, ResponseMode, ToolKey, SubToolKey, IntegratedToolContent, HubToolContent, SubToolContent } from '../types';
import { XIcon, ShieldCheckIcon, GraduationCapIcon, ScaleIcon, WrenchScrewdriverIcon, InformationCircleIcon, BoltIcon } from './Icons';
import { processMarkdown } from '../utils/markdownProcessor';

interface DirectivesModalProps {
    isOpen: boolean;
    onClose: () => void;
    content: LanguageContent;
    lang: Language;
    responseMode: ResponseMode;
    activeToolKey: ToolKey;
    activeSubToolKey: SubToolKey | null;
    isMaster?: boolean;
}

const DirectivesModal: React.FC<DirectivesModalProps> = ({ 
    isOpen, 
    onClose, 
    content, 
    lang, 
    responseMode, 
    activeToolKey, 
    activeSubToolKey,
    isMaster = false,
}) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const d = content.directives;
    const isRtl = lang === 'fa';

    useEffect(() => {
        if (isOpen) {
            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') onClose();
            };
            document.addEventListener('keydown', handleEscape);
            return () => document.removeEventListener('keydown', handleEscape);
        }
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Resolve Tool Directive
    const activeTool = content.chatContent.tools[activeToolKey];
    let toolInstruction = '';
    let toolTitle = '';

    if (activeTool.type === 'integrated') {
        toolInstruction = activeTool.systemInstruction;
        toolTitle = activeTool.title;
    } else if (activeTool.type === 'hub' && activeSubToolKey) {
        const findSubToolInHub = (hub: HubToolContent, subToolKeyToFind: SubToolKey): (SubToolContent & { key: SubToolKey }) | null => {
            if (hub.subTools && hub.subTools[subToolKeyToFind]) return hub.subTools[subToolKeyToFind]!;
            if (hub.subToolCategories) {
                for (const category of hub.subToolCategories) {
                    if (category.subTools && category.subTools[subToolKeyToFind]) return category.subTools[subToolKeyToFind]!;
                }
            }
            return null;
        };
        const sub = findSubToolInHub(activeTool, activeSubToolKey);
        if (sub) {
            toolInstruction = sub.systemInstruction;
            toolTitle = sub.title;
        }
    }

    return (
        <div className="auth-modal-overlay" onClick={onClose}>
            <div 
                ref={modalRef}
                className="auth-modal-content !max-w-4xl flex flex-col p-0 overflow-hidden animate-fadeIn"
                onClick={e => e.stopPropagation()}
            >
                {/* Header Section */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-4 sm:p-6 flex items-center justify-between gap-3 border-b border-slate-700">
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <div className="p-2.5 sm:p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 flex-shrink-0">
                            <ShieldCheckIcon className="w-7 h-7 sm:w-8 sm:h-8 text-blue-400" />
                        </div>
                        <div className="text-right rtl:text-right ltr:text-left min-w-0">
                            <h2 className="text-lg sm:text-2xl font-black text-white font-lalezar truncate">{d.title}</h2>
                            <p className="text-xs text-slate-400 mt-1 line-clamp-2">{d.description}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-700 text-slate-400 transition-colors flex-shrink-0">
                        <XIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>

                {/* Content Section */}
                <div className="p-4 sm:p-8 space-y-6 sm:space-y-8 overflow-y-auto max-h-[70vh] bg-[var(--color-bg)] select-none no-print-protected">
                    
                    {/* 1. Master Executive Directive & Technical Implementation Specification */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2 flex-wrap gap-2">
                            <div className="flex items-center gap-3 text-amber-400">
                                <BoltIcon className="w-5 h-5 text-amber-400" />
                                <h3 className="text-lg font-bold">
                                    {isRtl ? 'فرمان اجرایی جامع، معماری نرم‌افزار و پروتکل‌های هوش مصنوعی' : 'Executive Directive & Governance Architecture'}
                                </h3>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                {isRtl ? 'معماری حفاظت‌شده خِرَدیار • تراز دکتری و عدم توهم' : 'Protected KheradYar Architecture • Zero Hallucination'}
                            </span>
                        </div>
                        {isMaster ? (
                            <div className="p-5 rounded-xl bg-slate-800/60 border border-slate-700 font-mono text-sm leading-relaxed text-slate-200 whitespace-pre-wrap">
                                {content.baseSystemInstruction}
                            </div>
                        ) : (
                            <div className="p-5 rounded-xl bg-slate-800/60 border border-slate-700 text-sm leading-relaxed text-slate-200 space-y-2.5">
                                <p>
                                    {isRtl
                                        ? 'سامانه «خِرَدیار هوشمند» تحت پروتکل اختصاصی تراز دکتری حقوق و مهندسی ضد توهم استنادی (Zero Hallucination) عمل می‌کند. جزئیات فنی پرامپت‌های سیستمی برای صیانت از مالکیت فکری سامانه در نسخه عمومی محافظت شده‌اند.'
                                        : 'KheradYar AI operates under a proprietary doctoral legal governance and zero-hallucination citation protocol. Verbatim system prompt engineering is protected in public release mode.'}
                                </p>
                                <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                                    <li>{isRtl ? 'اصل استقلال چهارگانه: تفکیک کامل زبان رابط، زبان خروجی، زبان سند و قلمرو حقوقی.' : 'Four-Variable Independence: strict separation of UI, output, document language, and legal jurisdiction.'}</li>
                                    <li>{isRtl ? 'نگاشت دقیق با نصوص قانونی و منع کامل جعل شماره صفحه، فصل یا آرای ناموجود.' : 'Strict statutory anchor verification with zero fabrication of chapters, pages, or rulings.'}</li>
                                    <li>{isRtl ? 'استاندارد استدلال تفصیلی و نقد دیالکتیکی دکترین و رویه قضایی بدون اختصار.' : 'Comprehensive doctoral reasoning and judicial analysis with structured citations.'}</li>
                                </ul>
                            </div>
                        )}
                    </section>

                    {/* 2. Mode-Specific Directives */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-3 text-purple-400 border-b border-[var(--color-border)] pb-2">
                            {responseMode === 'academic' ? <GraduationCapIcon className="w-5 h-5" /> : <ScaleIcon className="w-5 h-5" />}
                            <h3 className="text-lg font-bold">{d.modeTitle} ({content.responseModes[responseMode].title})</h3>
                        </div>
                        <div className="p-5 rounded-xl bg-slate-800/50 border border-slate-700 text-sm leading-relaxed text-slate-300">
                            {isMaster ? (
                                <span className="font-mono whitespace-pre-wrap italic">{content.responseModes[responseMode].systemInstruction}</span>
                            ) : (
                                <span>
                                    {responseMode === 'academic'
                                        ? (isRtl ? 'وضعیت فعال: نگارش علمی-پژوهشی در تراز نشریات معتبر حقوقی با استنادات ترتیبی و نقد دکترین.' : 'Active mode: Doctoral scholarly legal research with sequential citations and doctrinal critique.')
                                        : (isRtl ? 'وضعیت فعال: تحلیل قضایی، استنباط از ادله، دفاعیات شکلی و ماهوی و نقد آرای محاکم.' : 'Active mode: Judicial and litigation analysis focusing on evidence, procedure, and precedent critique.')}
                                </span>
                            )}
                        </div>
                    </section>

                    {/* 3. Tool-Specific Directives */}
                    {toolInstruction && (
                        <section className="space-y-4">
                            <div className="flex items-center gap-3 text-amber-400 border-b border-[var(--color-border)] pb-2">
                                <WrenchScrewdriverIcon className="w-5 h-5" />
                                <h3 className="text-lg font-bold">{d.toolTitle} ({toolTitle})</h3>
                            </div>
                            <div className="p-5 rounded-xl bg-slate-800/50 border border-slate-700 text-sm leading-relaxed text-slate-300">
                                {isMaster ? (
                                    <span className="font-mono whitespace-pre-wrap">{toolInstruction}</span>
                                ) : (
                                    <span>
                                        {isRtl
                                            ? `ابزار تخصصی «${toolTitle}» تحت موتور تحلیل تفصیلی خِرَدیار با اعمال خودکار قلمرو حقوقی و استاندارد عدم توهم فعال است.`
                                            : `Specialized tool "${toolTitle}" is active under KheradYar's deep analytical engine with automated jurisdiction and citation controls.`}
                                    </span>
                                )}
                            </div>
                        </section>
                    )}

                    {/* Notice Footer */}
                    <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10 flex items-start gap-4">
                        <InformationCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" />
                        <div className="text-sm text-blue-300 leading-relaxed">
                            <p className="font-bold mb-1">{d.editNotice}</p>
                            <p className="opacity-80">{d.footer}</p>
                        </div>
                    </div>
                </div>

                {/* Action Footer */}
                <div className="p-4 sm:p-6 border-t border-[var(--color-border)] bg-slate-900/70 flex flex-wrap items-center justify-end gap-3">
                    <button 
                        onClick={onClose}
                        className="px-8 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-md shadow-blue-900/20 text-xs sm:text-sm cursor-pointer"
                    >
                        {isRtl ? 'تأیید و بستن' : 'Acknowledge & Close'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DirectivesModal;
