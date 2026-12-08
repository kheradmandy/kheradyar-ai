import JSZip from 'jszip';
import {
    CitationAuditSummary,
    GuestTrialInfo,
    InteractiveStep,
    InteractiveStepOption,
    Language,
    LegalCorpusEntry,
    ResponseMode,
    StoredFile,
    VaultDocument,
} from '../types';
import {
    getOfflineLegalCorpusEntries,
    normalizePersianLegalText,
    searchLegalCorpus,
    syncLegalCorpusForOffline,
    verifyTextCitationsAgainstCorpus,
} from '../utils/legalCorpusEngine';
import { tokenizeSearchQuery } from '../utils/searchUtils';
import {
    listMatterVaults,
    listVaultDocuments,
    listReviewTables,
    listPlaybooks,
    listWorkflows,
} from './harveyDb';
import { getCategoryDefinition } from '../utils/vaultDocClassifier';
import { RESEARCH_FOLDER_DEFINITIONS } from './researchAgentService';
import {
    OFFLINE_AI_PACK_VERSION,
    OFFLINE_AI_KNOWLEDGE_PACK,
    type OfflineKnowledgeEntry,
} from '../utils/offlineAiKnowledgePack';
import { isPaidRenewalPlan } from './subscriptionPlans';

export const CONNECTIVITY_EVENT_NAME = 'kheradyar:connectivity-changed';
export const MANUAL_OFFLINE_EVENT_NAME = 'kheradyar:manual-offline-changed';
export const OFFLINE_AI_PACK_EVENT_NAME = 'kheradyar:offline-ai-pack-changed';

const MANUAL_OFFLINE_STORAGE_KEY = 'kheradyar_manual_offline_mode_v1';
const OFFLINE_AI_PACK_STORAGE_KEY = 'kheradyar_offline_ai_pack_meta_v1';

let detectedServerUnreachable = false;

export function isManualOfflineMode(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return localStorage.getItem(MANUAL_OFFLINE_STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

export function setManualOfflineMode(enabled: boolean): boolean {
    if (typeof window !== 'undefined') {
        try {
            if (enabled) {
                localStorage.setItem(MANUAL_OFFLINE_STORAGE_KEY, '1');
            } else {
                localStorage.removeItem(MANUAL_OFFLINE_STORAGE_KEY);
                detectedServerUnreachable = false;
            }
            const effectiveOnline = !isAppOffline();
            window.dispatchEvent(
                new CustomEvent(MANUAL_OFFLINE_EVENT_NAME, {
                    detail: { manualOffline: enabled, isOnline: effectiveOnline },
                })
            );
            window.dispatchEvent(
                new CustomEvent(CONNECTIVITY_EVENT_NAME, {
                    detail: { isOnline: effectiveOnline, isManualOffline: enabled },
                })
            );
        } catch {}
    }
    return enabled;
}

export function toggleManualOfflineMode(): boolean {
    return setManualOfflineMode(!isManualOfflineMode());
}

export function isAppOffline(): boolean {
    if (isManualOfflineMode()) {
        return true;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return true;
    }
    return detectedServerUnreachable;
}

export function reportNetworkConnectivity(isOnline: boolean): void {
    const nextOffline = !isOnline;
    const browserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const manualOffline = isManualOfflineMode();
    const effectiveOffline = manualOffline || browserOffline || nextOffline;
    const changed = detectedServerUnreachable !== nextOffline;
    detectedServerUnreachable = nextOffline;
    if (changed && typeof window !== 'undefined') {
        window.dispatchEvent(
            new CustomEvent(CONNECTIVITY_EVENT_NAME, {
                detail: { isOnline: !effectiveOffline, isManualOffline: manualOffline },
            })
        );
    }
}

export function isConnectivityError(err: any): boolean {
    if (isManualOfflineMode()) return true;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return true;
    }
    if (!err) return false;
    const status = Number(err?.status ?? err?.statusCode ?? 0);
    if (status === 502 || status === 503 || status === 504 || (status === 0 && err?.isNetworkError)) {
        return true;
    }
    const raw = String(err?.message || err || '').toLowerCase();
    return (
        raw.includes('failed to fetch') ||
        raw.includes('networkerror') ||
        raw.includes('network error') ||
        raw.includes('load failed') ||
        raw.includes('err_internet_disconnected') ||
        raw.includes('err_network_changed') ||
        raw.includes('err_name_not_resolved') ||
        raw.includes('connection refused') ||
        raw.includes('ارتباط با سرور') ||
        raw.includes('timeout') ||
        raw.includes('the internet connection appears to be offline')
    );
}

export async function probeServerConnectivity(timeoutMs: number = 3500): Promise<boolean> {
    if (isManualOfflineMode()) {
        return false;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        reportNetworkConnectivity(false);
        return false;
    }
    if (typeof fetch !== 'function') return true;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
        const res = await fetch(`/api/health?t=${Date.now()}`, {
            method: 'GET',
            cache: 'no-store',
            headers: { Accept: 'application/json' },
            signal: ctrl?.signal,
        });
        if (timer) clearTimeout(timer);
        if (res.ok) {
            reportNetworkConnectivity(true);
            return true;
        }
        if (res.status >= 502 && res.status <= 504) {
            reportNetworkConnectivity(false);
            return false;
        }
        reportNetworkConnectivity(true);
        return true;
    } catch {
        if (timer) clearTimeout(timer);
        reportNetworkConnectivity(false);
        return false;
    }
}

export interface OfflineAiPackMeta {
    installed: boolean;
    version: string;
    downloadedAt: number | null;
    entryCount: number;
}

export function getOfflineAiPackMeta(): OfflineAiPackMeta {
    const defaultMeta: OfflineAiPackMeta = {
        installed: true, // Built-in pack is bundled; explicit install persists full searchable snapshot
        version: OFFLINE_AI_PACK_VERSION,
        downloadedAt: null,
        entryCount: OFFLINE_AI_KNOWLEDGE_PACK.length,
    };
    if (typeof window === 'undefined') return defaultMeta;
    try {
        const raw = localStorage.getItem(OFFLINE_AI_PACK_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            return {
                installed: Boolean(parsed?.installed ?? true),
                version: String(parsed?.version || OFFLINE_AI_PACK_VERSION),
                downloadedAt: typeof parsed?.downloadedAt === 'number' ? parsed.downloadedAt : null,
                entryCount: Number(parsed?.entryCount || OFFLINE_AI_KNOWLEDGE_PACK.length),
            };
        }
    } catch {}
    return defaultMeta;
}

export function installOfflineAiPack(): OfflineAiPackMeta {
    const meta: OfflineAiPackMeta = {
        installed: true,
        version: OFFLINE_AI_PACK_VERSION,
        downloadedAt: Date.now(),
        entryCount: OFFLINE_AI_KNOWLEDGE_PACK.length,
    };
    if (typeof window !== 'undefined') {
        try {
            localStorage.setItem(
                OFFLINE_AI_PACK_STORAGE_KEY,
                JSON.stringify({
                    ...meta,
                    packSnapshot: OFFLINE_AI_KNOWLEDGE_PACK,
                })
            );
            window.dispatchEvent(new CustomEvent(OFFLINE_AI_PACK_EVENT_NAME, { detail: meta }));
        } catch {
            // Fallback: store compact metadata without snapshot if storage is tight
            try {
                localStorage.setItem(OFFLINE_AI_PACK_STORAGE_KEY, JSON.stringify(meta));
            } catch {}
        }
    }
    return meta;
}

export function searchOfflineAiKnowledgePack(
    query: string,
    mode: ResponseMode = 'judicial',
    jurisdiction: string = 'Iran',
    limit: number = 3
): OfflineKnowledgeEntry[] {
    const normQuery = normalizePersianLegalText(query);
    const tokens = tokenizeSearchQuery(normQuery);
    const normJuris = normalizePersianLegalText(jurisdiction);

    const scored = OFFLINE_AI_KNOWLEDGE_PACK.map((entry) => {
        let score = 0;
        if (entry.mode === mode) score += 8;
        else if (entry.mode === 'both') score += 4;

        const entryJuris = normalizePersianLegalText(entry.jurisdiction);
        if (entryJuris === normJuris || entryJuris === 'all' || entryJuris === 'international') {
            score += 6;
        }

        const normTopic = normalizePersianLegalText(`${entry.topicFa} ${entry.topicEn}`);
        const normBody = normalizePersianLegalText(
            `${entry.doctrinalPrinciplesFa} ${entry.doctrinalPrinciplesEn} ${entry.statutoryAnchors.join(' ')} ${entry.keywords.join(' ')}`
        );

        if (normQuery && normTopic.includes(normQuery)) score += 30;
        for (const t of tokens) {
            if (t.length < 2) continue;
            if (normTopic.includes(t)) score += 12;
            if (entry.keywords.some((kw) => normalizePersianLegalText(kw).includes(t))) score += 10;
            if (normBody.includes(t)) score += 5;
        }
        return { entry, score };
    });

    const filtered = scored.filter((x) => x.score > (tokens.length > 0 ? 12 : 0));
    const ordered = (filtered.length > 0 ? filtered : scored).sort((a, b) => b.score - a.score);
    return ordered.slice(0, limit).map((x) => x.entry);
}

export async function exportCompleteOfflineBundleJson(params: {
    userId: string;
    personalFiles: StoredFile[];
    chats?: any[];
    cases?: any[];
    flashcards?: any[];
    includeKnowledgePack?: boolean;
}): Promise<string> {
    const {
        userId,
        personalFiles,
        chats = [],
        cases = [],
        flashcards = [],
        includeKnowledgePack = true,
    } = params;

    const vaults = await listMatterVaults(userId).catch(() => []);
    const vaultDocs = await listVaultDocuments(userId).catch(() => []);
    const reviewTables = await listReviewTables(userId).catch(() => []);
    const playbooks = await listPlaybooks(userId, 'fa', 'All').catch(() => []);
    const workflows = await listWorkflows(userId, 'fa').catch(() => []);
    const offlineCorpus = getOfflineLegalCorpusEntries();

    const bundle = {
        format: 'KheradYar-Offline-Complete-Archive-v1',
        exportedAt: new Date().toISOString(),
        userId,
        offlineAiPackVersion: OFFLINE_AI_PACK_VERSION,
        offlineCorpusCount: offlineCorpus.length,
        personalLibrary: personalFiles.map((f) => ({
            name: f.name,
            userId: f.userId,
            folderCategory: f.folderCategory,
            pageCount: f.pageCount,
            textContent: f.textContent,
            analysis: f.analysis,
            isActive: f.isActive,
        })),
        vaults,
        vaultDocs,
        reviewTables,
        playbooks,
        workflows,
        chats,
        cases,
        flashcards,
        offlineCorpus,
        ...(includeKnowledgePack ? { offlineAiKnowledgePack: OFFLINE_AI_KNOWLEDGE_PACK } : {}),
    };

    return JSON.stringify(bundle, null, 2);
}

export function isOfflineSubscriptionValid(guestTrial: GuestTrialInfo | null | undefined, isMaster: boolean): boolean {
    if (isMaster) return true;
    if (!guestTrial) return false;
    if (guestTrial.isExpired || guestTrial.status === 'suspended') return false;
    if (!isPaidRenewalPlan(guestTrial.plan)) return false;
    if (typeof guestTrial.expiresAt === 'number' && guestTrial.expiresAt <= Date.now()) return false;
    return true;
}

export interface OfflinePackEligibilityResult {
    ok: boolean;
    reasonCode: 'offline' | 'trial_not_paid' | 'subscription_expired' | null;
    messageFa: string;
    messageEn: string;
}

export function checkOfflinePackDownloadEligibility(params: {
    guestTrial?: GuestTrialInfo | null;
    isMaster?: boolean;
    isOnlineNow?: boolean;
}): OfflinePackEligibilityResult {
    const { guestTrial = null, isMaster = false, isOnlineNow = true } = params;
    const browserOnline = typeof navigator === 'undefined' || navigator.onLine !== false;

    if (!isOnlineNow || !browserOnline || isManualOfflineMode()) {
        return {
            ok: false,
            reasonCode: 'offline',
            messageFa: 'برای دریافت بسته دانش آفلاین منابع هوش مصنوعی جمینای، ابتدا باید اتصال اینترنت برقرار باشد و حالت آفلاین دستی خاموش باشد.',
            messageEn: 'An active internet connection is required to download the Offline Gemini AI Resources Pack.',
        };
    }

    if (isMaster) {
        return { ok: true, reasonCode: null, messageFa: '', messageEn: '' };
    }

    if (!guestTrial || !isPaidRenewalPlan(guestTrial.plan)) {
        return {
            ok: false,
            reasonCode: 'trial_not_paid',
            messageFa: 'امکانات آفلاین و دانلود بسته منابع هوش مصنوعی جمینای نیازمند اشتراک پولی فعال (۱، ۳، ۶ یا ۱۲ ماهه) است.',
            messageEn: 'Offline capabilities and downloading the Gemini AI Resources Pack require an active paid subscription (1, 3, 6, or 12 months).',
        };
    }

    if (
        guestTrial.isExpired ||
        guestTrial.status === 'suspended' ||
        (typeof guestTrial.expiresAt === 'number' && guestTrial.expiresAt <= Date.now())
    ) {
        return {
            ok: false,
            reasonCode: 'subscription_expired',
            messageFa: 'اشتراک پولی شما منقضی یا معلق شده است. ادامه دریافت و استفاده از امکانات آفلاین منوط به تمدید اشتراک در صفحه اشتراک است.',
            messageEn: 'Your paid subscription has expired or is suspended. Please renew your subscription to use offline resources.',
        };
    }

    return { ok: true, reasonCode: null, messageFa: '', messageEn: '' };
}

export async function buildCompressedOfflineAiPackage(params: {
    userId?: string;
    personalFiles?: StoredFile[];
    chats?: any[];
    cases?: any[];
    flashcards?: any[];
    includeAiKnowledgePack?: boolean;
    includePersonalResources?: boolean;
}): Promise<{
    blob: Blob;
    filename: string;
    corpusCount: number;
    aiPackEntriesCount: number;
    personalFilesCount: number;
    vaultDocsCount: number;
}> {
    const {
        userId = 'guest',
        personalFiles = [],
        chats = [],
        cases = [],
        flashcards = [],
        includeAiKnowledgePack = true,
        includePersonalResources = true,
    } = params;

    const synced = await syncLegalCorpusForOffline().catch(() => null);
    const offlineCorpus = synced?.entries?.length ? synced.entries : getOfflineLegalCorpusEntries();

    const vaults = userId ? await listMatterVaults(userId).catch(() => []) : [];
    const vaultDocs = userId ? await listVaultDocuments(userId).catch(() => []) : [];
    const reviewTables = userId ? await listReviewTables(userId).catch(() => []) : [];
    const playbooks = userId ? await listPlaybooks(userId, 'fa', 'All').catch(() => []) : [];
    const workflows = userId ? await listWorkflows(userId, 'fa').catch(() => []) : [];

    const zip = new JSZip();
    const exportedAt = new Date().toISOString();
    const dateStamp = exportedAt.slice(0, 10);

    zip.file(
        'manifest.json',
        JSON.stringify(
            {
                format: 'KheradYar-Compressed-Offline-Package-v2',
                exportedAt,
                userId,
                offlineAiPackVersion: OFFLINE_AI_PACK_VERSION,
                aiKnowledgePackEntriesCount: includeAiKnowledgePack ? OFFLINE_AI_KNOWLEDGE_PACK.length : 0,
                verifiedLegalCorpusCount: offlineCorpus.length,
                personalLibraryCount: includePersonalResources ? personalFiles.length : 0,
                vaultDocsCount: includePersonalResources ? vaultDocs.length : 0,
                playbooksCount: playbooks.length,
                workflowsCount: workflows.length,
            },
            null,
            0
        )
    );

    if (includeAiKnowledgePack) {
        zip.file('ai-knowledge-pack.json', JSON.stringify(OFFLINE_AI_KNOWLEDGE_PACK));
        zip.file('verified-legal-corpus.json', JSON.stringify(offlineCorpus));
        zip.file('workbench-playbooks-workflows.json', JSON.stringify({ playbooks, workflows }));
    }

    if (includePersonalResources) {
        zip.file(
            'personal-resources.json',
            JSON.stringify({
                personalLibrary: personalFiles.map((f) => ({
                    name: f.name,
                    userId: f.userId,
                    folderCategory: f.folderCategory,
                    pageCount: f.pageCount,
                    textContent: f.textContent,
                    analysis: f.analysis,
                    isActive: f.isActive,
                })),
                vaults,
                vaultDocs,
                reviewTables,
                chats,
                cases,
                flashcards,
            })
        );
    }

    const blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 9 },
    });

    return {
        blob,
        filename: `KheradYar-Offline-AI-Pack-${dateStamp}.zip`,
        corpusCount: offlineCorpus.length,
        aiPackEntriesCount: includeAiKnowledgePack ? OFFLINE_AI_KNOWLEDGE_PACK.length : 0,
        personalFilesCount: includePersonalResources ? personalFiles.length : 0,
        vaultDocsCount: includePersonalResources ? vaultDocs.length : 0,
    };
}

export interface OfflinePromptQueueItem {
    id: string;
    userId: string;
    prompt: string;
    toolKey?: string;
    toolTitle?: string;
    jurisdiction?: string;
    createdAt: number;
}

const OFFLINE_QUEUE_STORAGE_KEY = 'kheradyar_offline_prompt_queue_v1';

function readAllOfflineQueues(): OfflinePromptQueueItem[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeAllOfflineQueues(items: OfflinePromptQueueItem[]): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(items.slice(-30)));
        window.dispatchEvent(new CustomEvent('kheradyar_offline_queue_changed', { detail: { count: items.length } }));
    } catch {}
}

export function getOfflinePromptQueue(userId?: string): OfflinePromptQueueItem[] {
    const all = readAllOfflineQueues();
    return userId ? all.filter((item) => item.userId === userId) : all;
}

export function enqueueOfflinePrompt(item: Omit<OfflinePromptQueueItem, 'id' | 'createdAt'>): OfflinePromptQueueItem {
    const all = readAllOfflineQueues();
    const trimmedPrompt = (item.prompt || '').trim();
    const existing = all.find((x) => x.userId === item.userId && x.prompt === trimmedPrompt);
    if (existing) return existing;
    const nextItem: OfflinePromptQueueItem = {
        ...item,
        prompt: trimmedPrompt,
        id: `offq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        createdAt: Date.now(),
    };
    const next = [...all, nextItem];
    writeAllOfflineQueues(next);
    return nextItem;
}

export function removeOfflinePrompt(id: string): void {
    const next = readAllOfflineQueues().filter((item) => item.id !== id);
    writeAllOfflineQueues(next);
}

export function clearOfflinePromptQueue(userId?: string): void {
    if (!userId) {
        writeAllOfflineQueues([]);
        return;
    }
    const next = readAllOfflineQueues().filter((item) => item.userId !== userId);
    writeAllOfflineQueues(next);
}

interface ScoredBookHit {
    file: StoredFile;
    score: number;
    snippets: string[];
    matchedAxes: string[];
}

interface ScoredVaultHit {
    doc: VaultDocument;
    score: number;
    snippets: string[];
    matchedAxes: string[];
}

function extractMatchingPassages(text: string, tokens: string[], maxPassages = 3): string[] {
    if (!text || !text.trim()) return [];
    const blocks = text
        .split(/\n{2,}|(?=\[\s*(?:صفحه|page)\s*\d+\s*\])/i)
        .map((b) => b.replace(/\s+/g, ' ').trim())
        .filter((b) => b.length >= 25);

    const scored = blocks.map((block) => {
        const norm = normalizePersianLegalText(block);
        let hits = 0;
        for (const t of tokens) {
            if (t.length >= 2 && norm.includes(t)) hits += 1;
        }
        return { block, hits };
    });

    const best = scored
        .filter((s) => s.hits > 0)
        .sort((a, b) => b.hits - a.hits)
        .slice(0, maxPassages)
        .map((s) => (s.block.length > 480 ? `${s.block.slice(0, 477)}...` : s.block));

    if (best.length > 0) return best;
    const head = text.replace(/\s+/g, ' ').trim();
    return head ? [head.length > 420 ? `${head.slice(0, 417)}...` : head] : [];
}

function scoreLibraryBooks(files: StoredFile[], normQuery: string, tokens: string[]): ScoredBookHit[] {
    const active = files.filter((f) => f.isActive !== false && ((f.textContent || '').trim().length > 0 || f.analysis?.summary));
    const hits: ScoredBookHit[] = [];

    for (const file of active) {
        const normName = normalizePersianLegalText(file.name);
        const normTopics = (file.analysis?.keyTopics || []).map((t) => normalizePersianLegalText(t));
        const normChapters = (file.analysis?.chapterAxes || []).map((c) => normalizePersianLegalText(c));
        const normAuthorities = (file.analysis?.citedAuthorities || []).map((a) => normalizePersianLegalText(a));
        const normSummary = normalizePersianLegalText(file.analysis?.summary || '');
        const normBody = normalizePersianLegalText((file.textContent || '').slice(0, 120000));

        let score = 0;
        const matchedAxes = new Set<string>();

        if (normQuery && normName.includes(normQuery)) score += 25;
        for (const token of tokens) {
            if (token.length < 2) continue;
            if (normName.includes(token)) score += 10;
            normTopics.forEach((nt, idx) => {
                if (nt.includes(token)) {
                    score += 12;
                    if (file.analysis?.keyTopics?.[idx]) matchedAxes.add(file.analysis.keyTopics[idx]);
                }
            });
            normChapters.forEach((nc, idx) => {
                if (nc.includes(token)) {
                    score += 10;
                    if (file.analysis?.chapterAxes?.[idx]) matchedAxes.add(file.analysis.chapterAxes[idx]);
                }
            });
            normAuthorities.forEach((na, idx) => {
                if (na.includes(token)) {
                    score += 9;
                    if (file.analysis?.citedAuthorities?.[idx]) matchedAxes.add(file.analysis.citedAuthorities[idx]);
                }
            });
            if (normSummary.includes(token)) score += 7;
            if (normBody.includes(token)) score += 5;
        }

        if (score > 0 || tokens.length === 0) {
            const snippets = extractMatchingPassages(file.textContent || file.analysis?.summary || '', tokens, 2);
            hits.push({
                file,
                score: score || 1,
                snippets,
                matchedAxes: Array.from(matchedAxes).slice(0, 5),
            });
        }
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, 5);
}

function scoreVaultDocs(docs: VaultDocument[], normQuery: string, tokens: string[]): ScoredVaultHit[] {
    const readable = docs.filter((d) => (d.textContent || '').trim().length > 0 || d.shortSummary);
    const hits: ScoredVaultHit[] = [];

    for (const doc of readable) {
        const normName = normalizePersianLegalText(doc.name);
        const normTopics = (doc.keyTopics || []).map((t) => normalizePersianLegalText(t));
        const normChapters = (doc.chapterAxes || []).map((c) => normalizePersianLegalText(c));
        const normSummary = normalizePersianLegalText(doc.shortSummary || '');
        const normBody = normalizePersianLegalText((doc.textContent || '').slice(0, 120000));

        let score = 0;
        const matchedAxes = new Set<string>();
        if (normQuery && normName.includes(normQuery)) score += 25;

        for (const token of tokens) {
            if (token.length < 2) continue;
            if (normName.includes(token)) score += 10;
            normTopics.forEach((nt, idx) => {
                if (nt.includes(token)) {
                    score += 11;
                    if (doc.keyTopics?.[idx]) matchedAxes.add(doc.keyTopics[idx]);
                }
            });
            normChapters.forEach((nc, idx) => {
                if (nc.includes(token)) {
                    score += 9;
                    if (doc.chapterAxes?.[idx]) matchedAxes.add(doc.chapterAxes[idx]);
                }
            });
            if (normSummary.includes(token)) score += 6;
            if (normBody.includes(token)) score += 4;
        }

        if (score > 0 || tokens.length === 0) {
            const chunkSnippets = (doc.chunks || [])
                .map((c) => {
                    const nc = normalizePersianLegalText(c.text);
                    const chits = tokens.filter((t) => t.length >= 2 && nc.includes(t)).length;
                    return { text: `[صفحه ${c.pageNumber}] ${c.text}`, chits };
                })
                .filter((x) => x.chits > 0)
                .sort((a, b) => b.chits - a.chits)
                .slice(0, 2)
                .map((x) => (x.text.length > 420 ? `${x.text.slice(0, 417)}...` : x.text));

            const snippets = chunkSnippets.length > 0
                ? chunkSnippets
                : extractMatchingPassages(doc.textContent || doc.shortSummary || '', tokens, 2);

            hits.push({
                doc,
                score: score || 1,
                snippets,
                matchedAxes: Array.from(matchedAxes).slice(0, 5),
            });
        }
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, 5);
}

export async function buildOfflineLegalRetrievalResponse(params: {
    query: string;
    userId: string;
    lang: Language;
    jurisdiction: string;
    personalFiles: StoredFile[];
    attachedFilesText?: Array<{ name: string; text: string }>;
    responseMode?: ResponseMode;
    toolKey?: string;
    toolTitle?: string;
}): Promise<{
    markdown: string;
    citationAudit: CitationAuditSummary;
    statutesFound: LegalCorpusEntry[];
    knowledgePackHitsCount: number;
    libraryHitsCount: number;
    vaultHitsCount: number;
}> {
    const {
        query,
        userId,
        lang,
        jurisdiction,
        personalFiles,
        attachedFilesText = [],
        responseMode = 'judicial',
        toolTitle = '',
    } = params;
    const isFa = lang === 'fa';
    const isResearchMode = responseMode === 'academic';
    const manualOffline = isManualOfflineMode();
    const normQuery = normalizePersianLegalText(query);
    const tokens = tokenizeSearchQuery(normQuery);

    const offlineCorpus = getOfflineLegalCorpusEntries();
    const statutesFound = searchLegalCorpus(offlineCorpus, query, {
        jurisdiction: jurisdiction || 'Iran',
        limit: 6,
    });
    const knowledgePackHits = searchOfflineAiKnowledgePack(query, responseMode, jurisdiction || 'Iran', 2);

    const vaultDocs = await listVaultDocuments(userId).catch(() => [] as VaultDocument[]);
    const libraryHits = scoreLibraryBooks(personalFiles, normQuery, tokens);
    const vaultHits = scoreVaultDocs(vaultDocs, normQuery, tokens);

    const attachedHits = attachedFilesText
        .filter((f) => (f.text || '').trim().length > 0)
        .map((f) => ({
            name: f.name,
            charCount: f.text.length,
            snippets: extractMatchingPassages(f.text, tokens, 3),
        }));

    const sections: string[] = [];

    const modeBadgeFa = isResearchMode ? 'حالت پژوهشی آفلاین' : 'حالت قضایی آفلاین';
    const modeBadgeEn = isResearchMode ? 'Offline Academic Research Mode' : 'Offline Judicial Analytics Mode';

    sections.push(
        isFa
            ? `### 📡 موتور هوشمند آفلاین خِرَدیار — ${modeBadgeFa}${toolTitle ? ` (${toolTitle})` : ''}\n\n${
                  manualOffline
                      ? 'شما **حالت آفلاین تک‌کلیک** را فعال کرده‌اید (بدون مصرف اینترنت). سامانه هم‌اکنون از **بسته دانش حقوقی آفلاین**، **مخزن منقح قوانین و آراء**، **کتابخانه شخصی**، **فایل‌های پیوست‌شده** و **مرکز اسناد محلی (IndexedDB)** برای ارائه تحلیل مستند استفاده می‌کند.'
                      : 'اتصال اینترنت در این لحظه برقرار نیست. سامانه تمام **بسته دانش حقوقی آفلاین**، **مخزن منقح قوانین و آراء همگام‌سازی‌شده**، **کتابخانه شخصی**، **فایل‌های پیوست‌شده** و **مرکز اسناد محلی (IndexedDB)** دستگاه شما را برای پاسخ به پرسش زیر جستجو و تحلیل کرده است.'
              }\n\n> **پیشنهاد همگام‌سازی ابری:** متن این درخواست در **«صف درخواست‌های آفلاین»** ثبت شد تا در صورت تمایل و پس از بازگشت به وضعیت آنلاین، تحلیل زاینده توسط موتور Gemini 4 و جستجوی زنده نیز روی آن اجرا گردد.`
            : `### 📡 KheradYar Offline Engine — ${modeBadgeEn}${toolTitle ? ` (${toolTitle})` : ''}\n\n${
                  manualOffline
                      ? 'You have switched on **1-Click Manual Offline Mode**. KheradYar is executing locally across your **Offline AI Legal Knowledge Pack**, **Verified Legal Corpus**, **Personal Library**, **Attached Files**, and **IndexedDB Document Vault**.'
                      : 'No active internet connection is detected. The application searched your **Offline AI Legal Knowledge Pack**, **Synced Legal Corpus**, **Attached Files**, **Personal Library**, and **IndexedDB Document Vault** on this device.'
              }\n\n> **Smart Sync:** This prompt is also queued in the **Offline Prompt Queue** if you later wish to run cloud Gemini 4 generative synthesis when online.`
    );

    if (attachedHits.length > 0) {
        const attLines = attachedHits.map((ah, idx) => {
            const snippetBlock = ah.snippets.length > 0
                ? ah.snippets.map((sn) => `> ${sn}`).join('\n')
                : `> ${isFa ? 'متن فایل با موفقیت به صورت آفلاین استخراج شد.' : 'Document text extracted offline.'}`;
            return `**${idx + 1}. ${ah.name}** (${ah.charCount.toLocaleString()} ${isFa ? 'کاراکتر استخراج‌شده' : 'chars extracted'})\n${snippetBlock}`;
        });
        sections.push(
            (isFa
                ? `### 📎 محتوای استخراج‌شده از فایل‌های پیوست این گفتگو (${attachedHits.length} فایل)`
                : `### 📎 Extracted Excerpts from Attached Files (${attachedHits.length})`) +
                '\n\n' +
                attLines.join('\n\n')
        );
    }

    if (knowledgePackHits.length > 0) {
        const kpLines = knowledgePackHits.map((entry, idx) => {
            const title = isFa ? entry.topicFa : entry.topicEn;
            const principles = isFa ? entry.doctrinalPrinciplesFa : entry.doctrinalPrinciplesEn;
            const anchors = entry.statutoryAnchors.map((s) => `- ${s}`).join('\n');
            const checklist = (isFa ? entry.analyticalChecklistFa : entry.analyticalChecklistEn)
                .map((c) => `- ${c}`)
                .join('\n');
            const distinction = isFa ? entry.criticalDistinctionFa : entry.criticalDistinctionEn;
            const inference = isFa ? entry.inferencePerspectiveFa : entry.inferencePerspectiveEn;
            return isFa
                ? `#### ${idx + 1}. ${title}\n\n${principles}\n\n**نصوص و مستندات مرجع:**\n${anchors}\n\n**چک‌لیست تحلیلی تراز دکتری (${isResearchMode ? 'پژوهشی' : 'قضایی'}):**\n${checklist}\n\n**مرزبندی دقیق مفهومی:** ${distinction}\n\n#### 💡 استنباط حقوقی خِرَدیار (تحلیل اجتهادی و زوایای پنهان مسأله)\n${inference}`
                : `#### ${idx + 1}. ${title}\n\n${principles}\n\n**Statutory & Doctrinal Anchors:**\n${anchors}\n\n**Doctoral Analytical Checklist (${isResearchMode ? 'Research' : 'Judicial'}):**\n${checklist}\n\n**Critical Distinction:** ${distinction}\n\n#### 💡 KheradYar Independent Legal Inference\n${inference}`;
        });
        sections.push(
            (isFa
                ? `### 🧠 چارچوب تحلیلی بسته دانش هوش مصنوعی آفلاین (نسخه ${OFFLINE_AI_PACK_VERSION})`
                : `### 🧠 Offline AI Doctrinal & Analytical Knowledge Pack (v${OFFLINE_AI_PACK_VERSION})`) +
                '\n\n' +
                kpLines.join('\n\n---\n\n')
        );
    }

    if (statutesFound.length > 0) {
        const statuteLines = statutesFound.map((s, idx) => {
            const rankBadge = s.status === 'in_force' ? (isFa ? 'نافذ' : 'In Force') : s.status;
            return `${idx + 1}. **${s.title}** (${s.codeName} • ${s.jurisdiction} • ${rankBadge})\n> ${s.exactText}`;
        });
        sections.push(
            (isFa
                ? `### ⚖️ مواد قانونی و اصول مستند یافت‌شده در مخزن آفلاین (${statutesFound.length} مورد)`
                : `### ⚖️ Verified Statutory & Constitutional Matches Found Offline (${statutesFound.length})`) +
                '\n\n' +
                statuteLines.join('\n\n')
        );
    }

    if (libraryHits.length > 0) {
        const libLines = libraryHits.map((hit, idx) => {
            const cat = hit.file.folderCategory || 'law_books';
            const catLabel = isFa
                ? RESEARCH_FOLDER_DEFINITIONS[cat]?.titleFa || cat
                : RESEARCH_FOLDER_DEFINITIONS[cat]?.titleEn || cat;
            const axes = (hit.matchedAxes.length > 0 ? hit.matchedAxes : hit.file.analysis?.keyTopics || []).slice(0, 5);
            const chapAxes = (hit.file.analysis?.chapterAxes || []).slice(0, 4);
            const blocks = [
                `**${idx + 1}. ${hit.file.name}** (${catLabel}${hit.file.pageCount ? ` • ${hit.file.pageCount} ${isFa ? 'صفحه' : 'pages'}` : ''})`,
                axes.length > 0 ? `- **${isFa ? 'محور مباحث ثبت‌شده' : 'Recorded Subject Axes'}:** ${axes.join(' · ')}` : '',
                chapAxes.length > 0 ? `- **${isFa ? 'سرفصل‌های سند' : 'Chapter Axes'}:** ${chapAxes.join(' · ')}` : '',
                hit.file.analysis?.summary ? `- **${isFa ? 'چکیده تحلیلی' : 'Summary'}:** ${hit.file.analysis.summary}` : '',
                hit.snippets.length > 0 ? hit.snippets.map((sn) => `> ${sn}`).join('\n') : '',
            ].filter(Boolean);
            return blocks.join('\n');
        });
        sections.push(
            (isFa
                ? `### 📚 نتایج استخراج‌شده از کتابخانه شخصی (${libraryHits.length} منبع)`
                : `### 📚 Excerpts Retrieved from Your Personal Library (${libraryHits.length})`) +
                '\n\n' +
                libLines.join('\n\n')
        );
    }

    if (vaultHits.length > 0) {
        const vaultLines = vaultHits.map((hit, idx) => {
            const catDef = getCategoryDefinition(hit.doc.documentCategory);
            const catLabel = isFa ? hit.doc.categoryLabelFa || catDef.labelFa : hit.doc.categoryLabelEn || catDef.labelEn;
            const axes = (hit.matchedAxes.length > 0 ? hit.matchedAxes : hit.doc.keyTopics || []).slice(0, 5);
            const blocks = [
                `**${idx + 1}. ${hit.doc.name}** (${catLabel} • ${hit.doc.pageCount} ${isFa ? 'صفحه' : 'pages'})`,
                axes.length > 0 ? `- **${isFa ? 'محور مباحث' : 'Subject Axes'}:** ${axes.join(' · ')}` : '',
                hit.doc.extractedParties?.length ? `- **${isFa ? 'طرفین' : 'Parties'}:** ${hit.doc.extractedParties.join(' | ')}` : '',
                hit.snippets.length > 0 ? hit.snippets.map((sn) => `> ${sn}`).join('\n') : '',
            ].filter(Boolean);
            return blocks.join('\n');
        });
        sections.push(
            (isFa
                ? `### 🗂️ اسناد مرتبط در مرکز اسناد و خزانه پرونده (${vaultHits.length} سند)`
                : `### 🗂️ Matching Documents in Local Document Vault (${vaultHits.length})`) +
                '\n\n' +
                vaultLines.join('\n\n')
        );
    }

    const markdown = sections.join('\n\n---\n\n');
    const citationAudit = verifyTextCitationsAgainstCorpus(
        `${query}\n${markdown}`,
        offlineCorpus,
        personalFiles.filter((f) => f.isActive !== false && f.textContent).map((f) => ({ name: f.name, textContent: f.textContent?.slice(0, 60000) }))
    );

    return {
        markdown,
        citationAudit,
        statutesFound,
        knowledgePackHitsCount: knowledgePackHits.length,
        libraryHitsCount: libraryHits.length,
        vaultHitsCount: vaultHits.length,
    };
}

export function generateOfflineStepOptions(params: {
    context: string;
    step: InteractiveStep;
    lang: Language;
    jurisdiction: string;
    anchorTopic?: string;
    personalFiles?: StoredFile[];
    existingOptionTexts?: string[];
}): InteractiveStepOption[] {
    const { context, step, lang, jurisdiction, anchorTopic = '', personalFiles = [], existingOptionTexts = [] } = params;
    const isFa = lang === 'fa';
    const existingLower = new Set(existingOptionTexts.map((t) => t.trim().toLowerCase()));
    const normQuery = normalizePersianLegalText(`${anchorTopic} ${context}`);
    const tokens = tokenizeSearchQuery(normQuery);

    const out: InteractiveStepOption[] = [];
    const seen = new Set<string>();

    const pushOption = (opt: InteractiveStepOption) => {
        const lower = opt.text.trim().toLowerCase();
        if (!opt.text.trim() || existingLower.has(lower) || seen.has(lower)) return;
        seen.add(lower);
        out.push(opt);
    };

    const corpus = getOfflineLegalCorpusEntries();
    const corpusMatches = searchLegalCorpus(corpus, anchorTopic || context || step.question, {
        jurisdiction: jurisdiction || 'Iran',
        limit: 4,
    });
    corpusMatches.forEach((entry, idx) => {
        pushOption({
            key: `off_corpus_${entry.id}_${idx}`,
            text: isFa
                ? `تحلیل ${anchorTopic ? `«${anchorTopic}» در پرتو ` : ''}${entry.title}`
                : `${anchorTopic ? `${anchorTopic}: ` : ''}${entry.title}`,
            description: entry.exactText.slice(0, 140) + (entry.exactText.length > 140 ? '...' : ''),
            source: `${entry.codeName} (${isFa ? 'مخزن محلی آفلاین' : 'Offline Synced Corpus'})`,
            isLiveSearch: false,
        });
    });

    const libMatches = scoreLibraryBooks(personalFiles, normQuery, tokens).slice(0, 3);
    libMatches.forEach((hit, idx) => {
        const topAxis = hit.matchedAxes[0] || hit.file.analysis?.keyTopics?.[0] || hit.file.name;
        pushOption({
            key: `off_lib_${idx}_${Date.now()}`,
            text: isFa
                ? `بررسی تطبیقی بر اساس منبع کتابخانه: ${topAxis}`
                : `Analyze based on Library Source: ${topAxis}`,
            description: hit.file.analysis?.summary?.slice(0, 130) || hit.snippets[0]?.slice(0, 130) || hit.file.name,
            source: `${hit.file.name} (${isFa ? 'کتابخانه شخصی محلی' : 'Local Personal Library'})`,
            isLiveSearch: false,
        });
    });

    // Ensure at least a helpful contextual fallback if step had zero base options
    if (out.length === 0) {
        const focus = anchorTopic || (isFa ? 'موضوع انتخاب‌شده' : 'Selected Topic');
        const templates = isFa
            ? [
                { key: 'off_tpl_1', text: `واکاوی مبانی قانونی و رویه قضایی ${focus}`, description: 'جستجو و انطباق در مخزن محلی قوانین و کتب کتابخانه شخصی' },
                { key: 'off_tpl_2', text: `چالش‌ها و تعارضات تفسیری مرتبط با ${focus}`, description: 'بررسی تطبیقی محورهای اسناد ثبت‌شده در حافظه محلی دستگاه' },
                { key: 'off_tpl_3', text: `الزامات شکلی، بار اثبات و مستندات ${focus}`, description: 'تطبیق با مستندات مرکز اسناد و قواعد دادرسی ذخیره‌شده' },
            ]
            : [
                { key: 'off_tpl_1', text: `Statutory foundations & precedents for ${focus}`, description: 'Match against locally synced verified legal corpus & personal books' },
                { key: 'off_tpl_2', text: `Doctrinal conflicts & evidentiary gaps in ${focus}`, description: 'Review local case vault axes and key topics offline' },
                { key: 'off_tpl_3', text: `Procedural compliance & burden of proof in ${focus}`, description: 'Evaluate local regulatory anchors stored on device' },
            ];
        templates.forEach((tpl) => {
            pushOption({
                ...tpl,
                source: isFa ? 'پیشنهادگر محلی آفلاین خِرَدیار' : 'KheradYar Offline Engine',
                isLiveSearch: false,
            });
        });
    }

    return out.slice(0, 5);
}
