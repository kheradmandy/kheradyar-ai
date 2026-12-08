import {
    FreeDailyQuotaStatus,
    GuestTrialInfo,
    PaidRenewalPlan,
    ReceiptVerificationOutcome,
    RenewalRequestRecord,
    SubscriptionPlanSpec,
} from '../types';
import {
    SUBSCRIPTION_PLANS,
    DAILY_FREE_TOOL_LIMIT,
    PAYMENT_BANK_NAME_FA,
    PAYMENT_CARD_NUMBER,
    PAYMENT_CARD_DISPLAY,
    PAYMENT_CARD_HOLDER_FA,
    getPaidPlanSpec,
    isPaidRenewalPlan,
    isPaidSubscriptionActive,
    isPaidOnlyTool,
    normalizePaidPlan,
    getPlanDisplayLabelFa,
    getPlanDisplayLabelEn,
    formatTomanFa,
    formatTomanEn,
} from './subscriptionPlans';
import { getCachedFirebaseIdToken } from './firebaseService';

export {
    SUBSCRIPTION_PLANS,
    DAILY_FREE_TOOL_LIMIT,
    PAYMENT_BANK_NAME_FA,
    PAYMENT_CARD_NUMBER,
    PAYMENT_CARD_DISPLAY,
    PAYMENT_CARD_HOLDER_FA,
    getPaidPlanSpec,
    isPaidRenewalPlan,
    isPaidSubscriptionActive,
    isPaidOnlyTool,
    normalizePaidPlan,
    getPlanDisplayLabelFa,
    getPlanDisplayLabelEn,
    formatTomanFa,
    formatTomanEn,
};

export const FREE_DAILY_QUOTA_EVENT = 'kheradyar:free-quota-updated';
export const FREE_DAILY_QUOTA_REACHED_EVENT = 'kheradyar:free-quota-reached';
export const PAID_SUBSCRIPTION_REQUIRED_EVENT = 'kheradyar:paid-subscription-required';

export const RENEWAL_CONTACT_EMAIL = 'saeid.kheradmandy@gmail.com';
export const PUBLIC_SHARED_APP_URL = 'http://localhost:3000';
export function getDefaultPublicAppUrl(): string {
    if (typeof window !== 'undefined' && window.location?.origin) {
        return window.location.origin.replace(/\/+$/, '');
    }
    return PUBLIC_SHARED_APP_URL;
}
export const TRIAL_TOKEN_STORAGE_KEY = 'kheradyar_guest_trial_token';
export const TRIAL_INFO_STORAGE_KEY = 'kheradyar_guest_trial_info';
export const DEVICE_ID_STORAGE_KEY = 'kheradyar_guest_device_id';
const OWNER_ADMIN_SESSION_KEY = 'kheradyar_owner_admin_session_key';
const LEGACY_PURGED_FLAG = 'kheradyar_public_blank_purged_v1';

export function isForcedGuestUrlMode(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        const params = new URLSearchParams(window.location.search);
        const guestFlag = (params.get('guest') || '').trim().toLowerCase();
        if (guestFlag === '1' || guestFlag === 'true' || guestFlag === 'yes') return true;
    } catch {}
    return false;
}

export function getOwnerAdminKey(): string {
    if (typeof window === 'undefined') return '';
    try {
        return (sessionStorage.getItem(OWNER_ADMIN_SESSION_KEY) || '').trim();
    } catch {
        return '';
    }
}

export function setOwnerAdminKey(key: string): void {
    if (typeof window === 'undefined') return;
    try {
        if (key && key.trim()) {
            sessionStorage.setItem(OWNER_ADMIN_SESSION_KEY, key.trim());
        } else {
            sessionStorage.removeItem(OWNER_ADMIN_SESSION_KEY);
        }
    } catch {}
}

export interface OwnerSessionInfo {
    isOwner: boolean;
    mode: 'owner' | 'guest';
    sharedAppUrl: string;
    renewalEmail: string;
    freeDailyLimit: number;
    requiresAdminKeyOnProd: boolean;
}

export function toPersianDigits(input: string | number): string {
    const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return String(input).replace(/\d/g, (d) => persianDigits[Number(d)] ?? d);
}

export function computeLiveRemaining(
    trial: GuestTrialInfo | null | undefined,
    nowMs: number = Date.now()
): {
    isExpired: boolean;
    remainingMs: number;
    remainingDays: number;
    remainingHours: number;
    remainingMinutes: number;
} {
    if (!trial || trial.status === 'suspended' || trial.isExpired) {
        return { isExpired: true, remainingMs: 0, remainingDays: 0, remainingHours: 0, remainingMinutes: 0 };
    }
    const effectiveExpiresAt =
        typeof trial.expiresAt === 'number' && trial.expiresAt > 0
            ? trial.expiresAt
            : nowMs + Math.max(0, trial.remainingMs || 0);
    if (nowMs >= effectiveExpiresAt) {
        return { isExpired: true, remainingMs: 0, remainingDays: 0, remainingHours: 0, remainingMinutes: 0 };
    }
    const remainingMs = Math.max(0, effectiveExpiresAt - nowMs);
    const remainingHours = Math.floor(remainingMs / (60 * 60 * 1000));
    const rawMinutes = Math.floor((remainingMs % (60 * 60 * 1000)) / 60000);
    const remainingMinutes = remainingHours === 0 && rawMinutes === 0 && remainingMs > 0 ? 1 : rawMinutes;
    const remainingDays = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
    return { isExpired: false, remainingMs, remainingDays, remainingHours, remainingMinutes };
}

export function formatRemainingWindow(
    trial: GuestTrialInfo | null | undefined,
    lang: 'fa' | 'en',
    nowMs: number = Date.now()
): string {
    const live = computeLiveRemaining(trial, nowMs);
    if (!trial || live.isExpired || live.remainingMs <= 0) {
        return lang === 'fa' ? 'منقضی شده' : 'Expired';
    }
    if (trial.plan === 'trial_12h' || live.remainingMs < 24 * 60 * 60 * 1000) {
        const hours = live.remainingHours;
        const minutes = Math.max(hours === 0 ? 1 : 0, live.remainingMinutes);
        if (lang === 'fa') {
            const text = hours > 0 ? `${hours} ساعت و ${minutes} دقیقه` : `${minutes} دقیقه`;
            return toPersianDigits(text);
        }
        return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    }
    const days = live.remainingDays;
    return lang === 'fa' ? `${toPersianDigits(days)} روز` : `${days} ${days === 1 ? 'day' : 'days'}`;
}

export function formatSubscriptionBannerLabel(
    trial: GuestTrialInfo | null | undefined,
    lang: 'fa' | 'en',
    nowMs: number = Date.now(),
    compact: boolean = false
): string {
    if (!trial || !isPaidRenewalPlan(trial.plan)) {
        if (compact) {
            return lang === 'fa' ? 'رایگان (۳ / ۲۴س)' : 'Free (3 / 24h)';
        }
        return lang === 'fa' ? 'دسترسی آزاد (۳ استفاده در ۲۴ ساعت)' : 'Free Open Access (3 uses / 24h)';
    }
    const live = computeLiveRemaining(trial, nowMs);
    if (trial.status === 'suspended') {
        if (compact) return lang === 'fa' ? 'مسدود' : 'Suspended';
        return lang === 'fa' ? 'اشتراک متوقف شده' : 'Subscription Suspended';
    }
    if (live.isExpired || live.remainingMs <= 0) {
        if (compact) return lang === 'fa' ? 'منقضی' : 'Expired';
        return lang === 'fa' ? 'اشتراک منقضی شده (نیازمند تمدید)' : 'Subscription Expired (Renewal Required)';
    }

    const planLabelFa = getPlanDisplayLabelFa(trial.plan);
    const planLabelEn = getPlanDisplayLabelEn(trial.plan);
    const queuedFa = trial.queuedMonthsCount ? ` (+${toPersianDigits(trial.queuedMonthsCount)})` : '';
    const queuedEn = trial.queuedMonthsCount ? ` (+${trial.queuedMonthsCount})` : '';

    if (live.remainingMs < 24 * 60 * 60 * 1000) {
        const h = live.remainingHours;
        const m = Math.max(h === 0 ? 1 : 0, live.remainingMinutes);
        if (compact) {
            return lang === 'fa'
                ? `اشتراک: <۱ روز (${toPersianDigits(h)}س)${queuedFa}`
                : `Plan: <1d (${h}h)${queuedEn}`;
        }
        return lang === 'fa'
            ? `${planLabelFa}: ${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه باقیمانده${queuedFa}`
            : `${planLabelEn}: <1 day (${h}h ${m}m) left${queuedEn}`;
    }

    const days = live.remainingDays;
    if (compact) {
        return lang === 'fa'
            ? `اشتراک: ${toPersianDigits(days)} روز${queuedFa}`
            : `Plan: ${days}d${queuedEn}`;
    }
    return lang === 'fa'
        ? `${planLabelFa}: ${toPersianDigits(days)} روز باقیمانده${queuedFa}`
        : `${planLabelEn}: ${days} ${days === 1 ? 'day' : 'days'} left${queuedEn}`;
}

export function getGuestDeviceCategory(): 'desktop' | 'mobile' {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'desktop';
    try {
        const ua = navigator.userAgent || '';
        const uaDataMobile = (navigator as any).userAgentData?.mobile;
        if (typeof uaDataMobile === 'boolean') {
            return uaDataMobile ? 'mobile' : 'desktop';
        }
        if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
            return 'mobile';
        }
        if (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1) {
            return 'mobile';
        }
    } catch {}
    return 'desktop';
}

const AUTH_BACKUP_DB_NAME = 'KheradyarAuthStore';
const AUTH_BACKUP_STORE_NAME = 'session';
const AUTH_BACKUP_KEY = 'active_guest';

interface GuestSessionBackupPayload {
    token: string;
    trial: GuestTrialInfo;
    deviceId: string;
    savedAt: number;
}

async function openAuthBackupDB(version: number | undefined = 1): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || !window.indexedDB) return null;
    return await new Promise<IDBDatabase | null>((resolve) => {
        try {
            const req =
                version !== undefined
                    ? window.indexedDB.open(AUTH_BACKUP_DB_NAME, version)
                    : window.indexedDB.open(AUTH_BACKUP_DB_NAME);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(AUTH_BACKUP_STORE_NAME)) {
                    db.createObjectStore(AUTH_BACKUP_STORE_NAME);
                }
            };
            req.onsuccess = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(AUTH_BACKUP_STORE_NAME)) {
                    const nextVer = db.version + 1;
                    db.close();
                    void openAuthBackupDB(nextVer).then(resolve);
                    return;
                }
                resolve(db);
            };
            req.onerror = () => {
                if (version !== undefined && req.error?.name === 'VersionError') {
                    void openAuthBackupDB(undefined).then(resolve);
                    return;
                }
                resolve(null);
            };
        } catch {
            resolve(null);
        }
    });
}

async function writeSessionBackupToIDB(payload: GuestSessionBackupPayload): Promise<void> {
    const db = await openAuthBackupDB();
    if (!db) return;
    await new Promise<void>((resolve) => {
        try {
            const tx = db.transaction(AUTH_BACKUP_STORE_NAME, 'readwrite');
            tx.objectStore(AUTH_BACKUP_STORE_NAME).put(payload, AUTH_BACKUP_KEY);
            tx.oncomplete = () => {
                db.close();
                resolve();
            };
            tx.onerror = () => {
                db.close();
                resolve();
            };
        } catch {
            db.close();
            resolve();
        }
    });
}

async function readSessionBackupFromIDB(): Promise<GuestSessionBackupPayload | null> {
    const db = await openAuthBackupDB();
    if (!db) return null;
    return await new Promise<GuestSessionBackupPayload | null>((resolve) => {
        try {
            const tx = db.transaction(AUTH_BACKUP_STORE_NAME, 'readonly');
            const req = tx.objectStore(AUTH_BACKUP_STORE_NAME).get(AUTH_BACKUP_KEY);
            req.onsuccess = () => {
                const res = req.result as GuestSessionBackupPayload | undefined;
                db.close();
                resolve(res && res.trial?.email ? res : null);
            };
            req.onerror = () => {
                db.close();
                resolve(null);
            };
        } catch {
            db.close();
            resolve(null);
        }
    });
}

async function clearSessionBackupFromIDB(): Promise<void> {
    const db = await openAuthBackupDB();
    if (!db) return;
    await new Promise<void>((resolve) => {
        try {
            const tx = db.transaction(AUTH_BACKUP_STORE_NAME, 'readwrite');
            tx.objectStore(AUTH_BACKUP_STORE_NAME).delete(AUTH_BACKUP_KEY);
            tx.oncomplete = () => {
                db.close();
                resolve();
            };
            tx.onerror = () => {
                db.close();
                resolve();
            };
        } catch {
            db.close();
            resolve();
        }
    });
}

export function getGuestDeviceId(): string {
    if (typeof window === 'undefined') return 'server';
    let existing = '';
    try {
        existing = (localStorage.getItem(DEVICE_ID_STORAGE_KEY) || '').trim();
    } catch {}
    if (existing.length >= 8) {
        return existing;
    }

    const category = getGuestDeviceCategory();
    const expectedPrefix = category === 'mobile' ? 'MOB' : 'DSK';
    const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
            : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    existing = `KY-${expectedPrefix}-${rand}`;
    try {
        localStorage.setItem(DEVICE_ID_STORAGE_KEY, existing);
    } catch {}
    return existing;
}

export function getGuestTrialToken(): string {
    if (typeof window === 'undefined') return '';
    try {
        return (localStorage.getItem(TRIAL_TOKEN_STORAGE_KEY) || '').trim();
    } catch {
        return '';
    }
}

export function getCachedGuestTrialInfo(): GuestTrialInfo | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(TRIAL_INFO_STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw) as GuestTrialInfo;
    } catch {
        return null;
    }
}

export function saveGuestSession(token: string, trial: GuestTrialInfo): void {
    if (typeof window === 'undefined') return;
    const deviceId = getGuestDeviceId();
    try {
        localStorage.setItem(TRIAL_TOKEN_STORAGE_KEY, token);
        localStorage.setItem(TRIAL_INFO_STORAGE_KEY, JSON.stringify(trial));
        localStorage.setItem('kheradyar_active_guest_id', trial.guestId);
    } catch {}
    void writeSessionBackupToIDB({
        token,
        trial,
        deviceId,
        savedAt: Date.now(),
    });
    window.dispatchEvent(new CustomEvent('kheradyar:trial-updated', { detail: trial }));
}

export function setActiveGuestScope(guestId: string | null | undefined): void {
    if (typeof window === 'undefined') return;
    try {
        if (guestId && guestId.trim()) {
            localStorage.setItem('kheradyar_active_guest_id', guestId.trim());
        } else {
            localStorage.removeItem('kheradyar_active_guest_id');
        }
    } catch {}
}

export function clearGuestSession(): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.removeItem(TRIAL_TOKEN_STORAGE_KEY);
        localStorage.removeItem(TRIAL_INFO_STORAGE_KEY);
        localStorage.removeItem('kheradyar_active_guest_id');
    } catch {}
    void clearSessionBackupFromIDB();
}

/**
 * Ensures the public release starts cleanly blank without any pre-existing developer/test
 * chats or files left under legacy 'default_user'. Never touches registered guest_* libraries!
 */
export async function purgeLegacyBlankSlateIfNeeded(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
        if (localStorage.getItem(LEGACY_PURGED_FLAG) === '1') return;

        // Clean legacy local keys
        localStorage.removeItem('kheradyar_app_edition_mode');
        localStorage.removeItem('kheradyar_device_license_v1');

        // Clean only 'default_user' records from IndexedDB so public link starts 100% blank
        if (window.indexedDB) {
            await new Promise<void>((resolve) => {
                const req = window.indexedDB.open('KheradyarDB_User');
                req.onerror = () => resolve();
                req.onsuccess = () => {
                    const db = req.result;
                    const stores: string[] = [];
                    if (db.objectStoreNames.contains('userChatStates')) stores.push('userChatStates');
                    if (db.objectStoreNames.contains('cases')) stores.push('cases');
                    if (db.objectStoreNames.contains('files')) stores.push('files');
                    if (stores.length === 0) {
                        db.close();
                        resolve();
                        return;
                    }
                    try {
                        const tx = db.transaction(stores, 'readwrite');
                        if (stores.includes('userChatStates')) {
                            tx.objectStore('userChatStates').delete('default_user');
                        }
                        if (stores.includes('cases')) {
                            const casesStore = tx.objectStore('cases');
                            const idx = casesStore.index('by_userId');
                            const cursorReq = idx.openCursor(IDBKeyRange.only('default_user'));
                            cursorReq.onsuccess = () => {
                                const cursor = cursorReq.result;
                                if (cursor) {
                                    casesStore.delete(cursor.primaryKey);
                                    cursor.continue();
                                }
                            };
                        }
                        if (stores.includes('files')) {
                            const filesStore = tx.objectStore('files');
                            const idx = filesStore.index('by_userId');
                            const cursorReq = idx.openCursor(IDBKeyRange.only('default_user'));
                            cursorReq.onsuccess = () => {
                                const cursor = cursorReq.result;
                                if (cursor) {
                                    filesStore.delete(cursor.primaryKey);
                                    cursor.continue();
                                }
                            };
                        }
                        tx.oncomplete = () => {
                            db.close();
                            resolve();
                        };
                        tx.onerror = () => {
                            db.close();
                            resolve();
                        };
                    } catch {
                        db.close();
                        resolve();
                    }
                };
            });
        }

        localStorage.setItem(LEGACY_PURGED_FLAG, '1');
    } catch {
        // Ignore non-fatal cleanup errors
    }
}

export function getGuestRequestHeaders(options?: {
    includeGeminiKey?: boolean;
    toolKey?: string;
    isHelperCall?: boolean;
}): Record<string, string> {
    const headers: Record<string, string> = {};
    const token = getGuestTrialToken();
    const deviceId = getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    if (token) headers['X-KheradYar-Trial-Token'] = token;
    if (deviceId) headers['X-KheradYar-Device-Id'] = deviceId;
    if (deviceType) headers['X-KheradYar-Device-Type'] = deviceType;
    if (options?.toolKey) headers['X-KheradYar-Tool-Key'] = options.toolKey;
    if (options?.isHelperCall) headers['X-KheradYar-Helper-Call'] = '1';

    if (isForcedGuestUrlMode()) {
        headers['X-KheradYar-Guest-Mode'] = '1';
    } else {
        const ownerKey = getOwnerAdminKey();
        if (ownerKey) {
            headers['x-owner-admin-key'] = ownerKey;
        }
        const fbIdToken = getCachedFirebaseIdToken();
        if (fbIdToken) {
            headers['x-firebase-id-token'] = fbIdToken;
        }
    }

    return headers;
}

export function updateFreeQuotaFromHeaders(headers?: Headers | null): void {
    if (typeof window === 'undefined' || !headers) return;
    const usedRaw = headers.get('X-KheradYar-Free-Quota-Used');
    const remRaw = headers.get('X-KheradYar-Free-Quota-Remaining');
    const limRaw = headers.get('X-KheradYar-Free-Quota-Limit');
    if (usedRaw === null && remRaw === null) return;
    const limit = Number(limRaw || DAILY_FREE_TOOL_LIMIT) || DAILY_FREE_TOOL_LIMIT;
    const used = Math.max(0, Number(usedRaw || 0));
    const remaining = Math.max(0, Number(remRaw ?? limit - used));
    window.dispatchEvent(
        new CustomEvent(FREE_DAILY_QUOTA_EVENT, {
            detail: {
                limit,
                used,
                remaining,
                resetAt: null,
                hasPaidSubscription: false,
                isOwner: false,
            } satisfies FreeDailyQuotaStatus,
        })
    );
}

export async function fetchFreeDailyQuota(): Promise<FreeDailyQuotaStatus> {
    const headers = getGuestRequestHeaders();
    try {
        const res = await fetch('/api/usage/free-quota', {
            method: 'GET',
            headers: { Accept: 'application/json', ...headers },
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.quota) {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent(FREE_DAILY_QUOTA_EVENT, { detail: data.quota }));
            }
            return data.quota as FreeDailyQuotaStatus;
        }
    } catch {}
    return {
        limit: DAILY_FREE_TOOL_LIMIT,
        used: 0,
        remaining: DAILY_FREE_TOOL_LIMIT,
        resetAt: null,
        hasPaidSubscription: false,
        isOwner: false,
    };
}

export function handleApiErrorSignal(status: number, errorObj: any): void {
    if (typeof window === 'undefined') return;
    const code = errorObj?.error?.code || errorObj?.code;
    const msg = errorObj?.error?.message || errorObj?.message;
    if (status === 403 && code === 'PAID_SUBSCRIPTION_REQUIRED') {
        window.dispatchEvent(
            new CustomEvent(PAID_SUBSCRIPTION_REQUIRED_EVENT, {
                detail: { toolKey: errorObj?.error?.toolKey || errorObj?.toolKey, message: msg },
            })
        );
    } else if (status === 429 && code === 'FREE_DAILY_QUOTA_REACHED') {
        const quota = errorObj?.error?.quota || errorObj?.quota || null;
        if (quota) {
            window.dispatchEvent(new CustomEvent(FREE_DAILY_QUOTA_EVENT, { detail: quota }));
        }
        window.dispatchEvent(
            new CustomEvent(FREE_DAILY_QUOTA_REACHED_EVENT, {
                detail: { quota, message: msg },
            })
        );
    } else if (status === 403 && code === 'DEVICE_LIMIT_REACHED') {
        window.dispatchEvent(
            new CustomEvent('kheradyar:device-limit-reached', {
                detail: { message: msg },
            })
        );
    } else if (status === 403 && code === 'TRIAL_EXPIRED') {
        const updatedTrial = errorObj?.error?.trial || errorObj?.trial;
        if (updatedTrial) {
            try {
                localStorage.setItem(TRIAL_INFO_STORAGE_KEY, JSON.stringify(updatedTrial));
            } catch {}
            window.dispatchEvent(new CustomEvent('kheradyar:trial-updated', { detail: updatedTrial }));
        }
        window.dispatchEvent(new CustomEvent('kheradyar:trial-expired', { detail: updatedTrial || null }));
    } else if (status === 401 && code === 'TRIAL_REQUIRED') {
        window.dispatchEvent(new CustomEvent('kheradyar:trial-required'));
    } else if (code === 'SERVER_GEMINI_CONFIG_REQUIRED' || code === 'PERSONAL_API_KEY_REQUIRED') {
        window.dispatchEvent(
            new CustomEvent('kheradyar:api-key-required', {
                detail: { provider: errorObj?.error?.provider || 'gemini', message: msg },
            })
        );
    }
}

export async function resumeCachedSession(cached: GuestTrialInfo, explicitDeviceId?: string): Promise<{
    token: string;
    trial: GuestTrialInfo;
    isExisting: boolean;
} | null> {
    if (!cached?.email || String(cached.email).endsWith('@device.kheradyar.local')) {
        return null;
    }
    const deviceId = explicitDeviceId || getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    try {
        const res = await fetch('/api/trial/resume-session', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-KheradYar-Device-Id': deviceId,
                'X-KheradYar-Device-Type': deviceType,
            },
            body: JSON.stringify({
                email: cached.email,
                fullName: cached.fullName,
                ownerUid: cached.ownerUid,
                cachedRegisteredAt: cached.registeredAt,
                cachedExpiresAt: cached.expiresAt,
                deviceId,
                deviceType,
            }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.token && data?.trial) {
            saveGuestSession(data.token, data.trial);
            return data;
        }
        if (res.status === 403 && (data?.error?.code === 'DEVICE_LIMIT_REACHED' || data?.error?.code === 'TRIAL_CONSUMED')) {
            const err: any = new Error(data?.error?.message || 'دستگاه مجاز به ادامه این دوره نیست.');
            err.code = data?.error?.code;
            err.status = res.status;
            throw err;
        }
    } catch (e: any) {
        if (e?.code === 'DEVICE_LIMIT_REACHED' || e?.code === 'TRIAL_CONSUMED') {
            throw e;
        }
    }
    return null;
}

export async function fetchTrialStatus(): Promise<{
    authenticated: boolean;
    active: boolean;
    hasPaidSubscription?: boolean;
    isOwner?: boolean;
    freeQuota?: FreeDailyQuotaStatus;
    code: string;
    errorMessage?: string;
    isNewAutoTest?: boolean;
    token?: string;
    trial: GuestTrialInfo | null;
    renewalRequests?: RenewalRequestRecord[];
    renewalEmail: string;
}> {
    let token = getGuestTrialToken();
    let cached = getCachedGuestTrialInfo();
    let deviceId = getGuestDeviceId();

    // Hydrate from IndexedDB backup if localStorage was cleared or opened in standalone PWA context
    if ((!token || !cached) && typeof window !== 'undefined') {
        const idbBackup = await readSessionBackupFromIDB();
        if (idbBackup) {
            if (!token && idbBackup.token) {
                token = idbBackup.token;
                try {
                    localStorage.setItem(TRIAL_TOKEN_STORAGE_KEY, token);
                } catch {}
            }
            if (!cached && idbBackup.trial) {
                cached = idbBackup.trial;
                try {
                    localStorage.setItem(TRIAL_INFO_STORAGE_KEY, JSON.stringify(cached));
                    localStorage.setItem('kheradyar_active_guest_id', cached.guestId);
                } catch {}
            }
            if (idbBackup.deviceId && idbBackup.deviceId.length >= 8) {
                try {
                    if (!localStorage.getItem(DEVICE_ID_STORAGE_KEY)) {
                        localStorage.setItem(DEVICE_ID_STORAGE_KEY, idbBackup.deviceId);
                        deviceId = idbBackup.deviceId;
                    }
                } catch {}
            }
        }
    }

    const deviceType = getGuestDeviceCategory();
    const headers: Record<string, string> = {
        ...getGuestRequestHeaders(),
        'X-KheradYar-Device-Id': deviceId,
        'X-KheradYar-Device-Type': deviceType,
    };
    if (token) headers['X-KheradYar-Trial-Token'] = token;

    const isOfflineBrowser = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (isOfflineBrowser && cached && !String(cached.email || '').endsWith('@device.kheradyar.local')) {
        const live = computeLiveRemaining(cached);
        const liveTrial: GuestTrialInfo = {
            ...cached,
            isExpired: live.isExpired,
            remainingMs: live.remainingMs,
            remainingDays: live.remainingDays,
            remainingHours: live.remainingHours,
            remainingMinutes: live.remainingMinutes,
        };
        return {
            authenticated: true,
            active: !live.isExpired,
            code: live.isExpired ? 'TRIAL_EXPIRED' : 'ACTIVE',
            trial: liveTrial,
            renewalEmail: RENEWAL_CONTACT_EMAIL,
        };
    }

    let data: any;
    try {
        const res = await fetch(
            `/api/trial/status?deviceId=${encodeURIComponent(deviceId)}&deviceType=${encodeURIComponent(deviceType)}`,
            {
                method: 'GET',
                headers,
            }
        );
        if (res.status >= 500) {
            throw new Error(`HTTP_${res.status}`);
        }
        data = await res.json();
    } catch {
        // Offline / transient network blip: fall back safely to cached trial without forcing re-registration
        if (cached && !String(cached.email || '').endsWith('@device.kheradyar.local')) {
            const live = computeLiveRemaining(cached);
            const liveTrial: GuestTrialInfo = {
                ...cached,
                isExpired: live.isExpired,
                remainingMs: live.remainingMs,
                remainingDays: live.remainingDays,
                remainingHours: live.remainingHours,
                remainingMinutes: live.remainingMinutes,
            };
            return {
                authenticated: true,
                active: !live.isExpired,
                code: live.isExpired ? 'TRIAL_EXPIRED' : 'ACTIVE',
                trial: liveTrial,
                renewalEmail: RENEWAL_CONTACT_EMAIL,
            };
        }
        throw new Error('Failed to check trial status.');
    }

    if (data?.trial && !String(data.trial.email || '').endsWith('@device.kheradyar.local') && typeof window !== 'undefined') {
        if (typeof data.token === 'string' && data.token.trim()) {
            saveGuestSession(data.token.trim(), data.trial);
        } else {
            try {
                localStorage.setItem(TRIAL_INFO_STORAGE_KEY, JSON.stringify(data.trial));
                localStorage.setItem('kheradyar_active_guest_id', data.trial.guestId);
            } catch {}
            void writeSessionBackupToIDB({
                token: token || '',
                trial: data.trial,
                deviceId,
                savedAt: Date.now(),
            });
        }
        return data;
    }

    if (typeof window !== 'undefined') {
        // Automatic seamless recovery if server container restarted/secrets changed while browser/PWA remembers user's real email
        if (
            data?.code === 'TRIAL_REQUIRED' &&
            cached?.email &&
            !cached.email.endsWith('@device.kheradyar.local')
        ) {
            try {
                const resumed = await resumeCachedSession(cached, deviceId);
                if (resumed?.trial) {
                    const live = computeLiveRemaining(resumed.trial);
                    return {
                        authenticated: true,
                        active: !live.isExpired && resumed.trial.status !== 'suspended',
                        code: resumed.trial.isExpired ? 'TRIAL_EXPIRED' : 'ACTIVE',
                        token: resumed.token,
                        trial: resumed.trial,
                        renewalRequests: data.renewalRequests || [],
                        renewalEmail: data.renewalEmail || RENEWAL_CONTACT_EMAIL,
                    };
                }
            } catch (resumeErr: any) {
                if (resumeErr?.code === 'DEVICE_LIMIT_REACHED' || resumeErr?.code === 'TRIAL_CONSUMED') {
                    clearGuestSession();
                    return {
                        authenticated: false,
                        active: false,
                        code: resumeErr.code,
                        errorMessage: resumeErr.message,
                        trial: null,
                        renewalEmail: data.renewalEmail || RENEWAL_CONTACT_EMAIL,
                    };
                }
            }
        }

        if (!data?.trial && (cached?.email?.endsWith('@device.kheradyar.local') || data?.code === 'DEVICE_LIMIT_REACHED')) {
            clearGuestSession();
        }
    }
    return data;
}

export async function registerGuestTrial(
    email: string,
    fullName?: string,
    ownerUid?: string
): Promise<{ token: string; trial: GuestTrialInfo; isExisting: boolean }> {
    const deviceId = getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    const res = await fetch('/api/trial/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-KheradYar-Device-Id': deviceId,
            'X-KheradYar-Device-Type': deviceType,
        },
        body: JSON.stringify({ email, fullName, ownerUid, deviceId, deviceType }),
    });
    const data = await res.json();
    if (!res.ok) {
        const err: any = new Error(data?.error?.message || 'ثبت ایمیل مهمان ناموفق بود.');
        err.code = data?.error?.code;
        err.status = res.status;
        if (data?.error?.trial) err.trial = data.error.trial;
        throw err;
    }
    saveGuestSession(data.token, data.trial);
    return data;
}

export async function syncGoogleSessionWithServer(params: {
    idToken: string;
    fullName?: string;
}): Promise<{ token: string; trial: GuestTrialInfo; isExisting: boolean }> {
    const deviceId = getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    const res = await fetch('/api/trial/sync-google-session', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-KheradYar-Device-Id': deviceId,
            'X-KheradYar-Device-Type': deviceType,
        },
        body: JSON.stringify({
            idToken: params.idToken,
            fullName: params.fullName,
            deviceId,
            deviceType,
        }),
    });
    const data = await res.json();
    if (!res.ok) {
        const err: any = new Error(data?.error?.message || 'همگام‌سازی نشست گوگل با سرور ناموفق بود.');
        err.code = data?.error?.code;
        err.status = res.status;
        if (data?.error?.trial) err.trial = data.error.trial;
        throw err;
    }
    saveGuestSession(data.token, data.trial);
    return data;
}

export async function submitGuestRenewalRequest(params: {
    requestId?: string;
    email: string;
    fullName?: string;
    ownerUid?: string;
    plan: PaidRenewalPlan;
    receiptRef?: string;
    receiptFileName: string;
    receiptMimeType: string;
    receiptDataUrl: string;
    note?: string;
}): Promise<{
    ok: boolean;
    autoActivated: boolean;
    token?: string;
    trial?: GuestTrialInfo;
    request: RenewalRequestRecord;
    verification?: ReceiptVerificationOutcome;
    dispatchedVia: 'resend' | 'webhook' | 'client_mailto_fallback';
}> {
    const deviceId = getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    const guestHeaders = getGuestRequestHeaders({ includeGeminiKey: true });
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...guestHeaders,
        'X-KheradYar-Device-Id': deviceId,
        'X-KheradYar-Device-Type': deviceType,
    };

    const res = await fetch('/api/trial/submit-renewal-request', {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...params, deviceId, deviceType }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data?.error?.message || 'ارسال درخواست تمدید و فیش پرداختی ناموفق بود.');
    }
    return data;
}

export async function fetchMyRenewalRequests(email?: string): Promise<{
    renewalRequests: RenewalRequestRecord[];
    trial: GuestTrialInfo | null;
}> {
    const token = getGuestTrialToken();
    const deviceId = getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    const qs = new URLSearchParams({ deviceId, deviceType });
    if (email) qs.set('email', email);
    const headers: Record<string, string> = {
        'X-KheradYar-Device-Id': deviceId,
        'X-KheradYar-Device-Type': deviceType,
    };
    if (token) headers['X-KheradYar-Trial-Token'] = token;
    const res = await fetch(`/api/trial/my-renewal-requests?${qs.toString()}`, {
        method: 'GET',
        headers,
    });
    if (!res.ok) return { renewalRequests: [], trial: null };
    return res.json();
}

export interface OnlinePaymentGatewayConfig {
    ok: boolean;
    onlineGatewayConfigured: boolean;
    gatewayProvider: 'zarinpal';
    sandbox: boolean;
    plans?: SubscriptionPlanSpec[];
    plan: {
        id: PaidRenewalPlan;
        labelFa: string;
        labelEn: string;
        durationDays: number;
        amountToman: number;
        amountTomanFormattedFa: string;
    };
    cardBankName: string;
    cardNumberDisplay: string;
    cardHolder: string;
    renewalEmail: string;
}

export async function fetchPaymentGatewayConfig(): Promise<OnlinePaymentGatewayConfig | null> {
    try {
        const res = await fetch('/api/payment/config', { method: 'GET', headers: { Accept: 'application/json' } });
        if (!res.ok) return null;
        return (await res.json()) as OnlinePaymentGatewayConfig;
    } catch {
        return null;
    }
}

export async function initiateOnlinePayment(params: {
    email: string;
    fullName?: string;
    plan?: PaidRenewalPlan;
}): Promise<{
    ok: true;
    authority: string;
    gatewayUrl: string;
    amountToman: number;
    plan: PaidRenewalPlan;
}> {
    const deviceId = getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    const res = await fetch('/api/payment/initiate', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-KheradYar-Device-Id': deviceId,
            'X-KheradYar-Device-Type': deviceType,
        },
        body: JSON.stringify({
            email: params.email,
            fullName: params.fullName,
            plan: params.plan || 'monthly_1m',
            deviceId,
            deviceType,
        }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.gatewayUrl) {
        const err: any = new Error(
            data?.error?.message || 'برقراری اتصال به درگاه پرداخت آنلاین میسر نشد.'
        );
        err.code = data?.error?.code;
        throw err;
    }
    return data;
}

export async function fetchOnlinePaymentStatus(authority: string): Promise<{
    ok: boolean;
    status: 'pending' | 'verified' | 'failed';
    plan: PaidRenewalPlan;
    amountToman: number;
    refId: string | null;
    cardPan: string | null;
    emailMasked: string;
    errorMessage: string | null;
    token?: string;
    trial?: GuestTrialInfo;
} | null> {
    try {
        const deviceId = getGuestDeviceId();
        const qs = new URLSearchParams({ authority, deviceId });
        const res = await fetch(`/api/payment/status?${qs.toString()}`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'X-KheradYar-Device-Id': deviceId,
            },
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data?.token && data?.trial) {
            saveGuestSession(data.token, data.trial);
        }
        return data;
    } catch {
        return null;
    }
}

export async function requestRenewalNoticeEmail(): Promise<GuestTrialInfo | null> {
    const token = getGuestTrialToken();
    const deviceId = getGuestDeviceId();
    const deviceType = getGuestDeviceCategory();
    if (!token) return null;
    const res = await fetch('/api/trial/request-renewal-notice', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-KheradYar-Trial-Token': token,
            'X-KheradYar-Device-Id': deviceId,
            'X-KheradYar-Device-Type': deviceType,
        },
        body: JSON.stringify({ deviceId, deviceType }),
    });
    const data = await res.json();
    if (res.ok && data?.trial) {
        try {
            localStorage.setItem(TRIAL_INFO_STORAGE_KEY, JSON.stringify(data.trial));
        } catch {}
        return data.trial as GuestTrialInfo;
    }
    return null;
}

export function buildReceiptMailtoHref(params: {
    guestEmail: string;
    plan: PaidRenewalPlan | 'monthly' | 'annual';
    receiptRef?: string;
    receiptFileName?: string;
    note?: string;
    registeredAt?: number;
    expiresAt?: number;
}): string {
    const spec = getPaidPlanSpec(params.plan);
    const subject = encodeURIComponent(
        `درخواست تمدید ${spec.labelFa} (${spec.amountTomanFormattedFa}) خردیار هوشمند - ${params.guestEmail}`
    );
    const body = encodeURIComponent(
        [
            `سلام و احترام خدمت مدیریت سامانه خِرَدیار هوشمند (${RENEWAL_CONTACT_EMAIL})،`,
            ``,
            `درخواست تمدید اشتراک و ارسال فیش پرداختی جهت تأیید و فعال‌سازی آنی:`,
            `- ایمیل ثبت‌شده مهمان: ${params.guestEmail}`,
            `- طرح انتخابی: ${spec.labelFa} (${spec.labelEn})`,
            `- مبلغ تعرفه: ${spec.amountTomanFormattedFa}`,
            `- شماره کارت واریزی: ${PAYMENT_CARD_DISPLAY} (${PAYMENT_BANK_NAME_FA} — به نام ${PAYMENT_CARD_HOLDER_FA})`,
            params.receiptFileName ? `- فایل فیش بارگذاری‌شده در سامانه: ${params.receiptFileName}` : '',
            `- شماره پیگیری / مشخصات رسید پرداخت: ${params.receiptRef?.trim() || '[در فایل فیش بارگذاری‌شده / پیوست ایمیل]'}`,
            params.note?.trim() ? `- توضیحات: ${params.note.trim()}` : '',
            params.registeredAt
                ? `- تاریخ شروع دوره قبلی: ${new Date(params.registeredAt).toLocaleDateString('fa-IR')}`
                : '',
            params.expiresAt
                ? `- تاریخ انقضای دوره قبلی: ${new Date(params.expiresAt).toLocaleDateString('fa-IR')}`
                : '',
            ``,
            `فیش پرداختی در سامانه بارگذاری و ثبت شده است؛ لطفاً با بررسی در پنل مدیریت، وضعیت اشتراک را کنترل فرمایید.`,
        ]
            .filter(Boolean)
            .join('\n')
    );
    return `mailto:${RENEWAL_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}

const OWNER_OFFLINE_CACHE_KEY = 'kheradyar_owner_offline_session_v1';

function getOwnerAuthHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = { ...(extra || {}) };
    if (!isForcedGuestUrlMode()) {
        const ownerKey = getOwnerAdminKey();
        if (ownerKey) headers['x-owner-admin-key'] = ownerKey;
        const fbIdToken = getCachedFirebaseIdToken();
        if (fbIdToken) headers['x-firebase-id-token'] = fbIdToken;
    }
    return headers;
}

export async function fetchOwnerSession(): Promise<OwnerSessionInfo> {
    if (isForcedGuestUrlMode()) {
        return {
            isOwner: false,
            mode: 'guest',
            sharedAppUrl: getDefaultPublicAppUrl(),
            renewalEmail: RENEWAL_CONTACT_EMAIL,
            freeDailyLimit: DAILY_FREE_TOOL_LIMIT,
            requiresAdminKeyOnProd: true,
        };
    }
    const headers = getOwnerAuthHeaders({ Accept: 'application/json' });

    const readOfflineOwnerCache = (): OwnerSessionInfo | null => {
        try {
            const raw = localStorage.getItem(OWNER_OFFLINE_CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw) as OwnerSessionInfo;
            if (parsed && parsed.isOwner) return parsed;
        } catch {}
        return null;
    };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const cachedOwner = readOfflineOwnerCache();
        if (cachedOwner) return cachedOwner;
    }

    try {
        const res = await fetch('/api/owner/session', { method: 'GET', headers });
        if (res.ok) {
            const info = (await res.json()) as OwnerSessionInfo;
            try {
                if (info.isOwner) {
                    localStorage.setItem(OWNER_OFFLINE_CACHE_KEY, JSON.stringify(info));
                } else {
                    localStorage.removeItem(OWNER_OFFLINE_CACHE_KEY);
                }
            } catch {}
            return info;
        }
        if (res.status >= 500) {
            const cachedOwner = readOfflineOwnerCache();
            if (cachedOwner) return cachedOwner;
        }
    } catch {
        const cachedOwner = readOfflineOwnerCache();
        if (cachedOwner) return cachedOwner;
    }
    return {
        isOwner: false,
        mode: 'guest',
        sharedAppUrl: getDefaultPublicAppUrl(),
        renewalEmail: RENEWAL_CONTACT_EMAIL,
        freeDailyLimit: DAILY_FREE_TOOL_LIMIT,
        requiresAdminKeyOnProd: true,
    };
}

export async function verifyOwnerAdminKey(adminKey: string): Promise<{ ok: boolean; message?: string }> {
    const res = await fetch('/api/owner/verify', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ adminKey }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        return { ok: false, message: data?.error?.message || 'کلید مدیر وب‌سایت نامعتبر است.' };
    }
    if (adminKey.trim()) {
        setOwnerAdminKey(adminKey);
    }
    return { ok: true };
}

export async function fetchOwnerGuests(): Promise<{
    guests: GuestTrialInfo[];
    renewalRequests: RenewalRequestRecord[];
    plans?: SubscriptionPlanSpec[];
    freeDailyLimit?: number;
    renewalEmail: string;
    sharedAppUrl: string;
    emailDispatchStatus?: { configured: boolean; provider: 'resend' | 'webhook' | 'none' };
}> {
    const res = await fetch('/api/owner/guests', {
        method: 'GET',
        headers: getOwnerAuthHeaders({ Accept: 'application/json' }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data?.error?.message || 'خطا در دریافت فهرست کاربران.');
    }
    return data;
}

export async function approveOwnerRenewal(params: {
    requestId?: string;
    email?: string;
    fullName?: string;
    plan?: PaidRenewalPlan;
    reviewedByEmail?: string;
}): Promise<{
    ok: boolean;
    trial: GuestTrialInfo;
    request?: RenewalRequestRecord | null;
    approvedRenewalToken: string;
}> {
    const res = await fetch('/api/owner/approve-renewal', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data?.error?.message || 'تأیید و فعال‌سازی تمدید ناموفق بود.');
    }
    return data;
}

export async function rejectOwnerRenewal(requestId: string, reviewedByEmail?: string): Promise<void> {
    const res = await fetch('/api/owner/reject-renewal', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ requestId, reviewedByEmail }),
    });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error?.message || 'رد درخواست تمدید ناموفق بود.');
    }
}

export async function stopOwnerRenewal(params: {
    requestId?: string;
    email?: string;
    reason: string;
    reviewedByEmail?: string;
}): Promise<{
    ok: boolean;
    trial: GuestTrialInfo;
    request?: RenewalRequestRecord;
    dispatchedVia: 'resend' | 'webhook' | 'client_mailto_fallback';
    guestMailtoHref: string;
}> {
    const res = await fetch('/api/owner/stop-renewal', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data?.error?.message || 'توقف تمدید و مسدودسازی اشتراک ناموفق بود.');
    }
    return data;
}

export async function syncCloudTrialsToServer(params: {
    trials: GuestTrialInfo[];
    renewalRequests: RenewalRequestRecord[];
}): Promise<{
    guests: GuestTrialInfo[];
    renewalRequests: RenewalRequestRecord[];
}> {
    const res = await fetch('/api/owner/sync-from-cloud', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data?.error?.message || 'همگام‌سازی ابری ناموفق بود.');
    }
    return data;
}

export async function activateOwnerGuestDirectly(params: {
    action: 'paid_plan';
    plan: PaidRenewalPlan;
    email: string;
    fullName?: string;
}): Promise<{
    ok: boolean;
    action: string;
    plan?: PaidRenewalPlan;
    amountToman?: number;
    trial?: GuestTrialInfo | null;
}> {
    const res = await fetch('/api/owner/create-guest-link', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
            action: params.action,
            plan: params.plan,
            email: params.email,
            fullName: params.fullName,
        }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data?.error?.message || 'خطا در فعال‌سازی مستقیم اشتراک کاربر.');
    }
    return data;
}

export async function updateOwnerGuestProfile(params: {
    email: string;
    fullName: string;
    reviewedByEmail?: string;
}): Promise<GuestTrialInfo> {
    const res = await fetch('/api/owner/update-guest-profile', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.trial) {
        throw new Error(data?.error?.message || 'بروزرسانی نام کاربر ناموفق بود.');
    }
    return data.trial as GuestTrialInfo;
}

export async function resetOwnerGuestDevices(
    email: string,
    reviewedByEmail?: string
): Promise<GuestTrialInfo> {
    const res = await fetch('/api/owner/reset-devices', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ email, reviewedByEmail }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.trial) {
        throw new Error(data?.error?.message || 'آزادسازی دستگاه‌های کاربر ناموفق بود.');
    }
    return data.trial as GuestTrialInfo;
}

export async function deleteOwnerGuest(email: string): Promise<void> {
    const res = await fetch('/api/owner/delete-guest', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ email }),
    });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error?.message || 'حذف رکورد کاربر ناموفق بود.');
    }
}

export async function sendOwnerTestEmail(): Promise<{
    ok: boolean;
    provider: 'resend' | 'webhook' | 'none';
    targetEmail: string;
    detail: string;
    emailDispatchStatus?: { configured: boolean; provider: 'resend' | 'webhook' | 'none' };
}> {
    const res = await fetch('/api/owner/test-email', {
        method: 'POST',
        headers: getOwnerAuthHeaders({ 'Content-Type': 'application/json' }),
    });
    const data = await res.json().catch(() => ({}));
    return {
        ok: Boolean(data?.ok),
        provider: data?.provider || 'none',
        targetEmail: data?.targetEmail || RENEWAL_CONTACT_EMAIL,
        detail: data?.detail || 'خطا در بررسی ارسال ایمیل.',
        emailDispatchStatus: data?.emailDispatchStatus,
    };
}

