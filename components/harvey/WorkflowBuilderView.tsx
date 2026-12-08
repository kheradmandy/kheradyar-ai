import React, { useState, useEffect, useRef, useCallback } from 'react';
import type {
    Language,
    ResponseMode,
    ResponseLanguage,
    InputDocumentLanguage,
    MatterVault,
    VaultDocument,
    LegalWorkflowDefinition,
    WorkflowStepNode,
    WorkflowStepExecutionResult,
    WorkflowExecutionRun,
    MatterMemoryProfile,
} from '../../types';
import { generateUUID } from '../../utils/uuid';
import {
    listWorkflows,
    saveWorkflow,
    deleteWorkflow,
    listWorkflowRuns,
    saveWorkflowRun,
    appendCommandAudit,
} from '../../services/harveyDb';
import { executeWorkflowStepApi } from '../../services/harveyService';
import { getDefaultLiveSearchEnabled } from '../../services/localAiService';
import { downloadTextAsWordDocx, processMarkdown } from '../../utils/markdownProcessor';
import { buildStructuredVaultContext } from '../../utils/vaultDocClassifier';

interface Props {
    lang: Language;
    responseMode?: ResponseMode;
    userId: string;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    vault: MatterVault | null;
    docs: VaultDocument[];
    matterMemory?: MatterMemoryProfile;
}

export const WorkflowBuilderView: React.FC<Props> = ({
    lang,
    responseMode = 'judicial',
    userId,
    jurisdiction,
    responseLanguage,
    inputDocLanguage,
    vault,
    docs,
    matterMemory,
}) => {
    const isFa = lang === 'fa';
    const isResearchMode = responseMode === 'academic';
    const stopWorkflowRef = useRef<boolean>(false);
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pendingWorkflowRef = useRef<LegalWorkflowDefinition | null>(null);
    const [workflows, setWorkflows] = useState<LegalWorkflowDefinition[]>([]);
    const [selectedWfId, setSelectedWfId] = useState<string>('');
    const [runs, setRuns] = useState<WorkflowExecutionRun[]>([]);
    const [isExecuting, setIsExecuting] = useState(false);
    const [resultRunSeq, setResultRunSeq] = useState(0);
    const [dismissedResultSeq, setDismissedResultSeq] = useState(0);
    const [manualFullScreenResult, setManualFullScreenResult] = useState(false);
    const [liveResults, setLiveResults] = useState<WorkflowStepExecutionResult[]>([]);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [editingStepId, setEditingStepId] = useState<string | null>(null);

    const flushPendingWorkflowSave = useCallback(async () => {
        if (saveTimerRef.current) {
            clearTimeout(saveTimerRef.current);
            saveTimerRef.current = null;
        }
        if (pendingWorkflowRef.current) {
            const toSave = pendingWorkflowRef.current;
            pendingWorkflowRef.current = null;
            await saveWorkflow(toSave);
        }
    }, []);

    const loadWorkflowData = async () => {
        const wfs = await listWorkflows(userId, lang, isResearchMode ? 'academic' : 'judicial');
        setWorkflows(wfs);
        if ((!selectedWfId || !wfs.some((w) => w.id === selectedWfId)) && wfs.length > 0) {
            setSelectedWfId(wfs[0].id);
        }
        const hist = await listWorkflowRuns(userId);
        setRuns(hist);
    };

    useEffect(() => {
        loadWorkflowData();
    }, [userId, lang, responseMode]);

    useEffect(() => {
        return () => {
            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
                saveTimerRef.current = null;
            }
            if (pendingWorkflowRef.current) {
                const toSave = pendingWorkflowRef.current;
                pendingWorkflowRef.current = null;
                void saveWorkflow(toSave);
            }
        };
    }, []);

    const activeWorkflow = workflows.find((w) => w.id === selectedWfId) || workflows[0] || null;

    const handleCreateCustomWorkflow = async () => {
        await flushPendingWorkflowSave();
        const now = Date.now();
        const custom: LegalWorkflowDefinition = isResearchMode
            ? {
                  id: generateUUID(),
                  userId,
                  modeScope: 'academic',
                  name: isFa ? 'زنجیره سفارشی پژوهش و نگارش علمی' : 'Custom Scholarly Research Pipeline',
                  description: isFa
                      ? 'زنجیره چندمرحله‌ای استخراج ادبیات تحقیق، کشف شکاف پژوهشی و تدوین بخش علمی در تراز دکتری.'
                      : 'Customizable multi-step scholarly pipeline with gap detection and doctoral synthesis output.',
                  category: 'research_literature',
                  createdAt: now,
                  updatedAt: now,
                  steps: [
                      {
                          id: generateUUID(),
                          title: isFa ? 'گام ۱: استخراج مبانی و نظریات منابع علمی' : 'Step 1: Synthesize Scholarly Sources',
                          kind: 'extract_vault',
                          thinkingLevel: 'high',
                          promptTemplate: isFa
                              ? 'منابع علمی خزانه را بررسی کرده و نظریات، مواد قانونی و شکاف‌های پژوهشی را با تگ [RESEARCH_GAP] استخراج کن.'
                              : 'Synthesize theoretical positions and statutory anchors in the Vault and tag research gaps [RESEARCH_GAP].',
                      },
                      {
                          id: generateUUID(),
                          title: isFa ? 'گام ۲: تدوین بخش علمی یا مقاله در تراز دکتری' : 'Step 2: Doctoral Research Synthesis',
                          kind: 'doctoral_memo',
                          thinkingLevel: 'xhigh',
                          promptTemplate: isFa
                              ? 'بر اساس یافته‌های گام قبل، بخش تحلیلی تراز دکتری همراه با نقد دکترین، استناد دقیق قوانین و پاورقی الگوی طلایی تدوین کن.'
                              : 'Draft a rigorous doctoral treatise section with doctrinal critique and Golden Pattern footnotes.',
                      },
                  ],
              }
            : {
                  id: generateUUID(),
                  userId,
                  modeScope: 'judicial',
                  name: isFa ? 'جریان کار سفارشی دفتر حقوقی' : 'Custom Firm Legal Workflow',
                  description: isFa
                      ? 'جریان کار چندمرحله‌ای قابل تنظیم با شاخه شرطی و گزارش دکتری.'
                      : 'Customizable multi-step workflow with conditional routing and doctoral memo output.',
                  category: 'compliance',
                  createdAt: now,
                  updatedAt: now,
                  steps: [
                      {
                          id: generateUUID(),
                          title: isFa ? 'گام ۱: تحلیل اسناد ورودی' : 'Step 1: Analyze Input Documents',
                          kind: 'extract_vault',
                          thinkingLevel: 'high',
                          promptTemplate: isFa
                              ? 'اسناد خزانه را خلاصه‌سازی تحلیلی کرده و موارد دارای تعارض حقوقی را با تگ [CONFLICT] نشانه‌گذاری کن.'
                              : 'Synthesize key obligations in the Vault and tag any legal conflicts with [CONFLICT].',
                      },
                      {
                          id: generateUUID(),
                          title: isFa ? 'گام ۲: یادداشت حقوقی تراز دکتری' : 'Step 2: Doctoral Legal Memo',
                          kind: 'doctoral_memo',
                          thinkingLevel: 'xhigh',
                          promptTemplate: isFa
                              ? 'بر اساس یافته‌های گام قبل، تحلیل تراز دکتری همراه با استناد دقیق مواد قانونی و پاورقی‌های استاندارد تدوین کن.'
                              : 'Draft a comprehensive doctoral-level legal memorandum citing governing statutes and authorities.',
                      },
                  ],
              };
        await saveWorkflow(custom);
        await loadWorkflowData();
        setSelectedWfId(custom.id);
    };

    const handleAddStep = async () => {
        if (!activeWorkflow) return;
        await flushPendingWorkflowSave();
        const newStep: WorkflowStepNode = {
            id: generateUUID(),
            title: isResearchMode
                ? (isFa ? `گام ${activeWorkflow.steps.length + 1}: واکاوی علمی جدید` : `Step ${activeWorkflow.steps.length + 1}: Scholarly Step`)
                : (isFa ? `گام ${activeWorkflow.steps.length + 1}: بررسی تخصصی جدید` : `Step ${activeWorkflow.steps.length + 1}: Legal Task`),
            kind: 'doctoral_memo',
            thinkingLevel: 'high',
            promptTemplate: isResearchMode
                ? (isFa
                    ? 'تحلیل عمیق دکترینال بر اساس یافته‌های مراحل پیشین و منابع علمی مخزن با پاورقی الگوی طلایی تدوین کن.'
                    : 'Produce doctoral scholarship synthesis grounded in prior steps and Vault treatises.')
                : (isFa
                    ? 'تحلیل عمیق حقوقی بر اساس داده‌های مراحل پیشین و مستندات پرونده را ارائه کن.'
                    : 'Produce rigorous legal analysis grounded in prior outputs and source Vault documents.'),
        };
        const updatedWf: LegalWorkflowDefinition = {
            ...activeWorkflow,
            isBuiltIn: false,
            steps: [...activeWorkflow.steps, newStep],
            updatedAt: Date.now(),
        };
        setWorkflows((prev) => prev.map((w) => (w.id === updatedWf.id ? updatedWf : w)));
        await saveWorkflow(updatedWf);
        setEditingStepId(newStep.id);
    };

    const handleUpdateStep = (stepId: string, patch: Partial<WorkflowStepNode>) => {
        if (!activeWorkflow) return;
        const nextWf: LegalWorkflowDefinition = {
            ...activeWorkflow,
            isBuiltIn: false,
            steps: activeWorkflow.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
            updatedAt: Date.now(),
        };
        // Synchronous optimistic state update eliminates typing race / dropped characters
        setWorkflows((prev) => prev.map((w) => (w.id === nextWf.id ? nextWf : w)));
        pendingWorkflowRef.current = nextWf;
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
            const toPersist = pendingWorkflowRef.current;
            pendingWorkflowRef.current = null;
            saveTimerRef.current = null;
            if (toPersist) {
                void saveWorkflow(toPersist);
            }
        }, 350);
    };

    const handleRunWorkflow = async () => {
        if (!activeWorkflow) return;
        await flushPendingWorkflowSave();
        stopWorkflowRef.current = false;
        setErrorMsg(null);
        setIsExecuting(true);
        setManualFullScreenResult(false);
        setResultRunSeq((s) => s + 1);
        const startedAt = Date.now();
        const results: WorkflowStepExecutionResult[] = [];
        setLiveResults([]);

        const vaultContextText = buildStructuredVaultContext(docs, lang, 95000);

        const skipStepIds = new Set<string>();
        let cumulativeText = '';

        try {
            for (const step of activeWorkflow.steps) {
                if (stopWorkflowRef.current) break;
                if (skipStepIds.has(step.id)) {
                    const skipped: WorkflowStepExecutionResult = {
                        stepId: step.id,
                        stepTitle: step.title,
                        kind: step.kind,
                        status: 'skipped_by_branch',
                        outputText: isFa ? 'این گام توسط دروازه مسیریابی شرطی نادیده گرفته شد.' : 'Skipped by conditional routing gate.',
                        durationMs: 0,
                    };
                    results.push(skipped);
                    setLiveResults([...results]);
                    continue;
                }

                const t0 = Date.now();

                if (step.kind === 'conditional_branch' && step.condition) {
                    const needle = (step.condition.value || '').toLowerCase();
                    const conditionMatched = cumulativeText.toLowerCase().includes(needle);
                    if (conditionMatched && step.condition.falseStepId) {
                        skipStepIds.add(step.condition.falseStepId);
                    } else if (!conditionMatched && step.condition.trueStepId) {
                        skipStepIds.add(step.condition.trueStepId);
                    }
                    const branchRes: WorkflowStepExecutionResult = {
                        stepId: step.id,
                        stepTitle: step.title,
                        kind: step.kind,
                        status: 'completed',
                        branchDecision: conditionMatched ? 'true_branch' : 'false_branch',
                        outputText: isFa
                            ? `ارزیابی شرط «${step.condition.value}»: ${conditionMatched ? 'محقق شد — هدایت به شاخه هشدار/اصلاح' : 'محقق نشد — هدایت به شاخه استاندارد'}`
                            : `Condition "${step.condition.value}": ${conditionMatched ? 'TRUE branch selected' : 'FALSE branch selected'}`,
                        durationMs: Date.now() - t0,
                    };
                    results.push(branchRes);
                    setLiveResults([...results]);
                    continue;
                }

                const apiRes = await executeWorkflowStepApi({
                    stepTitle: step.title,
                    stepKind: step.kind,
                    promptTemplate: step.promptTemplate,
                    thinkingLevel: step.thinkingLevel,
                    vaultContextText,
                    previousOutputsText: cumulativeText,
                    matterMemory,
                    jurisdiction,
                    responseLanguage,
                    inputDocLanguage,
                    uiLang: lang,
                    useLiveSearch: getDefaultLiveSearchEnabled(),
                });

                cumulativeText += `\n\n### ${step.title}\n${apiRes.outputText}`;
                const stepResult: WorkflowStepExecutionResult = {
                    stepId: step.id,
                    stepTitle: step.title,
                    kind: step.kind,
                    status: 'completed',
                    outputText: apiRes.outputText,
                    modelUsed: apiRes.modelUsed,
                    durationMs: Date.now() - t0,
                    citationSummary: apiRes.citationSummary,
                };
                results.push(stepResult);
                setLiveResults([...results]);
            }

            const runRecord: WorkflowExecutionRun & { userId: string } = {
                id: generateUUID(),
                userId,
                workflowId: activeWorkflow.id,
                workflowName: activeWorkflow.name,
                vaultId: vault?.id,
                startedAt,
                completedAt: Date.now(),
                stepResults: results,
            };
            await saveWorkflowRun(runRecord);
            await appendCommandAudit({
                userId,
                vaultId: vault?.id,
                vaultTitle: vault?.title,
                actionType: 'workflow_executed',
                summary: isFa
                    ? `جریان کار «${activeWorkflow.name}» در ${results.length} مرحله روی ${docs.length} سند اجرا شد.`
                    : `Executed workflow "${activeWorkflow.name}" across ${docs.length} documents (${results.length} steps).`,
                jurisdiction,
                responseLanguage,
                modelUsed: 'gemini-4-hydrogen',
            });
            await loadWorkflowData();
        } catch (err: any) {
            setErrorMsg(err?.message || 'Workflow execution failed.');
        } finally {
            setIsExecuting(false);
        }
    };

    const displayResults = liveResults.length > 0 ? liveResults : runs[0]?.stepResults || [];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-0">
            {/* Left: Workflow Templates & Steps Canvas */}
            <div className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-y-auto pe-1">
                <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/75 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-100">
                            {isResearchMode
                                ? (isFa ? 'استودیو زنجیره‌های پژوهش حقوقی و نگارش علمی' : 'Scholarly Research & Publication Pipeline Studio')
                                : (isFa ? 'استودیو ساخت جریان کار دعاوی و قراردادها' : 'Litigation & Deal Workflow Studio')}
                        </h3>
                        <button
                            type="button"
                            onClick={handleCreateCustomWorkflow}
                            className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                        >
                            {isResearchMode
                                ? (isFa ? '+ زنجیره پژوهشی جدید' : '+ New Research Pipeline')
                                : (isFa ? '+ جریان کار جدید' : '+ New Workflow')}
                        </button>
                    </div>

                    <select
                        value={activeWorkflow?.id || ''}
                        onChange={(e) => setSelectedWfId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-100 outline-none focus:border-amber-400"
                    >
                        {workflows.map((wf) => (
                            <option key={wf.id} value={wf.id}>
                                {wf.name} ({wf.steps.length})
                            </option>
                        ))}
                    </select>

                    {activeWorkflow && (
                        <p className="text-[11px] text-slate-400 leading-relaxed">{activeWorkflow.description}</p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                            type="button"
                            disabled={isExecuting || !activeWorkflow}
                            onClick={handleRunWorkflow}
                            className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-xs cursor-pointer transition-colors tabular-nums"
                        >
                            {isExecuting
                                ? isResearchMode
                                    ? (isFa ? 'در حال اجرای زنجیره پژوهش علمی...' : 'Running Research Pipeline...')
                                    : (isFa ? 'در حال اجرای زنجیره عامل‌ها...' : 'Running Multi-Step Agents...')
                                : isResearchMode
                                ? (isFa ? `اجرای زنجیره پژوهش روی مخزن (${docs.length} منبع)` : `Execute Research Pipeline (${docs.length} sources)`)
                                : (isFa ? `اجرای جریان کار روی خزانه (${docs.length} سند)` : `Execute Workflow on Vault (${docs.length} docs)`)}
                        </button>
                        {isExecuting && (
                            <button
                                type="button"
                                onClick={() => {
                                    stopWorkflowRef.current = true;
                                }}
                                className="px-3 py-2 rounded-lg border border-rose-500/50 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-bold text-xs cursor-pointer transition-colors"
                            >
                                {isFa ? 'توقف' : 'Stop'}
                            </button>
                        )}
                        {activeWorkflow && !activeWorkflow.isBuiltIn && (
                            <button
                                type="button"
                                onClick={async () => {
                                    await deleteWorkflow(activeWorkflow.id);
                                    setSelectedWfId('');
                                    await loadWorkflowData();
                                }}
                                className="px-2.5 py-2 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-950/40 text-xs cursor-pointer"
                            >
                                {isFa ? 'حذف' : 'Delete'}
                            </button>
                        )}
                    </div>
                </div>

                {errorMsg && (
                    <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-950/40 text-rose-200 text-xs">
                        {errorMsg}
                    </div>
                )}

                {/* Visual Step Pipeline */}
                {activeWorkflow && (
                    <div className="space-y-2.5">
                        {activeWorkflow.steps.map((step, idx) => {
                            const isEditing = editingStepId === step.id;
                            return (
                                <div key={step.id} className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold text-slate-100">{step.title}</div>
                                            <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                                                {isFa ? `گام ${idx + 1}` : `Step ${idx + 1}`} · {step.kind} ·{' '}
                                                {step.thinkingLevel === 'xhigh'
                                                    ? 'Gemini 4 XHIGH'
                                                    : step.thinkingLevel === 'high'
                                                    ? 'Gemini 4 HIGH'
                                                    : '3.1 Flash-Lite'}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setEditingStepId(isEditing ? null : step.id)}
                                            className="text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer flex-shrink-0"
                                        >
                                            {isEditing ? (isFa ? 'بستن' : 'Done') : isFa ? 'ویرایش' : 'Edit'}
                                        </button>
                                    </div>

                                    {isEditing ? (
                                        <div className="space-y-2 pt-2 border-t border-slate-800">
                                            <input
                                                type="text"
                                                dir="auto"
                                                value={step.title}
                                                onChange={(e) => handleUpdateStep(step.id, { title: e.target.value })}
                                                onBlur={() => {
                                                    void flushPendingWorkflowSave();
                                                }}
                                                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                                            />
                                            <select
                                                value={step.thinkingLevel}
                                                onChange={(e) => handleUpdateStep(step.id, { thinkingLevel: e.target.value as any })}
                                                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none focus:border-amber-400 select-text"
                                            >
                                                <option value="high">Gemini 4 Hydrogen (HIGH)</option>
                                                <option value="xhigh">Gemini 4 Hydrogen (XHIGH — Doctoral Deep)</option>
                                                <option value="fast">Gemini 3.1 Flash-Lite (Fast Gate)</option>
                                            </select>
                                            <textarea
                                                rows={3}
                                                dir="auto"
                                                value={step.promptTemplate}
                                                onChange={(e) => handleUpdateStep(step.id, { promptTemplate: e.target.value })}
                                                onBlur={() => {
                                                    void flushPendingWorkflowSave();
                                                }}
                                                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none focus:border-amber-400 select-text caret-amber-400"
                                            />
                                        </div>
                                    ) : (
                                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                                            {step.promptTemplate}
                                        </p>
                                    )}
                                </div>
                            );
                        })}

                        <button
                            type="button"
                            onClick={handleAddStep}
                            className="w-full py-2 rounded-lg border border-dashed border-slate-700 hover:border-amber-400/60 text-xs text-slate-300 hover:text-amber-300 cursor-pointer"
                        >
                            {isResearchMode
                                ? (isFa ? '+ افزودن گام جدید به زنجیره پژوهش' : '+ Append Step to Research Pipeline')
                                : (isFa ? '+ افزودن گام جدید به زنجیره جریان کار' : '+ Append Step to Workflow')}
                        </button>
                    </div>
                )}
            </div>

            {/* Right: Execution Output & Citation Audit */}
            <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-950/85 p-4 flex flex-col gap-3 min-h-0 overflow-y-auto">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <h4 className="text-sm font-bold text-slate-100">
                        {isResearchMode
                            ? (isFa ? 'خروجی زنجیره پژوهش و ممیزی اصالت منابع' : 'Research Pipeline Output & Citation Audit')
                            : (isFa ? 'خروجی زنجیره‌ای و ممیزی استنادات' : 'Workflow Execution Output & Authority Audit')}
                    </h4>
                    {displayResults.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setManualFullScreenResult(true)}
                                className="px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs text-amber-300 font-bold cursor-pointer"
                            >
                                {isFa ? 'نمایش تمام‌صفحه' : 'Full Screen'}
                            </button>
                            {!vault?.viewOnlyRestricted && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const fullDoc = displayResults
                                            .filter((r) => r.status === 'completed')
                                            .map((r) => `## ${r.stepTitle}\n\n${r.outputText}`)
                                            .join('\n\n---\n\n');
                                        downloadTextAsWordDocx(fullDoc, `Workflow_${activeWorkflow?.name || 'Output'}`, lang, activeWorkflow?.name);
                                    }}
                                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-semibold cursor-pointer"
                                >
                                    {isFa ? 'دریافت خروجی Word (.docx)' : 'Export Full Report (.docx)'}
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {displayResults.length === 0 ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                        {isResearchMode
                            ? (isFa
                                ? 'زنجیره پژوهشی مورد نظر را انتخاب و دکمه «اجرای زنجیره پژوهش» را بزنید تا خروجی گام‌به‌گام با ممیزی اصالت استنادات نمایش داده شود.'
                                : 'Select a research pipeline and click Execute to run chained literature synthesis with citation integrity verification.')
                            : (isFa
                                ? 'جریان کار مورد نظر را انتخاب و دکمه «اجرای جریان کار» را بزنید تا خروجی گام‌به‌گام با ممیزی استنادی نمایش داده شود.'
                                : 'Select a workflow template and click Execute to run chained steps with conditional branching and statutory verification.')}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {displayResults.map((res) => (
                            <div key={res.stepId} className="p-4 rounded-xl border border-slate-800 bg-slate-900/70 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                                    <span className="text-xs font-bold text-amber-300">{res.stepTitle}</span>
                                    <div className="text-[10px] text-slate-400 tabular-nums">
                                        {res.status === 'skipped_by_branch'
                                            ? isFa
                                                ? 'عبور توسط شاخه شرطی'
                                                : 'Skipped by branch'
                                            : `${res.modelUsed || 'Rule Engine'} · ${(res.durationMs / 1000).toFixed(1)}s`}
                                    </div>
                                </div>

                                {res.citationSummary && res.citationSummary.totalCitationsDetected > 0 && (
                                    <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300 tabular-nums">
                                        {isFa
                                            ? `ممیزی استنادی خودکار: ${res.citationSummary.totalCitationsDetected} استناد شناسایی شد · ${res.citationSummary.verifiedCount} تأییدشده معتبر · ${res.citationSummary.warningCount} هشدار اصلاح/نسخ`
                                            : `Authority Audit: ${res.citationSummary.totalCitationsDetected} citations · ${res.citationSummary.verifiedCount} verified · ${res.citationSummary.warningCount} warnings`}
                                    </div>
                                )}

                                <div
                                    className={`prose prose-invert max-w-none text-xs text-slate-200 leading-relaxed ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}
                                    dangerouslySetInnerHTML={{ __html: processMarkdown(res.outputText) }}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {((isExecuting || displayResults.length > 0) &&
                (manualFullScreenResult || (resultRunSeq > 0 && dismissedResultSeq !== resultRunSeq))) && (
                <div
                    className="fixed inset-0 z-[95] flex flex-col bg-slate-950 text-slate-100 animate-fadeIn"
                    dir={isFa ? 'rtl' : 'ltr'}
                >
                    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-md">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedResultSeq(resultRunSeq);
                                    setManualFullScreenResult(false);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shrink-0"
                            >
                                {isFa ? 'بازگشت به نمای عادی' : 'Return to Normal View'}
                            </button>
                            <span className="text-sm font-bold text-slate-100 truncate">
                                {activeWorkflow?.name || (isResearchMode ? (isFa ? 'خروجی زنجیره پژوهش' : 'Research Pipeline Output') : (isFa ? 'خروجی جریان کار' : 'Workflow Output'))}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            {isExecuting && (
                                <button
                                    type="button"
                                    onClick={() => { stopWorkflowRef.current = true; }}
                                    className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-bold cursor-pointer"
                                >
                                    {isFa ? 'توقف' : 'Stop'}
                                </button>
                            )}
                            {displayResults.length > 0 && !vault?.viewOnlyRestricted && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const fullDoc = displayResults
                                            .filter((r) => r.status === 'completed')
                                            .map((r) => `## ${r.stepTitle}\n\n${r.outputText}`)
                                            .join('\n\n---\n\n');
                                        downloadTextAsWordDocx(fullDoc, `Workflow_${activeWorkflow?.name || 'Output'}`, lang, activeWorkflow?.name);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                                >
                                    {isFa ? 'دریافت خروجی Word (.docx)' : 'Export Full Report (.docx)'}
                                </button>
                            )}
                        </div>
                    </header>

                    <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6">
                        <div className="max-w-5xl mx-auto space-y-4">
                            {displayResults.length === 0 ? (
                                <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
                                    <span className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></span>
                                    <p className="text-sm font-bold text-amber-400">
                                        {isResearchMode
                                            ? (isFa ? 'در حال اجرای زنجیره پژوهش علمی و ممیزی اصالت منابع...' : 'Running Research Pipeline...')
                                            : (isFa ? 'در حال اجرای زنجیره عامل‌ها روی اسناد...' : 'Running Workflow Steps...')}
                                    </p>
                                </div>
                            ) : (
                                displayResults.map((res) => (
                                    <div key={res.stepId} className="p-5 rounded-2xl border border-slate-800 bg-slate-900/75 space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                                            <span className="text-sm font-bold text-amber-300">{res.stepTitle}</span>
                                            <span className="text-xs text-slate-400 tabular-nums">
                                                {res.status === 'skipped_by_branch'
                                                    ? (isFa ? 'عبور توسط شاخه شرطی' : 'Skipped by branch')
                                                    : `${res.modelUsed || 'Rule Engine'} · ${(res.durationMs / 1000).toFixed(1)}s`}
                                            </span>
                                        </div>
                                        {res.citationSummary && res.citationSummary.totalCitationsDetected > 0 && (
                                            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 tabular-nums">
                                                {isFa
                                                    ? `ممیزی استنادی خودکار: ${res.citationSummary.totalCitationsDetected} استناد · ${res.citationSummary.verifiedCount} تأییدشده · ${res.citationSummary.warningCount} هشدار`
                                                    : `Authority Audit: ${res.citationSummary.totalCitationsDetected} citations · ${res.citationSummary.verifiedCount} verified · ${res.citationSummary.warningCount} warnings`}
                                            </div>
                                        )}
                                        <div
                                            className={`prose prose-invert max-w-none text-sm text-slate-200 leading-relaxed ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}
                                            dangerouslySetInnerHTML={{ __html: processMarkdown(res.outputText) }}
                                        />
                                    </div>
                                ))
                            )}
                        </div>
                    </main>
                </div>
            )}
        </div>
    );
};
