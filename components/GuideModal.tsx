
import React, { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { Language, GroupGuide } from '../types';
import { XIcon, SparklesIcon, GavelIcon, BeakerIcon } from './Icons';

interface GuideModalProps {
    isOpen: boolean;
    onClose: () => void;
    guide: GroupGuide;
    lang: Language;
    natureLabel: string;
    distinctionLabel: string;
    exampleLabel: string;
    onDetailedTutorial?: () => void;
}

const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose, guide, lang, natureLabel, distinctionLabel, exampleLabel, onDetailedTutorial }) => {
    const modalRef = useRef<HTMLDivElement>(null);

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

    const isRtl = lang === 'fa';

    const modalNode = (
        <div
            ref={modalRef}
            dir={isRtl ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 w-screen h-screen z-[1200] bg-[var(--color-bg)] text-[var(--color-text-primary)] flex flex-col overflow-hidden animate-fadeIn"
        >
            {/* Header Decoration */}
            <div className="px-5 sm:px-8 py-5 bg-gradient-to-r from-blue-600 to-indigo-700 relative overflow-hidden flex items-center justify-between gap-4 shrink-0 shadow-md">
                <div className="absolute inset-0 opacity-20 pointer-events-none">
                    <div className="absolute top-0 left-0 w-40 h-40 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 blur-2xl"></div>
                    <div className="absolute bottom-0 right-0 w-56 h-56 bg-blue-400 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl"></div>
                </div>
                <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="bg-white/15 p-3 rounded-2xl backdrop-blur-md border border-white/25 shrink-0">
                        <SparklesIcon className="w-7 h-7 text-white" />
                    </div>
                    <div className="min-w-0">
                        <span className="text-xs font-extrabold text-blue-100/90 uppercase tracking-wider block">
                            {isRtl ? 'راهنمای جامع راهبردی خِرَدیار' : 'KheradYar Strategic Operational Guide'}
                        </span>
                        <h2 className="text-xl sm:text-3xl font-black text-white font-lalezar truncate">{guide.title}</h2>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="relative z-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-rose-500/80 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0 border border-white/20"
                >
                    <XIcon className="w-4 h-4" />
                    <span>{isRtl ? 'بستن راهنما' : 'Close'}</span>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-8">
                <div className="max-w-5xl mx-auto w-full space-y-8">
                    {/* Nature Section */}
                    <section className="p-6 rounded-2xl bg-[var(--color-bg-light)]/50 border border-[var(--color-border)] space-y-3 shadow-xs">
                        <div className="flex items-center gap-3 text-[var(--color-primary-accent)]">
                            <div className="p-2 bg-[var(--color-primary-accent)]/10 rounded-lg">
                                <BeakerIcon className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg sm:text-xl font-bold uppercase tracking-wide">{natureLabel}</h3>
                        </div>
                        <p className="text-base sm:text-lg leading-relaxed text-[var(--color-text-primary)] font-medium">
                            {guide.nature}
                        </p>
                    </section>

                    {/* Distinction Section */}
                    <section className="p-6 rounded-2xl bg-[var(--color-bg-light)]/50 border border-[var(--color-border)] space-y-3 shadow-xs">
                        <div className="flex items-center gap-3 text-purple-500">
                            <div className="p-2 bg-purple-500/10 rounded-lg">
                                <SparklesIcon className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg sm:text-xl font-bold uppercase tracking-wide">{distinctionLabel}</h3>
                        </div>
                        <p className="text-base sm:text-lg leading-relaxed text-[var(--color-text-secondary)]">
                            {guide.distinction}
                        </p>
                    </section>

                    {/* Example Section */}
                    <section className="p-6 sm:p-8 rounded-2xl bg-[var(--color-bg-light)] border border-[var(--color-border)] border-l-4 border-l-amber-500 rtl:border-l-0 rtl:border-r-4 rtl:border-r-amber-500 shadow-sm">
                        <div className="flex items-center gap-3 text-amber-500 mb-3">
                            <GavelIcon className="w-5 h-5" />
                            <h4 className="text-base sm:text-lg font-bold">{exampleLabel}</h4>
                        </div>
                        <p className="italic text-base sm:text-lg text-[var(--color-text-primary)] opacity-90 leading-relaxed">
                            "{guide.example}"
                        </p>
                    </section>
                </div>
            </div>

            <div className="px-5 sm:px-8 py-4 border-t border-[var(--color-border)] bg-[var(--color-bg-light)]/70 flex flex-col sm:flex-row gap-3 justify-center items-center shrink-0">
                {onDetailedTutorial && (
                    <button
                        type="button"
                        onClick={onDetailedTutorial}
                        className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold transition-all shadow-lg hover:shadow-indigo-500/25 flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <SparklesIcon className="w-5 h-5 text-amber-300" />
                        <span>
                            {isRtl ? 'آموزش تفصیلی و همیار تعاملی' : 'Detailed & Interactive Tutorial'}
                        </span>
                    </button>
                )}
                <button 
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-10 py-3 rounded-xl bg-gray-500/15 hover:bg-gray-500/25 border border-[var(--color-border)] text-[var(--color-text-primary)] font-bold transition-all cursor-pointer"
                >
                    {isRtl ? 'بستن راهنما' : 'Close Guide'}
                </button>
            </div>
        </div>
    );

    if (typeof document !== 'undefined') {
        return ReactDOM.createPortal(modalNode, document.body);
    }

    return modalNode;
};

export default GuideModal;
