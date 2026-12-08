import React, { useEffect, useState, useCallback } from 'react';
import ReactDOM from 'react-dom';

interface LogoLightboxModalProps {
    isOpen: boolean;
    onClose: () => void;
    lang?: string;
    onOpenAbout?: () => void;
}

export const LogoLightboxModal: React.FC<LogoLightboxModalProps> = ({
    isOpen,
    onClose,
    lang,
    onOpenAbout,
}) => {
    const [isExtraLarge, setIsExtraLarge] = useState(false);
    const [previewBackdrop, setPreviewBackdrop] = useState<'ivory' | 'navy'>('ivory');
    const [isGeneratingSheet, setIsGeneratingSheet] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setIsExtraLarge(false);
            return;
        }
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const handleDownloadBrandSheet = useCallback(async () => {
        if (isGeneratingSheet) return;
        setIsGeneratingSheet(true);
        try {
            if (document.fonts?.ready) {
                await document.fonts.ready;
            }
            const img = new Image();
            img.crossOrigin = 'anonymous';
            await new Promise<void>((resolve, reject) => {
                img.onload = () => resolve();
                img.onerror = () => reject(new Error('Logo image load failed'));
                img.src = '/kheradyar-logo.jpg';
            });

            const width = 1200;
            const height = 1480;
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas unavailable');

            // Ivory parchment trademark presentation background
            ctx.fillStyle = '#FAF8F3';
            ctx.fillRect(0, 0, width, height);

            // Subtle double royal architectural border
            ctx.strokeStyle = '#0B1F3A';
            ctx.lineWidth = 10;
            ctx.strokeRect(36, 36, width - 72, height - 72);

            ctx.strokeStyle = '#C9A23F';
            ctx.lineWidth = 4;
            ctx.strokeRect(56, 56, width - 112, height - 112);

            // Centered full refined trademark logo (emblem + typography)
            const emblemSize = 960;
            const emblemX = (width - emblemSize) / 2;
            const emblemY = 120;
            ctx.drawImage(img, emblemX, emblemY, emblemSize, emblemSize);

            // Golden ornamental rule
            const ruleY = 1150;
            const grad = ctx.createLinearGradient(220, ruleY, width - 220, ruleY);
            grad.addColorStop(0, 'rgba(201,162,63,0.05)');
            grad.addColorStop(0.5, 'rgba(201,162,63,0.95)');
            grad.addColorStop(1, 'rgba(201,162,63,0.05)');
            ctx.fillStyle = grad;
            ctx.fillRect(220, ruleY, width - 440, 4);

            // Official Bilingual Registry Tagline
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#334155';
            ctx.font = '700 28px Vazirmatn, sans-serif';
            ctx.fillText('نشان رسمی سامانه فوق‌تخصصی هوش مصنوعی حقوقی و قضایی', width / 2, 1235);

            ctx.fillStyle = '#9E7823';
            ctx.font = '700 24px Georgia, serif';
            ctx.fillText('OFFICIAL REGISTERED TRADEMARK PRESENTATION SHEET', width / 2, 1300);

            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob((b) => resolve(b), 'image/png')
            );
            if (!blob) throw new Error('Blob generation failed');
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'KheradYar-Official-Trademark-Sheet.png';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch {
            // Fallback to pure emblem download
            const a = document.createElement('a');
            a.href = '/kheradyar-logo.jpg';
            a.download = 'KheradYar-Trademark-Emblem.jpg';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } finally {
            setIsGeneratingSheet(false);
        }
    }, [isGeneratingSheet]);

    if (!isOpen || typeof document === 'undefined') return null;

    const resolvedLang =
        lang ||
        (document.documentElement.lang === 'en' ? 'en' : 'fa');
    const isRtl = resolvedLang === 'fa';

    return ReactDOM.createPortal(
        <div
            className="fixed inset-0 z-[1400] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-6 animate-fadeIn"
            dir={isRtl ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={isRtl ? 'نمای بزرگ لوگوی خِرَدیار هوشمند' : 'KheradYar AI Official Logo Preview'}
            onClick={onClose}
        >
            <div
                className="relative flex flex-col items-center gap-4 max-w-[95vw] max-h-[95vh] bg-slate-900/95 border border-amber-400/45 rounded-3xl p-4 sm:p-6 shadow-2xl shadow-black/80"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Top Header */}
                <div className="w-full flex items-center justify-between gap-4 border-b border-slate-800 pb-3">
                    <div className="flex flex-col text-right rtl:text-right ltr:text-left min-w-0">
                        <h3 className="text-base sm:text-xl font-black font-lalezar text-amber-300 truncate">
                            {isRtl ? 'نشان رسمی ثبتی خِرَدیار هوشمند' : 'Official KheradYar AI Trademark Emblem'}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                            {isRtl
                                ? 'KheradYar AI — نشان ترکیبی سپر عدالت، کلید خرد، شبکه هوشمند و مُهر KY'
                                : 'KheradYar AI — Shield of Justice, Key of Wisdom, Neural Network & KY Crown Seal'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="hidden sm:flex items-center rounded-xl bg-slate-800/90 p-1 border border-slate-700 text-[11px] font-bold">
                            <button
                                type="button"
                                onClick={() => setPreviewBackdrop('ivory')}
                                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                    previewBackdrop === 'ivory'
                                        ? 'bg-[#FAF8F3] text-slate-900 shadow-xs'
                                        : 'text-slate-300 hover:text-white'
                                }`}
                            >
                                {isRtl ? 'زمینه عاجی' : 'Ivory'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setPreviewBackdrop('navy')}
                                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                    previewBackdrop === 'navy'
                                        ? 'bg-[#0B1F3A] text-amber-300 border border-amber-400/40 shadow-xs'
                                        : 'text-slate-300 hover:text-white'
                                }`}
                            >
                                {isRtl ? 'زمینه سرمه‌ای' : 'Royal Navy'}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white transition-colors cursor-pointer flex-shrink-0"
                            aria-label={isRtl ? 'بستن' : 'Close'}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* High-Resolution Logo Display */}
                <div
                    className={`overflow-auto max-h-[64vh] flex flex-col items-center justify-center rounded-2xl p-3 sm:p-5 border-2 border-amber-400/60 shadow-xl transition-colors ${
                        previewBackdrop === 'navy' ? 'bg-[#0B1F3A]' : 'bg-[#FAF8F3]'
                    }`}
                >
                    <img
                        src="/kheradyar-logo.jpg"
                        alt={isRtl ? 'نشان رسمی ثبتی خِرَدیار هوشمند' : 'KheradYar Official Trademark Emblem'}
                        onClick={() => setIsExtraLarge((prev) => !prev)}
                        className={`rounded-2xl object-contain transition-all duration-300 cursor-zoom-in ${
                            isExtraLarge
                                ? 'w-[min(86vw,680px)] h-[min(86vw,680px)] cursor-zoom-out'
                                : 'w-[min(74vw,400px)] h-[min(74vw,400px)]'
                        }`}
                        title={
                            isRtl
                                ? isExtraLarge
                                    ? 'کلیک جهت بازگشت به اندازه استاندارد'
                                    : 'کلیک جهت بزرگ‌نمایی حداکثری'
                                : isExtraLarge
                                    ? 'Click to fit screen'
                                    : 'Click to zoom in further'
                        }
                    />
                </div>

                {/* Action Bar */}
                <div className="w-full flex flex-wrap items-center justify-center sm:justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsExtraLarge((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6" />
                            </svg>
                            <span>
                                {isExtraLarge
                                    ? (isRtl ? 'اندازه استاندارد' : 'Standard Size')
                                    : (isRtl ? 'بزرگ‌نمایی حداکثری (HD)' : 'Full HD Zoom')}
                            </span>
                        </button>

                        <a
                            href="/kheradyar-logo.jpg"
                            download="KheradYar-Trademark-Emblem.jpg"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-colors cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                            </svg>
                            <span>{isRtl ? 'دانلود نشان خالص (ثبت برند)' : 'Download Emblem (JPG)'}</span>
                        </a>

                        <button
                            type="button"
                            onClick={handleDownloadBrandSheet}
                            disabled={isGeneratingSheet}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors cursor-pointer disabled:opacity-60"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                            </svg>
                            <span>
                                {isGeneratingSheet
                                    ? (isRtl ? 'در حال آماده‌سازی...' : 'Preparing Sheet...')
                                    : (isRtl ? 'دانلود سند لوگو با نام برند (PNG)' : 'Download Brand Sheet (PNG)')}
                            </span>
                        </button>

                        {onOpenAbout && (
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onOpenAbout();
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/35 text-blue-300 border border-blue-500/40 text-xs font-bold transition-colors cursor-pointer"
                            >
                                <span>{isRtl ? 'اطلاعات سامانه و مدیر' : 'About Platform'}</span>
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                        {isRtl ? 'بستن' : 'Close'}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default LogoLightboxModal;
