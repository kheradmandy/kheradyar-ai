import React, { useState, useEffect } from 'react';
import {
    GraduationCapIcon,
    ShieldCheckIcon,
    BrainwaveIcon,
    GlobeIcon,
    DatabaseIcon,
    CheckIcon,
    DocumentTextIcon,
    BoltIcon,
    ChevronDownIcon,
    SparklesIcon,
    CpuChipIcon,
    ScaleIcon
} from './Icons';
import { ExecutionProgressState, Language, ProcessingStepItem, ProcessingStepStatus } from '../types';

interface ThinkingIndicatorProps {
    lang: Language;
    hasStartedStreaming?: boolean;
    isConnected?: boolean;
    isRetrying?: boolean;
    progress?: ExecutionProgressState;
    isLoading?: boolean;
    inline?: boolean;
}

const formatElapsed = (ms: number, lang: Language): string => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const padded = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    if (lang === 'fa') {
        const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        return padded.replace(/\d/g, d => faDigits[Number(d)]);
    }
    return padded;
};

const toFaNum = (n: number | string, lang: Language): string => {
    const s = String(n);
    if (lang !== 'fa') return s;
    const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return s.replace(/\d/g, d => faDigits[Number(d)]);
};

const getStepCategoryIcon = (stepId: string) => {
    switch (stepId) {
        case 'intent':
            return ScaleIcon;
        case 'attachments':
            return DocumentTextIcon;
        case 'library':
            return DatabaseIcon;
        case 'routing':
            return GlobeIcon;
        case 'reasoning':
            return BrainwaveIcon;
        case 'drafting':
            return SparklesIcon;
        default:
            return ShieldCheckIcon;
    }
};

const renderStatusIndicator = (status: ProcessingStepStatus, small = false) => {
    const size = small ? 'w-3.5 h-3.5' : 'w-4 h-4';
    if (status === 'completed') {
        return (
            <span className={`${size} rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 flex items-center justify-center flex-shrink-0`}>
                <CheckIcon className={small ? 'w-2.5 h-2.5' : 'w-2.5 h-2.5'} />
            </span>
        );
    }
    if (status === 'in-progress') {
        return (
            <span className={`${size} rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin flex-shrink-0`} />
        );
    }
    if (status === 'skipped') {
        return (
            <span className={`${size} rounded-full bg-slate-500/15 border border-slate-500/30 flex items-center justify-center flex-shrink-0`}>
                <span className="w-1.5 h-0.5 bg-slate-400 rounded-full" />
            </span>
        );
    }
    return (
        <span className={`${size} rounded-full border border-[var(--color-border)] opacity-45 flex-shrink-0`} />
    );
};

const StructuredProgressTracker: React.FC<{
    progress: ExecutionProgressState;
    lang: Language;
    hasStartedStreaming?: boolean;
    isLoading?: boolean;
    inline?: boolean;
}> = ({ progress, lang, hasStartedStreaming, isLoading, inline }) => {
    const isFa = lang === 'fa';
    const [nowTick, setNowTick] = useState<number>(() => Date.now());
    const [manualExpanded, setManualExpanded] = useState<boolean | null>(null);
    const [expandedSubSteps, setExpandedSubSteps] = useState<Record<string, boolean>>({});

    const isActivelyWaitingBeforeStream = Boolean(isLoading && !hasStartedStreaming && !progress.isFinished);
    // Automatically keep expanded while waiting for the first response token; compact once answer flows or finishes unless user opened it
    const isExpanded = manualExpanded !== null ? manualExpanded : isActivelyWaitingBeforeStream;

    useEffect(() => {
        if (progress.isFinished || !isLoading) return;
        const interval = setInterval(() => setNowTick(Date.now()), 1000);
        return () => clearInterval(interval);
    }, [progress.isFinished, isLoading]);

    const elapsedMs = (progress.completedAt || nowTick) - progress.startedAt;
    const elapsedText = formatElapsed(elapsedMs, lang);

    const completedCount = progress.steps.filter(s => s.status === 'completed').length;
    const totalCount = progress.steps.length;
    const activeStep = progress.steps.find(s => s.status === 'in-progress') || progress.steps[progress.steps.length - 1];

    const toggleSubStep = (stepId: string) => {
        setExpandedSubSteps(prev => ({ ...prev, [stepId]: !prev[stepId] }));
    };

    const renderStepBlock = (step: ProcessingStepItem) => {
        const Icon = getStepCategoryIcon(step.id);
        const hasSubs = Boolean(step.subItems && step.subItems.length > 0);
        // Auto-show sub-items for an active step, or when user toggled it open
        const isSubsOpen = step.id in expandedSubSteps
            ? expandedSubSteps[step.id]
            : step.status === 'in-progress';

        const isPending = step.status === 'pending';

        return (
            <div
                key={step.id}
                className={`rounded-xl border px-3.5 py-2.5 transition-all duration-300 ${
                    step.status === 'in-progress'
                        ? 'bg-indigo-500/8 dark:bg-indigo-500/10 border-indigo-400/35 shadow-xs'
                        : step.status === 'completed'
                        ? 'bg-[var(--color-bg)]/60 border-[var(--color-border)]/70'
                        : 'bg-[var(--color-bg)]/30 border-[var(--color-border)]/40 opacity-65'
                }`}
            >
                <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div className="mt-0.5 flex-shrink-0">
                            {renderStatusIndicator(step.status)}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${
                                    step.status === 'completed'
                                        ? 'text-emerald-400'
                                        : step.status === 'in-progress'
                                        ? 'text-amber-400'
                                        : 'text-[var(--color-text-tertiary)]'
                                }`} />
                                <span className={`text-xs font-bold ${isPending ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-text-primary)]'}`}>
                                    {step.title}
                                </span>
                                {step.detailBadge && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)]">
                                        {step.detailBadge}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs leading-relaxed text-[var(--color-text-secondary)] mt-1">
                                {step.narrative}
                            </p>

                            {hasSubs && (
                                <div className="mt-2">
                                    <button
                                        type="button"
                                        onClick={() => toggleSubStep(step.id)}
                                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer select-none"
                                    >
                                        <BoltIcon className="w-3 h-3" />
                                        <span>
                                            {isFa
                                                ? `${toFaNum(step.subItems!.length, lang)} مورد بررسی‌شده`
                                                : `${step.subItems!.length} item(s) inspected`}
                                        </span>
                                        <ChevronDownIcon className={`w-3 h-3 transition-transform duration-200 ${isSubsOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {isSubsOpen && (
                                        <div className="mt-2 space-y-1.5 ps-2 border-s-2 border-[var(--color-border)]">
                                            {step.subItems!.map(sub => (
                                                <div key={sub.id} className="flex items-center justify-between gap-2 text-[11px] py-0.5">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        {renderStatusIndicator(sub.status, true)}
                                                        <span className="text-[var(--color-text-primary)] truncate font-medium">
                                                            {sub.label}
                                                        </span>
                                                    </div>
                                                    {sub.meta && (
                                                        <span className="text-[10px] text-[var(--color-text-tertiary)] flex-shrink-0 font-mono">
                                                            {sub.meta}
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div
            className={`w-full rounded-2xl border transition-all duration-300 ${
                progress.isFinished
                    ? 'bg-[var(--color-bg-light)]/55 border-[var(--color-border)]/80 mb-4'
                    : 'bg-[var(--color-bg-light)]/85 border-indigo-400/30 shadow-md mb-4'
            } ${inline ? '' : 'my-3'}`}
        >
            {/* Compact / Collapsible Header */}
            <button
                type="button"
                onClick={() => setManualExpanded(!isExpanded)}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-start cursor-pointer select-none hover:bg-[var(--color-bg)]/35 rounded-2xl transition-colors"
            >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {progress.isFinished ? (
                        <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center flex-shrink-0">
                            <CheckIcon className="w-3 h-3" />
                        </span>
                    ) : (
                        <span className="w-5 h-5 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin flex-shrink-0" />
                    )}

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[var(--color-text-primary)] truncate">
                                {progress.isFinished
                                    ? (isFa
                                        ? `تمامی مراحل پردازش و اعتبارسنجی تکمیل شد (${toFaNum(completedCount, lang)} مرحله)`
                                        : `All processing & verification steps completed (${completedCount} steps)`)
                                    : hasStartedStreaming
                                    ? (isFa
                                        ? `در حال نگارش و ارسال بلادرنگ پاسخ${progress.draftedChars ? ` (${toFaNum(progress.draftedChars.toLocaleString(), lang)} کاراکتر)` : '...'}`
                                        : `Drafting & streaming response${progress.draftedChars ? ` (${progress.draftedChars.toLocaleString()} chars)` : '...'}`)
                                    : (activeStep?.title || (isFa ? 'در حال پردازش...' : 'Processing...'))}
                            </span>

                            {progress.modelLabel && (
                                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-400/25 text-indigo-300">
                                    <CpuChipIcon className="w-3 h-3" />
                                    <span>{progress.modelLabel}</span>
                                </span>
                            )}
                        </div>
                        {!isExpanded && !progress.isFinished && activeStep && (
                            <p className="text-[11px] text-[var(--color-text-secondary)] truncate mt-0.5">
                                {activeStep.narrative}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2.5 flex-shrink-0">
                    <span className="text-[11px] font-mono text-[var(--color-text-tertiary)] bg-[var(--color-bg)]/70 px-2 py-0.5 rounded-md border border-[var(--color-border)]/60">
                        {elapsedText}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--color-text-secondary)] hidden sm:inline">
                        {isExpanded
                            ? (isFa ? 'بستن جزئیات' : 'Hide steps')
                            : (isFa ? 'جزئیات مراحل' : 'Show steps')}
                    </span>
                    <ChevronDownIcon className={`w-4 h-4 text-[var(--color-text-secondary)] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
            </button>

            {/* Expanded Full Z.ai-style Narration & Step Timeline */}
            {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-[var(--color-border)]/60 space-y-3.5 animate-fadeIn">
                    {/* Calm Understanding Brief (Z.ai style confirmation of intent) */}
                    <div className="rounded-xl bg-[var(--color-bg)]/70 border border-[var(--color-border)]/70 p-3.5 space-y-2">
                        <p className="text-xs sm:text-[13px] leading-relaxed font-medium text-[var(--color-text-primary)]">
                            {progress.understandingSummary}
                        </p>
                        {progress.requirements.length > 0 && (
                            <ol className="space-y-1 text-xs text-[var(--color-text-secondary)] ps-4 list-decimal">
                                {progress.requirements.map((req, i) => (
                                    <li key={i} className="leading-relaxed">{req}</li>
                                ))}
                            </ol>
                        )}
                    </div>

                    {/* Active Retry Notice if transient retry triggered */}
                    {progress.isRetrying && !progress.isFinished && (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2 text-xs text-amber-300 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping flex-shrink-0" />
                            <span>
                                {isFa
                                    ? `در حال تلاش مجدد برای برقراری سریع‌ترین و پایدارترین اتصال به موتور هوش مصنوعی (نوبت ${toFaNum(progress.retryAttempt || 2, lang)})...`
                                    : `Retrying for a faster, stable AI gateway connection (attempt ${progress.retryAttempt || 2})...`}
                            </span>
                        </div>
                    )}

                    {/* Sequential Steps */}
                    <div className="space-y-2">
                        {progress.steps.map(renderStepBlock)}
                    </div>

                    {/* Footer status bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--color-text-tertiary)]">
                        <span>
                            {isFa
                                ? `${toFaNum(completedCount, lang)} از ${toFaNum(totalCount, lang)} مرحله تکمیل شده`
                                : `${completedCount} of ${totalCount} steps completed`}
                        </span>
                        {progress.draftedChars && progress.draftedChars > 0 ? (
                            <span className="font-semibold text-emerald-400">
                                {isFa
                                    ? `${toFaNum(progress.draftedChars.toLocaleString(), lang)} کاراکتر تدوین شد`
                                    : `${progress.draftedChars.toLocaleString()} characters drafted`}
                            </span>
                        ) : (
                            <span>
                                {isFa
                                    ? 'هر بخش از پاسخ پس از تکمیل بررسی، بلافاصله نمایش داده می‌شود.'
                                    : 'The response will stream below as soon as verification completes.'}
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const ThinkingIndicator: React.FC<ThinkingIndicatorProps> = ({
    lang,
    hasStartedStreaming,
    isConnected,
    isRetrying,
    progress,
    isLoading = true,
    inline = false
}) => {
    const [completedStepIndex, setCompletedStepIndex] = useState(-1);

    const content = {
        fa: {
            steps: [
                { label: "ارسال درخواست و برقراری اتصال امن...", icon: GlobeIcon },
                { label: "تحلیل بستر حقوقی و درک خواسته...", icon: BrainwaveIcon },
                { label: "جستجوی هوشمند در منابع و آرشیو...", icon: DatabaseIcon },
                { label: "تدوین نهایی پاسخ مستدل...", icon: ShieldCheckIcon }
            ],
            statusMessages: {
                connecting: "در حال آماده‌سازی داده‌ها و برقراری اتصال امن...",
                retrying: "تلاش مجدد برای اتصال سریع‌تر...",
                processing: "اتصال برقرار شد. در حال پردازش علمی...",
                thinking: "مدل هوشمند در حال استدلال و تحلیل عمیق است...",
                streaming: "در حال دریافت و نمایش بلادرنگ پاسخ نهایی..."
            }
        },
        en: {
            steps: [
                { label: "Sending request & securing connection...", icon: GlobeIcon },
                { label: "Analyzing legal context and intent...", icon: BrainwaveIcon },
                { label: "Intelligent search in sources...", icon: DatabaseIcon },
                { label: "Formulating final reasoned response...", icon: ShieldCheckIcon }
            ],
            statusMessages: {
                connecting: "Preparing data & establishing connection...",
                retrying: "Retrying for a faster connection...",
                processing: "Connected. Processing request...",
                thinking: "AI is performing deep reasoning...",
                streaming: "Receiving final response in real-time..."
            }
        }
    };

    const { steps, statusMessages } = content[lang] || content.en;

    useEffect(() => {
        if (progress) return;
        if (isConnected) {
            setCompletedStepIndex(prev => Math.max(prev, 1));
        }
        if (hasStartedStreaming) {
            setCompletedStepIndex(3);
        }
    }, [isConnected, hasStartedStreaming, progress]);

    useEffect(() => {
        if (progress || completedStepIndex >= 3) return;
        const timers = [
            setTimeout(() => setCompletedStepIndex(prev => Math.max(prev, 0)), 500),
            setTimeout(() => setCompletedStepIndex(prev => Math.max(prev, 1)), 2500),
            setTimeout(() => setCompletedStepIndex(prev => Math.max(prev, 2)), 6000)
        ];
        return () => timers.forEach(clearTimeout);
    }, [completedStepIndex, progress]);

    if (progress) {
        return (
            <StructuredProgressTracker
                progress={progress}
                lang={lang}
                hasStartedStreaming={hasStartedStreaming}
                isLoading={isLoading}
                inline={inline}
            />
        );
    }

    const getStepIcon = (index: number) => {
        if (index <= completedStepIndex || (index === 3 && hasStartedStreaming)) {
            return (
                <div className="w-5 h-5 rounded-full bg-[var(--color-green-accent)] flex items-center justify-center shadow-sm animate-fadeIn">
                    <CheckIcon className="w-3 h-3 text-white" />
                </div>
            );
        }
        if (index === completedStepIndex + 1) {
            return (
                <div className="relative">
                    <div className="w-5 h-5 rounded-full border-2 border-[var(--color-primary-accent)]/30 border-t-[var(--color-primary-accent)] animate-spin"></div>
                </div>
            );
        }
        return (
            <div className="w-5 h-5 rounded-full border-2 border-[var(--color-border)] opacity-30"></div>
        );
    };

    return (
        <div className="flex items-start gap-3 my-4 flex-row w-full animate-fadeIn">
            <div className="chat-icon-container flex-shrink-0 w-10 h-10 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shadow-sm">
                <GraduationCapIcon className="w-6 h-6 text-indigo-500 dark:text-indigo-400 animate-pulse" />
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border-2 border-indigo-100 dark:border-indigo-500/30 w-full max-w-full shadow-lg shadow-indigo-500/5 transition-all duration-500">
                <div className="w-full space-y-4">
                    {steps.map((step, index) => {
                        const Icon = step.icon;
                        const isCurrent = index === completedStepIndex + 1;
                        const isDone = index <= completedStepIndex;

                        return (
                            <div
                                key={index}
                                className="flex items-center justify-between gap-3 transition-all duration-700"
                                style={{
                                    opacity: index <= completedStepIndex + 1 ? 1 : 0.5,
                                    transform: isCurrent ? 'scale(1.02)' : 'scale(1)'
                                }}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <Icon className={`w-4 h-4 flex-shrink-0 ${isDone ? 'text-emerald-500 dark:text-emerald-400' : isCurrent ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
                                    <span className={`text-sm font-semibold truncate ${isDone ? 'text-slate-800 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                                        {step.label}
                                    </span>
                                </div>
                                <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                                    {getStepIcon(index)}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="mt-6 pt-4 border-t border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center gap-2">
                    <p className={`text-[11px] font-bold ${isRetrying ? 'text-orange-500' : 'text-indigo-500 dark:text-indigo-400'} uppercase tracking-wider animate-pulse text-center`}>
                        {hasStartedStreaming ? statusMessages.streaming :
                         isRetrying ? statusMessages.retrying :
                         completedStepIndex === 2 ? statusMessages.thinking :
                         completedStepIndex === 1 ? statusMessages.processing :
                         statusMessages.connecting}
                    </p>
                    <div className="flex gap-1.5">
                        <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-[var(--color-green-accent)]' : 'bg-slate-500'} ${!isConnected ? 'animate-bounce' : ''}`}></div>
                        <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-[var(--color-green-accent)]' : 'bg-slate-500'} ${isConnected && !hasStartedStreaming ? 'animate-bounce' : ''} [animation-delay:0.2s]`}></div>
                        <div className={`w-1.5 h-1.5 rounded-full ${hasStartedStreaming ? 'bg-[var(--color-green-accent)]' : 'bg-slate-500'} ${isConnected && !hasStartedStreaming ? 'animate-bounce' : ''} [animation-delay:0.4s]`}></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ThinkingIndicator;
