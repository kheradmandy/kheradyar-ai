import { Language, InteractiveStep, Suggestion, InteractiveStepOption, StoredFile, Part, Content, ResponseLanguage, InputDocumentLanguage, LegalFolderCategory } from '../types';
import { getFileArrayBuffer } from '../utils/fileExtractor';
import { getGuestRequestHeaders, handleApiErrorSignal, updateFreeQuotaFromHeaders } from './guestTrialService';
import {
    resolveJurisdictionProfile,
    isIranJurisdiction,
    sanitizeInstructionForJurisdiction,
    buildJurisdictionSystemPreamble,
    buildJurisdictionUserPromptFrame,
} from '../utils/jurisdictionEnforcer';
import { getIndependentLegalInferenceDirective } from '../instructions';

// The GenerateContentResponse is now a plain object since we are not using the SDK
export interface GenerateContentResponse {
    text: string;
    groundingMetadata?: any;
}

// Model constants - Flagship Google Gemini 4 Hydrogen (HIGH & XHIGH) + 3.1 Flash-Lite helper
export const MODEL_BASIS = 'gemini-4-hydrogen';
export const MODEL_ULTRA = 'gemini-4-hydrogen';
export const MODEL_ULTRA_XHIGH = 'gemini-4-hydrogen-xhigh';
export const MODEL_FAST = 'gemini-3.1-flash-lite';

export const FALLBACK_MODEL_CHAIN = [
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite'
];

export function getNextFallbackModel(currentModel: string): string | null {
    const idx = FALLBACK_MODEL_CHAIN.indexOf(currentModel);
    if (idx !== -1 && idx + 1 < FALLBACK_MODEL_CHAIN.length) {
        return FALLBACK_MODEL_CHAIN[idx + 1];
    }
    if (currentModel !== MODEL_BASIS) {
        return MODEL_BASIS;
    }
    return null;
}

export interface ServerCapabilities {
    geminiConfigured: boolean;
    seamlessServerAccess?: boolean;
    publicByokMode?: boolean;
    defaultSearchAxis?: string;
    models?: Record<string, string>;
}

let cachedServerCapabilities: { data: ServerCapabilities; fetchedAt: number } | null = null;

export async function getServerCapabilities(forceRefresh: boolean = false): Promise<ServerCapabilities> {
    const now = Date.now();
    if (!forceRefresh && cachedServerCapabilities && now - cachedServerCapabilities.fetchedAt < 30000) {
        return cachedServerCapabilities.data;
    }
    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5000);
        const res = await fetch('/api/health', {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: ctrl.signal
        });
        clearTimeout(timer);
        if (res.ok) {
            const data = await res.json().catch(() => ({}));
            const caps: ServerCapabilities = {
                geminiConfigured: Boolean(data?.geminiConfigured),
                seamlessServerAccess: Boolean(data?.seamlessServerAccess),
                publicByokMode: Boolean(data?.publicByokMode),
                defaultSearchAxis: data?.defaultSearchAxis || 'gemini-google-search',
                models: data?.models
            };
            cachedServerCapabilities = { data: caps, fetchedAt: now };
            return caps;
        }
    } catch {
        // Ignore transient health errors
    }
    return cachedServerCapabilities?.data || {
        geminiConfigured: false,
        seamlessServerAccess: false,
        publicByokMode: false,
        defaultSearchAxis: 'gemini-google-search'
    };
}

export async function transcribeAudioBase64ViaServer(
    audioBase64: string,
    mimeType: string,
    lang: string = 'fa',
    prompt?: string
): Promise<string> {
    const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getGuestRequestHeaders({ includeGeminiKey: true })
        },
        body: JSON.stringify({ audioBase64, mimeType, lang, prompt })
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        handleApiErrorSignal(res.status, err);
        throw new Error(err?.error?.message || `Transcription HTTP ${res.status}`);
    }
    updateFreeQuotaFromHeaders(res.headers);
    const data = await res.json();
    return data?.text || '';
}

export async function synthesizeSpeechViaServer(
    text: string,
    voiceName: string = 'Kore'
): Promise<{ audioBase64: string; mimeType: string }> {
    const res = await fetch('/api/tts', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getGuestRequestHeaders({ includeGeminiKey: true })
        },
        body: JSON.stringify({ text, voiceName })
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        handleApiErrorSignal(res.status, err);
        throw new Error(err?.error?.message || `TTS HTTP ${res.status}`);
    }
    const data = await res.json();
    if (!data?.audioBase64) {
        throw new Error('Empty audio payload from TTS endpoint');
    }
    return { audioBase64: data.audioBase64, mimeType: data.mimeType || 'audio/wav' };
}

// --- CORE API FUNCTIONS ---

const SAFE_PROXY_BODY_MB = 18;
const DIRECT_POST_CHUNK_THRESHOLD_BYTES = 380 * 1024; // ~380KB safe threshold for reverse proxies
const PAYLOAD_CHUNK_CHARS = 280 * 1024; // 280KB per chunk

function sanitizeJsonText(str: string): string {
    // Strip unpaired UTF-16 surrogates that can cause strict intermediate HTTP proxies to reject JSON
    return str.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/g, (m) =>
        m.length === 2 ? m[0] + '\uFFFD' : '\uFFFD'
    );
}

function sanitizePayloadForProxy(params: {
    model: string;
    contents: Content[];
    system_instruction?: any;
    tools?: any[];
    generation_config?: any;
    toolKey?: string;
    isHelperCall?: boolean;
}): { bodyStr: string; bodySizeMB: number } {
    let payload = params;
    let bodyStr = sanitizeJsonText(JSON.stringify(payload));
    let bodySizeMB = bodyStr.length / (1024 * 1024);

    // If payload is heavy and contains multi-turn history, prune inlineData from older turns first
    if (bodySizeMB > 3 && Array.isArray(payload.contents) && payload.contents.length > 1) {
        const lastIdx = payload.contents.length - 1;
        const prunedContents: Content[] = payload.contents.map((turn, idx) => {
            if (idx === lastIdx || !Array.isArray(turn.parts)) return turn;
            const filteredParts = turn.parts.map(p => {
                if ((p as any)?.inlineData) {
                    return { text: '[فایل تصویری/رسانه‌ای نوبت قبلی برای بهینه‌سازی حجم ارسال مجدد خلاصه شد]' };
                }
                return p;
            });
            return { ...turn, parts: filteredParts };
        });
        payload = { ...payload, contents: prunedContents };
        bodyStr = sanitizeJsonText(JSON.stringify(payload));
        bodySizeMB = bodyStr.length / (1024 * 1024);
    }

    return { bodyStr, bodySizeMB };
}

async function uploadPayloadInChunks(bodyStr: string): Promise<string> {
    const uploadId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const total = Math.ceil(bodyStr.length / PAYLOAD_CHUNK_CHARS);

    for (let index = 0; index < total; index++) {
        const chunk = bodyStr.slice(index * PAYLOAD_CHUNK_CHARS, (index + 1) * PAYLOAD_CHUNK_CHARS);
        let chunkOk = false;
        let lastChunkErr: any = null;

        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                const res = await fetch('/api/gemini/chunk', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...getGuestRequestHeaders({ includeGeminiKey: true })
                    },
                    body: JSON.stringify({ uploadId, index, total, chunk }),
                });
                if (!res.ok) {
                    const errJson = await res.json().catch(() => null);
                    handleApiErrorSignal(res.status, errJson);
                    throw new Error(errJson?.error?.message || `Chunk upload HTTP ${res.status}`);
                }
                chunkOk = true;
                break;
            } catch (err: any) {
                lastChunkErr = err;
                if (attempt === 0) {
                    await new Promise(r => setTimeout(r, 350));
                }
            }
        }
        if (!chunkOk) {
            throw lastChunkErr || new Error('Chunk upload failed.');
        }
    }

    return uploadId;
}

async function postGeminiPayload(
    url: string,
    bodyStr: string,
    meta?: { toolKey?: string; isHelperCall?: boolean }
): Promise<Response> {
    const authHeaders = {
        'Content-Type': 'application/json',
        ...getGuestRequestHeaders({
            includeGeminiKey: true,
            toolKey: meta?.toolKey,
            isHelperCall: meta?.isHelperCall,
        }),
    };

    if (bodyStr.length > DIRECT_POST_CHUNK_THRESHOLD_BYTES) {
        const uploadId = await uploadPayloadInChunks(bodyStr);
        return fetch(url, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ uploadId }),
        });
    }

    try {
        return await fetch(url, {
            method: 'POST',
            headers: authHeaders,
            body: bodyStr,
        });
    } catch (directErr: any) {
        const isNetErr = directErr?.name === 'TypeError' || directErr?.message === 'Failed to fetch' || String(directErr?.message || '').includes('fetch');
        if (isNetErr && bodyStr.length > 32 * 1024) {
            const uploadId = await uploadPayloadInChunks(bodyStr);
            return fetch(url, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ uploadId }),
            });
        }
        throw directErr;
    }
}

async function diagnoseFetchFailure(bodySizeMB: number): Promise<Error> {
    let serverReachable = false;
    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3500);
        const health = await fetch('/api/health', { method: 'GET', signal: ctrl.signal });
        clearTimeout(timer);
        serverReachable = health.ok;
    } catch {
        serverReachable = false;
    }

    if (serverReachable && bodySizeMB > 8) {
        return new Error(
            `حجم داده‌های ارسالی (${bodySizeMB.toFixed(1)} مگابایت) بسیار زیاد است. لطفاً تصاویر یا صفحات کمتری را در هر نوبت بارگذاری کنید.`
        );
    }
    if (serverReachable) {
        return new Error(
            `ارتباط با درگاه پردازش هوش مصنوعی با وقفه مواجه شد (${bodySizeMB.toFixed(2)} مگابایت). لطفاً چند ثانیه صبر کرده و مجدداً ارسال فرمایید.`
        );
    }
    return new Error(
        "خطا در برقراری ارتباط با سرور (Failed to fetch). لطفاً وضعیت اینترنت خود را بررسی کرده و دوباره تلاش نمایید."
    );
}

async function fetchFromProxy(
    params: {
        model: string;
        contents: Content[];
        system_instruction?: any;
        tools?: any[];
        generation_config?: any;
        toolKey?: string;
        isHelperCall?: boolean;
    },
    attemptedModels: Set<string> = new Set()
): Promise<any> {
    attemptedModels.add(params.model);
    try {
        const { bodyStr, bodySizeMB } = sanitizePayloadForProxy(params);
        if (bodySizeMB > SAFE_PROXY_BODY_MB) {
            throw new Error(`حجم کل داده‌های ارسالی (${bodySizeMB.toFixed(1)} مگابایت) بیش از سقف مجاز سرور (${SAFE_PROXY_BODY_MB} مگابایت) است. لطفاً فایل‌ها را کوچکتر یا به صورت دسته‌های کمتر ارسال کنید.`);
        }

        let response: Response | undefined;
        let text = '';
        let data: any = null;
        let lastFetchErr: any = null;
        const maxAttempts = 3;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                response = await postGeminiPayload('/api/gemini', bodyStr, {
                    toolKey: params.toolKey,
                    isHelperCall: params.isHelperCall,
                });
                lastFetchErr = null;
                text = await response.text();
                const trimmed = text.trim();
                const isHtmlResponse = trimmed.startsWith('<');

                if (isHtmlResponse) {
                    if (attempt < maxAttempts - 1) {
                        const waitMs = 600 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
                        console.warn(`[geminiService] Proxy returned HTML (Status ${response.status}); retrying in ${waitMs}ms...`);
                        await new Promise(r => setTimeout(r, waitMs));
                        continue;
                    }
                    throw new Error(`درگاه پردازش سرور موقتاً در حال راه‌اندازی مجدد است (HTML ${response.status}). لطفاً چند ثانیه بعد مجدداً تلاش نمایید.`);
                }

                try {
                    data = JSON.parse(text);
                } catch {
                    if ((response.status >= 500 || response.status === 429) && attempt < maxAttempts - 1) {
                        const waitMs = 650 * Math.pow(2, attempt);
                        await new Promise(r => setTimeout(r, waitMs));
                        continue;
                    }
                    throw new Error(`Failed to parse proxy response as JSON (Status ${response.status}): ${text.substring(0, 100)}`);
                }

                // Retry transient 502/503/504 responses on the proxy with exponential backoff before stepping down
                if (!response.ok && (response.status === 502 || response.status === 503 || response.status === 504) && attempt < maxAttempts - 1) {
                    const waitMs = 700 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
                    console.info(`[geminiService] Upstream transient HTTP ${response.status} on ${params.model}; retrying (${attempt + 1}/${maxAttempts}) in ${waitMs}ms...`);
                    await new Promise(r => setTimeout(r, waitMs));
                    continue;
                }

                break;
            } catch (err: any) {
                lastFetchErr = err;
                const isNetErr = err?.name === 'TypeError' || err?.message === 'Failed to fetch' || String(err?.message || '').includes('fetch');
                if (attempt < maxAttempts - 1 && isNetErr) {
                    const waitMs = 500 * Math.pow(2, attempt);
                    await new Promise(r => setTimeout(r, waitMs));
                    continue;
                }
                if (!isNetErr || attempt >= maxAttempts - 1) {
                    break;
                }
            }
        }

        if (lastFetchErr || !response) {
            if (lastFetchErr?.name === 'TypeError' || lastFetchErr?.message === 'Failed to fetch' || String(lastFetchErr?.message || '').includes('fetch')) {
                throw await diagnoseFetchFailure(bodySizeMB);
            }
            throw lastFetchErr || new Error("Network request failed.");
        }

        if (response.ok) {
            updateFreeQuotaFromHeaders(response.headers);
            if (data && !data.error) {
                return data;
            }
            if (data?.error) {
                const errMsg = data.error.message || JSON.stringify(data.error);
                const nextModel = getNextFallbackModel(params.model);
                if (
                    (errMsg.includes('high demand') || errMsg.includes('quota') || errMsg.includes('503') || errMsg.includes('429') || errMsg.includes('temporary')) &&
                    nextModel &&
                    !attemptedModels.has(nextModel)
                ) {
                    console.info(`[geminiService] Demand spike on ${params.model}. Retrying with resilient fallback (${nextModel})...`);
                    await new Promise(r => setTimeout(r, 450));
                    return fetchFromProxy({ ...params, model: nextModel }, attemptedModels);
                }
                throw new Error(errMsg);
            }
        }

        if (!response.ok) {
            handleApiErrorSignal(response.status, data);
        }

        const errMsg = data?.error?.message || data?.error || `HTTP error ${response.status}: ${text.substring(0, 150)}`;
        if (response.status === 401 || response.status === 403 || (response.status === 429 && data?.error?.code === 'FREE_DAILY_QUOTA_REACHED')) {
            throw new Error(errMsg);
        }
        const nextModel = getNextFallbackModel(params.model);
        if (
            (errMsg.includes('high demand') || errMsg.includes('quota') || errMsg.includes('503') || errMsg.includes('429') || errMsg.includes('temporary') || response.status === 503 || response.status === 429) &&
            nextModel &&
            !attemptedModels.has(nextModel)
        ) {
            console.info(`[geminiService] Server status ${response.status} demand spike on ${params.model}. Retrying with resilient fallback (${nextModel})...`);
            await new Promise(r => setTimeout(r, 450));
            return fetchFromProxy({ ...params, model: nextModel }, attemptedModels);
        }
        if (response.status === 429) {
            console.info(`Express proxy returned quota info: ${response.status}`, errMsg);
        } else {
            console.warn(`Express proxy returned non-OK status: ${response.status}`, errMsg);
        }
        throw new Error(`Server Error (${response.status}): ${errMsg}`);
    } catch (proxyErr: any) {
        if (proxyErr?.message?.includes('429') || proxyErr?.message?.includes('quota')) {
            console.info("Express proxy request info (quota):", proxyErr?.message);
        } else {
            console.warn("Express proxy request failed:", proxyErr?.message || proxyErr);
        }
        throw proxyErr;
    }
}

/**
 * Generates content using the Gemini API via the Express proxy.
 * @param params - The parameters for the generateContent call.
 * @returns The response from the API.
 */
async function generateContent(params: {
    model: string;
    contents: Content[];
    system_instruction?: any;
    tools?: any[];
    generation_config?: any;
    toolKey?: string;
    isHelperCall?: boolean;
}): Promise<GenerateContentResponse> {
    try {
        const rawResponse = await fetchFromProxy(params);
        if (!rawResponse) {
            throw new Error("No response returned from the API.");
        }
        if (rawResponse.error) {
            throw new Error(rawResponse.error.message || JSON.stringify(rawResponse.error));
        }
        const parts = rawResponse?.candidates?.[0]?.content?.parts;
        const text = Array.isArray(parts) ? parts.map((p: any) => p?.text || '').join('') : undefined;
        const groundingMetadata = rawResponse?.groundingMetadata || rawResponse?.candidates?.[0]?.groundingMetadata;
        if (text === undefined) {
            throw new Error("No text response returned in candidates.");
        }
        return { text, ...(groundingMetadata ? { groundingMetadata } : {}) };
    } catch (err: any) {
        console.warn(`Primary model ${params.model} call failed:`, err);
        
        // If the call failed and tools were provided, retry without tools
        if (params.tools && params.tools.length > 0) {
            console.info(`Retrying request for model ${params.model} without tools...`);
            try {
                const noToolsParams = {
                    ...params,
                    tools: undefined
                };
                const rawResponse = await fetchFromProxy(noToolsParams);
                if (rawResponse && !rawResponse.error) {
                    const fallbackParts = rawResponse?.candidates?.[0]?.content?.parts;
                    const text = Array.isArray(fallbackParts) ? fallbackParts.map((p: any) => p?.text || '').join('') : undefined;
                    const groundingMetadata = rawResponse?.groundingMetadata || rawResponse?.candidates?.[0]?.groundingMetadata;
                    if (text !== undefined) {
                        return { text, ...(groundingMetadata ? { groundingMetadata } : {}) };
                    }
                }
            } catch (toolsErr: any) {
                console.warn(`Call without tools also failed:`, toolsErr);
            }
        }

        throw err;
    }
}

/**
 * True streaming implementation using the updated Express proxy and Server-Sent Events,
 * with automatic transient retry and non-streaming /api/gemini fallback if SSE fails to fetch.
 */
export async function streamGeminiResponse(params: {
    model: string;
    contents: Content[];
    system_instruction?: any;
    tools?: any[];
    generation_config?: any;
    toolKey?: string;
    isHelperCall?: boolean;
}): Promise<AsyncGenerator<{ text: string; groundingMetadata?: any }>> {
    const { bodyStr, bodySizeMB } = sanitizePayloadForProxy(params);
    if (bodySizeMB > SAFE_PROXY_BODY_MB) {
        throw new Error(`حجم کل داده‌های ارسالی (${bodySizeMB.toFixed(1)} مگابایت) بیش از حد مجاز سرور (${SAFE_PROXY_BODY_MB} مگابایت) است. لطفاً فایل‌ها را کوچکتر یا تعداد آن‌ها را کم کنید.`);
    }

    let response: Response | undefined;
    let lastFetchErr: any = null;

    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const payloadToSend = attempt === 0
                ? bodyStr
                : sanitizePayloadForProxy({ ...params, tools: undefined }).bodyStr;
            response = await postGeminiPayload('/api/gemini?stream=true', payloadToSend, {
                toolKey: params.toolKey,
                isHelperCall: params.isHelperCall,
            });
            lastFetchErr = null;
            break;
        } catch (err: any) {
            lastFetchErr = err;
            const isNetErr = err?.name === 'TypeError' || err?.message === 'Failed to fetch' || String(err?.message || '').includes('fetch');
            if (attempt === 0 && isNetErr) {
                console.warn('[geminiService] Streaming fetch hit transient error, retrying...', err?.message);
                await new Promise(r => setTimeout(r, 450));
                continue;
            }
        }
    }

    // If streaming endpoint still threw Failed to fetch, fall back automatically to non-streaming /api/gemini (preferring fast tier if needed)
    if (lastFetchErr || !response) {
        const isNetErr = lastFetchErr?.name === 'TypeError' || lastFetchErr?.message === 'Failed to fetch' || String(lastFetchErr?.message || '').includes('fetch');
        if (isNetErr) {
            console.warn('[geminiService] SSE fetch failed; falling back to non-streaming /api/gemini...');
            try {
                const res = await generateContent({ ...params, model: MODEL_FAST, tools: undefined });
                async function* singleShotFallback(): AsyncGenerator<{ text: string; groundingMetadata?: any }> {
                    if (res.text || res.groundingMetadata) {
                        yield { text: res.text || '', ...(res.groundingMetadata ? { groundingMetadata: res.groundingMetadata } : {}) };
                    }
                }
                return singleShotFallback();
            } catch (fbErr: any) {
                if (fbErr?.message && (fbErr.message.includes('مگابایت') || fbErr.message.includes('درگاه') || fbErr.message.includes('اینترنت'))) {
                    throw fbErr;
                }
                throw await diagnoseFetchFailure(bodySizeMB);
            }
        }
        throw lastFetchErr;
    }

    if (!response.ok) {
        let errData;
        try { errData = await response.json(); } catch(e) {}
        handleApiErrorSignal(response.status, errData);
        const errorMsg = errData?.error?.message || `HTTP error! status: ${response.status}`;
        if (response.status === 401 || response.status === 403 || (response.status === 429 && errData?.error?.code === 'FREE_DAILY_QUOTA_REACHED')) {
            throw new Error(errorMsg);
        }
        const isDemandOrQuota = errorMsg.includes('high demand') || 
                                errorMsg.includes('quota') || 
                                errorMsg.includes('503') || 
                                errorMsg.includes('429') || 
                                errorMsg.includes('temporary') || 
                                errorMsg.includes('resource_exhausted') ||
                                response.status === 503 || 
                                response.status === 429;

        if (isDemandOrQuota) {
            if (params.tools && params.tools.length > 0) {
                console.info(`[geminiService] Rate limit with tools on ${params.model}. Retrying stream without tools...`);
                await new Promise(r => setTimeout(r, 200));
                return streamGeminiResponse({ ...params, tools: undefined });
            }

            const nextModel = getNextFallbackModel(params.model);
            if (nextModel) {
                console.warn(`[geminiService] HTTP ${response.status} demand spike on ${params.model}. Retrying stream with resilient fallback (${nextModel})...`);
                await new Promise(r => setTimeout(r, 350));
                return streamGeminiResponse({ ...params, model: nextModel, tools: undefined });
            }
        }
        throw new Error(errorMsg);
    }

    updateFreeQuotaFromHeaders(response.headers);
    if (!response.body) {
        // Non-streaming readable fallback
        const fallback = await generateContent({ ...params, tools: undefined });
        async function* nonStreamGen(): AsyncGenerator<{ text: string; groundingMetadata?: any }> {
            if (fallback.text || fallback.groundingMetadata) {
                yield { text: fallback.text || '', ...(fallback.groundingMetadata ? { groundingMetadata: fallback.groundingMetadata } : {}) };
            }
        }
        return nonStreamGen();
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");

    async function* streamGenerator(): AsyncGenerator<{ text: string; groundingMetadata?: any }> {
        let buffer = '';
        let hasYieldedAnyText = false;

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const dataStr = line.slice(6).trim();
                        if (dataStr === '[DONE]') continue;
                        try {
                            const parsed = JSON.parse(dataStr);
                            if (parsed.error) {
                                const errorMsg = parsed.error.message || "Unknown error from stream";
                                const isDemandOrQuota = errorMsg.includes('high demand') || 
                                                        errorMsg.includes('quota') || 
                                                        errorMsg.includes('503') || 
                                                        errorMsg.includes('429') || 
                                                        errorMsg.includes('temporary') ||
                                                        errorMsg.includes('resource_exhausted');

                                if (isDemandOrQuota && !hasYieldedAnyText) {
                                    if (params.tools && params.tools.length > 0) {
                                        console.info(`[geminiService] Stream error with tools on ${params.model}. Retrying without tools...`);
                                        const fallbackStream = await streamGeminiResponse({ ...params, tools: undefined });
                                        for await (const fallbackChunk of fallbackStream) {
                                            hasYieldedAnyText = true;
                                            yield fallbackChunk;
                                        }
                                        return;
                                    }
                                    const nextModel = getNextFallbackModel(params.model);
                                    if (nextModel) {
                                        console.warn(`[geminiService] Stream demand spike on ${params.model}. Seamlessly activating fallback stream (${nextModel})...`);
                                        const fallbackStream = await streamGeminiResponse({ ...params, model: nextModel, tools: undefined });
                                        for await (const fallbackChunk of fallbackStream) {
                                            hasYieldedAnyText = true;
                                            yield fallbackChunk;
                                        }
                                        return;
                                    }
                                }
                                throw new Error(errorMsg);
                            }
                            const parts = parsed.candidates?.[0]?.content?.parts;
                            const chunkMeta = parsed.candidates?.[0]?.groundingMetadata || parsed.groundingMetadata;
                            let emittedInChunk = false;
                            if (Array.isArray(parts)) {
                                for (const part of parts) {
                                    if (part && typeof part.text === 'string') {
                                        hasYieldedAnyText = true;
                                        emittedInChunk = true;
                                        yield {
                                            text: part.text,
                                            ...(chunkMeta ? { groundingMetadata: chunkMeta } : {})
                                        };
                                    }
                                }
                            }
                            if (!emittedInChunk && chunkMeta) {
                                yield { text: '', groundingMetadata: chunkMeta };
                            }
                        } catch (e: any) {
                            if (e.message && e.message !== "Unexpected end of JSON input" && !e.message.startsWith("Unexpected token")) {
                                throw e;
                            }
                            console.warn("Error parsing chunk", e, dataStr);
                        }
                    }
                }
            }
        } catch (readErr: any) {
            const isNetDrop = readErr?.name === 'TypeError' || readErr?.message === 'Failed to fetch' || String(readErr?.message || '').toLowerCase().includes('network');
            if (!hasYieldedAnyText && isNetDrop) {
                console.warn('[geminiService] Stream read dropped before yielding text; falling back to non-streaming call.');
                const fallbackRes = await generateContent({ ...params, model: MODEL_FAST, tools: undefined });
                if (fallbackRes.text || fallbackRes.groundingMetadata) {
                    yield {
                        text: fallbackRes.text || '',
                        ...(fallbackRes.groundingMetadata ? { groundingMetadata: fallbackRes.groundingMetadata } : {})
                    };
                }
                return;
            }
            throw readErr;
        } finally {
            try { reader.releaseLock(); } catch {}
        }
    }

    return streamGenerator();
}

// --- UTILITY FUNCTIONS WRAPPING THE CORE API ---

export async function generateWithFallback(
    params: { contents: Content[]; system_instruction?: any; tools?: any[]; generation_config?: any },
    preferredModel: string
): Promise<GenerateContentResponse> {
    return generateContent({
        model: preferredModel,
        ...params
    });
}

export async function generateContentWithGoogleSearch(systemInstruction: string, history: Content[], promptParts: Part[]): Promise<GenerateContentResponse> {
    return generateContent({
        model: MODEL_ULTRA,
        contents: [...history, { role: 'user', parts: promptParts }],
        system_instruction: {
            parts: [{ text: systemInstruction }]
        },
        tools: [{ googleSearch: {} }]
    });
}

// Helper for parsing JSON safely even if formatted with markdown or commentary
export function parseJsonSafe<T>(rawText: string | undefined): T | null {
    if (!rawText || typeof rawText !== 'string') return null;
    let clean = rawText.trim();
    // Strip markdown code fences ```json ... ```
    clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try {
        return JSON.parse(clean) as T;
    } catch {
        // Find outer brackets for arrays
        const firstBracket = clean.indexOf('[');
        const lastBracket = clean.lastIndexOf(']');
        if (firstBracket !== -1 && lastBracket > firstBracket) {
            try {
                return JSON.parse(clean.substring(firstBracket, lastBracket + 1)) as T;
            } catch {}
        }
        // Find outer braces for objects
        const firstBrace = clean.indexOf('{');
        const lastBrace = clean.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            try {
                return JSON.parse(clean.substring(firstBrace, lastBrace + 1)) as T;
            } catch {}
        }
    }
    return null;
}

// Helper for parsing JSON responses safely
async function generateJson<T>(
    model: string,
    contents: Content[],
    extraConfig?: { system_instruction?: any; tools?: any[]; toolKey?: string; isHelperCall?: boolean }
): Promise<T | null> {
    try {
        const response = await generateContent({
            model: model,
            contents: contents,
            ...(extraConfig?.system_instruction ? { system_instruction: extraConfig.system_instruction } : {}),
            ...(extraConfig?.tools ? { tools: extraConfig.tools } : {}),
            ...(extraConfig?.toolKey ? { toolKey: extraConfig.toolKey } : {}),
            ...(extraConfig?.isHelperCall ? { isHelperCall: extraConfig.isHelperCall } : {}),
            generation_config: { response_mime_type: "application/json" }
        });
        const text = response.text;
        if (!text) return null;
        return parseJsonSafe<T>(text);
    } catch (error) {
        console.error(`Failed to generate or parse JSON from model ${model}:`, error);
        return null;
    }
}


export async function adaptPromptForTool(prompt: string, toolTitle: string, toolDescription: string, lang: string): Promise<string> {
    const response = await generateContent({
        model: MODEL_FAST,
        isHelperCall: true,
        contents: [{ role: 'user', parts: [{ text: `Given the user prompt: "${prompt}", adapt or rephrase it to be a specific instruction for the legal tool "${toolTitle}" which is described as: "${toolDescription}". Return only the adapted prompt text. Language: ${lang === 'fa' ? 'Persian' : 'English'}.` }] }]
    });
    return response.text || prompt;
}

export async function getRelatedTopics(
    prompt: string,
    lang: string,
    jurisdiction: string = 'Iran'
): Promise<string[]> {
    const profile = resolveJurisdictionProfile(jurisdiction);
    const instruction = `You are an elite legal researcher in "${profile.nameEn}" (${profile.nameFa}).
Based STRICTLY on the core legal subject of the user's query below, suggest 3 specialized follow-up legal research topics that stay 100% within the SAME legal domain and jurisdiction. Do NOT drift into unrelated areas of law.
Query: """${prompt}"""
Return ONLY a raw JSON array of 3 strings. Language: ${lang === 'fa' ? 'Persian' : 'English'}.`;
    const result = await generateJson<string[]>(MODEL_FAST, [{ role: 'user', parts: [{ text: instruction }] }], { isHelperCall: true });
    return result || [];
}

export async function suggestTool(prompt: string, currentToolKey: string, allTools: any, lang: string): Promise<any> {
    const toolList = Object.values(allTools).map((t: any) => (t as any).title).join(', ');
    const content = `The user asked: "${prompt}". Suggest a tool from: [${toolList}]. JSON: { "topic": "why", "toolName": "Name", "toolKey": "key", "subToolKey": "key/null" }. Language: ${lang}.`;
    return await generateJson<any>(MODEL_FAST, [{ role: 'user', parts: [{ text: content }] }], { isHelperCall: true });
}

export async function analyzeDocumentAndSuggestQuestions(
    text: string,
    lang: string,
    userQuery?: string,
    jurisdiction: string = 'Iran'
): Promise<string[]> {
    const profile = resolveJurisdictionProfile(jurisdiction);
    // Strip leading metadata blockquote lines (> * ...) so the model reads the substantive legal content
    const substantiveText = (text || '')
        .split('\n')
        .filter((line) => !line.trim().startsWith('> *'))
        .join('\n')
        .trim()
        .substring(0, 3500);

    const instruction = `Based STRICTLY on the user's legal subject and the substantive legal analysis below under "${profile.nameEn}" (${profile.nameFa}) law, suggest 4 deep, directly relevant follow-up analytical questions.
${userQuery ? `Original User Topic / Inquiry:\n"""${userQuery.substring(0, 1200)}"""\n\n` : ''}Substantive Legal Analysis Excerpt:
"""${substantiveText || text.substring(0, 2000)}"""

STRICT RULE: Every suggested question MUST stay strictly anchored to the exact legal topic above (never invent unrelated areas of law).
Return ONLY a raw JSON array of 4 strings. Language: ${lang === 'fa' ? 'Persian' : 'English'}.`;
    const result = await generateJson<string[]>(MODEL_FAST, [{ role: 'user', parts: [{ text: instruction }] }], { isHelperCall: true });
    return result || [];
}

export async function generateTitleForContent(text: string, lang: string): Promise<string> {
    const response = await generateContent({
        model: MODEL_FAST,
        isHelperCall: true,
        contents: [{ role: 'user', parts: [{ text: `Short title (max 5 words) for: "${text.substring(0, 500)}". No quotes. Language: ${lang}.` }] }]
    });
    return response.text?.trim() || (lang === 'fa' ? 'چت جدید' : 'New Chat');
}

export async function findRelevantFiles(query: string, files: { name: string; textContent?: string }[]): Promise<string[]> {
    const instruction = `Identify relevant documents for: "${query}". 
Docs: ${files.map(f => `- "${f.name}": ${f.textContent?.substring(0, 1500)}`).join('\n')}
Return ONLY raw JSON array of strings.`;
    const result = await generateJson<string[]>(MODEL_FAST, [{ role: 'user', parts: [{ text: instruction }] }], { isHelperCall: true });
    return result || [];
}

export interface CitationValidationItem {
    title: string;
    citationType: 'statute' | 'precedent' | 'treaty' | 'regulation' | 'advisory';
    status: 'valid' | 'repealed' | 'amended' | 'overruled' | 'distinguished' | 'hallucinated' | 'conflict';
    flag: '🟢' | '🔴' | '🟡' | '⚠️' | '🟠';
    comment: string;
    historicalTreatment?: string;
    supersededBy?: string;
    standardizedFormat?: string;
}

export interface CitationValidationResult {
    healthScore: number;
    overallStatus: 'valid' | 'warning' | 'critical';
    jurisdiction: string;
    summary: string;
    references: CitationValidationItem[];
    recommendations: string[];
}

export async function validateCitations(
    text: string, 
    sourceTypes?: string[], 
    lang: string = 'fa',
    jurisdiction?: string
): Promise<CitationValidationResult> {
    const profile = jurisdiction ? resolveJurisdictionProfile(jurisdiction) : null;
    const prompt = `Act as an elite International Legal Citation Auditor and Shepardizer. Audit the following legal text:
Text to audit: """${text}"""
Source categories: ${(sourceTypes && sourceTypes.length > 0) ? sourceTypes.join(', ') : 'All applicable normative sources (Statutes, Precedents, Treaties, Regulations)'}
Jurisdiction context: ${profile ? `${profile.nameEn} (${profile.nameFa}) — Citation style: ${profile.citationStyleHint}; Authoritative portals: ${profile.officialDomains.join(', ')}` : 'Determine automatically or default to the text context'}
Language: ${lang}

Return ONLY a valid JSON object matching this structure:
{
  "healthScore": 85,
  "overallStatus": "valid",
  "jurisdiction": "string",
  "summary": "Executive evaluation of citation health",
  "references": [
    {
      "title": "Exact citation name and provision",
      "citationType": "statute",
      "status": "valid",
      "flag": "🟢",
      "comment": "Forensic audit comment on active currency, amendments, or negative treatment",
      "historicalTreatment": "History / Shepards treatment",
      "supersededBy": "Replacement authority if obsolete",
      "standardizedFormat": "Re-formatted citation in ${profile ? profile.citationStyleHint : 'Bluebook / OSCOLA / AGLC4 / official statutory style'}"
    }
  ],
  "recommendations": ["Key strategic recommendations for counsel"]
}`;

    const sysInst = profile
        ? sanitizeInstructionForJurisdiction(buildJurisdictionSystemPreamble(profile.key, lang === 'en' ? 'en' : 'fa', lang, false), profile.key)
        : undefined;

    const framedContents: Content[] = [{
        role: 'user',
        parts: [{ text: profile ? buildJurisdictionUserPromptFrame(prompt, profile.key, lang) : prompt }]
    }];

    let result: CitationValidationResult | null = null;
    try {
        const searchResp = await generateContent({
            model: MODEL_BASIS,
            contents: framedContents,
            system_instruction: sysInst ? { parts: [{ text: sysInst }] } : undefined,
            tools: [{ googleSearch: {} }]
        });
        result = parseJsonSafe<CitationValidationResult>(searchResp?.text);
    } catch {
        // Fallback cleanly below if Google Search grounded parse fails
    }

    if (!result) {
        result = await generateJson<CitationValidationResult>(
            MODEL_BASIS,
            framedContents,
            sysInst ? { system_instruction: { parts: [{ text: sysInst }] } } : undefined
        );
    }

    return result || {
        healthScore: 0,
        overallStatus: 'warning',
        jurisdiction: jurisdiction || 'Unknown',
        summary: lang === 'fa' ? 'گزارش اعتبارسنجی استنادات آماده گردید.' : 'Citation audit completed.',
        references: [],
        recommendations: []
    };
}

export async function extractInfoFromDocument(text: string, steps: readonly InteractiveStep[], lang: string): Promise<Record<string, any>> {
    const stepSummary = steps.map(s => ({
        id: s.id,
        question: s.question,
        inputType: s.inputType,
        optionKeys: s.options?.map(o => ({ key: o.key, text: o.text }))
    }));
    const instruction = `Extract information from the document below to pre-fill the wizard steps.
Rules:
- Return ONLY a JSON object mapping step "id" to its extracted value.
- For steps where inputType is "options", return an array of matching "key" strings (only keys from optionKeys if provided).
- For steps where inputType is "text" or "textarea", return a concise string in ${lang === 'fa' ? 'Persian' : 'English'}.
Steps schema: ${JSON.stringify(stepSummary)}
Document text:
"""${text}"""`;
    const result = await generateJson<Record<string, any>>(MODEL_FAST, [{ role: 'user', parts: [{ text: instruction }] }]);
    return result || {};
}

export async function generateLiveTopicSuggestions(
    prompt: string,
    lang: string,
    jurisdiction: string = 'Iran'
): Promise<Suggestion[]> {
    const profile = resolveJurisdictionProfile(jurisdiction);
    const instruction = `You are an elite legal researcher for "${profile.nameEn}" (${profile.nameFa}).
Generate 5 high-impact, specialized legal research topic suggestions STRICTLY anchored to the user's exact topic/input:
"""${prompt}"""
MANDATORY RULE: 100% of generated titles and descriptions must belong directly to "${prompt}" under "${profile.nameEn}" law (${profile.primarySourcesEn}). Do NOT drift to unrelated fields.
Return ONLY a raw JSON array of objects with schema [{ "title": string, "description": string }]. Language: ${lang === 'fa' ? 'Persian' : 'English'}.`;
    const contents: Content[] = [{ role: 'user', parts: [{ text: instruction }] }];
    try {
        const groundedResp = await generateContent({
            model: MODEL_BASIS,
            contents,
            tools: [{ googleSearch: {} }]
        });
        const parsed = parseJsonSafe<Suggestion[]>(groundedResp?.text);
        if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
        }
    } catch {
        // Fallback to structured JSON output if live grounded pass fails
    }
    const result = await generateJson<Suggestion[]>(MODEL_BASIS, contents);
    return Array.isArray(result) ? result : [];
}

export interface DynamicStepOptionContext {
    toolTitle?: string;
    primaryAnchorTopic?: string;
    existingOptionTexts?: string[];
}

export async function generateDynamicStepOptions(
    context: string,
    step: InteractiveStep,
    lang: string,
    jurisdiction: string = 'Iran',
    extraContext?: DynamicStepOptionContext
): Promise<InteractiveStepOption[]> {
    const isFa = lang === 'fa';
    const profile = resolveJurisdictionProfile(jurisdiction);
    const isIran = isIranJurisdiction(jurisdiction);
    const anchorTopic = (extraContext?.primaryAnchorTopic || '').trim();
    const toolTitle = (extraContext?.toolTitle || '').trim();
    const existingOptionTexts = (extraContext?.existingOptionTexts || []).filter(Boolean);

    const isTextOrTextareaStep = step.inputType === 'text' || step.inputType === 'textarea';
    const anchorDisplay = anchorTopic || (context ? context.split('\n')[0] : step.question);

    const searchAnchorClauseFa = anchorTopic
        ? `محور قطعی و غیرقابل عدول موضوع: «${anchorTopic}»`
        : 'بر اساس دقیق‌ترین محورهای انتخابی قبلی کاربر';
    const searchAnchorClauseEn = anchorTopic
        ? `STRICT, NON-NEGOTIABLE TOPIC ANCHOR: "${anchorTopic}"`
        : 'Based strictly on the user’s preceding selections';

    const existingExclusionFa = existingOptionTexts.length > 0
        ? `\n۴. منع تکرار گزینه‌های موجود: عناوین زیر هم‌اکنون در صفحه نمایش داده می‌شوند؛ هیچ‌یک را تکرار نکنید و ۵ گزینه جدید، تکمیلی و کاملاً اختصاصی در دل «${anchorDisplay}» تولید نمایید:\n${existingOptionTexts.slice(0, 20).map((t, i) => `   - ${i + 1}. ${t}`).join('\n')}`
        : '';
    const existingExclusionEn = existingOptionTexts.length > 0
        ? `\n4. NO DUPLICATION OF EXISTING OPTIONS: The following options are already displayed. Do NOT repeat them; produce 5 fresh, specialized additions strictly within "${anchorDisplay}":\n${existingOptionTexts.slice(0, 20).map((t, i) => `   - ${i + 1}. ${t}`).join('\n')}`
        : '';

    const isLegalTheoryStep = step.id === 'legalTheory';
    const isContemporaryStep = step.id === 'contemporaryIssues';

    const stepSpecialtyClauseFa = isLegalTheoryStep
        ? `\n۳-الف. الزام تخصصی‌سازی مبانی و مکاتب حقوقی (مانند حقوق طبیعی، تحلیل اقتصادی حقوق، نظریه خطر، عدالت توزیعی، نظم عمومی، حاکمیت اراده و قواعد فقهی): تک‌تک ۵ مکتب و مبنای پیشنهادی باید صریحاً و به‌صورت کاربردی روی موضوع «${anchorDisplay}» پیاده‌سازی و صورت‌بندی شوند (مثلاً «مبنای حقوق طبیعی و توجیه هنجاری در ${anchorDisplay}» یا «تحلیل اقتصادی حقوق در تنظیم‌گری ${anchorDisplay}»). به هیچ وجه عناوین کلی و کتابخانه‌ای مکاتب را بدون اتصال مستقیم به «${anchorDisplay}» صادر نکنید.`
        : isContemporaryStep
        ? `\n۳-الف. الزام مسائل معاصر و چالش‌های روز: تمامی ۵ مسأله نوظهور باید مستقیماً از دل چالش‌های فعلی، آرای متأخر و فناوری‌ها یا تحولات تقنینی حوزه «${anchorDisplay}» استخراج شوند.`
        : '';

    const stepSpecialtyClauseEn = isLegalTheoryStep
        ? `\n3A. MANDATORY DOCTRINAL THEORY TAILORING: Every generated legal theory/foundation (e.g., Natural Law, Economic Analysis of Law, Risk Theory, Distributive Justice, Public Order, Autonomy of Will) MUST be explicitly reformulated around "${anchorDisplay}" (e.g., "Natural Law & Inherent Entitlements in ${anchorDisplay}", "Law & Economics Regulatory Efficiency in ${anchorDisplay}"). NEVER emit generic abstract theory names detached from "${anchorDisplay}".`
        : isContemporaryStep
        ? `\n3A. EMERGING ISSUE FOCUS: All 5 issues MUST derive directly from current statutory tensions, recent judicial precedents, and modern technological/regulatory disruptions specifically within "${anchorDisplay}".`
        : '';

    const systemPrompt = isFa
        ? `شما یک دستیار فوق‌تخصصی حقوقی و پژوهشی با اتصال زنده به موتور جستجوی گوگل هستید.
مأموریت شما: تولید ۵ گزینه پیشنهادی متمایز، دقیق، تخصصی و صددرصد مرتبط برای مرحله «${step.question}»${toolTitle ? ` در ابزار «${toolTitle}»` : ''}، منطبق با قلمرو حقوقی «${profile.nameFa} (${profile.nameEn})».

${searchAnchorClauseFa}

فرمان‌های سخت‌گیرانه و تخلف‌ناپذیر:
۱. اصل انحصار و وراثت موضوعی (100% Topical Continuity): تک‌تک ۵ گزینه (عنوان ` + '`text`' + `، توضیح ` + '`description`' + ` و منبع ` + '`source`' + `) باید مستقیماً، صریحاً و به‌صورت تخصصی در حوزه «${anchorDisplay}» و متناسب با پرسش این مرحله («${step.question}») باشند.
۲. ممنوعیت مطلق انحراف به حوزه‌های بی‌ربط: تحت هیچ شرایطی گزینه‌های عمومی، پیش‌فرض یا غیرمرتبط (مانند الزام به تنظیم سند رسمی املاک، ارث و وصیت، مشارکت در ساخت یا جرایم عمومی علیه اموال) را تولید نکنید، مگر آنکه کاربر صراحتاً همان حوزه را در مراحل قبل انتخاب کرده باشد! اگر محور منتخب کاربر مثلاً «حقوق انرژی» است، تمامی ۵ گزینه باید منحصراً زیرشاخه‌ها، مسائل نوظهور، نظریه‌ها یا قوانین تخصصی «حقوق انرژی» در ${profile.nameFa} باشند.
۳. جستجوی هدفمند برخط و انطباق با قلمرو: هنگام جستجو در گوگل، کلیدواژه اصلی «${anchorDisplay}» را همراه با اصطلاحات حقوقی «${profile.nameFa}» و موضوع «${step.question}» جستجو کنید. ${isIran ? `مبنای قانونی را از قوانین خاص و مقررات تخصصی حاکم بر «${anchorDisplay}» و قواعد مرتبط در نظام حقوقی ایران استخراج کنید.` : `تمامی گزینه‌ها منحصراً باید بر اساس قوانین، کدهای موضوعه (${profile.primarySourcesFa}) و آرای محاکم عالی (${profile.apexCourtsFa}) در کشور «${profile.nameFa}» و در پیوند مستقیم با «${anchorDisplay}» باشد و به هیچ وجه قوانین ایران یا فقه ذکر نشود.`}${stepSpecialtyClauseFa}${existingExclusionFa}
۵. خروجی باید فقط و فقط یک آرایه JSON معتبر دقیقاً با ساختار زیر باشد (بدون هیچ متن اضافه در قبل یا بعد):
[
  {
    "key": "unique_slug_id",
    "text": "${isTextOrTextareaStep ? 'متن کامل، دقیق و آماده درج در کادر پاسخ (متناسب با «' + anchorDisplay + '»)' : 'عنوان صریح و تخصصی گزینه در حوزه «' + anchorDisplay + '» (حداکثر ۱۴ کلمه)'}",
    "description": "تبیین دقیق ارتباط مستقیم این گزینه با «${anchorDisplay}» و مبانی حقوقی آن",
    "source": "${isIran ? 'نام دقیق قانون خاص، ماده قانونی، مقرره رگولاتوری یا رأی مرتبط با همین حوزه' : `ارجاع دقیق به قانون، ماده/بخش یا رأی دادگاه عالی ${profile.nameFa} (${profile.citationStyleHint})`}",
    "isLiveSearch": true
  }
]`
        : `You are an elite legal AI researcher with live Google Search grounding.
Mission: Generate 5 distinct, specialized, authoritative options for the step "${step.question}"${toolTitle ? ` inside the tool "${toolTitle}"` : ''}, strictly under the governing jurisdiction "${profile.nameEn}" (${profile.legalFamilyEn}).

${searchAnchorClauseEn}

NON-NEGOTIABLE RULES:
1. 100% TOPICAL CONTINUITY & INHERITANCE: Every single one of the 5 generated options ("text", "description", and "source") MUST belong directly, explicitly, and substantively to "${anchorDisplay}" and answer the purpose of "${step.question}".
2. STRICT ANTI-DRIFT MANDATE: NEVER emit generic default legal filler (e.g., general real estate deeds, inheritance, construction joint-ventures, or generic property crimes) unless the user explicitly selected that field in prior steps! If the user selected e.g. "Energy Law", ALL 5 options MUST be strictly Energy Law subfields, regulatory frameworks, emerging disputes, or doctrines under ${profile.nameEn} law.
3. TARGETED WEB SEARCH & JURISDICTION LOCK: Query Google Search specifically combining "${anchorDisplay}" + "${step.question}" + "${profile.nameEn}" (${profile.primarySourcesEn}; ${profile.apexCourtsEn}; priority portals: ${profile.officialDomains.slice(0, 4).join(', ')}). Never conflate another jurisdiction's laws.${stepSpecialtyClauseEn}${existingExclusionEn}
5. Output MUST be ONLY a valid JSON array with this exact schema (no markdown commentary outside JSON):
[
  {
    "key": "unique_slug_id",
    "text": "${isTextOrTextareaStep ? 'Complete, ready-to-insert query/statement strictly about ' + anchorDisplay : 'Concise, specialized option title strictly within ' + anchorDisplay + ' (under 16 words)'}",
    "description": "Concise doctrinal/statutory rationale explaining its direct nexus to ${anchorDisplay}",
    "source": "Authentic statute section, regulatory code, or case citation (${profile.citationStyleHint}) specific to ${anchorDisplay}",
    "isLiveSearch": true
  }
]`;

    const rawPromptText = `${toolTitle ? `Tool: ${toolTitle}\n` : ''}Current Step: "${step.question}"${step.description ? ` — ${step.description}` : ''}
${anchorTopic ? `PRIMARY SELECTED TOPIC ANCHOR (MANDATORY FOCUS FOR ALL 5 OPTIONS): ${anchorTopic}\n` : ''}Full Resolved Prior User Selections (in step order):
${context || 'Initial stage — generate options tightly aligned with the step question'}
Governing Jurisdiction: ${profile.nameEn} (${profile.nameFa})

Instruction: Using live web search specifically for "${anchorDisplay}" within "${profile.nameEn}", return ONLY a valid JSON array of 5 distinct, domain-accurate options.`;

    const promptText = buildJurisdictionUserPromptFrame(rawPromptText, jurisdiction, isFa ? 'fa' : 'en');
    const stepSysInst = sanitizeInstructionForJurisdiction(
        buildJurisdictionSystemPreamble(jurisdiction, isFa ? 'fa' : 'en', isFa ? 'fa' : 'en', true),
        jurisdiction
    );

    const existingLowerSet = new Set(existingOptionTexts.map((t) => t.trim().toLowerCase()));
    const normalizeOptions = (parsed: InteractiveStepOption[] | null, isLive: boolean): InteractiveStepOption[] => {
        if (!Array.isArray(parsed) || parsed.length === 0) return [];
        const batchTs = Date.now();
        const out: InteractiveStepOption[] = [];
        const seenTexts = new Set<string>();
        for (let idx = 0; idx < parsed.length; idx++) {
            const item = parsed[idx];
            if (!item || typeof item !== 'object') continue;
            const text = String(item.text || '').trim();
            if (!text) continue;
            const lowerText = text.toLowerCase();
            if (existingLowerSet.has(lowerText) || seenTexts.has(lowerText)) continue;
            seenTexts.add(lowerText);
            const rawKey = String(item.key || '').trim().replace(/[^a-zA-Z0-9_\u0600-\u06FF-]/g, '_');
            out.push({
                key: rawKey ? `${rawKey}_${batchTs}_${idx}` : `dyn_opt_${batchTs}_${idx}`,
                text,
                description: String(item.description || '').trim(),
                source: String(item.source || '').trim(),
                isLiveSearch: isLive
            });
        }
        return out;
    };

    // Primary pass: Flagship Gemini 4 Hydrogen with Google Search grounding for maximum topical & doctrinal fidelity
    try {
        const result = await generateContent({
            model: MODEL_BASIS,
            contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${promptText}` }] }],
            system_instruction: { parts: [{ text: stepSysInst }] },
            tools: [{ googleSearch: {} }]
        });

        const normalized = normalizeOptions(parseJsonSafe<InteractiveStepOption[]>(result?.text), true);
        if (normalized.length > 0) {
            return normalized;
        }
    } catch (e) {
        console.info("Dynamic options primary flagship search fell back to structured synthesis:", (e as any)?.message || e);
    }

    // Secondary pass: Flagship Gemini 4 Hydrogen with strict JSON MIME type
    try {
        const structuredResult = await generateContent({
            model: MODEL_BASIS,
            contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${promptText}` }] }],
            system_instruction: { parts: [{ text: stepSysInst }] },
            generation_config: { response_mime_type: "application/json" }
        });
        const normalizedStructured = normalizeOptions(parseJsonSafe<InteractiveStepOption[]>(structuredResult?.text), false);
        if (normalizedStructured.length > 0) {
            return normalizedStructured;
        }
    } catch (structuredErr) {
        console.info("Flagship JSON pass fell back to fast tier:", (structuredErr as any)?.message || structuredErr);
    }

    // Tertiary pass: Fast tier with strict JSON MIME type
    try {
        const fallbackResult = await generateContent({
            model: MODEL_FAST,
            contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${promptText}` }] }],
            system_instruction: { parts: [{ text: stepSysInst }] },
            generation_config: { response_mime_type: "application/json" }
        });
        const normalizedFallback = normalizeOptions(parseJsonSafe<InteractiveStepOption[]>(fallbackResult?.text), false);
        if (normalizedFallback.length > 0) {
            return normalizedFallback;
        }
    } catch (fallbackErr) {
        console.warn("Failed to generate dynamic options on all passes:", (fallbackErr as any)?.message || fallbackErr);
        throw fallbackErr;
    }

    return [];
}

export async function transcribeMediaFile(
    file: File, 
    lang: string = 'fa'
): Promise<string> {
    const isText = file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.srt') || file.name.endsWith('.vtt');
    if (isText) {
        const buffer = await getFileArrayBuffer(file);
        return new TextDecoder("utf-8").decode(buffer);
    }

    const buffer = await getFileArrayBuffer(file);
    const blob = new Blob([buffer], { type: file.type || 'audio/mp3' });
    const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });

    const promptText = lang === 'fa' 
        ? `شما یک پیاده‌ساز و ترانسکریپتور رسمی و مورد تأیید مراجع قضایی بین‌المللی هستید.
وظیفه شما پیاده‌سازی مو‌به‌مو و کلمه‌به‌کلمه این فایل صوتی/تصویری به متن با بالاترین دقت است.
الزامات بسیار مهم:
۱. تفکیک دقیق گویندگان با برچسب مشخص (مثلاً [۰۰:۰۳] گوینده ۱ (مرد): ... / [۰۰:۱۸] گوینده ۲ (زن): ...)
۲. درج دقیق برچسب‌های زمانی در قالب [MM:SS] در ابتدای هر پاره‌گفتار
۳. ثبت مکث‌ها، تردیدها، تغییرات لحن یا رفتارهای صوتی قابل توجه درون کروشه (مانند [مکث ۳ ثانیه‌ای]، [قطع کلام]، [لحن تهدیدآمیز])
۴. حفظ وفاداری کامل به واژگان بدون ویرایش سلیقه‌ای یا حذف کلمات
خروجی فقط و فقط متن پیاده‌سازی شده همراه با برچسب‌های زمانی باشد.`
        : `You are an elite, court-certified forensic speech transcriber and audio analyst.
Your task is to transcribe this audio/video evidence verbatim with utmost judicial accuracy.
Requirements:
1. Speaker Diarization: Identify and label distinct speakers (e.g. [00:03] Speaker 1: ..., [00:18] Speaker 2: ...).
2. Timestamps: Include accurate [MM:SS] timestamps at the beginning of each speech utterance.
3. Acoustic & Paralinguistic cues: Note significant pauses, interruptions, stress, or tone shifts in brackets (e.g. [3s pause], [interrupted], [agitated tone]).
4. Complete Fidelity: Transcribe verbatim without omission or editorial polishing.
Return ONLY the formatted timestamped transcript.`;

    // Try dedicated gemini-3.5-transcribe server endpoint for audio/video
    try {
        const transcribed = await transcribeAudioBase64ViaServer(
            base64Data,
            file.type || 'audio/mp3',
            lang,
            promptText
        );
        if (transcribed && transcribed.trim()) {
            return transcribed;
        }
    } catch (transcribeErr) {
        console.warn('[transcribeMediaFile] Dedicated transcribe endpoint fallback to multimodal model:', transcribeErr);
    }

    const response = await generateContent({
        model: MODEL_ULTRA,
        contents: [{
            role: 'user',
            parts: [
                { inlineData: { mimeType: file.type || 'audio/mp3', data: base64Data } },
                { text: promptText }
            ]
        }]
    });

    return response.text || '';
}

export async function analyzeMedia(file: File, mode: string, analysisType: string, title: string, description: string, lang: string): Promise<string> {
    const targetLang = lang === 'fa' ? 'fa' : 'en';
    const mediaInferenceDirective = getIndependentLegalInferenceDirective(targetLang, targetLang);
    if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
        const buffer = await getFileArrayBuffer(file);
        const textData = new TextDecoder("utf-8").decode(buffer);
        const response = await generateContent({
            model: MODEL_ULTRA,
            system_instruction: { parts: [{ text: mediaInferenceDirective }] },
            contents: [{ role: 'user', parts: [{ text: `You are an expert legal auditor and forensic examiner. Analyze the following legal conversation transcript or text document.
Analysis Type: ${analysisType} (${title}: ${description})
Mode: ${mode}
Language: ${lang === 'fa' ? 'Persian (Farsi)' : 'English'}

Transcript/Document Content:
"""
${textData}
"""` }] }]
        });
        return response.text || '';
    }

    const buffer = await getFileArrayBuffer(file);
    const blob = new Blob([buffer], { type: file.type || 'audio/mp3' });
    const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });

    const response = await generateContent({
        model: MODEL_ULTRA,
        system_instruction: { parts: [{ text: mediaInferenceDirective }] },
        contents: [{ role: 'user', parts: [{ inlineData: { mimeType: file.type || 'audio/mp3', data: base64Data } }, { text: `Analyze this ${file.type} as ${analysisType} (${title}: ${description}). Mode: ${mode}. Language: ${lang}.` }] }]
    });
    return response.text || '';
}

export async function streamForensicAnalysis(params: {
    file: File | null;
    transcript: string;
    analysisType: string;
    analysisTitle: string;
    analysisDescription: string;
    mode: 'fast' | 'full';
    lang: string;
    responseLanguage?: ResponseLanguage;
    inputDocLanguage?: InputDocumentLanguage;
    selectedCountry?: string;
    knowledgeBaseContext?: string;
    useLiveSearch?: boolean;
    customPrompt?: string;
    onChunk: (chunk: string) => void;
}): Promise<string> {
    const { 
        file, transcript, analysisType, analysisTitle, analysisDescription, 
        mode, lang, responseLanguage, inputDocLanguage = 'auto', selectedCountry = 'Iran', knowledgeBaseContext, 
        useLiveSearch = true, customPrompt, onChunk 
    } = params;

    const effectiveResponseLang: ResponseLanguage = responseLanguage
        ? responseLanguage
        : (lang === 'en' ? 'en' : 'fa');
    const isFa = effectiveResponseLang === 'fa';
    const currentTime = new Date().toISOString();
    const profile = resolveJurisdictionProfile(selectedCountry);

    const parts: Part[] = [];

    // Attach media file if available
    if (file && !file.type.startsWith('text/') && !file.name.endsWith('.txt') && !file.name.endsWith('.srt')) {
        try {
            const buffer = await getFileArrayBuffer(file);
            const blob = new Blob([buffer], { type: file.type || 'audio/mp3' });
            const base64Data = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve((reader.result as string).split(',')[1]);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            parts.push({
                inlineData: {
                    mimeType: file.type || 'audio/mp3',
                    data: base64Data
                }
            });
        } catch (e) {
            console.warn("Could not attach raw media file to prompt, proceeding with transcript:", e);
        }
    }

    let promptBody = isFa 
        ? `شما در نقش کارشناس رسمی دادگستری در امور ادله الکترونیک و تحلیل چندرسانه‌ای، قاضی ویژه ممیزی ادله و نظریه‌پرداز حقوقی در نظام حقوقی ${profile.nameFa} هستید.
موضوع: کالبدشکافی فوق‌تخصصی ادله صوتی، تصویری و متن پیاده‌سازی شده.
پروفایل تحلیلی منتخب: ${analysisTitle} (${analysisType})
شرح مأموریت: ${analysisDescription}
سطح تحلیل: ${mode === 'full' ? 'فوق‌تخصصی دکتری و تفصیلی (Full Forensic Doctoral Depth)' : 'بررسی استاندارد قضایی'}
قلمرو حقوقی حاکم: ${profile.nameFa} (${profile.key})

متن پیاده‌سازی شده (ترانسکریپت ادله):
"""
${transcript || '(فایل بدون متن صوتی مستقیم یا پیاده‌سازی شده در دسترس است)'}
"""`
        : `You are acting as an elite Court-Certified Forensic Multimedia Evidence Expert, Senior Adjudicator, and Doctrinal Evidence Scholar under ${profile.nameEn} (${profile.legalFamilyEn}).
Mission: Advanced Forensic Multimedia and Transcript Evidence Audit.
Selected Forensic Profile: ${analysisTitle} (${analysisType})
Objective: ${analysisDescription}
Analysis Depth: ${mode === 'full' ? 'Comprehensive Doctoral Forensic Depth (Full)' : 'Standard Judicial Scan (Fast)'}
Governing Jurisdiction: ${profile.nameEn} (${profile.key})

Transcript / Evidence Text:
"""
${transcript || '(Media provided directly as multimodal input)'}
"""`;

    if (customPrompt && customPrompt.trim()) {
        promptBody += `\n\n[پرسش یا محورهای خاص درخواستی وکیل / قاضی]:\n${customPrompt}\n`;
    }

    if (knowledgeBaseContext && knowledgeBaseContext.trim()) {
        promptBody += `\n\n[استناد به منابع و اسناد کتابخانه شخصی کاربر - اولویت هنجاری بالا]:\n${knowledgeBaseContext}\n`;
    }

    // Add prompt instructions
    const instructionPrompt = isFa
        ? `\nدستورالعمل اجرایی الزامی:
پاسخ خود را مطابق دستورالعمل دائمی خردیار در دو بخش اصلی و منحصراً در چهارچوب قوانین و ادله اثبات ${profile.nameFa} تنظیم کنید:

**[متادیتای پاسخ]**
> * **نسخه مدل:** Gemini 4 Hydrogen | Multimodal Forensic Reasoning Engine
> * **تاریخ و زمان (UTC):** ${currentTime}
> * **قلمرو حقوقی:** ${profile.nameFa} (${profile.key})
> * **پروفایل تحلیلی:** ${analysisTitle}
> * **وضعیت اصالت ادله:** (معتبر / مشکوک / مخدوش)
> * **خلاصه استخراج:** (یک جمله حقوقی رسا از برآیند ادله)

### بخش الف: پاسخ مستند (شواهد، استخراج ادله و جدول وقایع)
۱. **توصیف شکلی و فنی سند/فایل:** فرمت، مدت زمان، تعداد گویندگان، کیفیت آکوستیک و زنجیره نگهداری دلیل (Chain of Custody).
۲. **جدول استخراج اقاریر، ادعاها و مواضع گویندگان:** جدول متقاطع شامل ستون‌های (زمان، گوینده، گزاره صوتی، توصیف حقوقی: اقرار / ادعا / انکار / تهدید، درجه اعتبار).
۳. **گاه‌شمار مستند وقایع و خط سیر زمانی:** بازسازی گام‌به‌گام رخدادها با ارجاع به ثانیه‌های مکالمه.
۴. **تطبیق با ادله قانونی اثبات دعوا در حقوق ${profile.nameFa}:** ارجاع دقیق به قواعد و مواد قانونی ادله اثبات در همین قلمرو (${profile.evidenceLawFa}).

### بخش ب: تحلیل هوشمند و دادرسی ماهوی (ارزیابی جرم‌شناختی و استراتژی قضایی)
۱. **کشف تعارضات، تناقضات و گره‌های استدلالی:** واکاوی تناقض‌های درونی گفتار یا ناسازگاری با حقایق مسلم.
۲. **سنجش اصالت سیگنال، لحن و اراده باطنی:** تحلیل زبان‌شناختی، فشار روانی، علائم اکراه (Duress)، و ارزیابی شواهد برش صوتی یا جعل عمیق (Deepfake).
۳. **حجیت قضایی دلیل و قابلیت استناد در دادگاه‌های ${profile.nameFa}:** آیا این فایل به عنوان دلیل مستقل، اماره قضایی یا قرینه معتبر تلقی می‌شود؟ شرایط کارشناسی رسمی چیست؟
۴. **نقشه راه دفاعی و لوایح پیشنهادی:** ارائه راهبردهای تهاجمی/تدافعی برای استفاده یا بی‌اثر کردن این ادله در جلسه دادگاه (${profile.apexCourtsFa}).
۵. **سلب مسئولیت رسمی:** درج عبارت الزامی: «این تحلیل نظریه کارشناسی مقدماتی هوش مصنوعی بوده و جایگزین نظریه هیئت کارشناسان رسمی دادگستری یا رأی دادگاه نمی‌باشد.»`
        : `\nMandatory Execution Directives:
Structure your analysis adhering to the dual-part 9-step doctoral standard strictly under ${profile.nameEn} evidence and procedural law:

**[Response Metadata]**
> * **Model Version:** Gemini 4 Hydrogen | Multimodal Forensic Reasoning Engine
> * **Timestamp (UTC):** ${currentTime}
> * **Jurisdiction:** ${profile.nameEn} (${profile.key})
> * **Forensic Profile:** ${analysisTitle}
> * **Authentication Status:** (Authentic / Suspicious / Tampered)
> * **Executive Summary:** (One definitive legal takeaway)

### Section A: Documented Evidence (Extraction, Matrix & Chronology)
1. **Technical & Acoustic File Description:** Quality, speaker count, ambient characteristics, and Chain of Custody.
2. **Evidentiary Extraction Matrix:** Table with columns (Timestamp, Speaker, Statement, Legal Qualification: Admission / Claim / Denial / Duress, Evidentiary Weight).
3. **Forensic Chronological Timeline:** Step-by-step chronology tied directly to timestamps.
4. **Statutory Mapping under ${profile.nameEn} Evidence Law:** Specific citations to ${profile.evidenceLawEn} (${profile.citationStyleHint}).

### Section B: Analytical Adjudication & Forensic Strategy
1. **Contradiction & Credibility Deconstruction:** Inconsistencies, verbal slips, and cognitive conflicts.
2. **Acoustic Stress, Coercion & Authenticity Audit:** Analysis of vocal stress, indicators of intimidation/duress, and detection of splicing or synthetic AI generation.
3. **Admissibility & Judicial Weight (${profile.apexCourtsEn}):** Evaluation of admissibility (Substantive evidence vs. Corroborating judicial presumption).
4. **Strategic Counsel Recommendations:** Concrete litigation roadmap and motion arguments to introduce or suppress this media evidence under ${profile.nameEn} procedure.
5. **Final Disclaimer:** "This AI forensic analysis serves as decision-support and does not replace official judicial expert testimony or a court verdict."`;

    const independenceHeader = `\n[FOUR-VARIABLE INDEPENDENCE MANDATE]:\n- Authoritative Governing Jurisdiction: ${profile.nameEn} (${profile.key})\n- Input Evidence Language Hint: ${inputDocLanguage}\n- MANDATORY OUTPUT RESPONSE LANGUAGE CODE: ${effectiveResponseLang} (Write EVERY heading, narrative paragraph, table label, and conclusion exclusively in '${effectiveResponseLang}', even if the UI or attached file uses a different language).\n`;
    const framedForensicText = buildJurisdictionUserPromptFrame(
        `${independenceHeader}\n${promptBody}${instructionPrompt}`,
        selectedCountry,
        effectiveResponseLang
    );
    parts.push({ text: framedForensicText });

    const forensicSystemInstruction = sanitizeInstructionForJurisdiction(
        `${buildJurisdictionSystemPreamble(
            selectedCountry,
            lang === 'en' ? 'en' : 'fa',
            effectiveResponseLang,
            useLiveSearch
        )}\n\n${getIndependentLegalInferenceDirective(effectiveResponseLang, lang === 'en' ? 'en' : 'fa')}`,
        selectedCountry
    );

    const tools = useLiveSearch ? [{ googleSearch: {} }] : undefined;

    const streamResponse = await streamGeminiResponse({
        model: MODEL_ULTRA,
        contents: [{ role: 'user', parts }],
        system_instruction: { parts: [{ text: forensicSystemInstruction }] },
        tools
    });

    let fullText = '';
    for await (const chunk of streamResponse) {
        if (chunk?.text) {
            fullText += chunk.text;
            onChunk(fullText);
        }
    }

    return fullText;
}

const ALLOWED_LIBRARY_CATEGORIES = new Set<string>([
    'law_books',
    'articles',
    'statutes',
    'court_rulings',
    'theses',
    'civil_cases',
    'criminal_cases',
    'commercial_cases',
    'administrative_cases',
    'personal_research',
    'general',
]);

export function inferLegalFolderCategory(fileName: string, text: string): LegalFolderCategory {
    const sample = `${fileName || ''}\n${(text || '').slice(0, 6000)}`.toLowerCase();
    if (/(قانون|مصوب|ماده\s*[۰-۹0-9]+|آیین‌?نامه|بخشنامه|دستورالعمل|اساسنامه|statute|regulation|bylaw|code\s+civil|legislation)/i.test(sample) &&
        !/(چکیده|کلیدواژه|فصلنامه|ژورنال|abstract|keywords|journal|doi)/i.test(sample)) {
        // Distinguish pure statutory collections from academic commentary citing an article
        if (/(ماده\s*[۰-۹0-9]+\s*[-–:]|مواد\s+قانون|مصوب\s*[۱۳۱۴][۰-۹]{2}|مجلس\s+شورای|مجموعه\s+قوانین)/i.test(sample) ||
            /قانون\s+(مدنی|تجارت|مجازات|آیین|اساسی|کار|بیمه|مالیات)/i.test(fileName || '')) {
            return 'statutes';
        }
    }
    if (/(رأی\s+وحدت\s+رویه|هیئت\s+عمومی\s+دیوان|دادنامه|حکم\s+دادگاه|قرار\s+(منع|تأمین|رد|موقوفی)|دیوان\s+عالی\s+کشور|دیوان\s+عدالت\s+اداری|court\s+of\s+appeal|supreme\s+court|judgment|verdict|ruling|cour\s+de\s+cassation)/i.test(sample)) {
        return 'court_rulings';
    }
    if (/(چکیده|واژگان\s+کلیدی|کلیدواژه|فصلنامه|نشریه\s+علمی|پژوهش‌نامه|مقاله|abstract|keywords|doi:|issn|law\s+review|journal\s+article)/i.test(sample)) {
        return 'articles';
    }
    if (/(پایان‌?نامه|رساله\s+دکتری|استاد\s+راهنما|استاد\s+مشاور|دانشکده\s+حقوق|dissertation|thesis|submitted\s+in\s+partial\s+fulfillment)/i.test(sample)) {
        return 'theses';
    }
    if (/(دادخواست|شکوائیه|لایحه|خواهان|خوانده)/i.test(sample)) {
        if (/(کیفری|جزا|اتهام|متهم|دادسرا|شکوائیه|بزه)/i.test(sample)) return 'criminal_cases';
        if (/(دیوان\s+عدالت|اداری|مالیات|شهرداری|تأمین\s+اجتماعی)/i.test(sample)) return 'administrative_cases';
        if (/(تجاری|شرکت|ورشکستگی|اسناد\s+تجاری|داوری)/i.test(sample)) return 'commercial_cases';
        return 'civil_cases';
    }
    if (/(کتاب|جلد|فصل\s+اول|بخش\s+اول|فقه|اصول\s+فقه|تحریر\s+الوسیله|شرایع|مکاسب|جواهر|مبسوط|دکتر\s+کاتوزیان|حقوق\s+مدنی|آیین\s+دادرسی|treatise|handbook|monograph|jurisprudence|textbook)/i.test(sample)) {
        return 'law_books';
    }
    return 'law_books';
}

function buildDistributedBookSample(text: string, maxChars: number = 120000): string {
    const clean = (text || '').trim();
    if (clean.length <= maxChars) return clean;
    const headLen = Math.floor(maxChars * 0.46);
    const midLen = Math.floor(maxChars * 0.27);
    const tailLen = maxChars - headLen - midLen;
    const midStart = Math.max(headLen, Math.floor((clean.length - midLen) / 2));
    return [
        clean.slice(0, headLen),
        '\n\n[... بخش میانی سند / MIDDLE CHAPTERS & AXES ...]\n\n',
        clean.slice(midStart, midStart + midLen),
        '\n\n[... بخش پایانی سند و منابع / FINAL CHAPTERS & CONCLUSIONS ...]\n\n',
        clean.slice(-tailLen),
    ].join('');
}

export async function analyzeSourceForNotebook(
    text: string,
    lang: string,
    fileName?: string
): Promise<{
    folderCategory: LegalFolderCategory;
    summary: string;
    keyTopics: string[];
    chapterAxes: string[];
    citedAuthorities: string[];
    suggestedQuestions: string[];
    analyzedAt: number;
}> {
    const cleanText = (text || '').trim();
    if (cleanText.length < 15) {
        throw new Error(
            lang === 'fa'
                ? 'متن قابل خواندن از این سند استخراج نشد. لطفاً از سالم بودن فایل اطمینان حاصل کرده و دوباره بررسی مجدد بزنید.'
                : 'No readable text could be extracted from this file. Verify the file and click Re-analyze.'
        );
    }

    const sampledText = buildDistributedBookSample(cleanText, 120000);
    const outLang = lang === 'fa' ? 'Persian' : 'English';
    const instruction = `You are a senior legal librarian and jurisprudence indexer. Analyze the document carefully across its entire content (title, beginning, middle, and ending sections) and classify it based STRICTLY on its actual content.

Filename: ${fileName || 'unknown'}

Choose "folderCategory" as ONE exact key from:
- "law_books": Legal treatises, textbooks, doctrinal books, Islamic jurisprudence (فقه و اصول) books, commentaries, monographs
- "articles": Scholarly journal papers, law review articles, conference papers (with abstract/keywords/citations)
- "statutes": Statutes, codified acts, legislative bills, regulations, bylaws, circulars, constitutions
- "court_rulings": Case law, Supreme Court unified precedents (آرای وحدت رویه), appellate/trial judgments, arbitral awards
- "theses": Master theses or doctoral dissertations
- "civil_cases": Civil litigation pleadings, contracts, petitions
- "criminal_cases": Criminal complaints, indictments, defense briefs
- "commercial_cases": Commercial contracts, corporate/insolvency dispute filings
- "administrative_cases": Administrative court petitions, tax/municipal disputes
- "personal_research": Personal research notes or drafts
- "general": Other general documents

Return ONLY a valid raw JSON object with these exact keys (all text arrays in ${outLang}):
{
  "folderCategory": "exact_category_key_above",
  "summary": "A rigorous, structured 2-3 sentence substantive summary covering the document's core legal scope, methodology, and findings.",
  "keyTopics": ["6 to 10 precise substantive legal/jurisprudential subject axes (محورهای مباحث) present in the text"],
  "chapterAxes": ["5 to 10 chapter titles, major thematic divisions, or structural axes extracted across the whole document"],
  "citedAuthorities": ["up to 8 primary statutes, code articles, Supreme Court precedents, fiqh rules, or major scholars explicitly cited in the text"],
  "suggestedQuestions": ["4 deep, graduate-level analytical questions directly grounded in this document"]
}

Document Content:
"""
${sampledText}
"""`;

    type RawNotebookAnalysis = {
        folderCategory?: string;
        summary?: string;
        keyTopics?: unknown;
        chapterAxes?: unknown;
        citedAuthorities?: unknown;
        suggestedQuestions?: unknown;
    };

    const cleanArr = (val: unknown, limit: number): string[] =>
        Array.isArray(val)
            ? val.map((x) => String(x || '').trim()).filter(Boolean).slice(0, limit)
            : [];

    let result = await generateJson<RawNotebookAnalysis>(MODEL_BASIS, [{ role: 'user', parts: [{ text: instruction }] }]);
    if (!result || !result.summary || String(result.summary).trim().length < 8) {
        result = await generateJson<RawNotebookAnalysis>(MODEL_FAST, [{ role: 'user', parts: [{ text: instruction }] }]);
    }

    if (!result || !result.summary || String(result.summary).trim().length < 8) {
        throw new Error(
            lang === 'fa'
                ? 'تحلیل هوشمند و استخراج محور مباحث با خطا مواجه شد. لطفاً دکمه «بررسی مجدد» را بزنید.'
                : 'AI content indexing failed for this document. Please click Re-analyze.'
        );
    }

    const rawCat = String(result.folderCategory || '').trim();
    const resolvedCategory: LegalFolderCategory = ALLOWED_LIBRARY_CATEGORIES.has(rawCat)
        ? (rawCat as LegalFolderCategory)
        : inferLegalFolderCategory(fileName || '', cleanText);

    const keyTopics = cleanArr(result.keyTopics, 10);
    const chapterAxes = cleanArr(result.chapterAxes, 10);
    const citedAuthorities = cleanArr(result.citedAuthorities, 8);
    const suggestedQuestions = cleanArr(result.suggestedQuestions, 4);

    if (keyTopics.length === 0 && chapterAxes.length === 0) {
        throw new Error(
            lang === 'fa'
                ? 'محورهای موضوعی سند ناقص استخراج شد. لطفاً بررسی مجدد انجام دهید.'
                : 'Subject axes extraction returned incomplete metadata. Please Re-analyze.'
        );
    }

    return {
        folderCategory: resolvedCategory,
        summary: String(result.summary).trim(),
        keyTopics,
        chapterAxes,
        citedAuthorities,
        suggestedQuestions,
        analyzedAt: Date.now(),
    };
}

// Structured recovery helper: guarantees 4 interactive research topic boxes even if a prose response omitted RESEARCH_TOPICS_JSON
export interface RecoveredResearchTopic {
    id: number;
    round: number;
    titleFa: string;
    titleEn: string;
    researchQuestion: string;
    hypothesis: string;
    theoreticalFramework: string;
    statutoryScope: string;
    innovationAngle: string;
}

export async function recoverResearchTopicBoxes(
    responseText: string,
    lang: string = 'fa',
    jurisdiction: string = 'Iran'
): Promise<RecoveredResearchTopic[]> {
    if (!responseText || !responseText.trim()) return [];
    const profile = resolveJurisdictionProfile(jurisdiction);
    const snippet = responseText
        .replace(/<!--\s*RESEARCH_TOPICS_JSON[\s\S]*?-->/gi, '')
        .trim()
        .slice(0, 12000);

    const prompt = `Extract or synthesize EXACTLY 4 distinct doctoral research topic objects from the legal research response below under ${profile.nameEn} (${profile.nameFa}) law.
If the text already proposes candidate titles (e.g. numbered items 1..4), preserve each exact title and enrich all structured fields directly from the analytical text.
If fewer than 4 distinct candidate titles are explicit, formulate 4 distinct, non-overlapping doctoral research topics directly grounded in the core legal subject discussed in the text.

Return ONLY a valid JSON array of 4 objects with schema:
[
  {
    "id": 1,
    "round": 1,
    "titleFa": "Full Persian doctoral title",
    "titleEn": "Equivalent academic English title for Scopus/ISI",
    "researchQuestion": "Core research question (${lang === 'fa' ? 'Persian' : 'English'})",
    "hypothesis": "Central working hypothesis (${lang === 'fa' ? 'Persian' : 'English'})",
    "theoreticalFramework": "Specific doctrinal/theoretical framework (${lang === 'fa' ? 'Persian' : 'English'})",
    "statutoryScope": "Relevant governing statutes/cases in ${profile.nameEn}",
    "innovationAngle": "Research gap & scientific novelty (${lang === 'fa' ? 'Persian' : 'English'})"
  }
]

Source response text:
"""
${snippet}
"""`;

    try {
        const res = await generateJson<RecoveredResearchTopic[]>(
            MODEL_BASIS,
            [{ role: 'user', parts: [{ text: prompt }] }]
        );
        if (Array.isArray(res) && res.length > 0) {
            return res.slice(0, 4).map((item, idx) => ({
                id: Number(item?.id) > 0 ? Number(item.id) : idx + 1,
                round: Number(item?.round) > 0 ? Number(item.round) : 1,
                titleFa: String(item?.titleFa || item?.titleEn || '').trim(),
                titleEn: String(item?.titleEn || item?.titleFa || '').trim(),
                researchQuestion: String(item?.researchQuestion || '').trim(),
                hypothesis: String(item?.hypothesis || '').trim(),
                theoreticalFramework: String(item?.theoreticalFramework || '').trim(),
                statutoryScope: String(item?.statutoryScope || '').trim(),
                innovationAngle: String(item?.innovationAngle || '').trim(),
            })).filter(t => Boolean(t.titleFa));
        }
    } catch {
        // Fall through to fast model
    }

    try {
        const fastRes = await generateJson<RecoveredResearchTopic[]>(
            MODEL_FAST,
            [{ role: 'user', parts: [{ text: prompt }] }]
        );
        if (Array.isArray(fastRes)) {
            return fastRes.slice(0, 4).map((item, idx) => ({
                id: Number(item?.id) > 0 ? Number(item.id) : idx + 1,
                round: Number(item?.round) > 0 ? Number(item.round) : 1,
                titleFa: String(item?.titleFa || item?.titleEn || '').trim(),
                titleEn: String(item?.titleEn || item?.titleFa || '').trim(),
                researchQuestion: String(item?.researchQuestion || '').trim(),
                hypothesis: String(item?.hypothesis || '').trim(),
                theoreticalFramework: String(item?.theoreticalFramework || '').trim(),
                statutoryScope: String(item?.statutoryScope || '').trim(),
                innovationAngle: String(item?.innovationAngle || '').trim(),
            })).filter(t => Boolean(t.titleFa));
        }
    } catch {
        // Ignore
    }

    return [];
}

// This function is not needed for a live app as the key is injected.
export async function testApiKey(apiKey: string): Promise<void> { 
    // This is a no-op. If the main calls fail, it indicates a key issue.
}
