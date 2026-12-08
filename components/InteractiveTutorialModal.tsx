import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { Language, Content } from '../types';
import { XIcon, SparklesIcon, KheradyarIcon, SendIcon, ArrowRightIcon, ArrowLeftIcon } from './Icons';
import { generateWithFallback, MODEL_BASIS } from '../services/geminiService';
import { processMarkdown } from '../utils/markdownProcessor';

interface InteractiveTutorialModalProps {
    isOpen: boolean;
    onClose: () => void;
    toolKey: string;
    subToolKey: string | null;
    toolTitle: string;
    lang: Language;
}

interface Message {
    id: string;
    role: 'user' | 'model';
    text: string;
}

type MultimediaTutorialTopic = 'all' | 'written' | 'audio' | 'video' | 'voiceCourt';

const InteractiveTutorialModal: React.FC<InteractiveTutorialModalProps> = ({
    isOpen,
    onClose,
    toolKey,
    subToolKey,
    toolTitle,
    lang
}) => {
    const [tutorialText, setTutorialText] = useState<string>('');
    const [isLoadingTutorial, setIsLoadingTutorial] = useState<boolean>(true);
    const [tutorialError, setTutorialError] = useState<string>('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputValue, setInputValue] = useState<string>('');
    const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);
    const [activeMultimediaTopic, setActiveMultimediaTopic] = useState<MultimediaTutorialTopic>('all');
    
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textContainerRef = useRef<HTMLDivElement>(null);

    const isRtl = lang === 'fa';
    const isUnifiedMultimedia = toolKey === 'multimediaAnalysis' || toolKey === 'liveAudio';

    useEffect(() => {
        if (isOpen) {
            const initialTopic: MultimediaTutorialTopic = toolKey === 'liveAudio' ? 'voiceCourt' : 'all';
            setActiveMultimediaTopic(initialTopic);
            fetchTutorial(initialTopic);
            // Reset chat messages
            setMessages([]);
            setInputValue('');
        }
    }, [isOpen, toolKey, subToolKey]);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    useEffect(() => {
        if (!isOpen) return;
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const buildMultimediaPrompt = (topic: MultimediaTutorialTopic) => {
        const scopeMapFa: Record<MultimediaTutorialTopic, string> = {
            all: 'تمامی بخش‌های کارگاه یکپارچه «تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی» شامل: (۱) ادله مکتوب، اسناد و لوایح (متن، تصویر سند، پی‌دی‌اف و ورد)، (۲) ادله صوتی (ضبط زنده، موج صوتی و تفکیک گویندگان)، (۳) ادله تصویری و ویدئویی و کشف جعل و دستکاری جعلی، و (۴) دیوان آوای دادرسی زنده با هر ۵ تالار گفتمان صوتی.',
            written: 'بخش «تحلیل ادله مکتوب (اسناد، لوایح و متون)»: بارگذاری پی‌دی‌اف، ورد، تصویر سند یا درج مستقیم متن با ویرایشگر صوتی و اجرای ۶ پروفایل کالبدشکافی (استخراج اقرار، کشف تناقض، بازسازی گاه‌شمار وقایع، اکراه و قصد باطنی، اصالت سند و دادرسی ۹ مرحله‌ای).',
            audio: 'بخش «تحلیل ادله صوتی»: ضبط زنده جلسه با میکروفون، پخش با سرعت متغیر، پیاده‌سازی دقیق گفتار، پرش زمانی با کلیک روی نشانگر زمان و کشف اقرار و تنش کلامی.',
            video: 'بخش «ادله تصویری و ویدئویی و کشف جعل و دستکاری»: تحلیل فیلم دوربین مداربسته و تصاویر، تطبیق زمانی، بررسی برش صوتی یا تصویری و تشخیص دستکاری یا جعل عمیق.',
            voiceCourt: 'بخش «دیوان آوای دادرسی زنده»: معرفی کامل هر ۵ تالار گفتمان صوتی (۱- دفاع و مشاوره وکیل دادگستری، ۲- بازپرسی و جلسه دفاع کیفری، ۳- شبیه‌ساز دادگاه و استماع قاضی، ۴- منشی، ثبت صورت‌جلسه و دفاعیه پژوهش و دکتری، ۵- تحلیل و مشاوره اسناد صوتی آزاد) به همراه نحوه کار با هر دو موتور «نوبتی دکتری با قرائت عصبی» و «گفتگوی همزمان صوتی زنده» و انتقال مستقیم متن پیاده‌سازی‌شده جلسه به بخش کالبدشکافی ادله.'
        };
        const scopeMapEn: Record<MultimediaTutorialTopic, string> = {
            all: 'All 4 unified workbench modes: (1) Written Evidence (PDF/DOCX/TXT/Images & direct paste), (2) Audio Forensics, (3) Video & Deepfake Forensics, and (4) Live Voice Courtroom covering all 5 voice halls.',
            written: 'Written Evidence Forensics mode (PDF, Word, scanned images, or direct dictation) across all 6 evidentiary forensic profiles.',
            audio: 'Audio Forensics mode: live microphone recording, variable-speed playback, Gemini 3.5 verbatim transcription, clickable [MM:SS] timestamps, and stress/admission analysis.',
            video: 'Video & Visual Forensics mode: CCTV/video inspection, deepfake & splicing detection, and chronological alibi cross-checking.',
            voiceCourt: 'Live Voice Courtroom Portal: all 5 voice halls (Attorney Counsel, Judicial Hearing Simulation, Court Clerk & PhD Defense Transcript, General Forensic Oral Consultation, and Document Audio Grounding) plus both Doctoral Turn Stream (Neural TTS) and Gemini 3.8 Live bidirectional WebSocket.'
        };
        return isRtl
            ? `شما مربی و معمار حقوقی سامانه «خِرَدیار هوشمند» هستید.
لطفاً یک آموزش جامع، تفصیلی، گام‌به‌گام و کاملاً عملیاتی برای «${toolTitle}» با تمرکز بر:
${scopeMapFa[topic]}

ساختار آموزش با Markdown خوانا و حرفه‌ای:
۱. **معرفی و معماری یکپارچه ابزار** (نقش هر تب و مزیت ادغام ادله مکتوب، صوتی، ویدیویی و دیوان آوا)
۲. **راهنمای عملیاتی گام‌به‌گام** (ورودی‌ها، ۶ پروفایل کالبدشکافی، ۵ تالار گفتمان صوتی، و انتقال مستقیم متن پیاده‌سازی‌شده از دیوان آوا به کالبدشکافی)
۳. **سناریوی واقعی دادرسی حقوقی و کیفری** (مثال ملموس ترکیب اقرار صوتی یا پیامک/سند مکتوب با شبیه‌سازی جلسه دادرسی)
۴. **نکات طلایی، کنترل تکمیل پاسخ و خروجی‌های Word/PDF/اسلاید**

زبان پاسخ: فارسی رسمی، روان و دقیق.`
            : `You are KheradYar's Lead Forensic Legal Instructor.
Provide a comprehensive, step-by-step operational tutorial for "${toolTitle}" focusing on:
${scopeMapEn[topic]}

Structure in clean Markdown:
1. **Unified Workbench Architecture & Capabilities**
2. **Step-by-Step Operational Guide** (6 Forensic Profiles, 5 Live Voice Halls, and Transcript-to-Forensics Transfer)
3. **Real Litigation Scenario**
4. **Pro Tips, Seamless Completion & Courtroom Exports**`;
    };

    const fetchTutorial = async (topicOverride?: MultimediaTutorialTopic) => {
        const topic = topicOverride ?? activeMultimediaTopic;
        setIsLoadingTutorial(true);
        setTutorialError('');
        setTutorialText('');

        const prompt = isUnifiedMultimedia
            ? buildMultimediaPrompt(topic)
            : (isRtl
                ? `شما دستیار حقوقی هوشمند فوق پیشرفته «خردیار» هستید.
لطفاً یک آموزش تفصیلی، گام‌به‌گام و عملیاتی برای ابزار حقوقی «${toolTitle}» در وب‌سایت ارائه دهید.
این آموزش باید شامل بخش‌های زیر باشد که با فرمت زیبا و خوانای Markdown (با هدرهای جذاب، لیست‌های نشانه‌دار و جداول در صورت نیاز) نگارش شود:

۱. **معرفی و کاربرد کلیدی ابزار**: عملکرد اصلی این ابزار چیست و چه کمکی به وکیل یا پژوهشگر می‌کند؟
۲. **راهنمای گام‌به‌گام کار با ابزار**: مراحل دقیق استفاده از آن در برنامه (مانند ورودی‌ها، بارگذاری فایل و تنظیمات).
۳. **یک سناریو و مثال واقعی دادرسی**: مثالی از چگونگی حل یک چالش در پرونده‌های قضایی ایران به کمک این ابزار.
۴. **نکات طلایی و ترفندها**: چطور بهترین نتیجه و بالاترین دقت را از خروجی‌های این بخش دریافت کنیم.

زبان پاسخ حتماً فارسی حرفه‌ای و حقوقی باشد.`
                : `You are KheradYar, an advanced AI legal engineer.
Please provide a highly detailed, step-by-step, and operational tutorial for the legal tool "${toolTitle}" in this application.
The tutorial must be written in beautiful, readable Markdown format with these exact sections:

1. **Introduction & Core Value**: What is the primary function of this tool and how does it help a lawyer or researcher?
2. **Step-by-Step User Guide**: Detailed instructions on how to interact with it (inputs, uploads, and wizard flows).
3. **Real-world Case Scenario**: A concrete example of how to solve a real-world legal issue using this tool.
4. **Pro Tips & Strategies**: How to maximize efficiency and achieve the highest precision in the outputs.

The language of the response must be professional English.`);

        try {
            const result = await generateWithFallback({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                system_instruction: {
                    parts: [{ text: isRtl ? "شما مربی و مدرس حقوقی خردیار هستید. آموزش‌های شما باید دقیق، جامع و کاربردی باشند." : "You are KheradYar, a legal trainer. Your explanations must be detailed, comprehensive, and actionable." }]
                }
            }, MODEL_BASIS);

            if (result && result.text) {
                setTutorialText(result.text);
            } else {
                throw new Error(isRtl ? 'پاسخی دریافت نشد.' : 'No response received.');
            }
        } catch (error: any) {
            console.error('Failed to generate tutorial:', error);
            setTutorialError(isRtl ? 'خطا در بارگذاری آموزش تفصیلی. لطفاً مجدداً تلاش کنید.' : 'Failed to load detailed tutorial. Please try again.');
        } finally {
            setIsLoadingTutorial(false);
        }
    };

    const handleSendMessage = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const text = inputValue.trim();
        if (!text || isSendingMessage) return;

        const userMsg: Message = {
            id: Math.random().toString(36).substring(7),
            role: 'user',
            text
        };

        setMessages(prev => [...prev, userMsg]);
        setInputValue('');
        setIsSendingMessage(true);

        // Build history for Gemini
        const chatHistory: Content[] = [
            {
                role: 'user',
                parts: [{ text: `در رابطه با ابزار حقوقی «${toolTitle}»، این راهنما یا آموزش تفصیلی تولید شده است:\n\n${tutorialText}\n\nمن می‌خواهم سوالاتی درباره عملکرد، ترفندها یا بخش خاصی از این آموزش بپرسم.` }]
            },
            {
                role: 'model',
                parts: [{ text: isRtl ? 'متوجه شدم. آماده پاسخگویی به هرگونه سوال، رفع ابهام یا ارائه توضیحات بیشتر در خصوص این ابزار و نحوه کارکرد آن هستم. بفرمایید.' : 'Understood. I am ready to answer any questions or provide clarifications regarding this tool.' }]
            }
        ];

        // Add user/model conversation history
        messages.forEach(m => {
            chatHistory.push({
                role: m.role,
                parts: [{ text: m.text }]
            });
        });

        // Add current prompt
        chatHistory.push({
            role: 'user',
            parts: [{ text }]
        });

        try {
            const systemPrompt = isRtl
                ? `شما کارشناس آموزش و پشتیبانی ابزار حقوقی خردیار هستید. سوالات کاربر در مورد ابزار «${toolTitle}» را با دقت حقوقی، مثال‌های ملموس و زبانی بسیار روان پاسخ دهید.`
                : `You are the KheradYar training and support specialist. Answer the user's questions about the "${toolTitle}" tool with legal precision, practical examples, and clear guidance.`;

            const response = await generateWithFallback({
                contents: chatHistory,
                system_instruction: {
                    parts: [{ text: systemPrompt }]
                }
            }, MODEL_BASIS);

            if (response && response.text) {
                setMessages(prev => [...prev, {
                    id: Math.random().toString(36).substring(7),
                    role: 'model',
                    text: response.text
                }]);
            }
        } catch (error) {
            console.error('Failed to get answer:', error);
            setMessages(prev => [...prev, {
                id: Math.random().toString(36).substring(7),
                role: 'model',
                text: isRtl ? 'با عذرخواهی، در ارتباط با همیار هوشمند خطایی رخ داد. لطفاً سوال خود را مجدداً ارسال کنید.' : 'Sorry, a connection error occurred. Please resend your question.'
            }]);
        } finally {
            setIsSendingMessage(false);
        }
    };

    const multimediaTopicTabs: { key: MultimediaTutorialTopic; labelFa: string; labelEn: string }[] = [
        { key: 'all', labelFa: 'نمای جامع ۴ بخش', labelEn: 'Full 4-Mode Overview' },
        { key: 'written', labelFa: '۱. ادله مکتوب', labelEn: '1. Written Forensics' },
        { key: 'audio', labelFa: '۲. ادله صوتی', labelEn: '2. Audio Forensics' },
        { key: 'video', labelFa: '۳. ویدئو و کشف دستکاری جعلی', labelEn: '3. Video & Deepfake' },
        { key: 'voiceCourt', labelFa: '۴. دیوان آوای دادرسی (۵ تالار)', labelEn: '4. Live Voice Courtroom (5 Halls)' },
    ];

    const modalNode = (
        <div
            className="fixed inset-0 w-screen h-screen z-[1200] bg-[var(--color-bg)] flex flex-col overflow-hidden animate-fadeIn"
            dir={isRtl ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
        >
            <div className="w-full h-full flex flex-col min-h-0 overflow-hidden">
                {/* Header Section */}
                <div className="px-4 sm:px-8 py-4 bg-gradient-to-r from-indigo-700 via-blue-700 to-indigo-800 border-b border-[var(--color-border)] flex flex-col gap-3 flex-shrink-0 shadow-md">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3.5">
                            <div className="bg-white/10 p-2.5 rounded-xl backdrop-blur border border-white/20">
                                <SparklesIcon className="w-6 h-6 text-blue-100" />
                            </div>
                            <div className="text-right rtl:text-right ltr:text-left">
                                <span className="text-xs uppercase font-extrabold text-blue-100 tracking-wider">
                                    {isRtl ? 'کارگاه آموزشی هوشمند خردیار' : 'KheradYar Intelligent Workshop'}
                                </span>
                                <h2 className="text-xl sm:text-2xl font-black text-white font-lalezar mt-0.5 tracking-wide">
                                    {isRtl ? `آموزش تفصیلی و تعاملی: ${toolTitle}` : `Interactive Tutorial: ${toolTitle}`}
                                </h2>
                            </div>
                        </div>
                        <button 
                            type="button"
                            onClick={onClose} 
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-rose-500/80 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 border border-white/20"
                            title={isRtl ? 'بستن آموزش' : 'Close'}
                        >
                            <XIcon className="w-4 h-4" />
                            <span>{isRtl ? 'بستن و بازگشت' : 'Close & Return'}</span>
                        </button>
                    </div>
                    {isUnifiedMultimedia && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {multimediaTopicTabs.map(tab => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    disabled={isLoadingTutorial}
                                    onClick={() => {
                                        setActiveMultimediaTopic(tab.key);
                                        fetchTutorial(tab.key);
                                    }}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        activeMultimediaTopic === tab.key
                                            ? 'bg-amber-400 text-slate-950 shadow-sm'
                                            : 'bg-white/10 hover:bg-white/20 text-blue-50 border border-white/15'
                                    }`}
                                >
                                    {isRtl ? tab.labelFa : tab.labelEn}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Main Content Pane Split */}
                <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-[var(--color-bg)]">
                    
                    {/* Left Pane: Tutorial content (Scrollable Markdown) */}
                    <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-l border-[var(--color-border)] min-h-0 overflow-hidden">
                        <div className="p-4 sm:p-5 bg-[var(--color-bg-light)] border-b border-[var(--color-border)] flex items-center gap-3 shadow-sm">
                            <KheradyarIcon className="w-8 h-8 rounded-lg" expandable lang={lang} />
                            <span className="text-lg sm:text-xl font-black text-[var(--color-text-primary)] tracking-wide">
                                {isRtl ? 'سند راهنمای کاربردی ابزار' : 'Operational Tool Documentation'}
                            </span>
                        </div>
                        <div ref={textContainerRef} className="flex-1 overflow-y-auto p-6 sm:p-10 scroll-smooth">
                            {isLoadingTutorial ? (
                                <div className="h-full flex flex-col items-center justify-center space-y-4">
                                    <div className="relative w-16 h-16">
                                        <div className="absolute inset-0 border-4 border-indigo-600/20 rounded-full"></div>
                                        <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-lg font-extrabold text-[var(--color-text-primary)]">
                                            {isRtl ? 'در حال نگارش مستندات تفصیلی توسط هوش مصنوعی...' : 'Drafting detailed guide with AI...'}
                                        </p>
                                        <p className="text-base text-[var(--color-text-secondary)] mt-2 animate-pulse font-medium">
                                            {isRtl ? 'بررسی شیوه‌های کاربردی، سناریوها و نکات بهینه دادرسی' : 'Analyzing operational methods, scenarios, and optimal strategies'}
                                        </p>
                                    </div>
                                </div>
                            ) : tutorialError ? (
                                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                                    <div className="p-4 bg-red-500/10 rounded-full border border-red-500/20 text-red-500">
                                        <XIcon className="w-8 h-8" />
                                    </div>
                                    <div>
                                        <p className="text-base font-extrabold text-[var(--color-text-primary)]">{tutorialError}</p>
                                        <button 
                                            type="button"
                                            onClick={() => fetchTutorial()}
                                            className="mt-3 px-5 py-2.5 bg-indigo-600 text-white rounded-lg font-bold text-base hover:bg-indigo-500 transition shadow-sm cursor-pointer"
                                        >
                                            {isRtl ? 'تلاش مجدد' : 'Retry'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div 
                                    className="article-content leading-relaxed text-[1.18rem] sm:text-[1.24rem] text-[var(--color-text-primary)]"
                                    dangerouslySetInnerHTML={{ __html: processMarkdown(tutorialText) }}
                                ></div>
                            )}
                        </div>
                    </div>

                    {/* Right Pane: Interactive Chat Q&A */}
                    <div className="w-full lg:w-[460px] xl:w-[500px] flex flex-col bg-[var(--color-bg-light)]/20 min-h-[300px] lg:min-h-0 overflow-hidden">
                        <div className="p-4 sm:p-5 bg-[var(--color-bg-light)] border-b border-[var(--color-border)] flex items-center gap-3 shadow-sm">
                            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-base sm:text-lg font-black text-[var(--color-text-primary)]">
                                {isRtl ? 'همیار پاسخگوی تعاملی (رفع اشکال و سوالات)' : 'Interactive Q&A Support'}
                            </span>
                        </div>

                        {/* Message Stream */}
                        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 min-h-0">
                            {messages.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[var(--color-text-tertiary)] opacity-90">
                                    <KheradyarIcon className="w-20 h-20 mb-3.5 rounded-2xl shadow-md" expandable lang={lang} />
                                    <p className="text-base font-bold text-[var(--color-text-primary)] mb-1.5">
                                        {isRtl ? 'سوال خود را بپرسید!' : 'Ask your questions!'}
                                    </p>
                                    <p className="text-sm max-w-[280px] leading-relaxed text-[var(--color-text-secondary)]">
                                        {isRtl 
                                            ? 'بخشی از راهنما برای شما مبهم است؟ ابهامات و سوالات حقوقی یا فنی خود را مطرح کنید تا سریع پاسخ بگیرید.' 
                                            : 'Is any part of the guide unclear? Ask legal or technical questions about this tool and get fast replies.'}
                                    </p>
                                </div>
                            ) : (
                                messages.map((m) => (
                                    <div 
                                        key={m.id}
                                        className={`flex flex-col max-w-[90%] ${m.role === 'user' ? 'ms-auto items-end' : 'me-auto items-start'}`}
                                    >
                                        <div 
                                            className={`p-4 rounded-xl text-base sm:text-[1.08rem] leading-relaxed ${
                                                m.role === 'user' 
                                                    ? 'bg-indigo-600 text-white rounded-ee-none font-medium shadow-sm' 
                                                    : 'bg-[var(--color-bg-light)] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-es-none font-normal shadow-xs'
                                            }`}
                                        >
                                            <p className="whitespace-pre-wrap">{m.text}</p>
                                        </div>
                                        <span className="text-xs font-bold text-[var(--color-text-tertiary)] mt-1 px-1">
                                            {m.role === 'user' ? (isRtl ? 'شما' : 'You') : (isRtl ? 'خردیار' : 'KheradYar')}
                                        </span>
                                    </div>
                                ))
                            )}
                            {isSendingMessage && (
                                <div className="flex items-center gap-2 me-auto max-w-[85%]">
                                    <div className="bg-[var(--color-bg-light)] border border-[var(--color-border)] p-3.5 rounded-xl rounded-es-none">
                                        <div className="flex gap-1.5">
                                            <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce"></span>
                                            <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce delay-100"></span>
                                            <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce delay-200"></span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Chat Input Field */}
                        <form 
                            onSubmit={handleSendMessage}
                            className="p-3.5 bg-[var(--color-bg-light)]/90 border-t border-[var(--color-border)] flex gap-2.5 flex-shrink-0"
                        >
                            <input 
                                type="text"
                                value={inputValue}
                                onChange={e => setInputValue(e.target.value)}
                                disabled={isLoadingTutorial || isSendingMessage}
                                placeholder={isRtl ? 'آیا سوالی در مورد این بخش دارید؟ بپرسید...' : 'Do you have questions? Ask here...'}
                                className="flex-1 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-base text-[var(--color-text-primary)] focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 disabled:opacity-50"
                            />
                            <button
                                type="submit"
                                disabled={!inputValue.trim() || isSendingMessage || isLoadingTutorial}
                                className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition disabled:opacity-40 cursor-pointer flex items-center justify-center flex-shrink-0"
                            >
                                <SendIcon className="w-5 h-5" />
                            </button>
                        </form>
                    </div>

                </div>
            </div>
        </div>
    );

    if (typeof document !== 'undefined') {
        return ReactDOM.createPortal(modalNode, document.body);
    }

    return modalNode;
};

export default InteractiveTutorialModal;
