
import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { Message, Role, Language, LanguageContent, ToolKey, AgentMode, SubToolKey, HistoryState, CitationAuditSummary, StoredFile } from '../types';
import { UserIcon, KheradyarIcon, ClipboardIcon, CheckIcon, TrashIcon, FileWordIcon, FilePdfIcon, CodeBracketIcon, ShieldCheckIcon, ShieldExclamationIcon, SparklesIcon, BrainwaveIcon, PaperclipIcon, SpeakerWaveIcon, StopIcon, ArrowLeftIcon, ArrowRightIcon, ScaleIcon, ClipboardDocumentCheckIcon, ChevronDownIcon, DatabaseIcon, GlobeIcon } from './Icons';
import { processMarkdownForDocx, copyTextToClipboard, downloadTextAsWordDocx } from '../utils/markdownProcessor';
import { verifyCitationsOnServer } from '../utils/legalCorpusEngine';
import { getGuestRequestHeaders, handleApiErrorSignal } from '../services/guestTrialService';
import { MarkdownWithBoxes } from './MarkdownWithBoxes';
import FileSaver from 'file-saver';
import { Packer, Document, AlignmentType } from 'docx';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';
import { speechPlayer, SpeechPlaybackState } from '../utils/speechPlayer';
import { FollowUpActions, FollowUpActionKey } from './ChatFollowUps';
import ThinkingIndicator from './ThinkingIndicator';
import { ResearchTopicCards, parseResearchTopicsFromText } from './ResearchTopicCards';
import { extractSelectionPopoverState, SelectionPopoverState } from '../utils/selectionPopover';

interface ChatMessageProps {
    lang: Language;
    message: Message;
    copiedState: { id: string | null; type: 'text' | 'markdown' | null };
    onCopy: (text: string, messageId: string, type: 'text' | 'markdown') => void;
    onSendMessage: (prompt: string, optionsOrAnswers?: boolean | Record<string, any>) => void;
    relatedTopicsTitle: string;
    onDeleteMessage: (id: string) => void;
    activeToolKey: ToolKey;
    statusContent: LanguageContent['status'];
    isLastMessage: boolean;
    isLoading?: boolean;
    agentMode: AgentMode;
    onUpgradeToAgent: () => void;
    onRetry?: () => void;
    onResendMessage?: (message: Message) => void;
    onContinueResponse?: (message: Message) => void;
    compactHeight?: boolean;
    onFullScreenView?: (text: string) => void;
    onSlideShowView?: (text: string) => void;
    activeSubToolKey?: SubToolKey | null;
    onNavigate?: (newState: HistoryState, prompt?: string, carriedFiles?: File[], autoExecute?: boolean, options?: { startNewChat?: boolean }) => void;
    onViewAuditTrail?: (message: Message) => void;
    onViewEvidenceGraph?: (message: Message) => void;
    onRunCaseSimulator?: (context: string) => void;
    onAcademicExport?: (text: string) => void;
    onDownloadAgentPackage?: () => void;
    onProceduralDeficiencies?: (context: string) => void;
    onFollowUpClick?: (key: FollowUpActionKey, sourceText?: string) => void;
    loadingAction?: FollowUpActionKey | null;
    onSaveResearchCard?: (chunkText: string, messageId?: string) => void;
    selectedCountry?: string;
    knowledgeBaseFiles?: StoredFile[];
    nextStepWorkflow?: {
        hasNext: boolean;
        title: string;
        onGoToNextStep: () => void;
    };
}

const stripDuplicateTopicListFromFindTopicProse = (rawText: string, lang: Language): string => {
    if (!rawText) return rawText;
    let cleaned = rawText
        .replace(/<!--\s*RESEARCH_TOPICS_JSON[\s\S]*?-->/gi, '')
        .replace(/RESEARCH_TOPICS_JSON\s*\[[\s\S]*$/gi, '')
        .trim();

    if (parseResearchTopicsFromText(rawText).length < 2) {
        return cleaned;
    }

    const headingRe = /(#{2,4}\s*🏆?\s*معرفی و تصویب عنوان نهایی پژوهش[^\n]*\n)([\s\S]*?)(?=\n#{2,4}\s|$)/i;
    cleaned = cleaned.replace(headingRe, (_full, headingLine: string, sectionBody: string) => {
        const bodyLines = sectionBody.split('\n');
        const filteredLines = bodyLines.filter((line) => {
            const trimmed = line.trim();
            if (/^[۰-۹0-9]+[.)\-–—]\s*(?:\*\*|__)?(?:عنوان|موضوع|Title|Topic)/i.test(trimmed)) return false;
            if (/^[۰-۹0-9]+[.)\-–—]\s+.{15,}/.test(trimmed)) return false;
            return true;
        });
        const remainingProse = filteredLines.join('\n').trim();
        const boxCue = lang === 'fa'
            ? 'چهار عنوان پیشنهادی برای بررسی، **انتخاب نهایی و ورود به مرحله پروپوزال** یا **اصلاح موضوع و دریافت ۴ گزینه جدید** در باکس‌های تعاملی زیر آماده شده‌اند.'
            : 'Four candidate titles are presented in the interactive boxes below—choose any box to advance directly to Proposal Drafting or click Refine Topic to generate 4 new contrasting options.';
        return `${headingLine}${remainingProse ? `${remainingProse}\n\n` : ''}${boxCue}\n`;
    });

    return cleaned;
};

const SuggestedQuestion: React.FC<{ question: string, onSendMessage: (prompt: string, options?: boolean) => void }> = ({ question, onSendMessage }) => {
    return (
        <button className="reprompt-button" onClick={() => onSendMessage(question)}>
            <span>{question}</span>
        </button>
    );
};

export const ChatMessage: React.FC<ChatMessageProps> = ({ 
    lang, 
    message, 
    copiedState, 
    onCopy, 
    onSendMessage,
    relatedTopicsTitle,
    onDeleteMessage,
    activeToolKey,
    statusContent,
    isLastMessage,
    isLoading = false,
    agentMode,
    onUpgradeToAgent,
    onRetry,
    onResendMessage,
    onContinueResponse,
    compactHeight = false,
    onFullScreenView,
    onSlideShowView,
    activeSubToolKey,
    onNavigate,
    onViewAuditTrail,
    onViewEvidenceGraph,
    onRunCaseSimulator,
    onAcademicExport,
    onDownloadAgentPackage,
    onProceduralDeficiencies,
    onFollowUpClick,
    loadingAction,
    onSaveResearchCard,
    selectedCountry = 'Iran',
    knowledgeBaseFiles = [],
    nextStepWorkflow
}) => {
    const { id, role, text, files, suggestedQuestions, reasoningId } = message;
    const isUser = role === 'user';
    const [isGeneratingPPT, setIsGeneratingPPT] = useState(false);
    const bubbleRef = useRef<HTMLDivElement>(null);
    const [popover, setPopover] = useState<SelectionPopoverState | null>(null);
    const popoverStateRef = useRef<SelectionPopoverState | null>(null);
    popoverStateRef.current = popover;
    const [selectionCopied, setSelectionCopied] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);
    const isInteractingPopoverRef = useRef(false);
    const [copiedSlipIndex, setCopiedSlipIndex] = useState<number | null>(null);
    const [savedSlipIndices, setSavedSlipIndices] = useState<Record<number, boolean>>({});
    const [speechState, setSpeechState] = useState<SpeechPlaybackState>(speechPlayer.getState());
    const [manualCitationAudit, setManualCitationAudit] = useState<CitationAuditSummary | null>(null);
    const [isVerifyingCitations, setIsVerifyingCitations] = useState(false);
    const effectiveCitationAudit = manualCitationAudit || message.citationAudit;

    const handleVerifyCitationsClick = async () => {
        if (!text || isVerifyingCitations) return;
        setIsVerifyingCitations(true);
        try {
            const libSummary = knowledgeBaseFiles
                .filter(f => f.isActive !== false && f.textContent)
                .map(f => ({ name: f.name, textContent: f.textContent?.slice(0, 60000) }));
            const audit = await verifyCitationsOnServer(text, selectedCountry || 'Iran', libSummary);
            setManualCitationAudit(audit);
        } finally {
            setIsVerifyingCitations(false);
        }
    };

    useEffect(() => {
        const unsub = speechPlayer.subscribe(setSpeechState);
        return () => unsub();
    }, []);

    const handleToggleSpeech = () => {
        speechPlayer.toggle(text, lang);
    };

    const getRelatedSubTools = () => {
        if (activeToolKey === 'caseFileArchive') {
            const allSubTools = [
                {
                    key: 'archive_summarize' as SubToolKey,
                    titleFa: 'خلاصه‌سازی پرونده',
                    titleEn: 'Case Summarization',
                    icon: 'document',
                    prompt: lang === 'fa' 
                        ? 'لطفاً اسناد پرونده فعال را خلاصه‌سازی کنید و نکات کلیدی، طرفین دعوا و ادعاها را مشخص نمایید.' 
                        : 'Please summarize the active case documents, highlighting key facts, parties, and claims.'
                },
                {
                    key: 'archive_analyze' as SubToolKey,
                    titleFa: 'کالبدشکافی اسناد',
                    titleEn: 'Document Dissection',
                    icon: 'search',
                    prompt: lang === 'fa' 
                        ? 'لطفاً اسناد پرونده را کالبدشکافی کرده و استدلال‌های حقوقی، نقاط ضعف و قوت را نمایان سازید.' 
                        : 'Please analyze the case documents to map legal arguments, conflicts, and areas of concern.'
                },
                {
                    key: 'archive_strategicAnalysis' as SubToolKey,
                    titleFa: 'تحلیل راهبردی و دفاعی',
                    titleEn: 'Strategic & Defense Analysis',
                    icon: 'shield',
                    prompt: lang === 'fa' 
                        ? 'لطفاً پیشنهادات راهبردی حقوقی و سناریوهای دفاعی متناسب با محتویات پرونده ارائه دهید.' 
                        : 'Please generate strategic legal recommendations and defense roadmaps for the active case.'
                }
            ];
            return allSubTools.filter(st => st.key !== activeSubToolKey);
        }
        if (activeToolKey === 'researchArchive') {
            const allSubTools = [
                {
                    key: 'researchArchive_extract' as SubToolKey,
                    titleFa: 'فیش‌برداری و استخراج گنجینه علمی',
                    titleEn: 'Extract Study Notes & Quotes',
                    icon: 'document',
                    prompt: lang === 'fa'
                        ? 'لطفاً منابع علمی بارگذاری‌شده را به دقت مطالعه و فیش‌برداری کنید. مهم‌ترین تعاریف حقوقی، اصطلاحات کلیدی، نظریه‌های محوری و نقل‌قول‌های مستقیم را استخراج کرده و هر یک را همراه با آدرس دقیق منبع (شماره صفحه یا بخش) در قالب ۱۰ فیش پژوهشی مجزا و ساختاریافته ارائه دهید. بسیار مهم: هر فیش را دقیقاً با سه خط تیره (---) در یک خط مجزا از فیش بعدی جدا کنید.'
                        : 'Please carefully read and extract study notes from the uploaded scientific sources. Extract the 10 most important legal definitions, key terms, central theories, and direct quotes, presenting each in a distinct, structured study card with precise citations (page or section numbers). IMPORTANT: Separate each study card precisely with three dashes (---) on a new line.'
                },
                {
                    key: 'researchArchive_classify' as SubToolKey,
                    titleFa: 'کدگذاری و دسته‌بندی موضوعی',
                    titleEn: 'Scholarly Classification & Coding',
                    icon: 'search',
                    prompt: lang === 'fa'
                        ? 'لطفاً فیش‌های استخراج‌شده یا یادداشت‌های علمی ارائه شده توسط کاربر را بر اساس سرفصل‌ها، مفاهیم تحلیلی، گره‌های نظری و ساختار مقالات استاندارد به شکل علمی کدگذاری و دسته‌بندی منطقی نمایید.'
                        : 'Take the study notes or sources and organize them systematically into distinct thematic codes, research categories, and literature review chapters.'
                },
                {
                    key: 'researchArchive_synthesis' as SubToolKey,
                    titleFa: 'ترکیب نظریه‌ها و پیش‌نویس ادبیات',
                    titleEn: 'Synthesis & Literature Drafting',
                    icon: 'shield',
                    prompt: lang === 'fa'
                        ? 'لطفاً فیش‌های دسته‌بندی‌شده و نظریه‌های مختلف را به شیوه‌ای یکپارچه، تحلیل‌گرایانه و عمیق با یکدیگر تلفیق کرده و پیش‌نویس فاخر و دانشگاهی بخش ادبیات پژوهش یا نقد دکترین را به صورت منسجم و روان تدوین نمایید.'
                        : 'Synthesize the thematic cards and extracted quotes into a highly professional, academic literature review section of a research paper, maintaining rich logical transitions and analytical prose.'
                }
            ];
            return allSubTools.filter(st => st.key !== activeSubToolKey);
        }
        return [];
    };

    const relatedSubTools = getRelatedSubTools();

    const evaluateSelection = useCallback((preserveCopiedFlag = false) => {
        if (isUser || isInteractingPopoverRef.current) return;
        const next = extractSelectionPopoverState(bubbleRef.current, {
            headerClearance: 74,
            bottomClearance: 84,
        });
        const prev = popoverStateRef.current;
        if (!next) {
            if (prev) setPopover(null);
            return;
        }
        if (
            prev &&
            prev.text === next.text &&
            Math.abs(prev.x - next.x) <= 2 &&
            Math.abs(prev.y - next.y) <= 2 &&
            Boolean(prev.placeBelow) === Boolean(next.placeBelow)
        ) {
            return;
        }
        if (!preserveCopiedFlag && (!prev || prev.text !== next.text)) {
            setSelectionCopied(false);
        }
        setPopover(next);
    }, [isUser]);

    useEffect(() => {
        if (isUser) return;

        let selChangeTimer: number | null = null;
        let followUpTimer: number | null = null;
        let rafId: number | null = null;

        const handleMouseDownOutside = (event: MouseEvent) => {
            if (event.button === 2) return;
            if (popoverRef.current && popoverRef.current.contains(event.target as Node)) {
                return;
            }
            if (popoverStateRef.current) {
                setPopover(null);
            }
        };

        const handleRelease = (event: Event) => {
            if (event instanceof MouseEvent && event.button === 2) return;
            if (popoverRef.current && popoverRef.current.contains(event.target as Node)) return;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => evaluateSelection(false));
            if (followUpTimer) window.clearTimeout(followUpTimer);
            followUpTimer = window.setTimeout(() => evaluateSelection(false), 45);
        };

        const handleKeyUp = (event: KeyboardEvent) => {
            if (
                event.shiftKey ||
                event.key.startsWith('Arrow') ||
                event.key === 'Home' ||
                event.key === 'End' ||
                event.key === 'PageUp' ||
                event.key === 'PageDown'
            ) {
                if (followUpTimer) window.clearTimeout(followUpTimer);
                followUpTimer = window.setTimeout(() => evaluateSelection(false), 30);
            }
        };

        const handleSelectionChange = () => {
            if (isInteractingPopoverRef.current) return;
            if (selChangeTimer) window.clearTimeout(selChangeTimer);
            selChangeTimer = window.setTimeout(() => {
                evaluateSelection(true);
            }, 90);
        };

        const handleScrollOrResize = () => {
            if (!popoverStateRef.current) return;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => evaluateSelection(true));
        };

        document.addEventListener('mousedown', handleMouseDownOutside);
        document.addEventListener('pointerup', handleRelease, true);
        document.addEventListener('mouseup', handleRelease, true);
        document.addEventListener('touchend', handleRelease, true);
        document.addEventListener('keyup', handleKeyUp);
        document.addEventListener('selectionchange', handleSelectionChange);
        window.addEventListener('scroll', handleScrollOrResize, true);
        window.addEventListener('resize', handleScrollOrResize);

        return () => {
            if (selChangeTimer) window.clearTimeout(selChangeTimer);
            if (followUpTimer) window.clearTimeout(followUpTimer);
            if (rafId) cancelAnimationFrame(rafId);
            document.removeEventListener('mousedown', handleMouseDownOutside);
            document.removeEventListener('pointerup', handleRelease, true);
            document.removeEventListener('mouseup', handleRelease, true);
            document.removeEventListener('touchend', handleRelease, true);
            document.removeEventListener('keyup', handleKeyUp);
            document.removeEventListener('selectionchange', handleSelectionChange);
            window.removeEventListener('scroll', handleScrollOrResize, true);
            window.removeEventListener('resize', handleScrollOrResize);
        };
    }, [isUser, evaluateSelection]);

    useLayoutEffect(() => {
        if (!popover || !popoverRef.current || typeof window === 'undefined') return;
        const el = popoverRef.current;
        const rect = el.getBoundingClientRect();
        const pad = 10;
        if (rect.left < pad) {
            const delta = pad - rect.left;
            el.style.left = `${popover.x + delta}px`;
        } else if (rect.right > window.innerWidth - pad) {
            const delta = rect.right - (window.innerWidth - pad);
            el.style.left = `${popover.x - delta}px`;
        }
    }, [popover]);


    const handleSlideShowViewClick = async () => {
        if (!onSlideShowView) return;
        setIsGeneratingPPT(true);
        try {
            const prompt = lang === 'fa' 
                ? `تو یک متخصص طراحی پرزنتیشن (پاورپوینت) برای کنفرانس‌های علمی معتبر بین‌المللی هستی.
لطفاً متن زیر را به صورت عناوین اصلی و فرعی و مطالب دسته‌بندی شده مناسب برای یک ارائه حرفه‌ای تبدیل کن.
قوانین:
- برای عنوان هر اسلاید از '# [عنوان اسلاید]' استفاده کن.
- برای محتوای هر اسلاید فقط از بولت پوینت (خط تیره یا ستاره) استفاده کن.
- مطالب باید بسیار خلاصه، دسته‌بندی شده و جذاب باشند.
- در هر اسلاید نهایتاً ۴ تا ۵ بولت پوینت قرار بده تا در صفحه جا بشوند.
- به هیچ وجه توضیحات اضافه نده، فقط محتوای اسلایدها را تولید کن.

متن اصلی:
${text}` 
                : `You are a professional academic presentation designer for prestigious international scientific conferences.
Please convert the following text into highly structured main headings, subheadings, and categorized bullet points suitable for a professional presentation.
Rules:
- Use '# [Slide Title]' for each slide's title.
- Use only bullet points (- or *) for the slide content.
- Keep the content extremely concise, well-categorized, and punchy.
- Maximum 4 to 5 bullet points per slide so they fit perfectly without scrolling.
- Output ONLY the presentation slides content, no extra talk.

Original Text:
${text}`;

            let data: any = null;
            for (let attempt = 0; attempt < 2; attempt++) {
                const response = await fetch('/api/gemini', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...getGuestRequestHeaders({ includeGeminiKey: true })
                    },
                    body: JSON.stringify({
                        contents: [{ role: 'user', parts: [{ text: prompt }] }],
                        model: 'gemini-4-hydrogen'
                    })
                });
                const rawText = await response.text();
                if (rawText.trim().startsWith('<') || response.status === 503 || response.status === 502) {
                    if (attempt === 0) {
                        await new Promise(r => setTimeout(r, 700));
                        continue;
                    }
                    throw new Error(`Proxy transient error (HTTP ${response.status})`);
                }
                const parsed = (() => { try { return JSON.parse(rawText); } catch { return null; } })();
                if (!response.ok) {
                    handleApiErrorSignal(response.status, parsed);
                    throw new Error(parsed?.error?.message || 'Failed to generate slides');
                }
                data = parsed;
                break;
            }
            const parts = data?.candidates?.[0]?.content?.parts;
            const presentationText = Array.isArray(parts) ? parts.map((p: any) => p?.text || '').join('') : (parts?.[0]?.text || text);
            onSlideShowView(presentationText || text);
        } catch (error) {
            console.warn('Slide generation fallback to original text:', error);
            onSlideShowView(text); // fallback to original text
        } finally {
            setIsGeneratingPPT(false);
        }
    };

    // Selection is tracked via unified document-level listeners in useEffect above.

    const handlePopoverAction = async (action: 'expand' | 'simplify' | 'refine' | 'deep_answer' | 'copy') => {
        if (!popover) return;

        if (action === 'copy') {
            const ok = await copyTextToClipboard(popover.text);
            if (ok) {
                setSelectionCopied(true);
                setTimeout(() => {
                    setSelectionCopied(false);
                    setPopover(null);
                }, 900);
            } else {
                setPopover(null);
            }
            return;
        }

        const actionTextMap: Record<string, Record<Language, string>> = {
            expand: { fa: 'متن زیر را بسط بده و به صورت عمیق‌تر توضیح بده', en: 'Expand and provide a deeper explanation for the following text' },
            simplify: { fa: 'متن زیر را خلاصه و ساده‌سازی کن', en: 'Summarize and simplify the following text' },
            refine: { fa: 'متن زیر را با دقت علمی اصلاح یا بازنویسی کن', en: 'Refine or rephrase the following text with scientific precision' },
            deep_answer: { fa: 'تحلیل عمیق و تخصصی با بالاترین سطح هوشمند برای متن زیر ارائه بده', en: 'Provide a deep and specialized AI analysis for the following text using the highest intelligence level' }
        };

        const instruction = actionTextMap[action][lang];
        // Pass true as second argument to signal "expansion/deepening" which uses the highest model (MODEL_ULTRA)
        onSendMessage(`${instruction}:\n\n"${popover.text}"`, true);
        setPopover(null);
    };

    const handleDownloadWord = async () => {
        const paragraphs = processMarkdownForDocx(text, lang);
        const doc = new Document({
            sections: [{
                properties: {
                    page: {
                        margin: { top: 720, right: 720, bottom: 720, left: 720 },
                    },
                },
                children: paragraphs,
            }],
            creator: "KheradYar AI",
            title: `KheradYar AI Response - ${new Date().toISOString()}`,
             styles: {
                paragraphStyles: [{
                    id: "default-paragraph",
                    name: "Default Paragraph",
                    basedOn: "Normal",
                    next: "Normal",
                    run: {
                        size: 24, // 12pt
                        font: lang === 'fa' ? "Vazirmatn" : "Roboto",
                    },
                }],
            },
            numbering: {
                config: [
                    {
                        reference: "default-numbering",
                        levels: [
                            {
                                level: 0,
                                format: "decimal",
                                text: "%1.",
                                alignment: lang === 'fa' ? AlignmentType.RIGHT : AlignmentType.LEFT,
                            },
                        ],
                    },
                ],
            },
        });
        const blob = await Packer.toBlob(doc);
        FileSaver.saveAs(blob, `KheradYar-Response-${id}.docx`);
    };

    const handleDownloadPdf = () => {
        if (bubbleRef.current) {
            const element = bubbleRef.current.querySelector('.article-content');
            if (element) {
                const opt = {
                    margin: 1,
                    filename: `KheradYar-Response-${id}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2 },
                    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
                };
                html2pdf().from(element).set(opt).save();
            }
        }
    };
    
    const handleDownloadWordForChunk = async (chunkText: string, index: number) => {
        await downloadTextAsWordDocx(chunkText, `KheradYar-Note-${index + 1}.docx`, lang, `KheradYar AI Note ${index + 1}`);
    };

    const handleDownloadPdfForChunk = (elementId: string, index: number) => {
        const element = document.getElementById(elementId);
        if (element) {
            const opt = {
                margin: 1,
                filename: `KheradYar-Note-${index + 1}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
            };
            html2pdf().from(element).set(opt).save();
        }
    };

    const renderContent = () => {
        if (!text || typeof text !== 'string' || text.trim() === '') {
            if (!isUser && isLoading && isLastMessage) {
                if (message.processingProgress) {
                    return null;
                }
                return (
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-800/80 to-blue-500/10 border border-amber-500/30 text-amber-300 text-xs sm:text-sm flex items-center gap-3.5 animate-pulse shadow-lg my-2 select-none">
                        <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin flex-shrink-0"></div>
                        <div className="flex-1 min-w-0">
                            <span className="font-black text-slate-100 block text-xs sm:text-sm">
                                {lang === 'fa' ? 'در مرحله تدوین نهایی پاسخ مستدل...' : 'Drafting the final reasoned answer...'}
                            </span>
                            <span className="text-[11px] text-amber-300/90 mt-0.5 block">
                                {lang === 'fa' ? 'هر بخش از پاسخ به موازات آماده‌سازی، بلافاصله در این بخش نمایش داده می‌شود.' : 'Each section of the response will be displayed in real-time as it is prepared.'}
                            </span>
                        </div>
                    </div>
                );
            }
            return (
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-200 text-sm leading-relaxed flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 flex-shrink-0 text-amber-400">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                    <span>
                        {lang === 'fa' 
                            ? 'پاسخی از هوش مصنوعی دریافت نشد یا پاسخ خالی است. لطفاً جهت تلاش دوباره و دریافت پاسخ، روی دکمه «تولید مجدد» در بخش زیر کلیک کنید.' 
                            : 'No response was received from the AI or the response is empty. Please click the "Regenerate" button below to try again.'}
                    </span>
                </div>
            );
        }
        if (text.startsWith('IMAGE_BASE64::')) {
            const base64Image = text.substring('IMAGE_BASE64::'.length);
            return <img src={base64Image} alt="Generated content" className="rounded-lg max-w-full h-auto" />;
        }
        if (text.startsWith('VIDEO_URL::')) {
            const videoUrl = text.substring('VIDEO_URL::'.length);
            return (
                <video controls src={videoUrl} className="rounded-lg max-w-full h-auto">
                    Your browser does not support the video tag.
                </video>
            );
        }
        const isArchiveExtraction = activeSubToolKey === 'researchArchive_extract';
        if (isArchiveExtraction && message.role === Role.MODEL && /(?:^|\r?\n)\s*---\s*(?:\r?\n|$)/.test(text)) {
            const chunks = text
                .split(/\r?\n\s*(?:---|___)\s*\r?\n/)
                .map(c => c.replace(/^(?:\s*---\s*\r?\n)+|(?:\r?\n\s*---\s*)+$/g, '').trim())
                .filter(c => c.length > 0);
            if (chunks.length > 1) {
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full my-4">
                        {chunks.map((chunk, index) => {
                            const catMatch = chunk.match(/(?:🏷️|محور موضوعی و کلاسه پژوهشی|دسته\/کد پژوهشی|Thematic Category & Code)\s*[:：]\s*(.+)/i);
                            const statMatch = chunk.match(/(?:⚖️|پیوند با نصوص قانونی و آرای قضایی|Statutory & Precedential Links)\s*[:：]\s*(.+)/i);
                            return (
                            <div key={index} className="note-card border border-[var(--color-border)] hover:border-amber-500/40 rounded-2xl p-5 bg-[var(--color-bg-light)] relative group shadow-sm hover:shadow-lg transition-all flex flex-col">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--color-border)]/70 text-[11px] font-bold">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                            {lang === 'fa' ? `فیش علمی #${index + 1}` : `Scholarly Slip #${index + 1}`}
                                        </span>
                                        {catMatch?.[1] && (
                                            <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 truncate max-w-[210px]">
                                                🏷️ {catMatch[1].replace(/[*`]/g, '').trim()}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        {statMatch?.[1] && (
                                            <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 truncate max-w-[160px]" title={statMatch[1].trim()}>
                                                ⚖️ {lang === 'fa' ? 'مستند به نص' : 'Statutory'}
                                            </span>
                                        )}
                                        {savedSlipIndices[index] && (
                                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                                {lang === 'fa' ? '✓ ذخیره در بانک' : '✓ Saved'}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div id={`note-chunk-${message.id}-${index}`} className="article-content text-sm mb-4">
                                    <MarkdownWithBoxes
                                        text={chunk}
                                        lang={lang}
                                        activeToolKey={activeToolKey}
                                        messageId={message.id}
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--color-border)] mt-auto opacity-100 sm:opacity-90 group-hover:opacity-100 transition-opacity">
                                    {onSaveResearchCard && (
                                        <button
                                            onClick={() => {
                                                onSaveResearchCard(chunk, message.id);
                                                setSavedSlipIndices(prev => ({ ...prev, [index]: true }));
                                            }}
                                            className={`action-button !py-1.5 !px-2.5 !text-[11px] font-bold ${savedSlipIndices[index] ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'}`}
                                        >
                                            <CheckIcon className="w-3.5 h-3.5" />
                                            <span>{savedSlipIndices[index] ? (lang === 'fa' ? 'ذخیره شد' : 'Saved') : (lang === 'fa' ? 'ذخیره در بانک فیش' : 'Save Slip')}</span>
                                        </button>
                                    )}
                                    <button
                                        onClick={async () => {
                                            const ok = await copyTextToClipboard(chunk);
                                            if (ok) {
                                                setCopiedSlipIndex(index);
                                                setTimeout(() => setCopiedSlipIndex(prev => (prev === index ? null : prev)), 2000);
                                            }
                                        }}
                                        className="action-button !py-1.5 !px-2.5 !text-[11px] font-semibold bg-slate-500/10 hover:bg-slate-500/20 text-[var(--color-text-primary)] border-[var(--color-border)]"
                                    >
                                        {copiedSlipIndex === index ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                                        <span>{copiedSlipIndex === index ? (lang === 'fa' ? 'کپی شد' : 'Copied') : (lang === 'fa' ? 'کپی فیش' : 'Copy')}</span>
                                    </button>
                                    <button onClick={() => onSendMessage(lang === 'fa' ? `لطفاً این فیش را در تراز دکتری و با تحلیل عمیق‌تر بسط و توسعه دهید:\n\n${chunk}` : `Please expand and develop this study slip in doctoral depth:\n\n${chunk}`, true)} className="action-button !py-1.5 !px-2.5 !text-[11px] font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border-amber-500/30">
                                        <SparklesIcon className="w-3.5 h-3.5 text-amber-500"/>
                                        {lang === 'fa' ? 'بسط و توسعه' : 'Expand & Develop'}
                                    </button>
                                    <button onClick={() => handleDownloadWordForChunk(chunk, index)} className="action-button !py-1.5 !px-2.5 !text-[11px] font-semibold bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 border-blue-500/30">
                                        <FileWordIcon className="w-3.5 h-3.5 word-icon"/>
                                        Word
                                    </button>
                                    <button onClick={() => handleDownloadPdfForChunk(`note-chunk-${message.id}-${index}`, index)} className="action-button !py-1.5 !px-2.5 !text-[11px] font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-500 border-red-500/30">
                                        <FilePdfIcon className="w-3.5 h-3.5 pdf-icon"/>
                                        PDF
                                    </button>
                                </div>
                            </div>
                        );
                        })}
                    </div>
                );
            }
        }

        if (!text || text.trim() === '') {
            if (!isUser && isLoading && isLastMessage) {
                if (message.processingProgress) {
                    return null;
                }
                return (
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-800/80 to-blue-500/10 border border-amber-500/30 text-amber-300 text-xs sm:text-sm flex items-center gap-3.5 animate-pulse shadow-lg my-2 select-none">
                        <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin flex-shrink-0"></div>
                        <div className="flex-1 min-w-0">
                            <span className="font-black text-slate-100 block text-xs sm:text-sm">
                                {lang === 'fa' ? 'در مرحله تدوین نهایی پاسخ مستدل...' : 'Drafting the final reasoned answer...'}
                            </span>
                            <span className="text-[11px] text-amber-300/90 mt-0.5 block">
                                {lang === 'fa' ? 'هر بخش از پاسخ به موازات آماده‌سازی، بلافاصله در این بخش نمایش داده می‌شود.' : 'Each section of the response will be displayed in real-time as it is prepared.'}
                            </span>
                        </div>
                    </div>
                );
            }
            return <div className="text-sm text-[var(--color-text-tertiary)] italic">{lang === 'fa' ? 'در انتظار متن پاسخ...' : 'Awaiting response content...'}</div>;
        }

        const displayProse = (!isUser && activeSubToolKey === 'research_findTopic' && !(isLoading && isLastMessage))
            ? stripDuplicateTopicListFromFindTopicProse(text, lang)
            : text;

        return (
            <div className="article-content w-full leading-relaxed relative">
                <MarkdownWithBoxes
                    text={displayProse}
                    lang={lang}
                    activeToolKey={activeToolKey}
                    messageId={id}
                />
                {!isUser && isLoading && isLastMessage && (
                    <div className="inline-flex items-center gap-2 mt-3 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold animate-pulse select-none">
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                        <span>{lang === 'fa' ? 'در حال تدوین نهایی و استخراج بلادرنگ ادامه پاسخ...' : 'Drafting and streaming reasoned response in real-time...'}</span>
                        <span className="inline-block w-2 h-4 bg-amber-400 ms-0.5 rounded-xs animate-pulse"></span>
                    </div>
                )}
            </div>
        );
    };


    if (isUser) {
        const isLongPrompt = text.length > 200;
        return (
            <div className="flex items-start gap-2 my-1.5 flex-row-reverse w-full animate-fadeIn">
                <div className="chat-icon-container--user flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center shadow-xs">
                    <UserIcon className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex flex-col gap-1 items-end max-w-4xl w-full">
                    <div className="chat-bubble chat-bubble--user px-3.5 py-2 text-xs sm:text-sm rounded-xl">
                        {isLongPrompt ? (
                            <details className="cursor-pointer group">
                                <summary className="list-none flex items-center gap-2 font-medium">
                                    <span className="line-clamp-1">{text.substring(0, 100)}...</span>
                                    <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-mono flex-shrink-0 group-open:hidden">
                                        {lang === 'fa' ? 'نمایش متن کامل ارسالی ▾' : 'View full prompt ▾'}
                                    </span>
                                </summary>
                                <p className="mt-2 pt-2 border-t border-white/20 whitespace-pre-wrap leading-relaxed text-xs opacity-90">{text}</p>
                            </details>
                        ) : (
                            <p className="whitespace-pre-wrap leading-relaxed">{text}</p>
                        )}
                    </div>
                    {files && files.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 justify-end">
                            {files.map((file, index) => (
                                <div key={index} className="flex items-center gap-1.5 text-xs bg-blue-500/20 text-blue-200 border border-blue-400/30 rounded-full px-2.5 py-1">
                                    <PaperclipIcon className="w-3.5 h-3.5" />
                                    <span>{file.name}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="flex items-center gap-1.5 justify-end pt-0.5 select-none">
                        {onResendMessage && (
                            <button
                                type="button"
                                onClick={() => onResendMessage(message)}
                                disabled={isLoading}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--color-bg-light)] hover:bg-amber-500/15 text-[var(--color-text-secondary)] hover:text-amber-300 border border-[var(--color-border)] hover:border-amber-500/40 transition-all cursor-pointer disabled:opacity-40"
                                title={lang === 'fa' ? 'ارسال مجدد همین سؤال با فایل‌های پیوست' : 'Resend this question'}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                </svg>
                                <span>{lang === 'fa' ? 'ارسال مجدد سؤال' : 'Resend Question'}</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => onCopy(text, id, 'text')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-light)] transition-all cursor-pointer"
                            title={lang === 'fa' ? 'کپی متن سؤال' : 'Copy prompt'}
                        >
                            {copiedState.id === id ? <CheckIcon className="w-3 h-3 text-emerald-400" /> : <ClipboardIcon className="w-3 h-3" />}
                            <span>{copiedState.id === id ? (lang === 'fa' ? 'کپی شد' : 'Copied') : (lang === 'fa' ? 'کپی' : 'Copy')}</span>
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const isError = !isUser && (
        text.includes("ارسال پیام با خطا مواجه شد") || 
        text.includes("ارسال پیان با خطا مواجه شد") || 
        text.includes("Message delivery failed") ||
        text.includes("خطا در برقراری ارتباط با سرور") ||
        text.includes("خطا در ارتباط سرور با موتور هوش مصنوعی") ||
        text.includes("Network error communicating with server") ||
        text.includes("Error communicating with the AI engine") ||
        text.includes("HTML (Status 200) instead of JSON") ||
        text.includes("This model is currently experiencing high demand")
    );

    if (isError) {
        return (
            <div className="flex items-start gap-3 my-4 flex-row w-full animate-fadeIn">
                <div className="chat-icon-container flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-red-950/40 border border-red-500/40 overflow-hidden">
                    <KheradyarIcon className="w-7 h-7 rounded-full" />
                </div>
                <div className="flex flex-col gap-2 w-full max-w-none">
                    <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-red-200">
                        <div className="font-semibold text-sm mb-2 text-red-300">
                            {lang === 'fa' ? 'خطا در ارسال پیام' : 'Message Send Error'}
                        </div>
                        <div className="text-sm opacity-90 mb-4 leading-relaxed font-sans text-red-200/90">
                            {text}
                        </div>
                        {onRetry && (
                            <button 
                                onClick={onRetry} 
                                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-medium py-2 px-4 rounded-xl transition-all shadow-md hover:shadow-lg text-sm cursor-pointer"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.1} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                </svg>
                                <span className="font-semibold">{lang === 'fa' ? 'تلاش مجدد و ارسال دوباره با پیوست‌ها' : 'Retry and Resend with Attachments'}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }
    
    const isCopiedText = copiedState.id === id && copiedState.type === 'text';
    const isCopiedMarkdown = copiedState.id === id && copiedState.type === 'markdown';

    return (
        <>
            {!isUser && popover && ReactDOM.createPortal(
                <div
                    ref={popoverRef}
                    onMouseDown={(e) => {
                        isInteractingPopoverRef.current = true;
                        e.preventDefault();
                        window.setTimeout(() => { isInteractingPopoverRef.current = false; }, 160);
                    }}
                    onTouchStart={() => {
                        isInteractingPopoverRef.current = true;
                        window.setTimeout(() => { isInteractingPopoverRef.current = false; }, 220);
                    }}
                    className={`selection-popover visible ${popover.placeBelow ? 'below' : ''}`}
                    style={{ top: popover.y, left: popover.x }}
                >
                    <button
                        type="button"
                        onClick={() => handlePopoverAction('copy')}
                        className={`font-bold ${selectionCopied ? '!text-emerald-400' : '!text-[var(--color-primary-accent)]'}`}
                    >
                        <span>
                            {selectionCopied
                                ? (lang === 'fa' ? '✓ کپی شد' : '✓ Copied')
                                : (lang === 'fa' ? 'کپی متن انتخابی' : 'Copy Selection')}
                        </span>
                    </button>
                    <button type="button" onClick={() => handlePopoverAction('expand')}><span>{statusContent.expand}</span></button>
                    <button type="button" onClick={() => handlePopoverAction('simplify')}><span>{statusContent.simplify}</span></button>
                    <button type="button" onClick={() => handlePopoverAction('deep_answer')}><span>{statusContent.deepAnswer}</span></button>
                    <button type="button" onClick={() => handlePopoverAction('refine')}><span>{statusContent.refineThisText}</span></button>
                </div>,
                document.body
            )}
            <div data-message-role={role} data-message-id={id} className="flex items-start gap-2.5 sm:gap-3 my-2 flex-row w-full flex-1 animate-fadeIn">
                <div className="chat-icon-container flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1 overflow-hidden">
                    <KheradyarIcon className="w-8 h-8 rounded-full" />
                </div>
                <div className="flex flex-col gap-1 w-full flex-1 min-w-0 max-w-full">
                    <div ref={bubbleRef} className={`article-response w-full ${compactHeight ? '' : 'min-h-[65vh]'} flex flex-col justify-between`}>
                        <div className="w-full flex-1">
                            {!isUser && message.processingProgress && (
                                <ThinkingIndicator
                                    lang={lang}
                                    progress={message.processingProgress}
                                    hasStartedStreaming={text.trim().length > 0}
                                    isLoading={Boolean(isLoading && isLastMessage)}
                                    inline
                                />
                            )}
                            {renderContent()}
                            {activeSubToolKey === 'research_findTopic' && role === 'model' && text && !(isLoading && isLastMessage) && (
                                <ResearchTopicCards
                                    text={text}
                                    lang={lang}
                                    isLoading={Boolean(isLoading)}
                                    selectedCountry={selectedCountry}
                                    onSendMessage={onSendMessage}
                                    onNavigate={onNavigate}
                                />
                            )}
                        </div>

                        {relatedSubTools.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-[var(--color-border)] select-none">
                                <p className="font-semibold text-xs text-[var(--color-text-secondary)] mb-2 flex items-center gap-1.5">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5 text-[var(--color-ai-accent)]">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
                                    </svg>
                                    <span>{lang === 'fa' ? 'ابزارها و اقدامات مرتبط:' : 'Related Sub-Tools & Actions:'}</span>
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                                    {relatedSubTools.map((subTool) => {
                                        return (
                                            <button
                                                key={subTool.key}
                                                onClick={() => {
                                                    if (onNavigate) {
                                                        onNavigate({ toolKey: activeToolKey, subToolKey: subTool.key, action: null }, subTool.prompt);
                                                    }
                                                }}
                                                className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[var(--color-bg-light)] border border-[var(--color-border)] hover:border-[var(--color-ai-accent)]/40 hover:bg-[var(--color-ai-accent)]/5 text-right rtl:text-right ltr:text-left transition-all duration-200 group cursor-pointer"
                                                id={`related-subtool-${subTool.key}`}
                                            >
                                                <div className="p-1.5 rounded bg-[var(--color-bg)] text-[var(--color-text-tertiary)] group-hover:text-[var(--color-ai-accent)] transition-colors">
                                                    {subTool.icon === 'document' && (
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                                                        </svg>
                                                    )}
                                                    {subTool.icon === 'search' && (
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6" />
                                                        </svg>
                                                    )}
                                                    {subTool.icon === 'shield' && (
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
                                                        </svg>
                                                    )}
                                                </div>
                                                <span className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-ai-accent)] transition-colors">
                                                    {lang === 'fa' ? subTool.titleFa : subTool.titleEn}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Integrated Next Phase Workflow Button (at bottom of response) */}
                        {nextStepWorkflow && nextStepWorkflow.hasNext && (
                            <div className="mt-6 mb-3 w-full animate-fadeIn select-none">
                                <button 
                                    onClick={nextStepWorkflow.onGoToNextStep} 
                                    className="w-full relative overflow-hidden rounded-2xl p-4 sm:p-4.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:via-indigo-500 hover:to-blue-600 text-white shadow-xl shadow-blue-500/20 border border-blue-400/40 hover:border-white/60 transition-all duration-300 group cursor-pointer active:scale-[0.99] flex items-center justify-between gap-4"
                                    title={lang === 'fa' ? 'انتقال محتوا و رفتن به گام بعدی تولید علمی با یک کلیک' : 'Carry forward content to next phase'}
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="p-2.5 rounded-xl bg-white/15 text-white backdrop-blur group-hover:scale-110 transition-transform shadow-inner flex-shrink-0">
                                            <SparklesIcon className="w-5 h-5 text-amber-300 animate-pulse" />
                                        </div>
                                        <div className="text-right rtl:text-right ltr:text-left min-w-0">
                                            <span className="text-[11px] font-black uppercase tracking-wider text-blue-100/90 block">
                                                {lang === 'fa' ? 'گام بعدی در فرآیند تولید علمی پژوهشی' : 'Next Phase in Scholarly Publication Pipeline'}
                                            </span>
                                            <h4 className="text-sm sm:text-base font-black text-white mt-0.5 truncate flex items-center gap-2">
                                                <span>{lang === 'fa' ? 'انتقال محتوا به: ' : 'Carry forward to: '}</span>
                                                <span className="text-amber-200 underline decoration-amber-300/40 underline-offset-4">{nextStepWorkflow.title}</span>
                                            </h4>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/20 text-white font-bold text-xs sm:text-sm backdrop-blur group-hover:bg-white group-hover:text-blue-700 transition-all shadow-md flex-shrink-0">
                                        <span>{lang === 'fa' ? 'ورود به مرحله بعد' : 'Proceed to Next Step'}</span>
                                        {lang === 'fa' ? <ArrowLeftIcon className="w-4 h-4 rtl:rotate-0" /> : <ArrowRightIcon className="w-4 h-4" />}
                                    </div>
                                </button>
                            </div>
                        )}

                        {/* باکس «ادامه‌های تحلیلی پیشنهادی» پس از تولید هر پاسخ مدل، با ارجاع مستقیم به متن همان پاسخ */}
                        {!isUser && text && !(isLoading && isLastMessage) && (
                            <FollowUpActions 
                                onActionClick={(key) => {
                                    if (onFollowUpClick) {
                                        onFollowUpClick(key, text);
                                        return;
                                    }
                                    if (key === 'practicalDissection') {
                                        onSendMessage(
                                            lang === 'fa'
                                                ? `لطفاً دقیقاً بر مبنای تحلیل حقوقی زیر، «بخش کاربردی: کالبدشکافیِ قضاییِ دعوای فرضی» را با تمام اجزای شش‌گانه (فرض مسئله، مرحله بدوی، مرحله تجدیدنظر، نقد آرا، ترمینولوژی قضایی و توصیه‌های محاکم و وکلا) به صورت کامل، مبسوط و مستدل تدوین نمایید:\n\n${text}`
                                                : `Please formulate "Phase 2: Forensic Judicial Dissection of Hypothetical Lawsuit" covering all 6 components directly anchored on the following response:\n\n${text}`
                                        );
                                    } else if (key === 'proceduralDeficiencies') {
                                        if (onProceduralDeficiencies) {
                                            onProceduralDeficiencies(text);
                                        }
                                    }
                                }}
                                activeToolKey={activeToolKey}
                                content={statusContent}
                                lang={lang}
                                loadingAction={loadingAction}
                                className="mt-4 mb-2"
                            />
                        )}

                        {/* منابع زنده احرازشده از جستجوی گوگل و نشانی‌های رسمی */}
                        {!isUser && text && !(isLoading && isLastMessage) && ((message.groundingSources && message.groundingSources.length > 0) || (message.webSearchQueries && message.webSearchQueries.length > 0)) && (
                            <GroundingSourcesPanel
                                sources={message.groundingSources || []}
                                queries={message.webSearchQueries || []}
                                lang={lang}
                            />
                        )}

                        {/* نوار ممیزی استنادی ضدتوهم (مسیر ۲) */}
                        {!isUser && text && !(isLoading && isLastMessage) && effectiveCitationAudit && (
                            <CitationAuditPanel audit={effectiveCitationAudit} lang={lang} />
                        )}

                        {/* نوار اقدام هنگام خالی ماندن پاسخ پس از اتمام تولید */}
                        {!isUser && (!text || text.trim() === '') && !(isLoading && isLastMessage) && (
                            <div className="mt-4 pt-3 border-t border-[var(--color-border)] flex items-center justify-end gap-2 select-none">
                                {onRetry && (
                                    <button
                                        type="button"
                                        onClick={onRetry}
                                        id={`regenerate-empty-btn-${id}`}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md transition-all cursor-pointer"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                        </svg>
                                        <span>{lang === 'fa' ? 'تولید مجدد' : 'Regenerate'}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => onDeleteMessage(id)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-[var(--color-text-secondary)] hover:text-white hover:bg-[var(--color-danger)] border border-[var(--color-border)] transition-all cursor-pointer"
                                    title={lang === 'fa' ? 'حذف این پیام' : 'Delete message'}
                                >
                                    <TrashIcon className="w-3.5 h-3.5" />
                                    <span>{lang === 'fa' ? 'حذف' : 'Delete'}</span>
                                </button>
                            </div>
                        )}

                        {/* نوار یکپارچه و دسته‌بندی‌شده کلیدهای پایان پاسخ */}
                        {!isUser && text && !(isLoading && isLastMessage) && (
                            <div className="mt-5 pt-4 border-t border-[var(--color-border)] select-none space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {/* دسته ۱: کپی (متن و مارک‌داون در یک کنترل یکپارچه) */}
                                        <div
                                            className="inline-flex items-center rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] p-0.5 shadow-xs"
                                            role="group"
                                            aria-label={lang === 'fa' ? 'گزینه‌های کپی' : 'Copy options'}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => onCopy(text, id, 'text')}
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                                    isCopiedText
                                                        ? 'bg-emerald-500/20 text-emerald-400'
                                                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-light)]'
                                                }`}
                                                title={statusContent.copyTextAction}
                                            >
                                                {isCopiedText ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                                                <span>{isCopiedText ? statusContent.copiedTextAction : statusContent.copyTextAction}</span>
                                            </button>
                                            <span className="w-px h-4 bg-[var(--color-border)] mx-0.5" aria-hidden="true" />
                                            <button
                                                type="button"
                                                onClick={() => onCopy(text, id, 'markdown')}
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                                    isCopiedMarkdown
                                                        ? 'bg-emerald-500/20 text-emerald-400'
                                                        : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-light)]'
                                                }`}
                                                title={statusContent.copyMarkdownAction}
                                            >
                                                {isCopiedMarkdown ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <CodeBracketIcon className="w-3.5 h-3.5" />}
                                                <span>{isCopiedMarkdown ? statusContent.copiedMarkdownAction : 'Markdown'}</span>
                                            </button>
                                        </div>

                                        {/* دسته ۲: خروجی، دانلود و ارائه (Word | PDF | PowerPoint | خروجی علمی) */}
                                        <div
                                            className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] p-0.5 shadow-xs"
                                            role="group"
                                            aria-label={lang === 'fa' ? 'خروجی و دریافت' : 'Export & Presentation'}
                                        >
                                            <button
                                                type="button"
                                                onClick={handleDownloadWord}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-blue-400 hover:bg-blue-500/15 transition-all cursor-pointer"
                                                title={statusContent.download.word}
                                            >
                                                <FileWordIcon className="w-3.5 h-3.5 word-icon" />
                                                <span>{statusContent.download.word}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleDownloadPdf}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-rose-400 hover:bg-rose-500/15 transition-all cursor-pointer"
                                                title={statusContent.download.pdf}
                                            >
                                                <FilePdfIcon className="w-3.5 h-3.5 pdf-icon" />
                                                <span>{statusContent.download.pdf}</span>
                                            </button>
                                            {onSlideShowView && (
                                                <button
                                                    type="button"
                                                    onClick={handleSlideShowViewClick}
                                                    disabled={isGeneratingPPT}
                                                    id={`slideshow-btn-${id}`}
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-amber-400 hover:bg-amber-500/15 transition-all cursor-pointer ${isGeneratingPPT ? 'opacity-70 cursor-wait' : ''}`}
                                                    title={lang === 'fa' ? 'تبدیل به پاورپوینت حرفه‌ای' : 'Convert to PowerPoint'}
                                                >
                                                    {isGeneratingPPT ? (
                                                        <svg className="animate-spin w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                    ) : (
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
                                                        </svg>
                                                    )}
                                                    <span>{isGeneratingPPT ? (lang === 'fa' ? 'در حال طراحی...' : 'Generating...') : (lang === 'fa' ? 'پاورپوینت' : 'PowerPoint')}</span>
                                                </button>
                                            )}
                                            {onAcademicExport && (
                                                <button
                                                    type="button"
                                                    onClick={() => onAcademicExport(text)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-emerald-400 hover:bg-emerald-500/15 transition-all cursor-pointer"
                                                    title={lang === 'fa' ? 'تبدیل به مقاله، فصل کتاب، لایحه یا درسنامه' : 'Convert to academic paper or brief'}
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-5.25 6.557c0 1.066.61 2.032 1.564 2.477.868.406 1.83.626 2.836.657" />
                                                    </svg>
                                                    <span>{lang === 'fa' ? 'خروجی علمی' : 'Academic Export'}</span>
                                                </button>
                                            )}
                                        </div>

                                        {/* دسته ۳: مطالعه و شنیدار (شنیدن صوتی | تمام‌صفحه) */}
                                        <div
                                            className="inline-flex items-center gap-1 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] p-0.5 shadow-xs"
                                            role="group"
                                            aria-label={lang === 'fa' ? 'مطالعه و شنیدار' : 'Read & Listen'}
                                        >
                                            <button
                                                type="button"
                                                onClick={handleToggleSpeech}
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                                    speechState.isPlaying && speechState.currentText === text
                                                        ? 'bg-amber-500/20 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                                                        : 'text-[var(--color-text-secondary)] hover:text-amber-300 hover:bg-amber-500/10'
                                                }`}
                                                title={lang === 'fa' ? 'قرائت صوتی پاسخ' : 'Listen to response'}
                                            >
                                                {speechState.isPlaying && speechState.currentText === text ? (
                                                    <>
                                                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping inline-block" />
                                                        <StopIcon className="w-3.5 h-3.5 text-amber-400" />
                                                        <span>{lang === 'fa' ? `توقف (${Math.round(speechState.progress)}%)` : `Stop (${Math.round(speechState.progress)}%)`}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <SpeakerWaveIcon className="w-3.5 h-3.5 text-amber-400" />
                                                        <span>{lang === 'fa' ? 'شنیدن صوتی' : 'Listen'}</span>
                                                    </>
                                                )}
                                            </button>
                                            {onFullScreenView && (
                                                <>
                                                    <span className="w-px h-4 bg-[var(--color-border)] mx-0.5" aria-hidden="true" />
                                                    <button
                                                        type="button"
                                                        onClick={() => onFullScreenView(text)}
                                                        id={`fullscreen-btn-${id}`}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-[var(--color-text-secondary)] hover:text-sky-400 hover:bg-sky-500/10 transition-all cursor-pointer"
                                                        title={lang === 'fa' ? 'مطالعه تمام‌صفحه' : 'Full-Screen'}
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M20.25 3.75v4.5m0-4.5h-4.5m4.5 0L15 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 20.25v-4.5m0 4.5h-4.5m4.5 0L15 15" />
                                                        </svg>
                                                        <span>{lang === 'fa' ? 'تمام‌صفحه' : 'Full-Screen'}</span>
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* دسته ۴: مدیریت پاسخ (تکمیل پاسخ | تولید مجدد | حذف) */}
                                    <div className="inline-flex items-center gap-1 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] p-0.5 shadow-xs ms-auto">
                                        {onContinueResponse && (
                                            <button
                                                type="button"
                                                onClick={() => onContinueResponse(message)}
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-emerald-400 hover:bg-emerald-500/15 transition-all cursor-pointer"
                                                title={lang === 'fa' ? 'درخواست ادامه و تکمیل همین پاسخ از محل توقف بدون تکرار' : 'Continue and complete this response seamlessly'}
                                            >
                                                <SparklesIcon className="w-3.5 h-3.5" />
                                                <span>{lang === 'fa' ? 'تکمیل پاسخ' : 'Complete Response'}</span>
                                            </button>
                                        )}
                                        {onContinueResponse && onRetry && <span className="w-px h-4 bg-[var(--color-border)] mx-0.5" aria-hidden="true" />}
                                        {onRetry && (
                                            <button
                                                type="button"
                                                onClick={onRetry}
                                                id={`regenerate-btn-${id}`}
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-primary-accent)] hover:bg-[var(--color-bg-light)] transition-all cursor-pointer"
                                                title={lang === 'fa' ? 'تولید مجدد پاسخ' : 'Regenerate Response'}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                                </svg>
                                                <span>{lang === 'fa' ? 'تولید مجدد' : 'Regenerate'}</span>
                                            </button>
                                        )}
                                        {(onRetry || onContinueResponse) && <span className="w-px h-4 bg-[var(--color-border)] mx-0.5" aria-hidden="true" />}
                                        <button
                                            type="button"
                                            onClick={() => onDeleteMessage(id)}
                                            className="inline-flex items-center justify-center p-1.5 rounded-full text-[var(--color-text-tertiary)] hover:text-white hover:bg-[var(--color-danger)] transition-all cursor-pointer"
                                            title={lang === 'fa' ? 'حذف این پاسخ' : 'Delete message'}
                                        >
                                            <TrashIcon className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                {/* دسته ۵: ابزارهای تخصصی ممیزی و شبیه‌سازی (بدون تکرار) */}
                                <div className="pt-2.5 border-t border-dashed border-[var(--color-border)]/70 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-[11px] font-bold text-[var(--color-text-tertiary)] flex items-center gap-1 me-1">
                                            <SparklesIcon className="w-3.5 h-3.5 text-amber-400" />
                                            <span>{lang === 'fa' ? 'ابزارهای تخصصی ممیزی و شبیه‌سازی:' : 'Forensic Audit & Simulation:'}</span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleVerifyCitationsClick}
                                            disabled={isVerifyingCitations}
                                            className="action-button !py-1 !px-2.5 !text-[11px] font-bold bg-emerald-500/12 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35 disabled:opacity-60"
                                            title={lang === 'fa' ? 'تطبیق خودکار مواد قانونی و آرای وحدت رویه با بانک منقح' : 'Verify statutory & unified ruling citations against curated corpus'}
                                        >
                                            <DatabaseIcon className="w-3.5 h-3.5 text-emerald-400" />
                                            <span>
                                                {isVerifyingCitations
                                                    ? (lang === 'fa' ? 'در حال ممیزی...' : 'Verifying...')
                                                    : (lang === 'fa' ? 'راستی‌آزمایی استنادات' : 'Verify Citations')}
                                            </span>
                                        </button>
                                        {onProceduralDeficiencies && (
                                            <button
                                                type="button"
                                                onClick={() => onProceduralDeficiencies(text)}
                                                className="action-button !py-1 !px-2.5 !text-[11px] font-bold bg-amber-500/12 hover:bg-amber-500/25 text-amber-300 border-amber-500/35"
                                                title={lang === 'fa' ? 'استخراج سلسله‌مراتبی ایرادات شکلی دادخواست یا لوایح' : 'Extract hierarchical procedural deficiencies checklist'}
                                            >
                                                <ClipboardDocumentCheckIcon className="w-3.5 h-3.5 text-amber-400" />
                                                <span>{lang === 'fa' ? 'چک‌لیست ایرادات شکلی' : 'Procedural Checklist'}</span>
                                            </button>
                                        )}
                                        {onRunCaseSimulator && (
                                            <button
                                                type="button"
                                                onClick={() => onRunCaseSimulator(text)}
                                                className="action-button !py-1 !px-2.5 !text-[11px] font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30"
                                                title={lang === 'fa' ? 'شبیه‌سازی ۹ مرحله‌ای فرض مسئله، لوایح و آراء محاکم' : 'Run 9-stage case law simulation'}
                                            >
                                                <ScaleIcon className="w-3.5 h-3.5 text-amber-400" />
                                                <span>{lang === 'fa' ? 'شبیه‌ساز پرونده' : 'Case Simulator'}</span>
                                            </button>
                                        )}
                                        {onViewAuditTrail && (
                                            <button
                                                type="button"
                                                onClick={() => onViewAuditTrail(message)}
                                                className="action-button !py-1 !px-2.5 !text-[11px] font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border-blue-500/30"
                                                title={lang === 'fa' ? 'مشاهده گزارش ممیزی و مراحل ۵‌گانه استدلال' : 'View multi-step audit log'}
                                            >
                                                <ShieldCheckIcon className="w-3.5 h-3.5 text-blue-400" />
                                                <span>{lang === 'fa' ? 'مسیر ممیزی' : 'Audit Trail'}</span>
                                            </button>
                                        )}
                                        {onViewEvidenceGraph && (
                                            <button
                                                type="button"
                                                onClick={() => onViewEvidenceGraph(message)}
                                                className="action-button !py-1 !px-2.5 !text-[11px] font-bold bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border-purple-500/30"
                                                title={lang === 'fa' ? 'مشاهده گراف ارتباط ادعا، قانون، رویه و دکترین' : 'View relational evidence graph'}
                                            >
                                                <SparklesIcon className="w-3.5 h-3.5 text-purple-400" />
                                                <span>{lang === 'fa' ? 'گراف شواهد' : 'Evidence Graph'}</span>
                                            </button>
                                        )}
                                    </div>
                                        <div className="flex items-center gap-2 ms-auto">
                                            {message.auditTrail && (
                                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/30">
                                                    ✓ BVP Audited
                                                </span>
                                            )}
                                            {isLastMessage && onDownloadAgentPackage && (
                                                <button
                                                    type="button"
                                                    onClick={() => onDownloadAgentPackage()}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--color-bg)] hover:bg-amber-500/15 text-[var(--color-text-secondary)] hover:text-amber-300 border border-[var(--color-border)] hover:border-amber-500/35 transition-all cursor-pointer"
                                                    title={lang === 'fa' ? 'دانلود اسکلت اجرایی Research Agent v2 (پایتون/نود/پوشه‌ها)' : 'Download Standalone Agent v2 Package'}
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5 text-amber-400">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                                    </svg>
                                                    <span>{lang === 'fa' ? 'اسکلت Agent v2' : 'Agent v2'}</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                        )}

                        <div className="mt-3 pt-3 border-t border-dashed border-[var(--color-border)] flex items-center justify-center gap-2 text-xs text-[var(--color-text-tertiary)]">
                            <ShieldCheckIcon className="w-4 h-4 text-[var(--color-green-accent)]"/>
                            <span>{statusContent.directivesFollowed}</span>
                            {reasoningId && <span className="font-mono text-[10px] opacity-70">ID: {reasoningId.substring(0, 8)}</span>}
                        </div>
                    </div>

                    {isLastMessage && agentMode === 'non-autonomous' && activeToolKey !== 'automationAgents' && (
                        <div className="flex justify-end mt-2">
                            <button onClick={onUpgradeToAgent} className="stop-generating-button !gap-3 !px-4">
                                <SparklesIcon className="w-5 h-5 text-[var(--color-ai-accent)]"/>
                                <span className="font-semibold">{statusContent.upgradeToAgent}</span>
                                <BrainwaveIcon className="w-5 h-5"/>
                            </button>
                        </div>
                    )}
                    
                    {suggestedQuestions && suggestedQuestions.length > 0 && (
                        <div className="flex flex-col gap-3 mt-2">
                            <p className="font-semibold text-sm text-[var(--color-text-secondary)]">{relatedTopicsTitle}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {suggestedQuestions.map((q, i) => (
                                    <SuggestedQuestion key={i} question={q} onSendMessage={onSendMessage} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

const GroundingSourcesPanel: React.FC<{
    sources: { title: string; uri: string }[];
    queries: string[];
    lang: Language;
}> = ({ sources, queries, lang }) => {
    const isFa = lang === 'fa';
    const [expanded, setExpanded] = useState(sources.length <= 4);

    if (sources.length === 0 && queries.length === 0) return null;

    const extractHost = (uri: string): string => {
        try {
            return new URL(uri).hostname.replace(/^www\./, '');
        } catch {
            return uri;
        }
    };

    return (
        <div className="mt-4 rounded-xl border border-sky-500/25 bg-sky-500/5 overflow-hidden select-none">
            <button
                type="button"
                onClick={() => setExpanded(prev => !prev)}
                className="w-full px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-sky-500/10 transition-colors cursor-pointer"
                aria-expanded={expanded}
            >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <GlobeIcon className="w-4 h-4 text-sky-400 flex-shrink-0" />
                    <span className="font-black text-[var(--color-text-primary)]">
                        {isFa ? 'منابع برخط و پایگاه‌های احرازشده (Google Search Grounding):' : 'Live Grounded Legal Sources:'}
                    </span>
                    <span className="text-[11px] font-bold text-sky-400">
                        {sources.length > 0
                            ? (isFa ? `${sources.length} منبع معتبر بازیابی‌شده` : `${sources.length} authoritative source${sources.length === 1 ? '' : 's'}`)
                            : (isFa ? `${queries.length} جستجوی تخصصی انجام‌شده` : `${queries.length} grounded search${queries.length === 1 ? '' : 'es'}`)}
                    </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-[var(--color-text-tertiary)]">
                    <span>{expanded ? (isFa ? 'بستن منابع' : 'Hide sources') : (isFa ? 'مشاهده پیوندها' : 'Show links')}</span>
                    <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
                </div>
            </button>

            {expanded && (
                <div className="px-3.5 pb-3 pt-2 border-t border-sky-500/20 space-y-2.5 max-h-72 overflow-y-auto custom-scrollbar">
                    {sources.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {sources.map((src, idx) => (
                                <a
                                    key={`${src.uri}-${idx}`}
                                    href={src.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group flex items-start justify-between gap-2 p-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/80 hover:border-sky-400/50 hover:bg-sky-500/5 transition-all text-xs"
                                >
                                    <div className="min-w-0 space-y-0.5">
                                        <div className="font-bold text-[var(--color-text-primary)] group-hover:text-sky-400 transition-colors line-clamp-1">
                                            {src.title || extractHost(src.uri)}
                                        </div>
                                        <div className="text-[11px] text-[var(--color-text-tertiary)] truncate" dir="ltr">
                                            {extractHost(src.uri)}
                                        </div>
                                    </div>
                                    <span className="text-[11px] font-bold text-sky-400/80 group-hover:text-sky-400 flex-shrink-0">↗</span>
                                </a>
                            ))}
                        </div>
                    )}
                    {queries.length > 0 && (
                        <div className="pt-1 border-t border-[var(--color-border)]/60 text-[11px] text-[var(--color-text-secondary)]">
                            <span className="font-bold text-[var(--color-text-primary)]">
                                {isFa ? 'عبارات جستجوی برخط: ' : 'Executed Web Queries: '}
                            </span>
                            <span className="leading-relaxed">
                                {queries.join(isFa ? ' • ' : ' • ')}
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const CitationAuditPanel: React.FC<{ audit: NonNullable<Message['citationAudit']>; lang: Language }> = ({ audit, lang }) => {
    const isFa = lang === 'fa';
    const [expanded, setExpanded] = useState(audit.warningCount > 0 || audit.totalCitationsDetected === 0);

    return (
        <div className="mt-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-light)]/55 overflow-hidden select-none">
            <button
                type="button"
                onClick={() => setExpanded(prev => !prev)}
                className="w-full px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-[var(--color-bg-light)] transition-colors cursor-pointer"
                aria-expanded={expanded}
            >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <DatabaseIcon className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span className="font-black text-[var(--color-text-primary)]">
                        {isFa ? 'گزارش راستی‌آزمایی استنادات (ضدتوهم):' : 'Anti-Hallucination Citation Audit:'}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        {audit.totalCitationsDetected === 0 ? (
                            <span className="text-[var(--color-text-secondary)]">
                                {isFa ? 'استناد شماره‌دار صریحی شناسایی نشد' : 'No numbered citations detected'}
                            </span>
                        ) : (
                            <>
                                {audit.verifiedCount > 0 && (
                                    <span className="text-emerald-400">
                                        ✓ {audit.verifiedCount} {isFa ? 'نافذ و تأییدشده' : 'Verified In-Force'}
                                    </span>
                                )}
                                {audit.warningCount > 0 && (
                                    <span className="text-rose-400">
                                        ⚠ {audit.warningCount} {isFa ? 'هشدار نسخ/اصلاح' : 'Repealed/Amended Warning'}
                                    </span>
                                )}
                                {audit.unverifiedExternalCount > 0 && (
                                    <span className="text-amber-300">
                                        {audit.unverifiedExternalCount} {isFa ? 'نیازمند تطبیق با روزنامه رسمی' : 'Check Official Gazette'}
                                    </span>
                                )}
                            </>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-[var(--color-text-tertiary)]">
                    <span>{expanded ? (isFa ? 'بستن جزئیات' : 'Hide details') : (isFa ? 'مشاهده جزئیات استنادات' : 'Inspect citations')}</span>
                    <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
                </div>
            </button>

            {expanded && (
                <div className="px-3.5 pb-3 pt-2 border-t border-[var(--color-border)]/70 space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
                    {audit.items.length === 0 ? (
                        <p className="text-[11px] text-[var(--color-text-secondary)] py-1">
                            {isFa
                                ? 'در متن این پاسخ، شماره ماده قانونی یا شماره رأی وحدت رویه صریح برای تطبیق خودکار یافت نشد.'
                                : 'No explicit numbered statutory article or unified ruling citation was detected in this response.'}
                        </p>
                    ) : (
                        audit.items.map((item, idx) => (
                            <div
                                key={`${item.rawCitation}-${idx}`}
                                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                                    item.verdict === 'verified_in_force'
                                        ? 'bg-emerald-500/5 border-emerald-500/25'
                                        : item.verdict === 'warning_amended_or_repealed'
                                        ? 'bg-rose-500/8 border-rose-500/35'
                                        : 'bg-amber-500/5 border-amber-500/25'
                                }`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-black text-[var(--color-text-primary)]">{item.rawCitation}</span>
                                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                                        item.verdict === 'verified_in_force'
                                            ? 'text-emerald-400'
                                            : item.verdict === 'warning_amended_or_repealed'
                                            ? 'text-rose-400'
                                            : 'text-amber-300'
                                    }`}>
                                        {item.verdict === 'verified_in_force' ? (
                                            <>
                                                <ShieldCheckIcon className="w-3.5 h-3.5" />
                                                <span>{isFa ? 'تأییدشده (نافذ)' : 'Verified In-Force'}</span>
                                            </>
                                        ) : item.verdict === 'warning_amended_or_repealed' ? (
                                            <>
                                                <ShieldExclamationIcon className="w-3.5 h-3.5" />
                                                <span>{isFa ? 'هشدار منسوخ / اصلاح‌شده' : 'Repealed / Amended'}</span>
                                            </>
                                        ) : (
                                            <span>{isFa ? 'خارج از بانک منقح محلی' : 'Unindexed · Check Gazette'}</span>
                                        )}
                                    </span>
                                </div>
                                <p className="text-[11px] text-[var(--color-text-secondary)]">
                                    {isFa ? item.noteFa : item.noteEn}
                                </p>
                                {item.personalLibraryMatches && item.personalLibraryMatches.length > 0 && (
                                    <div className="text-[11px] font-bold text-sky-400">
                                        {isFa ? 'منبع منطبق در کتابخانه شخصی: ' : 'Personal Library match: '}
                                        {item.personalLibraryMatches.join('، ')}
                                    </div>
                                )}
                                {item.matchedEntry?.exactText && (
                                    <blockquote data-allow-copy="true" className="text-[11px] text-[var(--color-text-primary)]/90 bg-[var(--color-bg)]/75 border border-[var(--color-border)] px-3 py-2 rounded-lg select-text leading-relaxed">
                                        {item.matchedEntry.exactText}
                                    </blockquote>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};
