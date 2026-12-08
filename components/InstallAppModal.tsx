import React, { useState, useEffect, useMemo } from 'react';
import { usePWAInstall } from '../utils/usePWAInstall';
import { Language, GuestTrialInfo } from '../types';
import { formatRemainingWindow, getPlanDisplayLabelFa, getPlanDisplayLabelEn } from '../services/guestTrialService';
import { 
    XIcon, 
    KheradyarIcon, 
    CheckIcon, 
    ComputerDesktopIcon, 
    DevicePhoneMobileIcon, 
    ArrowDownTrayIcon, 
    CheckCircleIcon,
    SparklesIcon,
    ArrowTopRightOnSquareIcon,
    ShieldCheckIcon
} from './Icons';
import FileSaver from 'file-saver';
import { getOfflineCacheStatus, warmOfflineCache, OfflineCacheStatus } from '../utils/appVersionUpdater';
import { getOfflineLegalCorpusMeta, syncLegalCorpusForOffline } from '../utils/legalCorpusEngine';
import { listVaultDocuments } from '../services/harveyDb';
import { getFilesFromDB, getAllCases, getUserChatState } from '../db';
import {
    getOfflinePromptQueue,
    removeOfflinePrompt,
    clearOfflinePromptQueue,
    probeServerConnectivity,
    OfflinePromptQueueItem,
    getOfflineAiPackMeta,
    installOfflineAiPack,
    buildCompressedOfflineAiPackage,
    checkOfflinePackDownloadEligibility,
    isOfflineSubscriptionValid,
    OfflineAiPackMeta,
} from '../services/offlineLegalEngine';

type ModalTab = 'install' | 'offline' | 'launcher';

interface InstallAppModalProps {
    isOpen: boolean;
    onClose: () => void;
    lang: Language;
    isMaster?: boolean;
    guestTrial?: GuestTrialInfo | null;
    userId?: string;
    personalLibraryCount?: number;
    initialTab?: ModalTab;
    onOpenLicenseModal?: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
    isOpen,
    onClose,
    lang,
    isMaster = false,
    guestTrial = null,
    userId,
    personalLibraryCount = 0,
    initialTab,
    onOpenLicenseModal,
}) => {
    const { 
        isInstallable, 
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
        install, 
        launchStandaloneWindow,
        openInMainTab,
        isOnline,
        isManualOffline,
        toggleOfflineMode,
    } = usePWAInstall();

    const detectMobileTarget = (): boolean => {
        if (isAndroid || isIOS) return true;
        if (typeof window === 'undefined') return false;
        return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth <= 768;
    };

    const [installStatus, setInstallStatus] = useState<'idle' | 'installing' | 'success'>('idle');
    const [activeTab, setActiveTab] = useState<ModalTab>(initialTab || 'install');
    const [osTab, setOsTab] = useState<'desktop' | 'mobile'>(() => (detectMobileTarget() ? 'mobile' : 'desktop'));
    const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const [showInstantOptions, setShowInstantOptions] = useState(false);
    const [offlineStatus, setOfflineStatus] = useState<OfflineCacheStatus | null>(null);
    const [corpusMeta, setCorpusMeta] = useState<{ count: number; syncedAt: number | null }>(() => getOfflineLegalCorpusMeta());
    const [aiPackMeta, setAiPackMeta] = useState<OfflineAiPackMeta>(() => getOfflineAiPackMeta());
    const [vaultDocsCount, setVaultDocsCount] = useState<number>(0);
    const [queuedPrompts, setQueuedPrompts] = useState<OfflinePromptQueueItem[]>(() => getOfflinePromptQueue(userId));
    const [isWarmingOffline, setIsWarmingOffline] = useState(false);

    // Selectable offline download options during installation & offline preparation
    const [downloadAiKnowledgePack, setDownloadAiKnowledgePack] = useState(true);
    const [downloadPersonalResourcesArchive, setDownloadPersonalResourcesArchive] = useState(true);

    const hasValidMonthlySubForOffline = isOfflineSubscriptionValid(guestTrial, isMaster);

    useEffect(() => {
        if (isOpen) {
            setOsTab(detectMobileTarget() ? 'mobile' : 'desktop');
            setDownloadError(null);
            getOfflineCacheStatus().then(setOfflineStatus).catch(() => {});
            setCorpusMeta(getOfflineLegalCorpusMeta());
            setAiPackMeta(getOfflineAiPackMeta());
            setQueuedPrompts(getOfflinePromptQueue(userId));
            if (userId) {
                listVaultDocuments(userId).then(docs => setVaultDocsCount(docs.length)).catch(() => {});
            }
            if (initialTab) {
                setActiveTab(initialTab);
            } else if (!isOnline) {
                setActiveTab('offline');
            }
        }
    }, [isOpen, isAndroid, isIOS, userId, isOnline, initialTab]);

    useEffect(() => {
        const refreshQueue = () => {
            setQueuedPrompts(getOfflinePromptQueue(userId));
        };
        window.addEventListener('kheradyar_offline_queue_changed', refreshQueue);
        return () => window.removeEventListener('kheradyar_offline_queue_changed', refreshQueue);
    }, [userId]);

    const executeSelectedOfflineDownloads = async (options?: {
        withAiPack?: boolean;
        withPersonalArchive?: boolean;
        silentIfAlreadyInstalled?: boolean;
    }) => {
        const withAi = options?.withAiPack ?? downloadAiKnowledgePack;
        const withArchive = options?.withPersonalArchive ?? downloadPersonalResourcesArchive;
        setDownloadError(null);

        if (withAi) {
            const eligibility = checkOfflinePackDownloadEligibility({
                guestTrial,
                isMaster,
                isOnlineNow: isOnline && !isManualOffline,
            });
            if (!eligibility.ok) {
                if (!options?.silentIfAlreadyInstalled) {
                    setDownloadError(lang === 'fa' ? eligibility.messageFa : eligibility.messageEn);
                }
                return false;
            }
        }

        setIsWarmingOffline(true);
        try {
            const serverReachable = isManualOffline ? false : await probeServerConnectivity();
            const nextStatus = await warmOfflineCache();
            setOfflineStatus(nextStatus);

            if (withAi) {
                const nextAiMeta = installOfflineAiPack();
                setAiPackMeta(nextAiMeta);
            }

            if (withAi || withArchive) {
                const [personalFiles, cases, chatState] =
                    withArchive && userId
                        ? await Promise.all([
                              getFilesFromDB(userId).catch(() => []),
                              getAllCases(userId).catch(() => []),
                              getUserChatState(userId).catch(() => undefined),
                          ])
                        : [[], [], undefined];

                const pkg = await buildCompressedOfflineAiPackage({
                    userId: userId || 'guest',
                    personalFiles,
                    chats: chatState?.chatSessions ? Object.values(chatState.chatSessions).flat() : [],
                    cases,
                    includeAiKnowledgePack: withAi,
                    includePersonalResources: withArchive,
                });
                FileSaver.saveAs(pkg.blob, pkg.filename);
                setCorpusMeta({ count: pkg.corpusCount, syncedAt: Date.now() });

                if (!options?.silentIfAlreadyInstalled) {
                    const sizeKb = Math.max(1, Math.round(pkg.blob.size / 1024));
                    setDownloadSuccess(
                        lang === 'fa'
                            ? `✅ فایل بسیار فشرده بسته آفلاین هوش مصنوعی (${pkg.filename} • ${sizeKb} کیلوبایت شامل ${pkg.corpusCount} ماده قانونی و ${pkg.aiPackEntriesCount} چارچوب + ${pkg.personalFilesCount} منبع شخصی) دانلود شد.`
                            : `✅ Compressed Offline AI Package (${pkg.filename} • ${sizeKb} KB: ${pkg.corpusCount} norms + ${pkg.aiPackEntriesCount} frameworks + ${pkg.personalFilesCount} library files) downloaded.`
                    );
                    setTimeout(() => setDownloadSuccess(null), 7000);
                }
                return true;
            } else if (!options?.silentIfAlreadyInstalled) {
                setDownloadSuccess(
                    lang === 'fa'
                        ? `✅ هسته برنامه و موتور PDF (${serverReachable ? 'با همگام‌سازی کامل' : 'محلی'}) آماده شد.`
                        : `✅ App Core & Local PDF Reader cached.`
                );
                setTimeout(() => setDownloadSuccess(null), 5000);
                return true;
            }
            return true;
        } catch (err: any) {
            setDownloadError(
                lang === 'fa'
                    ? `خطا در تولید فایل فشرده بسته آفلاین: ${err?.message || 'خطای نامشخص'}`
                    : `Failed to build compressed offline ZIP archive: ${err?.message || 'Unknown error'}`
            );
            return false;
        } finally {
            setIsWarmingOffline(false);
        }
    };

    const handlePrepareOfflineAssets = async () => {
        await executeSelectedOfflineDownloads({
            withAiPack: downloadAiKnowledgePack,
            withPersonalArchive: downloadPersonalResourcesArchive,
        });
    };

    const isRtl = lang === 'fa';
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

    if (!isOpen) return null;

    const handleInstallClick = async () => {
        setInstallStatus('installing');

        // Pre-warm cache & download selected Offline AI Knowledge Pack + Personal Resources Archive right during installation
        await executeSelectedOfflineDownloads({
            withAiPack: downloadAiKnowledgePack,
            withPersonalArchive: downloadPersonalResourcesArchive,
            silentIfAlreadyInstalled: true,
        });

        // 1. If native deferred prompt is available, trigger it
        if (isInstallable) {
            const success = await install();
            if (success) {
                setInstallStatus('success');
                setTimeout(() => {
                    onClose();
                }, 2000);
                return;
            }
        }

        // 2. If native prompt is not available, launch standalone window AND open the direct options panel
        setInstallStatus('idle');
        setShowInstantOptions(true);
        launchStandaloneWindow(currentOrigin);
    };

    const handleOpenForBrowserInstall = () => {
        openInMainTab(currentOrigin);
    };

    // Download Desktop Launcher file (.html) that launches KheradYar in clean standalone window
    const handleDownloadDesktopLauncher = () => {
        let safeAppUrl = currentOrigin;
        try {
            const parsed = new URL(currentOrigin);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                safeAppUrl = parsed.toString();
            }
        } catch {}
        const serializedSafeUrl = JSON.stringify(safeAppUrl).replace(/</g, '\\u003c');
        const htmlContent = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>خِرَدیار هوشمند - راه‌انداز مستقل</title>
  <style>
    body {
      background-color: #0f172a;
      color: #f8fafc;
      font-family: system-ui, -apple-system, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
      text-align: center;
    }
    .card {
      background: #1e293b;
      padding: 2.5rem;
      border-radius: 1.25rem;
      border: 1px solid #334155;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5);
      max-width: 440px;
    }
    h1 { color: #f59e0b; margin-top: 0; }
    p { color: #94a3b8; font-size: 0.95rem; line-height: 1.6; }
    .btn {
      display: inline-block;
      margin-top: 1.5rem;
      padding: 0.85rem 1.75rem;
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: #0f172a;
      font-weight: bold;
      text-decoration: none;
      border-radius: 0.75rem;
      box-shadow: 0 4px 6px -1px rgba(245, 158, 11, 0.3);
      cursor: pointer;
    }
  </style>
  <script>
    function launchStandalone() {
      var appUrl = ${serializedSafeUrl};
      var width = Math.min(1440, screen.availWidth - 40);
      var height = Math.min(900, screen.availHeight - 60);
      var left = (screen.availWidth - width) / 2;
      var top = (screen.availHeight - height) / 2;
      var win = window.open(
        appUrl, 
        'KheradYar_Standalone_App', 
        'popup=yes,width=' + width + ',height=' + height + ',left=' + left + ',top=' + top + ',menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes'
      );
      if (win) {
        window.close();
      } else {
        window.location.href = appUrl;
      }
    }
    window.onload = function() {
      setTimeout(launchStandalone, 500);
    };
  </script>
</head>
<body>
  <div class="card">
    <h1>خِرَدیار هوشمند</h1>
    <p>در حال باز کردن نرم‌افزار خردیار در پنجره مستقل اختصاصی...</p>
    <a href="#" onclick="launchStandalone(); return false;" class="btn">ورود فوری به نرم‌افزار</a>
  </div>
</body>
</html>`;

        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        FileSaver.saveAs(blob, 'KheradYar-Standalone-Launcher.html');
        setDownloadSuccess(isRtl ? 'فایل راه‌انداز رومیزی خردیار دانلود شد!' : 'Desktop launcher downloaded!');
        setTimeout(() => setDownloadSuccess(null), 3000);
    };

    // Download Windows Batch Launcher (.bat) that launches Edge/Chrome in --app mode
    const handleDownloadWindowsBat = () => {
        const batContent = `@echo off
chcp 65001 >nul
title KheradYar AI Desktop Launcher
echo ========================================================
echo   خِرَدیار هوشمند - در حال اجرای اپلیکیشن اختصاصی
echo ========================================================
start msedge --app="${currentOrigin}" || start chrome --app="${currentOrigin}" || start "" "${currentOrigin}"
exit
`;
        const blob = new Blob([batContent], { type: 'application/octet-stream' });
        FileSaver.saveAs(blob, 'Launch-KheradYar-App.bat');
        setDownloadSuccess(isRtl ? 'اسکریپت ویندوز دانلود شد!' : 'Windows batch launcher downloaded!');
        setTimeout(() => setDownloadSuccess(null), 3000);
    };

    // Download Native Windows .EXE Compiler Script (Generates KheradYar.exe locally using Windows built-in csc.exe)
    const handleDownloadExeCompiler = () => {
        const exeBuilderBat = `@echo off
chcp 65001 >nul
title KheradYar AI - Windows Native EXE Builder
color 0A
cls
echo ==============================================================================
echo           خِرَدیار هوشمند - تولیدکننده مستقیم فایل اجرایی ویندوز (EXE)
echo ==============================================================================
echo.
echo در حال آماده‌سازی و جستجوی کامپایلر رسمی دات‌نت ویندوز (Microsoft C# Compiler)...
echo.

set CSC=
if exist "%windir%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe" set CSC=%windir%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe
if not defined CSC if exist "%windir%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe" set CSC=%windir%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe

if not defined CSC (
    echo [!] کامپایلر داخلی دات‌نت یافت نشد. در حال ساخت شورتکات مستقیم روی دسکتاپ...
    start msedge --app="${currentOrigin}" || start chrome --app="${currentOrigin}" || start "" "${currentOrigin}"
    pause
    exit /b
)

set SRCDIR=%TEMP%\\kheradyar_build_%RANDOM%
mkdir "%SRCDIR%" 2>nul
set CSFILE=%SRCDIR%\\AppLauncher.cs

(
echo using System;
echo using System.Diagnostics;
echo namespace KheradYar {
echo   class Program {
echo     [STAThread]
echo     static void Main(^) {
echo       string target = "${currentOrigin}";
echo       try {
echo         ProcessStartInfo p = new ProcessStartInfo("msedge.exe", "--app=" + target^);
echo         p.UseShellExecute = true;
echo         Process.Start(p^);
echo       } catch {
echo         try {
echo           ProcessStartInfo p2 = new ProcessStartInfo("chrome.exe", "--app=" + target^);
echo           p2.UseShellExecute = true;
echo           Process.Start(p2^);
echo         } catch {
echo           Process.Start(new ProcessStartInfo(target^) { UseShellExecute = true }^);
echo         }
echo       }
echo     }
echo   }
echo }
) > "%CSFILE%"

echo در حال کامپایل فایل رسمی KheradYar.exe ...
"%CSC%" /target:winexe /nologo /out:"%~dp0KheradYar.exe" "%CSFILE%" >nul 2>&1
rmdir /s /q "%SRCDIR%" >nul 2>&1

if exist "%~dp0KheradYar.exe" (
    echo.
    echo ==============================================================================
    echo  [موفقیت] فایل اجرایی مستقل KheradYar.exe با موفقیت در همین پوشه تولید شد!
    echo ==============================================================================
    echo  ویژگی‌های فایل خروجی:
    echo  1. یک فایل اجرایی واقعی ویندوز (Windows Native Executable - .EXE)
    echo  2. بدون نیاز به نصب هیچ‌گونه نرم‌افزار جانبی یا پیش‌نیاز
    echo  3. اجرای مستقل در پنجره اختصاصی نرم‌افزاری بدون نوار ابزار یا آدرس‌بار
    echo  4. قابل حمل و کپی روی فلش‌مموری، صفحه دسکتاپ یا هر رایانه دیگر
    echo ==============================================================================
    echo.
    set /p RUN_NOW="آیا مایلید نرم‌افزار هم‌اکنون اجرا شود؟ (Y/N): "
    if /i "%RUN_NOW%"=="Y" start "" "%~dp0KheradYar.exe"
) else (
    echo.
    echo [اطلاع] کامپایل فایل با محدودیت مواجه شد، اما شورتکات مستقیم ایجاد می‌گردد.
    start "" "${currentOrigin}"
)
echo.
pause
`;
        const blob = new Blob([exeBuilderBat], { type: 'application/octet-stream' });
        FileSaver.saveAs(blob, 'Build-KheradYar-EXE.bat');
        setDownloadSuccess(isRtl ? 'اسکریپت ساخت فایل اجرایی KheradYar.exe دانلود شد!' : 'KheradYar.exe builder script downloaded!');
        setTimeout(() => setDownloadSuccess(null), 4000);
    };

    // Download Desktop Shortcut (.url) and Automatic Desktop Icon Installer (.bat) for Windows
    const handleCreateDesktopIcon = () => {
        // 1. Generate .url Windows Internet Shortcut file
        const urlContent = `[InternetShortcut]\r\nURL=${currentOrigin}\r\nIconIndex=0\r\nHotKey=0\r\n`;
        const blobUrl = new Blob([urlContent], { type: 'application/internet-shortcut' });
        FileSaver.saveAs(blobUrl, 'خردیار هوشمند.url');

        // 2. Automatic Desktop Shortcut Installer (.bat) creating native .lnk on %USERPROFILE%\Desktop
        // Automatically locates Chrome or Edge executable in standard Windows paths and creates a standalone app icon on Desktop
        const installerBat = `@echo off
chcp 65001 >nul
title افزودن آیکون خردیار هوشمند به دسکتاپ کامپیوتر
echo ========================================================================
echo   خِرَدیار هوشمند - افزودن آیکون مستقیم روی صفحه دسکتاپ کامپیوتر
echo ========================================================================
echo.

set BROWSER_PATH=
set BROWSER_ARGS=--app=${currentOrigin}

if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" set BROWSER_PATH=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe
if not defined BROWSER_PATH if exist "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" set BROWSER_PATH=%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe
if not defined BROWSER_PATH if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" set BROWSER_PATH=%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe

if not defined BROWSER_PATH if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" set BROWSER_PATH=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe
if not defined BROWSER_PATH if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" set BROWSER_PATH=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe

set SCRIPT="%TEMP%\\kheradyar_shortcut_%RANDOM%.vbs"
(
echo Set oWS = WScript.CreateObject("WScript.Shell"^)
echo sDesktop = oWS.SpecialFolders("Desktop"^)
echo sLinkFile = sDesktop ^& "\\خردیار هوشمند.lnk"
echo Set oLink = oWS.CreateShortcut(sLinkFile^)
if defined BROWSER_PATH (
echo oLink.TargetPath = "%BROWSER_PATH%"
echo oLink.Arguments = "%BROWSER_ARGS%"
echo oLink.IconLocation = "%BROWSER_PATH%,0"
) else (
echo oLink.TargetPath = "${currentOrigin}"
)
echo oLink.Description = "خردیار هوشمند - دستیار فوق‌تخصصی حقوقی و قضایی"
echo oLink.Save
) > %SCRIPT%

cscript /nologo %SCRIPT%
del %SCRIPT% >nul 2>&1

echo.
echo [OK] آیکون اپلیکیشن خردیار با موفقیت روی صفحه دسکتاپ شما اضافه شد!
echo از این پس می‌توانید مستقیماً با دو بار کلیک روی آیکون دسکتاپ وارد نرم‌افزار شوید.
echo.
pause
`;
        const blobBat = new Blob([installerBat], { type: 'application/octet-stream' });
        FileSaver.saveAs(blobBat, 'Create-Desktop-Icon.bat');
        setDownloadSuccess(isRtl ? 'آیکون دسکتاپ و فایل نصب خودکار روی صفحه دسکتاپ دانلود شدند!' : 'Desktop icon shortcut & auto-installer downloaded!');
        setTimeout(() => setDownloadSuccess(null), 4000);
    };

    // macOS Desktop / Dock Launcher (.webloc + .command)
    const handleCreateMacDesktopShortcut = () => {
        const weblocContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>URL</key>
    <string>${currentOrigin}</string>
</dict>
</plist>`;
        const blobWebloc = new Blob([weblocContent], { type: 'application/xml;charset=utf-8' });
        FileSaver.saveAs(blobWebloc, 'KheradYar.webloc');

        const commandScript = `#!/bin/bash
APP_URL="${currentOrigin}"
if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="$APP_URL"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="$APP_URL"
else
  open "$APP_URL"
fi
`;
        const blobCmd = new Blob([commandScript], { type: 'text/plain;charset=utf-8' });
        FileSaver.saveAs(blobCmd, 'KheradYar-Desktop.command');
        setDownloadSuccess(isRtl ? 'فایل میانبر دسکتاپ مک (webloc / command) دانلود شد! به دسکتاپ منتقل کنید.' : 'macOS desktop shortcut downloaded!');
        setTimeout(() => setDownloadSuccess(null), 4000);
    };

    // Linux Desktop Entry (.desktop)
    const handleCreateLinuxDesktopEntry = () => {
        const desktopEntry = `[Desktop Entry]
Version=1.0
Type=Application
Name=KheradYar AI
Name[fa]=خردیار هوشمند
Comment=Legal & Judicial AI Assistant
Exec=sh -c 'google-chrome --app="${currentOrigin}" || chromium --app="${currentOrigin}" || microsoft-edge --app="${currentOrigin}" || xdg-open "${currentOrigin}"'
Terminal=false
Categories=Office;Education;
`;
        const blobDesktop = new Blob([desktopEntry], { type: 'application/x-desktop;charset=utf-8' });
        FileSaver.saveAs(blobDesktop, 'KheradYar.desktop');
        setDownloadSuccess(isRtl ? 'فایل میانبر دسکتاپ لینوکس (KheradYar.desktop) دانلود شد!' : 'Linux desktop entry downloaded!');
        setTimeout(() => setDownloadSuccess(null), 4000);
    };

    // Unified Add-to-Computer-Desktop handler
    const handleAddToDesktop = async () => {
        if (isInstallable) {
            const success = await install();
            if (success) {
                setInstallStatus('success');
                setDownloadSuccess(isRtl ? 'اپلیکیشن با موفقیت نصب و به دسکتاپ / صفحه نمایش اضافه شد!' : 'App installed and added to Desktop!');
                setTimeout(() => onClose(), 2000);
                return;
            }
        }
        if (isMac) {
            handleCreateMacDesktopShortcut();
        } else if (isLinux) {
            handleCreateLinuxDesktopEntry();
        } else {
            handleCreateDesktopIcon();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4 animate-fadeIn">
            <div 
                className="relative w-full max-w-3xl bg-slate-900 border border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-slate-100"
                dir={isRtl ? 'rtl' : 'ltr'}
            >
                {/* Header Banner */}
                <div className="relative bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 p-4 sm:p-5 border-b border-amber-500/20 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <KheradyarIcon
                            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl"
                            expandable
                            lang={lang}
                        />
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-base sm:text-xl font-bold font-lalezar text-amber-300 truncate">
                                    {isRtl ? 'نصب اپلیکیشن خِرَدیار هوشمند' : 'Install KheradYar Application'}
                                </h2>
                                <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                    {isRtl ? '📱 کامپیوتر و موبایل (نسخه کاربر)' : '📱 PC & Mobile User App'}
                                </span>
                                <span className="hidden sm:inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                    {osTab === 'mobile'
                                        ? (isRtl ? '📱 حالت موبایل' : '📱 Mobile Mode')
                                        : (isRtl ? '💻 حالت دسکتاپ' : '💻 Desktop Mode')}
                                </span>
                            </div>
                            <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">
                                {isRtl
                                    ? 'نصب مستقل و ایمن روی گوشی موبایل و کامپیوتر + کتابخانه شخصی محلی روی دستگاه شما'
                                    : 'Install standalone on mobile or computer with your private local Personal Library'}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex-shrink-0"
                        title={isRtl ? 'بستن' : 'Close'}
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Navigation Tabs */}
                <div className="flex items-center gap-1 p-2 bg-slate-950/70 border-b border-slate-800 overflow-x-auto text-xs font-semibold">
                    <button
                        onClick={() => setActiveTab('install')}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
                            activeTab === 'install'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-bold'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                        }`}
                    >
                        <ArrowDownTrayIcon className="w-4 h-4 text-amber-400" />
                        <span>{isRtl ? 'نصب مستقیم نرم‌افزار' : 'Install Standalone App'}</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('offline')}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
                            activeTab === 'offline'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-bold'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                        }`}
                    >
                        <ShieldCheckIcon className="w-4 h-4 text-sky-400" />
                        <span>{isRtl ? 'قابلیت آفلاین و آماده‌سازی' : 'Offline Mode & Sync'}</span>
                        {queuedPrompts.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                                {queuedPrompts.length}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => setActiveTab('launcher')}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
                            activeTab === 'launcher'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-bold'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                        }`}
                    >
                        <ComputerDesktopIcon className="w-4 h-4 text-purple-400" />
                        <span>{isRtl ? 'راه‌انداز دسکتاپ' : 'Desktop Launcher'}</span>
                    </button>
                </div>

                {/* Notifications Banner */}
                {downloadSuccess && (
                    <div className="bg-emerald-950/85 border-b border-emerald-500/40 px-4 py-2.5 flex items-center gap-2 text-emerald-300 text-xs font-bold animate-fadeIn">
                        <CheckCircleIcon className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                        <span>{downloadSuccess}</span>
                    </div>
                )}

                {downloadError && (
                    <div className="bg-rose-950/90 border-b border-rose-500/50 px-4 py-3 flex items-center justify-between gap-3 text-rose-200 text-xs font-bold animate-fadeIn">
                        <span>⚠️ {downloadError}</span>
                        {onOpenLicenseModal && !hasValidMonthlySubForOffline && (
                            <button
                                type="button"
                                onClick={onOpenLicenseModal}
                                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex-shrink-0 cursor-pointer"
                            >
                                {isRtl ? 'خرید اشتراک / تمدید' : 'Buy / Renew Subscription'}
                            </button>
                        )}
                    </div>
                )}

                {/* Body Content */}
                <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-sm flex-1">

                    {/* TAB 1: DIRECT INSTALL */}
                    {activeTab === 'install' && (
                        <div className="space-y-4">
                            {/* App Running Status */}
                            {isStandalone || isInstalled ? (
                                <div className="p-4 bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex items-start gap-3 text-emerald-300">
                                    <CheckIcon className="w-6 h-6 flex-shrink-0 text-emerald-400 mt-0.5" />
                                    <div>
                                        <p className="font-bold text-sm text-emerald-200">
                                            {isRtl ? 'اپلیکیشن با موفقیت روی سیستم شما نصب شده و فعال است!' : 'Application is installed & operating in standalone mode!'}
                                        </p>
                                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                                            {isRtl 
                                                ? 'خردیار اکنون به عنوان یک برنامه مستقل (جدا از محیط مرورگر)، با پنجره و آیکون اختصاصی اجرا شده و تمام پایگاه داده محلی (IndexedDB) و اسناد کتابخانه شما در آن محفوظ است.' 
                                                : 'KheradYar runs as a standalone desktop app with dedicated window, no browser address bar, and full offline database preservation.'}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-4 bg-gradient-to-br from-amber-500/15 via-slate-800/80 to-blue-500/10 border border-amber-500/30 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
                                    <div className="space-y-1.5 text-center sm:text-right rtl:sm:text-right ltr:sm:text-left flex-1">
                                        <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                                {osTab === 'mobile'
                                                    ? (isRtl ? '📱 نصب نسخه موبایل روی گوشی' : '📱 Install Mobile Edition')
                                                    : (isRtl ? '💻 نصب نسخه کامپیوتر روی دسکتاپ' : '💻 Install Desktop Edition')}
                                            </span>
                                            {isInIframe && (
                                                <span className="text-[10px] text-amber-400 font-semibold bg-slate-900/80 px-2 py-0.5 rounded border border-slate-700">
                                                    {isRtl ? 'محیط پیش‌نمایش استودیو' : 'Preview Mode'}
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="text-base font-bold text-white">
                                            {osTab === 'mobile'
                                                ? (isRtl ? 'نصب مستقل و بهینه برای صفحه موبایل (۱ گوشی مجاز)' : 'Standalone Mobile App Install (1 Phone Quota)')
                                                : (isRtl ? 'نصب مستقل دسکتاپ در پنجره اختصاصی (۱ کامپیوتر مجاز)' : 'Standalone Desktop App Window (1 Computer Quota)')}
                                        </h3>
                                        <p className="text-xs text-slate-300 max-w-md leading-relaxed">
                                            {isRtl 
                                                ? 'به محض نصب، نسخه مخصوص همین دستگاه (موبایل یا کامپیوتر) فعال شده و اسناد کتابخانه داخلی شما در کنار مدل‌های هوش مصنوعی در دسترس خواهد بود.' 
                                                : 'Automatically installs the dedicated Mobile or Desktop experience with your local offline document library alongside AI engines.'}
                                        </p>
                                    </div>
                                    
                                    <div className="flex flex-col items-center gap-2 flex-shrink-0 w-full sm:w-auto">
                                        <button
                                            onClick={handleInstallClick}
                                            disabled={installStatus === 'installing' || isWarmingOffline}
                                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl shadow-lg shadow-amber-500/25 transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-sm disabled:opacity-60"
                                        >
                                            <ArrowDownTrayIcon className="w-5 h-5 text-slate-950" />
                                            <span>
                                                {installStatus === 'installing' || isWarmingOffline
                                                    ? (isRtl ? 'در حال نصب و دانلود بسته آفلاین...' : 'Installing & Downloading Offline Pack...')
                                                    : isInstallable
                                                        ? (isRtl ? 'نصب و دریافت منابع آفلاین انتخابی' : 'Install & Download Selected Offline Pack')
                                                        : (isRtl ? 'نصب فوری و دریافت بسته آفلاین' : 'Install Standalone + Offline Bundle')}
                                            </span>
                                        </button>
                                        <span className="text-[10px] text-amber-300/80 font-medium">
                                            {isRtl ? '✓ افزودن مستقیم به موبایل/دسکتاپ + دانلود بسته دانش هوش مصنوعی' : '✓ Add to Mobile/Desktop + Download AI Pack'}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Selectable Offline AI Knowledge Pack & Personal Resources Download Bundle during Install */}
                            <div className="p-4 bg-slate-950/85 border border-sky-500/35 rounded-xl space-y-3">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <h4 className="text-xs font-black text-sky-300 flex items-center gap-2">
                                        <ShieldCheckIcon className="w-4 h-4 text-sky-400 flex-shrink-0" />
                                        <span>
                                            {isRtl
                                                ? 'انتخاب منابع قابل دانلود هنگام نصب (برای استفاده آفلاین بدون اینترنت):'
                                                : 'Select Downloadable Offline Resources During Installation:'}
                                        </span>
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={() => void handlePrepareOfflineAssets()}
                                        disabled={isWarmingOffline}
                                        className="px-3 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-50"
                                    >
                                        {isWarmingOffline
                                            ? (isRtl ? 'در حال دانلود...' : 'Downloading...')
                                            : (isRtl ? '⬇️ دانلود مستقیم بسته‌های انتخابی' : '⬇️ Download Selected Packages Now')}
                                    </button>
                                </div>
                                <div className="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/45 text-[11px] text-amber-200 leading-relaxed space-y-0.5">
                                    <div className="font-black text-amber-300">
                                        {isRtl
                                            ? '⚠️ تذکر الزامی دریافت بسته دانش هوش مصنوعی آفلاین جمینای (.zip فشرده):'
                                            : '⚠️ Mandatory Conditions for Downloading the Compressed Offline Gemini AI Pack (.zip):'}
                                    </div>
                                    <div>
                                        {isRtl
                                            ? '۱) اتصال به اینترنت هنگام دریافت بسته الزامی است. ۲) اشتراک پولی فعال (۱، ۳، ۶ یا ۱۲ ماهه) خریداری و فعال شده باشد. ۳) ادامه استفاده آفلاین منوط به اعتبار اشتراک است.'
                                            : '1) Internet connection required during download. 2) Active paid subscription (1m/3m/6m/1y) required. 3) Continued offline usage requires an active subscription.'}
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                    <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/90 border border-emerald-500/30 opacity-90 cursor-default">
                                        <input type="checkbox" checked readOnly className="mt-0.5 accent-emerald-500" />
                                        <div className="space-y-0.5">
                                            <div className="font-bold text-emerald-300">{isRtl ? 'هسته برنامه و موتور PDF' : 'App Core & PDF Reader'}</div>
                                            <div className="text-[10px] text-slate-400">{isRtl ? 'اجرای کامل محیط نرم‌افزار و خواندن اسناد بدون اینترنت (الزامی)' : 'Full UI & local PDF/DOCX reader (Required)'}</div>
                                        </div>
                                    </label>
                                    <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-sky-400/60 cursor-pointer transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={downloadAiKnowledgePack}
                                            onChange={(e) => setDownloadAiKnowledgePack(e.target.checked)}
                                            className="mt-0.5 accent-sky-500"
                                        />
                                        <div className="space-y-0.5">
                                            <div className="font-bold text-white">{isRtl ? `بسته دانش هوش مصنوعی (نسخه ${aiPackMeta.version})` : `Offline AI Knowledge Pack (v${aiPackMeta.version})`}</div>
                                            <div className="text-[10px] text-slate-400">{isRtl ? `${aiPackMeta.entryCount} چارچوب + ${corpusMeta.count} ماده قانونی در فایل بسیار فشرده .zip` : `${aiPackMeta.entryCount} frameworks + ${corpusMeta.count} statutes (.zip)`}</div>
                                        </div>
                                    </label>
                                    <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-amber-400/60 cursor-pointer transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={downloadPersonalResourcesArchive}
                                            onChange={(e) => setDownloadPersonalResourcesArchive(e.target.checked)}
                                            className="mt-0.5 accent-amber-500"
                                        />
                                        <div className="space-y-0.5">
                                            <div className="font-bold text-amber-300">{isRtl ? 'بایگانی منابع شخصی شما' : 'Personal Resources Archive'}</div>
                                            <div className="text-[10px] text-slate-400">{isRtl ? `کتابخانه (${personalLibraryCount}) + مرکز اسناد (${vaultDocsCount}) + گفتگوها (.zip)` : `Library (${personalLibraryCount}) + Vault (${vaultDocsCount}) + Cases (.zip)`}</div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            {/* License, 2-Device Limit & Standalone Quota Summary */}
                            {!isMaster && (
                                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-emerald-500/35 space-y-2">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-2 text-xs font-black text-emerald-300">
                                            <ShieldCheckIcon className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                            <span>
                                                {isRtl
                                                    ? 'ضوابط نصب و اشتراک فعال روی دستگاه شما'
                                                    : 'Active Installation & Subscription Quota'}
                                            </span>
                                        </div>
                                        {guestTrial && (
                                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35">
                                                {isRtl
                                                    ? `${getPlanDisplayLabelFa(guestTrial.plan)} • اعتبار: ${formatRemainingWindow(guestTrial, 'fa')}`
                                                    : `${getPlanDisplayLabelEn(guestTrial.plan)} • ${formatRemainingWindow(guestTrial, 'en')}`}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-[11px] text-slate-300 leading-relaxed flex flex-wrap items-center gap-x-4 gap-y-1">
                                        {(() => {
                                            const devs = Array.isArray(guestTrial?.deviceIds) ? guestTrial!.deviceIds! : [];
                                            const desktopCount =
                                                guestTrial?.boundDevices?.desktopCount ??
                                                devs.filter((d) => !String(d).toUpperCase().startsWith('KY-MOB-')).length;
                                            const mobileCount =
                                                guestTrial?.boundDevices?.mobileCount ??
                                                devs.filter((d) => String(d).toUpperCase().startsWith('KY-MOB-')).length;
                                            return (
                                                <>
                                                    <span>
                                                        {isRtl
                                                            ? `💻 رایانه/لپ‌تاپ متصل: ${desktopCount} از ۱`
                                                            : `💻 Desktop bound: ${desktopCount}/1`}
                                                    </span>
                                                    <span>
                                                        {isRtl
                                                            ? `📱 موبایل متصل: ${mobileCount} از ۱`
                                                            : `📱 Mobile bound: ${mobileCount}/1`}
                                                    </span>
                                                </>
                                            );
                                        })()}
                                        {guestTrial?.email && (
                                            <span className="font-mono text-amber-300/90" dir="ltr">
                                                {guestTrial.email}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-slate-400 leading-relaxed">
                                        {isRtl
                                            ? 'امکانات آفلاین و دانلود بسته منابع هوش مصنوعی جمینای ویژه مشترکین دارای اشتراک پولی فعال (یک‌ماهه، سه‌ماهه، شش‌ماهه یا یک‌ساله) با حداکثر ۱ رایانه و ۱ موبایل برای هر اشتراک است.'
                                            : 'Offline capabilities and Offline Gemini AI resource pack downloads are exclusive to active Paid Subscribers (1m, 3m, 6m, or 1y) across up to 1 Desktop + 1 Mobile device.'}
                                    </p>
                                </div>
                            )}

                            {/* Active Standalone Launch Options (Revealed automatically or manually) */}
                            <div className="p-4 bg-slate-950/80 border border-amber-500/20 rounded-xl space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold text-amber-300 flex items-center gap-2">
                                        <SparklesIcon className="w-4 h-4 text-amber-400" />
                                        <span>{isRtl ? 'گزینه‌های افزودن به دسکتاپ و راه‌اندازی فوری:' : 'Add to Desktop & Instant Launch:'}</span>
                                    </h4>
                                    <span className="text-[11px] text-slate-400">
                                        {isRtl ? 'انتخاب روش دلخواه شما' : 'Choose your preferred mode'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {/* Pathway 1: Add Icon to Computer Desktop */}
                                    <button
                                        onClick={handleAddToDesktop}
                                        className="p-3 bg-slate-900/90 hover:bg-slate-850 border border-emerald-500/40 hover:border-emerald-400 rounded-xl text-right rtl:text-right ltr:text-left transition-all group flex flex-col justify-between"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <ComputerDesktopIcon className="w-5 h-5 text-emerald-400" />
                                                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-bold">
                                                    {isRtl ? 'دسکتاپ کامپیوتر' : 'Desktop'}
                                                </span>
                                            </div>
                                            <p className="font-bold text-xs text-white group-hover:text-emerald-300">
                                                {isRtl ? 'افزودن به صفحه دسکتاپ کامپیوتر' : 'Add to Computer Desktop'}
                                            </p>
                                            <p className="text-[11px] text-slate-400 leading-snug">
                                                {isRtl
                                                    ? 'ساخت و دانلود آیکون مستقیم روی دسکتاپ (ویندوز، مک و لینوکس)'
                                                    : 'Add direct app icon to your computer desktop (Win/Mac/Linux)'}
                                            </p>
                                        </div>
                                        <div className="mt-2 text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                                            <span>{isRtl ? 'افزودن به دسکتاپ ➔' : 'Add to Desktop ➔'}</span>
                                        </div>
                                    </button>

                                    {/* Pathway 2: Top-level Tab for Native Browser Install */}
                                    <button
                                        onClick={handleOpenForBrowserInstall}
                                        className="p-3 bg-slate-900/90 hover:bg-slate-850 border border-slate-700/80 hover:border-amber-500/40 rounded-xl text-right rtl:text-right ltr:text-left transition-all group flex flex-col justify-between"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <ArrowTopRightOnSquareIcon className="w-5 h-5 text-blue-400" />
                                                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-bold">کروم / اج</span>
                                            </div>
                                            <p className="font-bold text-xs text-white group-hover:text-amber-300">
                                                {isRtl ? 'نصب مستقیم مرورگر روی صفحه' : 'Open for Browser Install'}
                                            </p>
                                            <p className="text-[11px] text-slate-400 leading-snug">
                                                {isRtl ? 'باز کردن در برگه اصلی جهت فعال‌شدن دکمه نصب (+) و افزودن به صفحه نمایش' : 'Activates browser address bar install (+) icon'}
                                            </p>
                                        </div>
                                        <div className="mt-2 text-[10px] text-blue-400 font-bold flex items-center gap-1">
                                            <span>{isRtl ? 'باز کردن برگه ➔' : 'Open Tab ➔'}</span>
                                        </div>
                                    </button>

                                    {/* Pathway 3: Popup Standalone Window */}
                                    <button
                                        onClick={() => launchStandaloneWindow(currentOrigin)}
                                        className="p-3 bg-slate-900/90 hover:bg-slate-850 border border-slate-700/80 hover:border-amber-500/40 rounded-xl text-right rtl:text-right ltr:text-left transition-all group flex flex-col justify-between"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <ArrowDownTrayIcon className="w-5 h-5 text-purple-400" />
                                                <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-bold">۱ کلیک</span>
                                            </div>
                                            <p className="font-bold text-xs text-white group-hover:text-amber-300">
                                                {isRtl ? 'اجرا در پنجره مستقل' : 'Standalone Window'}
                                            </p>
                                            <p className="text-[11px] text-slate-400 leading-snug">
                                                {isRtl ? 'باز شدن فوری در پنجره مجزا و بدون نوار ابزار مرورگر' : 'Clean window without browser address bars'}
                                            </p>
                                        </div>
                                        <div className="mt-2 text-[10px] text-amber-400 font-bold flex items-center gap-1">
                                            <span>{isRtl ? 'اجرای فوری ➔' : 'Launch Now ➔'}</span>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Preservation Guarantee Checklist */}
                            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                                    <SparklesIcon className="w-4 h-4 text-amber-400" />
                                    <span>{isRtl ? 'تضمین حفظ ۱۰۰٪ امکانات و پایگاه داده در نسخه اپلیکیشن' : '100% Feature Preservation Guarantee'}</span>
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                                    <div className="flex items-center gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
                                        <span>{isRtl ? 'پایگاه داده IndexedDB و کتب کتابخانه شخصی' : 'Offline IndexedDB & Personal Library'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
                                        <span>{isRtl ? 'تمامی ابزارها، ویزاردها و دستیارهای پژوهشی' : 'All tools, wizards, and research engines'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
                                        <span>{isRtl ? 'حفظ کامل پرونده‌ها، جلسات و مستندات' : 'Preserved case files & conversation history'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
                                        <span>{isRtl ? 'موتور سنتز صوتی فارسی و خوانش احکام' : 'Persian text-to-speech voice synthesis'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* OS Manual Guides */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                    <span className="text-xs font-bold text-slate-400">
                                        {isRtl ? 'راهنمای نصب بر اساس مرورگر و دستگاه:' : 'Installation Guide by Device:'}
                                    </span>
                                    <div className="flex gap-1 bg-slate-800/80 p-1 rounded-lg">
                                        <button
                                            onClick={() => setOsTab('desktop')}
                                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-colors ${osTab === 'desktop' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                                        >
                                            <ComputerDesktopIcon className="w-3.5 h-3.5" />
                                            <span>{isRtl ? 'کامپیوتر (ویندوز / مک)' : 'Desktop'}</span>
                                        </button>
                                        <button
                                            onClick={() => setOsTab('mobile')}
                                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-colors ${osTab === 'mobile' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                                        >
                                            <DevicePhoneMobileIcon className="w-3.5 h-3.5" />
                                            <span>{isRtl ? 'موبایل و تبلت' : 'Mobile'}</span>
                                        </button>
                                    </div>
                                </div>

                                {osTab === 'desktop' ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
                                        <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl space-y-1">
                                            <p className="font-bold text-white flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">۱</span>
                                                <span>{isRtl ? 'گوگل کروم یا مایکروسافت اج (ویندوز / مک)' : 'Chrome / Edge on Desktop'}</span>
                                            </p>
                                            <p className="text-slate-300 leading-relaxed">
                                                {isRtl 
                                                    ? 'در نوار آدرس مرورگر روی آیکون کوچک «نصب اپلیکیشن» (Install) یا منوی سه‌نقطه ⬅️ Save and share ⬅️ Install KheradYar کلیک فرمایید.'
                                                    : 'In address bar, click the Install App icon or Menu ⬅️ Save and Share ⬅️ Install KheradYar.'}
                                            </p>
                                        </div>

                                        <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl space-y-1">
                                            <p className="font-bold text-white flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">۲</span>
                                                <span>{isRtl ? 'سافاری در سیستم‌عامل مک (macOS Safari)' : 'Safari on macOS Sonoma+'}</span>
                                            </p>
                                            <p className="text-slate-300 leading-relaxed">
                                                {isRtl 
                                                    ? 'از نوار منوی بالای صفحه، روی File کلیک کرده و گزینه "Add to Dock" را بزنید تا برنامه در داک مک مانند نرم‌افزار نیتیو سنجاق شود.' 
                                                    : 'Click File in top bar ⬅️ Add to Dock to place KheradYar directly in macOS Dock.'}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
                                        <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl space-y-1">
                                            <p className="font-bold text-white flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold">🤖</span>
                                                <span>{isRtl ? 'گوشی‌های اندروید (Android Chrome)' : 'Android Chrome'}</span>
                                            </p>
                                            <p className="text-slate-300 leading-relaxed">
                                                {isRtl 
                                                    ? 'منوی ۳ نقطه در بالای کروم را لمس کرده و گزینه "Install app" یا "افزودن به صفحه اصلی" را بزنید.' 
                                                    : 'Tap 3-dots in Chrome ⬅️ Install App / Add to Home Screen.'}
                                            </p>
                                        </div>

                                        <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl space-y-1">
                                            <p className="font-bold text-white flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold">🍏</span>
                                                <span>{isRtl ? 'آیفون و آیپد (iOS Safari)' : 'iPhone & iPad Safari'}</span>
                                            </p>
                                            <p className="text-slate-300 leading-relaxed">
                                                {isRtl 
                                                    ? 'در پایین سافاری دکمه اشتراک (Share) را لمس کرده و گزینه "Add to Home Screen" را انتخاب فرمایید.' 
                                                    : 'Tap Share button in Safari ⬅️ Add to Home Screen.'}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 2: DESKTOP LAUNCHER */}
                    {activeTab === 'launcher' && (
                        <div className="space-y-4">
                            <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
                                <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                                    <ComputerDesktopIcon className="w-5 h-5 text-purple-400" />
                                    <span>{isRtl ? 'راه‌انداز مستقل رومیزی (Desktop Launcher)' : 'Standalone Desktop Launcher'}</span>
                                </h3>
                                <p className="text-xs text-slate-300 leading-relaxed">
                                    {isRtl 
                                        ? 'این فایل‌ها به شما و همکارانتان اجازه می‌دهند بدون نیاز به حفظ کردن آدرس اینترنتی یا باز کردن مرورگر، با یک کلیک خردیار را در پنجره تمیز و اختصاصی مانند نرم‌افزارهای دسکتاپ اجرا کنید.'
                                        : 'These launcher files allow you and your colleagues to launch KheradYar directly in a clean dedicated app window with a single click.'}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Windows Native EXE Builder */}
                                <div className="p-4 bg-gradient-to-br from-amber-500/10 via-slate-950 to-slate-900 border border-amber-500/40 rounded-xl space-y-3 flex flex-col justify-between shadow-lg">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-bold text-amber-300 text-xs flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">EXE</span>
                                                <span>{isRtl ? 'تولید فایل اجرایی ویندوز (KheradYar.exe)' : 'Native Windows EXE Builder'}</span>
                                            </h4>
                                            <span className="text-[10px] font-bold text-amber-300 bg-amber-950 px-2 py-0.5 rounded border border-amber-500/30">.exe</span>
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            {isRtl 
                                                ? 'کامپایل مستقیم فایل رسمی KheradYar.exe در کامپیوتر شما با استفاده از کامپایلر رسمی داخلی ویندوز (csc.exe)؛ بدون نیاز به نصب هیچ‌گونه نرم‌افزار اضافی.' 
                                                : 'Compiles a real native KheradYar.exe on your Windows PC in 2 seconds using the built-in Microsoft C# compiler.'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleDownloadExeCompiler}
                                        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md"
                                    >
                                        <ArrowDownTrayIcon className="w-4 h-4 text-slate-950" />
                                        <span>{isRtl ? 'دریافت اسکریپت تولید KheradYar.exe' : 'Download EXE Builder'}</span>
                                    </button>
                                </div>

                                {/* Desktop Shortcut Installer */}
                                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-bold text-white text-xs flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">LNK</span>
                                                <span>{isRtl ? 'ساخت آیکون مستقیم روی دسکتاپ' : 'Direct Desktop Icon (.lnk)'}</span>
                                            </h4>
                                            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded">.lnk / .url</span>
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            {isRtl 
                                                ? 'قرار دادن خودکار آیکون شیک و رسمی نرم‌افزار خردیار بر روی دسکتاپ ویندوز جهت دسترسی سریع روزانه.' 
                                                : 'Instantly places a clean KheradYar shortcut icon on your Windows desktop for 1-click access.'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleCreateDesktopIcon}
                                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-emerald-600/30 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                    >
                                        <ArrowDownTrayIcon className="w-4 h-4 text-emerald-300" />
                                        <span>{isRtl ? 'ایجاد آیکون روی دسکتاپ' : 'Create Desktop Icon'}</span>
                                    </button>
                                </div>

                                {/* HTML Standalone Launcher */}
                                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-bold text-white text-xs flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">HTML</span>
                                                <span>{isRtl ? 'راه‌انداز سبک پرتابل (تمام سیستم‌عامل‌ها)' : 'Universal Portable Launcher'}</span>
                                            </h4>
                                            <span className="text-[10px] font-bold text-purple-300 bg-purple-950 px-2 py-0.5 rounded">.html</span>
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            {isRtl 
                                                ? 'فایل سبک قابل اجرا روی ویندوز، مک و لینوکس بدون نیاز به تنظیمات، بازکننده برنامه در پنجره اختصاصی.' 
                                                : 'Lightweight launcher for Windows, macOS, and Linux opening in a dedicated window.'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleDownloadDesktopLauncher}
                                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-purple-600/30 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                    >
                                        <ArrowDownTrayIcon className="w-4 h-4 text-purple-300" />
                                        <span>{isRtl ? 'دانلود راه‌انداز HTML' : 'Download HTML Launcher'}</span>
                                    </button>
                                </div>

                                {/* Windows Batch Launcher */}
                                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-bold text-white text-xs flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">BAT</span>
                                                <span>{isRtl ? 'اسکریپت ویندوز (Edge/Chrome App)' : 'Windows App Launcher (BAT)'}</span>
                                            </h4>
                                            <span className="text-[10px] font-bold text-blue-300 bg-blue-950 px-2 py-0.5 rounded">.bat</span>
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            {isRtl 
                                                ? 'اجرای فوری در وضعیت اختصاصی دسکتاپ بدون نوار آدرس و بدون ایجاد سربار پردازشی.' 
                                                : 'Runs instantly in dedicated desktop app mode with zero overhead.'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleDownloadWindowsBat}
                                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-blue-600/30 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                    >
                                        <ArrowDownTrayIcon className="w-4 h-4 text-blue-300" />
                                        <span>{isRtl ? 'دانلود اسکریپت ویندوز (BAT)' : 'Download Windows BAT'}</span>
                                    </button>
                                </div>

                                {/* macOS Desktop Shortcut */}
                                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-bold text-white text-xs flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-lg bg-slate-500/20 text-slate-200 flex items-center justify-center font-bold text-xs">MAC</span>
                                                <span>{isRtl ? 'افزودن میانبر به دسکتاپ مک (macOS)' : 'macOS Desktop Shortcut'}</span>
                                            </h4>
                                            <span className="text-[10px] font-bold text-slate-300 bg-slate-800 px-2 py-0.5 rounded">.webloc / .command</span>
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            {isRtl 
                                                ? 'فایل میانبر اختصاصی مک جهت قرار دادن روی دسکتاپ (Desktop) یا داک (Dock) برای اجرای تک‌کلیک.' 
                                                : 'Dedicated macOS shortcut to place on Desktop or Dock.'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleCreateMacDesktopShortcut}
                                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-slate-700/60 hover:bg-slate-700 text-slate-100 border border-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                    >
                                        <ArrowDownTrayIcon className="w-4 h-4 text-slate-200" />
                                        <span>{isRtl ? 'دانلود میانبر دسکتاپ مک' : 'Download macOS Shortcut'}</span>
                                    </button>
                                </div>

                                {/* Linux Desktop Entry */}
                                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-bold text-white text-xs flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center font-bold text-xs">LNX</span>
                                                <span>{isRtl ? 'افزودن به دسکتاپ لینوکس (.desktop)' : 'Linux Desktop Icon (.desktop)'}</span>
                                            </h4>
                                            <span className="text-[10px] font-bold text-orange-300 bg-orange-950 px-2 py-0.5 rounded">.desktop</span>
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            {isRtl 
                                                ? 'فایل استاندارد XDG برای افزودن مستقیم آیکون برنامه به دسکتاپ و منوی برنامه‌های لینوکس.' 
                                                : 'Standard XDG launcher for Linux Desktop and app menu.'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleCreateLinuxDesktopEntry}
                                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-orange-600/30 hover:bg-orange-600/40 text-orange-200 border border-orange-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                    >
                                        <ArrowDownTrayIcon className="w-4 h-4 text-orange-300" />
                                        <span>{isRtl ? 'دانلود آیکون دسکتاپ لینوکس' : 'Download .desktop File'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB: OFFLINE READINESS & CAPABILITIES */}
                    {activeTab === 'offline' && (
                        <div className="space-y-4">
                            {/* Mandatory 3-Point Prominent On-Screen Notice */}
                            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/75 via-slate-950 to-rose-950/40 border-2 border-amber-400/70 shadow-lg space-y-2">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <h3 className="text-xs sm:text-sm font-black text-amber-300 flex items-center gap-2">
                                        <span>⚠️</span>
                                        <span>
                                            {isRtl
                                                ? 'تذکر مهم و شرایط دریافت و استفاده از بسته آفلاین هوش مصنوعی:'
                                                : 'Important Mandatory Requirements for Offline AI Package:'}
                                        </span>
                                    </h3>
                                    {onOpenLicenseModal && !hasValidMonthlySubForOffline && (
                                        <button
                                            type="button"
                                            onClick={onOpenLicenseModal}
                                            className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] cursor-pointer shadow-sm"
                                        >
                                            {isRtl ? 'خرید اشتراک / تمدید' : 'Buy / Renew Subscription'}
                                        </button>
                                    )}
                                </div>
                                <ol className="space-y-1 text-xs text-amber-100 leading-relaxed list-decimal list-inside font-semibold">
                                    <li>
                                        {isRtl
                                            ? 'اولاً: برای دریافت و دانلود این بسته آفلاین جمینای، اتصال پایدار به اینترنت فراهم باشد.'
                                            : 'First: An active internet connection must be available when downloading the offline Gemini AI package.'}
                                    </li>
                                    <li>
                                        {isRtl
                                            ? 'ثانیاً: اشتراک پولی معتبر (۱ ماهه، ۳ ماهه، ۶ ماهه یا ۱ ساله) خریداری و فعال شده باشد.'
                                            : 'Second: An active paid subscription (1, 3, 6, or 12 months) must be active.'}
                                    </li>
                                    <li>
                                        {isRtl
                                            ? 'ثالثاً: ادامه استفاده از نسخه آفلاین منوط به تمدید و اعتبار اشتراک پولی شماست.'
                                            : 'Third: Continued offline usage requires maintaining an active paid subscription.'}
                                    </li>
                                </ol>
                            </div>

                            {/* Prominent 1-Click Online / Offline Mode Switch Card */}
                            <div className="p-4 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/35 border border-amber-500/40 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className={`w-3 h-3 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
                                        <h3 className="text-sm font-black text-white">
                                            {!isOnline
                                                ? (isManualOffline
                                                    ? (isRtl ? 'حالت آفلاین تک‌کلیک فعال است' : '1-Click Manual Offline Mode is ON')
                                                    : (isRtl ? 'اتصال اینترنت قطع است (حالت آفلاین خودکار فعال)' : 'Network Disconnected (Offline Mode Active)'))
                                                : (isRtl ? 'وضعیت آنلاین برقرار است' : 'Currently Online')}
                                        </h3>
                                    </div>
                                    <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                                        {isRtl
                                            ? 'پس از دانلود بسته فشرده زیر، با یک کلیک می‌توانید اپلیکیشن را وارد حالت آفلاین کنید تا بدون مصرف اینترنت از بسته دانش هوش مصنوعی محلی، کتابخانه شخصی و مرکز اسناد استفاده نمایید.'
                                            : 'Switch immediately between Cloud Online mode and 1-Click Offline mode running entirely on your device.'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    disabled={!hasValidMonthlySubForOffline && isOnline}
                                    onClick={() => {
                                        if (isOnline && !hasValidMonthlySubForOffline) {
                                            setDownloadError(
                                                isRtl
                                                    ? 'فعال‌سازی حالت آفلاین منوط به خرید و اعتبار اشتراک پولی فعال (۱ تا ۱۲ ماهه) است.'
                                                    : 'Offline mode requires an active paid subscription.'
                                            );
                                            return;
                                        }
                                        void toggleOfflineMode();
                                    }}
                                    className={`px-4 py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer flex-shrink-0 shadow-lg border disabled:opacity-50 ${
                                        !isOnline
                                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300'
                                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                                    }`}
                                >
                                    {!isOnline
                                        ? (isRtl ? '🌐 بازگشت تک‌کلیک به حالت آنلاین' : '🌐 1-Click Switch Online')
                                        : (isRtl ? '📡 فعال‌سازی حالت آفلاین' : '📡 Enable Offline Mode')}
                                </button>
                            </div>

                            {/* Downloadable Compressed Offline AI Package Controls */}
                            <div className="p-4 bg-gradient-to-br from-sky-950/60 via-slate-900 to-emerald-950/40 border border-sky-500/35 rounded-2xl space-y-3">
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                    <div className="space-y-1">
                                        <h3 className="text-sm font-black text-white">
                                            {isRtl ? 'دانلود بسته آفلاین منابع هوش مصنوعی جمینای (فایل فشرده .zip)' : 'Download Compressed Offline Gemini AI Resources (.zip)'}
                                        </h3>
                                        <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                                            {isRtl
                                                ? 'تمامی منابع هوش مصنوعی جمینای موجود تا لحظه انتخاب (چارچوب‌های دکتری و قضایی + مخزن قوانین و آراء تا ۵۰۰۰ مورد + جریان‌های کاری) همراه با منابع شخصی انتخابی، به صورت یک فایل بسیار فشرده .zip (سطح فشرده‌سازی ۹) آماده دانلود می‌شود.'
                                                : 'Packages ALL Gemini AI knowledge frameworks, complete verified legal corpus, playbooks/workflows, and selected personal resources up to this moment into a single maximum-compression .zip file.'}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handlePrepareOfflineAssets}
                                        disabled={isWarmingOffline}
                                        className="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-black text-xs transition-all cursor-pointer flex-shrink-0 shadow-lg"
                                    >
                                        {isWarmingOffline
                                            ? (isRtl ? 'در حال فشرده‌سازی و دانلود .zip...' : 'Compressing & Downloading .zip...')
                                            : (isRtl ? '⬇️ دانلود بسته آفلاین منابع جمینای (.zip)' : '⬇️ Download Offline Gemini Pack (.zip)')}
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-sky-500/50 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={downloadAiKnowledgePack}
                                            onChange={(e) => setDownloadAiKnowledgePack(e.target.checked)}
                                            className="accent-sky-500"
                                        />
                                        <span className="text-slate-200 font-bold">
                                            {isRtl
                                                ? `تمام منابع هوش مصنوعی (نسخه ${aiPackMeta.version} • ${aiPackMeta.entryCount} چارچوب + ${corpusMeta.count} قانون و رویه)`
                                                : `All AI Knowledge Resources (v${aiPackMeta.version} • ${aiPackMeta.entryCount} frameworks + ${corpusMeta.count} norms)`}
                                        </span>
                                    </label>
                                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-amber-500/50 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={downloadPersonalResourcesArchive}
                                            onChange={(e) => setDownloadPersonalResourcesArchive(e.target.checked)}
                                            className="accent-amber-500"
                                        />
                                        <span className="text-amber-300 font-bold">
                                            {isRtl
                                                ? `ضمائم منابع شخصی داخل فایل فشرده (کتابخانه، مرکز اسناد، پرونده‌ها)`
                                                : `Include Personal Resources Inside .zip (Library, Vault, Cases)`}
                                        </span>
                                    </label>
                                </div>
                            </div>

                            {/* Live Offline Storage Telemetry Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                                <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1">
                                    <div className="text-[10px] text-slate-400">{isRtl ? 'Service Worker و کش' : 'SW & App Cache'}</div>
                                    <div className={`font-black ${offlineStatus?.serviceWorkerActive ? 'text-emerald-400' : 'text-amber-400'}`}>
                                        {offlineStatus?.serviceWorkerActive
                                            ? (isRtl ? `فعال (${offlineStatus.cacheEntriesCount} فایل)` : `Active (${offlineStatus.cacheEntriesCount} assets)`)
                                            : (isRtl ? 'در حال ثبت / آماده' : 'Pending / Ready')}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1">
                                    <div className="text-[10px] text-slate-400">{isRtl ? 'بسته دانش AI آفلاین' : 'Offline AI Pack'}</div>
                                    <div className="font-black text-emerald-300">
                                        {isRtl ? `نسخه ${aiPackMeta.version}` : `v${aiPackMeta.version} Ready`}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1">
                                    <div className="text-[10px] text-slate-400">{isRtl ? 'مخزن منقح قوانین' : 'Offline Legal Corpus'}</div>
                                    <div className="font-black text-sky-300">
                                        {isRtl ? `${corpusMeta.count} ماده و اصل` : `${corpusMeta.count} Norms`}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1">
                                    <div className="text-[10px] text-slate-400">{isRtl ? 'کتب کتابخانه شخصی' : 'Local Personal Library'}</div>
                                    <div className="font-black text-amber-300">
                                        {isRtl ? `${personalLibraryCount} منبع` : `${personalLibraryCount} Files`}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1">
                                    <div className="text-[10px] text-slate-400">{isRtl ? 'مرکز اسناد (IndexedDB)' : 'Local Document Vault'}</div>
                                    <div className="font-black text-purple-300">
                                        {isRtl ? `${vaultDocsCount} سند` : `${vaultDocsCount} Docs`}
                                    </div>
                                </div>
                            </div>

                            {/* Honest Offline Capability Matrix */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-500/30 space-y-2">
                                    <h4 className="font-black text-emerald-300 flex items-center gap-1.5">
                                        <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
                                        <span>{isRtl ? 'قابلیت‌های ۱۰۰٪ فعال در حالت آفلاین:' : 'Available 100% Offline:'}</span>
                                    </h4>
                                    <ul className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed list-disc list-inside">
                                        <li>{isRtl ? 'تحلیل آفلاین بر پایه بسته دانش حقوقی + مخزن قوانین + کتابخانه شخصی + اسناد خزانه' : 'Offline AI Knowledge Pack + Verified Corpus + Personal Library & Vault retrieval'}</li>
                                        <li>{isRtl ? 'اجرای آفلاین جدول مرور، ویرایشگر استانداردها، مقایسه دو نسخه و هوش پرونده در فرامیز سازمانی' : 'Offline Enterprise Workbench: Review Table, Playbook Redliner, Blackline & Matter Intelligence'}</li>
                                        <li>{isRtl ? 'تمامی ویزاردهای چندمرحله‌ای، پرونده‌ها، فیش‌های پژوهشی و ممیزی استنادات' : 'All multi-step interactive wizards, cases, flashcards & citation auditing'}</li>
                                        <li>{isRtl ? 'بارگذاری، دسته‌بندی و استخراج متن فایل‌های PDF، Word و متنی جدید روی دستگاه' : 'Upload, categorize & parse new PDF/DOCX/TXT files locally'}</li>
                                        <li>{isRtl ? 'خروجی Word / PDF / Markdown و پشتیبان کامل JSON' : 'DOCX / PDF / Markdown export & full local JSON backup'}</li>
                                    </ul>
                                </div>

                                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                                    <h4 className="font-black text-amber-300">
                                        {isRtl ? 'بخش‌های نیازمند اتصال اینترنت (هوش مصنوعی ابری):' : 'Requires Internet Connection (Cloud AI):'}
                                    </h4>
                                    <ul className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed list-disc list-inside">
                                        <li>{isRtl ? 'نگارش زاینده فوق‌تخصصی و استدلال آزاد با مدل Gemini 4 Hydrogen' : 'Deep generative writing & free-form synthesis via Gemini 4 Hydrogen'}</li>
                                        <li>{isRtl ? 'جستجوی زنده وب و پایگاه‌های حقوقی بین‌المللی (Google Search)' : 'Live web & international legal portal search grounding'}</li>
                                        <li>{isRtl ? 'دیوان آوای دادرسی زنده و تحلیل صوتی/تصویری ابری' : 'Live Voice Courtroom & cloud multimedia vision/audio'}</li>
                                        <li>{isRtl ? 'تحلیل عمیق هوش مصنوعی ابری فایل‌های تازه افزوده‌شده (در صف بررسی مجدد)' : 'Deep cloud AI indexing of newly added offline books (via Re-analyze)'}</li>
                                    </ul>
                                </div>
                            </div>

                            {/* Offline Prompt Queue */}
                            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="text-xs font-black text-amber-300">
                                        {isRtl ? `صف درخواست‌های ثبت‌شده در حالت آفلاین (${queuedPrompts.length})` : `Offline Prompt Queue (${queuedPrompts.length})`}
                                    </h4>
                                    {queuedPrompts.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                clearOfflinePromptQueue(userId);
                                                setQueuedPrompts([]);
                                            }}
                                            className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                                        >
                                            {isRtl ? 'پاک‌سازی صف' : 'Clear Queue'}
                                        </button>
                                    )}
                                </div>
                                {queuedPrompts.length === 0 ? (
                                    <p className="text-[11px] text-slate-400">
                                        {isRtl
                                            ? 'در حال حاضر درخواستی در صف آفلاین نیست. هر پرسشی که هنگام قطعی اینترنت ارسال کنید، علاوه بر جستجوی محلی، برای اجرای ابری بعدی در اینجا ذخیره می‌شود.'
                                            : 'No queued prompts yet. Queries submitted offline run local search immediately and queue here for cloud follow-up.'}
                                    </p>
                                ) : (
                                    <div className="space-y-2 max-h-48 overflow-y-auto">
                                        {queuedPrompts.map((item) => (
                                            <div key={item.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start justify-between gap-3">
                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="text-[10px] text-slate-400">
                                                        {item.toolTitle || item.toolKey || 'Chat'} • {item.jurisdiction || 'Iran'}
                                                    </div>
                                                    <p className="text-xs text-slate-200 line-clamp-2">{item.prompt}</p>
                                                </div>
                                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            navigator.clipboard?.writeText(item.prompt);
                                                            setDownloadSuccess(isRtl ? 'متن درخواست کپی شد.' : 'Prompt copied.');
                                                            setTimeout(() => setDownloadSuccess(null), 2000);
                                                        }}
                                                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 cursor-pointer"
                                                    >
                                                        {isRtl ? 'کپی' : 'Copy'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            removeOfflinePrompt(item.id);
                                                            setQueuedPrompts(getOfflinePromptQueue(userId));
                                                        }}
                                                        className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-[10px] text-rose-300 cursor-pointer"
                                                    >
                                                        {isRtl ? 'حذف' : 'Remove'}
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                </div>

                {/* Footer Modal Controls */}
                <div className="p-3.5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                        <span>{isRtl ? 'خِرَدیار هوشمند • نسخه دائمی و مستقل' : 'KheradYar • Standalone Application'}</span>
                    </div>
                    <button
                        onClick={onClose}
                        className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors font-semibold"
                    >
                        {isRtl ? 'بستن پنجره' : 'Close'}
                    </button>
                </div>
            </div>
        </div>
    );
};
