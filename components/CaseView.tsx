import React, { useState, useRef, useMemo } from 'react';
import {
    Case,
    SubToolKey,
    Message,
    Language,
    LanguageContent,
    ToolKey,
    CaseAction,
    SubToolContent,
    ResearchCard,
    AgentMode,
    Role,
} from '../types';
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowsPointingOutIcon,
    DocumentTextIcon,
    PaperclipIcon,
    TrashIcon,
    XIcon,
    ChevronDownIcon,
    SparklesIcon,
    CheckIcon,
    ClipboardIcon,
    FileWordIcon,
    BookmarkIcon,
    FeatherIcon,
} from './Icons';
import { subToolIconMap } from '../constants';
import { ChatMessage } from './ChatMessage';
import ThinkingIndicator from './ThinkingIndicator';
import { FollowUpActionKey } from './ChatFollowUps';
import { generateUUID } from '../utils/uuid';
import FileSaver from 'file-saver';
import { Packer, Document, AlignmentType } from 'docx';
import { processMarkdownForDocx, copyTextToClipboard } from '../utils/markdownProcessor';

interface CaseViewProps {
    caseData: Case;
    onBack: () => void;
    onUpdateCase: (caseToUpdate: Case, newFiles: File[]) => void;
    onUpdateResearchCards?: (caseId: string, cards: ResearchCard[]) => Promise<void> | void;
    onDeleteCase: (caseId: string) => void;
    onActionSelect: (subToolKey: SubToolKey) => void;
    lang: Language;
    content: LanguageContent;
    messages: Message[];
    isLoading: boolean;
    onSendMessage: (prompt: string, options?: { useKnowledgeBase?: boolean; isExpansion?: boolean }) => void;
    onDeleteMessage: (id: string) => void;
    onRetryMessage?: (messageId: string) => void;
    onResendMessage?: (message: Message) => void;
    onContinueResponse?: (message: Message) => void;
    onFollowUpClick?: (key: FollowUpActionKey, sourceText?: string) => void;
    onStopGeneration?: () => void;
    activeToolKey: ToolKey;
    copiedState: { id: string | null; type: 'text' | 'markdown' | null };
    onCopyText: (text: string, messageId: string, type: 'text' | 'markdown') => void;
    activeSubToolKey?: SubToolKey | null;
    onNavigate?: (newState: { toolKey: ToolKey; subToolKey: SubToolKey | null; action: 'generate' | null }, prompt?: string, carriedFiles?: File[], autoExecute?: boolean) => void;
    onFullScreenView?: (text: string) => void;
    onSlideShowView?: (text: string) => void;
    onViewAuditTrail?: (message: Message) => void;
    onViewEvidenceGraph?: (message: Message) => void;
    onRunCaseSimulator?: (context: string) => void;
    onAcademicExport?: (text: string) => void;
    onProceduralDeficiencies?: (context: string) => void;
    agentMode?: AgentMode;
    onUpgradeToAgent?: () => void;
}

/**
 * Parses a raw markdown study-slip chunk from `researchArchive_extract` into a structured ResearchCard.
 */
function parseRawChunkToResearchCard(rawChunk: string, sourceMessageId?: string): ResearchCard {
    const clean = rawChunk.trim();
    const lines = clean.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    const titleMatch = clean.match(/(?:📌|عنوان تحلیلی فیش|عنوان\/موضوع فیش|عنوان فیش|Analytical Slip Title|Title\/Topic|Title)\s*[:：]\s*(.+)/i);
    const categoryMatch = clean.match(/(?:🏷️|محور موضوعی و کلاسه پژوهشی|دسته\/کد پژوهشی|Thematic Category & Code|Category)\s*[:：]\s*(.+)/i);
    const contentMatch = clean.match(/(?:📜|متن مستند یا نقل‌قول دقیق|متن فیش|Direct Excerpt \/ Documented Text|Content)\s*[:：]\s*([\s\S]*?)(?=\r?\n\s*(?:[-*•]?\s*(?:📖|⚖️|💡|مشخصات کتاب‌شناختی|ارجاع دقیق|پیوند با نصوص|تحلیل انتقادی|تحلیل|Bibliographic|Statutory|Citation|Critical Analysis|Doctrinal Analysis|Analysis))|$)/i);
    const citationMatch = clean.match(/(?:📖|مشخصات کتاب‌شناختی و ارجاع استاندارد بین‌المللی|ارجاع دقیق|ارجاع|Bibliographic Citation & Page\/Section|Citation)\s*[:：]\s*(.+)/i);
    const statutoryMatch = clean.match(/(?:⚖️|پیوند با نصوص قانونی و آرای قضایی|Statutory & Precedential Links)\s*[:：]\s*(.+)/i);
    const analysisMatch = clean.match(/(?:💡|تحلیل انتقادی و کاربست پژوهشی|تحلیل یا پیوند نظری|تحلیل|Critical Analysis & Research Application|Doctrinal Analysis|Analysis)\s*[:：]\s*([\s\S]*)/i);

    const fallbackTitle = (lines[0] || 'فیش پژوهشی').replace(/^[-*•#\d.\s]+/, '').slice(0, 90);
    const parsedCat = (categoryMatch?.[1] || '').replace(/[*`]/g, '').trim();
    return {
        id: generateUUID(),
        title: (titleMatch?.[1] || fallbackTitle).replace(/[*`]/g, '').trim(),
        content: (contentMatch?.[1] || clean).trim(),
        citation: (citationMatch?.[1] || '').replace(/[*`]/g, '').trim(),
        statutoryLinks: (statutoryMatch?.[1] || '').replace(/[*`]/g, '').trim() || undefined,
        categoryCode: parsedCat || undefined,
        analysis: (analysisMatch?.[1] || '').trim(),
        category: parsedCat || 'استخراج‌شده',
        tags: [],
        createdAt: Date.now(),
        sourceMessageId,
    };
}

const CaseView: React.FC<CaseViewProps> = (props) => {
    const {
        caseData,
        onBack,
        onUpdateCase,
        onUpdateResearchCards,
        onDeleteCase,
        onActionSelect,
        lang,
        content,
        messages,
        isLoading,
        onSendMessage,
        onDeleteMessage,
        onRetryMessage,
        onResendMessage,
        onContinueResponse,
        onFollowUpClick,
        onStopGeneration,
        activeToolKey,
        copiedState,
        onCopyText,
        activeSubToolKey,
        onNavigate,
        onFullScreenView,
        onSlideShowView,
        onViewAuditTrail,
        onViewEvidenceGraph,
        onRunCaseSimulator,
        onAcademicExport,
        onProceduralDeficiencies,
        agentMode = 'non-autonomous',
        onUpgradeToAgent = () => {},
    } = props;

    const isRtl = lang === 'fa';
    const isResearchArchive = activeToolKey === 'researchArchive';

    const fileInputRef = useRef<HTMLInputElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [filesToAdd, setFilesToAdd] = useState<File[]>([]);
    const [isAddingDocs, setIsAddingDocs] = useState(false);
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const [fileError, setFileError] = useState<string | null>(null);

    // Persistent Research Slips Bank states (for researchArchive)
    const [isSlipsBankOpen, setIsSlipsBankOpen] = useState(false);
    const [slipSearch, setSlipSearch] = useState('');
    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
    const [isAddingManualSlip, setIsAddingManualSlip] = useState(false);
    const [manualTitle, setManualTitle] = useState('');
    const [manualContent, setManualContent] = useState('');
    const [manualCitation, setManualCitation] = useState('');
    const [manualAnalysis, setManualAnalysis] = useState('');
    const [manualCategory, setManualCategory] = useState('');
    const [editingCardId, setEditingCardId] = useState<string | null>(null);
    const [editingCategoryVal, setEditingCategoryVal] = useState('');
    const [slipFeedback, setSlipFeedback] = useState<string | null>(null);
    const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

    const savedCards = useMemo(() => caseData.researchCards || [], [caseData.researchCards]);

    const categories = useMemo(() => {
        const set = new Set<string>();
        savedCards.forEach(c => {
            if (c.category && c.category.trim()) set.add(c.category.trim());
        });
        return Array.from(set);
    }, [savedCards]);

    const filteredCards = useMemo(() => {
        return savedCards.filter(card => {
            const catMatch = selectedCategoryFilter === 'ALL' || (card.category || '').trim() === selectedCategoryFilter;
            if (!catMatch) return false;
            if (!slipSearch.trim()) return true;
            const q = slipSearch.toLowerCase();
            return (
                card.title.toLowerCase().includes(q) ||
                card.content.toLowerCase().includes(q) ||
                (card.citation || '').toLowerCase().includes(q) ||
                (card.analysis || '').toLowerCase().includes(q) ||
                (card.category || '').toLowerCase().includes(q)
            );
        });
    }, [savedCards, selectedCategoryFilter, slipSearch]);

    const [elapsedSecs, setElapsedSecs] = useState(0);
    const prevMsgCountRef = useRef(messages.length);
    const userToggledDetailsRef = useRef(false);
    const [dismissedFsMsgId, setDismissedFsMsgId] = useState<string | null>(null);
    const [manualFsMsgId, setManualFsMsgId] = useState<string | null>(null);

    const latestModelIdx = useMemo(() => {
        for (let i = messages.length - 1; i >= 0; i--) {
            if (messages[i].role === Role.MODEL) return i;
        }
        return -1;
    }, [messages]);
    const latestModelMsg = latestModelIdx >= 0 ? messages[latestModelIdx] : undefined;
    const isCaseResponseFullScreen = Boolean(
        latestModelMsg?.id &&
        (isLoading || latestModelMsg.text.trim().length > 0) &&
        (manualFsMsgId === latestModelMsg.id || dismissedFsMsgId !== latestModelMsg.id)
    );

    React.useEffect(() => {
        if (isLoading && latestModelMsg?.id) {
            setDismissedFsMsgId(null);
        }
    }, [isLoading, latestModelMsg?.id]);

    React.useEffect(() => {
        if (!isLoading) {
            setElapsedSecs(0);
            return;
        }
        const t = setInterval(() => setElapsedSecs(prev => prev + 1), 1000);
        return () => clearInterval(t);
    }, [isLoading]);

    // Smart auto-scroll: only scroll when user just sent a new message OR was already near the bottom while streaming
    React.useEffect(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        const msgCountIncreased = messages.length > prevMsgCountRef.current;
        prevMsgCountRef.current = messages.length;

        const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 220;
        if (msgCountIncreased || (isLoading && isNearBottom)) {
            el.scrollTo({
                top: el.scrollHeight,
                behavior: msgCountIncreased ? 'smooth' : 'auto',
            });
        }
    }, [messages, isLoading]);

    const [isDetailsOpen, setIsDetailsOpen] = useState(caseData.fileNames.length <= 5 && messages.length === 0);
    React.useEffect(() => {
        if (messages.length > 0 && !userToggledDetailsRef.current) {
            setIsDetailsOpen(false);
        }
    }, [messages.length]);

    const showNotice = (msg: string) => {
        setSlipFeedback(msg);
        setTimeout(() => setSlipFeedback(null), 3200);
    };

    const handleFileValidationAndStage = (incomingFiles: File[]): File[] | null => {
        const MAX_FILE_SIZE_MB = 10;
        const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
        const oversizedFiles = incomingFiles.filter(f => f.size > MAX_FILE_SIZE_BYTES);
        if (oversizedFiles.length > 0) {
            const fileNames = oversizedFiles.map(f => f.name).join('، ');
            const errorMsg = isRtl
                ? `خطای حجم فایل: فایل‌های زیر بیش از حد مجاز (${MAX_FILE_SIZE_MB} مگابایت) هستند: ${fileNames}. لطفاً فایل‌های کوچک‌تر بارگذاری کنید یا فایل‌های PDF حجیم را تقسیم نمایید.`
                : `File Size Error: The following files exceed the ${MAX_FILE_SIZE_MB}MB limit: ${fileNames}. Please upload smaller files.`;
            setFileError(errorMsg);
            return null;
        }
        setFileError(null);
        return incomingFiles;
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files) as File[];
            const valid = handleFileValidationAndStage(newFiles);
            if (!valid) {
                if (e.target && 'value' in e.target) {
                    (e.target as HTMLInputElement).value = '';
                }
                return;
            }
            setFilesToAdd(prev => [...prev, ...valid]);
        }
    };

    const handleFileRemove = (fileToRemove: File) => {
        setFilesToAdd(prev => prev.filter(f => f !== fileToRemove));
    };

    const handleConfirmAdd = () => {
        if (filesToAdd.length > 0) {
            onUpdateCase(caseData, filesToAdd);
            setFilesToAdd([]);
            setFileError(null);
            setIsAddingDocs(false);
        }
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
            const newFiles = Array.from(e.dataTransfer.files) as File[];
            const valid = handleFileValidationAndStage(newFiles);
            if (!valid) return;
            setIsAddingDocs(true);
            setFilesToAdd(prev => [...prev, ...valid]);
        }
    };

    const persistCards = async (nextCards: ResearchCard[]) => {
        if (onUpdateResearchCards) {
            await onUpdateResearchCards(caseData.id, nextCards);
        }
    };

    const handleSaveRawChunkAsCard = async (chunkText: string, messageId?: string) => {
        const parsed = parseRawChunkToResearchCard(chunkText, messageId);
        // Prevent near-exact duplicates by title+content prefix
        const exists = savedCards.some(
            c => c.title.trim() === parsed.title.trim() && c.content.slice(0, 60) === parsed.content.slice(0, 60)
        );
        if (exists) {
            showNotice(isRtl ? 'این فیش قبلاً در بانک فیش‌های پروژه ذخیره شده است.' : 'This slip is already in your project bank.');
            return;
        }
        await persistCards([parsed, ...savedCards]);
        showNotice(isRtl ? `فیش «${parsed.title}» در بانک فیش‌های پروژه ذخیره شد.` : `Slip "${parsed.title}" saved to project bank.`);
    };

    const handleBatchExtractFromMessages = async () => {
        const modelMsgs = messages.filter(m => m.role === Role.MODEL && m.text.trim().length > 0);
        if (modelMsgs.length === 0) {
            showNotice(isRtl ? 'هنوز پاسخی برای استخراج فیش در این جلسه وجود ندارد.' : 'No AI response available to extract slips from yet.');
            return;
        }
        const newCards: ResearchCard[] = [];
        for (const msg of modelMsgs) {
            const parts = msg.text
                .split(/\r?\n\s*(?:---|___)\s*\r?\n/)
                .map(c => c.replace(/^(?:\s*---\s*\r?\n)+|(?:\r?\n\s*---\s*)+$/g, '').trim())
                .filter(c => c.length > 30);
            for (const part of parts) {
                const parsed = parseRawChunkToResearchCard(part, msg.id);
                const dup = [...savedCards, ...newCards].some(
                    c => c.title.trim() === parsed.title.trim() && c.content.slice(0, 60) === parsed.content.slice(0, 60)
                );
                if (!dup) newCards.push(parsed);
            }
        }
        if (newCards.length === 0) {
            showNotice(isRtl ? 'فیش جدیدی برای افزودن یافت نشد (یا تمامی فیش‌ها قبلاً ذخیره شده‌اند).' : 'No new unique slips found in current responses.');
            return;
        }
        await persistCards([...newCards, ...savedCards]);
        setIsSlipsBankOpen(true);
        showNotice(isRtl ? `${newCards.length} فیش جدید با موفقیت در بانک فیش‌های پروژه ذخیره شد.` : `${newCards.length} new research slips saved to project bank.`);
    };

    const handleAddManualSlip = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!manualTitle.trim() || !manualContent.trim()) return;
        const card: ResearchCard = {
            id: generateUUID(),
            title: manualTitle.trim(),
            content: manualContent.trim(),
            citation: manualCitation.trim() || undefined,
            analysis: manualAnalysis.trim() || undefined,
            category: manualCategory.trim() || (isRtl ? 'یادداشت دستی' : 'Manual Note'),
            createdAt: Date.now(),
        };
        await persistCards([card, ...savedCards]);
        setManualTitle('');
        setManualContent('');
        setManualCitation('');
        setManualAnalysis('');
        setManualCategory('');
        setIsAddingManualSlip(false);
        showNotice(isRtl ? 'فیش دستی جدید با موفقیت ثبت شد.' : 'Manual study slip added.');
    };

    const handleDeleteCard = async (cardId: string) => {
        const next = savedCards.filter(c => c.id !== cardId);
        await persistCards(next);
        showNotice(isRtl ? 'فیش از بانک پروژه حذف شد.' : 'Slip removed from project bank.');
    };

    const handleSaveCategoryEdit = async (cardId: string) => {
        const next = savedCards.map(c => (c.id === cardId ? { ...c, category: editingCategoryVal.trim() || c.category } : c));
        await persistCards(next);
        setEditingCardId(null);
        setEditingCategoryVal('');
    };

    const handleExportAllSlipsDocx = async () => {
        if (savedCards.length === 0) return;
        const mdSections = savedCards
            .map((card, i) => {
                const lines = [
                    `## ${isRtl ? `فیش علمی ${i + 1}:` : `Scholarly Slip ${i + 1}:`} ${card.title}`,
                    card.category ? `**${isRtl ? 'محور موضوعی و کلاسه پژوهشی:' : 'Thematic Category & Code:'}** ${card.category}` : '',
                    `\n${card.content}`,
                    card.citation ? `\n**${isRtl ? 'مشخصات کتاب‌شناختی و ارجاع استاندارد:' : 'Bibliographic Citation:'}** ${card.citation}` : '',
                    card.statutoryLinks ? `\n**${isRtl ? 'پیوند با نصوص قانونی و آرای قضایی:' : 'Statutory & Precedential Links:'}** ${card.statutoryLinks}` : '',
                    card.analysis ? `\n**${isRtl ? 'تحلیل انتقادی و کاربست پژوهشی:' : 'Critical Analysis & Application:'}** ${card.analysis}` : '',
                ]
                    .filter(Boolean)
                    .join('\n');
                return lines;
            })
            .join('\n\n---\n\n');

        const header = `# ${isRtl ? 'بانک جامع فیش‌های پژوهشی پروژه:' : 'Research Slips Notebook:'} ${caseData.name}\n\n`;
        const paragraphs = processMarkdownForDocx(header + mdSections, lang);
        const doc = new Document({
            sections: [
                {
                    properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } },
                    children: paragraphs,
                },
            ],
            creator: 'KheradYar AI',
            title: `${caseData.name} - Research Slips`,
            numbering: {
                config: [
                    {
                        reference: 'default-numbering',
                        levels: [
                            {
                                level: 0,
                                format: 'decimal',
                                text: '%1.',
                                alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                            },
                        ],
                    },
                ],
            },
        });
        const blob = await Packer.toBlob(doc);
        FileSaver.saveAs(blob, `${caseData.name}-Research-Slips.docx`);
        showNotice(isRtl ? 'فایل Word بانک فیش‌های پژوهشی دانلود شد.' : 'Research Slips DOCX downloaded.');
    };

    const buildSlipsPromptPayload = (cards: ResearchCard[]): string => {
        return cards
            .map(
                (c, i) =>
                    `[فیش ${i + 1}] موضوع: ${c.title}${c.category ? ` | دسته: ${c.category}` : ''}\nمتن: ${c.content}${c.citation ? `\nارجاع: ${c.citation}` : ''}${c.statutoryLinks ? `\nنصوص قانونی: ${c.statutoryLinks}` : ''}${c.analysis ? `\nتحلیل: ${c.analysis}` : ''}`
            )
            .join('\n---\n');
    };

    const handleSendSlipsToStage = (targetStage: 'researchArchive_classify' | 'researchArchive_synthesis') => {
        const cardsToUse = filteredCards.length > 0 ? filteredCards : savedCards;
        if (cardsToUse.length === 0) {
            onActionSelect(targetStage);
            return;
        }
        const serialized = buildSlipsPromptPayload(cardsToUse);
        const prompt =
            targetStage === 'researchArchive_classify'
                ? isRtl
                    ? `لطفاً ${cardsToUse.length} فیش پژوهشی زیر را بر اساس محورهای تحلیلی، مفاهیم متعارض و سرفصل‌های رساله/مقاله به صورت سلسله‌مراتبی کدگذاری و دسته‌بندی علمی نمایید:\n\n${serialized}`
                    : `Please systematically classify and code the following ${cardsToUse.length} research slips into a hierarchical thematic framework and chapter structure:\n\n${serialized}`
                : isRtl
                ? `لطفاً ${cardsToUse.length} فیش پژوهشی زیر را به عنوان مصالح اصلی در قالب پیش‌نویس نهایی، مبسوط و تراز دکتری «ادبیات و مبانی نظری پژوهش» با نقد دیالکتیکی، شماره‌گذاری درون‌متنی [۱]، [۲]... و پاورقی‌های الگوی طلایی تلفیق و تدوین نمایید:\n\n${serialized}`
                : `Please synthesize the following ${cardsToUse.length} research slips into a comprehensive, doctoral-level Literature Review draft with dialectical critique, sequential in-text numbering, and Golden Pattern footnotes:\n\n${serialized}`;

        setIsSlipsBankOpen(false);
        if (onNavigate) {
            onNavigate({ toolKey: activeToolKey, subToolKey: targetStage, action: null }, prompt);
        } else {
            onSendMessage(prompt, { useKnowledgeBase: true });
        }
    };

    const statusContent = content.status;
    const caseContent = isResearchArchive ? statusContent.researchArchive : statusContent.caseArchive;
    const caseFileArchiveTool = isResearchArchive ? content.chatContent.tools.researchArchive : content.chatContent.tools.caseFileArchive;
    const actionsForLang: CaseAction[] =
        caseFileArchiveTool?.type === 'hub' && caseFileArchiveTool.subTools
            ? Object.values(caseFileArchiveTool.subTools)
                  .filter((subTool): subTool is SubToolContent & { key: SubToolKey } => !!subTool)
                  .map(subTool => ({
                      key: subTool.key,
                      title: subTool.title,
                      description: subTool.description,
                      systemInstruction: subTool.systemInstruction,
                  }))
            : [];

    const researchStages: { key: SubToolKey; stepNum: string; titleFa: string; titleEn: string }[] = [
        { key: 'researchArchive_extract', stepNum: '۱', titleFa: 'استخراج و فیش‌برداری', titleEn: '1. Extract Slips' },
        { key: 'researchArchive_classify', stepNum: '۲', titleFa: 'کدگذاری و طبقه‌بندی', titleEn: '2. Classify & Code' },
        { key: 'researchArchive_synthesis', stepNum: '۳', titleFa: 'ترکیب و پیش‌نویس ادبیات', titleEn: '3. Synthesize Literature' },
    ];

    return (
        <div
            className="flex-1 min-h-0 flex flex-col relative"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {/* Inline Error Banner (replaces forbidden browser alert) */}
            {fileError && (
                <div className="bg-red-950/90 border-b border-red-500/50 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-red-200 animate-fadeIn z-20">
                    <span className="font-semibold leading-relaxed">{fileError}</span>
                    <button onClick={() => setFileError(null)} className="p-1 rounded-lg hover:bg-red-900/60 text-red-300 flex-shrink-0">
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Inline Slip Feedback Toast */}
            {slipFeedback && (
                <div className="bg-emerald-950/90 border-b border-emerald-500/50 px-4 py-2 flex items-center justify-between gap-3 text-xs text-emerald-200 animate-fadeIn z-20">
                    <div className="flex items-center gap-2 font-bold">
                        <CheckIcon className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        <span>{slipFeedback}</span>
                    </div>
                    <button onClick={() => setSlipFeedback(null)} className="p-1 rounded hover:bg-emerald-900/60 text-emerald-300">
                        <XIcon className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Case / Project Header */}
            <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-bg-lighter)] flex-shrink-0 transition-all duration-300">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                        <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer">
                            <ArrowLeftIcon className="w-5 h-5" />
                            <span>{caseContent.backToDashboard}</span>
                        </button>
                        <div className="h-4 w-px bg-[var(--color-border)] mx-1"></div>
                        <h3 className="font-black text-base sm:text-lg text-[var(--color-text-primary)] truncate">{caseData.name}</h3>
                        <button
                            onClick={() => {
                                userToggledDetailsRef.current = true;
                                setIsDetailsOpen(!isDetailsOpen);
                            }}
                            className="p-1 rounded hover:bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)]"
                            title={isRtl ? 'نمایش یا مخفی‌سازی اسناد' : 'Toggle documents'}
                        >
                            <ChevronDownIcon className={`w-5 h-5 transition-transform ${isDetailsOpen ? 'rotate-180' : ''}`} />
                        </button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {isResearchArchive && (
                            <button
                                onClick={() => setIsSlipsBankOpen(!isSlipsBankOpen)}
                                className={`action-button !font-bold ${
                                    isSlipsBankOpen
                                        ? '!bg-amber-500/20 !text-amber-300 !border-amber-500/50'
                                        : '!bg-emerald-500/15 !text-emerald-300 !border-emerald-500/30 hover:!bg-emerald-500/25'
                                }`}
                                title={isRtl ? 'مدیریت، جستجو، دسته‌بندی و خروجی بانک فیش‌های پژوهشی پروژه' : 'Manage saved research slips'}
                            >
                                <BookmarkIcon className="w-4 h-4" />
                                <span>
                                    {isRtl ? `بانک فیش‌ها (${savedCards.length})` : `Slips Bank (${savedCards.length})`}
                                </span>
                            </button>
                        )}
                        <button onClick={() => setIsAddingDocs(true)} className="action-button">
                            <PaperclipIcon className="w-4 h-4" />
                            <span className="hidden sm:inline">{caseContent.addDocuments}</span>
                        </button>
                        <button onClick={() => onDeleteCase(caseData.id)} className="action-button !text-[var(--color-danger)] hover:!bg-[var(--color-danger)] hover:!text-white">
                            <TrashIcon className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Research Archive 3-Stage Stepper Bar */}
                {isResearchArchive && (
                    <div className="mt-3 pt-3 border-t border-[var(--color-border)]/60 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {researchStages.map((st, idx) => {
                                const isActiveStage = activeSubToolKey === st.key;
                                return (
                                    <button
                                        key={st.key}
                                        onClick={() => {
                                            if (idx === 0 || savedCards.length === 0) {
                                                onActionSelect(st.key);
                                            } else {
                                                handleSendSlipsToStage(st.key as 'researchArchive_classify' | 'researchArchive_synthesis');
                                            }
                                        }}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                                            isActiveStage
                                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                                                : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:border-amber-400/50 hover:text-[var(--color-text-primary)]'
                                        }`}
                                    >
                                        <span>{isRtl ? st.titleFa : st.titleEn}</span>
                                    </button>
                                );
                            })}
                        </div>
                        {messages.some(m => m.role === Role.MODEL && m.text.trim().length > 0) && (
                            <button
                                onClick={handleBatchExtractFromMessages}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/35 transition-all cursor-pointer flex items-center gap-1.5"
                            >
                                <SparklesIcon className="w-3.5 h-3.5 text-indigo-300" />
                                <span>{isRtl ? 'ذخیره خودکار فیش‌های پاسخ در بانک' : 'Auto-Save Slips to Bank'}</span>
                            </button>
                        )}
                    </div>
                )}

                {isDetailsOpen && (
                    <div className="mt-3 animate-fadeIn">
                        <div className="flex flex-wrap gap-2 max-h-[100px] overflow-y-auto p-1 custom-scrollbar">
                            {caseData.fileNames.map((name, idx) => (
                                <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] text-[11px] font-medium text-[var(--color-text-secondary)] shadow-sm">
                                    <DocumentTextIcon className="w-3.5 h-3.5 text-[var(--color-primary-accent)]" />
                                    <span className="truncate max-w-[170px]">{name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Persistent Project Research Slips Bank Panel */}
            {isResearchArchive && isSlipsBankOpen && (
                <div className="bg-[var(--color-bg-light)] border-b border-[var(--color-border)] p-4 sm:p-5 max-h-[58vh] overflow-y-auto animate-fadeIn shadow-inner flex-shrink-0">
                    <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
                        <div>
                            <h4 className="font-black text-sm sm:text-base text-[var(--color-text-primary)] flex items-center gap-2">
                                <BookmarkIcon className="w-4 h-4 text-amber-400" />
                                <span>{isRtl ? 'بانک فیش‌های پژوهشی ذخیره‌شده پروژه' : 'Persistent Project Research Slips Bank'}</span>
                            </h4>
                            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
                                {isRtl
                                    ? 'فیش‌های استخراج‌شده یا دستی در حافظه پروژه ذخیره می‌شوند و در مراحل کدگذاری و ترکیب مستقیماً به مدل تزریق می‌گردند.'
                                    : 'Saved slips persist with the project and automatically ground classification and literature synthesis.'}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <button
                                onClick={() => setIsAddingManualSlip(!isAddingManualSlip)}
                                className="action-button !text-xs !font-bold !bg-amber-500/15 !text-amber-300 !border-amber-500/40"
                            >
                                <FeatherIcon className="w-3.5 h-3.5" />
                                <span>{isRtl ? 'افزودن فیش دستی' : 'Add Manual Slip'}</span>
                            </button>
                            {savedCards.length > 0 && (
                                <>
                                    <button
                                        onClick={handleExportAllSlipsDocx}
                                        className="action-button !text-xs !font-bold !bg-blue-500/15 !text-blue-300 !border-blue-500/40"
                                    >
                                        <FileWordIcon className="w-3.5 h-3.5 word-icon" />
                                        <span>{isRtl ? 'خروجی Word همه فیش‌ها' : 'Export All DOCX'}</span>
                                    </button>
                                    <button
                                        onClick={() => handleSendSlipsToStage('researchArchive_classify')}
                                        className="action-button !text-xs !font-bold !bg-indigo-500/15 !text-indigo-300 !border-indigo-500/40"
                                    >
                                        <span>{isRtl ? 'ارسال به کدگذاری (مرحله ۲)' : 'Send to Classify (Step 2)'}</span>
                                    </button>
                                    <button
                                        onClick={() => handleSendSlipsToStage('researchArchive_synthesis')}
                                        className="action-button !text-xs !font-bold !bg-emerald-500/15 !text-emerald-300 !border-emerald-500/40"
                                    >
                                        <span>{isRtl ? 'ارسال به پیش‌نویس ادبیات (مرحله ۳)' : 'Send to Synthesis (Step 3)'}</span>
                                    </button>
                                </>
                            )}
                            <button
                                onClick={() => setIsSlipsBankOpen(false)}
                                className="p-1.5 rounded-lg hover:bg-[var(--color-bg)] text-[var(--color-text-tertiary)]"
                            >
                                <XIcon className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Manual Slip Form */}
                    {isAddingManualSlip && (
                        <form onSubmit={handleAddManualSlip} className="mb-4 p-4 rounded-xl bg-[var(--color-bg)] border border-amber-500/30 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    value={manualTitle}
                                    onChange={e => setManualTitle(e.target.value)}
                                    placeholder={isRtl ? 'عنوان/موضوع فیش (الزامی)...' : 'Slip title/topic (required)...'}
                                    required
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                />
                                <input
                                    type="text"
                                    value={manualCategory}
                                    onChange={e => setManualCategory(e.target.value)}
                                    placeholder={isRtl ? 'دسته‌بندی / کد موضوعی (اختیاری)...' : 'Category / code (optional)...'}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                />
                            </div>
                            <textarea
                                value={manualContent}
                                onChange={e => setManualContent(e.target.value)}
                                placeholder={isRtl ? 'متن فیش یا نقل‌قول دقیق (الزامی)...' : 'Excerpt or direct quote (required)...'}
                                rows={3}
                                required
                                className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    value={manualCitation}
                                    onChange={e => setManualCitation(e.target.value)}
                                    placeholder={isRtl ? 'ارجاع دقیق (نویسنده، اثر، سال، صفحه)...' : 'Citation (Author, Work, Year, Page)...'}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                />
                                <input
                                    type="text"
                                    value={manualAnalysis}
                                    onChange={e => setManualAnalysis(e.target.value)}
                                    placeholder={isRtl ? 'یادداشت تحلیلی یا ارتباط با ماده قانونی...' : 'Analytical note...'}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsAddingManualSlip(false)} className="action-button !text-xs">
                                    {isRtl ? 'انصراف' : 'Cancel'}
                                </button>
                                <button type="submit" className="action-button !text-xs !font-bold !bg-amber-500 !text-slate-950 !border-amber-400">
                                    {isRtl ? 'ثبت در بانک فیش' : 'Save Slip'}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Search & Category Filter */}
                    {savedCards.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap mb-3">
                            <input
                                type="text"
                                value={slipSearch}
                                onChange={e => setSlipSearch(e.target.value)}
                                placeholder={isRtl ? 'جستجو در عنوان، متن فیش یا ارجاع...' : 'Search slips...'}
                                className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                            />
                            <button
                                onClick={() => setSelectedCategoryFilter('ALL')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                    selectedCategoryFilter === 'ALL'
                                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                        : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                                }`}
                            >
                                {isRtl ? `همه (${savedCards.length})` : `All (${savedCards.length})`}
                            </button>
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategoryFilter(cat)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                        selectedCategoryFilter === cat
                                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                            : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                                    }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    )}

                    {filteredCards.length === 0 ? (
                        <div className="p-6 text-center rounded-xl border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-secondary)]">
                            {isRtl
                                ? 'هنوز فیشی در بانک این پروژه ذخیره نشده است. از مرحله ۱ فیش استخراج کنید و دکمه «ذخیره در بانک فیش» یا «ذخیره خودکار فیش‌ها» را بزنید.'
                                : 'No saved slips yet. Run extraction in Step 1 and save cards to your project bank.'}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {filteredCards.map(card => (
                                <div key={card.id} className="p-3.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] flex flex-col gap-2 shadow-sm">
                                    <div className="flex items-start justify-between gap-2">
                                        <h5 className="font-bold text-xs sm:text-sm text-amber-300 leading-snug">{card.title}</h5>
                                        <div className="flex items-center gap-1 flex-shrink-0">
                                            <button
                                                onClick={async () => {
                                                    const txt = `${card.title}\n${card.content}${card.citation ? `\nارجاع: ${card.citation}` : ''}${card.analysis ? `\nتحلیل: ${card.analysis}` : ''}`;
                                                    const ok = await copyTextToClipboard(txt);
                                                    if (ok) {
                                                        setCopiedCardId(card.id);
                                                        setTimeout(() => setCopiedCardId(null), 1800);
                                                    }
                                                }}
                                                className="p-1 rounded hover:bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)] hover:text-amber-300"
                                                title={isRtl ? 'کپی فیش' : 'Copy slip'}
                                            >
                                                {copiedCardId === card.id ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                                            </button>
                                            <button
                                                onClick={() => handleDeleteCard(card.id)}
                                                className="p-1 rounded hover:bg-red-500/20 text-[var(--color-text-tertiary)] hover:text-red-400"
                                                title={isRtl ? 'حذف فیش' : 'Delete slip'}
                                            >
                                                <TrashIcon className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-primary)] leading-relaxed whitespace-pre-wrap line-clamp-5">{card.content}</p>
                                    {card.citation && (
                                        <p className="text-[11px] text-sky-300/90 font-medium">
                                            📖 {card.citation}
                                        </p>
                                    )}
                                    {card.statutoryLinks && (
                                        <p className="text-[11px] text-emerald-300/90 font-medium">
                                            ⚖️ {card.statutoryLinks}
                                        </p>
                                    )}
                                    {card.analysis && (
                                        <p className="text-[11px] text-[var(--color-text-secondary)] border-t border-[var(--color-border)]/50 pt-1.5">
                                            💡 {card.analysis}
                                        </p>
                                    )}
                                    <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
                                        {editingCardId === card.id ? (
                                            <div className="flex items-center gap-1 w-full">
                                                <input
                                                    type="text"
                                                    value={editingCategoryVal}
                                                    onChange={e => setEditingCategoryVal(e.target.value)}
                                                    placeholder={isRtl ? 'نام دسته‌بندی...' : 'Category name...'}
                                                    className="flex-1 px-2 py-0.5 rounded bg-[var(--color-bg-light)] border border-amber-500/40 text-[11px]"
                                                />
                                                <button onClick={() => handleSaveCategoryEdit(card.id)} className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                                                    {isRtl ? 'تأیید' : 'OK'}
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => {
                                                    setEditingCardId(card.id);
                                                    setEditingCategoryVal(card.category || '');
                                                }}
                                                className="px-2 py-0.5 rounded bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)] hover:text-amber-300 border border-[var(--color-border)]"
                                            >
                                                🏷️ {card.category || (isRtl ? 'تعیین دسته‌بندی' : 'Set Category')}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Pinned Non-Scrolling Processing Banner (Immediately visible without scrolling) */}
            {isLoading && (() => {
                const lastModel = [...messages].reverse().find(m => m.role === Role.MODEL);
                const progress = lastModel?.processingProgress;
                const activeStep = progress?.steps.find(s => s.status === 'in-progress') || progress?.steps[progress?.steps.length - 1];
                const charCount = lastModel?.text?.length || progress?.draftedChars || 0;
                const mm = String(Math.floor(elapsedSecs / 60)).padStart(2, '0');
                const ss = String(elapsedSecs % 60).padStart(2, '0');
                return (
                    <div className="flex-shrink-0 z-30 border-b border-amber-500/35 bg-gradient-to-r from-amber-500/15 via-slate-900/95 to-indigo-500/15 px-4 py-2.5 backdrop-blur-md flex items-center justify-between gap-3 shadow-md">
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin flex-shrink-0"></span>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-black text-amber-300 truncate">
                                        {activeStep?.title || (isRtl ? 'در حال پردازش و فیش‌برداری تخصصی...' : 'Processing scholarly extraction...')}
                                    </span>
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
                                        ⏱ {mm}:{ss}
                                    </span>
                                    {charCount > 0 && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                            {isRtl ? `${charCount.toLocaleString()} کاراکتر تولید شده` : `${charCount.toLocaleString()} chars`}
                                        </span>
                                    )}
                                </div>
                                {activeStep?.narrative && (
                                    <p className="text-[11px] text-slate-300 truncate mt-0.5">{activeStep.narrative}</p>
                                )}
                            </div>
                        </div>
                        {onStopGeneration && (
                            <button
                                type="button"
                                onClick={onStopGeneration}
                                className="px-3 py-1 rounded-full text-[11px] font-bold bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/40 transition cursor-pointer flex-shrink-0"
                            >
                                {isRtl ? 'توقف' : 'Stop'}
                            </button>
                        )}
                    </div>
                );
            })()}

            {/* Main Content: Messages & Actions */}
            <div className="flex-grow flex flex-col min-h-0">
                <div ref={scrollContainerRef} className="case-view-messages flex-grow overflow-y-auto p-4 sm:p-6 scroll-smooth flex flex-col">
                    {messages.length === 0 && !isLoading && (
                        <div className="flex-grow flex flex-col items-center justify-center text-center max-w-3xl mx-auto py-8 px-4">
                            <div className="w-16 h-16 rounded-2xl bg-[var(--color-bg-light)] border border-[var(--color-border)] flex items-center justify-center shadow-md mb-6">
                                <DocumentTextIcon className="w-8 h-8 text-[var(--color-primary-accent)] animate-pulse" />
                            </div>
                            <h4 className="text-xl font-black mb-3 text-[var(--color-text-primary)]">{caseContent.actions}</h4>
                            <p className="text-sm text-[var(--color-text-secondary)] mb-8 max-w-md">
                                {isRtl ? 'یکی از اقدامات سریع زیر را انتخاب کنید یا در کادر پایین سوال خود را بپرسید.' : 'Choose a quick action below or ask your question in the box below.'}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                                {actionsForLang.map(action => {
                                    const Icon = subToolIconMap[action.key] || DocumentTextIcon;
                                    return (
                                        <button
                                            key={action.key}
                                            onClick={() => onActionSelect(action.key)}
                                            className="flex flex-col items-center justify-center p-4 rounded-xl bg-[var(--color-bg-lighter)] border border-[var(--color-border)] hover:border-[var(--color-primary-accent)] hover:bg-[var(--color-bg-light)] text-center transition-all duration-200 group shadow-sm active:scale-95"
                                            title={action.description}
                                        >
                                            <div className="w-10 h-10 rounded-lg bg-[var(--color-bg)] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                                                <Icon className="w-5 h-5 text-[var(--color-primary-accent)]" />
                                            </div>
                                            <span className="text-sm font-bold text-[var(--color-text-primary)] mb-1">{action.title}</span>
                                            <span className="text-[11px] text-[var(--color-text-tertiary)] line-clamp-2">{action.description}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {latestModelMsg && (isLoading || latestModelMsg.text.trim().length > 0) && (
                        <div className="mb-3 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--color-bg-light)]/90 border border-[var(--color-border)]">
                            <span className="text-xs font-bold text-[var(--color-text-secondary)] truncate">
                                {caseData.name}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedFsMsgId(null);
                                    setManualFsMsgId(latestModelMsg.id);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dark)] text-white text-xs font-black shadow-sm transition-all cursor-pointer shrink-0"
                            >
                                <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                                <span>{isRtl ? 'نمایش تمام‌صفحه پاسخ' : 'Full-Screen Response'}</span>
                            </button>
                        </div>
                    )}

                    {messages.map((message, index) => (
                        <ChatMessage
                            key={message.id}
                            lang={lang}
                            message={message}
                            copiedState={copiedState}
                            onCopy={onCopyText}
                            onSendMessage={(p, exp) => onSendMessage(p, { useKnowledgeBase: true, isExpansion: !!exp })}
                            relatedTopicsTitle={statusContent.relatedTopicsTitle}
                            onDeleteMessage={onDeleteMessage}
                            activeToolKey={activeToolKey}
                            statusContent={statusContent}
                            isLastMessage={index === messages.length - 1}
                            isLoading={isLoading && index === messages.length - 1}
                            agentMode={agentMode}
                            onUpgradeToAgent={onUpgradeToAgent}
                            onRetry={onRetryMessage ? () => onRetryMessage(message.id) : undefined}
                            onResendMessage={onResendMessage}
                            onContinueResponse={onContinueResponse}
                            onFollowUpClick={onFollowUpClick}
                            compactHeight={true}
                            onFullScreenView={onFullScreenView}
                            onSlideShowView={onSlideShowView}
                            onViewAuditTrail={onViewAuditTrail}
                            onViewEvidenceGraph={onViewEvidenceGraph}
                            onRunCaseSimulator={onRunCaseSimulator}
                            onAcademicExport={onAcademicExport}
                            onProceduralDeficiencies={onProceduralDeficiencies}
                            onSaveResearchCard={isResearchArchive ? handleSaveRawChunkAsCard : undefined}
                            activeSubToolKey={activeSubToolKey}
                            onNavigate={onNavigate}
                        />
                    ))}
                    {isLoading && !messages[messages.length - 1]?.processingProgress && <ThinkingIndicator lang={lang} />}
                </div>
            </div>

            {/* Modals */}
            {isAddingDocs && (
                <div className="auth-modal-overlay">
                    <div className="auth-modal-content !max-w-md">
                        <button onClick={() => setIsAddingDocs(false)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-[var(--color-bg-light)]">
                            <XIcon className="w-5 h-5" />
                        </button>
                        <h3 className="text-xl font-bold mb-4">{caseContent.addDocuments}</h3>
                        <div
                            className="border-2 border-dashed border-[var(--color-border)] rounded-xl p-8 text-center cursor-pointer hover:bg-[var(--color-bg-light)] transition-colors mb-4"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />
                            <PaperclipIcon className="w-8 h-8 mx-auto text-[var(--color-text-tertiary)] mb-2" />
                            <p className="text-sm font-semibold">{isRtl ? 'فایل‌ها را انتخاب کنید' : 'Select Files'}</p>
                        </div>
                        {filesToAdd.length > 0 && (
                            <div className="space-y-2 mb-6 max-h-40 overflow-y-auto">
                                {filesToAdd.map((f, i) => (
                                    <div key={i} className="file-display !p-2">
                                        <DocumentTextIcon className="w-4 h-4 text-[var(--color-primary-accent)]" />
                                        <span className="truncate flex-grow text-xs">{f.name}</span>
                                        <button onClick={() => handleFileRemove(f)} className="text-red-500 hover:text-red-700">
                                            <XIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <button
                            onClick={handleConfirmAdd}
                            disabled={filesToAdd.length === 0}
                            className="w-full stop-generating-button !bg-[var(--color-primary-accent)] !text-white !border-transparent hover:!bg-[var(--color-primary-accent-dark)] !rounded-lg py-2.5"
                        >
                            {isRtl ? 'تأیید و افزودن' : 'Confirm & Add'}
                        </button>
                    </div>
                </div>
            )}

            {/* Drag Overlay */}
            {isDraggingOver && (
                <div className="drag-overlay">
                    <div className="drag-overlay-content">
                        <PaperclipIcon />
                        <h2>{isRtl ? 'فایل‌ها را برای افزودن رها کنید' : 'Drop Files to Add'}</h2>
                    </div>
                </div>
            )}

            {/* Default Full-Screen Response Overlay for Case & Research Archives */}
            {isCaseResponseFullScreen && latestModelMsg && (
                <div
                    className={`fixed inset-0 z-[65] flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)] overflow-hidden ${isRtl ? 'rtl' : 'ltr'}`}
                    role="dialog"
                    aria-modal="true"
                >
                    <header className="flex-shrink-0 flex items-center justify-between gap-2 px-3 sm:px-6 h-14 sm:h-16 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/95 backdrop-blur-md shadow-sm z-20">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedFsMsgId(latestModelMsg.id);
                                    setManualFsMsgId(null);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dark)] text-white text-xs sm:text-sm font-black shadow-md transition-all cursor-pointer active:scale-95 shrink-0"
                            >
                                {isRtl ? <ArrowRightIcon className="w-4 h-4" /> : <ArrowLeftIcon className="w-4 h-4" />}
                                <span>{isRtl ? 'بازگشت به نمای عادی' : 'Return to Normal View'}</span>
                            </button>
                            <h3 className="text-xs sm:text-sm md:text-base font-black truncate text-[var(--color-text-primary)]">
                                {caseData.name}
                            </h3>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            {isResearchArchive && !isLoading && latestModelMsg.text.trim().length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleBatchExtractFromMessages}
                                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/35 transition-all cursor-pointer"
                                >
                                    <SparklesIcon className="w-3.5 h-3.5" />
                                    <span>{isRtl ? 'ذخیره فیش‌ها در بانک' : 'Save Slips to Bank'}</span>
                                </button>
                            )}
                            {isLoading && onStopGeneration && (
                                <button
                                    type="button"
                                    onClick={onStopGeneration}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-bold cursor-pointer"
                                >
                                    <span>{isRtl ? 'توقف' : 'Stop'}</span>
                                </button>
                            )}
                        </div>
                    </header>

                    <div className="flex-1 overflow-y-auto px-3 sm:px-6 md:px-10 py-4 sm:py-6">
                        <div className="max-w-5xl mx-auto w-full space-y-4 pb-12">
                            <ChatMessage
                                key={`case-fs-${latestModelMsg.id}`}
                                lang={lang}
                                message={latestModelMsg}
                                copiedState={copiedState}
                                onCopy={onCopyText}
                                onSendMessage={(p, exp) => onSendMessage(p, { useKnowledgeBase: true, isExpansion: !!exp })}
                                relatedTopicsTitle={statusContent.relatedTopicsTitle}
                                onDeleteMessage={(id) => {
                                    setManualFsMsgId(null);
                                    onDeleteMessage(id);
                                }}
                                activeToolKey={activeToolKey}
                                statusContent={statusContent}
                                isLastMessage={latestModelIdx === messages.length - 1}
                                isLoading={isLoading && latestModelIdx === messages.length - 1}
                                agentMode={agentMode}
                                onUpgradeToAgent={onUpgradeToAgent}
                                onRetry={onRetryMessage ? () => onRetryMessage(latestModelMsg.id) : undefined}
                                onResendMessage={onResendMessage}
                                onContinueResponse={onContinueResponse}
                                onFollowUpClick={onFollowUpClick}
                                compactHeight={false}
                                onFullScreenView={onFullScreenView}
                                onSlideShowView={onSlideShowView}
                                onViewAuditTrail={onViewAuditTrail}
                                onViewEvidenceGraph={onViewEvidenceGraph}
                                onRunCaseSimulator={onRunCaseSimulator}
                                onAcademicExport={onAcademicExport}
                                onProceduralDeficiencies={onProceduralDeficiencies}
                                onSaveResearchCard={isResearchArchive ? handleSaveRawChunkAsCard : undefined}
                                activeSubToolKey={activeSubToolKey}
                                onNavigate={onNavigate}
                            />
                            {isLoading && !latestModelMsg.processingProgress && <ThinkingIndicator lang={lang} />}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CaseView;
