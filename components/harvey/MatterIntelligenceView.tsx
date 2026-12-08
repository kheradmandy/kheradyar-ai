import React, { useState, useMemo } from 'react';
import type {
    Language,
    ResponseMode,
    ResponseLanguage,
    InputDocumentLanguage,
    MatterVault,
    VaultDocument,
    MatterIntelligenceReport,
} from '../../types';
import { analyzeMatterIntelligenceApi } from '../../services/harveyService';
import { appendCommandAudit } from '../../services/harveyDb';
import {
    downloadMatterIntelligenceDocx,
    downloadMatterDeadlinesIcs,
} from '../../utils/redlineDocxExporter';
import { copyTextToClipboard } from '../../utils/markdownProcessor';
import { sortVaultDocuments } from '../../utils/vaultDocClassifier';

interface Props {
    lang: Language;
    responseMode?: ResponseMode;
    userId: string;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    vault: MatterVault | null;
    docs: VaultDocument[];
}

export const MatterIntelligenceView: React.FC<Props> = ({
    lang,
    responseMode = 'judicial',
    userId,
    jurisdiction,
    responseLanguage,
    inputDocLanguage,
    vault,
    docs,
}) => {
    const isFa = lang === 'fa';
    const isResearchMode = responseMode === 'academic';
    const sortedDocs = useMemo(() => sortVaultDocuments(docs, 'canonical'), [docs]);
    const [focusMode, setFocusMode] = useState<'all' | 'chronology' | 'deadlines'>('all');
    const [chronologyFilter, setChronologyFilter] = useState<'all' | 'contradictions_only'>('all');
    const [report, setReport] = useState<MatterIntelligenceReport | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisRunSeq, setAnalysisRunSeq] = useState(0);
    const [dismissedAnalysisSeq, setDismissedAnalysisSeq] = useState(0);
    const [manualFullScreen, setManualFullScreen] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [copiedCrossIdx, setCopiedCrossIdx] = useState<number | null>(null);

    const handleRunAnalysis = async () => {
        if (sortedDocs.length === 0) {
            setErrorMsg(
                isResearchMode
                    ? (isFa
                        ? 'برای استخراج تبارشناسی دکترین، تعارضات علمی و تحولات تقنینی، ابتدا حداقل یک منبع را در زبانه ۱ (خزانه منابع علمی) بارگذاری کنید.'
                        : 'Please ingest at least one source in Tab 1 (Scholarly Vault) before running Doctrinal Intelligence.')
                    : (isFa
                        ? 'برای استخراج گاه‌شمار وقایع، تناقضات و مواعد، ابتدا حداقل یک سند را در زبانه ۱ (خزانه اسناد) بارگذاری کنید.'
                        : 'Please ingest at least one document in Tab 1 (Legal Vault) before running Matter Intelligence.')
            );
            return;
        }
        setIsAnalyzing(true);
        setManualFullScreen(false);
        setAnalysisRunSeq((s) => s + 1);
        setErrorMsg(null);
        try {
            const vaultTitle = vault?.title || (isResearchMode ? (isFa ? 'پروژه پژوهشی فعال' : 'Active Research Project') : (isFa ? 'پرونده فعال' : 'Active Matter'));
            const res = await analyzeMatterIntelligenceApi({
                vaultTitle,
                docs: sortedDocs.map((d) => ({
                    id: d.id,
                    name: d.citationHandle || d.name,
                    textContent: d.textContent,
                })),
                focusMode,
                jurisdiction,
                responseLanguage,
                inputDocLanguage,
                uiLang: lang,
            });

            const fullReport: MatterIntelligenceReport = {
                vaultTitle,
                executiveSummary: res.executiveSummary,
                chronology: res.chronology,
                deadlines: res.deadlines,
                modelUsed: res.modelUsed,
                createdAt: Date.now(),
            };
            setReport(fullReport);

            const contradictionCount = res.chronology.filter((c) => c.contradictionFlag).length;
            await appendCommandAudit({
                userId,
                vaultId: vault?.id,
                vaultTitle,
                actionType: 'matter_intelligence_run',
                summary: isResearchMode
                    ? isFa
                        ? `تحلیل تبارشناسی و شکاف پژوهش «${vaultTitle}»: ${res.chronology.length} مقطع تحول علمی (${contradictionCount} تعارض دکترین) و ${res.deadlines.length} نقطه عطف تقنینی.`
                        : `Doctrinal Intelligence on "${vaultTitle}": ${res.chronology.length} evolution milestones (${contradictionCount} conflicts), ${res.deadlines.length} legislative milestones.`
                    : isFa
                    ? `استخراج هوش پرونده «${vaultTitle}»: ${res.chronology.length} رویداد گاه‌شمار (${contradictionCount} تعارض) و ${res.deadlines.length} موعد و تعهد قانونی.`
                    : `Matter Intelligence on "${vaultTitle}": ${res.chronology.length} chronology events (${contradictionCount} contradictions), ${res.deadlines.length} deadlines.`,
                jurisdiction,
                responseLanguage,
                modelUsed: res.modelUsed,
            });
        } catch (err: any) {
            setErrorMsg(err?.message || 'Matter intelligence analysis failed.');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const guardViewOnly = async (actionLabelFa: string, actionLabelEn: string): Promise<boolean> => {
        if (!vault?.viewOnlyRestricted) return false;
        await appendCommandAudit({
            userId,
            vaultId: vault.id,
            vaultTitle: vault.title,
            actionType: 'blocked_by_governance',
            summary: isFa
                ? `${actionLabelFa} به دلیل سیاست «فقط-مشاهده (View-Only)» مسدود شد.`
                : `Blocked ${actionLabelEn} due to View-Only Restriction.`,
        });
        setErrorMsg(
            isResearchMode
                ? isFa
                    ? 'خروجی و کپی اسناد در این پروژه پژوهشی به دلیل فعال بودن «حالت محدودیت فقط-مشاهده (View-Only)» غیرفعال است.'
                    : 'Exports and copying are disabled on this Research Project due to View-Only Restriction.'
                : isFa
                ? 'خروجی و کپی اسناد در این پرونده به دلیل فعال بودن «حالت محدودیت فقط-مشاهده (View-Only)» غیرفعال است.'
                : 'Exports and copying are disabled on this Matter due to View-Only Restriction.'
        );
        return true;
    };

    const handleExportDocx = async () => {
        if (!report) return;
        if (await guardViewOnly('دریافت گزارش ورد گاه‌شمار وقایع و مواعد', 'Matter Intelligence DOCX export')) return;
        await downloadMatterIntelligenceDocx(report, lang);
    };

    const handleExportIcs = async () => {
        if (!report || report.deadlines.length === 0) return;
        if (await guardViewOnly('دریافت فایل تقویم مواعد (.ics)', 'Deadlines Calendar ICS export')) return;
        downloadMatterDeadlinesIcs(report.deadlines, report.vaultTitle);
    };

    const handleCopyCrossExam = async (question: string, idx: number) => {
        if (!question) return;
        if (await guardViewOnly('کپی پرسش تقابلی/قضایی', 'Cross-examination question copy')) return;
        const ok = await copyTextToClipboard(question);
        if (ok) {
            setCopiedCrossIdx(idx);
            setTimeout(() => setCopiedCrossIdx(null), 2000);
        }
    };

    const visibleChronology = (report?.chronology || []).filter((item) =>
        chronologyFilter === 'contradictions_only' ? item.contradictionFlag : true
    );

    const contradictionTotal = (report?.chronology || []).filter((item) => item.contradictionFlag).length;
    const criticalDeadlineTotal = (report?.deadlines || []).filter((d) => d.severity === 'critical').length;

    return (
        <div className="flex flex-col gap-4 h-full min-h-0">
            {/* Control Header Bar */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                    <h3 className="text-sm font-black text-amber-300">
                        {isResearchMode
                            ? (isFa ? 'تبارشناسی دکترین، سیر تحولات تقنینی و شکاف‌های پژوهشی' : 'Doctrinal Genealogy, Legislative Evolution & Research Gap Map')
                            : (isFa ? 'گاه‌شمار وقایع پرونده، کشف تناقضات و ردیاب مواعد قانونی' : 'Matter Chronology, Contradiction Matrix & Statutory Deadline Tracker (.ics)')}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                        {isResearchMode
                            ? (isFa
                                ? `استخراج سیر تاریخی نظریات و تحولات قوانین از ${docs.length} منبع در پروژه «${vault?.title || 'پژوهش فعال'}»، کشف تعارض دکترین و نگاشت پرسش‌های بنیادی پژوهش.`
                                : `Maps doctrinal & legislative evolution across ${docs.length} source(s) in "${vault?.title || 'Active Project'}", isolating scholarly conflicts and open research questions.`)
                            : (isFa
                                ? `تحلیل چندسندی روی ${docs.length} سند بارگذاری‌شده در «${vault?.title || 'پرونده فعال'}» با استناد به نام فایل و صفحه + تدوین پرسش‌های تقابلی دادرسی و تقویم مواعد.`
                                : `Cross-analyzes ${docs.length} document(s) in "${vault?.title || 'Active Matter'}" to build a dated chronology, pinpoint testimonial contradictions with cross-examination questions, and track statutory/contractual deadlines.`)}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={focusMode}
                        onChange={(e) => setFocusMode(e.target.value as 'all' | 'chronology' | 'deadlines')}
                        className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400"
                    >
                        <option value="all">
                            {isResearchMode
                                ? (isFa ? 'تحلیل جامع علمی (تبارشناسی + تعارض دکترین + سیر تقنین)' : 'Full Scholarly Sweep (Genealogy + Conflicts + Reforms)')
                                : (isFa ? 'تحلیل جامع (گاه‌شمار وقایع + تناقضات + مواعد)' : 'Full Sweep (Chronology + Contradictions + Deadlines)')}
                        </option>
                        <option value="chronology">
                            {isResearchMode
                                ? (isFa ? 'تمرکز بر تبارشناسی تاریخی و تعارض آراء' : 'Focus: Doctrinal History & Conflicts')
                                : (isFa ? 'تمرکز بر گاه‌شمار وقایع و کشف تناقضات' : 'Focus: Chronology & Contradictions')}
                        </option>
                        <option value="deadlines">
                            {isResearchMode
                                ? (isFa ? 'تمرکز بر نقاط عطف و تکالیف تقنینی' : 'Focus: Legislative Milestones & Reforms')
                                : (isFa ? 'تمرکز بر مواعد قانونی و تعهدات' : 'Focus: Deadlines & Obligations')}
                        </option>
                    </select>

                    <button
                        type="button"
                        disabled={isAnalyzing || docs.length === 0}
                        onClick={handleRunAnalysis}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs cursor-pointer transition-colors"
                    >
                        {isAnalyzing
                            ? isFa
                                ? 'در حال واکاوی و استخراج هوشمند...'
                                : 'Analyzing Sources...'
                            : isResearchMode
                            ? (isFa ? 'اجرای تبارشناسی و کشف شکاف علمی' : 'Run Doctrinal & Gap Intelligence')
                            : (isFa ? 'اجرای تحلیل هوشمند پرونده' : 'Run Matter Intelligence')}
                    </button>

                    {report && (
                        <>
                            <button
                                type="button"
                                onClick={() => setManualFullScreen(true)}
                                className="px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold text-xs cursor-pointer transition-colors"
                            >
                                {isFa ? 'نمایش تمام‌صفحه' : 'Full Screen'}
                            </button>
                            <button
                                type="button"
                                onClick={handleExportDocx}
                                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer transition-colors"
                            >
                                {isFa ? 'دریافت گزارش Word (.docx)' : 'Export Report (.docx)'}
                            </button>
                            {report.deadlines.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleExportIcs}
                                    className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer transition-colors"
                                >
                                    {isFa ? 'افزودن مواعد به تقویم (.ics)' : 'Export Calendar (.ics)'}
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {errorMsg && (
                <div className="px-3.5 py-2.5 rounded-lg border border-rose-500/40 bg-rose-950/40 text-rose-200 text-xs">
                    {errorMsg}
                </div>
            )}

            {!report ? (
                <div className="flex-1 rounded-xl border border-slate-800 bg-slate-950/80 flex items-center justify-center p-8 text-center">
                    <div className="max-w-lg space-y-2">
                        <div className="text-sm font-bold text-slate-200">
                            {isResearchMode
                                ? (isFa
                                    ? 'آماده ترسیم تبارشناسی دکترین، سیر تحولات تقنینی و شکاف‌های علمی'
                                    : 'Ready to Map Doctrinal Genealogy, Legislative Evolution & Research Gaps')
                                : (isFa
                                    ? 'آماده تدوین گاه‌شمار وقایع دادرسی، ماتریس تناقضات و جدول مواعد'
                                    : 'Ready to Extract Case Chronology, Contradictions & Deadlines')}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            {isResearchMode
                                ? (isFa
                                    ? 'سیر تطور تاریخی نظریات حقوقی و تغییرات قوانین را از میان کتب و مقالات استخراج کرده، تعارض مکاتب را با پرسش‌های کلیدی پژوهش و پیشنهادهای اصلاح قانون نمایه می‌کند.'
                                    : 'Reconciles doctrinal shifts and statutory amendments across treatises and articles, highlighting theoretical conflicts and de lege ferenda reform paths.')
                                : (isFa
                                    ? 'تمامی تاریخ‌ها و اظهارات متعارض بین لوایح، قراردادها، مکاتبات و شهادت‌ها را با پرسش‌های جرح و بازپرسی تقابلی مشخص کرده و مواعد قانونی یا قراردادی را با فایل تقویم استاندارد تحویل می‌دهد.'
                                    : 'Reconciles dates across briefs, contracts, correspondence, and depositions, surfaces contradictions with suggested cross-exam questions, and exports statutory/contractual deadlines as an .ics calendar.')}
                        </p>
                    </div>
                </div>
            ) : (
                <div className={`flex-1 min-h-0 overflow-y-auto space-y-4 ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}>
                    {/* Executive Summary + KPI Counters */}
                    <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                                <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-700 text-slate-200 font-bold">
                                    {isResearchMode
                                        ? (isFa ? `${report.chronology.length} مقطع تحول علمی/تقنینی` : `${report.chronology.length} Evolution Milestones`)
                                        : (isFa ? `${report.chronology.length} رویداد گاه‌شمار` : `${report.chronology.length} Chronology Events`)}
                                </span>
                                <span className={`px-2.5 py-1 rounded-md border font-bold ${contradictionTotal > 0 ? 'bg-rose-950/50 border-rose-500/40 text-rose-300' : 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'}`}>
                                    {isResearchMode
                                        ? (isFa ? `${contradictionTotal} تعارض دکترینال` : `${contradictionTotal} Doctrinal Conflicts`)
                                        : (isFa ? `${contradictionTotal} تعارض و تناقض` : `${contradictionTotal} Contradictions`)}
                                </span>
                                <span className="px-2.5 py-1 rounded-md bg-sky-950/50 border border-sky-500/40 text-sky-300 font-bold">
                                    {isResearchMode
                                        ? (isFa ? `${report.deadlines.length} نقطه عطف تقنینی (${criticalDeadlineTotal} بنیادی)` : `${report.deadlines.length} Legislative Milestones (${criticalDeadlineTotal} core)`)
                                        : (isFa ? `${report.deadlines.length} موعد/تعهد (${criticalDeadlineTotal} حیاتی)` : `${report.deadlines.length} Deadlines (${criticalDeadlineTotal} critical)`)}
                                </span>
                            </div>
                            <span className="text-[11px] text-slate-400">{report.modelUsed}</span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">{report.executiveSummary}</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Chronology & Contradiction Matrix */}
                        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-950/85 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                                <h4 className="text-xs font-black text-slate-100">
                                    {isResearchMode
                                        ? (isFa ? '۱. سیر تحول دکترین و تعارضات علمی منابع' : '1. Doctrinal Evolution & Theoretical Conflicts')
                                        : (isFa ? '۱. گاه‌شمار وقایع و ماتریس تناقض‌یابی' : '1. Fact Chronology & Contradiction Matrix')}
                                </h4>
                                <div className="flex items-center gap-1.5 text-[11px]">
                                    <button
                                        type="button"
                                        onClick={() => setChronologyFilter('all')}
                                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                                            chronologyFilter === 'all'
                                                ? 'bg-amber-500 text-slate-950'
                                                : 'bg-slate-900 text-slate-300 border border-slate-700'
                                        }`}
                                    >
                                        {isFa ? `همه (${report.chronology.length})` : `All (${report.chronology.length})`}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setChronologyFilter('contradictions_only')}
                                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                                            chronologyFilter === 'contradictions_only'
                                                ? 'bg-rose-500 text-white'
                                                : 'bg-slate-900 text-rose-300 border border-rose-500/40'
                                        }`}
                                    >
                                        {isFa ? `فقط تناقضات (${contradictionTotal})` : `Contradictions (${contradictionTotal})`}
                                    </button>
                                </div>
                            </div>

                            {visibleChronology.length === 0 ? (
                                <div className="py-10 text-center text-xs text-slate-400">
                                    {isFa ? 'موردی با فیلتر انتخاب‌شده یافت نشد.' : 'No chronology items match this filter.'}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {visibleChronology.map((item, idx) => (
                                        <div
                                            key={item.id || idx}
                                            className={`p-3.5 rounded-xl border space-y-2 ${
                                                item.contradictionFlag
                                                    ? 'border-rose-500/45 bg-rose-950/15'
                                                    : 'border-slate-800 bg-slate-900/60'
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold tabular-nums">
                                                        {item.dateOrPeriod}
                                                    </span>
                                                    <span className="font-bold text-slate-100">{item.actorOrParty}</span>
                                                </div>
                                                <span className="text-slate-400 truncate max-w-[240px]">
                                                    {item.sourceDocName} · {item.pageOrRef}
                                                </span>
                                            </div>

                                            <p className="text-xs text-slate-200 leading-relaxed">{item.eventSummary}</p>

                                            {item.contradictionFlag && (
                                                <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/40 space-y-2 text-[11px]">
                                                    <div className="font-black text-rose-300">
                                                        {isFa ? '⚠ تعارض / تناقض مستند کشف‌شده:' : '⚠ Documented Contradiction Detected:'}
                                                    </div>
                                                    {item.opposingStatement && (
                                                        <div className="text-rose-100">
                                                            <strong>{isFa ? 'گزاره متعارض در سند دیگر:' : 'Conflicting Statement:'}</strong>{' '}
                                                            {item.opposingStatement}
                                                        </div>
                                                    )}
                                                    {item.contradictionNote && (
                                                        <div className="text-slate-200 leading-relaxed">{item.contradictionNote}</div>
                                                    )}
                                                    {item.crossExamQuestion && (
                                                        <div className="pt-1.5 border-t border-rose-500/30 flex flex-wrap items-start justify-between gap-2">
                                                            <div className="text-sky-200 leading-relaxed flex-1">
                                                                <strong className="text-sky-300">
                                                                    {isResearchMode
                                                                        ? (isFa ? 'پرسش کلیدی و گره نقادانه پژوهش:' : 'Core Research Inquiry:')
                                                                        : (isFa ? 'پرسش پیشنهادی دادرسی و جرح شاهد:' : 'Suggested Cross-Exam Question:')}
                                                                </strong>{' '}
                                                                {item.crossExamQuestion}
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopyCrossExam(item.crossExamQuestion || '', idx)}
                                                                className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold cursor-pointer flex-shrink-0"
                                                            >
                                                                {copiedCrossIdx === idx
                                                                    ? isFa ? 'کپی شد ✓' : 'Copied ✓'
                                                                    : isFa ? 'کپی پرسش' : 'Copy'}
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Deadlines & Statutory Obligations Tracker */}
                        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-950/85 p-4 space-y-3">
                            <div className="border-b border-slate-800 pb-2.5 flex items-center justify-between gap-2">
                                <h4 className="text-xs font-black text-slate-100">
                                    {isResearchMode
                                        ? (isFa ? '۲. نقاط عطف تقنینی و تکالیف اصلاحی پژوهش' : '2. Legislative Milestones & Reform Priorities')
                                        : (isFa ? '۲. مواعد قانونی و تعهدات قراردادی' : '2. Statutory Deadlines & Obligations')}
                                </h4>
                                <span className="text-[11px] text-slate-400 tabular-nums">
                                    {report.deadlines.length}
                                </span>
                            </div>

                            {report.deadlines.length === 0 ? (
                                <div className="py-10 text-center text-xs text-slate-400">
                                    {isFa ? 'موعد یا تعهد زمان‌داری در متن اسناد یافت نشد.' : 'No explicit deadlines or dated obligations extracted.'}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {report.deadlines.map((d, idx) => {
                                        const isCrit = d.severity === 'critical';
                                        const isHigh = d.severity === 'high';
                                        return (
                                            <div
                                                key={d.id || idx}
                                                className={`p-3.5 rounded-xl border space-y-1.5 text-xs ${
                                                    isCrit
                                                        ? 'border-rose-500/45 bg-rose-950/15'
                                                        : isHigh
                                                        ? 'border-amber-500/40 bg-amber-950/10'
                                                        : 'border-slate-800 bg-slate-900/60'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="font-bold text-slate-100">{d.obligationTitle}</div>
                                                    <span
                                                        className={`text-[10px] font-black px-2 py-0.5 rounded uppercase flex-shrink-0 ${
                                                            isCrit
                                                                ? 'bg-rose-600/25 text-rose-300 border border-rose-500/40'
                                                                : isHigh
                                                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                                                : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                                        }`}
                                                    >
                                                        {isCrit
                                                            ? isFa ? 'حیاتی / سقوط حق' : 'CRITICAL'
                                                            : isHigh
                                                            ? isFa ? 'مهم' : 'HIGH'
                                                            : isFa ? 'عادی' : 'MEDIUM'}
                                                    </span>
                                                </div>

                                                <div className="text-[11px] text-amber-200 font-semibold tabular-nums">
                                                    {isResearchMode ? (isFa ? 'دوره / تاریخ تصویب:' : 'Period / Year:') : (isFa ? 'مهلت / تاریخ:' : 'Due / Window:')} {d.dueDateOrWindow}
                                                    {d.isoDateHint ? ` (${d.isoDateHint})` : ''}
                                                </div>

                                                <div className="text-[11px] text-slate-300">
                                                    <strong className="text-sky-300">
                                                        {isResearchMode ? (isFa ? 'مستند تقنینی / منبع علمی:' : 'Statutory / Scholarly Basis:') : (isFa ? 'مستند قانونی/قراردادی:' : 'Basis:')}
                                                    </strong>{' '}
                                                    {d.statutoryOrContractBasis}
                                                </div>

                                                <div className="text-[11px] text-slate-300">
                                                    <strong className="text-slate-200">
                                                        {isResearchMode ? (isFa ? 'مکتب / اندیشمند:' : 'School / Scholar:') : (isFa ? 'مسئول اقدام:' : 'Responsible:')}
                                                    </strong>{' '}
                                                    {d.responsibleParty} · <span className="text-slate-400">{d.sourceDocName}</span>
                                                </div>

                                                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-emerald-200 leading-relaxed">
                                                    <strong className="text-emerald-400">
                                                        {isResearchMode ? (isFa ? 'پیشنهاد پژوهشی و اصلاح قانون:' : 'Research & Reform Path:') : (isFa ? 'اقدام فوری پیشنهادی:' : 'Required Action:')}
                                                    </strong>{' '}
                                                    {d.actionRequired}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {((isAnalyzing || Boolean(report)) &&
                (manualFullScreen || (analysisRunSeq > 0 && dismissedAnalysisSeq !== analysisRunSeq))) && (
                <div
                    className="fixed inset-0 z-[95] flex flex-col bg-slate-950 text-slate-100 animate-fadeIn"
                    dir={isFa ? 'rtl' : 'ltr'}
                >
                    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-md">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedAnalysisSeq(analysisRunSeq);
                                    setManualFullScreen(false);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shrink-0"
                            >
                                {isFa ? 'بازگشت به نمای عادی' : 'Return to Normal View'}
                            </button>
                            <span className="text-sm font-bold text-amber-300 truncate">
                                {isResearchMode
                                    ? (isFa ? 'گزارش تبارشناسی دکترین و شکاف‌های پژوهشی' : 'Doctrinal & Research Gap Report')
                                    : (isFa ? 'گزارش گاه‌شمار وقایع، تناقضات و مواعد قانونی' : 'Matter Chronology, Contradictions & Deadlines')}
                            </span>
                        </div>
                        {report && (
                            <div className="flex flex-wrap items-center gap-2">
                                <button type="button" onClick={handleExportDocx} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer">
                                    {isFa ? 'دریافت گزارش Word (.docx)' : 'Export Word (.docx)'}
                                </button>
                                {report.deadlines.length > 0 && (
                                    <button type="button" onClick={handleExportIcs} className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer">
                                        {isFa ? 'افزودن مواعد به تقویم (.ics)' : 'Export (.ics)'}
                                    </button>
                                )}
                            </div>
                        )}
                    </header>

                    <main className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6 ${vault?.viewOnlyRestricted ? 'select-none' : ''}`}>
                        <div className="max-w-6xl mx-auto space-y-4">
                            {isAnalyzing || !report ? (
                                <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
                                    <span className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></span>
                                    <p className="text-sm font-bold text-amber-400">
                                        {isResearchMode ? (isFa ? 'در حال واکاوی تبارشناسی دکترین و تحولات تقنینی...' : 'Analyzing Doctrinal Genealogy...') : (isFa ? 'در حال استخراج گاه‌شمار، تناقضات و مواعد...' : 'Extracting Matter Intelligence...')}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 space-y-2.5">
                                        <p className="text-sm text-slate-200 leading-relaxed">{report.executiveSummary}</p>
                                    </div>
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                        <div className="lg:col-span-7 space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <h4 className="text-xs font-black text-slate-100">
                                                    {isResearchMode ? (isFa ? '۱. سیر تحول دکترین و تعارضات علمی' : '1. Doctrinal Evolution & Conflicts') : (isFa ? '۱. گاه‌شمار وقایع و تناقضات' : '1. Chronology & Contradictions')}
                                                </h4>
                                                <div className="flex gap-1.5 text-[11px]">
                                                    <button type="button" onClick={() => setChronologyFilter('all')} className={`px-2.5 py-1 rounded font-bold cursor-pointer ${chronologyFilter === 'all' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-700'}`}>{isFa ? `همه (${report.chronology.length})` : `All (${report.chronology.length})`}</button>
                                                    <button type="button" onClick={() => setChronologyFilter('contradictions_only')} className={`px-2.5 py-1 rounded font-bold cursor-pointer ${chronologyFilter === 'contradictions_only' ? 'bg-rose-500 text-white' : 'bg-slate-900 text-rose-300 border border-rose-500/40'}`}>{isFa ? `فقط تناقضات (${contradictionTotal})` : `Contradictions (${contradictionTotal})`}</button>
                                                </div>
                                            </div>
                                            {visibleChronology.map((item, idx) => (
                                                <div key={item.id || idx} className={`p-3.5 rounded-xl border space-y-2 ${item.contradictionFlag ? 'border-rose-500/45 bg-rose-950/15' : 'border-slate-800 bg-slate-900/60'}`}>
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">{item.dateOrPeriod} · {item.actorOrParty}</span>
                                                        <span className="text-slate-400">{item.sourceDocName} · {item.pageOrRef}</span>
                                                    </div>
                                                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{item.eventSummary}</p>
                                                    {item.contradictionFlag && item.contradictionNote && (
                                                        <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/35 text-xs text-rose-200 leading-relaxed">{item.contradictionNote}</div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="lg:col-span-5 space-y-3">
                                            <h4 className="text-xs font-black text-slate-100">
                                                {isResearchMode ? (isFa ? '۲. نقاط عطف تقنینی' : '2. Legislative Milestones') : (isFa ? '۲. مواعد و تعهدات' : '2. Deadlines & Obligations')}
                                            </h4>
                                            {report.deadlines.map((d, idx) => (
                                                <div key={d.id || idx} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-1.5 text-xs">
                                                    <div className="font-bold text-slate-100">{d.obligationTitle}</div>
                                                    <div className="text-amber-300 font-semibold">{d.dueDateOrWindow}</div>
                                                    <div className="text-slate-300">{d.statutoryOrContractBasis}</div>
                                                    <div className="p-2 rounded bg-slate-950 border border-slate-800 text-emerald-200">{d.actionRequired}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </main>
                </div>
            )}
        </div>
    );
};
