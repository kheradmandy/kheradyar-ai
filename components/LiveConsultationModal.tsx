import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import ReactDOM from 'react-dom';
import {
    streamGeminiResponse,
    MODEL_BASIS,
    transcribeAudioBase64ViaServer,
} from '../services/geminiService';
import { GeminiLiveClient, LiveStatus } from '../services/liveSession';
import { speechPlayer } from '../utils/speechPlayer';
import { processMarkdown, stripMarkdownSymbols } from '../utils/markdownProcessor';
import {
    resolveJurisdictionProfile,
    isIranJurisdiction,
    sanitizeInstructionForJurisdiction,
    buildJurisdictionSystemPreamble,
    buildJurisdictionUserPromptFrame,
} from '../utils/jurisdictionEnforcer';
import { getIndependentLegalInferenceDirective } from '../instructions';
import {
    MicrophoneIcon,
    XIcon,
    UserTieIcon,
    BuildingLibraryIcon,
    EyeAlertIcon,
    SignalIcon,
    GavelIcon,
    StopIcon,
    LibraryIcon,
    TrashIcon,
    PaperclipIcon,
    SparklesIcon,
} from './Icons';
import {
    Language,
    StoredFile,
    Content,
    ResponseLanguage,
    ResponseMode,
    AIEngineConfig,
} from '../types';

interface LiveConsultationModalProps {
    isOpen: boolean;
    onClose: () => void;
    lang: Language;
    selectedCountry?: string;
    responseLanguage?: ResponseLanguage;
    responseMode?: ResponseMode;
    aiEngineConfig?: AIEngineConfig;
    knowledgeBaseFiles?: StoredFile[];
    onKnowledgeBaseFilesChange?: (newFiles: FileList | null) => void;
    onKnowledgeBaseFileRemove?: (fileToRemove: StoredFile) => void;
    onToggleFileActive?: (file: StoredFile) => void;
    onTransferToMultimedia?: (file: File) => void;
    onSlideShowView?: (text: string) => void;
    onTriggerDetailedTutorial?: (toolKey: string, subToolKey: string | null, title: string) => void;
    onFullScreenView?: (text: string) => void;
    embedded?: boolean;
    onTransferTranscriptText?: (transcript: string, mode: 'written' | 'audio') => void;
    onSwitchForensicTab?: (tab: 'written' | 'audio' | 'video') => void;
}

type LiveMode = 'general' | 'lawyer' | 'court' | 'clerk' | 'document' | null;
type VoiceTransportMode = 'turn' | 'realtime';

interface LiveChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
    timestamp: Date;
}

interface ModeConfig {
    id: LiveMode;
    title: string;
    subTitle: string;
    description: string;
    icon: React.FC<{ className?: string }>;
    instruction: string;
    color: string;
    glowColor: string;
    example: string;
}

const RESPONSE_LANGUAGE_LABELS: Record<string, { fa: string; en: string; tts: 'fa-IR' | 'en-US' }> = {
    fa: { fa: 'فارسی معیار قضایی (Farsi/Persian)', en: 'Persian (Farsi)', tts: 'fa-IR' },
    en: { fa: 'انگلیسی حقوقی (English)', en: 'English', tts: 'en-US' },
    ar: { fa: 'عربی فصیح قضایی (Arabic)', en: 'Arabic', tts: 'fa-IR' },
    fr: { fa: 'فرانسوی حقوقی (French)', en: 'French', tts: 'en-US' },
    de: { fa: 'آلمانی حقوقی (German)', en: 'German', tts: 'en-US' },
    es: { fa: 'اسپانیایی حقوقی (Spanish)', en: 'Spanish', tts: 'en-US' },
    zh: { fa: 'چینی حقوقی (Chinese)', en: 'Chinese', tts: 'en-US' },
};

const LiveConsultationModal: React.FC<LiveConsultationModalProps> = ({
    isOpen,
    onClose,
    lang,
    selectedCountry = 'Iran',
    responseLanguage,
    responseMode = 'academic',
    aiEngineConfig,
    knowledgeBaseFiles = [],
    onKnowledgeBaseFilesChange,
    onKnowledgeBaseFileRemove,
    onToggleFileActive,
    onTransferToMultimedia,
    onSlideShowView,
    onTriggerDetailedTutorial,
    onFullScreenView,
    embedded = false,
    onTransferTranscriptText,
    onSwitchForensicTab,
}) => {
    const [selectedMode, setSelectedMode] = useState<LiveMode>(null);
    const [voiceTransport, setVoiceTransport] = useState<VoiceTransportMode>('turn');
    const [liveStatus, setLiveStatus] = useState<LiveStatus>('disconnected');
    const [liveMuted, setLiveMuted] = useState(false);
    const [liveExtendedThinking, setLiveExtendedThinking] = useState(false);
    const [activeLiveModel, setActiveLiveModel] = useState<string>('gemini-3.8-live');

    const [status, setStatus] = useState<'idle' | 'listening' | 'recording' | 'transcribing' | 'thinking' | 'speaking' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);
    const [messages, setMessages] = useState<LiveChatMessage[]>([]);
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
    const [inputText, setInputText] = useState('');
    const [audioLevel, setAudioLevel] = useState(0);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [useServerRecorder, setUseServerRecorder] = useState<boolean>(false);

    // Vocal & grounding settings
    const [speechRate, setSpeechRate] = useState<number>(1.0);
    const [speechLanguage, setSpeechLanguage] = useState<'fa-IR' | 'en-US'>(() => {
        if (responseLanguage && RESPONSE_LANGUAGE_LABELS[responseLanguage]) {
            return RESPONSE_LANGUAGE_LABELS[responseLanguage].tts;
        }
        return lang === 'fa' ? 'fa-IR' : 'en-US';
    });
    const [showSpeechGuide, setShowSpeechGuide] = useState(false);
    const [groundOnFiles, setGroundOnFiles] = useState<boolean>(knowledgeBaseFiles.length > 0);
    const [selectedFileNames, setSelectedFileNames] = useState<string[]>(
        knowledgeBaseFiles.filter(f => f.isActive !== false).map(f => f.name)
    );

    const hasWebSpeechRecognition = useMemo(() => {
        if (typeof window === 'undefined') return false;
        return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
    }, []);

    const hasPersianVoiceSupport = useMemo(() => {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
        const currentVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
        const faVoice = currentVoices.find(
            v =>
                v.lang.toLowerCase().startsWith('fa') ||
                v.name.toLowerCase().includes('persian') ||
                v.name.toLowerCase().includes('farsi') ||
                v.name.toLowerCase().includes('dilara')
        );
        const arVoice = currentVoices.find(
            v =>
                v.lang.toLowerCase().startsWith('ar') ||
                v.name.toLowerCase().includes('arabic') ||
                v.name.toLowerCase().includes('laila') ||
                v.name.toLowerCase().includes('muna')
        );
        return Boolean(faVoice || arVoice);
    }, [voices]);

    const isAnyFileProcessing = knowledgeBaseFiles.some(
        f => f.processingStatus && f.processingStatus !== 'complete' && f.processingStatus !== 'error'
    );

    // Refs
    const recognitionRef = useRef<any>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const recordedChunksRef = useRef<Blob[]>([]);
    const recorderStreamRef = useRef<MediaStream | null>(null);
    const liveClientRef = useRef<GeminiLiveClient | null>(null);
    const audioIntervalRef = useRef<number | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const messagesRef = useRef<LiveChatMessage[]>([]);
    const activeRealtimeUserIdRef = useRef<string | null>(null);
    const activeRealtimeModelIdRef = useRef<string | null>(null);
    const isRtl = lang === 'fa';

    useEffect(() => {
        messagesRef.current = messages;
    }, [messages]);

    // Sync speechLanguage when UI language or independent responseLanguage changes
    useEffect(() => {
        if (responseLanguage && RESPONSE_LANGUAGE_LABELS[responseLanguage]) {
            setSpeechLanguage(RESPONSE_LANGUAGE_LABELS[responseLanguage].tts);
        } else {
            setSpeechLanguage(lang === 'fa' ? 'fa-IR' : 'en-US');
        }
    }, [lang, responseLanguage]);

    // Dismiss on Escape key
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    // Subscribe to unified speechPlayer state (Neural Server TTS + offline fallback)
    useEffect(() => {
        const unsubscribe = speechPlayer.subscribe((state) => {
            setIsSpeaking(state.isPlaying && !state.isPaused);
            if (state.isPlaying && !state.isPaused) {
                setStatus(prev => (prev === 'listening' || prev === 'recording' || prev === 'thinking' ? prev : 'speaking'));
            } else {
                setStatus(prev => (prev === 'speaking' ? 'idle' : prev));
            }
        });
        return unsubscribe;
    }, []);

    // Track browser voices for offline fallback notice
    useEffect(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            const updateVoices = () => {
                const available = window.speechSynthesis.getVoices();
                if (available && available.length > 0) {
                    setVoices(available);
                }
            };
            updateVoices();
            window.speechSynthesis.addEventListener('voiceschanged', updateVoices);
            return () => {
                window.speechSynthesis.removeEventListener('voiceschanged', updateVoices);
            };
        }
    }, []);

    // Synchronize selected files accurately on upload/delete or external isActive changes
    const lastFilesSignatureRef = useRef<string>('');
    useEffect(() => {
        if (knowledgeBaseFiles && knowledgeBaseFiles.length > 0) {
            const sig = knowledgeBaseFiles.map(f => `${f.name}:${f.isActive !== false ? '1' : '0'}`).join('|');
            if (sig !== lastFilesSignatureRef.current) {
                const activeFileNames = knowledgeBaseFiles.filter(f => f.isActive !== false).map(f => f.name);
                setSelectedFileNames(activeFileNames);
                lastFilesSignatureRef.current = sig;
                if (activeFileNames.length > 0) {
                    setGroundOnFiles(true);
                }
            }
        } else {
            setSelectedFileNames([]);
            lastFilesSignatureRef.current = '';
            setGroundOnFiles(false);
        }
    }, [knowledgeBaseFiles]);

    const modes: ModeConfig[] = useMemo(() => [
        {
            id: 'general',
            title: isRtl ? 'راهبری راهبردی قضایی' : 'General & Case Strategy Co-Pilot',
            subTitle: isRtl ? 'مشاوره همه‌جانبه دفاعی و ماهوی' : 'Substantive Case Brainstorming',
            description: isRtl
                ? (isIranJurisdiction(selectedCountry)
                    ? 'تالار گفتمان صوتی دوطرفه و زنده برای همفکری همزمان در تدوین سناریوی لایحه‌نویسی، طراحی نقشه دفاعی و بررسی مواد قانونی با اتکا به دکترین صائب و آرای وحدت رویه.'
                    : `تالار گفتمان صوتی دوطرفه و زنده برای همفکری همزمان در تدوین سناریوی لایحه‌نویسی، طراحی نقشه دفاعی و بررسی قوانین موضوعه و رویه محاکم ${resolveJurisdictionProfile(selectedCountry).nameFa}.`)
                : 'A real-time interactive voice workspace for oral defense strategy formulation, litigation roadmaps, and statutory cross-checks.',
            icon: SignalIcon,
            color: 'from-blue-600 to-indigo-700',
            glowColor: 'shadow-blue-500/25',
            example: isRtl
                ? '«چه راه‌کارهایی برای دفاع از دعوای بطلان معامله به جهت فقدان قصد وجود دارد؟»'
                : 'What strategy should be adopted to defend against a petition to void a contract?',
            instruction: `Your role is a Senior Judicial Strategist at doctoral rank. Address the user with authority, utilizing formal, precise legal terminology. Ground every thesis rigorously in governing statutory codes, doctrine, and precedents, delivering an actionable defensive and substantive roadmap.`,
        },
        {
            id: 'court',
            title: isRtl ? 'کارگاه صوتی دادرسی (قاضی تفتیشی)' : 'Courtroom Simulator (Strict Judge)',
            subTitle: isRtl ? 'شبیه‌ساز دادرسی و به چالش کشیدن دفاعیات' : 'Stress & Adversarial Challenge',
            description: isRtl
                ? 'کارگاه شبیه‌ساز دادرسی در نقش قاضی عالی‌رتبه و سخت‌گیر یا وکیل حریف؛ دفاعیات شما را شنیده و با پرسش‌های تیزقضایی، ایرادات شکلی، فقدان سمت و تناقضات ادله را به چالش می‌کشد.'
                : 'An adversarial voice courtroom simulator acting as a strict appellate tribunal challenging legal reasoning, standing, and evidentiary weight.',
            icon: BuildingLibraryIcon,
            color: 'from-rose-600 to-red-800',
            glowColor: 'shadow-red-500/25',
            example: isRtl
                ? '«سمت و ذینفع بودن موکل شما در دعوای حاضر اساساً مستند به کدام مدرک صریح است؟»'
                : 'On what specific statutory basis and precedent do you establish standing for your claim?',
            instruction: `Your role is an adversarial, strict Court of Appeals Judge. Probe procedural defenses, standing, statute of limitations, burden of proof, and logical fallacies directly while citing exact procedural statutes.`,
        },
        {
            id: 'lawyer',
            title: isRtl ? 'وکیل همدل با ردیابی عاطفی موکل' : 'Empathetic Attorney & Client Desk',
            subTitle: isRtl ? 'تسکین اضطراب و هدایت متین حقوقی' : 'Empathy & Sound Reassurance',
            description: isRtl
                ? 'گفتمان صوتی هوشمند مبتنی بر ردیابی نشانه‌های لحن و اضطراب موکل؛ ضمن ارائه آرامش و اطمینان حرفه‌ای، راهکارهای فوری شکلی و ماهوی حفظ حقوق را با دقت تبیین می‌نماید.'
                : 'A calm, authoritative consultation desk sensing vocal distress and providing structured, protective statutory pathways.',
            icon: UserTieIcon,
            color: 'from-emerald-600 to-teal-700',
            glowColor: 'shadow-emerald-500/25',
            example: isRtl
                ? '«ابلاغیه تخلیه اضطراری دریافت کرده‌ام و بسیار نگران هستم. از نظر قانونی چقدر زمان دارم؟»'
                : 'I have received an urgent eviction order and am deeply worried. What legal remedies exist?',
            instruction: `Your role is an empathetic yet authoritative Senior Partner Attorney. Begin with calm, reassuring clarity explaining that structured statutory remedies exist, then provide an exhaustive doctoral step-by-step procedural protection plan.`,
        },
        {
            id: 'clerk',
            title: isRtl ? 'منشی دیدبان و کارآگاه منطقی' : 'Factual Auditor (Deception Tracker)',
            subTitle: isRtl ? 'ناظر، ردیاب تناقضات و مغالطات' : 'Whisper Auditor & Fallacy Spotter',
            description: isRtl
                ? 'ممیز صوتی دقیق که جریان اظهارات و استدلال‌های شما را کالبدشکافی کرده و هرگونه مغالطه منطقی، تعارض زمانی یا نقض مفاد اسناد و مواد قانونی را فوراً مستنداً گوشزد می‌نماید.'
                : 'An auditory legal auditor dissecting spoken testimony for rhetorical fallacies, timeline contradictions, and statutory conflicts.',
            icon: EyeAlertIcon,
            color: 'from-amber-500 to-orange-700',
            glowColor: 'shadow-amber-500/25',
            example: isRtl
                ? '«در پاراگراف نخست بر غیرتجاری بودن ملک تأکید شد، اما بند سوم اشاره به دریافت سرقفلی دارد.»'
                : 'Contradiction spotted: previously asserted residential lease, now claiming commercial goodwill rights.',
            instruction: `Your role is a Forensic Factual Auditor. Identify every factual contradiction, temporal mismatch, burden-of-proof inversion, or statutory violation with pinpoint precision and documented legal consequences.`,
        },
        {
            id: 'document',
            title: isRtl ? 'دستیار صوتی همزمان پرونده‌محور' : 'File-Grounded Verbal Companion',
            subTitle: isRtl ? 'اتصال صوتی مستقیم به کتابخانه اسناد شخصی' : 'Vocal Copilot over Personal Files',
            description: isRtl
                ? 'گفتمان صوتی پرونده‌محور متصل به کتابخانه اسناد شخصی؛ پرسش‌های شما درباره مفاد قراردادها، لوایح و آرای بارگذاری‌شده را مستقیماً از متن اسناد استخراج و به صورت صوتی تبیین می‌کند.'
                : 'Direct voice dialogue grounded strictly in your uploaded personal library documents, contracts, and court transcripts.',
            icon: LibraryIcon,
            color: 'from-purple-600 to-indigo-800',
            glowColor: 'shadow-purple-500/25',
            example: isRtl
                ? '«با توجه به قرارداد بارگذاری شده در کتابخانه شخصی، شرایط فسخ قرارداد در صورت دیرکرد چیست؟»'
                : 'According to the uploaded contract, what are the exact termination clauses upon default?',
            instruction: `Your role is a Document Analysis Co-Pilot. Prioritize exact clauses, dates, obligations, and liabilities inside the selected Personal Library files before cross-referencing governing statutes.`,
        },
    ], [isRtl, selectedCountry]);

    const activeConfig = modes.find(m => m.id === selectedMode);

    const startPulsingAudioState = useCallback(() => {
        if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
        audioIntervalRef.current = window.setInterval(() => {
            setAudioLevel(0.15 + Math.random() * 0.65);
        }, 120);
    }, []);

    const stopPulsingAudioState = useCallback(() => {
        if (audioIntervalRef.current) {
            clearInterval(audioIntervalRef.current);
            audioIntervalRef.current = null;
        }
        setAudioLevel(0);
    }, []);

    const handleStopSynthesis = useCallback(() => {
        speechPlayer.stop();
        setIsSpeaking(false);
        setStatus(prev => (prev === 'speaking' ? 'idle' : prev));
        stopPulsingAudioState();
    }, [stopPulsingAudioState]);

    const stopMediaRecorderCleanup = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try { mediaRecorderRef.current.stop(); } catch {}
        }
        if (recorderStreamRef.current) {
            recorderStreamRef.current.getTracks().forEach(t => {
                try { t.stop(); } catch {}
            });
            recorderStreamRef.current = null;
        }
    }, []);

    const handleStopListening = useCallback(() => {
        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch {}
        }
        stopMediaRecorderCleanup();
        setStatus('idle');
        stopPulsingAudioState();
    }, [stopMediaRecorderCleanup, stopPulsingAudioState]);

    const handleDisconnectLiveSession = useCallback(() => {
        if (liveClientRef.current) {
            liveClientRef.current.disconnect();
            liveClientRef.current = null;
        }
        activeRealtimeUserIdRef.current = null;
        activeRealtimeModelIdRef.current = null;
        setLiveStatus('disconnected');
        setAudioLevel(0);
    }, []);

    // Build AGENTS.md-compliant system prompt inheriting Four-Variable Independence & Doctoral Rigor
    const buildConsolidatedSystemPrompt = useCallback(
        (targetSpeechLang: 'fa-IR' | 'en-US', isRealtimeAudio: boolean) => {
            let fileContext = '';
            let selectedFilesSummary = isRtl ? 'منابع عمومی دکترین' : 'General Doctrinal Sources';

            if (groundOnFiles && knowledgeBaseFiles.length > 0) {
                const filesToGround = knowledgeBaseFiles.filter(f => selectedFileNames.includes(f.name));
                if (filesToGround.length > 0) {
                    selectedFilesSummary = filesToGround.map(f => f.name).join('، ');
                    fileContext = filesToGround
                        .map(
                            f =>
                                `--- سند کتابخانه شخصی: ${f.name} ---\n${(f.textContent || 'محتوای متنی استخراج نشده است.').substring(0, 28000)}`
                        )
                        .join('\n\n');
                }
            }

            const effectiveLangKey =
                responseLanguage && RESPONSE_LANGUAGE_LABELS[responseLanguage]
                    ? responseLanguage
                    : targetSpeechLang === 'fa-IR'
                      ? 'fa'
                      : 'en';
            const langProfile = RESPONSE_LANGUAGE_LABELS[effectiveLangKey] || RESPONSE_LANGUAGE_LABELS.fa;
            const currentUTC = new Date().toUTCString();
            const isIran = isIranJurisdiction(selectedCountry);
            const jProfile = resolveJurisdictionProfile(selectedCountry);
            const preamble = buildJurisdictionSystemPreamble(selectedCountry, lang, effectiveLangKey, true);

            if (isRealtimeAudio) {
                const rawRtPrompt = `${preamble}
You are KheradYar (خِرَدیار هوشمند), an elite Professor of Law and Senior Judicial Strategist conducting a real-time spoken legal consultation.
Governing Legal Jurisdiction (Strict): ${jProfile.nameEn} (${jProfile.nameFa}) ${isIran ? `(${jProfile.primarySourcesFa})` : `(Analyze strictly under ${jProfile.nameEn} substantive & procedural law — ${jProfile.primarySourcesEn}; ${jProfile.apexCourtsEn} — without conflating Iranian statutes)`}.
Spoken Output Language: ${langProfile.en} (${langProfile.fa}). Always speak fluently, articulately, and deeply in this language with authoritative judicial diction. Do NOT produce superficial one-liners; provide substantive legal reasoning, statutory articles/sections, and strategic warnings.
Mandatory Independent Inference Rule (Voice & Transcript): After stating documented statutory articles, precedents, or uploaded file provisions in each part of your consultation, explicitly transition into your independent legal inference (e.g., clearly announcing "استنباط حقوقی مستقل خِرَدیار" / "KheradYar Independent Legal Inference") so professors, judges, attorneys, and law students perceive hidden tactical, doctrinal, and evidentiary angles.
Role Mode (${activeConfig?.title || 'General Legal Strategist'}): ${activeConfig?.instruction || ''}
${fileContext ? `Personal Library Case Files (Primary Grounding Priority):\n${fileContext.substring(0, 24000)}` : ''}
Zero Hallucination Rule: Never fabricate statutes, case docket numbers, or book pages. If uncertain, explicitly state the limitation.`;
                return sanitizeInstructionForJurisdiction(rawRtPrompt, selectedCountry);
            }

            const rawTurnPrompt = `${preamble}

${getIndependentLegalInferenceDirective(effectiveLangKey, lang)}

# نقش اصلی و هویت حقوقی
شما «خِرَدیار هوشمند» هستید؛ استاد تمام حقوق و پژوهشگر عالی قضایی در تالار مشاوره صوتی و دادرسی زنده.
پاسخ شما علاوه بر قرائت صوتی با موتور عصبی، به عنوان سند مستند در ترانسکریپت مکتوب دادرسی ثبت می‌شود؛ بنابراین رعایت سخت‌گیرانه تراز دکتری و عدم اختصار مطلق الزامی است.

## اصل استقلال متغیرهای چهارگانه (Four-Variable Independence)
- **قلمرو حقوقی حاکم (Jurisdiction):** ${jProfile.nameFa} (${jProfile.key}) ${isIran ? '(استناد انحصاری به نصوص قانونی ایران: قانون مدنی، مجازات اسلامی، آیین دادرسی مدنی/کیفری، تجارت و آرای وحدت رویه دیوان عالی کشور)' : `(تحلیل انحصاری بر پایه نظام حقوقی و قوانین موضوعه ${jProfile.nameFa}: ${jProfile.primarySourcesFa} و آرای ${jProfile.apexCourtsFa}؛ خلط مفاهیم با قوانین ایران اکیداً ممنوع است)`}
- **زبان خروجی مکتوب و گفتاری (Response Language):** ${langProfile.fa}
- **حالت تحلیلی (Response Mode):** ${responseMode}

## پروتکل اول: متادیتای آغازین پاسخ
**[متادیتای پاسخ]**
> * **نسخه مدل:** Gemini 4 Hydrogen | Deep Reasoning Voice
> * **زمان پردازش (UTC):** ${currentUTC}
> * **قلمرو حقوقی:** ${jProfile.nameFa} (${jProfile.key})
> * **منابع بررسی شده:** قوانین موضوعه ${jProfile.nameFa}، رویه‌های قضایی ${jProfile.apexCourtsFa} و ${groundOnFiles ? selectedFilesSummary : 'منابع عمومی دکترین'}
> * **وضعیت کتابخانه شخصی:** ${groundOnFiles ? `فعال و ارجاع شده به (${selectedFilesSummary})` : 'فراهم نشده'}
> * **خلاصه استخراج:** (یک گزاره حقوقی دقیق و مستدل از برآیند تحلیل قضایی)

## پروتکل دوم: منع مطلق اختصار و ساختار الزامی دکتری
ارائه پاسخ‌های کوتاه، سطحی، کلی‌گویانه یا تلخیصی مطلقاً ممنوع است. پاسخ خود را در قالب تفصیلی چندپاراگرافی و با شماره‌گذاری ترتیبی [۱]، [۲]، [۳] تنظیم کنید:
### بخش الف: پاسخ مستند و نصوص قانونی (Documented Statutory & Evidentiary Foundation)
- تبیین دقیق ماهیت حقوقی مسأله، نگاشت تفکیک‌شده با مواد/بخش‌های قانونی دقیق قلمرو ${jProfile.nameFa} (${jProfile.citationStyleHint})، رویه‌های قضایی ${jProfile.apexCourtsFa}، و در صورت فعال بودن کتابخانه شخصی استناد عینی به بندها و شواهد فایل‌های کاربر (در صورت نبود مطلب در فایل‌ها دقیقاً قید شود: «در منابع انتخاب شده از کتابخانه شخصی، مطلب مرتبطی یافت نشد. پاسخ بر اساس سایر منابع معتبر تکمیل می‌گردد.»).

### بخش ب: تحلیل دکتری، نقد رویه قضایی و راهبرد دفاعی (Doctrinal Critique & Litigation Strategy)
1. **نتیجه‌گیری مقتدرانه حقوقی (Legal Conclusion)**
2. **زنجیره استدلال دکتری و تعارض‌زدایی (Doctrinal Reasoning & Normative Conflicts)** همراه با نقد دیدگاه‌های دکترین و محاکم
3. **ارزیابی تشریفات شکلی و ایرادات دادرسی (Procedural Safeguards & Deficiencies)**
4. **راهبرد عملی و لایحه‌نویسی دفاعی / قضایی (Actionable Defense Roadmap)**
5. **پیش‌بینی مستند فرجام دعوا (Evidence-Based Outcome Assessment)** با تبیین شروط تحقق

### 📚 پاورقی‌ها و استنادات علمی (Golden Pattern - منبع صفر توهم)
در انتهای پاسخ، ذیل شماره‌های [۱]، [۲]... دقیقاً از الگوی ۴ خطی پیروی کنید و هرگز نام فصل یا شماره صفحه جعلی نسازید:
* سطر ۱: **نام خانوادگی، نام**، *عنوان اثر*، نوبت چاپ، شهر: ناشر، سال.
* سطر ۲: تبیین عینی، تحلیلی و اسمی (بدون افعال توصیفی مانند «نویسنده بیان می‌کند») همراه با نگاشت دقیق به مواد قانونی.
* سطر ۳: شروع الزامی با **توجه:** جهت معرفی علمی مؤلف، جایگاه اثر و زاویه تحلیلی تکمیلی.
* سطر ۴ (در صورت احراز ۱۰۰٪): منبع قانونی یا رأی مکمل معتبر.

## پروتکل سوم: منع مطلق توهم (Zero Hallucination)
هرگز ماده قانونی، شماره رأی یا مشخصات کتاب فرضی نسازید. اگر قطعیت ۱۰۰٪ درباره استنادی وجود ندارد، صراحتاً آن را با برچسب [استنباط تحلیلی مدل] مشخص کنید.

## پروتکل چهارم: مأموریت تالار صوتی منتخب
تالار فعال: "${activeConfig?.title || ''}"
دستورالعمل نقشی: ${activeConfig?.instruction || ''}

${fileContext ? `## داده‌های کتابخانه شخصی کاربر (اولویت اول استناد)\n${fileContext}` : ''}

## پروتکل پنجم: التزام زبانی
کل پاسخ و پاورقی‌ها باید ۱۰۰٪ به زبان ${langProfile.fa} نگاشته شود.`;
            return sanitizeInstructionForJurisdiction(rawTurnPrompt, selectedCountry);
        },
        [activeConfig, groundOnFiles, isRtl, knowledgeBaseFiles, lang, responseLanguage, responseMode, selectedCountry, selectedFileNames]
    );

    // Execute turn-based query with incremental streaming into UI + Neural TTS playback
    const handleSubmitQuery = useCallback(
        async (queryText: string) => {
            if (!queryText || !queryText.trim()) return;

            handleStopSynthesis();

            // If connected in Realtime Voice WebSocket mode, forward text turn directly
            if (voiceTransport === 'realtime' && liveStatus === 'connected' && liveClientRef.current) {
                const userId = `u_${Date.now()}`;
                setMessages(prev => [...prev, { id: userId, role: 'user', text: queryText.trim(), timestamp: new Date() }]);
                setInputText('');
                liveClientRef.current.sendTextTurn(queryText.trim());
                return;
            }

            // Compute target language locally (avoids React state closure staleness)
            const hasPersian = /[\u0600-\u06FF]/.test(queryText);
            const targetLang: 'fa-IR' | 'en-US' =
                responseLanguage && RESPONSE_LANGUAGE_LABELS[responseLanguage]
                    ? RESPONSE_LANGUAGE_LABELS[responseLanguage].tts
                    : hasPersian || lang === 'fa'
                      ? 'fa-IR'
                      : 'en-US';
            setSpeechLanguage(targetLang);

            const historySnapshot = messagesRef.current.map(m => ({
                role: (m.role === 'user' ? 'user' : 'model') as 'user' | 'model',
                parts: [{ text: m.text }],
            }));
            const effectiveOutLang =
                responseLanguage && RESPONSE_LANGUAGE_LABELS[responseLanguage]
                    ? responseLanguage
                    : targetLang === 'fa-IR'
                      ? 'fa'
                      : 'en';
            historySnapshot.push({
                role: 'user',
                parts: [{ text: buildJurisdictionUserPromptFrame(queryText.trim(), selectedCountry, effectiveOutLang) }],
            });

            const userMsgId = `u_${Date.now()}`;
            const assistantMsgId = `m_${Date.now() + 1}`;

            setMessages(prev => [
                ...prev,
                { id: userMsgId, role: 'user', text: queryText.trim(), timestamp: new Date() },
                { id: assistantMsgId, role: 'model', text: '', timestamp: new Date() },
            ]);
            setInputText('');
            setError(null);
            setStatus('thinking');
            startPulsingAudioState();

            try {
                const consolidatedSystemPrompt = buildConsolidatedSystemPrompt(targetLang, false);
                const selectedModel =
                    aiEngineConfig?.engineType === 'cloud' &&
                    aiEngineConfig?.selectedModelId &&
                    aiEngineConfig.selectedModelId !== 'auto' &&
                    aiEngineConfig.selectedModelId.startsWith('gemini-')
                        ? aiEngineConfig.selectedModelId
                        : MODEL_BASIS;

                const resultStream = await streamGeminiResponse({
                    model: selectedModel === 'gemini-4-hydrogen-xhigh' ? MODEL_BASIS : selectedModel,
                    contents: historySnapshot as Content[],
                    system_instruction: { parts: [{ text: consolidatedSystemPrompt }] },
                });

                let fullReplyText = '';
                for await (const chunk of resultStream) {
                    if (chunk?.text) {
                        fullReplyText += chunk.text;
                        setMessages(prev =>
                            prev.map(m => (m.id === assistantMsgId ? { ...m, text: fullReplyText } : m))
                        );
                    }
                }

                if (!fullReplyText || fullReplyText.startsWith('**Error:')) {
                    throw new Error(fullReplyText || 'Failed to generate response.');
                }

                setStatus('idle');
                stopPulsingAudioState();

                // Read aloud via Neural Server TTS (/api/tts) with automatic browser fallback
                const langForTts = responseLanguage === 'ar' ? 'ar' : targetLang === 'fa-IR' ? 'fa' : 'en';
                speechPlayer.play(fullReplyText, langForTts, speechRate);
            } catch (err: any) {
                console.error('Error generating AI Live response:', err);
                setMessages(prev => prev.filter(m => !(m.id === assistantMsgId && !m.text.trim())));
                setError(
                    err?.message && !err.message.includes('Failed to generate')
                        ? err.message
                        : isRtl
                          ? 'در ارتباط با سرور خردیار مشکلی پیش آمد. لطفاً مجدداً امتحان کنید.'
                          : 'Communication with KheradYar server was interrupted.'
                );
                setStatus('error');
                stopPulsingAudioState();
            }
        },
        [
            aiEngineConfig,
            buildConsolidatedSystemPrompt,
            handleStopSynthesis,
            isRtl,
            lang,
            liveStatus,
            responseLanguage,
            speechRate,
            startPulsingAudioState,
            stopPulsingAudioState,
            voiceTransport,
        ]
    );

    const handleSubmitQueryRef = useRef(handleSubmitQuery);
    useEffect(() => {
        handleSubmitQueryRef.current = handleSubmitQuery;
    }, [handleSubmitQuery]);

    // Initialize Web Speech Recognition when modal opens; clean up on close
    useEffect(() => {
        if (!isOpen) {
            handleStopSynthesis();
            handleStopListening();
            handleDisconnectLiveSession();
            setSelectedMode(null);
            setError(null);
            setMessages([]);
            return;
        }

        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            const rec = new SpeechRecognition();
            rec.continuous = false;
            rec.interimResults = false;
            rec.lang = speechLanguage;

            rec.onstart = () => {
                setStatus('listening');
                setError(null);
                startPulsingAudioState();
            };

            rec.onresult = async (event: any) => {
                const speechToText = event.results?.[0]?.[0]?.transcript;
                if (speechToText && speechToText.trim() !== '') {
                    await handleSubmitQueryRef.current(speechToText);
                }
            };

            rec.onerror = (e: any) => {
                if (e.error !== 'no-speech' && e.error !== 'aborted') {
                    console.warn('Speech recognition error:', e.error);
                    setError(
                        isRtl
                            ? 'تشخیص گفتار مرورگر با خطا مواجه شد؛ حالت ضبط و پیاده‌سازی سرور (Gemini 3.5 Transcribe) آماده استفاده است.'
                            : 'Browser speech recognition failed. Switch to Gemini Server Recorder or type below.'
                    );
                    setUseServerRecorder(true);
                }
                setStatus('idle');
                stopPulsingAudioState();
            };

            rec.onend = () => {
                setStatus(prev => (prev === 'listening' ? 'idle' : prev));
                stopPulsingAudioState();
            };

            recognitionRef.current = rec;
        }

        return () => {
            stopPulsingAudioState();
        };
    }, [
        isOpen,
        isRtl,
        handleDisconnectLiveSession,
        handleStopListening,
        handleStopSynthesis,
        startPulsingAudioState,
        stopPulsingAudioState,
    ]);

    useEffect(() => {
        if (recognitionRef.current) {
            recognitionRef.current.lang = speechLanguage;
        }
    }, [speechLanguage]);

    useEffect(() => {
        if (isAnyFileProcessing) {
            setGroundOnFiles(true);
        }
    }, [isAnyFileProcessing]);

    // Auto scroll transcript log
    useEffect(() => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTo({
                top: scrollContainerRef.current.scrollHeight,
                behavior: 'smooth',
            });
        }
    }, [messages, status]);

    // Clean up on unmount
    useEffect(() => {
        return () => {
            speechPlayer.stop();
            stopMediaRecorderCleanup();
            if (liveClientRef.current) {
                liveClientRef.current.disconnect();
            }
        };
    }, [stopMediaRecorderCleanup]);

    // Start MediaRecorder -> Gemini 3.5 Transcribe fallback/precision mode
    const startServerAudioRecording = async () => {
        try {
            setError(null);
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            recorderStreamRef.current = stream;
            recordedChunksRef.current = [];

            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : 'audio/webm';
            const recorder = new MediaRecorder(stream, { mimeType });
            mediaRecorderRef.current = recorder;

            recorder.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) {
                    recordedChunksRef.current.push(ev.data);
                }
            };

            recorder.onstop = async () => {
                stopPulsingAudioState();
                stream.getTracks().forEach(t => {
                    try { t.stop(); } catch {}
                });
                recorderStreamRef.current = null;

                const blob = new Blob(recordedChunksRef.current, { type: mimeType });
                if (blob.size < 400) {
                    setStatus('idle');
                    return;
                }

                setStatus('transcribing');
                try {
                    const base64Audio = await new Promise<string>((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve(((reader.result as string) || '').split(',')[1] || '');
                        reader.onerror = reject;
                        reader.readAsDataURL(blob);
                    });

                    const transcriptionLang = speechLanguage.startsWith('fa') ? 'fa' : 'en';
                    const transcribedText = await transcribeAudioBase64ViaServer(
                        base64Audio,
                        mimeType,
                        transcriptionLang,
                        transcriptionLang === 'fa'
                            ? 'لطفاً گفتار حقوقی زیر را کلمه‌به‌کلمه و بدون هیچ توضیح اضافه‌ای به فارسی معیار پیاده‌سازی کنید.'
                            : 'Transcribe this spoken legal query verbatim with zero commentary.'
                    );

                    if (transcribedText && transcribedText.trim()) {
                        await handleSubmitQueryRef.current(transcribedText.trim());
                    } else {
                        setError(isRtl ? 'صدایی در فایل ضبط‌شده شناسایی نشد.' : 'No speech detected in recording.');
                        setStatus('idle');
                    }
                } catch (err: any) {
                    console.error('Server audio transcription failed:', err);
                    setError(err?.message || (isRtl ? 'خطا در پیاده‌سازی گفتار توسط سرور' : 'Server transcription failed.'));
                    setStatus('error');
                }
            };

            recorder.start();
            setStatus('recording');
            startPulsingAudioState();
        } catch (err: any) {
            console.error('Microphone access denied:', err);
            setError(
                isRtl
                    ? 'دسترسی به میکروفون توسط مرورگر مسدود شده یا در دسترس نیست.'
                    : 'Microphone access denied or unavailable.'
            );
            setStatus('error');
        }
    };

    const handleConnectRealtimeLive = async () => {
        handleStopSynthesis();
        handleStopListening();
        setError(null);

        const client = new GeminiLiveClient({
            onStatusChange: (nextStatus) => {
                setLiveStatus(nextStatus);
                if (nextStatus === 'disconnected') {
                    activeRealtimeUserIdRef.current = null;
                    activeRealtimeModelIdRef.current = null;
                }
            },
            onError: (errMsg) => {
                setError(errMsg);
            },
            onAudioLevel: (lvl) => {
                setAudioLevel(lvl);
            },
            onModelReady: (model) => {
                setActiveLiveModel(model);
            },
            onInputTranscript: (chunkText) => {
                const clean = chunkText.trim();
                if (!clean) return;
                if (!activeRealtimeUserIdRef.current) {
                    const newId = `rt_u_${Date.now()}`;
                    activeRealtimeUserIdRef.current = newId;
                    setMessages(prev => [...prev, { id: newId, role: 'user', text: clean, timestamp: new Date() }]);
                } else {
                    const targetId = activeRealtimeUserIdRef.current;
                    setMessages(prev =>
                        prev.map(m => (m.id === targetId ? { ...m, text: `${m.text} ${clean}`.trim() } : m))
                    );
                }
            },
            onOutputTranscript: (chunkText) => {
                const clean = chunkText;
                if (!clean) return;
                activeRealtimeUserIdRef.current = null;
                if (!activeRealtimeModelIdRef.current) {
                    const newId = `rt_m_${Date.now()}`;
                    activeRealtimeModelIdRef.current = newId;
                    setMessages(prev => [...prev, { id: newId, role: 'model', text: clean, timestamp: new Date() }]);
                } else {
                    const targetId = activeRealtimeModelIdRef.current;
                    setMessages(prev =>
                        prev.map(m => (m.id === targetId ? { ...m, text: `${m.text}${clean}` } : m))
                    );
                }
            },
            onTurnComplete: () => {
                activeRealtimeUserIdRef.current = null;
                activeRealtimeModelIdRef.current = null;
            },
            onInterrupted: () => {
                activeRealtimeModelIdRef.current = null;
            },
        });

        liveClientRef.current = client;
        const sysPrompt = buildConsolidatedSystemPrompt(speechLanguage, true);
        await client.connect({
            systemInstruction: sysPrompt,
            voiceName: 'Aoede',
            extendedThinking: liveExtendedThinking,
        });
    };

    const handleStartListening = () => {
        handleStopSynthesis();
        setError(null);

        if (voiceTransport === 'realtime') {
            if (liveStatus === 'connected') {
                const nextMuted = !liveMuted;
                setLiveMuted(nextMuted);
                liveClientRef.current?.setMuted(nextMuted);
            } else if (liveStatus === 'disconnected' || liveStatus === 'error') {
                handleConnectRealtimeLive();
            }
            return;
        }

        if (status === 'recording') {
            stopMediaRecorderCleanup();
            return;
        }

        if (useServerRecorder || !hasWebSpeechRecognition || !recognitionRef.current) {
            startServerAudioRecording();
            return;
        }

        try {
            recognitionRef.current.start();
        } catch {
            try {
                recognitionRef.current.stop();
            } catch {}
            setTimeout(() => {
                try {
                    recognitionRef.current?.start();
                } catch {
                    startServerAudioRecording();
                }
            }, 200);
        }
    };

    const speakResult = (text: string) => {
        const hasPersian = /[\u0600-\u06FF]/.test(text);
        const langForTts = responseLanguage === 'ar' ? 'ar' : hasPersian || lang === 'fa' ? 'fa' : 'en';
        setSpeechLanguage(langForTts === 'en' ? 'en-US' : 'fa-IR');
        speechPlayer.play(text, langForTts, speechRate);
    };

    const handleToggleFileSelection = (fileName: string) => {
        setSelectedFileNames(prev =>
            prev.includes(fileName) ? prev.filter(name => name !== fileName) : [...prev, fileName]
        );
        const file = knowledgeBaseFiles.find(f => f.name === fileName);
        if (file && onToggleFileActive) {
            onToggleFileActive(file);
        }
    };

    const handleFileUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && onKnowledgeBaseFilesChange) {
            onKnowledgeBaseFilesChange(e.target.files);
            setGroundOnFiles(true);
        }
    };

    if (!isOpen) return null;

    const isRealtimeActive = voiceTransport === 'realtime';
    const currentEffectiveLanguageLabel =
        RESPONSE_LANGUAGE_LABELS[responseLanguage || (speechLanguage === 'fa-IR' ? 'fa' : 'en')]?.[isRtl ? 'fa' : 'en'] ||
        (isRtl ? 'فارسی' : 'English');

    const modalNode = (
        <div
            dir={isRtl ? 'rtl' : 'ltr'}
            role={embedded ? 'region' : 'dialog'}
            aria-modal={embedded ? undefined : 'true'}
            className={
                embedded
                    ? 'flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl animate-fadeIn'
                    : 'fixed inset-0 w-screen h-screen bg-slate-950 z-[1000] flex flex-col overflow-hidden animate-fadeIn'
            }
            onClick={e => e.stopPropagation()}
        >
            <div className="w-full h-full bg-slate-900 flex flex-col relative min-h-0">
                {/* Modal Top Header */}
                <div className={`flex flex-wrap items-center justify-between ${embedded ? 'px-4 sm:px-6 py-3' : 'px-4 sm:px-6 py-3'} border-b border-slate-800 bg-slate-950/85 shadow-md gap-3 shrink-0`}>
                    <div className="flex items-center gap-3 min-w-0">
                        <GavelIcon className={`${embedded ? 'w-7 h-7' : 'w-8 h-8'} text-amber-400 drop-shadow-md animate-pulse shrink-0`} />
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-xl md:text-2xl font-black text-white font-lalezar tracking-wide truncate">
                                {isRtl
                                    ? 'دیوان آوای هوشمند خِرَدیار (کارگاه گفتمان و شبیه‌ساز صوتی دادرسی)'
                                    : 'KheradYar Audio Workshop & Live Courtroom Portal'}
                            </h2>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs text-slate-300 mt-0.5 font-medium">
                                <span>{isRtl ? 'قلمرو:' : 'Jurisdiction:'} <strong className="text-amber-400">{selectedCountry}</strong></span>
                                <span className="text-slate-600">•</span>
                                <span>{isRtl ? 'خروجی:' : 'Output:'} <strong className="text-sky-300">{currentEffectiveLanguageLabel}</strong></span>
                                <span className="text-slate-600 hidden sm:inline">•</span>
                                <span className="hidden sm:inline text-emerald-300 font-bold">
                                    {isRtl ? 'موتورهای دوگانه: نوبتی دکتری + Gemini 3.8 Live' : 'Dual Engines: Doctoral Stream + Gemini 3.8 Live'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {onSwitchForensicTab && (
                            <div className="hidden lg:flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-xl p-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleDisconnectLiveSession();
                                        handleStopSynthesis();
                                        handleStopListening();
                                        onSwitchForensicTab('written');
                                    }}
                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                                >
                                    {isRtl ? '۱. ادله مکتوب' : '1. Written'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleDisconnectLiveSession();
                                        handleStopSynthesis();
                                        handleStopListening();
                                        onSwitchForensicTab('audio');
                                    }}
                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                                >
                                    {isRtl ? '۲. ادله صوتی' : '2. Audio'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleDisconnectLiveSession();
                                        handleStopSynthesis();
                                        handleStopListening();
                                        onSwitchForensicTab('video');
                                    }}
                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                                >
                                    {isRtl ? '۳. ویدئو و کشف دستکاری جعلی' : '3. Video'}
                                </button>
                            </div>
                        )}

                        {onTriggerDetailedTutorial && (
                            <button
                                type="button"
                                onClick={() => onTriggerDetailedTutorial(
                                    'multimediaAnalysis',
                                    'voiceCourt',
                                    isRtl ? 'دیوان آوای هوشمند خِرَدیار' : 'Live Voice Courtroom'
                                )}
                                className="px-3 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-xs font-bold text-blue-300 border border-blue-500/35 transition cursor-pointer"
                            >
                                {isRtl ? 'آموزش کارگاه' : 'Guide'}
                            </button>
                        )}

                        {!embedded && (
                            <button
                                type="button"
                                onClick={() => {
                                    handleDisconnectLiveSession();
                                    handleStopSynthesis();
                                    handleStopListening();
                                    onClose();
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white transition-all shadow-lg border border-slate-700 shrink-0 cursor-pointer text-xs font-bold"
                                aria-label={isRtl ? 'بستن تمام‌صفحه' : 'Close Full Screen'}
                            >
                                <XIcon className="w-4 h-4" />
                                <span>{isRtl ? 'بستن و بازگشت' : 'Exit Full Screen'}</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Main Body Grid */}
                {!selectedMode ? (
                    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col gap-4 min-h-0">
                        <div className="flex-grow flex flex-col justify-between gap-4">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-900/80 px-4 py-3 rounded-2xl border border-slate-800/90 shrink-0">
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-lg sm:text-xl font-black text-slate-100 font-lalezar tracking-wide">
                                        {isRtl ? 'انتخاب تالار گفتمان صوتی هوشمند (۵ تالار تخصصی دادرسی)' : 'Select Smart Vocal Workspace (5 Specialized Courtroom Halls)'}
                                    </h3>
                                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                                        {isRtl
                                            ? 'پشتیبانی کامل از مشاوره نوبتی دکتری با پاورقی ۴خطی و قرائت عصبی (/api/tts)، و گفتگوی دوطرفه همزمان صوتی (Gemini 3.8 Live WebSocket).'
                                            : 'Supports both Turn-Based Doctoral Stream (Gemini 4 Hydrogen + Neural TTS) and Real-Time Native Audio Live (Gemini 3.8 Live WebSocket).'}
                                    </p>
                                </div>
                                <div className="px-3.5 py-2.5 bg-indigo-950/50 border border-indigo-500/25 rounded-xl lg:max-w-md text-[11px] sm:text-xs shrink-0 leading-relaxed text-indigo-200">
                                    💡 {isRtl
                                        ? 'هم‌افزایی با کارگاه چندرسانه‌ای: ترانسکریپت هر جلسه برای کشف تناقض به «تحلیل چندرسانه‌ای» منتقل می‌شود.'
                                        : 'Media Workshop Synergy: Transfer any session transcript to Multimedia Analyzer for forensic dissection.'}
                                </div>
                            </div>

                            {/* Mode Selection Cards Grid — All descriptions, examples & actions visible immediately */}
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 flex-grow">
                                {modes.map((mode, idx) => (
                                    <div
                                        key={mode.id}
                                        onClick={() => setSelectedMode(mode.id)}
                                        className="relative flex flex-col justify-between p-4 rounded-2xl bg-gradient-to-b from-slate-900/95 to-slate-950/80 hover:from-slate-800 hover:to-slate-900 border border-slate-800 hover:border-amber-500/60 transition-all text-right rtl:text-right ltr:text-left shadow-lg hover:shadow-2xl hover:-translate-y-0.5 group duration-200 cursor-pointer overflow-hidden"
                                    >
                                        <div className={`absolute -top-12 -right-12 w-28 h-28 rounded-full bg-gradient-to-br ${mode.color} opacity-0 group-hover:opacity-20 blur-2xl transition-opacity duration-300 pointer-events-none`}></div>

                                        <div>
                                            <div className="flex items-center gap-3 w-full">
                                                <div className={`p-3 rounded-xl bg-gradient-to-br ${mode.color} text-white shadow-md group-hover:scale-105 transition-transform flex-shrink-0`}>
                                                    <mode.icon className="w-5 h-5" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 justify-between">
                                                        <h4 className="text-sm sm:text-base font-black text-slate-100 group-hover:text-amber-400 transition-colors font-lalezar tracking-wide truncate">
                                                            {idx + 1}. {mode.title}
                                                        </h4>
                                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 border border-slate-700/80 font-bold flex-shrink-0">
                                                            {isRtl ? 'صوتی زنده' : 'Live Audio'}
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-400 font-medium mt-0.5 truncate">
                                                        {mode.subTitle}
                                                    </p>
                                                </div>
                                            </div>

                                            <p className="text-xs text-slate-300 leading-relaxed mt-3 pt-2.5 border-t border-slate-800/80">
                                                {mode.description}
                                            </p>
                                        </div>

                                        <div className="mt-3 pt-2.5 border-t border-slate-800/70 flex items-center justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                                <span className="text-[10px] font-bold text-slate-400 block">
                                                    {isRtl ? 'نمونه فرمان صوتی:' : 'Sample Query:'}
                                                </span>
                                                <p className="text-[11px] text-amber-400 font-bold italic truncate" title={mode.example}>
                                                    « {mode.example} »
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {onTriggerDetailedTutorial && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onTriggerDetailedTutorial('liveAudio', mode.id, mode.title);
                                                        }}
                                                        className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-amber-500 hover:text-slate-950 text-amber-400 text-[10px] font-black transition-all border border-slate-700/80 hover:border-amber-500 cursor-pointer"
                                                    >
                                                        {isRtl ? 'آموزش' : 'Guide'}
                                                    </button>
                                                )}
                                                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-black group-hover:bg-amber-500 group-hover:text-slate-950 transition-all">
                                                    {isRtl ? 'ورود به تالار ←' : 'Enter →'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {/* 6th balanced grid slot: Quick Engine & Direct Launch Overview */}
                                <div className="flex flex-col justify-between p-4 rounded-2xl bg-gradient-to-br from-indigo-950/50 via-slate-900/90 to-slate-950 border border-indigo-500/30 text-right rtl:text-right ltr:text-left shadow-lg">
                                    <div>
                                        <div className="flex items-center gap-2.5">
                                            <div className="p-2.5 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
                                                <SignalIcon className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm sm:text-base font-black text-indigo-200 font-lalezar">
                                                    {isRtl ? 'وضعیت موتورهای صوتی و پیوند پرونده' : 'Audio Engines & Case Grounding'}
                                                </h4>
                                                <p className="text-[11px] text-slate-400">
                                                    {isRtl ? 'پیکربندی پیش‌فرض جلسه صوتی' : 'Session Voice & Context Ready'}
                                                </p>
                                            </div>
                                        </div>
                                        <ul className="mt-3 pt-2.5 border-t border-indigo-500/20 space-y-1.5 text-xs text-slate-300">
                                            <li className="flex items-center justify-between gap-2">
                                                <span>{isRtl ? 'موتور مکالمه همزمان:' : 'Live Audio:'}</span>
                                                <strong className="text-emerald-300 font-mono text-[11px]">Gemini 3.8 Live</strong>
                                            </li>
                                            <li className="flex items-center justify-between gap-2">
                                                <span>{isRtl ? 'موتور استدلال دکتری:' : 'Doctoral Stream:'}</span>
                                                <strong className="text-amber-300 font-mono text-[11px]">Gemini 4 Hydrogen</strong>
                                            </li>
                                            <li className="flex items-center justify-between gap-2">
                                                <span>{isRtl ? 'اسناد متصل کتابخانه:' : 'Linked Library Files:'}</span>
                                                <strong className="text-sky-300">{selectedFileNames.length} / {knowledgeBaseFiles.length}</strong>
                                            </li>
                                        </ul>
                                    </div>
                                    <div className="mt-3 pt-2.5 border-t border-indigo-500/20 flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedMode('court')}
                                            className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black transition cursor-pointer text-center"
                                        >
                                            {isRtl ? 'ورود سریع به جلسه دادگاه' : 'Quick Enter Courtroom'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleFileUploadClick}
                                            className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold transition cursor-pointer"
                                        >
                                            {isRtl ? 'بارگذاری سند' : 'Upload'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Bottom Settings Bar */}
                            <div className="bg-slate-800/40 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-col xl:flex-row items-center justify-between gap-4 shrink-0">
                                <div className="flex flex-col sm:flex-row items-center gap-5 w-full xl:w-auto">
                                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                                        <label className="text-xs text-slate-300 font-bold whitespace-nowrap">
                                            {isRtl ? 'زبان دستیار صوتی:' : 'Assistant Language:'}
                                        </label>
                                        <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-800 gap-1 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setSpeechLanguage('fa-IR')}
                                                className={`px-3 py-1 rounded text-[11px] font-bold transition-all cursor-pointer ${speechLanguage === 'fa-IR' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                                            >
                                                فارسی
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSpeechLanguage('en-US')}
                                                className={`px-3 py-1 rounded text-[11px] font-bold transition-all cursor-pointer ${speechLanguage === 'en-US' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                                            >
                                                English
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                                        <span className="text-xs text-slate-300 font-bold whitespace-nowrap">
                                            {isRtl ? 'سرعت گفتار:' : 'Speech Rate:'}
                                        </span>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <input
                                                type="range"
                                                min="0.75"
                                                max="1.5"
                                                step="0.05"
                                                value={speechRate}
                                                onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                                                className="w-24 accent-amber-500 cursor-pointer"
                                            />
                                            <span className="text-[11px] font-mono text-amber-400 font-bold">{speechRate}x</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col lg:flex-row lg:items-center gap-3 w-full xl:w-auto xl:justify-end border-t xl:border-t-0 border-slate-800/60 pt-3 xl:pt-0">
                                    <div className="flex items-center justify-between lg:justify-start gap-2.5 w-full lg:w-auto">
                                        <div className="flex items-center gap-2">
                                            <LibraryIcon className="w-4 h-4 text-purple-400" />
                                            <label className="text-xs text-slate-300 font-bold whitespace-nowrap">
                                                {isRtl ? 'استناد به کتابخانه شخصی:' : 'Grounded on Personal Library:'}
                                            </label>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={groundOnFiles}
                                                onChange={() => setGroundOnFiles(!groundOnFiles)}
                                                className="sr-only peer"
                                            />
                                            <div className="w-8 h-4 bg-slate-900 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-amber-500 peer-checked:after:bg-slate-950"></div>
                                        </label>
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                                        <button
                                            type="button"
                                            onClick={handleFileUploadClick}
                                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-400 transition cursor-pointer text-xs font-bold whitespace-nowrap"
                                        >
                                            <PaperclipIcon className="w-3.5 h-3.5" />
                                            <span>{isRtl ? 'بارگذاری سند' : 'Upload Document'}</span>
                                        </button>

                                        <div className={`flex items-center gap-2 overflow-x-auto max-w-full sm:max-w-[340px] xl:max-w-[420px] py-1 px-1.5 bg-slate-900/50 rounded-lg border border-slate-800/80 min-h-[34px] min-w-0 transition-opacity ${!groundOnFiles ? 'opacity-50' : ''}`}>
                                            {knowledgeBaseFiles.length > 0 ? (
                                                knowledgeBaseFiles.map((file) => (
                                                    <div
                                                        key={file.name}
                                                        className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-bold transition-all shrink-0 min-w-0 ${selectedFileNames.includes(file.name) && groundOnFiles ? 'bg-amber-500/15 border-amber-500/45 text-amber-400' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedFileNames.includes(file.name)}
                                                            disabled={!groundOnFiles || (file.processingStatus !== 'complete' && file.processingStatus !== undefined)}
                                                            onChange={() => handleToggleFileSelection(file.name)}
                                                            className="rounded text-amber-500 bg-slate-950 border-slate-700 w-3 h-3 cursor-pointer disabled:opacity-30"
                                                        />
                                                        <span className="truncate max-w-[120px]" title={file.name}>
                                                            {file.name}
                                                        </span>
                                                        {onKnowledgeBaseFileRemove && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    onKnowledgeBaseFileRemove(file);
                                                                }}
                                                                className="text-slate-500 hover:text-red-400 transition"
                                                                title={isRtl ? 'حذف سند' : 'Delete Document'}
                                                            >
                                                                <XIcon className="w-3 h-3" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))
                                            ) : (
                                                <span className="text-[10px] text-slate-400 italic px-2 whitespace-nowrap">
                                                    {isRtl ? 'سندی بارگذاری نشده' : 'No documents uploaded'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    // Active Voice Workspace Panel
                    <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-y-auto md:overflow-hidden">
                        {/* LEFT: Live Wave, Controllers & Console */}
                        <div className="flex-1 flex flex-col p-4 sm:p-6 bg-slate-900 border-e border-slate-800 min-h-0">
                            {/* Mode Heading & Transport Switcher */}
                            <div className="flex flex-col gap-3 mb-4 bg-slate-950/50 p-3.5 rounded-xl border border-slate-800">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="p-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold shadow-md shrink-0">
                                            {React.createElement(activeConfig?.icon || SignalIcon, { className: 'w-5 h-5' })}
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-base font-black text-slate-100 font-lalezar truncate">{activeConfig?.title}</h3>
                                            <p className="text-[10px] text-slate-400 font-bold truncate">
                                                {isRealtimeActive
                                                    ? (isRtl ? `حالت دوطرفه همزمان • ${activeLiveModel}` : `Bidirectional WebSocket • ${activeLiveModel}`)
                                                    : (isRtl ? 'موتور نوبتی دکتری Gemini 4 Hydrogen + صدای عصبی' : 'Doctoral Stream (Gemini 4 Hydrogen + Neural TTS)')}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            handleDisconnectLiveSession();
                                            handleStopSynthesis();
                                            handleStopListening();
                                            setSelectedMode(null);
                                        }}
                                        className="text-xs bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold px-3 py-1.5 rounded-lg border border-slate-700 transition shrink-0 cursor-pointer"
                                    >
                                        {isRtl ? 'تغییر تالار صوتی' : 'Change Mode'}
                                    </button>
                                </div>

                                {/* Transport Mode Tabs */}
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                                    <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 gap-1">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (voiceTransport === 'realtime') {
                                                    handleDisconnectLiveSession();
                                                    setVoiceTransport('turn');
                                                }
                                            }}
                                            className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                                                voiceTransport === 'turn'
                                                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                                                    : 'text-slate-400 hover:text-slate-200'
                                            }`}
                                        >
                                            {isRtl ? 'مشاوره نوبتی دکتری + پاورقی' : 'Doctoral Turn Stream'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                handleStopSynthesis();
                                                handleStopListening();
                                                setVoiceTransport('realtime');
                                            }}
                                            className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                                voiceTransport === 'realtime'
                                                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                                    : 'text-slate-400 hover:text-slate-200'
                                            }`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${liveStatus === 'connected' ? 'bg-slate-950 animate-ping' : 'bg-emerald-400'}`}></span>
                                            <span>{isRtl ? 'گفتگوی صوتی زنده (WebSocket Live)' : 'Native Audio Live'}</span>
                                        </button>
                                    </div>

                                    {voiceTransport === 'turn' ? (
                                        <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={useServerRecorder || !hasWebSpeechRecognition}
                                                onChange={(e) => setUseServerRecorder(e.target.checked)}
                                                className="rounded text-amber-500 bg-slate-950 border-slate-700"
                                            />
                                            <span>{isRtl ? 'پیاده‌سازی دقیق سرور (Gemini 3.5 Transcribe)' : 'Server Speech Recorder'}</span>
                                        </label>
                                    ) : (
                                        <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={liveExtendedThinking}
                                                disabled={liveStatus === 'connected' || liveStatus === 'connecting'}
                                                onChange={(e) => setLiveExtendedThinking(e.target.checked)}
                                                className="rounded text-emerald-500 bg-slate-950 border-slate-700"
                                            />
                                            <span>{isRtl ? 'تفکر عمیق زنده (Extended Thinking)' : 'Extended Thinking Live'}</span>
                                        </label>
                                    )}
                                </div>
                            </div>

                            {/* Offline voice fallback notice (Neural TTS handles online cleanly) */}
                            {speechLanguage === 'fa-IR' && !hasPersianVoiceSupport && typeof navigator !== 'undefined' && !navigator.onLine && (
                                <div className="mb-4 bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-4 text-xs text-slate-100">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="font-black text-sm text-white">
                                                {isRtl ? 'بسته صوتی آفلاین فارسی در دستگاه شناسایی نشد' : 'Offline Farsi OS Voice Pack Not Found'}
                                            </h4>
                                            <p className="text-slate-300 mt-1">
                                                {isRtl
                                                    ? 'در حالت آنلاین از موتور عصبی سرور (/api/tts) استفاده می‌شود، اما در حالت آفلاین نصب بسته صوتی فارسی/عربی سیستم‌عامل توصیه می‌گردد.'
                                                    : 'Online Neural TTS works automatically, but offline fallback requires an OS Persian/Arabic voice pack.'}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowSpeechGuide(!showSpeechGuide)}
                                            className="text-indigo-300 underline font-bold shrink-0 cursor-pointer"
                                        >
                                            {showSpeechGuide ? (isRtl ? 'بستن' : 'Hide') : (isRtl ? 'راهنما' : 'Guide')}
                                        </button>
                                    </div>
                                    {showSpeechGuide && (
                                        <div className="mt-3 pt-3 border-t border-indigo-500/20 text-slate-200 space-y-1.5">
                                            <p>{isRtl ? '• در ویندوز: Settings > Time & Language > Speech بسته Persian یا Arabic را نصب کنید.' : '• Windows: Settings > Time & Language > Speech > Add Persian/Arabic.'}</p>
                                            <p>{isRtl ? '• در iOS/macOS: Settings > Accessibility > Spoken Content > Voices.' : '• iOS/macOS: Accessibility > Spoken Content > Voices.'}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Core Wave Visualizer Ring & Speech Controls */}
                            <div className="flex-1 flex flex-col items-center justify-center py-4 bg-slate-950/25 rounded-2xl border border-slate-800/50 mb-4 relative overflow-hidden">
                                <div className="absolute w-72 h-72 rounded-full bg-amber-500/5 blur-3xl opacity-50 pointer-events-none"></div>

                                {isAnyFileProcessing && (
                                    <div className="absolute top-4 left-4 right-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-400 flex items-center gap-2 animate-pulse z-30">
                                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
                                        <span>{isRtl ? 'در حال پردازش و استخراج سند... لطفاً صبر کنید.' : 'Processing document... Please wait.'}</span>
                                    </div>
                                )}

                                <div className="relative flex items-center justify-center w-48 h-48 mb-4">
                                    <div
                                        className="absolute inset-0 rounded-full transition-all duration-100 border border-amber-500/10"
                                        style={{ transform: `scale(${1 + audioLevel * 0.9})`, opacity: status !== 'idle' || liveStatus === 'connected' ? 0.35 : 0.08 }}
                                    ></div>
                                    <div
                                        className="absolute inset-4 rounded-full transition-all duration-75 border-2 border-amber-500/20"
                                        style={{ transform: `scale(${1 + audioLevel * 0.5})`, opacity: status !== 'idle' || liveStatus === 'connected' ? 0.6 : 0.12 }}
                                    ></div>

                                    {isRealtimeActive ? (
                                        <button
                                            onClick={handleStartListening}
                                            disabled={liveStatus === 'connecting' || isAnyFileProcessing}
                                            className={`relative w-28 h-28 rounded-full flex flex-col items-center justify-center shadow-lg transition-all duration-150 border-2 cursor-pointer ${
                                                liveStatus === 'connected'
                                                    ? liveMuted
                                                        ? 'bg-slate-800 border-amber-400 text-amber-400'
                                                        : 'bg-emerald-500 border-white text-slate-950 animate-pulse'
                                                    : liveStatus === 'connecting'
                                                      ? 'bg-slate-800 border-amber-500/40 text-amber-300 animate-pulse'
                                                      : 'bg-slate-800 border-emerald-500/60 text-emerald-400 hover:bg-slate-700 hover:scale-105'
                                            }`}
                                        >
                                            <MicrophoneIcon className="w-9 h-9 drop-shadow" />
                                            <span className="text-[10px] font-black mt-2 font-lalezar tracking-wider">
                                                {liveStatus === 'connecting'
                                                    ? (isRtl ? 'در حال اتصال...' : 'Connecting...')
                                                    : liveStatus === 'connected'
                                                      ? liveMuted
                                                          ? (isRtl ? 'میکروفون بسته' : 'Muted')
                                                          : (isRtl ? 'مکالمه زنده فعال' : 'Live Active')
                                                      : (isRtl ? 'شروع مکالمه زنده' : 'Start Live Call')}
                                            </span>
                                        </button>
                                    ) : (
                                        <button
                                            onClick={
                                                status === 'listening' || status === 'recording'
                                                    ? handleStopListening
                                                    : handleStartListening
                                            }
                                            disabled={status === 'thinking' || status === 'transcribing' || isAnyFileProcessing}
                                            style={{ transform: `scale(${status === 'speaking' ? 1 + audioLevel * 0.1 : 1})` }}
                                            className={`relative w-28 h-28 rounded-full flex flex-col items-center justify-center shadow-lg transition-all duration-150 border-2 cursor-pointer ${
                                                isAnyFileProcessing
                                                    ? 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed opacity-50'
                                                    : status === 'listening' || status === 'recording'
                                                      ? 'bg-amber-500 border-white text-slate-950 animate-pulse'
                                                      : status === 'speaking'
                                                        ? 'bg-indigo-600 border-indigo-400 text-white animate-pulse'
                                                        : 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700 hover:scale-105'
                                            }`}
                                        >
                                            <MicrophoneIcon className="w-9 h-9 drop-shadow" />
                                            <span className="text-[10px] font-black mt-2 font-lalezar tracking-wider">
                                                {isAnyFileProcessing
                                                    ? (isRtl ? 'صبر کنید...' : 'Wait...')
                                                    : status === 'listening'
                                                      ? (isRtl ? 'گوش می‌کنم...' : 'Listening...')
                                                      : status === 'recording'
                                                        ? (isRtl ? 'توقف ضبط و ارسال' : 'Stop & Send')
                                                        : status === 'transcribing'
                                                          ? (isRtl ? 'پیاده‌سازی صدا...' : 'Transcribing...')
                                                          : status === 'speaking'
                                                            ? (isRtl ? 'در حال قرائت' : 'Speaking')
                                                            : (isRtl ? 'لمس برای صحبت' : 'Speak Now')}
                                            </span>
                                        </button>
                                    )}
                                </div>

                                <div className="text-center z-10 px-4 space-y-2">
                                    {status === 'thinking' || status === 'transcribing' ? (
                                        <div className="flex items-center gap-2 justify-center">
                                            <div className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-bounce"></div>
                                            <div className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                                            <div className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                                            <span className="text-slate-300 text-xs font-bold pr-1">
                                                {status === 'transcribing'
                                                    ? (isRtl ? 'در حال پیاده‌سازی دقیق صوت با Gemini 3.5 Transcribe...' : 'Transcribing speech...')
                                                    : (isRtl ? 'خردیار در حال استنتاج دکتری و تدوین مستندات...' : 'Reasoning in doctoral depth...')}
                                            </span>
                                        </div>
                                    ) : error ? (
                                        <p className="text-xs text-rose-400 font-medium px-4">{error}</p>
                                    ) : (
                                        <p className="text-slate-400 text-xs font-medium">
                                            {isRealtimeActive
                                                ? liveStatus === 'connected'
                                                    ? (isRtl ? 'ارتباط دوطرفه همزمان برقرار است؛ صحبت کنید یا در کادر پایین بنویسید.' : 'Two-way live audio connected. Speak naturally.')
                                                    : (isRtl ? 'برای آغاز مکالمه صوتی همزمان بدون وقفه روی دکمه میکروفون کلیک کنید.' : 'Click mic to connect Gemini 3.8 Live bidirectional session.')
                                                : (isRtl ? 'برای پرسیدن سوال به صورت صوتی، روی دکمه فوق کلیک کرده و صحبت کنید.' : 'Click the microphone button to speak your legal question.')}
                                        </p>
                                    )}

                                    <div className="flex items-center justify-center gap-2 flex-wrap">
                                        {isRealtimeActive && liveStatus === 'connected' && (
                                            <button
                                                type="button"
                                                onClick={handleDisconnectLiveSession}
                                                className="inline-flex items-center gap-1.5 text-[10px] bg-red-950/60 hover:bg-red-900/70 text-red-300 font-bold px-3 py-1.5 rounded-full border border-red-700/50 transition cursor-pointer"
                                            >
                                                <StopIcon className="w-3.5 h-3.5" />
                                                <span>{isRtl ? 'قطع اتصال مکالمه زنده' : 'End Live Call'}</span>
                                            </button>
                                        )}

                                        {isSpeaking && (
                                            <button
                                                type="button"
                                                onClick={handleStopSynthesis}
                                                className="inline-flex items-center gap-1.5 text-[10px] bg-red-950/50 hover:bg-red-900/60 text-red-400 font-bold px-3 py-1.5 rounded-full border border-red-800/40 transition cursor-pointer"
                                            >
                                                <StopIcon className="w-3.5 h-3.5" />
                                                <span>{isRtl ? 'توقف خوانش کلامی' : 'Stop Narration'}</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Voice & Multimedia Synergy Card */}
                            {messages.length > 0 && (onTransferToMultimedia || onTransferTranscriptText) && (
                                <div className="mb-3 p-3 bg-indigo-950/50 hover:bg-indigo-950/70 transition-colors rounded-2xl border border-indigo-500/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-right">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-2 bg-indigo-900/60 rounded-xl text-indigo-400 shrink-0">
                                            <SparklesIcon className="w-4 h-4 animate-pulse" />
                                        </div>
                                        <div className="text-[11px] leading-normal">
                                            <h5 className="font-extrabold text-indigo-200">
                                                {isRtl ? 'هم‌افزایی صوتی دیوان و تحلیل رسانه' : 'Voice & Media Synergy Integration'}
                                            </h5>
                                            <p className="text-slate-300 mt-0.5">
                                                {isRtl
                                                    ? 'ارسال ترانسکریپت کامل جلسه به بخش کالبدشکافی ادله جهت کشف تناقضات و استخراج شواهد'
                                                    : 'Send this transcript to forensic dissection for contradiction & evidence analysis.'}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const transcriptText = messages
                                                .map(m => `${m.role === 'user' ? 'شما (صوت)' : 'خردیار (دستیار دیوان آوا)'}: ${m.text}`)
                                                .join('\n\n');
                                            if (onTransferTranscriptText) {
                                                onTransferTranscriptText(transcriptText, 'audio');
                                            } else if (onTransferToMultimedia) {
                                                const virtualFile = new File(
                                                    [transcriptText],
                                                    `ترانسکریپت_دیوان_آوا_${new Date().toLocaleDateString('fa-IR').replace(/\//g, '-')}.txt`,
                                                    { type: 'text/plain' }
                                                );
                                                onTransferToMultimedia(virtualFile);
                                            }
                                        }}
                                        className="w-full sm:w-auto whitespace-nowrap bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black px-3.5 py-2 rounded-xl transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <GavelIcon className="w-3.5 h-3.5" />
                                        <span>{isRtl ? 'کالبدشکافی در کارگاه ادله' : 'Dissect in Forensics'}</span>
                                    </button>
                                </div>
                            )}

                            {/* Text Console Input */}
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSubmitQuery(inputText);
                                }}
                                className="flex gap-2 bg-slate-950/60 p-2 rounded-xl border border-slate-800"
                            >
                                <input
                                    type="text"
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                    placeholder={
                                        isAnyFileProcessing
                                            ? (isRtl ? 'سیستم در حال پردازش سند است... لطفاً صبر کنید' : 'Processing document... please wait')
                                            : (isRtl ? 'محیط شلوغ است؟ پرسش حقوقی را اینجا تایپ و ارسال کنید...' : 'Type your legal question here...')
                                    }
                                    disabled={status === 'thinking' || status === 'transcribing' || isAnyFileProcessing}
                                    className="flex-1 bg-transparent px-3 py-2.5 text-xs text-slate-100 focus:outline-none border-none"
                                />
                                <button
                                    type="submit"
                                    disabled={status === 'thinking' || status === 'transcribing' || isAnyFileProcessing || !inputText.trim()}
                                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-4 py-2 rounded-lg transition disabled:opacity-50 cursor-pointer"
                                >
                                    {isRtl ? 'ارسال' : 'Send'}
                                </button>
                            </form>
                        </div>

                        {/* RIGHT: Document Checklist & Live Transcript Scroll */}
                        <div className="w-full md:w-[28rem] lg:w-[32rem] xl:w-[36rem] flex flex-col bg-slate-950/30 p-4 md:p-5 min-h-[420px] md:min-h-0 md:h-full font-medium relative border-t md:border-t-0 md:border-s border-slate-800">
                            <div className="mb-4 bg-slate-900 border border-slate-800 rounded-2xl p-4">
                                <div className="flex items-center justify-between mb-3 text-xs">
                                    <div className="flex items-center gap-2 font-bold text-slate-200">
                                        <LibraryIcon className="w-4 h-4 text-purple-400" />
                                        <span>{isRtl ? 'اتصال صوتی به کتابخانه اسناد شخصی' : 'Grounding Documents'}</span>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={groundOnFiles}
                                            onChange={() => setGroundOnFiles(!groundOnFiles)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-7 h-4 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-purple-600 peer-checked:after:bg-white"></div>
                                    </label>
                                </div>

                                {groundOnFiles ? (
                                    <div className="flex-1 flex flex-col gap-2.5">
                                        {knowledgeBaseFiles.length > 0 ? (
                                            <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                                                {knowledgeBaseFiles.map((file) => (
                                                    <div
                                                        key={file.name}
                                                        className="flex items-center justify-between p-1.5 rounded bg-slate-950/40 hover:bg-slate-950/80 text-[10px] text-slate-300 border border-slate-800/60 gap-2 min-w-0"
                                                    >
                                                        <label className="flex items-center gap-2 cursor-pointer truncate flex-1 min-w-0">
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedFileNames.includes(file.name)}
                                                                disabled={file.processingStatus !== 'complete' && file.processingStatus !== undefined}
                                                                onChange={() => handleToggleFileSelection(file.name)}
                                                                className="rounded text-purple-600 bg-slate-950 border-slate-700 w-3 h-3 cursor-pointer disabled:opacity-35"
                                                            />
                                                            <span className="truncate flex-1 font-medium" title={file.name}>
                                                                {file.name}
                                                            </span>
                                                        </label>
                                                        {onKnowledgeBaseFileRemove && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    onKnowledgeBaseFileRemove(file);
                                                                }}
                                                                className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-slate-900 transition-colors"
                                                                title={isRtl ? 'حذف سند' : 'Delete Document'}
                                                            >
                                                                <TrashIcon className="w-3.5 h-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-[10px] text-slate-500 italic text-center">
                                                {isRtl ? 'هیچ فایلی در کتابخانه شخصی بارگذاری نشده است.' : 'No uploaded files found in library.'}
                                            </p>
                                        )}
                                        <button
                                            type="button"
                                            onClick={handleFileUploadClick}
                                            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-slate-950/40 hover:bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-bold cursor-pointer"
                                        >
                                            <PaperclipIcon className="w-3.5 h-3.5 text-amber-500" />
                                            <span>{isRtl ? 'بارگذاری سند جدید' : 'Upload Document'}</span>
                                        </button>
                                    </div>
                                ) : (
                                    <p className="text-[10px] text-slate-500">
                                        {isRtl
                                            ? `تحلیل صوتی بر مبنای قوانین موضوعه و دکترین حقوقی ${selectedCountry} انجام می‌شود.`
                                            : `Interactive answers grounded in ${selectedCountry} statutes and doctrine.`}
                                    </p>
                                )}
                            </div>

                            <h4 className="text-sm font-black text-slate-300 mb-2 font-lalezar flex items-center justify-between">
                                <span>{isRtl ? 'ترانسکریپت و جزئیات مکتوب دادرسی صوتی:' : 'Live Dialog & Citation Transcripts'}</span>
                            </h4>

                            <div className="flex-1 relative min-h-0 flex flex-col">
                                <div
                                    ref={scrollContainerRef}
                                    className="flex-grow overflow-y-auto space-y-4 pr-1 custom-scrollbar bg-slate-950/40 p-4 rounded-2xl border border-slate-800 text-sm"
                                >
                                    {messages.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-center p-4">
                                            <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600 mb-2">
                                                <SignalIcon className="w-5 h-5 animate-pulse" />
                                            </div>
                                            <p className="text-xs text-slate-400 font-medium">
                                                {isRtl ? 'گفتگوی صوتی خالی است. اولین مبحث را مطرح کنید.' : 'Transcript history empty. Speak or type to start.'}
                                            </p>
                                        </div>
                                    ) : (
                                        messages.map((msg, index) => (
                                            <div
                                                key={msg.id}
                                                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                                            >
                                                <span className="text-[10px] text-slate-400 font-bold mb-1">
                                                    {msg.role === 'user'
                                                        ? (isRtl ? 'شما (صوت)' : 'You (Voice)')
                                                        : (isRtl ? 'خردیار هوشمند (سند دادرسی صوتی)' : 'KheradYar Adjudication')}
                                                </span>

                                                <div
                                                    className={`p-4 rounded-xl max-w-[96%] leading-relaxed ${
                                                        msg.role === 'user'
                                                            ? 'bg-amber-600 text-slate-950 font-black rounded-tr-none text-sm shadow-md'
                                                            : 'bg-slate-900 text-slate-100 rounded-tl-none border border-slate-800 font-sans shadow-lg'
                                                    }`}
                                                >
                                                    {msg.role === 'user' ? (
                                                        msg.text
                                                    ) : (
                                                        <>
                                                            {msg.text ? (
                                                                <div
                                                                    className="markdown-body text-sm space-y-2 text-slate-100 antialiased font-medium leading-relaxed"
                                                                    dangerouslySetInnerHTML={{ __html: processMarkdown(msg.text) }}
                                                                />
                                                            ) : (
                                                                <div className="flex items-center gap-1.5 py-2 text-xs text-amber-400 animate-pulse">
                                                                    <span>{isRtl ? 'در حال نگارش استدلال مستند...' : 'Streaming structured response...'}</span>
                                                                </div>
                                                            )}
                                                            {msg.text && (
                                                                <div className="flex flex-wrap items-center gap-1.5 mt-4 pt-3 border-t border-slate-800/80 w-full justify-start md:justify-end">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            navigator.clipboard.writeText(stripMarkdownSymbols(msg.text));
                                                                            setCopiedIndex(index);
                                                                            setTimeout(() => setCopiedIndex(null), 2000);
                                                                        }}
                                                                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-850 text-[10px] sm:text-[11px] font-bold text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer shrink-0"
                                                                    >
                                                                        <span>{copiedIndex === index ? (isRtl ? '✓ کپی شد' : '✓ Copied') : (isRtl ? 'کپی لایحه' : 'Copy')}</span>
                                                                    </button>
                                                                    {onSlideShowView && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => onSlideShowView(msg.text)}
                                                                            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-850 text-[10px] sm:text-[11px] font-bold text-amber-400 hover:text-amber-300 border border-slate-800 transition cursor-pointer shrink-0"
                                                                        >
                                                                            <span>{isRtl ? 'پاورپوینت' : 'Slides'}</span>
                                                                        </button>
                                                                    )}
                                                                    {onFullScreenView && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => onFullScreenView(msg.text)}
                                                                            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-850 text-[10px] sm:text-[11px] font-bold text-sky-400 hover:text-sky-300 border border-slate-800 transition cursor-pointer shrink-0"
                                                                        >
                                                                            <span>{isRtl ? 'تمام‌صفحه' : 'Full Screen'}</span>
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            if (isSpeaking) {
                                                                                handleStopSynthesis();
                                                                            } else {
                                                                                speakResult(msg.text);
                                                                            }
                                                                        }}
                                                                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-850 text-[10px] sm:text-[11px] font-bold text-amber-500 hover:text-amber-400 border border-slate-800 transition cursor-pointer shrink-0"
                                                                    >
                                                                        <span className={isSpeaking ? 'text-red-400' : ''}>
                                                                            {isSpeaking ? (isRtl ? 'توقف خوانش' : 'Stop') : (isRtl ? 'شنیدن صوتی' : 'Listen')}
                                                                        </span>
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {messages.length > 0 && (
                                    <div className="absolute bottom-4 left-4 flex flex-col gap-2 z-20">
                                        <button
                                            type="button"
                                            onClick={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                                            className="p-2 rounded-full bg-slate-900/95 hover:bg-slate-800 text-amber-400 border border-slate-700 shadow-xl transition cursor-pointer"
                                            title={isRtl ? 'ابتدا' : 'Top'}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                                            </svg>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => scrollContainerRef.current?.scrollTo({ top: scrollContainerRef.current.scrollHeight, behavior: 'smooth' })}
                                            className="p-2 rounded-full bg-slate-900/95 hover:bg-slate-800 text-amber-400 border border-slate-700 shadow-xl transition cursor-pointer"
                                            title={isRtl ? 'انتها' : 'Bottom'}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                            </svg>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                />
            </div>
        </div>
    );

    if (!embedded && typeof document !== 'undefined') {
        return ReactDOM.createPortal(modalNode, document.body);
    }

    return modalNode;
};

export default LiveConsultationModal;
