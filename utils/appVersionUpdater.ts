/**
 * Zero-Relink Automatic App Version & Service Worker Updater
 * Ensures every user returning to the same fixed Public Share URL or installed PWA
 * automatically loads the latest published build without stale caches or new links.
 */

import { installOfflineAiPack, isAppOffline } from '../services/offlineLegalEngine';

export interface AppVersionCheckPayload {
  version: string;
  builtAt?: string;
  mode?: string;
}

const UPDATE_EVENT_NAME = 'kheradyar:update-ready';
const RELOAD_GUARD_KEY = 'kheradyar_last_auto_reload_ver';
const RELOAD_TIME_KEY = 'kheradyar_last_auto_reload_ts';
const POLL_INTERVAL_MS = 60_000;

let initialized = false;
let pendingServerVersion: string | null = null;
let baselineDevVersion: string | null = null;
let swUpdateFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swRegistrationRef: ServiceWorkerRegistration | null = null;

function isReloadGuarded(targetVersion: string): boolean {
  try {
    const lastVer = sessionStorage.getItem(RELOAD_GUARD_KEY);
    const lastTs = parseInt(sessionStorage.getItem(RELOAD_TIME_KEY) || '0', 10);
    // Avoid double-reloading the exact same target version within 90 seconds
    if (lastVer === targetVersion && Date.now() - lastTs < 90_000) {
      return true;
    }
    if (Date.now() - lastTs < 8_000) {
      return true;
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

function markReloadAttempt(targetVersion: string): void {
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, targetVersion);
    sessionStorage.setItem(RELOAD_TIME_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }
}

export async function purgeStaleBrowserCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cacheKeys = await window.caches.keys();
    await Promise.all(
      cacheKeys.map((key) => window.caches.delete(key).catch(() => false))
    );
  } catch {
    // Best-effort cleanup
  }
}

export async function applyPendingAppUpdate(forceImmediate = false): Promise<void> {
  if (typeof window === 'undefined') return;
  const targetVer = pendingServerVersion || 'sw-refresh';
  if (!forceImmediate && isReloadGuarded(targetVer)) {
    return;
  }
  markReloadAttempt(targetVer);

  try {
    if (swUpdateFn) {
      await swUpdateFn(false).catch(() => {});
    }
    if (swRegistrationRef?.waiting) {
      swRegistrationRef.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  } catch {
    // Ignore SW activation errors
  }

  await purgeStaleBrowserCaches();
  window.location.reload();
}

function notifyOrApplyUpdate(newVersion: string): void {
  if (typeof window === 'undefined') return;
  pendingServerVersion = newVersion;

  if (isReloadGuarded(newVersion)) {
    return;
  }

  const isBusy = Boolean((window as any).__KHERADYAR_ACTIVE_GENERATION__);
  if (isBusy) {
    // Defer disruptive reload while an AI stream is actively writing; show immediate banner option
    window.dispatchEvent(
      new CustomEvent(UPDATE_EVENT_NAME, {
        detail: { version: newVersion },
      })
    );
    return;
  }

  void applyPendingAppUpdate(false);
}

export async function checkForServerAppUpdate(): Promise<void> {
  if (typeof window === 'undefined' || isAppOffline()) return;
  try {
    const res = await fetch(`/api/version?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return;
    const data = (await res.json()) as AppVersionCheckPayload;
    const serverVer = String(data?.version || '').trim();
    if (!serverVer) return;

    if (import.meta.env.PROD) {
      const clientVer = typeof __APP_BUILD_VERSION__ !== 'undefined' ? __APP_BUILD_VERSION__ : '';
      if (clientVer && serverVer !== clientVer && !serverVer.startsWith('kheradyar-dev-')) {
        notifyOrApplyUpdate(serverVer);
      }
    } else {
      if (!baselineDevVersion) {
        baselineDevVersion = serverVer;
      } else if (serverVer !== baselineDevVersion) {
        notifyOrApplyUpdate(serverVer);
      }
    }
  } catch {
    // Ignore offline/network probe errors
  }
}

export function subscribeAppUpdateEvent(
  listener: (version: string) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const customEv = ev as CustomEvent<{ version?: string }>;
    listener(customEv.detail?.version || pendingServerVersion || '');
  };
  window.addEventListener(UPDATE_EVENT_NAME, handler);
  return () => window.removeEventListener(UPDATE_EVENT_NAME, handler);
}

export interface OfflineCacheStatus {
  serviceWorkerSupported: boolean;
  serviceWorkerActive: boolean;
  cacheEntriesCount: number;
  cacheNames: string[];
  pdfWorkerReady: boolean;
}

export async function getOfflineCacheStatus(): Promise<OfflineCacheStatus> {
  if (typeof window === 'undefined') {
    return {
      serviceWorkerSupported: false,
      serviceWorkerActive: false,
      cacheEntriesCount: 0,
      cacheNames: [],
      pdfWorkerReady: false,
    };
  }
  const swSupported = 'serviceWorker' in navigator;
  let swActive = false;
  if (swSupported) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      swActive = Boolean(navigator.serviceWorker.controller || reg?.active);
    } catch {}
  }
  let cacheEntriesCount = 0;
  const cacheNames: string[] = [];
  let pdfWorkerReady = false;
  if ('caches' in window) {
    try {
      const keys = await window.caches.keys();
      for (const key of keys) {
        cacheNames.push(key);
        const cache = await window.caches.open(key);
        const requests = await cache.keys();
        cacheEntriesCount += requests.length;
        if (!pdfWorkerReady && requests.some((r) => /pdf\.worker/i.test(r.url))) {
          pdfWorkerReady = true;
        }
      }
    } catch {}
  }
  return {
    serviceWorkerSupported: swSupported,
    serviceWorkerActive: swActive,
    cacheEntriesCount,
    cacheNames,
    pdfWorkerReady,
  };
}

export async function warmOfflineCache(): Promise<OfflineCacheStatus> {
  if (typeof window === 'undefined') {
    return getOfflineCacheStatus();
  }
  const isBrowserOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
  try {
    // Persist bundled Offline AI Knowledge Pack snapshot locally in both dev & production
    installOfflineAiPack();

    if (!import.meta.env.PROD) {
      return getOfflineCacheStatus();
    }

    if (swRegistrationRef && !isBrowserOffline()) {
      await swRegistrationRef.update().catch(() => {});
    } else if ('serviceWorker' in navigator && !swRegistrationRef) {
      const { registerSW } = await import('virtual:pwa-register');
      registerSW({ immediate: true });
    }

    if ('caches' in window && !isBrowserOffline() && !isAppOffline()) {
      const runtimeCache = await window.caches.open('kheradyar-app-runtime-v2');
      const coreAssets = [
        '/',
        '/index.html',
        '/manifest.json',
        '/kheradyar-logo.jpg',
        '/pwa-192x192.png',
        '/pwa-512x512.png',
        '/pwa-maskable-512x512.png',
        '/apple-touch-icon.png',
        '/favicon.ico',
      ];
      await Promise.all(
        coreAssets.map(async (url) => {
          try {
            const resp = await fetch(url, { cache: 'default' });
            if (resp.ok) {
              await runtimeCache.put(url, resp.clone());
            }
          } catch {}
        })
      );

      // Warm PDF.js worker URL in runtime cache so PDF parsing works offline
      try {
        // @ts-ignore
        const pdfWorkerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        const workerUrl = pdfWorkerMod?.default || pdfWorkerMod;
        if (typeof workerUrl === 'string' && workerUrl) {
          const workerResp = await fetch(workerUrl);
          if (workerResp.ok) {
            await runtimeCache.put(workerUrl, workerResp.clone());
          }
        }
      } catch {}

      // Also capture currently loaded bundled production scripts/styles so offline reloads work cleanly
      try {
        const origin = window.location.origin;
        const domAssetUrls = Array.from(
          document.querySelectorAll('script[src], link[rel="stylesheet"][href]')
        )
          .map((el) => (el as HTMLScriptElement).src || (el as HTMLLinkElement).href)
          .filter(Boolean);
        const resourceUrls = Array.from(
          new Set(
            [
              ...domAssetUrls,
              ...performance.getEntriesByType('resource').map((entry) => entry.name),
            ].filter((name) => {
              if (!name || !name.startsWith(origin)) return false;
              try {
                const u = new URL(name);
                if (/^\/(@vite|@id|@fs|node_modules|api|version\.json|gemini-proxy\.php|google\.firestore\.v1\.Firestore|v1\/projects|dev-sw\.js|registerSW\.js)(\/|$)/i.test(u.pathname)) {
                  return false;
                }
                if (/\.(ts|tsx|zip|map)$/i.test(u.pathname)) return false;
                return true;
              } catch {
                return false;
              }
            })
          )
        ).slice(0, 320);

        const BATCH_SIZE = 12;
        for (let i = 0; i < resourceUrls.length; i += BATCH_SIZE) {
          if (isBrowserOffline()) break;
          const batch = resourceUrls.slice(i, i + BATCH_SIZE);
          await Promise.all(
            batch.map(async (resUrl) => {
              try {
                const existing = await runtimeCache.match(resUrl);
                if (existing) return;
                const resp = await fetch(resUrl, { cache: 'default' });
                if (resp.ok) {
                  await runtimeCache.put(resUrl, resp.clone());
                }
              } catch {}
            })
          );
        }
      } catch {}
    }
  } catch {}
  return getOfflineCacheStatus();
}

async function cleanupLegacyDevServiceWorker(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    let unregisteredAny = false;
    for (const reg of regs) {
      const scriptUrl = reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
      if (scriptUrl.includes('dev-sw.js')) {
        await reg.unregister().catch(() => false);
        unregisteredAny = true;
      }
    }
    if (unregisteredAny && 'caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((k) => k === 'kheradyar-app-runtime-v1' || k.startsWith('workbox-precache'))
          .map((k) => window.caches.delete(k).catch(() => false))
      );
    }
  } catch {}
}

export function initAppVersionUpdater(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  if (!import.meta.env.PROD) {
    void cleanupLegacyDevServiceWorker();
    try {
      installOfflineAiPack();
    } catch {}
    return;
  }

  if ('serviceWorker' in navigator) {
    let hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (navigator.onLine === false) return;
      const nextVer = pendingServerVersion || `sw-${Date.now()}`;
      notifyOrApplyUpdate(nextVer);
    });

    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        const updateSW = registerSW({
          immediate: true,
          onRegisteredSW(_swUrl, registration) {
            if (registration) {
              swRegistrationRef = registration;
              if (navigator.onLine !== false) {
                registration.update().catch(() => {});
              }
            }
          },
          onNeedRefresh() {
            if (navigator.onLine === false) return;
            const nextVer = pendingServerVersion || `sw-need-refresh-${Date.now()}`;
            notifyOrApplyUpdate(nextVer);
          },
        });
        swUpdateFn = updateSW;
      })
      .catch(() => {});
  }

  const runFullCheck = () => {
    if (isAppOffline() || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    if (swRegistrationRef) {
      swRegistrationRef.update().catch(() => {});
    }
    void checkForServerAppUpdate();
  };

  // Run an initial check & background offline asset warm-up right after startup
  setTimeout(() => {
    runFullCheck();
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      void warmOfflineCache();
    }
  }, 3000);
  window.addEventListener('focus', runFullCheck);
  window.addEventListener('online', () => {
    runFullCheck();
    void warmOfflineCache();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      runFullCheck();
    }
  });
  window.setInterval(runFullCheck, POLL_INTERVAL_MS);
}
