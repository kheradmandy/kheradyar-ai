import type {
    Language,
    ResponseLanguage,
    InputDocumentLanguage,
    ReviewRiskLevel,
    RedlineClauseItem,
    MatterMemoryProfile,
    PlaybookRule,
    VaultDocumentChunk,
    CitationAuditSummary,
    GroundingAndBenchReport,
    BlacklineClauseChange,
    MissingClauseGap,
    MatterChronologyItem,
    MatterDeadlineItem,
} from '../types';
import { getGuestRequestHeaders, handleApiErrorSignal } from './guestTrialService';
import {
    isAppOffline,
    isConnectivityError,
    reportNetworkConnectivity,
    searchOfflineAiKnowledgePack,
} from './offlineLegalEngine';
import {
    getOfflineLegalCorpusEntries,
    normalizePersianLegalText,
    searchLegalCorpus,
    verifyTextCitationsAgainstCorpus,
} from '../utils/legalCorpusEngine';
import { tokenizeSearchQuery } from '../utils/searchUtils';
import {
    classifyAndEnrichVaultDocument,
    extractDatesFromDocument,
    extractPartiesFromDocument,
    extractShortSummary,
} from '../utils/vaultDocClassifier';

export interface ExtractReviewCellRequest {
    docName: string;
    chunks: VaultDocumentChunk[];
    columnTitle: string;
    question: string;
    outputType: string;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    uiLang: Language;
    fastBatch?: boolean;
}

export interface ExtractReviewCellResponse {
    value: string;
    riskLevel: ReviewRiskLevel;
    clauseQuote: string;
    pageOrSectionRef: string;
    reasoning: string;
    quoteVerifiedInDoc: boolean;
    modelUsed: string;
}

export interface RedlineContractRequest {
    documentName: string;
    contractText: string;
    playbookName: string;
    rules: PlaybookRule[];
    partySide: 'first_party' | 'counterparty' | 'neutral_arbitrator';
    matterMemory?: MatterMemoryProfile;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    uiLang: Language;
}

export interface RedlineContractResponse {
    executiveSummary: string;
    clauses: RedlineClauseItem[];
    modelUsed: string;
}

export interface ExecuteWorkflowStepRequest {
    stepTitle: string;
    stepKind: string;
    promptTemplate: string;
    thinkingLevel: 'fast' | 'high' | 'xhigh';
    vaultContextText: string;
    previousOutputsText: string;
    matterMemory?: MatterMemoryProfile;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    uiLang: Language;
    useLiveSearch?: boolean;
}

export interface ExecuteWorkflowStepResponse {
    outputText: string;
    modelUsed: string;
    citationSummary: CitationAuditSummary;
}

export interface CompareVersionsRequest {
    docV1Name: string;
    docV1Text: string;
    docV2Name: string;
    docV2Text: string;
    partySide: 'first_party' | 'counterparty' | 'neutral_arbitrator';
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    uiLang: Language;
}

export interface CompareVersionsResponse {
    overallRiskShift: 'favorable' | 'unfavorable' | 'neutral';
    executiveSummary: string;
    clauseChanges: BlacklineClauseChange[];
    missingClauses: MissingClauseGap[];
    deterministicDiffStats: {
        addedLines: number;
        removedLines: number;
        unchangedLines: number;
    };
    modelUsed: string;
}

export interface MatterIntelligenceRequest {
    vaultTitle: string;
    docs: Array<{ id: string; name: string; textContent: string }>;
    focusMode?: 'all' | 'chronology' | 'deadlines';
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    uiLang: Language;
}

export interface MatterIntelligenceResponse {
    executiveSummary: string;
    chronology: MatterChronologyItem[];
    deadlines: MatterDeadlineItem[];
    modelUsed: string;
}

// ============================================================================
// DETERMINISTIC OFFLINE HARVEY / ENTERPRISE EXECUTION ENGINES
// ============================================================================

const OFFLINE_MODEL_LABEL = 'KheradYar Offline Workbench Engine';

function buildOfflineReviewCell(payload: ExtractReviewCellRequest): ExtractReviewCellResponse {
    const isFa = payload.responseLanguage === 'fa' || payload.uiLang === 'fa';
    const chunks = payload.chunks || [];
    const tokens = tokenizeSearchQuery(
        normalizePersianLegalText(`${payload.columnTitle} ${payload.question}`)
    );

    let bestChunk: VaultDocumentChunk | null = chunks[0] || null;
    let bestScore = -1;
    for (const ch of chunks) {
        const norm = normalizePersianLegalText(ch.text || '');
        let score = 0;
        for (const t of tokens) {
            if (t.length >= 2 && norm.includes(t)) score += 1;
        }
        if (score > bestScore) {
            bestScore = score;
            bestChunk = ch;
        }
    }

    const rawText = (bestChunk?.text || '').replace(/\s+/g, ' ').trim();
    const quote = rawText ? (rawText.length > 280 ? `${rawText.slice(0, 277)}...` : rawText) : '';
    const pageRef = bestChunk ? (isFa ? `صفحه ${bestChunk.pageNumber}` : `Page ${bestChunk.pageNumber}`) : (isFa ? 'متن سند' : 'Document Text');

    let extractedVal = quote ? (quote.length > 140 ? `${quote.slice(0, 137)}...` : quote) : '';
    if (payload.outputType === 'boolean') {
        const present = bestScore > 0;
        extractedVal = present ? (isFa ? 'بله (مرتبط در متن یافت شد)' : 'Yes (Matched in text)') : (isFa ? 'خیر / نامشخص در متن' : 'No / Not found');
    } else if (payload.outputType === 'date') {
        const dates = extractDatesFromDocument(payload.docName, chunks.map((c) => c.text).join('\n'));
        extractedVal = dates.length > 0 ? dates.join(' | ') : (isFa ? 'تاریخ صریح استخراج نشد' : 'No explicit date found');
    } else if (!extractedVal) {
        extractedVal = isFa ? 'در قطعات متنی فعلی مورد منطبق یافت نشد' : 'No matching clause in indexed chunks';
    }

    const hasWarningKeyword = /(جریمه|وجه التزام|فسخ|مسئولیت نامحدود|خسارت|محکوم|رد|ابطال|penalty|indemnif|unlimited liability|termination|breach)/i.test(quote);
    const riskLevel: ReviewRiskLevel =
        bestScore <= 0 ? 'medium' : hasWarningKeyword ? 'high' : 'low';

    return {
        value: extractedVal,
        riskLevel,
        clauseQuote: quote || (isFa ? 'متنی برای نقل‌قول موجود نیست' : 'No verbatim quote extracted'),
        pageOrSectionRef: pageRef,
        reasoning: isFa
            ? `استخراج محلی آفلاین بر اساس تطبیق کلیدواژه‌های ستون «${payload.columnTitle}» در ${chunks.length} بخش نمایه‌شده سند «${payload.docName}» انجام شد.`
            : `Offline local extraction matched "${payload.columnTitle}" across ${chunks.length} indexed chunk(s) of "${payload.docName}".`,
        quoteVerifiedInDoc: Boolean(quote),
        modelUsed: OFFLINE_MODEL_LABEL,
    };
}

function buildOfflineClassifyDoc(payload: {
    docName: string;
    textSample: string;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
}) {
    const sampleDoc = classifyAndEnrichVaultDocument({
        id: 'offline_probe',
        vaultId: 'offline',
        userId: 'offline',
        name: payload.docName,
        mimeType: 'text/plain',
        sizeBytes: payload.textSample.length,
        sourceChannel: 'upload',
        pageCount: 1,
        documentCategory: 'other',
        categoryLabelFa: 'سند',
        categoryLabelEn: 'Document',
        sortPriority: 1,
        textContent: payload.textSample,
        chunks: [],
        indexedAt: Date.now(),
    });
    return {
        documentCategory: sampleDoc.documentCategory || 'other',
        extractedParties: sampleDoc.extractedParties || extractPartiesFromDocument(payload.docName, payload.textSample),
        extractedDates: sampleDoc.extractedDates || extractDatesFromDocument(payload.docName, payload.textSample),
        keyTopics: sampleDoc.keyTopics || [],
        chapterAxes: sampleDoc.chapterAxes || [],
        citedAuthorities: sampleDoc.citedAuthorities || [],
        shortSummary: sampleDoc.shortSummary || extractShortSummary(payload.textSample),
        modelUsed: OFFLINE_MODEL_LABEL,
    };
}

function buildOfflineRedline(payload: RedlineContractRequest): RedlineContractResponse {
    const isFa = payload.responseLanguage === 'fa' || payload.uiLang === 'fa';
    const paragraphs = (payload.contractText || '')
        .split(/\n{2,}|\r\n\r\n+/)
        .map((p) => p.replace(/\s+/g, ' ').trim())
        .filter((p) => p.length > 20);

    const rules = payload.rules || [];
    const clauses: RedlineClauseItem[] = rules.map((rule, idx) => {
        const tokens = tokenizeSearchQuery(normalizePersianLegalText(`${rule.clauseCategory} ${rule.standardPosition} ${rule.redLine}`));
        let matchedPara = '';
        let bestHits = 0;
        for (const p of paragraphs) {
            const normP = normalizePersianLegalText(p);
            const hits = tokens.filter((t) => t.length >= 2 && normP.includes(t)).length;
            if (hits > bestHits) {
                bestHits = hits;
                matchedPara = p;
            }
        }
        const status: RedlineClauseItem['status'] =
            bestHits >= 2 ? 'acceptable' : bestHits === 1 ? 'negotiate' : 'red_line_violation';

        return {
            clauseId: `off_redline_${idx}_${Date.now()}`,
            clauseTitle: rule.clauseCategory,
            status,
            originalText: matchedPara
                ? (matchedPara.length > 360 ? `${matchedPara.slice(0, 357)}...` : matchedPara)
                : (isFa ? '(بند متناظر در متن یافت نشد)' : '(No matching clause found in text)'),
            proposedText: rule.standardPosition,
            fallbackText: rule.fallbackPosition,
            matchedRuleTitle: rule.clauseCategory,
            legalRationale: isFa
                ? `ممیزی آفلاین منطبق با معیار «${payload.playbookName}» (${rule.redLine}). برای بازنویسی زاینده نهایی، پس از اتصال آنلاین بازبینی تکمیلی انجام شود.`
                : `Offline audit against playbook "${payload.playbookName}" (${rule.redLine}). Run cloud Gemini 4 synthesis when online for nuanced refinement.`,
            pageOrParagraphRef: isFa ? 'تطبیق محلی بندها' : 'Offline Clause Match',
            decision: 'pending',
        };
    });

    const violationCount = clauses.filter((c) => c.status === 'red_line_violation').length;
    const executiveSummary = isFa
        ? `ممیزی آفلاین سند «${payload.documentName}» بر اساس ${clauses.length} بند معیار در دستورالعمل «${payload.playbookName}» انجام شد (${violationCount} مورد نیازمند درج یا اصلاح فوری).`
        : `Offline review of "${payload.documentName}" evaluated ${clauses.length} playbook rule(s) in "${payload.playbookName}" (${violationCount} red-line violation(s) identified).`;

    return {
        executiveSummary,
        clauses,
        modelUsed: OFFLINE_MODEL_LABEL,
    };
}

function buildOfflineWorkflowStep(payload: ExecuteWorkflowStepRequest): ExecuteWorkflowStepResponse {
    const isFa = payload.responseLanguage === 'fa' || payload.uiLang === 'fa';
    const query = `${payload.stepTitle} ${payload.promptTemplate}`;
    const corpus = getOfflineLegalCorpusEntries();
    const statutes = searchLegalCorpus(corpus, query, {
        jurisdiction: payload.jurisdiction || 'Iran',
        limit: 5,
    });
    const knowledgeHits = searchOfflineAiKnowledgePack(query, 'judicial', payload.jurisdiction || 'Iran', 2);

    const tokens = tokenizeSearchQuery(normalizePersianLegalText(query));
    const vaultLines = (payload.vaultContextText || '')
        .split(/\n{2,}/)
        .map((l) => l.replace(/\s+/g, ' ').trim())
        .filter((l) => l.length > 30);
    const matchingVault = vaultLines
        .map((line) => ({
            line,
            hits: tokens.filter((t) => t.length >= 2 && normalizePersianLegalText(line).includes(t)).length,
        }))
        .filter((x) => x.hits > 0)
        .sort((a, b) => b.hits - a.hits)
        .slice(0, 4)
        .map((x) => (x.line.length > 360 ? `${x.line.slice(0, 357)}...` : x.line));

    const parts: string[] = [];
    parts.push(
        isFa
            ? `### ⚙️ اجرای آفلاین گام گردش‌کار: ${payload.stepTitle}\n\nاین گام با تکیه بر اسناد محلی خزانه، بسته دانش آفلاین و مخزن منقح قوانین (بدون نیاز به اینترنت) اجرا شد.`
            : `### ⚙️ Offline Workflow Execution: ${payload.stepTitle}\n\nExecuted locally using IndexedDB Vault documents, Offline AI Knowledge Pack, and the Verified Legal Corpus.`
    );

    if (matchingVault.length > 0) {
        parts.push(
            (isFa ? `#### 🗂️ فرازهای مرتبط از اسناد خزانه` : `#### 🗂️ Matching Vault Excerpts`) +
                '\n' +
                matchingVault.map((v, i) => `${i + 1}. > ${v}`).join('\n\n')
        );
    }

    if (statutes.length > 0) {
        parts.push(
            (isFa ? `#### ⚖️ نصوص قانونی مرتبط` : `#### ⚖️ Relevant Verified Statutes`) +
                '\n' +
                statutes.map((s) => `- **${s.title}** (${s.codeName}): ${s.exactText}`).join('\n')
        );
    }

    if (knowledgeHits.length > 0) {
        parts.push(
            (isFa ? `#### 🧠 چارچوب تحلیلی بسته دانش آفلاین` : `#### 🧠 Offline Analytical Framework`) +
                '\n' +
                knowledgeHits
                    .map((k) => `- **${isFa ? k.topicFa : k.topicEn}:** ${isFa ? k.doctrinalPrinciplesFa : k.doctrinalPrinciplesEn}`)
                    .join('\n')
        );
    }

    if (payload.previousOutputsText.trim()) {
        const snippet = payload.previousOutputsText.trim().slice(0, 450);
        parts.push(
            (isFa ? `#### 🔗 پیوستگی با خروجی گام قبلی` : `#### 🔗 Prior Step Context Carryover`) +
                `\n> ${snippet}${payload.previousOutputsText.length > 450 ? '...' : ''}`
        );
    }

    const outputText = parts.join('\n\n---\n\n');
    const citationSummary = verifyTextCitationsAgainstCorpus(outputText, corpus, []);

    return {
        outputText,
        modelUsed: OFFLINE_MODEL_LABEL,
        citationSummary,
    };
}

function buildOfflineCompareVersions(payload: CompareVersionsRequest): CompareVersionsResponse {
    const isFa = payload.responseLanguage === 'fa' || payload.uiLang === 'fa';
    const lines1 = (payload.docV1Text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const lines2 = (payload.docV2Text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const set1 = new Set(lines1);
    const set2 = new Set(lines2);

    const removed = lines1.filter((l) => !set2.has(l));
    const added = lines2.filter((l) => !set1.has(l));
    const unchangedCount = lines2.filter((l) => set1.has(l)).length;

    const clauseChanges: BlacklineClauseChange[] = [];
    const maxLen = Math.min(12, Math.max(removed.length, added.length));
    for (let i = 0; i < maxLen; i++) {
        const v1 = removed[i] || '';
        const v2 = added[i] || '';
        const changeType: BlacklineClauseChange['changeType'] =
            v1 && v2 ? 'modified' : v2 ? 'added' : 'removed';
        const riskyShift = /(مسئولیت|خسارت|فسخ|داوری|جریمه|indemn|liab|terminat|arbitrat|penalt)/i.test(`${v1} ${v2}`);
        clauseChanges.push({
            clauseTitle: isFa ? `تغییر خط/بند شماره ${i + 1}` : `Line / Clause Change #${i + 1}`,
            changeType,
            v1Excerpt: v1 || (isFa ? '(در نسخه نخست نبود)' : '(Absent in V1)'),
            v2Excerpt: v2 || (isFa ? '(در نسخه دوم حذف شده)' : '(Removed in V2)'),
            riskDelta: riskyShift ? 'degraded' : 'neutral',
            legalImpactAnalysis: isFa
                ? 'تشخیص قطعی تفاوت متنی در حالت آفلاین (مقایسه خط‌به‌خط).'
                : 'Deterministic offline line-level comparison detected modification.',
        });
    }

    return {
        overallRiskShift: clauseChanges.some((c) => c.riskDelta === 'degraded') ? 'unfavorable' : 'neutral',
        executiveSummary: isFa
            ? `مقایسه آفلاین بین «${payload.docV1Name}» و «${payload.docV2Name}»: ${added.length} خط افزوده، ${removed.length} خط حذف و ${unchangedCount} خط بدون تغییر شناسایی شد.`
            : `Offline blackline comparison between "${payload.docV1Name}" and "${payload.docV2Name}": ${added.length} line(s) added, ${removed.length} removed, ${unchangedCount} unchanged.`,
        clauseChanges,
        missingClauses: [],
        deterministicDiffStats: {
            addedLines: added.length,
            removedLines: removed.length,
            unchangedLines: unchangedCount,
        },
        modelUsed: OFFLINE_MODEL_LABEL,
    };
}

function buildOfflineMatterIntelligence(payload: MatterIntelligenceRequest): MatterIntelligenceResponse {
    const isFa = payload.responseLanguage === 'fa' || payload.uiLang === 'fa';
    const chronology: MatterChronologyItem[] = [];
    const deadlines: MatterDeadlineItem[] = [];

    for (const doc of payload.docs || []) {
        const dates = extractDatesFromDocument(doc.name, doc.textContent || '');
        const lines = (doc.textContent || '').split(/\r?\n/).filter((l) => l.trim().length > 10);

        dates.slice(0, 4).forEach((dt, idx) => {
            const matchingLine = lines.find((l) => l.includes(dt)) || lines[0] || doc.name;
            chronology.push({
                id: `off_chr_${doc.id}_${idx}`,
                dateOrPeriod: dt,
                actorOrParty: isFa ? 'ذی‌ربط در سند' : 'Document Party',
                eventSummary: matchingLine.slice(0, 220),
                sourceDocName: doc.name,
                pageOrRef: isFa ? 'استخراج آفلاین متن' : 'Offline Text Extract',
                contradictionFlag: false,
            });
        });

        lines.forEach((line, idx) => {
            if (deadlines.length >= 12) return;
            if (/(مهلت|ظرف\s+\d+|روز\s+کاری|تبصره|انقضا|سررسید|مواعد|تجديدنظر|واخواهی|فرجام|deadline|within\s+\d+\s+days|cure\s+period|notice\s+period|statute\s+of\s+limitations)/i.test(line)) {
                deadlines.push({
                    id: `off_dl_${doc.id}_${idx}`,
                    obligationTitle: line.trim().slice(0, 72) + (line.trim().length > 72 ? '...' : ''),
                    dueDateOrWindow: dates[0] || (isFa ? 'طبق مهلت مندرج در متن' : 'Per textual window'),
                    severity: 'high',
                    statutoryOrContractBasis: isFa ? 'نص سند محلی' : 'Local Document Text',
                    responsibleParty: isFa ? 'طرف متعهد / پژوهشگر' : 'Responsible Party',
                    sourceDocName: doc.name,
                    actionRequired: isFa
                        ? 'بررسی فوری ریسک انقضای موعد یا خسارت تأخیر'
                        : 'Immediate review recommended to avoid waiver or default',
                });
            }
        });
    }

    return {
        executiveSummary: isFa
            ? `استخراج آفلاین هوش پرونده «${payload.vaultTitle}»: ${chronology.length} رویداد تاریخ‌دار و ${deadlines.length} مهلت/موعد حساس از ${payload.docs.length} سند استخراج شد.`
            : `Offline Matter Intelligence across "${payload.vaultTitle}": extracted ${chronology.length} dated event(s) and ${deadlines.length} deadline/window item(s) across ${payload.docs.length} document(s).`,
        chronology: chronology.slice(0, 25),
        deadlines: deadlines.slice(0, 15),
        modelUsed: OFFLINE_MODEL_LABEL,
    };
}

function buildOfflineGroundingVerify(payload: {
    textToAudit?: string;
    jurisdiction: string;
    vaultDocs: Array<{ id: string; name: string; textContent: string }>;
    reviewCells: Array<{
        docId: string;
        docName: string;
        columnTitle: string;
        value: string;
        reasoning: string;
        clauseQuote: string;
        pageOrSectionRef: string;
    }>;
}): GroundingAndBenchReport {
    const corpus = getOfflineLegalCorpusEntries();
    const text = payload.textToAudit || '';
    const audit = verifyTextCitationsAgainstCorpus(
        text,
        corpus,
        payload.vaultDocs.map((d) => ({ name: d.name, textContent: d.textContent.slice(0, 60000) }))
    );

    const cellChecks = (payload.reviewCells || []).map((cell) => {
        const doc = payload.vaultDocs.find((d) => d.id === cell.docId || d.name === cell.docName);
        const normDoc = normalizePersianLegalText(doc?.textContent || '');
        const normQuote = normalizePersianLegalText(cell.clauseQuote || '');
        const exactMatched = Boolean(doc?.textContent && cell.clauseQuote && doc.textContent.includes(cell.clauseQuote.slice(0, 50)));
        const normMatched = Boolean(normQuote && normQuote.length >= 12 && normDoc.includes(normQuote.slice(0, 60)));
        return {
            docId: cell.docId,
            docName: cell.docName,
            columnTitle: cell.columnTitle,
            quotedText: cell.clauseQuote,
            pageOrSectionRef: cell.pageOrSectionRef,
            matchedExactInSource: exactMatched,
            matchedNormalizedInSource: normMatched || exactMatched,
        };
    });

    const quotesVerifiedExact = cellChecks.filter((c) => c.matchedExactInSource).length;
    const quotesVerifiedNormalized = cellChecks.filter((c) => !c.matchedExactInSource && c.matchedNormalizedInSource).length;
    const quotesUnmatched = cellChecks.length - quotesVerifiedExact - quotesVerifiedNormalized;

    return {
        evaluatedAt: Date.now(),
        citationAudit: audit,
        totalCellsAudited: cellChecks.length,
        quotesVerifiedExact,
        quotesVerifiedNormalized,
        quotesUnmatched,
        cellChecks,
    };
}

// ============================================================================
// NETWORK TRANSPORT WITH SEAMLESS OFFLINE FALLBACK
// ============================================================================

async function postHarveyJsonWithFallback<TReq, TRes>(
    endpoint: string,
    payload: TReq,
    offlineBuilder: (req: TReq) => TRes
): Promise<TRes> {
    if (isAppOffline()) {
        return offlineBuilder(payload);
    }
    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getGuestRequestHeaders({ includeGeminiKey: true }),
            },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            handleApiErrorSignal(res.status, errData);
            if (res.status >= 502 && res.status <= 504) {
                reportNetworkConnectivity(false);
                return offlineBuilder(payload);
            }
            throw new Error(errData?.error?.message || `Enterprise API HTTP ${res.status}`);
        }

        return (await res.json()) as TRes;
    } catch (err) {
        if (isAppOffline() || isConnectivityError(err)) {
            reportNetworkConnectivity(false);
            return offlineBuilder(payload);
        }
        throw err;
    }
}

export function extractReviewCellApi(payload: ExtractReviewCellRequest): Promise<ExtractReviewCellResponse> {
    return postHarveyJsonWithFallback('/api/harvey/review-cell', payload, buildOfflineReviewCell);
}

export interface ExtractReviewDocRowRequest {
    docId: string;
    docName: string;
    documentCategory?: string;
    chunks: VaultDocumentChunk[];
    columns: Array<{ id: string; title: string; question: string; outputType: string }>;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    uiLang: Language;
    fastBatch?: boolean;
}

export interface ExtractReviewDocRowResponse {
    docId: string;
    docName: string;
    cells: Array<ExtractReviewCellResponse & { columnId: string }>;
    modelUsed: string;
}

export function extractReviewDocRowApi(payload: ExtractReviewDocRowRequest): Promise<ExtractReviewDocRowResponse> {
    return postHarveyJsonWithFallback('/api/harvey/review-doc-row', payload, (req) => ({
        docId: req.docId,
        docName: req.docName,
        cells: req.columns.map((col) => ({
            columnId: col.id,
            ...buildOfflineReviewCell({
                docName: req.docName,
                chunks: req.chunks,
                columnTitle: col.title,
                question: col.question,
                outputType: col.outputType,
                jurisdiction: req.jurisdiction,
                responseLanguage: req.responseLanguage,
                inputDocLanguage: req.inputDocLanguage,
                uiLang: req.uiLang,
                fastBatch: req.fastBatch,
            }),
        })),
        modelUsed: OFFLINE_MODEL_LABEL,
    }));
}

export function classifyVaultDocApi(payload: {
    docName: string;
    textSample: string;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
}): Promise<{
    documentCategory: string;
    extractedParties: string[];
    extractedDates: string[];
    keyTopics?: string[];
    chapterAxes?: string[];
    citedAuthorities?: string[];
    shortSummary: string;
    modelUsed: string;
}> {
    return postHarveyJsonWithFallback('/api/harvey/classify-doc', payload, buildOfflineClassifyDoc);
}

export function redlineContractApi(payload: RedlineContractRequest): Promise<RedlineContractResponse> {
    return postHarveyJsonWithFallback('/api/harvey/redline-contract', payload, buildOfflineRedline);
}

export function executeWorkflowStepApi(payload: ExecuteWorkflowStepRequest): Promise<ExecuteWorkflowStepResponse> {
    return postHarveyJsonWithFallback('/api/harvey/workflow-step', payload, buildOfflineWorkflowStep);
}

export function verifyGroundingBenchApi(payload: {
    textToAudit?: string;
    jurisdiction: string;
    vaultDocs: Array<{ id: string; name: string; textContent: string }>;
    reviewCells: Array<{
        docId: string;
        docName: string;
        columnTitle: string;
        value: string;
        reasoning: string;
        clauseQuote: string;
        pageOrSectionRef: string;
    }>;
}): Promise<GroundingAndBenchReport> {
    return postHarveyJsonWithFallback('/api/harvey/grounding-verify', payload, buildOfflineGroundingVerify);
}

export function compareContractVersionsApi(payload: CompareVersionsRequest): Promise<CompareVersionsResponse> {
    return postHarveyJsonWithFallback('/api/harvey/compare-versions', payload, buildOfflineCompareVersions);
}

export function analyzeMatterIntelligenceApi(payload: MatterIntelligenceRequest): Promise<MatterIntelligenceResponse> {
    return postHarveyJsonWithFallback('/api/harvey/matter-intelligence', payload, buildOfflineMatterIntelligence);
}
