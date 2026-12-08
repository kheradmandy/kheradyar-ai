import VoiceTextarea from './VoiceTextarea';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { InteractiveStep, Language, InteractiveStepOption, AgentMode, StoredFile } from '../types';
import { faSubFieldOptions, enSubFieldOptions } from '../wizards';
import { ArrowLeftIcon, ArrowRightIcon, PaperclipIcon, XIcon, SparklesIcon, BrainwaveIcon, KheradyarIcon, SendIcon, CheckIcon, ClipboardIcon } from './Icons';
import { extractTextFromFile, processFilesForGemini } from '../utils/fileExtractor';
import { processMarkdown } from '../utils/markdownProcessor';
import { extractInfoFromDocument, generateDynamicStepOptions } from '../services/geminiService';
import { QuestionSourceOptionsBar } from './QuestionSourceOptionsBar';
import { getDefaultLiveSearchEnabled, setDefaultLiveSearchEnabled } from '../services/localAiService';
import { generateOfflineStepOptions, isAppOffline, isConnectivityError, reportNetworkConnectivity } from '../services/offlineLegalEngine';


interface InteractiveWizardProps {
    steps: readonly InteractiveStep[] | undefined;
    onComplete: (prompt: string, files: File[], answers: Record<string, any>, options?: {
        useKnowledgeBase?: boolean;
        knowledgeBaseScope?: 'all' | 'part';
        selectedKnowledgeBaseFiles?: string[];
        useLiveSearch?: boolean;
    }) => void;
    initialPromptText?: string;
    initialFiles?: File[];
    lang: Language;
    title: string;
    description: string;
    Icon: React.FC<{ className?: string }>;
    submitButtonText?: string;
    progressOverride?: { current: number; total: number };
    practicalExample?: string;
    onDetailedTutorial?: () => void;
    knowledgeBaseFiles?: StoredFile[];
    onKnowledgeBaseFilesChange?: (files: FileList | null) => void;
    agentMode?: AgentMode;
    setAgentMode?: (mode: AgentMode) => void;
    selectedCountry?: string;
    forceLiveSearch?: boolean;
    resetScopeKey?: string;
    allowDirectQuestion?: boolean;
    directQuestionPlaceholder?: string;
    onDirectQuestionSubmit?: (prompt: string, files: File[], options: {
        useKnowledgeBase: boolean;
        knowledgeBaseScope: 'all' | 'part';
        selectedKnowledgeBaseFiles: string[];
        useLiveSearch: boolean;
    }) => void;
}

const TOPIC_DEPENDENT_STEP_IDS = new Set(['subField', 'contemporaryIssues', 'legalTheory']);
const NON_TOPICAL_STATIC_STEP_IDS = new Set([
    'targetOutput',
    'autonomy_depth',
    'evidence_sources',
    'budget',
    'citationCount',
    'examSourceScope',
    'calculationType',
    'proceedingStage',
    'claimType',
    'courtCosts_claimType',
    'courtCosts_proceedingStage',
    'lawyerFee_claimType',
    'lawyerFee_proceedingStage',
    'dowry_dowryType',
    'legalJurisdiction',
    'jurisdiction',
    'citationStandard',
    'language',
    'files',
    'urgency',
    'deliverableScope',
    'outputDepth',
    'responseFormat',
    'methodologyPreference',
    'researchLevel',
    'academicLevel',
    'gradingMode',
    'extraction_depth',
    'synthesis_goal',
    'discrepancyAuditing'
]);

const InteractiveWizard: React.FC<InteractiveWizardProps> = ({ 
    steps, 
    onComplete, 
    initialPromptText, 
    initialFiles, 
    lang, 
    title, 
    description, 
    Icon, 
    submitButtonText, 
    progressOverride, 
    practicalExample, 
    onDetailedTutorial, 
    knowledgeBaseFiles = [],
    onKnowledgeBaseFilesChange,
    agentMode, 
    setAgentMode,
    selectedCountry = 'Iran',
    forceLiveSearch = false,
    resetScopeKey = '',
    allowDirectQuestion = false,
    directQuestionPlaceholder,
    onDirectQuestionSubmit
}) => {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, any>>({});
    const [textInputValue, setTextInputValue] = useState('');
    const [directQuestionValue, setDirectQuestionValue] = useState(initialPromptText || '');
    const [showDirectQuestionOnLaterSteps, setShowDirectQuestionOnLaterSteps] = useState(false);
    const [showPracticalExample, setShowPracticalExample] = useState(false);
    const [files, setFiles] = useState<File[]>(initialFiles || []);
    const [extractionStatus, setExtractionStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
    const [extractionError, setExtractionError] = useState<string | null>(null);
    const [optionFilter, setOptionFilter] = useState('');
    const [customOptionText, setCustomOptionText] = useState('');
    const [isAddingCustomOption, setIsAddingCustomOption] = useState(false);
    const [dynamicOptions, setDynamicOptions] = useState<Record<string, InteractiveStepOption[]>>({});
    const [isGeneratingOptions, setIsGeneratingOptions] = useState<Record<string, boolean>>({});
    const [dynamicOptionsError, setDynamicOptionsError] = useState<Record<string, string | null>>({});
    const [showGenericBaseFallback, setShowGenericBaseFallback] = useState<Record<string, boolean>>({});
    const [copiedUrl, setCopiedUrl] = useState(false);

    // Personal Library & Smart Online Search state
    const [useKnowledgeBase, setUseKnowledgeBase] = useState<boolean>(() => {
        try {
            const saved = localStorage.getItem('kheradyar_pref_use_kb');
            return saved !== null ? saved === 'true' : true;
        } catch {
            return true;
        }
    });

    const [knowledgeBaseScope, setKnowledgeBaseScope] = useState<'all' | 'part'>(() => {
        try {
            const saved = localStorage.getItem('kheradyar_pref_kb_scope');
            return (saved === 'part' ? 'part' : 'all');
        } catch {
            return 'all';
        }
    });

    const [selectedFileNames, setSelectedFileNames] = useState<string[]>(() => {
        try {
            const saved = localStorage.getItem('kheradyar_pref_selected_files');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const [useLiveSearch, setLiveSearch] = useState<boolean>(() => getDefaultLiveSearchEnabled());

    useEffect(() => {
        const syncPrefs = () => {
            setLiveSearch(getDefaultLiveSearchEnabled());
        };
        window.addEventListener('kheradyar_live_search_pref_changed', syncPrefs);
        return () => window.removeEventListener('kheradyar_live_search_pref_changed', syncPrefs);
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem('kheradyar_pref_use_kb', String(useKnowledgeBase));
        } catch {}
    }, [useKnowledgeBase]);

    useEffect(() => {
        try {
            localStorage.setItem('kheradyar_pref_kb_scope', knowledgeBaseScope);
        } catch {}
    }, [knowledgeBaseScope]);

    useEffect(() => {
        try {
            localStorage.setItem('kheradyar_pref_selected_files', JSON.stringify(selectedFileNames));
        } catch {}
    }, [selectedFileNames]);

    useEffect(() => {
        setDefaultLiveSearchEnabled(useLiveSearch);
    }, [useLiveSearch]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaFileInputRef = useRef<HTMLInputElement>(null);
    const textFileInputRef = useRef<HTMLInputElement>(null);
    const directFileInputRef = useRef<HTMLInputElement>(null);
    const wizardContainerRef = useRef<HTMLDivElement>(null);
    const wizardStageRef = useRef<HTMLDivElement>(null);
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const autoGenTriggeredRef = useRef<Set<string>>(new Set());
    const generationRequestIdRef = useRef<Record<string, number>>({});
    const prevCountryRef = useRef<string>(selectedCountry || 'Iran');
    const prevStepIdentityRef = useRef<string>('');

    // Clear stale dynamically generated options whenever governing legal jurisdiction changes mid-wizard
    useEffect(() => {
        const nextCountry = selectedCountry || 'Iran';
        if (prevCountryRef.current !== nextCountry) {
            prevCountryRef.current = nextCountry;
            setDynamicOptions({});
            setDynamicOptionsError({});
            autoGenTriggeredRef.current.clear();
            generationRequestIdRef.current = {};
        }
    }, [selectedCountry]);

    const isStepConditionMet = useCallback((showIf: { stepId: string; answerKey: any }, currentAnswers: Record<string, any>): boolean => {
        const { stepId, answerKey } = showIf;
        const relevantAnswer = currentAnswers[stepId];
        if (relevantAnswer === undefined || relevantAnswer === null || relevantAnswer === '') return false;
        if (Array.isArray(relevantAnswer) && relevantAnswer.length === 0) return false;

        const keysToCheck = Array.isArray(answerKey) ? answerKey : [answerKey];
        if (keysToCheck.length === 0 || (keysToCheck.length === 1 && keysToCheck[0] === '') || keysToCheck.includes('')) {
            return true;
        }

        return Array.isArray(relevantAnswer)
            ? keysToCheck.some(key => relevantAnswer.includes(key))
            : keysToCheck.includes(relevantAnswer);
    }, []);

    const getStepBaseOptions = useCallback((step: InteractiveStep, currentAnswers: Record<string, any>): readonly InteractiveStepOption[] => {
        let baseOptions: readonly InteractiveStepOption[] = step.options || [];
        if (step.id === 'subField' && currentAnswers['mainField']?.[0]) {
            const subFieldKey = currentAnswers['mainField'][0];
            baseOptions = (lang === 'fa' ? faSubFieldOptions : enSubFieldOptions)[subFieldKey] || [];
        }
        return baseOptions;
    }, [lang]);

    const getStepAllOptions = useCallback((step: InteractiveStep, currentAnswers: Record<string, any>): InteractiveStepOption[] => {
        const baseOptions = getStepBaseOptions(step, currentAnswers);
        const dynOptions = dynamicOptions[step.id] || [];
        const hasTopicTailoredLiveOptions = dynOptions.some(o => o.isLiveSearch);
        const preferTailoredOnly =
            TOPIC_DEPENDENT_STEP_IDS.has(step.id) &&
            hasTopicTailoredLiveOptions &&
            !showGenericBaseFallback[step.id];

        const sourceList = preferTailoredOnly ? dynOptions : [...dynOptions, ...baseOptions];
        const seen = new Set<string>();
        const merged: InteractiveStepOption[] = [];
        for (const opt of sourceList) {
            if (!seen.has(opt.key)) {
                seen.add(opt.key);
                merged.push(opt);
            }
        }
        return merged;
    }, [getStepBaseOptions, dynamicOptions, showGenericBaseFallback]);

    const buildStepContext = useCallback((targetStep: InteractiveStep, snapshotAnswers: Record<string, any>) => {
        const allSteps = steps || [];
        const targetIndexRaw = allSteps.indexOf(targetStep);
        const targetIndex = targetIndexRaw >= 0 ? targetIndexRaw : allSteps.findIndex(s => s.id === targetStep.id);
        const contextLines: string[] = [];
        const anchorTopics: string[] = [];
        let hasCustomUpstream = false;

        const customBoilerplateFa = 'گزینه دلخواه وارد شده توسط پژوهشگر';
        const customBoilerplateEn = 'Custom option entered by researcher';
        const nonTopicalStepIds = new Set(['targetOutput', 'autonomy_depth', 'evidence_sources', 'budget', 'citationCount', 'language', 'files']);

        for (let idx = 0; idx < allSteps.length; idx++) {
            if (targetIndex >= 0 && idx >= targetIndex) break;
            const s = allSteps[idx];
            if (s.showIf && !isStepConditionMet(s.showIf, snapshotAnswers)) continue;

            const rawVal = snapshotAnswers[s.id];
            if (rawVal === undefined || rawVal === null || rawVal === '') continue;
            if (Array.isArray(rawVal) && rawVal.length === 0) continue;

            let resolvedText = '';
            if (s.inputType === 'file' && Array.isArray(rawVal)) {
                resolvedText = (rawVal as any[])
                    .filter(item => item instanceof File)
                    .map(item => item.name)
                    .join(lang === 'fa' ? '، ' : ', ');
            } else if (s.inputType === 'options' && Array.isArray(rawVal)) {
                const stepOpts = getStepAllOptions(s, snapshotAnswers);
                const resolvedItems: string[] = [];
                for (const key of rawVal) {
                    const keyStr = String(key);
                    if (keyStr.startsWith('custom_')) {
                        hasCustomUpstream = true;
                    }
                    const matchedOpt = stepOpts.find(o => o.key === keyStr);
                    if (matchedOpt) {
                        const cleanDesc = matchedOpt.description &&
                            matchedOpt.description !== customBoilerplateFa &&
                            matchedOpt.description !== customBoilerplateEn
                            ? matchedOpt.description.trim()
                            : '';
                        resolvedItems.push(cleanDesc ? `${matchedOpt.text} (${cleanDesc})` : matchedOpt.text);
                        if (!nonTopicalStepIds.has(s.id)) {
                            anchorTopics.push(matchedOpt.text);
                        }
                    } else if (!keyStr.startsWith('custom_')) {
                        resolvedItems.push(keyStr);
                    }
                }
                resolvedText = resolvedItems.join(lang === 'fa' ? '، ' : ', ');
            } else if (typeof rawVal === 'string') {
                resolvedText = rawVal.trim();
                if (resolvedText && !nonTopicalStepIds.has(s.id) && resolvedText.length <= 160) {
                    anchorTopics.push(resolvedText);
                }
            }

            if (resolvedText) {
                contextLines.push(`${s.question}: ${resolvedText}`);
            }
        }

        // If user already typed partial text on the current text/textarea step, pass it as a draft hint
        if ((targetStep.inputType === 'text' || targetStep.inputType === 'textarea') && textInputValue.trim()) {
            const draftVal = textInputValue.trim();
            contextLines.push(`${targetStep.question} (${lang === 'fa' ? 'پیش‌نویس فعلی کاربر' : 'Current user draft'}): ${draftVal}`);
            if (draftVal.length <= 160) {
                anchorTopics.push(draftVal);
            }
        }

        if (files.length > 0 && !contextLines.some(line => line.includes(files[0].name))) {
            contextLines.push(`${lang === 'fa' ? 'فایل‌های پیوست‌شده' : 'Attached files'}: ${files.map(f => f.name).join(lang === 'fa' ? '، ' : ', ')}`);
        }

        const primaryAnchorTopic = anchorTopics.join(lang === 'fa' ? ' ← ' : ' -> ');
        const contextStr = contextLines.join('\n');
        const upstreamSignature = `${primaryAnchorTopic}::${contextStr}::${selectedCountry || 'Iran'}`;

        return { contextStr, primaryAnchorTopic, upstreamSignature, hasCustomUpstream };
    }, [steps, isStepConditionMet, getStepAllOptions, lang, textInputValue, files, selectedCountry]);

    const invalidateDownstreamFrom = useCallback((fromIndex: number, baseAnswers: Record<string, any>): Record<string, any> => {
        if (!steps || fromIndex < 0) return baseAnswers;
        const currentStepId = steps[fromIndex]?.id;
        const downstreamSteps = steps.slice(fromIndex + 1);
        const downstreamIds: string[] = Array.from(new Set<string>(
            downstreamSteps
                .map(s => s.id)
                .filter(id => id !== currentStepId)
        ));

        if (downstreamIds.length > 0) {
            setDynamicOptions(prev => {
                const next: Record<string, InteractiveStepOption[]> = { ...prev };
                let changed = false;
                for (const id of downstreamIds) {
                    if (id in next) {
                        delete next[id];
                        changed = true;
                    }
                }
                return changed ? next : prev;
            });
            setDynamicOptionsError(prev => {
                const next: Record<string, string | null> = { ...prev };
                let changed = false;
                for (const id of downstreamIds) {
                    if (id in next) {
                        delete next[id];
                        changed = true;
                    }
                }
                return changed ? next : prev;
            });
            for (const key of Array.from(autoGenTriggeredRef.current) as string[]) {
                if (downstreamIds.some(id => key.startsWith(`${id}::`))) {
                    autoGenTriggeredRef.current.delete(key);
                }
            }
        }

        const updatedAnswers = { ...baseAnswers };
        const sourceStep = steps[fromIndex];
        for (const ds of downstreamSteps) {
            if (ds.id === currentStepId) continue;
            if (!sourceStep.allowMultiple) {
                if (
                    sourceStep.id === 'mainField' ||
                    ds.showIf?.stepId === sourceStep.id ||
                    ds.showIf
                ) {
                    delete updatedAnswers[ds.id];
                    continue;
                }
            }
            if (Array.isArray(updatedAnswers[ds.id])) {
                const validBaseKeys = new Set(getStepBaseOptions(ds, updatedAnswers).map(o => o.key));
                const filtered = (updatedAnswers[ds.id] as string[]).filter(k => validBaseKeys.has(k));
                if (filtered.length > 0) {
                    updatedAnswers[ds.id] = filtered;
                } else {
                    delete updatedAnswers[ds.id];
                }
            }
        }
        return updatedAnswers;
    }, [steps, getStepBaseOptions]);

    const handleGenerateOptions = useCallback(async (step: InteractiveStep) => {
        const reqSeq = (generationRequestIdRef.current[step.id] || 0) + 1;
        generationRequestIdRef.current[step.id] = reqSeq;

        setIsGeneratingOptions(prev => ({ ...prev, [step.id]: true }));
        setDynamicOptionsError(prev => ({ ...prev, [step.id]: null }));
        const { contextStr, primaryAnchorTopic, upstreamSignature } = buildStepContext(step, answers);
        const existingOptionTexts = TOPIC_DEPENDENT_STEP_IDS.has(step.id)
            ? (dynamicOptions[step.id] || []).map(o => o.text)
            : getStepAllOptions(step, answers).map(o => o.text);

        const applyOfflineOptions = () => {
            const offlineOpts = generateOfflineStepOptions({
                context: contextStr,
                step,
                lang,
                jurisdiction: selectedCountry || 'Iran',
                anchorTopic: primaryAnchorTopic,
                personalFiles: knowledgeBaseFiles || [],
                existingOptionTexts,
            });
            if (offlineOpts.length > 0) {
                setDynamicOptions(prev => {
                    const existing = prev[step.id] || [];
                    const existingTexts = new Set(existing.map(eo => eo.text.trim().toLowerCase()));
                    const filtered = offlineOpts.filter(no =>
                        !existing.some(eo => eo.key === no.key) &&
                        !existingTexts.has(no.text.trim().toLowerCase())
                    );
                    return { ...prev, [step.id]: [...filtered, ...existing] };
                });
            }
        };

        try {
            if (isAppOffline()) {
                applyOfflineOptions();
                return;
            }

            const newOptions = await generateDynamicStepOptions(
                contextStr,
                step,
                lang,
                selectedCountry || 'Iran',
                {
                    toolTitle: title,
                    primaryAnchorTopic,
                    existingOptionTexts
                }
            );

            // Discard stale result if a newer request was fired or upstream context changed
            if (generationRequestIdRef.current[step.id] !== reqSeq) return;
            const latestSig = buildStepContext(step, answers).upstreamSignature;
            if (latestSig !== upstreamSignature) return;

            if (newOptions && newOptions.length > 0) {
                setDynamicOptions(prev => {
                    const existing = prev[step.id] || [];
                    const existingTexts = new Set(existing.map(eo => eo.text.trim().toLowerCase()));
                    const filtered = newOptions.filter(no =>
                        !existing.some(eo => eo.key === no.key) &&
                        !existingTexts.has(no.text.trim().toLowerCase())
                    );
                    return { ...prev, [step.id]: [...filtered, ...existing] };
                });
            } else {
                setDynamicOptionsError(prev => ({
                    ...prev,
                    [step.id]: lang === 'fa' ? 'گزینه جدیدی یافت نشد؛ لطفاً عبارت خود را تایپ یا مجدداً تلاش کنید.' : 'No new options found; please type your answer or try again.'
                }));
            }
        } catch (e: any) {
            if (generationRequestIdRef.current[step.id] !== reqSeq) return;
            if (isConnectivityError(e)) {
                reportNetworkConnectivity(false);
                applyOfflineOptions();
                return;
            }
            console.warn("Could not generate dynamic options:", e?.message || e);
            setDynamicOptionsError(prev => ({
                ...prev,
                [step.id]: e?.message || (lang === 'fa' ? 'سرور هوش مصنوعی موقتاً شلوغ است؛ چند لحظه دیگر مجدداً تلاش فرمایید.' : 'AI service is momentarily busy; please try again in a moment.')
            }));
        } finally {
            if (generationRequestIdRef.current[step.id] === reqSeq) {
                setIsGeneratingOptions(prev => ({ ...prev, [step.id]: false }));
            }
        }
    }, [answers, buildStepContext, dynamicOptions, getStepAllOptions, knowledgeBaseFiles, lang, selectedCountry, title]);

    const handleAddCustomOption = (stepId: string) => {
        const text = customOptionText.trim();
        if (!text) return;
        const customOpt: InteractiveStepOption = {
            key: `custom_${Date.now()}`,
            text: text,
            description: lang === 'fa' ? 'گزینه دلخواه وارد شده توسط پژوهشگر' : 'Custom option entered by researcher'
        };
        setDynamicOptions(prev => ({
            ...prev,
            [stepId]: [customOpt, ...(prev[stepId] || [])]
        }));
        handleOptionClick(customOpt.key);
        setCustomOptionText('');
        setIsAddingCustomOption(false);
    };

    const stepsSignature = useMemo(() => (steps || []).map(s => s.id).join('|'), [steps]);
    const hasAutoSubmittedRef = useRef<boolean>(false);

    // Initialization logic: Run ONLY when actual wizard identity, resetScopeKey, or initialPromptText changes
    useEffect(() => {
        setCurrentStepIndex(0);
        setAnswers({});
        setFiles(initialFiles || []);
        setExtractionStatus('idle');
        setExtractionError(null);
        setDynamicOptions({});
        setDynamicOptionsError({});
        setIsGeneratingOptions({});
        setShowGenericBaseFallback({});
        autoGenTriggeredRef.current.clear();
        generationRequestIdRef.current = {};
        hasAutoSubmittedRef.current = false;

        const targetStep = steps?.find(s => s.inputType === 'textarea' || s.inputType === 'text');
        
        if (initialPromptText && targetStep) {
            setTextInputValue(initialPromptText);
            setAnswers(prev => ({...prev, [targetStep.id]: initialPromptText}));
        } else {
             setTextInputValue('');
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stepsSignature, initialPromptText, resetScopeKey]);

    // Reset transient inline input/filter UI when switching wizard steps
    useEffect(() => {
        setOptionFilter('');
        setIsAddingCustomOption(false);
        setCustomOptionText('');
    }, [currentStepIndex]);

    // Auto-populate downstream option steps specifically tailored to the upstream topic/dispute and active jurisdiction
    useEffect(() => {
        const step = steps?.[currentStepIndex];
        if (!step || step.inputType !== 'options') return;
        if (isGeneratingOptions[step.id] || dynamicOptionsError[step.id]) return;

        const baseOpts = getStepBaseOptions(step, answers);
        const dynOpts = dynamicOptions[step.id] || [];
        const hasTopicTailoredLiveOptions = dynOpts.some(o => o.isLiveSearch);
        const { primaryAnchorTopic, upstreamSignature, hasCustomUpstream } = buildStepContext(step, answers);

        const isSubstantiveDownstreamStep = currentStepIndex > 0 && !NON_TOPICAL_STATIC_STEP_IDS.has(step.id);
        const shouldAutoGenerate =
            (baseOpts.length === 0 && dynOpts.length === 0) ||
            (TOPIC_DEPENDENT_STEP_IDS.has(step.id) && currentStepIndex > 0 && !hasTopicTailoredLiveOptions) ||
            (isSubstantiveDownstreamStep && !hasTopicTailoredLiveOptions && (
                hasCustomUpstream ||
                (primaryAnchorTopic.trim().length > 0 && baseOpts.length >= 3)
            ));

        if (!shouldAutoGenerate) return;

        const autoKey = `${step.id}::${upstreamSignature}`;
        if (autoGenTriggeredRef.current.has(autoKey)) return;

        autoGenTriggeredRef.current.add(autoKey);
        handleGenerateOptions(step);
    }, [steps, currentStepIndex, answers, dynamicOptions, dynamicOptionsError, isGeneratingOptions, getStepBaseOptions, buildStepContext, handleGenerateOptions]);
    
    // Sync local input state cleanly whenever switching steps or when an answer is externally updated (e.g. extraction)
    useEffect(() => {
        const currentStep = steps?.[currentStepIndex];
        const stepIdentity = currentStep ? `${resetScopeKey}::${currentStepIndex}::${currentStep.id}` : '';
        const stepChanged = prevStepIdentityRef.current !== stepIdentity;
        if (stepChanged) {
            prevStepIdentityRef.current = stepIdentity;
            setOptionFilter('');
            setCustomOptionText('');
            setIsAddingCustomOption(false);
        }
        if (currentStep && (currentStep.inputType === 'text' || currentStep.inputType === 'textarea')) {
            const answerForStep = answers[currentStep.id];
            const normalizedAnswer = typeof answerForStep === 'string' ? answerForStep : '';
            if (stepChanged) {
                setTextInputValue(normalizedAnswer);
            } else if (answerForStep !== undefined && normalizedAnswer !== textInputValue) {
                setTextInputValue(normalizedAnswer);
            }
        } else if (stepChanged) {
            setTextInputValue('');
        }
    }, [currentStepIndex, steps, answers, resetScopeKey]);

    // Keep the new step stage (progress + question + options + nav buttons) centered at top of viewport without scrolling
    useEffect(() => {
        if (currentStepIndex === 0) return;
        const target = wizardStageRef.current || wizardContainerRef.current;
        if (target) {
            setTimeout(() => {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 40);
        }
    }, [currentStepIndex]);

    const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement> | { target: { files: FileList | null } }) => {
        if (e.target.files && e.target.files.length > 0 && steps) {
            const newFiles = Array.from(e.target.files) as File[];
            
            // --- FILE SIZE VALIDATION ---
            const MAX_FILE_SIZE_MB = 10;
            const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
            const oversizedFiles = newFiles.filter(f => f.size > MAX_FILE_SIZE_BYTES);
            
            if (oversizedFiles.length > 0) {
                const fileNames = oversizedFiles.map(f => f.name).join('، ');
                const errorMsg = lang === 'fa'
                    ? `⚠️ خطای حجم فایل: فایل‌های زیر بیش از حد مجاز (${MAX_FILE_SIZE_MB} مگابایت) هستند:\n${fileNames}\n\nلطفاً فایل‌هایی با حجم کمتر بارگذاری کنید یا فایل‌های PDF سنگین را به چند بخش تقسیم کنید.`
                    : `⚠️ File Size Error: The following files exceed the maximum allowed size of ${MAX_FILE_SIZE_MB}MB:\n${fileNames}\n\nPlease upload smaller files or split large PDFs.`;
                setExtractionError(errorMsg);
                setExtractionStatus('error');
                // Clear the input
                if (e.target && 'value' in e.target) {
                    (e.target as any).value = '';
                }
                return;
            }
            // -----------------------------
            
            // --- FILE VALIDATION & PAYLOAD SIZE CHECK ---
            try {
                // We use processFilesForGemini for validation if available
                const testParts = await processFilesForGemini(newFiles);
                const payloadSizeMB = JSON.stringify(testParts).length / (1024 * 1024);
                if (payloadSizeMB > 5) {
                    const errorMsg = lang === 'fa' 
                        ? `⚠️ خطای حجم محتوا: محتوای استخراج‌شده از این فایل‌ها بسیار زیاد است (${payloadSizeMB.toFixed(1)} مگابایت). این موضوع باعث خطای سرور می‌شود. لطفاً فایل‌ها را در حجم کمتر بارگذاری کنید.` 
                        : `⚠️ Payload Size Error: The extracted content is too large (${payloadSizeMB.toFixed(1)} MB). This will cause server errors. Please upload smaller files.`;
                    setExtractionError(errorMsg);
                    setExtractionStatus('error');
                    if (e.target && 'value' in e.target) {
                        (e.target as any).value = '';
                    }
                    return;
                }
            } catch (err: any) {
                console.error("Upload validation error:", err);
                const errorMsg = lang === 'fa'
                    ? `❌ خطا در پردازش فایل:
${err.message || 'فایل قابل خوانش نیست.'}
لطفاً فایل را بررسی کرده و مجدداً تلاش کنید.`
                    : `❌ File Processing Error:
${err.message || 'File cannot be read.'}
Please check the file and try again.`;
                setExtractionError(errorMsg);
                setExtractionStatus('error');
                if (e.target && 'value' in e.target) {
                    (e.target as any).value = '';
                }
                return;
            }
            // -----------------------------

            setFiles(prev => [...prev, ...newFiles]);

            if (steps.some(s => s.inputType === 'text' || s.inputType === 'textarea')) {
                setExtractionStatus('processing');
                setExtractionError(null);
                try {
                    const firstFile = newFiles[0];
                    if (!(firstFile instanceof File)) {
                        throw new Error("Uploaded item is not a valid file object.");
                    }
                    
                    if (firstFile.type.startsWith('image/')) {
                        setExtractionStatus('idle'); // Don't try to extract text from images locally
                    } else {
                        const textContent = await extractTextFromFile(firstFile);
                        const textToProcess = textContent.substring(0, 150000);
                        const extractedData = await extractInfoFromDocument(textToProcess, steps, lang);
                        
                        setAnswers(prev => {
                            const mergedAnswers = { ...prev };
                            for (const key in extractedData) {
                                if (Object.prototype.hasOwnProperty.call(extractedData, key)) {
                                    if (!mergedAnswers[key]) {
                                        mergedAnswers[key] = extractedData[key];
                                    }
                                }
                            }
                            return mergedAnswers;
                        });
                        setExtractionStatus('success');
                    }
                } catch (err: any) {
                     if(err.message === 'QUOTA_EXCEEDED') {
                        setExtractionError(lang === 'fa' ? 'سهمیه API به پایان رسیده است. لطفاً اطلاعات را به صورت دستی وارد کنید.' : 'API quota exceeded. Please fill in the information manually.');
                    } else {
                        setExtractionError(lang === 'fa' ? 'خطا در استخراج خودکار اطلاعات از فایل.' : 'Error auto-extracting info from file.');
                    }
                    setExtractionStatus('error');
                }
            }
        }
    }, [steps, lang]);

    useEffect(() => {
        const handlePaste = (event: ClipboardEvent) => {
            if (!event.clipboardData) return;

            const activeEl = document.activeElement;
            if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
                return;
            }

            const activeStep = steps?.[currentStepIndex];

            if (event.clipboardData.files && event.clipboardData.files.length > 0) {
                const dummyEvent = { target: { files: event.clipboardData.files } };
                handleFileChange(dummyEvent);
                event.preventDefault();
            } else {
                const pastedText = event.clipboardData.getData('text');
                if (pastedText && pastedText.trim() && activeStep && activeStep.inputType === 'file') {
                    const filename = lang === 'fa' ? `پاسخ_کپی_شده_${Date.now()}.txt` : `copied_response_${Date.now()}.txt`;
                    const pastedFile = new File([pastedText], filename, { type: 'text/plain;charset=utf-8' });
                    
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(pastedFile);
                    const dummyEvent = { target: { files: dataTransfer.files } };
                    handleFileChange(dummyEvent);
                    event.preventDefault();
                }
            }
        };
        const container = wizardContainerRef.current;
        if (container) {
            container.addEventListener('paste', handlePaste);
        }
        return () => {
            if (container) {
                container.removeEventListener('paste', handlePaste);
            }
        }
    }, [steps, currentStepIndex, lang, handleFileChange]);


    const handleSubmit = (answersOverride?: Record<string, any>) => {
        let finalAnswers = { ...(answersOverride || answers) };
        const stepForSubmit = steps?.[currentStepIndex];
        
        if (stepForSubmit && (stepForSubmit.inputType === 'text' || stepForSubmit.inputType === 'textarea')) {
            finalAnswers[stepForSubmit.id] = textInputValue;
        } else if (stepForSubmit && stepForSubmit.inputType === 'file') {
            finalAnswers[stepForSubmit.id] = files;
        }
    
        const prompt = (steps || []).map(step => {
            if (step.showIf && !isStepConditionMet(step.showIf, finalAnswers)) {
                return null;
            }

            const answer = finalAnswers[step.id];
            if (!answer || (Array.isArray(answer) && answer.length === 0)) return null;

            let answerText = '';
            
            if (step.inputType === 'file' && Array.isArray(answer)) {
                answerText = (answer as any[])
                    .filter((item) => item instanceof File)
                    .map(item => item.name)
                    .join(', ');
            } else if (step.inputType === 'options' && Array.isArray(answer)) {
                const allOptionsForStep = getStepAllOptions(step, finalAnswers);

                answerText = answer
                    .map((ansKey: string) => {
                        const opt = allOptionsForStep.find(o => o.key === ansKey);
                        if (!opt) return String(ansKey).startsWith('custom_') ? '' : ansKey;
                        if (opt.source) {
                            return `${opt.text} [${lang === 'fa' ? 'مستند به منبع زنده آنلاین' : 'Live Online Source'}: ${opt.source}]`;
                        }
                        return opt.text;
                    })
                    .filter(Boolean)
                    .join(lang === 'fa' ? '، ' : ', ');
            } else {
                answerText = answer || (lang === 'fa' ? 'پاسخ داده نشده' : 'Not answered');
            }

            return answerText ? `### ${step.question}\n${answerText}` : null;
        }).filter(Boolean).join('\n\n');

        onComplete(prompt, files, finalAnswers, {
            useKnowledgeBase,
            knowledgeBaseScope,
            selectedKnowledgeBaseFiles: selectedFileNames,
            useLiveSearch: forceLiveSearch || useLiveSearch,
        });
    };

    const findNextStepIndex = (startIndex: number, overrideAnswers?: Record<string, any>) => {
        const refAnswers = overrideAnswers || answers;
        if (!steps) return startIndex + 1;
        let nextIndex = startIndex + 1;
        while(nextIndex < steps.length) {
            const nextStep = steps[nextIndex];
            if (nextStep.showIf) {
                if (isStepConditionMet(nextStep.showIf, refAnswers)) break;
                nextIndex++;
            } else {
                break;
            }
        }
        return nextIndex;
    };

    const findPrevStepIndex = (startIndex: number) => {
        if (!steps) return startIndex - 1;
        let prevIndex = startIndex - 1;
        while(prevIndex >= 0) {
            const prevStep = steps[prevIndex];
            if (prevStep.showIf) {
                if (isStepConditionMet(prevStep.showIf, answers)) break;
                prevIndex--;
            } else {
                break;
            }
        }
        return prevIndex;
    };

    const handleNext = () => {
        if (!steps) return;
        const currentStep = steps[currentStepIndex];
        let currentAnswers = { ...answers };
        if (currentStep.inputType === 'text' || currentStep.inputType === 'textarea') {
            if (currentAnswers[currentStep.id] !== textInputValue) {
                currentAnswers = invalidateDownstreamFrom(currentStepIndex, {
                    ...currentAnswers,
                    [currentStep.id]: textInputValue
                });
            } else {
                currentAnswers = { ...currentAnswers, [currentStep.id]: textInputValue };
            }
            setAnswers(currentAnswers);
        } else if (currentStep.inputType === 'file') {
            currentAnswers = { ...currentAnswers, [currentStep.id]: files };
            setAnswers(currentAnswers);
        }
        
        const nextStepIndex = findNextStepIndex(currentStepIndex, currentAnswers);
        if (nextStepIndex < steps.length) {
            setCurrentStepIndex(nextStepIndex);
        } else {
            handleSubmit(currentAnswers);
        }
    };
    
    const handleBack = () => {
        const prevStepIndex = findPrevStepIndex(currentStepIndex);
        if (prevStepIndex >= 0) {
            setCurrentStepIndex(prevStepIndex);
        }
    };

    const handleOptionClick = (optionKey: string) => {
        if (!steps) return;
        const currentStep = steps[currentStepIndex];
        setAnswers(prev => {
            const currentAnswer = prev[currentStep.id] || [];
            let nextAnswers: Record<string, any>;
            if (currentStep.allowMultiple) {
                if (currentAnswer.includes(optionKey)) {
                    nextAnswers = { ...prev, [currentStep.id]: currentAnswer.filter((k: string) => k !== optionKey) };
                } else {
                    nextAnswers = { ...prev, [currentStep.id]: [...currentAnswer, optionKey] };
                }
            } else {
                nextAnswers = { ...prev, [currentStep.id]: [optionKey] };
            }
            return invalidateDownstreamFrom(currentStepIndex, nextAnswers);
        });
    };

    const handleRemoveFile = (fileToRemove: File) => {
        setFiles(prev => prev.filter(f => f !== fileToRemove));
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDraggingOver(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const dummyEvent = { target: { files: e.dataTransfer.files } };
            handleFileChange(dummyEvent);
        }
    };

    const hasAnsweredValue = (val: any): boolean => {
        if (val === undefined || val === null || val === '') return false;
        if (Array.isArray(val) && val.length === 0) return false;
        return true;
    };

    const isComplete = () => {
        if (!steps) return true;
        for (let j = currentStepIndex + 1; j < steps.length; j++) {
            const candidate = steps[j];
            if (!candidate.showIf) return false;
            const gateId = candidate.showIf.stepId;
            if (hasAnsweredValue(answers[gateId])) {
                if (isStepConditionMet(candidate.showIf, answers)) return false;
            } else {
                const gateIdx = steps.findIndex(s => s.id === gateId);
                if (gateIdx >= currentStepIndex) {
                    return false;
                }
            }
        }
        return true;
    };

    const isNextDisabled = () => {
        if (!steps) return true;
        const currentStep = steps[currentStepIndex];
        if (!currentStep) return true;
        const answer = answers[currentStep.id];

        if (currentStep.inputType === 'options') {
            // Optional conceptual enrichment steps allowing flexible research progression
            if (currentStep.id === 'contemporaryIssues' || currentStep.id === 'legalTheory') {
                return false;
            }
            if (!answer || answer.length === 0) {
                return true;
            }
        }
        if (currentStep.inputType === 'text' && !textInputValue.trim()) {
            return true;
        }
        return false;
    };

    // Guard against any edge case where currentStepIndex advances past steps.length
    useEffect(() => {
        if (steps && steps.length > 0 && currentStepIndex >= steps.length && !hasAutoSubmittedRef.current) {
            hasAutoSubmittedRef.current = true;
            handleSubmit();
        }
    });

    if (!steps || steps.length === 0) {
        return null;
    }
    
    if (currentStepIndex >= steps.length) {
        return <div className="text-center p-8">{lang === 'fa' ? 'در حال آماده‌سازی...' : 'Preparing...'}</div>;
    }
    const currentStep = steps[currentStepIndex];

    // Compute accurate total/current step count including linear-gated and representative unresolved branches
    const isLinearGate = (showIf: { stepId: string; answerKey: any }): boolean => {
        const keys = Array.isArray(showIf.answerKey) ? showIf.answerKey : [showIf.answerKey];
        return keys.length === 0 || (keys.length === 1 && keys[0] === '') || keys.includes('');
    };

    const resolvedAndLinearSteps: InteractiveStep[] = [];
    const unresolvedBranchCounts: Record<string, Record<string, number>> = {};

    for (const s of steps) {
        if (!s.showIf) {
            resolvedAndLinearSteps.push(s);
            continue;
        }
        const gateId = s.showIf.stepId;
        if (hasAnsweredValue(answers[gateId])) {
            if (isStepConditionMet(s.showIf, answers)) {
                resolvedAndLinearSteps.push(s);
            }
        } else if (isLinearGate(s.showIf)) {
            resolvedAndLinearSteps.push(s);
        } else {
            const branchKey = Array.isArray(s.showIf.answerKey) ? s.showIf.answerKey.join(',') : String(s.showIf.answerKey);
            if (!unresolvedBranchCounts[gateId]) unresolvedBranchCounts[gateId] = {};
            unresolvedBranchCounts[gateId][branchKey] = (unresolvedBranchCounts[gateId][branchKey] || 0) + 1;
        }
    }

    const extraRepresentativeBranchSteps = Object.values(unresolvedBranchCounts).reduce((acc, branchMap) => {
        const counts = Object.values(branchMap);
        return acc + (counts.length > 0 ? Math.max(...counts) : 0);
    }, 0);

    const computedTotalSteps = resolvedAndLinearSteps.length + extraRepresentativeBranchSteps;
    const totalSteps = progressOverride?.total ?? Math.max(computedTotalSteps, 1);
    const currentVisibleStepIndex = resolvedAndLinearSteps.findIndex(step => step.id === currentStep.id);
    const currentStepDisplay = progressOverride?.current ?? (currentVisibleStepIndex >= 0 ? currentVisibleStepIndex + 1 : 1);
    
    const progress = totalSteps > 0 ? Math.min(100, (currentStepDisplay / totalSteps) * 100) : 0;
    
    const BackButtonIcon = lang === 'fa' ? ArrowRightIcon : ArrowLeftIcon;
    const NextButtonIcon = lang === 'fa' ? ArrowLeftIcon : ArrowRightIcon;

        const handleDirectSubmit = () => {
            const trimmed = directQuestionValue.trim();
            if (!trimmed && files.length === 0) return;
            const payload =
                trimmed ||
                (lang === 'fa'
                    ? 'بررسی و تحلیل جامع اسناد پیوست‌شده در چارچوب این ابزار تخصصی'
                    : 'Comprehensive legal analysis of the attached document(s)');
            const sourceOpts = {
                useKnowledgeBase,
                knowledgeBaseScope,
                selectedKnowledgeBaseFiles: selectedFileNames,
                useLiveSearch: forceLiveSearch || useLiveSearch,
            };
            if (onDirectQuestionSubmit) {
                onDirectQuestionSubmit(payload, files, sourceOpts);
            } else {
                onComplete(payload, files, { directQuestion: payload }, sourceOpts);
            }
        };

        return (
        <div 
            ref={wizardContainerRef}
            className="wizard-card animate-fadeIn"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {currentStepIndex === 0 ? (
                <div className="welcome-header mb-3 flex flex-col items-center text-center">
                    <div className="flex items-center gap-2.5 flex-wrap justify-center mb-1.5">
                        <div className="p-2 rounded-2xl bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-ai-accent)] shadow-xs">
                            <Icon className="w-7 h-7 sm:w-8 sm:h-8" />
                        </div>
                        <h2 className="welcome-title !mb-0 text-lg sm:text-xl font-black">{title}</h2>
                        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--color-bg-light)] border border-amber-500/30 text-amber-500 text-[10px] font-bold">
                            <KheradyarIcon className="w-4 h-4 rounded-full" lang={lang} />
                            <span>{lang === 'fa' ? 'خِرَدیار هوشمند' : 'KheradYar AI'}</span>
                        </div>
                    </div>
                    <p className="welcome-description mb-2 opacity-90 max-w-2xl text-xs sm:text-sm" dangerouslySetInnerHTML={{ __html: processMarkdown(description) }} />

                    <div className="flex items-center justify-center gap-2 flex-wrap">
                        {practicalExample && (
                            <button
                                type="button"
                                onClick={() => setShowPracticalExample(prev => !prev)}
                                className="px-3 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                                <SparklesIcon className="w-3.5 h-3.5" />
                                <span>{showPracticalExample ? (lang === 'fa' ? 'پنهان مثال عملی' : 'Hide Example') : (lang === 'fa' ? 'مشاهده مثال عملی' : 'Practical Example')}</span>
                            </button>
                        )}
                        {onDetailedTutorial && (
                            <button
                                type="button"
                                onClick={onDetailedTutorial}
                                className="px-3 py-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer text-[11px]"
                            >
                                <SparklesIcon className="w-3.5 h-3.5 text-amber-300" />
                                <span>{lang === 'fa' ? 'آموزش تفصیلی' : 'Tutorial'}</span>
                            </button>
                        )}
                        {setAgentMode && (
                            <button
                                type="button"
                                onClick={() => setAgentMode(agentMode === 'autonomous' ? 'non-autonomous' : 'autonomous')}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${agentMode === 'autonomous' ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/40' : 'bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-bg-lighter)]'}`}
                                title={lang === 'fa' ? 'عامل خودمختار (تحلیل و جستجوی عمیق چند مرحله‌ای)' : 'Autonomous Agent Mode'}
                            >
                                <BrainwaveIcon className={`w-3.5 h-3.5 ${agentMode === 'autonomous' ? 'animate-pulse text-indigo-400' : ''}`} />
                                <span>{lang === 'fa' ? 'دستیار خودمختار' : 'Autonomous Agent'}</span>
                            </button>
                        )}
                    </div>

                    {practicalExample && showPracticalExample && (
                        <div className="w-full mt-2 text-right rtl:text-right ltr:text-left bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-[var(--color-text-primary)] leading-relaxed animate-fadeIn">
                            {practicalExample}
                        </div>
                    )}
                </div>
            ) : (
                <div className="w-full flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--color-border)]/70 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-5 h-5 text-[var(--color-ai-accent)] flex-shrink-0" />
                        <h2 className="text-sm sm:text-base font-black text-[var(--color-text-primary)] truncate">{title}</h2>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                        {allowDirectQuestion && (
                            <button
                                type="button"
                                onClick={() => setShowDirectQuestionOnLaterSteps(prev => !prev)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold cursor-pointer"
                            >
                                {lang === 'fa' ? '✍️ ارسال مستقیم سؤال' : '✍️ Direct Ask'}
                            </button>
                        )}
                        {setAgentMode && (
                            <button
                                type="button"
                                onClick={() => setAgentMode(agentMode === 'autonomous' ? 'non-autonomous' : 'autonomous')}
                                className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${agentMode === 'autonomous' ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/40' : 'bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] border-[var(--color-border)]'}`}
                            >
                                {lang === 'fa' ? 'خودمختار' : 'Agent'}
                            </button>
                        )}
                        {onDetailedTutorial && (
                            <button
                                type="button"
                                onClick={onDetailedTutorial}
                                className="px-2 py-1 rounded-lg bg-blue-600/20 text-blue-300 border border-blue-500/30 text-[11px] font-bold cursor-pointer"
                            >
                                {lang === 'fa' ? 'آموزش' : 'Guide'}
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Direct Question Input Box BEFORE interactive steps */}
            {allowDirectQuestion && (currentStepIndex === 0 || showDirectQuestionOnLaterSteps) && (
                <div className="w-full mb-3 p-2.5 sm:p-3 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-[var(--color-bg-light)] to-amber-500/10 border border-emerald-500/35 shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                        <span className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
                            <span>✍️</span>
                            <span>
                                {lang === 'fa'
                                    ? 'طرح مستقیم سؤال و ارسال فوری (اختیاری — بدون نیاز به طی مراحل تعاملی زیر)'
                                    : 'Direct Question & Instant Send (Optional — Skip Interactive Steps Below)'}
                            </span>
                        </span>
                        <span className="text-[10px] text-[var(--color-text-tertiary)] hidden sm:inline">
                            {lang === 'fa' ? 'یا مراحل تعاملی زیر را گام‌به‌گام انتخاب کنید' : 'or use the interactive steps below'}
                        </span>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch gap-2 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl p-1.5 focus-within:border-emerald-400 transition-colors">
                        <div className="flex-1 min-w-0">
                            <VoiceTextarea
                                value={directQuestionValue}
                                onValueChange={setDirectQuestionValue}
                                onKeyDown={(e) => {
                                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                        e.preventDefault();
                                        handleDirectSubmit();
                                    }
                                }}
                                placeholder={
                                    directQuestionPlaceholder ||
                                    (lang === 'fa'
                                        ? 'سؤال، موضوع یا فرض حقوقی خود را مستقیماً بنویسید و دکمه «ارسال مستقیم» را بزنید...'
                                        : 'Type your direct legal question here and click Send Directly...')
                                }
                                rows={2}
                                className="w-full bg-transparent border-none outline-none px-2 py-1 text-xs sm:text-sm text-[var(--color-text-primary)] resize-none min-h-[48px]"
                                lang={lang}
                                showMicrophone={true}
                            />
                        </div>
                        <div className="flex sm:flex-col items-center justify-end gap-1.5 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => directFileInputRef.current?.click()}
                                className="px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-light)] hover:border-amber-400/60 border border-[var(--color-border)] text-[var(--color-text-secondary)] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                title={lang === 'fa' ? 'پیوست فایل به سؤال مستقیم' : 'Attach File'}
                            >
                                <PaperclipIcon className="w-3.5 h-3.5" />
                                <span>{files.length > 0 ? files.length : (lang === 'fa' ? 'پیوست' : 'File')}</span>
                            </button>
                            <input type="file" ref={directFileInputRef} onChange={handleFileChange} className="hidden" multiple />
                            <button
                                type="button"
                                onClick={handleDirectSubmit}
                                disabled={!directQuestionValue.trim() && files.length === 0}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
                            >
                                <span>{lang === 'fa' ? 'ارسال مستقیم' : 'Send Direct'}</span>
                                <SendIcon className="w-3.5 h-3.5 rtl:rotate-180" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div ref={wizardStageRef} className="wizard-progress-container">
                <div className="wizard-progress-bar-bg">
                    <div className="wizard-progress-bar-fg" style={{ width: `${progress}%` }}></div>
                </div>
                 <div className="wizard-step-counter">
                    <span>{lang === 'fa' ? `مرحله ${currentStepDisplay} از ${totalSteps}` : `Step ${currentStepDisplay} of ${totalSteps}`}</span>
                </div>
            </div>

            <h3 className="wizard-question-title">{currentStep.question}</h3>
            
            <div className="wizard-input-container w-full">
                {currentStep.inputType === 'text' && (() => {
                    const isUrlStep = currentStep.id === 'url' || /^https?:\/\//i.test(textInputValue.trim());
                    const isValidUrl = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(textInputValue.trim());
                    return (
                    <div className="w-full space-y-2">
                        <div className="wizard-input-wrapper relative flex items-center bg-[var(--color-bg-light)] border border-[var(--color-border)] rounded-2xl p-1.5 focus-within:border-[var(--color-primary-accent)] focus-within:ring-2 focus-within:ring-[var(--color-primary-accent)]/20 transition-all shadow-sm">
                            <input
                                type={isUrlStep ? 'url' : 'text'}
                                dir={isUrlStep ? 'ltr' : undefined}
                                value={textInputValue}
                                onChange={e => setTextInputValue(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (!isNextDisabled()) {
                                            if (isComplete()) {
                                                handleSubmit();
                                            } else {
                                                handleNext();
                                            }
                                        }
                                    }
                                }}
                                placeholder={currentStep.placeholder || ''}
                                className={`w-full bg-transparent border-none outline-none px-3.5 py-2.5 text-base text-[var(--color-text-primary)] font-medium ${isUrlStep ? 'text-left font-mono text-sm' : ''}`}
                            />
                            <div className="flex items-center gap-1.5 flex-shrink-0 px-1">
                                {isUrlStep && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                try {
                                                    const clip = await navigator.clipboard.readText();
                                                    if (clip && clip.trim()) {
                                                        setTextInputValue(clip.trim());
                                                    }
                                                } catch {}
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--color-bg)] hover:bg-blue-500/15 text-[var(--color-text-secondary)] hover:text-blue-400 border border-[var(--color-border)] text-xs font-bold transition-all cursor-pointer"
                                            title={lang === 'fa' ? 'چسباندن لینک از حافظه موقت (Paste)' : 'Paste URL from clipboard'}
                                        >
                                            <span>{lang === 'fa' ? 'چسباندن' : 'Paste'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={!textInputValue.trim()}
                                            onClick={async () => {
                                                if (!textInputValue.trim()) return;
                                                try {
                                                    await navigator.clipboard.writeText(textInputValue.trim());
                                                    setCopiedUrl(true);
                                                    setTimeout(() => setCopiedUrl(false), 2000);
                                                } catch {}
                                            }}
                                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                                copiedUrl
                                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                                    : 'bg-[var(--color-bg)] hover:bg-amber-500/15 text-[var(--color-text-secondary)] hover:text-amber-300 border-[var(--color-border)]'
                                            }`}
                                            title={lang === 'fa' ? 'کپی لینک واردشده' : 'Copy entered link'}
                                        >
                                            {copiedUrl ? <CheckIcon className="w-3.5 h-3.5" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                                            <span>{copiedUrl ? (lang === 'fa' ? 'کپی شد' : 'Copied') : (lang === 'fa' ? 'کپی لینک' : 'Copy Link')}</span>
                                        </button>
                                    </>
                                )}
                                <button 
                                    type="button" 
                                    onClick={() => textFileInputRef.current?.click()} 
                                    className="p-2 rounded-xl text-[var(--color-text-tertiary)] hover:text-[var(--color-primary-accent)] hover:bg-[var(--color-bg)] transition-all cursor-pointer" 
                                    title={lang === 'fa' ? 'پیوست کردن فایل' : 'Attach File'}
                                >
                                    <PaperclipIcon className="w-5 h-5" />
                                </button>
                                <input type="file" ref={textFileInputRef} onChange={handleFileChange} className="hidden" multiple />
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!isNextDisabled()) {
                                            if (isComplete()) {
                                                handleSubmit();
                                            } else {
                                                handleNext();
                                            }
                                        }
                                    }}
                                    disabled={isNextDisabled()}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dark)] text-white font-bold text-sm shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    title={lang === 'fa' ? 'ارسال پاسخ' : 'Send'}
                                >
                                    <span>{isComplete() ? (submitButtonText || (lang === 'fa' ? 'ارسال' : 'Submit')) : (lang === 'fa' ? 'بعدی' : 'Next')}</span>
                                    <SendIcon className="w-4 h-4 rtl:rotate-180" />
                                </button>
                            </div>
                        </div>
                        {isUrlStep && (
                            <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-[11px]">
                                <span className={isValidUrl ? 'text-emerald-400 font-bold' : 'text-[var(--color-text-tertiary)]'}>
                                    {isValidUrl
                                        ? (lang === 'fa' ? '✓ لینک معتبر شناسایی شد و مستقیماً از طریق ابزار URL Context واکاوی می‌شود.' : '✓ Valid URL detected — will be fetched directly via URL Context.')
                                        : (lang === 'fa' ? 'نشانی کامل صفحه راهنمای نویسندگان نشریه (با https://) را در کادر بالا جای‌گذاری یا کپی کنید.' : 'Paste or copy the full journal Instructions for Authors URL (including https://).')}
                                </span>
                            </div>
                        )}
                    </div>
                    );
                })()}
                {currentStep.inputType === 'textarea' && (
                     <div className="w-full">
                        <div className="wizard-input-wrapper relative flex flex-col bg-[var(--color-bg-light)] border border-[var(--color-border)] rounded-2xl p-2 focus-within:border-[var(--color-primary-accent)] focus-within:ring-2 focus-within:ring-[var(--color-primary-accent)]/20 transition-all shadow-sm">
                            <VoiceTextarea
                                value={textInputValue}
                                onValueChange={(val) => setTextInputValue(val)}
                                onKeyDown={(e) => {
                                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                        e.preventDefault();
                                        if (!isNextDisabled()) {
                                            if (isComplete()) {
                                                handleSubmit();
                                            } else {
                                                handleNext();
                                            }
                                        }
                                    }
                                }}
                                placeholder={currentStep.placeholder || ''}
                                className="w-full bg-transparent border-none outline-none p-2.5 !text-base text-[var(--color-text-primary)] font-medium resize-none min-h-[140px]"
                                rows={5}
                                lang={lang}
                                showMicrophone={true}
                            />
                            
                            {/* Inside-Box Action Toolbar with Instant Send Button */}
                            <div className="flex items-center justify-between pt-2.5 px-2 border-t border-[var(--color-border)]/50 mt-1 select-none">
                                <div className="flex items-center gap-2">
                                    <button 
                                        type="button" 
                                        onClick={() => textareaFileInputRef.current?.click()} 
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--color-bg)]/80 text-[var(--color-text-secondary)] hover:text-[var(--color-primary-accent)] hover:border-[var(--color-primary-accent)]/40 border border-[var(--color-border)] transition-all cursor-pointer" 
                                        title={lang === 'fa' ? 'پیوست کردن فایل' : 'Attach File'}
                                    >
                                        <PaperclipIcon className="w-4 h-4 text-[var(--color-primary-accent)]" />
                                        <span>{lang === 'fa' ? 'پیوست سند' : 'Attach Document'}</span>
                                        {files.length > 0 && (
                                            <span className="px-1.5 py-0.2 rounded-full bg-[var(--color-primary-accent)] text-white text-[10px] font-bold">
                                                {files.length}
                                            </span>
                                        )}
                                    </button>
                                    <input type="file" ref={textareaFileInputRef} onChange={handleFileChange} className="hidden" multiple />
                                </div>

                                <div className="flex items-center gap-3">
                                    <span className="hidden sm:inline-block text-[11px] text-[var(--color-text-tertiary)] font-mono">
                                        {lang === 'fa' ? 'Ctrl + Enter جهت ارسال سریع' : 'Ctrl + Enter to send'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!isNextDisabled()) {
                                                if (isComplete()) {
                                                    handleSubmit();
                                                } else {
                                                    handleNext();
                                                }
                                            }
                                        }}
                                        disabled={isNextDisabled()}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dark)] text-white font-bold text-sm shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                                        title={lang === 'fa' ? 'ارسال سریع پاسخ' : 'Send'}
                                    >
                                        <span>{isComplete() ? (submitButtonText || (lang === 'fa' ? 'ارسال' : 'Submit')) : (lang === 'fa' ? 'بعدی' : 'Next')}</span>
                                        <SendIcon className="w-4 h-4 rtl:rotate-180" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {(currentStep.inputType === 'text' || currentStep.inputType === 'textarea') && (
                    <>

                    <div className="w-full mt-3">
                        <button 
                            type="button" 
                            onClick={() => handleGenerateOptions(currentStep)}
                            disabled={isGeneratingOptions[currentStep.id]}
                            className="w-full py-2 px-4 rounded-xl border border-dashed border-[var(--color-primary-accent)]/50 text-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent)]/5 transition-colors flex items-center justify-center gap-2 text-sm font-bold"
                        >
                            <SparklesIcon className={`w-4 h-4 ${isGeneratingOptions[currentStep.id] ? 'animate-spin' : ''}`} />
                            {lang === 'fa' ? (isGeneratingOptions[currentStep.id] ? 'در حال تولید گزینه‌ها...' : 'پیشنهاد هوشمند پاسخ‌ها (بی‌نیازی از تایپ)') : (isGeneratingOptions[currentStep.id] ? 'Generating...' : 'Smart Suggestions (Skip Typing)')}
                        </button>
                        {dynamicOptionsError[currentStep.id] && (
                            <p className="mt-2 text-xs text-amber-400 text-center">{dynamicOptionsError[currentStep.id]}</p>
                        )}
                        
                        {dynamicOptions[currentStep.id] && dynamicOptions[currentStep.id].length > 0 && (
                            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                                {dynamicOptions[currentStep.id].map(opt => (
                                    <button
                                        key={opt.key}
                                        onClick={() => setTextInputValue(opt.text)}
                                        className={`text-right rtl:text-right ltr:text-left p-3 rounded-xl border transition-all text-sm hover:border-[var(--color-primary-accent)]/50 hover:bg-[var(--color-primary-accent)]/5 ${textInputValue === opt.text ? 'border-[var(--color-primary-accent)] bg-[var(--color-primary-accent)]/10 ring-1 ring-[var(--color-primary-accent)]' : 'border-[var(--color-border)] bg-[var(--color-bg)]/50'}`}
                                    >
                                        <div className="font-bold text-[var(--color-text-primary)]">{opt.text}</div>
                                        {opt.description && <div className="text-xs text-[var(--color-text-secondary)] mt-1 opacity-80 leading-relaxed">{opt.description}</div>}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <>
                        {files.length > 0 && (
                             <div className="w-full space-y-2 mt-2">
                                {files.map((file, index) => (
                                    <div key={index} className="file-display">
                                        <PaperclipIcon className="w-5 h-5 file-icon-color" />
                                        <span className="file-display-name">{file.name}</span>
                                        <button onClick={() => handleRemoveFile(file)} className="file-remove-btn">
                                            <XIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                        {extractionStatus === 'processing' && <div className="text-sm text-center mt-2">{lang === 'fa' ? 'در حال پردازش برای استخراج اطلاعات...' : 'Processing to extract info...'}</div>}
                        {extractionError && <div className="text-sm text-center text-red-500 mt-2">{extractionError}</div>}
                    </>
                </>)}
                {currentStep.inputType === 'options' && (() => {
                    const allOptions = getStepAllOptions(currentStep, answers);
                    const { primaryAnchorTopic } = buildStepContext(currentStep, answers);
                    const filteredOptions = optionFilter.trim()
                        ? allOptions.filter(opt => 
                            opt.text.toLowerCase().includes(optionFilter.toLowerCase()) || 
                            (opt.description && opt.description.toLowerCase().includes(optionFilter.toLowerCase())) ||
                            (opt.source && opt.source.toLowerCase().includes(optionFilter.toLowerCase()))
                        )
                        : allOptions;

                    return (
                        <>
                        {primaryAnchorTopic && currentStepIndex > 0 && (
                            <div className="w-full mb-3 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2 text-xs">
                                <span className="text-amber-300 font-bold truncate">
                                    {lang === 'fa' ? `🎯 محور موضوعی انتخاب‌شده: ${primaryAnchorTopic}` : `🎯 Active Topic Anchor: ${primaryAnchorTopic}`}
                                </span>
                                {isGeneratingOptions[currentStep.id] && (
                                    <span className="text-amber-200 animate-pulse flex-shrink-0 font-semibold">
                                        {lang === 'fa' ? 'در حال جستجوی گزینه‌های مرتبط...' : 'Searching matching options...'}
                                    </span>
                                )}
                            </div>
                        )}
                        {/* Interactive Toolbar for Options: Search Filter & Live Online Enrichment */}
                        <div className="w-full mb-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                            {allOptions.length > 4 && (
                                <div className="relative flex-grow">
                                    <input 
                                        type="text"
                                        value={optionFilter}
                                        onChange={(e) => setOptionFilter(e.target.value)}
                                        placeholder={lang === 'fa' ? 'فیلتر و جستجوی گزینه‌ها...' : 'Filter options...'}
                                        className="w-full px-3.5 py-2 pl-8 rtl:pl-3 rtl:pr-8 rounded-xl text-xs sm:text-sm bg-[var(--color-bg-light)] border border-[var(--color-border)] focus:border-[var(--color-primary-accent)] outline-none"
                                    />
                                    {optionFilter && (
                                        <button 
                                            onClick={() => setOptionFilter('')}
                                            className="absolute top-1/2 -translate-y-1/2 rtl:left-2.5 ltr:right-2.5 text-slate-400 hover:text-slate-200"
                                        >
                                            <XIcon className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            )}

                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => handleGenerateOptions(currentStep)}
                                    disabled={isGeneratingOptions[currentStep.id]}
                                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 via-blue-500/20 to-indigo-500/20 border border-amber-500/40 text-amber-300 hover:text-amber-200 hover:border-amber-400 text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                                    title={lang === 'fa' ? `تکمیل و غنی‌سازی گزینه‌ها با جستجوگر زنده اینترنت بر مبنای قوانین و رویه‌های قضایی ${selectedCountry}` : `Enrich options using live web search based on ${selectedCountry} laws and precedents`}
                                >
                                    <SparklesIcon className={`w-4 h-4 text-amber-400 ${isGeneratingOptions[currentStep.id] ? 'animate-spin' : ''}`} />
                                    <span>
                                        {lang === 'fa'
                                            ? (isGeneratingOptions[currentStep.id] ? 'در حال جستجوی زنده جمینای...' : `🌐 تکمیل گزینه‌ها با جستجوی جمینای (${selectedCountry})`)
                                            : (isGeneratingOptions[currentStep.id] ? 'Gemini Live Searching...' : `🌐 Gemini Live Options (${selectedCountry})`)}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsAddingCustomOption(!isAddingCustomOption)}
                                    className="px-3 py-2 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-primary-accent)] transition-all cursor-pointer"
                                >
                                    {lang === 'fa' ? '➕ گزینه دلخواه' : '➕ Custom'}
                                </button>
                            </div>
                        </div>
                        {dynamicOptionsError[currentStep.id] && (
                            <p className="mb-3 text-xs text-amber-400">{dynamicOptionsError[currentStep.id]}</p>
                        )}

                        {/* Inline Custom Option Input */}
                        {isAddingCustomOption && (
                            <div className="w-full mb-4 p-3 rounded-xl bg-[var(--color-bg-light)] border border-blue-500/40 flex items-center gap-2 animate-fadeIn">
                                <input 
                                    type="text"
                                    value={customOptionText}
                                    onChange={(e) => setCustomOptionText(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddCustomOption(currentStep.id); }}
                                    placeholder={lang === 'fa' ? 'متن گزینه دلخواه را بنویسید و تایید کنید...' : 'Type custom option and submit...'}
                                    className="flex-grow px-3 py-1.5 rounded-lg text-sm bg-[var(--color-bg)] border border-[var(--color-border)] outline-none"
                                    autoFocus
                                />
                                <button 
                                    type="button"
                                    onClick={() => handleAddCustomOption(currentStep.id)}
                                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer"
                                >
                                    {lang === 'fa' ? 'افزودن' : 'Add'}
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setIsAddingCustomOption(false)}
                                    className="px-2 py-1.5 text-slate-400 hover:text-slate-200"
                                >
                                    <XIcon className="w-4 h-4" />
                                </button>
                            </div>
                        )}

                        {(() => {
                            const isTopicDependent = TOPIC_DEPENDENT_STEP_IDS.has(currentStep.id);
                            const baseOptsCount = getStepBaseOptions(currentStep, answers).length;
                            const hasLiveTailoredOpts = (dynamicOptions[currentStep.id] || []).some(o => o.isLiveSearch);
                            const showFullSkeleton = isGeneratingOptions[currentStep.id] && allOptions.length === 0;

                            if (showFullSkeleton) {
                                return (
                                    <div className="w-full space-y-3">
                                        <div className="text-xs font-bold text-amber-300 flex items-center gap-2 px-1">
                                            <SparklesIcon className="w-4 h-4 animate-spin" />
                                            <span>
                                                {lang === 'fa'
                                                    ? `در حال جستجو و استخراج گزینه‌های اختصاصی متناسب با «${primaryAnchorTopic || currentStep.question}»...`
                                                    : `Searching & tailoring specialized options for "${primaryAnchorTopic || currentStep.question}"...`}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full animate-pulse">
                                            {[0, 1, 2, 3].map(idx => (
                                                <div key={idx} className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-light)]/60 space-y-2">
                                                    <div className="h-4 w-3/4 bg-slate-700/60 rounded"></div>
                                                    <div className="h-3 w-full bg-slate-700/40 rounded"></div>
                                                    <div className="h-3 w-1/2 bg-slate-700/40 rounded"></div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <>
                                    {isGeneratingOptions[currentStep.id] && allOptions.length > 0 && (
                                        <div className="w-full mb-3 px-3.5 py-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs font-bold text-blue-300 flex items-center gap-2">
                                            <SparklesIcon className="w-4 h-4 animate-spin text-amber-300 flex-shrink-0" />
                                            <span>
                                                {lang === 'fa'
                                                    ? `در حال جستجوی زنده آنلاین برای افزودن گزینه‌های تخصصی متناسب با «${primaryAnchorTopic || currentStep.question}»...`
                                                    : `Live searching to add specialized options tailored to "${primaryAnchorTopic || currentStep.question}"...`}
                                            </span>
                                        </div>
                                    )}
                                    <div className={`grid grid-cols-1 md:grid-cols-2 ${filteredOptions.length >= 5 ? 'lg:grid-cols-3' : ''} gap-2.5 w-full`}>
                                        {filteredOptions.map((option: InteractiveStepOption) => {
                                            const isSelected = answers[currentStep.id]?.includes(option.key);

                                            return (
                                                <button
                                                    key={option.key}
                                                    onClick={() => handleOptionClick(option.key)}
                                                    className={`wizard-option-button h-full text-right rtl:text-right ltr:text-left ${isSelected ? 'active ring-2 ring-[var(--color-primary-accent)]' : ''} ${option.isLiveSearch ? 'border-amber-500/40 bg-amber-500/5' : ''}`}
                                                >
                                                    <div className="wizard-checkbox">
                                                        {isSelected && <div className="wizard-checkbox-checked"></div>}
                                                    </div>
                                                    <div className="flex-grow text-right rtl:text-right ltr:text-left min-w-0">
                                                        <div className="flex items-center gap-1.5 justify-between flex-wrap">
                                                            <p className="font-bold text-xs sm:text-sm leading-snug">{option.text}</p>
                                                            {option.isLiveSearch && (
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 flex-shrink-0">
                                                                    <span>🌐</span>
                                                                    <span>{lang === 'fa' ? 'زنده' : 'Live'}</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                        {option.description && <p className="text-[11px] mt-0.5 opacity-80 leading-snug line-clamp-2">{option.description}</p>}
                                                        {option.source && (
                                                            <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] bg-blue-500/10 text-blue-300 border border-blue-500/25">
                                                                <span>⚖️</span>
                                                                <span className="font-mono truncate max-w-[180px]">{option.source}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {isTopicDependent && hasLiveTailoredOpts && baseOptsCount > 0 && (
                                        <div className="w-full flex justify-end mt-2.5">
                                            <button
                                                type="button"
                                                onClick={() => setShowGenericBaseFallback(prev => ({ ...prev, [currentStep.id]: !prev[currentStep.id] }))}
                                                className="text-[11px] font-semibold text-[var(--color-text-tertiary)] hover:text-amber-300 underline decoration-dotted cursor-pointer transition-colors"
                                            >
                                                {showGenericBaseFallback[currentStep.id]
                                                    ? (lang === 'fa' ? 'پنهان کردن گزینه‌های پایه عمومی' : 'Hide generic base options')
                                                    : (lang === 'fa' ? 'نمایش گزینه‌های پایه عمومی در کنار گزینه‌های اختصاصی' : 'Also show generic base options')}
                                            </button>
                                        </div>
                                    )}
                                </>
                            );
                        })()}
                    </>
                    );
                })()}
                {currentStep.inputType === 'file' && (
                    <div className="w-full">
                        <div className={`file-input-box ${isDraggingOver ? 'file-input-box-drag-over' : ''}`} onClick={() => fileInputRef.current?.click()}>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                className="hidden"
                                multiple={currentStep.allowMultiple !== false}
                            />
                            <PaperclipIcon className="w-8 h-8 mx-auto text-[var(--color-text-tertiary)] mb-2" />
                            <p className="font-semibold">{lang === 'fa' ? 'انتخاب فایل‌ها' : 'Select Files'}</p>
                             <p className="text-xs text-[var(--color-text-tertiary)] mt-1">{lang === 'fa' ? 'یا فایل‌ها را اینجا بکشید و رها کنید، یا مطالب کپی شده را پیست (Ctrl+V) کنید' : 'or drag and drop files here, or paste (Ctrl+V) copied content'}</p>
                        </div>
                        {currentStep.description && <p className="text-sm text-center text-[var(--color-text-tertiary)] mt-3">{currentStep.description}</p>}
                        {files.length > 0 && (
                             <div className="w-full space-y-2 mt-4">
                                {files.map((file, index) => (
                                    <div key={index} className="file-display">
                                        <PaperclipIcon className="w-5 h-5 file-icon-color" />
                                        <span className="file-display-name">{file.name}</span>
                                        <button onClick={() => handleRemoveFile(file)} className="file-remove-btn">
                                            <XIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                        {extractionStatus === 'processing' && <div className="text-sm text-center mt-2">{lang === 'fa' ? 'در حال پردازش برای استخراج اطلاعات...' : 'Processing to extract info...'}</div>}
                        {extractionError && <div className="text-sm text-center text-red-500 mt-2">{extractionError}</div>}
                    </div>
                )}
            </div>

            {extractionError && (
                <div className="w-full mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs sm:text-sm font-medium whitespace-pre-line text-center">
                    {extractionError}
                </div>
            )}

            {/* Mandatory Question Source Options: Personal Library (All or Part) and Smart Online Search */}
            <div className="w-full pt-3 pb-1 border-t border-[var(--color-border)] px-1">
                <QuestionSourceOptionsBar
                    lang={lang}
                    knowledgeBaseFiles={knowledgeBaseFiles}
                    onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                    useKnowledgeBase={useKnowledgeBase}
                    setUseKnowledgeBase={setUseKnowledgeBase}
                    knowledgeBaseScope={knowledgeBaseScope}
                    setKnowledgeBaseScope={setKnowledgeBaseScope}
                    selectedFileNames={selectedFileNames}
                    setSelectedFileNames={setSelectedFileNames}
                    useLiveSearch={forceLiveSearch || useLiveSearch}
                    setUseLiveSearch={setLiveSearch}
                    forceLiveSearch={forceLiveSearch}
                    agentMode={agentMode}
                    setAgentMode={setAgentMode}
                />
            </div>

            {/* Show bottom nav buttons only for choice/file steps or multi-step back button, preventing duplicate send button */}
            {!(currentStep.inputType === 'textarea' || currentStep.inputType === 'text') && (
                <div className="wizard-nav-buttons">
                    <button
                        onClick={handleBack}
                        disabled={currentStepIndex === 0}
                        className="wizard-button wizard-button--secondary"
                    >
                        <BackButtonIcon className="w-5 h-5" />
                        <span>{lang === 'fa' ? 'قبلی' : 'Back'}</span>
                    </button>
                    {!isComplete() ? (
                        <button
                            onClick={handleNext}
                            disabled={isNextDisabled()}
                            className="wizard-button wizard-button--primary"
                        >
                            <span>{lang === 'fa' ? 'بعدی' : 'Next'}</span>
                            <NextButtonIcon className="w-5 h-5" />
                        </button>
                    ) : (
                        <button
                            onClick={() => handleSubmit()}
                            disabled={isNextDisabled()}
                            className="wizard-button wizard-button--primary"
                        >
                            <span>{submitButtonText || (lang === 'fa' ? 'ارسال' : 'Submit')}</span>
                            <NextButtonIcon className="w-5 h-5" />
                        </button>
                    )}
                </div>
            )}
            {(currentStep.inputType === 'textarea' || currentStep.inputType === 'text') && currentStepIndex > 0 && (
                <div className="wizard-nav-buttons justify-start">
                    <button
                        onClick={handleBack}
                        className="wizard-button wizard-button--secondary"
                    >
                        <BackButtonIcon className="w-5 h-5" />
                        <span>{lang === 'fa' ? 'قبلی' : 'Back'}</span>
                    </button>
                </div>
            )}
            {isDraggingOver && (
                <div className="drag-overlay">
                    <div className="drag-overlay-content">
                        <PaperclipIcon />
                        <h2>{lang === 'fa' ? 'فایل‌ها را اینجا رها کنید' : 'Drop Files Here'}</h2>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InteractiveWizard;
