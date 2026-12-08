import React from 'react';
import { HistoryState, Language } from '../types';
import { SparklesIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, GlobeIcon } from './Icons';
import { recoverResearchTopicBoxes } from '../services/geminiService';

export interface ResearchTopicCandidate {
    id: number;
    round: number;
    titleFa: string;
    titleEn: string;
    researchQuestion: string;
    hypothesis: string;
    theoreticalFramework: string;
    statutoryScope: string;
    innovationAngle: string;
}

interface ResearchTopicCardsProps {
    text: string;
    lang: Language;
    isLoading?: boolean;
    selectedCountry?: string;
    onSendMessage: (prompt: string, optionsOrAnswers?: boolean | Record<string, any>) => void;
    onNavigate?: (
        newState: HistoryState,
        prompt?: string,
        carriedFiles?: File[],
        autoExecute?: boolean,
        options?: { startNewChat?: boolean }
    ) => void;
}

function normalizeCandidate(raw: any, idx: number, fallbackRound = 1): ResearchTopicCandidate | null {
    if (!raw || typeof raw !== 'object') return null;
    const titleFa = String(raw.titleFa || raw.title_fa || raw.title || raw.persianTitle || '').trim();
    const titleEn = String(raw.titleEn || raw.title_en || raw.englishTitle || '').trim();
    if (!titleFa && !titleEn) return null;

    return {
        id: Number(raw.id) > 0 ? Number(raw.id) : idx + 1,
        round: Number(raw.round) > 0 ? Number(raw.round) : fallbackRound,
        titleFa: titleFa || titleEn,
        titleEn: titleEn || titleFa,
        researchQuestion: String(raw.researchQuestion || raw.question || raw.mainQuestion || '').trim(),
        hypothesis: String(raw.hypothesis || raw.mainHypothesis || '').trim(),
        theoreticalFramework: String(raw.theoreticalFramework || raw.framework || '').trim(),
        statutoryScope: String(raw.statutoryScope || raw.statutes || raw.legalBasis || '').trim(),
        innovationAngle: String(raw.innovationAngle || raw.innovation || raw.novelty || '').trim(),
    };
}

function extractBalancedJsonArray(rawText: string): string | null {
    const start = rawText.indexOf('[');
    if (start === -1) return null;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < rawText.length; i++) {
        const ch = rawText[i];
        if (escaped) {
            escaped = false;
            continue;
        }
        if (ch === '\\') {
            escaped = true;
            continue;
        }
        if (ch === '"') {
            inString = !inString;
            continue;
        }
        if (!inString) {
            if (ch === '[') depth++;
            else if (ch === ']') {
                depth--;
                if (depth === 0) {
                    return rawText.slice(start, i + 1);
                }
            }
        }
    }
    return null;
}

function tryParseTopicJsonPayload(rawJsonText: string): ResearchTopicCandidate[] {
    const cleanedBlock = rawJsonText
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .replace(/[“”]/g, '"')
        .replace(/,\s*([}\]])/g, '$1')
        .trim();

    const jsonCandidate = extractBalancedJsonArray(cleanedBlock) || cleanedBlock;
    try {
        const parsed = JSON.parse(jsonCandidate);
        const arr = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed?.topics)
                ? parsed.topics
                : [];
        return arr
            .map((item: any, idx: number) => normalizeCandidate(item, idx, 1))
            .filter((x: ResearchTopicCandidate | null): x is ResearchTopicCandidate => Boolean(x));
    } catch {
        return [];
    }
}

export function parseResearchTopicsInternal(text: string): {
    topics: ResearchTopicCandidate[];
    fromJson: boolean;
} {
    if (!text || !text.trim()) return { topics: [], fromJson: false };

    // 1. Parse the LAST RESEARCH_TOPICS_JSON HTML comment block (most recent refinement round if appended)
    const commentRegex = /<!--\s*RESEARCH_TOPICS_JSON\s*([\s\S]*?)\s*-->/gi;
    let lastMatch: RegExpExecArray | null = null;
    let current: RegExpExecArray | null;
    while ((current = commentRegex.exec(text)) !== null) {
        lastMatch = current;
    }

    if (lastMatch?.[1]) {
        const parsed = tryParseTopicJsonPayload(lastMatch[1]);
        if (parsed.length > 0) {
            return { topics: parsed, fromJson: true };
        }
    }

    // 1b. Parse bare RESEARCH_TOPICS_JSON [...] when HTML comment brackets were dropped
    const bareRegex = /RESEARCH_TOPICS_JSON\s*(\[[\s\S]*\])/gi;
    let lastBare: RegExpExecArray | null = null;
    while ((current = bareRegex.exec(text)) !== null) {
        lastBare = current;
    }
    if (lastBare?.[1]) {
        const parsedBare = tryParseTopicJsonPayload(lastBare[1]);
        if (parsedBare.length > 0) {
            return { topics: parsedBare, fromJson: true };
        }
    }

    // 1c. Parse fenced JSON array at the end of response containing titleFa/researchQuestion keys
    const fencedBlocks = Array.from(text.matchAll(/```(?:json)?\s*(\[\s*\{[\s\S]*?\}\s*\])\s*```/gi));
    for (let i = fencedBlocks.length - 1; i >= 0; i--) {
        const block = fencedBlocks[i]?.[1];
        if (block && /titleFa|researchQuestion|title_fa/i.test(block)) {
            const parsedFenced = tryParseTopicJsonPayload(block);
            if (parsedFenced.length > 0) {
                return { topics: parsedFenced, fromJson: true };
            }
        }
    }

    // 2. Fallback parser: extract structured markdown sections (### موضوع ۱ / ### Topic 1)
    const sectionSplit = text.split(/(?=^#{2,4}\s*(?:موضوع|عنوان|Topic)\s*[۰-۹0-9#]+[^\n]*)/gim);
    const fallbackTopics: ResearchTopicCandidate[] = [];
    for (const block of sectionSplit) {
        const headerMatch = block.match(/^#{2,4}\s*(?:موضوع|عنوان|Topic)\s*[۰-۹0-9#.:–—-]*\s*(.+)$/im);
        if (!headerMatch) continue;

        const rawTitle = headerMatch[1].replace(/[*`]/g, '').trim();
        if (!rawTitle || rawTitle.includes('معرفی و تصویب عنوان نهایی')) continue;

        const extractField = (labels: string[]): string => {
            for (const label of labels) {
                const re = new RegExp(`(?:^|\\n)[\\s\\-*•]*\\**${label}\\**\\s*[:：]\\s*(.+)`, 'i');
                const m = block.match(re);
                if (m?.[1]) return m[1].replace(/[*`]/g, '').trim();
            }
            return '';
        };

        const titleFa = extractField(['عنوان فارسی', 'عنوان پیشنهادی', 'Persian Title']) || rawTitle;
        const titleEn = extractField(['عنوان انگلیسی', 'English Title', 'Title \\(EN\\)']);
        const researchQuestion = extractField(['پرسش اصلی(?: پژوهش)?', 'پرسش پژوهش', 'Research Question', 'Main Question']);
        const hypothesis = extractField(['فرضیه(?: بنیادین| اصلی)?', 'Hypothesis']);
        const theoreticalFramework = extractField(['چارچوب نظری', 'Theoretical Framework']);
        const statutoryScope = extractField(['قلمرو مواد قانونی', 'قلمرو قانونی', 'مواد قانونی', 'Statutory Scope']);
        const innovationAngle = extractField(['جنبه نوآوری', 'نوآوری', 'Innovation Angle', 'Novelty']);

        fallbackTopics.push({
            id: fallbackTopics.length + 1,
            round: 1,
            titleFa,
            titleEn: titleEn || titleFa,
            researchQuestion,
            hypothesis,
            theoreticalFramework,
            statutoryScope,
            innovationAngle,
        });
    }

    if (fallbackTopics.length >= 2) {
        return { topics: fallbackTopics.slice(0, 6), fromJson: false };
    }

    // 3. Fallback parser for plain numbered title lists (e.g. `1. عنوان: ...`, `۲. **عنوان پیشنهادی:** ...`, `1. Title: ...`)
    // Exclude Footnotes section so scholarly bibliography items never become candidate topic boxes
    const beforeFootnotes = text.split(/\n#{2,4}\s*📚?\s*(?:پاورقی|Footnotes|References)/i)[0] || text;
    // Prefer the conclusion section (`معرفی و تصویب عنوان نهایی پژوهش`) if present
    const finalSectionMatch = beforeFootnotes.match(/معرفی و تصویب عنوان نهایی پژوهش[\s\S]*$/i);
    const searchRegion = finalSectionMatch ? finalSectionMatch[0] : beforeFootnotes;

    const numberedTopicRegex =
        /(?:^|\n)\s*[۰-۹0-9]+[.)\-–—]\s*(?:\*\*|__)?(?:(?:عنوان(?:\s*(?:فارسی|پیشنهادی|نهایی|پژوهش))?|موضوع(?:\s*(?:پیشنهادی|نهایی|پژوهش))?|Title|Topic(?:\s*Title)?)\s*[:：]\s*)?(?:\*\*|__)?\s*([^\n]+)/gim;

    const numberedCandidates: ResearchTopicCandidate[] = [];
    const matches: Array<{ index: number; title: string; endIndex: number }> = [];
    let m: RegExpExecArray | null;
    while ((m = numberedTopicRegex.exec(searchRegion)) !== null) {
        const cleanTitle = (m[1] || '').replace(/[*`]/g, '').trim();
        if (cleanTitle.length >= 12 && !cleanTitle.startsWith('http')) {
            matches.push({ index: m.index, title: cleanTitle, endIndex: m.index + m[0].length });
        }
    }

    for (let i = 0; i < matches.length; i++) {
        const start = matches[i].endIndex;
        const end = i + 1 < matches.length ? matches[i + 1].index : searchRegion.length;
        const subBlock = searchRegion.slice(start, end);
        const extractSub = (labels: string[]): string => {
            for (const label of labels) {
                const re = new RegExp(`(?:^|\\n)[\\s\\-*•]*\\**${label}\\**\\s*[:：]\\s*(.+)`, 'i');
                const fm = subBlock.match(re);
                if (fm?.[1]) return fm[1].replace(/[*`]/g, '').trim();
            }
            return '';
        };
        numberedCandidates.push({
            id: numberedCandidates.length + 1,
            round: 1,
            titleFa: matches[i].title,
            titleEn: extractSub(['عنوان انگلیسی', 'English Title']) || '',
            researchQuestion: extractSub(['پرسش اصلی(?: پژوهش)?', 'Research Question']),
            hypothesis: extractSub(['فرضیه(?: بنیادین| اصلی)?', 'Hypothesis']),
            theoreticalFramework: extractSub(['چارچوب نظری', 'Theoretical Framework']),
            statutoryScope: extractSub(['قلمرو(?: مواد)? قانونی', 'مواد قانونی', 'Statutory Scope']),
            innovationAngle: extractSub(['جنبه نوآوری', 'نوآوری', 'Innovation Angle', 'Novelty']),
        });
    }

    return { topics: numberedCandidates.slice(0, 6), fromJson: false };
}

export function parseResearchTopicsFromText(text: string): ResearchTopicCandidate[] {
    return parseResearchTopicsInternal(text).topics;
}

export const ResearchTopicCards: React.FC<ResearchTopicCardsProps> = ({
    text,
    lang,
    isLoading = false,
    selectedCountry = 'Iran',
    onSendMessage,
    onNavigate,
}) => {
    const parsedResult = React.useMemo(() => parseResearchTopicsInternal(text), [text]);
    const [recoveredTopics, setRecoveredTopics] = React.useState<ResearchTopicCandidate[] | null>(null);
    const [isRecovering, setIsRecovering] = React.useState(false);
    const [recoveryError, setRecoveryError] = React.useState(false);
    const recoveredSignatureRef = React.useRef<string>('');
    const [activeRefiningId, setActiveRefiningId] = React.useState<number | null>(null);
    const [selectedTopicId, setSelectedTopicId] = React.useState<number | null>(null);

    React.useEffect(() => {
        if (!isLoading) {
            setActiveRefiningId(null);
        }
    }, [isLoading]);

    const runRecovery = React.useCallback((force = false) => {
        if (!text || text.trim().length < 120) return;
        const signature = `${text.length}::${text.slice(0, 120)}::${text.slice(-120)}`;
        if (!force && recoveredSignatureRef.current === signature) return;

        recoveredSignatureRef.current = signature;
        setIsRecovering(true);
        setRecoveryError(false);

        recoverResearchTopicBoxes(text, lang, selectedCountry)
            .then((cards) => {
                if (cards && cards.length >= 2) {
                    setRecoveredTopics(cards);
                } else if (parsedResult.topics.length === 0) {
                    setRecoveryError(true);
                }
            })
            .catch(() => {
                if (parsedResult.topics.length === 0) {
                    setRecoveryError(true);
                }
            })
            .finally(() => {
                setIsRecovering(false);
            });
    }, [text, lang, selectedCountry, parsedResult.topics.length]);

    // Reset recovery cache whenever parsed JSON topics arrive or response text changes
    React.useEffect(() => {
        if (parsedResult.fromJson && parsedResult.topics.length >= 4) {
            setRecoveredTopics(null);
            setIsRecovering(false);
            setRecoveryError(false);
            return;
        }

        if (isLoading || !text || text.trim().length < 150) return;

        // Recover full 4 structured cards if <4 topics parsed OR if parsed numbered cards lack structured metadata
        const needsStructuredRecovery =
            parsedResult.topics.length < 4 ||
            (!parsedResult.fromJson && parsedResult.topics.some(t => !t.researchQuestion || !t.hypothesis));

        if (!needsStructuredRecovery) return;
        runRecovery(false);
    }, [text, isLoading, parsedResult, runRecovery]);

    const topics = React.useMemo(() => {
        if (parsedResult.fromJson && parsedResult.topics.length >= 4) {
            return parsedResult.topics;
        }
        if (recoveredTopics && recoveredTopics.length >= parsedResult.topics.length) {
            return recoveredTopics;
        }
        return parsedResult.topics;
    }, [parsedResult, recoveredTopics]);

    const isFa = lang === 'fa';

    if (topics.length === 0 && !isRecovering) {
        if (isLoading || !text || text.trim().length < 120) return null;
        return (
            <div
                className="mt-6 pt-5 border-t border-[var(--color-border)] select-none animate-fadeIn"
                dir={isFa ? 'rtl' : 'ltr'}
            >
                <div className="rounded-2xl p-4 border border-amber-500/35 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                        <p className="text-xs sm:text-sm font-bold text-amber-200">
                            {isFa
                                ? 'آماده‌سازی ۴ باکس تعاملی انتخاب و اصلاح موضوع پژوهش'
                                : 'Prepare 4 Interactive Research Topic Selection & Refinement Boxes'}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-secondary)]">
                            {recoveryError
                                ? (isFa ? 'در استخراج خودکار باکس‌ها وقفه‌ای رخ داد؛ برای نمایش ۴ باکس مستقل کلیک کنید.' : 'Auto-structuring encountered a brief delay; click to generate the 4 interactive topic boxes.')
                                : (isFa ? 'برای نمایش ۴ باکس موضوع مستقل با قابلیت اصلاح و تصویب نهایی کلیک کنید.' : 'Click below to structure 4 distinct topic cards with Refine & Select actions.')}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => runRecovery(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md transition-all cursor-pointer"
                    >
                        <SparklesIcon className="w-4 h-4" />
                        <span>{isFa ? 'نمایش ۴ باکس موضوع تعاملی' : 'Generate 4 Topic Boxes'}</span>
                    </button>
                </div>
            </div>
        );
    }

    if (topics.length === 0 && isRecovering) {
        return (
            <div
                className="mt-6 pt-5 border-t border-[var(--color-border)] select-none animate-fadeIn"
                dir={isFa ? 'rtl' : 'ltr'}
            >
                <div className="flex items-center gap-2 mb-4 text-xs sm:text-sm font-bold text-amber-300">
                    <SparklesIcon className="w-4 h-4 animate-spin" />
                    <span>
                        {isFa
                            ? 'در حال استخراج و آماده‌سازی ۴ باکس تعاملی انتخاب و اصلاح موضوع...'
                            : 'Structuring 4 interactive research topic boxes...'}
                    </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
                    {[0, 1, 2, 3].map((idx) => (
                        <div key={idx} className="rounded-2xl p-5 border border-[var(--color-border)] bg-[var(--color-bg-light)]/70 space-y-3">
                            <div className="h-4 w-24 bg-slate-700/60 rounded-full" />
                            <div className="h-5 w-4/5 bg-slate-700/70 rounded" />
                            <div className="h-3 w-full bg-slate-700/40 rounded" />
                            <div className="h-3 w-2/3 bg-slate-700/40 rounded" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    const currentRound = Math.max(...topics.map((t) => t.round || 1), 1);
    const nextRound = currentRound + 1;

    const handleRefineTopic = (topic: ResearchTopicCandidate) => {
        if (isLoading) return;
        setActiveRefiningId(topic.id);

        const refinePrompt = isFa
            ? `درخواست اصلاح و تفریع هوشمند موضوع پژوهش (دور ${nextRound}) با بهره‌گیری از جستجوگر عمیق برخط (Google Search):

موضوع منتخب کاربر برای اصلاح و بسط در دور ${nextRound}:
• عنوان فارسی: ${topic.titleFa}
${topic.titleEn && topic.titleEn !== topic.titleFa ? `• عنوان انگلیسی: ${topic.titleEn}\n` : ''}${topic.researchQuestion ? `• پرسش اصلی: ${topic.researchQuestion}\n` : ''}${topic.hypothesis ? `• فرضیه فعلی: ${topic.hypothesis}\n` : ''}${topic.theoreticalFramework ? `• چارچوب نظری: ${topic.theoreticalFramework}\n` : ''}${topic.statutoryScope ? `• قلمرو قانونی: ${topic.statutoryScope}\n` : ''}${topic.innovationAngle ? `• جنبه نوآوری فعلی: ${topic.innovationAngle}\n` : ''}
قلمرو حقوقی مرجع: ${selectedCountry}

فرمان اجرایی الزامی:
۱. از جستجوگر هوشمند آنلاین استفاده کن تا جدیدترین مقالات علمی-پژوهشی، پایان‌نامه‌ها، آرای وحدت رویه دیوان عالی کشور و تحولات دکترین مرتبط با هسته دقیق همین موضوع انتخابی را بازیابی کنی.
۲. با محوریت قطعی همین موضوع انتخاب‌شده، **دقیقاً چهار (۴) موضوع اصلاح‌شده کاملاً متفاوت و متمایز از چهار زاویه مختلف علمی** در تراز دکتری (دور ${nextRound}) صورت‌بندی کن:
   - گزینه ۱ (زاویه تقنینی و خلأ قانونی): اصلاح عنوان با تمرکز بر اصلاح قوانین موضوعه یا تعارض هنجاری؛
   - گزینه ۲ (زاویه رویه قضایی و ضمانت‌اجرا): اصلاح عنوان با تمرکز بر دادرسی، تفسیر قضایی و اجرای آرا؛
   - گزینه ۳ (زاویه تطبیقی و اسناد بین‌المللی): اصلاح عنوان با رویکرد مطالعه تطبیقی حقوق ${selectedCountry} با نظام‌های پیشرو یا معاهدات بین‌المللی؛
   - گزینه ۴ (زاویه تحلیل اقتصادی / مکتب حقوقی یا فناوری نوین): اصلاح عنوان با رویکرد تحلیل اقتصادی حقوق یا چالش‌های نوظهور فناوری.
۳. تحلیل دکتری هر ۴ زاویه جدید را به صورت چند پاراگراف تحلیلی و پاورقی‌های الگوی طلایی بنویس و در بخش پایانی **مطلقاً فهرست شماره‌دار متنی ننویس**.
۴. دقیقاً در آخرین سطر پاسخ، آرایه JSON تک‌خطی زیر را با \`"round": ${nextRound}\` و شناسه‌های ۱ تا ۴ صادر کن تا ۴ باکس تعاملی جدید برای انتخاب نهایی یا اصلاح مجدد (دور ${nextRound}) نمایش داده شوند:
<!-- RESEARCH_TOPICS_JSON [{"id":1,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":2,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":3,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":4,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."}] -->`
            : `Deep Online-Search Topic Refinement Request (Round ${nextRound}):

Selected Topic to Refine & Diversify:
• Persian Title: ${topic.titleFa}
${topic.titleEn && topic.titleEn !== topic.titleFa ? `• English Title: ${topic.titleEn}\n` : ''}${topic.researchQuestion ? `• Main Research Question: ${topic.researchQuestion}\n` : ''}${topic.hypothesis ? `• Working Hypothesis: ${topic.hypothesis}\n` : ''}${topic.theoreticalFramework ? `• Theoretical Framework: ${topic.theoreticalFramework}\n` : ''}${topic.statutoryScope ? `• Statutory Scope: ${topic.statutoryScope}\n` : ''}${topic.innovationAngle ? `• Current Innovation Angle: ${topic.innovationAngle}\n` : ''}
Target Legal Jurisdiction: ${selectedCountry}

Mandatory Execution Directives:
1. Run deep live Google Search to retrieve recent peer-reviewed scholarship, appellate jurisprudence, and doctrinal debates strictly anchored to this chosen topic.
2. Keeping this exact topic's core legal axis intact, formulate **EXACTLY FOUR (4) contrasting, sharpened doctoral topic variations (Round ${nextRound})** from 4 distinct scholarly angles:
   - Option 1: Statutory Gap & Legislative Reform angle;
   - Option 2: Judicial Precedent & Enforcement Critique angle;
   - Option 3: Comparative Jurisprudence & International Instrument angle;
   - Option 4: Law & Economics / Emerging Technology Regulatory angle.
3. Provide exhaustive doctoral analysis above and do NOT print a plain numbered list of titles in the conclusion prose.
4. Strictly append the single-line JSON block on the very final line with \`"round": ${nextRound}\` so 4 fresh interactive cards render for selection or further refinement:
<!-- RESEARCH_TOPICS_JSON [{"id":1,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":2,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":3,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":4,"round":${nextRound},"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."}] -->`;

        onSendMessage(refinePrompt, { useLiveSearch: true, isExpansion: true });
    };

    const handleSelectFinalTopic = (topic: ResearchTopicCandidate) => {
        if (isLoading || !onNavigate) return;
        setSelectedTopicId(topic.id);

        const proposalPrompt = isFa
            ? `بر اساس موضوع مصوب و منتخب کاربر، لطفاً پروپوزال کامل، مستند و تراز دکتری تخصصی را دقیقاً مطابق چارچوب استاندارد ۱۰گانه وزارت علوم (ماده ۹ دستور اجرایی) و با بهره‌گیری از جستجوی برخط تدوین نمایید:

• عنوان مصوب فارسی: ${topic.titleFa}
• عنوان مصوب انگلیسی: ${topic.titleEn || topic.titleFa}
• پرسش اصلی پژوهش: ${topic.researchQuestion || 'بر مبنای عنوان مصوب تبیین و صورت‌بندی دقیق شود'}
• فرضیه بنیادین: ${topic.hypothesis || 'متناظر با پرسش اصلی تدوین شود'}
• چارچوب نظری پژوهش: ${topic.theoreticalFramework || 'بر پایه مکاتب و دکترین معتبر حقوقی تبیین شود'}
• قلمرو نصوص و مواد قانونی: ${topic.statutoryScope || `بر اساس قوانین حاکم در قلمرو ${selectedCountry}`}
• جنبه نوآوری و وجه تمایز علمی: ${topic.innovationAngle || 'اثبات خلأ پژوهشی و ارزش افزوده علمی'}

الزامات نگارش پروپوزال: بیان مسأله عمیق، پیشینه تحقیق و نقد ادبیات پیشین با اثبات خلأ مطالعاتی، اهداف اصلی و فرعی، پرسش‌ها و فرضیه‌های متناظر، روش‌شناسی توصیفی-تحلیلی، ساختار تفصیلی ۵ فصل و فهرست منابع دست‌اول با رعایت دقیق پاورقی‌های ۴خطی استاندارد خردیار.`
            : `Based on the user's approved final research topic below and backed by deep Google Search grounding, please draft a complete, doctoral-level 10-part academic Research Proposal (Article 9 standard):

• Approved Persian Title: ${topic.titleFa}
• Approved English Title: ${topic.titleEn || topic.titleFa}
• Main Research Question: ${topic.researchQuestion || 'Formulate precisely based on the approved title'}
• Working Hypothesis: ${topic.hypothesis || 'Align directly with the main research question'}
• Theoretical Framework: ${topic.theoreticalFramework || 'Ground in authoritative legal doctrine'}
• Statutory Scope: ${topic.statutoryScope || `Governing statutes under ${selectedCountry} law`}
• Scientific Innovation Angle: ${topic.innovationAngle || 'Demonstrate scholarly gap and original contribution'}

Ensure exhaustive problem statement, critical literature review proving the research gap, primary/secondary objectives and hypotheses, methodology, detailed 5-chapter outline, and primary authoritative bibliography in KheradYar Golden Pattern format.`;

        onNavigate(
            {
                toolKey: 'researchToPublication',
                subToolKey: 'research_writeProposal',
                action: null,
            },
            proposalPrompt,
            [],
            true,
            { startNewChat: true }
        );
    };

    return (
        <div
            className="mt-6 pt-5 border-t border-[var(--color-border)] select-none animate-fadeIn"
            dir={isFa ? 'rtl' : 'ltr'}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                        <SparklesIcon className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm sm:text-base font-black text-[var(--color-text-primary)]">
                            {isFa
                                ? 'باکس‌های تعاملی تصویب عنوان یا اصلاح هوشمند مرحله‌به‌مرحله'
                                : 'Interactive 4-Box Topic Studio: Approve or Iteratively Refine'}
                        </h3>
                        <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                            {isFa
                                ? 'هر باکس را می‌توانید مستقیماً برای ورود به نگارش پروپوزال انتخاب کنید یا با «اصلاح موضوع» ۴ گزینه متنوع جدید حول همان محور دریافت نمایید.'
                                : 'Click any card to advance directly to Proposal Drafting, or click Refine Topic to generate 4 contrasting options around it.'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                    {isRecovering && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 animate-pulse">
                            {isFa ? 'در حال غنی‌سازی باکس‌ها...' : 'Enriching cards...'}
                        </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                        {isFa ? `${topics.length} باکس موضوع` : `${topics.length} Topic Boxes`}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {isFa ? `دور ${currentRound}` : `Round ${currentRound}`}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {topics.map((topic, idx) => {
                    const isRefiningThis = activeRefiningId === topic.id && isLoading;
                    const isSelectedThis = selectedTopicId === topic.id;

                    return (
                        <div
                            key={`${topic.round}-${topic.id}-${idx}`}
                            className={`rounded-2xl p-4 sm:p-5 border transition-all duration-200 flex flex-col justify-between gap-4 shadow-sm hover:shadow-lg ${
                                isSelectedThis
                                    ? 'bg-emerald-950/20 border-emerald-500/60 ring-1 ring-emerald-500/40'
                                    : 'bg-[var(--color-bg-light)] border-[var(--color-border)] hover:border-amber-500/50'
                            }`}
                        >
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                        {isFa ? `دور ${topic.round || currentRound} • باکس موضوع #${idx + 1}` : `Round ${topic.round || currentRound} • Box #${idx + 1}`}
                                    </span>
                                    {topic.statutoryScope && (
                                        <span
                                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/25 truncate max-w-[200px]"
                                            title={topic.statutoryScope}
                                        >
                                            ⚖️ {topic.statutoryScope}
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <h4 className="text-sm sm:text-[15px] font-black text-[var(--color-text-primary)] leading-snug">
                                        {topic.titleFa}
                                    </h4>
                                    {topic.titleEn && topic.titleEn !== topic.titleFa && (
                                        <p
                                            className="text-[11px] font-medium text-[var(--color-text-tertiary)] mt-1 leading-snug"
                                            dir="ltr"
                                        >
                                            {topic.titleEn}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]/70 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                                    {topic.researchQuestion && (
                                        <p>
                                            <span className="font-bold text-[var(--color-text-primary)]">
                                                {isFa ? 'پرسش اصلی: ' : 'Research Question: '}
                                            </span>
                                            {topic.researchQuestion}
                                        </p>
                                    )}
                                    {topic.hypothesis && (
                                        <p>
                                            <span className="font-bold text-[var(--color-text-primary)]">
                                                {isFa ? 'فرضیه بنیادین: ' : 'Hypothesis: '}
                                            </span>
                                            {topic.hypothesis}
                                        </p>
                                    )}
                                    {topic.theoreticalFramework && (
                                        <p>
                                            <span className="font-bold text-[var(--color-text-primary)]">
                                                {isFa ? 'چارچوب نظری: ' : 'Theoretical Framework: '}
                                            </span>
                                            {topic.theoreticalFramework}
                                        </p>
                                    )}
                                    {topic.innovationAngle && (
                                        <p className="text-amber-200/90">
                                            <span className="font-bold text-amber-300">
                                                {isFa ? 'جنبه نوآوری: ' : 'Innovation Angle: '}
                                            </span>
                                            {topic.innovationAngle}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--color-border)]/80">
                                <button
                                    type="button"
                                    onClick={() => handleRefineTopic(topic)}
                                    disabled={isLoading}
                                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/35 hover:border-indigo-400/60 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                                >
                                    <GlobeIcon className={`w-3.5 h-3.5 ${isRefiningThis ? 'animate-spin' : ''}`} />
                                    <span>
                                        {isRefiningThis
                                            ? (isFa ? 'در حال جستجو و اصلاح...' : 'Refining via Search...')
                                            : (isFa ? 'اصلاح موضوع (۴ گزینه جدید)' : 'Refine Topic (4 New Options)')}
                                    </span>
                                </button>

                                {onNavigate && (
                                    <button
                                        type="button"
                                        onClick={() => handleSelectFinalTopic(topic)}
                                        disabled={isLoading}
                                        className="flex-1 min-w-[155px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-900/25 border border-emerald-400/40 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                                    >
                                        <CheckIcon className="w-3.5 h-3.5" />
                                        <span>
                                            {isFa ? 'انتخاب نهایی و ورود به پروپوزال' : 'Select Final & Proceed'}
                                        </span>
                                        {isFa ? (
                                            <ArrowLeftIcon className="w-3.5 h-3.5" />
                                        ) : (
                                            <ArrowRightIcon className="w-3.5 h-3.5" />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
