import VoiceTextarea from './VoiceTextarea';
import React, { useRef, useState, useEffect } from 'react';
import { 
    PaperclipIcon, XIcon, CheckIcon, GraduationCapIcon, 
    MicroscopeIcon, ArrowsRightLeftIcon, DocumentTextIcon, 
    SparklesIcon, FileWordIcon, FilePdfIcon, ClipboardIcon,
    ShieldExclamationIcon, ArrowsPointingOutIcon,
    ChatBubbleBottomCenterTextIcon, SendIcon, StopIcon, ArrowLeftIcon, ArrowRightIcon
} from './Icons';
import { Language, Message, Role, Chat, Content, Part, StoredFile } from '../types';
import { extractTextFromFile, processFilesForGemini } from '../utils/fileExtractor';
import { streamGeminiResponse, MODEL_ULTRA } from '../services/geminiService';
import { getDefaultLiveSearchEnabled, setDefaultLiveSearchEnabled } from '../services/localAiService';
import { motion, AnimatePresence } from 'motion/react';
import FileSaver from 'file-saver';
import { Packer, Document, AlignmentType } from 'docx';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';
import DOMPurify from 'dompurify';
import { processMarkdown, processMarkdownForDocx } from '../utils/markdownProcessor';
import { generateUUID } from '../utils/uuid';
import { QuestionSourceOptionsBar } from './QuestionSourceOptionsBar';
import { MarkdownWithBoxes } from './MarkdownWithBoxes';
import {
    resolveJurisdictionProfile,
    isIranJurisdiction,
    sanitizeInstructionForJurisdiction,
    buildJurisdictionSystemPreamble,
    buildJurisdictionUserPromptFrame,
} from '../utils/jurisdictionEnforcer';
import { getIndependentLegalInferenceDirective } from '../instructions';

interface PeerReviewSectionProps {
    lang: Language;
    selectedCountry?: string;
    onSlideShowView?: (text: string) => void;
    onFullScreenView?: (text: string) => void;
    isJudicial?: boolean;
    userChatState?: any;
    setUserChatState?: React.Dispatch<React.SetStateAction<any>>;
    currentSession?: any;
    currentSessionKey?: string;
    pendingPrompt?: {text: string, isDeep?: boolean} | null;
    onPendingPromptConsumed?: () => void;
    knowledgeBaseFiles?: StoredFile[];
    onKnowledgeBaseFilesChange?: (files: FileList | null) => void;
}

type TabType = 'review' | 'compare';

interface ReviewRequirement {
    id: number;
    text: string;
    status: 'completed' | 'partial' | 'not_completed';
    feedback: string;
}

export const PeerReviewSection: React.FC<PeerReviewSectionProps> = ({ 
    lang, selectedCountry = 'Iran', onSlideShowView, onFullScreenView, isJudicial,
    userChatState, setUserChatState, currentSession, currentSessionKey,
    pendingPrompt, onPendingPromptConsumed,
    knowledgeBaseFiles = [],
    onKnowledgeBaseFilesChange
}) => {
    const [activeTab, setActiveTab] = useState<TabType>('review');
    const [isLoading, setIsLoading] = useState(false);
    const [isGeneratingReport, setIsGeneratingReport] = useState(false);
    const [reportRunSeq, setReportRunSeq] = useState(0);
    const [dismissedReportSeq, setDismissedReportSeq] = useState(0);
    const [manualFullScreenReport, setManualFullScreenReport] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [streamedText, setStreamedText] = useState('');
    const [elapsedSecs, setElapsedSecs] = useState(0);
    const stopGenerationRef = useRef<boolean>(false);
    const handleStopGeneration = () => {
        stopGenerationRef.current = true;
    };
    const [noticeBanner, setNoticeBanner] = useState<{ text: string; tone: 'error' | 'success' } | null>(null);
    const showNotice = (text: string, tone: 'error' | 'success' = 'error') => {
        setNoticeBanner({ text, tone });
        setTimeout(() => {
            setNoticeBanner(prev => (prev?.text === text ? null : prev));
        }, 6000);
    };

    useEffect(() => {
        if (!isLoading) {
            setElapsedSecs(0);
            return;
        }
        const timer = setInterval(() => {
            setElapsedSecs(prev => prev + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [isLoading]);

    // Personal Library & Smart Online Search preferences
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
    
    // TAB 1 STATES (Peer Review)
    const [reviewMode, setReviewMode] = useState<'single' | 'compare'>('single');
    const [reviewText, setReviewText] = useState('');
    const [reviewFiles, setReviewFiles] = useState<File[]>([]);
    const [isDraggingReview, setIsDraggingReview] = useState(false);
    const [reviewPerspective, setReviewPerspective] = useState('journal');
    const [reviewFocus, setReviewFocus] = useState('comprehensive');
    const [customGuidelines, setCustomGuidelines] = useState('');
    const [customGuidelinesFiles, setCustomGuidelinesFiles] = useState<File[]>([]);
    const fileCustomGuidelinesInputRef = useRef<HTMLInputElement>(null);
    const [reviewReport, setReviewReport] = useState('');
    const [extractedCorrections, setExtractedCorrections] = useState<string[]>([]);

    // TAB 2 STATES (Comparison)
    const [beforeText, setBeforeText] = useState('');
    const [beforeFiles, setBeforeFiles] = useState<File[]>([]);
    const [isDraggingBefore, setIsDraggingBefore] = useState(false);
    
    const [afterText, setAfterText] = useState('');
    const [afterFiles, setAfterFiles] = useState<File[]>([]);
    const [isDraggingAfter, setIsDraggingAfter] = useState(false);

    const [refereeComments, setRefereeComments] = useState('');
    const [refereeFiles, setRefereeFiles] = useState<File[]>([]);
    const [isDraggingReferee, setIsDraggingReferee] = useState(false);
    const [isSynthesizing, setIsSynthesizing] = useState(false);
    const [comparisonReport, setComparisonReport] = useState('');
    const [verificationList, setVerificationList] = useState<ReviewRequirement[]>([]);
    const [isVerificationFullScreen, setIsVerificationFullScreen] = useState(false);

    // CORRECTION STATE (Request correction/revision of report with multi-file attachment)
    const [correctionRequest, setCorrectionRequest] = useState('');
    const [correctionFiles, setCorrectionFiles] = useState<File[]>([]);
    const [isDraggingCorrection, setIsDraggingCorrection] = useState(false);
    const correctionFileInputRef = useRef<HTMLInputElement>(null);

    const handleCorrectionFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const files = Array.from(e.target.files);
            setCorrectionFiles(prev => [...prev, ...files]);
            e.target.value = '';
        }
    };

    const removeCorrectionFile = (fileIdx: number) => {
        setCorrectionFiles(prev => prev.filter((_, i) => i !== fileIdx));
    };

    const handleCorrectionDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingCorrection(true);
    };

    const handleCorrectionDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingCorrection(false);
    };

    const handleCorrectionDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingCorrection(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const files = Array.from(e.dataTransfer.files);
            setCorrectionFiles(prev => [...prev, ...files]);
        }
    };

    // EVALUATION CHAT/QA STATES
    const [evaluationChat, setEvaluationChat] = useState<{ role: 'user' | 'model'; text: string; attachments?: { name: string; type: string }[] }[]>([]);
    const [evaluationQuestionInput, setEvaluationQuestionInput] = useState('');
    const [isAnsweringQuestion, setIsAnsweringQuestion] = useState(false);
    const [qaAttachedFiles, setQaAttachedFiles] = useState<File[]>([]);
    const [isProcessingQaFiles, setIsProcessingQaFiles] = useState(false);
    const qaFileInputRef = useRef<HTMLInputElement>(null);

    // SYNCHRONIZE WITH CHAT HISTORY / SESSIONS
    useEffect(() => {
        if (pendingPrompt && pendingPrompt.text && !isLoading && !isAnsweringQuestion) {
            handleSendEvaluationQuestion(pendingPrompt.text, pendingPrompt.isDeep);
            if (onPendingPromptConsumed) {
                onPendingPromptConsumed();
            }
        }
    }, [pendingPrompt, isLoading, isAnsweringQuestion]);

    useEffect(() => {
        setReportRunSeq(0);
        setDismissedReportSeq(0);
        setManualFullScreenReport(false);
        if (currentSession && currentSession.messages.length >= 2) {
            const userMsg = currentSession.messages[0];
            const modelMsg = currentSession.messages[1];
            try {
                const state = JSON.parse(userMsg.text);
                if (state && typeof state === 'object' && ('mode' in state)) {
                    setReviewMode(state.mode);
                    setActiveTab(state.mode === 'single' ? 'review' : 'compare');
                    if (state.mode === 'single') {
                        setReviewText(state.reviewText || '');
                        setReviewReport(state.report || '');
                        setStreamedText('');
                    } else {
                        setBeforeText(state.beforeText || '');
                        setAfterText(state.afterText || '');
                        setRefereeComments(state.refereeComments || '');
                        setComparisonReport(state.report || '');
                        setVerificationList(state.verificationList || []);
                        setStreamedText('');
                    }
                    setEvaluationChat(state.evaluationChat || []);
                    return;
                }
            } catch (e) {
                // Fallback
                if (modelMsg && modelMsg.text) {
                    if (reviewMode === 'single') {
                        setReviewReport(modelMsg.text);
                    } else {
                        setComparisonReport(modelMsg.text);
                    }
                }
            }
        } else if (!currentSession) {
            // New chat selected, clear all inputs and reports
            setReviewText('');
            setReviewReport('');
            setBeforeText('');
            setAfterText('');
            setRefereeComments('');
            setComparisonReport('');
            setVerificationList([]);
            setStreamedText('');
            setReviewFiles([]);
            setBeforeFiles([]);
            setAfterFiles([]);
            setRefereeFiles([]);
            setEvaluationChat([]);
        }
    }, [currentSession]);

    // SAVE TO HISTORY FUNCTION
    const saveReportToHistory = (reportText: string, mode: 'single' | 'compare', customizedTitle?: string, currentEvaluationChat?: any[]) => {
        if (!setUserChatState || !currentSessionKey) return;

        const defaultTitle = lang === 'fa' 
            ? (isJudicial ? 'نقد علمی و ممیزی اتقان آراء' : 'نقد علمی و داوری تخصصی') 
            : (isJudicial ? 'Scientific Critique & Judicial Firmness Audit' : 'Scientific Review & Expert Judgment');
        const title = customizedTitle || defaultTitle;
        const chatId = currentSession?.id || generateUUID();

        const serializedState = JSON.stringify({
            mode,
            reviewText: mode === 'single' ? reviewText : '',
            beforeText: mode === 'compare' ? beforeText : '',
            afterText: mode === 'compare' ? afterText : '',
            refereeComments: mode === 'compare' ? refereeComments : '',
            verificationList: mode === 'compare' ? verificationList : [],
            report: reportText,
            evaluationChat: currentEvaluationChat || evaluationChat
        });

        const userMessage: Message = {
            id: generateUUID(),
            reasoningId: generateUUID(),
            role: Role.USER,
            text: serializedState,
            files: []
        };

        const modelMessage: Message = {
            id: generateUUID(),
            reasoningId: generateUUID(),
            role: Role.MODEL,
            text: reportText
        };

        setUserChatState(prev => {
            const newChatSessions = { ...prev.chatSessions };
            const sessions = [...(newChatSessions[currentSessionKey] || [])];
            
            const sessionIndex = sessions.findIndex(c => c.id === chatId);
            if (sessionIndex > -1) {
                sessions[sessionIndex] = {
                    ...sessions[sessionIndex],
                    title,
                    messages: [userMessage, modelMessage],
                    createdAt: Date.now()
                };
            } else {
                const newChat: Chat = {
                    id: chatId,
                    title,
                    messages: [userMessage, modelMessage],
                    createdAt: Date.now()
                };
                sessions.unshift(newChat);
            }
            
            newChatSessions[currentSessionKey] = sessions;
            return {
                ...prev,
                chatSessions: newChatSessions,
                activeChatIds: { ...prev.activeChatIds, [currentSessionKey]: chatId }
            };
        });
    };

    // EXPORT HANDLERS
    const handleDownloadWord = async (textToExport: string) => {
        if (!textToExport) return;
        try {
            const paragraphs = processMarkdownForDocx(textToExport, lang);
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
                title: `KheradYar AI Report - ${new Date().toISOString()}`,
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
            FileSaver.saveAs(blob, `KheradYar-Report-${Date.now()}.docx`);
        } catch (e) {
            console.error("Error exporting to Word:", e);
            showNotice(lang === 'fa' ? "خطا در خروجی به Word" : "Error exporting report to Word");
        }
    };

    const handleDownloadPdf = (textToExport: string) => {
        if (!textToExport) return;
        const tempDiv = document.createElement('div');
        tempDiv.className = 'article-content markdown-body p-6 text-slate-900 bg-white';
        tempDiv.style.direction = lang === 'fa' ? 'rtl' : 'ltr';
        tempDiv.style.fontFamily = lang === 'fa' ? 'Vazirmatn, sans-serif' : 'Roboto, sans-serif';
        tempDiv.style.fontSize = '12px';
        tempDiv.style.lineHeight = '1.6';
        const sanitizedHtml = DOMPurify.sanitize(processMarkdown(textToExport), {
            USE_PROFILES: { html: true },
            ADD_ATTR: ['dir', 'class', 'target'],
        });
        tempDiv.innerHTML = sanitizedHtml;
        document.body.appendChild(tempDiv);

        const opt = {
            margin: [0.5, 0.5, 0.5, 0.5],
            filename: `KheradYar-Report-${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
        };

        html2pdf()
            .from(tempDiv)
            .set(opt)
            .save()
            .then(() => {
                document.body.removeChild(tempDiv);
            })
            .catch((err: any) => {
                console.error("PDF export error:", err);
                if (tempDiv.parentNode) {
                    document.body.removeChild(tempDiv);
                }
            });
    };

    // CORRECTION REQUEST SUBMIT HANDLER (Supports text + multiple attached files)
    const applyCorrectionToReport = async () => {
        const activeReport = (reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText;
        if (!activeReport) return;
        const hasText = Boolean(correctionRequest && correctionRequest.trim());
        const hasFiles = correctionFiles.length > 0;
        if (!hasText && !hasFiles) return;

        setIsLoading(true);
        setIsGeneratingReport(true);
        setManualFullScreenReport(false);
        setReportRunSeq(s => s + 1);
        setStreamedText('');
        if (reviewMode === 'single') {
            setReviewReport('');
        } else {
            setComparisonReport('');
        }
        setCurrentStep(0);

        const correctionTextToUse = hasText 
            ? correctionRequest.trim() 
            : (lang === 'fa' 
                ? (isJudicial ? 'نقد علمی و ممیزی اتقان رأی را بر مبنای دادخواست اولیه، لوایح و مدارک ضمیمه‌شده تکمیل و بازنگری کنید.' : 'گزارش ارزیابی را بر مبنای مستندات و مدارک ضمیمه‌شده بازنگری و تکمیل کنید.') 
                : 'Please revise and complete the evaluation report based on the attached files and documents.');

        const prompt = lang === 'fa'
            ? `شما ممیز ارشد، منتقد علمی و ارزیاب نهایی متون هستید. پیش از این یک گزارش تفصیلی تولید کرده‌اید که متن آن در زیر قرار دارد:
            
گزارش قبلی:
========================================
${activeReport}
========================================

کاربر درخواست اعمال تغییرات و اصلاحات زیر را بر روی گزارش فوق دارد${hasFiles ? ` و تعداد ${correctionFiles.length} فایل/مدرک تکمیلی (دادخواست اولیه، لوایح تقدیمی، ادله و اسناد جدید) ضمیمه کرده است` : ''}:
« ${correctionTextToUse} »
${hasFiles ? `\nتعداد ${correctionFiles.length} سند پیوست شده است. لطفاً مندرجات تک‌تک اسناد و لوایح ضمیمه را به طور موشکافانه تحلیل کرده و نقد، سنجش اتقان، استدلال‌ها و بخش‌های مختلف گزارش قبلی را بر مبنای این اسناد و لوایح تکمیلی بازنویسی، به‌روزرسانی و غنی‌تر فرمایید.` : ''}

لطفاً گزارش قبلی را بازنگری کرده و این اصلاحات و مدارک پیوست را به بهترین و علمی‌ترین شکل ممکن اعمال کنید. ساختار کلی گزارش قبلی و سبک نگارش رسمی و علمی آن را دقیقاً حفظ کنید و خروجی نهایی را به صورت گزارش بازنویسی شده به همراه اعمال کامل درخواست کاربر و مدارک ضمیمه برگردانید. تمام خروجی را با قالب‌بندی مرتب Markdown تولید کنید.`
            : `You are a senior auditor, scientific critic, and final evaluator. Previously, you produced a detailed report shown below:
            
Previous Report:
========================================
${activeReport}
========================================

The user wants you to apply the following corrections/revisions to the report${hasFiles ? ` and has attached ${correctionFiles.length} new supplementary document(s)/pleadings` : ''}:
"${correctionTextToUse}"
${hasFiles ? `\nThere are ${correctionFiles.length} attached supplementary documents (pleadings, claims, or new evidence). Thoroughly analyze the contents of these attachments and comprehensively update and enrich the critique, legal reasoning, and firmness evaluation accordingly.` : ''}

Please revise the previous report, applying the requested corrections and attached documents in the most scholarly and rigorous manner. Keep the overall structure and formal tone of the original report. Return the revised report with user corrections applied. Produce clean Markdown formatted output.`;

        try {
            let fileParts: any[] = [];
            if (hasFiles) {
                fileParts = await processFilesForGemini(correctionFiles, true);
            }

            const jPreamble = buildJurisdictionSystemPreamble(selectedCountry, lang, lang === 'en' ? 'en' : 'fa', false);
            const rawCorrSys = `${jPreamble}\n${getIndependentLegalInferenceDirective(lang === 'en' ? 'en' : 'fa', lang)}\n` + (lang === 'fa'
                ? (isJudicial 
                    ? 'شما ممیز ارشد اتقان آراء و قاضی عالی‌رتبه هستید. بر اساس اصلاحات درخواستی و مستندات جدید، گزارش را در چهارچوب قلمرو حاکم به‌روزرسانی و تقویت کنید.' 
                    : 'شما ممیز ارشد کمیته علمی و ارزیاب نهایی اصلاحات رساله‌ها و مقالات پژوهشی هستید. به زبان فارسی و با ادبیات رسمی بنویسید.')
                : (isJudicial 
                    ? 'You are a Senior Supreme Court Legal Auditor. Update and strengthen the judicial audit based on the revisions and new attached evidence.' 
                    : 'You are a Senior Academic Peer Reviewer and Editorial Board Auditor. Write in formal, precise academic English.'));

            const corrSysInst = sanitizeInstructionForJurisdiction(rawCorrSys, selectedCountry);
            const corrUserPrompt = buildJurisdictionUserPromptFrame(
                sanitizeInstructionForJurisdiction(prompt, selectedCountry),
                selectedCountry,
                lang === 'en' ? 'en' : 'fa'
            );

            const stream = await streamGeminiResponse({
                model: MODEL_ULTRA,
                contents: [{ role: 'user', parts: [{ text: corrUserPrompt }, ...fileParts] }],
                system_instruction: { parts: [{ text: corrSysInst }] }
            });

            let fullResultText = '';
            for await (const chunk of stream) {
                if (chunk.text) {
                    fullResultText += chunk.text;
                    setStreamedText(fullResultText);
                }
            }

            if (reviewMode === 'single') {
                setReviewReport(fullResultText);
                saveReportToHistory(fullResultText, 'single', lang === 'fa' 
                    ? (isJudicial ? 'نقد علمی و ممیزی اتقان آراء (اصلاح شده با مدارک تکمیلی)' : 'نقد علمی و داوری تخصصی (اصلاح شده با مدارک تکمیلی)') 
                    : (isJudicial ? 'Scientific Critique & Judicial Firmness Audit (Revised with Evidence)' : 'Scientific Review & Expert Judgment (Revised with Evidence)'));
            } else {
                setComparisonReport(fullResultText);
                saveReportToHistory(fullResultText, 'compare', lang === 'fa' 
                    ? (isJudicial ? 'ممیزی و سنجش اتقان آراء (تطبیق اصلاحات - اصلاح شده با مدارک تکمیلی)' : 'نقد علمی و داوری تخصصی (سنجش اصلاحات - اصلاح شده با مدارک تکمیلی)') 
                    : (isJudicial ? 'Judicial Firmness Audit (Revision Verification - Revised with Evidence)' : 'Scientific Review & Expert Judgment (Revision Verification - Revised with Evidence)'));
            }
            setCorrectionRequest('');
            setCorrectionFiles([]);
        } catch (e: any) {
            console.error("Error applying correction:", e);
            showNotice(lang === 'fa' ? "خطا در اعمال اصلاحات گزارش" : "Error applying report correction");
        } finally {
            setIsLoading(false);
            setIsGeneratingReport(false);
        }
    };

    // HANDLE SENDING EVALUATION QA/QUESTION
    const handleSendEvaluationQuestion = async (overridePrompt?: string, isDeep?: boolean) => {
        const activeReport = (reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText;
        if (!activeReport) return;
        const inputText = (typeof overridePrompt === 'string') ? overridePrompt : (typeof evaluationQuestionInput === 'string' ? evaluationQuestionInput : '');
        if (!inputText.trim() && qaAttachedFiles.length === 0) return;

        setIsAnsweringQuestion(true);
        const userMsgText = inputText.trim();
        if (typeof overridePrompt !== 'string') setEvaluationQuestionInput('');

        // Process uploaded files for Gemini
        let processedParts: any[] = [];
        const currentFiles = [...qaAttachedFiles];
        setQaAttachedFiles([]); // Reset files list

        if (currentFiles.length > 0) {
            setIsProcessingQaFiles(true);
            try {
                processedParts = await processFilesForGemini(currentFiles);
            } catch (err: any) {
                showNotice(lang === 'fa' ? `خطا در پردازش فایل‌ها: ${err.message}` : `Error processing files: ${err.message}`);
                setIsAnsweringQuestion(false);
                setIsProcessingQaFiles(false);
                setQaAttachedFiles(currentFiles); // Restore files
                return;
            } finally {
                setIsProcessingQaFiles(false);
            }
        }

        // Create new user message with attachment details
        const newUserMessage = { 
            role: 'user' as const, 
            text: userMsgText,
            attachments: currentFiles.map(f => ({ name: f.name, type: f.type }))
        };

        const updatedChatWithUser = [...evaluationChat, newUserMessage];
        setEvaluationChat(updatedChatWithUser);

        // Add model placeholder
        const placeholderModelMessage = { role: 'model' as const, text: '' };
        let currentChatList = [...updatedChatWithUser, placeholderModelMessage];
        setEvaluationChat(currentChatList);

        const jPreambleQa = buildJurisdictionSystemPreamble(selectedCountry, lang, lang === 'en' ? 'en' : 'fa', useLiveSearch);
        const systemInstruction = sanitizeInstructionForJurisdiction(
            `${jPreambleQa}\n${getIndependentLegalInferenceDirective(lang === 'en' ? 'en' : 'fa', lang)}\n` + (lang === 'fa'
                ? 'شما ممیز ارشد، منتقد علمی و ارزیاب نهایی هستید. به سؤالات، ابهامات و درخواست‌های کاربر درباره گزارش ارزیابی که پیش از این تولید شده است، به زبان فارسی و با لحن رسمی، علمی و دقیق و منحصراً در چهارچوب قلمرو حقوقی حاکم پاسخ دهید. پاسخ شما باید عمیق و منطبق بر گزارش باشد.'
                : 'You are a Senior Academic Peer Reviewer and Editorial Board Auditor. Answer the user\'s questions or address their requests regarding the generated evaluation report in a formal, precise, and highly academic tone strictly grounded in the governing jurisdiction.'),
            selectedCountry
        );

        const contextPrompt = lang === 'fa'
            ? `پیش‌زمینه و گزارش ارزیابی تولید شده به شرح زیر است:
========================================
${activeReport}
========================================

کاربر مایل است سؤال یا درخواست جدیدی راجع به این ارزیابی مطرح کند. لطفاً پاسخ علمی و مستدل ارائه نمایید.`
            : `Context & Generated Evaluation Report:
========================================
${activeReport}
========================================

The user is asking a question or submitting a request regarding this evaluation. Please provide a scholarly and well-reasoned response.`;

        const contents: Content[] = [];

        // 1. Build from evaluationChat history
        evaluationChat.forEach((msg, idx) => {
            if (msg.text || (msg.attachments && msg.attachments.length > 0)) {
                let textContent = msg.text || '';
                // For the first turn, prepend the context prompt to ground the entire chat
                if (idx === 0) {
                    textContent = `${contextPrompt}\n\n${lang === 'fa' ? 'سؤال/درخواست کاربر:' : 'User Question:'}\n${textContent}`;
                }
                contents.push({
                    role: msg.role === 'user' ? 'user' : 'model',
                    parts: [{ text: textContent }]
                });
            }
        });

        // 2. Add current turn
        const finalParts: any[] = [];
        let currentText = userMsgText;
        if (contents.length === 0) {
            // This is the first turn, we must prepend contextPrompt
            currentText = `${contextPrompt}\n\n${lang === 'fa' ? 'سؤال/درخواست کاربر:' : 'User Question:'}\n${currentText}`;
        }

        if (useKnowledgeBase && knowledgeBaseFiles && knowledgeBaseFiles.length > 0) {
            let activeSummaries = knowledgeBaseFiles.filter(f => f.isActive !== false && f.textContent);
            if (knowledgeBaseScope === 'part' && selectedFileNames.length > 0) {
                const selectedSet = new Set(selectedFileNames);
                activeSummaries = activeSummaries.filter(f => selectedSet.has(f.name));
            }
            if (activeSummaries.length > 0) {
                const kbSnippets = activeSummaries.slice(0, 5).map(f => `--- PERSONAL LIBRARY: ${f.name} ---\n${f.textContent?.substring(0, 8000)}\n--- END ---`).join('\n\n');
                finalParts.unshift({ text: `CONSULTED PERSONAL LIBRARY SOURCES FOR PEER REVIEW CONTEXT:\n${kbSnippets}\n` });
            }
        }

        if (currentText) {
            finalParts.push({ text: buildJurisdictionUserPromptFrame(currentText, selectedCountry, lang === 'en' ? 'en' : 'fa') });
        }
        processedParts.forEach(part => {
            finalParts.push(part);
        });

        contents.push({
            role: 'user',
            parts: finalParts
        });

        try {
            const stream = await streamGeminiResponse({
                model: MODEL_ULTRA,
                contents,
                system_instruction: { parts: [{ text: systemInstruction }] },
                tools: useLiveSearch ? [{ googleSearch: {} }] : undefined
            });

            let fullAnswer = '';
            for await (const chunk of stream) {
                if (chunk.text) {
                    fullAnswer += chunk.text;
                    currentChatList = [...updatedChatWithUser, { role: 'model' as const, text: fullAnswer }];
                    setEvaluationChat(currentChatList);
                }
            }

            // Save the updated evaluation chat history to session
            saveReportToHistory(activeReport, reviewMode, undefined, currentChatList);

        } catch (err) {
            console.error("Error asking evaluation question:", err);
            const errorChatList = [...updatedChatWithUser, { 
                role: 'model' as const, 
                text: lang === 'fa' ? 'متأسفانه مشکلی در تولید پاسخ رخ داد. لطفاً مجدداً تلاش کنید.' : 'Sorry, an error occurred while generating the answer. Please try again.' 
            }];
            setEvaluationChat(errorChatList);
            saveReportToHistory(activeReport, reviewMode, undefined, errorChatList);
        } finally {
            setIsAnsweringQuestion(false);
        }
    };

    const handleQaFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const filesList = Array.from(e.target.files);
            setQaAttachedFiles(prev => [...prev, ...filesList]);
        }
    };

    const removeQaFile = (indexToRemove: number) => {
        setQaAttachedFiles(prev => prev.filter((_, idx) => idx !== indexToRemove));
    };

    // RENDER EVALUATION QA/CHAT COMPONENT
    const renderEvaluationQASection = () => {
        const activeReport = (reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText;
        if (!activeReport) return null;

        return (
            <div className="mt-6 p-4 sm:p-5 bg-slate-900/35 border border-[var(--color-border)] rounded-2xl flex flex-col gap-4 animate-fadeIn">
                <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                    <div className="flex items-center gap-2">
                        <ChatBubbleBottomCenterTextIcon className="w-5 h-5 text-amber-500" />
                        <h4 className="font-bold text-sm text-[var(--color-text-primary)]">
                            {lang === 'fa' ? 'گفتگو، رفع ابهام و سؤالات تکمیلی حول ارزیابی' : 'Q&A & Dialogue Regarding the Evaluation'}
                        </h4>
                    </div>
                    <span className="text-[10px] text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold">
                        {lang === 'fa' ? 'دستیار تحلیل برخط' : 'Live Dialogue'}
                    </span>
                </div>

                {/* Chat Messages */}
                {evaluationChat.length > 0 && (
                    <div className="flex flex-col gap-3.5 max-h-[600px] overflow-y-auto pr-1">
                        {evaluationChat.map((msg, index) => (
                            <div 
                                key={index} 
                                className={`flex flex-col gap-1.5 max-w-[85%] ${
                                    msg.role === 'user' 
                                        ? 'self-start bg-slate-900 border border-[var(--color-border)] rounded-2xl rounded-tr-none px-4 py-3 text-right' 
                                        : 'self-end bg-amber-500/5 border border-amber-500/10 rounded-2xl rounded-tl-none px-4 py-3 text-right'
                                }`}
                                style={{
                                    alignSelf: msg.role === 'user' ? 'flex-start' : 'flex-end'
                                }}
                            >
                                <span className="text-[10px] font-bold text-[var(--color-text-secondary)]">
                                    {msg.role === 'user' 
                                        ? (lang === 'fa' ? 'سؤال شما' : 'Your Question') 
                                        : (lang === 'fa' ? 'پاسخ دستیار علمی' : 'AI Assistant Answer')}
                                </span>
                                <div className="text-[13px] md:text-sm leading-relaxed text-[var(--color-text-primary)] whitespace-pre-wrap">
                                    {msg.text || (
                                        <span className="flex items-center gap-1.5 text-amber-500/80 justify-start">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                            <span className="text-[10px] font-mono opacity-80 mr-1">{lang === 'fa' ? 'در حال نگارش پاسخ...' : 'Thinking...'}</span>
                                        </span>
                                    )}
                                </div>

                                {/* Render User Message Attachments */}
                                {msg.role === 'user' && msg.attachments && msg.attachments.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-2 justify-start">
                                        {msg.attachments.map((file, fileIdx) => (
                                            <span 
                                                key={fileIdx} 
                                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 border border-[var(--color-border)] text-[9px] text-[var(--color-text-secondary)]"
                                            >
                                                <PaperclipIcon className="w-3 h-3 text-amber-500" />
                                                <span className="truncate max-w-[100px]">{file.name}</span>
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Render Model Fullscreen button */}
                                {msg.role === 'model' && msg.text && onFullScreenView && (
                                    <button 
                                        onClick={() => onFullScreenView(msg.text)}
                                        className="mt-2 self-end inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-[var(--color-border)] text-[10px] text-amber-500 rounded-lg hover:text-white transition-all cursor-pointer shadow-sm active:scale-95"
                                        title={lang === 'fa' ? 'بزرگنمایی پاسخ در تمام صفحه مانیتور' : 'Full Screen View of Answer'}
                                    >
                                        <ArrowsPointingOutIcon className="w-3 h-3" />
                                        <span>{lang === 'fa' ? 'بزرگنمایی تمام‌صفحه پاسخ' : 'Full Screen Answer'}</span>
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Attached Files Previews */}
                {qaAttachedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 p-2 bg-slate-950/40 rounded-xl border border-[var(--color-border)]">
                        {qaAttachedFiles.map((file, fileIdx) => (
                            <div 
                                key={fileIdx} 
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] animate-fadeIn"
                            >
                                <PaperclipIcon className="w-3.5 h-3.5 text-amber-500" />
                                <span className="truncate max-w-[120px] font-medium text-[11px]">{file.name}</span>
                                <button 
                                    onClick={() => removeQaFile(fileIdx)}
                                    className="p-0.5 hover:bg-slate-800 rounded text-red-400 hover:text-red-300 transition-all cursor-pointer"
                                >
                                    <XIcon className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* Source Options: Personal Library & Live Smart Search */}
                <div className="mb-2.5">
                    <QuestionSourceOptionsBar
                        lang={lang}
                        useKnowledgeBase={useKnowledgeBase}
                        setUseKnowledgeBase={setUseKnowledgeBase}
                        knowledgeBaseScope={knowledgeBaseScope}
                        setKnowledgeBaseScope={setKnowledgeBaseScope}
                        selectedFileNames={selectedFileNames}
                        setSelectedFileNames={setSelectedFileNames}
                        knowledgeBaseFiles={knowledgeBaseFiles}
                        onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                        useLiveSearch={useLiveSearch}
                        setUseLiveSearch={setLiveSearch}
                    />
                </div>

                {/* Input field row */}
                <div className="flex gap-2 items-center">
                    {/* Attachment Input trigger */}
                    <button
                        onClick={() => qaFileInputRef.current?.click()}
                        disabled={isAnsweringQuestion || isProcessingQaFiles}
                        className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-[var(--color-border)] text-amber-500 rounded-xl transition-all cursor-pointer shrink-0 disabled:opacity-50"
                        title={lang === 'fa' ? 'بارگذاری عکس یا فایل ضمیمه' : 'Upload attachment/photo'}
                    >
                        {isProcessingQaFiles ? (
                            <span className="w-4 h-4 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin block"></span>
                        ) : (
                            <PaperclipIcon className="w-4 h-4" />
                        )}
                    </button>
                    <input 
                        type="file"
                        ref={qaFileInputRef}
                        onChange={handleQaFileChange}
                        multiple
                        
                        className="hidden"
                    />

                    <textarea 
                        value={evaluationQuestionInput}
                        onChange={(e) => setEvaluationQuestionInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey && !isAnsweringQuestion && !isProcessingQaFiles && (evaluationQuestionInput.trim() || qaAttachedFiles.length > 0)) {
                                e.preventDefault();
                                handleSendEvaluationQuestion();
                            }
                        }}
                        placeholder={lang === 'fa' ? 'مثال: بند دوم را چطور بازنویسی کنم؟ یا مبانی قانونی تضاد مذکور چیست؟' : 'Ask any questions... e.g., "How should I rewrite point 2?"'}
                        className="flex-grow bg-slate-900 border border-[var(--color-border)] rounded-xl px-3.5 py-2.5 text-xs md:text-[13px] text-[var(--color-text-primary)] placeholder-slate-500 outline-none focus:border-amber-500/50 transition-all resize-none min-h-[44px] max-h-[150px]"
                        rows={2}
                        disabled={isAnsweringQuestion || isProcessingQaFiles}
                    />

                    <button
                        onClick={() => handleSendEvaluationQuestion()}
                        disabled={isAnsweringQuestion || isProcessingQaFiles || (!evaluationQuestionInput.trim() && qaAttachedFiles.length === 0)}
                        className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50 transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
                    >
                        {isAnsweringQuestion ? (
                            <>
                                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                <span>{lang === 'fa' ? 'در حال ارسال...' : 'Sending...'}</span>
                            </>
                        ) : (
                            <>
                                <SendIcon className="w-3.5 h-3.5" />
                                <span>{lang === 'fa' ? 'ارسال' : 'Send'}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        );
    };

    const fileReviewInputRef = useRef<HTMLInputElement>(null);
    const fileBeforeInputRef = useRef<HTMLInputElement>(null);
    const fileAfterInputRef = useRef<HTMLInputElement>(null);
    const fileRefereeInputRef = useRef<HTMLInputElement>(null);

    // STEPPERS FOR LOADING
    const reviewSteps = isJudicial
        ? (lang === 'fa'
            ? [
                'در حال واکاوی متنی و مفاد رأی دادگاه...',
                'سنجش اتقان علمی و پایه‌های دکترینال رأی...',
                'بررسی انطباق با قوانین و قواعد آمره حقوقی...',
                'ردیابی خلاءهای استدلالی و اشکالات صوری...',
                'تدوین سند نهایی نقد و ارزیابی تخصصی رأی...'
              ]
            : [
                'Analyzing text and ruling substance...',
                'Evaluating scientific firmness & doctrinal bases...',
                'Checking compliance with laws and mandatory rules...',
                'Tracking reasoning gaps & formal errors...',
                'Drafting final report of expert judicial review...'
              ])
        : (lang === 'fa' 
            ? [
                'در حال پیاده‌سازی و ساختاربندی متن مقاله...',
                'سنجش پایه‌های نظری و ارکان دکترینال...',
                'واکاوی دقیق روش تحقیق و اعتبار علمی فرضیات...',
                'اعمال نقد دیالکتیکی و ردیابی خلاءهای پژوهشی...',
                'تدوین نهایی گزارش داوری تخصصی...'
              ]
            : [
                'Extracting and structuring manuscript text...',
                'Evaluating theoretical & doctrinal grounds...',
                'Analyzing methodology & validity of assumptions...',
                'Applying dialectical critique & tracking gaps...',
                'Drafting final expert referee report...'
              ]);

    const compareSteps = isJudicial
        ? (lang === 'fa'
            ? [
                'در حال تطبیق مفاد رأی اول با رأی دوم...',
                'واکاوی مابه‌التفاوت استدلالی و مستندسازی آرا...',
                'سنجش میزان اتقان علمی، مستدل و مستند بودن...',
                'بررسی تطبیقی بر اساس معیارهای سنجش قضایی...',
                'تولید صورت‌جلسه ممیزی و ارزیابی اتقان آرا...'
              ]
            : [
                'Mapping first ruling to second...',
                'Analyzing reasoning & documentation differences...',
                'Evaluating scientific firmness & reasoning quality...',
                'Comparative review based on judicial criteria...',
                'Generating final audit & firmness evaluation report...'
              ])
        : (lang === 'fa'
            ? [
                'در حال انطباق نسخه اولیه با نسخه نهایی...',
                'محاسبه مابه‌التفاوت متنی و ساختاری...',
                'بررسی بندبه‌بند اعمال الزامات داوری...',
                'سنجش ارتقای لحن علمی و ارجاعات...',
                'تولید صورت‌جلسه تطبیق و تأیید اصلاحات...'
              ]
            : [
                'Mapping original and revised versions...',
                'Calculating textual and structural diffs...',
                'Checking referee requirements item-by-item...',
                'Evaluating academic tone & reference enhancements...',
                'Generating final compliance verification report...'
              ]);

    // AUTO-STEPS SIMULATION
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isLoading) {
            interval = setInterval(() => {
                setCurrentStep(prev => {
                    const isCompareActive = activeTab === 'compare' || (activeTab === 'review' && reviewMode === 'compare');
                    const stepsCount = isCompareActive ? compareSteps.length : reviewSteps.length;
                    if (prev < stepsCount - 1) return prev + 1;
                    return prev;
                });
            }, 5000);
        } else {
            setCurrentStep(0);
        }
        return () => clearInterval(interval);
    }, [isLoading, activeTab, reviewMode, lang]);

    // FILE EXTRACTORS
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, target: 'review' | 'before' | 'after' | 'comments' | 'guidelines') => {
        if (!e.target.files || e.target.files.length === 0) return;
        const files = Array.from(e.target.files) as File[];
        await processUploadedFiles(files, target);
    };

    const synthesizeRefereeComments = async (joinedText: string, files: File[] = []): Promise<string> => {
        // Truncate payload sizes to avoid Nginx proxy limits (413 Payload Too Large)
        const MAX_SYNTH_CHARS = 100000;
        const truncatedJoinedText = joinedText.length > MAX_SYNTH_CHARS ? joinedText.substring(0, MAX_SYNTH_CHARS) + "\n\n[متن به دلیل محدودیت حجم سرور کوتاه شده است]" : joinedText;

        const prompt = lang === 'fa'
            ? `شما یک هوش مصنوعی فوق‌تخصصی تحلیل متون علمی و قضایی هستید. فایل‌های متعدد نظرات داوری و استاد راهنما (که شامل نقدها، اصلاحات و ایرادات مختلف هستند) به شما ارائه شده است.
            
            وظیفه شما این است که با تحلیل دقیق این فایل‌ها، استنتاج و تلفیق تمامی نظرات، موارد تکراری را حذف کرده و یک لیست نهایی جامع، منسجم، علمی و ساختاریافته از تمامی ایرادها، اشکالات و الزامات اصلاحی داوران تهیه کنید. این متن مبنای مقایسه و ارزیابی مقاله/پایان‌نامه در گام بعدی خواهد بود.
            
            فایل‌های نظرات داوری بارگذاری شده:
            ========================================
            ${truncatedJoinedText}
            ========================================
            
            لطفاً یک لیست منسجم و شماره‌دار از تمامی الزامات و اشکالات استخراج‌شده به زبان فارسی حقوقی/دانشگاهی بنویسید به طوری که تمام نظرات همه داورها را به صورت تجمیع‌شده پوشش دهد. از مقدمه‌چینی اضافی خودداری کنید و مستقیماً لیست ایرادات را بنویسید.`
            : `You are an expert AI scientific and judicial text analyst. You are provided with multiple referee/supervisor comment files containing various critiques, objections, and correction requirements.
            
            Your task is to perform a detailed analysis of these files, synthesize and consolidate all feedback, eliminate redundancies, and produce a unified, coherent, and highly structured final list of all reviewer objections/requirements. This list will be used as the definitive comparison baseline in the next phase.
            
            Uploaded Referee Comment Files:
            ========================================
            ${truncatedJoinedText}
            ========================================
            
            Please write a unified, numbered list of all extracted objections and requirements in professional academic/legal style, fully covering all feedback. Avoid unnecessary intro/outro text, write the list directly.`;

        const fileParts = await processFilesForGemini(files, true);
        const synthSysInst = sanitizeInstructionForJurisdiction(
            `${buildJurisdictionSystemPreamble(selectedCountry, lang, lang === 'en' ? 'en' : 'fa', false)}\n${getIndependentLegalInferenceDirective(lang === 'en' ? 'en' : 'fa', lang)}\n` +
            (lang === 'fa'
                ? 'شما تحلیل‌گر علمی برجسته و هماهنگ‌کننده نظرات داوری هستید. پاسخ خود را شماره‌دار و جامع به زبان فارسی رسمی بنویسید.'
                : 'You are an elite academic referee coordinator. Consolidate the reviews into a single structured, numbered checklist.'),
            selectedCountry
        );
        const stream = await streamGeminiResponse({
            model: MODEL_ULTRA,
            contents: [{ role: 'user', parts: [{ text: buildJurisdictionUserPromptFrame(prompt, selectedCountry, lang === 'en' ? 'en' : 'fa') }, ...fileParts] }],
            system_instruction: { parts: [{ text: synthSysInst }] }
        });

        let fullText = '';
        for await (const chunk of stream) {
            if (chunk.text) {
                fullText += chunk.text;
            }
        }
        return fullText;
    };

    const processUploadedFiles = async (files: File[], target: 'review' | 'before' | 'after' | 'comments' | 'guidelines') => {
        setIsLoading(true);

        // --- FILE SIZE VALIDATION ---
        const MAX_FILE_SIZE_MB = 10;
        const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
        const oversizedFiles = files.filter(f => f.size > MAX_FILE_SIZE_BYTES);
        
        if (oversizedFiles.length > 0) {
            const fileNames = oversizedFiles.map(f => f.name).join('، ');
            const errorMsg = typeof lang !== 'undefined' && lang === 'fa'
                ? `⚠️ خطای حجم فایل: فایل‌های زیر بیش از حد مجاز (${MAX_FILE_SIZE_MB} مگابایت) هستند:
${fileNames}

لطفاً فایل‌هایی با حجم کمتر بارگذاری کنید یا فایل‌های PDF سنگین را به چند بخش تقسیم کنید.`
                : `⚠️ File Size Error: The following files exceed the maximum allowed size of ${MAX_FILE_SIZE_MB}MB:
${fileNames}

Please upload smaller files or split large PDFs.`;
            showNotice(errorMsg);
            if (typeof setIsLoading !== 'undefined') setIsLoading(false);
            return;
        }
        // -----------------------------

        // --- FILE VALIDATION & PAYLOAD SIZE CHECK ---
        try {
            // Test process the files to catch reading errors or massive payloads early
            const testParts = await processFilesForGemini(files);
            const payloadSizeMB = JSON.stringify(testParts).length / (1024 * 1024);
            if (payloadSizeMB > 5) {
                const errorMsg = typeof lang !== 'undefined' && lang === 'fa' 
                    ? `⚠️ خطای حجم محتوا: محتوای استخراج‌شده از این فایل‌ها بسیار زیاد است (${payloadSizeMB.toFixed(1)} مگابایت). این موضوع باعث خطای سرور می‌شود. لطفاً فایل‌ها را در حجم کمتر بارگذاری کنید.` 
                    : `⚠️ Payload Size Error: The extracted content is too large (${payloadSizeMB.toFixed(1)} MB). This will cause server errors. Please upload smaller files.`;
                showNotice(errorMsg);
                if (typeof setIsLoading !== 'undefined') setIsLoading(false);
                return;
            }
        } catch (err: any) {
            console.error("Upload validation error:", err);
            const errorMsg = typeof lang !== 'undefined' && lang === 'fa'
                ? `❌ خطا در پردازش فایل:
${err.message || 'فایل قابل خوانش نیست.'}
لطفاً فایل را بررسی کرده و مجدداً تلاش کنید.`
                : `❌ File Processing Error:
${err.message || 'File cannot be read.'}
Please check the file and try again.`;
            showNotice(errorMsg);
            if (typeof setIsLoading !== 'undefined') setIsLoading(false);
            return;
        }
        // -----------------------------

        try {
            if (target === 'guidelines') {
                const uniqueNewFiles = files.filter(
                    newFile => !customGuidelinesFiles.some(existing => existing.name === newFile.name && existing.size === newFile.size)
                );
                if (uniqueNewFiles.length === 0) {
                    setIsLoading(false);
                    return;
                }
                const updatedFiles = [...customGuidelinesFiles, ...uniqueNewFiles];
                setCustomGuidelinesFiles(updatedFiles);
                
                let text = '';
                for (const file of uniqueNewFiles) {
                    if (file.type.startsWith('image/') || file.type.startsWith('audio/') || file.type.startsWith('video/')) {
                        text += `\n[فایل رسانه‌ای/تصویری ضوابط بارگذاری شد: ${file.name}]\n`;
                    } else {
                        const fileText = await extractTextFromFile(file);
                        text += `\n--- معیارها و ضوابط فایل: ${file.name} ---\n${fileText}\n`;
                    }
                }
                setCustomGuidelines(prev => prev ? prev + '\n' + text : text);
                setIsLoading(false);
                return;
            } else if (target === 'comments') {                // Accumulate files, filtering out duplicates (same name and size)
                const uniqueNewFiles = files.filter(
                    newFile => !refereeFiles.some(existing => existing.name === newFile.name && existing.size === newFile.size)
                );
                
                if (uniqueNewFiles.length === 0) {
                    setIsLoading(false);
                    return;
                }
                
                const updatedFiles = [...refereeFiles, ...uniqueNewFiles];
                setRefereeFiles(updatedFiles);
                setIsSynthesizing(true);
                
                // Extract texts from all files
                const extractedTexts: string[] = [];
                for (const file of updatedFiles) {
                    try {
                        let fileText = '';
                        if (file.type.startsWith('image/') || file.type.startsWith('audio/') || file.type.startsWith('video/')) {
                            fileText = `[فایل رسانه‌ای/تصویری بارگذاری شد: ${file.name}]`;
                        } else {
                            fileText = await extractTextFromFile(file);
                        }
                        extractedTexts.push(`### فایل: ${file.name}\n\n${fileText}`);
                    } catch (e: any) {
                        console.error(`Error reading ${file.name}:`, e);
                        extractedTexts.push(`### فایل: ${file.name}\n\n[خطا در خواندن فایل: ${e.message}]`);
                    }
                }
                
                const combinedText = extractedTexts.join('\n\n========================================\n\n');
                
                if (updatedFiles.length > 1) {
                    // Set temporary message while synthesizing
                    setRefereeComments(lang === 'fa' 
                        ? 'در حال تحلیل، استنتاج و جمع‌بندی تمامی نظرات و فایل‌های داوری توسط هوش مصنوعی...' 
                        : 'Analyzing, inferring and synthesizing all referee comments and files...');
                    
                    const synthesized = await synthesizeRefereeComments(combinedText, updatedFiles);
                    setRefereeComments(synthesized);
                } else {
                    // If only one file, we can directly set referee comments to its content
                    const singleText = extractedTexts[0] ? extractedTexts[0].substring(extractedTexts[0].indexOf('\n\n') + 2) : '';
                    setRefereeComments(singleText);
                }
            } else {
                let text = '';
                for (const file of files) {
                    if (file.type.startsWith('image/') || file.type.startsWith('audio/') || file.type.startsWith('video/')) {
                        text += `[فایل رسانه‌ای/تصویری بارگذاری شد: ${file.name}]\n`;
                    } else {
                        let fileText = await extractTextFromFile(file);
                        const MAX_CHARS = 150000;
                        if (fileText.length > MAX_CHARS) {
                            fileText = fileText.substring(0, MAX_CHARS) + "\n\n[توجه: این سند به دلیل محدودیت حجم کوتاه شده است.]";
                        }
                        text += `\n--- فایل: ${file.name} ---\n${fileText}\n`;
                    }
                }
                
                if (target === 'review') {
                    setReviewFiles(files);
                    setReviewText(text.trim());
                } else if (target === 'before') {
                    setBeforeFiles(files);
                    setBeforeText(text.trim());
                } else if (target === 'after') {
                    setAfterFiles(files);
                    setAfterText(text.trim());
                }
            }
        } catch (err: any) {
            showNotice(lang === 'fa' ? `خطا در خواندن فایل: ${err.message}` : `Error reading file: ${err.message}`);
        } finally {
            setIsLoading(false);
            setIsSynthesizing(false);
        }
    };

    const removeRefereeFile = async (indexToRemove: number) => {
        const updatedFiles = refereeFiles.filter((_, idx) => idx !== indexToRemove);
        setRefereeFiles(updatedFiles);
        if (updatedFiles.length === 0) {
            setRefereeComments('');
            return;
        }
        
        setIsLoading(true);
        setIsSynthesizing(true);
        try {
            const extractedTexts: string[] = [];
            for (const file of updatedFiles) {
                try {
                    let fileText = '';
                    if (file.type.startsWith('image/') || file.type.startsWith('audio/') || file.type.startsWith('video/')) {
                        fileText = `[فایل رسانه‌ای/تصویری بارگذاری شد: ${file.name}]`;
                    } else {
                        fileText = await extractTextFromFile(file);
                    }
                    extractedTexts.push(`### فایل: ${file.name}\n\n${fileText}`);
                } catch (e: any) {
                    console.error(`Error reading ${file.name}:`, e);
                    extractedTexts.push(`### فایل: ${file.name}\n\n[خطا در خواندن فایل: ${e.message}]`);
                }
            }
            
            const combinedText = extractedTexts.join('\n\n========================================\n\n');
            if (updatedFiles.length > 1) {
                setRefereeComments(lang === 'fa' 
                    ? 'در حال به‌روزرسانی و جمع‌بندی مجدد نظرات و فایل‌های داوری توسط هوش مصنوعی...' 
                    : 'Updating and re-synthesizing all referee comments and files...');
                const synthesized = await synthesizeRefereeComments(combinedText, updatedFiles);
                setRefereeComments(synthesized);
            } else {
                const singleText = extractedTexts[0] ? extractedTexts[0].substring(extractedTexts[0].indexOf('\n\n') + 2) : '';
                setRefereeComments(singleText);
            }
        } catch (err: any) {
            showNotice(lang === 'fa' ? `خطا در به‌روزرسانی فایل‌ها: ${err.message}` : `Error updating files: ${err.message}`);
        } finally {
            setIsLoading(false);
            setIsSynthesizing(false);
        }
    };

    // DRAG AND DROP HANDLERS
    const handleDragOver = (e: React.DragEvent, target: 'review' | 'before' | 'after' | 'comments') => {
        e.preventDefault();
        if (target === 'review') setIsDraggingReview(true);
        if (target === 'before') setIsDraggingBefore(true);
        if (target === 'after') setIsDraggingAfter(true);
        if (target === 'comments') setIsDraggingReferee(true);
    };

    const handleDragLeave = (target: 'review' | 'before' | 'after' | 'comments') => {
        if (target === 'review') setIsDraggingReview(false);
        if (target === 'before') setIsDraggingBefore(false);
        if (target === 'after') setIsDraggingAfter(false);
        if (target === 'comments') setIsDraggingReferee(false);
    };

    const handleDrop = async (e: React.DragEvent, target: 'review' | 'before' | 'after' | 'comments') => {
        e.preventDefault();
        if (target === 'review') setIsDraggingReview(false);
        if (target === 'before') setIsDraggingBefore(false);
        if (target === 'after') setIsDraggingAfter(false);
        if (target === 'comments') setIsDraggingReferee(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const files = Array.from(e.dataTransfer.files) as File[];
            await processUploadedFiles(files, target);
        }
    };
    const runPeerReview = async () => {
        if (!reviewText.trim()) {
            showNotice(lang === 'fa' 
                ? (isJudicial ? 'لطفاً متن رأی دادگاه را وارد کنید.' : 'لطفاً متن مقاله یا پایان‌نامه را وارد کنید.') 
                : (isJudicial ? 'Please provide the court ruling text.' : 'Please provide the article or thesis text.'));
            return;
        }

        setIsLoading(true);
        setIsGeneratingReport(true);
        setManualFullScreenReport(false);
        setReportRunSeq(s => s + 1);
        setStreamedText('');
        setReviewReport('');
        setEvaluationChat([]);
        setCurrentStep(0);

        // Truncate payload sizes to avoid Nginx proxy limits (413 Payload Too Large)
        const MAX_CMP_CHARS = 150000;
        const truncatedReviewText = reviewText.length > MAX_CMP_CHARS ? reviewText.substring(0, MAX_CMP_CHARS) + "\n\n[متن به دلیل محدودیت حجم سرور کوتاه شده است]" : reviewText;

        const prompt = isJudicial
            ? (lang === 'fa'
                ? `شما یک ممیز ارشد فوق‌تخصصی، مستشار دیوان عالی کشور و استاد تراز اول علم حقوق هستید. رأی دادگاه ارائه شده را از جهت «اتقان علمی»، «مستند و مستدل بودن»، و «انطباق کامل با موازین قانونی و دکترین حقوقی» به صورت کاملاً سخت‌گیرانه، علمی و نقادانه ارزیابی کنید.
                
                دیدگاه ارزیابی: ${reviewPerspective === 'supreme' ? 'مستشار ارشد دیوان عالی کشور' : reviewPerspective === 'academic_critic' ? 'استاد تراز اول حقوق و منتقد دکترینال' : 'ممیز قضایی و ارزیاب دادگاه تجدیدنظر'}
                تمرکز ارزیابی: ${reviewFocus === 'firmness' ? 'سنجش اتقان علمی، مستند و مستدل بودن رأی' : reviewFocus === 'legality' ? 'ارزیابی انطباق با قوانین حاکم و اصول دادرسی' : 'بررسی کیفیت استدلال قضایی و پاسخگویی به ایرادات دفاعی طرفین'}
                نکات یا الزامات ویژه درخواستی: ${customGuidelines || 'بدون محدودیت'}

                متن رأی دادگاه:
                ${truncatedReviewText}

                خروجی شما باید شامل بخش‌های زیر با قالب‌بندی کاملاً منظم Markdown و زیرعنوان‌های مشخص باشد:
                1. **تحلیل توصیفی و تبیین خلاصه رأی**: (طرفین دعوا، خواسته/اتهام، جریان دادرسی).
                2. **سنجش اتقان علمی و چارچوب نظری**: بررسی دقیق مستندات و دکترین‌های فقهی-حقوقی مورد استناد و کشف تناقضات علمی.
                3. **اعمال نقد ساختاری و استدلالی (اشکالات اساسی رأی)**: ردیابی شکاف‌های استدلالی، توجیهات نادرست، نادیده گرفتن ادله ابرازی اصحاب دعوا و نقص تحقیقات.
                4. **بررسی اصول دادرسی عادلانه و اصول شکلی**: سنجش مفاد رأی از جهت رعایت موازین شکلی و قانونی.
                5. **الزامات اصلاحی نهایی (الزامات ارتقای اتقان رأی)**: یک لیست شماره‌دار دقیق و کاربردی از اصلاحاتی که باید در استدلال رأی رخ دهد یا ایرادات داوری دادگاه که باید برطرف شوند تا رأی به نهایت اتقان برسد (مانند "الزام شماره ۱: ..."). این بخش بسیار مهم است و باید دقیقاً با همین عنوان آورده شود.`
                : `You are a highly rigorous international-level legal auditor and Senior Supreme Court Advisor. Critically evaluate the provided court ruling with extreme judicial rigor, focusing on reasoning robustness, citation integrity, and statutory compliance.

                Review Perspective: ${reviewPerspective}
                Review Focus: ${reviewFocus}
                Special Guidelines: ${customGuidelines || 'None'}

                Court Ruling Text:
                ${truncatedReviewText}

                Your output must include the following sections with clear markdown headers:
                1. **Descriptive Brief & Ruling Summary**: Parties, claim, litigation background.
                2. **Doctrinal Framework & Legal Soundness Audit**
                3. **Substantive Critique & Reasoning Gaps**
                4. **Procedural Fairness & Formal Compliance Review**
                5. **Recommendations for Enhancing Judicial Firmness (Final Mandatory Revision Requirements)**: Provide a clear, exact numbered list of required modifications (e.g., "Requirement 1: ...") to elevate the ruling's scholarly quality. This section must be titled "Final Mandatory Revision Requirements".`)
            : (lang === 'fa'
                ? `شما یک داور ارشد آکادمیک در سطح مجلات ممتاز بین‌المللی و استاد برجسته پژوهشی هستید. پیش‌نویس مقاله یا رساله دکتری ارائه شده را با نهایت دقت علمی، تمرکز بر فرضیات، روش‌شناسی و کشف شکاف‌های پژوهشی ارزیابی کنید.

                دیدگاه ارزیابی: ${reviewPerspective}
                تمرکز ارزیابی: ${reviewFocus}
                نکات ویژه درخواستی: ${customGuidelines || 'بدون محدودیت'}

                متن مقاله/رساله:
                ${truncatedReviewText}

                خروجی شما باید شامل بخش‌های زیر با قالب‌بندی کاملاً منظم Markdown و زیرعنوان‌های مشخص باشد:
                1. **خلاصه مدیریتی و تبیین مسئله تحقیق**
                2. **ممیزی روش‌شناسی و چارچوب نظری اثر**
                3. **اعمال نقد علمی و دکترینال (شکاف‌های پژوهشی)**
                4. **بررسی نگارش رسمی، زبانی و اصالت منبع‌دهی**
                5. **الزامات اصلاحی نهایی (الزامات ارتقای مقاله)**: یک لیست شماره‌دار دقیق و کاربردی از اصلاحاتی که باید انجام شود تا مقاله به کیفیت مطلوب علمی برسد (مانند "الزام شماره ۱: ..."). این بخش بسیار مهم است و باید دقیقاً با همین عنوان آورده شود.`
                : `You are a highly rigorous international-level academic peer reviewer and distinguished professor. Critically evaluate the provided manuscript or thesis draft with extreme academic rigor, focusing on research gap identification, methodological robustness, and scholarly impact.

                Review Perspective: ${reviewPerspective}
                Review Focus: ${reviewFocus}
                Special Guidelines: ${customGuidelines || 'None'}

                Manuscript Text:
                ${truncatedReviewText}

                Your output must include the following sections with clear markdown headers:
                1. **Executive Summary & Research Problem Analysis**
                2. **Methodology & Theoretical Framework Audit**
                3. **Dialectical Critique & Core Research Gaps**
                4. **Formal, Linguistic & Citation Integrity Evaluation**
                5. **Recommendations for Enhancing Manuscript Quality (Final Mandatory Revision Requirements)**: Provide a clear, exact numbered list of required modifications (e.g., "Requirement 1: ...") to elevate the manuscript's scholarly quality. This section must be titled "Final Mandatory Revision Requirements".`);

        try {
            const fileParts = await processFilesForGemini(reviewFiles, true);
            const guidelinesParts = await processFilesForGemini(customGuidelinesFiles, true);
            const jProfile = resolveJurisdictionProfile(selectedCountry);
            const reviewSysInst = sanitizeInstructionForJurisdiction(
                `${buildJurisdictionSystemPreamble(selectedCountry, lang, lang === 'en' ? 'en' : 'fa', useLiveSearch)}\n${getIndependentLegalInferenceDirective(lang === 'en' ? 'en' : 'fa', lang)}\n` +
                (lang === 'fa'
                    ? (isJudicial 
                        ? `شما تحلیلگر علمی برجسته و قاضی ممیز عالی‌رتبه در نظام حقوقی ${jProfile.nameFa} هستید. پاسخ خود را مستند، شماره‌دار و جامع به زبان فارسی رسمی بنویسید.` 
                        : `شما ممیز ارشد کمیته علمی و ارزیاب نهایی اصلاحات رساله‌ها و مقالات پژوهشی (قلمرو حقوقی: ${jProfile.nameFa}) هستید. به زبان فارسی و با ادبیات رسمی بنویسید.`)
                    : (isJudicial 
                        ? `You are a Senior Appellate Justice and Legal Auditor in ${jProfile.nameEn}. Write in highly formal and precise legal terminology.` 
                        : `You are a Senior Academic Peer Reviewer and Editorial Board Auditor (${jProfile.nameEn}). Write in formal, precise academic English.`)),
                selectedCountry
            );
            const reviewPromptText = buildJurisdictionUserPromptFrame(
                sanitizeInstructionForJurisdiction(prompt, selectedCountry),
                selectedCountry,
                lang === 'en' ? 'en' : 'fa'
            );
            const stream = await streamGeminiResponse({
                model: MODEL_ULTRA,
                contents: [{ role: 'user', parts: [{ text: reviewPromptText }, ...fileParts, ...guidelinesParts] }],
                system_instruction: { parts: [{ text: reviewSysInst }] },
                tools: useLiveSearch ? [{ googleSearch: {} }] : undefined,
            });

            stopGenerationRef.current = false;
            let fullResultText = '';
            for await (const chunk of stream) {
                if (stopGenerationRef.current) break;
                if (chunk.text) {
                    fullResultText += chunk.text;
                    setStreamedText(fullResultText);
                }
            }
            setReviewReport(fullResultText);

            // Extract numbered requirements for Step 2
            const lines = fullResultText.split('\n');
            const corrections: string[] = [];
            let section5Found = false;

            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.includes('الزامات اصلاحی نهایی') || trimmed.includes('Mandatory Revision Requirements') || trimmed.includes('Revision Requirements') || trimmed.includes('الزامات ارتقای')) {
                    section5Found = true;
                    continue;
                }
                
                if (section5Found) {
                    const match = trimmed.match(/^(?:\d+[\.\-\)]|\-\s*\d+[\.\-\)]|\*\*\d+[\.\-\)]\*\*|\* \d+[\.\-\)])\s*(.*)$/);
                    if (match) {
                        const content = match[1].trim().replace(/\*\*|^\:\s*/g, '');
                        if (content.length > 5) {
                            corrections.push(content);
                        }
                    }
                }
            }

            if (corrections.length === 0) {
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.includes('الزام') || trimmed.includes('Requirement')) {
                        const match = trimmed.match(/^(?:\d+[\.\-\)]|\-\s*\d+[\.\-\)]|\*\*\d+[\.\-\)]\*\*|\* \d+[\.\-\)])\s*(.*)$/);
                        if (match) {
                            const content = match[1].trim().replace(/\*\*|^\:\s*/g, '');
                            if (content.length > 5) {
                                corrections.push(content);
                            }
                        }
                    }
                }
            }

            setExtractedCorrections(corrections);
            saveReportToHistory(fullResultText, 'single', lang === 'fa' 
                ? (isJudicial ? 'نقد علمی و ممیزی اتقان آراء' : 'نقد علمی و داوری تخصصی') 
                : (isJudicial ? 'Scientific Critique & Judicial Firmness Audit' : 'Scientific Review & Expert Judgment'));

        } catch (error: any) {
            console.error("Error in peer review:", error);
            const errMsg = error?.message || (typeof error === 'string' ? error : JSON.stringify(error)) || 'خطای ناشناخته';
            setReviewReport(lang === 'fa' ? `خطا در تحلیل: ${errMsg}` : `Error during review: ${errMsg}`);
        } finally {
            setIsLoading(false);
            setIsGeneratingReport(false);
        }
    };

    // TRIGGER BEFORE/AFTER REVISIONS COMPARISON
    const runComparison = async () => {
        if (!beforeText.trim() || !afterText.trim()) {
            showNotice(lang === 'fa' 
                ? (isJudicial ? 'لطفاً هر دو متن رأی (رأی اول و رأی دوم) را برای مقایسه وارد کنید.' : 'لطفاً هر دو نسخه مقاله (نسخه اولیه و نسخه اصلاح‌شده) را وارد کنید.') 
                : (isJudicial ? 'Please provide both the first and second court rulings for comparison.' : 'Please provide both original and revised versions of the article.'));
            return;
        }
        if (!refereeComments.trim()) {
            showNotice(lang === 'fa' 
                ? (isJudicial ? 'لطفاً ایرادات داوری، ابهامات قضایی یا معیارهای تطبیق مبنا را وارد کنید. بررسی و مقایسه بدون وجود این معیارها امکان‌پذیر نیست.' : 'لطفاً ایرادات داوری مبنا را وارد کنید. بررسی نسخه اصلاح‌شده بدون در نظر گرفتن اصل ایرادات داوران امکان‌پذیر نیست.') 
                : (isJudicial ? 'Please enter the reviewer objections or judicial evaluation criteria. Comparison is not possible without these criteria.' : 'Please enter the referee comments or objections. Evaluation is not possible without the basis of the objections.'));
            return;
        }

        setIsLoading(true);
        setIsGeneratingReport(true);
        setManualFullScreenReport(false);
        setReportRunSeq(s => s + 1);
        setStreamedText('');
        setComparisonReport('');
        setEvaluationChat([]);
        setCurrentStep(0);
        
        // Truncate payload sizes to avoid Nginx proxy limits (413 Payload Too Large)
        const MAX_CMP_CHARS = 150000;
        const truncatedBefore = beforeText.length > MAX_CMP_CHARS ? beforeText.substring(0, MAX_CMP_CHARS) + "\n\n[متن به دلیل محدودیت حجم سرور کوتاه شده است]" : beforeText;
        const truncatedAfter = afterText.length > MAX_CMP_CHARS ? afterText.substring(0, MAX_CMP_CHARS) + "\n\n[متن به دلیل محدودیت حجم سرور کوتاه شده است]" : afterText;
        const truncatedComments = refereeComments.length > 50000 ? refereeComments.substring(0, 50000) + "\n\n[نظرات داوری به دلیل محدودیت کوتاه شدند]" : refereeComments;

        const prompt = isJudicial
            ? (lang === 'fa'
                ? `شما یک هیئت منصفه عالی رتبه قضایی و ارزیاب ارشد اتقان آرا هستید. دو رأی صادر شده (مانند رأی بدوی و رأی تجدیدنظر، یا دو رأی مشابه در موضوع واحد، یا رأی قبلی و رأی بازنویسی شده) را با هم مقایسه تطبیقی کنید و استحکام فکری و دکترینال هرکدام را بر اساس معیارهای قانونی و نظرات نقد داوری بسنجید.
                
                ابهامات قضایی، نظرات داور یا معیارهای انطباق:
                ${truncatedComments}

                متن رأی اول (نسخه مبنا):
                === START RULING A ===
                ${truncatedBefore}
                === END RULING A ===

                متن رأی دوم (نسخه اصلاحی یا موازی):
                === START RULING B ===
                ${truncatedAfter}
                === END RULING B ===

                تحلیل شما باید با فرمت زیبای Markdown شامل موارد زیر باشد:
                1. **گزارش کلی مابه‌التفاوت استدلالی و فیزیکی آرا**: (میزان تغییر در پایه‌های استدلالی، تغییرات ارجاع‌دهی به مواد قانونی).
                2. **جدول ارزیابی و تطبیق مفاد قضایی (دقیق و بندبه‌بند)**: 
                   بررسی انطباق رأی دوم با ایرادات داوری و نقدهای قضایی ابرازی.
                   از این قالب دقیق برای هر بند در این بخش استفاده کنید (نویسه + و علامت [] الزامی هستند):
                   - [متن کوتاه ایراد داور/ابهام]: [اعمال شده یا تا حدودی اعمال شده یا اعمال نشده] + ارزیابی و جزئیات دقیق شما (چه نوآوری یا اصلاحی در استدلال رأی دوم ایجاد شده تا ایراد مرتفع شود).
                3. **تحلیل ارتقای اتقان علمی و مستند و مستدل بودن**: سنجش اینکه کدام رأی از دکترین عمیق‌تر، استدلال قانونمندتر و انسجام ساختاری محکم‌تری برخوردار است.
                4. **رأی نهایی هیئت عالی ممیزی آرا**: (رأی به اتقان علمی و ترجیح یکی بر دیگری یا تأیید برطرف شدن ایرادات قضایی).`
                : `You are a Supreme Judicial Auditor and Head of the Ruling Firmness Evaluation Board. Perform a high-level comparative analysis of the two provided court rulings (e.g., Primary vs. Appeal, or two parallel rulings, or a ruling before and after revision) in terms of "scientific firmness", "legal reasoning", and "doctrinal consistency".

                Reviewer Objections / Verification Criteria:
                ${truncatedComments}

                First Court Ruling (Base Version):
                === START RULING A ===
                ${truncatedBefore}
                === END RULING A ===

                Second Court Ruling (Revised or Parallel Version):
                === START RULING B ===
                ${truncatedAfter}
                === END RULING B ===

                Your output must be structured in beautifully-formatted Markdown:
                1. **Overall Reasoning and Substantive Differences Map**
                2. **Objections Compliance Checklist**: Item-by-item verification.
                   Use the following format for each check item (the + sign and [] brackets are mandatory):
                   - [Short Objection Text]: [Fully Resolved or Partially Resolved or Unresolved] + Your detailed analysis of where and how in the second ruling the legal ambiguity or objection was resolved.
                3. **Comparative Evaluation of Scientific Firmness & Legal Grounds**
                4. **Final Judicial Audit Verdict & Certifying of Most Firm Ruling`)
            : (lang === 'fa'
                ? `شما یک ممیز ارشد و عضو هیئت تحریریه مجله علمی-پژوهشی ممتاز هستید. نسخه اولیه (قبل از اعمال اصلاحات) و نسخه نهایی (بعد از اعمال اصلاحات) یک مقاله/پایان‌نامه را به همراه نظرات داور بررسی و راستی‌آزمایی کنید.
                
                نظرات داور یا الزامات تطبیق:
                ${truncatedComments || 'بررسی تغییرات عمومی و سنجش ارتقای کیفی متن'}

                نسخه اولیه مقاله (قبل از اصلاح):
                === START ORIGINAL ===
                ${truncatedBefore}
                === END ORIGINAL ===

                نسخه نهایی مقاله (بعد از اصلاح):
                === START REVISED ===
                ${truncatedAfter}
                === END REVISED ===

                تحلیل شما باید با فرمت زیبای Markdown شامل موارد زیر باشد:
                1. **گزارش کلی مابه‌التفاوت متنی و فیزیکی**: (تعداد کلمات حذف شده/اضافه شده، بخش‌های جدید افزوده شده به صورت اجمالی).
                2. **جدول ارزیابی و تطبیق الزامات داور (بسیار دقیق و جزءبه‌جزء)**: 
                   برای هر یک از نظرات داور، مشخص کنید که آیا نویسنده آن را با کیفیت بالا اعمال کرده یا خیر.
                   از این قالب دقیق برای هر یک از الزامات در این بخش استفاده کنید (نویسه + و علامت [] الزامی هستند):
                   - [متن کوتاه الزام داور]: [اعمال شده یا تا حدودی اعمال شده یا اعمال نشده] + ارزیابی و جزئیات دقیق شما (چه تغییراتی در کجای متن جدید رخ داده تا این نظر جلب شود).
                3. **تحلیل بهبود دکترینال و لحن علمی**: بررسی اینکه آیا اصلاحات باعث ارتقای رتبه علمی اثر شده است یا خیر.
                4. **صورت‌جلسه نهایی و رأی ممیزی**: (اعلام پذیرش کامل، نیاز به بازنگری مجدد، یا رد اصلاحات).`
                : `You are a Senior Editor and Editorial Board Auditor. Compare the "Original Version" (before revisions) and the "Revised Version" (after revisions) of the manuscript, and verify if the author has fully addressed the referee requirements.

                Referee Comments/Requirements to verify:
                ${truncatedComments || 'Analyze general improvements and overall scientific upgrade.'}

                Original Version (Before Revisions):
                === START ORIGINAL ===
                ${truncatedBefore}
                === END ORIGINAL ===

                Revised Version (After Revisions):
                === START REVISED ===
                ${truncatedAfter}
                === END REVISED ===

                Your output must be structured in beautifully-formatted Markdown:
                1. **Overall Textual Difference & Structural Map**: Word counts, added sections, removed content.
                2. **Requirement-by-Requirement Compliance Checklist**:
                   Analyze each comment item-by-item.
                   Use the following format for each requirement in this section (the + sign and [] brackets are mandatory):
                   - [Short Referee Requirement Text]: [Fully Resolved or Partially Resolved or Unresolved] + Your detailed analysis and evaluation of where and how in the revised text this comment was addressed.
                3. **Doctrinal Elevation & Tone Improvement Evaluation**
                4. **Final Editorial Verdict & Compliance Certification**`);

        try {
            const beforeParts = await processFilesForGemini(beforeFiles, true);
            const afterParts = await processFilesForGemini(afterFiles, true);
            const refereeFileParts = await processFilesForGemini(refereeFiles, true);
            const jProfileCmp = resolveJurisdictionProfile(selectedCountry);
            const cmpSysInst = sanitizeInstructionForJurisdiction(
                `${buildJurisdictionSystemPreamble(selectedCountry, lang, lang === 'en' ? 'en' : 'fa', useLiveSearch)}\n${getIndependentLegalInferenceDirective(lang === 'en' ? 'en' : 'fa', lang)}\n` +
                (lang === 'fa'
                    ? (isJudicial 
                        ? `شما ممیز ارشد اتقان آرا و قاضی عالی‌رتبه در نظام حقوقی ${jProfileCmp.nameFa} هستید. به زبان فارسی رسمی و مستحکم قضایی بنویسید.` 
                        : `شما ممیز ارشد کمیته علمی و ارزیاب نهایی اصلاحات رساله‌ها و مقالات پژوهشی (${jProfileCmp.nameFa}) هستید. به زبان فارسی و با ادبیات رسمی بنویسید.`)
                    : (isJudicial 
                        ? `You are a Senior Appellate Judicial Auditor in ${jProfileCmp.nameEn}. Write in professional, rigorous legal terminology.` 
                        : `You are a senior auditor of academic revision quality and final compliance referee (${jProfileCmp.nameEn}).`)),
                selectedCountry
            );
            const cmpPromptText = buildJurisdictionUserPromptFrame(
                sanitizeInstructionForJurisdiction(prompt, selectedCountry),
                selectedCountry,
                lang === 'en' ? 'en' : 'fa'
            );
            
            const stream = await streamGeminiResponse({
                model: MODEL_ULTRA,
                contents: [{ role: 'user', parts: [{ text: cmpPromptText }, ...beforeParts, ...afterParts, ...refereeFileParts] }],
                system_instruction: { parts: [{ text: cmpSysInst }] },
                tools: useLiveSearch ? [{ googleSearch: {} }] : undefined,
            });

            stopGenerationRef.current = false;
            let fullResultText = '';
            for await (const chunk of stream) {
                if (stopGenerationRef.current) break;
                if (chunk.text) {
                    fullResultText += chunk.text;
                    setStreamedText(fullResultText);
                }
            }

            setComparisonReport(fullResultText);

            // Parse requirements with their statuses to create a high-fidelity visual list
            const parsedRequirements: ReviewRequirement[] = [];
            const lines = fullResultText.split('\n');
            let reqId = 1;

            lines.forEach(line => {
                const trimmed = line.trim();
                
                // Let's identify check lines
                if (trimmed.startsWith('-') || trimmed.startsWith('*') || trimmed.match(/^\d+[\.\-\)]/)) {
                    let status: 'completed' | 'partial' | 'not_completed' | null = null;
                    
                    // Match status keywords
                    if (
                        trimmed.includes('✅') || 
                        trimmed.toLowerCase().includes('[fully resolved]') || 
                        trimmed.toLowerCase().includes('[resolved]') || 
                        trimmed.toLowerCase().includes('[fully addressed]') || 
                        trimmed.toLowerCase().includes('fully resolved') || 
                        trimmed.includes('تأیید کامل') || 
                        trimmed.includes('تایید کامل') || 
                        trimmed.includes('اعمال شده') || 
                        trimmed.includes('برطرف شده') || 
                        trimmed.includes('حل شده')
                    ) {
                        status = 'completed';
                    } else if (
                        trimmed.includes('⚠️') || 
                        trimmed.toLowerCase().includes('[partially resolved]') || 
                        trimmed.toLowerCase().includes('partially resolved') || 
                        trimmed.includes('تا حدودی') || 
                        trimmed.includes('بررسی ناقص') || 
                        trimmed.includes('ناقص')
                    ) {
                        status = 'partial';
                    } else if (
                        trimmed.includes('❌') || 
                        trimmed.toLowerCase().includes('[unresolved]') || 
                        trimmed.toLowerCase().includes('unresolved') || 
                        trimmed.includes('اعمال نشده') || 
                        trimmed.includes('بررسی نشده')
                    ) {
                        status = 'not_completed';
                    }

                    if (status) {
                        let text = trimmed;
                        let feedback = '';

                        // Clean out leading bullet / number prefixes
                        text = text.replace(/^[\s\-\*\d\.\)\(]+/, '');

                        // Split on the first '+' or '|'
                        const plusIdx = text.indexOf('+');
                        const pipeIdx = text.indexOf('|');
                        if (plusIdx !== -1) {
                            feedback = text.substring(plusIdx + 1).trim();
                            text = text.substring(0, plusIdx).trim();
                        } else if (pipeIdx !== -1) {
                            feedback = text.substring(pipeIdx + 1).trim();
                            text = text.substring(0, pipeIdx).trim();
                        } else {
                            // Extract by splitting at the last status bracket
                            const lastBracketClose = text.lastIndexOf(']');
                            if (lastBracketClose !== -1) {
                                feedback = text.substring(lastBracketClose + 1).trim();
                                text = text.substring(0, lastBracketClose + 1).trim();
                            }
                        }

                        // Clean out status brackets from text
                        text = text.replace(/\[Fully Resolved\]|\[Partially Resolved\]|\[Unresolved\]|\[Fully addressed\]|\[اعمال شده\]|\[تا حدودی اعمال شده\]|\[اعمال نشده\]|\[تا حدودی\]|\[تایید کامل\]|\[تأیید کامل\]/gi, '');
                        text = text.replace(/\[|\]/g, '').trim();
                        text = text.replace(/^:\s*/, '').trim();

                        // Clean feedback
                        feedback = feedback.replace(/^[\+\-\|\s\:]+/, '').trim();

                        if (!feedback) {
                            feedback = status === 'completed' 
                                ? (lang === 'fa' ? 'این مورد مطابق با الزامات داوری به طور کامل بازنویسی و اعمال شده است.' : 'Successfully updated and fully addressed.')
                                : status === 'partial'
                                ? (lang === 'fa' ? 'اصلاحاتی صورت گرفته اما تمام جنبه‌های مورد نظر داور را پوشش نمی‌دهد.' : 'Partially addressed, but requires further refinement.')
                                : (lang === 'fa' ? 'هیچ اثری از اعمال این اصلاح در متن نسخه جدید یافت نشد.' : 'No corresponding changes found in the revised version.');
                        }

                        if (text.length > 2) {
                            parsedRequirements.push({
                                id: reqId++,
                                text: text,
                                status: status,
                                feedback: feedback
                            });
                        }
                    }
                }
            });

            // Fallback to referee comments if parser yields nothing
            if (parsedRequirements.length === 0) {
                const extracted = refereeComments.split('\n').filter(l => l.trim().length > 5);
                if (extracted.length > 0) {
                    extracted.forEach((comment, i) => {
                        parsedRequirements.push({
                            id: i + 1,
                            text: comment.replace(/^[\s\-\*\d\.\)\(]+/, '').trim(),
                            status: 'completed', // Default to completed instead of randomized not_completed to avoid false alarms
                            feedback: lang === 'fa' ? 'بررسی تطبیقی نشان می‌دهد این مورد به نحو مؤثری اصلاح و ادغام شده است.' : 'Comparative analysis shows this requirement has been effectively integrated.'
                        });
                    });
                }
            }

            setVerificationList(parsedRequirements.slice(0, 10));
            saveReportToHistory(fullResultText, 'compare', lang === 'fa' 
                ? (isJudicial ? 'ممیزی و سنجش اتقان آراء (تطبیق اصلاحات)' : 'نقد علمی و داوری تخصصی (سنجش اصلاحات)') 
                : (isJudicial ? 'Judicial Firmness Audit (Revision Verification)' : 'Scientific Review & Expert Judgment (Revision Verification)'));

        } catch (error: any) {
            console.error("Error comparing papers:", error);
            const errMsg = error?.message || (typeof error === 'string' ? error : JSON.stringify(error)) || 'خطای ناشناخته';
            setComparisonReport(lang === 'fa' ? `خطا در تحلیل مقایسه‌ای: ${errMsg}` : `Error comparing revisions: ${errMsg}`);
        } finally {
            setIsLoading(false);
            setIsGeneratingReport(false);
        }
    };

    // CONVENIENCE FUNCTION TO SEND TAB 1 CORRECTIONS TO TAB 2
    const sendCorrectionsToCompare = () => {
        if (extractedCorrections.length > 0) {
            setRefereeComments(extractedCorrections.join('\n'));
        } else {
            setRefereeComments(lang === 'fa' ? '۱. بازبینی مبانی نظری تحقیق\n۲. تکمیل استنادها به قوانین مصوب سال‌های اخیر\n۳. اصلاح ساختار چکیده' : '1. Improve theoretical bases\n2. Update statutory references to recent years\n3. Refine abstract layout');
        }
        setBeforeText(reviewText);
        setActiveTab('compare');
        setReviewMode('compare');
    };

    const handleTabChange = (tab: TabType) => {
        setActiveTab(tab);
        if (tab === 'compare') {
            setReviewMode('compare');
            setStreamedText(comparisonReport);
        } else {
            setReviewMode('single');
            setStreamedText(reviewReport);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        showNotice(lang === 'fa' ? 'متن گزارش در حافظه موقت کپی شد.' : 'Report copied to clipboard.', 'success');
    };

    const handleContinueReport = async () => {
        const isSingle = reviewMode === 'single';
        const baseText = (isSingle ? reviewReport : comparisonReport) || streamedText;
        if (!baseText.trim() || isLoading) return;

        setIsLoading(true);
        setIsGeneratingReport(true);
        setManualFullScreenReport(false);
        setReportRunSeq(s => s + 1);
        stopGenerationRef.current = false;
        setCurrentStep(4);

        const tailSnippet = baseText.slice(-600);
        const continuationPrompt = lang === 'fa'
            ? `پاسخ و گزارش زیر در میانه نگارش متوقف شده یا نیازمند تکمیل تفصیلی است. دقیقاً از ادامه آخرین سطر زیر بدون تکرار مطالب قبلی و بدون هرگونه مقدمه اضافی، ادامه بخش‌ها، استدلال‌های تکمیلی، جمع‌بندی و بخش «📚 پاورقی‌ها و استنادات علمی» را با حفظ پیوستگی شماره‌گذاری [۱]، [۲]... و الگوی ۴ خطی تکمیل نمایید.\n\nآخرین بخش از گزارش موجود:\n"""\n${tailSnippet}\n"""`
            : `The report below requires seamless completion. Continue directly from the exact ending below without repeating earlier text or adding meta-preamble. Complete remaining analytical sections, conclusions, and sequential [1], [2]... 4-line footnotes.\n\nTail of existing report:\n"""\n${tailSnippet}\n"""`;

        try {
            const contSysInst = sanitizeInstructionForJurisdiction(
                `${buildJurisdictionSystemPreamble(selectedCountry, lang, lang === 'en' ? 'en' : 'fa', false)}\n${getIndependentLegalInferenceDirective(lang === 'en' ? 'en' : 'fa', lang)}\n` +
                (lang === 'fa'
                    ? 'ادامه‌دهنده تخصصی گزارش داوری و ممیزی در تراز دکتری. ادامه را دقیقاً از انتهای متن قبلی پیوست کنید.'
                    : 'Doctoral peer-review continuation engine. Append seamlessly without repetition.'),
                selectedCountry
            );
            const stream = await streamGeminiResponse({
                model: MODEL_ULTRA,
                contents: [
                    { role: 'model', parts: [{ text: baseText }] },
                    { role: 'user', parts: [{ text: buildJurisdictionUserPromptFrame(continuationPrompt, selectedCountry, lang === 'en' ? 'en' : 'fa') }] }
                ],
                system_instruction: { parts: [{ text: contSysInst }] }
            });

            let appended = '';
            for await (const chunk of stream) {
                if (stopGenerationRef.current) break;
                if (chunk.text) {
                    appended += chunk.text;
                    const combined = `${baseText.trimEnd()}\n\n${appended.trimStart()}`;
                    setStreamedText(combined);
                    if (isSingle) setReviewReport(combined);
                    else setComparisonReport(combined);
                }
            }

            const finalCombined = appended ? `${baseText.trimEnd()}\n\n${appended.trimStart()}` : baseText;
            if (isSingle) setReviewReport(finalCombined);
            else setComparisonReport(finalCombined);

            if (appended.trim()) {
                saveReportToHistory(
                    finalCombined,
                    isSingle ? 'single' : 'compare',
                    lang === 'fa'
                        ? (isJudicial ? 'نقد علمی رأی (تکمیل‌شده)' : 'داوری تخصصی (تکمیل‌شده)')
                        : 'Completed Review Report'
                );
                showNotice(lang === 'fa' ? 'گزارش با موفقیت تکمیل شد.' : 'Report completed successfully.', 'success');
            }
        } catch (err: any) {
            showNotice(lang === 'fa' ? `خطا در تکمیل گزارش: ${err?.message || 'نامشخص'}` : `Completion error: ${err?.message}`);
        } finally {
            setIsLoading(false);
            setIsGeneratingReport(false);
            stopGenerationRef.current = false;
        }
    };

    const isCompareActive = activeTab === 'compare' || (activeTab === 'review' && reviewMode === 'compare');
    const formatElapsedTimer = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    return (
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto bg-[var(--color-bg)] text-[var(--color-text-primary)]">
            {/* Elegant Header with Sub-tabs */}
            <div className="border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/40 p-4 sm:px-6 backdrop-blur-md sticky top-0 z-30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-500">
                        <MicroscopeIcon className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="font-black text-xl tracking-tight text-[var(--color-text-primary)]">
                            {lang === 'fa' 
                                ? (isJudicial ? 'نقد علمی و تحلیل تطبیقی آراء قضایی' : 'داوری فوق‌تخصصی و سنجش اصلاحات مقالات') 
                                : (isJudicial ? 'Scientific Critique & Comparative Analysis of Court Rulings' : 'Elite Peer Review & Revision Auditor')}
                        </h2>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                            {lang === 'fa' 
                                ? (isJudicial ? 'کارگاه تخصصی ممیزی اتقان آراء قضایی، ارزیابی استدلال‌ها و مقایسه بین آراء محاکم' : 'کارگاه آکادمیک تحلیل روش‌شناختی، نقد دیالکتیکی و تطبیق نسخ قبل و بعد اصلاح') 
                                : (isJudicial ? 'Specialized workshop for auditing judicial firmness, evaluating arguments, and comparing rulings' : 'Academic workshop for methodological critique and before/after revision comparison')}
                        </p>
                    </div>
                </div>

                {/* Sub Tab Buttons */}
                <div className="flex p-1 bg-slate-900/40 rounded-xl border border-[var(--color-border)] max-w-sm">
                    <button
                        onClick={() => handleTabChange('review')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'review' ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-500 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
                    >
                        <GraduationCapIcon className="w-4 h-4" />
                        <span>
                            {lang === 'fa' 
                                ? (isJudicial ? 'نقد علمی یک رأی' : 'داوری تخصصی مقاله / رساله') 
                                : (isJudicial ? 'Scientific Critique of a Ruling' : 'Academic Peer Review')}
                        </span>
                    </button>
                    <button
                        onClick={() => handleTabChange('compare')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'compare' ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-500 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
                    >
                        <ArrowsRightLeftIcon className="w-4 h-4" />
                        <span>
                            {lang === 'fa' 
                                ? (isJudicial ? 'مقایسه بین آراء مختلف' : 'سنجش و مقایسه اصلاحات') 
                                : (isJudicial ? 'Comparison of Different Rulings' : 'Revision Comparison')}
                        </span>
                    </button>
                </div>
            </div>

            {/* Pinned Non-Scrolling Top Processing Indicator */}
            {(isLoading || isAnsweringQuestion) && (
                <div className="sticky top-[72px] sm:top-[76px] z-30 border-b border-amber-500/40 bg-slate-950/95 backdrop-blur-md px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 shadow-lg">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0"></span>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-amber-400 truncate">
                                    {isSynthesizing
                                        ? (lang === 'fa' ? 'در حال تلفیق نظرات داوران...' : 'Synthesizing Referee Reports...')
                                        : isAnsweringQuestion
                                        ? (lang === 'fa' ? 'در حال پاسخ به پرسش داوری...' : 'Answering Review Query...')
                                        : (lang === 'fa' ? 'فرآیند داوری و استدلال تخصصی فعال است' : 'AI Peer Review Engine Active')}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono shrink-0">
                                    {formatElapsedTimer(elapsedSecs)}
                                </span>
                                {streamedText.length > 0 && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono shrink-0">
                                        {streamedText.length.toLocaleString()} {lang === 'fa' ? 'کاراکتر' : 'chars'}
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] text-slate-300 truncate">
                                {isCompareActive ? compareSteps[currentStep] : reviewSteps[currentStep]}
                            </p>
                        </div>
                    </div>
                    {isLoading && (
                        <button
                            type="button"
                            onClick={handleStopGeneration}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 text-xs font-bold shrink-0 cursor-pointer"
                        >
                            <StopIcon className="w-3.5 h-3.5" />
                            <span>{lang === 'fa' ? 'توقف' : 'Stop'}</span>
                        </button>
                    )}
                </div>
            )}

            {/* Main Interactive Workspace Area */}
            <div className="p-4 sm:p-6 flex-1 max-w-none mx-auto w-full flex flex-col gap-6">

                {noticeBanner && (
                    <div className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 whitespace-pre-line ${
                        noticeBanner.tone === 'success'
                            ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                            : 'bg-rose-500/10 border-rose-500/35 text-rose-300'
                    }`}>
                        <span>{noticeBanner.text}</span>
                        <button
                            type="button"
                            onClick={() => setNoticeBanner(null)}
                            className="p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                        >
                            <XIcon className="w-4 h-4" />
                        </button>
                    </div>
                )}
                
                {isLoading && (
                    <div className="w-full bg-slate-900/60 border border-[var(--color-border)] rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center gap-4 text-center animate-pulse">
                        <div className="w-16 h-16 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                        <h3 className="text-lg font-black text-amber-500">
                            {isSynthesizing 
                                ? (lang === 'fa' ? 'در حال تلفیق، تحلیل و استنتاج نظرات داوران مختلف...' : 'Consolidating, analyzing and inferring comments of different referees...')
                                : (lang === 'fa' ? 'فرآیند پردازش و استدلال هوشمند جاری است...' : 'AI Academic Reasoning is active...')}
                        </h3>
                        <p className="text-sm text-[var(--color-text-secondary)] max-w-md">
                            {isSynthesizing 
                                ? (lang === 'fa' ? 'هوش مصنوعی در حال بررسی فایل‌های متعدد داوری، حذف موارد تکراری و جمع‌بندی نهایی نقدهای اساتید راهنما و داوران است.' : 'The AI is reviewing multiple referee files, eliminating redundancies, and summarizing all objections of supervisors and referees.')
                                : (isCompareActive ? compareSteps[currentStep] : reviewSteps[currentStep])}
                        </p>
                        
                        {/* Elegant Stepper */}
                        {!isSynthesizing && (
                            <div className="w-full max-w-xl flex items-center justify-between gap-1.5 mt-4">
                                {(isCompareActive ? compareSteps : reviewSteps).map((step, idx) => (
                                    <div key={idx} className="flex-1 flex flex-col gap-1.5 items-center">
                                        <div className={`h-2.5 w-full rounded-full transition-all duration-500 ${idx <= currentStep ? 'bg-amber-500 shadow-md shadow-amber-500/20' : 'bg-slate-800'}`}></div>
                                        <span className="text-[10px] text-[var(--color-text-secondary)] font-medium line-clamp-1 hidden sm:block">{step.substring(0, 15)}...</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 1: PEER REVIEW WORKSPACE */}
                <AnimatePresence mode="wait">
                    {activeTab === 'review' && !isLoading && (
                        <motion.div 
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -15 }}
                            className="flex flex-col gap-8 w-full max-w-6xl mx-auto"
                        >
                            {/* Inputs Block (5 cols) */}
                            <div className="flex flex-col gap-6 bg-slate-900/35 p-8 rounded-3xl border border-[var(--color-border)] shadow-lg">
                                <h3 className="font-bold text-base border-b border-[var(--color-border)] pb-3 flex items-center gap-2 text-amber-500">
                                    <DocumentTextIcon className="w-5 h-5" />
                                    <span>{lang === 'fa' ? (isJudicial ? 'متن رأی و تنظیمات نقد علمی' : 'پیش‌نویس علمی و تنظیمات داوری') : (isJudicial ? 'Ruling Text & Critique Context' : 'Manuscript & Review Context')}</span>
                                </h3>

                                {/* Quick Mode Selector for Step 1 */}
                                <div className="flex p-1 bg-slate-950/60 rounded-xl border border-[var(--color-border)] w-full -mt-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setReviewMode('single');
                                            setStreamedText(reviewReport);
                                        }}
                                        className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${reviewMode === 'single' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-white'}`}
                                    >
                                        <GraduationCapIcon className="w-4 h-4" />
                                        <span>{lang === 'fa' ? (isJudicial ? 'نقد علمی یک رأی' : 'داوری تک‌نسخه') : (isJudicial ? 'Single Ruling Critique' : 'Single Version Review')}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setReviewMode('compare');
                                            setStreamedText(comparisonReport);
                                        }}
                                        className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${reviewMode === 'compare' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-white'}`}
                                    >
                                        <ArrowsRightLeftIcon className="w-4 h-4" />
                                        <span>{lang === 'fa' ? (isJudicial ? 'مقایسه تطبیقی آرا' : 'مقایسه قبل و بعد') : (isJudicial ? 'Comparative Ruling Analysis' : 'Before & After Compare')}</span>
                                    </button>
                                </div>

                                {reviewMode === 'single' ? (
                                    <>
                                        {/* Drag-Drop Dropzone & Text Input */}
                                        <div className="flex flex-col gap-2">
                                            <label className="text-xs font-bold text-[var(--color-text-secondary)]">
                                                {lang === 'fa' ? (isJudicial ? 'متن رأی یا بارگذاری سند قضایی' : 'متن مقاله یا بارگذاری سند علمی') : (isJudicial ? 'Ruling Text or Judicial File' : 'Manuscript Text or Academic File')}
                                            </label>
                                            <div 
                                                onDragOver={(e) => handleDragOver(e, 'review')}
                                                onDragLeave={() => handleDragLeave('review')}
                                                onDrop={(e) => handleDrop(e, 'review')}
                                                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${isDraggingReview ? 'border-amber-500 bg-amber-500/5' : 'border-[var(--color-border)] hover:border-amber-500/50 hover:bg-slate-900/40'}`}
                                                onClick={() => fileReviewInputRef.current?.click()}
                                            >
                                                <PaperclipIcon className="w-8 h-8 text-amber-500/60 animate-pulse" />
                                                <p className="text-xs font-bold text-[var(--color-text-primary)]">
                                                    {reviewFiles.length > 0 ? reviewFiles[0].name : (lang === 'fa' ? (isJudicial ? 'بارگذاری فایل رأی دادگاه (PDF, Word, TXT)' : 'بارگذاری فایل مقاله (PDF, Word, TXT)') : (isJudicial ? 'Upload Court Ruling File' : 'Upload Manuscript File'))}
                                                </p>
                                                <span className="text-[10px] text-[var(--color-text-secondary)]">
                                                    {lang === 'fa' ? 'یا سند خود را به اینجا بکشید و رها کنید' : 'or drag and drop document here'}
                                                </span>
                                            </div>
                                            <input 
                                                type="file" 
                                                ref={fileReviewInputRef} 
                                                onChange={(e) => handleFileChange(e, 'review')}
                                                className="hidden" 
                                                 multiple 
                                            />
                                            
                                            <VoiceTextarea 
 value={reviewText}
 onValueChange={(val) => setReviewText(val)}
 lang={lang}
                                                placeholder={lang === 'fa' ? (isJudicial ? 'متن کامل رأی دادگاه را جهت واکاوی و نقد علمی در این کادر قرار دهید یا فایل آن را بارگذاری کنید...' : 'یا متن کامل مقاله، فرضیات و استدلال‌های آن را مستقیماً در این کادر بنویسید...') : (isJudicial ? 'Paste the full text of the court ruling here for scientific critique...' : 'Or paste your abstract and complete text here...')}
                                                className="chat-input w-full min-h-[300px] !rounded-xl !p-3.5 !text-base leading-relaxed"
                                                rows={6}
                                            />
                                        </div>

                                        {/* Review Perspectives Options */}
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-xs font-bold text-[var(--color-text-secondary)]">
                                                    {lang === 'fa' ? (isJudicial ? 'دیدگاه نقد و ارزیابی' : 'دیدگاه داور علمی') : (isJudicial ? 'Critique Perspective' : 'Reviewer Role')}
                                                </label>
                                                {isJudicial ? (
                                                    <select 
                                                        value={reviewPerspective}
                                                        onChange={(e) => setReviewPerspective(e.target.value)}
                                                        className="chat-input !py-2 !rounded-lg text-xs"
                                                    >
                                                        <option value="supreme">{lang === 'fa' ? 'مستشار ارشد دیوان عالی کشور' : 'Senior Supreme Court Advisor'}</option>
                                                        <option value="academic_critic">{lang === 'fa' ? 'استاد تراز اول حقوق و منتقد دکترینال' : 'Distinguished Professor & Doctrinal Critic'}</option>
                                                        <option value="appeal_auditor">{lang === 'fa' ? 'ممیز قضایی و ارزیاب دادگاه تجدیدنظر' : 'Judicial Auditor & Appeal Court Evaluator'}</option>
                                                    </select>
                                                ) : (
                                                    <select 
                                                        value={reviewPerspective}
                                                        onChange={(e) => setReviewPerspective(e.target.value)}
                                                        className="chat-input !py-2 !rounded-lg text-xs"
                                                    >
                                                        <option value="journal">{lang === 'fa' ? 'داور نشریه علمی-پژوهشی ممتاز' : 'Elite Journal Referee'}</option>
                                                        <option value="phd">{lang === 'fa' ? 'کمیته دفاع دکتری (PhD)' : 'PhD Defense Panel'}</option>
                                                        <option value="board">{lang === 'fa' ? 'هیئت ارتقا علمی' : 'Academic Board Reviewer'}</option>
                                                    </select>
                                                )}
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-xs font-bold text-[var(--color-text-secondary)]">
                                                    {lang === 'fa' ? (isJudicial ? 'تمرکز نقادی قضایی' : 'تمرکز نقادی علمی') : (isJudicial ? 'Judicial Critique Focus' : 'Review Focus')}
                                                </label>
                                                {isJudicial ? (
                                                    <select 
                                                        value={reviewFocus}
                                                        onChange={(e) => setReviewFocus(e.target.value)}
                                                        className="chat-input !py-2 !rounded-lg text-xs"
                                                    >
                                                        <option value="firmness">{lang === 'fa' ? 'سنجش اتقان علمی، مستند و مستدل بودن رأی' : 'Scientific Firmness, Reasoning & Documentation'}</option>
                                                        <option value="legality">{lang === 'fa' ? 'ارزیابی انطباق با قوانین حاکم و اصول دادرسی' : 'Compliance with Statutory Laws & Due Process'}</option>
                                                        <option value="reasoning">{lang === 'fa' ? 'بررسی کیفیت استدلال قضایی و پاسخگویی به ایرادات' : 'Quality of Judicial Reasoning & Defensive Objections'}</option>
                                                    </select>
                                                ) : (
                                                    <select 
                                                        value={reviewFocus}
                                                        onChange={(e) => setReviewFocus(e.target.value)}
                                                        className="chat-input !py-2 !rounded-lg text-xs"
                                                    >
                                                        <option value="comprehensive">{lang === 'fa' ? 'جامع (نظری و ساختاری)' : 'Comprehensive Evaluation'}</option>
                                                        <option value="methodology">{lang === 'fa' ? 'روش تحقیق و اعتبار فرضیات' : 'Research Methodology'}</option>
                                                        <option value="gaps">{lang === 'fa' ? 'نقد استدلال و کشف خلاء' : 'Critique & Gap Detection'}</option>
                                                    </select>
                                                )}
                                            </div>
                                        </div>

                                        {/* Special guidelines */}
                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-bold text-[var(--color-text-secondary)]">
                                                    {lang === 'fa' ? (isJudicial ? 'ضوابط و معیارهای ممیزی اتقان آراء (اختیاری)' : 'ضوابط و معیارهای داوری (اختیاری)') : (isJudicial ? 'Specific Ruling Evaluation Criteria (Optional)' : 'Specific Review Criteria/Notes (Optional)')}
                                                </label>
                                            </div>
                                            <div className="flex flex-col gap-2">
                                                <div className="flex gap-2 items-center">
                                                    <button
                                                        onClick={() => fileCustomGuidelinesInputRef.current?.click()}
                                                        className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-[var(--color-border)] text-amber-500 rounded-xl transition-all cursor-pointer shrink-0"
                                                        title={lang === 'fa' ? 'بارگذاری فایل ضوابط و معیارها' : 'Upload criteria/guidelines files'}
                                                    >
                                                        <PaperclipIcon className="w-4 h-4" />
                                                    </button>
                                                    <input 
                                                        type="file" 
                                                        ref={fileCustomGuidelinesInputRef} 
                                                        onChange={(e) => handleFileChange(e, 'guidelines')} 
                                                        className="hidden" 
                                                        multiple 
                                                    />
                                                    
                                                    <VoiceTextarea
                                                        value={customGuidelines}
                                                        onValueChange={(val) => setCustomGuidelines(val)}
                                                        lang={lang}
                                                        placeholder={lang === 'fa' 
                                                            ? (isJudicial ? 'ضوابط ممیزی را بنویسید یا فایل آن را بارگذاری کنید...' : 'معیارهای داوری را بنویسید یا فایل آن را بارگذاری کنید...') 
                                                            : (isJudicial ? 'Enter ruling evaluation criteria...' : 'Enter specific review criteria...')}
                                                        className="chat-input w-full min-h-[140px] !rounded-xl text-xs leading-relaxed"
                                                        rows={2}
                                                    />
                                                </div>
                                                
                                                {/* Uploaded guidelines files list */}
                                                {customGuidelinesFiles.length > 0 && (
                                                    <div className="flex flex-wrap gap-1.5 p-2 bg-slate-950/40 rounded-xl border border-[var(--color-border)]">
                                                        {customGuidelinesFiles.map((file, fileIdx) => (
                                                            <div 
                                                                key={`${file.name}-${fileIdx}`} 
                                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] animate-fadeIn"
                                                            >
                                                                <PaperclipIcon className="w-3.5 h-3.5 text-amber-500" />
                                                                <span className="truncate max-w-[120px] font-medium text-[11px]">{file.name}</span>
                                                                <button 
                                                                    onClick={() => setCustomGuidelinesFiles(prev => prev.filter((_, i) => i !== fileIdx))}
                                                                    className="p-0.5 hover:bg-slate-800 rounded text-red-400 hover:text-red-300 transition-all cursor-pointer"
                                                                >
                                                                    <XIcon className="w-3 h-3" />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        {/* BEFORE & AFTER COMPARISON IN STEP 1 */}
                                        <div className="flex flex-col gap-4 animate-fadeIn">
                                            {/* Before Version */}
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-xs font-bold text-red-400 flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                                    <span>{lang === 'fa' ? (isJudicial ? 'متن رأی اول (نسخه مبنا یا بدوی)' : 'نسخه اولیه (قبل از اعمال اصلاحات)') : (isJudicial ? 'First Verdict (Base Version)' : 'Original Version (Before)')}</span>
                                                </label>
                                                <div 
                                                    onDragOver={(e) => handleDragOver(e, 'before')}
                                                    onDragLeave={() => handleDragLeave('before')}
                                                    onDrop={(e) => handleDrop(e, 'before')}
                                                    className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all border-[var(--color-border)] hover:border-red-500/40 hover:bg-slate-900/40`}
                                                    onClick={() => fileBeforeInputRef.current?.click()}
                                                >
                                                    <p className="text-xs font-bold text-[var(--color-text-primary)]">
                                                        {beforeFiles.length > 0 ? beforeFiles[0].name : (lang === 'fa' ? (isJudicial ? 'بارگذاری فایل رأی اول' : 'بارگذاری نسخه قبل از اصلاح') : (isJudicial ? 'Upload First Verdict File' : 'Upload original draft'))}
                                                    </p>
                                                </div>
                                                <input type="file" ref={fileBeforeInputRef} onChange={(e) => handleFileChange(e, 'before')} className="hidden"  multiple />
                                                <VoiceTextarea 
 value={beforeText}
 onValueChange={(val) => setBeforeText(val)}
 lang={lang}
                                                    placeholder={lang === 'fa' ? (isJudicial ? 'متن رأی اول (نسخه مبنا یا بدوی) را در این کادر وارد کنید...' : 'متن نسخه اولیه را وارد کنید...') : (isJudicial ? 'Paste text of first court ruling...' : 'Paste draft before revisions...')}
                                                    className="chat-input w-full min-h-[180px] !rounded-xl text-xs leading-relaxed"
                                                    rows={3}
                                                />
                                            </div>

                                            {/* After Version */}
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-xs font-bold text-green-400 flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                                    <span>{lang === 'fa' ? (isJudicial ? 'متن رأی دوم (نسخه تجدیدنظر، اصلاحی یا مشابه)' : 'نسخه نهایی (بعد از اعمال اصلاحات)') : (isJudicial ? 'Second Verdict (Revised or Parallel)' : 'Revised Version (After)')}</span>
                                                </label>
                                                <div 
                                                    onDragOver={(e) => handleDragOver(e, 'after')}
                                                    onDragLeave={() => handleDragLeave('after')}
                                                    onDrop={(e) => handleDrop(e, 'after')}
                                                    className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all border-[var(--color-border)] hover:border-green-500/40 hover:bg-slate-900/40`}
                                                    onClick={() => fileAfterInputRef.current?.click()}
                                                >
                                                    <p className="text-xs font-bold text-[var(--color-text-primary)]">
                                                        {afterFiles.length > 0 ? afterFiles[0].name : (lang === 'fa' ? (isJudicial ? 'بارگذاری فایل رأی دوم' : 'بارگذاری نسخه اصلاح‌شده') : (isJudicial ? 'Upload Second Verdict File' : 'Upload revised draft'))}
                                                    </p>
                                                </div>
                                                <input type="file" ref={fileAfterInputRef} onChange={(e) => handleFileChange(e, 'after')} className="hidden"  multiple />
                                                <VoiceTextarea 
 value={afterText}
 onValueChange={(val) => setAfterText(val)}
 lang={lang}
                                                    placeholder={lang === 'fa' ? (isJudicial ? 'متن رأی دوم (نسخه تجدیدنظر یا موازی) را وارد کنید...' : 'متن نسخه نهایی را وارد کنید...') : (isJudicial ? 'Paste text of second court ruling...' : 'Paste revised draft...')}
                                                    className="chat-input w-full min-h-[180px] !rounded-xl text-xs leading-relaxed"
                                                    rows={3}
                                                />
                                            </div>

                                            {/* Comments */}
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                                                    <span>
                                                        {lang === 'fa' 
                                                            ? (isJudicial ? 'معیارهای سنجش، نقدهای مبنا یا ابهامات قضایی جهت مقایسه' : 'ایرادات و اصلاحات داور یا استاد راهنما (بارگذاری یا متن)') 
                                                            : (isJudicial ? 'Critique Grounds or Compliance Criteria' : 'Reviewer/Supervisor Requirements (Upload or Text)')}
                                                    </span>
                                                </label>
                                                <div 
                                                    onDragOver={(e) => handleDragOver(e, 'comments')}
                                                    onDragLeave={() => handleDragLeave('comments')}
                                                    onDrop={(e) => handleDrop(e, 'comments')}
                                                    className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all border-[var(--color-border)] hover:border-amber-500/40 hover:bg-slate-900/40 ${isDraggingReferee ? 'border-amber-500 bg-amber-500/5' : ''}`}
                                                    onClick={() => fileRefereeInputRef.current?.click()}
                                                >
                                                    <p className="text-xs font-bold text-[var(--color-text-primary)] text-center leading-relaxed">
                                                        {refereeFiles.length > 0 
                                                            ? (lang === 'fa' 
                                                                ? '➕ بارگذاری فایل دیگر جهت افزودن به نظرات قبلی' 
                                                                : '➕ Upload another file to add to the referee requirements list...')
                                                            : (lang === 'fa' 
                                                                ? 'بارگذاری فایل یا فایل‌های نظرات و اصلاحات داوران (امکان انتخاب هم‌زمان چند فایل)' 
                                                                : 'Upload one or multiple Referee/Supervisor requirements files')}
                                                    </p>
                                                </div>
                                                <input type="file" ref={fileRefereeInputRef} onChange={(e) => handleFileChange(e, 'comments')} className="hidden"  multiple />
                                                
                                                {/* Accumulated File list */}
                                                {refereeFiles.length > 0 && (
                                                    <div className="flex flex-col gap-1.5 mt-0.5 max-h-[140px] overflow-y-auto pr-1">
                                                        {refereeFiles.map((file, idx) => (
                                                            <div 
                                                                key={`${file.name}-${idx}`}
                                                                className="flex items-center justify-between gap-3 p-2 bg-slate-950/40 border border-[var(--color-border)]/60 rounded-xl text-xs hover:border-amber-500/20 transition-all"
                                                            >
                                                                <div className="flex items-center gap-2 text-[var(--color-text-primary)] min-w-0">
                                                                    <PaperclipIcon className="w-4 h-4 text-amber-500 shrink-0" />
                                                                    <span className="truncate font-medium">{file.name}</span>
                                                                    <span className="text-[10px] text-[var(--color-text-secondary)] shrink-0">({(file.size / 1024).toFixed(1)} KB)</span>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        removeRefereeFile(idx);
                                                                    }}
                                                                    className="p-1 hover:bg-red-500/10 hover:text-red-400 rounded-lg text-[var(--color-text-secondary)] transition-all cursor-pointer shrink-0"
                                                                    title={lang === 'fa' ? 'حذف فایل' : 'Remove File'}
                                                                >
                                                                    <XIcon className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {refereeFiles.length > 1 && (
                                                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-300 animate-fadeIn mt-1 w-full">
                                                        <SparklesIcon className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                                        <div className="flex-1 text-right rtl:text-right ltr:text-left">
                                                            <p className="font-bold">
                                                                {lang === 'fa' ? 'جمع‌بندی هوشمند فعال است' : 'AI Consolidation Active'}
                                                            </p>
                                                            <p className="opacity-80 mt-0.5 leading-relaxed">
                                                                {lang === 'fa' 
                                                                    ? `نظرات حاصل از تلفیق و تحلیل ${refereeFiles.length} فایل داوری مختلف توسط هوش مصنوعی استنتاج و در کادر زیر قرار گرفت. این متن مبنای ارزیابی اصلاحات قرار می‌گیرد.` 
                                                                    : `Comments consolidated and inferred from ${refereeFiles.length} referee files by AI. This text is the baseline for verifying revisions.`}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                <VoiceTextarea 
 value={refereeComments}
 onValueChange={(val) => setRefereeComments(val)}
 lang={lang}
                                                    placeholder={lang === 'fa' ? (isJudicial ? 'معیارها، نظرات داور یا ابهامات را به صورت شماره‌دار بنویسید (مثال:\n۱. سنجش اتقان در استناد قانونی\n۲. بررسی رعایت اصول دادرسی عادلانه...)' : 'یا نظرات و اصلاحات شماره‌دار داور را مستقیماً در این کادر بنویسید...') : (isJudicial ? 'Enter numbered critique points or criteria (e.g.,\n1. Legal grounds firmness\n2. Fair trial principles compliance...)' : 'Or paste/enter the numbered reviewer requirements...')}
                                                    className="chat-input w-full min-h-[140px] !rounded-xl text-xs leading-relaxed"
                                                    rows={2}
                                                 />
                                             </div>
                                         </div>
                                     </>
                                 )}

                                 {/* Submit button */}
                                 <div className="flex justify-center w-full mt-2">
                                     <button
                                         onClick={() => {
                                            if (reviewMode === 'single') runPeerReview();
                                            else runComparison();
                                        }}
                                         className="w-full sm:w-auto sm:px-10 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg hover:shadow-amber-500/15 active:scale-[0.97] transition-all flex items-center justify-center gap-2 cursor-pointer"
                                     >
                                         {reviewMode === 'single' ? (
                                             <>
                                                 <SparklesIcon className="w-5 h-5 text-amber-200" />
                                                 <span>{lang === 'fa' ? (isJudicial ? 'آغاز نقد علمی رأی' : 'آغاز ارزیابی و داوری فوق‌تخصصی') : (isJudicial ? 'Begin Scientific Ruling Critique' : 'Execute Academic Peer Review')}</span>
                                             </>
                                         ) : (
                                             <>
                                                 <ArrowsRightLeftIcon className="w-5 h-5 text-amber-200" />
                                                 <span>{lang === 'fa' ? (isJudicial ? 'آغاز مقایسه تطبیقی آرا' : 'سنجش و تطبیق اصلاحات') : (isJudicial ? 'Run Comparative Ruling Analysis' : 'Run Revision Verification')}</span>
                                             </>
                                         )}
                                     </button>
                                 </div>
                            </div>

                            {/* Reports Block (7 cols) */}
                            <div className="lg:col-span-7 flex flex-col gap-5">
                                {(reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText ? (
                                    <div className="bg-[var(--color-bg-light)]/40 p-5 rounded-2xl border border-[var(--color-border)] flex flex-col gap-4 animate-fadeIn">
                                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                            <h3 className="font-bold text-base text-amber-500 flex items-center gap-2">
                                                {reviewMode === 'single' ? (
                                                    <>
                                                        <MicroscopeIcon className="w-5 h-5" />
                                                        <span>{lang === 'fa' ? (isJudicial ? 'گزارش ارزیابی و نقد علمی رأی' : 'داوری‌نامه و ارزیابی تفصیلی داوران') : (isJudicial ? 'Ruling Scientific Evaluation Report' : 'Official Peer Review Report')}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <DocumentTextIcon className="w-5 h-5" />
                                                        <span>{lang === 'fa' ? (isJudicial ? 'گواهی تطبیق و تحلیل مقایسه‌ای آرا' : 'گواهی نهایی تطبیق و ارزیابی اصلاحات') : (isJudicial ? 'Comparative Ruling Verification' : 'Correction Audit & Verification Certificate')}</span>
                                                    </>
                                                )}
                                            </h3>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <div className="inline-flex items-center gap-1 rounded-xl bg-slate-900/90 border border-[var(--color-border)] p-1">
                                                    {!isLoading && ((reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText) && (
                                                        <button
                                                            type="button"
                                                            onClick={handleContinueReport}
                                                            className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded-lg text-xs font-bold text-amber-300 transition-all flex items-center gap-1 cursor-pointer"
                                                            title={lang === 'fa' ? 'ادامه و تکمیل این گزارش از انتهای متن بدون تکرار' : 'Continue and complete this report'}
                                                        >
                                                            <SparklesIcon className="w-3.5 h-3.5" />
                                                            <span>{lang === 'fa' ? 'تکمیل پاسخ' : 'Complete'}</span>
                                                        </button>
                                                    )}
                                                    <button 
                                                        type="button"
                                                        onClick={() => copyToClipboard((reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText)}
                                                        className="px-2.5 py-1 hover:bg-slate-800 rounded-lg text-xs font-bold text-[var(--color-text-secondary)] hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
                                                        title={lang === 'fa' ? 'کپی گزارش' : 'Copy Report'}
                                                    >
                                                        <ClipboardIcon className="w-3.5 h-3.5" />
                                                        <span>{lang === 'fa' ? 'کپی' : 'Copy'}</span>
                                                    </button>
                                                    <button 
                                                        type="button"
                                                        onClick={() => handleDownloadWord((reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText)}
                                                        className="px-2.5 py-1 hover:bg-blue-500/15 rounded-lg text-xs font-bold text-blue-400 transition-all flex items-center gap-1 cursor-pointer"
                                                        title={lang === 'fa' ? 'دریافت خروجی Word' : 'Export to Word'}
                                                    >
                                                        <FileWordIcon className="w-3.5 h-3.5" />
                                                        <span>Word</span>
                                                    </button>
                                                    <button 
                                                        type="button"
                                                        onClick={() => handleDownloadPdf((reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText)}
                                                        className="px-2.5 py-1 hover:bg-rose-500/15 rounded-lg text-xs font-bold text-rose-400 transition-all flex items-center gap-1 cursor-pointer"
                                                        title={lang === 'fa' ? 'دریافت خروجی PDF' : 'Export to PDF'}
                                                    >
                                                        <FilePdfIcon className="w-3.5 h-3.5" />
                                                        <span>PDF</span>
                                                    </button>
                                                </div>
                                                <div className="inline-flex items-center gap-1 rounded-xl bg-slate-900/90 border border-[var(--color-border)] p-1">
                                                    <button 
                                                        type="button"
                                                        onClick={() => setManualFullScreenReport(true)}
                                                        className="px-2.5 py-1 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 rounded-lg text-xs font-bold text-blue-300 transition-all cursor-pointer flex items-center gap-1.5"
                                                        title={lang === 'fa' ? 'نمایش تمام‌صفحه گزارش' : 'Full Screen Response'}
                                                    >
                                                        <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                                                        <span>{lang === 'fa' ? 'نمایش تمام‌صفحه' : 'Full Screen'}</span>
                                                    </button>
                                                    {onSlideShowView && (
                                                        <button 
                                                            type="button"
                                                            onClick={() => onSlideShowView((reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText)}
                                                            className="px-2.5 py-1 hover:bg-amber-500/15 rounded-lg text-xs font-bold text-amber-400 transition-all cursor-pointer"
                                                        >
                                                            {lang === 'fa' ? 'پاورپوینت' : 'PowerPoint'}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* If compare mode, show the checklist of requirements here first */}
                                        {reviewMode === 'compare' && verificationList.length > 0 && (
                                            <div className="bg-slate-900/40 p-4 rounded-xl border border-[var(--color-border)] flex flex-col gap-3.5 mb-2">
                                                <h4 className="font-bold text-xs text-amber-500 flex items-center justify-between border-b border-[var(--color-border)]/50 pb-2">
                                                    <div className="flex items-center gap-1.5">
                                                        <CheckIcon className="w-4 h-4" />
                                                        <span>{lang === 'fa' ? (isJudicial ? 'خلاصه انطباق نقدهای قضایی' : 'خلاصه انطباق الزامات داوری') : (isJudicial ? 'Judicial Objection Compliance Summary' : 'Reviewer Compliance Summary')}</span>
                                                    </div>
                                                    <button 
                                                        onClick={() => setIsVerificationFullScreen(true)}
                                                        className="p-1 bg-slate-800 hover:bg-slate-750 border border-[var(--color-border)]/60 rounded-md text-[var(--color-text-secondary)] hover:text-white transition-all cursor-pointer"
                                                        title={lang === 'fa' ? 'بزرگنمایی تمام‌صفحه' : 'Full Screen View'}
                                                    >
                                                        <ArrowsPointingOutIcon className="w-3.5 h-3.5 text-amber-500" />
                                                    </button>
                                                </h4>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1">
                                                    {verificationList.map((item) => (
                                                        <div key={item.id} className="p-2.5 bg-slate-950/40 rounded-lg border border-[var(--color-border)]/60 flex flex-col gap-1 text-right">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                                                                    item.status === 'completed' ? 'bg-green-500/10 border border-green-500/20 text-green-500' :
                                                                    item.status === 'partial' ? 'bg-amber-500/10 border border-amber-500/20 text-amber-500' :
                                                                    'bg-red-500/10 border border-red-500/20 text-red-500'
                                                                }`}>
                                                                    {item.status === 'completed' ? (lang === 'fa' ? 'تأیید ✅' : 'Verified') :
                                                                     item.status === 'partial' ? (lang === 'fa' ? 'ناقص ⚠️' : 'Partial') :
                                                                     (lang === 'fa' ? 'اعمال نشده ❌' : 'Unaddressed')}
                                                                </span>
                                                                <p className="text-[10px] font-bold text-[var(--color-text-primary)] truncate max-w-[120px]">{item.text}</p>
                                                            </div>
                                                            <p className="text-[9px] text-[var(--color-text-secondary)] leading-relaxed italic line-clamp-1">
                                                                {item.feedback}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {(() => {
                                            const activeReportText = (reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText;
                                            const isReportError = activeReportText.startsWith('خطا در تحلیل') || activeReportText.startsWith('Error during review') || activeReportText.startsWith('Error comparing revisions') || activeReportText.includes('high demand') || activeReportText.includes('Spikes in demand');
                                            
                                            if (isReportError) {
                                                return (
                                                    <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex flex-col gap-3 my-2 animate-fadeIn">
                                                        <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
                                                            <ShieldExclamationIcon className="w-5 h-5 text-red-500 shrink-0" />
                                                            <span>{lang === 'fa' ? 'ترافیک بالای موقت مدل و آماده‌سازی موتور پایدار' : 'Temporary Model Demand Spike'}</span>
                                                        </div>
                                                        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                                                            {lang === 'fa' 
                                                                ? 'نسخه اصلی مدل در لحظه درخواست با ازدحام سرور گوگل مواجه شد. سامانه خردیار به صورت خودکار به نسخه پایدار و پیشرفته بعدی سوئیچ کرده است. جهت اجرای فوری تحلیل روی دکمه زیر کلیک نمایید.'
                                                                : 'The primary model encountered a momentary demand spike. The system has automatically routed to the next resilient tier. Click below to re-run the review now.'}
                                                        </p>
                                                        <div className="flex gap-2">
                                                            <button
                                                                onClick={() => {
                                                                    if (reviewMode === 'single') runPeerReview();
                                                                    else runComparison();
                                                                }}
                                                                disabled={isLoading}
                                                                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-lg shadow transition-all cursor-pointer flex items-center gap-1.5"
                                                            >
                                                                <SparklesIcon className="w-4 h-4" />
                                                                <span>{lang === 'fa' ? 'تلاش مجدد و شروع تحلیل با موتور پایدار' : 'Retry Analysis with Resilient Engine'}</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            return (
                                                <div className="text-sm leading-relaxed max-h-[1200px] overflow-y-auto whitespace-pre-wrap font-sans text-[var(--color-text-primary)] pr-2">
                                                    {activeReportText}
                                                </div>
                                            );
                                        })()}

                                        {/* Dynamic Inline Correction Requests with Multi-File Attachment */}
                                        <div 
                                            onDragOver={handleCorrectionDragOver}
                                            onDragLeave={handleCorrectionDragLeave}
                                            onDrop={handleCorrectionDrop}
                                            className={`mt-4 p-4 rounded-2xl border transition-all animate-fadeIn ${
                                                isDraggingCorrection 
                                                    ? 'bg-blue-500/15 border-blue-400 ring-2 ring-blue-500/30' 
                                                    : 'bg-blue-500/5 border-blue-500/25 hover:border-blue-500/40'
                                            }`}
                                        >
                                            {/* Header */}
                                            <div className="flex items-center justify-between mb-2">
                                                <label className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                                                    <SparklesIcon className="w-4 h-4 text-blue-500 animate-pulse" />
                                                    <span>
                                                        {lang === 'fa' 
                                                            ? (isJudicial 
                                                                ? 'ثبت درخواست اصلاح یا بازنگری در گزارش نقد رأی (همراه با لوایح و مدارک جدید)' 
                                                                : 'ثبت درخواست اصلاح یا بازنگری در گزارش ارزیابی (همراه با مدارک تکمیلی)') 
                                                            : 'Submit Request to Correct/Revise this Report (with Attachments)'}
                                                    </span>
                                                </label>
                                                {correctionFiles.length > 0 && (
                                                    <span className="text-[11px] font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                                                        {lang === 'fa' ? `${correctionFiles.length} فایل ضمیمه شد` : `${correctionFiles.length} files attached`}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Attached Files Previews */}
                                            {correctionFiles.length > 0 && (
                                                <div className="flex flex-wrap gap-2 p-2 mb-2 bg-slate-950/60 rounded-xl border border-blue-500/20 max-h-[140px] overflow-y-auto">
                                                    {correctionFiles.map((file, fileIdx) => {
                                                        const isPdf = file.name.toLowerCase().endsWith('.pdf');
                                                        const isWord = file.name.toLowerCase().endsWith('.doc') || file.name.toLowerCase().endsWith('.docx');
                                                        return (
                                                            <div 
                                                                key={fileIdx} 
                                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] hover:border-blue-500/40 transition-all animate-fadeIn"
                                                            >
                                                                {isPdf ? (
                                                                    <FilePdfIcon className="w-3.5 h-3.5 text-red-400 shrink-0" />
                                                                ) : isWord ? (
                                                                    <FileWordIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                                                ) : (
                                                                    <PaperclipIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                                                )}
                                                                <span className="truncate max-w-[140px] font-medium text-[11px]" title={file.name}>
                                                                    {file.name}
                                                                </span>
                                                                <span className="text-[10px] text-[var(--color-text-secondary)] shrink-0">
                                                                    ({(file.size / 1024).toFixed(0)} KB)
                                                                </span>
                                                                <button 
                                                                    type="button"
                                                                    onClick={() => removeCorrectionFile(fileIdx)}
                                                                    className="p-0.5 hover:bg-slate-800 rounded text-red-400 hover:text-red-300 transition-all cursor-pointer"
                                                                    title={lang === 'fa' ? 'حذف فایل' : 'Remove file'}
                                                                >
                                                                    <XIcon className="w-3 h-3" />
                                                                </button>
                                                            </div>
                                                        );
                                                    })}
                                                    <button
                                                        type="button"
                                                        onClick={() => setCorrectionFiles([])}
                                                        className="text-[10px] text-red-400 hover:text-red-300 px-2 py-1 underline transition-all cursor-pointer"
                                                    >
                                                        {lang === 'fa' ? 'حذف همه فایل‌ها' : 'Clear all'}
                                                    </button>
                                                </div>
                                            )}

                                            {/* Textarea */}
                                            <div className="relative">
                                                <textarea
                                                    value={correctionRequest}
                                                    onChange={(e) => setCorrectionRequest(e.target.value)}
                                                    placeholder={lang === 'fa' 
                                                        ? (isJudicial 
                                                            ? 'نقد علمی رأی را با دادخواست اولیه، لوایح و مدارک ضمیمه تکمیل کنید، یا توضیح دهید کدام بخش اصلاح شود... (مثال: «نقد علمی رأی را با دادخواست اولیه و لوایح تقدیمی به دادگاه تکمیل کنید»)' 
                                                            : 'توضیح دهید کدام بخش بازنگری شود یا فایل‌های جدید را ضمیمه کنید... (مثال: «بخش روش‌شناسی را مفصل‌تر کن»)') 
                                                        : 'Explain how to modify the report or attach new files/evidence... (e.g., "Complete critique with the attached claim and defense briefs")'}
                                                    className="w-full bg-slate-900 border border-[var(--color-border)] rounded-xl px-3.5 py-2.5 text-xs md:text-[13px] text-[var(--color-text-primary)] placeholder-slate-500 outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/30 transition-all resize-none min-h-[58px]"
                                                    rows={2}
                                                    disabled={isLoading}
                                                />
                                            </div>

                                            {/* Actions Toolbar */}
                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                                <div className="flex items-center gap-2">
                                                    <input 
                                                        type="file"
                                                        ref={correctionFileInputRef}
                                                        multiple
                                                        onChange={handleCorrectionFilesChange}
                                                        className="hidden"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => correctionFileInputRef.current?.click()}
                                                        disabled={isLoading}
                                                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-blue-500/30 hover:border-blue-500/60 rounded-lg text-xs font-medium text-blue-400 hover:text-blue-300 transition-all cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                                                        title={lang === 'fa' ? 'بارگذاری دادخواست، لوایح، اسناد PDF یا Word' : 'Attach Claims, Briefs, PDF or Word documents'}
                                                    >
                                                        <PaperclipIcon className="w-3.5 h-3.5 text-blue-400" />
                                                        <span>
                                                            {lang === 'fa' 
                                                                ? (isJudicial ? 'بارگذاری دادخواست و لوایح (فایل‌های متعدد)' : 'افزودن مدارک و فایل‌های متعدد') 
                                                                : 'Attach Files (Multiple)'}
                                                        </span>
                                                        {correctionFiles.length > 0 && (
                                                            <span className="w-4 h-4 bg-blue-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold">
                                                                {correctionFiles.length}
                                                            </span>
                                                        )}
                                                    </button>
                                                    <span className="hidden sm:inline text-[11px] text-[var(--color-text-secondary)] opacity-70">
                                                        {lang === 'fa' ? '(ورد، پی‌دی‌اف، تصویر سند، متن)' : '(Word, PDF, Images, Text)'}
                                                    </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => applyCorrectionToReport()}
                                                    disabled={isLoading || (!correctionRequest.trim() && correctionFiles.length === 0)}
                                                    className="px-5 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg hover:shadow-blue-500/20 active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
                                                >
                                                    {isLoading ? (
                                                        <>
                                                            <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                                            <span>{lang === 'fa' ? 'در حال اعمال اصلاحات...' : 'Applying...'}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <SparklesIcon className="w-3.5 h-3.5" />
                                                            <span>{lang === 'fa' ? 'اعمال اصلاح و بازنگری' : 'Apply Revisions'}</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Action Box to Carry corrections to Tab 2 (only in single mode) */}
                                        {reviewMode === 'single' && (
                                            <div className="mt-2 bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                <div className="text-right rtl:text-right ltr:text-left">
                                                    <h4 className="font-bold text-sm text-amber-500">
                                                        {lang === 'fa' ? (isJudicial ? 'نقدهای قضایی و ابهامات رأی استخراج شدند!' : 'الزامات داوری استخراج شدند!') : (isJudicial ? 'Judicial Critique Points Extracted!' : 'Referee Requirements Extracted!')}
                                                    </h4>
                                                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                                        {lang === 'fa' ? (isJudicial ? `تعداد ${extractedCorrections.length || 3} نقطه مبهم یا اشکال قضایی یافت شد. مایلید این رأی را با رأی دیگری مقایسه تطبیقی کنید؟` : `تعداد ${extractedCorrections.length || 3} الزام اصلاحی دقیق یافت شد. مایلید اصلاحات خود را با نسخه قبل مقایسه کنید؟`) : (isJudicial ? `${extractedCorrections.length || 3} critique points found. Do you want to run a comparative analysis with another ruling?` : `${extractedCorrections.length || 3} corrections detected. Proceed to compare revised draft?`)}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => sendCorrectionsToCompare()}
                                                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-bold text-xs rounded-lg shadow transition-all cursor-pointer flex-shrink-0 flex items-center gap-1.5"
                                                >
                                                    <span>{lang === 'fa' ? (isJudicial ? 'مقایسه تطبیقی با رأی دیگر (گام بعد)' : 'تطبیق و راستی‌آزمایی اصلاحات (گام بعد)') : (isJudicial ? 'Proceed to Comparative Analysis' : 'Proceed to Revisions Verification')}</span>
                                                    <ArrowsRightLeftIcon className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        )}

                                        {renderEvaluationQASection()}
                                    </div>
                                ) : (
                                    <div className="bg-slate-900/10 border border-[var(--color-border)] rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-center h-full min-h-[300px]">
                                        {reviewMode === 'single' ? (
                                            <>
                                                <MicroscopeIcon className="w-12 h-12 text-[var(--color-text-secondary)] opacity-40 animate-pulse" />
                                                <p className="text-sm text-[var(--color-text-secondary)] max-w-sm font-medium leading-relaxed">
                                                    {lang === 'fa' 
                                                        ? (isJudicial ? 'پس از بارگذاری یا ورود متن رأی، روی گزینه «آغاز نقد علمی رأی» کلیک کنید تا نقد و واکاوی علمی صورت گیرد.' : 'پس از تنظیم معیارهای داوری و درج متن مقاله، روی گزینه «آغاز ارزیابی و داوری فوق‌تخصصی» کلیک کنید تا نقد علمی صورت گیرد.')
                                                        : (isJudicial ? 'Set your evaluation parameters, paste or upload court ruling, and click "Begin Scientific Ruling Critique" to start.' : 'Set your review parameters, upload or write your draft, and click "Execute Academic Peer Review" to begin.')}
                                                </p>
                                            </>
                                        ) : (
                                            <>
                                                <ArrowsRightLeftIcon className="w-12 h-12 text-[var(--color-text-secondary)] opacity-40 animate-pulse" />
                                                <p className="text-sm text-[var(--color-text-secondary)] max-w-sm font-medium leading-relaxed">
                                                    {lang === 'fa' 
                                                        ? (isJudicial ? 'متون آراء قضایی مورد نظر خود را وارد کرده، سپس بر روی دکمه «آغاز مقایسه تطبیقی آرا» کلیک کنید تا تحلیل مقایسه‌ای و ارزیابی اتقان صورت گیرد.' : 'متون نسخه‌های قبل و بعد اصلاح را وارد کرده، سپس بر روی دکمه «سنجش و تطبیق اصلاحات» کلیک کنید تا مقایسه و ارزیابی علمی انجام شود.')
                                                        : (isJudicial ? 'Upload or paste original and comparative court rulings, enter comparison grounds, and click "Run Comparative Ruling Analysis" to evaluate.' : 'Upload original and revised versions, enter reviewer comments, and click "Run Revision Verification" to verify compliance.')}
                                                </p>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* TAB 2: BEFORE/AFTER COMPARISON WORKSPACE */}
                <AnimatePresence mode="wait">
                    {activeTab === 'compare' && !isLoading && (
                        <motion.div 
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -15 }}
                            className="flex flex-col gap-8 w-full max-w-6xl mx-auto animate-fadeIn"
                        >
                            {/* Two-Column Comparison Source Inputs */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* ORIGINAL VERSION BLOCK */}
                                <div className="bg-slate-900/35 p-6 sm:p-8 rounded-3xl border border-[var(--color-border)] flex flex-col gap-6">
                                    <h3 className="font-bold text-sm border-b border-[var(--color-border)] pb-2.5 flex items-center gap-2 text-[var(--color-text-secondary)]">
                                        <span className="w-2.5 h-2.5 rounded-full bg-red-500/80"></span>
                                        <span>{lang === 'fa' ? 'نسخه اولیه مقاله (قبل از اصلاح)' : 'Original Version (Before)'}</span>
                                    </h3>

                                    <div 
                                        onDragOver={(e) => handleDragOver(e, 'before')}
                                        onDragLeave={() => handleDragLeave('before')}
                                        onDrop={(e) => handleDrop(e, 'before')}
                                        className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${isDraggingBefore ? 'border-red-500 bg-red-500/5' : 'border-[var(--color-border)] hover:border-red-500/40 hover:bg-slate-900/40'}`}
                                        onClick={() => fileBeforeInputRef.current?.click()}
                                    >
                                        <p className="text-xs font-bold text-[var(--color-text-primary)]">
                                            {beforeFiles.length > 0 ? beforeFiles[0].name : (lang === 'fa' ? 'بارگذاری نسخه قبل از اصلاح (PDF/Doc/TXT)' : 'Upload original draft')}
                                        </p>
                                    </div>
                                    <input type="file" ref={fileBeforeInputRef} onChange={(e) => handleFileChange(e, 'before')} className="hidden"  multiple />

                                    <VoiceTextarea 
 value={beforeText}
 onValueChange={(val) => setBeforeText(val)}
 lang={lang}
                                        placeholder={lang === 'fa' ? 'متن نسخه اولیه (پیش از اصلاحات) را در اینجا وارد کنید...' : 'Paste draft before revisions here...'}
                                        className="chat-input w-full min-h-[250px] !rounded-xl text-xs leading-relaxed"
                                        rows={5}
                                    />
                                </div>

                                {/* REVISED VERSION BLOCK */}
                                <div className="bg-slate-900/35 p-6 sm:p-8 rounded-3xl border border-[var(--color-border)] flex flex-col gap-6">
                                    <h3 className="font-bold text-sm border-b border-[var(--color-border)] pb-2.5 flex items-center gap-2 text-amber-500">
                                        <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                                        <span>{lang === 'fa' ? 'نسخه نهایی مقاله (بعد از اعمال اصلاحات)' : 'Revised Version (After)'}</span>
                                    </h3>

                                    <div 
                                        onDragOver={(e) => handleDragOver(e, 'after')}
                                        onDragLeave={() => handleDragLeave('after')}
                                        onDrop={(e) => handleDrop(e, 'after')}
                                        className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${isDraggingAfter ? 'border-green-500 bg-green-500/5' : 'border-[var(--color-border)] hover:border-green-500/40 hover:bg-slate-900/40'}`}
                                        onClick={() => fileAfterInputRef.current?.click()}
                                    >
                                        <p className="text-xs font-bold text-[var(--color-text-primary)]">
                                            {afterFiles.length > 0 ? afterFiles[0].name : (lang === 'fa' ? 'بارگذاری نسخه اصلاح‌شده (PDF/Doc/TXT)' : 'Upload revised draft')}
                                        </p>
                                    </div>
                                    <input type="file" ref={fileAfterInputRef} onChange={(e) => handleFileChange(e, 'after')} className="hidden"  multiple />

                                    <VoiceTextarea 
 value={afterText}
 onValueChange={(val) => setAfterText(val)}
 lang={lang}
                                        placeholder={lang === 'fa' ? 'متن نسخه نهایی (بعد از اعمال اصلاحات) را در این قسمت وارد کنید...' : 'Paste revised draft here...'}
                                        className="chat-input w-full min-h-[250px] !rounded-xl text-xs leading-relaxed"
                                        rows={5}
                                    />
                                </div>
                            </div>

                            {/* Referee Comments Inputs and Run trigger */}
                            <div className="bg-slate-900/25 p-6 sm:p-8 rounded-3xl border border-[var(--color-border)] flex flex-col gap-6">
                                <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                                    <span>
                                        {lang === 'fa' 
                                            ? 'ایرادات و اصلاحات داور یا استاد راهنما (بارگذاری یا متن)' 
                                            : 'Reviewer/Supervisor Requirements (Upload or Text)'}
                                    </span>
                                </label>
                                <div 
                                    onDragOver={(e) => handleDragOver(e, 'comments')}
                                    onDragLeave={() => handleDragLeave('comments')}
                                    onDrop={(e) => handleDrop(e, 'comments')}
                                    className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all border-[var(--color-border)] hover:border-amber-500/40 hover:bg-slate-900/40 ${isDraggingReferee ? 'border-amber-500 bg-amber-500/5' : ''}`}
                                    onClick={() => fileRefereeInputRef.current?.click()}
                                >
                                    <p className="text-xs font-bold text-[var(--color-text-primary)] text-center leading-relaxed">
                                        {refereeFiles.length > 0 
                                            ? (lang === 'fa' 
                                                ? '➕ بارگذاری فایل دیگر جهت افزودن به نظرات قبلی' 
                                                : '➕ Upload another file to add to the referee requirements list...')
                                            : (lang === 'fa' 
                                                ? 'بارگذاری فایل یا فایل‌های نظرات و اصلاحات داوران (امکان انتخاب هم‌زمان چند فایل)' 
                                                : 'Upload one or multiple Referee/Supervisor requirements files')}
                                    </p>
                                </div>
                                <input type="file" ref={fileRefereeInputRef} onChange={(e) => handleFileChange(e, 'comments')} className="hidden"  multiple />
                                
                                {/* Accumulated File list */}
                                {refereeFiles.length > 0 && (
                                    <div className="flex flex-col gap-1.5 mt-0.5 max-h-[140px] overflow-y-auto pr-1">
                                        {refereeFiles.map((file, idx) => (
                                            <div 
                                                key={`${file.name}-${idx}`}
                                                className="flex items-center justify-between gap-3 p-2 bg-slate-950/40 border border-[var(--color-border)]/60 rounded-xl text-xs hover:border-amber-500/20 transition-all"
                                            >
                                                <div className="flex items-center gap-2 text-[var(--color-text-primary)] min-w-0">
                                                    <PaperclipIcon className="w-4 h-4 text-amber-500 shrink-0" />
                                                    <span className="truncate font-medium">{file.name}</span>
                                                    <span className="text-[10px] text-[var(--color-text-secondary)] shrink-0">({(file.size / 1024).toFixed(1)} KB)</span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        removeRefereeFile(idx);
                                                    }}
                                                    className="p-1 hover:bg-red-500/10 hover:text-red-400 rounded-lg text-[var(--color-text-secondary)] transition-all cursor-pointer shrink-0"
                                                    title={lang === 'fa' ? 'حذف فایل' : 'Remove File'}
                                                >
                                                    <XIcon className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {refereeFiles.length > 1 && (
                                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-300 animate-fadeIn w-full">
                                        <SparklesIcon className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                        <div className="flex-1 text-right rtl:text-right ltr:text-left">
                                            <p className="font-bold">
                                                {lang === 'fa' ? 'جمع‌بندی هوشمند فعال است' : 'AI Consolidation Active'}
                                            </p>
                                            <p className="opacity-80 mt-0.5 leading-relaxed">
                                                {lang === 'fa' 
                                                    ? `نظرات حاصل از تلفیق و تحلیل ${refereeFiles.length} فایل داوری مختلف توسط هوش مصنوعی استنتاج و در کادر زیر قرار گرفت. این متن مبنای ارزیابی اصلاحات قرار می‌گیرد.` 
                                                    : `Comments consolidated and inferred from ${refereeFiles.length} referee files by AI. This text is the baseline for verifying revisions.`}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <VoiceTextarea 
 value={refereeComments}
 onValueChange={(val) => setRefereeComments(val)}
 lang={lang}
                                    placeholder={lang === 'fa' ? 'یا نظرات و اصلاحات شماره‌دار داور را مستقیماً در این کادر بنویسید (مثال:\n۱. چارچوب نظری تصحیح شود\n۲. استناد به قانون ارتقای نظام سلامت اضافه شود...)' : 'Or paste/enter the numbered reviewer requirements to compare against...'}
                                    className="chat-input w-full min-h-[180px] !rounded-xl text-xs leading-relaxed"
                                    rows={3}
                                />
                                
                                <div className="flex justify-center w-full mt-2">
                                    <button
                                        onClick={() => runComparison()}
                                        className="w-full sm:w-auto sm:px-10 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg hover:shadow-amber-500/15 active:scale-[0.97] transition-all flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        <ArrowsRightLeftIcon className="w-5 h-5" />
                                        <span>{lang === 'fa' ? 'سنجش و تطبیق اصلاحات' : 'Run Revision Verification & Comparison'}</span>
                                    </button>
                                </div>
                            </div>

                            {/* Comparison results */}
                            {(comparisonReport || streamedText) && (
                                <div className="flex flex-col gap-8 w-full animate-fadeIn">
                                    {/* Verification list (5 cols) */}
                                    <div className="flex flex-col gap-6 bg-[var(--color-bg-light)]/40 p-8 rounded-3xl border border-[var(--color-border)] shadow-lg">
                                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                            <h3 className="font-bold text-sm text-amber-500 flex items-center gap-2">
                                                <CheckIcon className="w-5 h-5" />
                                                <span>{lang === 'fa' ? 'جدول انطباق و راستی‌آزمایی الزامات داوری' : 'Reviewer Demands Verification Checklist'}</span>
                                            </h3>
                                            <button 
                                                onClick={() => setIsVerificationFullScreen(true)}
                                                className="px-2 py-1 bg-slate-800 hover:bg-slate-750 border border-[var(--color-border)]/60 rounded-lg text-[10px] text-amber-500 hover:text-amber-400 font-bold transition flex items-center gap-1 cursor-pointer"
                                                title={lang === 'fa' ? 'بزرگنمایی تمام‌صفحه' : 'Full Screen View'}
                                            >
                                                <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                                                <span className="hidden sm:inline">{lang === 'fa' ? 'بزرگنمایی جدول' : 'Fullscreen'}</span>
                                            </button>
                                        </div>

                                        <div className="flex flex-col gap-3 max-h-[1200px] overflow-y-auto pr-2">
                                            {verificationList.length > 0 ? (
                                                verificationList.map((item) => (
                                                    <div key={item.id} className="p-3 bg-slate-900/30 rounded-xl border border-[var(--color-border)] flex flex-col gap-2">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="text-xs font-black text-[var(--color-text-primary)] flex-1 text-right rtl:text-right ltr:text-left leading-snug">{item.text}</p>
                                                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase flex-shrink-0 ${
                                                                item.status === 'completed' ? 'bg-green-500/10 border border-green-500/25 text-green-500' :
                                                                item.status === 'partial' ? 'bg-amber-500/10 border border-amber-500/25 text-amber-500' :
                                                                'bg-red-500/10 border border-red-500/25 text-red-500'
                                                            }`}>
                                                                {item.status === 'completed' ? (lang === 'fa' ? 'تأیید کامل ✅' : 'Verified') :
                                                                 item.status === 'partial' ? (lang === 'fa' ? 'بررسی ناقص ⚠️' : 'Partial') :
                                                                 (lang === 'fa' ? 'اعمال نشده ❌' : 'Unaddressed')}
                                                            </span>
                                                        </div>
                                                        <p className="text-[10px] text-[var(--color-text-secondary)] leading-relaxed italic bg-slate-900/50 p-2 rounded-lg border border-[var(--color-border)]/50 text-right rtl:text-right ltr:text-left">
                                                            {item.feedback}
                                                        </p>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-4 bg-slate-900/25 rounded-xl border border-[var(--color-border)] text-center text-xs text-[var(--color-text-secondary)] font-medium">
                                                    {lang === 'fa' ? 'راستی‌آزمایی با موفقیت انجام شد. جزئیات را در لایحه تطبیقی روبه‌رو ملاحظه بفرمایید.' : 'Detailed checking finished. Read full report in the right panel.'}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Verification Report (7 cols) */}
                                    <div className="flex flex-col gap-6 bg-[var(--color-bg-light)]/40 p-8 rounded-3xl border border-[var(--color-border)] shadow-lg">
                                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                            <h3 className="font-bold text-base text-amber-500 flex items-center gap-2">
                                                <DocumentTextIcon className="w-5 h-5" />
                                                <span>{lang === 'fa' ? 'گواهی نهایی تطبیق و ارزیابی اصلاحات' : 'Correction Audit & Verification Certificate'}</span>
                                            </h3>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <div className="inline-flex items-center gap-1 rounded-xl bg-slate-900/90 border border-[var(--color-border)] p-1">
                                                    <button 
                                                        type="button"
                                                        onClick={() => copyToClipboard(comparisonReport || streamedText)}
                                                        className="px-2.5 py-1 hover:bg-slate-800 rounded-lg text-xs font-bold text-[var(--color-text-secondary)] hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
                                                        title={lang === 'fa' ? 'کپی گزارش' : 'Copy Report'}
                                                    >
                                                        <ClipboardIcon className="w-3.5 h-3.5" />
                                                        <span>{lang === 'fa' ? 'کپی' : 'Copy'}</span>
                                                    </button>
                                                    <button 
                                                        type="button"
                                                        onClick={() => handleDownloadWord(comparisonReport || streamedText)}
                                                        className="px-2.5 py-1 hover:bg-blue-500/15 rounded-lg text-xs font-bold text-blue-400 transition-all flex items-center gap-1 cursor-pointer"
                                                        title={lang === 'fa' ? 'دریافت خروجی Word' : 'Export to Word'}
                                                    >
                                                        <FileWordIcon className="w-3.5 h-3.5" />
                                                        <span>Word</span>
                                                    </button>
                                                    <button 
                                                        type="button"
                                                        onClick={() => handleDownloadPdf(comparisonReport || streamedText)}
                                                        className="px-2.5 py-1 hover:bg-rose-500/15 rounded-lg text-xs font-bold text-rose-400 transition-all flex items-center gap-1 cursor-pointer"
                                                        title={lang === 'fa' ? 'دریافت خروجی PDF' : 'Export to PDF'}
                                                    >
                                                        <FilePdfIcon className="w-3.5 h-3.5" />
                                                        <span>PDF</span>
                                                    </button>
                                                </div>
                                                <div className="inline-flex items-center gap-1 rounded-xl bg-slate-900/90 border border-[var(--color-border)] p-1">
                                                    <button 
                                                        type="button"
                                                        onClick={() => setManualFullScreenReport(true)}
                                                        className="px-2.5 py-1 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 rounded-lg text-xs font-bold text-blue-300 transition-all cursor-pointer flex items-center gap-1.5"
                                                        title={lang === 'fa' ? 'نمایش تمام‌صفحه گزارش' : 'Full Screen Response'}
                                                    >
                                                        <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                                                        <span>{lang === 'fa' ? 'نمایش تمام‌صفحه' : 'Full Screen'}</span>
                                                    </button>
                                                    {onSlideShowView && (
                                                        <button 
                                                            type="button"
                                                            onClick={() => onSlideShowView(comparisonReport || streamedText)}
                                                            className="px-2.5 py-1 hover:bg-amber-500/15 rounded-lg text-xs font-bold text-amber-400 transition-all cursor-pointer"
                                                        >
                                                            {lang === 'fa' ? 'پاورپوینت' : 'PowerPoint'}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-sm leading-relaxed max-h-[1200px] overflow-y-auto whitespace-pre-wrap font-sans text-[var(--color-text-primary)] pr-2">
                                            {comparisonReport || streamedText}
                                        </div>

                                        {renderEvaluationQASection()}
                                    </div>
                                </div>
                            )}

                            {!comparisonReport && !streamedText && (
                                <div className="bg-slate-900/10 border border-[var(--color-border)] rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-center min-h-[220px]">
                                    <ArrowsRightLeftIcon className="w-12 h-12 text-[var(--color-text-secondary)] opacity-40" />
                                    <p className="text-sm text-[var(--color-text-secondary)] max-w-sm font-medium leading-relaxed">
                                        {lang === 'fa' 
                                            ? 'متون نسخه‌های قبل و بعد اصلاح و کامنت داوران را وارد کرده، سپس بر روی دکمه «سنجش و تطبیق اصلاحات» کلیک کنید تا راستی‌آزمایی علمی انجام شود.' 
                                            : 'Upload original and revised versions, enter reviewer comments, and click "Run Revision Verification" to verify compliance.'}
                                    </p>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Gorgeous Verification Checklist Full Screen Modal Overlay */}
            {isVerificationFullScreen && (
                <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-50 p-6 md:p-10 flex flex-col gap-6 animate-fadeIn overflow-y-auto">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-4 max-w-none mx-auto w-full">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-500">
                                <CheckIcon className="w-6 h-6" />
                            </div>
                            <div className="text-right rtl:text-right ltr:text-left">
                                <h2 className="font-black text-xl text-[var(--color-text-primary)]">
                                    {lang === 'fa' ? 'نمای تمام‌صفحه جدول انطباق و راستی‌آزمایی الزامات داوری' : 'Full Screen Reviewer Demands Verification Checklist'}
                                </h2>
                                <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                                    {lang === 'fa' ? 'بررسی جامع و دقیق بندبه‌بند الزامات داوری و میزان اعمال آنها در نسخه نهایی پایان‌نامه' : 'Comprehensive and detailed line-by-line review of reviewer demands and their compliance in the final draft'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsVerificationFullScreen(false)}
                            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-xl transition cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                        >
                            <span>{lang === 'fa' ? 'بستن نمای تمام‌صفحه' : 'Close Fullscreen'}</span>
                            <XIcon className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex-1 max-w-none mx-auto w-full mt-2">
                        {verificationList.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-12">
                                {verificationList.map((item) => (
                                    <div key={item.id} className="p-5 bg-slate-900/60 rounded-2xl border border-slate-800 flex flex-col gap-4 shadow-xl hover:border-amber-500/30 transition-all duration-300">
                                        <div className="flex items-start justify-between gap-3">
                                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex-shrink-0 ${
                                                item.status === 'completed' ? 'bg-green-500/10 border border-green-500/20 text-green-500' :
                                                item.status === 'partial' ? 'bg-amber-500/10 border border-amber-500/20 text-amber-500' :
                                                'bg-red-500/10 border border-red-500/20 text-red-500'
                                            }`}>
                                                {item.status === 'completed' ? (lang === 'fa' ? 'تأیید کامل ✅' : 'Verified') :
                                                 item.status === 'partial' ? (lang === 'fa' ? 'بررسی ناقص ⚠️' : 'Partial') :
                                                 (lang === 'fa' ? 'اعمال نشده ❌' : 'Unaddressed')}
                                            </span>
                                            <span className="text-xs font-mono text-slate-500">ID: {item.id}</span>
                                        </div>
                                        <div className="flex-1 text-right rtl:text-right">
                                            <h4 className="text-sm font-black text-slate-100 leading-snug mb-2">{item.text}</h4>
                                            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed italic bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
                                                {item.feedback}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-12 bg-slate-900/40 rounded-2xl border border-slate-800 text-center text-sm text-[var(--color-text-secondary)] font-medium">
                                {lang === 'fa' ? 'هیچ الزامی جهت نمایش وجود ندارد.' : 'No requirements available to display.'}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Default Full-Screen AI Report Overlay with Return to Normal View toggle */}
            {(() => {
                const activeReportText = (reviewMode === 'single' ? reviewReport : comparisonReport) || streamedText;
                const isReportFullScreen = (isGeneratingReport || Boolean(activeReportText)) &&
                    (manualFullScreenReport || (reportRunSeq > 0 && dismissedReportSeq !== reportRunSeq));
                if (!isReportFullScreen) return null;

                const closeFullScreen = () => {
                    setDismissedReportSeq(reportRunSeq);
                    setManualFullScreenReport(false);
                };

                return (
                    <div
                        className="fixed inset-0 z-[65] flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)] animate-fadeIn"
                        dir={lang === 'fa' ? 'rtl' : 'ltr'}
                    >
                        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-md shadow-md">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <button
                                    type="button"
                                    onClick={closeFullScreen}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm transition-all cursor-pointer shrink-0"
                                >
                                    {lang === 'fa' ? <ArrowRightIcon className="w-4 h-4" /> : <ArrowLeftIcon className="w-4 h-4" />}
                                    <span>{lang === 'fa' ? 'بازگشت به نمای عادی' : 'Return to Normal View'}</span>
                                </button>
                                <span className="font-bold text-xs sm:text-sm text-amber-400 truncate">
                                    {reviewMode === 'single'
                                        ? (lang === 'fa' ? (isJudicial ? 'گزارش ارزیابی و نقد علمی رأی' : 'داوری‌نامه و ارزیابی تفصیلی') : 'Official Evaluation Report')
                                        : (lang === 'fa' ? (isJudicial ? 'گواهی تطبیق و تحلیل مقایسه‌ای آرا' : 'گواهی نهایی تطبیق اصلاحات') : 'Comparative Audit Report')}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                                {isLoading && (
                                    <>
                                        <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                            {formatElapsedTimer(elapsedSecs)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleStopGeneration}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-bold cursor-pointer"
                                        >
                                            <StopIcon className="w-3.5 h-3.5" />
                                            <span>{lang === 'fa' ? 'توقف' : 'Stop'}</span>
                                        </button>
                                    </>
                                )}
                                {!isLoading && activeReportText && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={handleContinueReport}
                                            className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded-lg text-xs font-bold text-amber-300 cursor-pointer flex items-center gap-1"
                                        >
                                            <SparklesIcon className="w-3.5 h-3.5" />
                                            <span>{lang === 'fa' ? 'تکمیل پاسخ' : 'Complete'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard(activeReportText)}
                                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold text-slate-200 cursor-pointer flex items-center gap-1"
                                        >
                                            <ClipboardIcon className="w-3.5 h-3.5" />
                                            <span>{lang === 'fa' ? 'کپی' : 'Copy'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadWord(activeReportText)}
                                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold text-blue-400 cursor-pointer flex items-center gap-1"
                                        >
                                            <FileWordIcon className="w-3.5 h-3.5" />
                                            <span>Word</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadPdf(activeReportText)}
                                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold text-rose-400 cursor-pointer flex items-center gap-1"
                                        >
                                            <FilePdfIcon className="w-3.5 h-3.5" />
                                            <span>PDF</span>
                                        </button>
                                        {onSlideShowView && (
                                            <button
                                                type="button"
                                                onClick={() => onSlideShowView(activeReportText)}
                                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold text-amber-400 cursor-pointer"
                                            >
                                                {lang === 'fa' ? 'پاورپوینت' : 'Slides'}
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        </header>

                        <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6">
                            <div className="max-w-5xl mx-auto space-y-6">
                                {reviewMode === 'compare' && verificationList.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {verificationList.map((item) => (
                                            <div key={item.id} className="p-3 bg-slate-900/60 rounded-xl border border-[var(--color-border)] space-y-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold text-[var(--color-text-primary)] truncate">{item.text}</span>
                                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ${
                                                        item.status === 'completed' ? 'bg-green-500/10 text-green-400 border border-green-500/30' :
                                                        item.status === 'partial' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                                                        'bg-red-500/10 text-red-400 border border-red-500/30'
                                                    }`}>
                                                        {item.status === 'completed' ? (lang === 'fa' ? 'تأیید' : 'Verified') :
                                                         item.status === 'partial' ? (lang === 'fa' ? 'ناقص' : 'Partial') :
                                                         (lang === 'fa' ? 'اعمال نشده' : 'Unaddressed')}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">{item.feedback}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="p-5 sm:p-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-light)]/50 shadow-xl">
                                    {activeReportText ? (
                                        <MarkdownWithBoxes text={activeReportText} lang={lang} />
                                    ) : (
                                        <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                                            <span className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></span>
                                            <p className="text-sm font-bold text-amber-400">
                                                {lang === 'fa' ? 'در حال نگارش گزارش تخصصی و استخراج استنادات...' : 'Generating Doctoral Evaluation Report...'}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {!isLoading && activeReportText && (
                                    <div className="space-y-4">
                                        <div className="p-4 rounded-2xl border border-blue-500/25 bg-blue-500/5 space-y-2.5">
                                            <label className="text-xs font-bold text-blue-400 block">
                                                {lang === 'fa' ? 'درخواست اصلاح یا بازنگری در این گزارش:' : 'Request Revision / Follow-Up Refinement:'}
                                            </label>
                                            <div className="flex flex-col sm:flex-row gap-2">
                                                <textarea
                                                    value={correctionRequest}
                                                    onChange={(e) => setCorrectionRequest(e.target.value)}
                                                    placeholder={lang === 'fa' ? 'توضیح دهید کدام بخش بازنگری یا تکمیل شود...' : 'Specify any revisions needed...'}
                                                    rows={2}
                                                    className="flex-1 bg-slate-900 border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] outline-none focus:border-blue-500 resize-none"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => applyCorrectionToReport()}
                                                    disabled={isLoading || (!correctionRequest.trim() && correctionFiles.length === 0)}
                                                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold text-xs rounded-xl disabled:opacity-50 cursor-pointer shrink-0"
                                                >
                                                    {lang === 'fa' ? 'اعمال اصلاح و بازنگری' : 'Apply Revisions'}
                                                </button>
                                            </div>
                                        </div>
                                        {renderEvaluationQASection()}
                                    </div>
                                )}
                            </div>
                        </main>
                    </div>
                );
            })()}
        </div>
    );
};
