import React, { useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { processMarkdownForDocx, stripMarkdownSymbols, copyTextToClipboard } from '../utils/markdownProcessor';
import { MarkdownWithBoxes } from './MarkdownWithBoxes';
import FileSaver from 'file-saver';
import { Packer, Document, AlignmentType } from 'docx';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';
import { ClipboardIcon, CodeBracketIcon, FileWordIcon, FilePdfIcon, CheckIcon, SpeakerWaveIcon, StopIcon, ScaleIcon, SparklesIcon, XIcon } from './Icons';
import { Language } from '../types';
import { speechPlayer, SpeechPlaybackState } from '../utils/speechPlayer';
import { extractSelectionPopoverState, SelectionPopoverState } from '../utils/selectionPopover';

interface FullScreenModalProps {
    isOpen: boolean;
    onClose: () => void;
    text: string;
    lang: 'fa' | 'en';
    onSlideShowView?: (text: string) => void;
    onFollowUpAction?: (prompt: string, isDeep?: boolean) => void;
}

export const FullScreenModal: React.FC<FullScreenModalProps> = ({ isOpen, onClose, text, lang, onSlideShowView, onFollowUpAction }) => {
    const [popover, setPopover] = useState<SelectionPopoverState | null>(null);
    const popoverStateRef = useRef<SelectionPopoverState | null>(null);
    popoverStateRef.current = popover;
    const [selectionCopied, setSelectionCopied] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);
    const isInteractingPopoverRef = useRef(false);
    const [speechState, setSpeechState] = useState<SpeechPlaybackState>(speechPlayer.getState());
    const [copiedText, setCopiedText] = useState(false);
    const [copiedMarkdown, setCopiedMarkdown] = useState(false);
    const contentRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLElement>(null);

    // Stop speech playback on unmount or close
    useEffect(() => {
        const unsub = speechPlayer.subscribe(setSpeechState);
        return () => {
            unsub();
            speechPlayer.stop();
        };
    }, []);

    // Prevent body background scroll while in full screen mode
    useEffect(() => {
        if (!isOpen) return;
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, [isOpen]);

    const handleToggleSpeech = () => {
        speechPlayer.toggle(text, lang);
    };
    
    const evaluateSelection = useCallback((preserveCopiedFlag = false) => {
        if (!isOpen || isInteractingPopoverRef.current) return;
        const next = extractSelectionPopoverState(contentRef.current, {
            headerClearance: 108,
            bottomClearance: 24,
        });
        const prev = popoverStateRef.current;
        if (!next) {
            if (prev) setPopover(null);
            return;
        }
        if (
            prev &&
            prev.text === next.text &&
            Math.abs(prev.x - next.x) <= 2 &&
            Math.abs(prev.y - next.y) <= 2 &&
            Boolean(prev.placeBelow) === Boolean(next.placeBelow)
        ) {
            return;
        }
        if (!preserveCopiedFlag && (!prev || prev.text !== next.text)) {
            setSelectionCopied(false);
        }
        setPopover(next);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            setPopover(null);
            return;
        }

        let selChangeTimer: number | null = null;
        let followUpTimer: number | null = null;
        let rafId: number | null = null;

        const handleMouseDownOutside = (event: MouseEvent) => {
            if (event.button === 2) return;
            if (popoverRef.current && popoverRef.current.contains(event.target as Node)) return;
            if (popoverStateRef.current) setPopover(null);
        };

        const handleRelease = (event: Event) => {
            if (event instanceof MouseEvent && event.button === 2) return;
            if (popoverRef.current && popoverRef.current.contains(event.target as Node)) return;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => evaluateSelection(false));
            if (followUpTimer) window.clearTimeout(followUpTimer);
            followUpTimer = window.setTimeout(() => evaluateSelection(false), 45);
        };

        const handleKeyUp = (event: KeyboardEvent) => {
            if (
                event.shiftKey ||
                event.key.startsWith('Arrow') ||
                event.key === 'Home' ||
                event.key === 'End' ||
                event.key === 'PageUp' ||
                event.key === 'PageDown'
            ) {
                if (followUpTimer) window.clearTimeout(followUpTimer);
                followUpTimer = window.setTimeout(() => evaluateSelection(false), 30);
            }
        };

        const handleSelectionChange = () => {
            if (isInteractingPopoverRef.current) return;
            if (selChangeTimer) window.clearTimeout(selChangeTimer);
            selChangeTimer = window.setTimeout(() => evaluateSelection(true), 90);
        };

        const handleScrollOrResize = () => {
            if (!popoverStateRef.current) return;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => evaluateSelection(true));
        };

        document.addEventListener('mousedown', handleMouseDownOutside);
        document.addEventListener('pointerup', handleRelease, true);
        document.addEventListener('mouseup', handleRelease, true);
        document.addEventListener('touchend', handleRelease, true);
        document.addEventListener('keyup', handleKeyUp);
        document.addEventListener('selectionchange', handleSelectionChange);
        const scrollEl = scrollContainerRef.current;
        scrollEl?.addEventListener('scroll', handleScrollOrResize, { passive: true });
        window.addEventListener('resize', handleScrollOrResize);

        return () => {
            if (selChangeTimer) window.clearTimeout(selChangeTimer);
            if (followUpTimer) window.clearTimeout(followUpTimer);
            if (rafId) cancelAnimationFrame(rafId);
            document.removeEventListener('mousedown', handleMouseDownOutside);
            document.removeEventListener('pointerup', handleRelease, true);
            document.removeEventListener('mouseup', handleRelease, true);
            document.removeEventListener('touchend', handleRelease, true);
            document.removeEventListener('keyup', handleKeyUp);
            document.removeEventListener('selectionchange', handleSelectionChange);
            scrollEl?.removeEventListener('scroll', handleScrollOrResize);
            window.removeEventListener('resize', handleScrollOrResize);
        };
    }, [isOpen, evaluateSelection]);

    useLayoutEffect(() => {
        if (!popover || !popoverRef.current || typeof window === 'undefined') return;
        const el = popoverRef.current;
        const rect = el.getBoundingClientRect();
        const pad = 10;
        if (rect.left < pad) {
            el.style.left = `${popover.x + (pad - rect.left)}px`;
        } else if (rect.right > window.innerWidth - pad) {
            el.style.left = `${popover.x - (rect.right - (window.innerWidth - pad))}px`;
        }
    }, [popover]);

    const handlePopoverAction = async (action: 'expand' | 'simplify' | 'refine' | 'deep_answer' | 'copy') => {
        if (!popover) return;

        if (action === 'copy') {
            const ok = await copyTextToClipboard(popover.text);
            if (ok) {
                setSelectionCopied(true);
                setTimeout(() => {
                    setSelectionCopied(false);
                    setPopover(null);
                }, 900);
            } else {
                setPopover(null);
            }
            return;
        }

        if (!onFollowUpAction) return;

        const actionTextMap: Record<string, Record<Language, string>> = {
            expand: { fa: 'متن زیر را بسط بده و به صورت عمیق‌تر توضیح بده', en: 'Expand and provide a deeper explanation for the following text' },
            simplify: { fa: 'متن زیر را خلاصه و ساده‌سازی کن', en: 'Summarize and simplify the following text' },
            refine: { fa: 'متن زیر را با دقت علمی اصلاح یا بازنویسی کن', en: 'Refine or rephrase the following text with scientific precision' },
            deep_answer: { fa: 'تحلیل عمیق و تخصصی با بالاترین سطح هوشمند برای متن زیر ارائه بده', en: 'Provide a deep and specialized AI analysis for the following text using the highest intelligence level' }
        };
        const instruction = actionTextMap[action][lang];
        onFollowUpAction(`${instruction}:\n\n"${popover.text}"`, true);
        setPopover(null);
        onClose();
    };

    if (!isOpen) return null;

    const isRtl = lang === 'fa';

    const handleCopy = async () => {
        const ok = await copyTextToClipboard(stripMarkdownSymbols(text));
        if (ok) {
            setCopiedText(true);
            setTimeout(() => setCopiedText(false), 2000);
        }
    };

    const handleCopyMarkdown = async () => {
        const ok = await copyTextToClipboard(text);
        if (ok) {
            setCopiedMarkdown(true);
            setTimeout(() => setCopiedMarkdown(false), 2000);
        }
    };

    const handleDownloadWord = async () => {
        const paragraphs = processMarkdownForDocx(text, lang);
        const doc = new Document({
            sections: [{
                properties: {
                    page: {
                        margin: { top: 720, right: 720, bottom: 720, left: 720 },
                    },
                },
                children: paragraphs,
            }],
            creator: "KheradYar AI",
            title: `KheradYar AI Response - ${new Date().toISOString()}`,
            styles: {
                paragraphStyles: [{
                    id: "default-paragraph",
                    name: "Default Paragraph",
                    basedOn: "Normal",
                    next: "Normal",
                    run: {
                        size: 24, // 12pt
                        font: lang === 'fa' ? "Vazirmatn" : "Roboto",
                    },
                }],
            },
            numbering: {
                config: [
                    {
                        reference: "default-numbering",
                        levels: [
                            {
                                level: 0,
                                format: "decimal",
                                text: "%1.",
                                alignment: lang === 'fa' ? AlignmentType.RIGHT : AlignmentType.LEFT,
                            },
                        ],
                    },
                ],
            },
        });
        const blob = await Packer.toBlob(doc);
        FileSaver.saveAs(blob, `KheradYar-FullResponse.docx`);
    };

    const handleDownloadPdf = () => {
        if (contentRef.current) {
            const opt = {
                margin: 1,
                filename: `KheradYar-FullResponse.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
            };
            html2pdf().from(contentRef.current).set(opt).save();
        }
    };

    const handlePracticalDissection = () => {
        if (!onFollowUpAction) return;
        const prompt = lang === 'fa'
            ? `لطفاً بر اساس استدلال حقوقی فوق، «بخش کاربردی: کالبدشکافیِ قضاییِ دعوای فرضی» را با تمام اجزای شش‌گانه (فرض مسئله، مرحله بدوی، مرحله تجدیدنظر، نقد آرا، ترمینولوژی قضایی و توصیه‌های محاکم و وکلا) به صورت کامل، مبسوط و مستدل تدوین نمایید:\n\n"${stripMarkdownSymbols(text)}"`
            : `Please formulate "Phase 2: Forensic Judicial Dissection of Hypothetical Lawsuit" covering all 6 components (Fact scenario, First instance court judgment, Appellate ruling, Decision critique, Judicial terminology, and Directives for counsel) in full doctoral detail based on the preceding analysis:\n\n"${stripMarkdownSymbols(text)}"`;
        onClose();
        onFollowUpAction(prompt, true);
    };

    const handleAction = (actionType: 'doctrinal' | 'hybrid' | 'reasoning' | 'tone' | 'comparative' | 'dialectic' | 'legislator_will') => {
        if (!onFollowUpAction) return;

        let prompt = '';
        let isDeep = false;
        const targetText = stripMarkdownSymbols(text);

        switch (actionType) {
            case 'doctrinal':
                prompt = lang === 'fa' 
                    ? `لطفاً متن زیر را از منظر دکترینال بسط و توسعه داده و مبانی نظری آن را به صورت عمیق تحلیل کنید:\n\n"${targetText}"` 
                    : `Please doctrinally expand the following text and analyze its theoretical foundations deeply:\n\n"${targetText}"`;
                isDeep = true;
                break;
            case 'hybrid':
                prompt = lang === 'fa' 
                    ? `لطفاً متن زیر را به صورت ترکیبی خلاصه‌سازی کرده و نکات کلیدی و ماهیت اصلی آن را در قالبی فشرده و ساختاریافته ارائه دهید:\n\n"${targetText}"` 
                    : `Please provide a hybrid summarization of the following text, presenting its key points and core essence in a compact, structured format:\n\n"${targetText}"`;
                break;
            case 'reasoning':
                prompt = lang === 'fa' 
                    ? `لطفاً استدلال‌های موجود در متن زیر را با دقت فوق‌العاده و موشکافی دقیق حقوقی بررسی کرده، نقاط ضعف احتمالی را برطرف و پایه‌های استدلالی را مستحکم کنید:\n\n"${targetText}"` 
                    : `Please examine the arguments in the following text with extremely high precision and rigorous legal scrutiny, addressing any potential weaknesses and solidifying the reasoning:\n\n"${targetText}"`;
                isDeep = true;
                break;
            case 'tone':
                prompt = lang === 'fa' 
                    ? `لطفاً لحن متن زیر را اصلاح کرده و آن را به لحنی کاملاً رسمی، حقوقی و متناسب با ادبیات قضایی/دانشگاهی تبدیل کنید:

${targetText}` 
                    : `Please correct the tone of the following text, making it highly formal, legal, and suitable for judicial/academic literature:

${targetText}`;
                break;
            case 'comparative':
                prompt = lang === 'fa'
                    ? `لطفاً برای متن زیر یک تحلیل تطبیقی دقیق انجام دهید:

${targetText}`
                    : `Please perform a precise comparative analysis for the following text:

${targetText}`;
                isDeep = true;
                break;
            case 'dialectic':
                prompt = lang === 'fa'
                    ? `لطفاً متن زیر را با رویکرد نقد دیالکتیکی بررسی و تحلیل کنید:

${targetText}`
                    : `Please examine and analyze the following text using a dialectic critique approach:

${targetText}`;
                isDeep = true;
                break;
            case 'legislator_will':
                prompt = lang === 'fa'
                    ? `لطفاً اراده قانونگذار را در خصوص متن زیر به دقت تحلیل کنید:

${targetText}`
                    : `Please carefully analyze the legislative intent regarding the following text:

${targetText}`;
                isDeep = true;
                break;
        }

        onClose();
        onFollowUpAction(prompt, isDeep);
    };

    const modalContent = (
        <div 
            className={`fixed inset-0 z-[99999] flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)] font-sans ${isRtl ? 'rtl' : 'ltr'}`} 
            id="fullscreen-reader"
        >
            {/* Tier 1: Main Header Bar with Back Button, Title, and Action Tools (Zero Wrapping Collision) */}
            <header className="h-14 sm:h-16 flex items-center justify-between px-3 sm:px-6 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/95 backdrop-blur-md sticky top-0 z-30 shrink-0 gap-2 sm:gap-3">
                {/* Left/Start: Back Button & Non-overlapping Title */}
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <button 
                        onClick={onClose} 
                        className="flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-black bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dark)] text-white rounded-xl transition-all cursor-pointer shadow-md active:scale-95 shrink-0"
                        id="fullscreen-back-btn"
                        title={isRtl ? 'بازگشت به نمای عادی' : 'Return to Normal View'}
                    >
                        {isRtl ? (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                                </svg>
                                <span>بازگشت به نمای عادی</span>
                            </>
                        ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                </svg>
                                <span>Return to Normal View</span>
                            </>
                        )}
                    </button>
                    <div className="flex items-center gap-2 min-w-0">
                        <ScaleIcon className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
                        <h2 className="text-xs sm:text-sm md:text-base font-black tracking-tight truncate text-[var(--color-text-primary)]">
                            {isRtl ? 'مطالعه تمام‌صفحه و تحلیل عمیق' : 'Full Screen Reading & Deep Analysis'}
                        </h2>
                    </div>
                </div>

                {/* Right/End: Clean Action Buttons (TTS, PPT, Exports, Close X) */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {/* TTS Audio Player */}
                    <button
                        onClick={handleToggleSpeech}
                        className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 shrink-0 ${
                            speechState.isPlaying
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse'
                                : 'bg-slate-900 border border-blue-500/30 text-blue-300 hover:text-blue-200 hover:border-blue-400'
                        }`}
                        title={isRtl ? 'قرائت صوتی دادرسی با لحن رسمی' : 'Listen to Adjudication via TTS'}
                    >
                        {speechState.isPlaying ? (
                            <>
                                <StopIcon className="w-4 h-4 text-rose-400" />
                                <span>{isRtl ? `توقف (${speechState.progress}%)` : `Stop (${speechState.progress}%)`}</span>
                            </>
                        ) : (
                            <>
                                <SpeakerWaveIcon className="w-4 h-4 text-blue-400" />
                                <span className="hidden sm:inline">{isRtl ? 'شنیدن صوتی' : 'Listen'}</span>
                            </>
                        )}
                    </button>

                    {/* PowerPoint */}
                    {onSlideShowView && (
                        <button 
                            onClick={() => onSlideShowView(text)} 
                            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-900 border border-amber-500/30 text-amber-400 hover:text-amber-300 rounded-xl transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95 shrink-0"
                            title={isRtl ? 'تبدیل به اسلایدهای حرفه‌ای' : 'Convert to PowerPoint'}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4 text-amber-500">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
                            </svg>
                            <span>{isRtl ? 'پاورپوینت' : 'PPT'}</span>
                        </button>
                    )}

                    {/* Download Word */}
                    <button 
                        onClick={handleDownloadWord} 
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all active:scale-95 cursor-pointer shadow-sm shrink-0"
                        title={isRtl ? 'دانلود فایل Word' : 'Download Word'}
                    >
                        <FileWordIcon className="w-4 h-4 text-blue-500"/>
                        <span className="hidden sm:inline">Word</span>
                    </button>

                    {/* Download PDF */}
                    <button 
                        onClick={handleDownloadPdf} 
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all active:scale-95 cursor-pointer shadow-sm shrink-0"
                        title={isRtl ? 'دانلود فایل PDF' : 'Download PDF'}
                    >
                        <FilePdfIcon className="w-4 h-4 text-red-500"/>
                        <span className="hidden sm:inline">PDF</span>
                    </button>

                    {/* Copy Text */}
                    <button 
                        onClick={handleCopy} 
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all active:scale-95 cursor-pointer shadow-sm shrink-0"
                        title={isRtl ? 'کپی متن پاسخ' : 'Copy Text'}
                    >
                        {copiedText ? <CheckIcon className="w-4 h-4 text-[var(--color-green-accent)]"/> : <ClipboardIcon className="w-4 h-4"/>}
                        <span className="hidden sm:inline">{copiedText ? (isRtl ? 'کپی شد' : 'Copied') : (isRtl ? 'کپی' : 'Copy')}</span>
                    </button>

                    {/* Close (X) button */}
                    <button 
                        onClick={onClose}
                        className="p-1.5 sm:p-2 rounded-xl text-[var(--color-text-secondary)] hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-all cursor-pointer shrink-0"
                        title={isRtl ? 'بستن حالت تمام‌صفحه' : 'Close Full Screen'}
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>
            </header>

            {/* Tier 2: Analytical Follow-ups Bar (includes Practical Dissection) */}
            {onFollowUpAction && (
                <div className="w-full overflow-x-auto no-scrollbar py-2 px-4 sm:px-6 bg-[var(--color-bg)]/90 backdrop-blur border-b border-[var(--color-border)]/70 flex items-center gap-2 text-xs shrink-0 z-20">
                    <span className="font-bold text-amber-400 shrink-0 flex items-center gap-1.5 pl-2 border-l border-[var(--color-border)] rtl:border-l-0 rtl:border-r rtl:pr-2">
                        <SparklesIcon className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'ادامه‌های تحلیلی:' : 'Analytical Actions:'}</span>
                    </span>

                    {/* Special Golden Practical Dissection Button */}
                    <button
                        onClick={handlePracticalDissection}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 border border-amber-500/40 hover:border-amber-400 hover:bg-amber-500/30 transition-all shrink-0 shadow-sm cursor-pointer"
                        title={isRtl ? 'تدوین بخش کاربردی: کالبدشکافیِ قضاییِ دعوای فرضی (۶ جزئی)' : 'Formulate Phase 2 Forensic Judicial Dissection'}
                    >
                        <ScaleIcon className="w-3.5 h-3.5 text-amber-400" />
                        <span>{isRtl ? '⚖️ تدوین بخش کاربردی (کالبدشکافی قضایی)' : '⚖️ Phase 2 Judicial Dissection'}</span>
                    </button>

                    <button onClick={() => handleAction('comparative')} className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[var(--color-bg-light)] hover:bg-[var(--color-ai-accent)]/15 text-[var(--color-text-secondary)] hover:text-[var(--color-ai-accent)] border border-[var(--color-border)] transition-all shrink-0 cursor-pointer">
                        <span>{isRtl ? 'تحلیل تطبیقی' : 'Comparative Analysis'}</span>
                    </button>
                    <button onClick={() => handleAction('dialectic')} className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[var(--color-bg-light)] hover:bg-[var(--color-ai-accent)]/15 text-[var(--color-text-secondary)] hover:text-[var(--color-ai-accent)] border border-[var(--color-border)] transition-all shrink-0 cursor-pointer">
                        <span>{isRtl ? 'نقد دیالکتیکی' : 'Dialectic Critique'}</span>
                    </button>
                    <button onClick={() => handleAction('legislator_will')} className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[var(--color-bg-light)] hover:bg-[var(--color-ai-accent)]/15 text-[var(--color-text-secondary)] hover:text-[var(--color-ai-accent)] border border-[var(--color-border)] transition-all shrink-0 cursor-pointer">
                        <span>{isRtl ? 'تحلیل اراده قانونگذار' : 'Legislator Will'}</span>
                    </button>
                    <button onClick={() => handleAction('doctrinal')} className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[var(--color-bg-light)] hover:bg-[var(--color-ai-accent)]/15 text-[var(--color-text-secondary)] hover:text-[var(--color-ai-accent)] border border-[var(--color-border)] transition-all shrink-0 cursor-pointer">
                        <span>{isRtl ? 'بسط دکترینال' : 'Doctrinal Expansion'}</span>
                    </button>
                    <button onClick={() => handleAction('hybrid')} className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[var(--color-bg-light)] hover:bg-[var(--color-ai-accent)]/15 text-[var(--color-text-secondary)] hover:text-[var(--color-ai-accent)] border border-[var(--color-border)] transition-all shrink-0 cursor-pointer">
                        <span>{isRtl ? 'خلاصه‌سازی ترکیبی' : 'Hybrid Summary'}</span>
                    </button>
                    <button onClick={() => handleAction('reasoning')} className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[var(--color-bg-light)] hover:bg-[var(--color-ai-accent)]/15 text-[var(--color-text-secondary)] hover:text-[var(--color-ai-accent)] border border-[var(--color-border)] transition-all shrink-0 cursor-pointer">
                        <span>{isRtl ? 'استدلال با دقت' : 'High-Precision'}</span>
                    </button>
                </div>
            )}

            {/* Main content body designed for maximal reading ease */}
            <main ref={scrollContainerRef} className="flex-grow overflow-y-auto px-4 py-8 md:py-12 bg-[var(--color-bg)] relative scroll-smooth">
                {popover && ReactDOM.createPortal(
                    <div
                        ref={popoverRef}
                        onMouseDown={(e) => {
                            isInteractingPopoverRef.current = true;
                            e.preventDefault();
                            window.setTimeout(() => { isInteractingPopoverRef.current = false; }, 160);
                        }}
                        onTouchStart={() => {
                            isInteractingPopoverRef.current = true;
                            window.setTimeout(() => { isInteractingPopoverRef.current = false; }, 220);
                        }}
                        className={`selection-popover visible ${popover.placeBelow ? 'below' : ''}`}
                        style={{ top: popover.y, left: popover.x, zIndex: 100000 }}
                    >
                        <button
                            type="button"
                            onClick={() => handlePopoverAction('copy')}
                            className={`font-bold ${selectionCopied ? '!text-emerald-400' : '!text-[var(--color-primary-accent)]'}`}
                        >
                            <span>
                                {selectionCopied
                                    ? (lang === 'fa' ? '✓ کپی شد' : '✓ Copied')
                                    : (lang === 'fa' ? 'کپی متن انتخابی' : 'Copy Selection')}
                            </span>
                        </button>
                        {onFollowUpAction && (
                            <>
                                <button type="button" onClick={() => handlePopoverAction('expand')}><span>{lang === 'fa' ? 'بسط دکترینال' : 'Doctrinal Expansion'}</span></button>
                                <button type="button" onClick={() => handlePopoverAction('simplify')}><span>{lang === 'fa' ? 'خلاصه‌سازی ترکیبی' : 'Hybrid Summary'}</span></button>
                                <button type="button" onClick={() => handlePopoverAction('deep_answer')}><span>{lang === 'fa' ? 'استدلال با دقت فوق‌العاده' : 'Ultra-Precision Reasoning'}</span></button>
                                <button type="button" onClick={() => handlePopoverAction('refine')}><span>{lang === 'fa' ? 'اصلاح لحن علمی' : 'Refine Scholarly Tone'}</span></button>
                            </>
                        )}
                    </div>,
                    document.body
                )}
                <div className="w-full max-w-none mx-auto bg-[var(--color-bg-light)] border border-[var(--color-border)] rounded-2xl p-6 md:p-12 shadow-2xl animate-fadeIn mb-12">
                    <article 
                        ref={contentRef} 
                        className="article-content w-full max-w-none"
                    >
                        <MarkdownWithBoxes text={text} lang={lang} />
                    </article>
                </div>

                {/* Floating navigation buttons pinned in the scroll viewport bottom corner */}
                <div className="fixed bottom-4 start-4 sm:bottom-8 sm:start-8 flex flex-col gap-2.5 z-20">
                    <button 
                        type="button"
                        onClick={() => {
                            if (scrollContainerRef.current) {
                                scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                        }}
                        className="p-3 rounded-full bg-slate-900/95 hover:bg-slate-800 text-amber-400 border border-slate-700 shadow-2xl hover:scale-110 active:scale-95 transition cursor-pointer backdrop-blur"
                        title={isRtl ? 'پرش به ابتدای پاسخ‌ها' : 'Scroll to Top'}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                        </svg>
                    </button>
                    <button 
                        type="button"
                        onClick={() => {
                            if (scrollContainerRef.current) {
                                scrollContainerRef.current.scrollTo({ top: scrollContainerRef.current.scrollHeight, behavior: 'smooth' });
                            }
                        }}
                        className="p-3 rounded-full bg-slate-900/95 hover:bg-slate-800 text-amber-400 border border-slate-700 shadow-2xl hover:scale-110 active:scale-95 transition cursor-pointer backdrop-blur"
                        title={isRtl ? 'پرش به انتهای پاسخ‌ها' : 'Scroll to Bottom'}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                    </button>
                </div>
            </main>
        </div>
    );

    return ReactDOM.createPortal(modalContent, document.body);
};
