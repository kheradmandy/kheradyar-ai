
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Language, SharedFileState, Theme, ResponseMode, ArchivedItem, ToolKey, User, UserChatState, HistoryState, PendingFollowUpAction, SubToolKey, Chat, Message, Role, StoredFile, AgentMode, HubToolContent, SubToolContent, MultimediaAnalysisState, Case, ResponseLanguage, InputDocumentLanguage } from './types';
import { siteContent } from './content';
import AgentModeSelector from './components/AgentModeSelector';
import { ChatSection } from './components/ChatSection';
import { extractTextFromFile } from './utils/fileExtractor';
import { toolGroups, LEGAL_RESEARCH_TOOLS, JUDICIAL_RESEARCH_TOOLS, countries } from './constants';
import { saveFileToDB, getFilesFromDB, deleteFileFromDB, getUserChatState, saveUserChatState, updateFileTextContentInDB, updateFileActivityInDB, updateMultipleFilesActivityInDB, updateFileAnalysisInDB, updateFileProcessingStateInDB, migrateLegacyDefaultUserRecords } from './db';
import SupervisorInfoModal from './components/SupervisorInfoModal';
import ConversationHistorySidebar from './components/ConversationHistorySidebar';
import ToolsSidebar from './components/ToolsSidebar';
import LandingPage from './components/LandingPage';
import { Header } from './components/Header';
import DirectivesModal from './components/DirectivesModal';
import { ToolsReportModal } from './components/ToolsReportModal';
import { FullScreenModal } from './components/FullScreenModal';
import { SlideShowModal } from './components/SlideShowModal';
import InteractiveTutorialModal from './components/InteractiveTutorialModal';
import { InstallAppModal } from './components/InstallAppModal';
import { SubscriptionPage } from './components/SubscriptionPage';
import { OwnerGuestManagerModal } from './components/OwnerGuestManagerModal';
import { AIEngineSelectorModal } from './components/AIEngineSelectorModal';
import { LegalCorpusModal } from './components/LegalCorpusModal';
import { HarveyWorkbenchModal, EnterpriseWorkbenchTab } from './components/harvey/HarveyWorkbenchModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SubscriptionStatusBanner } from './components/SubscriptionStatusBanner';
import { XIcon, ChatBubbleBottomCenterTextIcon, KeyIcon, BanknotesIcon, CloudIcon, LockClosedIcon } from './components/Icons';
import { analyzeSourceForNotebook, inferLegalFolderCategory } from './services/geminiService';
import { generateUUID } from './utils/uuid';
import {
    purgeLegacyBlankSlateIfNeeded,
    fetchTrialStatus,
    fetchOnlinePaymentStatus,
    syncGoogleSessionWithServer,
    setActiveGuestScope,
    clearGuestSession,
    fetchOwnerSession,
    verifyOwnerAdminKey,
    isForcedGuestUrlMode,
    formatRemainingWindow,
    getCachedGuestTrialInfo,
    isPaidSubscriptionActive,
    fetchFreeDailyQuota,
    FREE_DAILY_QUOTA_EVENT,
    FREE_DAILY_QUOTA_REACHED_EVENT,
    PAID_SUBSCRIPTION_REQUIRED_EVENT,
    getGuestDeviceId,
} from './services/guestTrialService';
import {
    ADMIN_EMAIL,
    subscribeFirebaseAuth,
    subscribeGuestTrialAndRenewals,
    waitForFirebaseAuthReady,
    signInWithGoogleFirebase,
    isFirebaseAdminUser,
} from './services/firebaseService';
import { getAIEngineConfig, saveAIEngineConfig } from './services/localAiService';
import { normalizeToGeminiModelId } from './services/aiModelCatalog';
import { AIEngineConfig, GuestTrialInfo, FreeDailyQuotaStatus, PaymentCallbackNotice } from './types';
import { installAntiCopyProtection } from './utils/contentProtection';
import { subscribeAppUpdateEvent, applyPendingAppUpdate } from './utils/appVersionUpdater';
import { syncLegalCorpusForOffline } from './utils/legalCorpusEngine';
import { extractChapterAxesFromDocument, extractKeyTopicsFromDocument, extractShortSummary } from './utils/vaultDocClassifier';
import { isAppOffline, isManualOfflineMode, isOfflineSubscriptionValid, setManualOfflineMode } from './services/offlineLegalEngine';

const findSubToolInHub = (hub: HubToolContent, subToolKeyToFind: SubToolKey): (SubToolContent & { key: SubToolKey }) | null => {
    if (!subToolKeyToFind) return null;
    if (hub.subTools && hub.subTools[subToolKeyToFind]) return hub.subTools[subToolKeyToFind]!;
    if (hub.subToolCategories) {
        for (const category of hub.subToolCategories) {
            if (category.subTools && category.subTools[subToolKeyToFind]) return category.subTools[subToolKeyToFind]!;
            if (category.subCategories) {
                for (const subCategory of category.subCategories) {
                    if (subCategory.subTools && subCategory.subTools[subToolKeyToFind]) return subCategory.subTools[subToolKeyToFind]!;
                }
            }
        }
    }
    return null;
};

export const AIAssistant: React.FC = () => {
    const [currentPath, setCurrentPath] = useState(() => {
        if (typeof window === 'undefined') return '/';
        const hash = window.location.hash;
        if (hash) {
            const parsed = hash.substring(1).split('?')[0];
            return parsed || '/';
        }
        const path = window.location.pathname;
        return (path === '/index.html' || path === '') ? '/' : path;
    });
    const [lang, setLangState] = useState<Language>(() => {
        if (typeof window !== 'undefined') {
            return (localStorage.getItem('kheradyar_ui_language') as Language) || 'fa';
        }
        return 'fa';
    });
    const setLang = useCallback((newLang: Language) => {
        setLangState(newLang);
        if (typeof window !== 'undefined') {
            localStorage.setItem('kheradyar_ui_language', newLang);
        }
        if (typeof document !== 'undefined') {
            const dir = newLang === 'fa' ? 'rtl' : 'ltr';
            document.documentElement.lang = newLang;
            document.documentElement.dir = dir;
            document.documentElement.setAttribute('lang', newLang);
            document.documentElement.setAttribute('dir', dir);
            if (document.body) {
                document.body.lang = newLang;
                document.body.dir = dir;
                document.body.setAttribute('lang', newLang);
                document.body.setAttribute('dir', dir);
            }
        }
    }, []);
    const langRef = useRef(lang);
    langRef.current = lang;

    const [responseLanguage, setResponseLanguageState] = useState<ResponseLanguage>(() => {
        if (typeof window !== 'undefined') {
            return (localStorage.getItem('kheradyar_response_language') as ResponseLanguage) || 'fa';
        }
        return 'fa';
    });
    const setResponseLanguage = useCallback((rl: ResponseLanguage) => {
        setResponseLanguageState(rl);
        if (typeof window !== 'undefined') {
            localStorage.setItem('kheradyar_response_language', rl);
        }
    }, []);

    const [inputDocLanguage, setInputDocLanguageState] = useState<InputDocumentLanguage>(() => {
        if (typeof window !== 'undefined') {
            return (localStorage.getItem('kheradyar_input_doc_language') as InputDocumentLanguage) || 'auto';
        }
        return 'auto';
    });
    const setInputDocLanguage = useCallback((idl: InputDocumentLanguage) => {
        setInputDocLanguageState(idl);
        if (typeof window !== 'undefined') {
            localStorage.setItem('kheradyar_input_doc_language', idl);
        }
    }, []);

    const [theme, setTheme] = useState<Theme>('dark');
    const [selectedCountry, setSelectedCountryState] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('kheradyar_selected_country') || 'Iran';
        }
        return 'Iran';
    });
    const setSelectedCountry = useCallback((c: string) => {
        setSelectedCountryState(c);
        if (typeof window !== 'undefined') {
            localStorage.setItem('kheradyar_selected_country', c);
        }
    }, []);
    const [responseMode, setResponseMode] = useState<ResponseMode>('academic');
    const [agentMode, setAgentMode] = useState<AgentMode>('non-autonomous');
    const [sharedFileState, setSharedFileState] = useState<SharedFileState>({ files: [], processedContent: [], status: 'idle', error: null });
    const [batchProgress, setBatchProgress] = useState<{ processed: number; total: number } | null>(null);
    const [multimediaState, setMultimediaState] = useState<MultimediaAnalysisState>({
        step: 'upload',
        file: null,
        mode: 'fast',
        analysisResult: '',
        error: null,
        progress: 0
    });
    
    // Check route modes (Landing, Subscription, Legal Research, Judicial Research)
    const isSubscriptionPage = useMemo(() => currentPath === '/subscription' || currentPath.startsWith('/subscription/'), [currentPath]);
    const isLegalResearchSite = useMemo(() => currentPath.endsWith('/legal-research') || currentPath.includes('/legal-research/'), [currentPath]);
    const isJudicialResearchSite = useMemo(() => currentPath.endsWith('/judicial-research') || currentPath.includes('/judicial-research/'), [currentPath]);
    const isLandingPage = useMemo(() => !isSubscriptionPage && !isLegalResearchSite && !isJudicialResearchSite, [isSubscriptionPage, isLegalResearchSite, isJudicialResearchSite]);

    const initialToolKey: ToolKey = isJudicialResearchSite ? 'judicialResearch' : 'mainLegalResearch';

    const [isMobileViewport, setIsMobileViewport] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));
    const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(typeof window !== 'undefined' ? window.innerWidth > 768 : true);
    const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(typeof window !== 'undefined' ? window.innerWidth > 768 : true);
    const [simulateMobile, setSimulateMobile] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        let prevMobile = window.innerWidth <= 768;
        const handleResize = () => {
            const nowMobile = window.innerWidth <= 768;
            setIsMobileViewport(nowMobile);
            if (nowMobile && !prevMobile) {
                setIsLeftSidebarOpen(false);
                setIsRightSidebarOpen(false);
            } else if (!nowMobile && prevMobile && !simulateMobile) {
                setIsLeftSidebarOpen(true);
                setIsRightSidebarOpen(true);
            }
            prevMobile = nowMobile;
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [simulateMobile]);

    const [expandedHub, setExpandedHub] = useState<ToolKey | null>(agentMode === 'autonomous' ? 'automationAgents' : initialToolKey);

    const [restoredItem, setRestoredItem] = useState<ArchivedItem | null>(null);
    const [knowledgeBaseFiles, setKnowledgeBaseFiles] = useState<StoredFile[]>([]);
    const [isSupervisorModalOpen, setIsSupervisorModalOpen] = useState(false);
    const [isDirectivesModalOpen, setIsDirectivesModalOpen] = useState(false);
    const [isToolsReportModalOpen, setIsToolsReportModalOpen] = useState(false);
    const [multimediaInitialSection, setMultimediaInitialSection] = useState<'written' | 'audio' | 'video' | 'voiceCourt'>('written');
    const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
    const [installModalTab, setInstallModalTab] = useState<'install' | 'offline' | 'launcher'>('install');
    const openInstallModal = useCallback((tab: 'install' | 'offline' | 'launcher' = 'install') => {
        setInstallModalTab(tab);
        setIsInstallModalOpen(true);
    }, []);
    const [isOwnerModalOpen, setIsOwnerModalOpen] = useState(false);
    const [isOwnerMode, setIsOwnerMode] = useState<boolean>(false);
    const [isAdminVerifyModalOpen, setIsAdminVerifyModalOpen] = useState<boolean>(false);
    const [adminKeyInput, setAdminKeyInput] = useState<string>('');
    const [adminVerifyError, setAdminVerifyError] = useState<string | null>(null);
    const [isVerifyingAdmin, setIsVerifyingAdmin] = useState<boolean>(false);
    const [legalHubTab, setLegalHubTab] = useState<'corpus' | 'privacy' | 'compliance' | null>(null);
    const [enterpriseWorkbenchTab, setEnterpriseWorkbenchTab] = useState<EnterpriseWorkbenchTab | null>(null);
    const [fullScreenText, setFullScreenText] = useState<string | null>(null);
    const [slideShowText, setSlideShowText] = useState<string | null>(null);

    // Open public entry + 3/24h free daily quota + 4 Paid plans + Manager unlimited bypass
    const [guestTrial, setGuestTrial] = useState<GuestTrialInfo | null>(() => getCachedGuestTrialInfo());
    const [isTrialLoaded, setIsTrialLoaded] = useState<boolean>(false);
    const [freeQuota, setFreeQuota] = useState<FreeDailyQuotaStatus | null>(null);
    const [paidUpgradePrompt, setPaidUpgradePrompt] = useState<{
        reason: 'paid_only' | 'daily_quota';
        featureLabel?: string;
        message: string;
    } | null>(null);
    const [googleAdminLoading, setGoogleAdminLoading] = useState<boolean>(false);
    const [autoActivationNotification, setAutoActivationNotification] = useState<string | null>(null);
    const [paymentNotice, setPaymentNotice] = useState<PaymentCallbackNotice | null>(null);
    const [pendingAppUpdateVersion, setPendingAppUpdateVersion] = useState<string | null>(null);
    const isPaid = useMemo(() => isPaidSubscriptionActive(guestTrial, isOwnerMode), [guestTrial, isOwnerMode]);
    const activeUserId = isOwnerMode ? 'owner_workspace' : (guestTrial?.guestId || `public_${getGuestDeviceId()}`);

    useEffect(() => {
        return subscribeAppUpdateEvent((ver) => {
            setPendingAppUpdateVersion(ver || 'latest');
        });
    }, []);

    // Flagship Google Gemini Architecture Config (scoped per active guest or owner workspace)
    const [aiEngineConfig, setAiEngineConfig] = useState<AIEngineConfig>(() => getAIEngineConfig());
    const [isAIEngineModalOpen, setIsAIEngineModalOpen] = useState(false);

    useEffect(() => {
        const handleEngineChange = (e: any) => {
            if (e?.detail) setAiEngineConfig(e.detail);
        };
        window.addEventListener('kheradyar_ai_engine_changed', handleEngineChange);
        return () => window.removeEventListener('kheradyar_ai_engine_changed', handleEngineChange);
    }, []);

    useEffect(() => {
        return installAntiCopyProtection(isOwnerMode);
    }, [isOwnerMode]);

    const handleSelectAIModel = useCallback((modelId: string, _engineType: 'cloud' | 'local' = 'cloud') => {
        const isAuto = modelId === 'auto';
        const normalized = isAuto ? 'gemini-4-hydrogen' : normalizeToGeminiModelId(modelId);
        const updated = saveAIEngineConfig({
            selectedModelId: normalized,
            engineType: 'cloud',
            isManualSelection: !isAuto,
            autoSelectModel: isAuto
        });
        setAiEngineConfig(updated);
    }, []);

    const applyAuthenticatedTrial = useCallback((
        nextTrial: GuestTrialInfo,
        customToast?: string
    ) => {
        setActiveGuestScope(nextTrial.guestId);
        setGuestTrial(nextTrial);
        setAiEngineConfig(getAIEngineConfig());
        if (customToast) {
            setAutoActivationNotification(customToast);
            setTimeout(() => setAutoActivationNotification(null), 6500);
        }
    }, []);

    useEffect(() => {
        let mounted = true;
        const initWorkspaceSession = async () => {
            try {
                const params = new URLSearchParams(window.location.search);
                const forcedGuest = isForcedGuestUrlMode();
                const isAdminRequested = params.get('admin') === '1' && !forcedGuest;

                if (!forcedGuest) {
                    const ownerSession = await fetchOwnerSession();
                    if (!mounted) return;
                    if (ownerSession.isOwner) {
                        await Promise.race([
                            migrateLegacyDefaultUserRecords('owner_workspace').catch(() => 0),
                            new Promise((resolve) => setTimeout(resolve, 2500)),
                        ]);
                        if (!mounted) return;
                        setIsOwnerMode(true);
                        setActiveGuestScope('owner_workspace');
                        setAiEngineConfig(getAIEngineConfig());
                        setIsTrialLoaded(true);
                        return;
                    }
                    if (isAdminRequested && ownerSession.requiresAdminKeyOnProd) {
                        setIsAdminVerifyModalOpen(true);
                    }
                }

                await Promise.race([
                    purgeLegacyBlankSlateIfNeeded().catch(() => {}),
                    new Promise((resolve) => setTimeout(resolve, 2500)),
                ]);

                setIsOwnerMode(false);
                fetchFreeDailyQuota()
                    .then((q) => {
                        if (mounted && q) setFreeQuota(q);
                    })
                    .catch(() => {});

                const paymentParam = params.get('payment')?.trim().toLowerCase();
                const paymentAuthority = params.get('authority')?.trim() || '';
                const paymentRefId = params.get('refId')?.trim() || '';
                if (paymentParam) {
                    try {
                        params.delete('payment');
                        params.delete('authority');
                        params.delete('refId');
                        params.delete('reason');
                        const nextQs = params.toString();
                        const cleanUrl = window.location.pathname + (nextQs ? `?${nextQs}` : '') + window.location.hash;
                        window.history.replaceState({}, document.title, cleanUrl);
                    } catch {}

                    const uiLang = langRef.current;
                    if (paymentAuthority) {
                        const paymentStatusRes = await fetchOnlinePaymentStatus(paymentAuthority);
                        if (!mounted) return;
                        if (paymentStatusRes?.status === 'verified') {
                            setPaymentNotice({
                                status: 'success',
                                refId: paymentStatusRes.refId || paymentRefId || null,
                                cardPan: paymentStatusRes.cardPan,
                                amountToman: paymentStatusRes.amountToman,
                                emailMasked: paymentStatusRes.emailMasked,
                                message: uiLang === 'fa'
                                    ? 'پرداخت آنلاین با موفقیت تأیید شد و اشتراک پولی شما هم‌اکنون فعال گردید.'
                                    : 'Online payment verified and your paid subscription is now active.',
                            });
                            if (paymentStatusRes.trial) {
                                const remLabel = formatRemainingWindow(paymentStatusRes.trial, uiLang);
                                applyAuthenticatedTrial(
                                    paymentStatusRes.trial,
                                    uiLang === 'fa'
                                        ? `✅ اشتراک شما از درگاه شاپرک فعال شد (اعتبار: ${remLabel}).`
                                        : `✅ Paid subscription activated (${remLabel}).`
                                );
                                setIsTrialLoaded(true);
                                return;
                            }
                        } else {
                            setPaymentNotice({
                                status: paymentParam === 'canceled' ? 'canceled' : 'failed',
                                message: paymentStatusRes?.errorMessage || (uiLang === 'fa'
                                    ? 'تراکنش پرداخت آنلاین تکمیل نشد یا توسط کاربر لغو گردید.'
                                    : 'Online payment was canceled or did not complete.'),
                            });
                        }
                    } else if (paymentParam === 'success') {
                        setPaymentNotice({
                            status: 'success',
                            refId: paymentRefId || null,
                            message: uiLang === 'fa'
                                ? 'پرداخت آنلاین با موفقیت تأیید شد و اشتراک شما فعال گردید.'
                                : 'Online payment verified.',
                        });
                    } else {
                        setPaymentNotice({
                            status: paymentParam === 'canceled' ? 'canceled' : 'failed',
                            message: uiLang === 'fa'
                                ? 'تراکنش پرداخت تکمیل نشد یا توسط کاربر لغو گردید.'
                                : 'Payment transaction was canceled or failed.',
                        });
                    }
                }

                const fbUser = await waitForFirebaseAuthReady(2500);
                if (!mounted) return;
                if (fbUser && fbUser.emailVerified && fbUser.email) {
                    if (isFirebaseAdminUser(fbUser)) {
                        setIsOwnerMode(true);
                        setActiveGuestScope('owner_workspace');
                        setAiEngineConfig(getAIEngineConfig());
                        setIsTrialLoaded(true);
                        return;
                    }
                    try {
                        const idToken = await fbUser.getIdToken();
                        const synced = await syncGoogleSessionWithServer({
                            idToken,
                            fullName: fbUser.displayName || undefined,
                        });
                        if (!mounted) return;
                        if (synced?.trial) {
                            applyAuthenticatedTrial(synced.trial);
                            setIsTrialLoaded(true);
                            return;
                        }
                    } catch (googleSyncErr: any) {
                        if (googleSyncErr?.code === 'DEVICE_LIMIT_REACHED' || googleSyncErr?.code === 'TRIAL_CONSUMED') {
                            clearGuestSession();
                            setGuestTrial(null);
                            setAutoActivationNotification(googleSyncErr.message);
                            setIsTrialLoaded(true);
                            return;
                        }
                    }
                }

                const status = await fetchTrialStatus();
                if (!mounted) return;
                if (status.freeQuota) {
                    setFreeQuota(status.freeQuota);
                }
                if (status.isOwner) {
                    setIsOwnerMode(true);
                    setActiveGuestScope('owner_workspace');
                    setAiEngineConfig(getAIEngineConfig());
                    setIsTrialLoaded(true);
                    return;
                }

                if (status.code === 'DEVICE_LIMIT_REACHED' || status.code === 'TRIAL_CONSUMED') {
                    clearGuestSession();
                    setGuestTrial(null);
                    setIsTrialLoaded(true);
                    return;
                }

                if (status.trial) {
                    setActiveGuestScope(status.trial.guestId);
                    setGuestTrial(status.trial);
                    setAiEngineConfig(getAIEngineConfig());
                }
            } catch (e) {
                console.error('Session initialization error:', e);
                const cachedFallback = getCachedGuestTrialInfo();
                if (mounted && cachedFallback?.email && !cachedFallback.email.endsWith('@device.kheradyar.local') && !cachedFallback.isExpired && Date.now() < cachedFallback.expiresAt) {
                    setActiveGuestScope(cachedFallback.guestId);
                    setGuestTrial(cachedFallback);
                }
            } finally {
                if (mounted) setIsTrialLoaded(true);
            }
        };

        initWorkspaceSession();
        return () => { mounted = false; };
    }, [applyAuthenticatedTrial]);

    // Real-time listeners for quota, paid-only gate, subscription expiration, or server AI status
    useEffect(() => {
        const onTrialUpdated = (e: any) => {
            if (isOwnerMode) return;
            if (e?.detail) {
                const updated: GuestTrialInfo = e.detail;
                setActiveGuestScope(updated.guestId);
                setGuestTrial(updated);
                setAiEngineConfig(getAIEngineConfig());
            }
        };
        const onTrialExpired = (e: any) => {
            if (isOwnerMode) return;
            setGuestTrial(prev => prev ? { ...prev, isExpired: true, remainingDays: 0, remainingHours: 0, remainingMinutes: 0, remainingMs: 0, expiryNotice: e?.detail?.expiryNotice || prev.expiryNotice } : prev);
        };
        const onQuotaUpdated = (e: any) => {
            if (e?.detail && typeof e.detail.remaining === 'number') {
                setFreeQuota(e.detail as FreeDailyQuotaStatus);
            }
        };
        const onQuotaReached = (e: any) => {
            if (isOwnerMode) return;
            if (e?.detail?.quota) setFreeQuota(e.detail.quota);
            const fallbackMsg = lang === 'fa'
                ? 'سهمیه رایگان ۳ بار استفاده در ۲۴ ساعت به پایان رسید. برای ادامه بدون محدودیت و دسترسی به تمام ابزارها اشتراک تهیه فرمایید.'
                : 'Your 3 free uses per 24 hours are exhausted. Subscribe to continue without daily limits.';
            setPaidUpgradePrompt({
                reason: 'daily_quota',
                message: e?.detail?.message || fallbackMsg,
            });
        };
        const onPaidRequired = (e: any) => {
            if (isOwnerMode) return;
            const fallbackMsg = lang === 'fa'
                ? 'این بخش ویژه مشترکین پولی است (امکانات آفلاین، پژوهش و نگارش کتاب، فرامیز حقوقی و فرامیز پژوهشی).'
                : 'This feature is exclusive to paid subscribers (Offline AI Pack, Book Writing & Research, Legal & Research Workbenches).';
            setPaidUpgradePrompt({
                reason: 'paid_only',
                message: e?.detail?.message || fallbackMsg,
            });
        };
        const onDeviceLimitReached = (e: any) => {
            if (isOwnerMode) return;
            clearGuestSession();
            setGuestTrial(null);
            setAutoActivationNotification(
                e?.detail?.message ||
                    (lang === 'fa'
                        ? 'هر اشتراک تنها بر روی ۱ لپ‌تاپ/رایانه و ۱ موبایل قابل فعال‌سازی است.'
                        : 'Each subscription is limited to 1 Laptop/Desktop and 1 Mobile device.')
            );
            setTimeout(() => setAutoActivationNotification(null), 6500);
        };
        const onApiKeyRequired = (e: any) => {
            const msg = e?.detail?.message || (lang === 'fa'
                ? 'سرویس هوش مصنوعی در این لحظه در دسترس نیست؛ لطفاً تنظیمات کلید دسترسی یا وضعیت اشتراک خود را بررسی فرمایید.'
                : 'AI service credentials are currently unavailable. Please verify access configuration.');
            setAutoActivationNotification(msg);
            setTimeout(() => setAutoActivationNotification(null), 6500);
        };

        window.addEventListener('kheradyar:trial-updated', onTrialUpdated);
        window.addEventListener('kheradyar:trial-expired', onTrialExpired);
        window.addEventListener(FREE_DAILY_QUOTA_EVENT, onQuotaUpdated);
        window.addEventListener(FREE_DAILY_QUOTA_REACHED_EVENT, onQuotaReached);
        window.addEventListener(PAID_SUBSCRIPTION_REQUIRED_EVENT, onPaidRequired);
        window.addEventListener('kheradyar:device-limit-reached', onDeviceLimitReached);
        window.addEventListener('kheradyar:api-key-required', onApiKeyRequired);
        return () => {
            window.removeEventListener('kheradyar:trial-updated', onTrialUpdated);
            window.removeEventListener('kheradyar:trial-expired', onTrialExpired);
            window.removeEventListener(FREE_DAILY_QUOTA_EVENT, onQuotaUpdated);
            window.removeEventListener(FREE_DAILY_QUOTA_REACHED_EVENT, onQuotaReached);
            window.removeEventListener(PAID_SUBSCRIPTION_REQUIRED_EVENT, onPaidRequired);
            window.removeEventListener('kheradyar:device-limit-reached', onDeviceLimitReached);
            window.removeEventListener('kheradyar:api-key-required', onApiKeyRequired);
        };
    }, [lang, isOwnerMode]);

    // Track exact end-of-period timer for paid subscribers without blocking open public tools
    useEffect(() => {
        if (isOwnerMode || !guestTrial || guestTrial.isExpired) return;
        const enforceIfExpired = () => {
            if (Date.now() >= guestTrial.expiresAt) {
                setGuestTrial(prev => prev ? { ...prev, isExpired: true, remainingDays: 0, remainingHours: 0, remainingMinutes: 0, remainingMs: 0 } : prev);
            }
        };
        const msRemaining = Math.max(500, guestTrial.expiresAt - Date.now() + 500);
        const exactTimer = msRemaining <= 2147483647 ? setTimeout(enforceIfExpired, msRemaining) : null;
        const periodicCheck = setInterval(enforceIfExpired, 30000);
        const serverStatusPoll = setInterval(() => {
            fetchTrialStatus()
                .then((res) => {
                    if (res?.freeQuota) setFreeQuota(res.freeQuota);
                    if (res?.trial && (res.trial.isExpired || res.trial.status === 'suspended' || !res.active)) {
                        setGuestTrial(res.trial);
                    }
                })
                .catch(() => {});
        }, 45000);
        return () => {
            if (exactTimer) clearTimeout(exactTimer);
            clearInterval(periodicCheck);
            clearInterval(serverStatusPoll);
        };
    }, [guestTrial, isOwnerMode]);

    useEffect(() => {
        if (!isTrialLoaded) return;
        if (isManualOfflineMode() && !isOfflineSubscriptionValid(guestTrial, isOwnerMode)) {
            setManualOfflineMode(false);
        }
    }, [isTrialLoaded, guestTrial, isOwnerMode]);

    // Real-time Firestore cloud subscription for instant renewal unlock, suspension, or Manager Google login
    useEffect(() => {
        let unsubCloud: (() => void) | null = null;
        const appliedTokens = new Set<string>();
        let lastSyncedCloudSig = '';

        const unsubAuth = subscribeFirebaseAuth((fbUser) => {
            if (unsubCloud) {
                unsubCloud();
                unsubCloud = null;
            }
            if (!fbUser || !fbUser.emailVerified || !fbUser.email) return;

            if (isFirebaseAdminUser(fbUser)) {
                setIsOwnerMode(true);
                setActiveGuestScope('owner_workspace');
                setAiEngineConfig(getAIEngineConfig());
                return;
            }

            if (isOwnerMode) return;

            fbUser
                .getIdToken()
                .then((idToken) =>
                    syncGoogleSessionWithServer({
                        idToken,
                        fullName: fbUser.displayName || undefined,
                    })
                )
                .then((synced) => {
                    if (!synced?.trial) return;
                    setActiveGuestScope(synced.trial.guestId);
                    setGuestTrial((prev) => {
                        if (!prev || prev.status === 'suspended' || synced.trial.expiresAt > prev.expiresAt || prev.isExpired || synced.trial.isExpired) {
                            return synced.trial;
                        }
                        return prev;
                    });
                })
                .catch((syncErr: any) => {
                    if (syncErr?.code === 'DEVICE_LIMIT_REACHED' || syncErr?.code === 'TRIAL_CONSUMED') {
                        clearGuestSession();
                        setGuestTrial(null);
                        setAutoActivationNotification(syncErr.message);
                    }
                });

            unsubCloud = subscribeGuestTrialAndRenewals(
                fbUser.email,
                (cloudTrial) => {
                    if (!cloudTrial) return;
                    const cloudSig = `${cloudTrial.status}:${cloudTrial.expiresAt}:${cloudTrial.plan}:${(cloudTrial.deviceIds || []).join(',')}`;
                    if (cloudSig !== lastSyncedCloudSig) {
                        lastSyncedCloudSig = cloudSig;
                        fbUser
                            .getIdToken()
                            .then((idToken) =>
                                syncGoogleSessionWithServer({
                                    idToken,
                                    fullName: fbUser.displayName || undefined,
                                })
                            )
                            .then((synced) => {
                                if (!synced?.trial) return;
                                setActiveGuestScope(synced.trial.guestId);
                                setGuestTrial(synced.trial);
                            })
                            .catch(() => {});
                    }
                    setActiveGuestScope(cloudTrial.guestId);
                    setGuestTrial((prev) => {
                        if (!prev || prev.status === 'suspended' || cloudTrial.expiresAt > prev.expiresAt || prev.isExpired || cloudTrial.isExpired) {
                            return cloudTrial;
                        }
                        return prev;
                    });
                },
                (cloudRequests) => {
                    const newlyApproved = cloudRequests.filter(
                        (r) => (r.status === 'approved' || r.status === 'auto_activated') && !appliedTokens.has(r.id)
                    );
                    if (newlyApproved.length > 0) {
                        for (const r of newlyApproved) appliedTokens.add(r.id);
                        fbUser
                            .getIdToken()
                            .then((idToken) =>
                                syncGoogleSessionWithServer({
                                    idToken,
                                    fullName: fbUser.displayName || undefined,
                                })
                            )
                            .then((synced) => {
                                if (synced?.trial && (!guestTrial || synced.trial.expiresAt > guestTrial.expiresAt || guestTrial.isExpired)) {
                                    const remLabel = formatRemainingWindow(synced.trial, lang);
                                    applyAuthenticatedTrial(
                                        synced.trial,
                                        lang === 'fa'
                                            ? `✅ درخواست تمدید شما تأیید و اشتراک هم‌اکنون فعال شد (اعتبار: ${remLabel}).`
                                            : `✅ Renewal approved & unlocked (${remLabel} active).`
                                    );
                                }
                            })
                            .catch(() => {});
                    }
                }
            );
        });

        return () => {
            if (unsubCloud) unsubCloud();
            unsubAuth();
        };
    }, [isOwnerMode, guestTrial?.expiresAt, guestTrial?.isExpired, applyAuthenticatedTrial, lang]);

    const [userChatState, setUserChatState] = useState<Omit<UserChatState, 'userId'>>({
        chatSessions: {},
        activeChatIds: {}
    });
    const [isChatStateLoaded, setIsChatStateLoaded] = useState(false);

    const [history, setHistory] = useState<HistoryState[]>([{ toolKey: initialToolKey, subToolKey: null, action: null }]);
    const [historyIndex, setHistoryIndex] = useState(0);

    const [followUpToExecute, setFollowUpToExecute] = useState<{ sessionKey: string; newChatId: string; messages: Message[] } | null>(null);
    const [pendingPrompt, setPendingPrompt] = useState<{text: string, isDeep?: boolean, autoExecute?: boolean, startNewChat?: boolean} | null>(null);
    const [newChatNonce, setNewChatNonce] = useState(0);
    
    const pendingToolRef = useRef<ToolKey | null>(null);
    const pendingSubToolRef = useRef<SubToolKey | null>(null);

    const [isTutorialModalOpen, setIsTutorialModalOpen] = useState(false);
    const [tutorialToolKey, setTutorialToolKey] = useState<string>('');
    const [tutorialSubToolKey, setTutorialSubToolKey] = useState<string | null>(null);
    const [tutorialToolTitle, setTutorialToolTitle] = useState<string>('');

    const triggerDetailedTutorial = useCallback((toolKey: string, subToolKey: string | null, title: string) => {
        setTutorialToolKey(toolKey);
        setTutorialSubToolKey(subToolKey);
        setTutorialToolTitle(title);
        setIsTutorialModalOpen(true);
    }, []);

    const content = siteContent[lang];
    const isRtl = lang === 'fa';

    const currentToolState = history[historyIndex];
    const [activeCase, setActiveCase] = useState<Case | null>(null);

    const getSessionKey = useCallback((state: HistoryState): string => {
        if (state.toolKey === 'caseFileArchive' && activeCase && state.subToolKey) return `${activeCase.id}-${state.subToolKey}`;
        return `${state.toolKey}-${state.subToolKey || 'none'}-${state.action || 'none'}`;
    }, [activeCase]);

    const currentSessionKey = useMemo(() => getSessionKey(currentToolState), [currentToolState, getSessionKey]);

    useEffect(() => {
        if (currentToolState.toolKey === 'researchArchive' || currentToolState.toolKey === 'researchMySources') {
            setIsRightSidebarOpen(false);
            setIsLeftSidebarOpen(false);
        }
    }, [currentToolState.toolKey]);


    useEffect(() => {
        const allowedTools = isJudicialResearchSite ? JUDICIAL_RESEARCH_TOOLS : LEGAL_RESEARCH_TOOLS;
        
        const bridgeContext = sessionStorage.getItem('kheradyar_bridge_context');
        if (bridgeContext) {
            setPendingPrompt({ text: bridgeContext });
            sessionStorage.removeItem('kheradyar_bridge_context');
        }

        let targetTool: ToolKey;
        let targetSubTool: SubToolKey | null = null;

        if (pendingToolRef.current && allowedTools.includes(pendingToolRef.current)) {
            targetTool = pendingToolRef.current;
            targetSubTool = pendingSubToolRef.current;
        } else {
            targetTool = isJudicialResearchSite ? 'judicialResearch' : 'mainLegalResearch';
        }

        const nextState: HistoryState = { toolKey: targetTool, subToolKey: targetSubTool, action: null };
        const currentState = history[historyIndex];

        // Only update history if it's actually different from current state and we are NOT on landing page
        if (!isLandingPage && (!currentState || currentState.toolKey !== nextState.toolKey || currentState.subToolKey !== nextState.subToolKey)) {
            setHistory([nextState]);
            setHistoryIndex(0);
        }

        const nextMode = isJudicialResearchSite ? 'judicial' : 'academic';
        if (responseMode !== nextMode) {
            setResponseMode(nextMode);
        }
        
    }, [isJudicialResearchSite, isLegalResearchSite, isLandingPage]);

    useEffect(() => {
        if (pendingToolRef.current) {
            const allowedTools = isJudicialResearchSite ? JUDICIAL_RESEARCH_TOOLS : LEGAL_RESEARCH_TOOLS;
            if (currentToolState.toolKey === pendingToolRef.current || !allowedTools.includes(pendingToolRef.current)) {
                pendingToolRef.current = null;
                pendingSubToolRef.current = null;
            }
        }
    }, [currentToolState, isJudicialResearchSite]);

    useEffect(() => {
        const handleHashOrPopState = () => {
            const hash = window.location.hash;
            if (hash) {
                const parsed = hash.substring(1).split('?')[0];
                setCurrentPath(parsed || '/');
            } else {
                const path = window.location.pathname;
                const normalized = (path === '/index.html' || path === '') ? '/' : path;
                setCurrentPath(normalized);
            }
        };
        window.addEventListener('hashchange', handleHashOrPopState);
        window.addEventListener('popstate', handleHashOrPopState);
        return () => {
            window.removeEventListener('hashchange', handleHashOrPopState);
            window.removeEventListener('popstate', handleHashOrPopState);
        };
    }, []);

    const handleInternalNavigate = useCallback((path: string) => {
        const normalized = (path === '/index.html' || path === '') ? '/' : path;
        const routeOnly = normalized.split('?')[0] || '/';
        try {
            if (routeOnly === '/') {
                window.location.hash = '';
                if (window.history.pushState) {
                    window.history.pushState("", document.title, window.location.pathname + window.location.search);
                }
            } else {
                window.location.hash = normalized;
            }
        } catch (e) {
            console.warn("Navigation failed, using memory:", e);
        }
        setCurrentPath(routeOnly);
    }, []);

    const handleOpenSubscriptionPage = useCallback(() => {
        setPaidUpgradePrompt(null);
        handleInternalNavigate('/subscription');
    }, [handleInternalNavigate]);

    const handleOpenOfflineCenter = useCallback(() => {
        if (!isPaid) {
            setPaidUpgradePrompt({
                reason: 'paid_only',
                featureLabel: langRef.current === 'fa' ? 'امکانات آفلاین و دانلود منابع جمینای' : 'Offline Capabilities & Gemini Pack',
                message: langRef.current === 'fa'
                    ? 'امکانات آفلاین و دانلود بسته آفلاین منابع هوش مصنوعی جمینای ویژه مشترکین پولی (۱، ۳، ۶ یا ۱۲ ماهه) است.'
                    : 'Offline capabilities and the Offline Gemini AI Pack require an active paid subscription (1, 3, 6, or 12 months).',
            });
            return;
        }
        openInstallModal('offline');
    }, [isPaid, openInstallModal]);

    const handleOpenEnterpriseWorkbench = useCallback((tab?: EnterpriseWorkbenchTab) => {
        if (!isPaid) {
            setPaidUpgradePrompt({
                reason: 'paid_only',
                featureLabel: langRef.current === 'fa'
                    ? (isJudicialResearchSite ? 'فرامیز حقوقی' : 'فرامیز پژوهشی')
                    : 'Enterprise Workbench',
                message: langRef.current === 'fa'
                    ? 'استفاده از فرامیز حقوقی و فرامیز پژوهشی نیازمند فعال بودن اشتراک پولی (۱، ۳، ۶ یا ۱۲ ماهه) است.'
                    : 'The Enterprise Legal & Research Workbench requires an active paid subscription (1, 3, 6, or 12 months).',
            });
            return;
        }
        setEnterpriseWorkbenchTab(tab || 'vault');
    }, [isPaid, isJudicialResearchSite]);

    const handleModeSwitch = (mode: ResponseMode, context?: string, sourceToolKey?: ToolKey) => {
        if (context) {
            sessionStorage.setItem('kheradyar_bridge_context', context);
        }
        
        let targetToolKey = sourceToolKey;
        if (sourceToolKey === 'mainLegalResearch' && mode === 'judicial') {
            targetToolKey = 'judicialResearch';
        } else if (sourceToolKey === 'judicialResearch' && mode === 'academic') {
            targetToolKey = 'mainLegalResearch';
        }

        const allowedInTarget = mode === 'judicial' ? JUDICIAL_RESEARCH_TOOLS : LEGAL_RESEARCH_TOOLS;
        if (targetToolKey && allowedInTarget.includes(targetToolKey)) {
            pendingToolRef.current = targetToolKey;
        } else {
            pendingToolRef.current = mode === 'judicial' ? 'judicialResearch' : 'mainLegalResearch';
        }

        if (mode === 'academic') {
            handleInternalNavigate('/legal-research');
        } else {
            handleInternalNavigate('/judicial-research');
        }
    };

    const handlePersonalLibraryClickFromLanding = () => {
        pendingToolRef.current = 'researchMySources';
        handleInternalNavigate('/legal-research');
    };

    const handleSetSimulateMobile = (val: boolean) => {
        setSimulateMobile(val);
        if (val) {
            setIsLeftSidebarOpen(false);
            setIsRightSidebarOpen(false);
        } else {
            setIsLeftSidebarOpen(true);
            setIsRightSidebarOpen(true);
        }
    };

    // Enforce documentElement and body 'lang' and 'dir' attributes across all components and rapid toggles
    useEffect(() => {
        if (typeof document === 'undefined') return;
        const targetLang: Language = lang === 'en' ? 'en' : 'fa';
        const targetDir = targetLang === 'fa' ? 'rtl' : 'ltr';

        // Set both HTML attributes (for CSS selectors like [dir="rtl"], [lang="fa"]) and IDL properties
        document.documentElement.setAttribute('lang', targetLang);
        document.documentElement.setAttribute('dir', targetDir);
        document.documentElement.lang = targetLang;
        document.documentElement.dir = targetDir;

        if (document.body) {
            document.body.setAttribute('lang', targetLang);
            document.body.setAttribute('dir', targetDir);
            document.body.lang = targetLang;
            document.body.dir = targetDir;
        }
    }, [lang, isRtl]);

    // Handle cross-tab or external storage changes for UI language
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'kheradyar_ui_language' && (e.newValue === 'fa' || e.newValue === 'en')) {
                setLang(e.newValue);
            }
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, [setLang]);

    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.documentElement.classList.remove('dark-theme', 'light-theme');
            document.documentElement.classList.add(`${theme}-theme`);
        }
    }, [theme]);

    useEffect(() => {
        localStorage.setItem('kheradyar_selected_country', selectedCountry);
    }, [selectedCountry]);

    const hasLocalWorkspace = Boolean(activeUserId);

    useEffect(() => {
        if (!isPaid) return;
        if (isAppOffline()) return;
        const timer = setTimeout(() => {
            syncLegalCorpusForOffline().catch(() => {});
        }, 3500);
        return () => clearTimeout(timer);
    }, [isPaid]);

    useEffect(() => {
        if (!activeUserId || !hasLocalWorkspace) {
            setKnowledgeBaseFiles([]);
            setUserChatState({ chatSessions: {}, activeChatIds: {} });
            setIsChatStateLoaded(false);
            return;
        }

        const loadWorkspaceFromDB = () => {
            setIsChatStateLoaded(false);
            getFilesFromDB(activeUserId, true).then(files => {
                setKnowledgeBaseFiles(files.map(f => {
                    const text = (f.textContent || '').trim();
                    const failedLegacySummary =
                        f.analysis?.summary === 'تحلیل انجام نشد.' ||
                        f.analysis?.summary === 'Analysis failed.';
                    const missingTopics = !f.analysis?.keyTopics || f.analysis.keyTopics.length === 0;
                    const derivedStatus: StoredFile['processingStatus'] =
                        f.processingStatus === 'error' || !text || failedLegacySummary || missingTopics
                            ? 'error'
                            : (f.processingStatus || 'complete');
                    const derivedError =
                        f.processingError ||
                        (!text
                            ? (lang === 'fa' ? 'متن سند استخراج نشده است' : 'Document text was not extracted')
                            : (failedLegacySummary || missingTopics)
                            ? (lang === 'fa' ? 'تحلیل موضوعی سند کامل نشده است' : 'Conceptual analysis incomplete')
                            : undefined);
                    return {
                        ...f,
                        isActive: f.isActive !== false,
                        folderCategory: f.folderCategory || f.analysis?.folderCategory || (text ? inferLegalFolderCategory(f.name, text) : 'law_books'),
                        processingStatus: derivedStatus,
                        processingError: derivedError,
                    };
                }));
            }).catch(console.error);

            getUserChatState(activeUserId).then(state => {
                if (state) {
                    const { userId, ...rest } = state;
                    setUserChatState(rest);
                } else {
                    setUserChatState({ chatSessions: {}, activeChatIds: {} });
                }
                setIsChatStateLoaded(true);
            }).catch(err => {
                console.error(err);
                setIsChatStateLoaded(true);
            });
        };

        loadWorkspaceFromDB();

        const handleDbRestored = (e: any) => {
            const restoredCount = e?.detail?.restoredFiles ?? 0;
            loadWorkspaceFromDB();
            const uiLang = langRef.current;
            setAutoActivationNotification(
                uiLang === 'fa'
                    ? `✅ بازیابی با موفقیت انجام شد و ${restoredCount.toLocaleString('fa-IR')} منبع کتابخانه و سوابق گفتگو بارگذاری شدند.`
                    : `✅ Backup restored (${restoredCount} library sources and chats loaded).`
            );
            setTimeout(() => setAutoActivationNotification(null), 6500);
        };

        window.addEventListener('kheradyar:db-restored', handleDbRestored);
        return () => window.removeEventListener('kheradyar:db-restored', handleDbRestored);
    }, [activeUserId, hasLocalWorkspace]);

    useEffect(() => {
        if (!isChatStateLoaded || !activeUserId || !hasLocalWorkspace) return;
        const stateToSave: UserChatState = { userId: activeUserId, ...userChatState };
        saveUserChatState(stateToSave).catch(console.error);
    }, [userChatState, isChatStateLoaded, activeUserId, hasLocalWorkspace]);

    const handleFilesChange = (newFiles: FileList | null) => {
        if (newFiles) {
            const filesArray = Array.from(newFiles);
            
            // Check for empty files (size === 0)
            const emptyFile = filesArray.find(f => f.size === 0);
            if (emptyFile) {
                setSharedFileState(prevState => ({
                    ...prevState,
                    status: 'error',
                    error: lang === 'fa' 
                        ? `فایل "${emptyFile.name}" خالی و بدون محتوا است و قابل بارگذاری نیست.` 
                        : `File "${emptyFile.name}" is empty and contains no content, so it cannot be uploaded.`,
                }));
                return;
            }

            // Empty files rejected above; all other formats are accepted and processed by universal fileExtractor.ts

            setSharedFileState(prevState => ({
                ...prevState,
                files: [...prevState.files, ...filesArray],
                status: 'idle',
                error: null,
            }));
        }
    };
    
    const handleSetSharedFiles = (files: File[]) => {
        setSharedFileState(prevState => ({ ...prevState, files: files, status: 'idle', error: null }));
    };

    const handleFileRemove = (fileToRemove: File) => {
        setSharedFileState(prevState => ({ ...prevState, files: prevState.files.filter(file => file !== fileToRemove) }));
    };

    const processKnowledgeBaseFileItem = useCallback(async (
        fileName: string,
        rawFile: File | undefined,
        existingText: string | undefined,
        userId: string,
        alreadySavedInDb: boolean
    ) => {
        const updateFileState = (updates: Partial<StoredFile>) => {
            setKnowledgeBaseFiles(prev => prev.map(sf => sf.name === fileName && sf.userId === userId ? { ...sf, ...updates } : sf));
        };

        try {
            if (!alreadySavedInDb && rawFile) {
                updateFileState({ processingStatus: 'saving', processingError: undefined });
                await saveFileToDB(rawFile, userId, true);
            }

            let text = existingText || '';
            if (!text || text.trim().length < 15) {
                if (!rawFile || rawFile.size === 0) {
                    throw new Error(lang === 'fa' ? 'فایل خالی است یا قابل خواندن نیست.' : 'File is empty or unreadable.');
                }
                updateFileState({ processingStatus: 'extracting', processingError: undefined });
                text = await extractTextFromFile(rawFile);
                await updateFileTextContentInDB(fileName, userId, text);
            }

            const pageMatches = text.match(/\[\s*(?:صفحه|page)\s*\d+\s*\]/gi);
            const estimatedPageCount = pageMatches && pageMatches.length > 0
                ? pageMatches.length
                : Math.max(1, Math.ceil(text.length / 1800));

            const heuristicCategory = inferLegalFolderCategory(fileName, text);
            updateFileState({
                processingStatus: 'analyzing',
                processingError: undefined,
                textContent: text,
                pageCount: estimatedPageCount,
                folderCategory: heuristicCategory,
            });

            if (isAppOffline()) {
                const offlineAxes = extractChapterAxesFromDocument(text);
                const offlineTopics = extractKeyTopicsFromDocument(fileName, text);
                const offlineSummary = extractShortSummary(text) || (lang === 'fa' ? 'سند در حالت آفلاین استخراج و دسته‌بندی شد.' : 'Document extracted and categorized offline.');
                const offlineAnalysis = {
                    folderCategory: heuristicCategory,
                    summary: offlineSummary,
                    keyTopics: offlineTopics,
                    chapterAxes: offlineAxes,
                    citedAuthorities: [],
                    suggestedQuestions: [],
                    analyzedAt: Date.now(),
                };
                const offlineNote = lang === 'fa'
                    ? 'متن و محورهای اولیه به‌صورت آفلاین ذخیره شد؛ برای تحلیل عمیق هوش مصنوعی پس از اتصال اینترنت «بررسی مجدد» بزنید.'
                    : 'Extracted & indexed locally offline; click Re-analyze when online for deep AI indexing.';
                await updateFileProcessingStateInDB(fileName, userId, {
                    textContent: text,
                    pageCount: estimatedPageCount,
                    folderCategory: heuristicCategory,
                    analysis: offlineAnalysis,
                    processingStatus: 'error',
                    processingError: offlineNote,
                });
                updateFileState({
                    processingStatus: 'error',
                    processingError: offlineNote,
                    textContent: text,
                    pageCount: estimatedPageCount,
                    folderCategory: heuristicCategory,
                    analysis: offlineAnalysis,
                });
                return;
            }

            const analysis = await analyzeSourceForNotebook(text, lang, fileName);
            const finalCategory = analysis.folderCategory || heuristicCategory;

            await updateFileProcessingStateInDB(fileName, userId, {
                textContent: text,
                pageCount: estimatedPageCount,
                folderCategory: finalCategory,
                analysis,
                processingStatus: 'complete',
                processingError: undefined,
            });

            updateFileState({
                processingStatus: 'complete',
                processingError: undefined,
                textContent: text,
                pageCount: estimatedPageCount,
                folderCategory: finalCategory,
                analysis,
            });
        } catch (err: any) {
            const errMsg = err?.message || (lang === 'fa' ? 'خطا در استخراج یا تحلیل محتوای سند' : 'Document processing error');
            await updateFileProcessingStateInDB(fileName, userId, {
                processingStatus: 'error',
                processingError: errMsg,
            }).catch(() => {});
            updateFileState({ processingStatus: 'error', processingError: errMsg });
        }
    }, [lang]);

    const handleKnowledgeBaseFilesChange = (newFiles: FileList | null) => {
        if (!newFiles || !activeUserId) return;
        const filesArray = Array.from(newFiles);
        const userId = activeUserId;
        const newStoredFiles: StoredFile[] = filesArray.map(file => ({
            name: file.name,
            userId,
            file,
            isActive: true,
            folderCategory: inferLegalFolderCategory(file.name, ''),
            processingStatus: 'queued',
            processingError: undefined,
        }));
        setKnowledgeBaseFiles(prev => {
            const incomingNames = new Set(filesArray.map(f => f.name));
            return [...prev.filter(p => !(p.userId === userId && incomingNames.has(p.name))), ...newStoredFiles];
        });
        setBatchProgress({ processed: 0, total: filesArray.length });
        const processQueue = async () => {
            const queue = [...filesArray];
            while (queue.length > 0) {
                const batch = queue.splice(0, 3);
                await Promise.all(batch.map(async (file) => {
                    try {
                        await processKnowledgeBaseFileItem(file.name, file, undefined, userId, false);
                    } finally {
                        setBatchProgress(prev => prev ? { ...prev, processed: prev.processed + 1 } : null);
                    }
                }));
            }
        };
        processQueue().then(() => setTimeout(() => setBatchProgress(null), 3000));
    };

    const handleReanalyzeKnowledgeBaseFile = useCallback(async (targetFile: StoredFile) => {
        if (!activeUserId) return;
        const userId = targetFile.userId || activeUserId;
        // Re-extract if previous extraction produced empty text
        const existingText = (targetFile.textContent || '').trim().length >= 15 ? targetFile.textContent : '';
        await processKnowledgeBaseFileItem(targetFile.name, targetFile.file, existingText, userId, true);
    }, [activeUserId, processKnowledgeBaseFileItem]);

    const handleReanalyzeFailedKnowledgeBaseFiles = useCallback(async () => {
        if (!activeUserId) return;
        const targets = knowledgeBaseFiles.filter(f =>
            f.processingStatus === 'error' ||
            !(f.textContent || '').trim() ||
            f.analysis?.summary === 'تحلیل انجام نشد.' ||
            f.analysis?.summary === 'Analysis failed.' ||
            !f.analysis?.keyTopics ||
            f.analysis.keyTopics.length === 0
        );
        if (targets.length === 0) return;
        setBatchProgress({ processed: 0, total: targets.length });
        const queue = [...targets];
        while (queue.length > 0) {
            const batch = queue.splice(0, 2);
            await Promise.all(batch.map(async (target) => {
                try {
                    await handleReanalyzeKnowledgeBaseFile(target);
                } finally {
                    setBatchProgress(prev => prev ? { ...prev, processed: prev.processed + 1 } : null);
                }
            }));
        }
        setTimeout(() => setBatchProgress(null), 2500);
    }, [activeUserId, knowledgeBaseFiles, handleReanalyzeKnowledgeBaseFile]);

    const handleKnowledgeBaseFileRemove = (fileToRemove: StoredFile) => {
        if (!activeUserId) return;
        deleteFileFromDB(fileToRemove.name, activeUserId).then(() => {
            setKnowledgeBaseFiles(prev => prev.filter(f => f.name !== fileToRemove.name));
        }).catch(console.error);
    };

    const handleToggleFileActive = (file: StoredFile) => {
        if (!activeUserId) return;
        const newStatus = !(file.isActive !== false);
        updateFileActivityInDB(file.name, activeUserId, newStatus).then(() => {
            setKnowledgeBaseFiles(prev => prev.map(f => f.name === file.name ? { ...f, isActive: newStatus } : f));
        }).catch(console.error);
    };

    const handleSelectAllFiles = () => {
        if (knowledgeBaseFiles.length === 0 || !activeUserId) return;
        setKnowledgeBaseFiles(prev => prev.map(f => ({ ...f, isActive: true })));
        updateMultipleFilesActivityInDB(knowledgeBaseFiles.map(f => f.name), activeUserId, true).catch(console.error);
    };

    const handleDeselectAllFiles = () => {
        if (knowledgeBaseFiles.length === 0 || !activeUserId) return;
        setKnowledgeBaseFiles(prev => prev.map(f => ({ ...f, isActive: false })));
        updateMultipleFilesActivityInDB(knowledgeBaseFiles.map(f => f.name), activeUserId, false).catch(console.error);
    };
    
    const handleItemRestored = () => setRestoredItem(null);

    const handleNavigate = (newState: HistoryState, prompt: string | undefined = undefined, carriedFiles: File[] = [], autoExecute: boolean = false, options?: { startNewChat?: boolean }) => {
        // Route legacy liveConsultation clicks straight into unified Written/Multimedia Forensics & Live Voice Courtroom workbench
        if (newState.toolKey === 'liveConsultation') {
            setMultimediaInitialSection('voiceCourt');
            const unifiedState: HistoryState = { toolKey: 'multimediaAnalysis', subToolKey: null, action: null };
            const current = history[historyIndex];
            if (current.toolKey !== 'multimediaAnalysis') {
                const nextHist = history.slice(0, historyIndex + 1);
                nextHist.push(unifiedState);
                setHistory(nextHist);
                setHistoryIndex(nextHist.length - 1);
            }
            if (isMobileViewport || window.innerWidth <= 768 || simulateMobile) {
                setIsLeftSidebarOpen(false);
                setIsRightSidebarOpen(false);
            }
            return;
        }
        if (newState.toolKey === 'multimediaAnalysis' && !prompt) {
            setMultimediaInitialSection(prev => (prev === 'voiceCourt' ? 'written' : prev));
        }
        // Intercept Enterprise Legal Workbench to check Paid-Only gate & open modal
        if (newState.toolKey === 'enterpriseWorkbench') {
            if (isMobileViewport || window.innerWidth <= 768 || simulateMobile) {
                setIsLeftSidebarOpen(false);
                setIsRightSidebarOpen(false);
            }
            handleOpenEnterpriseWorkbench('vault');
            return;
        }

        if (isMobileViewport || window.innerWidth <= 768 || simulateMobile) {
            setIsLeftSidebarOpen(false);
            setIsRightSidebarOpen(false);
        }
        const currentState = history[historyIndex];
        const targetGroup = toolGroups.find(g => g.tools.some(t => t.key === newState.toolKey));
        if (targetGroup) {
            setAgentMode(targetGroup.titleKey === 'automation' ? 'autonomous' : 'non-autonomous');
        }

        if (newState.toolKey !== currentState.toolKey) {
            // Section Separation: Clear local/shared files when navigating to a different tool section to avoid leak/cross-contamination
            setSharedFileState(prev => ({
                ...prev,
                files: carriedFiles,
                status: 'idle',
                error: null
            }));
            if ((currentState.toolKey === 'caseFileArchive' || currentState.toolKey === 'researchArchive') && newState.toolKey !== currentState.toolKey) {
                setActiveCase(null);
            }
        } else {
            if (carriedFiles.length > 0) {
                setSharedFileState(prev => {
                    const existingNames = new Set(prev.files.map(f => f.name));
                    const newFiles = [...prev.files, ...carriedFiles.filter(f => !existingNames.has(f.name))];
                    return { ...prev, files: newFiles };
                });
            }
        }

        let resolvedPrompt = prompt;
        if ((newState.toolKey === 'caseFileArchive' || newState.toolKey === 'researchArchive') && activeCase && newState.subToolKey) {
            const sessionKey = `${activeCase.id}-${newState.subToolKey}`;
            const sessions = userChatState.chatSessions[sessionKey] || [];
            const hasMessages = sessions.some(s => s.messages && s.messages.length > 0);
            
            if (hasMessages) {
                resolvedPrompt = undefined;
            } else if (!prompt) {
                if (newState.subToolKey === 'archive_summarize') {
                    resolvedPrompt = lang === 'fa' 
                        ? 'لطفاً اسناد پرونده فعال را خلاصه‌سازی کنید و نکات کلیدی، طرفین دعوا و ادعاها را مشخص نمایید.' 
                        : 'Please summarize the active case documents, highlighting key facts, parties, and claims.';
                } else if (newState.subToolKey === 'archive_analyze') {
                    resolvedPrompt = lang === 'fa' 
                        ? 'لطفاً اسناد پرونده را کالبدشکافی کرده و استدلال‌های حقوقی، نقاط ضعف و قوت را نمایان سازید.' 
                        : 'Please analyze the case documents to map legal arguments, conflicts, and areas of concern.';
                } else if (newState.subToolKey === 'archive_strategicAnalysis') {
                    resolvedPrompt = lang === 'fa' 
                        ? 'لطفاً پیشنهادات راهبردی حقوقی و سناریوهای دفاعی متناسب با محتویات پرونده ارائه دهید.' 
                        : 'Please generate strategic legal recommendations and defense roadmaps for the active case.';
                } else if (newState.subToolKey === 'researchArchive_extract') {
                    resolvedPrompt = lang === 'fa'
                        ? 'لطفاً منابع علمی بارگذاری‌شده را به دقت مطالعه و فیش‌برداری کنید. مهم‌ترین تعاریف حقوقی، اصطلاحات کلیدی، نظریه‌های محوری و نقل‌قول‌های مستقیم را استخراج کرده و هر یک را همراه با آدرس دقیق منبع در قالب ۱۰ فیش پژوهشی مجزا (جداشده با خط `---`) ارائه دهید.'
                        : 'Please extract 10 high-value scholarly study cards from the uploaded scientific sources (each separated by a standalone `---` line), including verbatim quotes, precise citations, and doctrinal analysis.';
                } else if (newState.subToolKey === 'researchArchive_classify') {
                    resolvedPrompt = lang === 'fa'
                        ? 'لطفاً فیش‌های استخراج‌شده و یادداشت‌های علمی پروژه را بر اساس سرفصل‌ها، کدهای محوری، مواضع موافق و مخالف و ساختار فصول ادبیات پژوهش به صورت سلسله‌مراتبی کدگذاری و دسته‌بندی نمایید.'
                        : 'Please classify and code the extracted study cards and uploaded sources into a hierarchical thematic framework and literature review chapter outline.';
                } else if (newState.subToolKey === 'researchArchive_synthesis') {
                    resolvedPrompt = lang === 'fa'
                        ? 'لطفاً فیش‌های کدگذاری‌شده و نظریه‌های پروژه را در قالب پیش‌نویس فاخر و دکتری «ادبیات و مبانی نظری پژوهش» با نقد دیالکتیکی، شماره‌گذاری ترتیبی و پاورقی‌های الگوی طلایی تلفیق نمایید.'
                        : 'Please synthesize the classified study cards into a doctoral-level Literature Review draft with dialectical critique, sequential in-text citations, and Golden Pattern footnotes.';
                }
            }
        }

        if (options?.startNewChat) {
            const targetSessionKey = getSessionKey(newState);
            setUserChatState(prev => ({
                ...prev,
                activeChatIds: {
                    ...prev.activeChatIds,
                    [targetSessionKey]: '',
                },
            }));
            setNewChatNonce(n => n + 1);
        }

        if (newState.toolKey === currentState.toolKey && newState.subToolKey === currentState.subToolKey && newState.action === currentState.action) {
            if (resolvedPrompt) setPendingPrompt({ text: resolvedPrompt, autoExecute, startNewChat: options?.startNewChat });
            return;
        }
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newState);
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
        if (resolvedPrompt) setPendingPrompt({ text: resolvedPrompt, autoExecute, startNewChat: options?.startNewChat });
    };

    const performFollowUpAction = (sessionKey: string, action: PendingFollowUpAction) => {
        const { targetToolKey, targetSubToolKey, text, files } = action;
        const newHistoryState: HistoryState = { toolKey: targetToolKey, subToolKey: targetSubToolKey || null, action: null };
        const newSessionKey = `${targetToolKey}-${targetSubToolKey || 'none'}-none`;
        const newChatId = generateUUID();
        const newUserMessage: Message = { id: generateUUID(), reasoningId: generateUUID(), role: Role.USER, text: text, files: files };
        const newChat: Chat = { id: newChatId, title: lang === 'fa' ? "دنباله..." : "Follow-up...", messages: [newUserMessage], createdAt: Date.now() };
        setUserChatState(prev => ({
            ...prev,
            chatSessions: { ...prev.chatSessions, [newSessionKey]: [newChat, ...(prev.chatSessions[newSessionKey] || [])] },
            activeChatIds: { ...prev.activeChatIds, [newSessionKey]: newChatId },
        }));
        setFollowUpToExecute({ sessionKey: newSessionKey, newChatId, messages: newChat.messages });
        handleNavigate(newHistoryState, undefined, files);
    };

    const clearFollowUpToExecute = () => setFollowUpToExecute(null);

    const handleDeleteChat = useCallback((chatId: string) => {
        setUserChatState(prev => {
            let targetKey = "";
            for (const key in prev.chatSessions) if (prev.chatSessions[key].some(c => c.id === chatId)) { targetKey = key; break; }
            if (!targetKey) return prev;
            const sessions = prev.chatSessions[targetKey].filter(c => c.id !== chatId);
            const newActiveChatIds = { ...prev.activeChatIds };
            if (newActiveChatIds[targetKey] === chatId) newActiveChatIds[targetKey] = sessions.length > 0 ? sessions[0].id : '';
            return { ...prev, chatSessions: { ...prev.chatSessions, [targetKey]: sessions }, activeChatIds: newActiveChatIds };
        });
    }, []);

    const handleRenameChat = useCallback((chatId: string, newTitle: string) => {
        const trimmedTitle = newTitle.trim();
        if (!trimmedTitle) return;
        setUserChatState(prev => {
            let targetKey = "";
            for (const key in prev.chatSessions) {
                if (prev.chatSessions[key].some(c => c.id === chatId)) {
                    targetKey = key;
                    break;
                }
            }
            if (!targetKey) return prev;
            const updatedSessions = prev.chatSessions[targetKey].map(c =>
                c.id === chatId ? { ...c, title: trimmedTitle } : c
            );
            return { ...prev, chatSessions: { ...prev.chatSessions, [targetKey]: updatedSessions } };
        });
    }, []);

    const toolSessions = userChatState.chatSessions[currentSessionKey] || [];
    const activeChatId = currentSessionKey in userChatState.activeChatIds ? userChatState.activeChatIds[currentSessionKey] : toolSessions[0]?.id;
    const allowedTools = isJudicialResearchSite ? JUDICIAL_RESEARCH_TOOLS : LEGAL_RESEARCH_TOOLS;
    const displayedToolGroups = toolGroups.map(group => ({ ...group, tools: group.tools.filter(tool => allowedTools.includes(tool.key)) })).filter(group => group.tools.length > 0);

    const appTitle = lang === 'fa' ? 'خِرَدیار هوشمند' : 'KheradYar AI';

    const appSubtitle = currentToolState.toolKey === 'researchMySources'
        ? (lang === 'fa' ? 'کتابخانه شخصی، مخزن اسناد و بانک منقح قوانین' : 'Personal Library, Document Vault & Legal Corpus')
        : isJudicialResearchSite 
            ? (lang === 'fa' ? 'خِرَدیار تحلیل قضایی · سامانه تخصصی دعاوی' : 'KheradYar Judicial Analytics') 
            : (lang === 'fa' ? 'خِرَدیار پژوهش‌های حقوقی · تحقیقات تطبیقی' : 'KheradYar Legal Research');

    const toggleLiveModal = () => {
        setMultimediaInitialSection('voiceCourt');
        if (isLandingPage) {
            pendingToolRef.current = 'multimediaAnalysis';
            pendingSubToolRef.current = null;
            handleInternalNavigate('/judicial-research');
            return;
        }
        handleNavigate({ toolKey: 'multimediaAnalysis', subToolKey: null, action: null });
    };
    if (isAdminVerifyModalOpen && !isOwnerMode) {
        return (
            <div className={`app-container ${isRtl ? 'rtl' : 'ltr'} flex items-center justify-center bg-slate-950 p-4`} dir={isRtl ? 'rtl' : 'ltr'} lang={lang}>
                <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-500/40 p-6 shadow-2xl space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-amber-300 font-black text-base">
                            <KeyIcon className="w-5 h-5" />
                            <span>{lang === 'fa' ? 'ورود مدیر وب‌سایت خِرَدیار' : 'KheradYar Site Manager Login'}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsAdminVerifyModalOpen(false)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                        >
                            <XIcon className="w-4 h-4" />
                        </button>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                        {lang === 'fa'
                            ? `مدیر وب‌سایت (${ADMIN_EMAIL}) می‌تواند بدون نیاز به اشتراک و بدون محدودیت وارد کل امکانات سامانه شود.`
                            : `Site Manager (${ADMIN_EMAIL}) can sign in directly with zero subscription checks or usage limits.`}
                    </p>
                    <button
                        type="button"
                        disabled={googleAdminLoading}
                        onClick={async () => {
                            setAdminVerifyError(null);
                            setGoogleAdminLoading(true);
                            try {
                                const user = await signInWithGoogleFirebase();
                                if (isFirebaseAdminUser(user)) {
                                    setIsOwnerMode(true);
                                    setActiveGuestScope('owner_workspace');
                                    setAiEngineConfig(getAIEngineConfig());
                                    setIsAdminVerifyModalOpen(false);
                                } else {
                                    setAdminVerifyError(
                                        lang === 'fa'
                                            ? `حساب ${user.email || ''} مدیر وب‌سایت نیست. حساب مدیر: ${ADMIN_EMAIL}`
                                            : `Account ${user.email || ''} is not the Site Manager (${ADMIN_EMAIL}).`
                                    );
                                }
                            } catch (err: any) {
                                setAdminVerifyError(err?.message || (lang === 'fa' ? 'خطا در ورود با گوگل' : 'Google sign-in failed'));
                            } finally {
                                setGoogleAdminLoading(false);
                            }
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                        <CloudIcon className="w-4 h-4 text-blue-600" />
                        <span>
                            {googleAdminLoading
                                ? (lang === 'fa' ? 'در حال اتصال به گوگل...' : 'Connecting to Google...')
                                : (lang === 'fa' ? 'ورود مستقیم مدیر با گوگل' : 'Manager Google Sign-In')}
                        </span>
                    </button>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <span className="flex-1 h-px bg-slate-800" />
                        <span>{lang === 'fa' ? 'یا کلید مدیریتی سرور' : 'or Admin Key'}</span>
                        <span className="flex-1 h-px bg-slate-800" />
                    </div>
                    <form
                        onSubmit={async (e) => {
                            e.preventDefault();
                            setAdminVerifyError(null);
                            setIsVerifyingAdmin(true);
                            try {
                                const res = await verifyOwnerAdminKey(adminKeyInput);
                                if (res.ok) {
                                    setIsOwnerMode(true);
                                    setActiveGuestScope('owner_workspace');
                                    setAiEngineConfig(getAIEngineConfig());
                                    setIsAdminVerifyModalOpen(false);
                                } else {
                                    setAdminVerifyError(res.message || 'کلید نامعتبر است');
                                }
                            } finally {
                                setIsVerifyingAdmin(false);
                            }
                        }}
                        className="space-y-3"
                    >
                        <input
                            type="password"
                            value={adminKeyInput}
                            onChange={(e) => setAdminKeyInput(e.target.value)}
                            placeholder="ADMIN_RENEWAL_KEY"
                            dir="ltr"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm focus:border-amber-400 outline-none"
                            required
                        />
                        {adminVerifyError && <p className="text-xs text-rose-400 font-semibold">{adminVerifyError}</p>}
                        <button
                            type="submit"
                            disabled={isVerifyingAdmin}
                            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition-colors cursor-pointer"
                        >
                            {isVerifyingAdmin
                                ? (lang === 'fa' ? 'در حال بررسی...' : 'Verifying...')
                                : (lang === 'fa' ? 'تأیید و ورود با کلید مدیر' : 'Unlock with Admin Key')}
                        </button>
                    </form>
                </div>
            </div>
        );
    }
    return (
        <div 
            className={`app-container ${isRtl ? 'rtl' : 'ltr'} ${simulateMobile ? 'mobile-simulation-mode' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
            lang={lang}
        >
            {(isLeftSidebarOpen && (isMobileViewport || simulateMobile)) && <div className="sidebar-overlay" onClick={() => setIsLeftSidebarOpen(false)} />}
            {(isRightSidebarOpen && (isMobileViewport || simulateMobile)) && <div className="sidebar-overlay" onClick={() => setIsRightSidebarOpen(false)} />}

            {isSupervisorModalOpen && <SupervisorInfoModal isOpen={isSupervisorModalOpen} onClose={() => setIsSupervisorModalOpen(false)} content={content.supervisor} lang={lang} />}
            {isDirectivesModalOpen && <DirectivesModal isOpen={isDirectivesModalOpen} onClose={() => setIsDirectivesModalOpen(false)} content={content} lang={lang} responseMode={responseMode} activeToolKey={currentToolState.toolKey} activeSubToolKey={currentToolState.subToolKey} isMaster={isOwnerMode} />}
            {isToolsReportModalOpen && <ToolsReportModal isOpen={isToolsReportModalOpen} onClose={() => setIsToolsReportModalOpen(false)} lang={lang} />}

            <FullScreenModal 
                isOpen={!!fullScreenText} 
                onClose={() => setFullScreenText(null)} 
                text={fullScreenText || ''} 
                lang={lang} 
                onSlideShowView={(text) => setSlideShowText(text)}
                onFollowUpAction={(prompt, isDeep) => {
                    setFullScreenText(null);
                    setPendingPrompt({ text: prompt, isDeep });
                }}
            />

            <SlideShowModal 
                isOpen={!!slideShowText} 
                onClose={() => setSlideShowText(null)} 
                text={slideShowText || ''} 
                lang={lang} 
            />

            <InteractiveTutorialModal 
                isOpen={isTutorialModalOpen}
                onClose={() => setIsTutorialModalOpen(false)}
                toolKey={tutorialToolKey}
                subToolKey={tutorialSubToolKey}
                toolTitle={tutorialToolTitle}
                lang={lang}
            />

            <InstallAppModal 
                isOpen={isInstallModalOpen}
                onClose={() => setIsInstallModalOpen(false)}
                lang={lang}
                isMaster={isOwnerMode}
                guestTrial={isOwnerMode ? null : guestTrial}
                userId={activeUserId}
                personalLibraryCount={knowledgeBaseFiles.length}
                initialTab={installModalTab}
                onOpenLicenseModal={isOwnerMode ? undefined : () => {
                    setIsInstallModalOpen(false);
                    handleOpenSubscriptionPage();
                }}
            />

            {isOwnerMode && (
                <OwnerGuestManagerModal
                    isOpen={isOwnerModalOpen}
                    onClose={() => setIsOwnerModalOpen(false)}
                    lang={lang}
                />
            )}

            <AIEngineSelectorModal 
                isOpen={isAIEngineModalOpen}
                onClose={() => setIsAIEngineModalOpen(false)}
                lang={lang}
                config={aiEngineConfig}
                onSaveConfig={(cfg) => {
                    const saved = saveAIEngineConfig(cfg);
                    setAiEngineConfig(saved);
                }}
            />

            <LegalCorpusModal
                isOpen={legalHubTab !== null}
                onClose={() => setLegalHubTab(null)}
                lang={lang}
                selectedCountry={selectedCountry}
                knowledgeBaseFiles={knowledgeBaseFiles}
                initialTab={legalHubTab || 'corpus'}
                isAdmin={isOwnerMode}
            />

            <HarveyWorkbenchModal
                isOpen={enterpriseWorkbenchTab !== null}
                onClose={() => setEnterpriseWorkbenchTab(null)}
                onGoHome={() => {
                    setEnterpriseWorkbenchTab(null);
                    handleInternalNavigate('/');
                }}
                onTriggerDetailedTutorial={triggerDetailedTutorial}
                lang={lang}
                responseMode={isJudicialResearchSite ? 'judicial' : 'academic'}
                userId={activeUserId || 'default_workspace'}
                selectedCountry={selectedCountry}
                setSelectedCountry={setSelectedCountry}
                responseLanguage={responseLanguage}
                setResponseLanguage={setResponseLanguage}
                inputDocLanguage={inputDocLanguage}
                setInputDocLanguage={setInputDocLanguage}
                knowledgeBaseFiles={knowledgeBaseFiles}
                initialTab={enterpriseWorkbenchTab || 'vault'}
            />

            {paidUpgradePrompt && !isOwnerMode && (
                <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4" onClick={() => setPaidUpgradePrompt(null)}>
                    <div
                        className="w-full max-w-md rounded-3xl bg-slate-900 border border-amber-500/45 p-6 shadow-2xl space-y-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                            <LockClosedIcon className="w-6 h-6" />
                        </div>
                        <div className="space-y-1.5">
                            <h3 className="text-base sm:text-lg font-black text-amber-300">
                                {paidUpgradePrompt.reason === 'daily_quota'
                                    ? (lang === 'fa' ? 'تکمیل سهمیه رایگان ۲۴ ساعته' : '24-Hour Free Quota Reached')
                                    : (paidUpgradePrompt.featureLabel || (lang === 'fa' ? 'قابلیت ویژه مشترکین پولی' : 'Paid Subscriber Feature'))}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                {paidUpgradePrompt.message}
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={handleOpenSubscriptionPage}
                                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg transition-all cursor-pointer"
                            >
                                <BanknotesIcon className="w-4 h-4" />
                                <span>{lang === 'fa' ? 'خرید اشتراک / تمدید' : 'Buy / Renew Subscription'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaidUpgradePrompt(null)}
                                className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                            >
                                {lang === 'fa' ? 'بستن' : 'Close'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {pendingAppUpdateVersion && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-sky-950/95 text-sky-100 border border-sky-400/70 shadow-2xl px-4 py-2.5 rounded-2xl flex items-center gap-3 backdrop-blur-md animate-fadeIn text-xs sm:text-sm font-bold max-w-[92vw]">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse flex-shrink-0"></span>
                    <span>
                        {lang === 'fa'
                            ? 'نسخه جدید و اصلاح‌شده سامانه منتشر شد. پس از پایان پاسخ جاری به‌صورت خودکار اعمال می‌شود.'
                            : 'A new updated version of KheradYar is ready.'}
                    </span>
                    <button
                        type="button"
                        onClick={() => void applyPendingAppUpdate(true)}
                        className="px-3 py-1 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-xs cursor-pointer flex-shrink-0 transition-colors"
                    >
                        {lang === 'fa' ? 'به‌روزرسانی آنی' : 'Update Now'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setPendingAppUpdateVersion(null)}
                        className="text-sky-300 hover:text-white p-1 rounded-lg transition-colors flex-shrink-0 cursor-pointer"
                    >
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>
            )}

            {autoActivationNotification && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-950/95 text-emerald-200 border border-emerald-400/60 shadow-2xl px-5 py-3 rounded-2xl flex items-center gap-3 backdrop-blur-md animate-fadeIn text-xs sm:text-sm font-bold max-w-[90vw]">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0"></span>
                    <span>{autoActivationNotification}</span>
                    <button 
                        onClick={() => setAutoActivationNotification(null)} 
                        className="text-emerald-400 hover:text-white p-1 rounded-lg transition-colors flex-shrink-0"
                    >
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>
            )}

            <OfflineIndicator
                lang={lang}
                userId={activeUserId}
                onOpenOfflineCenter={handleOpenOfflineCenter}
            />

            {isSubscriptionPage ? (
                <div className="flex-1 flex flex-col min-h-0">
                    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
                        <SubscriptionPage
                            lang={lang}
                            setLang={setLang}
                            theme={theme}
                            setTheme={setTheme}
                            isMaster={isOwnerMode}
                            guestTrial={isOwnerMode ? null : guestTrial}
                            freeQuota={freeQuota}
                            paymentNotice={paymentNotice}
                            onDismissPaymentNotice={() => setPaymentNotice(null)}
                            onBackHome={() => handleInternalNavigate('/')}
                            onTrialAuthenticated={(nextTrial, customMsg) => {
                                applyAuthenticatedTrial(nextTrial, customMsg);
                            }}
                            onOwnerAuthenticated={() => {
                                setIsOwnerMode(true);
                                setActiveGuestScope('owner_workspace');
                                setAiEngineConfig(getAIEngineConfig());
                            }}
                            onOpenOfflineCenter={handleOpenOfflineCenter}
                            onOpenOwnerManager={isOwnerMode ? () => setIsOwnerModalOpen(true) : undefined}
                        />
                    </div>
                    <SubscriptionStatusBanner
                        lang={lang}
                        isMaster={isOwnerMode}
                        guestTrial={isOwnerMode ? null : guestTrial}
                        freeQuota={freeQuota}
                        onOpenLicenseModal={isOwnerMode ? undefined : handleOpenSubscriptionPage}
                        onOpenOfflineCenter={handleOpenOfflineCenter}
                        onOpenOwnerManager={isOwnerMode ? () => setIsOwnerModalOpen(true) : undefined}
                    />
                </div>
            ) : isLandingPage ? (
                <div className="flex-1 flex flex-col min-h-0">
                    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
                        <LandingPage 
                            key="landing-page"
                            onNavigate={handleInternalNavigate} 
                            lang={lang} 
                            setLang={setLang} 
                            theme={theme} 
                            setTheme={setTheme} 
                            onTitleClick={() => setIsSupervisorModalOpen(true)} 
                            onPersonalLibraryClick={handlePersonalLibraryClickFromLanding} 
                            simulateMobile={simulateMobile} 
                            setSimulateMobile={handleSetSimulateMobile} 
                            onLiveConsultationClick={toggleLiveModal} 
                            selectedCountry={selectedCountry}
                            setSelectedCountry={setSelectedCountry}
                            onDirectivesClick={() => setIsDirectivesModalOpen(true)}
                            onToolsReportClick={() => setIsToolsReportModalOpen(true)}
                            onInstallClick={() => openInstallModal('install')}
                            onOpenOfflineCenter={handleOpenOfflineCenter}
                            onOpenOwnerManager={isOwnerMode ? () => setIsOwnerModalOpen(true) : undefined}
                            onOpenManagerLogin={!isOwnerMode ? () => setIsAdminVerifyModalOpen(true) : undefined}
                            onOpenSubscriptionPage={handleOpenSubscriptionPage}
                            isMaster={isOwnerMode}
                            isPaid={isPaid}
                            freeQuota={freeQuota}
                            onOpenAIEngineModal={() => setIsAIEngineModalOpen(true)}
                            aiEngineConfig={aiEngineConfig}
                            onSelectAIModel={handleSelectAIModel}
                            onOpenLegalCorpusModal={() => setLegalHubTab('corpus')}
                            onOpenComplianceModal={() => setLegalHubTab('privacy')}
                            onOpenEnterpriseWorkbench={handleOpenEnterpriseWorkbench}
                            guestTrial={isOwnerMode ? null : guestTrial}
                            paymentNotice={paymentNotice}
                            onDismissPaymentNotice={() => setPaymentNotice(null)}
                        />
                    </div>
                    <SubscriptionStatusBanner
                        lang={lang}
                        isMaster={isOwnerMode}
                        guestTrial={isOwnerMode ? null : guestTrial}
                        freeQuota={freeQuota}
                        onOpenLicenseModal={isOwnerMode ? undefined : handleOpenSubscriptionPage}
                        onOpenOfflineCenter={handleOpenOfflineCenter}
                        onOpenOwnerManager={isOwnerMode ? () => setIsOwnerModalOpen(true) : undefined}
                    />
                </div>
            ) : (
                <div key="main-app" className="flex-1 flex flex-col min-h-0 relative">
                    <Header 
                        content={content} 
                        onTitleClick={() => setIsSupervisorModalOpen(true)} 
                        lang={lang} 
                        setLang={setLang} 
                        theme={theme} 
                        setTheme={setTheme} 
                        isRightSidebarOpen={isRightSidebarOpen} 
                        setIsRightSidebarOpen={setIsRightSidebarOpen} 
                        isLeftSidebarOpen={isLeftSidebarOpen} 
                        onToggleLeftSidebar={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)} 
                        simulateMobile={simulateMobile} 
                        setSimulateMobile={handleSetSimulateMobile} 
                        appTitle={appTitle} 
                        appSubtitle={appSubtitle} 
                        onHomeClick={() => handleInternalNavigate('/')} 
                        onResearchSourcesClick={() => handleNavigate({ toolKey: 'researchMySources', subToolKey: null, action: null })} 
                        onDirectivesClick={() => setIsDirectivesModalOpen(true)} 
                        onToolsReportClick={() => setIsToolsReportModalOpen(true)} 
                        onInstallClick={() => openInstallModal('install')}
                        onOpenOfflineCenter={handleOpenOfflineCenter}
                        onModeSwitch={(mode) => handleModeSwitch(mode, undefined, currentToolState.toolKey)} 
                        onLiveConsultationClick={toggleLiveModal} 
                        selectedCountry={selectedCountry} 
                        setSelectedCountry={setSelectedCountry} 
                        responseLanguage={responseLanguage} 
                        setResponseLanguage={setResponseLanguage} 
                        isJudicial={isJudicialResearchSite} 
                        aiEngineConfig={aiEngineConfig} 
                        onOpenAIEngineModal={() => setIsAIEngineModalOpen(true)} 
                        onSelectAIModel={handleSelectAIModel} 
                        onOpenLegalCorpusModal={() => setLegalHubTab('corpus')} 
                        onOpenComplianceModal={() => setLegalHubTab('privacy')} 
                        onOpenEnterpriseWorkbench={handleOpenEnterpriseWorkbench}
                    />
                    <main className="flex-1 flex min-h-0 relative">
                        <div className={`conversation-sidebar ${isLeftSidebarOpen ? 'mobile-open' : 'closed'}`}>
                            <div className="w-[16.5rem] max-w-full flex flex-col h-full min-h-0 flex-shrink-0">
                                {/* Header with Title and Close Button (identical to Tools sidebar) */}
                                <div className="p-3.5 sm:p-4 border-b border-[var(--color-border)] flex-shrink-0 flex items-center justify-between bg-[var(--color-bg)] shadow-xs">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex-shrink-0">
                                            <ChatBubbleBottomCenterTextIcon className="w-4 h-4 sm:w-5 sm:h-5 text-current flex-shrink-0" />
                                        </div>
                                        <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] truncate font-[Vazirmatn]">
                                            {lang === 'fa' ? 'چت‌ها و گفتگوها' : 'Chats & History'}
                                        </h2>
                                    </div>
                                    <button 
                                        onClick={() => setIsLeftSidebarOpen(false)} 
                                        className="p-1.5 rounded-xl hover:bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] border border-transparent hover:border-[var(--color-border)] transition-colors flex-shrink-0 cursor-pointer"
                                        aria-label={lang === 'fa' ? 'بستن ستون چت‌ها' : 'Close Chats'}
                                        title={lang === 'fa' ? 'بستن ستون چت‌ها' : 'Close Chats'}
                                    >
                                        <XIcon className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="p-2 border-b border-[var(--color-border)] space-y-2 flex-shrink-0">
                                    <div className="flex flex-col gap-1 bg-[var(--color-bg-light)] border border-[var(--color-border)] rounded-lg p-1">
                                        {content.agentModes && <AgentModeSelector agentMode={agentMode} setAgentMode={setAgentMode} content={content.agentModes} />}
                                    </div>
                                    
                                    {/* Governing Jurisdiction Selector (Mobile/Simulated Only) */}
                                    <div className={`flex flex-col gap-1 bg-[var(--color-bg-light)] border border-[var(--color-border)] rounded-lg p-2 ${simulateMobile ? 'flex' : 'md:hidden'}`}>
                                        <span className="text-[10px] font-bold text-[var(--color-text-secondary)] mb-1 px-1">
                                            {lang === 'fa' 
                                                ? 'قلمرو حقوقی منتخب:' 
                                                : ('Selected Legal Jurisdiction:')
                                            }
                                        </span>
                                        <select
                                            value={selectedCountry}
                                            onChange={(e) => setSelectedCountry(e.target.value)}
                                            className="text-xs font-bold bg-[var(--color-bg)] border border-[var(--color-border)] rounded-md outline-none focus:ring-1 focus:ring-[var(--color-primary-accent)] text-[var(--color-text-primary)] cursor-pointer py-1.5 px-2 w-full"
                                        >
                                            {countries.map(c => (
                                                <option key={c.key} value={c.key} className={theme === 'dark' ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}>
                                                    {lang === 'fa' ? c.labelFa : c.labelEn}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="flex-1 min-h-0 overflow-y-auto">
                                    <ConversationHistorySidebar userId={activeUserId} chats={toolSessions} activeChatId={activeChatId || ''} onNewChat={() => { setUserChatState(prev => ({ ...prev, activeChatIds: { ...prev.activeChatIds, [currentSessionKey]: '' } })); setNewChatNonce(n => n + 1); if(isMobileViewport || window.innerWidth <= 768 || simulateMobile) setIsLeftSidebarOpen(false); }} onSelectChat={(chatId) => { setUserChatState(prev => ({ ...prev, activeChatIds: { ...prev.activeChatIds, [currentSessionKey]: chatId } })); if(isMobileViewport || window.innerWidth <= 768 || simulateMobile) setIsLeftSidebarOpen(false); }} onDeleteChat={handleDeleteChat} onRenameChat={handleRenameChat} lang={lang} isMaster={isOwnerMode} onOpenOwnerManager={isOwnerMode ? () => setIsOwnerModalOpen(true) : undefined} />
                                </div>
                            </div>
                        </div>
                        <ChatSection
                            content={content}
                            lang={lang}
                            responseMode={responseMode}
                            onModeSwitch={handleModeSwitch}
                            agentMode={agentMode}
                            setAgentMode={setAgentMode}
                            sharedFileState={sharedFileState}
                            onFilesChange={handleFilesChange}
                            onSetSharedFiles={handleSetSharedFiles}
                            onFileRemove={handleFileRemove}
                            restoredItem={restoredItem}
                            onItemRestored={handleItemRestored}
                            knowledgeBaseFiles={knowledgeBaseFiles}
                            onKnowledgeBaseFilesChange={handleKnowledgeBaseFilesChange}
                            onKnowledgeBaseFileRemove={handleKnowledgeBaseFileRemove}
                            onReanalyzeKnowledgeBaseFile={handleReanalyzeKnowledgeBaseFile}
                            onReanalyzeFailedKnowledgeBaseFiles={handleReanalyzeFailedKnowledgeBaseFiles}
                            onToggleFileActive={handleToggleFileActive}
                            onSelectAllFiles={handleSelectAllFiles}
                            onDeselectAllFiles={handleDeselectAllFiles}
                            currentToolState={currentToolState}
                            onNavigate={handleNavigate}
                            userChatState={userChatState}
                            setUserChatState={setUserChatState}
                            performFollowUpAction={performFollowUpAction}
                            followUpToExecute={followUpToExecute}
                            clearFollowUpToExecute={clearFollowUpToExecute}
                            pendingPrompt={pendingPrompt}
                            onPendingPromptConsumed={() => setPendingPrompt(null)}
                            newChatNonce={newChatNonce}
                            multimediaState={multimediaState}
                            setMultimediaState={setMultimediaState}
                            knowledgeBaseBatchProgress={batchProgress}
                            activeCase={activeCase}
                            setActiveCase={setActiveCase}
                            onFullScreenView={(text) => setFullScreenText(text)}
                            onSlideShowView={(text) => setSlideShowText(text)}
                            onTriggerDetailedTutorial={triggerDetailedTutorial}
                            isJudicialResearchSite={isJudicialResearchSite}
                            selectedCountry={selectedCountry}
                            responseLanguage={responseLanguage}
                            onResponseLanguageChange={setResponseLanguage}
                            inputDocLanguage={inputDocLanguage}
                            onInputDocLanguageChange={setInputDocLanguage}
                            onOpenToolsSidebar={() => setIsRightSidebarOpen(true)}
                            userId={activeUserId}
                            isMaster={isOwnerMode}
                            isPaid={isPaid}
                            onOpenSubscriptionPage={handleOpenSubscriptionPage}
                            aiEngineConfig={aiEngineConfig}
                            onOpenAIEngineModal={() => setIsAIEngineModalOpen(true)}
                            onSelectAIModel={handleSelectAIModel}
                            onOpenLegalCorpusModal={() => setLegalHubTab('corpus')}
                            multimediaInitialSection={multimediaInitialSection}
                            onAutoExpandResponse={() => {
                                setIsLeftSidebarOpen(false);
                                setIsRightSidebarOpen(false);
                            }}
                        />
                        <ToolsSidebar lang={lang} isRightSidebarOpen={isRightSidebarOpen} setIsRightSidebarOpen={setIsRightSidebarOpen} chatContent={content.chatContent} currentToolState={currentToolState} handleNavigate={handleNavigate} expandedHub={expandedHub} setExpandedHub={setExpandedHub} displayedToolGroups={displayedToolGroups} guides={content.guides} status={content.status} onTriggerDetailedTutorial={triggerDetailedTutorial} isJudicialResearchSite={isJudicialResearchSite} isPaid={isPaid} />
                    </main>
                    <SubscriptionStatusBanner
                        lang={lang}
                        isMaster={isOwnerMode}
                        guestTrial={isOwnerMode ? null : guestTrial}
                        freeQuota={freeQuota}
                        onOpenLicenseModal={isOwnerMode ? undefined : handleOpenSubscriptionPage}
                        onOpenOfflineCenter={handleOpenOfflineCenter}
                        onOpenOwnerManager={isOwnerMode ? () => setIsOwnerModalOpen(true) : undefined}
                    />
                </div>
            )}
        </div>
    );
};
