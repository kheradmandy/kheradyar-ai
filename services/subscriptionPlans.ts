import type { GuestTrialInfo, PaidRenewalPlan, RenewalPlan, SubscriptionPlanSpec } from '../types.ts';

export const DAILY_FREE_TOOL_LIMIT = 3;
export const DAILY_FREE_WINDOW_MS = 24 * 60 * 60 * 1000;

export const PAID_ONLY_TOOL_KEYS = [
    'enterpriseWorkbench',
    'researchToPublication',
    'researchArchive',
    'offlineCapabilities',
] as const;

export const PAYMENT_BANK_NAME_FA = 'بانک ملی ایران';
export const PAYMENT_CARD_NUMBER = '6037997652340937';
export const PAYMENT_CARD_DISPLAY = '6037-9976-5234-0937';
export const PAYMENT_CARD_HOLDER_FA = 'سعید خردمندی';

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlanSpec[] = [
    {
        id: 'monthly_1m',
        durationDays: 30,
        amountToman: 500000,
        amountTomanFormattedFa: '۵۰۰,۰۰۰ تومان',
        labelFa: 'اشتراک ۱ ماهه (۳۰ روزه)',
        labelEn: '1-Month Subscription (30 Days)',
        badgeFa: 'شروع حرفه‌ای',
        badgeEn: 'Starter Pro',
    },
    {
        id: 'quarterly_3m',
        durationDays: 90,
        amountToman: 1400000,
        amountTomanFormattedFa: '۱,۴۰۰,۰۰۰ تومان',
        labelFa: 'اشتراک ۳ ماهه (۹۰ روزه)',
        labelEn: '3-Month Subscription (90 Days)',
        badgeFa: 'صرفه‌جویی ۱۰۰ هزار تومان',
        badgeEn: 'Save 100k Tomans',
    },
    {
        id: 'semiannual_6m',
        durationDays: 180,
        amountToman: 2600000,
        amountTomanFormattedFa: '۲,۶۰۰,۰۰۰ تومان',
        labelFa: 'اشتراک ۶ ماهه (۱۸۰ روزه)',
        labelEn: '6-Month Subscription (180 Days)',
        badgeFa: 'پیشنهاد ویژه پژوهشگران',
        badgeEn: 'Research Popular',
    },
    {
        id: 'annual_12m',
        durationDays: 365,
        amountToman: 5000000,
        amountTomanFormattedFa: '۵,۰۰۰,۰۰۰ تومان',
        labelFa: 'اشتراک ۱ ساله (۳۶۵ روزه)',
        labelEn: '1-Year Subscription (365 Days)',
        badgeFa: 'بهترین ارزش سالانه',
        badgeEn: 'Best Annual Value',
    },
] as const;

export function isPaidRenewalPlan(plan?: string | null): plan is PaidRenewalPlan {
    return (
        plan === 'monthly_1m' ||
        plan === 'quarterly_3m' ||
        plan === 'semiannual_6m' ||
        plan === 'annual_12m'
    );
}

export function normalizePaidPlan(plan?: string | null): PaidRenewalPlan {
    const clean = (plan || '').trim().toLowerCase();
    if (clean === 'quarterly_3m' || clean === '3m' || clean === 'quarterly') return 'quarterly_3m';
    if (clean === 'semiannual_6m' || clean === '6m' || clean === 'semiannual') return 'semiannual_6m';
    if (clean === 'annual_12m' || clean === '12m' || clean === '1y' || clean === 'annual') return 'annual_12m';
    return 'monthly_1m';
}

export function getPaidPlanSpec(plan?: string | null): SubscriptionPlanSpec {
    const norm = normalizePaidPlan(plan);
    return SUBSCRIPTION_PLANS.find((p) => p.id === norm) || SUBSCRIPTION_PLANS[0];
}

export function normalizeStoredPlan(plan?: string | null): RenewalPlan {
    if (!plan || plan === 'unsubscribed') return 'unsubscribed';
    if (plan === 'trial_12h' || plan === 'trial_30d') return 'trial_12h';
    if (isPaidRenewalPlan(plan)) return plan;
    return 'unsubscribed';
}

export function isPaidSubscriptionActive(
    trial?: Pick<GuestTrialInfo, 'plan' | 'status' | 'isExpired' | 'expiresAt'> | null,
    isOwner: boolean = false
): boolean {
    if (isOwner) return true;
    if (!trial) return false;
    if (!isPaidRenewalPlan(trial.plan)) return false;
    if (trial.status && trial.status !== 'active') return false;
    if (trial.isExpired) return false;
    if (typeof trial.expiresAt === 'number' && trial.expiresAt <= Date.now()) return false;
    return true;
}

export function isPaidOnlyTool(toolKey?: string | null): boolean {
    if (!toolKey) return false;
    return (PAID_ONLY_TOOL_KEYS as readonly string[]).includes(toolKey);
}

export function getPlanDisplayLabelFa(plan?: string | null): string {
    if (!plan || plan === 'unsubscribed' || plan === 'trial_12h' || plan === 'trial_30d') {
        return 'دسترسی آزاد (۳ استفاده در ۲۴ ساعت)';
    }
    return getPaidPlanSpec(plan).labelFa;
}

export function getPlanDisplayLabelEn(plan?: string | null): string {
    if (!plan || plan === 'unsubscribed' || plan === 'trial_12h' || plan === 'trial_30d') {
        return 'Open Access (3 Uses / 24h)';
    }
    return getPaidPlanSpec(plan).labelEn;
}

export function formatTomanFa(amountToman: number): string {
    try {
        return `${new Intl.NumberFormat('fa-IR').format(amountToman)} تومان`;
    } catch {
        return `${amountToman.toLocaleString()} تومان`;
    }
}

export function formatTomanEn(amountToman: number): string {
    try {
        return `${new Intl.NumberFormat('en-US').format(amountToman)} Tomans`;
    } catch {
        return `${amountToman.toLocaleString()} Tomans`;
    }
}


