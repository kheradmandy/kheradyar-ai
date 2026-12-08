import React, { useEffect, useState } from 'react';
import { usePWAInstall } from '../utils/usePWAInstall';
import { getOfflinePromptQueue } from '../services/offlineLegalEngine';
import { Language } from '../types';

interface OfflineIndicatorProps {
    lang: Language;
    userId?: string;
    onOpenOfflineCenter?: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ lang, userId, onOpenOfflineCenter }) => {
    const { isOnline, isManualOffline, toggleOfflineMode } = usePWAInstall();
    const isRtl = lang === 'fa';
    const [queuedCount, setQueuedCount] = useState<number>(() => getOfflinePromptQueue(userId).length);

    useEffect(() => {
        const refreshQueue = () => {
            setQueuedCount(getOfflinePromptQueue(userId).length);
        };
        refreshQueue();
        window.addEventListener('kheradyar_offline_queue_changed', refreshQueue);
        window.addEventListener('storage', refreshQueue);
        return () => {
            window.removeEventListener('kheradyar_offline_queue_changed', refreshQueue);
            window.removeEventListener('storage', refreshQueue);
        };
    }, [userId]);

    if (isOnline && queuedCount === 0) return null;

    if (!isOnline) {
        const canReconnectOneClick = isManualOffline && (typeof navigator === 'undefined' || navigator.onLine !== false);
        return (
            <div
                className="fixed bottom-12 left-4 z-[60] max-w-[calc(100vw-2rem)] flex items-center gap-2 rounded-xl bg-amber-600/95 text-white px-3 py-1.5 text-xs font-semibold shadow-2xl border border-amber-400/50 backdrop-blur-md animate-fadeIn"
                dir={isRtl ? 'rtl' : 'ltr'}
            >
                <button
                    type="button"
                    onClick={onOpenOfflineCenter}
                    className="flex items-center gap-2 hover:text-amber-100 cursor-pointer text-start min-w-0"
                    title={isRtl ? 'مشاهده مرکز آفلاین و بسته دانش محلی' : 'Open Offline Center & Local AI Pack'}
                >
                    <span className="h-2.5 w-2.5 rounded-full bg-white animate-pulse flex-shrink-0" />
                    <span className="truncate">
                        {isRtl
                            ? `${isManualOffline ? 'حالت آفلاین تک‌کلیک فعال' : 'حالت آفلاین (بدون اینترنت)'} — هوش مصنوعی محلی و منابع آماده است${queuedCount > 0 ? ` (${queuedCount} در صف)` : ''}`
                            : `${isManualOffline ? '1-Click Offline Active' : 'Offline Mode Active'} — Local AI Pack & Vault Ready${queuedCount > 0 ? ` (${queuedCount} queued)` : ''}`}
                    </span>
                </button>
                {canReconnectOneClick && (
                    <button
                        type="button"
                        onClick={() => void toggleOfflineMode(false)}
                        className="px-2 py-0.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-amber-200 border border-amber-300/40 text-[10px] font-black flex-shrink-0 cursor-pointer transition-colors"
                        title={isRtl ? 'بازگشت فوری به حالت آنلاین' : 'Switch back Online'}
                    >
                        {isRtl ? 'بازگشت به آنلاین' : 'Go Online'}
                    </button>
                )}
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={onOpenOfflineCenter}
            className="fixed bottom-12 left-4 z-[60] max-w-[calc(100vw-2rem)] flex items-center gap-2.5 rounded-xl bg-emerald-600/95 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-semibold shadow-2xl border border-emerald-400/50 backdrop-blur-md animate-fadeIn cursor-pointer transition-colors text-start"
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <span className="h-2.5 w-2.5 rounded-full bg-white flex-shrink-0" />
            <span className="truncate">
                {isRtl
                    ? `اتصال برقرار شد — ${queuedCount} درخواست در صف آفلاین آماده اجراست`
                    : `Back Online — ${queuedCount} queued offline request(s) ready`}
            </span>
        </button>
    );
};
