import React, { useState, useEffect, useRef } from 'react';
import {
    FreeDailyQuotaStatus,
    GuestTrialInfo,
    Language,
    PaidRenewalPlan,
    PaymentCallbackNotice,
    ReceiptVerificationOutcome,
    Theme,
} from '../types';
import {
    SUBSCRIPTION_PLANS,
    DAILY_FREE_TOOL_LIMIT,
    isPaidSubscriptionActive,
    getPaidPlanSpec,
    formatTomanFa,
    formatTomanEn,
    getPlanDisplayLabelFa,
    getPlanDisplayLabelEn,
} from '../services/subscriptionPlans';
import {
    PAYMENT_BANK_NAME_FA,
    PAYMENT_CARD_NUMBER,
    PAYMENT_CARD_DISPLAY,
    PAYMENT_CARD_HOLDER_FA,
    formatRemainingWindow,
    fetchPaymentGatewayConfig,
    initiateOnlinePayment,
    submitGuestRenewalRequest,
    syncGoogleSessionWithServer,
    verifyOwnerAdminKey,
    getGuestDeviceId,
    saveGuestSession,
    OnlinePaymentGatewayConfig,
} from '../services/guestTrialService';
import {
    ADMIN_EMAIL,
    auth,
    compressReceiptFile,
    isFirebaseAdminUser,
    signInWithGoogleFirebase,
    signOutFirebase,
    submitRenewalRequestToFirestore,
    upsertGuestTrialInFirestore,
} from '../services/firebaseService';
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowUpTrayIcon,
    BanknotesIcon,
    BookIcon,
    CheckCircleIcon,
    CheckIcon,
    ClipboardIcon,
    CloudIcon,
    EnterpriseWorkbenchIcon,
    IranFlagIcon,
    KeyIcon,
    LockClosedIcon,
    MoonIcon,
    RefreshIcon,
    ShieldCheckIcon,
    SparklesIcon,
    SunIcon,
    TrashIcon,
    UKFlagIcon,
    XIcon,
} from './Icons';

interface SubscriptionPageProps {
    lang: Language;
    setLang: (lang: Language) => void;
    theme: Theme;
    setTheme: (theme: Theme) => void;
    isMaster: boolean;
    guestTrial: GuestTrialInfo | null;
    freeQuota: FreeDailyQuotaStatus | null;
    paymentNotice: PaymentCallbackNotice | null;
    onDismissPaymentNotice?: () => void;
    onBackHome: () => void;
    onTrialAuthenticated: (trial: GuestTrialInfo, customToast?: string) => void;
    onOwnerAuthenticated: () => void;
    onOpenOfflineCenter?: () => void;
    onOpenOwnerManager?: () => void;
}

export const SubscriptionPage: React.FC<SubscriptionPageProps> = ({
    lang,
    setLang,
    theme,
    setTheme,
    isMaster,
    guestTrial,
    freeQuota,
    paymentNotice,
    onDismissPaymentNotice,
    onBackHome,
    onTrialAuthenticated,
    onOwnerAuthenticated,
    onOpenOfflineCenter,
    onOpenOwnerManager,
}) => {
    const isFa = lang === 'fa';
    const isDark = theme === 'dark';
    const isPaidActive = isPaidSubscriptionActive(guestTrial, isMaster);

    const [selectedPlan, setSelectedPlan] = useState<PaidRenewalPlan>('monthly_1m');
    const [activeMethod, setActiveMethod] = useState<'online' | 'card'>('online');
    const [gatewayConfig, setGatewayConfig] = useState<OnlinePaymentGatewayConfig | null>(null);
    const [loadingConfig, setLoadingConfig] = useState(true);

    const [emailInput, setEmailInput] = useState<string>(guestTrial?.email || '');
    const [fullNameInput, setFullNameInput] = useState<string>(guestTrial?.fullName || '');

    // Card-to-Card receipt state
    const [receiptRef, setReceiptRef] = useState('');
    const [receiptNote, setReceiptNote] = useState('');
    const [receiptFile, setReceiptFile] = useState<{
        fileName: string;
        mimeType: string;
        dataUrl: string;
    } | null>(null);
    const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
    const [copiedCard, setCopiedCard] = useState(false);

    // Action states
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [verificationOutcome, setVerificationOutcome] = useState<ReceiptVerificationOutcome | null>(null);

    // Subtle Manager Unlock Drawer
    const [showManagerDrawer, setShowManagerDrawer] = useState(false);
    const [adminKeyInput, setAdminKeyInput] = useState('');
    const [isVerifyingOwner, setIsVerifyingOwner] = useState(false);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const planSpec = getPaidPlanSpec(selectedPlan);

    useEffect(() => {
        if (guestTrial?.email && !emailInput) {
            setEmailInput(guestTrial.email);
        }
        if (guestTrial?.fullName && !fullNameInput) {
            setFullNameInput(guestTrial.fullName);
        }
    }, [guestTrial?.email, guestTrial?.fullName, emailInput, fullNameInput]);

    useEffect(() => {
        let mounted = true;
        setLoadingConfig(true);
        fetchPaymentGatewayConfig()
            .then((cfg) => {
                if (mounted && cfg) {
                    setGatewayConfig(cfg);
                }
            })
            .finally(() => {
                if (mounted) setLoadingConfig(false);
            });
        return () => {
            mounted = false;
        };
    }, []);

    const handleCopyCard = async () => {
        try {
            await navigator.clipboard?.writeText(PAYMENT_CARD_NUMBER);
            setCopiedCard(true);
            setTimeout(() => setCopiedCard(false), 2200);
        } catch {}
    };

    const handleGoogleSignInRestore = async () => {
        setErrorMessage(null);
        setSuccessMessage(null);
        setIsGoogleSigningIn(true);
        try {
            const fbUser = await signInWithGoogleFirebase();
            if (!fbUser || !fbUser.email) {
                throw new Error(isFa ? 'اطلاعات حساب گوگل دریافت نشد.' : 'Google account info unavailable.');
            }
            if (isFirebaseAdminUser(fbUser)) {
                onOwnerAuthenticated();
                setSuccessMessage(
                    isFa
                        ? `✅ ورود مدیر وب‌سایت (${fbUser.email}) تأیید شد؛ کلیه امکانات بدون نیاز به اشتراک آزاد است.`
                        : `✅ Site Manager authenticated (${fbUser.email}); unlimited unrestricted access active.`
                );
                return;
            }
            setEmailInput(fbUser.email);
            if (fbUser.displayName) setFullNameInput(fbUser.displayName);
            const idToken = await fbUser.getIdToken();
            const synced = await syncGoogleSessionWithServer({
                idToken,
                fullName: fbUser.displayName || undefined,
            });
            if (synced?.trial) {
                onTrialAuthenticated(synced.trial);
                if (isPaidSubscriptionActive(synced.trial, false)) {
                    setSuccessMessage(
                        isFa
                            ? `✅ اشتراک فعال شما (${getPlanDisplayLabelFa(synced.trial.plan)} · اعتبار: ${formatRemainingWindow(synced.trial, 'fa')}) روی ایمیل ${fbUser.email} بازیابی شد.`
                            : `✅ Active subscription (${getPlanDisplayLabelEn(synced.trial.plan)}) restored for ${fbUser.email}.`
                    );
                } else {
                    setSuccessMessage(
                        isFa
                            ? `حساب گوگل (${fbUser.email}) متصل شد. اکنون می‌توانید یکی از ۴ طرح اشتراک را انتخاب و فعال نمایید.`
                            : `Google account (${fbUser.email}) connected. Select any plan below to activate.`
                    );
                }
            }
        } catch (err: any) {
            setErrorMessage(
                err?.message ||
                    (isFa ? 'اتصال با حساب گوگل ناموفق بود.' : 'Google sign-in failed.')
            );
        } finally {
            setIsGoogleSigningIn(false);
        }
    };

    const handleOwnerAdminUnlock = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setIsVerifyingOwner(true);
        try {
            const res = await verifyOwnerAdminKey(adminKeyInput);
            if (!res.ok) {
                setErrorMessage(res.message || (isFa ? 'کلید مدیریتی معتبر نیست.' : 'Invalid manager key.'));
            } else {
                onOwnerAuthenticated();
                setShowManagerDrawer(false);
                setAdminKeyInput('');
                setSuccessMessage(
                    isFa
                        ? '✅ ورود مدیر سایت با موفقیت انجام شد. دسترسی کامل و نامحدود فعال است.'
                        : '✅ Manager workspace unlocked with unlimited access.'
                );
            }
        } finally {
            setIsVerifyingOwner(false);
        }
    };

    const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setErrorMessage(null);
        setIsUploadingReceipt(true);
        try {
            const compressed = await compressReceiptFile(file);
            setReceiptFile(compressed);
        } catch (err: any) {
            setErrorMessage(
                err?.message ||
                    (isFa
                        ? 'فایل فیش پرداختی معتبر نیست یا حجم آن بیش از حد مجاز است.'
                        : 'Invalid or oversized receipt file.')
            );
        } finally {
            setIsUploadingReceipt(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleInitiateOnlineGateway = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);
        setVerificationOutcome(null);

        const cleanEmail = emailInput.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
            setErrorMessage(
                isFa
                    ? 'لطفاً یک نشانی ایمیل معتبر برای ثبت و فعال‌سازی اشتراک وارد نمایید.'
                    : 'Please enter a valid email address for subscription activation.'
            );
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await initiateOnlinePayment({
                email: cleanEmail,
                fullName: fullNameInput.trim() || undefined,
                plan: selectedPlan,
            });
            window.location.assign(res.gatewayUrl);
        } catch (err: any) {
            setErrorMessage(
                err?.message ||
                    (isFa
                        ? 'اتصال به درگاه پرداخت آنلاین با خطا مواجه شد.'
                        : 'Could not connect to online payment gateway.')
            );
            if (err?.code === 'GATEWAY_NOT_CONFIGURED') {
                setActiveMethod('card');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmitCardReceipt = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);
        setVerificationOutcome(null);

        const cleanEmail = emailInput.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
            setErrorMessage(
                isFa
                    ? 'لطفاً نشانی ایمیل حساب خود را به‌صورت صحیح وارد نمایید.'
                    : 'Please enter a valid email address.'
            );
            return;
        }
        if (!receiptFile?.dataUrl) {
            setErrorMessage(
                isFa
                    ? 'لطفاً ابتدا تصویر یا PDF فیش واریزی را بارگذاری فرمایید.'
                    : 'Please upload your deposit receipt image or PDF first.'
            );
            return;
        }

        setIsSubmitting(true);
        try {
            const fbUser = auth?.currentUser;
            const res = await submitGuestRenewalRequest({
                email: cleanEmail,
                fullName: fullNameInput.trim() || undefined,
                ownerUid: fbUser?.uid || undefined,
                plan: selectedPlan,
                receiptRef: receiptRef.trim() || undefined,
                receiptFileName: receiptFile.fileName,
                receiptMimeType: receiptFile.mimeType,
                receiptDataUrl: receiptFile.dataUrl,
                note: receiptNote.trim() || undefined,
            });

            if (fbUser && fbUser.emailVerified && fbUser.email?.toLowerCase() === cleanEmail) {
                try {
                    await submitRenewalRequestToFirestore({
                        requestId: res.request.id,
                        guestId: res.request.guestId,
                        email: cleanEmail,
                        fullName: fullNameInput.trim() || undefined,
                        plan: selectedPlan,
                        receiptRef: receiptRef.trim() || undefined,
                        receiptFileName: receiptFile.fileName,
                        receiptMimeType: receiptFile.mimeType,
                        receiptDataUrl: receiptFile.dataUrl,
                        note: receiptNote.trim() || undefined,
                    });
                    if (res.autoActivated && res.trial) {
                        await upsertGuestTrialInFirestore({
                            guestId: res.trial.guestId,
                            email: res.trial.email,
                            fullName: res.trial.fullName,
                            registeredAt: res.trial.registeredAt,
                            expiresAt: res.trial.expiresAt,
                            deviceId: getGuestDeviceId(),
                        });
                    }
                } catch {}
            }

            if (res.verification) {
                setVerificationOutcome(res.verification);
            }

            if (res.autoActivated && res.trial) {
                if (res.token) {
                    saveGuestSession(res.token, res.trial);
                }
                const toastMsg = isFa
                    ? `✅ تطبیق سه‌گانه فیش با موفقیت انجام شد و ${planSpec.labelFa} (${formatTomanFa(planSpec.amountToman)}) فعال گردید.`
                    : `✅ Receipt verified and ${planSpec.labelEn} (${formatTomanEn(planSpec.amountToman)}) activated.`;
                onTrialAuthenticated(res.trial, toastMsg);
                setSuccessMessage(toastMsg);
                setReceiptFile(null);
                setReceiptRef('');
                setReceiptNote('');
            } else {
                setSuccessMessage(
                    isFa
                        ? 'فیش پرداختی در صف بررسی و تأیید نهایی مدیریت ثبت شد و پس از تطبیق روی حساب شما فعال می‌گردد.'
                        : 'Payment receipt submitted for administrative review.'
                );
                setReceiptFile(null);
                setReceiptRef('');
                setReceiptNote('');
            }
        } catch (err: any) {
            setErrorMessage(
                err?.message ||
                    (isFa
                        ? 'ثبت یا بررسی هوشمند فیش پرداختی با خطا مواجه شد.'
                        : 'Failed to submit or verify the payment receipt.')
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const onlineConfigured = gatewayConfig?.onlineGatewayConfigured ?? false;
    const bankName = gatewayConfig?.cardBankName || PAYMENT_BANK_NAME_FA;
    const cardDisplay = gatewayConfig?.cardNumberDisplay || PAYMENT_CARD_DISPLAY;
    const cardHolder = gatewayConfig?.cardHolder || PAYMENT_CARD_HOLDER_FA;

    const freeRemaining = freeQuota?.remaining ?? DAILY_FREE_TOOL_LIMIT;
    const freeUsed = freeQuota?.usedCount ?? 0;

    return (
        <div
            className={`min-h-screen w-full flex flex-col font-[Vazirmatn] ${
                isDark
                    ? 'bg-slate-950 text-slate-100'
                    : 'bg-slate-50 text-slate-900'
            } ${isFa ? 'rtl' : 'ltr'}`}
            dir={isFa ? 'rtl' : 'ltr'}
            lang={lang}
        >
            {/* Top Navigation Header */}
            <header
                className={`sticky top-0 z-30 border-b backdrop-blur-md px-4 sm:px-8 py-3 flex items-center justify-between gap-3 ${
                    isDark
                        ? 'bg-slate-950/90 border-slate-800'
                        : 'bg-white/90 border-slate-200'
                }`}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={onBackHome}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-black transition-colors cursor-pointer ${
                            isDark
                                ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-100'
                                : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                        }`}
                    >
                        {isFa ? (
                            <ArrowRightIcon className="w-4 h-4 text-amber-500" />
                        ) : (
                            <ArrowLeftIcon className="w-4 h-4 text-amber-500" />
                        )}
                        <span>{isFa ? 'بازگشت به صفحه اصلی' : 'Back to Home'}</span>
                    </button>
                    <div className="hidden sm:block min-w-0">
                        <h1 className="text-base sm:text-lg font-black text-amber-500 truncate">
                            {isFa
                                ? 'خرید، تمدید و مدیریت اشتراک خِرَدیار هوشمند'
                                : 'KheradYar AI Subscription & Renewal'}
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                    {isMaster && onOpenOwnerManager && (
                        <button
                            type="button"
                            onClick={onOpenOwnerManager}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-400 text-xs font-black cursor-pointer"
                        >
                            {isFa ? 'پنل مدیریت کاربران' : 'Owner Manager'}
                        </button>
                    )}

                    {!isMaster && (
                        <button
                            type="button"
                            onClick={() => setShowManagerDrawer((v) => !v)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                                isDark
                                    ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                                    : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                            }`}
                        >
                            {isFa ? 'ورود مدیر سایت' : 'Site Manager'}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setTheme(isDark ? 'light' : 'dark')}
                        className={`p-2 rounded-xl border cursor-pointer ${
                            isDark
                                ? 'bg-slate-900 border-slate-700 text-amber-400'
                                : 'bg-white border-slate-300 text-slate-700'
                        }`}
                        aria-label={isFa ? 'تغییر تم' : 'Toggle theme'}
                    >
                        {isDark ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
                    </button>

                    <button
                        type="button"
                        onClick={() => setLang(isFa ? 'en' : 'fa')}
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                            isDark
                                ? 'bg-slate-900 border-slate-700 text-slate-200'
                                : 'bg-white border-slate-300 text-slate-800'
                        }`}
                    >
                        {isFa ? (
                            <>
                                <UKFlagIcon className="w-4 h-3 rounded-xs" />
                                <span>EN</span>
                            </>
                        ) : (
                            <>
                                <IranFlagIcon className="w-4 h-3 rounded-xs" />
                                <span>فا</span>
                            </>
                        )}
                    </button>
                </div>
            </header>

            <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
                {/* Payment Callback Notice */}
                {paymentNotice && (
                    <div
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-bold ${
                            paymentNotice.status === 'success'
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                : paymentNotice.status === 'canceled'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                                : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                        }`}
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <CheckCircleIcon className="w-5 h-5 flex-shrink-0" />
                            <div className="space-y-0.5 text-start">
                                <p>{paymentNotice.message}</p>
                                {paymentNotice.refId && (
                                    <p className="text-[11px] font-mono opacity-90" dir="ltr">
                                        RefID: {paymentNotice.refId}
                                        {paymentNotice.cardPan ? ` • Card: ${paymentNotice.cardPan}` : ''}
                                    </p>
                                )}
                            </div>
                        </div>
                        {onDismissPaymentNotice && (
                            <button
                                type="button"
                                onClick={onDismissPaymentNotice}
                                className="p-1.5 rounded-lg hover:bg-black/15 cursor-pointer"
                            >
                                <XIcon className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                )}

                {/* Collapsible Site Manager Direct Login Drawer */}
                {showManagerDrawer && !isMaster && (
                    <div
                        className={`p-5 rounded-2xl border space-y-4 ${
                            isDark
                                ? 'bg-slate-900 border-amber-500/45'
                                : 'bg-white border-amber-400 shadow-lg'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-black text-amber-400">
                                <KeyIcon className="w-5 h-5" />
                                <span>
                                    {isFa
                                        ? 'ورود اختصاصی مدیر سایت (بدون نیاز به خرید اشتراک و بدون محدودیت)'
                                        : 'Site Manager Direct Sign-In (Unrestricted Free Access)'}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowManagerDrawer(false)}
                                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
                            >
                                <XIcon className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                            <div className="space-y-2">
                                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                                    {isFa
                                        ? `مدیر وب‌سایت (${ADMIN_EMAIL}) می‌تواند با یک کلیک از طریق حساب گوگل یا با وارد کردن کلید مدیریتی سرور، بدون خرید اشتراک وارد کلیه بخش‌ها شود.`
                                        : `Site manager (${ADMIN_EMAIL}) can sign in directly with Google Auth or Admin Key without any subscription requirement.`}
                                </p>
                                <button
                                    type="button"
                                    onClick={handleGoogleSignInRestore}
                                    disabled={isGoogleSigningIn}
                                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-black text-xs border border-slate-300 shadow flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <CloudIcon className="w-4 h-4 text-sky-600" />
                                    <span>
                                        {isFa
                                            ? `ورود مستقیم مدیر با گوگل (${ADMIN_EMAIL})`
                                            : `Manager Google Sign-In (${ADMIN_EMAIL})`}
                                    </span>
                                </button>
                            </div>

                            <form onSubmit={handleOwnerAdminUnlock} className="flex flex-col sm:flex-row gap-2">
                                <input
                                    type="password"
                                    value={adminKeyInput}
                                    onChange={(e) => setAdminKeyInput(e.target.value)}
                                    placeholder="ADMIN_RENEWAL_KEY"
                                    dir="ltr"
                                    required
                                    className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs font-mono outline-none focus:border-amber-500 ${
                                        isDark
                                            ? 'bg-slate-950 border-slate-700 text-white'
                                            : 'bg-slate-50 border-slate-300 text-slate-900'
                                    }`}
                                />
                                <button
                                    type="submit"
                                    disabled={isVerifyingOwner}
                                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
                                >
                                    {isVerifyingOwner
                                        ? isFa
                                            ? 'در حال بررسی...'
                                            : 'Verifying...'
                                        : isFa
                                        ? 'ورود مدیر'
                                        : 'Unlock Manager'}
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* Current Status Banner */}
                <section
                    className={`p-5 rounded-3xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                        isMaster
                            ? 'bg-amber-500/10 border-amber-500/45'
                            : isPaidActive
                            ? 'bg-emerald-500/10 border-emerald-500/40'
                            : isDark
                            ? 'bg-slate-900/90 border-slate-800'
                            : 'bg-white border-slate-200 shadow-sm'
                    }`}
                >
                    <div className="space-y-1.5 text-start">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                    isMaster
                                        ? 'bg-amber-400'
                                        : isPaidActive
                                        ? 'bg-emerald-400'
                                        : 'bg-sky-400'
                                }`}
                            />
                            <h2 className="text-sm sm:text-base font-black">
                                {isMaster
                                    ? isFa
                                        ? 'حساب مدیر و مالک وب‌سایت — دسترسی کامل و نامحدود بدون نیاز به اشتراک'
                                        : 'Site Owner Workspace — Unrestricted Free Access'
                                    : isPaidActive && guestTrial
                                    ? isFa
                                        ? `اشتراک فعال شما: ${getPlanDisplayLabelFa(guestTrial.plan)} (اعتبار: ${formatRemainingWindow(guestTrial, 'fa')})`
                                        : `Active Plan: ${getPlanDisplayLabelEn(guestTrial.plan)} (${formatRemainingWindow(guestTrial, 'en')})`
                                    : isFa
                                    ? `دسترسی رایگان عمومی: ${freeRemaining} از ${DAILY_FREE_TOOL_LIMIT} نوبت باقیمانده در ۲۴ ساعت اخیر (${freeUsed} مصرف‌شده)`
                                    : `Free Public Access: ${freeRemaining} of ${DAILY_FREE_TOOL_LIMIT} uses remaining in 24h (${freeUsed} used)`}
                            </h2>
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                            {isMaster
                                ? isFa
                                    ? 'شما به عنوان مدیر سامانه به تمامی ابزارها، امکانات آفلاین و دانلود بسته هوش مصنوعی جمینای، پژوهش و نگارش کتاب و فرامیزها بدون هیچ محدودیتی دسترسی دارید.'
                                    : 'As Site Manager, every feature, Offline AI Pack, Book Writing, and Workbenches are unrestricted.'
                                : isPaidActive && guestTrial
                                ? isFa
                                    ? `ایمیل متصل: ${guestTrial.email} • رایانه ${guestTrial.boundDevices?.desktopCount ?? 0}/۱ و موبایل ${guestTrial.boundDevices?.mobileCount ?? 0}/۱ • تمدید زودهنگام به انتهای اعتبار فعلی اضافه می‌شود.`
                                    : `Email: ${guestTrial.email} • Desktop ${guestTrial.boundDevices?.desktopCount ?? 0}/1 & Mobile ${guestTrial.boundDevices?.mobileCount ?? 0}/1`
                                : isFa
                                ? 'امکانات آفلاین و دانلود بسته منابع هوش مصنوعی جمینای، پژوهش و نگارش کتاب، فرامیز حقوقی و فرامیز پژوهشی نیازمند اشتراک فعال پولی هستند؛ سایر ابزارها روزانه تا ۳ بار رایگان در دسترس‌اند.'
                                : 'Offline capabilities & Gemini Offline AI Pack download, Book Research & Writing, Legal Workbench, and Research Workbench require an active paid plan; all other tools include 3 free uses per 24 hours.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        {isPaidActive && onOpenOfflineCenter && (
                            <button
                                type="button"
                                onClick={onOpenOfflineCenter}
                                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs cursor-pointer shadow-sm"
                            >
                                {isFa ? '⬇️ دانلود بسته آفلاین منابع جمینای' : '⬇️ Download Offline Gemini Pack'}
                            </button>
                        )}
                        {!isMaster && (
                            <button
                                type="button"
                                onClick={handleGoogleSignInRestore}
                                disabled={isGoogleSigningIn}
                                className={`px-4 py-2 rounded-xl border text-xs font-black flex items-center gap-2 cursor-pointer transition-colors ${
                                    isDark
                                        ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                                        : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-900'
                                }`}
                            >
                                <CloudIcon className="w-4 h-4 text-sky-400" />
                                <span>
                                    {isGoogleSigningIn
                                        ? isFa
                                            ? 'در حال اتصال...'
                                            : 'Connecting...'
                                        : isFa
                                        ? 'بازیابی یا ورود با حساب گوگل'
                                        : 'Restore / Sign in with Google'}
                                </span>
                            </button>
                        )}
                        {auth?.currentUser && (
                            <button
                                type="button"
                                onClick={() => void signOutFirebase()}
                                className="px-3 py-2 rounded-xl border border-slate-700 text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                                {isFa ? 'خروج از گوگل' : 'Sign Out'}
                            </button>
                        )}
                    </div>
                </section>

                {/* Feature Matrix: Paid-Only 4 Pillars vs 3/24h Free */}
                <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-start">
                    {[
                        {
                            icon: CloudIcon,
                            titleFa: '۱. امکانات آفلاین و بسته جمینای',
                            descFa: 'دانلود بسته فشرده منابع هوش مصنوعی جمینای (.zip) و اجرای کامل بدون اینترنت',
                            titleEn: '1. Offline Mode & Gemini Pack',
                            descEn: 'Download compressed Offline Gemini AI resource pack & work disconnected',
                        },
                        {
                            icon: BookIcon,
                            titleFa: '۲. پژوهش و نگارش کتاب',
                            descFa: 'چرخه کامل تألیف کتاب، رساله و مقاله حقوقی تراز دکتری با استناد علمی دقیق',
                            titleEn: '2. Research & Book Writing',
                            descEn: 'End-to-end doctoral book, thesis & monograph research workbench',
                        },
                        {
                            icon: EnterpriseWorkbenchIcon,
                            titleFa: '۳. فرامیز حقوقی سازمانی',
                            descFa: 'خزانه انبوه پرونده‌ها، جدول مرور همزمان و کتابچه ویرایش قراردادها',
                            titleEn: '3. Legal Workbench',
                            descEn: 'Matter Document Vaults, Review Tables & Playbook DOCX Redlining',
                        },
                        {
                            icon: SparklesIcon,
                            titleFa: '۴. فرامیز پژوهشی پیشرفته',
                            descFa: 'بایگانی فیش‌برداری، کدگذاری مبانی نظری و هم‌افزایی پژوهش‌های تطبیقی',
                            titleEn: '4. Research Workbench',
                            descEn: 'Scholarly study cards, thematic coding & comparative synthesis archive',
                        },
                    ].map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.titleEn}
                                className={`p-4 rounded-2xl border space-y-1.5 ${
                                    isDark
                                        ? 'bg-slate-900/70 border-amber-500/25'
                                        : 'bg-white border-amber-300/60 shadow-xs'
                                }`}
                            >
                                <div className="flex items-center gap-2 text-amber-500 font-black text-xs">
                                    <Icon className="w-4 h-4 flex-shrink-0" />
                                    <span>{isFa ? item.titleFa : item.titleEn}</span>
                                </div>
                                <p className="text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
                                    {isFa ? item.descFa : item.descEn}
                                </p>
                            </div>
                        );
                    })}
                </section>

                {/* 4 Official Paid Plan Cards */}
                <section className="space-y-3 text-start">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h2 className="text-base sm:text-lg font-black">
                            {isFa
                                ? 'انتخاب طرح اشتراک (۴ طرح رسمی بدون محدودیت ابزارها):'
                                : 'Choose Your Subscription Plan (4 Official Tiers):'}
                        </h2>
                        <span className="text-xs text-[var(--color-text-secondary)]">
                            {isFa
                                ? 'سایر ابزارهای عمومی برای کاربران بدون اشتراک تا ۳ نوبت در ۲۴ ساعت رایگان است'
                                : 'Other general tools remain free up to 3 uses per 24 hours'}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        {SUBSCRIPTION_PLANS.map((plan) => {
                            const active = selectedPlan === plan.id;
                            return (
                                <button
                                    key={plan.id}
                                    type="button"
                                    onClick={() => setSelectedPlan(plan.id)}
                                    className={`relative p-5 rounded-2xl border text-start transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                                        active
                                            ? isDark
                                                ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/35 shadow-xl'
                                                : 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/35 shadow-lg'
                                            : isDark
                                            ? 'bg-slate-900/80 border-slate-800 hover:border-amber-500/50'
                                            : 'bg-white border-slate-200 hover:border-amber-400 shadow-xs'
                                    }`}
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-black">
                                                {isFa ? plan.labelFa : plan.labelEn}
                                            </span>
                                            {(plan.badgeFa || plan.badgeEn) && (
                                                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/35">
                                                    {isFa ? plan.badgeFa : plan.badgeEn}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-[11px] text-[var(--color-text-secondary)]">
                                            {isFa
                                                ? `${plan.durationDays.toLocaleString('fa-IR')} روز اعتبار کامل`
                                                : `${plan.durationDays} full days access`}
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t border-[var(--color-border)]/60 flex items-baseline justify-between gap-2">
                                        <span className="text-xl font-black text-amber-500 tabular-nums">
                                            {isFa
                                                ? plan.amountToman.toLocaleString('fa-IR')
                                                : plan.amountToman.toLocaleString('en-US')}
                                        </span>
                                        <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                                            {isFa ? 'تومان' : 'Tomans'}
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Payment Gateway & Receipt Checkout Panel */}
                <section
                    className={`rounded-3xl border overflow-hidden shadow-xl ${
                        isDark
                            ? 'bg-slate-900/85 border-slate-800'
                            : 'bg-white border-slate-200'
                    }`}
                >
                    <div className="grid grid-cols-1 lg:grid-cols-12">
                        {/* Selected Plan Summary Column */}
                        <div
                            className={`lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-6 border-b lg:border-b-0 ${
                                isFa ? 'lg:border-l' : 'lg:border-r'
                            } border-[var(--color-border)] ${
                                isDark
                                    ? 'bg-gradient-to-b from-slate-900 via-slate-900/60 to-amber-950/20'
                                    : 'bg-gradient-to-b from-slate-50 via-white to-amber-50/40'
                            }`}
                        >
                            <div className="space-y-4 text-start">
                                <div className="flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-500 flex-shrink-0">
                                        <BanknotesIcon className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-amber-500 uppercase">
                                            {isFa ? 'تسویه امن و فعال‌سازی آنی' : 'Secure Checkout & Instant Unlock'}
                                        </p>
                                        <h3 className="text-lg font-black">
                                            {isFa ? planSpec.labelFa : planSpec.labelEn}
                                        </h3>
                                    </div>
                                </div>

                                <div
                                    className={`p-4 sm:p-5 rounded-2xl border ${
                                        isDark
                                            ? 'bg-slate-950/80 border-amber-500/35'
                                            : 'bg-amber-50/70 border-amber-300'
                                    }`}
                                >
                                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-2xl sm:text-3xl font-black text-amber-500 tabular-nums">
                                                {isFa
                                                    ? planSpec.amountToman.toLocaleString('fa-IR')
                                                    : planSpec.amountToman.toLocaleString('en-US')}
                                            </span>
                                            <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                                                {isFa
                                                    ? `تومان / ${planSpec.durationDays.toLocaleString('fa-IR')} روز`
                                                    : `Tomans / ${planSpec.durationDays} Days`}
                                            </span>
                                        </div>
                                        <span className="text-[11px] font-bold text-emerald-500">
                                            {isFa ? 'تمدید بدون سوخت اعتبار' : 'Additive Renewal'}
                                        </span>
                                    </div>
                                    <ul className="mt-3 space-y-1.5 text-xs text-[var(--color-text-secondary)]">
                                        <li className="flex items-center gap-1.5">
                                            <CheckIcon className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                                            <span>
                                                {isFa
                                                    ? 'رفع محدودیت ۳ بار در ۲۴ ساعت برای کلیه ابزارهای پژوهشی و قضایی'
                                                    : 'Unlimited daily queries across all research & judicial tools'}
                                            </span>
                                        </li>
                                        <li className="flex items-center gap-1.5">
                                            <CheckIcon className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                                            <span>
                                                {isFa
                                                    ? 'دانلود بسته آفلاین منابع جمینای، نگارش کتاب و هر دو فرامیز سازمانی'
                                                    : 'Unlocks Offline Gemini AI Pack, Book Writing & Enterprise Workbenches'}
                                            </span>
                                        </li>
                                        <li className="flex items-center gap-1.5">
                                            <CheckIcon className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                                            <span>
                                                {isFa
                                                    ? 'قابل استفاده هم‌زمان روی ۱ رایانه/لپ‌تاپ و ۱ گوشی موبایل'
                                                    : 'Active across up to 1 Desktop & 1 Mobile device'}
                                            </span>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-[var(--color-border)]/70 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] text-[var(--color-text-secondary)] text-start">
                                <div className="flex items-start gap-2">
                                    <ShieldCheckIcon className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                                    <span>
                                        {isFa
                                            ? 'تطبیق مبلغ منحصراً در سمت سرور و ثبت دائمی در پایگاه‌داده'
                                            : 'Server-authoritative amount verification'}
                                    </span>
                                </div>
                                <div className="flex items-start gap-2">
                                    <LockClosedIcon className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                    <span>
                                        {isFa
                                            ? 'فعال‌سازی مستقیم بر پایه ایمیل بدون لینک دستی'
                                            : 'Direct email-bound instant activation'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Payment Method Form Column */}
                        <div className="lg:col-span-7 p-6 sm:p-7 space-y-5 text-start">
                            <div
                                className={`p-1 rounded-2xl border grid grid-cols-2 gap-1.5 ${
                                    isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-100 border-slate-200'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveMethod('online');
                                        setErrorMessage(null);
                                    }}
                                    className={`px-3.5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer truncate ${
                                        activeMethod === 'online'
                                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                                            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                    }`}
                                >
                                    {isFa ? 'درگاه آنلاین شاپرک (کلیه کارت‌های شتاب)' : 'Online Shaparak Gateway'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveMethod('card');
                                        setErrorMessage(null);
                                    }}
                                    className={`px-3.5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer truncate ${
                                        activeMethod === 'card'
                                            ? 'bg-emerald-600 text-white shadow-sm'
                                            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                    }`}
                                >
                                    {isFa ? 'کارت‌به‌کارت + تأیید آنی فیش با AI' : 'Card-to-Card + AI Verify'}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold mb-1.5 text-[var(--color-text-secondary)]">
                                        {isFa ? 'ایمیل حساب کاربری جهت فعال‌سازی *' : 'Account Email Address *'}
                                    </label>
                                    <input
                                        type="email"
                                        dir="ltr"
                                        required
                                        value={emailInput}
                                        onChange={(e) => setEmailInput(e.target.value)}
                                        placeholder="name@example.com"
                                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono outline-none focus:border-amber-500 ${
                                            isDark
                                                ? 'bg-slate-950/80 border-slate-700 text-white'
                                                : 'bg-slate-50 border-slate-300 text-slate-900'
                                        }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold mb-1.5 text-[var(--color-text-secondary)]">
                                        {isFa ? 'نام و نام خانوادگی (اختیاری)' : 'Full Name (Optional)'}
                                    </label>
                                    <input
                                        type="text"
                                        value={fullNameInput}
                                        onChange={(e) => setFullNameInput(e.target.value)}
                                        placeholder={isFa ? 'مثلاً: دکتر حسینی — وکیل پایه یک' : 'e.g., Dr. Hosseini'}
                                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-amber-500 ${
                                            isDark
                                                ? 'bg-slate-950/80 border-slate-700 text-white'
                                                : 'bg-slate-50 border-slate-300 text-slate-900'
                                        }`}
                                    />
                                </div>
                            </div>

                            {errorMessage && (
                                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-400 font-semibold leading-relaxed">
                                    {errorMessage}
                                </div>
                            )}

                            {successMessage && (
                                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-400 font-bold flex items-start gap-2 leading-relaxed">
                                    <CheckCircleIcon className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                    <span>{successMessage}</span>
                                </div>
                            )}

                            {verificationOutcome && (
                                <div
                                    className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                                        verificationOutcome.verifiedMatch
                                            ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                                            : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                                    }`}
                                >
                                    <div className="font-black flex items-center gap-1.5">
                                        <SparklesIcon className="w-4 h-4 flex-shrink-0" />
                                        <span>{isFa ? 'نتیجه ممیزی ۳گانه هوشمند فیش:' : '3-Point AI Receipt Verification:'}</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                                        <div className="p-2 rounded-lg bg-black/20">
                                            {verificationOutcome.isValidBankReceipt
                                                ? (isFa ? '✓ رسید معتبر بانکی' : '✓ Valid Receipt')
                                                : (isFa ? '• نیازمند بازبینی رسید' : '• Check Receipt')}
                                        </div>
                                        <div className="p-2 rounded-lg bg-black/20">
                                            {verificationOutcome.amountMatched
                                                ? (isFa
                                                    ? `✓ تطابق مبلغ ${formatTomanFa(planSpec.amountToman)}`
                                                    : `✓ Amount Matched`)
                                                : (isFa ? '• بررسی مبلغ واریزی' : '• Verify Amount')}
                                        </div>
                                        <div className="p-2 rounded-lg bg-black/20">
                                            {verificationOutcome.recipientMatched
                                                ? (isFa ? '✓ تطابق حساب مقصد' : '✓ Recipient Matched')
                                                : (isFa ? '• بررسی حساب مقصد' : '• Verify Recipient')}
                                        </div>
                                    </div>
                                    <p className="text-[11px] opacity-90">{verificationOutcome.verificationSummary}</p>
                                </div>
                            )}

                            {activeMethod === 'online' ? (
                                <form onSubmit={handleInitiateOnlineGateway} className="space-y-4">
                                    <div
                                        className={`p-4 rounded-2xl border space-y-2 text-xs ${
                                            isDark
                                                ? 'bg-slate-950/60 border-slate-800 text-slate-300'
                                                : 'bg-slate-50 border-slate-200 text-slate-700'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <span className="font-bold text-[var(--color-text-primary)]">
                                                {isFa
                                                    ? 'تسویه برخط شبکه شاپرک (زرین‌پال)'
                                                    : 'Shaparak Online Settlement (ZarinPal)'}
                                            </span>
                                            {!loadingConfig && (
                                                <span
                                                    className={`text-[11px] font-bold ${
                                                        onlineConfigured ? 'text-emerald-500' : 'text-amber-500'
                                                    }`}
                                                >
                                                    {onlineConfigured
                                                        ? isFa
                                                            ? 'آماده اتصال مستقیم به شاپرک'
                                                            : 'Gateway Ready'
                                                        : isFa
                                                        ? 'در انتظار تنظیم کد پذیرنده روی سرور'
                                                        : 'Awaiting Merchant ID'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
                                            {onlineConfigured
                                                ? isFa
                                                    ? `پس از کلیک، به درگاه امن شاپرک هدایت می‌شوید و بلافاصله پس از تأیید مبلغ ${formatTomanFa(planSpec.amountToman)}، اشتراک روی ایمیل شما فعال می‌شود.`
                                                    : `Redirect to Shaparak for ${formatTomanEn(planSpec.amountToman)}. Activates immediately upon callback.`
                                                : isFa
                                                ? 'در این لحظه کد پذیرنده زرین‌پال (ZARINPAL_MERCHANT_ID) روی سرور تنظیم نشده است. می‌توانید از روش «کارت‌به‌کارت + تأیید آنی با AI» در تب مجاور استفاده فرمایید.'
                                                : 'ZARINPAL_MERCHANT_ID is not yet set on server; please use Card-to-Card + AI Receipt Verification.'}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="flex-1 min-w-[220px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <RefreshIcon className="w-4 h-4 animate-spin" />
                                                    <span>{isFa ? 'در حال اتصال به شاپرک...' : 'Connecting...'}</span>
                                                </>
                                            ) : (
                                                <>
                                                    <BanknotesIcon className="w-4 h-4" />
                                                    <span>
                                                        {isFa
                                                            ? `پرداخت آنلاین ${formatTomanFa(planSpec.amountToman)} (${planSpec.labelFa})`
                                                            : `Pay ${formatTomanEn(planSpec.amountToman)} (${planSpec.labelEn})`}
                                                    </span>
                                                </>
                                            )}
                                        </button>
                                        {!onlineConfigured && (
                                            <button
                                                type="button"
                                                onClick={() => setActiveMethod('card')}
                                                className="px-4 py-3.5 rounded-2xl border border-emerald-500/45 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold text-xs cursor-pointer"
                                            >
                                                {isFa ? 'استفاده از کارت‌به‌کارت آنی' : 'Use Card-to-Card'}
                                            </button>
                                        )}
                                    </div>
                                </form>
                            ) : (
                                <form onSubmit={handleSubmitCardReceipt} className="space-y-4">
                                    <div
                                        className={`p-4 rounded-2xl border space-y-2.5 ${
                                            isDark
                                                ? 'bg-slate-950/75 border-emerald-500/35'
                                                : 'bg-emerald-50/60 border-emerald-300'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                                            <span className="font-bold text-emerald-500">{bankName}</span>
                                            <span className="font-bold text-[var(--color-text-primary)]">
                                                {isFa ? `به نام ${cardHolder}` : cardHolder}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 flex-wrap">
                                            <span
                                                dir="ltr"
                                                className="font-mono text-base sm:text-lg font-black tracking-wider text-[var(--color-text-primary)] select-all"
                                            >
                                                {cardDisplay}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleCopyCard}
                                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                            >
                                                {copiedCard ? (
                                                    <CheckIcon className="w-3.5 h-3.5" />
                                                ) : (
                                                    <ClipboardIcon className="w-3.5 h-3.5" />
                                                )}
                                                <span>{copiedCard ? (isFa ? 'کپی شد' : 'Copied') : isFa ? 'کپی شماره کارت' : 'Copy Card'}</span>
                                            </button>
                                        </div>
                                        <div className="text-[11px] font-bold text-amber-400">
                                            {isFa
                                                ? `مبلغ قابل واریز برای ${planSpec.labelFa}: ${formatTomanFa(planSpec.amountToman)}`
                                                : `Deposit Amount for ${planSpec.labelEn}: ${formatTomanEn(planSpec.amountToman)}`}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/*,application/pdf"
                                                onChange={handleReceiptFileChange}
                                                className="hidden"
                                            />
                                            {receiptFile ? (
                                                <div
                                                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                                                        isDark
                                                            ? 'bg-slate-950/80 border-emerald-500/40 text-emerald-300'
                                                            : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                                    }`}
                                                >
                                                    <span className="truncate font-semibold">{receiptFile.fileName}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setReceiptFile(null)}
                                                        className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-400 cursor-pointer flex-shrink-0"
                                                    >
                                                        <TrashIcon className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={isUploadingReceipt}
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className={`w-full py-2.5 px-3.5 rounded-xl border border-dashed text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                                                        isDark
                                                            ? 'border-slate-600 hover:border-emerald-400 text-slate-200 bg-slate-950/50'
                                                            : 'border-slate-300 hover:border-emerald-500 text-slate-700 bg-slate-50'
                                                    }`}
                                                >
                                                    <ArrowUpTrayIcon className="w-4 h-4 text-emerald-500" />
                                                    <span>
                                                        {isUploadingReceipt
                                                            ? isFa
                                                                ? 'در حال آماده‌سازی...'
                                                                : 'Processing...'
                                                            : isFa
                                                            ? 'بارگذاری تصویر یا PDF فیش واریز *'
                                                            : 'Upload Receipt Image / PDF *'}
                                                    </span>
                                                </button>
                                            )}
                                        </div>

                                        <input
                                            type="text"
                                            dir="ltr"
                                            value={receiptRef}
                                            onChange={(e) => setReceiptRef(e.target.value)}
                                            placeholder={isFa ? 'شماره پیگیری / ارجاع (اختیاری)' : 'Tracking Ref (Optional)'}
                                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono outline-none focus:border-emerald-500 ${
                                                isDark
                                                    ? 'bg-slate-950/80 border-slate-700 text-white'
                                                    : 'bg-slate-50 border-slate-300 text-slate-900'
                                            }`}
                                        />
                                    </div>

                                    <input
                                        type="text"
                                        value={receiptNote}
                                        onChange={(e) => setReceiptNote(e.target.value)}
                                        placeholder={isFa ? 'توضیحات تکمیلی یا نام واریزکننده (اختیاری)' : 'Payer note (optional)'}
                                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-emerald-500 ${
                                            isDark
                                                ? 'bg-slate-950/80 border-slate-700 text-white'
                                                : 'bg-slate-50 border-slate-300 text-slate-900'
                                        }`}
                                    />

                                    <button
                                        type="submit"
                                        disabled={isSubmitting || isUploadingReceipt}
                                        className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <RefreshIcon className="w-4 h-4 animate-spin" />
                                                <span>{isFa ? 'در حال بررسی هوشمند فیش با Gemini...' : 'Verifying receipt...'}</span>
                                            </>
                                        ) : (
                                            <>
                                                <SparklesIcon className="w-4 h-4" />
                                                <span>
                                                    {isFa
                                                        ? `ثبت فیش ${planSpec.labelFa} (${formatTomanFa(planSpec.amountToman)}) و فعال‌سازی آنی`
                                                        : `Submit Receipt (${planSpec.labelEn})`}
                                                </span>
                                            </>
                                        )}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
};
