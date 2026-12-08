import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import type {
    BoundDevicesSummary,
    DeviceCategory,
    ExpiryEmailNotice,
    FreeDailyQuotaStatus,
    GuestTrialInfo,
    PaidRenewalPlan,
    RenewalPlan,
    RenewalRequestRecord,
    UserHistoryEventType,
    UserStatusHistoryEntry,
} from '../types.ts';
import {
    DAILY_FREE_TOOL_LIMIT,
    DAILY_FREE_WINDOW_MS,
    SUBSCRIPTION_PLANS,
    PAYMENT_BANK_NAME_FA,
    PAYMENT_CARD_NUMBER,
    PAYMENT_CARD_DISPLAY,
    PAYMENT_CARD_HOLDER_FA,
    getPaidPlanSpec,
    isPaidRenewalPlan,
    normalizePaidPlan,
    normalizeStoredPlan,
    formatTomanFa,
} from '../services/subscriptionPlans.ts';

export type {
    BoundDevicesSummary,
    DeviceCategory,
    ExpiryEmailNotice,
    FreeDailyQuotaStatus,
    GuestTrialInfo,
    PaidRenewalPlan,
    RenewalPlan,
    RenewalRequestRecord,
    UserHistoryEventType,
    UserStatusHistoryEntry,
};

export {
    DAILY_FREE_TOOL_LIMIT,
    DAILY_FREE_WINDOW_MS,
    SUBSCRIPTION_PLANS,
    PAYMENT_BANK_NAME_FA,
    PAYMENT_CARD_NUMBER,
    PAYMENT_CARD_DISPLAY,
    PAYMENT_CARD_HOLDER_FA,
    getPaidPlanSpec,
    isPaidRenewalPlan,
    normalizePaidPlan,
    normalizeStoredPlan,
};

export const MAX_DESKTOP_DEVICES = 1;
export const MAX_MOBILE_DEVICES = 1;
export const DAILY_FREE_HELPER_LIMIT = 18;

export interface DailyFreeUsageEntry {
    count: number;
    helperCount: number;
    windowStart: number;
    updatedAt: number;
}

export interface GuestTrialRecord {
    guestId: string;
    ownerUid?: string;
    email: string;
    fullName?: string;
    registeredAt: number;
    expiresAt: number;
    plan: RenewalPlan;
    status?: 'active' | 'expired' | 'suspended';
    stopReason?: string;
    amountToman?: number;
    approvedByEmail?: string;
    deviceIds: string[];
    deviceSlots?: Record<string, DeviceCategory>;
    isAutoDeviceTest?: boolean;
    queuedMonthsCount?: number;
    queuedStartsAt?: number;
    expiryEmailSentAt?: number;
    expiryNotice?: ExpiryEmailNotice;
    renewedAt?: number;
    lastRenewalPlan?: PaidRenewalPlan;
    statusHistory?: UserStatusHistoryEntry[];
}

export type PublicGuestTrialView = GuestTrialInfo;

export interface PendingPaymentRecord {
    authority: string;
    email: string;
    fullName?: string;
    plan: PaidRenewalPlan;
    amountToman: number;
    amountRial: number;
    status: 'pending' | 'verified' | 'failed';
    refId?: string;
    cardPan?: string;
    errorMessage?: string;
    deviceId?: string;
    deviceType?: string;
    userAgent?: string;
    createdAt: number;
    updatedAt: number;
}

interface TrialStoreData {
    version: number;
    records: Record<string, GuestTrialRecord>; // keyed by normalized lowercase email
    renewalRequests: Record<string, RenewalRequestRecord>; // keyed by request id
    pendingPayments?: Record<string, PendingPaymentRecord>; // keyed by ZarinPal authority
    dailyFreeUsage?: Record<string, DailyFreeUsageEntry>; // keyed by ip::deviceId
    usedRenewalNonces: string[];
    consumedTrialDeviceIds: string[];
}

function resolveDataDir(): string {
    const primary = path.resolve(process.cwd(), 'data');
    try {
        if (!fs.existsSync(primary)) {
            fs.mkdirSync(primary, { recursive: true, mode: 0o700 });
        }
        fs.accessSync(primary, fs.constants.W_OK);
        return primary;
    } catch {
        const fallback = path.join(os.tmpdir(), 'kheradyar-data');
        if (!fs.existsSync(fallback)) {
            fs.mkdirSync(fallback, { recursive: true, mode: 0o700 });
        }
        return fallback;
    }
}

const DATA_DIR = resolveDataDir();
const TRIAL_DB_PATH = path.join(DATA_DIR, 'guest-trials.json');
const SECRET_FILE_PATH = path.join(DATA_DIR, '.trial-secret');

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const _envRenewalEmail = (process.env.RENEWAL_CONTACT_EMAIL || '').trim();
export const RENEWAL_CONTACT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(_envRenewalEmail)
    ? _envRenewalEmail
    : 'saeid.kheradmandy@gmail.com';

function ensureDataDir(): void {
    try {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
        }
    } catch {}
}

let cachedSecret: string | null = null;
let cachedFallbackProjectSalt: string | null = null;

function readFirebaseProjectSalt(): string {
    if (cachedFallbackProjectSalt !== null) return cachedFallbackProjectSalt;
    try {
        const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
        if (fs.existsSync(cfgPath)) {
            const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
            const combined = [raw.projectId, raw.appId, raw.firestoreDatabaseId]
                .map((x) => String(x || '').trim())
                .filter(Boolean)
                .join(':');
            if (combined) {
                cachedFallbackProjectSalt = combined;
                return combined;
            }
        }
    } catch {}
    cachedFallbackProjectSalt = 'kheradyar-default-salt';
    return cachedFallbackProjectSalt;
}

function deriveDeterministicEnvSecret(rawEnv: string, label: string): string {
    return crypto
        .createHmac('sha256', `KheradYar_${label}_${readFirebaseProjectSalt()}`)
        .update(rawEnv.trim())
        .digest('hex');
}

function getSigningSecret(): string {
    if (process.env.TRIAL_SIGNING_SECRET && process.env.TRIAL_SIGNING_SECRET.trim().length >= 16) {
        return process.env.TRIAL_SIGNING_SECRET.trim();
    }
    if (process.env.ADMIN_RENEWAL_KEY && process.env.ADMIN_RENEWAL_KEY.trim().length >= 6) {
        return deriveDeterministicEnvSecret(process.env.ADMIN_RENEWAL_KEY, 'ADMIN_KEY');
    }
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length >= 10) {
        return deriveDeterministicEnvSecret(process.env.GEMINI_API_KEY, 'GEMINI_KEY');
    }
    if (cachedSecret) return cachedSecret;
    ensureDataDir();
    try {
        if (fs.existsSync(SECRET_FILE_PATH)) {
            const raw = fs.readFileSync(SECRET_FILE_PATH, 'utf8').trim();
            if (raw.length >= 32) {
                cachedSecret = raw;
                return raw;
            }
        }
    } catch {}
    const generated = crypto.randomBytes(32).toString('hex');
    try {
        fs.writeFileSync(SECRET_FILE_PATH, generated, { mode: 0o600 });
    } catch {}
    cachedSecret = generated;
    return generated;
}

function getCandidateSigningSecrets(): string[] {
    const candidates: string[] = [];
    const add = (val: string | undefined) => {
        if (val && val.trim().length >= 16 && !candidates.includes(val.trim())) {
            candidates.push(val.trim());
        }
    };
    add(getSigningSecret());
    if (process.env.TRIAL_SIGNING_SECRET) add(process.env.TRIAL_SIGNING_SECRET);
    if (process.env.ADMIN_RENEWAL_KEY && process.env.ADMIN_RENEWAL_KEY.trim().length >= 6) {
        add(deriveDeterministicEnvSecret(process.env.ADMIN_RENEWAL_KEY, 'ADMIN_KEY'));
    }
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length >= 10) {
        add(deriveDeterministicEnvSecret(process.env.GEMINI_API_KEY, 'GEMINI_KEY'));
    }
    try {
        if (fs.existsSync(SECRET_FILE_PATH)) {
            add(fs.readFileSync(SECRET_FILE_PATH, 'utf8'));
        }
    } catch {}
    add(cachedSecret || undefined);
    return candidates;
}

function loadStore(): TrialStoreData {
    ensureDataDir();
    if (!fs.existsSync(TRIAL_DB_PATH)) {
        return { version: 4, records: {}, renewalRequests: {}, pendingPayments: {}, dailyFreeUsage: {}, usedRenewalNonces: [], consumedTrialDeviceIds: [] };
    }
    try {
        const raw = fs.readFileSync(TRIAL_DB_PATH, 'utf8');
        const parsed = JSON.parse(raw) as Partial<TrialStoreData>;
        const records = parsed.records && typeof parsed.records === 'object' ? parsed.records : {};
        const consumedSet = new Set<string>(
            Array.isArray(parsed.consumedTrialDeviceIds)
                ? parsed.consumedTrialDeviceIds.map((d) => String(d).trim()).filter(Boolean)
                : []
        );
        for (const rec of Object.values(records)) {
            if (Array.isArray(rec?.deviceIds)) {
                for (const dev of rec.deviceIds) {
                    const clean = String(dev || '').trim();
                    if (clean.length >= 8) consumedSet.add(clean);
                }
            }
        }
        return {
            version: 4,
            records,
            renewalRequests:
                parsed.renewalRequests && typeof parsed.renewalRequests === 'object'
                    ? parsed.renewalRequests
                    : {},
            pendingPayments:
                parsed.pendingPayments && typeof parsed.pendingPayments === 'object'
                    ? parsed.pendingPayments
                    : {},
            dailyFreeUsage:
                parsed.dailyFreeUsage && typeof parsed.dailyFreeUsage === 'object'
                    ? parsed.dailyFreeUsage
                    : {},
            usedRenewalNonces: Array.isArray(parsed.usedRenewalNonces) ? parsed.usedRenewalNonces : [],
            consumedTrialDeviceIds: Array.from(consumedSet).slice(-20000),
        };
    } catch {
        return { version: 4, records: {}, renewalRequests: {}, pendingPayments: {}, dailyFreeUsage: {}, usedRenewalNonces: [], consumedTrialDeviceIds: [] };
    }
}

function saveStore(store: TrialStoreData): void {
    ensureDataDir();
    const tmpPath = `${TRIAL_DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, TRIAL_DB_PATH);
}

export function hasActivePaidSubscription(
    record?: GuestTrialRecord | PublicGuestTrialView | null,
    now: number = Date.now()
): boolean {
    if (!record) return false;
    if (!isPaidRenewalPlan(record.plan)) return false;
    if (record.status === 'suspended' || record.status === 'expired') return false;
    if ('isExpired' in record && record.isExpired) return false;
    if (typeof record.expiresAt !== 'number' || record.expiresAt <= now) return false;
    return true;
}

export function resolveFreeQuotaKey(ip: string, deviceId?: string): string {
    const cleanIp = String(ip || 'anon')
        .split(',')[0]
        .trim()
        .replace(/^::ffff:/i, '')
        .slice(0, 64) || 'anon';
    const cleanDev = String(deviceId || '')
        .trim()
        .replace(/[^a-zA-Z0-9_.\-]/g, '')
        .slice(0, 64);
    return `${cleanIp}::${cleanDev || 'web'}`;
}

export function getDailyFreeUsageStatus(params: {
    ip: string;
    deviceId?: string;
    hasPaidSubscription: boolean;
    isOwner: boolean;
}): FreeDailyQuotaStatus {
    if (params.isOwner || params.hasPaidSubscription) {
        return {
            limit: DAILY_FREE_TOOL_LIMIT,
            used: 0,
            remaining: DAILY_FREE_TOOL_LIMIT,
            resetAt: null,
            hasPaidSubscription: true,
            isOwner: params.isOwner,
        };
    }
    const store = loadStore();
    const key = resolveFreeQuotaKey(params.ip, params.deviceId);
    const now = Date.now();
    const entry = store.dailyFreeUsage?.[key];
    if (!entry || now - entry.windowStart >= DAILY_FREE_WINDOW_MS) {
        return {
            limit: DAILY_FREE_TOOL_LIMIT,
            used: 0,
            remaining: DAILY_FREE_TOOL_LIMIT,
            resetAt: null,
            hasPaidSubscription: false,
            isOwner: false,
        };
    }
    const used = Math.min(DAILY_FREE_TOOL_LIMIT, Math.max(0, Number(entry.count) || 0));
    return {
        limit: DAILY_FREE_TOOL_LIMIT,
        used,
        remaining: Math.max(0, DAILY_FREE_TOOL_LIMIT - used),
        resetAt: entry.windowStart + DAILY_FREE_WINDOW_MS,
        hasPaidSubscription: false,
        isOwner: false,
    };
}

export function consumeDailyFreeUsage(params: {
    ip: string;
    deviceId?: string;
    isHelperCall?: boolean;
}): {
    allowed: boolean;
    status: FreeDailyQuotaStatus;
} {
    const store = loadStore();
    if (!store.dailyFreeUsage) store.dailyFreeUsage = {};
    const now = Date.now();

    const keys = Object.keys(store.dailyFreeUsage);
    if (keys.length > 8000) {
        for (const k of keys) {
            const item = store.dailyFreeUsage[k];
            if (!item || now - item.windowStart >= DAILY_FREE_WINDOW_MS) {
                delete store.dailyFreeUsage[k];
            }
        }
    }

    const key = resolveFreeQuotaKey(params.ip, params.deviceId);
    let entry = store.dailyFreeUsage[key];
    if (!entry || now - entry.windowStart >= DAILY_FREE_WINDOW_MS) {
        entry = {
            count: 0,
            helperCount: 0,
            windowStart: now,
            updatedAt: now,
        };
    }

    if (params.isHelperCall) {
        if ((entry.helperCount || 0) >= DAILY_FREE_HELPER_LIMIT) {
            const used = Math.min(DAILY_FREE_TOOL_LIMIT, Math.max(0, entry.count));
            return {
                allowed: false,
                status: {
                    limit: DAILY_FREE_TOOL_LIMIT,
                    used,
                    remaining: Math.max(0, DAILY_FREE_TOOL_LIMIT - used),
                    resetAt: entry.windowStart + DAILY_FREE_WINDOW_MS,
                    hasPaidSubscription: false,
                    isOwner: false,
                },
            };
        }
        entry.helperCount = (entry.helperCount || 0) + 1;
        entry.updatedAt = now;
        store.dailyFreeUsage[key] = entry;
        saveStore(store);
        const used = Math.min(DAILY_FREE_TOOL_LIMIT, Math.max(0, entry.count));
        return {
            allowed: true,
            status: {
                limit: DAILY_FREE_TOOL_LIMIT,
                used,
                remaining: Math.max(0, DAILY_FREE_TOOL_LIMIT - used),
                resetAt: entry.windowStart + DAILY_FREE_WINDOW_MS,
                hasPaidSubscription: false,
                isOwner: false,
            },
        };
    }

    if (entry.count >= DAILY_FREE_TOOL_LIMIT) {
        return {
            allowed: false,
            status: {
                limit: DAILY_FREE_TOOL_LIMIT,
                used: DAILY_FREE_TOOL_LIMIT,
                remaining: 0,
                resetAt: entry.windowStart + DAILY_FREE_WINDOW_MS,
                hasPaidSubscription: false,
                isOwner: false,
            },
        };
    }

    entry.count += 1;
    entry.updatedAt = now;
    store.dailyFreeUsage[key] = entry;
    saveStore(store);

    const used = Math.min(DAILY_FREE_TOOL_LIMIT, entry.count);
    return {
        allowed: true,
        status: {
            limit: DAILY_FREE_TOOL_LIMIT,
            used,
            remaining: Math.max(0, DAILY_FREE_TOOL_LIMIT - used),
            resetAt: entry.windowStart + DAILY_FREE_WINDOW_MS,
            hasPaidSubscription: false,
            isOwner: false,
        },
    };
}

export function normalizeEmail(email: string): string {
    return (email || '').trim().toLowerCase();
}

export function isAutoDeviceEmail(email: string): boolean {
    return normalizeEmail(email).endsWith('@device.kheradyar.local');
}

export function isValidEmail(email: string): boolean {
    const clean = normalizeEmail(email);
    if (!clean || clean.length < 5 || clean.length > 254) return false;
    if (isAutoDeviceEmail(clean)) return false;
    const atIdx = clean.indexOf('@');
    if (atIdx <= 0 || atIdx !== clean.lastIndexOf('@')) return false;
    const local = clean.slice(0, atIdx);
    const domain = clean.slice(atIdx + 1);
    if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
        return false;
    }
    if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) return false;
    if (!domain || domain.length > 253 || domain.includes('..') || !domain.includes('.')) return false;
    const labels = domain.split('.');
    if (labels.some((lbl) => !lbl || lbl.length > 63 || lbl.startsWith('-') || lbl.endsWith('-') || !/^[a-z0-9-]+$/i.test(lbl))) {
        return false;
    }
    const tld = labels[labels.length - 1];
    if (!/^[a-z]{2,24}$/i.test(tld)) return false;
    if (['local', 'localhost', 'invalid', 'test', 'arpa', 'lan', 'home', 'internal'].includes(tld)) {
        return false;
    }
    return true;
}

export function deriveGuestId(email: string): string {
    const normalized = normalizeEmail(email);
    const hash = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
    return `guest_${hash}`;
}

export function resolveDeviceCategory(params: {
    deviceId?: string;
    userAgent?: string;
    hintedType?: string;
}): DeviceCategory {
    const ua = (params.userAgent || '').trim();
    const devId = (params.deviceId || '').trim().toUpperCase();
    const hinted = (params.hintedType || '').trim().toLowerCase();

    // Prevent desktop browsers from spoofing KY-MOB- or mobile headers
    const uaLooksMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(ua);
    const uaLooksDesktopOs = /Windows NT|Macintosh|X11|CrOS|Linux x86_64/i.test(ua);
    if (uaLooksDesktopOs && !uaLooksMobile) {
        return 'desktop';
    }

    if (devId.startsWith('KY-MOB-')) return 'mobile';
    if (devId.startsWith('KY-DSK-')) return 'desktop';
    if (uaLooksMobile) return 'mobile';
    if (hinted === 'mobile') return 'mobile';
    return 'desktop';
}

export function getDeviceSlotCategory(deviceId: string, slots?: Record<string, DeviceCategory>): DeviceCategory {
    if (slots && (slots[deviceId] === 'mobile' || slots[deviceId] === 'desktop')) {
        return slots[deviceId];
    }
    return deviceId.trim().toUpperCase().startsWith('KY-MOB-') ? 'mobile' : 'desktop';
}

export function summarizeBoundDevices(
    deviceIds: string[] = [],
    deviceSlots?: Record<string, DeviceCategory>
): BoundDevicesSummary {
    const unique = Array.from(new Set(deviceIds.map((d) => String(d).trim()).filter(Boolean)));
    let desktopCount = 0;
    let mobileCount = 0;
    for (const dev of unique) {
        if (getDeviceSlotCategory(dev, deviceSlots) === 'mobile') mobileCount++;
        else desktopCount++;
    }
    return {
        desktopCount,
        mobileCount,
        maxDesktop: MAX_DESKTOP_DEVICES,
        maxMobile: MAX_MOBILE_DEVICES,
        desktopBound: desktopCount >= MAX_DESKTOP_DEVICES,
        mobileBound: mobileCount >= MAX_MOBILE_DEVICES,
    };
}

export function enforceAndBindDeviceSlot(
    record: GuestTrialRecord,
    cleanDeviceId: string,
    category: DeviceCategory
):
    | { ok: true; modified: boolean }
    | { ok: false; status: number; code: 'DEVICE_ID_REQUIRED' | 'DEVICE_LIMIT_REACHED'; message: string } {
    if (!cleanDeviceId || cleanDeviceId.length < 6) {
        return {
            ok: false,
            status: 400,
            code: 'DEVICE_ID_REQUIRED',
            message:
                'شناسه معتبر دستگاه برای احراز محدودیت (حداکثر ۱ لپ‌تاپ/رایانه و ۱ موبایل) الزامی است. لطفاً صفحه را بازآوری نمایید.',
        };
    }

    if (!Array.isArray(record.deviceIds)) record.deviceIds = [];
    if (!record.deviceSlots || typeof record.deviceSlots !== 'object') record.deviceSlots = {};

    if (record.deviceIds.includes(cleanDeviceId)) {
        if (!record.deviceSlots[cleanDeviceId]) {
            record.deviceSlots[cleanDeviceId] = getDeviceSlotCategory(cleanDeviceId, record.deviceSlots);
            return { ok: true, modified: true };
        }
        return { ok: true, modified: false };
    }

    const summary = summarizeBoundDevices(record.deviceIds, record.deviceSlots);
    if (category === 'desktop' && summary.desktopCount >= MAX_DESKTOP_DEVICES) {
        return {
            ok: false,
            status: 403,
            code: 'DEVICE_LIMIT_REACHED',
            message: `هر اشتراک یا حساب کاربری تنها بر روی یک لپ‌تاپ/رایانه (Case) و یک موبایل قابل فعال‌سازی است. سقف رایانه/لپ‌تاپ (۱ از ۱) برای ایمیل ${record.email} قبلاً تکمیل شده است؛ جهت تغییر دستگاه، با مدیر سایت (${RENEWAL_CONTACT_EMAIL}) تماس بگیرید. / This account is limited to 1 Laptop/Desktop and 1 Mobile device (Desktop slot 1/1 is already bound).`,
        };
    }
    if (category === 'mobile' && summary.mobileCount >= MAX_MOBILE_DEVICES) {
        return {
            ok: false,
            status: 403,
            code: 'DEVICE_LIMIT_REACHED',
            message: `هر اشتراک یا حساب کاربری تنها بر روی یک لپ‌تاپ/رایانه (Case) و یک موبایل قابل فعال‌سازی است. سقف موبایل (۱ از ۱) برای ایمیل ${record.email} قبلاً تکمیل شده است؛ جهت تغییر گوشی، با مدیر سایت (${RENEWAL_CONTACT_EMAIL}) تماس بگیرید. / This account is limited to 1 Laptop/Desktop and 1 Mobile device (Mobile slot 1/1 is already bound).`,
        };
    }

    record.deviceIds = [...record.deviceIds, cleanDeviceId];
    record.deviceSlots[cleanDeviceId] = category;
    return { ok: true, modified: true };
}

function recordConsumedDevice(store: TrialStoreData, deviceId?: string): void {
    const clean = (deviceId || '').trim().slice(0, 128);
    if (clean.length < 6) return;
    if (!store.consumedTrialDeviceIds.includes(clean)) {
        store.consumedTrialDeviceIds.push(clean);
        if (store.consumedTrialDeviceIds.length > 20000) {
            store.consumedTrialDeviceIds = store.consumedTrialDeviceIds.slice(-15000);
        }
    }
}

function signPayload(payloadObj: Record<string, any>): string {
    const secret = getSigningSecret();
    const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const sigB64 = crypto
        .createHmac('sha256', secret)
        .update(payloadB64)
        .digest('base64url');
    return `${payloadB64}.${sigB64}`;
}

function verifySignedToken<T extends Record<string, any>>(token: string): T | null {
    if (!token || typeof token !== 'string') return null;
    const parts = token.trim().split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    if (!payloadB64 || !sigB64) return null;

    const a = Buffer.from(sigB64);
    const secrets = getCandidateSigningSecrets();
    let matched = false;

    for (const secret of secrets) {
        const expectedSig = crypto
            .createHmac('sha256', secret)
            .update(payloadB64)
            .digest('base64url');
        const b = Buffer.from(expectedSig);
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
            matched = true;
            break;
        }
    }

    if (!matched) {
        return null;
    }

    try {
        const jsonStr = Buffer.from(payloadB64, 'base64url').toString('utf8');
        return JSON.parse(jsonStr) as T;
    } catch {
        return null;
    }
}

export interface SignedTrialSnapshot {
    guestId: string;
    ownerUid?: string;
    email: string;
    fullName?: string;
    registeredAt: number;
    expiresAt: number;
    plan: RenewalPlan;
    status?: 'active' | 'expired' | 'suspended';
    stopReason?: string;
    amountToman?: number;
    deviceIds?: string[];
    deviceSlots?: Record<string, DeviceCategory>;
    queuedMonthsCount?: number;
    queuedStartsAt?: number;
    renewedAt?: number;
    lastRenewalPlan?: PaidRenewalPlan;
}

export function issueSessionToken(record: GuestTrialRecord): string {
    const snap: SignedTrialSnapshot = {
        guestId: record.guestId,
        ...(record.ownerUid ? { ownerUid: record.ownerUid } : {}),
        email: record.email,
        ...(record.fullName ? { fullName: record.fullName } : {}),
        registeredAt: record.registeredAt,
        expiresAt: record.expiresAt,
        plan: normalizeStoredPlan(record.plan),
        ...(record.status ? { status: record.status } : {}),
        ...(record.stopReason ? { stopReason: record.stopReason } : {}),
        ...(typeof record.amountToman === 'number' ? { amountToman: record.amountToman } : {}),
        ...(Array.isArray(record.deviceIds) && record.deviceIds.length > 0
            ? { deviceIds: record.deviceIds.slice(0, 2) }
            : {}),
        ...(record.deviceSlots ? { deviceSlots: record.deviceSlots } : {}),
        ...(typeof record.queuedMonthsCount === 'number' && record.queuedMonthsCount > 0
            ? { queuedMonthsCount: record.queuedMonthsCount }
            : {}),
        ...(record.queuedStartsAt ? { queuedStartsAt: record.queuedStartsAt } : {}),
        ...(record.renewedAt ? { renewedAt: record.renewedAt } : {}),
        ...(record.lastRenewalPlan ? { lastRenewalPlan: record.lastRenewalPlan } : {}),
    };
    return signPayload({
        typ: 'guest_session',
        guestId: record.guestId,
        email: record.email,
        snap,
        iat: Date.now(),
    });
}

export function verifySessionToken(token: string): {
    guestId: string;
    email: string;
    snap?: SignedTrialSnapshot;
} | null {
    const parsed = verifySignedToken<{
        typ?: string;
        guestId?: string;
        email?: string;
        snap?: SignedTrialSnapshot;
    }>(token);
    if (!parsed || parsed.typ !== 'guest_session' || !parsed.guestId || !parsed.email) {
        return null;
    }
    return {
        guestId: parsed.guestId,
        email: normalizeEmail(parsed.email),
        snap: parsed.snap && typeof parsed.snap === 'object' ? parsed.snap : undefined,
    };
}

export function createSignedRenewalToken(params: {
    email: string;
    plan: RenewalPlan;
    durationDays?: number;
}): string {
    const normalizedEmail = normalizeEmail(params.email);
    const normPlan = normalizePaidPlan(params.plan);
    const spec = getPaidPlanSpec(normPlan);
    const durationDays =
        params.durationDays && params.durationDays > 0 ? params.durationDays : spec.durationDays;
    return signPayload({
        typ: 'kheradyar_renewal',
        email: normalizedEmail,
        plan: normPlan,
        durationDays,
        nonce: crypto.randomBytes(12).toString('hex'),
        iat: Date.now(),
    });
}

export function extractRenewalTokenString(rawInput: string): string {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) return '';
    try {
        if (trimmed.includes('://') || trimmed.includes('renew=')) {
            const url = new URL(
                trimmed.startsWith('http') ? trimmed : `https://example.invalid/?${trimmed.replace(/^\?/, '')}`
            );
            const fromParam = url.searchParams.get('renew');
            if (fromParam) return fromParam.trim();
        }
    } catch {
        const match = trimmed.match(/[?&]renew=([^&\s]+)/i);
        if (match?.[1]) return decodeURIComponent(match[1]).trim();
    }
    return trimmed;
}

export function buildExpiryEmailContent(record: GuestTrialRecord): {
    subject: string;
    bodyText: string;
} {
    const regDateFa = new Date(record.registeredAt).toLocaleString('fa-IR');
    const expDateFa = new Date(record.expiresAt).toLocaleString('fa-IR');
    const regDateEn = new Date(record.registeredAt).toISOString().slice(0, 16).replace('T', ' ');
    const expDateEn = new Date(record.expiresAt).toISOString().slice(0, 16).replace('T', ' ');
    const pricingLines = SUBSCRIPTION_PLANS.map(
        (p) => `- ${p.labelFa}: ${p.amountTomanFormattedFa}`
    ).join('\n');

    const subject = `پایان مهلت اشتراک «خِرَدیار هوشمند» و طرح‌های تمدید | KheradYar Subscription Renewal`;
    const bodyText = [
        `کاربر گرامی (${record.email})،`,
        ``,
        `مهلت اشتراک پولی شما در سامانه حقوقی و قضایی «خِرَدیار هوشمند» به پایان رسیده است. سایر ابزارهای عمومی تا ۳ بار در ۲۴ ساعت آزاد است، اما دسترسی به امکانات آفلاین، پژوهش و نگارش کتاب، فرامیز حقوقی و فرامیز پژوهشی نیازمند تمدید اشتراک است.`,
        `- زمان شروع دوره: ${regDateFa} (${regDateEn})`,
        `- زمان پایان دوره: ${expDateFa} (${expDateEn})`,
        ``,
        `تعرفه‌های رسمی اشتراک:`,
        pricingLines,
        ``,
        `برای خرید یا تمدید اشتراک، دکمه «خرید اشتراک / تمدید» را در وب‌سایت انتخاب کرده و از طریق درگاه پرداخت یا بارگذاری فیش بانکی به نام سعید خردمندی (${PAYMENT_CARD_DISPLAY} — ${PAYMENT_BANK_NAME_FA}) اقدام فرمایید. پشتیبانی: ${RENEWAL_CONTACT_EMAIL}`,
        ``,
        `---`,
        `Dear ${record.email},`,
        `Your paid subscription on KheradYar Legal AI has ended. Renew anytime on the Subscription page or contact ${RENEWAL_CONTACT_EMAIL}.`,
    ].join('\n');

    return { subject, bodyText };
}

export function getEmailDispatchStatus(): {
    configured: boolean;
    provider: 'resend' | 'webhook' | 'none';
} {
    if (process.env.RESEND_API_KEY?.trim()) return { configured: true, provider: 'resend' };
    if (process.env.EMAIL_WEBHOOK_URL?.trim()) return { configured: true, provider: 'webhook' };
    return { configured: false, provider: 'none' };
}

function escapeEmailHtml(value: string): string {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildRtlEmailHtml(subject: string, text: string): string {
    const safeTitle = escapeEmailHtml(subject);
    const linesHtml = text
        .split(/\r?\n/)
        .map((line) => {
            const trimmed = line.trim();
            if (!trimmed) return '<div style="height:10px"></div>';
            if (trimmed === '---') {
                return '<hr style="border:none;border-top:1px solid #e2e8f0;margin:14px 0" />';
            }
            const isHeading = trimmed.startsWith('-') || trimmed.startsWith('•');
            return `<p style="margin:0 0 8px 0;line-height:1.85;${isHeading ? 'padding-right:6px;' : ''}">${escapeEmailHtml(line)}</p>`;
        })
        .join('\n');

    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:20px;background:#f8fafc;font-family:Tahoma,Arial,sans-serif;color:#0f172a;direction:rtl;text-align:right;">
  <div dir="rtl" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;text-align:right;">
    <div style="background:#0f172a;color:#fbbf24;padding:14px 20px;font-weight:bold;font-size:15px;">
      خِرَدیار هوشمند — ${safeTitle}
    </div>
    <div dir="rtl" style="padding:20px;font-size:13px;color:#1e293b;text-align:right;">
      ${linesHtml}
    </div>
    <div dir="rtl" style="padding:12px 20px;background:#f1f5f9;font-size:11px;color:#64748b;text-align:right;">
      سامانه هوشمند حقوقی و قضایی خِرَدیار • ${escapeEmailHtml(RENEWAL_CONTACT_EMAIL)}
    </div>
  </div>
</body>
</html>`;
}

export async function sendTestManagerEmail(): Promise<{
    ok: boolean;
    provider: 'resend' | 'webhook' | 'none';
    targetEmail: string;
    detail: string;
}> {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const emailFrom = process.env.EMAIL_FROM?.trim() || `KheradYar <onboarding@resend.dev>`;
    const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();
    const subject = 'تست اتصال ارسال خودکار ایمیل — خِرَدیار هوشمند';
    const text = [
        `سلام مدیر گرامی (${RENEWAL_CONTACT_EMAIL})،`,
        ``,
        `این یک ایمیل آزمایشی از سرور «خِرَدیار هوشمند» است و نشان می‌دهد ارسال خودکار فیش‌ها و هشدارهای اشتراک با موفقیت متصل شده است.`,
        `زمان تست: ${new Date().toISOString()}`,
    ].join('\n');
    const html = buildRtlEmailHtml(subject, text);

    if (resendKey) {
        try {
            const resp = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${resendKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    from: emailFrom,
                    to: [RENEWAL_CONTACT_EMAIL],
                    reply_to: RENEWAL_CONTACT_EMAIL,
                    subject,
                    text,
                    html,
                }),
            });
            const bodyText = await resp.text().catch(() => '');
            if (resp.ok) {
                return {
                    ok: true,
                    provider: 'resend',
                    targetEmail: RENEWAL_CONTACT_EMAIL,
                    detail: `ایمیل آزمایشی با موفقیت از طریق Resend (فرستنده: ${emailFrom}) به ${RENEWAL_CONTACT_EMAIL} ارسال شد.`,
                };
            }
            return {
                ok: false,
                provider: 'resend',
                targetEmail: RENEWAL_CONTACT_EMAIL,
                detail: `خطای Resend (کد ${resp.status}): ${bodyText.slice(0, 300)}`,
            };
        } catch (err: any) {
            return {
                ok: false,
                provider: 'resend',
                targetEmail: RENEWAL_CONTACT_EMAIL,
                detail: `خطا در ارتباط با Resend: ${err?.message || String(err)}`,
            };
        }
    }

    if (webhookUrl) {
        try {
            const resp = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    to: RENEWAL_CONTACT_EMAIL,
                    replyTo: RENEWAL_CONTACT_EMAIL,
                    subject,
                    text,
                    html,
                    event: 'owner_email_test',
                }),
            });
            const bodyText = await resp.text().catch(() => '');
            if (resp.ok) {
                return {
                    ok: true,
                    provider: 'webhook',
                    targetEmail: RENEWAL_CONTACT_EMAIL,
                    detail: `ایمیل آزمایشی با موفقیت به وب‌هوک EMAIL_WEBHOOK_URL (مقصد: ${RENEWAL_CONTACT_EMAIL}) ارسال شد.`,
                };
            }
            return {
                ok: false,
                provider: 'webhook',
                targetEmail: RENEWAL_CONTACT_EMAIL,
                detail: `خطای Webhook (کد ${resp.status}): ${bodyText.slice(0, 300)}`,
            };
        } catch (err: any) {
            return {
                ok: false,
                provider: 'webhook',
                targetEmail: RENEWAL_CONTACT_EMAIL,
                detail: `خطا در ارتباط با Webhook: ${err?.message || String(err)}`,
            };
        }
    }

    return {
        ok: false,
        provider: 'none',
        targetEmail: RENEWAL_CONTACT_EMAIL,
        detail: 'هیچ‌یک از کلیدهای RESEND_API_KEY یا EMAIL_WEBHOOK_URL در Secrets سرور تنظیم نشده است.',
    };
}

async function dispatchEmailNotification(params: {
    to: string[];
    replyTo: string;
    subject: string;
    text: string;
    event: string;
    metadata?: Record<string, any>;
    attachments?: Array<{ filename: string; contentBase64: string; mimeType?: string }>;
}): Promise<'resend' | 'webhook' | 'client_mailto_fallback'> {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const emailFrom = process.env.EMAIL_FROM?.trim() || `KheradYar <onboarding@resend.dev>`;
    const html = buildRtlEmailHtml(params.subject, params.text);
    if (resendKey) {
        try {
            const payload: Record<string, any> = {
                from: emailFrom,
                to: params.to,
                reply_to: params.replyTo,
                subject: params.subject,
                text: params.text,
                html,
            };
            if (params.attachments && params.attachments.length > 0) {
                payload.attachments = params.attachments.map((att) => ({
                    filename: att.filename,
                    content: att.contentBase64,
                }));
            }
            const resp = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${resendKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });
            if (resp.ok) return 'resend';
            console.warn(`[Email Dispatch] Resend returned HTTP ${resp.status} for event=${params.event}`);
        } catch (err: any) {
            console.warn(`[Email Dispatch] Resend failed for event=${params.event}:`, err?.message || err);
        }
    }

    const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();
    if (webhookUrl) {
        try {
            const resp = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    to: params.to[0],
                    replyTo: params.replyTo,
                    subject: params.subject,
                    text: params.text,
                    html,
                    event: params.event,
                    ...(params.attachments ? { attachments: params.attachments } : {}),
                    ...(params.metadata || {}),
                }),
            });
            if (resp.ok) return 'webhook';
            console.warn(`[Email Dispatch] Webhook returned HTTP ${resp.status} for event=${params.event}`);
        } catch (err: any) {
            console.warn(`[Email Dispatch] Webhook failed for event=${params.event}:`, err?.message || err);
        }
    }

    return 'client_mailto_fallback';
}

async function dispatchExpiryEmailIfConfigured(record: GuestTrialRecord): Promise<ExpiryEmailNotice> {
    const { subject, bodyText } = buildExpiryEmailContent(record);
    const now = Date.now();
    const sentViaProvider = await dispatchEmailNotification({
        to: [record.email],
        replyTo: RENEWAL_CONTACT_EMAIL,
        subject,
        text: bodyText,
        event: 'trial_expired',
        metadata: { guestId: record.guestId, expiresAt: record.expiresAt },
    });

    return {
        to: record.email,
        replyTo: RENEWAL_CONTACT_EMAIL,
        subject,
        bodyText,
        sentAt: now,
        sentViaProvider,
    };
}

function resolveEffectiveStatus(
    record: GuestTrialRecord,
    now: number = Date.now()
): 'active' | 'expired' | 'suspended' {
    if (record.status === 'suspended') return 'suspended';
    if (now >= record.expiresAt) return 'expired';
    return 'active';
}

function appendUserHistory(
    record: GuestTrialRecord,
    params: {
        eventType: UserHistoryEventType;
        previousStatus: 'none' | 'active' | 'expired' | 'suspended' | 'pending';
        newStatus: 'active' | 'expired' | 'suspended' | 'pending' | 'rejected';
        previousPlan?: RenewalPlan | 'none';
        newPlan: RenewalPlan;
        amountToman?: number;
        expiresAt?: number;
        note?: string;
        changedBy?: string;
        timestamp?: number;
    }
): UserStatusHistoryEntry {
    const ts = params.timestamp || Date.now();
    const entry: UserStatusHistoryEntry = {
        id: `hist_${ts}_${crypto.randomBytes(4).toString('hex')}`,
        guestId: record.guestId,
        ownerUid: record.ownerUid,
        email: record.email,
        fullName: record.fullName,
        eventType: params.eventType,
        previousStatus: params.previousStatus,
        newStatus: params.newStatus,
        previousPlan: params.previousPlan,
        newPlan: normalizeStoredPlan(params.newPlan),
        amountToman: params.amountToman,
        expiresAt: params.expiresAt,
        note: params.note?.trim().slice(0, 500) || undefined,
        changedBy: params.changedBy?.trim().slice(0, 254) || undefined,
        timestamp: ts,
    };
    const current = Array.isArray(record.statusHistory) ? record.statusHistory : [];
    record.statusHistory = [entry, ...current].slice(0, 200);
    return entry;
}

function mergeHistoryLists(
    a?: UserStatusHistoryEntry[],
    b?: UserStatusHistoryEntry[]
): UserStatusHistoryEntry[] {
    const byId = new Map<string, UserStatusHistoryEntry>();
    for (const item of [...(a || []), ...(b || [])]) {
        if (!item || !item.id || !item.email) continue;
        if (!byId.has(item.id)) {
            byId.set(item.id, item);
        }
    }
    return Array.from(byId.values())
        .sort((x, y) => y.timestamp - x.timestamp)
        .slice(0, 200);
}

export function toPublicView(record: GuestTrialRecord, now: number = Date.now()): PublicGuestTrialView {
    const rawStatus = resolveEffectiveStatus(record, now);
    const isExpired = rawStatus !== 'active';
    const remainingMs = isExpired ? 0 : Math.max(0, record.expiresAt - now);
    const remainingDays = isExpired ? 0 : Math.ceil(remainingMs / MS_PER_DAY);
    const remainingHours = isExpired ? 0 : Math.floor(remainingMs / MS_PER_HOUR);
    const remainingMinutes = isExpired ? 0 : Math.floor((remainingMs % MS_PER_HOUR) / 60000);
    const normPlan = normalizeStoredPlan(record.plan);
    let queuedMonthsCount = 0;
    let queuedStartsAt: number | undefined;
    if (!isExpired && isPaidRenewalPlan(normPlan)) {
        const planSpec = getPaidPlanSpec(normPlan);
        if (record.queuedStartsAt && now < record.queuedStartsAt) {
            queuedMonthsCount = Math.max(1, record.queuedMonthsCount || 1);
            queuedStartsAt = record.queuedStartsAt;
        } else if (remainingMs > planSpec.durationDays * MS_PER_DAY + 60000) {
            queuedMonthsCount = Math.floor((remainingMs - 60000) / (30 * MS_PER_DAY));
            queuedStartsAt = record.queuedStartsAt;
        }
    }
    const historyList = Array.isArray(record.statusHistory) && record.statusHistory.length > 0
        ? [...record.statusHistory].sort((a, b) => b.timestamp - a.timestamp)
        : [
              {
                  id: `hist_base_${record.guestId}`,
                  guestId: record.guestId,
                  ownerUid: record.ownerUid,
                  email: record.email,
                  fullName: record.fullName,
                  eventType: (isPaidRenewalPlan(normPlan) ? 'approved' : 'registered_free') as UserHistoryEventType,
                  previousStatus: 'none' as const,
                  newStatus: rawStatus,
                  previousPlan: 'none' as const,
                  newPlan: normPlan,
                  amountToman: record.amountToman,
                  expiresAt: record.expiresAt,
                  note: record.stopReason || undefined,
                  changedBy: record.approvedByEmail || 'system',
                  timestamp: record.registeredAt,
              },
          ];
    const boundDevices = summarizeBoundDevices(record.deviceIds || [], record.deviceSlots);
    const resolvedSlots: Record<string, DeviceCategory> = {};
    for (const dev of record.deviceIds || []) {
        resolvedSlots[dev] = getDeviceSlotCategory(dev, record.deviceSlots);
    }
    return {
        guestId: record.guestId,
        ownerUid: record.ownerUid,
        email: record.email,
        fullName: record.fullName,
        registeredAt: record.registeredAt,
        expiresAt: record.expiresAt,
        remainingMs,
        remainingDays,
        remainingHours,
        remainingMinutes,
        plan: normPlan,
        status: rawStatus,
        stopReason: rawStatus === 'suspended' ? record.stopReason : undefined,
        amountToman: record.amountToman,
        isExpired,
        isAutoDeviceTest: false,
        queuedMonthsCount: queuedMonthsCount > 0 ? queuedMonthsCount : undefined,
        queuedStartsAt,
        renewalEmail: RENEWAL_CONTACT_EMAIL,
        deviceIds: record.deviceIds || [],
        deviceSlots: resolvedSlots,
        boundDevices,
        approvedByEmail: record.approvedByEmail,
        expiryEmailSentAt: record.expiryEmailSentAt,
        expiryNotice: isExpired ? record.expiryNotice : undefined,
        statusHistory: historyList,
    };
}

export async function ensureExpiryNoticeRecorded(
    record: GuestTrialRecord,
    store?: TrialStoreData
): Promise<GuestTrialRecord> {
    if (record.status === 'suspended') return record;
    const now = Date.now();
    if (now < record.expiresAt) return record;
    if (record.expiryEmailSentAt && record.expiryNotice) return record;

    const alreadyLoggedExpiry = (record.statusHistory || []).some(
        (h) => h.eventType === 'expired' && h.expiresAt === record.expiresAt
    );
    if (!alreadyLoggedExpiry) {
        appendUserHistory(record, {
            eventType: 'expired',
            previousStatus: 'active',
            newStatus: 'expired',
            previousPlan: normalizeStoredPlan(record.plan),
            newPlan: normalizeStoredPlan(record.plan),
            expiresAt: record.expiresAt,
            note: 'پایان مهلت دوره و قفل خودکار سامانه',
            changedBy: 'system',
            timestamp: Math.min(now, record.expiresAt),
        });
    }

    const notice = await dispatchExpiryEmailIfConfigured(record);
    record.expiryEmailSentAt = notice.sentAt;
    record.expiryNotice = notice;
    const activeStore = store || loadStore();
    activeStore.records[record.email] = record;
    saveStore(activeStore);
    return record;
}

export async function registerOrResumeGuestTrial(params: {
    email: string;
    fullName?: string;
    deviceId?: string;
    deviceType?: string;
    userAgent?: string;
    ownerUid?: string;
}): Promise<{
    ok: true;
    token: string;
    trial: PublicGuestTrialView;
    isExisting: boolean;
} | {
    ok: false;
    status: number;
    code: string;
    message: string;
    trial?: PublicGuestTrialView;
}> {
    const email = normalizeEmail(params.email);
    if (!isValidEmail(email)) {
        return {
            ok: false,
            status: 400,
            code: 'INVALID_EMAIL',
            message: 'لطفاً یک نشانی ایمیل معتبر و واقعی وارد فرمایید (دامنه‌های غیرمعتبر یا محلی پذیرفته نمی‌شوند). / Please enter a valid email address.',
        };
    }

    const cleanDeviceId = (params.deviceId || '').trim().slice(0, 128);
    const deviceCategory = resolveDeviceCategory({
        deviceId: cleanDeviceId,
        userAgent: params.userAgent,
        hintedType: params.deviceType,
    });
    const cleanFullName = (params.fullName || '').trim().slice(0, 120) || undefined;
    const cleanOwnerUid = (params.ownerUid || '').trim().slice(0, 128) || undefined;
    const store = loadStore();
    const now = Date.now();

    const existingByEmail = store.records[email];
    if (existingByEmail) {
        const slotCheck = enforceAndBindDeviceSlot(existingByEmail, cleanDeviceId, deviceCategory);
        if (!slotCheck.ok && 'status' in slotCheck) {
            return {
                ok: false,
                status: slotCheck.status,
                code: slotCheck.code,
                message: slotCheck.message,
                trial: toPublicView(existingByEmail, now),
            };
        }

        let modified = slotCheck.modified;
        if (slotCheck.modified) {
            recordConsumedDevice(store, cleanDeviceId);
        }
        if (cleanOwnerUid && !existingByEmail.ownerUid) {
            existingByEmail.ownerUid = cleanOwnerUid;
            modified = true;
        }
        if (cleanFullName && !existingByEmail.fullName) {
            existingByEmail.fullName = cleanFullName;
            appendUserHistory(existingByEmail, {
                eventType: 'profile_updated',
                previousStatus: resolveEffectiveStatus(existingByEmail, now),
                newStatus: resolveEffectiveStatus(existingByEmail, now),
                previousPlan: normalizeStoredPlan(existingByEmail.plan),
                newPlan: normalizeStoredPlan(existingByEmail.plan),
                expiresAt: existingByEmail.expiresAt,
                note: `تکمیل نام کاربر: ${cleanFullName}`,
                changedBy: email,
                timestamp: now,
            });
            modified = true;
        }
        if (modified) {
            store.records[email] = existingByEmail;
            saveStore(store);
        }
        if (now >= existingByEmail.expiresAt) {
            await ensureExpiryNoticeRecorded(existingByEmail, store);
        }
        const token = issueSessionToken(existingByEmail);
        return {
            ok: true,
            token,
            trial: toPublicView(existingByEmail, now),
            isExisting: true,
        };
    }

    if (!cleanDeviceId || cleanDeviceId.length < 6) {
        return {
            ok: false,
            status: 400,
            code: 'DEVICE_ID_REQUIRED',
            message:
                'شناسه معتبر دستگاه برای ثبت پروفایل کاربری الزامی است. لطفاً صفحه را بازآوری کرده و مجدداً تلاش کنید.',
        };
    }

    const newRecord: GuestTrialRecord = {
        guestId: deriveGuestId(email),
        ownerUid: cleanOwnerUid,
        email,
        fullName: cleanFullName,
        registeredAt: now,
        expiresAt: now,
        plan: 'unsubscribed',
        status: 'expired',
        deviceIds: [cleanDeviceId],
        deviceSlots: { [cleanDeviceId]: deviceCategory },
        isAutoDeviceTest: false,
        statusHistory: [],
    };
    appendUserHistory(newRecord, {
        eventType: 'registered_free',
        previousStatus: 'none',
        newStatus: 'expired',
        previousPlan: 'none',
        newPlan: 'unsubscribed',
        expiresAt: now,
        note: `ثبت حساب کاربری عمومی بدون اشتراک پولی (${deviceCategory === 'mobile' ? 'موبایل' : 'رایانه/لپ‌تاپ'})`,
        changedBy: email,
        timestamp: now,
    });
    store.records[email] = newRecord;
    recordConsumedDevice(store, cleanDeviceId);
    saveStore(store);

    const token = issueSessionToken(newRecord);
    return {
        ok: true,
        token,
        trial: toPublicView(newRecord, now),
        isExisting: false,
    };
}

export async function checkTrialFromToken(
    token: string | undefined,
    deviceId?: string,
    deviceContext?: { userAgent?: string; hintedType?: string }
): Promise<{
    authenticated: boolean;
    active: boolean;
    code?: 'TRIAL_REQUIRED' | 'TRIAL_EXPIRED' | 'DEVICE_LIMIT_REACHED';
    message?: string;
    isNewAutoTest?: boolean;
    issuedToken?: string;
    record?: GuestTrialRecord;
    trial?: PublicGuestTrialView;
}> {
    const cleanDeviceId = (deviceId || '').trim().slice(0, 128);
    const deviceCategory = resolveDeviceCategory({
        deviceId: cleanDeviceId,
        userAgent: deviceContext?.userAgent,
        hintedType: deviceContext?.hintedType,
    });
    const store = loadStore();
    const now = Date.now();

    if (token) {
        const verified = verifySessionToken(token);
        if (verified && !isAutoDeviceEmail(verified.email)) {
            let record = store.records[verified.email];
            let rehydrated = false;

            // Self-heal in-memory/disk store from HMAC-verified snapshot after container restart or app update
            if (!record && verified.snap && normalizeEmail(verified.snap.email) === verified.email) {
                const s = verified.snap;
                const regAt = Number(s.registeredAt) > 0 ? Number(s.registeredAt) : now;
                const expAt = Number(s.expiresAt) > 0 ? Number(s.expiresAt) : regAt;
                record = {
                    guestId: s.guestId || verified.guestId || deriveGuestId(verified.email),
                    ownerUid: s.ownerUid,
                    email: verified.email,
                    fullName: s.fullName,
                    registeredAt: regAt,
                    expiresAt: expAt,
                    plan: normalizeStoredPlan(s.plan),
                    status: s.status === 'suspended' ? 'suspended' : now >= expAt ? 'expired' : 'active',
                    stopReason: s.stopReason,
                    amountToman: s.amountToman,
                    deviceIds: Array.isArray(s.deviceIds) ? s.deviceIds.slice(0, 2) : [],
                    deviceSlots: s.deviceSlots && typeof s.deviceSlots === 'object' ? s.deviceSlots : {},
                    isAutoDeviceTest: false,
                    queuedMonthsCount: s.queuedMonthsCount,
                    queuedStartsAt: s.queuedStartsAt,
                    renewedAt: s.renewedAt,
                    lastRenewalPlan: s.lastRenewalPlan,
                    statusHistory: [],
                };
                for (const dev of record.deviceIds) {
                    recordConsumedDevice(store, dev);
                }
                store.records[verified.email] = record;
                saveStore(store);
                rehydrated = true;
            }

            if (record && record.guestId === verified.guestId && !isAutoDeviceEmail(record.email) && !record.isAutoDeviceTest) {
                if (cleanDeviceId) {
                    const slotCheck = enforceAndBindDeviceSlot(record, cleanDeviceId, deviceCategory);
                    if (!slotCheck.ok && 'message' in slotCheck) {
                        return {
                            authenticated: false,
                            active: false,
                            code: 'DEVICE_LIMIT_REACHED',
                            message: slotCheck.message,
                            trial: toPublicView(record, now),
                        };
                    }
                    if (slotCheck.modified) {
                        recordConsumedDevice(store, cleanDeviceId);
                        store.records[record.email] = record;
                        saveStore(store);
                    }
                }
                if (record.status === 'suspended' || now >= record.expiresAt) {
                    if (record.status !== 'suspended') {
                        await ensureExpiryNoticeRecorded(record, store);
                    }
                    return {
                        authenticated: true,
                        active: false,
                        code: 'TRIAL_EXPIRED',
                        ...(rehydrated ? { issuedToken: issueSessionToken(record) } : {}),
                        record,
                        trial: toPublicView(record, now),
                    };
                }
                return {
                    authenticated: true,
                    active: true,
                    ...(rehydrated ? { issuedToken: issueSessionToken(record) } : {}),
                    record,
                    trial: toPublicView(record, now),
                };
            }
        }
    }

    if (cleanDeviceId) {
        // Resume ONLY if this exact device is already bound to a real registered email (no anonymous auto-trial creation!)
        const matched = Object.values(store.records).find(
            (r) =>
                !isAutoDeviceEmail(r.email) &&
                !r.isAutoDeviceTest &&
                Array.isArray(r.deviceIds) &&
                r.deviceIds.includes(cleanDeviceId)
        );
        if (matched) {
            recordConsumedDevice(store, cleanDeviceId);
            if (matched.status === 'suspended' || now >= matched.expiresAt) {
                if (matched.status !== 'suspended') {
                    await ensureExpiryNoticeRecorded(matched, store);
                }
                return {
                    authenticated: true,
                    active: false,
                    code: 'TRIAL_EXPIRED',
                    issuedToken: issueSessionToken(matched),
                    record: matched,
                    trial: toPublicView(matched, now),
                };
            }
            return {
                authenticated: true,
                active: true,
                issuedToken: issueSessionToken(matched),
                record: matched,
                trial: toPublicView(matched, now),
            };
        }
    }

    return {
        authenticated: false,
        active: false,
        code: 'TRIAL_REQUIRED',
    };
}

/**
 * Resumes a previously registered browser/PWA guest session if the container restarted
 * and invalidated an older pre-snapshot token (never grants extra free time or paid plans without server/HMAC proof).
 */
export async function resumeCachedGuestTrial(params: {
    email: string;
    fullName?: string;
    ownerUid?: string;
    cachedRegisteredAt?: number;
    cachedExpiresAt?: number;
    deviceId?: string;
    deviceType?: string;
    userAgent?: string;
}): Promise<{
    ok: true;
    token: string;
    trial: PublicGuestTrialView;
    isExisting: boolean;
} | {
    ok: false;
    status: number;
    code: string;
    message: string;
    trial?: PublicGuestTrialView;
}> {
    const email = normalizeEmail(params.email);
    if (!isValidEmail(email)) {
        return {
            ok: false,
            status: 400,
            code: 'INVALID_EMAIL',
            message: 'نشانی ایمیل ذخیره شده نامعتبر است.',
        };
    }

    const store = loadStore();
    const existing = store.records[email];
    if (existing) {
        return registerOrResumeGuestTrial({
            email,
            fullName: params.fullName,
            ownerUid: params.ownerUid,
            deviceId: params.deviceId,
            deviceType: params.deviceType,
            userAgent: params.userAgent,
        });
    }

    const res = await registerOrResumeGuestTrial({
        email,
        fullName: params.fullName,
        ownerUid: params.ownerUid,
        deviceId: params.deviceId,
        deviceType: params.deviceType,
        userAgent: params.userAgent,
    });

    return res;
}

export async function redeemRenewalToken(params: {
    rawToken: string;
    deviceId?: string;
    deviceType?: string;
    userAgent?: string;
}): Promise<{
    ok: true;
    token: string;
    trial: PublicGuestTrialView;
} | {
    ok: false;
    status: number;
    code: string;
    message: string;
}> {
    const extracted = extractRenewalTokenString(params.rawToken);
    const parsed = verifySignedToken<{
        typ?: string;
        email?: string;
        plan?: string;
        durationDays?: number;
        nonce?: string;
    }>(extracted);

    if (!parsed || parsed.typ !== 'kheradyar_renewal' || !parsed.email || !parsed.nonce) {
        return {
            ok: false,
            status: 400,
            code: 'INVALID_RENEWAL_TOKEN',
            message:
                'کد فعال‌سازی یا تمدید نامعتبر است. لطفاً از صفحه اختصاصی اشتراک اقدام نمایید.',
        };
    }

    const email = normalizeEmail(parsed.email);
    if (!isValidEmail(email)) {
        return {
            ok: false,
            status: 400,
            code: 'INVALID_EMAIL',
            message: 'ایمیل مندرج در توکن تمدید نامعتبر است.',
        };
    }

    const store = loadStore();
    if (store.usedRenewalNonces.includes(parsed.nonce)) {
        return {
            ok: false,
            status: 409,
            code: 'RENEWAL_TOKEN_ALREADY_USED',
            message: 'این کد فعال‌سازی یا تمدید قبلاً استفاده و ثبت شده است.',
        };
    }

    const cleanDeviceId = (params.deviceId || '').trim().slice(0, 128);
    const deviceCategory = resolveDeviceCategory({
        deviceId: cleanDeviceId,
        userAgent: params.userAgent,
        hintedType: params.deviceType,
    });
    const now = Date.now();
    const normPlan = normalizePaidPlan(parsed.plan);
    const spec = getPaidPlanSpec(normPlan);
    const durationMs =
        (typeof parsed.durationDays === 'number' && parsed.durationDays > 0
            ? parsed.durationDays
            : spec.durationDays) * MS_PER_DAY;

    let record = store.records[email];

    if (!record) {
        if (!cleanDeviceId || cleanDeviceId.length < 6) {
            return {
                ok: false,
                status: 400,
                code: 'DEVICE_ID_REQUIRED',
                message: 'شناسه دستگاه برای فعال‌سازی الزامی است.',
            };
        }
        record = {
            guestId: deriveGuestId(email),
            email,
            registeredAt: now,
            expiresAt: now + durationMs,
            plan: normPlan,
            status: 'active',
            amountToman: spec.amountToman,
            deviceIds: [cleanDeviceId],
            deviceSlots: { [cleanDeviceId]: deviceCategory },
            isAutoDeviceTest: false,
            renewedAt: now,
            lastRenewalPlan: spec.id,
            statusHistory: [],
        };
        appendUserHistory(record, {
            eventType: 'approved',
            previousStatus: 'none',
            newStatus: 'active',
            previousPlan: 'none',
            newPlan: normPlan,
            amountToman: spec.amountToman,
            expiresAt: record.expiresAt,
            note: `فعال‌سازی ${spec.labelFa}`,
            changedBy: RENEWAL_CONTACT_EMAIL,
            timestamp: now,
        });
    } else {
        const slotCheck = enforceAndBindDeviceSlot(record, cleanDeviceId, deviceCategory);
        if (!slotCheck.ok && 'status' in slotCheck) {
            return {
                ok: false,
                status: slotCheck.status,
                code: slotCheck.code,
                message: slotCheck.message,
            };
        }
        const prevStatus = resolveEffectiveStatus(record, now);
        const prevPlan = normalizeStoredPlan(record.plan);
        const isAdvance = record.status !== 'suspended' && record.expiresAt > now;
        const baseTime = record.status === 'suspended' ? now : Math.max(now, record.expiresAt);
        record.expiresAt = baseTime + durationMs;
        record.plan = normPlan;
        record.status = 'active';
        record.stopReason = undefined;
        record.isAutoDeviceTest = false;
        record.amountToman = spec.amountToman;
        record.renewedAt = now;
        record.lastRenewalPlan = spec.id;
        if (isAdvance) {
            record.queuedMonthsCount = (record.queuedMonthsCount || 0) + 1;
            record.queuedStartsAt = record.queuedStartsAt && record.queuedStartsAt > now ? record.queuedStartsAt : baseTime;
        }
        record.expiryEmailSentAt = undefined;
        record.expiryNotice = undefined;
        appendUserHistory(record, {
            eventType: isAdvance ? 'queued_advance_renewal' : 'approved',
            previousStatus: prevStatus,
            newStatus: 'active',
            previousPlan: prevPlan,
            newPlan: normPlan,
            amountToman: spec.amountToman,
            expiresAt: record.expiresAt,
            note: isAdvance
                ? `ذخیره اشتراک بعدی (${spec.labelFa}) — شروع خودکار از ${new Date(baseTime).toLocaleDateString('fa-IR')}`
                : `تمدید اشتراک به ${spec.labelFa}`,
            changedBy: RENEWAL_CONTACT_EMAIL,
            timestamp: now,
        });
    }

    store.records[email] = record;
    recordConsumedDevice(store, cleanDeviceId);
    store.usedRenewalNonces.push(parsed.nonce);
    if (store.usedRenewalNonces.length > 5000) {
        store.usedRenewalNonces = store.usedRenewalNonces.slice(-3000);
    }

    // Mark any pending renewal request for same email as approved
    Object.values(store.renewalRequests).forEach((req) => {
        if (req.email === email && req.status === 'pending') {
            req.status = 'approved';
            req.updatedAt = now;
            req.approvedByEmail = RENEWAL_CONTACT_EMAIL;
        }
    });

    saveStore(store);

    const sessionToken = issueSessionToken(record);
    return {
        ok: true,
        token: sessionToken,
        trial: toPublicView(record, now),
    };
}

export interface ReceiptVerificationOutcome {
    verifiedMatch: boolean;
    verificationSummary: string;
    extractedAmountToman?: number;
    extractedTrackingCode?: string;
    isValidBankReceipt?: boolean;
    amountMatched?: boolean;
    recipientMatched?: boolean;
    detectedRecipientOrCard?: string;
    reasonFa?: string;
}

export async function submitRenewalRequest(params: {
    requestId?: string;
    email: string;
    fullName?: string;
    ownerUid?: string;
    plan: string;
    receiptRef?: string;
    receiptFileName: string;
    receiptMimeType: string;
    receiptDataUrl: string;
    note?: string;
    deviceId?: string;
    deviceType?: string;
    userAgent?: string;
    verification?: ReceiptVerificationOutcome;
}): Promise<{
    ok: true;
    autoActivated: boolean;
    token?: string;
    trial?: PublicGuestTrialView;
    request: RenewalRequestRecord;
    dispatchedVia: 'resend' | 'webhook' | 'client_mailto_fallback';
} | {
    ok: false;
    status: number;
    code?: string;
    message: string;
}> {
    const email = normalizeEmail(params.email);
    if (!isValidEmail(email)) {
        return { ok: false, status: 400, code: 'INVALID_EMAIL', message: 'لطفاً ایمیل معتبر و واقعی خود را وارد نمایید.' };
    }
    const receiptDataUrl = (params.receiptDataUrl || '').trim();
    if (!receiptDataUrl || receiptDataUrl.length < 10) {
        return {
            ok: false,
            status: 400,
            code: 'RECEIPT_REQUIRED',
            message: 'لطفاً ابتدا تصویر یا فایل فیش پرداختی را بارگذاری فرمایید.',
        };
    }
    if (receiptDataUrl.length > 420000) {
        return {
            ok: false,
            status: 413,
            code: 'RECEIPT_TOO_LARGE',
            message: 'حجم فایل فیش پرداختی بسیار زیاد است. لطفاً تصویر فشرده‌تر انتخاب نمایید.',
        };
    }

    const spec = getPaidPlanSpec(params.plan);
    const store = loadStore();
    const now = Date.now();
    const cleanDev = (params.deviceId || '').trim().slice(0, 128);
    const deviceCategory = resolveDeviceCategory({
        deviceId: cleanDev,
        userAgent: params.userAgent,
        hintedType: params.deviceType,
    });

    // Anti-replay: reject duplicate receipt image or previously verified tracking number
    const receiptHash = crypto.createHash('sha256').update(receiptDataUrl).digest('hex');
    const duplicateImageReq = Object.values(store.renewalRequests).find(
        (r) =>
            r.receiptHash === receiptHash &&
            (r.status === 'auto_activated' || r.status === 'approved' || r.status === 'pending')
    );
    if (duplicateImageReq) {
        return {
            ok: false,
            status: 409,
            code: 'DUPLICATE_RECEIPT',
            message:
                'این تصویر فیش پرداختی قبلاً در سامانه ثبت و استفاده شده است و امکان استفاده مجدد از یک فیش وجود ندارد.',
        };
    }

    const effectiveReceiptRef =
        (params.receiptRef?.trim() || params.verification?.extractedTrackingCode?.trim() || '').slice(0, 120) ||
        undefined;
    if (effectiveReceiptRef && effectiveReceiptRef.replace(/\s+/g, '').length >= 4) {
        const normRef = effectiveReceiptRef.replace(/[\s\-_]/g, '').toLowerCase();
        const duplicateRefReq = Object.values(store.renewalRequests).find(
            (r) =>
                r.receiptRef &&
                r.receiptRef.replace(/[\s\-_]/g, '').toLowerCase() === normRef &&
                (r.status === 'auto_activated' || r.status === 'approved')
        );
        if (duplicateRefReq) {
            return {
                ok: false,
                status: 409,
                code: 'DUPLICATE_TRACKING_CODE',
                message: `شماره پیگیری (${effectiveReceiptRef}) قبلاً برای فعال‌سازی یک اشتراک دیگر ثبت و مصرف شده است.`,
            };
        }
    }

    const existingTrial = store.records[email];
    if (existingTrial && cleanDev) {
        const slotCheck = enforceAndBindDeviceSlot(existingTrial, cleanDev, deviceCategory);
        if (!slotCheck.ok && 'status' in slotCheck) {
            return {
                ok: false,
                status: slotCheck.status,
                code: slotCheck.code,
                message: slotCheck.message,
            };
        }
    } else if (!existingTrial && (!cleanDev || cleanDev.length < 6)) {
        return {
            ok: false,
            status: 400,
            code: 'DEVICE_ID_REQUIRED',
            message: 'شناسه دستگاه برای ثبت اشتراک الزامی است.',
        };
    }

    const guestId = existingTrial?.guestId || deriveGuestId(email);

    const cleanId =
        params.requestId && /^[a-zA-Z0-9_\-]+$/.test(params.requestId)
            ? params.requestId.slice(0, 128)
            : `req_${now}_${crypto.randomBytes(4).toString('hex')}`;

    const isAutoMatched = Boolean(params.verification?.verifiedMatch);
    const verificationSummary =
        (params.verification?.verificationSummary || '').trim().slice(0, 500) ||
        (isAutoMatched
            ? `مبلغ (${formatTomanFa(spec.amountToman)}) و مشخصات حساب مدیر (${PAYMENT_CARD_HOLDER_FA} / ${PAYMENT_CARD_DISPLAY}) تطبیق یافت.`
            : 'درخواست در انتظار بررسی و تأیید دستی مدیر است.');

    let approvedRenewalToken: string | undefined;
    let sessionToken: string | undefined;
    let activeRecord: GuestTrialRecord;

    const prevStatus: 'none' | 'active' | 'expired' | 'suspended' = existingTrial
        ? resolveEffectiveStatus(existingTrial, now)
        : 'none';
    const prevPlan: RenewalPlan | 'none' = existingTrial ? normalizeStoredPlan(existingTrial.plan) : 'none';

    const durationMs = spec.durationDays * MS_PER_DAY;
    const isAdvanceQueue = Boolean(
        existingTrial && existingTrial.status !== 'suspended' && existingTrial.expiresAt > now
    );
    const scheduledStartsAt =
        existingTrial && existingTrial.status !== 'suspended'
            ? Math.max(now, existingTrial.expiresAt)
            : now;
    const scheduledExpiresAt = scheduledStartsAt + durationMs;

    if (isAutoMatched) {
        const nextDeviceIds = existingTrial
            ? [...existingTrial.deviceIds]
            : cleanDev
              ? [cleanDev]
              : [];
        const nextDeviceSlots: Record<string, DeviceCategory> = {
            ...(existingTrial?.deviceSlots || {}),
        };
        if (cleanDev) {
            if (!nextDeviceIds.includes(cleanDev)) nextDeviceIds.push(cleanDev);
            if (!nextDeviceSlots[cleanDev]) nextDeviceSlots[cleanDev] = deviceCategory;
        }

        activeRecord = existingTrial
            ? {
                  ...existingTrial,
                  ownerUid: params.ownerUid?.trim().slice(0, 128) || existingTrial.ownerUid || guestId,
                  fullName: params.fullName?.trim().slice(0, 120) || existingTrial.fullName,
                  expiresAt: scheduledExpiresAt,
                  plan: spec.id,
                  status: 'active',
                  isAutoDeviceTest: false,
                  stopReason: undefined,
                  amountToman: spec.amountToman,
                  approvedByEmail: RENEWAL_CONTACT_EMAIL,
                  renewedAt: now,
                  lastRenewalPlan: spec.id,
                  queuedMonthsCount: isAdvanceQueue ? (existingTrial.queuedMonthsCount || 0) + 1 : 0,
                  queuedStartsAt: isAdvanceQueue
                      ? existingTrial.queuedStartsAt && existingTrial.queuedStartsAt > now
                          ? existingTrial.queuedStartsAt
                          : scheduledStartsAt
                      : undefined,
                  expiryEmailSentAt: undefined,
                  expiryNotice: undefined,
                  deviceIds: nextDeviceIds,
                  deviceSlots: nextDeviceSlots,
              }
            : {
                  guestId,
                  ownerUid: params.ownerUid?.trim().slice(0, 128) || guestId,
                  email,
                  fullName: params.fullName?.trim().slice(0, 120) || undefined,
                  registeredAt: now,
                  expiresAt: scheduledExpiresAt,
                  plan: spec.id,
                  status: 'active',
                  isAutoDeviceTest: false,
                  amountToman: spec.amountToman,
                  approvedByEmail: RENEWAL_CONTACT_EMAIL,
                  deviceIds: nextDeviceIds,
                  deviceSlots: nextDeviceSlots,
                  renewedAt: now,
                  lastRenewalPlan: spec.id,
                  statusHistory: [],
              };

        appendUserHistory(activeRecord, {
            eventType: isAdvanceQueue ? 'queued_advance_renewal' : 'auto_activated',
            previousStatus: prevStatus,
            newStatus: 'active',
            previousPlan: prevPlan,
            newPlan: spec.id,
            amountToman: spec.amountToman,
            expiresAt: activeRecord.expiresAt,
            note: isAdvanceQueue
                ? `ذخیره اشتراک ماه بعد (${spec.labelFa}) با تمدید خودکار و بدون توقف از پایان دوره فعلی — ${verificationSummary}${effectiveReceiptRef ? ` (پیگیری: ${effectiveReceiptRef})` : ''}`
                : `${spec.labelFa} — ${verificationSummary}${effectiveReceiptRef ? ` (پیگیری: ${effectiveReceiptRef})` : ''}`,
            changedBy: 'auto_verification',
            timestamp: now,
        });

        store.records[email] = activeRecord;
        recordConsumedDevice(store, cleanDev);
        approvedRenewalToken = createSignedRenewalToken({
            email,
            plan: spec.id,
            durationDays: spec.durationDays,
        });
        sessionToken = issueSessionToken(activeRecord);
    } else if (!existingTrial) {
        activeRecord = {
            guestId,
            ownerUid: params.ownerUid?.trim().slice(0, 128) || guestId,
            email,
            fullName: params.fullName?.trim().slice(0, 120) || undefined,
            registeredAt: now,
            expiresAt: now,
            plan: 'unsubscribed',
            status: 'expired',
            deviceIds: cleanDev ? [cleanDev] : [],
            deviceSlots: cleanDev ? { [cleanDev]: deviceCategory } : {},
            isAutoDeviceTest: false,
            statusHistory: [],
        };
        appendUserHistory(activeRecord, {
            eventType: 'renewal_submitted',
            previousStatus: 'none',
            newStatus: 'pending',
            previousPlan: 'none',
            newPlan: spec.id,
            amountToman: spec.amountToman,
            expiresAt: now,
            note: `ارسال فیش برای ${spec.labelFa}: ${verificationSummary}`,
            changedBy: email,
            timestamp: now,
        });
        store.records[email] = activeRecord;
        recordConsumedDevice(store, cleanDev);
    } else {
        activeRecord = existingTrial;
        if (params.fullName?.trim() && !activeRecord.fullName) {
            activeRecord.fullName = params.fullName.trim().slice(0, 120);
        }
        appendUserHistory(activeRecord, {
            eventType: 'renewal_submitted',
            previousStatus: prevStatus,
            newStatus: 'pending',
            previousPlan: prevPlan,
            newPlan: spec.id,
            amountToman: spec.amountToman,
            expiresAt: activeRecord.expiresAt,
            note: isAdvanceQueue
                ? `ثبت درخواست ذخیره اشتراک ماه بعد (${spec.labelFa}) پیش از انقضای دوره فعلی: ${verificationSummary}`
                : `ارسال فیش برای ${spec.labelFa}: ${verificationSummary}`,
            changedBy: email,
            timestamp: now,
        });
        store.records[email] = activeRecord;
        recordConsumedDevice(store, cleanDev);
    }

    const requestRecord: RenewalRequestRecord = {
        id: cleanId,
        ownerUid: params.ownerUid?.trim().slice(0, 128) || existingTrial?.ownerUid || guestId,
        guestId,
        email,
        fullName: params.fullName?.trim().slice(0, 120) || existingTrial?.fullName,
        plan: spec.id,
        planLabelFa: spec.labelFa,
        durationDays: spec.durationDays,
        amountToman: spec.amountToman,
        isAdvanceQueue,
        scheduledStartsAt,
        scheduledExpiresAt,
        receiptRef: effectiveReceiptRef,
        receiptHash,
        receiptFileName: (params.receiptFileName || 'receipt.jpg').slice(0, 180),
        receiptMimeType: (params.receiptMimeType || 'image/jpeg').slice(0, 80),
        receiptDataUrl,
        note: params.note?.trim().slice(0, 500) || undefined,
        status: isAutoMatched ? 'auto_activated' : 'pending',
        autoActivated: isAutoMatched,
        verificationSummary,
        approvedRenewalToken,
        approvedByEmail: isAutoMatched ? RENEWAL_CONTACT_EMAIL : undefined,
        createdAt: now,
        updatedAt: now,
    };

    const subject = isAutoMatched
        ? isAdvanceQueue
            ? `✅ اشتراک ماه بعد ذخیره و زمان‌بندی شد: ${spec.labelFa} (${formatTomanFa(spec.amountToman)}) - ${email}`
            : `✅ تمدید خودکار فعال شد: ${spec.labelFa} (${formatTomanFa(spec.amountToman)}) - ${email}`
        : isAdvanceQueue
          ? `درخواست ذخیره اشتراک ماه بعد (${spec.labelFa} - ${formatTomanFa(spec.amountToman)}) - ${email}`
          : `درخواست تمدید ${spec.labelFa} (${formatTomanFa(spec.amountToman)}) - ${email}`;
    const bodyText = [
        isAutoMatched
            ? `تمدید اشتراک زیر پس از تطبیق خودکار مبلغ و مشخصات حساب (${PAYMENT_BANK_NAME_FA} ${PAYMENT_CARD_DISPLAY} به نام ${PAYMENT_CARD_HOLDER_FA}) به‌صورت فوری فعال و ثبت گردید:`
            : `درخواست جدید تمدید اشتراک در سامانه «خِرَدیار هوشمند» ثبت شد و نیازمند بررسی مدیر است:`,
        `- ایمیل کاربر مهمان: ${email}`,
        requestRecord.fullName ? `- نام کاربر: ${requestRecord.fullName}` : '',
        `- طرح انتخابی: ${spec.labelFa}`,
        isAdvanceQueue
            ? `- نوع تمدید: ذخیره پیش‌هنگام ماه بعد (تمدید پیوسته و بدون توقف از ${new Date(scheduledStartsAt).toLocaleDateString('fa-IR')})`
            : '',
        `- مبلغ تعرفه: ${formatTomanFa(spec.amountToman)}`,
        `- کارت مقصد: ${PAYMENT_CARD_DISPLAY} (${PAYMENT_BANK_NAME_FA} — به نام ${PAYMENT_CARD_HOLDER_FA})`,
        `- نتیجه تطبیق خودکار فیش: ${verificationSummary}`,
        `- شماره پیگیری فیش: ${requestRecord.receiptRef || 'ثبت نشده'}`,
        `- فایل فیش قابل پیش‌نمایش در پنل مدیر: ${requestRecord.receiptFileName}`,
        requestRecord.note ? `- توضیحات کاربر: ${requestRecord.note}` : '',
        ``,
        isAutoMatched
            ? `در صورت عدم تأیید فیش پرداختی، در پنل مدیریت بخش «درخواست‌های تمدید و فیش‌های پرداختی دریافتی» می‌توانید تصویر فیش را پیش‌نمایش کرده و تنها با کلیک روی «توقف تمدید»، اشتراک کاربر را فوراً متوقف و علت را برای کاربر ایمیل نمایید.`
            : `برای فعال‌سازی یا رد این درخواست، وارد پنل مدیریت لینک مهمان شوید.`,
    ]
        .filter(Boolean)
        .join('\n');

    const dataUrlMatch = /^data:([^;]+);base64,(.+)$/i.exec(receiptDataUrl);
    const emailAttachments = dataUrlMatch
        ? [
              {
                  filename: requestRecord.receiptFileName || 'receipt.jpg',
                  contentBase64: dataUrlMatch[2],
                  mimeType: dataUrlMatch[1] || requestRecord.receiptMimeType,
              },
          ]
        : undefined;

    const dispatchedVia = await dispatchEmailNotification({
        to: [RENEWAL_CONTACT_EMAIL],
        replyTo: email,
        subject,
        text: bodyText,
        event: isAutoMatched ? 'renewal_auto_activated' : 'renewal_request_submitted',
        attachments: emailAttachments,
        metadata: {
            requestId: cleanId,
            guestEmail: email,
            plan: spec.id,
            amountToman: spec.amountToman,
            autoActivated: isAutoMatched,
            isAdvanceQueue,
        },
    });

    requestRecord.emailDispatchProvider = dispatchedVia;
    store.renewalRequests[cleanId] = requestRecord;
    saveStore(store);

    return {
        ok: true,
        autoActivated: isAutoMatched,
        token: sessionToken,
        trial: isAutoMatched ? toPublicView(activeRecord, now) : undefined,
        request: requestRecord,
        dispatchedVia,
    };
}

export function listRenewalRequestsForEmail(email: string): RenewalRequestRecord[] {
    const clean = normalizeEmail(email);
    const store = loadStore();
    return Object.values(store.renewalRequests)
        .filter((r) => r.email === clean)
        .sort((a, b) => b.createdAt - a.createdAt);
}

export function listAllRenewalRequests(): RenewalRequestRecord[] {
    const store = loadStore();
    return Object.values(store.renewalRequests).sort((a, b) => b.createdAt - a.createdAt);
}

export async function approveRenewalRequest(params: {
    requestId?: string;
    email?: string;
    fullName?: string;
    plan?: string;
    reviewedByEmail?: string;
}): Promise<{
    ok: true;
    trial: PublicGuestTrialView;
    request?: RenewalRequestRecord;
    approvedRenewalToken: string;
} | {
    ok: false;
    status: number;
    message: string;
}> {
    const store = loadStore();
    const now = Date.now();

    let targetReq: RenewalRequestRecord | undefined;
    if (params.requestId && store.renewalRequests[params.requestId]) {
        targetReq = store.renewalRequests[params.requestId];
    }

    const email = normalizeEmail(params.email || targetReq?.email || '');
    if (!isValidEmail(email)) {
        return { ok: false, status: 400, message: 'ایمیل معتبر برای تأیید تمدید یافت نشد.' };
    }

    const spec = getPaidPlanSpec(params.plan || targetReq?.plan || 'monthly_1m');
    const durationMs = spec.durationDays * MS_PER_DAY;
    const reviewer = normalizeEmail(params.reviewedByEmail || RENEWAL_CONTACT_EMAIL);
    const cleanFullName = (params.fullName || targetReq?.fullName || '').trim().slice(0, 120) || undefined;

    let record = store.records[email];
    const prevStatus: 'none' | 'active' | 'expired' | 'suspended' = record
        ? resolveEffectiveStatus(record, now)
        : 'none';
    const prevPlan: RenewalPlan | 'none' = record ? normalizeStoredPlan(record.plan) : 'none';
    const isAdvanceQueue = Boolean(record && record.status !== 'suspended' && record.expiresAt > now);
    const scheduledStartsAt = record && record.status !== 'suspended' ? Math.max(now, record.expiresAt) : now;

    if (!record) {
        record = {
            guestId: targetReq?.guestId || deriveGuestId(email),
            ownerUid: targetReq?.ownerUid,
            email,
            fullName: cleanFullName,
            registeredAt: now,
            expiresAt: now + durationMs,
            plan: spec.id,
            status: 'active',
            isAutoDeviceTest: false,
            amountToman: spec.amountToman,
            approvedByEmail: reviewer,
            deviceIds: [],
            renewedAt: now,
            lastRenewalPlan: spec.id,
            statusHistory: [],
        };
    } else {
        const baseTime = record.status === 'suspended' ? now : Math.max(now, record.expiresAt);
        if (cleanFullName) record.fullName = cleanFullName;
        record.expiresAt = baseTime + durationMs;
        record.plan = spec.id;
        record.status = 'active';
        record.isAutoDeviceTest = false;
        record.stopReason = undefined;
        record.amountToman = spec.amountToman;
        record.approvedByEmail = reviewer;
        record.renewedAt = now;
        record.lastRenewalPlan = spec.id;
        if (isAdvanceQueue) {
            record.queuedMonthsCount = (record.queuedMonthsCount || 0) + 1;
            record.queuedStartsAt =
                record.queuedStartsAt && record.queuedStartsAt > now ? record.queuedStartsAt : scheduledStartsAt;
        }
        record.expiryEmailSentAt = undefined;
        record.expiryNotice = undefined;
    }

    appendUserHistory(record, {
        eventType: isAdvanceQueue ? 'queued_advance_renewal' : 'approved',
        previousStatus: prevStatus,
        newStatus: 'active',
        previousPlan: prevPlan,
        newPlan: spec.id,
        amountToman: spec.amountToman,
        expiresAt: record.expiresAt,
        note: isAdvanceQueue
            ? `تأیید و ذخیره اشتراک ماه بعد (${spec.labelFa}) توسط مدیر — تداوم خودکار بدون وقفه از ${new Date(scheduledStartsAt).toLocaleDateString('fa-IR')}${targetReq?.receiptRef ? ` (پیگیری: ${targetReq.receiptRef})` : ''}`
            : targetReq?.receiptRef
              ? `تأیید و فعال‌سازی ${spec.labelFa} توسط مدیر (پیگیری: ${targetReq.receiptRef})`
              : `تأیید و فعال‌سازی مستقیم ${spec.labelFa} توسط مدیر`,
        changedBy: reviewer,
        timestamp: now,
    });

    store.records[email] = record;

    const approvedRenewalToken = createSignedRenewalToken({
        email,
        plan: spec.id,
        durationDays: spec.durationDays,
    });

    if (targetReq) {
        targetReq.status = 'approved';
        targetReq.stopReason = undefined;
        targetReq.approvedByEmail = reviewer;
        targetReq.approvedRenewalToken = approvedRenewalToken;
        targetReq.updatedAt = now;
        store.renewalRequests[targetReq.id] = targetReq;
    }

    // Also resolve any remaining pending requests for this user if they match
    Object.values(store.renewalRequests).forEach((req) => {
        if (req.email === email && req.status === 'pending' && req.id !== targetReq?.id) {
            req.status = 'approved';
            req.approvedByEmail = reviewer;
            req.approvedRenewalToken = approvedRenewalToken;
            req.updatedAt = now;
        }
    });

    saveStore(store);

    // Notify guest immediately if email service is configured
    void dispatchEmailNotification({
        to: [email],
        replyTo: RENEWAL_CONTACT_EMAIL,
        subject: `تأیید و فعال‌سازی آنی اشتراک «خِرَدیار هوشمند» (${spec.labelFa})`,
        text: [
            `کاربر گرامی (${email})،`,
            ``,
            `رسید پرداختی شما توسط مدیریت تأیید شد و اشتراک «${spec.labelFa}» هم‌اکنون به‌صورت آنی بر روی حساب شما فعال گردید.`,
            `تاریخ انقضای جدید: ${new Date(record.expiresAt).toLocaleDateString('fa-IR')}`,
            ``,
            `اپلیکیشن شما به‌صورت خودکار بازگشایی شده است. با سپاس — مدیریت خِرَدیار هوشمند`,
        ].join('\n'),
        event: 'renewal_approved',
        metadata: { email, plan: spec.id, expiresAt: record.expiresAt },
    });

    return {
        ok: true,
        trial: toPublicView(record, now),
        request: targetReq,
        approvedRenewalToken,
    };
}

export async function stopRenewalSubscription(params: {
    requestId?: string;
    email?: string;
    reason: string;
    reviewedByEmail?: string;
}): Promise<{
    ok: true;
    trial: PublicGuestTrialView;
    request?: RenewalRequestRecord;
    dispatchedVia: 'resend' | 'webhook' | 'client_mailto_fallback';
    guestMailtoHref: string;
} | {
    ok: false;
    status: number;
    message: string;
}> {
    const cleanReason = (params.reason || '').trim().slice(0, 500);
    if (cleanReason.length < 3) {
        return {
            ok: false,
            status: 400,
            message: 'لطفاً علت توقف اشتراک/تمدید را جهت ارسال برای کاربر وارد فرمایید.',
        };
    }

    const store = loadStore();
    const now = Date.now();
    const targetReq =
        params.requestId && store.renewalRequests[params.requestId]
            ? store.renewalRequests[params.requestId]
            : undefined;
    const email = normalizeEmail(params.email || targetReq?.email || '');
    if (!isValidEmail(email)) {
        return { ok: false, status: 400, message: 'ایمیل معتبر مهمان برای توقف اشتراک یافت نشد.' };
    }

    const reviewer = normalizeEmail(params.reviewedByEmail || RENEWAL_CONTACT_EMAIL);
    let record = store.records[email];
    const prevStatus: 'none' | 'active' | 'expired' | 'suspended' = record
        ? resolveEffectiveStatus(record, now)
        : 'none';
    const prevPlan: RenewalPlan | 'none' = record ? normalizeStoredPlan(record.plan) : 'none';

    if (!record) {
        record = {
            guestId: targetReq?.guestId || deriveGuestId(email),
            ownerUid: targetReq?.ownerUid,
            email,
            fullName: targetReq?.fullName,
            registeredAt: now,
            expiresAt: now,
            plan: targetReq?.plan || 'unsubscribed',
            status: 'suspended',
            stopReason: cleanReason,
            approvedByEmail: reviewer,
            deviceIds: [],
            statusHistory: [],
        };
    } else {
        record.status = 'suspended';
        record.stopReason = cleanReason;
        record.expiresAt = Math.max(record.registeredAt, Math.min(record.expiresAt, now));
        record.approvedByEmail = reviewer;
    }

    appendUserHistory(record, {
        eventType: 'suspended',
        previousStatus: prevStatus,
        newStatus: 'suspended',
        previousPlan: prevPlan,
        newPlan: normalizeStoredPlan(record.plan),
        amountToman: record.amountToman,
        expiresAt: record.expiresAt,
        note: `توقف اشتراک توسط مدیر — علت: ${cleanReason}`,
        changedBy: reviewer,
        timestamp: now,
    });
    store.records[email] = record;

    if (targetReq) {
        targetReq.status = 'suspended';
        targetReq.stopReason = cleanReason;
        targetReq.approvedByEmail = reviewer;
        targetReq.updatedAt = now;
        store.renewalRequests[targetReq.id] = targetReq;
    }

    // Mark active/auto_activated renewal requests for same user as suspended too when halting
    Object.values(store.renewalRequests).forEach((req) => {
        if (
            req.email === email &&
            req.id !== targetReq?.id &&
            (req.status === 'auto_activated' || req.status === 'approved' || req.status === 'pending')
        ) {
            req.status = 'suspended';
            req.stopReason = cleanReason;
            req.approvedByEmail = reviewer;
            req.updatedAt = now;
        }
    });

    const subject = `توقف موقت اشتراک و عدم تأیید فیش پرداختی در «خِرَدیار هوشمند»`;
    const bodyText = [
        `کاربر گرامی (${email})،`,
        ``,
        `پس از بررسی رسید/فیش پرداختی توسط مدیریت سامانه «خِرَدیار هوشمند»، اشتراک شما متوقف و مسدود گردید.`,
        ``,
        `علت توقف تمدید از سوی مدیر:`,
        cleanReason,
        ``,
        `برای فعال‌سازی مجدد، لطفاً مبلغ تعرفه انتخابی را منحصراً به شماره کارت ${PAYMENT_CARD_DISPLAY} (${PAYMENT_BANK_NAME_FA} — به نام ${PAYMENT_CARD_HOLDER_FA}) واریز نموده و تصویر خوانای فیش پرداختی را مجدداً در صفحه قفل اپلیکیشن بارگذاری فرمایید.`,
        `پشتیبانی مدیریت: ${RENEWAL_CONTACT_EMAIL}`,
    ].join('\n');

    const dispatchedVia = await dispatchEmailNotification({
        to: [email],
        replyTo: RENEWAL_CONTACT_EMAIL,
        subject,
        text: bodyText,
        event: 'renewal_stopped',
        metadata: { email, requestId: targetReq?.id, reason: cleanReason },
    });

    const guestMailtoHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
        subject
    )}&body=${encodeURIComponent(bodyText)}`;

    saveStore(store);

    return {
        ok: true,
        trial: toPublicView(record, now),
        request: targetReq,
        dispatchedVia,
        guestMailtoHref,
    };
}

export function rejectRenewalRequest(
    requestId: string,
    reviewedByEmail?: string
): RenewalRequestRecord | null {
    const store = loadStore();
    const req = store.renewalRequests[requestId];
    if (!req) return null;
    const now = Date.now();
    const reviewer = normalizeEmail(reviewedByEmail || RENEWAL_CONTACT_EMAIL);
    req.status = 'rejected';
    req.approvedByEmail = reviewer;
    req.updatedAt = now;
    store.renewalRequests[requestId] = req;

    const userRec = store.records[req.email];
    if (userRec) {
        appendUserHistory(userRec, {
            eventType: 'rejected',
            previousStatus: 'pending',
            newStatus: 'rejected',
            previousPlan: normalizeStoredPlan(userRec.plan),
            newPlan: normalizeStoredPlan(req.plan),
            amountToman: req.amountToman,
            expiresAt: userRec.expiresAt,
            note: `رد درخواست تمدید ${req.planLabelFa}`,
            changedBy: reviewer,
            timestamp: now,
        });
        store.records[req.email] = userRec;
    }
    saveStore(store);
    return req;
}

/**
 * Hydrates the server JSON store from persistent Firestore cloud records after server restarts.
 */
export function hydrateStoreFromCloud(params: {
    trials?: Array<Partial<GuestTrialInfo>>;
    renewalRequests?: Array<Partial<RenewalRequestRecord>>;
}): { mergedTrials: number; mergedRequests: number } {
    const store = loadStore();
    let mergedTrials = 0;
    let mergedRequests = 0;

    if (Array.isArray(params.trials)) {
        for (const t of params.trials) {
            if (!t.email || !isValidEmail(t.email)) continue;
            const email = normalizeEmail(t.email);
            const existing = store.records[email];
            const incomingExpiresAt = Number(t.expiresAt) || 0;
            const incomingRegisteredAt = Number(t.registeredAt) || Date.now();
            const incomingPlan = normalizeStoredPlan(t.plan);

            if (!existing) {
                const boundedDevs: string[] = [];
                const slots: Record<string, DeviceCategory> = {};
                let dCount = 0;
                let mCount = 0;
                for (const rawDev of Array.isArray(t.deviceIds) ? t.deviceIds : []) {
                    const cleanDev = String(rawDev || '').trim().slice(0, 128);
                    if (!cleanDev || boundedDevs.includes(cleanDev)) continue;
                    const cat = getDeviceSlotCategory(cleanDev, t.deviceSlots);
                    if (cat === 'desktop' && dCount < MAX_DESKTOP_DEVICES) {
                        boundedDevs.push(cleanDev);
                        slots[cleanDev] = 'desktop';
                        dCount++;
                    } else if (cat === 'mobile' && mCount < MAX_MOBILE_DEVICES) {
                        boundedDevs.push(cleanDev);
                        slots[cleanDev] = 'mobile';
                        mCount++;
                    }
                }
                store.records[email] = {
                    guestId: t.guestId || deriveGuestId(email),
                    ownerUid: t.ownerUid,
                    email,
                    fullName: t.fullName,
                    registeredAt: incomingRegisteredAt,
                    expiresAt: incomingExpiresAt || incomingRegisteredAt,
                    plan: incomingPlan,
                    status: t.status,
                    stopReason: t.stopReason,
                    amountToman: t.amountToman,
                    approvedByEmail: t.approvedByEmail,
                    deviceIds: boundedDevs,
                    deviceSlots: slots,
                    statusHistory: Array.isArray(t.statusHistory) ? mergeHistoryLists(t.statusHistory, []) : [],
                };
                mergedTrials++;
            } else {
                let updated = false;
                if (t.fullName && !existing.fullName) {
                    existing.fullName = t.fullName;
                    updated = true;
                }
                if (Array.isArray(t.statusHistory) && t.statusHistory.length > 0) {
                    const mergedHist = mergeHistoryLists(existing.statusHistory, t.statusHistory);
                    if (mergedHist.length !== (existing.statusHistory?.length || 0)) {
                        existing.statusHistory = mergedHist;
                        updated = true;
                    }
                }
                if (t.status === 'suspended' && existing.status !== 'suspended') {
                    existing.status = 'suspended';
                    existing.stopReason = t.stopReason || existing.stopReason;
                    existing.expiresAt = Math.max(
                        existing.registeredAt,
                        Math.min(existing.expiresAt, incomingExpiresAt || Date.now())
                    );
                    updated = true;
                } else if (incomingExpiresAt > existing.expiresAt && existing.status !== 'suspended') {
                    existing.expiresAt = incomingExpiresAt;
                    existing.plan = incomingPlan;
                    existing.status = t.status || 'active';
                    existing.stopReason = undefined;
                    existing.expiryEmailSentAt = undefined;
                    existing.expiryNotice = undefined;
                    updated = true;
                }
                if (t.ownerUid && !existing.ownerUid) {
                    existing.ownerUid = t.ownerUid;
                    updated = true;
                }
                if (typeof t.amountToman === 'number' && !existing.amountToman) {
                    existing.amountToman = t.amountToman;
                    updated = true;
                }
                if (Array.isArray(t.deviceIds) && t.deviceIds.length > 0) {
                    let changedDevs = false;
                    for (const rawDev of t.deviceIds) {
                        const cleanDev = String(rawDev || '').trim().slice(0, 128);
                        if (!cleanDev) continue;
                        const cat = getDeviceSlotCategory(cleanDev, t.deviceSlots);
                        const res = enforceAndBindDeviceSlot(existing, cleanDev, cat);
                        if (res.ok && res.modified) changedDevs = true;
                    }
                    if (changedDevs) updated = true;
                }
                if (updated) {
                    store.records[email] = existing;
                    mergedTrials++;
                }
            }
        }
    }

    if (Array.isArray(params.renewalRequests)) {
        for (const r of params.renewalRequests) {
            if (!r.id || !r.email || !isValidEmail(r.email)) continue;
            const id = String(r.id);
            const email = normalizeEmail(r.email);
            const spec = getPaidPlanSpec(r.plan);
            const existing = store.renewalRequests[id];
            const validCloudStatus =
                r.status === 'auto_activated' ||
                r.status === 'approved' ||
                r.status === 'rejected' ||
                r.status === 'suspended'
                    ? r.status
                    : 'pending';
            if (!existing) {
                store.renewalRequests[id] = {
                    id,
                    ownerUid: r.ownerUid,
                    guestId: r.guestId || deriveGuestId(email),
                    email,
                    fullName: r.fullName,
                    plan: spec.id,
                    planLabelFa: r.planLabelFa || spec.labelFa,
                    durationDays: spec.durationDays,
                    amountToman: spec.amountToman,
                    receiptRef: r.receiptRef,
                    receiptFileName: r.receiptFileName || 'receipt.jpg',
                    receiptMimeType: r.receiptMimeType || 'image/jpeg',
                    receiptDataUrl: r.receiptDataUrl || '',
                    note: r.note,
                    status: validCloudStatus,
                    autoActivated: r.autoActivated,
                    verificationSummary: r.verificationSummary,
                    stopReason: r.stopReason,
                    approvedRenewalToken: r.approvedRenewalToken,
                    approvedByEmail: r.approvedByEmail,
                    createdAt: Number(r.createdAt) || Date.now(),
                    updatedAt: Number(r.updatedAt) || Date.now(),
                };
                mergedRequests++;
            } else if (existing.status !== validCloudStatus && validCloudStatus !== 'pending') {
                existing.status = validCloudStatus;
                existing.stopReason = r.stopReason || existing.stopReason;
                existing.verificationSummary = r.verificationSummary || existing.verificationSummary;
                existing.approvedRenewalToken = r.approvedRenewalToken || existing.approvedRenewalToken;
                existing.approvedByEmail = r.approvedByEmail || existing.approvedByEmail;
                existing.updatedAt = Number(r.updatedAt) || Date.now();
                store.renewalRequests[id] = existing;
                mergedRequests++;
            }
        }
    }

    if (mergedTrials > 0 || mergedRequests > 0) {
        saveStore(store);
    }
    return { mergedTrials, mergedRequests };
}

/**
 * Reconciles a verified Google Firebase user session against the authoritative cloud Firestore
 * trial/subscription state and enforces strict 1-desktop + 1-mobile + anti-trial-farming rules
 * across every Remix, PWA, and public Cloud Run container.
 */
export async function reconcileVerifiedGoogleUserSession(params: {
    uid: string;
    email: string;
    fullName?: string;
    cloudTrial?: Partial<GuestTrialInfo> | null;
    deviceId?: string;
    deviceType?: string;
    userAgent?: string;
}): Promise<
    | {
          ok: true;
          token: string;
          trial: PublicGuestTrialView;
          isExisting: boolean;
      }
    | {
          ok: false;
          status: number;
          code: string;
          message: string;
          trial?: PublicGuestTrialView;
      }
> {
    const email = normalizeEmail(params.email);
    if (!isValidEmail(email)) {
        return {
            ok: false,
            status: 400,
            code: 'INVALID_EMAIL',
            message: 'نشانی ایمیل گوگل معتبر نیست.',
        };
    }

    const cleanUid = (params.uid || '').trim().slice(0, 128) || undefined;
    const cleanFullName = (params.fullName || '').trim().slice(0, 120) || undefined;
    const cleanDeviceId = (params.deviceId || '').trim().slice(0, 128);
    const deviceCategory = resolveDeviceCategory({
        deviceId: cleanDeviceId,
        userAgent: params.userAgent,
        hintedType: params.deviceType,
    });

    if (!cleanDeviceId || cleanDeviceId.length < 6) {
        return {
            ok: false,
            status: 400,
            code: 'DEVICE_ID_REQUIRED',
            message:
                'شناسه معتبر دستگاه برای احراز محدودیت (حداکثر ۱ لپ‌تاپ/رایانه و ۱ موبایل) الزامی است. لطفاً صفحه را بازآوری نمایید.',
        };
    }

    const store = loadStore();
    const now = Date.now();
    const existing = store.records[email];
    const cloud = params.cloudTrial && typeof params.cloudTrial === 'object' ? params.cloudTrial : null;

    if (!existing && !cloud) {
        const newRecord: GuestTrialRecord = {
            guestId: deriveGuestId(email),
            ownerUid: cleanUid,
            email,
            fullName: cleanFullName,
            registeredAt: now,
            expiresAt: now,
            plan: 'unsubscribed',
            status: 'expired',
            deviceIds: [cleanDeviceId],
            deviceSlots: { [cleanDeviceId]: deviceCategory },
            isAutoDeviceTest: false,
            statusHistory: [],
        };
        appendUserHistory(newRecord, {
            eventType: 'registered_free',
            previousStatus: 'none',
            newStatus: 'expired',
            previousPlan: 'none',
            newPlan: 'unsubscribed',
            expiresAt: now,
            note: `ثبت‌نام با حساب گوگل بدون اشتراک پولی (دسترسی آزاد روزانه — ${deviceCategory === 'mobile' ? 'موبایل' : 'رایانه/لپ‌تاپ'})`,
            changedBy: email,
            timestamp: now,
        });
        store.records[email] = newRecord;
        recordConsumedDevice(store, cleanDeviceId);
        saveStore(store);

        return {
            ok: true,
            token: issueSessionToken(newRecord),
            trial: toPublicView(newRecord, now),
            isExisting: false,
        };
    }

    // Reconcile existing local record with authoritative cloud record (never resetting expired/suspended state on Remix!)
    const cloudReg = cloud && Number(cloud.registeredAt) > 0 ? Number(cloud.registeredAt) : 0;
    const cloudExp = cloud && Number(cloud.expiresAt) > 0 ? Number(cloud.expiresAt) : 0;
    const cloudPlan = cloud?.plan ? normalizeStoredPlan(cloud.plan) : undefined;

    let record: GuestTrialRecord;
    if (!existing && cloud) {
        const boundedDevs: string[] = [];
        const slots: Record<string, DeviceCategory> = {};
        let dCount = 0;
        let mCount = 0;
        for (const rawDev of Array.isArray(cloud.deviceIds) ? cloud.deviceIds : []) {
            const dev = String(rawDev || '').trim().slice(0, 128);
            if (!dev || boundedDevs.includes(dev)) continue;
            const cat = getDeviceSlotCategory(dev, cloud.deviceSlots);
            if (cat === 'desktop' && dCount < MAX_DESKTOP_DEVICES) {
                boundedDevs.push(dev);
                slots[dev] = 'desktop';
                dCount++;
            } else if (cat === 'mobile' && mCount < MAX_MOBILE_DEVICES) {
                boundedDevs.push(dev);
                slots[dev] = 'mobile';
                mCount++;
            }
        }

        const regAt = cloudReg || now;
        const expAt = cloudExp || regAt;
        record = {
            guestId: cloud.guestId || deriveGuestId(email),
            ownerUid: cleanUid || cloud.ownerUid,
            email,
            fullName: cleanFullName || cloud.fullName,
            registeredAt: regAt,
            expiresAt: expAt,
            plan: cloudPlan || 'unsubscribed',
            status: cloud.status === 'suspended' ? 'suspended' : now >= expAt ? 'expired' : 'active',
            stopReason: cloud.stopReason,
            amountToman: cloud.amountToman,
            approvedByEmail: cloud.approvedByEmail,
            deviceIds: boundedDevs,
            deviceSlots: slots,
            isAutoDeviceTest: false,
            statusHistory: Array.isArray(cloud.statusHistory) ? mergeHistoryLists(cloud.statusHistory, []) : [],
        };
    } else {
        record = { ...(existing as GuestTrialRecord) };
        if (cleanUid && !record.ownerUid) {
            record.ownerUid = cleanUid;
        } else if (cloud?.ownerUid && !record.ownerUid) {
            record.ownerUid = cloud.ownerUid;
        }
        if (cleanFullName && !record.fullName) {
            record.fullName = cleanFullName;
        } else if (cloud?.fullName && !record.fullName) {
            record.fullName = cloud.fullName;
        }
        if (cloudReg > 0 && cloudReg < record.registeredAt) {
            record.registeredAt = cloudReg;
        }

        if (cloud?.status === 'suspended') {
            record.status = 'suspended';
            record.stopReason = cloud.stopReason || record.stopReason;
            if (cloudExp > 0) {
                record.expiresAt = Math.max(record.registeredAt, Math.min(record.expiresAt, cloudExp));
            }
        } else if (cloud && record.status === 'suspended' && cloud.status === 'active' && cloudExp > now) {
            // Admin lifted suspension or renewed subscription in Firestore
            record.status = 'active';
            record.stopReason = undefined;
            record.expiresAt = cloudExp;
            if (cloudPlan) record.plan = cloudPlan;
            record.expiryEmailSentAt = undefined;
            record.expiryNotice = undefined;
        } else if (cloud && cloudExp > record.expiresAt && record.status !== 'suspended') {
            record.expiresAt = cloudExp;
            if (cloudPlan) record.plan = cloudPlan;
            record.status = now >= cloudExp ? 'expired' : 'active';
            record.stopReason = undefined;
            record.expiryEmailSentAt = undefined;
            record.expiryNotice = undefined;
        }

        if (typeof cloud?.amountToman === 'number' && !record.amountToman) {
            record.amountToman = cloud.amountToman;
        }
        if (cloud?.approvedByEmail && !record.approvedByEmail) {
            record.approvedByEmail = cloud.approvedByEmail;
        }

        if (Array.isArray(cloud?.deviceIds)) {
            for (const rawDev of cloud.deviceIds) {
                const dev = String(rawDev || '').trim().slice(0, 128);
                if (!dev) continue;
                const cat = getDeviceSlotCategory(dev, cloud.deviceSlots);
                enforceAndBindDeviceSlot(record, dev, cat);
            }
        }
    }

    // Strictly enforce 1 Desktop + 1 Mobile slot limit for the current requesting device
    const slotCheck = enforceAndBindDeviceSlot(record, cleanDeviceId, deviceCategory);
    if (!slotCheck.ok && 'status' in slotCheck) {
        store.records[email] = record;
        saveStore(store);
        return {
            ok: false,
            status: slotCheck.status,
            code: slotCheck.code,
            message: slotCheck.message,
            trial: toPublicView(record, now),
        };
    }

    recordConsumedDevice(store, cleanDeviceId);
    store.records[email] = record;
    saveStore(store);

    if (now >= record.expiresAt && record.status !== 'suspended') {
        await ensureExpiryNoticeRecorded(record, store);
    }

    return {
        ok: true,
        token: issueSessionToken(record),
        trial: toPublicView(record, now),
        isExisting: true,
    };
}

export function verifyAdminSecretHeader(headerVal: string | undefined): boolean {
    const expected = (process.env.ADMIN_RENEWAL_KEY || '').trim();
    if (!expected || !headerVal) return false;
    const supplied = headerVal.replace(/^Bearer\s+/i, '').trim();
    const a = Buffer.from(supplied, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

/**
 * Lists all registered guest trial accounts (newest first) for Owner dashboard
 */
export function listAllGuestTrials(): PublicGuestTrialView[] {
    const store = loadStore();
    const now = Date.now();
    return Object.values(store.records)
        .sort((a, b) => b.registeredAt - a.registeredAt)
        .map((r) => toPublicView(r, now));
}

/**
 * Owner-side helper to activate any paid subscription plan directly without a receipt
 */
export function ownerActivatePaidPlan(params: {
    email: string;
    fullName?: string;
    plan?: string;
    changedBy?: string;
}): PublicGuestTrialView {
    const email = normalizeEmail(params.email);
    const now = Date.now();
    const spec = getPaidPlanSpec(params.plan || 'monthly_1m');
    const expiresAt = now + spec.durationDays * MS_PER_DAY;
    const store = loadStore();
    const existing = store.records[email];
    const cleanName = params.fullName?.trim().slice(0, 120) || undefined;
    const prevStatus: 'none' | 'active' | 'expired' | 'suspended' = existing
        ? resolveEffectiveStatus(existing, now)
        : 'none';
    const prevPlan: RenewalPlan | 'none' = existing ? normalizeStoredPlan(existing.plan) : 'none';

    const record: GuestTrialRecord = existing
        ? {
              ...existing,
              fullName: cleanName || existing.fullName,
              expiresAt,
              plan: spec.id,
              status: 'active',
              stopReason: undefined,
              amountToman: spec.amountToman,
              approvedByEmail: params.changedBy || RENEWAL_CONTACT_EMAIL,
              renewedAt: now,
              lastRenewalPlan: spec.id,
              queuedMonthsCount: 0,
              queuedStartsAt: undefined,
              expiryEmailSentAt: undefined,
              expiryNotice: undefined,
          }
        : {
              guestId: deriveGuestId(email),
              email,
              fullName: cleanName,
              registeredAt: now,
              expiresAt,
              plan: spec.id,
              status: 'active',
              amountToman: spec.amountToman,
              approvedByEmail: params.changedBy || RENEWAL_CONTACT_EMAIL,
              deviceIds: [],
              isAutoDeviceTest: false,
              renewedAt: now,
              lastRenewalPlan: spec.id,
              statusHistory: [],
          };

    appendUserHistory(record, {
        eventType: 'approved',
        previousStatus: prevStatus,
        newStatus: 'active',
        previousPlan: prevPlan,
        newPlan: spec.id,
        amountToman: spec.amountToman,
        expiresAt,
        note: `فعال‌سازی مستقیم ${spec.labelFa} توسط مدیر سایت`,
        changedBy: params.changedBy || RENEWAL_CONTACT_EMAIL,
        timestamp: now,
    });

    store.records[email] = record;
    saveStore(store);
    return toPublicView(record, now);
}

export function ownerUpdateGuestProfile(params: {
    email: string;
    fullName?: string;
    changedBy?: string;
}): PublicGuestTrialView | null {
    const email = normalizeEmail(params.email);
    if (!isValidEmail(email)) return null;
    const store = loadStore();
    const existing = store.records[email];
    if (!existing) return null;
    const now = Date.now();
    const cleanName = (params.fullName || '').trim().slice(0, 120) || undefined;
    const prevName = existing.fullName || '—';
    existing.fullName = cleanName;
    const effStatus = resolveEffectiveStatus(existing, now);
    const effPlan = normalizeStoredPlan(existing.plan);
    appendUserHistory(existing, {
        eventType: 'profile_updated',
        previousStatus: effStatus,
        newStatus: effStatus,
        previousPlan: effPlan,
        newPlan: effPlan,
        expiresAt: existing.expiresAt,
        note: `بروزرسانی نام کاربر از «${prevName}» به «${cleanName || '—'}»`,
        changedBy: params.changedBy || RENEWAL_CONTACT_EMAIL,
        timestamp: now,
    });
    store.records[email] = existing;
    saveStore(store);
    return toPublicView(existing, now);
}

export function ownerResetGuestDevices(params: {
    email: string;
    changedBy?: string;
}): PublicGuestTrialView | null {
    const email = normalizeEmail(params.email);
    if (!isValidEmail(email)) return null;
    const store = loadStore();
    const existing = store.records[email];
    if (!existing) return null;
    const now = Date.now();
    const prevCount = Array.isArray(existing.deviceIds) ? existing.deviceIds.length : 0;
    existing.deviceIds = [];
    existing.deviceSlots = {};
    const effStatus = resolveEffectiveStatus(existing, now);
    const effPlan = normalizeStoredPlan(existing.plan);
    appendUserHistory(existing, {
        eventType: 'profile_updated',
        previousStatus: effStatus,
        newStatus: effStatus,
        previousPlan: effPlan,
        newPlan: effPlan,
        expiresAt: existing.expiresAt,
        note: `آزادسازی دستگاه‌های متصل (${prevCount} دستگاه) توسط مدیر جهت اجازه اتصال مجدد به ۱ رایانه و ۱ موبایل جدید`,
        changedBy: params.changedBy || RENEWAL_CONTACT_EMAIL,
        timestamp: now,
    });
    store.records[email] = existing;
    saveStore(store);
    return toPublicView(existing, now);
}

export function ownerDeleteGuestRecord(email: string): boolean {
    const norm = normalizeEmail(email);
    const store = loadStore();
    if (!store.records[norm]) return false;
    delete store.records[norm];
    saveStore(store);
    return true;
}

/**
 * Test/Verification helper only gated strictly by ADMIN_RENEWAL_KEY on server
 */
export function adminSetTrialExpiryForTesting(email: string, expiresAt: number): PublicGuestTrialView | null {
    const store = loadStore();
    const norm = normalizeEmail(email);
    const rec = store.records[norm];
    if (!rec) return null;
    rec.expiresAt = expiresAt;
    if (expiresAt > Date.now()) {
        rec.expiryEmailSentAt = undefined;
        rec.expiryNotice = undefined;
    }
    store.records[norm] = rec;
    saveStore(store);
    return toPublicView(rec);
}

export function createPendingPaymentRecord(params: {
    authority: string;
    email: string;
    fullName?: string;
    plan?: string;
    deviceId?: string;
    deviceType?: string;
    userAgent?: string;
}): PendingPaymentRecord {
    const store = loadStore();
    if (!store.pendingPayments) store.pendingPayments = {};
    const spec = getPaidPlanSpec(params.plan || 'monthly_1m');
    const now = Date.now();
    const email = normalizeEmail(params.email);

    // Prune stale pending records older than 14 days to keep store compact
    const cutoff = now - 14 * MS_PER_DAY;
    for (const [authKey, item] of Object.entries(store.pendingPayments)) {
        if (item.status !== 'verified' && item.updatedAt < cutoff) {
            delete store.pendingPayments[authKey];
        }
    }

    const record: PendingPaymentRecord = {
        authority: params.authority.trim(),
        email,
        fullName: params.fullName?.trim().slice(0, 120) || undefined,
        plan: spec.id,
        amountToman: spec.amountToman,
        amountRial: spec.amountToman * 10,
        status: 'pending',
        deviceId: params.deviceId?.trim().slice(0, 128) || undefined,
        deviceType: params.deviceType?.trim().slice(0, 32) || undefined,
        userAgent: params.userAgent?.trim().slice(0, 240) || undefined,
        createdAt: now,
        updatedAt: now,
    };
    store.pendingPayments[record.authority] = record;
    saveStore(store);
    return record;
}

export function getPendingPaymentRecord(authority: string): PendingPaymentRecord | null {
    const clean = (authority || '').trim();
    if (!clean) return null;
    const store = loadStore();
    return store.pendingPayments?.[clean] || null;
}

export function markPendingPaymentFailed(authority: string, errorMessage: string): PendingPaymentRecord | null {
    const clean = (authority || '').trim();
    if (!clean) return null;
    const store = loadStore();
    if (!store.pendingPayments?.[clean]) return null;
    if (store.pendingPayments[clean].status === 'verified') {
        return store.pendingPayments[clean];
    }
    store.pendingPayments[clean].status = 'failed';
    store.pendingPayments[clean].errorMessage = errorMessage.slice(0, 300);
    store.pendingPayments[clean].updatedAt = Date.now();
    saveStore(store);
    return store.pendingPayments[clean];
}

export async function completePendingPaymentVerification(params: {
    authority: string;
    refId?: string;
    cardPan?: string;
}): Promise<{
    ok: boolean;
    payment?: PendingPaymentRecord;
    trial?: PublicGuestTrialView;
    message?: string;
}> {
    const clean = (params.authority || '').trim();
    const store = loadStore();
    const pending = store.pendingPayments?.[clean];
    if (!pending) {
        return { ok: false, message: 'تراکنش در انتظار پرداخت یافت نشد.' };
    }

    if (pending.status === 'verified') {
        const existingRec = store.records[pending.email];
        return {
            ok: true,
            payment: pending,
            trial: existingRec ? toPublicView(existingRec) : undefined,
        };
    }

    const activation = await approveRenewalRequest({
        email: pending.email,
        fullName: pending.fullName,
        plan: pending.plan,
        reviewedByEmail: 'zarinpal_gateway',
    });

    if (!activation.ok) {
        return {
            ok: false,
            message: (activation as { message: string }).message || 'خطا در فعال‌سازی اشتراک پس از تأیید پرداخت.',
        };
    }

    const freshStore = loadStore();
    if (!freshStore.pendingPayments) freshStore.pendingPayments = {};
    const now = Date.now();
    const updatedPayment: PendingPaymentRecord = {
        ...pending,
        status: 'verified',
        refId: params.refId?.trim().slice(0, 80) || pending.refId,
        cardPan: params.cardPan?.trim().slice(0, 40) || pending.cardPan,
        errorMessage: undefined,
        updatedAt: now,
    };
    freshStore.pendingPayments[clean] = updatedPayment;

    if (pending.deviceId && freshStore.records[pending.email]) {
        const devCat = resolveDeviceCategory({
            deviceId: pending.deviceId,
            userAgent: pending.userAgent,
            hintedType: pending.deviceType,
        });
        enforceAndBindDeviceSlot(freshStore.records[pending.email], pending.deviceId, devCat);
    }

    saveStore(freshStore);
    const updatedRec = freshStore.records[pending.email];
    return {
        ok: true,
        payment: updatedPayment,
        trial: updatedRec ? toPublicView(updatedRec, now) : activation.trial,
    };
}

export function resolvePaymentSessionForDevice(params: {
    authority: string;
    deviceId?: string;
}): {
    payment: PendingPaymentRecord;
    token?: string;
    trial?: PublicGuestTrialView;
} | null {
    const cleanAuth = (params.authority || '').trim();
    if (!cleanAuth) return null;
    const store = loadStore();
    const payment = store.pendingPayments?.[cleanAuth];
    if (!payment) return null;

    const cleanDev = (params.deviceId || '').trim();
    const matchesInitiatingDevice =
        Boolean(cleanDev) &&
        Boolean(payment.deviceId) &&
        cleanDev === payment.deviceId &&
        payment.status === 'verified';

    if (matchesInitiatingDevice) {
        const rec = store.records[payment.email];
        if (rec) {
            return {
                payment,
                token: issueSessionToken(rec),
                trial: toPublicView(rec),
            };
        }
    }
    return { payment };
}

