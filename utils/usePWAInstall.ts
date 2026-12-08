import { useEffect, useState, useCallback } from 'react';
import {
  CONNECTIVITY_EVENT_NAME,
  MANUAL_OFFLINE_EVENT_NAME,
  isAppOffline,
  isManualOfflineMode,
  probeServerConnectivity,
  reportNetworkConnectivity,
  setManualOfflineMode,
} from '../services/offlineLegalEngine';
import { warmOfflineCache } from './appVersionUpdater';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window !== 'undefined' && window.__deferredInstallPrompt) {
      return window.__deferredInstallPrompt;
    }
    return null;
  });
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Sync any prompt captured before hook mount
    if (window.__deferredInstallPrompt && !deferredPrompt) {
      setDeferredPrompt(window.__deferredInstallPrompt);
    }

    // Detect standalone mode (already installed & running as standalone desktop/mobile app)
    const checkStandalone = () => {
      const standaloneQuery = window.matchMedia('(display-mode: standalone)').matches;
      const navigatorStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      const isApp = standaloneQuery || navigatorStandalone;
      setIsInstalled(isApp);
      setIsStandalone(isApp);
    };

    checkStandalone();

    // Detect iOS devices
    const userAgent = typeof window !== 'undefined' ? window.navigator.userAgent.toLowerCase() : '';
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__deferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsStandalone(true);
      window.__deferredInstallPrompt = null;
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    const promptToUse = deferredPrompt || (typeof window !== 'undefined' ? window.__deferredInstallPrompt : null);
    if (!promptToUse) {
      return false;
    }
    try {
      await promptToUse.prompt();
      const { outcome } = await promptToUse.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setIsStandalone(true);
        if (typeof window !== 'undefined') {
          window.__deferredInstallPrompt = null;
        }
        setDeferredPrompt(null);
        return true;
      }
    } catch (err) {
      console.warn('Install prompt error:', err);
    }
    return false;
  };

  const [isOnline, setIsOnline] = useState(!isAppOffline());
  const [isManualOffline, setIsManualOffline] = useState(isManualOfflineMode());

  useEffect(() => {
    const syncState = () => {
      setIsManualOffline(isManualOfflineMode());
      setIsOnline(!isAppOffline());
    };
    const handleOnline = () => {
      if (isManualOfflineMode()) {
        syncState();
        return;
      }
      reportNetworkConnectivity(true);
      setIsOnline(!isAppOffline());
      void probeServerConnectivity().then((ok) => setIsOnline(ok));
    };
    const handleOffline = () => {
      reportNetworkConnectivity(false);
      setIsOnline(false);
    };
    const handleConnectivityEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ isOnline?: boolean; isManualOffline?: boolean }>).detail;
      if (typeof detail?.isManualOffline === 'boolean') {
        setIsManualOffline(detail.isManualOffline);
      } else {
        setIsManualOffline(isManualOfflineMode());
      }
      if (typeof detail?.isOnline === 'boolean') {
        setIsOnline(detail.isOnline);
      } else {
        syncState();
      }
    };
    const handleManualEvent = () => {
      syncState();
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener(CONNECTIVITY_EVENT_NAME, handleConnectivityEvent);
    window.addEventListener(MANUAL_OFFLINE_EVENT_NAME, handleManualEvent);

    const recoverTimer = window.setInterval(() => {
      if (!isManualOfflineMode() && isAppOffline() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        void probeServerConnectivity().then((ok) => setIsOnline(ok));
      }
    }, 12000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener(CONNECTIVITY_EVENT_NAME, handleConnectivityEvent);
      window.removeEventListener(MANUAL_OFFLINE_EVENT_NAME, handleManualEvent);
      window.clearInterval(recoverTimer);
    };
  }, []);

  const toggleOfflineMode = useCallback(async (forceEnable?: boolean): Promise<boolean> => {
    const nextManual = typeof forceEnable === 'boolean' ? forceEnable : !isManualOfflineMode();
    if (nextManual && typeof navigator !== 'undefined' && navigator.onLine !== false) {
      // Warm cache & Offline AI pack right before dropping into manual offline mode
      await warmOfflineCache().catch(() => {});
    }
    setManualOfflineMode(nextManual);
    setIsManualOffline(nextManual);
    if (!nextManual && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      const reachable = await probeServerConnectivity();
      setIsOnline(reachable);
    } else {
      setIsOnline(!isAppOffline());
    }
    return nextManual;
  }, []);

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const shareApp = async (customText?: string): Promise<boolean> => {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const shareData = {
      title: 'خِرَدیار هوشمند | سامانه هوش مصنوعی تحلیل حقوقی و قضایی',
      text: customText || 'سامانه فوق‌تخصصی هوش مصنوعی تحلیل حقوقی، استدلال قضایی و دادرسی ماهوی خِرَدیار — نسخه مستقل و قابل نصب',
      url: shareUrl,
    };

    if (canShare) {
      try {
        await navigator.share(shareData);
        return true;
      } catch (err: any) {
        if (err.name === 'AbortError') return false;
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
        return true;
      } catch (_) {}
    }
    return false;
  };

  const isInIframe = typeof window !== 'undefined' ? window.self !== window.top : false;
  const userAgent = typeof window !== 'undefined' ? window.navigator.userAgent.toLowerCase() : '';
  const isAndroid = /android/.test(userAgent);
  const isChromeOrEdge = /chrome|crios|edg/.test(userAgent);
  const isWindows = /win/.test(userAgent);
  const isMac = /macintosh|mac os x/.test(userAgent) && !isIOS;
  const isLinux = /linux/.test(userAgent) && !isAndroid;
  const isDesktop = !isAndroid && !isIOS && !/mobile|tablet/.test(userAgent);

  const openExternalLink = (url: string) => {
    if (typeof document === 'undefined') return;
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const launchStandaloneWindow = (targetUrl?: string) => {
    if (typeof window === 'undefined') return;
    const url = targetUrl || window.location.origin;
    openExternalLink(url);
  };

  const openInMainTab = (targetUrl?: string) => {
    if (typeof window === 'undefined') return;
    const url = targetUrl || window.location.origin;
    openExternalLink(url);
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isStandalone,
    isInIframe,
    isIOS,
    isAndroid,
    isChromeOrEdge,
    isWindows,
    isMac,
    isLinux,
    isDesktop,
    isOnline,
    isManualOffline,
    toggleOfflineMode,
    install,
    launchStandaloneWindow,
    openInMainTab,
    deferredPrompt,
    canShare,
    shareApp,
  };
}
