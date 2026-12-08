import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import type { ViteDevServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Modality, Type } from "@google/genai";
import { WebSocketServer, WebSocket } from "ws";
import { legalCorpusEngine } from "./server/legalCorpusEngine.ts";
import { resolveJurisdictionProfile, isIranJurisdiction } from "./utils/jurisdictionEnforcer.ts";
import { getIndependentLegalInferenceDirective } from "./instructions.ts";
import type { ReceiptVerificationOutcome } from "./server/trialManager.ts";
import {
  DAILY_FREE_TOOL_LIMIT,
  RENEWAL_CONTACT_EMAIL,
  SUBSCRIPTION_PLANS,
  PAYMENT_BANK_NAME_FA,
  PAYMENT_CARD_NUMBER,
  PAYMENT_CARD_DISPLAY,
  PAYMENT_CARD_HOLDER_FA,
  getPaidPlanSpec,
  hasActivePaidSubscription,
  getDailyFreeUsageStatus,
  consumeDailyFreeUsage,
  isValidEmail,
  registerOrResumeGuestTrial,
  resumeCachedGuestTrial,
  checkTrialFromToken,
  verifyAdminSecretHeader,
  ensureExpiryNoticeRecorded,
  toPublicView,
  listAllGuestTrials,
  listAllRenewalRequests,
  listRenewalRequestsForEmail,
  submitRenewalRequest,
  approveRenewalRequest,
  stopRenewalSubscription,
  rejectRenewalRequest,
  hydrateStoreFromCloud,
  reconcileVerifiedGoogleUserSession,
  ownerActivatePaidPlan,
  ownerUpdateGuestProfile,
  ownerResetGuestDevices,
  ownerDeleteGuestRecord,
  getEmailDispatchStatus,
  sendTestManagerEmail,
  adminSetTrialExpiryForTesting,
  createPendingPaymentRecord,
  getPendingPaymentRecord,
  markPendingPaymentFailed,
  completePendingPaymentVerification,
  resolvePaymentSessionForDevice,
} from "./server/trialManager.ts";
import { isPaidOnlyTool } from "./services/subscriptionPlans.ts";

interface FirebaseAppletCfg {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

const FIREBASE_CFG: FirebaseAppletCfg = (() => {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf8");
    const parsed = JSON.parse(raw);
    return {
      projectId: String(parsed.projectId || "").trim(),
      apiKey: String(parsed.apiKey || "").trim(),
      firestoreDatabaseId: String(parsed.firestoreDatabaseId || "(default)").trim(),
    };
  } catch {
    return { projectId: "", apiKey: "", firestoreDatabaseId: "(default)" };
  }
})();

// Default to hybrid mode: visitors automatically use the server's GEMINI_API_KEY (if configured in Secrets)
// without needing to create their own Google AI Studio key, while still honoring optional BYOK user keys.
// Set PUBLIC_BYOK_MODE=strict to require every visitor to bring their own personal key.
const RAW_PUBLIC_BYOK_MODE = String(process.env.PUBLIC_BYOK_MODE || "").trim().toLowerCase();
const PUBLIC_BYOK_MODE = RAW_PUBLIC_BYOK_MODE === "strict" || RAW_PUBLIC_BYOK_MODE === "only";
const DEDICATED_SERVER_MODE = String(process.env.DEDICATED_SERVER_MODE || "").trim().toLowerCase() === "true";
const ALLOWED_ORIGINS = String(process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((item) => item.trim().replace(/\/+$/, "").toLowerCase())
  .filter(Boolean);
const ZARINPAL_MERCHANT_ID = String(process.env.ZARINPAL_MERCHANT_ID || "").trim();
const ZARINPAL_SANDBOX = String(process.env.ZARINPAL_SANDBOX || "").trim().toLowerCase() === "true";
const FALLBACK_PUBLIC_APP_URL =
  (process.env.PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

function resolveRequestBaseUrl(req?: express.Request): string {
  const configuredPublic = (process.env.PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (configuredPublic && /^https?:\/\//i.test(configuredPublic)) {
    return configuredPublic;
  }
  if (req) {
    const rawHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
    const rawProto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim().toLowerCase();
    const proto = rawProto === "http" || rawProto === "https" ? rawProto : "https";
    if (rawHost && /^[a-z0-9.\-:[\]]+$/i.test(rawHost)) {
      try {
        const parsed = new URL(`${proto}://${rawHost}`);
        return parsed.origin.replace(/\/+$/, "");
      } catch {}
    }
  }
  return FALLBACK_PUBLIC_APP_URL;
}

const DEFAULT_FLAGSHIP_MODEL = "gemini-4-hydrogen";
const FAST_FALLBACK_MODEL = "gemini-3.1-flash-lite";
const LIVE_STANDARD_MODEL = "gemini-3.8-live";
const LIVE_THINKING_MODEL = "gemini-3.8-live-extended-thinking";
const TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
const TTS_MODEL = "gemini-3.8-flash-lite-tts";

function resolveGeminiModelAndThinking(requestedModel?: string): {
  model: string;
  thinkingLevel?: ThinkingLevel;
  isGemini4: boolean;
} {
  const raw = (requestedModel || DEFAULT_FLAGSHIP_MODEL).trim();
  const lower = raw.toLowerCase();

  if (lower === "gemini-3.1-flash-lite" || lower === "gemini-2.5-flash" || lower === "gemini-flash-lite-latest") {
    return { model: FAST_FALLBACK_MODEL, isGemini4: false };
  }

  if (lower === "gemini-4-hydrogen-xhigh") {
    return { model: DEFAULT_FLAGSHIP_MODEL, thinkingLevel: ThinkingLevel.XHIGH, isGemini4: true };
  }

  if (
    lower === "gemini-3.8-pro" ||
    lower === "gemini-2.5-pro" ||
    lower === "gemini-pro-latest"
  ) {
    return { model: DEFAULT_FLAGSHIP_MODEL, thinkingLevel: ThinkingLevel.HIGH, isGemini4: true };
  }

  // Never allow unapproved paid models (argon/carbon) unless explicitly provisioned via UI; route safely to flagship
  if (lower.includes("argon") || lower.includes("carbon")) {
    return { model: DEFAULT_FLAGSHIP_MODEL, thinkingLevel: ThinkingLevel.HIGH, isGemini4: true };
  }

  return { model: DEFAULT_FLAGSHIP_MODEL, thinkingLevel: ThinkingLevel.HIGH, isGemini4: true };
}

const OWNER_ORIGIN_SERVICE_TOKEN = (process.env.OWNER_DEV_SERVICE_ID || "veuvt3upg5ybmauvtn6jkm").trim().toLowerCase();

function isPublicCloudRunRuntime(req?: express.Request | http.IncomingMessage): boolean {
  const kService = String(process.env.K_SERVICE || "").trim().toLowerCase();
  if (DEDICATED_SERVER_MODE || process.env.NODE_ENV === "production") {
    return true;
  }
  if (kService) {
    if (!kService.startsWith("ais-dev-") || !kService.includes(OWNER_ORIGIN_SERVICE_TOKEN)) {
      return true;
    }
  }
  if (req) {
    const reqHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").toLowerCase();
    if (
      reqHost.includes("ais-pre-") ||
      reqHost.includes(".ai.studio") ||
      (reqHost.includes(".run.app") && !reqHost.includes(OWNER_ORIGIN_SERVICE_TOKEN))
    ) {
      return true;
    }
  }
  return false;
}

const SITE_MANAGER_EMAIL = "saeid.kheradmandy@gmail.com";

function isOwnerRequest(req: express.Request): boolean {
  const forcedGuestHeader = String(req.headers["x-kheradyar-guest-mode"] || "").trim().toLowerCase();
  if (forcedGuestHeader === "1" || forcedGuestHeader === "true") {
    return false;
  }
  const suppliedAdmin =
    (req.headers["x-owner-admin-key"] as string) ||
    (req.headers["x-admin-key"] as string) ||
    (req.headers.authorization as string) ||
    "";
  if (verifyAdminSecretHeader(suppliedAdmin)) {
    return true;
  }
  return !isPublicCloudRunRuntime(req);
}

async function resolveOwnerSession(req: express.Request): Promise<boolean> {
  if ((req as any).__resolvedOwner === true) return true;
  if ((req as any).__resolvedOwner === false) return false;

  const forcedGuestHeader = String(req.headers["x-kheradyar-guest-mode"] || "").trim().toLowerCase();
  if (forcedGuestHeader === "1" || forcedGuestHeader === "true") {
    (req as any).__resolvedOwner = false;
    return false;
  }

  if (isOwnerRequest(req)) {
    (req as any).__resolvedOwner = true;
    return true;
  }

  const fbIdToken = String(req.headers["x-firebase-id-token"] || "").trim();
  if (fbIdToken) {
    const verified = await verifyFirebaseIdTokenViaRest(fbIdToken);
    if (verified && verified.email === SITE_MANAGER_EMAIL) {
      (req as any).__resolvedOwner = true;
      return true;
    }
  }

  (req as any).__resolvedOwner = false;
  return false;
}

async function verifyFirebaseIdTokenViaRest(idToken: string): Promise<{
  uid: string;
  email: string;
  displayName?: string;
} | null> {
  const cleanToken = (idToken || "").trim();
  if (!cleanToken || !FIREBASE_CFG.apiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_CFG.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: cleanToken }),
      }
    );
    if (!resp.ok) return null;
    const data = await resp.json().catch(() => null);
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user || !user.localId || !user.email || user.emailVerified !== true) {
      return null;
    }
    return {
      uid: String(user.localId).trim(),
      email: String(user.email).trim().toLowerCase(),
      displayName: typeof user.displayName === "string" && user.displayName.trim() ? user.displayName.trim() : undefined,
    };
  } catch {
    return null;
  }
}

function readFirestoreFieldValue(fieldObj: any): any {
  if (!fieldObj || typeof fieldObj !== "object") return undefined;
  if ("stringValue" in fieldObj) return String(fieldObj.stringValue);
  if ("integerValue" in fieldObj) return Number(fieldObj.integerValue);
  if ("doubleValue" in fieldObj) return Number(fieldObj.doubleValue);
  if ("booleanValue" in fieldObj) return Boolean(fieldObj.booleanValue);
  if ("arrayValue" in fieldObj) {
    const vals = fieldObj.arrayValue?.values;
    return Array.isArray(vals) ? vals.map(readFirestoreFieldValue).filter((v) => v !== undefined) : [];
  }
  if ("timestampValue" in fieldObj) {
    const ms = Date.parse(fieldObj.timestampValue);
    return Number.isFinite(ms) ? ms : undefined;
  }
  return undefined;
}

function decodeFirestoreGuestTrialDoc(docObj: any): Record<string, any> | null {
  const fields = docObj?.fields;
  if (!fields || typeof fields !== "object") return null;
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    const val = readFirestoreFieldValue(v);
    if (val !== undefined) out[k] = val;
  }
  if (!out.email) return null;
  return out;
}

async function fetchAuthoritativeCloudTrialForUser(
  idToken: string,
  uid: string,
  email: string
): Promise<Record<string, any> | null> {
  if (!FIREBASE_CFG.projectId || !FIREBASE_CFG.firestoreDatabaseId || !idToken) return null;
  const baseDocsUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_CFG.projectId
  )}/databases/${encodeURIComponent(FIREBASE_CFG.firestoreDatabaseId)}/documents`;

  const headers = {
    Authorization: `Bearer ${idToken}`,
    "Content-Type": "application/json",
  };

  try {
    const directRes = await fetch(`${baseDocsUrl}/guestTrials/${encodeURIComponent(uid)}`, {
      method: "GET",
      headers,
    });
    if (directRes.ok) {
      const docJson = await directRes.json().catch(() => null);
      const parsed = decodeFirestoreGuestTrialDoc(docJson);
      if (parsed) return parsed;
    }
  } catch {}

  try {
    const queryRes = await fetch(`${baseDocsUrl}:runQuery`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "guestTrials" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "email" },
              op: "EQUAL",
              value: { stringValue: email.trim().toLowerCase() },
            },
          },
          limit: 1,
        },
      }),
    });
    if (queryRes.ok) {
      const rows = await queryRes.json().catch(() => null);
      if (Array.isArray(rows)) {
        for (const row of rows) {
          if (row?.document) {
            const parsed = decodeFirestoreGuestTrialDoc(row.document);
            if (parsed) return parsed;
          }
        }
      }
    }
  } catch {}

  return null;
}

function extractUserGeminiKey(_req: express.Request): string {
  return "";
}

function hasServerGeminiKey(): boolean {
  return Boolean((process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim());
}

function createGeminiClient(_userApiKey?: string, allowServerEnvFallback: boolean = true): GoogleGenAI | null {
  const apiKey = allowServerEnvFallback ? (process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim() : "";
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function buildMissingGeminiKeyPayload(_actionLabelFa?: string) {
  const serverKeyPresent = hasServerGeminiKey();
  return {
    error: {
      code: "SERVER_GEMINI_CONFIG_REQUIRED",
      provider: "gemini",
      serverGeminiConfigured: serverKeyPresent,
      message:
        "کلید هوش مصنوعی (GEMINI_API_KEY) در تنظیمات Secrets محیط Google AI Studio این کپی هنوز تنظیم نشده یا در دسترس نیست. لطفاً در محیط Google AI Studio خود از بخش Settings > Secrets متغیر GEMINI_API_KEY (رایگان یا پولی شخصی) را ثبت فرمایید.",
    },
  };
}

function classifyGeminiUpstreamError(err: any): {
  status: number;
  code?: string;
  message: string;
  isAuthOrPermission: boolean;
} {
  const errMsg = err?.message || String(err) || "Unknown Gemini SDK error";
  const status =
    Number(err?.status) ||
    (errMsg.includes("429")
      ? 429
      : errMsg.includes("403")
      ? 403
      : errMsg.includes("404")
      ? 404
      : errMsg.includes("400")
      ? 400
      : 503);
  const isKeyInvalid = /API_KEY_INVALID|API key not valid/i.test(errMsg) || status === 401;
  const isProjectOrServiceDisabled =
    status === 403 ||
    /PERMISSION_DENIED|has not been used in project|it is disabled|API_KEY_SERVICE_BLOCKED/i.test(errMsg);

  if (isKeyInvalid) {
    return {
      status: 400,
      code: "INVALID_GEMINI_API_KEY",
      message:
        "کلید API شخصی Google Gemini نامعتبر است (API_KEY_INVALID). لطفاً مطمئن شوید کلید معتبر (AIza... یا AQ....) را بدون فاصله وارد کرده‌اید و مرورگر رمز عبور دیگری را جای‌گذاری نکرده است.",
      isAuthOrPermission: true,
    };
  }
  if (isProjectOrServiceDisabled) {
    const urlMatch = errMsg.match(/https:\/\/console\.[^\s"'}]+/i);
    const projMatch = errMsg.match(/project\s+(\d+)/i);
    return {
      status: 403,
      code: "GEMINI_API_PROJECT_DISABLED",
      message: projMatch
        ? `سرویس هوش مصنوعی در پروژه Google Cloud شماره ${projMatch[1]} فعال نیست یا دسترسی این کلید محدود شده است. برای رفع مشکل، یا API مربوطه را در Google Cloud Console فعال کنید (${urlMatch ? urlMatch[0] : "console.cloud.google.com"}) یا از Google AI Studio یک کلید استاندارد با پیشوند AIza... بسازید.`
        : "دسترسی این کلید API به سرویس هوش مصنوعی فعال نیست یا مسدود شده است (403). لطفاً سرویس را در Google Cloud Console فعال کنید یا از Google AI Studio کلید با پیشوند AIza... دریافت نمایید.",
      isAuthOrPermission: true,
    };
  }
  let readableMsg = errMsg;
  if (readableMsg.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(readableMsg);
      const inner = parsed?.error?.message || parsed?.message;
      if (typeof inner === "string" && inner.trim()) {
        readableMsg = inner.trim();
      }
    } catch {}
  }
  if (status === 503 || /high demand|UNAVAILABLE|overloaded/i.test(readableMsg)) {
    return {
      status: 503,
      code: "GEMINI_UPSTREAM_BUSY",
      message: `سرویس هوش مصنوعی جمینای موقتاً با ترافیک بسیار بالا مواجه است (503). لطفاً چند ثانیه صبر کرده و مجدداً تلاش نمایید. (${readableMsg})`,
      isAuthOrPermission: false,
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(readableMsg)) {
    return {
      status: 429,
      code: "GEMINI_QUOTA_EXHAUSTED",
      message: `سهمیه یا نرخ درخواست‌های لحظه‌ای کلید Gemini موقتاً به سقف مجاز رسیده است (429). لطفاً لحظاتی صبر کنید یا در تنظیمات، وضعیت کلید API را بررسی فرمایید.`,
      isAuthOrPermission: false,
    };
  }
  return {
    status,
    message: readableMsg,
    isAuthOrPermission: false,
  };
}

function camelCaseKeys(obj: any): any {
  if (Array.isArray(obj)) return obj.map(camelCaseKeys);
  if (obj !== null && typeof obj === "object") {
    const newObj: any = {};
    for (const key of Object.keys(obj)) {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      newObj[camelKey] = camelCaseKeys(obj[key]);
    }
    return newObj;
  }
  return obj;
}

function extractTextFromSystemInstruction(systemInstruction: any): string | undefined {
  if (!systemInstruction) return undefined;
  if (typeof systemInstruction === "string") return systemInstruction;
  if (Array.isArray(systemInstruction.parts)) {
    const joined = systemInstruction.parts.map((p: any) => p?.text || "").filter(Boolean).join("\n");
    return joined || undefined;
  }
  return undefined;
}

function sanitizePublicBaseUrl(rawBaseUrl: unknown, req?: express.Request): string {
  const dynamicFallback = resolveRequestBaseUrl(req);
  if (typeof rawBaseUrl !== "string" || !rawBaseUrl.trim()) {
    return dynamicFallback;
  }
  try {
    const parsed = new URL(rawBaseUrl.trim());
    if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password) {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
    }
  } catch {
    // Fallback to live request origin or configured public URL
  }
  return dynamicFallback;
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim().slice(0, 96);
  }
  return String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 96);
}

function createRateLimiter(options: {
  windowMs: number;
  max: number;
  code: string;
  message: string;
}): express.RequestHandler {
  const buckets = new Map<string, number[]>();
  return (req, res, next) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const key = getClientIp(req);
    const existing = (buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (existing.length >= options.max) {
      res.status(429).json({
        error: {
          code: options.code,
          message: options.message,
        },
      });
      return;
    }
    existing.push(now);
    buckets.set(key, existing);
    if (buckets.size > 5000) {
      for (const [k, list] of buckets.entries()) {
        const filtered = list.filter((ts) => ts > cutoff);
        if (filtered.length === 0) buckets.delete(k);
        else buckets.set(k, filtered);
        if (buckets.size <= 3500) break;
      }
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  const PORT = Number(process.env.PORT) || 3000;
  let vite: ViteDevServer | null = null;

  // Same-origin streaming proxy for Cloud Firestore (scoped strictly to this applet's Firebase project)
  let allowedFirebaseProjectId = "learned-rex-t4cnq";
  try {
    const fbCfgPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(fbCfgPath)) {
      const fbCfg = JSON.parse(fs.readFileSync(fbCfgPath, "utf8"));
      if (fbCfg?.projectId) allowedFirebaseProjectId = String(fbCfg.projectId);
    }
  } catch {}

  const handleFirestoreProxy: express.RequestHandler = async (req, res) => {
    const originalUrl = req.originalUrl || req.url || "";
    if (!originalUrl || originalUrl.includes("..") || originalUrl.includes("\\") || originalUrl.includes("@") || /[\r\n\0]/.test(originalUrl)) {
      res.status(403).json({ error: { message: "Forbidden proxy target" } });
      return;
    }
    let normalizedPath = "";
    try {
      const parsedTarget = new URL(originalUrl, "https://firestore.googleapis.com");
      if (parsedTarget.origin !== "https://firestore.googleapis.com") {
        res.status(403).json({ error: { message: "Forbidden proxy target" } });
        return;
      }
      normalizedPath = parsedTarget.pathname;
    } catch {
      res.status(403).json({ error: { message: "Invalid Firestore proxy target" } });
      return;
    }

    const isWebChannel = normalizedPath.startsWith("/google.firestore.v1.Firestore/");
    const isRestApi = normalizedPath.startsWith(`/v1/projects/${allowedFirebaseProjectId}/databases/`);

    if (!isWebChannel && !isRestApi) {
      res.status(403).json({ error: { message: "Forbidden proxy target" } });
      return;
    }

    if (isWebChannel) {
      const dbQueryMatch = /[?&]database=([^&]+)/i.exec(originalUrl);
      if (dbQueryMatch) {
        let decodedDb = "";
        try {
          decodedDb = decodeURIComponent(dbQueryMatch[1]);
        } catch {
          res.status(400).json({ error: { message: "Malformed database query parameter" } });
          return;
        }
        if (!decodedDb.startsWith(`projects/${allowedFirebaseProjectId}/databases/`)) {
          res.status(403).json({ error: { message: "Forbidden Firestore database target" } });
          return;
        }
      }
    }

    const abortController = new AbortController();
    req.on("aborted", () => abortController.abort());
    res.on("close", () => {
      if (!res.writableEnded) abortController.abort();
    });

    try {
      const targetUrl = `https://firestore.googleapis.com${originalUrl}`;
      const fwdHeaders: Record<string, string> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        const lower = key.toLowerCase();
        if (
          [
            "host",
            "connection",
            "content-length",
            "accept-encoding",
            "cookie",
            "origin",
            "referer",
          ].includes(lower)
        ) {
          continue;
        }
        if (typeof value === "string") {
          fwdHeaders[key] = value;
        } else if (Array.isArray(value) && value.length > 0) {
          fwdHeaders[key] = value.join(", ");
        }
      }

      const hasBody = req.method !== "GET" && req.method !== "HEAD";
      let bodyBuffer: Buffer | undefined;
      if (hasBody) {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        bodyBuffer = Buffer.concat(chunks);
      }

      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers: fwdHeaders,
        body: hasBody ? bodyBuffer : undefined,
        signal: abortController.signal,
      });

      res.status(upstream.status);
      upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (
          [
            "content-encoding",
            "content-length",
            "transfer-encoding",
            "connection",
            "set-cookie",
          ].includes(lower)
        ) {
          return;
        }
        res.setHeader(key, value);
      });
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.flushHeaders();

      if (!upstream.body) {
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0 && !res.writableEnded) {
          res.write(Buffer.from(value));
        }
      }
      if (!res.writableEnded) res.end();
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      if (!res.headersSent) {
        res.status(502).json({ error: { message: err?.message || "Firestore upstream unreachable" } });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  };

  app.use("/google.firestore.v1.Firestore", handleFirestoreProxy);
  app.use("/v1/projects", handleFirestoreProxy);

  // Support JSON payloads up to 200MB for legal documents and attachments
  app.use(express.json({ limit: "200mb" }));
  app.use(express.urlencoded({ limit: "200mb", extended: true }));

  // Baseline browser security headers (iframe-compatible) on all responses
  app.use((req, res, next) => {
    if (!req.path.startsWith("/google.firestore.v1.Firestore") && !req.path.startsWith("/v1/projects/")) {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Permissions-Policy", "camera=(), geolocation=(), usb=(), payment=()");
      res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
      res.setHeader("X-Robots-Tag", "noarchive, nosnippet");
      if (!req.path.startsWith("/api")) {
        res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      }
      // Guarantee end-users visiting the dedicated domain or installed PWA
      // always negotiate fresh entry HTML, manifest, version probe, and Service Worker scripts
      const reqPathLower = (req.path || "").toLowerCase();
      if (
        reqPathLower === "/" ||
        reqPathLower === "/index.html" ||
        reqPathLower.endsWith(".html") ||
        reqPathLower === "/sw.js" ||
        reqPathLower === "/dev-sw.js" ||
        reqPathLower.startsWith("/workbox-") ||
        reqPathLower === "/registerSW.js".toLowerCase() ||
        reqPathLower === "/manifest.json" ||
        reqPathLower === "/version.json"
      ) {
        res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
        res.setHeader("Pragma", "no-cache");
        res.setHeader("Expires", "0");
      }
    }
    next();
  });

  const SERVER_BOOT_STAMP = new Date().toISOString();
  const SERVER_DEV_VERSION = `kheradyar-dev-${SERVER_BOOT_STAMP.replace(/[-:.TZ]/g, "").slice(0, 14)}`;
  const resolveCurrentBuildManifest = () => {
    const candidates = [
      path.join(process.cwd(), "dist", "version.json"),
      path.join(process.cwd(), "version.json"),
    ];
    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) {
          const parsed = JSON.parse(fs.readFileSync(candidate, "utf8"));
          if (parsed?.version) {
            return {
              version: String(parsed.version),
              builtAt: String(parsed.builtAt || SERVER_BOOT_STAMP),
              mode: process.env.NODE_ENV === "production" || isPublicCloudRunRuntime() ? "production" : "development",
            };
          }
        }
      } catch {
        // Ignore malformed or partial version file
      }
    }
    return {
      version: SERVER_DEV_VERSION,
      builtAt: SERVER_BOOT_STAMP,
      mode: process.env.NODE_ENV === "production" ? "production" : "development",
    };
  };

  app.get("/api/version", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.json(resolveCurrentBuildManifest());
  });

  // Enforce strict Zero-Retention, Origin Allowlist & Privacy Isolation Headers on all API routes
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-KheradYar-ZDR", "strict-ephemeral");

    if (ALLOWED_ORIGINS.length > 0 && req.path !== "/payment/callback") {
      const reqOrigin = String(req.headers.origin || "").trim().replace(/\/+$/, "").toLowerCase();
      if (reqOrigin) {
        if (!ALLOWED_ORIGINS.includes(reqOrigin)) {
          res.status(403).json({
            error: {
              code: "ORIGIN_NOT_ALLOWED",
              message: "درخواست از دامنه غیرمجاز مسدود شد.",
            },
          });
          return;
        }
        res.setHeader("Access-Control-Allow-Origin", String(req.headers.origin));
        res.setHeader("Vary", "Origin");
      }
    }
    next();
  });

  const ownerVerifyLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    code: "TOO_MANY_OWNER_AUTH_ATTEMPTS",
    message: "تعداد تلاش‌های احراز هویت مدیریت بیش از حد مجاز است. لطفاً چند دقیقه دیگر مجدداً تلاش نمایید.",
  });

  const trialAuthLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    code: "TOO_MANY_TRIAL_REQUESTS",
    message: "تعداد درخواست‌های ثبت‌نام یا تمدید در این بازه زمانی بیش از حد مجاز است. لطفاً چند دقیقه صبر کنید.",
  });

  const trialStatusLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 120,
    code: "TOO_MANY_STATUS_CHECKS",
    message: "تعداد درخواست‌های بررسی وضعیت نشست بیش از حد مجاز است. لطفاً کمی بعد مجدداً تلاش فرمایید.",
  });

  // Fair per-IP/guest rate limit & quota protection when a non-owner guest uses the shared central server GEMINI_API_KEY
  const PAID_MONTHLY_DAILY_MAX_AI_CALLS = 150;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  const guestAiQuotaTracker = new Map<string, { count: number; resetAt: number }>();

  const serverKeyGuestLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 30,
    code: "GUEST_SERVER_KEY_RATE_LIMIT",
    message: "تعداد درخواست‌های لحظه‌ای به سقف مجاز رسید. لطفاً یک دقیقه صبر کرده و مجدداً تلاش فرمایید.",
  });

  const guardServerKeyUsage = (
    req: express.Request,
    res: express.Response,
    userGeminiKey: string,
    bodyOverride?: any
  ): boolean => {
    const isOwner = Boolean((req as any).isOwner) || isOwnerRequest(req);
    if (userGeminiKey || isOwner) {
      return true;
    }

    let rateAllowed = false;
    serverKeyGuestLimiter(req, res, () => {
      rateAllowed = true;
    });
    if (!rateAllowed) return false;

    const effectiveBody = bodyOverride && typeof bodyOverride === "object" ? bodyOverride : req.body || {};
    if (effectiveBody?.fastHealthCheck === true) {
      return true;
    }

    const trial = (req as any).guestTrial as
      | { guestId?: string; email?: string; plan?: string; status?: string; expiresAt?: number }
      | undefined;
    const isPaid = hasActivePaidSubscription(trial as any);
    const clientIp =
      String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anon")
        .split(",")[0]
        .trim();

    if (!isPaid) {
      const requestedToolKey = String(
        effectiveBody?.toolKey || req.headers["x-kheradyar-tool-key"] || ""
      ).trim();
      if (isPaidOnlyTool(requestedToolKey)) {
        res.status(403).json({
          error: {
            code: "PAID_SUBSCRIPTION_REQUIRED",
            toolKey: requestedToolKey,
            message:
              "استفاده از امکانات آفلاین، پژوهش و نگارش کتاب، فرامیز حقوقی و فرامیز پژوهشی نیازمند اشتراک پولی فعال است.",
          },
        });
        return false;
      }

      const rawModel = String(effectiveBody?.model || "").toLowerCase();
      const isStreamReq = req.query.stream === "true" || effectiveBody?.stream === true;
      const isLegitHelperCall =
        (effectiveBody?.isHelperCall === true || req.headers["x-kheradyar-helper-call"] === "1") &&
        !isStreamReq &&
        (rawModel === "" || rawModel.includes("flash") || rawModel.includes("lite"));
      const devId =
        typeof effectiveBody?.deviceId === "string"
          ? effectiveBody.deviceId
          : (req.headers["x-kheradyar-device-id"] as string | undefined);

      const quotaRes = consumeDailyFreeUsage({
        ip: clientIp,
        deviceId: devId,
        isHelperCall: isLegitHelperCall,
      });

      res.setHeader("X-KheradYar-Free-Quota-Used", String(quotaRes.status.used));
      res.setHeader("X-KheradYar-Free-Quota-Remaining", String(quotaRes.status.remaining));
      res.setHeader("X-KheradYar-Free-Quota-Limit", String(quotaRes.status.limit));

      if (!quotaRes.allowed) {
        res.status(429).json({
          error: {
            code: "FREE_DAILY_QUOTA_REACHED",
            quota: quotaRes.status,
            message: `سقف ${DAILY_FREE_TOOL_LIMIT} بار استفاده رایگان در ۲۴ ساعت تکمیل شده است. برای دسترسی کامل، لطفاً از بخش «خرید اشتراک / تمدید» اقدام فرمایید.`,
          },
        });
        return false;
      }
      return true;
    }

    const quotaKey = `paid:${trial?.guestId || trial?.email || clientIp}`;
    const now = Date.now();
    if (guestAiQuotaTracker.size > 5000) {
      for (const [k, v] of guestAiQuotaTracker.entries()) {
        if (v.resetAt <= now) guestAiQuotaTracker.delete(k);
      }
    }

    let entry = guestAiQuotaTracker.get(quotaKey);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + ONE_DAY_MS };
    }

    if (entry.count >= PAID_MONTHLY_DAILY_MAX_AI_CALLS) {
      res.status(429).json({
        error: {
          code: "GUEST_DAILY_AI_QUOTA_REACHED",
          message: `سقف استفاده روزانه (${PAID_MONTHLY_DAILY_MAX_AI_CALLS} پردازش در شبانه‌روز) برای این اشتراک تکمیل شده است؛ سهمیه شما به‌صورت خودکار در دوره روزانه بعدی بازنشانی می‌شود.`,
        },
      });
      return false;
    }

    entry.count += 1;
    guestAiQuotaTracker.set(quotaKey, entry);
    return true;
  };

  // Health Check
  app.get("/api/health", (_req, res) => {
    const geminiConfigured = hasServerGeminiKey();
    res.json({
      status: "ok",
      aiArchitecture: "gemini-only-flagship",
      defaultSearchAxis: "gemini-google-search",
      publicGuestEdition: true,
      dedicatedServerMode: DEDICATED_SERVER_MODE,
      publicByokMode: PUBLIC_BYOK_MODE,
      seamlessServerAccess: geminiConfigured && !PUBLIC_BYOK_MODE,
      onlineGatewayConfigured: ZARINPAL_MERCHANT_ID.length >= 32,
      gatewayProvider: "zarinpal",
      freeDailyLimit: DAILY_FREE_TOOL_LIMIT,
      renewalContactEmail: RENEWAL_CONTACT_EMAIL,
      geminiConfigured,
      appVersion: resolveCurrentBuildManifest().version,
      models: {
        flagship: DEFAULT_FLAGSHIP_MODEL,
        flagshipXHigh: "gemini-4-hydrogen-xhigh",
        fast: FAST_FALLBACK_MODEL,
        live: LIVE_STANDARD_MODEL,
        liveExtended: LIVE_THINKING_MODEL,
        transcribe: TRANSCRIBE_MODEL,
        tts: TTS_MODEL,
      },
    });
  });

  // Security & Zero Data Retention Posture Endpoint
  const buildSecurityPosture = () => {
    const geminiConfigured = hasServerGeminiKey();
    return {
      zeroRetentionMode: true,
      noDiskPromptLogging: true,
      chunkBufferTtlSeconds: 120,
      serverSideProxyOnly: true,
      securityHeadersActive: true,
      clientSidePiiMaskingSupported: true,
      publicGuestEdition: true,
      publicByokMode: PUBLIC_BYOK_MODE,
      seamlessServerAccess: geminiConfigured && !PUBLIC_BYOK_MODE,
      defaultSearchAxis: "gemini-google-search",
      activeProviders: {
        gemini: geminiConfigured,
      },
      corpusStats: legalCorpusEngine.getStats(),
      serverTimestamp: Date.now(),
    };
  };

  app.get("/api/security/posture", (_req, res) => {
    res.json(buildSecurityPosture());
  });

  app.get("/api/privacy/posture", (_req, res) => {
    res.json(buildSecurityPosture());
  });

  // ---------------------------------------------------------------------------
  // Site Manager (Owner) vs Public Guest Mode Endpoints
  // ---------------------------------------------------------------------------
  const requireOwnerAccess = async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const isOwner = await resolveOwnerSession(req);
    if (!isOwner) {
      res.status(403).json({
        error: {
          code: "OWNER_ONLY",
          message: "این بخش منحصراً در اختیار مدیر وب‌سایت است و در نسخه مهمان مسدود می‌باشد.",
        },
      });
      return;
    }
    (req as any).isOwner = true;
    next();
  };

  app.get("/api/owner/session", async (req, res) => {
    const isOwner = await resolveOwnerSession(req);
    res.json({
      isOwner,
      mode: isOwner ? "owner" : "guest",
      sharedAppUrl: resolveRequestBaseUrl(req),
      appVersion: resolveCurrentBuildManifest().version,
      renewalEmail: RENEWAL_CONTACT_EMAIL,
      freeDailyLimit: DAILY_FREE_TOOL_LIMIT,
      requiresAdminKeyOnProd: isPublicCloudRunRuntime(req),
    });
  });

  app.post("/api/owner/verify", ownerVerifyLimiter, async (req, res) => {
    const rawKey = typeof req.body?.adminKey === "string" ? req.body.adminKey : "";
    if (verifyAdminSecretHeader(rawKey) || (await resolveOwnerSession(req))) {
      res.json({ ok: true, isOwner: true });
      return;
    }
    if (isPublicCloudRunRuntime(req)) {
      res.status(403).json({
        error: {
          code: "INVALID_OWNER_KEY",
          message: "کلید امنیتی مدیر وب‌سایت نامعتبر است.",
        },
      });
      return;
    }
    res.json({ ok: true, isOwner: true });
  });

  app.get("/api/owner/guests", requireOwnerAccess, (req, res) => {
    res.json({
      guests: listAllGuestTrials(),
      renewalRequests: listAllRenewalRequests(),
      plans: SUBSCRIPTION_PLANS,
      freeDailyLimit: DAILY_FREE_TOOL_LIMIT,
      renewalEmail: RENEWAL_CONTACT_EMAIL,
      sharedAppUrl: resolveRequestBaseUrl(req),
      emailDispatchStatus: getEmailDispatchStatus(),
    });
  });

  app.post("/api/owner/test-email", requireOwnerAccess, async (_req, res) => {
    const result = await sendTestManagerEmail();
    res.status(result.ok ? 200 : 400).json({
      ...result,
      emailDispatchStatus: getEmailDispatchStatus(),
    });
  });

  app.get("/api/owner/renewal-requests", requireOwnerAccess, (_req, res) => {
    res.json({
      renewalRequests: listAllRenewalRequests(),
      plans: SUBSCRIPTION_PLANS,
    });
  });

  app.post("/api/owner/approve-renewal", requireOwnerAccess, async (req, res) => {
    try {
      const { requestId, email, fullName, plan, reviewedByEmail } = req.body || {};
      const result = await approveRenewalRequest({
        requestId: typeof requestId === "string" ? requestId : undefined,
        email: typeof email === "string" ? email : undefined,
        fullName: typeof fullName === "string" ? fullName : undefined,
        plan: typeof plan === "string" ? plan : undefined,
        reviewedByEmail: typeof reviewedByEmail === "string" ? reviewedByEmail : RENEWAL_CONTACT_EMAIL,
      });
      if (!result.ok) {
        const errRes = result as { status: number; message: string };
        res.status(errRes.status).json({ error: { message: errRes.message } });
        return;
      }
      res.json({
        ok: true,
        trial: result.trial,
        request: result.request || null,
        approvedRenewalToken: result.approvedRenewalToken,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "خطا در تأیید و فعال‌سازی تمدید." } });
    }
  });

  app.post("/api/owner/reject-renewal", requireOwnerAccess, (req, res) => {
    const { requestId, reviewedByEmail } = req.body || {};
    if (!requestId || typeof requestId !== "string") {
      res.status(400).json({ error: { message: "شناسه درخواست الزامی است." } });
      return;
    }
    const updated = rejectRenewalRequest(
      requestId,
      typeof reviewedByEmail === "string" ? reviewedByEmail : RENEWAL_CONTACT_EMAIL
    );
    if (!updated) {
      res.status(404).json({ error: { message: "درخواست تمدید یافت نشد." } });
      return;
    }
    res.json({ ok: true, request: updated });
  });

  app.post("/api/owner/stop-renewal", requireOwnerAccess, async (req, res) => {
    try {
      const { requestId, email, reason, reviewedByEmail } = req.body || {};
      const result = await stopRenewalSubscription({
        requestId: typeof requestId === "string" ? requestId : undefined,
        email: typeof email === "string" ? email : undefined,
        reason: typeof reason === "string" ? reason : "",
        reviewedByEmail: typeof reviewedByEmail === "string" ? reviewedByEmail : RENEWAL_CONTACT_EMAIL,
      });
      if (!result.ok) {
        const errRes = result as { status: number; message: string };
        res.status(errRes.status).json({ error: { message: errRes.message } });
        return;
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "خطا در توقف اشتراک و ارسال ایمیل علت." } });
    }
  });

  app.post("/api/owner/sync-from-cloud", requireOwnerAccess, (req, res) => {
    try {
      const { trials, renewalRequests } = req.body || {};
      const syncResult = hydrateStoreFromCloud({ trials, renewalRequests });
      res.json({
        ok: true,
        ...syncResult,
        guests: listAllGuestTrials(),
        renewalRequests: listAllRenewalRequests(),
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "خطا در همگام‌سازی ابری." } });
    }
  });

  app.post("/api/owner/create-guest-link", requireOwnerAccess, async (req, res) => {
    try {
      const { action, email, fullName, plan, reviewedByEmail } = req.body || {};

      if (action === "public_link") {
        res.status(410).json({
          error: {
            code: "LINK_SHARING_DISABLED",
            message: "انتشار از طریق لینک غیرفعال است. کاربران مستقیماً از وب‌سایت استفاده می‌کنند.",
          },
        });
        return;
      }

      if (action === "free_test_12h") {
        res.status(410).json({
          error: {
            code: "FREE_TRIAL_REMOVED",
            message: "اشتراک مجانی ۱۲ ساعته حذف شده است. لطفاً یکی از طرح‌های پولی را برای کاربر فعال نمایید.",
          },
        });
        return;
      }

      const normEmail = String(email || "").trim().toLowerCase();
      if (!normEmail || !isValidEmail(normEmail)) {
        res.status(400).json({ error: { message: "لطفاً یک نشانی ایمیل معتبر برای کاربر وارد نمایید." } });
        return;
      }

      const requestedPlan = typeof plan === "string" && plan.trim() ? plan : "monthly_1m";
      const spec = getPaidPlanSpec(requestedPlan);
      const trial = ownerActivatePaidPlan({
        email: normEmail,
        fullName: typeof fullName === "string" ? fullName : undefined,
        plan: spec.id,
        changedBy: typeof reviewedByEmail === "string" ? reviewedByEmail : RENEWAL_CONTACT_EMAIL,
      });
      res.json({
        ok: true,
        action: `paid_${spec.id}`,
        plan: spec.id,
        amountToman: spec.amountToman,
        email: normEmail,
        trial,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "خطا در فعال‌سازی مستقیم اشتراک پولی کاربر." } });
    }
  });

  app.post("/api/owner/update-guest-profile", requireOwnerAccess, (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName : "";
    const reviewedByEmail = typeof req.body?.reviewedByEmail === "string" ? req.body.reviewedByEmail : undefined;
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: { message: "نشانی ایمیل معتبر الزامی است." } });
      return;
    }
    const updated = ownerUpdateGuestProfile({
      email,
      fullName,
      changedBy: reviewedByEmail,
    });
    if (!updated) {
      res.status(404).json({ error: { message: "کاربر مورد نظر یافت نشد." } });
      return;
    }
    res.json({ ok: true, trial: updated });
  });

  app.post("/api/owner/reset-devices", requireOwnerAccess, (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    const reviewedByEmail = typeof req.body?.reviewedByEmail === "string" ? req.body.reviewedByEmail : undefined;
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: { message: "نشانی ایمیل معتبر الزامی است." } });
      return;
    }
    const updated = ownerResetGuestDevices({
      email,
      changedBy: reviewedByEmail,
    });
    if (!updated) {
      res.status(404).json({ error: { message: "کاربر مورد نظر یافت نشد." } });
      return;
    }
    res.json({ ok: true, trial: updated });
  });

  app.post("/api/owner/delete-guest", requireOwnerAccess, (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    if (!email) {
      res.status(400).json({ error: { message: "Email is required." } });
      return;
    }
    const deleted = ownerDeleteGuestRecord(email);
    res.json({ ok: true, deleted });
  });

  // ---------------------------------------------------------------------------
  // Guest Trial Registration, 30-Day Hard Lockout & Email Renewal Routes
  // ---------------------------------------------------------------------------
  const extractTrialAuth = (req: express.Request) => {
    const token =
      (req.headers["x-kheradyar-trial-token"] as string) ||
      (typeof req.query.trialToken === "string" ? req.query.trialToken : "") ||
      "";
    const deviceId =
      (req.headers["x-kheradyar-device-id"] as string) ||
      (typeof req.query.deviceId === "string" ? req.query.deviceId : "") ||
      (typeof req.body?.deviceId === "string" ? req.body.deviceId : "") ||
      "";
    const deviceType =
      (req.headers["x-kheradyar-device-type"] as string) ||
      (typeof req.query.deviceType === "string" ? req.query.deviceType : "") ||
      (typeof req.body?.deviceType === "string" ? req.body.deviceType : "") ||
      "";
    const userAgent = String(req.headers["user-agent"] || "").trim();
    return { token: token.trim(), deviceId: deviceId.trim(), deviceType: deviceType.trim(), userAgent };
  };

  const attachSessionIfPresent = async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (await resolveOwnerSession(req)) {
      (req as any).isOwner = true;
      next();
      return;
    }
    const { token, deviceId, deviceType, userAgent } = extractTrialAuth(req);
    if (token) {
      const check = await checkTrialFromToken(token, deviceId, { userAgent, hintedType: deviceType });
      if (check.code === "DEVICE_LIMIT_REACHED" && hasActivePaidSubscription(check.trial)) {
        res.status(403).json({
          error: {
            code: "DEVICE_LIMIT_REACHED",
            message:
              check.message ||
              "هر اشتراک تنها بر روی ۱ لپ‌تاپ/رایانه و ۱ موبایل قابل فعال‌سازی است.",
          },
        });
        return;
      }
      if (check.record) {
        (req as any).guestTrial = check.record;
      }
    }
    next();
  };

  const requirePaidSubscriptionOrOwner = async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (await resolveOwnerSession(req)) {
      (req as any).isOwner = true;
      next();
      return;
    }
    const { token, deviceId, deviceType, userAgent } = extractTrialAuth(req);
    const check = await checkTrialFromToken(token, deviceId, { userAgent, hintedType: deviceType });
    if (check.code === "DEVICE_LIMIT_REACHED") {
      res.status(403).json({
        error: {
          code: "DEVICE_LIMIT_REACHED",
          message:
            check.message ||
            "هر اشتراک تنها بر روی ۱ لپ‌تاپ/رایانه و ۱ موبایل قابل فعال‌سازی است.",
        },
      });
      return;
    }
    if (!check.active || !hasActivePaidSubscription(check.record)) {
      res.status(403).json({
        error: {
          code: "PAID_SUBSCRIPTION_REQUIRED",
          message:
            "دسترسی به فرامیز حقوقی، فرامیز پژوهشی، پژوهش و نگارش کتاب و امکانات آفلاین نیازمند فعال بودن اشتراک پولی ۱ ماهه یا چند ماهه است.",
          trial: check.trial || null,
        },
      });
      return;
    }
    (req as any).guestTrial = check.record;
    next();
  };

  const requireAdminKey = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const supplied =
      (req.headers["x-admin-key"] as string) ||
      (req.headers.authorization as string) ||
      "";
    if (!verifyAdminSecretHeader(supplied)) {
      res.status(403).json({
        error: {
          code: "ADMIN_ACCESS_DISABLED",
          message:
            "دسترسی مدیریتی در نسخه عمومی مهمان مسدود است. برای بارگذاری و مدیریت اسناد خود فقط از بخش «کتابخانه شخصی» استفاده نمایید.",
        },
      });
      return;
    }
    next();
  };

  app.post("/api/trial/register", trialAuthLimiter, async (req, res) => {
    try {
      const { email, fullName, deviceId, deviceType, ownerUid } = req.body || {};
      const result = await registerOrResumeGuestTrial({
        email: String(email || ""),
        fullName: typeof fullName === "string" ? fullName : undefined,
        ownerUid: typeof ownerUid === "string" ? ownerUid : undefined,
        deviceId: typeof deviceId === "string" ? deviceId : (req.headers["x-kheradyar-device-id"] as string),
        deviceType: typeof deviceType === "string" ? deviceType : (req.headers["x-kheradyar-device-type"] as string),
        userAgent: String(req.headers["user-agent"] || ""),
      });
      if (!result.ok) {
        const err = result as { status: number; code: string; message: string; trial?: any };
        res.status(err.status).json({
          error: {
            code: err.code,
            message: err.message,
          },
        });
        return;
      }
      res.status(200).json(result);
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to register guest trial." } });
    }
  });

  app.post("/api/trial/sync-google-session", trialAuthLimiter, async (req, res) => {
    try {
      const { idToken, fullName, deviceId, deviceType } = req.body || {};
      const verified = await verifyFirebaseIdTokenViaRest(typeof idToken === "string" ? idToken : "");
      if (!verified) {
        res.status(401).json({
          error: {
            code: "INVALID_GOOGLE_TOKEN",
            message: "توکن احراز هویت گوگل نامعتبر یا منقضی است. لطفاً مجدداً با حساب گوگل وارد شوید.",
          },
        });
        return;
      }

      const cloudTrial = await fetchAuthoritativeCloudTrialForUser(
        String(idToken || ""),
        verified.uid,
        verified.email
      );

      const resolvedDeviceId =
        typeof deviceId === "string" && deviceId.trim()
          ? deviceId.trim()
          : String(req.headers["x-kheradyar-device-id"] || "").trim();
      const resolvedDeviceType =
        typeof deviceType === "string" && deviceType.trim()
          ? deviceType.trim()
          : String(req.headers["x-kheradyar-device-type"] || "").trim();

      const result = await reconcileVerifiedGoogleUserSession({
        uid: verified.uid,
        email: verified.email,
        fullName:
          typeof fullName === "string" && fullName.trim() ? fullName.trim() : verified.displayName,
        cloudTrial,
        deviceId: resolvedDeviceId,
        deviceType: resolvedDeviceType,
        userAgent: String(req.headers["user-agent"] || ""),
      });

      if (!result.ok) {
        const err = result as { status: number; code: string; message: string; trial?: any };
        res.status(err.status).json({
          error: {
            code: err.code,
            message: err.message,
            trial: err.trial,
          },
        });
        return;
      }

      res.status(200).json(result);
    } catch (err: any) {
      res.status(500).json({
        error: { message: err?.message || "خطا در همگام‌سازی نشست گوگل با سرور." },
      });
    }
  });

  app.get("/api/usage/free-quota", trialStatusLimiter, async (req, res) => {
    try {
      const isOwner = await resolveOwnerSession(req);
      const { token, deviceId, deviceType, userAgent } = extractTrialAuth(req);
      const check = token
        ? await checkTrialFromToken(token, deviceId, { userAgent, hintedType: deviceType })
        : null;
      const hasPaidSubscription =
        isOwner || Boolean(check?.active && hasActivePaidSubscription(check?.record));
      const clientIp =
        String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anon")
          .split(",")[0]
          .trim();
      const quota = getDailyFreeUsageStatus({
        ip: clientIp,
        deviceId,
        hasPaidSubscription,
        isOwner,
      });
      res.json({ ok: true, quota });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to load free quota." } });
    }
  });

  app.get("/api/trial/status", trialStatusLimiter, async (req, res) => {
    try {
      const isOwner = await resolveOwnerSession(req);
      const { token, deviceId, deviceType, userAgent } = extractTrialAuth(req);
      const check = await checkTrialFromToken(token, deviceId, { userAgent, hintedType: deviceType });
      const visibleTrial = check.code === "DEVICE_LIMIT_REACHED" ? null : (check.trial || null);
      const hasPaidSubscription =
        isOwner || Boolean(check.active && hasActivePaidSubscription(check.record));
      const clientIp =
        String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anon")
          .split(",")[0]
          .trim();
      const freeQuota = getDailyFreeUsageStatus({
        ip: clientIp,
        deviceId,
        hasPaidSubscription,
        isOwner,
      });
      const renewalRequests = visibleTrial?.email
        ? listRenewalRequestsForEmail(visibleTrial.email).map(({ approvedRenewalToken: _stripped, ...r }) => ({
            ...r,
            receiptDataUrl: "",
          }))
        : [];
      res.json({
        authenticated: check.authenticated || isOwner,
        active: hasPaidSubscription,
        hasPaidSubscription,
        isOwner,
        code: check.code || (hasPaidSubscription ? "ACTIVE_PAID" : "FREE_OPEN_ACCESS"),
        ...(check.message ? { errorMessage: check.message } : {}),
        isNewAutoTest: false,
        ...(check.issuedToken ? { token: check.issuedToken } : {}),
        trial: visibleTrial,
        renewalRequests,
        plans: SUBSCRIPTION_PLANS,
        freeQuota,
        freeDailyLimit: DAILY_FREE_TOOL_LIMIT,
        renewalEmail: RENEWAL_CONTACT_EMAIL,
        publicByokMode: PUBLIC_BYOK_MODE,
        seamlessServerAccess: hasServerGeminiKey() && !PUBLIC_BYOK_MODE,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to check trial status." } });
    }
  });

  app.post("/api/trial/resume-session", trialAuthLimiter, async (req, res) => {
    try {
      const {
        email,
        fullName,
        ownerUid,
        cachedRegisteredAt,
        cachedExpiresAt,
        deviceId,
        deviceType,
      } = req.body || {};
      const cleanEmail = typeof email === "string" ? email.trim() : "";
      if (!isValidEmail(cleanEmail)) {
        res.status(400).json({
          error: {
            code: "INVALID_EMAIL",
            message: "نشانی ایمیل ذخیره شده نامعتبر است.",
          },
        });
        return;
      }

      const parsedReg =
        typeof cachedRegisteredAt === "number" && Number.isFinite(cachedRegisteredAt)
          ? cachedRegisteredAt
          : undefined;
      const parsedExp =
        typeof cachedExpiresAt === "number" && Number.isFinite(cachedExpiresAt)
          ? cachedExpiresAt
          : undefined;

      const result = await resumeCachedGuestTrial({
        email: cleanEmail,
        fullName: typeof fullName === "string" ? fullName : undefined,
        ownerUid: typeof ownerUid === "string" ? ownerUid : undefined,
        cachedRegisteredAt: parsedReg,
        cachedExpiresAt: parsedExp,
        deviceId:
          typeof deviceId === "string" && deviceId.trim()
            ? deviceId.trim()
            : (req.headers["x-kheradyar-device-id"] as string),
        deviceType:
          typeof deviceType === "string" && deviceType.trim()
            ? deviceType.trim()
            : (req.headers["x-kheradyar-device-type"] as string),
        userAgent: String(req.headers["user-agent"] || ""),
      });

      if (!result.ok) {
        const err = result as { status: number; code: string; message: string; trial?: any };
        res.status(err.status).json({
          error: {
            code: err.code,
            message: err.message,
            trial: err.trial,
          },
        });
        return;
      }

      res.status(200).json(result);
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to resume cached guest session." } });
    }
  });

  const verifyPaymentReceiptWithGemini = async (params: {
    userGeminiKey?: string;
    planId: string;
    receiptDataUrl: string;
    receiptMimeType: string;
    receiptRef?: string;
    note?: string;
  }): Promise<ReceiptVerificationOutcome> => {
    const spec = getPaidPlanSpec(params.planId);
    const normalizeDigitsToAscii = (val: unknown): string =>
      String(val ?? "")
        .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
        .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
        .trim();

    const ai = createGeminiClient(params.userGeminiKey, true);
    if (!ai) {
      return {
        verifiedMatch: false,
        isValidBankReceipt: false,
        amountMatched: false,
        recipientMatched: false,
        reasonFa: "سرویس تطبیق خودکار فیش در این لحظه در دسترس نبود؛ درخواست و تصویر فیش جهت بررسی و تأیید دستی به ایمیل مدیر ارسال گردید.",
        verificationSummary:
          "سرویس تطبیق خودکار فیش در این لحظه در دسترس نبود؛ درخواست و تصویر فیش جهت بررسی و تأیید دستی به ایمیل مدیر ارسال گردید.",
      };
    }

    const dataUrlMatch = /^data:([^;]+);base64,(.+)$/i.exec((params.receiptDataUrl || "").trim());
    if (!dataUrlMatch) {
      return {
        verifiedMatch: false,
        isValidBankReceipt: false,
        amountMatched: false,
        recipientMatched: false,
        reasonFa: "ساختار فایل فیش قابل تحلیل خودکار نبود؛ درخواست جهت بررسی دستی به مدیر ارسال شد.",
        verificationSummary:
          "ساختار فایل فیش قابل تحلیل خودکار نبود؛ درخواست جهت بررسی دستی به مدیر ارسال شد.",
      };
    }
    const mimeType = (dataUrlMatch[1] || params.receiptMimeType || "image/jpeg").toLowerCase();
    const base64Data = dataUrlMatch[2];
    if (!mimeType.startsWith("image/") && mimeType !== "application/pdf") {
      return {
        verifiedMatch: false,
        isValidBankReceipt: false,
        amountMatched: false,
        recipientMatched: false,
        reasonFa: "فرمت فایل فیش برای تطبیق خودکار پشتیبانی نمی‌شود؛ جهت بررسی دستی به مدیر ارسال شد.",
        verificationSummary:
          "فرمت فایل فیش برای تطبیق خودکار پشتیبانی نمی‌شود؛ جهت بررسی دستی به مدیر ارسال شد.",
      };
    }

    const promptText = [
      "شما ممیز دقیق رسیدهای بانکی ایران برای سامانه حقوقی خِرَدیار هستید.",
      "تصویر یا سند فیش بانکی پیوست را با دقت کامل استخراج و بررسی کنید:",
      `۱) مبلغ تعرفه رسمی طرح انتخابی («${spec.labelFa}») دقیقاً ${spec.amountToman.toLocaleString("fa-IR")} تومان (معادل ${(spec.amountToman * 10).toLocaleString("fa-IR")} ریال / ${spec.amountToman} تومان / ${spec.amountToman * 10} ریال) است.`,
      `نکته بسیار مهم در رسیدهای بانکی ایران: بسیاری از فیش‌های شتاب/عابربانک/همراه‌بانک مبلغ را به ریال (با یک صفر بیشتر) ثبت می‌کنند؛ مبلغ ${(spec.amountToman * 10).toLocaleString("fa-IR")} ریال دقیقاً معادل ${spec.amountToman.toLocaleString("fa-IR")} تومان است. حتماً مبلغ واقعی به تومان را در detectedAmountToman محاسبه و وارد کنید.`,
      `۲) مشخصات رسمی حساب/کارت مقصد مدیر: ${PAYMENT_BANK_NAME_FA}، شماره کارت ${PAYMENT_CARD_NUMBER} (${PAYMENT_CARD_DISPLAY}) به نام «${PAYMENT_CARD_HOLDER_FA}» (یا Saeid Kheradmandy / سعید خردمندی).`,
      "نکته بسیار مهم درباره شماره کارت در رسیدها: در اکثر رسیدهای بانکی شماره کارت مقصد به‌صورت ماسک‌شده مثل 6037-99**-****-0937 یا 603799******0937 نمایش داده می‌شود. اگر پیش‌شماره 603799 و ۴ رقم پایانی 0937 یا نام «سعید خردمندی» به‌عنوان حساب/دارنده مقصد مشاهده شد، recipientMatched را true بگذارید. نام مبدأ/واریزکننده را با مقصد اشتباه نگیرید.",
      params.receiptRef ? `شماره پیگیری اظهارشده کاربر: ${params.receiptRef}` : "",
      params.note ? `توضیح کاربر: ${params.note}` : "",
      "پاسخ را دقیقاً مطابق اسکیمای JSON برگردانید. در صورت هرگونه ابهام یا نامشخص بودن مبلغ یا مقصد، مقدار مربوطه را false قرار داده و علت دقیق را به فارسی در reasonFa بنویسید.",
    ]
      .filter(Boolean)
      .join("\n");

    const modelsToTry = [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];
    for (const modelName of modelsToTry) {
      try {
        const isGem4 = modelName.startsWith("gemini-4");
        const config: any = {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isValidBankReceipt: { type: Type.BOOLEAN },
              amountMatched: { type: Type.BOOLEAN },
              detectedAmountToman: { type: Type.NUMBER },
              recipientMatched: { type: Type.BOOLEAN },
              detectedRecipientOrCard: { type: Type.STRING },
              trackingCode: { type: Type.STRING },
              reasonFa: { type: Type.STRING },
            },
            required: [
              "isValidBankReceipt",
              "amountMatched",
              "detectedAmountToman",
              "recipientMatched",
              "detectedRecipientOrCard",
              "reasonFa",
            ],
          },
        };
        if (isGem4) {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        } else {
          config.temperature = 0;
        }

        const TIMEOUT_MS = 25000;
        const response = await Promise.race([
          ai.models.generateContent({
            model: modelName,
            contents: [
              {
                role: "user",
                parts: [
                  { inlineData: { mimeType, data: base64Data } },
                  { text: promptText },
                ],
              },
            ],
            config,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Receipt verification timeout after ${TIMEOUT_MS}ms`)), TIMEOUT_MS)
          ),
        ]);

        const rawText = (response?.text || "").trim();
        if (!rawText) continue;
        const parsed = JSON.parse(rawText);

        let detectedAmountToman: number | undefined;
        if (typeof parsed.detectedAmountToman === "number" && Number.isFinite(parsed.detectedAmountToman)) {
          detectedAmountToman = Math.round(parsed.detectedAmountToman);
        } else if (typeof parsed.detectedAmountToman === "string") {
          const digitsOnly = normalizeDigitsToAscii(parsed.detectedAmountToman).replace(/[^\d]/g, "");
          if (digitsOnly) {
            const num = Number(digitsOnly);
            if (Number.isFinite(num) && num > 0) detectedAmountToman = Math.round(num);
          }
        }

        const numericAmountMatches =
          detectedAmountToman === spec.amountToman ||
          (detectedAmountToman !== undefined &&
            Math.round(detectedAmountToman / 10) === spec.amountToman &&
            parsed.amountMatched === true);

        const isReceiptValid = parsed.isValidBankReceipt === true;
        const recipientMatches = parsed.recipientMatched === true;
        const amountMatches = parsed.amountMatched === true && numericAmountMatches;

        const detectedRecipientOrCard =
          typeof parsed.detectedRecipientOrCard === "string" && parsed.detectedRecipientOrCard.trim()
            ? parsed.detectedRecipientOrCard.trim().slice(0, 180)
            : undefined;
        const rawTracking = typeof parsed.trackingCode === "string" ? normalizeDigitsToAscii(parsed.trackingCode) : "";
        const trackingCode = rawTracking ? rawTracking.slice(0, 100) : undefined;
        const reasonFa =
          typeof parsed.reasonFa === "string" && parsed.reasonFa.trim()
            ? parsed.reasonFa.trim()
            : "";

        if (isReceiptValid && amountMatches && recipientMatches) {
          return {
            verifiedMatch: true,
            isValidBankReceipt: true,
            amountMatched: true,
            recipientMatched: true,
            detectedRecipientOrCard,
            extractedAmountToman: spec.amountToman,
            extractedTrackingCode: trackingCode,
            reasonFa: reasonFa || undefined,
            verificationSummary: `تطبیق خودکار موفق: مبلغ ${spec.amountToman.toLocaleString("fa-IR")} تومان و مشخصات حساب «${PAYMENT_CARD_HOLDER_FA}» (${PAYMENT_CARD_DISPLAY}) احراز شد.${reasonFa ? ` (${reasonFa})` : ""}`,
          };
        }

        return {
          verifiedMatch: false,
          isValidBankReceipt: isReceiptValid,
          amountMatched: amountMatches,
          recipientMatched: recipientMatches,
          detectedRecipientOrCard,
          extractedAmountToman: detectedAmountToman,
          extractedTrackingCode: trackingCode,
          reasonFa:
            reasonFa ||
            `عدم تطابق خودکار فیش با مبلغ تعرفه (${spec.amountToman.toLocaleString("fa-IR")} تومان) یا مشخصات حساب ${PAYMENT_CARD_HOLDER_FA}.`,
          verificationSummary:
            reasonFa ||
            `عدم تطابق خودکار فیش با مبلغ تعرفه (${spec.amountToman.toLocaleString("fa-IR")} تومان) یا مشخصات حساب ${PAYMENT_CARD_HOLDER_FA}؛ درخواست جهت بررسی دستی به مدیر ارسال شد.`,
        };
      } catch (err: any) {
        console.warn(`[Receipt Verify] Model ${modelName} failed:`, err?.message || err);
      }
    }

    return {
      verifiedMatch: false,
      isValidBankReceipt: false,
      amountMatched: false,
      recipientMatched: false,
      reasonFa: "امکان تطبیق خودکار فیش در این لحظه میسر نشد؛ درخواست و تصویر فیش برای بررسی و تأیید دستی به مدیر ارسال گردید.",
      verificationSummary:
        "امکان تطبیق خودکار فیش در این لحظه میسر نشد؛ درخواست و تصویر فیش برای بررسی و تأیید دستی به مدیر ارسال گردید.",
    };
  };

  app.post("/api/trial/submit-renewal-request", trialAuthLimiter, async (req, res) => {
    try {
      const {
        requestId,
        email,
        fullName,
        ownerUid,
        plan,
        receiptRef,
        receiptFileName,
        receiptMimeType,
        receiptDataUrl,
        note,
        deviceId,
      } = req.body || {};

      const cleanEmail = String(email || "").trim().toLowerCase();
      const cleanDataUrl = String(receiptDataUrl || "").trim();
      let verification: ReceiptVerificationOutcome | undefined;

      if (isValidEmail(cleanEmail) && cleanDataUrl.length >= 10 && cleanDataUrl.length <= 420000) {
        verification = await verifyPaymentReceiptWithGemini({
          userGeminiKey: extractUserGeminiKey(req),
          planId: String(plan || "monthly_1m"),
          receiptDataUrl: cleanDataUrl,
          receiptMimeType: String(receiptMimeType || "image/jpeg"),
          receiptRef: typeof receiptRef === "string" ? receiptRef : undefined,
          note: typeof note === "string" ? note : undefined,
        });
      }

      const result = await submitRenewalRequest({
        requestId: typeof requestId === "string" ? requestId : undefined,
        email: cleanEmail,
        fullName: typeof fullName === "string" ? fullName : undefined,
        ownerUid: typeof ownerUid === "string" ? ownerUid : undefined,
        plan: String(plan || "monthly_1m"),
        receiptRef: typeof receiptRef === "string" ? receiptRef : undefined,
        receiptFileName: String(receiptFileName || "receipt.jpg"),
        receiptMimeType: String(receiptMimeType || "image/jpeg"),
        receiptDataUrl: cleanDataUrl,
        note: typeof note === "string" ? note : undefined,
        deviceId: typeof deviceId === "string" ? deviceId : (req.headers["x-kheradyar-device-id"] as string),
        deviceType: typeof req.body?.deviceType === "string" ? req.body.deviceType : (req.headers["x-kheradyar-device-type"] as string),
        userAgent: String(req.headers["user-agent"] || ""),
        verification,
      });
      if (!result.ok) {
        const errRes = result as { status: number; code?: string; message: string };
        res.status(errRes.status).json({ error: { ...(errRes.code ? { code: errRes.code } : {}), message: errRes.message } });
        return;
      }
      const { approvedRenewalToken: _strippedReqToken, ...safeRequest } = result.request;
      res.status(200).json({ ...result, request: safeRequest, ...(verification ? { verification } : {}) });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "ثبت درخواست تمدید ناموفق بود." } });
    }
  });

  app.get("/api/trial/my-renewal-requests", async (req, res) => {
    try {
      const { token, deviceId, deviceType, userAgent } = extractTrialAuth(req);
      const check = await checkTrialFromToken(token, deviceId, { userAgent, hintedType: deviceType });
      const ownerAccess = await resolveOwnerSession(req);
      const queryEmail = typeof req.query.email === "string" ? req.query.email.trim().toLowerCase() : "";
      const targetEmail = check.trial?.email || (ownerAccess && isValidEmail(queryEmail) ? queryEmail : "");
      if (!targetEmail) {
        res.status(401).json({
          renewalRequests: [],
          trial: null,
          error: { code: "TRIAL_REQUIRED", message: "احراز هویت نشست مهمان برای مشاهده سوابق تمدید الزامی است." },
        });
        return;
      }
      const list = listRenewalRequestsForEmail(targetEmail).map(({ approvedRenewalToken: _stripped, ...r }) => ({
        ...r,
        receiptDataUrl: "",
      }));
      res.json({ renewalRequests: list, trial: check.trial || null });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to fetch renewal requests." } });
    }
  });

  app.post("/api/trial/redeem-renewal", trialAuthLimiter, (_req, res) => {
    res.status(410).json({
      error: {
        code: "LINK_ACTIVATION_DISABLED",
        message:
          "فعال‌سازی از طریق لینک در این سامانه غیرفعال شده است. لطفاً از ثبت‌نام مستقیم با ایمیل، درگاه پرداخت آنلاین یا تأیید در پنل مدیریت استفاده نمایید.",
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Online Payment Gateway Endpoints (ZarinPal / Shaparak v4 + Server-Side Verify)
  // ---------------------------------------------------------------------------
  const getZarinPalUrls = () => ({
    apiBase: ZARINPAL_SANDBOX
      ? "https://sandbox.zarinpal.com/pg/v4/payment"
      : "https://payment.zarinpal.com/pg/v4/payment",
    startPayBase: ZARINPAL_SANDBOX
      ? "https://sandbox.zarinpal.com/pg/StartPay"
      : "https://payment.zarinpal.com/pg/StartPay",
  });

  app.get("/api/payment/config", (_req, res) => {
    res.json({
      ok: true,
      onlineGatewayConfigured: ZARINPAL_MERCHANT_ID.length >= 32,
      gatewayProvider: "zarinpal",
      sandbox: ZARINPAL_SANDBOX,
      plan: SUBSCRIPTION_PLANS[0],
      plans: SUBSCRIPTION_PLANS,
      freeDailyLimit: DAILY_FREE_TOOL_LIMIT,
      cardBankName: PAYMENT_BANK_NAME_FA,
      cardNumberDisplay: PAYMENT_CARD_DISPLAY,
      cardHolder: PAYMENT_CARD_HOLDER_FA,
      renewalEmail: RENEWAL_CONTACT_EMAIL,
    });
  });

  app.post("/api/payment/initiate", trialAuthLimiter, async (req, res) => {
    try {
      const rawEmail = String(req.body?.email || "").trim().toLowerCase();
      const rawFullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim().slice(0, 120) : "";
      const requestedPlan = typeof req.body?.plan === "string" ? req.body.plan : "monthly_1m";
      if (!isValidEmail(rawEmail)) {
        res.status(400).json({
          error: {
            code: "INVALID_EMAIL",
            message: "لطفاً یک نشانی ایمیل معتبر برای ثبت تراکنش و فعال‌سازی اشتراک وارد نمایید.",
          },
        });
        return;
      }

      if (ZARINPAL_MERCHANT_ID.length < 32) {
        res.status(503).json({
          error: {
            code: "GATEWAY_NOT_CONFIGURED",
            message:
              "درگاه پرداخت آنلاین شاپرک (زرین‌پال) هنوز بر روی سرور اختصاصی پیکربندی نشده است (متغیر ZARINPAL_MERCHANT_ID تنظیم نشده). می‌توانید هم‌اکنون از روش کارت‌به‌کارت و تأیید آنی فیش با هوش مصنوعی در همین صفحه استفاده نمایید.",
          },
        });
        return;
      }

      const spec = getPaidPlanSpec(requestedPlan);
      const amountRial = spec.amountToman * 10;
      const baseUrl = resolveRequestBaseUrl(req);
      const callbackUrl = `${baseUrl}/api/payment/callback`;
      const { apiBase, startPayBase } = getZarinPalUrls();

      const zpResp = await fetch(`${apiBase}/request.json`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          merchant_id: ZARINPAL_MERCHANT_ID,
          amount: amountRial,
          currency: "IRR",
          callback_url: callbackUrl,
          description: `${spec.labelFa} سامانه حقوقی خِرَدیار هوشمند (${rawEmail})`,
          metadata: {
            email: rawEmail,
          },
        }),
      });

      const zpJson: any = await zpResp.json().catch(() => null);
      const authority = typeof zpJson?.data?.authority === "string" ? zpJson.data.authority.trim() : "";
      if (!zpResp.ok || zpJson?.data?.code !== 100 || !authority) {
        res.status(502).json({
          error: {
            code: "GATEWAY_REQUEST_FAILED",
            message:
              zpJson?.errors?.message ||
              "درگاه پرداخت زرین‌پال نتوانست کد رهگیری تراکنش صادر کند. لطفاً تنظیمات مرچنت کد یا اتصال سرور را بررسی نمایید.",
          },
        });
        return;
      }

      const devId =
        typeof req.body?.deviceId === "string" && req.body.deviceId.trim()
          ? req.body.deviceId.trim()
          : (req.headers["x-kheradyar-device-id"] as string | undefined);
      const devType =
        typeof req.body?.deviceType === "string" && req.body.deviceType.trim()
          ? req.body.deviceType.trim()
          : (req.headers["x-kheradyar-device-type"] as string | undefined);

      createPendingPaymentRecord({
        authority,
        email: rawEmail,
        fullName: rawFullName || undefined,
        plan: spec.id,
        deviceId: devId,
        deviceType: devType,
        userAgent: String(req.headers["user-agent"] || ""),
      });

      res.json({
        ok: true,
        authority,
        gatewayUrl: `${startPayBase}/${encodeURIComponent(authority)}`,
        amountToman: spec.amountToman,
        plan: spec.id,
      });
    } catch (err: any) {
      res.status(502).json({
        error: {
          code: "GATEWAY_UNREACHABLE",
          message: err?.message || "برقراری ارتباط با درگاه شاپرک در این لحظه میسر نشد.",
        },
      });
    }
  });

  app.get("/api/payment/callback", async (req, res) => {
    const rawAuthority = typeof req.query.Authority === "string" ? req.query.Authority.trim() : "";
    const rawStatus = typeof req.query.Status === "string" ? req.query.Status.trim().toUpperCase() : "";

    if (!rawAuthority || !/^[A-Za-z0-9_-]{8,96}$/.test(rawAuthority)) {
      res.redirect(302, "/?payment=failed&reason=invalid_authority#/subscription");
      return;
    }

    const pending = getPendingPaymentRecord(rawAuthority);
    if (!pending) {
      res.redirect(302, "/?payment=failed&reason=transaction_not_found#/subscription");
      return;
    }

    if (pending.status === "verified") {
      res.redirect(
        302,
        `/?payment=success&authority=${encodeURIComponent(rawAuthority)}&refId=${encodeURIComponent(pending.refId || "")}#/subscription`
      );
      return;
    }

    if (rawStatus !== "OK") {
      markPendingPaymentFailed(rawAuthority, "پرداخت توسط کاربر لغو یا از سوی شاپرک ناموفق اعلام شد.");
      res.redirect(302, `/?payment=canceled&authority=${encodeURIComponent(rawAuthority)}#/subscription`);
      return;
    }

    if (ZARINPAL_MERCHANT_ID.length < 32) {
      markPendingPaymentFailed(rawAuthority, "پیکربندی درگاه پرداخت در سرور ناقص است.");
      res.redirect(302, `/?payment=failed&authority=${encodeURIComponent(rawAuthority)}&reason=gateway_unconfigured#/subscription`);
      return;
    }

    try {
      const { apiBase } = getZarinPalUrls();
      const verifyResp = await fetch(`${apiBase}/verify.json`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          merchant_id: ZARINPAL_MERCHANT_ID,
          amount: pending.amountRial,
          authority: rawAuthority,
        }),
      });

      const verifyJson: any = await verifyResp.json().catch(() => null);
      const code = Number(verifyJson?.data?.code);
      if (verifyResp.ok && (code === 100 || code === 101)) {
        const refId = verifyJson?.data?.ref_id ? String(verifyJson.data.ref_id) : "";
        const cardPan = verifyJson?.data?.card_pan ? String(verifyJson.data.card_pan) : "";
        const completed = await completePendingPaymentVerification({
          authority: rawAuthority,
          refId,
          cardPan,
        });
        if (completed.ok) {
          res.redirect(
            302,
            `/?payment=success&authority=${encodeURIComponent(rawAuthority)}&refId=${encodeURIComponent(refId)}#/subscription`
          );
          return;
        }
      }

      markPendingPaymentFailed(
        rawAuthority,
        verifyJson?.errors?.message || "تأیید تراکنش نزد شاپرک ناموفق بود."
      );
      res.redirect(302, `/?payment=failed&authority=${encodeURIComponent(rawAuthority)}&reason=verify_failed#/subscription`);
    } catch {
      markPendingPaymentFailed(rawAuthority, "خطا در ارتباط با سرور تأیید زرین‌پال.");
      res.redirect(302, `/?payment=failed&authority=${encodeURIComponent(rawAuthority)}&reason=verify_error#/subscription`);
    }
  });

  app.get("/api/payment/status", trialStatusLimiter, (req, res) => {
    const rawAuthority = typeof req.query.authority === "string" ? req.query.authority.trim() : "";
    if (!rawAuthority || !/^[A-Za-z0-9_-]{8,96}$/.test(rawAuthority)) {
      res.status(400).json({ error: { message: "شناسه رهگیری تراکنش نامعتبر است." } });
      return;
    }
    const devId =
      typeof req.query.deviceId === "string" && req.query.deviceId.trim()
        ? req.query.deviceId.trim()
        : (req.headers["x-kheradyar-device-id"] as string | undefined);
    const resolved = resolvePaymentSessionForDevice({ authority: rawAuthority, deviceId: devId });
    if (!resolved) {
      res.status(404).json({ error: { message: "تراکنش پرداخت یافت نشد." } });
      return;
    }
    const { payment, token, trial } = resolved;
    const [localPart, domainPart] = payment.email.split("@");
    const maskedEmail = localPart && domainPart
      ? `${localPart.slice(0, 2)}***@${domainPart}`
      : "***";

    res.json({
      ok: true,
      status: payment.status,
      plan: payment.plan,
      amountToman: payment.amountToman,
      refId: payment.refId || null,
      cardPan: payment.cardPan || null,
      emailMasked: maskedEmail,
      errorMessage: payment.errorMessage || null,
      ...(token && trial ? { token, trial } : {}),
    });
  });

  app.post("/api/trial/request-renewal-notice", async (req, res) => {
    try {
      const { token, deviceId, deviceType, userAgent } = extractTrialAuth(req);
      const check = await checkTrialFromToken(token, deviceId, { userAgent, hintedType: deviceType });
      if (!check.record) {
        res.status(401).json({ error: { code: "TRIAL_REQUIRED", message: "Guest session not found." } });
        return;
      }
      const updated = await ensureExpiryNoticeRecorded(check.record);
      res.json({
        ok: true,
        trial: toPublicView(updated),
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to generate renewal notice." } });
    }
  });

  // Server-only Admin endpoints (strictly fail-closed unless ADMIN_RENEWAL_KEY matches)
  app.post("/api/admin/issue-renewal-link", requireAdminKey, (_req, res) => {
    res.status(410).json({
      error: {
        code: "LINK_ACTIVATION_DISABLED",
        message: "صدور لینک فعال‌سازی غیرفعال شده است. از پنل مدیریت یا درگاه پرداخت مستقیم استفاده کنید.",
      },
    });
  });

  app.post("/api/admin/set-trial-expiry", requireAdminKey, (req, res) => {
    const { email, expiresAt } = req.body || {};
    if (!email || typeof expiresAt !== "number") {
      res.status(400).json({ error: { message: "Provide email and numeric expiresAt." } });
      return;
    }
    const updated = adminSetTrialExpiryForTesting(String(email), expiresAt);
    if (!updated) {
      res.status(404).json({ error: { message: "Guest email not found." } });
      return;
    }
    res.json({ ok: true, trial: updated });
  });

  // Attach user session (without upfront blocking) so open public visitors use 3/24h free quota while paid subscribers get unlimited tools
  app.use(
    [
      "/api/gemini",
      "/gemini-proxy.php",
      "/api/transcribe",
      "/api/tts",
    ],
    attachSessionIfPresent
  );

  // Verified Legal Corpus & Anti-Hallucination Citation Verifier API (Path 2)
  app.get("/api/legal-corpus/stats", (_req, res) => {
    res.json(legalCorpusEngine.getStats());
  });

  app.get("/api/legal-corpus", (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const type = typeof req.query.type === "string" ? (req.query.type as any) : "all";
    const status = typeof req.query.status === "string" ? (req.query.status as any) : "all";
    const jurisdiction = typeof req.query.jurisdiction === "string" ? req.query.jurisdiction : "all";
    const limit = typeof req.query.limit === "string" ? Math.min(5000, Math.max(1, Number(req.query.limit) || 100)) : 100;
    const entries = legalCorpusEngine.listEntries({ q, type, status, jurisdiction, limit });
    res.json({ entries, stats: legalCorpusEngine.getStats() });
  });

  app.post("/api/legal-corpus/query", (req, res) => {
    const { query, jurisdiction, limit } = req.body || {};
    if (typeof query !== "string" || !query.trim()) {
      res.json({ entries: [] });
      return;
    }
    const entries = legalCorpusEngine.queryForPrompt(
      query,
      typeof jurisdiction === "string" ? jurisdiction : "Iran",
      Math.min(20, Math.max(1, Number(limit) || 6))
    );
    res.json({ entries });
  });

  app.post("/api/legal-corpus/entries", requireAdminKey, (req, res) => {
    try {
      const body = req.body || {};
      if (!body.codeName || !body.articleOrRulingNumber || !body.exactText) {
        res.status(400).json({ error: { message: "Missing codeName, articleOrRulingNumber, or exactText." } });
        return;
      }
      const entry = legalCorpusEngine.upsertEntry({
        id: body.id,
        type: body.type || "statute",
        jurisdiction: body.jurisdiction || "Iran",
        codeName: String(body.codeName),
        articleOrRulingNumber: String(body.articleOrRulingNumber),
        title: body.title,
        exactText: String(body.exactText),
        status: body.status || "in_force",
        effectiveDate: body.effectiveDate,
        amendedOrSupersededBy: body.amendedOrSupersededBy,
        officialSource: body.officialSource,
        keywords: Array.isArray(body.keywords) ? body.keywords : undefined,
        verifiedBy: body.verifiedBy,
      });
      res.status(201).json({ entry, stats: legalCorpusEngine.getStats() });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to save legal corpus entry." } });
    }
  });

  app.post("/api/legal-corpus/import", requireAdminKey, (req, res) => {
    try {
      const body = req.body || {};
      const entriesPayload = Array.isArray(body.entries)
        ? body.entries
        : Array.isArray(body.records)
        ? body.records
        : null;
      if (entriesPayload) {
        const result = legalCorpusEngine.importJsonEntries(entriesPayload);
        res.status(201).json({ importedCount: result.importedCount, stats: legalCorpusEngine.getStats() });
        return;
      }
      if (typeof body.rawText === "string" && body.rawText.trim()) {
        const result = legalCorpusEngine.parseAndImportRawText({
          rawText: body.rawText,
          codeName: String(body.codeName || "منبع قانونی ثبت‌شده"),
          defaultType: body.defaultType || "statute",
          jurisdiction: body.jurisdiction || "Iran",
          officialSource: body.officialSource,
          defaultStatus: body.defaultStatus || "in_force",
          verifiedBy: body.verifiedBy || "admin_import",
        });
        res.status(201).json({ importedCount: result.importedCount, entries: result.entries, stats: legalCorpusEngine.getStats() });
        return;
      }
      res.status(400).json({ error: { message: "Provide either rawText or entries array." } });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to import legal corpus entries." } });
    }
  });

  app.delete("/api/legal-corpus/entries/:id", requireAdminKey, (req, res) => {
    const ok = legalCorpusEngine.deleteEntry(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: { message: "Entry not found or immutable core anchor." } });
      return;
    }
    res.json({ ok: true, stats: legalCorpusEngine.getStats() });
  });

  app.post("/api/legal-corpus/verify-citations", (req, res) => {
    try {
      const { text, jurisdiction, personalLibraryTexts } = req.body || {};
      if (typeof text !== "string" || !text.trim()) {
        res.json({
          auditedAt: Date.now(),
          totalCitationsDetected: 0,
          verifiedCount: 0,
          warningCount: 0,
          unverifiedExternalCount: 0,
          items: [],
          corpusStats: legalCorpusEngine.getStats(),
        });
        return;
      }
      const summary = legalCorpusEngine.verifyCitations(
        text,
        typeof jurisdiction === "string" ? jurisdiction : "Iran",
        Array.isArray(personalLibraryTexts) ? personalLibraryTexts : []
      );
      res.json({ ...summary, corpusStats: legalCorpusEngine.getStats() });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Citation verification failed." } });
    }
  });


  app.get("/.well-known/assetlinks.json", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.sendFile(path.join(process.cwd(), "public", ".well-known", "assetlinks.json"));
  });

  const modelCooldowns = new Map<string, number>();
  let googleSearchToolQuotaExceededUntil = 0;

  // In-memory store for chunked large multimodal payloads to bypass reverse proxy single-POST size caps
  const chunkedPayloadStore = new Map<string, { chunks: string[]; total: number; createdAt: number }>();

  const cleanupExpiredChunks = () => {
    const cutoff = Date.now() - 2 * 60 * 1000;
    for (const [id, entry] of chunkedPayloadStore.entries()) {
      if (entry.createdAt < cutoff) {
        chunkedPayloadStore.delete(id);
      }
    }
  };

  app.post("/api/gemini/chunk", (req, res) => {
    try {
      cleanupExpiredChunks();
      const { uploadId, index, total, chunk } = req.body || {};
      if (
        typeof uploadId !== "string" ||
        !uploadId ||
        uploadId.length > 128 ||
        typeof index !== "number" ||
        typeof total !== "number" ||
        total < 1 ||
        total > 300 ||
        index < 0 ||
        index >= total ||
        typeof chunk !== "string"
      ) {
        res.status(400).json({ error: { message: "Invalid upload chunk parameters." } });
        return;
      }

      if (chunkedPayloadStore.size > 50 && !chunkedPayloadStore.has(uploadId)) {
        const oldestKey = chunkedPayloadStore.keys().next().value;
        if (oldestKey) chunkedPayloadStore.delete(oldestKey);
      }

      let entry = chunkedPayloadStore.get(uploadId);
      if (!entry || entry.total !== total) {
        entry = { chunks: new Array(total), total, createdAt: Date.now() };
        chunkedPayloadStore.set(uploadId, entry);
      }
      entry.chunks[index] = chunk;
      entry.createdAt = Date.now();
      const received = entry.chunks.filter((c) => typeof c === "string").length;
      res.status(200).json({ ok: true, received, total });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Failed to store upload chunk." } });
    }
  });

  const handleGeminiProxy = async (req: express.Request, res: express.Response) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const isOwner = await resolveOwnerSession(req);
      if (isOwner) (req as any).isOwner = true;
      const allowServerEnvFallback = !PUBLIC_BYOK_MODE || isOwner;
      const ai = createGeminiClient(userGeminiKey, allowServerEnvFallback);
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload());
        return;
      }
      let effectiveBody = req.body;
      if (effectiveBody?.uploadId && typeof effectiveBody.uploadId === "string") {
        const entry = chunkedPayloadStore.get(effectiveBody.uploadId);
        chunkedPayloadStore.delete(effectiveBody.uploadId);
        if (!entry || entry.chunks.some((c) => typeof c !== "string")) {
          res.status(400).json({ error: { message: "Chunked payload expired or incomplete. Please retry sending." } });
          return;
        }
        try {
          effectiveBody = JSON.parse(entry.chunks.join(""));
        } catch {
          res.status(400).json({ error: { message: "Failed to parse reassembled request payload." } });
          return;
        }
      }

      if (!guardServerKeyUsage(req, res, userGeminiKey, effectiveBody)) return;

      const { model, contents, system_instruction, tools, generation_config } = effectiveBody;
      if (!contents) {
        res.status(400).json({ error: { message: 'Missing "contents" in the request.' } });
        return;
      }

      const resolved = resolveGeminiModelAndThinking(model);
      const now = Date.now();
      const rawCandidates = [resolved.model, DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];
      const uniqueCandidates = Array.from(new Set(rawCandidates));

      const healthyModels = uniqueCandidates.filter((m) => {
        const cooldown = modelCooldowns.get(m);
        return !cooldown || now > cooldown;
      });
      const coolingModels = uniqueCandidates.filter((m) => {
        const cooldown = modelCooldowns.get(m);
        return cooldown && now <= cooldown;
      });
      const modelsToTry = healthyModels.length > 0 ? [...healthyModels, ...coolingModels] : uniqueCandidates;

      const rawTools = Array.isArray(tools) ? tools : [];
      const effectiveTools = now < googleSearchToolQuotaExceededUntil
        ? rawTools.filter((t: any) => !(t && typeof t === 'object' && ('googleSearch' in t || 'google_search' in t)))
        : rawTools;
      let shouldAttachTools = effectiveTools.length > 0;

      const isStream = req.query.stream === "true";
      const systemText = extractTextFromSystemInstruction(system_instruction);
      const normalizedContents = camelCaseKeys(contents);
      const normalizedGenConfig = generation_config ? camelCaseKeys(generation_config) : {};

      const buildConfigForModel = (attemptModel: string, includeTools: boolean) => {
        const isGem4 = attemptModel.startsWith("gemini-4");
        const cfg: any = {};

        if (systemText) {
          cfg.systemInstruction = systemText;
        }
        if (includeTools && effectiveTools.length > 0) {
          cfg.tools = camelCaseKeys(effectiveTools);
        }

        // Apply allowed generation parameters carefully
        if (normalizedGenConfig.responseMimeType) {
          cfg.responseMimeType = normalizedGenConfig.responseMimeType;
        }
        if (normalizedGenConfig.responseSchema) {
          cfg.responseSchema = normalizedGenConfig.responseSchema;
        }
        if (normalizedGenConfig.maxOutputTokens) {
          cfg.maxOutputTokens = normalizedGenConfig.maxOutputTokens;
        }

        if (isGem4) {
          // STRICT GEMINI 4 RULE: Never pass temperature, topP, topK, candidateCount, or thinkingBudget
          cfg.thinkingConfig = {
            thinkingLevel: resolved.thinkingLevel || ThinkingLevel.HIGH,
          };
        } else {
          if (typeof normalizedGenConfig.temperature === "number") {
            cfg.temperature = normalizedGenConfig.temperature;
          }
        }

        return cfg;
      };

      let keepAliveInterval: any = null;
      let lastErrorMessage = "Service temporarily unavailable. Please try again.";
      let lastErrorCode: string | undefined;
      let lastStatus = 503;
      let clientAborted = false;
      let abortAllRetries = false;
      let yieldedAny = false;

      if (isStream) {
        if (!res.headersSent) {
          res.setHeader("Content-Type", "text/event-stream");
          res.setHeader("Cache-Control", "no-cache");
          res.setHeader("Connection", "keep-alive");
          res.setHeader("X-Accel-Buffering", "no");
          res.flushHeaders?.();
        }
        res.write(": connected\n\n");
        (res as any).flush?.();

        keepAliveInterval = setInterval(() => {
          if (!res.writableEnded && !clientAborted) {
            res.write(": keepalive\n\n");
            (res as any).flush?.();
          }
        }, 2000);

        res.on("close", () => {
          if (!res.writableEnded) {
            clientAborted = true;
          }
          if (keepAliveInterval) clearInterval(keepAliveInterval);
        });
      }

      const retryPassModels =
        modelsToTry.length > 0 ? modelsToTry : [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];
      const maxPasses = effectiveBody?.fastHealthCheck === true ? 1 : 2;

      for (let pass = 0; pass < maxPasses; pass++) {
        if (clientAborted || abortAllRetries) break;
        if (pass > 0) {
          // Jittered exponential backoff before second full pass across candidate models
          const backoffMs = 650 + Math.floor(Math.random() * 400);
          await new Promise((r) => setTimeout(r, backoffMs));
        }

        const passCandidates =
          pass === 0
            ? retryPassModels
            : Array.from(new Set([DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL, ...retryPassModels]));

        for (const attemptModel of passCandidates) {
          if (clientAborted || abortAllRetries) break;
          let currentIncludeTools = pass === 0 ? shouldAttachTools : false;

          for (let toolAttempt = 0; toolAttempt < (currentIncludeTools ? 2 : 1); toolAttempt++) {
            if (clientAborted || abortAllRetries) break;
            const config = buildConfigForModel(attemptModel, currentIncludeTools);
            console.info(`[Gemini SDK] Attempting model: ${attemptModel} (pass: ${pass + 1}, stream: ${isStream}, tools: ${currentIncludeTools})`);

            try {
              if (isStream) {
                const streamResult = await ai.models.generateContentStream({
                  model: attemptModel,
                  contents: normalizedContents,
                  config,
                });

                let latestGroundingMetadata: any = null;
                for await (const chunk of streamResult) {
                  if (clientAborted) break;
                  const chunkMeta = (chunk as any)?.candidates?.[0]?.groundingMetadata;
                  if (chunkMeta && (Array.isArray(chunkMeta.groundingChunks) || Array.isArray(chunkMeta.webSearchQueries))) {
                    latestGroundingMetadata = chunkMeta;
                  }
                  const chunkText = chunk?.text;
                  if (typeof chunkText === "string" && chunkText.length > 0) {
                    yieldedAny = true;
                    const ssePayload: any = {
                      candidates: [
                        {
                          content: {
                            parts: [{ text: chunkText }],
                          },
                        },
                      ],
                    };
                    if (chunkMeta) {
                      ssePayload.candidates[0].groundingMetadata = chunkMeta;
                    }
                    res.write(`data: ${JSON.stringify(ssePayload)}\n\n`);
                    (res as any).flush?.();
                  }
                }

                modelCooldowns.delete(attemptModel);

                if (!yieldedAny && !clientAborted) {
                  console.info(`[Gemini SDK] Empty stream from ${attemptModel}, trying next candidate.`);
                  break;
                }

                if (latestGroundingMetadata && !clientAborted && !res.writableEnded) {
                  res.write(`data: ${JSON.stringify({ candidates: [{ groundingMetadata: latestGroundingMetadata }] })}\n\n`);
                  (res as any).flush?.();
                }

                if (keepAliveInterval) clearInterval(keepAliveInterval);
                if (!res.writableEnded) {
                  res.write("data: [DONE]\n\n");
                  res.end();
                }
                return;
              } else {
                const response = await ai.models.generateContent({
                  model: attemptModel,
                  contents: normalizedContents,
                  config,
                });

                modelCooldowns.delete(attemptModel);
                const responseText = response?.text ?? "";
                const responseGrounding = (response as any)?.candidates?.[0]?.groundingMetadata;
                res.status(200).json({
                  candidates: response?.candidates || [
                    {
                      content: {
                        parts: [{ text: responseText }],
                      },
                      ...(responseGrounding ? { groundingMetadata: responseGrounding } : {}),
                    },
                  ],
                  text: responseText,
                  ...(responseGrounding ? { groundingMetadata: responseGrounding } : {}),
                });
                return;
              }
            } catch (err: any) {
              const classified = classifyGeminiUpstreamError(err);
              const errMsg = classified.message;
              const status = classified.status;

              if (classified.isAuthOrPermission) {
                lastErrorCode = classified.code;
                lastStatus = classified.status;
                lastErrorMessage = classified.message;
                abortAllRetries = true;
                break;
              }

              lastErrorCode = classified.code;
              lastErrorMessage = errMsg;
              lastStatus = status;

              const isTransientUpstream =
                status === 503 ||
                status === 429 ||
                status === 500 ||
                status === 502 ||
                status === 504 ||
                errMsg.includes("high demand") ||
                errMsg.includes("UNAVAILABLE") ||
                errMsg.includes("temporarily");

              console.info(`[Gemini SDK] Model ${attemptModel} pass ${pass + 1} returned (${status}); recovering via backoff/fallback...`);

              // Only terminate immediately if we have already streamed text chunks to the client or client disconnected
              if (clientAborted || (isStream && yieldedAny)) {
                if (keepAliveInterval) clearInterval(keepAliveInterval);
                if (isStream && !res.writableEnded) {
                  res.write(`data: ${JSON.stringify({ error: { message: errMsg } })}\n\n`);
                  res.end();
                }
                return;
              }

              if ((status === 429 || status === 503 || status === 400) && currentIncludeTools) {
                if (status === 429 || errMsg.toLowerCase().includes("quota")) {
                  googleSearchToolQuotaExceededUntil = Date.now() + 90 * 1000;
                }
                shouldAttachTools = false;
                currentIncludeTools = false;
                await new Promise((r) => setTimeout(r, 200));
                continue;
              }

              if (isTransientUpstream) {
                modelCooldowns.set(attemptModel, Date.now() + 4 * 1000);
                const jitterMs = 250 + Math.floor(Math.random() * 250);
                await new Promise((r) => setTimeout(r, jitterMs));
                break;
              }

              if (status === 404 || status === 400) {
                break;
              }
              break;
            }
          }
        }
      }

      if (keepAliveInterval) clearInterval(keepAliveInterval);
      if (abortAllRetries) {
        console.info(`[Gemini SDK] Rejected client API key (${lastErrorCode || lastStatus}).`);
      } else {
        console.warn(`[Gemini SDK] Exhausted all fallback attempts (${lastStatus}): ${lastErrorMessage.substring(0, 180)}`);
      }

      if (isStream) {
        if (!res.headersSent) {
          res.setHeader("Content-Type", "text/event-stream");
          res.setHeader("Cache-Control", "no-cache");
          res.setHeader("Connection", "keep-alive");
        }
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ error: { code: lastErrorCode, message: lastErrorMessage } })}\n\n`);
          res.end();
        }
      } else {
        res.status(lastStatus || 500).json({ error: { code: lastErrorCode, message: lastErrorMessage } });
      }
    } catch (err: any) {
      console.error("Gemini Proxy Global Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: { message: err?.message || "Internal server error" } });
      } else if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ error: { message: err?.message || "Internal server error" } })}\n\n`);
        res.end();
      }
    }
  };

  // Dedicated Audio Transcription Endpoint via gemini-3.5-transcribe
  app.post("/api/transcribe", attachSessionIfPresent, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const isOwner = await resolveOwnerSession(req);
      if (isOwner) (req as any).isOwner = true;
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwner);
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("پیاده‌سازی صوت"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;
      const { audioBase64, mimeType, prompt, lang } = req.body || {};
      if (!audioBase64) {
        res.status(400).json({ error: { message: "Missing audioBase64" } });
        return;
      }

      const defaultPrompt =
        lang === "en"
          ? "Transcribe this legal audio accurately verbatim, including timestamps [MM:SS] and speaker changes if present."
          : "این فایل صوتی حقوقی را با دقت کامل کلمه‌به‌کلمه به فارسی یا زبان اصلی پیاده‌سازی (ترانسکرایب) کن و در صورت وجود چند گوینده، تغییر گوینده و زمان را مشخص نما.";

      const response = await ai.models.generateContent({
        model: TRANSCRIBE_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: mimeType || "audio/webm", data: audioBase64 } },
              { text: prompt || defaultPrompt },
            ],
          },
        ],
      });

      res.json({ text: response?.text || "" });
    } catch (err: any) {
      const classified = classifyGeminiUpstreamError(err);
      if (classified.isAuthOrPermission) {
        res.status(classified.status).json({ error: { code: classified.code, message: classified.message } });
        return;
      }
      console.error("[Transcribe Error]", err?.message || err);
      res.status(500).json({ error: { message: err?.message || "Transcription failed" } });
    }
  });

  // Dedicated Neural Speech Synthesis Endpoint via gemini-3.8-flash-lite-tts (returns valid WAV audio)
  app.post("/api/tts", attachSessionIfPresent, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const isOwner = await resolveOwnerSession(req);
      if (isOwner) (req as any).isOwner = true;
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwner);
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("تبدیل متن به گفتار"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;
      const { text, voiceName } = req.body || {};
      if (!text || typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: { message: "Missing text for speech synthesis" } });
        return;
      }

      const trimmedText = text.trim().slice(0, 3500);
      const response = await ai.models.generateContent({
        model: TTS_MODEL,
        contents: trimmedText,
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceName || "Kore",
              },
            },
          },
        },
      });

      const inlineData = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inlineData?.data) {
        res.status(502).json({ error: { message: "No audio returned from TTS model" } });
        return;
      }

      res.json({
        audioBase64: inlineData.data,
        mimeType: inlineData.mimeType || "audio/wav",
      });
    } catch (err: any) {
      const classified = classifyGeminiUpstreamError(err);
      if (classified.isAuthOrPermission) {
        res.status(classified.status).json({ error: { code: classified.code, message: classified.message } });
        return;
      }
      console.error("[TTS Error]", err?.message || err);
      res.status(500).json({ error: { message: err?.message || "Speech synthesis failed" } });
    }
  });

  app.post("/api/gemini", attachSessionIfPresent, handleGeminiProxy);
  app.post("/gemini-proxy.php", attachSessionIfPresent, handleGeminiProxy);

  // ---------------------------------------------------------------------------
  // HARVEY-GRADE ENTERPRISE LEGAL WORKBENCH API ROUTES (Gemini 4 Hydrogen Only)
  // ---------------------------------------------------------------------------
  const normalizeForSubstrCheck = (s: string): string =>
    (s || "")
      .replace(/[\u200c\u200f\r\n\t]+/g, " ")
      .replace(/[«»""''`.,;:!?()\[\]{}]/g, " ")
      .replace(/ي/g, "ی")
      .replace(/ك/g, "ک")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  const buildFourVarDirective = (params: {
    uiLang?: string;
    responseLanguage?: string;
    inputDocLanguage?: string;
    jurisdiction?: string;
  }) => {
    const respLang = params.responseLanguage || params.uiLang || "fa";
    const docLang = params.inputDocLanguage || "auto";
    const profile = resolveJurisdictionProfile(params.jurisdiction || "Iran");
    const isIran = isIranJurisdiction(params.jurisdiction || "Iran");
    return [
      "### FOUR-VARIABLE INDEPENDENCE & ZERO-HALLUCINATION PROTOCOL ###",
      `- Governing Legal Jurisdiction: ${profile.nameEn} (${profile.nameFa}) [${profile.legalFamilyEn}]. Analyze STRICTLY under ${profile.nameEn} unless comparing explicitly requested comparative rules.`,
      !isIran
        ? `- MANDATORY FOREIGN JURISDICTION SOURCES: Ground statutory and precedential analysis exclusively in ${profile.primarySourcesEn}; cite ${profile.apexCourtsEn}; follow ${profile.citationStyleHint}. STRICTLY FORBIDDEN to apply or cite Iranian statutes, Iranian Vahdat-e-Ruyeh rulings, or Shia Feqh.`
        : `- Domestic Legal Sources: Ground statutory and precedential analysis in ${profile.primarySourcesFa} and ${profile.apexCourtsFa}.`,
      `- Mandatory Output Response Language: ${respLang}. Write ALL prose, legal rationale, answers, and headings exclusively in ${respLang}, independent of UI/source document language.`,
      "- Input Document Language Hint: " + `${docLang}. Keep verbatim source quotes in their original exact script/language so lawyers can pinpoint them in the document.`,
      `- Zero Hallucination Mandate: Never fabricate statute numbers, rulings, pages, or quotes. If information is absent in the supplied text, state explicitly that it is absent.`,
      `- Permanent Doctoral Rigor & Elite Audience Standard: Deliver exhaustive, precise, multi-paragraph legal analysis convincing to university law professors, sitting judges, and high-ranking attorneys-at-law. Never emit abbreviated or superficial legal commentary.`,
      `- Formal Judicial Syllogism, Norm Hierarchy & Evidentiary Rigor: Ground every substantive finding in validated statutory Major Premise, proven factual Minor Premise, explicit norm-hierarchy conflict resolution (Lex Superior / Lex Specialis / Lex Posterior), and burden-of-proof allocation.`,
      `- Mandatory Three-Axis Independent Legal Inference Rule: In every substantive prose field (such as reasoning, legalRationale, legalImpactAnalysis, executiveSummary, or markdown report sections), immediately after presenting the documented textual/statutory basis, include the dedicated KheradYar independent legal inference heading/block analyzing (1) concealed statutory gaps or normative tensions, (2) dialectical counter-hypothesis and appellate vulnerability, and (3) forward-looking tactical horizon for professors, judges, attorneys, and students.`,
      getIndependentLegalInferenceDirective(respLang, params.uiLang === "en" ? "en" : "fa"),
    ].join("\n");
  };

  // 1. Review Table Matrix Cell Extraction (Structured JSON + Verbatim Pinpoint Quote)
  app.post("/api/harvey/review-cell", requirePaidSubscriptionOrOwner, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwnerRequest(req));
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("اجرای استخراج ساختاریافته"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;

      const {
        docName,
        chunks,
        columnTitle,
        question,
        outputType,
        jurisdiction,
        responseLanguage,
        inputDocLanguage,
        uiLang,
        fastBatch,
      } = req.body || {};

      if (!docName || !Array.isArray(chunks) || !question) {
        res.status(400).json({ error: { message: "Missing docName, chunks, or question." } });
        return;
      }

      const formattedContext = chunks
        .slice(0, 60)
        .map((c: any) => `[Page ${c.pageNumber ?? 1}, Para ${c.paragraphIndex ?? 1}]\n${String(c.text || "")}`)
        .join("\n\n---\n\n")
        .slice(0, 120000);

      const corpusAnchors = legalCorpusEngine
        .queryForPrompt(`${columnTitle || ""} ${question}`, String(jurisdiction || "Iran"), 4)
        .map((e) => `- ${e.title} (${e.status}): ${e.exactText}`)
        .join("\n");

      const systemInstruction = [
        "You are an elite vertical Legal AI Extraction Analyst for KheradYar Enterprise Workbench (doctoral legal rigor).",
        buildFourVarDirective({ uiLang, responseLanguage, inputDocLanguage, jurisdiction }),
        corpusAnchors ? `\nVerified Jurisdictional Anchors:\n${corpusAnchors}` : "",
        "\nExtract the requested legal data point ONLY from the supplied document excerpts.",
        "Return strict JSON matching the schema. Keep `clauseQuote` an EXACT verbatim substring copied directly from the supplied document (never paraphrase inside `clauseQuote`). Specify the exact `[Page X, Para Y]` marker in `pageOrSectionRef`.",
      ]
        .filter(Boolean)
        .join("\n");

      const userPrompt = [
        `Document Title: ${docName}`,
        `Review Column: ${columnTitle || question}`,
        `Expected Output Type: ${outputType || "text"}`,
        `Legal Extraction Question: ${question}`,
        "\n--- DOCUMENT EXCERPTS ---\n",
        formattedContext,
      ].join("\n");

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          value: { type: Type.STRING },
          riskLevel: { type: Type.STRING, enum: ["low", "medium", "high", "critical", "neutral"] },
          clauseQuote: { type: Type.STRING },
          pageOrSectionRef: { type: Type.STRING },
          reasoning: { type: Type.STRING },
        },
        required: ["value", "riskLevel", "clauseQuote", "pageOrSectionRef", "reasoning"],
      };

      const targetModel = fastBatch ? FAST_FALLBACK_MODEL : DEFAULT_FLAGSHIP_MODEL;
      const modelsToTry = targetModel === FAST_FALLBACK_MODEL
        ? [FAST_FALLBACK_MODEL, DEFAULT_FLAGSHIP_MODEL]
        : [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];

      let parsed: any = null;
      let modelUsed = modelsToTry[0];
      let lastErr: any = null;

      for (const m of modelsToTry) {
        try {
          const isGem4 = m.startsWith("gemini-4");
          const cfg: any = {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
          };
          if (isGem4) {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
          } else {
            cfg.temperature = 0.1;
          }
          const resp = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            config: cfg,
          });
          modelUsed = m;
          parsed = JSON.parse(resp?.text || "{}");
          break;
        } catch (err: any) {
          lastErr = err;
        }
      }

      if (!parsed) {
        res.status(502).json({ error: { message: lastErr?.message || "Structured extraction failed." } });
        return;
      }

      const normFull = normalizeForSubstrCheck(formattedContext);
      const normQuote = normalizeForSubstrCheck(String(parsed.clauseQuote || ""));
      const quoteVerifiedInDoc = normQuote.length >= 12 && normFull.includes(normQuote.slice(0, 60));

      res.json({
        value: String(parsed.value || ""),
        riskLevel: parsed.riskLevel || "neutral",
        clauseQuote: String(parsed.clauseQuote || ""),
        pageOrSectionRef: String(parsed.pageOrSectionRef || "Page 1"),
        reasoning: String(parsed.reasoning || ""),
        quoteVerifiedInDoc,
        modelUsed,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Review table cell extraction error." } });
    }
  });

  // 1-bis. Batched Review Table Row Extraction (ALL columns for a single document in ONE Gemini call)
  app.post("/api/harvey/review-doc-row", requirePaidSubscriptionOrOwner, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwnerRequest(req));
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("همگام‌سازی یکپارچه سند در جدول مرور"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;

      const {
        docId,
        docName,
        documentCategory,
        chunks,
        columns,
        jurisdiction,
        responseLanguage,
        inputDocLanguage,
        uiLang,
        fastBatch,
      } = req.body || {};

      if (!docId || !docName || !Array.isArray(chunks) || !Array.isArray(columns) || columns.length === 0) {
        res.status(400).json({ error: { message: "Missing docId, docName, chunks, or columns array." } });
        return;
      }

      const formattedContext = chunks
        .slice(0, 75)
        .map((c: any) => `[Page ${c.pageNumber ?? 1}, Para ${c.paragraphIndex ?? 1}]\n${String(c.text || "")}`)
        .join("\n\n---\n\n")
        .slice(0, 125000);

      const columnsPrompt = columns
        .map(
          (col: any, idx: number) =>
            `${idx + 1}. columnId="${String(col.id)}" | Title="${String(col.title)}" | Type="${String(col.outputType || "text")}"\n   Extraction Question: ${String(col.question || col.title)}`
        )
        .join("\n");

      const corpusAnchors = legalCorpusEngine
        .queryForPrompt(`${docName} ${columns.map((c: any) => c.title).join(" ")}`, String(jurisdiction || "Iran"), 4)
        .map((e) => `- ${e.title} (${e.status}): ${e.exactText}`)
        .join("\n");

      const systemInstruction = [
        "You are an elite vertical Legal AI Extraction Analyst for KheradYar Enterprise Workbench (doctoral legal rigor).",
        buildFourVarDirective({ uiLang, responseLanguage, inputDocLanguage, jurisdiction }),
        corpusAnchors ? `\nVerified Jurisdictional Anchors:\n${corpusAnchors}` : "",
        `\nDocument Category: ${documentCategory || "General Matter Document"}.`,
        "\nMANDATE:",
        "1. Answer ALL requested Review Columns for this single document in one structured JSON response.",
        "2. Output ONE item in `cells` for EVERY `columnId` requested below, preserving exact `columnId`.",
        "3. Copy an EXACT verbatim substring from the supplied document into `clauseQuote` (never paraphrase inside `clauseQuote`). If absent in document, write 'NOT FOUND IN DOCUMENT' in `value` and keep `clauseQuote` empty.",
        "4. Pin exact `[Page X, Para Y]` in `pageOrSectionRef`, assign riskLevel (`low` | `medium` | `high` | `critical` | `neutral`), and provide thorough, authoritative legal `reasoning` suitable for sitting judges and senior partners.",
      ]
        .filter(Boolean)
        .join("\n");

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          cells: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                columnId: { type: Type.STRING },
                value: { type: Type.STRING },
                riskLevel: { type: Type.STRING, enum: ["low", "medium", "high", "critical", "neutral"] },
                clauseQuote: { type: Type.STRING },
                pageOrSectionRef: { type: Type.STRING },
                reasoning: { type: Type.STRING },
              },
              required: ["columnId", "value", "riskLevel", "clauseQuote", "pageOrSectionRef", "reasoning"],
            },
          },
        },
        required: ["cells"],
      };

      const userPrompt = [
        `Document Title: ${docName}`,
        `Document Category: ${documentCategory || "unspecified"}`,
        `\n--- REQUESTED REVIEW COLUMNS (${columns.length}) ---\n${columnsPrompt}`,
        "\n--- DOCUMENT EXCERPTS ---\n",
        formattedContext,
      ].join("\n");

      const targetModel = fastBatch ? FAST_FALLBACK_MODEL : DEFAULT_FLAGSHIP_MODEL;
      const modelsToTry =
        targetModel === FAST_FALLBACK_MODEL
          ? [FAST_FALLBACK_MODEL, DEFAULT_FLAGSHIP_MODEL]
          : [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];

      let parsed: any = null;
      let modelUsed = modelsToTry[0];
      let lastErr: any = null;

      for (const m of modelsToTry) {
        try {
          const isGem4 = m.startsWith("gemini-4");
          const cfg: any = {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
          };
          if (isGem4) {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
          } else {
            cfg.temperature = 0.1;
          }
          const resp = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            config: cfg,
          });
          modelUsed = m;
          parsed = JSON.parse(resp?.text || "{}");
          if (Array.isArray(parsed?.cells) && parsed.cells.length > 0) break;
        } catch (err: any) {
          lastErr = err;
        }
      }

      if (!parsed || !Array.isArray(parsed.cells)) {
        res.status(502).json({ error: { message: lastErr?.message || "Batched document row extraction failed." } });
        return;
      }

      const normFull = normalizeForSubstrCheck(formattedContext);
      const verifiedCells = parsed.cells.map((item: any) => {
        const quote = String(item?.clauseQuote || "");
        const normQuote = normalizeForSubstrCheck(quote);
        const quoteVerifiedInDoc = normQuote.length >= 10 && normFull.includes(normQuote.slice(0, 60));
        return {
          columnId: String(item?.columnId || ""),
          value: String(item?.value || ""),
          riskLevel: item?.riskLevel || "neutral",
          clauseQuote: quote,
          pageOrSectionRef: String(item?.pageOrSectionRef || "Page 1"),
          reasoning: String(item?.reasoning || ""),
          quoteVerifiedInDoc,
          modelUsed,
        };
      });

      res.json({
        docId: String(docId),
        docName: String(docName),
        cells: verifiedCells,
        modelUsed,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Batched row extraction error." } });
    }
  });

  // 1-ter. Fast AI Metadata Enrichment for Vault Documents (gemini-3.1-flash-lite)
  app.post("/api/harvey/classify-doc", requirePaidSubscriptionOrOwner, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwnerRequest(req));
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("طبقه‌بندی هوشمند فراداده سند"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;

      const { docName, textSample, jurisdiction, responseLanguage } = req.body || {};
      if (!docName) {
        res.status(400).json({ error: { message: "Missing docName." } });
        return;
      }

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          documentCategory: {
            type: Type.STRING,
            enum: ["law_book", "article", "pleading", "ruling", "contract", "corporate_charter", "notice", "financial", "evidence", "correspondence", "statute", "other"],
          },
          extractedParties: { type: Type.ARRAY, items: { type: Type.STRING } },
          extractedDates: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
          chapterAxes: { type: Type.ARRAY, items: { type: Type.STRING } },
          citedAuthorities: { type: Type.ARRAY, items: { type: Type.STRING } },
          shortSummary: { type: Type.STRING },
        },
        required: ["documentCategory", "extractedParties", "extractedDates", "keyTopics", "chapterAxes", "shortSummary"],
      };

      const rawText = String(textSample || "");
      const distributedSample =
        rawText.length <= 24000
          ? rawText
          : `${rawText.slice(0, 10000)}\n\n[...MIDDLE...]\n\n${rawText.slice(Math.floor(rawText.length / 2) - 3500, Math.floor(rawText.length / 2) + 3500)}\n\n[...END...]\n\n${rawText.slice(-7000)}`;

      const resp = await ai.models.generateContent({
        model: FAST_FALLBACK_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Inspect the content carefully under jurisdiction=${jurisdiction || "Iran"} and classify into exact documentCategory (choose "law_book" for legal/fiqh books or treatises, "article" for scholarly papers, "statute" for codes/acts/regulations, "ruling" for court precedent/judgments, or appropriate litigation/contract category). Record core subject axes (6-8 keyTopics), structural headings (chapterAxes), key cited statutes/rulings (citedAuthorities), and shortSummary in responseLanguage=${responseLanguage || "fa"}.\nFilename: ${docName}\nContent Excerpts:\n${distributedSample}`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.1,
        },
      });

      const parsed = JSON.parse(resp?.text || "{}");
      res.json({
        documentCategory: parsed.documentCategory || "other",
        extractedParties: Array.isArray(parsed.extractedParties) ? parsed.extractedParties.slice(0, 6) : [],
        extractedDates: Array.isArray(parsed.extractedDates) ? parsed.extractedDates.slice(0, 6) : [],
        keyTopics: Array.isArray(parsed.keyTopics) ? parsed.keyTopics.slice(0, 10) : [],
        chapterAxes: Array.isArray(parsed.chapterAxes) ? parsed.chapterAxes.slice(0, 10) : [],
        citedAuthorities: Array.isArray(parsed.citedAuthorities) ? parsed.citedAuthorities.slice(0, 8) : [],
        shortSummary: String(parsed.shortSummary || ""),
        modelUsed: FAST_FALLBACK_MODEL,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Document classification failed." } });
    }
  });

  // 2. Contract Redlining against Playbook + Matter Memory (Clause-by-Clause Diff & Rationale)
  app.post("/api/harvey/redline-contract", requirePaidSubscriptionOrOwner, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwnerRequest(req));
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("ممیزی و ویرایش خط‌به‌خط قرارداد"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;

      const {
        documentName,
        contractText,
        playbookName,
        rules,
        partySide,
        matterMemory,
        jurisdiction,
        responseLanguage,
        inputDocLanguage,
        uiLang,
      } = req.body || {};

      if (!contractText || !Array.isArray(rules) || rules.length === 0) {
        res.status(400).json({ error: { message: "Contract text and Playbook rules are required." } });
        return;
      }

      const sideLabel =
        partySide === "first_party"
          ? "First Party / Client"
          : partySide === "counterparty"
          ? "Counterparty"
          : "Neutral / Balanced Arbitrator";

      const rulesFormatted = rules
        .map(
          (r: any, idx: number) =>
            `${idx + 1}. [${r.severity || "high"}] ${r.clauseCategory}\n   - Standard Position: ${r.standardPosition}\n   - Non-Negotiable Red Line: ${r.redLine}\n   - Fallback Position: ${r.fallbackPosition}${r.preferredLanguage ? `\n   - Preferred Model Clause: ${r.preferredLanguage}` : ""}`
        )
        .join("\n\n");

      const memoryBlock = matterMemory
        ? [
            "### PERSISTENT MATTER & FIRM MEMORY ###",
            `Firm / Counsel: ${matterMemory.firmOrLawyerName || "KheradYar Counsel"}`,
            `Drafting Tone: ${matterMemory.draftingTone || "Formal Doctoral Judicial"}`,
            `Citation Convention: ${matterMemory.citationConvention || "Exact Statutory Articles"}`,
            matterMemory.standingInstructions ? `Standing Instructions: ${matterMemory.standingInstructions}` : "",
            matterMemory.bannedPhrases ? `Forbidden / Avoided Phrases: ${matterMemory.bannedPhrases}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "";

      const corpusAnchors = legalCorpusEngine
        .queryForPrompt(`${playbookName || ""} ${contractText.slice(0, 1200)}`, String(jurisdiction || "Iran"), 6)
        .map((e) => `- ${e.title} (${e.status}): ${e.exactText}`)
        .join("\n");

      const systemInstruction = [
        "You are a Senior Partner Contract Negotiation & Playbook Redlining Counsel for KheradYar Enterprise.",
        buildFourVarDirective({ uiLang, responseLanguage, inputDocLanguage, jurisdiction }),
        memoryBlock,
        corpusAnchors ? `\nVerified Statutory Anchors:\n${corpusAnchors}` : "",
        `\nParty Side Represented: ${sideLabel}.`,
        "\nMANDATE:",
        "1. Audit the contract clause-by-clause against EVERY rule in the active Playbook.",
        "2. For each relevant clause, copy the EXACT verbatim original clause text into `originalText` (so redline diff renders accurately).",
        "3. Draft a legally airtight, enforceable replacement clause in `proposedText` (in the same drafting language as the contract clause, tailored to protect the represented side under the governing jurisdiction), AND provide a practical compromise in `fallbackText`.",
        "4. Classify status as `red_line_violation` (breaches Playbook Red Line), `negotiate` (deviates from Standard Position), or `acceptable` (compliant).",
        "5. MANDATORY DOCTORAL NON-BREVITY & LEGAL INFERENCE: Deliver thorough multi-paragraph prose mapping exact statutory provisions and doctrinal/judicial risk exposure in `legalRationale` (never superficial one-liners), and conclude `legalRationale` and `executiveSummary` with an independent reasoned juristic inference analyzing broader systemic litigation, enforcement, and commercial ramifications.",
        getIndependentLegalInferenceDirective(responseLanguage || (uiLang === "en" ? "en" : "fa"), uiLang === "en" ? "en" : "fa"),
      ]
        .filter(Boolean)
        .join("\n\n");

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          executiveSummary: { type: Type.STRING },
          clauses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                clauseId: { type: Type.STRING },
                clauseTitle: { type: Type.STRING },
                status: { type: Type.STRING, enum: ["acceptable", "negotiate", "red_line_violation"] },
                originalText: { type: Type.STRING },
                proposedText: { type: Type.STRING },
                fallbackText: { type: Type.STRING },
                matchedRuleTitle: { type: Type.STRING },
                legalRationale: { type: Type.STRING },
                pageOrParagraphRef: { type: Type.STRING },
              },
              required: [
                "clauseId",
                "clauseTitle",
                "status",
                "originalText",
                "proposedText",
                "legalRationale",
                "pageOrParagraphRef",
              ],
            },
          },
        },
        required: ["executiveSummary", "clauses"],
      };

      const userPrompt = [
        `Document Name: ${documentName || "Uploaded Contract"}`,
        `Playbook Name: ${playbookName || "Firm Playbook"}`,
        "\n--- ACTIVE PLAYBOOK RULES ---\n",
        rulesFormatted,
        "\n--- CONTRACT TEXT ---\n",
        String(contractText).slice(0, 120000),
      ]
        .filter(Boolean)
        .join("\n");

      const modelsToTry = [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];
      let parsed: any = null;
      let modelUsed = modelsToTry[0];
      let lastErr: any = null;

      for (const m of modelsToTry) {
        try {
          const isGem4 = m.startsWith("gemini-4");
          const cfg: any = {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
          };
          if (isGem4) {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
          } else {
            cfg.temperature = 0.15;
          }
          const resp = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            config: cfg,
          });
          modelUsed = m;
          parsed = JSON.parse(resp?.text || "{}");
          break;
        } catch (err: any) {
          lastErr = err;
        }
      }

      if (!parsed) {
        res.status(502).json({ error: { message: lastErr?.message || "Contract redlining failed." } });
        return;
      }

      const clauses = Array.isArray(parsed.clauses)
        ? parsed.clauses.map((c: any, idx: number) => ({
            clauseId: String(c.clauseId || `clause-${idx + 1}`),
            clauseTitle: String(c.clauseTitle || `Clause ${idx + 1}`),
            status: c.status || "negotiate",
            originalText: String(c.originalText || ""),
            proposedText: String(c.proposedText || ""),
            fallbackText: c.fallbackText ? String(c.fallbackText) : undefined,
            matchedRuleTitle: c.matchedRuleTitle ? String(c.matchedRuleTitle) : undefined,
            legalRationale: String(c.legalRationale || ""),
            pageOrParagraphRef: String(c.pageOrParagraphRef || "Section 1"),
            decision: "pending",
          }))
        : [];

      res.json({
        executiveSummary: String(parsed.executiveSummary || ""),
        clauses,
        modelUsed,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Playbook redlining failed." } });
    }
  });

  // 3. No-Code Agentic Workflow Step Execution (Doctoral Rigor + Gemini 4 Hydrogen HIGH/XHIGH + Corpus Grounding)
  app.post("/api/harvey/workflow-step", requirePaidSubscriptionOrOwner, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwnerRequest(req));
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("اجرای جریان کار خودکار"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;

      const {
        stepTitle,
        stepKind,
        promptTemplate,
        thinkingLevel,
        vaultContextText,
        previousOutputsText,
        matterMemory,
        jurisdiction,
        responseLanguage,
        inputDocLanguage,
        uiLang,
        useLiveSearch,
      } = req.body || {};

      if (!promptTemplate) {
        res.status(400).json({ error: { message: "Missing workflow step promptTemplate." } });
        return;
      }

      const corpusAnchors = legalCorpusEngine
        .queryForPrompt(`${stepTitle || ""} ${promptTemplate}`, String(jurisdiction || "Iran"), 6)
        .map((e) => `- ${e.title} (${e.status}): ${e.exactText}`)
        .join("\n");

      const memoryBlock = matterMemory
        ? `\nMatter Memory (${matterMemory.firmOrLawyerName || "Counsel"}): Tone=${matterMemory.draftingTone || "Doctoral"}; Standing=${matterMemory.standingInstructions || ""}`
        : "";

      const isMemoOrAudit = stepKind === "doctoral_memo" || stepKind === "citation_audit";
      const systemInstruction = [
        "You are KheradYar Enterprise Autonomous Workflow Engine operating at Doctoral Legal Standard for university law professors, sitting judges, and high-ranking attorneys-at-law.",
        buildFourVarDirective({ uiLang, responseLanguage, inputDocLanguage, jurisdiction }),
        memoryBlock,
        corpusAnchors ? `\nVerified Statutory & Ruling Anchors:\n${corpusAnchors}` : "",
        isMemoOrAudit
          ? "\nMANDATORY DOCTORAL RIGOR: Deliver thorough multi-paragraph prose, exact statutory article mapping, doctrinal & judicial critique, sequential bracket citations [۱], [۲], and a final '### 📚 پاورقی‌ها و استنادات علمی' (or '### 📚 Scholarly Citations & Footnotes') 4-line Golden Pattern section. Abbreviated summaries are strictly prohibited."
          : "\nMANDATORY NON-BREVITY STANDARD: Even in extraction or contradiction analysis, deliver exhaustive, deeply reasoned, evidence-pinned legal analysis referencing exact categorized document handles, dates, and `[Page X, Para Y]` markers—never telegraphic or superficial snippets.",
        getIndependentLegalInferenceDirective(responseLanguage || (uiLang === "en" ? "en" : "fa"), uiLang === "en" ? "en" : "fa"),
      ]
        .filter(Boolean)
        .join("\n");

      const userPrompt = [
        `Workflow Step: ${stepTitle || stepKind}`,
        `Instructions:\n${promptTemplate}`,
        previousOutputsText ? `\n--- PRIOR WORKFLOW STEP OUTPUTS ---\n${String(previousOutputsText).slice(0, 60000)}` : "",
        vaultContextText ? `\n--- MATTER VAULT DOCUMENTS ---\n${String(vaultContextText).slice(0, 100000)}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const requestedThinking =
        thinkingLevel === "xhigh"
          ? ThinkingLevel.XHIGH
          : thinkingLevel === "fast"
          ? undefined
          : ThinkingLevel.HIGH;

      const modelsToTry =
        thinkingLevel === "fast"
          ? [FAST_FALLBACK_MODEL, DEFAULT_FLAGSHIP_MODEL]
          : [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];

      let outputText = "";
      let modelUsed = modelsToTry[0];
      let lastErr: any = null;
      let groundingSources: { title: string; uri: string }[] = [];
      let webSearchQueries: string[] = [];

      for (const m of modelsToTry) {
        try {
          const isGem4 = m.startsWith("gemini-4");
          const cfg: any = { systemInstruction };
          if (useLiveSearch !== false) {
            cfg.tools = [{ googleSearch: {} }];
          }
          if (isGem4) {
            cfg.thinkingConfig = {
              thinkingLevel: requestedThinking || ThinkingLevel.HIGH,
            };
          } else {
            cfg.temperature = 0.2;
          }
          const resp = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            config: cfg,
          });
          modelUsed = m;
          outputText = resp?.text || "";
          const gMeta = (resp as any)?.candidates?.[0]?.groundingMetadata;
          if (gMeta) {
            if (Array.isArray(gMeta.groundingChunks)) {
              const seenUri = new Set<string>();
              groundingSources = gMeta.groundingChunks
                .map((c: any) => ({
                  title: String(c?.web?.title || c?.web?.uri || "").trim(),
                  uri: String(c?.web?.uri || "").trim(),
                }))
                .filter((s: any) => s.uri && !seenUri.has(s.uri) && seenUri.add(s.uri));
            }
            if (Array.isArray(gMeta.webSearchQueries)) {
              webSearchQueries = gMeta.webSearchQueries.map((q: any) => String(q)).filter(Boolean);
            }
          }
          if (outputText.trim()) break;
        } catch (err: any) {
          lastErr = err;
        }
      }

      if (!outputText.trim()) {
        res.status(502).json({ error: { message: lastErr?.message || "Workflow step returned empty output." } });
        return;
      }

      const citationSummary = legalCorpusEngine.verifyCitations(
        outputText,
        String(jurisdiction || "Iran"),
        []
      );

      res.json({
        outputText,
        modelUsed,
        citationSummary,
        ...(groundingSources.length > 0 ? { groundingSources } : {}),
        ...(webSearchQueries.length > 0 ? { webSearchQueries } : {}),
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Workflow execution failed." } });
    }
  });

  // 4. Enterprise Grounding & Shepard-Style Citation + Verbatim Quote Bench Verification
  app.post("/api/harvey/grounding-verify", requirePaidSubscriptionOrOwner, (req, res) => {
    try {
      const { textToAudit, jurisdiction, vaultDocs, reviewCells } = req.body || {};
      const docsArray = Array.isArray(vaultDocs) ? vaultDocs : [];
      const docTextsForCorpus = docsArray.map((d: any) => ({
        name: String(d.name || "Doc"),
        textContent: String(d.textContent || ""),
      }));

      const combinedText = [
        typeof textToAudit === "string" ? textToAudit : "",
        ...(Array.isArray(reviewCells)
          ? reviewCells.map((c: any) => `${c.value || ""} ${c.reasoning || ""}`)
          : []),
      ]
        .join("\n")
        .trim();

      const citationAudit = combinedText
        ? legalCorpusEngine.verifyCitations(combinedText, String(jurisdiction || "Iran"), docTextsForCorpus)
        : {
            auditedAt: Date.now(),
            totalCitationsDetected: 0,
            verifiedCount: 0,
            warningCount: 0,
            unverifiedExternalCount: 0,
            items: [],
          };

      const docById = new Map<string, { name: string; raw: string; norm: string }>();
      for (const d of docsArray) {
        const raw = String(d.textContent || "");
        docById.set(String(d.id), {
          name: String(d.name || "Doc"),
          raw,
          norm: normalizeForSubstrCheck(raw),
        });
      }

      const cellChecks: any[] = [];
      let quotesVerifiedExact = 0;
      let quotesVerifiedNormalized = 0;
      let quotesUnmatched = 0;

      if (Array.isArray(reviewCells)) {
        for (const c of reviewCells) {
          const quote = String(c.clauseQuote || "").trim();
          if (!quote) continue;
          const doc = docById.get(String(c.docId));
          const exactHit = Boolean(doc && doc.raw.includes(quote.slice(0, 60)));
          const normQuote = normalizeForSubstrCheck(quote);
          const normHit = Boolean(doc && normQuote.length >= 10 && doc.norm.includes(normQuote.slice(0, 50)));
          if (exactHit) quotesVerifiedExact++;
          else if (normHit) quotesVerifiedNormalized++;
          else quotesUnmatched++;

          cellChecks.push({
            docId: String(c.docId || ""),
            docName: String(c.docName || doc?.name || "Document"),
            columnTitle: String(c.columnTitle || ""),
            quotedText: quote,
            pageOrSectionRef: String(c.pageOrSectionRef || ""),
            matchedExactInSource: exactHit,
            matchedNormalizedInSource: normHit,
          });
        }
      }

      res.json({
        evaluatedAt: Date.now(),
        citationAudit,
        totalCellsAudited: cellChecks.length,
        quotesVerifiedExact,
        quotesVerifiedNormalized,
        quotesUnmatched,
        cellChecks,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Grounding verification failed." } });
    }
  });

  // 5. Contract Version Blackline Diff (V1 vs V2) + Risk Delta + Missing-Clause Gap Audit
  app.post("/api/harvey/compare-versions", requirePaidSubscriptionOrOwner, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwnerRequest(req));
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("مقایسه دو نسخه قرارداد"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;

      const {
        docV1Name,
        docV1Text,
        docV2Name,
        docV2Text,
        partySide,
        jurisdiction,
        responseLanguage,
        inputDocLanguage,
        uiLang,
      } = req.body || {};

      const v1 = String(docV1Text || "").trim();
      const v2 = String(docV2Text || "").trim();
      if (!v1 || !v2) {
        res.status(400).json({ error: { message: "متن هر دو نسخه اول و دوم برای مقایسه الزامی است." } });
        return;
      }

      // Deterministic line diff metrics
      const splitNormLines = (txt: string) =>
        txt
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
      const lines1 = splitNormLines(v1);
      const lines2 = splitNormLines(v2);
      const set1 = new Set(lines1);
      const set2 = new Set(lines2);
      const removedLinesArr = lines1.filter((l) => !set2.has(l));
      const addedLinesArr = lines2.filter((l) => !set1.has(l));
      const unchangedCount = lines2.filter((l) => set1.has(l)).length;
      const deterministicDiffStats = {
        addedLines: addedLinesArr.length,
        removedLines: removedLinesArr.length,
        unchangedLines: unchangedCount,
      };

      const sideLabel =
        partySide === "counterparty"
          ? "Counterparty (Second Party / Vendor / Contractor)"
          : partySide === "neutral_arbitrator"
          ? "Neutral Counsel / Arbitrator"
          : "First Party / Client / Buyer / Employer";

      const corpusAnchors = legalCorpusEngine
        .queryForPrompt(`${v1.slice(0, 600)} ${v2.slice(0, 600)}`, String(jurisdiction || "Iran"), 6)
        .map((e) => `- ${e.title} (${e.status}): ${e.exactText}`)
        .join("\n");

      const systemInstruction = [
        "You are a Senior M&A & Commercial Contracts Blackline Audit Counsel for KheradYar Enterprise.",
        buildFourVarDirective({ uiLang, responseLanguage, inputDocLanguage, jurisdiction }),
        corpusAnchors ? `\nVerified Statutory Anchors:\n${corpusAnchors}` : "",
        `\nParty Side Represented: ${sideLabel}.`,
        "\nMANDATE:",
        "1. Compare Version 1 (Baseline) vs Version 2 (Counterparty/Revised Draft) clause by clause.",
        "2. For every material textual or substantive shift, record `changeType` ('added' | 'removed' | 'modified' | 'shifted_risk'), exact excerpts from V1 (`v1Excerpt`) and V2 (`v2Excerpt`), whether risk improved or degraded (`riskDelta`), and thorough doctoral legal impact analysis.",
        "3. Detect CRITICAL MISSING CLAUSES omitted from Version 2 that are mandatory or strongly protective under the governing jurisdiction (e.g., governing law/arbitration seat, force majeure, cap on liability/indemnity, IP ownership, termination for convenience/cause, confidentiality survival, liquidated damages compliance) and draft an enforceable model clause for each gap.",
        "4. MANDATORY DOCTORAL NON-BREVITY & LEGAL INFERENCE: Provide multi-paragraph statutory and precedential impact analysis in `legalImpactAnalysis`, concluding both `executiveSummary` and `legalImpactAnalysis` with an independent reasoned juristic inference clarifying second-order enforceability and risk shifts.",
        getIndependentLegalInferenceDirective(responseLanguage || (uiLang === "en" ? "en" : "fa"), uiLang === "en" ? "en" : "fa"),
      ]
        .filter(Boolean)
        .join("\n\n");

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          overallRiskShift: { type: Type.STRING, enum: ["favorable", "unfavorable", "neutral"] },
          executiveSummary: { type: Type.STRING },
          clauseChanges: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                clauseTitle: { type: Type.STRING },
                changeType: { type: Type.STRING, enum: ["added", "removed", "modified", "shifted_risk"] },
                v1Excerpt: { type: Type.STRING },
                v2Excerpt: { type: Type.STRING },
                riskDelta: { type: Type.STRING, enum: ["improved", "degraded", "neutral"] },
                legalImpactAnalysis: { type: Type.STRING },
              },
              required: ["clauseTitle", "changeType", "v1Excerpt", "v2Excerpt", "riskDelta", "legalImpactAnalysis"],
            },
          },
          missingClauses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                clauseTitle: { type: Type.STRING },
                importance: { type: Type.STRING, enum: ["critical", "high", "recommended"] },
                statutoryRationale: { type: Type.STRING },
                suggestedModelClause: { type: Type.STRING },
              },
              required: ["clauseTitle", "importance", "statutoryRationale", "suggestedModelClause"],
            },
          },
        },
        required: ["overallRiskShift", "executiveSummary", "clauseChanges", "missingClauses"],
      };

      const userPrompt = [
        `=== VERSION 1 (BASELINE): ${docV1Name || "Draft V1"} ===\n${v1.slice(0, 65000)}`,
        `=== VERSION 2 (REVISED/COUNTERPARTY): ${docV2Name || "Draft V2"} ===\n${v2.slice(0, 65000)}`,
        `=== DETERMINISTIC LINE DIFF HIGHLIGHTS ===\nRemoved from V1 (${removedLinesArr.length} lines):\n${removedLinesArr.slice(0, 40).join("\n")}\n\nAdded in V2 (${addedLinesArr.length} lines):\n${addedLinesArr.slice(0, 40).join("\n")}`,
      ].join("\n\n");

      const modelsToTry = [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];
      let parsed: any = null;
      let modelUsed = modelsToTry[0];
      let lastErr: any = null;

      for (const m of modelsToTry) {
        try {
          const isGem4 = m.startsWith("gemini-4");
          const cfg: any = {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
          };
          if (isGem4) {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
          } else {
            cfg.temperature = 0.15;
          }
          const resp = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            config: cfg,
          });
          modelUsed = m;
          parsed = JSON.parse(resp?.text || "{}");
          break;
        } catch (err: any) {
          lastErr = err;
        }
      }

      if (!parsed) {
        res.status(502).json({ error: { message: lastErr?.message || "Contract version comparison failed." } });
        return;
      }

      res.json({
        overallRiskShift: parsed.overallRiskShift || "neutral",
        executiveSummary: String(parsed.executiveSummary || ""),
        clauseChanges: Array.isArray(parsed.clauseChanges) ? parsed.clauseChanges : [],
        missingClauses: Array.isArray(parsed.missingClauses) ? parsed.missingClauses : [],
        deterministicDiffStats,
        modelUsed,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Compare versions failed." } });
    }
  });

  // 6. Matter Chronology, Contradiction/Cross-Exam Matrix & Statutory Deadlines Tracker
  app.post("/api/harvey/matter-intelligence", requirePaidSubscriptionOrOwner, async (req, res) => {
    try {
      const userGeminiKey = extractUserGeminiKey(req);
      const ai = createGeminiClient(userGeminiKey, !PUBLIC_BYOK_MODE || isOwnerRequest(req));
      if (!ai) {
        res.status(401).json(buildMissingGeminiKeyPayload("تحلیل زمان‌نگار، تناقضات و مواعد پرونده"));
        return;
      }
      if (!guardServerKeyUsage(req, res, userGeminiKey)) return;

      const {
        vaultTitle,
        docs,
        focusMode = "all",
        jurisdiction,
        responseLanguage,
        inputDocLanguage,
        uiLang,
      } = req.body || {};

      const docsArray = Array.isArray(docs) ? docs : [];
      if (docsArray.length === 0) {
        res.status(400).json({ error: { message: "حداقل یک سند در خزانه پرونده برای استخراج زمان‌نگار و مواعد الزامی است." } });
        return;
      }

      const combinedDocsText = docsArray
        .map((d: any, idx: number) => `--- DOC #${idx + 1}: ${String(d.name || "Untitled")} ---\n${String(d.textContent || "").slice(0, 28000)}`)
        .join("\n\n")
        .slice(0, 125000);

      const corpusAnchors = legalCorpusEngine
        .queryForPrompt(`${vaultTitle || ""} مواعد قانونی مرور زمان تجدیدنظر واخواهی اخطار`, String(jurisdiction || "Iran"), 6)
        .map((e) => `- ${e.title} (${e.status}): ${e.exactText}`)
        .join("\n");

      const systemInstruction = [
        "You are KheradYar Enterprise Litigation Chronology, Contradiction Audit & Deadline Intelligence Engine.",
        buildFourVarDirective({ uiLang, responseLanguage, inputDocLanguage, jurisdiction }),
        corpusAnchors ? `\nVerified Statutory Anchors:\n${corpusAnchors}` : "",
        `\nFocus Mode: ${focusMode}.`,
        "\nMANDATE:",
        "1. CHRONOLOGY & CONTRADICTION MATRIX: Reconstruct every key factual event, filing, notice, payment, or testimony across ALL matter documents in strict chronological order. Pin exact `sourceDocName` and `pageOrRef`. Flag `contradictionFlag: true` whenever statements across documents or witnesses conflict in dates, amounts, admissions, or facts—quote the opposing statement (`opposingStatement`), explain the conflict (`contradictionNote`), and formulate a razor-sharp judicial or cross-examination question (`crossExamQuestion`).",
        "2. OBLIGATIONS & STATUTORY DEADLINES TRACKER: Extract every contractual notice window, payment milestone, cure period, limitation period (مرور زمان), and procedural deadline under the governing jurisdiction. Whenever a calendar date is inferable, populate `isoDateHint` (YYYY-MM-DD format); otherwise leave empty string.",
        "3. MANDATORY DOCTORAL NON-BREVITY & LEGAL INFERENCE: Conclude `executiveSummary` with an independent, multi-angle juristic inference illuminating evidentiary burdens, procedural traps, and appellate strategy.",
        getIndependentLegalInferenceDirective(responseLanguage || (uiLang === "en" ? "en" : "fa"), uiLang === "en" ? "en" : "fa"),
      ]
        .filter(Boolean)
        .join("\n\n");

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          executiveSummary: { type: Type.STRING },
          chronology: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                dateOrPeriod: { type: Type.STRING },
                actorOrParty: { type: Type.STRING },
                eventSummary: { type: Type.STRING },
                sourceDocName: { type: Type.STRING },
                pageOrRef: { type: Type.STRING },
                contradictionFlag: { type: Type.BOOLEAN },
                opposingStatement: { type: Type.STRING },
                contradictionNote: { type: Type.STRING },
                crossExamQuestion: { type: Type.STRING },
              },
              required: ["id", "dateOrPeriod", "actorOrParty", "eventSummary", "sourceDocName", "pageOrRef", "contradictionFlag"],
            },
          },
          deadlines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                obligationTitle: { type: Type.STRING },
                dueDateOrWindow: { type: Type.STRING },
                isoDateHint: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ["critical", "high", "medium"] },
                statutoryOrContractBasis: { type: Type.STRING },
                responsibleParty: { type: Type.STRING },
                sourceDocName: { type: Type.STRING },
                actionRequired: { type: Type.STRING },
              },
              required: [
                "id",
                "obligationTitle",
                "dueDateOrWindow",
                "severity",
                "statutoryOrContractBasis",
                "responsibleParty",
                "sourceDocName",
                "actionRequired",
              ],
            },
          },
        },
        required: ["executiveSummary", "chronology", "deadlines"],
      };

      const userPrompt = `Matter Title: ${vaultTitle || "Active Matter"}\nDocuments (${docsArray.length}):\n\n${combinedDocsText}`;

      const modelsToTry = [DEFAULT_FLAGSHIP_MODEL, FAST_FALLBACK_MODEL];
      let parsed: any = null;
      let modelUsed = modelsToTry[0];
      let lastErr: any = null;

      for (const m of modelsToTry) {
        try {
          const isGem4 = m.startsWith("gemini-4");
          const cfg: any = {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
          };
          if (isGem4) {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
          } else {
            cfg.temperature = 0.15;
          }
          const resp = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            config: cfg,
          });
          modelUsed = m;
          parsed = JSON.parse(resp?.text || "{}");
          break;
        } catch (err: any) {
          lastErr = err;
        }
      }

      if (!parsed) {
        res.status(502).json({ error: { message: lastErr?.message || "Matter intelligence extraction failed." } });
        return;
      }

      res.json({
        executiveSummary: String(parsed.executiveSummary || ""),
        chronology: Array.isArray(parsed.chronology) ? parsed.chronology : [],
        deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : [],
        modelUsed,
      });
    } catch (err: any) {
      res.status(500).json({ error: { message: err?.message || "Matter intelligence failed." } });
    }
  });

  // Ensure JSON/body-parser errors on API routes return clean JSON instead of HTML
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && req.path.startsWith("/api/")) {
      const status = Number(err.status || err.statusCode) || 400;
      res.status(status).json({ error: { message: err.message || "Malformed or oversized API request." } });
      return;
    }
    next(err);
  });

  const forbidPublicPackageDownload = (_req: express.Request, res: express.Response) => {
    res.status(403).json({
      error: {
        code: "FORBIDDEN_IN_PUBLIC_RELEASE",
        message: "دانلود سورس‌کد و بسته‌های مدیریتی ناشر در نسخه مهمان غیرفعال و مسدود است.",
      },
    });
  };

  app.get("/api/download-source", forbidPublicPackageDownload);
  app.get("/kheradyar-source-code.zip", forbidPublicPackageDownload);
  app.get("/api/download-store-client", forbidPublicPackageDownload);
  app.get("/KheradYar-Store-Client-Package.zip", forbidPublicPackageDownload);

  // Ensure unmatched /api/* or /gemini-proxy.php requests always return JSON 404 instead of falling through to Vite SPA HTML
  app.use(["/api", "/gemini-proxy.php"], (req, res) => {
    res.status(404).json({
      error: {
        code: "API_ROUTE_NOT_FOUND",
        message: `API endpoint ${req.method} ${req.originalUrl} not found.`,
      },
    });
  });

  // Anti-cloning & sensitive server/config/source-map protection before Vite or static serving
  const SENSITIVE_PATH_PATTERNS: RegExp[] = [
    /^\/\.env/i,
    /^\/\.git/i,
    /\.map$/i,
    /^\/(agents|security_spec|readme|changelog)\.md$/i,
    /^\/firestore\.rules$/i,
    /^\/firebase-blueprint\.json$/i,
    /^\/eslint\.config\.mjs$/i,
    /^\/tsconfig\.json$/i,
    /^\/package(-lock)?\.json$/i,
    /^\/bun\.lock$/i,
    /^\/server(\.(ts|js|cjs|mjs))?$/i,
    /^\/server\//i,
    /^\/data\//i,
    /^\/assets\/aistudio\//i,
    /^\/\.aistudio\//i,
  ];
  app.use((req, res, next) => {
    const cleanPath = (req.path || "").replace(/\/{2,}/g, "/");
    if (cleanPath.includes("..") || SENSITIVE_PATH_PATTERNS.some((rx) => rx.test(cleanPath))) {
      res.status(403).json({
        error: {
          code: "FORBIDDEN_RESOURCE",
          message: "دسترسی به فایل‌های داخلی، تنظیمات سرور و نقشه‌های کد مسدود است.",
        },
      });
      return;
    }
    next();
  });

  // Vite middleware setup in development; static dist serving in production / built Cloud Run
  let useStaticDist =
    process.env.NODE_ENV === "production" ||
    (isPublicCloudRunRuntime() && fs.existsSync(path.join(process.cwd(), "dist", "index.html")));
  if (!useStaticDist) {
    // Auto-heal any previously registered dev-sw.js in returning preview browsers by
    // serving a self-cleaning Service Worker that purges stale dev caches and unregisters itself.
    app.get(["/dev-sw.js", "/dev-dist/sw.js"], (_req, res) => {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      res.send(`
self.addEventListener('install', function() {
  self.skipWaiting();
});
self.addEventListener('activate', function(event) {
  event.waitUntil((async function() {
    try {
      var keys = await caches.keys();
      await Promise.all(keys.map(function(k) { return caches.delete(k).catch(function() { return false; }); }));
    } catch (_) {}
    try {
      await self.registration.unregister();
    } catch (_) {}
    try {
      var clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (var i = 0; i < clientList.length; i++) {
        if (clientList[i] && clientList[i].navigate) {
          clientList[i].navigate(clientList[i].url).catch(function() {});
        }
      }
    } catch (_) {}
  })());
});
`);
    });
    try {
      const { createServer: createViteServer } = await import("vite");
      vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
        },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } catch (viteErr) {
      console.warn("[Server] Vite unavailable, falling back to static dist:", (viteErr as any)?.message || viteErr);
      useStaticDist = true;
    }
  }
  if (useStaticDist) {
    app.use((req, res, next) => {
      const cleanPath = (req.path || "").replace(/\/{2,}/g, "/");
      if (/\.(ts|tsx|map|rules|md)$/i.test(cleanPath)) {
        res.status(403).json({
          error: {
            code: "FORBIDDEN_SOURCE_ACCESS",
            message: "دسترسی به سورس‌کد در نسخه منتشرشده مجاز نیست.",
          },
        });
        return;
      }
      next();
    });
    const cwdDist = path.join(process.cwd(), "dist");
    const cwdRoot = process.cwd();
    const dirnameRoot = typeof __dirname !== "undefined" ? __dirname : cwdRoot;
    const distPath = fs.existsSync(path.join(cwdDist, "index.html"))
      ? cwdDist
      : fs.existsSync(path.join(cwdRoot, "index.html"))
      ? cwdRoot
      : dirnameRoot;
    app.use(express.static(distPath, {
      dotfiles: "ignore",
      index: false,
      setHeaders: (res, filePath) => {
        const lower = filePath.toLowerCase();
        if (
          lower.endsWith(".html") ||
          lower.endsWith("/sw.js") ||
          lower.endsWith("\\sw.js") ||
          lower.includes("workbox-") ||
          lower.endsWith("registersw.js") ||
          lower.endsWith("manifest.json") ||
          lower.endsWith("version.json")
        ) {
          res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
          res.setHeader("Pragma", "no-cache");
          res.setHeader("Expires", "0");
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    }));
    app.get("*all", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = http.createServer(app);

  // WebSocket Server for Bidirectional Gemini Live API (/api/live)
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024 });

  server.on("upgrade", (request, socket, head) => {
    const pathname = (request.url || "").split("?")[0];
    if (pathname === "/api/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on("connection", (clientWs: WebSocket, req: http.IncomingMessage) => {
    let liveSession: any = null;
    let isClosing = false;

    const sendToClient = (payload: any) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on("message", async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString());

        if (msg.type === "start") {
          const isGuestWsFlag =
            Boolean(msg.forceGuestMode) ||
            String(req.url || "").includes("guest=1") ||
            String(req.headers["x-kheradyar-guest-mode"] || "").toLowerCase() === "1";
          const isDevOwnerSocket = !isPublicCloudRunRuntime(req as any) && !isGuestWsFlag;
          let isVerifiedOwnerSocket =
            isDevOwnerSocket ||
            (!isGuestWsFlag && verifyAdminSecretHeader(typeof msg.adminKey === "string" ? msg.adminKey : undefined));

          if (!isVerifiedOwnerSocket && !isGuestWsFlag && typeof msg.firebaseIdToken === "string" && msg.firebaseIdToken.trim()) {
            const fbUser = await verifyFirebaseIdTokenViaRest(msg.firebaseIdToken.trim());
            if (fbUser && fbUser.email === SITE_MANAGER_EMAIL) {
              isVerifiedOwnerSocket = true;
            }
          }

          if (!isVerifiedOwnerSocket) {
            const trialCheck = await checkTrialFromToken(
              typeof msg.trialToken === "string" ? msg.trialToken : undefined,
              typeof msg.deviceId === "string" ? msg.deviceId : undefined,
              {
                userAgent: String(req.headers["user-agent"] || ""),
                hintedType: typeof msg.deviceType === "string" ? msg.deviceType : undefined,
              }
            );
            const hasPaid = Boolean(trialCheck.active && hasActivePaidSubscription(trialCheck.record));
            if (trialCheck.code === "DEVICE_LIMIT_REACHED" && hasActivePaidSubscription(trialCheck.trial)) {
              sendToClient({
                type: "error",
                code: "DEVICE_LIMIT_REACHED",
                message: trialCheck.message || "هر اشتراک تنها بر روی ۱ لپ‌تاپ/رایانه و ۱ موبایل قابل فعال‌سازی است.",
              });
              return;
            }
            if (!hasPaid) {
              const clientIp =
                String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anon")
                  .split(",")[0]
                  .trim();
              const quotaRes = consumeDailyFreeUsage({
                ip: clientIp,
                deviceId: typeof msg.deviceId === "string" ? msg.deviceId : undefined,
                isHelperCall: false,
              });
              if (!quotaRes.allowed) {
                sendToClient({
                  type: "error",
                  code: "FREE_DAILY_QUOTA_REACHED",
                  message: `سقف ${DAILY_FREE_TOOL_LIMIT} بار استفاده رایگان در ۲۴ ساعت تکمیل شده است. جهت ادامه گفتگوی صوتی، اشتراک تهیه فرمایید.`,
                });
                return;
              }
            }
          }

          const ai = createGeminiClient(
            typeof msg.apiKey === "string" ? msg.apiKey : undefined,
            !PUBLIC_BYOK_MODE || isVerifiedOwnerSocket
          );
          if (!ai) {
            const missingPayload = buildMissingGeminiKeyPayload("گفتگوی صوتی زنده");
            sendToClient({
              type: "error",
              code: missingPayload.error.code,
              message: missingPayload.error.message,
            });
            return;
          }

          if (liveSession) {
            try { liveSession.close(); } catch {}
            liveSession = null;
          }

          const useExtendedThinking = msg.extendedThinking === true;
          const liveModel = useExtendedThinking ? LIVE_THINKING_MODEL : LIVE_STANDARD_MODEL;

          const liveConfig: any = {
            responseModalities: [Modality.AUDIO],
            systemInstruction: msg.systemInstruction || undefined,
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: msg.voiceName || "Aoede",
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          };

          if (useExtendedThinking) {
            liveConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }

          liveSession = await ai.live.connect({
            model: liveModel,
            config: liveConfig,
            callbacks: {
              onopen: () => {
                sendToClient({ type: "ready", model: liveModel });
              },
              onmessage: (serverMsg: any) => {
                if (isClosing) return;
                const sc = serverMsg?.serverContent;
                if (!sc) return;

                if (sc.interrupted) {
                  sendToClient({ type: "interrupted" });
                }

                if (sc.inputTranscription?.text) {
                  sendToClient({ type: "input_transcription", text: sc.inputTranscription.text });
                }

                if (sc.outputTranscription?.text) {
                  sendToClient({ type: "output_transcription", text: sc.outputTranscription.text });
                }

                const parts = sc.modelTurn?.parts;
                if (Array.isArray(parts)) {
                  for (const part of parts) {
                    if (part?.inlineData?.data) {
                      sendToClient({
                        type: "audio",
                        data: part.inlineData.data,
                        mimeType: part.inlineData.mimeType || "audio/pcm;rate=24000",
                      });
                    }
                    if (part?.text) {
                      sendToClient({ type: "model_text", text: part.text });
                    }
                  }
                }

                if (sc.turnComplete) {
                  sendToClient({ type: "turn_complete" });
                }
              },
              onerror: (err: any) => {
                sendToClient({ type: "error", message: err?.message || "Live session error" });
              },
              onclose: () => {
                sendToClient({ type: "closed" });
              },
            },
          });
        } else if (msg.type === "audio" && liveSession) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: msg.mimeType || "audio/pcm;rate=16000",
            },
          });
        } else if (msg.type === "text" && liveSession) {
          liveSession.sendClientContent({
            turns: [{ role: "user", parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
        } else if (msg.type === "stop" && liveSession) {
          try { liveSession.close(); } catch {}
          liveSession = null;
        }
      } catch (err: any) {
        console.error("[Live Bridge Error]", err?.message || err);
        const classified = classifyGeminiUpstreamError(err);
        sendToClient({
          type: "error",
          code: classified.code,
          message: classified.message || err?.message || "Failed to process Live API message",
        });
      }
    });

    clientWs.on("close", () => {
      isClosing = true;
      if (liveSession) {
        try { liveSession.close(); } catch {}
        liveSession = null;
      }
    });
  });

  server.timeout = 300000;
  server.keepAliveTimeout = 300000;
  server.headersTimeout = 300000;

  let listenRetries = 0;
  const MAX_LISTEN_RETRIES = 5;

  server.on("error", (err: any) => {
    if (err.code === "EADDRINUSE") {
      listenRetries += 1;
      if (listenRetries > MAX_LISTEN_RETRIES) {
        console.error(`[Server] Port ${PORT} still busy after ${MAX_LISTEN_RETRIES} retries, exiting.`);
        process.exit(1);
      }
      console.warn(`[Server] Port ${PORT} busy, retrying (${listenRetries}/${MAX_LISTEN_RETRIES})...`);
      setTimeout(() => {
        try { server.close(); } catch {}
        server.listen(PORT, "0.0.0.0");
      }, 600);
    } else {
      console.error("[Server Error]", err);
    }
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });

  const handleShutdown = async () => {
    console.log("[Server] Gracefully shutting down...");
    const forceExitTimer = setTimeout(() => {
      process.exit(0);
    }, 500);
    forceExitTimer.unref();

    try { wss.close(); } catch {}
    try { (server as any).closeAllConnections?.(); } catch {}
    try {
      if (vite) await vite.close();
    } catch {}
    server.close(() => {
      clearTimeout(forceExitTimer);
      process.exit(0);
    });
  };

  process.once("SIGTERM", handleShutdown);
  process.once("SIGINT", handleShutdown);
}

startServer();
