import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from 'firebase/auth';
import {
  GuestTrialInfo,
  Language,
  PaidRenewalPlan,
  RenewalRequestRecord,
  UserHistoryEventType,
  UserStatusHistoryEntry,
} from '../types';
import {
  XIcon,
  KeyIcon,
  CheckIcon,
  ClipboardIcon,
  SparklesIcon,
  RefreshIcon,
  TrashIcon,
  CheckCircleIcon,
  BanknotesIcon,
  CloudIcon,
  UserIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  PencilIcon,
} from './Icons';
import {
  RENEWAL_CONTACT_EMAIL,
  PAYMENT_BANK_NAME_FA,
  PAYMENT_CARD_DISPLAY,
  PAYMENT_CARD_HOLDER_FA,
  SUBSCRIPTION_PLANS,
  isPaidRenewalPlan,
  getPaidPlanSpec,
  getPlanDisplayLabelFa,
  formatTomanFa,
  formatRemainingWindow,
  fetchOwnerGuests,
  activateOwnerGuestDirectly,
  approveOwnerRenewal,
  rejectOwnerRenewal,
  stopOwnerRenewal,
  syncCloudTrialsToServer,
  updateOwnerGuestProfile,
  resetOwnerGuestDevices,
  deleteOwnerGuest,
  sendOwnerTestEmail,
} from '../services/guestTrialService';
import {
  ADMIN_EMAIL,
  subscribeFirebaseAuth,
  signInWithGoogleFirebase,
  signOutFirebase,
  isFirebaseAdminUser,
  subscribeAllGuestsAndRenewalsForAdmin,
  adminUpsertGuestInFirestore,
  adminUpsertRenewalRequestInFirestore,
  adminApproveRenewalInFirestore,
  adminRejectRenewalInFirestore,
  adminStopRenewalInFirestore,
  adminResetGuestDevicesInFirestore,
  adminDeleteGuestInFirestore,
  fetchGuestHistoryFromFirestore,
} from '../services/firebaseService';

interface OwnerGuestManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

type DirectoryFilterTab = 'segregated' | 'paid' | 'free';

export const OwnerGuestManagerModal: React.FC<OwnerGuestManagerModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const isFa = lang === 'fa';
  const [liveAppVersion, setLiveAppVersion] = useState<string>('');
  const [guests, setGuests] = useState<GuestTrialInfo[]>([]);
  const [renewalRequests, setRenewalRequests] = useState<RenewalRequestRecord[]>([]);
  const [loadingGuests, setLoadingGuests] = useState(false);
  const [emailDispatchStatus, setEmailDispatchStatus] = useState<{
    configured: boolean;
    provider: 'resend' | 'webhook' | 'none';
  } | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isConnectingCloud, setIsConnectingCloud] = useState(false);
  const [cloudSyncedCount, setCloudSyncedCount] = useState<number>(0);

  const [guestEmail, setGuestEmail] = useState('');
  const [guestFullName, setGuestFullName] = useState('');
  const [selectedPaidPlan, setSelectedPaidPlan] = useState<PaidRenewalPlan>('monthly_1m');
  const [generatedNotice, setGeneratedNotice] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);
  const [previewReceiptReq, setPreviewReceiptReq] = useState<RenewalRequestRecord | null>(null);

  // Directory segregation, search, inline name editing & per-user history
  const [directoryTab, setDirectoryTab] = useState<DirectoryFilterTab>('segregated');
  const [directorySearch, setDirectorySearch] = useState('');
  const [editingNameEmail, setEditingNameEmail] = useState<string | null>(null);
  const [editingNameValue, setEditingNameValue] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [historyTargetEmail, setHistoryTargetEmail] = useState<string | null>(null);
  const [cloudHistoryEntries, setCloudHistoryEntries] = useState<UserStatusHistoryEntry[]>([]);
  const [loadingCloudHistory, setLoadingCloudHistory] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Manager «توقف تمدید» state
  const [stopTarget, setStopTarget] = useState<{ requestId?: string; email: string; label: string } | null>(null);
  const [stopReasonInput, setStopReasonInput] = useState('');
  const [stoppingRenewal, setStoppingRenewal] = useState(false);
  const [lastStopMailtoHref, setLastStopMailtoHref] = useState<string | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);

  const isAdminCloudReady = isFirebaseAdminUser(firebaseUser);
  const lastCloudSyncRef = useRef<string>('');

  const loadGuests = useCallback(async () => {
    setLoadingGuests(true);
    try {
      const data = await fetchOwnerGuests();
      setGuests(data.guests || []);
      setRenewalRequests(data.renewalRequests || []);
      if (data.emailDispatchStatus) {
        setEmailDispatchStatus(data.emailDispatchStatus);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'خطا در دریافت فهرست مهمان‌ها' : 'Failed to load guest accounts'));
    } finally {
      setLoadingGuests(false);
    }
  }, [isFa]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setStatusNotice(null);
    loadGuests();
    fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.version) setLiveAppVersion(String(data.version));
      })
      .catch(() => {});
    const unsub = subscribeFirebaseAuth((user) => {
      setFirebaseUser(user);
    });
    return () => unsub();
  }, [isOpen, loadGuests]);

  // Two-way real-time Firestore <-> Express persistence sync when verified Admin is signed in
  useEffect(() => {
    if (!isOpen || !isAdminCloudReady) return;
    let latestCloudTrials: GuestTrialInfo[] = [];
    let latestCloudReqs: RenewalRequestRecord[] = [];
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const performTwoWaySync = async () => {
      try {
        const fingerprint = `${latestCloudTrials
          .map((t) => `${t.email}:${t.expiresAt}:${t.status || ''}:${t.stopReason || ''}`)
          .join('|')}__${latestCloudReqs
          .map((r) => `${r.id}:${r.status}:${r.stopReason || ''}`)
          .join('|')}`;
        if (fingerprint === lastCloudSyncRef.current) return;
        lastCloudSyncRef.current = fingerprint;

        const synced = await syncCloudTrialsToServer({
          trials: latestCloudTrials,
          renewalRequests: latestCloudReqs,
        });
        const mergedGuests = synced.guests || [];
        const mergedReqs = synced.renewalRequests || [];
        setGuests(mergedGuests);
        setRenewalRequests(mergedReqs);
        setCloudSyncedCount(mergedGuests.length);

        // Push any server-only or updated email guests/requests up to Firestore so they survive restarts too
        const cloudEmails = new Set(latestCloudTrials.map((t) => t.email.toLowerCase()));

        for (const g of mergedGuests) {
          const cloudRec = latestCloudTrials.find((c) => c.email.toLowerCase() === g.email.toLowerCase());
          if (
            !cloudRec ||
            g.expiresAt > cloudRec.expiresAt ||
            g.status !== cloudRec.status ||
            (g.fullName || '') !== (cloudRec.fullName || '') ||
            !cloudEmails.has(g.email.toLowerCase())
          ) {
            await adminUpsertGuestInFirestore(g);
          }
        }
        for (const r of mergedReqs) {
          const cloudReq = latestCloudReqs.find((c) => c.id === r.id);
          if (!cloudReq || (cloudReq.status !== r.status && r.status !== 'pending')) {
            await adminUpsertRenewalRequestInFirestore(r);
          }
        }
      } catch (err) {
        console.warn('Cloud two-way sync warning:', err);
      }
    };

    const scheduleSync = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void performTwoWaySync();
      }, 300);
    };

    const unsubCloud = subscribeAllGuestsAndRenewalsForAdmin(
      (trials) => {
        latestCloudTrials = trials;
        setCloudSyncedCount(trials.length);
        scheduleSync();
      },
      (reqs) => {
        latestCloudReqs = reqs;
        scheduleSync();
      }
    );

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      unsubCloud();
    };
  }, [isOpen, isAdminCloudReady]);

  if (!isOpen) return null;

  const handleAdminGoogleConnect = async () => {
    setErrorMsg(null);
    setIsConnectingCloud(true);
    try {
      const user = await signInWithGoogleFirebase();
      if (!isFirebaseAdminUser(user)) {
        await signOutFirebase();
        setErrorMsg(
          isFa
            ? `برای دسترسی به پایگاه‌داده دائمی مدیر، لطفاً با ایمیل رسمی مدیر (${ADMIN_EMAIL}) وارد شوید.`
            : `Please sign in with the official Site Manager email (${ADMIN_EMAIL}).`
        );
      } else {
        setStatusNotice(
          isFa
            ? `اتصال به پایگاه‌داده دائمی Firestore با حساب ${user.email} برقرار و همگام‌سازی آغاز شد.`
            : `Connected to Firestore persistent database as ${user.email}.`
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'اتصال حساب گوگل ناموفق بود.' : 'Google Sign-In failed.'));
    } finally {
      setIsConnectingCloud(false);
    }
  };

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {}
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setGenerating(true);
    try {
      const trimmedEmail = guestEmail.trim();
      const trimmedFullName = guestFullName.trim();
      if (!trimmedEmail) {
        setErrorMsg(isFa ? 'وارد کردن نشانی ایمیل کاربر الزامی است.' : 'User email address is required.');
        setGenerating(false);
        return;
      }

      const result = await activateOwnerGuestDirectly({
        action: 'paid_plan',
        plan: selectedPaidPlan,
        email: trimmedEmail,
        fullName: trimmedFullName || undefined,
      });
      if (result.trial && isAdminCloudReady) {
        try {
          await adminUpsertGuestInFirestore(result.trial);
        } catch {}
      }
      const spec = getPaidPlanSpec(selectedPaidPlan);
      setGeneratedNotice(
        isFa
          ? `✅ اشتراک ${spec.labelFa} (${spec.amountTomanFormattedFa}) برای ${trimmedFullName ? `${trimmedFullName} (${trimmedEmail})` : trimmedEmail} به‌صورت مستقیم روی سرور فعال و ذخیره شد.`
          : `✅ ${spec.labelEn} directly activated for ${trimmedEmail}.`
      );
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'خطا در ثبت ایمیل یا فعال‌سازی اشتراک کاربر.' : 'Failed to activate user account.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleInstantApproveRequest = async (req: RenewalRequestRecord) => {
    setErrorMsg(null);
    setStatusNotice(null);
    setProcessingReqId(req.id);
    try {
      const res = await approveOwnerRenewal({
        requestId: req.id,
        email: req.email,
        plan: req.plan,
        reviewedByEmail: firebaseUser?.email || RENEWAL_CONTACT_EMAIL,
      });
      if (isAdminCloudReady) {
        try {
          await adminApproveRenewalInFirestore({
            requestId: req.id,
            trial: res.trial,
            plan: req.plan,
            approvedRenewalToken: res.approvedRenewalToken,
          });
        } catch (fsErr) {
          console.warn('Firestore approval sync warning:', fsErr);
        }
      }
      setStatusNotice(
        isFa
          ? `✅ درخواست ${req.email} برای «${req.planLabelFa} (${formatTomanFa(req.amountToman)})» تأیید شد و اشتراک هم‌اکنون در همین لحظه روی حساب کاربر فعال گردید!`
          : `✅ Approved & immediately activated ${req.planLabelFa} for ${req.email}.`
      );
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'خطا در تأیید و فعال‌سازی تمدید.' : 'Approval failed.'));
    } finally {
      setProcessingReqId(null);
    }
  };

  const handleRejectRequest = async (req: RenewalRequestRecord) => {
    setErrorMsg(null);
    setProcessingReqId(req.id);
    try {
      await rejectOwnerRenewal(req.id, firebaseUser?.email || RENEWAL_CONTACT_EMAIL);
      if (isAdminCloudReady) {
        try {
          await adminRejectRenewalInFirestore(req.id);
        } catch {}
      }
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Reject failed');
    } finally {
      setProcessingReqId(null);
    }
  };

  const handleConfirmStopRenewal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stopTarget) return;
    const cleanReason = stopReasonInput.trim();
    if (cleanReason.length < 3) {
      setErrorMsg(isFa ? 'لطفاً علت توقف تمدید را حداقل در چند کلمه وارد فرمایید.' : 'Please provide a stop reason.');
      return;
    }
    setErrorMsg(null);
    setStatusNotice(null);
    setLastStopMailtoHref(null);
    setStoppingRenewal(true);
    try {
      const res = await stopOwnerRenewal({
        requestId: stopTarget.requestId,
        email: stopTarget.email,
        reason: cleanReason,
        reviewedByEmail: firebaseUser?.email || RENEWAL_CONTACT_EMAIL,
      });
      if (isAdminCloudReady) {
        try {
          await adminStopRenewalInFirestore({
            requestId: stopTarget.requestId,
            trial: res.trial,
            stopReason: cleanReason,
          });
        } catch (fsErr) {
          console.warn('Firestore stop-renewal sync warning:', fsErr);
        }
      }
      if (res.dispatchedVia === 'client_mailto_fallback' && res.guestMailtoHref) {
        setLastStopMailtoHref(res.guestMailtoHref);
      }
      setStatusNotice(
        isFa
          ? `⛔ اشتراک کاربر (${stopTarget.email}) فوراً متوقف شد و علت توقف (${cleanReason}) ${res.dispatchedVia === 'client_mailto_fallback' ? 'در پرونده ثبت و برای ارسال ایمیل آماده گردید.' : 'به ایمیل کاربر ارسال شد.'}`
          : `⛔ Subscription stopped immediately for ${stopTarget.email}.`
      );
      setStopTarget(null);
      setStopReasonInput('');
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'خطا در توقف تمدید.' : 'Failed to stop renewal.'));
    } finally {
      setStoppingRenewal(false);
    }
  };

  const handleDirectInstantActivateForGuest = async (email: string, plan: PaidRenewalPlan, fullName?: string) => {
    setErrorMsg(null);
    setStatusNotice(null);
    setGenerating(true);
    try {
      const res = await approveOwnerRenewal({
        email,
        fullName: fullName?.trim() || undefined,
        plan,
        reviewedByEmail: firebaseUser?.email || RENEWAL_CONTACT_EMAIL,
      });
      if (isAdminCloudReady) {
        try {
          await adminApproveRenewalInFirestore({
            trial: res.trial,
            plan,
            approvedRenewalToken: res.approvedRenewalToken,
          });
        } catch {}
      }
      const spec = getPaidPlanSpec(plan);
      setStatusNotice(
        isFa
          ? `✅ اشتراک «${spec.labelFa} (${spec.amountTomanFormattedFa})» برای ${email} هم‌اکنون فعال شد و به فهرست مشترکین اشتراکی منتقل/ثبت گردید.`
          : `✅ Activated ${spec.labelEn} immediately for ${email}.`
      );
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error activating plan');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveInlineName = async (email: string) => {
    setSavingName(true);
    setErrorMsg(null);
    try {
      const updated = await updateOwnerGuestProfile({
        email,
        fullName: editingNameValue.trim(),
        reviewedByEmail: firebaseUser?.email || RENEWAL_CONTACT_EMAIL,
      });
      if (isAdminCloudReady) {
        try {
          await adminUpsertGuestInFirestore(updated);
        } catch {}
      }
      setEditingNameEmail(null);
      setEditingNameValue('');
      setStatusNotice(isFa ? `نام کاربر (${email}) بروزرسانی و در سوابق ثبت شد.` : `Name updated for ${email}.`);
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'خطا در ذخیره نام کاربر' : 'Failed to update name'));
    } finally {
      setSavingName(false);
    }
  };

  const handleOpenUserHistory = async (email: string) => {
    setHistoryTargetEmail(email.toLowerCase());
    setCloudHistoryEntries([]);
    if (isAdminCloudReady) {
      setLoadingCloudHistory(true);
      try {
        const cloudHist = await fetchGuestHistoryFromFirestore(email);
        setCloudHistoryEntries(cloudHist);
      } catch {
      } finally {
        setLoadingCloudHistory(false);
      }
    }
  };

  const handleResetDevices = async (email: string) => {
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      await resetOwnerGuestDevices(email, firebaseUser?.email || RENEWAL_CONTACT_EMAIL);
      if (isAdminCloudReady) {
        try {
          await adminResetGuestDevicesInFirestore(email);
        } catch {}
      }
      setStatusNotice(
        isFa
          ? `✅ دستگاه‌های متصل به ${email} آزاد شد؛ کاربر اکنون می‌تواند از ۱ لپ‌تاپ/رایانه و ۱ موبایل جدید وارد شود.`
          : `✅ Bound devices cleared for ${email} (1 desktop + 1 mobile slots reset).`
      );
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'آزادسازی دستگاه‌ها ناموفق بود.' : 'Device reset failed'));
    }
  };

  const handleTestEmail = async () => {
    setErrorMsg(null);
    setStatusNotice(null);
    setTestingEmail(true);
    try {
      const res = await sendOwnerTestEmail();
      if (res.emailDispatchStatus) {
        setEmailDispatchStatus(res.emailDispatchStatus);
      }
      if (res.ok) {
        setStatusNotice(`✅ ${res.detail}`);
      } else {
        setErrorMsg(res.detail);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || (isFa ? 'تست ارسال ایمیل ناموفق بود.' : 'Email test failed'));
    } finally {
      setTestingEmail(false);
    }
  };

  const handleDeleteGuest = async (email: string) => {
    try {
      await deleteOwnerGuest(email);
      if (isAdminCloudReady) {
        try {
          await adminDeleteGuestInFirestore(email);
        } catch {}
      }
      if (historyTargetEmail === email.toLowerCase()) {
        setHistoryTargetEmail(null);
      }
      await loadGuests();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Delete failed');
    }
  };

  const formatFaDate = (ts: number) => {
    try {
      return new Date(ts).toLocaleDateString(isFa ? 'fa-IR' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return new Date(ts).toISOString().slice(0, 10);
    }
  };

  const formatFaDateTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleString(isFa ? 'fa-IR' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return new Date(ts).toISOString().slice(0, 16).replace('T', ' ');
    }
  };

  const getHistoryEventLabelFa = (ev: UserHistoryEventType): string => {
    switch (ev) {
      case 'device_test_activated':
      case 'registered_free':
      case 'free_trial_activated':
        return isFa ? 'سابقه مهمان رایگان (قدیمی)' : 'Legacy Guest Record';
      case 'renewal_submitted':
        return isFa ? 'ارسال فیش درخواست اشتراک' : 'Subscription Receipt Submitted';
      case 'auto_activated':
        return isFa ? 'تمدید خودکار اشتراک' : 'Auto-Activated Paid Plan';
      case 'approved':
        return isFa ? 'تأیید و فعال‌سازی اشتراک توسط مدیر' : 'Manager Approved Paid Plan';
      case 'suspended':
        return isFa ? 'توقف اشتراک توسط مدیر' : 'Suspended by Manager';
      case 'rejected':
        return isFa ? 'رد درخواست تمدید' : 'Renewal Rejected';
      case 'expired':
        return isFa ? 'پایان مهلت / انقضای دوره' : 'Period Expired';
      case 'profile_updated':
        return isFa ? 'ویرایش مشخصات / نام کاربر' : 'Profile Updated';
      default:
        return ev;
    }
  };

  const getStatusBadgeLabelFa = (st?: string): string => {
    switch (st) {
      case 'none':
        return isFa ? 'ثبت نشده' : 'None';
      case 'active':
        return isFa ? 'فعال' : 'Active';
      case 'expired':
        return isFa ? 'منقضی شده' : 'Expired';
      case 'suspended':
        return isFa ? 'متوقف‌شده' : 'Suspended';
      case 'pending':
        return isFa ? 'در انتظار تأیید' : 'Pending';
      case 'rejected':
        return isFa ? 'رد شده' : 'Rejected';
      default:
        return st || '—';
    }
  };

  const activeReceiptRequests = renewalRequests.filter(
    (r) => r.status === 'pending' || r.status === 'auto_activated' || r.status === 'approved'
  );
  const pendingCount = renewalRequests.filter((r) => r.status === 'pending').length;
  const autoActivatedCount = renewalRequests.filter((r) => r.status === 'auto_activated').length;
  const historicalRequests = renewalRequests.filter((r) => r.status === 'rejected' || r.status === 'suspended');

  const normalizedSearch = directorySearch.trim().toLowerCase();
  const matchesSearch = (g: GuestTrialInfo) =>
    !normalizedSearch ||
    g.email.toLowerCase().includes(normalizedSearch) ||
    (g.fullName || '').toLowerCase().includes(normalizedSearch);

  const paidSubscribers = guests.filter((g) => isPaidRenewalPlan(g.plan));
  const freeTrialUsers = guests.filter((g) => !isPaidRenewalPlan(g.plan));
  const filteredPaidSubscribers = paidSubscribers.filter(matchesSearch);
  const filteredFreeTrialUsers = freeTrialUsers.filter(matchesSearch);

  const historyTargetGuest = historyTargetEmail
    ? guests.find((g) => g.email.toLowerCase() === historyTargetEmail) || null
    : null;
  const historyTargetRequests = historyTargetEmail
    ? renewalRequests
        .filter((r) => r.email.toLowerCase() === historyTargetEmail)
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];
  const mergedUserHistory: UserStatusHistoryEntry[] = (() => {
    if (!historyTargetEmail) return [];
    const byId = new Map<string, UserStatusHistoryEntry>();
    for (const h of [...(historyTargetGuest?.statusHistory || []), ...cloudHistoryEntries]) {
      if (h?.id && !byId.has(h.id)) {
        byId.set(h.id, h);
      }
    }
    return Array.from(byId.values()).sort((a, b) => b.timestamp - a.timestamp);
  })();

  return (
    <div
      className="fixed inset-0 z-[105] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      dir={isFa ? 'rtl' : 'ltr'}
    >
      {/* Receipt Lightbox Preview */}
      {previewReceiptReq && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/90"
          onClick={() => setPreviewReceiptReq(null)}
        >
          <div
            className="max-w-xl w-full bg-slate-900 border border-amber-500/45 rounded-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-300">
                {previewReceiptReq.receiptFileName} — {previewReceiptReq.email}
              </span>
              <button
                type="button"
                onClick={() => setPreviewReceiptReq(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>
            {previewReceiptReq.receiptMimeType.startsWith('image/') && previewReceiptReq.receiptDataUrl ? (
              <img
                src={previewReceiptReq.receiptDataUrl}
                alt="Payment Receipt"
                className="max-h-[70vh] w-auto mx-auto rounded-xl border border-slate-700"
              />
            ) : (
              <div className="p-4 rounded-xl bg-slate-950 text-center space-y-2">
                <p className="text-xs text-slate-300">{previewReceiptReq.receiptFileName}</p>
                {previewReceiptReq.receiptDataUrl && (
                  <a
                    href={previewReceiptReq.receiptDataUrl}
                    download={previewReceiptReq.receiptFileName}
                    className="inline-block px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs"
                  >
                    {isFa ? 'دانلود فایل فیش' : 'Download Receipt File'}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-[var(--color-bg)] border border-amber-500/45 rounded-3xl w-full max-w-5xl max-h-[93vh] flex flex-col shadow-2xl overflow-hidden text-[var(--color-text-primary)]">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-l from-slate-900 via-[#152036] to-slate-900 border-b border-amber-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <KeyIcon className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-black text-white flex items-center gap-2 flex-wrap">
                <span>
                  {isFa
                    ? 'مدیریت مشترکین اشتراکی (۴ طرح) و فیش‌های پرداختی'
                    : 'Paid Subscribers (4 Plans) & Receipt Manager'}
                </span>
                <span className="text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                  {isFa ? 'انحصاری مدیر سایت' : 'Owner Only'}
                </span>
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
                {isFa
                  ? `۴ طرح اشتراک: ۱ ماهه (۵۰۰ هزار) · ۳ ماهه (۱.۴ میلیون) · ۶ ماهه (۲.۶ میلیون) · ۱ ساله (۵ میلیون تومان) • کارت رسمی: ${PAYMENT_CARD_DISPLAY}`
                  : `4 Plans: 1m (500k) · 3m (1.4M) · 6m (2.6M) · 1y (5M Tomans) • Card: ${PAYMENT_CARD_DISPLAY}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[var(--color-surface)]/30">
          {/* Cloud Persistence Bar */}
          <div
            className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              isAdminCloudReady
                ? 'bg-emerald-500/10 border-emerald-500/35'
                : 'bg-sky-500/10 border-sky-500/35'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs">
              <CloudIcon className={`w-5 h-5 flex-shrink-0 ${isAdminCloudReady ? 'text-emerald-400' : 'text-sky-400'}`} />
              <div>
                <div className="font-black text-[var(--color-text-primary)]">
                  {isAdminCloudReady
                    ? isFa
                      ? `متصل به پایگاه‌داده دائمی Firestore (${firebaseUser?.email})`
                      : `Connected to Persistent Firestore (${firebaseUser?.email})`
                    : isFa
                    ? 'همگام‌سازی دائمی با پایگاه‌داده ابری Firestore (ماندگار پس از ری‌استارت سرور)'
                    : 'Connect Manager Google Account for Persistent Cloud Firestore Sync'}
                </div>
                <div className="text-[11px] text-[var(--color-text-secondary)]">
                  {isAdminCloudReady
                    ? isFa
                      ? `تمامی سوابق مهمان‌ها و فیش‌های تمدید (${cloudSyncedCount} رکورد ابری) به‌صورت خودکار و دائمی ذخیره می‌شوند.`
                      : `${cloudSyncedCount} records synced permanently with Firestore.`
                    : isFa
                    ? `برای همگام‌سازی دائمی در Cloud Firestore، با ایمیل ${ADMIN_EMAIL} متصل شوید.`
                    : `Sign in with ${ADMIN_EMAIL} to enable permanent Firestore persistence across restarts.`}
                </div>
              </div>
            </div>
            {!isAdminCloudReady ? (
              <button
                type="button"
                onClick={handleAdminGoogleConnect}
                disabled={isConnectingCloud}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-black text-xs shadow flex-shrink-0 cursor-pointer disabled:opacity-50"
              >
                {isConnectingCloud
                  ? isFa
                    ? 'در حال اتصال...'
                    : 'Connecting...'
                  : isFa
                  ? 'اتصال حساب گوگل مدیر به Firestore'
                  : 'Connect Admin Google to Firestore'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signOutFirebase()}
                className="px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-[11px] font-bold cursor-pointer flex-shrink-0"
              >
                {isFa ? 'قطع اتصال ابری' : 'Disconnect'}
              </button>
            )}
          </div>

          {/* Server Version & Email Delivery Status (Dedicated Server Mode — No Share Links) */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[var(--color-bg)] border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="text-xs font-black text-amber-400">
                {isFa
                  ? 'وضعیت سرور اختصاصی، اطلاع‌رسانی ایمیل و ضوابط ۲ دستگاه'
                  : 'Dedicated Server Status, Email Alerts & 2-Device Policy'}
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                {isFa
                  ? 'فعال‌سازی و انتشار از طریق لینک غیرفعال است؛ دسترسی کاربران تنها از طریق ثبت مستقیم ایمیل، درگاه پرداخت آنلاین شاپرک یا تأیید در همین پنل و با سقف ۲ دستگاه (۱ رایانه + ۱ موبایل) انجام می‌شود.'
                  : 'Link-based publishing & activation are disabled; users activate directly via email registration, online payment gateway, or admin approval (max 1 desktop + 1 mobile).'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              {liveAppVersion && (
                <span
                  dir="ltr"
                  className="text-[10px] px-2.5 py-1 rounded-full font-mono font-bold border bg-sky-500/15 text-sky-300 border-sky-500/35"
                >
                  {liveAppVersion}
                </span>
              )}
              {emailDispatchStatus && (
                <>
                  <span
                    className={`text-[10px] px-2.5 py-1 rounded-full font-black border ${
                      emailDispatchStatus.configured
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    }`}
                  >
                    {emailDispatchStatus.configured
                      ? isFa
                        ? `ایمیل خودکار فعال (${emailDispatchStatus.provider.toUpperCase()})`
                        : `Auto Email Active (${emailDispatchStatus.provider})`
                      : isFa
                      ? 'ثبت فیش در پنل + ایمیل با mailto (بدون RESEND_API_KEY)'
                      : 'Dashboard Receipt Queue + mailto Fallback'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleTestEmail()}
                    disabled={testingEmail}
                    className="px-2.5 py-1 rounded-lg bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-[10px] font-bold text-[var(--color-text-primary)] cursor-pointer disabled:opacity-50"
                  >
                    {testingEmail
                      ? isFa
                        ? 'در حال ارسال...'
                        : 'Testing...'
                      : isFa
                      ? 'تست ارسال ایمیل'
                      : 'Test Email'}
                  </button>
                </>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-400 font-semibold">
              {errorMsg}
            </div>
          )}

          {statusNotice && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-400 font-bold flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="w-4 h-4 flex-shrink-0" />
                <span>{statusNotice}</span>
              </div>
              {lastStopMailtoHref && (
                <a
                  href={lastStopMailtoHref}
                  target="_top"
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px]"
                >
                  {isFa ? 'ارسال ایمیل علت توقف به کاربر' : 'Send Stop Reason Email'}
                </a>
              )}
            </div>
          )}

          {/* INLINE STOP RENEWAL REASON DRAWER */}
          {stopTarget && (
            <form
              onSubmit={handleConfirmStopRenewal}
              className="p-4 rounded-2xl bg-rose-950/35 border border-rose-500/50 space-y-3 animate-fadeIn"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-rose-300">
                  {isFa
                    ? `⛔ توقف فوری اشتراک و ارسال علت به کاربر: ${stopTarget.label}`
                    : `⛔ Stop Subscription for ${stopTarget.label}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStopTarget(null);
                    setStopReasonInput('');
                  }}
                  className="text-xs text-slate-300 hover:text-white px-2 py-1 rounded bg-slate-800 cursor-pointer"
                >
                  {isFa ? 'انصراف' : 'Cancel'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'مبلغ فیش با تعرفه انتخابی مطابقت ندارد',
                  'واریز به کارت سعید خردمندی (۶۰۳۷۹۹۷۶۵۲۳۴۰۹۳۷) احراز نشد',
                  'تصویر فیش پرداختی ناخوانا یا ناقص است',
                  'فیش پرداختی نامعتبر / تکراری است',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setStopReasonInput(preset)}
                    className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/35 text-rose-200 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={stopReasonInput}
                  onChange={(e) => setStopReasonInput(e.target.value)}
                  placeholder={isFa ? 'علت توقف تمدید را برای ارسال به ایمیل کاربر بنویسید...' : 'Reason to email user...'}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-rose-500/40 text-xs text-white outline-none focus:border-rose-400"
                />
                <button
                  type="submit"
                  disabled={stoppingRenewal}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {stoppingRenewal
                    ? isFa
                      ? 'در حال توقف...'
                      : 'Stopping...'
                    : isFa
                    ? 'تأیید توقف تمدید و ایمیل علت'
                    : 'Confirm Stop & Email User'}
                </button>
              </div>
            </form>
          )}

          {/* RENEWAL REQUESTS WITH PAYMENT RECEIPTS (Pending, Auto-Activated & Approved) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--color-bg)] border border-amber-500/40 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <BanknotesIcon className="w-5 h-5 text-amber-400" />
                <h3 className="text-xs sm:text-sm font-black">
                  {isFa
                    ? `درخواست‌های تمدید و فیش‌های پرداختی دریافتی (${pendingCount} در انتظار • ${autoActivatedCount} تمدید خودکار)`
                    : `Payment Receipt Renewal Requests (${pendingCount} Pending • ${autoActivatedCount} Auto-Activated)`}
                </h3>
              </div>
              <button
                type="button"
                onClick={loadGuests}
                disabled={loadingGuests}
                className="px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshIcon className={`w-3.5 h-3.5 ${loadingGuests ? 'animate-spin' : ''}`} />
                <span>{isFa ? 'بروزرسانی' : 'Refresh'}</span>
              </button>
            </div>

            {activeReceiptRequests.length === 0 ? (
              <div className="p-4 text-center text-xs text-[var(--color-text-secondary)] border border-dashed border-[var(--color-border)] rounded-xl">
                {isFa
                  ? 'در حال حاضر فیش پرداختی یا درخواست تمدید فعالی ثبت نشده است.'
                  : 'No active or pending renewal receipts at this time.'}
              </div>
            ) : (
              <div className="space-y-3">
                {activeReceiptRequests.map((req) => (
                  <div
                    key={req.id}
                    className={`p-3.5 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${
                      req.status === 'auto_activated' || req.status === 'approved'
                        ? 'bg-emerald-500/5 border-emerald-500/40'
                        : 'bg-amber-500/5 border-amber-500/45'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {req.receiptMimeType.startsWith('image/') && req.receiptDataUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewReceiptReq(req)}
                          className="w-16 h-16 rounded-xl overflow-hidden border border-amber-400/50 flex-shrink-0 cursor-pointer hover:opacity-90"
                          title={isFa ? 'پیش‌نمایش تصویر کامل فیش' : 'Preview receipt'}
                        >
                          <img
                            src={req.receiptDataUrl}
                            alt={req.receiptFileName}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPreviewReceiptReq(req)}
                          className="px-3 py-2 rounded-xl bg-slate-800 text-amber-300 text-[11px] font-bold cursor-pointer flex-shrink-0"
                        >
                          {isFa ? 'پیش‌نمایش فیش' : 'Preview Receipt'}
                        </button>
                      )}

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black" dir="ltr">
                            {req.email}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 font-black">
                            {req.planLabelFa}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-black">
                            {formatTomanFa(req.amountToman)}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-black border ${
                              req.status === 'auto_activated' || req.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/45'
                            }`}
                          >
                            {req.status === 'auto_activated'
                              ? isFa
                                ? '⚡ تمدید خودکار فعال شد'
                                : '⚡ Auto-Activated'
                              : req.status === 'approved'
                              ? isFa
                                ? 'تأیید و فعال‌شده'
                                : 'Approved'
                              : isFa
                              ? 'در انتظار تأیید مدیر'
                              : 'Pending Review'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--color-text-secondary)] flex flex-wrap gap-x-3 gap-y-0.5">
                          {req.fullName && <span>{req.fullName}</span>}
                          <span>
                            {isFa ? 'فیش:' : 'File:'} {req.receiptFileName}
                          </span>
                          {req.receiptRef && (
                            <span>
                              {isFa ? 'شماره پیگیری:' : 'Ref:'} {req.receiptRef}
                            </span>
                          )}
                          <span>{formatFaDate(req.createdAt)}</span>
                        </div>
                        {req.verificationSummary && (
                          <div className="text-[11px] text-sky-300/95 leading-relaxed">
                            {req.verificationSummary}
                          </div>
                        )}
                        {req.note && (
                          <div className="text-[11px] text-amber-300/90">
                            {isFa ? 'توضیح مهمان:' : 'Note:'} {req.note}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 w-full md:w-auto justify-end flex-wrap">
                      <button
                        type="button"
                        onClick={() => setPreviewReceiptReq(req)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold text-xs cursor-pointer"
                      >
                        {isFa ? 'پیش‌نمایش فیش' : 'Preview'}
                      </button>

                      {req.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleInstantApproveRequest(req)}
                            disabled={processingReqId === req.id}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircleIcon className="w-4 h-4" />
                            <span>
                              {processingReqId === req.id
                                ? isFa
                                  ? 'در حال فعال‌سازی...'
                                  : 'Activating...'
                                : isFa
                                ? 'تأیید و فعال‌سازی آنی'
                                : 'Approve Now'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectRequest(req)}
                            disabled={processingReqId === req.id}
                            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                          >
                            {isFa ? 'رد' : 'Reject'}
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setStopTarget({
                            requestId: req.id,
                            email: req.email,
                            label: `${req.email} (${req.planLabelFa})`,
                          });
                          setStopReasonInput('');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow cursor-pointer"
                      >
                        {isFa ? 'توقف تمدید' : 'Stop Renewal'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {historicalRequests.length > 0 && (
              <details className="pt-1">
                <summary className="text-[11px] font-bold text-[var(--color-text-secondary)] cursor-pointer hover:underline">
                  {isFa
                    ? `سابقه فیش‌های متوقف‌شده یا ردشده (${historicalRequests.length})`
                    : `Stopped / Rejected History (${historicalRequests.length})`}
                </summary>
                <div className="mt-2 space-y-1.5 max-h-44 overflow-y-auto">
                  {historicalRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold" dir="ltr">
                            {req.email}
                          </span>
                          <span className="text-amber-400 font-bold">{req.planLabelFa}</span>
                          <span className="text-emerald-400">{formatTomanFa(req.amountToman)}</span>
                        </div>
                        {req.stopReason && (
                          <div className="text-rose-400 font-semibold">
                            {isFa ? 'علت توقف:' : 'Reason:'} {req.stopReason}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewReceiptReq(req)}
                          className="px-2 py-1 rounded bg-slate-800 text-amber-300 text-[10px] font-bold cursor-pointer"
                        >
                          {isFa ? 'فیش' : 'Receipt'}
                        </button>
                        <span className="px-2 py-0.5 rounded-full font-bold border bg-rose-500/15 text-rose-400 border-rose-500/35">
                          {req.status === 'suspended' ? (isFa ? 'متوقف شد' : 'Stopped') : isFa ? 'رد شده' : 'Rejected'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>

          {/* User History Modal (Previous Statuses, Transitions & Receipts) */}
          {historyTargetEmail && (
            <div
              className="fixed inset-0 z-[125] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-fadeIn"
              onClick={() => setHistoryTargetEmail(null)}
            >
              <div
                className="w-full max-w-3xl max-h-[88vh] bg-[var(--color-bg)] border border-sky-500/45 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-4 sm:p-5 bg-gradient-to-l from-slate-900 via-[#132238] to-slate-900 border-b border-sky-500/30 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2 flex-wrap">
                      <DocumentTextIcon className="w-5 h-5 text-sky-400 flex-shrink-0" />
                      <span>
                        {isFa
                          ? `سوابق قبلی و تغییرات وضعیت کاربر`
                          : `User History & Status Transitions`}
                      </span>
                      {historyTargetGuest && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-black border ${
                            isPaidRenewalPlan(historyTargetGuest.plan)
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                          }`}
                        >
                          {getPlanDisplayLabelFa(historyTargetGuest.plan)}
                        </span>
                      )}
                    </h3>
                    <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-amber-300">
                        {historyTargetGuest?.fullName || (isFa ? 'نام ثبت نشده' : 'No Name')}
                      </span>
                      <span>•</span>
                      <span className="font-mono" dir="ltr">
                        {historyTargetEmail}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryTargetEmail(null)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                  {historyTargetGuest && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                        <div className="text-[11px] text-[var(--color-text-secondary)]">
                          {isFa ? 'وضعیت فعلی:' : 'Current Status:'}
                        </div>
                        <div
                          className={`font-black mt-0.5 ${
                            historyTargetGuest.isExpired ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {historyTargetGuest.status === 'suspended'
                            ? isFa
                              ? 'متوقف‌شده توسط مدیر'
                              : 'Suspended'
                            : historyTargetGuest.isExpired
                            ? isFa
                              ? 'منقضی شده'
                              : 'Expired'
                            : `${isFa ? 'فعال' : 'Active'} (${formatRemainingWindow(historyTargetGuest, lang)})`}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                        <div className="text-[11px] text-[var(--color-text-secondary)]">
                          {isFa ? 'طرح فعلی:' : 'Current Plan:'}
                        </div>
                        <div className="font-black text-amber-400 mt-0.5">
                          {getPlanDisplayLabelFa(historyTargetGuest.plan)}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                        <div className="text-[11px] text-[var(--color-text-secondary)]">
                          {isFa ? 'ثبت اولیه / انقضا:' : 'Registered / Expires:'}
                        </div>
                        <div className="font-bold mt-0.5">
                          {formatFaDate(historyTargetGuest.registeredAt)} ← {formatFaDate(historyTargetGuest.expiresAt)}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Chronological Status Transition History */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-black text-sky-400">
                        {isFa
                          ? `خط زمانی تغییرات وضعیت و اشتراک (${mergedUserHistory.length})`
                          : `Status & Plan Transition Log (${mergedUserHistory.length})`}
                      </h4>
                      {loadingCloudHistory && (
                        <span className="text-[11px] text-sky-400 flex items-center gap-1">
                          <RefreshIcon className="w-3.5 h-3.5 animate-spin" />
                          <span>{isFa ? 'در حال دریافت سوابق ابری...' : 'Loading cloud history...'}</span>
                        </span>
                      )}
                    </div>

                    {mergedUserHistory.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-[var(--color-border)] text-center text-xs text-[var(--color-text-secondary)]">
                        {isFa ? 'سابقه تغییر وضعیتی ثبت نشده است.' : 'No history entries yet.'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {mergedUserHistory.map((h) => (
                          <div
                            key={h.id}
                            className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="font-black text-amber-400">{getHistoryEventLabelFa(h.eventType)}</span>
                              <span className="text-[11px] text-[var(--color-text-secondary)]">
                                {formatFaDateTime(h.timestamp)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-[11px]">
                              <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 border border-slate-700">
                                {isFa ? 'وضعیت قبلی:' : 'From:'}{' '}
                                {h.previousPlan && h.previousPlan !== 'none'
                                  ? `${getPlanDisplayLabelFa(h.previousPlan)} (${getStatusBadgeLabelFa(h.previousStatus)})`
                                  : getStatusBadgeLabelFa(h.previousStatus)}
                              </span>
                              <span className="text-sky-400 font-black">←</span>
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-bold">
                                {isFa ? 'وضعیت جدید:' : 'To:'}{' '}
                                {`${getPlanDisplayLabelFa(h.newPlan)} (${getStatusBadgeLabelFa(h.newStatus)})`}
                              </span>
                              {typeof h.amountToman === 'number' && h.amountToman > 0 && (
                                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                                  {formatTomanFa(h.amountToman)}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--color-text-secondary)] flex flex-wrap gap-x-3 gap-y-0.5">
                              {h.fullName && (
                                <span>
                                  {isFa ? 'نام ثبت‌شده:' : 'Name:'} {h.fullName}
                                </span>
                              )}
                              {h.expiresAt && h.expiresAt > 0 && (
                                <span>
                                  {isFa ? 'اعتبار تا:' : 'Valid until:'} {formatFaDate(h.expiresAt)}
                                </span>
                              )}
                              {h.changedBy && (
                                <span dir="ltr">
                                  {isFa ? 'توسط:' : 'By:'} {h.changedBy}
                                </span>
                              )}
                            </div>
                            {h.note && <div className="text-[11px] text-[var(--color-text-primary)]">{h.note}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Per-user Payment Receipts & Renewal Requests */}
                  <div className="space-y-2">
                    <h4 className="text-xs sm:text-sm font-black text-amber-400">
                      {isFa
                        ? `سابقه فیش‌های پرداختی و درخواست‌های تمدید (${historyTargetRequests.length})`
                        : `Payment Receipts & Renewal Requests (${historyTargetRequests.length})`}
                    </h4>
                    {historyTargetRequests.length === 0 ? (
                      <div className="p-3.5 rounded-xl border border-dashed border-[var(--color-border)] text-center text-xs text-[var(--color-text-secondary)]">
                        {isFa
                          ? 'تاکنون فیش پرداختی یا درخواست تمدیدی برای این کاربر ثبت نشده است.'
                          : 'No payment receipts submitted by this user.'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {historyTargetRequests.map((req) => (
                          <div
                            key={req.id}
                            className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-black text-amber-400">{req.planLabelFa}</span>
                                <span className="text-emerald-400 font-bold">{formatTomanFa(req.amountToman)}</span>
                                <span className="text-[10px] px-2 py-0.5 rounded-full border border-slate-700 bg-slate-800/80 font-bold">
                                  {req.status === 'auto_activated'
                                    ? isFa
                                      ? 'تمدید خودکار'
                                      : 'Auto-Activated'
                                    : req.status === 'approved'
                                    ? isFa
                                      ? 'تأیید مدیر'
                                      : 'Approved'
                                    : req.status === 'suspended'
                                    ? isFa
                                      ? 'متوقف‌شده'
                                      : 'Suspended'
                                    : req.status === 'rejected'
                                    ? isFa
                                      ? 'رد شده'
                                      : 'Rejected'
                                    : isFa
                                    ? 'در انتظار بررسی'
                                    : 'Pending'}
                                </span>
                              </div>
                              <div className="text-[11px] text-[var(--color-text-secondary)]">
                                {formatFaDateTime(req.createdAt)} • {req.receiptFileName}
                                {req.receiptRef ? ` • پیگیری: ${req.receiptRef}` : ''}
                              </div>
                              {req.stopReason && (
                                <div className="text-[11px] text-rose-400 font-semibold">
                                  {isFa ? 'علت توقف:' : 'Stop Reason:'} {req.stopReason}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setPreviewReceiptReq(req)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] font-bold flex-shrink-0 cursor-pointer"
                            >
                              {isFa ? 'پیش‌نمایش فیش' : 'Receipt'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Direct 4-Plan Paid Subscription Activation Form */}
          <form onSubmit={handleGenerate} className="p-4 sm:p-5 rounded-2xl bg-[var(--color-bg)] border border-[var(--color-border)] space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-black text-amber-400">
                {isFa
                  ? 'فعال‌سازی مستقیم اشتراک پولی (۱ ماهه، ۳ ماهه، ۶ ماهه یا ۱ ساله) با ایمیل کاربر:'
                  : 'Directly Activate Paid Subscription (1m, 3m, 6m, or 1y) by User Email:'}
              </div>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                {isFa ? 'بدون نیاز به لینک اشتراک‌گذاری' : 'Direct Email Activation'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SUBSCRIPTION_PLANS.map((spec) => {
                const active = selectedPaidPlan === spec.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setSelectedPaidPlan(spec.id)}
                    className={`p-3 rounded-xl border text-right rtl:text-right ltr:text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-amber-400 shadow-sm'
                        : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-amber-500/40'
                    }`}
                  >
                    <div className="text-xs font-black">{isFa ? spec.labelFa : spec.labelEn}</div>
                    <div className="text-[11px] opacity-85 mt-0.5 tabular-nums">{spec.amountTomanFormattedFa}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1 text-[var(--color-text-secondary)]">
                  {isFa ? 'نام و نام خانوادگی / عنوان کاربر' : 'Full Name / Professional Title'}
                </label>
                <input
                  type="text"
                  value={guestFullName}
                  onChange={(e) => setGuestFullName(e.target.value)}
                  placeholder={isFa ? 'مثلاً: دکتر حسینی — وکیل پایه یک' : 'e.g., Dr. Hosseini'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-xs outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-[var(--color-text-secondary)]">
                  {isFa ? 'ایمیل کاربر (الزامی) *' : 'User Email Address *'}
                </label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-mono outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={generating}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <SparklesIcon className="w-4 h-4" />
                <span>
                  {generating
                    ? isFa
                      ? 'در حال ثبت و فعال‌سازی...'
                      : 'Processing...'
                    : isFa
                    ? `ثبت و فعال‌سازی مستقیم ${getPaidPlanSpec(selectedPaidPlan).labelFa} (${getPaidPlanSpec(selectedPaidPlan).amountTomanFormattedFa})`
                    : `Directly Activate ${getPaidPlanSpec(selectedPaidPlan).labelEn}`}
                </span>
              </button>
            </div>

            {generatedNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-center gap-2 text-xs font-bold text-emerald-400">
                <CheckCircleIcon className="w-4 h-4 flex-shrink-0" />
                <span>{generatedNotice}</span>
              </div>
            )}
          </form>

          {/* Segregated Users Directory: Paid Subscribers vs 1-Month Free Users + Live Status + Full History */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--color-bg)] border border-[var(--color-border)] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs sm:text-sm font-black flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-amber-400" />
                  <span>
                    {isFa
                      ? `بانک جامع اسامی و ایمیل کاربران به تفکیک مشترکین و استفاده‌کنندگان رایگان (${guests.length})`
                      : `Segregated Directory: Subscribers & Free Trial Users (${guests.length})`}
                  </span>
                </h3>
                <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                  {isFa
                    ? 'هر تغییر وضعیت (تمدید، انقضا، توقف یا ارتقا) بلافاصله نمایش داده شده و سوابق قبلی کاربر برای مدیر قابل مشاهده است.'
                    : 'Status changes reflect immediately and full per-user transition history is preserved.'}
                </p>
              </div>

              {/* Search by Name or Email */}
              <div className="relative w-full md:w-64">
                <MagnifyingGlassIcon className="w-4 h-4 text-[var(--color-text-secondary)] absolute top-1/2 -translate-y-1/2 right-3 rtl:right-3 ltr:left-3 pointer-events-none" />
                <input
                  type="text"
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                  placeholder={isFa ? 'جستجو با نام یا ایمیل...' : 'Search by name or email...'}
                  className="w-full pr-9 pl-3 rtl:pr-9 rtl:pl-3 ltr:pl-9 ltr:pr-3 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-xs outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Segregation Summary & Filter Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setDirectoryTab('segregated')}
                className={`p-3 rounded-xl border text-right rtl:text-right ltr:text-left transition-all cursor-pointer ${
                  directoryTab === 'segregated'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-400'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-amber-500/40'
                }`}
              >
                <div className="text-xs font-black">
                  {isFa ? `نمایش تفکیکی هر دو گروه (${guests.length})` : `Both Segregated (${guests.length})`}
                </div>
                <div className="text-[10px] opacity-85 mt-0.5">
                  {isFa
                    ? `${paidSubscribers.length} مشترک اشتراکی • ${freeTrialUsers.length} کاربر رایگان`
                    : `${paidSubscribers.length} Subscribers • ${freeTrialUsers.length} Free`}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDirectoryTab('paid')}
                className={`p-3 rounded-xl border text-right rtl:text-right ltr:text-left transition-all cursor-pointer ${
                  directoryTab === 'paid'
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-emerald-500/40'
                }`}
              >
                <div className="text-xs font-black">
                  {isFa ? `مشترکین اشتراکی (${paidSubscribers.length})` : `Paid Subscribers (${paidSubscribers.length})`}
                </div>
                <div className="text-[10px] opacity-85 mt-0.5">
                  {isFa
                    ? `${paidSubscribers.filter((u) => !u.isExpired).length} فعال • ${
                        paidSubscribers.filter((u) => u.isExpired).length
                      } منقضی/متوقف`
                    : `${paidSubscribers.filter((u) => !u.isExpired).length} Active`}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDirectoryTab('free')}
                className={`p-3 rounded-xl border text-right rtl:text-right ltr:text-left transition-all cursor-pointer ${
                  directoryTab === 'free'
                    ? 'bg-sky-500/15 border-sky-500 text-sky-400'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-sky-500/40'
                }`}
              >
                <div className="text-xs font-black">
                  {isFa ? `کاربران بدون اشتراک (${freeTrialUsers.length})` : `Unsubscribed / Legacy (${freeTrialUsers.length})`}
                </div>
                <div className="text-[10px] opacity-85 mt-0.5">
                  {isFa ? 'سهمیه ۳ استفاده در ۲۴ ساعت' : '3 Uses / 24h Quota'}
                </div>
              </button>
            </div>

            {(() => {
              const renderUserRow = (g: GuestTrialInfo, kind: 'paid' | 'free') => {
                const userReqs = renewalRequests.filter((r) => r.email.toLowerCase() === g.email.toLowerCase());
                const hasPendingReq = userReqs.some((r) => r.status === 'pending');
                const historyCount = (g.statusHistory?.length || 0) + userReqs.length;
                const isEditingThisName = editingNameEmail === g.email.toLowerCase();

                return (
                  <div
                    key={g.guestId}
                    className={`p-3 rounded-xl border flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 ${
                      kind === 'paid'
                        ? 'bg-emerald-500/[0.04] border-emerald-500/30'
                        : 'bg-[var(--color-surface)] border-[var(--color-border)]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Name Display / Inline Edit */}
                        {isEditingThisName ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingNameValue}
                              onChange={(e) => setEditingNameValue(e.target.value)}
                              placeholder={isFa ? 'نام و نام خانوادگی...' : 'Full name...'}
                              className="px-2.5 py-1 rounded-lg bg-[var(--color-bg)] border border-amber-500 text-xs outline-none w-44"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={savingName}
                              onClick={() => handleSaveInlineName(g.email)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              {isFa ? 'ثبت' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNameEmail(null);
                                setEditingNameValue('');
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-700 text-slate-200 text-[10px] cursor-pointer"
                            >
                              {isFa ? 'لغو' : 'Cancel'}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-[var(--color-text-primary)]">
                              {g.fullName || (isFa ? 'بدون نام ثبت‌شده' : 'Unnamed User')}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNameEmail(g.email.toLowerCase());
                                setEditingNameValue(g.fullName || '');
                              }}
                              className="p-1 rounded hover:bg-amber-500/15 text-[var(--color-text-secondary)] hover:text-amber-400 cursor-pointer"
                              title={isFa ? 'ثبت یا ویرایش نام کاربر' : 'Edit user name'}
                            >
                              <PencilIcon className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        <span className="font-mono text-xs font-bold text-amber-400" dir="ltr">
                          {g.email}
                        </span>

                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            kind === 'paid'
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                              : 'bg-sky-500/15 text-sky-400 border-sky-500/35'
                          }`}
                        >
                          {kind === 'paid'
                            ? getPlanDisplayLabelFa(g.plan)
                            : isFa
                            ? 'بدون اشتراک فعال'
                            : 'Unsubscribed'}
                        </span>

                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            g.isExpired
                              ? 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                              : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                          }`}
                        >
                          {g.status === 'suspended'
                            ? isFa
                              ? 'متوقف‌شده'
                              : 'Suspended'
                            : g.isExpired
                            ? isFa
                              ? 'منقضی شده'
                              : 'Expired'
                            : `${isFa ? 'فعال' : 'Active'} (${formatRemainingWindow(g, lang)})`}
                        </span>

                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 font-semibold">
                          {getPlanDisplayLabelFa(g.plan)}
                        </span>

                        {Boolean(g.queuedMonthsCount && g.queuedMonthsCount > 0) && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 font-black">
                            {isFa ? `+${g.queuedMonthsCount} ماه ذخیره شده` : `+${g.queuedMonthsCount}m queued`}
                          </span>
                        )}

                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700 font-semibold">
                          {isFa
                            ? `رایانه ${g.boundDevices?.desktopCount ?? (g.deviceIds || []).filter((d) => !d.toUpperCase().startsWith('KY-MOB-')).length}/۱ • موبایل ${g.boundDevices?.mobileCount ?? (g.deviceIds || []).filter((d) => d.toUpperCase().startsWith('KY-MOB-')).length}/۱`
                            : `PC ${g.boundDevices?.desktopCount ?? (g.deviceIds || []).filter((d) => !d.toUpperCase().startsWith('KY-MOB-')).length}/1 • Mob ${g.boundDevices?.mobileCount ?? (g.deviceIds || []).filter((d) => d.toUpperCase().startsWith('KY-MOB-')).length}/1`}
                        </span>

                        {hasPendingReq && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/45 font-black">
                            {isFa ? 'فیش در انتظار تأیید' : 'Pending Receipt'}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-[var(--color-text-secondary)] flex flex-wrap gap-x-2.5 gap-y-0.5">
                        <span>
                          {isFa ? 'ثبت اولیه:' : 'Registered:'} {formatFaDate(g.registeredAt)}
                        </span>
                        <span>•</span>
                        <span>
                          {isFa ? 'انقضا:' : 'Expires:'} {formatFaDate(g.expiresAt)}
                        </span>
                        {typeof g.amountToman === 'number' && g.amountToman > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-400 font-bold">{formatTomanFa(g.amountToman)}</span>
                          </>
                        )}
                        {g.stopReason && (
                          <>
                            <span>•</span>
                            <span className="text-rose-400 font-semibold">
                              {isFa ? 'علت توقف:' : 'Stop Reason:'} {g.stopReason}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenUserHistory(g.email)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 border border-sky-500/35 text-[10px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <DocumentTextIcon className="w-3.5 h-3.5" />
                        <span>
                          {isFa ? `سوابق قبلی (${historyCount})` : `History (${historyCount})`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDirectInstantActivateForGuest(g.email, 'monthly_1m', g.fullName)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black cursor-pointer"
                      >
                        {isFa ? '+۱ ماه' : '+1m'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDirectInstantActivateForGuest(g.email, 'quarterly_3m', g.fullName)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-[10px] font-black cursor-pointer"
                      >
                        {isFa ? '+۳ ماه' : '+3m'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDirectInstantActivateForGuest(g.email, 'semiannual_6m', g.fullName)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600/70 hover:bg-emerald-500 text-white text-[10px] font-black cursor-pointer"
                      >
                        {isFa ? '+۶ ماه' : '+6m'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDirectInstantActivateForGuest(g.email, 'annual_12m', g.fullName)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer"
                      >
                        {isFa ? '+۱ سال' : '+1y'}
                      </button>

                      {!g.isExpired && (
                        <button
                          type="button"
                          onClick={() => {
                            setStopTarget({ email: g.email, label: g.fullName ? `${g.fullName} (${g.email})` : g.email });
                            setStopReasonInput('');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer"
                        >
                          {isFa ? 'توقف تمدید' : 'Stop'}
                        </button>
                      )}

                      {(g.deviceIds?.length || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => handleResetDevices(g.email)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[10px] font-bold cursor-pointer"
                          title={isFa ? 'آزادسازی ۱ رایانه و ۱ موبایل متصل برای اتصال دستگاه جدید' : 'Reset bound desktop & mobile devices'}
                        >
                          {isFa ? 'آزادسازی دستگاه‌ها' : 'Reset Devices'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteGuest(g.email)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                        title={isFa ? 'حذف' : 'Delete'}
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              };

              const showPaidSection = directoryTab === 'segregated' || directoryTab === 'paid';
              const showFreeSection = directoryTab === 'segregated' || directoryTab === 'free';

              return (
                <div className="space-y-4">
                  {showPaidSection && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-emerald-500/30 pb-1.5">
                        <span className="text-xs font-black text-emerald-400">
                          {isFa
                            ? `۱. فهرست مشترکین اشتراکی (${filteredPaidSubscribers.length})`
                            : `1. Paid Subscribers (${filteredPaidSubscribers.length})`}
                        </span>
                        <span className="text-[10px] text-[var(--color-text-secondary)]">
                          {isFa ? 'طرح‌های ۱، ۳، ۶ و ۱۲ ماهه' : '1m, 3m, 6m & 12m Plans'}
                        </span>
                      </div>
                      {filteredPaidSubscribers.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[var(--color-text-secondary)] border border-dashed border-[var(--color-border)] rounded-xl">
                          {isFa
                            ? 'مشترک اشتراکی با این مشخصات یافت نشد.'
                            : 'No paid subscribers matching filter.'}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {filteredPaidSubscribers.map((g) => renderUserRow(g, 'paid'))}
                        </div>
                      )}
                    </div>
                  )}

                  {showFreeSection && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-sky-500/30 pb-1.5">
                        <span className="text-xs font-black text-sky-400">
                          {isFa
                            ? `۲. فهرست کاربران بدون اشتراک فعال (${filteredFreeTrialUsers.length})`
                            : `2. Unsubscribed / Legacy Users (${filteredFreeTrialUsers.length})`}
                        </span>
                        <span className="text-[10px] text-[var(--color-text-secondary)]">
                          {isFa ? 'سهمیه ۳ استفاده رایگان در ۲۴ ساعت' : '3 Free Uses / 24h'}
                        </span>
                      </div>
                      {filteredFreeTrialUsers.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[var(--color-text-secondary)] border border-dashed border-[var(--color-border)] rounded-xl">
                          {isFa
                            ? 'کاربر بدون اشتراکی با این مشخصات یافت نشد.'
                            : 'No unsubscribed users matching filter.'}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {filteredFreeTrialUsers.map((g) => renderUserRow(g, 'free'))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};
