import React, { useEffect, useState } from 'react';
import { FreeDailyQuotaStatus, GuestTrialInfo, Language } from '../types';
import {
    computeLiveRemaining,
    formatSubscriptionBannerLabel,
    isPaidSubscriptionActive,
    DAILY_FREE_TOOL_LIMIT,
} from '../services/guestTrialService';
import { usePWAInstall } from '../utils/usePWAInstall';

interface SubscriptionStatusBannerProps {
    lang: Language;
    isMaster?: boolean;
    guestTrial?: GuestTrialInfo | null;
    freeQuota?: FreeDailyQuotaStatus | null;
    onOpenLicenseModal?: () => void;
    onOpenOfflineCenter?: () => void;
    onOpenOwnerManager?: () => void;
}

export const SubscriptionStatusBanner: React.FC<SubscriptionStatusBannerProps> = ({
    lang,
    isMaster = false,
    guestTrial,
    freeQuota,
    onOpenLicenseModal,
    onOpenOfflineCenter,
    onOpenOwnerManager,
}) => {
    const isRtl = lang === 'fa';
    const [liveNow, setLiveNow] = useState<number>(() => Date.now());
    const { isOnline, isManualOffline } = usePWAInstall();

    useEffect(() => {
        if (!guestTrial || isMaster) return;
        setLiveNow(Date.now());
        const timer = setInterval(() => setLiveNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, [guestTrial?.expiresAt, guestTrial?.isExpired, isMaster]);

    const isPaid = isPaidSubscriptionActive(guestTrial, isMaster);
    const live = !isMaster && guestTrial ? computeLiveRemaining(guestTrial, liveNow) : null;
    const isDanger = Boolean(
        guestTrial?.status === 'suspended' ||
            (!isPaid && freeQuota && freeQuota.remaining <= 0)
    );

    const freeRemaining = freeQuota?.remaining ?? DAILY_FREE_TOOL_LIMIT;
    const freeLimit = freeQuota?.limit ?? DAILY_FREE_TOOL_LIMIT;

    return (
        <footer
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full flex-shrink-0 border-t border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-md px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-[11px] z-30"
        >
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
                {isMaster ? (
                    <button
                        type="button"
                        onClick={onOpenOwnerManager}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold transition-colors cursor-pointer"
                    >
                        <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                        <span>{isRtl ? 'حساب مدیر و مالک سامانه (دسترسی آزاد و نامحدود)' : 'Owner Workspace (Unlimited Free Access)'}</span>
                    </button>
                ) : isPaid && guestTrial && !live?.isExpired ? (
                    <button
                        type="button"
                        onClick={onOpenLicenseModal}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300 font-bold transition-colors cursor-pointer"
                        title={guestTrial.email || undefined}
                    >
                        <span className="w-2 h-2 rounded-full flex-shrink-0 bg-emerald-400 animate-pulse" />
                        <span className="truncate max-w-[60vw] sm:max-w-none">
                            {formatSubscriptionBannerLabel(guestTrial, lang, liveNow, false)}
                        </span>
                        {guestTrial.email && (
                            <span className="hidden md:inline text-[10px] opacity-75 font-mono truncate max-w-[180px]" dir="ltr">
                                ({guestTrial.email})
                            </span>
                        )}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onOpenLicenseModal}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border font-bold transition-colors cursor-pointer ${
                            isDanger
                                ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-300'
                                : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/40 text-sky-300'
                        }`}
                    >
                        <span
                            className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                isDanger ? 'bg-rose-400' : 'bg-sky-400 animate-pulse'
                            }`}
                        />
                        <span className="truncate max-w-[65vw] sm:max-w-none tabular-nums">
                            {guestTrial?.status === 'suspended'
                                ? isRtl
                                    ? 'اشتراک متوقف‌شده'
                                    : 'Subscription Suspended'
                                : isRtl
                                ? `سهمیه رایگان: ${freeRemaining.toLocaleString('fa-IR')} از ${freeLimit.toLocaleString('fa-IR')} استفاده باقیمانده (۲۴ ساعت)`
                                : `Free Quota: ${freeRemaining} of ${freeLimit} uses left (24h)`}
                        </span>
                    </button>
                )}

                {!isMaster && onOpenLicenseModal && (
                    <button
                        type="button"
                        onClick={onOpenLicenseModal}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-300 font-black transition-colors cursor-pointer"
                    >
                        <span>{isRtl ? 'خرید اشتراک / تمدید' : 'Buy / Renew Subscription'}</span>
                    </button>
                )}
            </div>

            {onOpenOfflineCenter && (
                <button
                    type="button"
                    onClick={onOpenOfflineCenter}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border font-bold transition-colors cursor-pointer flex-shrink-0 ${
                        !isOnline
                            ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/50 text-amber-300'
                            : 'bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/35 text-sky-300'
                    }`}
                    title={isRtl ? 'امکانات آفلاین و دانلود منابع جمینای' : 'Offline Mode & Gemini AI Pack'}
                >
                    <span className={`w-1.5 h-1.5 rounded-full ${!isOnline ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                    <span>
                        {!isOnline
                            ? isManualOffline
                                ? (isRtl ? 'حالت آفلاین فعال' : 'Offline Active')
                                : (isRtl ? 'بدون اینترنت (آفلاین)' : 'Offline')
                            : (isRtl ? 'بسته آفلاین جمینای' : 'Offline Gemini Pack')}
                    </span>
                </button>
            )}
        </footer>
    );
};
