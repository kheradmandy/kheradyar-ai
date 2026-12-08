import { initializeApp } from 'firebase/app';
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged,
    User,
} from 'firebase/auth';
import {
    getFirestore,
    initializeFirestore,
    Firestore,
    doc,
    collection,
    getDoc,
    getDocs,
    getDocFromServer,
    setDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp,
    Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
    GuestTrialInfo,
    PaidRenewalPlan,
    RenewalPlan,
    RenewalRequestRecord,
    UserStatusHistoryEntry,
} from '../types';
import {
    getPaidPlanSpec,
    isPaidRenewalPlan,
    normalizePaidPlan,
    normalizeStoredPlan,
} from './subscriptionPlans';

export const ADMIN_EMAIL = 'saeid.kheradmandy@gmail.com';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

function initFirestoreDb(): Firestore {
    try {
        return initializeFirestore(
            app,
            {
                experimentalAutoDetectLongPolling: true,
            },
            firebaseConfig.firestoreDatabaseId
        );
    } catch {
        return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
}

export const db = initFirestoreDb();
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let cachedFirebaseIdToken: string | null = null;
let connectionTested = false;
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        cachedFirebaseIdToken = null;
        return;
    }
    try {
        cachedFirebaseIdToken = await user.getIdToken();
    } catch {
        cachedFirebaseIdToken = null;
    }
    if (!connectionTested) {
        connectionTested = true;
        void testConnection();
    }
});

export function getCachedFirebaseIdToken(): string | null {
    return cachedFirebaseIdToken;
}

export async function refreshFirebaseIdToken(forceRefresh: boolean = false): Promise<string | null> {
    if (!auth.currentUser) {
        cachedFirebaseIdToken = null;
        return null;
    }
    try {
        cachedFirebaseIdToken = await auth.currentUser.getIdToken(forceRefresh);
        return cachedFirebaseIdToken;
    } catch {
        return cachedFirebaseIdToken;
    }
}

export enum OperationType {
    CREATE = 'create',
    UPDATE = 'update',
    DELETE = 'delete',
    LIST = 'list',
    GET = 'get',
    WRITE = 'write',
}

export interface FirestoreErrorInfo {
    error: string;
    operationType: OperationType;
    path: string | null;
    authInfo: {
        userId: string | undefined;
        email: string | null | undefined;
        emailVerified: boolean | undefined;
        isAnonymous: boolean | undefined;
        tenantId: string | null | undefined;
        providerInfo: {
            providerId: string;
            displayName: string | null;
            email: string | null;
            photoUrl: string | null;
        }[];
    };
}

export function handleFirestoreError(
    error: unknown,
    operationType: OperationType,
    path: string | null
): never {
    const errInfo: FirestoreErrorInfo = {
        error: error instanceof Error ? error.message : String(error),
        authInfo: {
            userId: auth.currentUser?.uid,
            email: auth.currentUser?.email,
            emailVerified: auth.currentUser?.emailVerified,
            isAnonymous: auth.currentUser?.isAnonymous,
            tenantId: auth.currentUser?.tenantId,
            providerInfo:
                auth.currentUser?.providerData.map((provider) => ({
                    providerId: provider.providerId,
                    displayName: provider.displayName,
                    email: provider.email,
                    photoUrl: provider.photoURL,
                })) || [],
        },
        operationType,
        path,
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
    if (!auth.currentUser) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => {
                void testConnection();
            }, { once: true });
        }
        return;
    }
    try {
        await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
            console.error('Please check your Firebase configuration.');
        }
    }
}

function tsToMillis(val: unknown, fallback: number = Date.now()): number {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (val instanceof Timestamp) return val.toMillis();
    if (val && typeof (val as any).toMillis === 'function') {
        try {
            return (val as any).toMillis();
        } catch {}
    }
    return fallback;
}

function sanitizeId(raw: string): string {
    const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
    return cleaned || `id_${Date.now()}`;
}

function mergeBoundedDeviceIds(existing: string[], incoming: string[]): string[] {
    const merged: string[] = [];
    let hasDesktop = false;
    let hasMobile = false;
    for (const raw of [...existing, ...incoming]) {
        const clean = String(raw || '').trim().slice(0, 128);
        if (!clean || merged.includes(clean)) continue;
        const isMob = clean.toUpperCase().startsWith('KY-MOB-');
        if (isMob && !hasMobile) {
            merged.push(clean);
            hasMobile = true;
        } else if (!isMob && !hasDesktop) {
            merged.push(clean);
            hasDesktop = true;
        }
    }
    return merged.slice(0, 2);
}

function checkAndBindBoundedDeviceSlot(
    existingDevices: string[],
    candidateDeviceId: string,
    accountEmail: string
): string[] {
    const existing = Array.from(new Set(existingDevices.map((d) => String(d || '').trim()).filter(Boolean)));
    const clean = (candidateDeviceId || '').trim().slice(0, 128);
    if (!clean || existing.includes(clean)) {
        return mergeBoundedDeviceIds(existing, []);
    }
    const isMob = clean.toUpperCase().startsWith('KY-MOB-');
    const desktopCount = existing.filter((d) => !d.toUpperCase().startsWith('KY-MOB-')).length;
    const mobileCount = existing.filter((d) => d.toUpperCase().startsWith('KY-MOB-')).length;

    if (!isMob && desktopCount >= 1) {
        const err: any = new Error(
            `هر اشتراک یا حساب کاربری تنها بر روی یک لپ‌تاپ/رایانه و یک موبایل قابل فعال‌سازی است. سقف رایانه/لپ‌تاپ (۱ از ۱) برای ایمیل ${accountEmail} قبلاً تکمیل شده است؛ جهت تغییر دستگاه، با مدیر سایت (${ADMIN_EMAIL}) تماس بگیرید. / Account is limited to 1 Laptop/Desktop and 1 Mobile (Desktop slot 1/1 already bound).`
        );
        err.code = 'DEVICE_LIMIT_REACHED';
        throw err;
    }
    if (isMob && mobileCount >= 1) {
        const err: any = new Error(
            `هر اشتراک یا حساب کاربری تنها بر روی یک لپ‌تاپ/رایانه و یک موبایل قابل فعال‌سازی است. سقف موبایل (۱ از ۱) برای ایمیل ${accountEmail} قبلاً تکمیل شده است؛ جهت تغییر گوشی، با مدیر سایت (${ADMIN_EMAIL}) تماس بگیرید. / Account is limited to 1 Laptop/Desktop and 1 Mobile (Mobile slot 1/1 already bound).`
        );
        err.code = 'DEVICE_LIMIT_REACHED';
        throw err;
    }

    return mergeBoundedDeviceIds(existing, [clean]);
}

const syncedHistoryDocKeys = new Set<string>();

export function mapDocToHistoryEntry(id: string, data: Record<string, any>): UserStatusHistoryEntry {
    return {
        id: sanitizeId(String(data.id || id)),
        guestId: String(data.guestId || ''),
        ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
        email: String(data.email || '').trim().toLowerCase(),
        fullName: typeof data.fullName === 'string' && data.fullName ? data.fullName : undefined,
        eventType: data.eventType || 'registered_free',
        previousStatus: data.previousStatus || 'none',
        newStatus: data.newStatus || 'active',
        previousPlan: data.previousPlan ? (data.previousPlan === 'none' ? 'none' : normalizeStoredPlan(data.previousPlan)) : undefined,
        newPlan: normalizeStoredPlan(data.newPlan),
        amountToman: typeof data.amountToman === 'number' ? data.amountToman : undefined,
        expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : undefined,
        note: typeof data.note === 'string' && data.note ? data.note : undefined,
        changedBy: typeof data.changedBy === 'string' && data.changedBy ? data.changedBy : undefined,
        timestamp: Number(data.timestamp) || tsToMillis(data.createdAt),
    };
}

export async function appendGuestHistoryInFirestore(
    trialDocId: string,
    entry: UserStatusHistoryEntry
): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) return;

    const cleanTrialId = sanitizeId(trialDocId);
    const cleanHistId = sanitizeId(entry.id);
    const cacheKey = `${cleanTrialId}::${cleanHistId}`;
    if (syncedHistoryDocKeys.has(cacheKey)) return;

    const docPath = `guestTrials/${cleanTrialId}/history/${cleanHistId}`;
    try {
        const ref = doc(db, 'guestTrials', cleanTrialId, 'history', cleanHistId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
            syncedHistoryDocKeys.add(cacheKey);
            return;
        }
        const payload: Record<string, any> = {
            id: cleanHistId,
            guestId: sanitizeId(entry.guestId || cleanTrialId),
            ownerUid: sanitizeId(entry.ownerUid || cleanTrialId),
            email: entry.email.trim().toLowerCase(),
            eventType: entry.eventType,
            previousStatus: entry.previousStatus,
            newStatus: entry.newStatus,
            newPlan: normalizeStoredPlan(entry.newPlan),
            timestamp: Number(entry.timestamp) || Date.now(),
            createdAt: serverTimestamp(),
        };
        if (entry.fullName?.trim()) payload.fullName = entry.fullName.trim().slice(0, 120);
        if (entry.previousPlan) {
            payload.previousPlan =
                entry.previousPlan === 'none' ? 'none' : normalizeStoredPlan(entry.previousPlan);
        }
        if (typeof entry.amountToman === 'number' && entry.amountToman >= 0) {
            payload.amountToman = entry.amountToman;
        }
        if (typeof entry.expiresAt === 'number' && entry.expiresAt >= 0) {
            payload.expiresAt = entry.expiresAt;
        }
        if (entry.note?.trim()) payload.note = entry.note.trim().slice(0, 500);
        if (entry.changedBy?.trim()) payload.changedBy = entry.changedBy.trim().slice(0, 254);

        await setDoc(ref, payload);
        syncedHistoryDocKeys.add(cacheKey);
    } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
    }
}

export async function fetchGuestHistoryFromFirestore(email: string): Promise<UserStatusHistoryEntry[]> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user)) return [];
    const cleanEmail = email.trim().toLowerCase();
    try {
        const trialsSnap = await getDocs(
            query(collection(db, 'guestTrials'), where('email', '==', cleanEmail), limit(3))
        );
        const allEntries: UserStatusHistoryEntry[] = [];
        for (const tDoc of trialsSnap.docs) {
            const histSnap = await getDocs(
                query(
                    collection(db, 'guestTrials', tDoc.id, 'history'),
                    orderBy('timestamp', 'desc'),
                    limit(100)
                )
            );
            for (const hDoc of histSnap.docs) {
                allEntries.push(mapDocToHistoryEntry(hDoc.id, hDoc.data() as Record<string, any>));
            }
        }
        return allEntries.sort((a, b) => b.timestamp - a.timestamp);
    } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'guestTrials/history');
    }
}

export function mapDocToGuestTrial(data: Record<string, any>): GuestTrialInfo {
    const now = Date.now();
    const registeredAt = Number(data.registeredAt) || now;
    const expiresAt = Number(data.expiresAt) || registeredAt;
    const rawStatus =
        data.status === 'suspended'
            ? 'suspended'
            : now >= expiresAt || data.status === 'expired'
              ? 'expired'
              : 'active';
    const isExpired = rawStatus !== 'active';
    const remainingMs = isExpired ? 0 : Math.max(0, expiresAt - now);
    const remainingDays = isExpired ? 0 : Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
    const remainingHours = isExpired ? 0 : Math.floor(remainingMs / (60 * 60 * 1000));
    const remainingMinutes = isExpired ? 0 : Math.floor((remainingMs % (60 * 60 * 1000)) / 60000);
    const plan: RenewalPlan = normalizeStoredPlan(data.plan);
    const cleanEmail = String(data.email || '').trim().toLowerCase();
    return {
        guestId: String(data.guestId || data.ownerUid || ''),
        ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
        email: cleanEmail,
        fullName: typeof data.fullName === 'string' && data.fullName ? data.fullName : undefined,
        registeredAt,
        expiresAt,
        remainingMs,
        remainingDays,
        remainingHours,
        remainingMinutes,
        plan,
        status: rawStatus,
        stopReason: typeof data.stopReason === 'string' && data.stopReason ? data.stopReason : undefined,
        amountToman: typeof data.amountToman === 'number' ? data.amountToman : undefined,
        isExpired,
        isAutoDeviceTest: cleanEmail.endsWith('@device.kheradyar.local'),
        renewalEmail: ADMIN_EMAIL,
        deviceIds: Array.isArray(data.deviceIds) ? data.deviceIds.map(String) : [],
        approvedByEmail: typeof data.approvedByEmail === 'string' ? data.approvedByEmail : undefined,
    };
}

export function mapDocToRenewalRequest(id: string, data: Record<string, any>): RenewalRequestRecord {
    const plan: PaidRenewalPlan = normalizePaidPlan(data.plan);
    const spec = getPaidPlanSpec(plan);
    const validStatus =
        data.status === 'auto_activated' ||
        data.status === 'approved' ||
        data.status === 'rejected' ||
        data.status === 'suspended' ||
        data.status === 'pending'
            ? data.status
            : 'pending';
    return {
        id,
        ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
        guestId: String(data.guestId || ''),
        email: String(data.email || '').trim().toLowerCase(),
        fullName: typeof data.fullName === 'string' && data.fullName ? data.fullName : undefined,
        plan,
        planLabelFa: String(data.planLabelFa || spec.labelFa),
        durationDays: Number(data.durationDays) || spec.durationDays,
        amountToman: Number(data.amountToman) || spec.amountToman,
        receiptRef: typeof data.receiptRef === 'string' && data.receiptRef ? data.receiptRef : undefined,
        receiptFileName: String(data.receiptFileName || 'receipt.jpg'),
        receiptMimeType: String(data.receiptMimeType || 'image/jpeg'),
        receiptDataUrl: String(data.receiptDataUrl || ''),
        note: typeof data.note === 'string' && data.note ? data.note : undefined,
        status: validStatus,
        autoActivated: typeof data.autoActivated === 'boolean' ? data.autoActivated : undefined,
        verificationSummary:
            typeof data.verificationSummary === 'string' && data.verificationSummary
                ? data.verificationSummary
                : undefined,
        stopReason:
            typeof data.stopReason === 'string' && data.stopReason
                ? data.stopReason
                : undefined,
        approvedRenewalToken:
            typeof data.approvedRenewalToken === 'string' && data.approvedRenewalToken
                ? data.approvedRenewalToken
                : undefined,
        approvedByEmail:
            typeof data.approvedByEmail === 'string' && data.approvedByEmail
                ? data.approvedByEmail
                : undefined,
        createdAt: tsToMillis(data.createdAt),
        updatedAt: tsToMillis(data.updatedAt),
    };
}

export function subscribeFirebaseAuth(cb: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, (user) => {
        if (user) {
            void user.getIdToken().then((t) => {
                cachedFirebaseIdToken = t;
            }).catch(() => {});
        } else {
            cachedFirebaseIdToken = null;
        }
        cb(user);
    });
}

export async function waitForFirebaseAuthReady(timeoutMs: number = 2500): Promise<User | null> {
    if (auth.currentUser) return auth.currentUser;
    try {
        const readyPromise =
            typeof (auth as any).authStateReady === 'function'
                ? (auth as any).authStateReady().then(() => auth.currentUser)
                : new Promise<User | null>((resolve) => {
                      const unsub = onAuthStateChanged(auth, (u) => {
                          unsub();
                          resolve(u);
                      });
                  });
        const timeoutPromise = new Promise<User | null>((resolve) =>
            setTimeout(() => resolve(auth.currentUser), timeoutMs)
        );
        return await Promise.race([readyPromise, timeoutPromise]);
    } catch {
        return auth.currentUser;
    }
}

export async function signInWithGoogleFirebase(): Promise<User> {
    const cred = await signInWithPopup(auth, googleProvider);
    try {
        cachedFirebaseIdToken = await cred.user.getIdToken(true);
    } catch {}
    return cred.user;
}

export async function signOutFirebase(): Promise<void> {
    cachedFirebaseIdToken = null;
    await signOut(auth);
}

export function isFirebaseAdminUser(user: User | null | undefined): boolean {
    if (!user || !user.emailVerified || !user.email) return false;
    return user.email.trim().toLowerCase() === ADMIN_EMAIL;
}

/**
 * Compresses an uploaded receipt image or validates small PDF/file safely under 360 KB
 * so it complies strictly with Firestore 400,000-char rule & 1MB document limit.
 */
export async function compressReceiptFile(file: File): Promise<{
    fileName: string;
    mimeType: string;
    dataUrl: string;
}> {
    const safeName = (file.name || 'receipt').slice(0, 175);
    const maxDataUrlLen = 360000;

    if (file.type.startsWith('image/')) {
        const rawDataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('خواندن تصویر فیش ناموفق بود.'));
            reader.readAsDataURL(file);
        });

        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error('فرمت تصویر فیش قابل پردازش نیست.'));
            image.src = rawDataUrl;
        });

        const steps: Array<{ maxDim: number; quality: number }> = [
            { maxDim: 1280, quality: 0.76 },
            { maxDim: 1024, quality: 0.66 },
            { maxDim: 840, quality: 0.56 },
            { maxDim: 680, quality: 0.45 },
        ];

        for (const step of steps) {
            const ratio = Math.min(1, step.maxDim / Math.max(img.width || 1, img.height || 1));
            const width = Math.max(1, Math.round(img.width * ratio));
            const height = Math.max(1, Math.round(img.height * ratio));
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) continue;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const jpegDataUrl = canvas.toDataURL('image/jpeg', step.quality);
            if (jpegDataUrl.length <= maxDataUrlLen) {
                return {
                    fileName: safeName,
                    mimeType: 'image/jpeg',
                    dataUrl: jpegDataUrl,
                };
            }
        }
        throw new Error('حجم تصویر فیش حتی پس از فشرده‌سازی بسیار بالا است. لطفاً تصویر کم‌حجم‌تر انتخاب کنید.');
    }

    const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('خواندن فایل فیش ناموفق بود.'));
        reader.readAsDataURL(file);
    });

    if (rawDataUrl.length > maxDataUrlLen) {
        throw new Error(
            'حجم فایل PDF/سند بیش از ۲۵۰ کیلوبایت است. لطفاً اسکرین‌شات یا تصویر فیش بانکی را بارگذاری فرمایید.'
        );
    }

    return {
        fileName: safeName,
        mimeType: (file.type || 'application/octet-stream').slice(0, 75),
        dataUrl: rawDataUrl,
    };
}

/**
 * Ensures a signed-in Google guest's trial record exists in Firestore `/guestTrials/{uid}`
 * (or merges an existing admin-provisioned record matching their verified email).
 */
export async function upsertGuestTrialInFirestore(params: {
    guestId: string;
    email: string;
    fullName?: string;
    registeredAt: number;
    expiresAt: number;
    deviceId: string;
}): Promise<GuestTrialInfo | null> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) return null;

    const uid = sanitizeId(user.uid);
    const authEmail = user.email.trim().toLowerCase();
    const docPath = `guestTrials/${uid}`;

    try {
        const ref = doc(db, 'guestTrials', uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
            const existing = snap.data() as Record<string, any>;
            const currentDevices: string[] = Array.isArray(existing.deviceIds)
                ? existing.deviceIds.map(String)
                : [];
            const cleanDev = params.deviceId.trim().slice(0, 128);
            const nextDevices = checkAndBindBoundedDeviceSlot(currentDevices, cleanDev, authEmail);

            const updatePayload: Record<string, any> = {
                deviceIds: nextDevices,
                updatedAt: serverTimestamp(),
            };
            if (params.fullName?.trim()) {
                updatePayload.fullName = params.fullName.trim().slice(0, 120);
            }
            await updateDoc(ref, updatePayload);
            const refreshed = await getDoc(ref);
            return refreshed.exists()
                ? mapDocToGuestTrial(refreshed.data() as Record<string, any>)
                : mapDocToGuestTrial(existing);
        }

        // Check if admin pre-created a doc matching the verified email
        const byEmailQuery = query(
            collection(db, 'guestTrials'),
            where('email', '==', authEmail),
            limit(1)
        );
        const byEmailSnap = await getDocs(byEmailQuery);
        if (!byEmailSnap.empty) {
            const preDoc = byEmailSnap.docs[0];
            const existingPre = preDoc.data() as Record<string, any>;
            const currentDevices: string[] = Array.isArray(existingPre.deviceIds)
                ? existingPre.deviceIds.map(String)
                : [];
            const cleanDev = params.deviceId.trim().slice(0, 128);
            const nextDevices = checkAndBindBoundedDeviceSlot(currentDevices, cleanDev, authEmail);
            if (
                existingPre.ownerUid === uid &&
                nextDevices.length !== currentDevices.length
            ) {
                try {
                    await updateDoc(preDoc.ref, {
                        deviceIds: nextDevices,
                        updatedAt: serverTimestamp(),
                    });
                    const refreshedPre = await getDoc(preDoc.ref);
                    if (refreshedPre.exists()) {
                        return mapDocToGuestTrial(refreshedPre.data() as Record<string, any>);
                    }
                } catch {}
            }
            return mapDocToGuestTrial(existingPre);
        }

        // Create unsubscribed user profile adhering strictly to firestore.rules (no 12h free trial)
        const baseRegisteredAt = params.registeredAt || Date.now();
        const payload: Record<string, any> = {
            ownerUid: uid,
            guestId: sanitizeId(params.guestId),
            email: authEmail,
            registeredAt: baseRegisteredAt,
            expiresAt: baseRegisteredAt,
            plan: 'unsubscribed',
            status: 'expired',
            deviceIds: params.deviceId ? [params.deviceId.trim().slice(0, 128)] : [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };
        if (params.fullName?.trim()) {
            payload.fullName = params.fullName.trim().slice(0, 120);
        }
        await setDoc(ref, payload);
        try {
            await appendGuestHistoryInFirestore(uid, {
                id: `hist_reg_${uid}`,
                guestId: sanitizeId(params.guestId),
                ownerUid: uid,
                email: authEmail,
                fullName: params.fullName?.trim() || undefined,
                eventType: 'registered_free',
                previousStatus: 'none',
                newStatus: 'expired',
                previousPlan: 'none',
                newPlan: 'unsubscribed',
                expiresAt: baseRegisteredAt,
                note: 'ثبت پروفایل کاربری در سامانه عمومی (سهمیه آزاد روزانه بدون اشتراک پولی)',
                changedBy: authEmail,
                timestamp: baseRegisteredAt,
            });
        } catch {}
        return mapDocToGuestTrial(payload);
    } catch (err: any) {
        if (err?.code === 'DEVICE_LIMIT_REACHED') {
            throw err;
        }
        handleFirestoreError(err, OperationType.WRITE, docPath);
    }
}

export async function submitRenewalRequestToFirestore(params: {
    requestId: string;
    guestId: string;
    email: string;
    fullName?: string;
    plan: PaidRenewalPlan;
    receiptRef?: string;
    receiptFileName: string;
    receiptMimeType: string;
    receiptDataUrl: string;
    note?: string;
}): Promise<string | null> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) return null;

    const uid = sanitizeId(user.uid);
    const reqId = sanitizeId(params.requestId);
    const spec = getPaidPlanSpec(params.plan);
    const docPath = `renewalRequests/${reqId}`;

    try {
        const payload: Record<string, any> = {
            ownerUid: uid,
            guestId: sanitizeId(params.guestId),
            email: user.email.trim().toLowerCase(),
            plan: spec.id,
            planLabelFa: spec.labelFa.slice(0, 80),
            durationDays: spec.durationDays,
            amountToman: spec.amountToman,
            receiptFileName: params.receiptFileName.slice(0, 180),
            receiptMimeType: params.receiptMimeType.slice(0, 80),
            receiptDataUrl: params.receiptDataUrl.slice(0, 395000),
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };
        if (params.fullName?.trim()) payload.fullName = params.fullName.trim().slice(0, 120);
        if (params.receiptRef?.trim()) payload.receiptRef = params.receiptRef.trim().slice(0, 120);
        if (params.note?.trim()) payload.note = params.note.trim().slice(0, 500);

        await setDoc(doc(db, 'renewalRequests', reqId), payload);
        return reqId;
    } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
    }
}

export function subscribeGuestTrialAndRenewals(
    guestEmail: string,
    onTrialUpdate: (trial: GuestTrialInfo) => void,
    onRenewalRequestsUpdate: (requests: RenewalRequestRecord[]) => void
): () => void {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) {
        return () => {};
    }
    const cleanEmail = (user.email || guestEmail).trim().toLowerCase();

    const trialsQ = query(collection(db, 'guestTrials'), where('email', '==', cleanEmail));
    const unsubTrials = onSnapshot(
        trialsQ,
        (snap) => {
            if (snap.empty) return;
            const docs = snap.docs
                .map((d) => mapDocToGuestTrial(d.data() as Record<string, any>))
                .sort((a, b) => b.expiresAt - a.expiresAt);
            if (docs[0]) onTrialUpdate(docs[0]);
        },
        (err) => {
            handleFirestoreError(err, OperationType.LIST, 'guestTrials');
        }
    );

    const reqQ = query(
        collection(db, 'renewalRequests'),
        where('email', '==', cleanEmail),
        orderBy('createdAt', 'desc'),
        limit(15)
    );
    const unsubReqs = onSnapshot(
        reqQ,
        (snap) => {
            const list = snap.docs.map((d) => mapDocToRenewalRequest(d.id, d.data() as Record<string, any>));
            onRenewalRequestsUpdate(list);
        },
        (err) => {
            handleFirestoreError(err, OperationType.LIST, 'renewalRequests');
        }
    );

    return () => {
        unsubTrials();
        unsubReqs();
    };
}

/**
 * Admin-only real-time listener for all guest trials & renewal requests.
 */
export function subscribeAllGuestsAndRenewalsForAdmin(
    onTrials: (trials: GuestTrialInfo[]) => void,
    onRequests: (requests: RenewalRequestRecord[]) => void
): () => void {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user)) {
        return () => {};
    }

    const trialsQ = query(collection(db, 'guestTrials'), orderBy('registeredAt', 'desc'));
    const unsubTrials = onSnapshot(
        trialsQ,
        (snap) => {
            onTrials(snap.docs.map((d) => mapDocToGuestTrial(d.data() as Record<string, any>)));
        },
        (err) => {
            handleFirestoreError(err, OperationType.LIST, 'guestTrials');
        }
    );

    const reqQ = query(collection(db, 'renewalRequests'), orderBy('createdAt', 'desc'));
    const unsubReqs = onSnapshot(
        reqQ,
        (snap) => {
            onRequests(
                snap.docs.map((d) => mapDocToRenewalRequest(d.id, d.data() as Record<string, any>))
            );
        },
        (err) => {
            handleFirestoreError(err, OperationType.LIST, 'renewalRequests');
        }
    );

    return () => {
        unsubTrials();
        unsubReqs();
    };
}

export async function adminUpsertGuestInFirestore(trial: {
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
    approvedByEmail?: string;
    statusHistory?: UserStatusHistoryEntry[];
}): Promise<void> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user)) return;

    const cleanEmail = trial.email.trim().toLowerCase();
    const normPlan = normalizeStoredPlan(trial.plan);
    const safeExpiresAt = Math.max(trial.registeredAt, trial.expiresAt);
    const resolvedStatus =
        trial.status === 'suspended'
            ? 'suspended'
            : Date.now() >= safeExpiresAt
              ? 'expired'
              : 'active';

    try {
        const existingQ = query(
            collection(db, 'guestTrials'),
            where('email', '==', cleanEmail),
            limit(1)
        );
        const existingSnap = await getDocs(existingQ);

        if (!existingSnap.empty) {
            const docSnap = existingSnap.docs[0];
            const existingData = docSnap.data() as Record<string, any>;
            const nextExpiresAt =
                resolvedStatus === 'suspended'
                    ? safeExpiresAt
                    : Math.max(Number(existingData.expiresAt) || trial.registeredAt, safeExpiresAt);
            const nextStatus =
                resolvedStatus === 'suspended'
                    ? 'suspended'
                    : Date.now() >= nextExpiresAt
                      ? 'expired'
                      : 'active';
            const updatePayload: Record<string, any> = {
                expiresAt: nextExpiresAt,
                plan:
                    (normPlan === 'unsubscribed' || normPlan === 'trial_12h') && isPaidRenewalPlan(existingData.plan)
                        ? normalizeStoredPlan(existingData.plan)
                        : normPlan,
                status: nextStatus,
                updatedAt: serverTimestamp(),
            };
            if (trial.stopReason?.trim()) {
                updatePayload.stopReason = trial.stopReason.trim().slice(0, 500);
            } else if (nextStatus === 'active' && typeof existingData.stopReason === 'string') {
                updatePayload.stopReason = '';
            }
            if (trial.fullName?.trim()) updatePayload.fullName = trial.fullName.trim().slice(0, 120);
            if (typeof trial.amountToman === 'number') updatePayload.amountToman = trial.amountToman;
            if (trial.approvedByEmail?.trim()) {
                updatePayload.approvedByEmail = trial.approvedByEmail.trim().toLowerCase();
            }
            if (Array.isArray(trial.deviceIds)) {
                const existingDevs = Array.isArray(existingData.deviceIds) ? existingData.deviceIds.map(String) : [];
                updatePayload.deviceIds = mergeBoundedDeviceIds(existingDevs, trial.deviceIds);
            }
            await updateDoc(docSnap.ref, updatePayload);
            if (Array.isArray(trial.statusHistory)) {
                for (const h of trial.statusHistory.slice(0, 25)) {
                    try {
                        await appendGuestHistoryInFirestore(docSnap.id, {
                            ...h,
                            ownerUid: String(existingData.ownerUid || trial.ownerUid || docSnap.id),
                        });
                    } catch {}
                }
            }
            return;
        }

        const docId = sanitizeId(trial.ownerUid || trial.guestId);
        const createPayload: Record<string, any> = {
            ownerUid: sanitizeId(trial.ownerUid || trial.guestId),
            guestId: sanitizeId(trial.guestId),
            email: cleanEmail,
            registeredAt: trial.registeredAt,
            expiresAt: safeExpiresAt,
            plan: normPlan,
            status: resolvedStatus,
            deviceIds: Array.isArray(trial.deviceIds)
                ? mergeBoundedDeviceIds([], trial.deviceIds)
                : [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };
        if (trial.stopReason?.trim()) createPayload.stopReason = trial.stopReason.trim().slice(0, 500);
        if (trial.fullName?.trim()) createPayload.fullName = trial.fullName.trim().slice(0, 120);
        if (typeof trial.amountToman === 'number') createPayload.amountToman = trial.amountToman;
        if (trial.approvedByEmail?.trim()) createPayload.approvedByEmail = trial.approvedByEmail.trim().toLowerCase();

        await setDoc(doc(db, 'guestTrials', docId), createPayload);
        if (Array.isArray(trial.statusHistory)) {
            for (const h of trial.statusHistory.slice(0, 25)) {
                try {
                    await appendGuestHistoryInFirestore(docId, {
                        ...h,
                        ownerUid: createPayload.ownerUid,
                    });
                } catch {}
            }
        }
    } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'guestTrials');
    }
}

export async function adminUpsertRenewalRequestInFirestore(req: RenewalRequestRecord): Promise<void> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user)) return;

    const reqId = sanitizeId(req.id);
    const docPath = `renewalRequests/${reqId}`;

    try {
        const ref = doc(db, 'renewalRequests', reqId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
            const existing = snap.data() as Record<string, any>;
            if (existing.status !== req.status && req.status !== 'pending') {
                const updatePayload: Record<string, any> = {
                    status: req.status,
                    updatedAt: serverTimestamp(),
                };
                if (typeof req.autoActivated === 'boolean') updatePayload.autoActivated = req.autoActivated;
                if (req.verificationSummary?.trim()) {
                    updatePayload.verificationSummary = req.verificationSummary.trim().slice(0, 500);
                }
                if (req.stopReason?.trim()) {
                    updatePayload.stopReason = req.stopReason.trim().slice(0, 500);
                }
                if (req.approvedRenewalToken) updatePayload.approvedRenewalToken = req.approvedRenewalToken;
                if (req.approvedByEmail) updatePayload.approvedByEmail = req.approvedByEmail.toLowerCase();
                await updateDoc(ref, updatePayload);
            }
            return;
        }

        const spec = getPaidPlanSpec(req.plan);
        const createPayload: Record<string, any> = {
            ownerUid: sanitizeId(req.ownerUid || req.guestId),
            guestId: sanitizeId(req.guestId),
            email: req.email.trim().toLowerCase(),
            plan: spec.id,
            planLabelFa: (req.planLabelFa || spec.labelFa).slice(0, 80),
            durationDays: spec.durationDays,
            amountToman: spec.amountToman,
            receiptFileName: (req.receiptFileName || 'receipt.jpg').slice(0, 180),
            receiptMimeType: (req.receiptMimeType || 'image/jpeg').slice(0, 80),
            receiptDataUrl: (req.receiptDataUrl || 'data:text/plain;base64,').slice(0, 395000),
            status: req.status || 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };
        if (typeof req.autoActivated === 'boolean') createPayload.autoActivated = req.autoActivated;
        if (req.verificationSummary?.trim()) {
            createPayload.verificationSummary = req.verificationSummary.trim().slice(0, 500);
        }
        if (req.stopReason?.trim()) {
            createPayload.stopReason = req.stopReason.trim().slice(0, 500);
        }
        if (req.fullName?.trim()) createPayload.fullName = req.fullName.trim().slice(0, 120);
        if (req.receiptRef?.trim()) createPayload.receiptRef = req.receiptRef.trim().slice(0, 120);
        if (req.note?.trim()) createPayload.note = req.note.trim().slice(0, 500);
        if (req.approvedRenewalToken?.trim()) {
            createPayload.approvedRenewalToken = req.approvedRenewalToken.trim().slice(0, 2048);
        }
        if (req.approvedByEmail?.trim()) {
            createPayload.approvedByEmail = req.approvedByEmail.trim().toLowerCase();
        }
        await setDoc(ref, createPayload);
    } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
    }
}

export async function adminApproveRenewalInFirestore(params: {
    requestId?: string;
    trial: GuestTrialInfo;
    plan: PaidRenewalPlan;
    approvedRenewalToken: string;
}): Promise<void> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user) || !user?.email) return;

    const adminEmail = user.email.trim().toLowerCase();
    const spec = getPaidPlanSpec(params.plan);

    try {
        if (params.requestId) {
            const reqId = sanitizeId(params.requestId);
            const reqRef = doc(db, 'renewalRequests', reqId);
            const snap = await getDoc(reqRef);
            if (snap.exists()) {
                await updateDoc(reqRef, {
                    status: 'approved',
                    approvedRenewalToken: params.approvedRenewalToken.slice(0, 2048),
                    approvedByEmail: adminEmail,
                    updatedAt: serverTimestamp(),
                });
            }
        }

        await adminUpsertGuestInFirestore({
            guestId: params.trial.guestId,
            ownerUid: params.trial.ownerUid,
            email: params.trial.email,
            fullName: params.trial.fullName,
            registeredAt: params.trial.registeredAt,
            expiresAt: params.trial.expiresAt,
            plan: spec.id,
            status: 'active',
            amountToman: spec.amountToman,
            deviceIds: params.trial.deviceIds,
            approvedByEmail: adminEmail,
            statusHistory: params.trial.statusHistory,
        });
    } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'renewalRequests');
    }
}

export async function adminStopRenewalInFirestore(params: {
    requestId?: string;
    trial: GuestTrialInfo;
    stopReason: string;
}): Promise<void> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user) || !user?.email) return;
    const adminEmail = user.email.trim().toLowerCase();
    const cleanReason = params.stopReason.trim().slice(0, 500);

    try {
        if (params.requestId) {
            const reqId = sanitizeId(params.requestId);
            const reqRef = doc(db, 'renewalRequests', reqId);
            const snap = await getDoc(reqRef);
            if (snap.exists()) {
                await updateDoc(reqRef, {
                    status: 'suspended',
                    stopReason: cleanReason,
                    approvedByEmail: adminEmail,
                    updatedAt: serverTimestamp(),
                });
            }
        }

        await adminUpsertGuestInFirestore({
            guestId: params.trial.guestId,
            ownerUid: params.trial.ownerUid,
            email: params.trial.email,
            fullName: params.trial.fullName,
            registeredAt: params.trial.registeredAt,
            expiresAt: Math.max(params.trial.registeredAt, Math.min(params.trial.expiresAt, Date.now())),
            plan: params.trial.plan,
            status: 'suspended',
            stopReason: cleanReason,
            amountToman: params.trial.amountToman,
            deviceIds: params.trial.deviceIds,
            approvedByEmail: adminEmail,
            statusHistory: params.trial.statusHistory,
        });
    } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'renewalRequests');
    }
}

export async function adminRejectRenewalInFirestore(requestId: string): Promise<void> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user) || !user?.email) return;
    const reqId = sanitizeId(requestId);
    try {
        const reqRef = doc(db, 'renewalRequests', reqId);
        const snap = await getDoc(reqRef);
        if (snap.exists()) {
            await updateDoc(reqRef, {
                status: 'rejected',
                approvedByEmail: user.email.trim().toLowerCase(),
                updatedAt: serverTimestamp(),
            });
        }
    } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `renewalRequests/${reqId}`);
    }
}

export async function adminResetGuestDevicesInFirestore(email: string): Promise<void> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user)) return;
    const cleanEmail = email.trim().toLowerCase();
    try {
        const snap = await getDocs(
            query(collection(db, 'guestTrials'), where('email', '==', cleanEmail))
        );
        for (const d of snap.docs) {
            await updateDoc(d.ref, {
                deviceIds: [],
                updatedAt: serverTimestamp(),
            });
        }
    } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'guestTrials');
    }
}

export async function adminDeleteGuestInFirestore(email: string): Promise<void> {
    const user = auth.currentUser;
    if (!isFirebaseAdminUser(user)) return;
    const cleanEmail = email.trim().toLowerCase();
    try {
        const snap = await getDocs(
            query(collection(db, 'guestTrials'), where('email', '==', cleanEmail))
        );
        for (const d of snap.docs) {
            try {
                const histSnap = await getDocs(collection(db, 'guestTrials', d.id, 'history'));
                for (const h of histSnap.docs) {
                    await deleteDoc(h.ref);
                }
            } catch {}
            await deleteDoc(d.ref);
        }
    } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, 'guestTrials');
    }
}
