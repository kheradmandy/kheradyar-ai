import React, { useState, useRef, useEffect } from 'react';
import { 
    Language, MultimediaAnalysisState, StoredFile, ResponseMode, 
    AnalysisMode, ToolKey, SubToolKey, AIEngineConfig, ResponseLanguage 
} from '../types';
import { 
    FilmIcon, DocumentTextIcon, MicroscopeIcon, SparklesIcon, 
    CheckIcon, XIcon, StopIcon, FileWordIcon, FilePdfIcon, 
    ClipboardIcon, ArrowsPointingOutIcon, 
    TrashIcon, ArrowRightIcon, ArrowLeftIcon, MicrophoneIcon,
    ScaleIcon, ShieldCheckIcon, ShieldExclamationIcon, GavelIcon,
    PuzzlePieceIcon, SignalIcon, InsightGuideIcon
} from './Icons';
import { motion } from 'motion/react';
import FileSaver from 'file-saver';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';
import { processMarkdownForDocx, stripMarkdownSymbols, copyTextToClipboard } from '../utils/markdownProcessor';
import { extractTextFromFile } from '../utils/fileExtractor';
import { transcribeMediaFile, streamForensicAnalysis, streamGeminiResponse, MODEL_BASIS } from '../services/geminiService';
import { getDefaultLiveSearchEnabled, setDefaultLiveSearchEnabled } from '../services/localAiService';
import { QuestionSourceOptionsBar } from './QuestionSourceOptionsBar';
import VoiceTextarea from './VoiceTextarea';
import LiveConsultationModal from './LiveConsultationModal';
import { MarkdownWithBoxes } from './MarkdownWithBoxes';
import { getIndependentLegalInferenceDirective } from '../instructions';
import {
    buildJurisdictionSystemPreamble,
    sanitizeInstructionForJurisdiction,
} from '../utils/jurisdictionEnforcer';

type UnifiedForensicTab = 'written' | 'audio' | 'video' | 'voiceCourt';

interface MultimediaAnalysisViewProps {
    lang: Language;
    multimediaState: MultimediaAnalysisState;
    setMultimediaState: React.Dispatch<React.SetStateAction<MultimediaAnalysisState>>;
    onSlideShowView?: (text: string) => void;
    onFullScreenView?: (text: string) => void;
    knowledgeBaseFiles?: StoredFile[];
    onKnowledgeBaseFilesChange?: (files: FileList | null) => void;
    onKnowledgeBaseFileRemove?: (fileToRemove: StoredFile) => void;
    onToggleFileActive?: (file: StoredFile) => void;
    selectedCountry?: string;
    responseLanguage?: ResponseLanguage;
    responseMode?: ResponseMode;
    aiEngineConfig?: AIEngineConfig;
    initialSection?: UnifiedForensicTab;
    onTriggerDetailedTutorial?: (toolKey: string, subToolKey: string | null, title: string) => void;
    onTransferToTool?: (targetToolKey: ToolKey, targetSubToolKey: SubToolKey | null, text: string, files?: File[]) => void;
}

interface ForensicProfile {
    key: string;
    titleFa: string;
    titleEn: string;
    descFa: string;
    descEn: string;
    icon: React.FC<{ className?: string }>;
    accentColor: string;
    tagFa: string;
    tagEn: string;
}

const FORENSIC_PROFILES: ForensicProfile[] = [
    {
        key: 'admissions',
        titleFa: 'استخراج اقرار، ادعاها و تعهدات',
        titleEn: 'Judicial Admissions & Concessions',
        descFa: 'کشف اقاریر صریح و ضمنی، پذیرش دین، قبول مسئولیت و بررسی حجیت شرعی و قانونی اقرار بر مبنای مواد ۱۲۵۷ به بعد ق.م.',
        descEn: 'Pinpoints formal/implicit confessions, liability acknowledgments, and debt admissions with statutory validity checks.',
        icon: ScaleIcon,
        accentColor: 'from-amber-500 to-yellow-600',
        tagFa: 'حجیت قاطع دعوا',
        tagEn: 'Conclusive Proof'
    },
    {
        key: 'contradictions',
        titleFa: 'ارزیابی شهادت و کشف تناقضات',
        titleEn: 'Witness Credibility & Inconsistencies',
        descFa: 'کشف تعارضات کلامی در اظهارات، لغزش‌های گفتاری، تلقین‌پذیری و سنجش وثاقت و تطبیق با شرایط قانونی شهادت.',
        descEn: 'Audits witness credibility, pinpointing discrepancies, coached answers, and cognitive contradictions.',
        icon: ShieldExclamationIcon,
        accentColor: 'from-rose-500 to-red-600',
        tagFa: 'ممیزی وثاقت گواهان',
        tagEn: 'Credibility Audit'
    },
    {
        key: 'timeline',
        titleFa: 'بازسازی گاه‌شمار وقایع و خط سیر ماجرا',
        titleEn: 'Forensic Timeline & Alibi Verification',
        descFa: 'ترسیم توالی زمانی دقیق رخدادها، انطباق با ادعای عدم حضور در صحنه و آزمون امکان عقلی و فیزیکی سناریو.',
        descEn: 'Reconstructs chronological milestones, cross-verifies alibi assertions, and evaluates physical plausibility.',
        icon: PuzzlePieceIcon,
        accentColor: 'from-sky-500 to-blue-600',
        tagFa: 'توالی زمانی و عدم حضور',
        tagEn: 'Chronology & Alibi'
    },
    {
        key: 'voice_stress',
        titleFa: 'سنجش استرس کلامی، اکراه و اراده باطنی',
        titleEn: 'Acoustic Stress, Coercion & True Intent',
        descFa: 'تحلیل مکث‌های غیرعادی، اضطراب کلامی، کشف نشانه‌های اکراه و اجبار و احراز قصد واقعی طرفین (ماده ۱۹۰ ق.م).',
        descEn: 'Evaluates vocal tremor, acoustic hesitation, intimidation/duress (اکراه), and true subjective consensus animus.',
        icon: MicroscopeIcon,
        accentColor: 'from-purple-500 to-indigo-600',
        tagFa: 'احراز قصد واقعی (م. ۱۹۰)',
        tagEn: 'Intent Forensics'
    },
    {
        key: 'deepfake_forensics',
        titleFa: 'ممیزی اصالت فنی، برش و کشف دستکاری جعلی',
        titleEn: 'Tampering & Deepfake Integrity Audit',
        descFa: 'بررسی ناپیوستگی سیگنال صوتی/تصویری، تغییرات نویز محیطی، علائم شبیه‌سازی صدا با هوش مصنوعی و زنجیره اصالت دلیل.',
        descEn: 'Inspects spectral continuity, acoustic splice cuts, AI voice synthesis artifacts, and chain of custody.',
        icon: ShieldCheckIcon,
        accentColor: 'from-emerald-500 to-teal-600',
        tagFa: 'احراز عدم جعل و دستکاری',
        tagEn: 'Anti-Tampering'
    },
    {
        key: 'full_adjudication',
        titleFa: 'دادرسی ماهوی ۹ مرحله‌ای خِرَدیار',
        titleEn: 'Comprehensive 9-Step Doctoral Adjudication',
        descFa: 'اجرای کامل بخش الف (پاسخ مستند و ادله) و بخش ب (تحلیل هوشمند و دادرسی ماهوی) منطبق بر پروتکل‌های دکتری.',
        descEn: 'Full doctoral adjudication combining Section A (Documented Evidence) and Section B (Substantive Adjudication).',
        icon: GavelIcon,
        accentColor: 'from-amber-600 to-orange-700',
        tagFa: 'دادرسی کامل ماهوی',
        tagEn: 'Full Doctoral Adjudication'
    }
];

export const MultimediaAnalysisView: React.FC<MultimediaAnalysisViewProps> = ({
    lang,
    multimediaState,
    setMultimediaState,
    onSlideShowView,
    onFullScreenView,
    knowledgeBaseFiles = [],
    onKnowledgeBaseFilesChange,
    onKnowledgeBaseFileRemove,
    onToggleFileActive,
    selectedCountry = 'Iran',
    responseLanguage: rawResponseLanguage = 'fa',
    responseMode = 'judicial',
    aiEngineConfig,
    initialSection,
    onTriggerDetailedTutorial,
    onTransferToTool
}) => {
    const responseLanguage: ResponseLanguage = (rawResponseLanguage || 'fa') as ResponseLanguage;
    const isRtl = lang === 'fa';

    // Unified 4-tab state (Written Evidence, Audio/Live Mic, Video/Image/Deepfake, Live Voice Courtroom 5 Halls)
    const [activeWorkbenchTab, setActiveWorkbenchTab] = useState<UnifiedForensicTab>(() => {
        if (initialSection) return initialSection;
        if (multimediaState.file?.type.startsWith('video/') || multimediaState.file?.type.startsWith('image/')) return 'video';
        if (multimediaState.file?.type.startsWith('audio/')) return 'audio';
        return 'written';
    });

    useEffect(() => {
        if (initialSection) {
            setActiveWorkbenchTab(initialSection);
        }
    }, [initialSection]);

    // Local state management
    const [selectedProfile, setSelectedProfile] = useState<string>('admissions');
    const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('full');
    const [customInstruction, setCustomInstruction] = useState<string>('');
    const [directWrittenText, setDirectWrittenText] = useState<string>('');

    // Audio/Video player & waveform states
    const [isPlaying, setIsPlaying] = useState<boolean>(false);
    const [currentTime, setCurrentTime] = useState<number>(0);
    const [duration, setDuration] = useState<number>(0);
    const [playbackRate, setPlaybackRate] = useState<number>(1);
    const [mediaUrl, setMediaUrl] = useState<string | null>(null);

    // Audio Recording states
    const [isRecording, setIsRecording] = useState<boolean>(false);
    const [recordingDuration, setRecordingDuration] = useState<number>(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const recordingTimerRef = useRef<any>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);

    // Speech-to-text / Analysis execution states
    const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
    const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
    const [analysisRunSeq, setAnalysisRunSeq] = useState<number>(0);
    const [dismissedAnalysisSeq, setDismissedAnalysisSeq] = useState<number>(0);
    const [manualFullScreenAnalysis, setManualFullScreenAnalysis] = useState<boolean>(false);
    const [elapsedSecs, setElapsedSecs] = useState<number>(0);
    const stopAnalysisRef = useRef<boolean>(false);
    const [transcript, setTranscript] = useState<string>(multimediaState.transcript || '');
    const [isEditingTranscript, setIsEditingTranscript] = useState<boolean>(false);
    const [copied, setCopied] = useState<boolean>(false);
    const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

    // Source Options Bar state
    const [useKnowledgeBase, setUseKnowledgeBase] = useState<boolean>(true);
    const [knowledgeBaseScope, setKnowledgeBaseScope] = useState<'all' | 'part'>('all');
    const [selectedFileNames, setSelectedFileNames] = useState<string[]>([]);
    const [useLiveSearch, setLiveSearch] = useState<boolean>(() => getDefaultLiveSearchEnabled());

    useEffect(() => {
        setDefaultLiveSearchEnabled(useLiveSearch);
    }, [useLiveSearch]);

    // Media element refs
    const audioElementRef = useRef<HTMLAudioElement | null>(null);
    const videoElementRef = useRef<HTMLVideoElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    // Elapsed timer during processing (Transcription / Forensic Analysis)
    useEffect(() => {
        if (!isTranscribing && !isAnalyzing) {
            setElapsedSecs(0);
            return;
        }
        const timer = setInterval(() => {
            setElapsedSecs(prev => prev + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [isTranscribing, isAnalyzing]);

    // Sync media URL from file
    useEffect(() => {
        if (multimediaState.file) {
            const url = URL.createObjectURL(multimediaState.file);
            setMediaUrl(url);
            return () => {
                URL.revokeObjectURL(url);
            };
        } else {
            setMediaUrl(null);
        }
    }, [multimediaState.file]);

    // Format seconds to MM:SS
    const formatTime = (secs: number) => {
        if (isNaN(secs) || secs < 0) return '00:00';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Parse [MM:SS] timestamp to seconds
    const parseTimestampToSeconds = (ts: string): number | null => {
        const match = ts.match(/(\d{1,2}):(\d{2})/);
        if (!match) return null;
        const minutes = parseInt(match[1], 10);
        const seconds = parseInt(match[2], 10);
        return minutes * 60 + seconds;
    };

    // Seek player to timestamp
    const seekToTimestamp = (ts: string) => {
        const secs = parseTimestampToSeconds(ts);
        if (secs === null) return;
        if (audioElementRef.current) {
            audioElementRef.current.currentTime = secs;
            audioElementRef.current.play();
            setIsPlaying(true);
        } else if (videoElementRef.current) {
            videoElementRef.current.currentTime = secs;
            videoElementRef.current.play();
            setIsPlaying(true);
        }
    };

    const isWrittenDocumentFile = (file: File) => {
        const lower = file.name.toLowerCase();
        const isMedia =
            file.type.startsWith('audio/') ||
            file.type.startsWith('video/') ||
            file.type.startsWith('image/') ||
            /\.(mp3|wav|m4a|aac|ogg|opus|flac|weba|amr|mp4|mkv|mov|webm|avi|wmv|flv|m4v|3gp|jpg|jpeg|png|webp|gif|bmp|tif|tiff|heic|heif|avif)$/i.test(lower);
        return !isMedia;
    };

    // Handle File Drop or Upload
    const handleFileSelected = (file: File) => {
        const lower = file.name.toLowerCase();
        const isWritten = isWrittenDocumentFile(file);
        const isVidOrImg = file.type.startsWith('video/') || file.type.startsWith('image/') || /\.(mp4|mkv|mov|webm|avi|jpg|jpeg|png|webp|gif|bmp|tif|tiff|heic|heif|avif)$/i.test(lower);
        setActiveWorkbenchTab(isWritten ? 'written' : isVidOrImg ? 'video' : 'audio');

        setMultimediaState(prev => ({
            ...prev,
            file: file,
            step: 'typeSelection',
            analysisResult: '',
            error: null,
            progress: 0,
            transcript: ''
        }));
        setTranscript('');
        startTranscription(file);
    };

    // Submit direct pasted/dictated written text directly to forensic profiles
    const handleLoadDirectWrittenText = () => {
        const cleaned = directWrittenText.trim();
        if (!cleaned) return;
        const virtualFile = new File([cleaned], `written_evidence_${Date.now()}.txt`, { type: 'text/plain' });
        setActiveWorkbenchTab('written');
        setTranscript(cleaned);
        setMultimediaState(prev => ({
            ...prev,
            file: virtualFile,
            step: 'typeSelection',
            analysisResult: '',
            error: null,
            progress: 50,
            transcript: cleaned
        }));
    };

    // Sample Forensic Evidence Loader
    const loadSampleEvidence = (sampleIndex: number) => {
        let sampleName = '';
        let sampleText = '';

        if (sampleIndex === 1) {
            sampleName = 'interrogation_admission_session.txt';
            sampleText = `[00:02] بازپرس شعبه ۲ دادسرا: هویت شما ثبت شد. در خصوص ادعای شاکی مبنی بر استقراض مبلغ ۳ میلیارد ریال، صریحاً پاسخ دهید آیا این وجه را در تاریخ ۱۴۰۲/۰۶/۱۵ دریافت کردید یا خیر؟
[00:15] متهم (آقای الف): بله، من منکر دریافت پول نیستم. ایشان ۳۰۰ میلیون تومان را به حساب من واریز کرد و قرار بود تا پایان سال تسویه کنم.
[00:27] بازپرس: چرا در سررسید مقرر وجه را مسترد ننمودید؟
[00:34] متهم: متأسفانه بازار دچار رکود شد و نتوانستم پرداخت کنم، اما اصل بدهی را قبول دارم و چک تضمینی هم به ایشان داده بودم.
[00:52] شاکی: ایشان کلاهبرداری کرده و با وعده سرمایه‌گذاری سودآور این وجه را تصاحب کرده است.
[01:06] متهم: ابداً کلاهبرداری نبوده، بلکه صرفاً قرض‌الحسنه تجاری برای خرید کالا بوده و حاضرم ملک موروثی را وثیقه بگذارم.`;
        } else if (sampleIndex === 2) {
            sampleName = 'commercial_duress_recording.txt';
            sampleText = `[00:04] خریدار (طرف اول): اگر امروز متمم قرارداد فروش ملک الهیه را با همان قیمت متری ۸۰ میلیون امضا نکنی، فردا صبح پرونده مالیاتی کل کارخانه‌ات را به دادستانی ارجاع می‌دهم!
[00:21] فروشنده (طرف دوم): آقای محترم، شما دارید من را تهدید می‌کنید. قیمت کارشناسی متری ۱۲۰ میلیون است. من در این شرایط اصلاً راضی به امضا نیستم و این اکراه محض است.
[00:39] خریدار: اسمش را هر چه می‌خواهی بگذار. یا این برگه اسقاط کافه خیارات را امضا می‌کنی، یا حکم بازداشت مدیرعاملت را تا عصر می‌گیرم!
[00:55] فروشنده: [با صدای لرزان و مکث] خیلی خب... من فقط به خاطر نجات پرسنل کارخانه این بند را موقتاً امضا می‌کنم، ولی صریحاً می‌گویم هیچ اراده و رضایتی در این توافق ندارم.`;
        } else {
            sampleName = 'witness_accident_contradiction.txt';
            sampleText = `[00:03] افسر کاردان فنی تصادفات: شما به عنوان شاهد عینی بفرمایید در لحظه برخورد، چراغ تقاطع چه رنگی بود و خودروی پژو با چه سرعتی حرکت می‌کرد؟
[00:16] شاهد اول: من دقیقاً سر چهارراه ایستاده بودم. خودروی پژو ۲۰۶ چراغ قرمز را رد کرد و با سرعت بالای ۱۰۰ کیلومتر به سمند زد.
[00:31] راننده پژو: جناب سروان، ایشان اصلاً آن موقع سر چهارراه نبود! دوربین مغازه کناری را نگاه کنید.
[00:44] افسر: شاهد محترم، شما در اظهارات اولیه به کلانتری گفته بودید به دلیل تاریکی هوا رنگ چراغ را ندیده‌اید، چطور الان با قاطعیت می‌گویید قرمز بود؟
[00:58] شاهد اول: [با تردید] خب راستش... راننده سمند از بستگان ماست و بعداً گفت حتماً چراغ قرمز بوده، ولی خودم مستقیماً از فاصله دور متوجه شدم...`;
        }

        const sampleBlob = new Blob([sampleText], { type: 'text/plain' });
        const sampleFile = new File([sampleBlob], sampleName, { type: 'text/plain' });
        handleFileSelected(sampleFile);
    };

    // Live Recording Functions (Web Audio API)
    const startLiveRecording = async () => {
        try {
            audioChunksRef.current = [];
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            // Audio visualizer setup
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const analyser = audioCtx.createAnalyser();
            const source = audioCtx.createMediaStreamSource(stream);
            source.connect(analyser);
            analyser.fftSize = 64;
            audioContextRef.current = audioCtx;
            analyserRef.current = analyser;

            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    audioChunksRef.current.push(e.data);
                }
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const audioFile = new File([audioBlob], `court_recording_${Date.now()}.webm`, { type: 'audio/webm' });
                handleFileSelected(audioFile);
                stream.getTracks().forEach(track => track.stop());
                if (audioContextRef.current) {
                    audioContextRef.current.close().catch(() => {});
                }
            };

            mediaRecorder.start(250);
            setIsRecording(true);
            setRecordingDuration(0);

            recordingTimerRef.current = setInterval(() => {
                setRecordingDuration(prev => prev + 1);
            }, 1000);

            drawWaveform();
        } catch (err) {
            console.error("Failed to access microphone:", err);
            setMultimediaState(prev => ({
                ...prev,
                error: isRtl
                    ? 'دسترسی به میکروفون امکان‌پذیر نشد. لطفاً مجوز میکروفون را در مرورگر فعال کنید.'
                    : 'Microphone access denied. Please enable browser microphone permission.'
            }));
        }
    };

    const stopLiveRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        setIsRecording(false);
        if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };

    // Canvas visualizer loop
    const drawWaveform = () => {
        if (!canvasRef.current || !analyserRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const renderFrame = () => {
            animationFrameRef.current = requestAnimationFrame(renderFrame);
            if (!analyserRef.current) return;
            analyserRef.current.getByteFrequencyData(dataArray);

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const barWidth = (canvas.width / bufferLength) * 2;
            let barHeight;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * canvas.height;
                ctx.fillStyle = `rgb(245, 158, 11)`; // Amber 500
                ctx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight);
                x += barWidth;
            }
        };

        renderFrame();
    };

    // Execute Transcription or Written Document Extraction
    const startTranscription = async (fileToProcess: File) => {
        setIsTranscribing(true);
        stopAnalysisRef.current = false;
        setMultimediaState(prev => ({ ...prev, progress: 25, error: null }));
        try {
            let extracted = '';
            if (isWrittenDocumentFile(fileToProcess)) {
                extracted = await extractTextFromFile(fileToProcess);
            } else {
                extracted = await transcribeMediaFile(fileToProcess, lang);
            }
            if (stopAnalysisRef.current) return;
            setTranscript(extracted);
            setMultimediaState(prev => ({
                ...prev,
                transcript: extracted,
                progress: 50
            }));
        } catch (err: any) {
            console.error("Extraction/Transcription error:", err);
            setMultimediaState(prev => ({
                ...prev,
                error: isRtl
                    ? `خطا در خوانش یا پیاده‌سازی ادله: ${err?.message || 'نامشخص'}`
                    : `Extraction / Transcription error: ${err?.message}`
            }));
        } finally {
            setIsTranscribing(false);
        }
    };

    const handleStopAnalysis = () => {
        stopAnalysisRef.current = true;
        setIsTranscribing(false);
        setIsAnalyzing(false);
    };

    // Execute Deep Forensic Analysis
    const executeForensicAnalysis = async () => {
        const activeProfile = FORENSIC_PROFILES.find(p => p.key === selectedProfile) || FORENSIC_PROFILES[0];
        setIsAnalyzing(true);
        setManualFullScreenAnalysis(false);
        setAnalysisRunSeq(s => s + 1);
        stopAnalysisRef.current = false;
        setMultimediaState(prev => ({ ...prev, analysisResult: '', progress: 60, step: 'report', error: null }));

        try {
            let kbContext = '';
            if (useKnowledgeBase && knowledgeBaseFiles.length > 0) {
                const activeFiles = knowledgeBaseScope === 'all'
                    ? knowledgeBaseFiles
                    : knowledgeBaseFiles.filter(f => selectedFileNames.includes(f.name));
                
                kbContext = activeFiles.map(f => `--- سند کتابخانه: ${f.name} ---\n${f.textContent?.substring(0, 3000) || ''}`).join('\n\n');
            }

            await streamForensicAnalysis({
                file: multimediaState.file,
                transcript: transcript,
                analysisType: activeProfile.key,
                analysisTitle: isRtl ? activeProfile.titleFa : activeProfile.titleEn,
                analysisDescription: isRtl ? activeProfile.descFa : activeProfile.descEn,
                mode: analysisMode,
                lang: lang,
                responseLanguage: responseLanguage,
                selectedCountry: selectedCountry,
                knowledgeBaseContext: kbContext,
                useLiveSearch: useLiveSearch,
                customPrompt: customInstruction,
                onChunk: (streamedText) => {
                    if (stopAnalysisRef.current) return;
                    setMultimediaState(prev => ({
                        ...prev,
                        analysisResult: streamedText,
                        progress: 85
                    }));
                }
            });

            if (!stopAnalysisRef.current) {
                setMultimediaState(prev => ({ ...prev, progress: 100 }));
            }
        } catch (err: any) {
            console.error("Forensic analysis error:", err);
            setMultimediaState(prev => ({
                ...prev,
                error: isRtl ? `خطا در کالبدشکافی ادله: ${err?.message || 'نامشخص'}` : `Analysis error: ${err?.message}`
            }));
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Seamless Continuation ("Complete Response") for Forensic Analysis Report
    const handleContinueForensicAnalysis = async () => {
        const baseText = (multimediaState.analysisResult || '').trim();
        if (!baseText || isAnalyzing || isTranscribing) return;

        const parseDigitVal = (raw: string): number => {
            const normalized = raw.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
            const n = parseInt(normalized, 10);
            return Number.isNaN(n) ? 0 : n;
        };
        const bracketMatches = Array.from(baseText.matchAll(/\[([0-9۰-۹]+)\]/g));
        const nextCitNum = bracketMatches.reduce<number>((max, m) => Math.max(max, parseDigitVal(m[1])), 0) + 1;

        setIsAnalyzing(true);
        setManualFullScreenAnalysis(false);
        setAnalysisRunSeq(s => s + 1);
        stopAnalysisRef.current = false;
        setMultimediaState(prev => ({ ...prev, error: null, progress: 90 }));

        const targetRespLang: ResponseLanguage = responseLanguage || (isRtl ? 'fa' : 'en');
        const tailExcerpt = baseText.slice(-600);
        const continuePrompt = targetRespLang === 'fa'
            ? `گزارش کارشناسی ادله زیر ناتمام یا نیازمند تکمیل است. دقیقاً از ادامه آخرین بند زیر، بدون تکرار حتی یک جمله از مطالب قبلی و بدون مقدمه‌چینی اضافی، باقی‌مانده تحلیل ادله، جمع‌بندی قضایی و بخش «### 📚 پاورقی‌ها و استنادات علمی» را با حفظ شماره‌گذاری ترتیبی از [${nextCitNum}] در قلمرو «${selectedCountry}» تکمیل فرمایید.\n\nانتهای متن فعلی:\n"""\n${tailExcerpt}\n"""`
            : `[Mandatory Output Language: ${targetRespLang} | Jurisdiction: ${selectedCountry}]\nContinue the forensic legal report in language '${targetRespLang}' immediately from the exact tail below without repeating prior sentences or headers, completing all remaining findings and scholarly citations starting sequentially at [${nextCitNum}].\n\nExisting tail:\n"""\n${tailExcerpt}\n"""`;

        try {
            const contSysInstruction = sanitizeInstructionForJurisdiction(
                `${buildJurisdictionSystemPreamble(selectedCountry, lang, targetRespLang, false)}\n\n${getIndependentLegalInferenceDirective(targetRespLang, lang)}`,
                selectedCountry
            );
            const stream = await streamGeminiResponse({
                model: MODEL_BASIS,
                contents: [
                    { role: 'model', parts: [{ text: baseText }] },
                    { role: 'user', parts: [{ text: continuePrompt }] }
                ],
                system_instruction: { parts: [{ text: contSysInstruction }] }
            });

            let appended = '';
            for await (const chunk of stream) {
                if (stopAnalysisRef.current) break;
                if (chunk?.text) {
                    appended += chunk.text;
                    setMultimediaState(prev => ({
                        ...prev,
                        analysisResult: `${baseText}\n\n${appended.trimStart()}`,
                        progress: 96
                    }));
                }
            }
            if (!stopAnalysisRef.current) {
                setMultimediaState(prev => ({ ...prev, progress: 100 }));
            }
        } catch (err: any) {
            setMultimediaState(prev => ({
                ...prev,
                error: isRtl
                    ? `خطا در تکمیل گزارش: ${err?.message || 'نامشخص'}`
                    : `Continuation error: ${err?.message || 'Unknown'}`
            }));
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Export to Word (.docx)
    const exportToWord = async () => {
        const text = multimediaState.analysisResult;
        if (!text) return;

        const docxParagraphs = processMarkdownForDocx(text, lang);
        const doc = new Document({
            sections: [{
                properties: {
                    page: {
                        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
                    }
                },
                children: [
                    new Paragraph({
                        text: isRtl ? "جمهوری اسلامی ایران - قوه قضائیه" : "Court-Certified Forensic Evidence Report",
                        heading: HeadingLevel.TITLE,
                        alignment: AlignmentType.CENTER
                    }),
                    new Paragraph({
                        text: isRtl 
                            ? `گزارش کارشناسی رسمی تحلیل چندرسانه‌ای و استخراج ادله قضایی (سامانه خِرَدیار هوشمند)` 
                            : `Forensic Multimedia Analysis & Evidentiary Audit Report - KheradYar Intelligence`,
                        heading: HeadingLevel.HEADING_2,
                        alignment: AlignmentType.CENTER
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: isRtl ? `قلمرو حقوقی حاکم: ` : `Jurisdiction: `, bold: true }),
                            new TextRun({ text: `${selectedCountry}  |  ` }),
                            new TextRun({ text: isRtl ? `تاریخ صدور گزارش: ` : `Date: `, bold: true }),
                            new TextRun({ text: `${new Date().toLocaleDateString(isRtl ? 'fa-IR' : 'en-US')}\n\n` })
                        ]
                    }),
                    ...docxParagraphs
                ]
            }]
        });

        const blob = await Packer.toBlob(doc);
        FileSaver.saveAs(blob, `KheradYar_Forensic_Evidence_Report_${Date.now()}.docx`);
    };

    // Export to PDF
    const exportToPdf = () => {
        const element = document.getElementById('multimedia-report-content');
        if (!element) return;
        
        const opt = {
            margin: [10, 10, 10, 10],
            filename: `KheradYar_Forensic_Report_${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().from(element).set(opt).save();
    };

    // Copy report
    const copyReportText = () => {
        if (!multimediaState.analysisResult) return;
        copyTextToClipboard(stripMarkdownSymbols(multimediaState.analysisResult));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Speech synthesis fallback
    const speakReport = () => {
        if (!('speechSynthesis' in window)) return;
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
            return;
        }

        const textToRead = stripMarkdownSymbols(multimediaState.analysisResult);
        if (!textToRead) return;

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToRead.substring(0, 1000));
        utterance.rate = 0.95;

        const voices = window.speechSynthesis.getVoices();
        const farsiVoice = voices.find(v => v.lang.startsWith('fa') || v.name.includes('Persian') || v.name.includes('Farsi'));
        const arabicVoice = voices.find(v => v.lang.startsWith('ar') || v.name.includes('Laila') || v.name.includes('Muna'));

        if (farsiVoice) {
            utterance.voice = farsiVoice;
            utterance.lang = 'fa-IR';
        } else if (arabicVoice) {
            utterance.voice = arabicVoice;
            utterance.lang = 'ar-SA';
        } else {
            utterance.lang = 'fa';
        }

        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
    };

    // Transfer report directly to Legal Brief drafting
    const handleTransferToBrief = () => {
        if (!onTransferToTool) return;
        const prompt = isRtl
            ? `با عنایت به گزارش کارشناسی رسمی چندرسانه‌ای زیر، لایحه دفاعیه کیفری/حقوقی مستحکم، متقن و مستند به مواد ادله اثبات دعوا تنظیم فرمایید:\n\n${multimediaState.analysisResult}`
            : `Draft a formal court defense brief integrating the following certified forensic multimedia analysis findings:\n\n${multimediaState.analysisResult}`;
        
        onTransferToTool('judicialDocuments', 'generateDefenseBrief', prompt);
    };

    const isAudio = multimediaState.file?.type.startsWith('audio/') || /\.(mp3|wav|m4a|webm)$/i.test(multimediaState.file?.name || '');
    const isVideo = multimediaState.file?.type.startsWith('video/') || /\.(mp4|mkv|mov)$/i.test(multimediaState.file?.name || '');
    const isImage = multimediaState.file?.type.startsWith('image/');
    const isWrittenDoc = multimediaState.file ? isWrittenDocumentFile(multimediaState.file) : false;

    const unifiedTabs: Array<{ id: UnifiedForensicTab; fa: string; en: string; badgeFa?: string; badgeEn?: string }> = [
        { id: 'written', fa: '۱. ادله مکتوب (لوایح، قرارداد و اسناد)', en: '1. Written Evidence & Briefs' },
        { id: 'audio', fa: '۲. ادله صوتی و ضبط زنده', en: '2. Audio & Live Mic' },
        { id: 'video', fa: '۳. ویدئو، تصاویر و کشف دستکاری جعلی', en: '3. Video, Images & Deepfake' },
        { id: 'voiceCourt', fa: '۴. دیوان آوای دادرسی (۵ تالار صوتی)', en: '4. Live Voice Courtroom (5 Halls)', badgeFa: 'زنده', badgeEn: 'LIVE' }
    ];

    return (
        <div className={`flex-1 flex flex-col min-h-0 overflow-y-auto bg-slate-950 text-slate-100 ${isRtl ? 'rtl' : 'ltr'}`}>
            {/* Unified Studio Header Bar */}
            <div className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 py-3.5 flex flex-col gap-3 sticky top-0 z-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500/20 to-rose-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/5 shrink-0">
                            <FilmIcon className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                                    {isRtl ? 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی' : 'Written & Multimedia Forensics & Voice Courtroom'}
                                </h2>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                    {isRtl ? 'کارگاه یکپارچه تراز دکتری' : 'Unified Doctoral Workbench'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                                {isRtl 
                                    ? 'تحلیل ادله مکتوب، پیاده‌سازی صوت و تصویر، کشف اقرار و تناقض، ممیزی اصالت و کشف دستکاری جعلی + کارگاه ۵ تالار شبیه‌ساز صوتی دادگاه'
                                    : 'Written & multimedia forensics, verbatim diarization, contradiction/deepfake audit & 5-hall live voice courtroom'}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                            <ScaleIcon className="w-3.5 h-3.5 text-amber-400" />
                            <span>{isRtl ? 'قلمرو:' : 'Jurisdiction:'} <strong>{selectedCountry}</strong></span>
                        </div>

                        {onTriggerDetailedTutorial && (
                            <button
                                type="button"
                                onClick={() => onTriggerDetailedTutorial(
                                    'multimediaAnalysis',
                                    activeWorkbenchTab === 'voiceCourt' ? 'voiceCourt' : null,
                                    isRtl ? 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی' : 'Written & Multimedia Forensics & Voice Courtroom'
                                )}
                                className="px-3 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-xs font-bold text-blue-300 border border-blue-500/35 transition flex items-center gap-1.5 cursor-pointer"
                            >
                                <InsightGuideIcon className="w-3.5 h-3.5" />
                                <span>{isRtl ? 'آموزش کارگاه' : 'Tutorial'}</span>
                            </button>
                        )}

                        {multimediaState.file && activeWorkbenchTab !== 'voiceCourt' && (
                            <button
                                type="button"
                                onClick={() => {
                                    setMultimediaState({
                                        step: 'upload',
                                        file: null,
                                        mode: 'full',
                                        analysisResult: '',
                                        error: null,
                                        progress: 0,
                                        transcript: ''
                                    });
                                    setTranscript('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 hover:text-white border border-slate-700 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                            >
                                <TrashIcon className="w-3.5 h-3.5 text-rose-400" />
                                <span>{isRtl ? 'پرونده جدید' : 'New Session'}</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* 4-Mode Unified Navigation Bar */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/70">
                    {unifiedTabs.map(tab => {
                        const isActive = activeWorkbenchTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveWorkbenchTab(tab.id)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    isActive
                                        ? tab.id === 'voiceCourt'
                                            ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md'
                                            : 'bg-amber-500 text-slate-950 shadow-md'
                                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/70'
                                }`}
                            >
                                {tab.id === 'voiceCourt' && <SignalIcon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-rose-400'}`} />}
                                <span>{isRtl ? tab.fa : tab.en}</span>
                                {(tab.badgeFa || tab.badgeEn) && (
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${isActive ? 'bg-black/25 text-white' : 'bg-rose-500/20 text-rose-300'}`}>
                                        {isRtl ? tab.badgeFa : tab.badgeEn}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Pinned Non-Scrolling Processing Banner during Transcription / Extraction / Forensic Analysis */}
            {(isTranscribing || isAnalyzing) && (
                <div className="sticky top-[118px] z-20 border-b border-amber-500/40 bg-slate-950/95 backdrop-blur-md px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 shadow-md">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0"></span>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-black text-amber-400">
                                    {isTranscribing
                                        ? (isRtl ? 'مرحله ۱: استخراج و پیاده‌سازی دقیق ادله...' : 'Stage 1: Extracting & Transcribing Evidence...')
                                        : (isRtl ? 'مرحله ۲: کالبدشکافی فوق‌تخصصی و نگارش گزارش دکتری...' : 'Stage 2: Executing Doctoral Forensic Analysis...')}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">
                                    {formatTime(elapsedSecs)}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 font-mono">
                                    {multimediaState.progress || 0}%
                                </span>
                                {multimediaState.analysisResult && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                                        {multimediaState.analysisResult.length.toLocaleString()} {isRtl ? 'کاراکتر' : 'chars'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleStopAnalysis}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 text-xs font-bold shrink-0 cursor-pointer"
                    >
                        <StopIcon className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'توقف' : 'Stop'}</span>
                    </button>
                </div>
            )}

            {/* Full-Screen Mode 4: Live Voice Courtroom & 5 Interactive Voice Halls */}
            {activeWorkbenchTab === 'voiceCourt' ? (
                <LiveConsultationModal
                    embedded={false}
                    isOpen={true}
                    onClose={() => setActiveWorkbenchTab('written')}
                    onSwitchForensicTab={(tab) => setActiveWorkbenchTab(tab)}
                    lang={lang}
                    selectedCountry={selectedCountry}
                    responseLanguage={responseLanguage}
                    responseMode={responseMode}
                    aiEngineConfig={aiEngineConfig}
                    knowledgeBaseFiles={knowledgeBaseFiles}
                    onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                    onKnowledgeBaseFileRemove={onKnowledgeBaseFileRemove}
                    onToggleFileActive={onToggleFileActive}
                    onSlideShowView={onSlideShowView}
                    onFullScreenView={onFullScreenView}
                    onTriggerDetailedTutorial={onTriggerDetailedTutorial}
                    onTransferTranscriptText={(txt, targetMode) => {
                        const virtualFile = new File([txt], `voice_court_transcript_${Date.now()}.txt`, { type: 'text/plain' });
                        setTranscript(txt);
                        setMultimediaState(prev => ({
                            ...prev,
                            file: virtualFile,
                            transcript: txt,
                            step: 'typeSelection',
                            analysisResult: '',
                            error: null,
                            progress: 50
                        }));
                        setActiveWorkbenchTab(targetMode);
                    }}
                />
            ) : (
            /* Main Interactive Studio Body for Modes 1, 2, 3 */
            <div className="max-w-7xl mx-auto w-full p-4 sm:p-6 space-y-6 flex-1 flex flex-col">

                {multimediaState.error && (
                    <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/35 text-rose-300 text-xs sm:text-sm font-medium flex items-center justify-between gap-3">
                        <span>{multimediaState.error}</span>
                        <button
                            type="button"
                            onClick={() => setMultimediaState(prev => ({ ...prev, error: null }))}
                            className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-300 cursor-pointer shrink-0"
                        >
                            <XIcon className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {/* STEP 1: Upload / Written Text Direct Entry / Live Recording */}
                {!multimediaState.file && (
                    <motion.div 
                        initial={{ opacity: 0, y: 15 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        className="space-y-6"
                    >
                        {/* Written Document Direct Text Input Card (Highlighted in Tab 1) */}
                        {activeWorkbenchTab === 'written' && (
                            <div className="bg-slate-900/80 border border-amber-500/35 rounded-2xl p-5 shadow-xl space-y-3">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
                                            <DocumentTextIcon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm sm:text-base font-bold text-white">
                                                {isRtl ? 'درج مستقیم لایحه، صورتجلسه، قرارداد یا ادله مکتوب' : 'Direct Written Evidence, Pleading or Contract Input'}
                                            </h3>
                                            <p className="text-[11px] text-slate-400">
                                                {isRtl ? 'متن مکتوب را مستقیماً الصاق یا دیکته صوتی کنید تا فوراً در ۶ پروفایل کارشناسی کالبدشکافی شود' : 'Paste or dictate written legal text to audit across all 6 forensic profiles'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <VoiceTextarea
                                    value={directWrittenText}
                                    onChange={(e) => setDirectWrittenText(e.target.value)}
                                    onValueChange={setDirectWrittenText}
                                    lang={lang}
                                    rows={4}
                                    placeholder={isRtl ? 'متن لایحه، اظهارات مکتوب، صورتجلسه تحقیق، قرارداد یا متن سند مورد مناقشه را اینجا وارد کنید...' : 'Paste deposition transcript, contract clauses, or written legal evidence here...'}
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl p-3 text-xs sm:text-sm text-slate-100 outline-none resize-y"
                                />
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        disabled={!directWrittenText.trim()}
                                        onClick={handleLoadDirectWrittenText}
                                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-2 cursor-pointer transition active:scale-95"
                                    >
                                        <SparklesIcon className="w-4 h-4" />
                                        <span>{isRtl ? 'ثبت و ارسال به ۶ پروفایل کالبدشکافی ادله' : 'Load into 6 Forensic Profiles'}</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Drag and Drop Box */}
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                    handleFileSelected(e.dataTransfer.files[0]);
                                }
                            }}
                            className="border-2 border-dashed border-amber-500/30 hover:border-amber-500/70 bg-slate-900/40 hover:bg-slate-900/70 rounded-2xl p-8 sm:p-10 text-center transition-all cursor-pointer group shadow-xl flex flex-col items-center justify-center relative overflow-hidden"
                        >
                            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3 group-hover:scale-110 transition-transform">
                                {activeWorkbenchTab === 'written' ? <DocumentTextIcon className="w-7 h-7" /> : <FilmIcon className="w-7 h-7" />}
                            </div>
                            <h3 className="text-base sm:text-xl font-bold text-white mb-2">
                                {activeWorkbenchTab === 'written'
                                    ? (isRtl ? 'بارگذاری سند مکتوب (PDF, DOCX, TXT) جهت کالبدشکافی ادله' : 'Upload Written Evidence (PDF, DOCX, TXT)')
                                    : (isRtl ? 'بارگذاری فایل صوتی، تصویری، ویدیویی یا سند مکتوب' : 'Upload Audio, Video, Image or Document Evidence')}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-400 max-w-lg mb-4">
                                {isRtl 
                                    ? 'پشتیبانی کامل از PDF, DOCX, TXT, MP3, WAV, M4A, MP4, WEBM, MKV, JPG, PNG و فایل‌های دوربین مداربسته'
                                    : 'Supports PDF, DOCX, TXT, MP3, WAV, M4A, MP4, WEBM, MKV, JPG, PNG & surveillance records'}
                            </p>
                            <span className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg transition-transform active:scale-95">
                                {isRtl ? 'انتخاب فایل از سیستم' : 'Browse Local Files'}
                            </span>
                            <input 
                                ref={fileInputRef} 
                                type="file" 
                                className="hidden" 
                                onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                        handleFileSelected(e.target.files[0]);
                                    }
                                }}
                            />
                        </div>

                        {/* Live Recording and Sample Presets Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Live Microphone Recording Card */}
                            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-lg">
                                <div>
                                    <div className="flex items-center gap-2.5 mb-2">
                                        <div className={`p-2 rounded-xl ${isRecording ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-amber-500/10 text-amber-400'}`}>
                                            <MicrophoneIcon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-white">
                                                {isRtl ? 'ضبط زنده مکالمه یا اظهارات دادرسی' : 'Live Audio Deposition / Recording'}
                                            </h4>
                                            <span className="text-[11px] text-slate-400">
                                                {isRtl ? 'مستقیماً از میکروفون ضبط کنید و به کارگاه بفرستید' : 'Record directly via your microphone'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Visualizer Canvas when recording */}
                                    {isRecording && (
                                        <div className="my-3 bg-slate-950 rounded-xl p-2 border border-red-500/30 flex flex-col items-center">
                                            <canvas ref={canvasRef} width={280} height={40} className="w-full h-10" />
                                            <span className="text-xs font-mono font-bold text-red-400 mt-1">
                                                ● {formatTime(recordingDuration)} {isRtl ? '(در حال ضبط...)' : '(Recording...)'}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-4">
                                    {!isRecording ? (
                                        <button
                                            onClick={startLiveRecording}
                                            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer active:scale-95"
                                        >
                                            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                                            <span>{isRtl ? 'شروع ضبط زنده با میکروفون' : 'Start Live Audio Recording'}</span>
                                        </button>
                                    ) : (
                                        <button
                                            onClick={stopLiveRecording}
                                            className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer active:scale-95 shadow-lg shadow-red-600/30"
                                        >
                                            <StopIcon className="w-4 h-4" />
                                            <span>{isRtl ? 'پایان ضبط و ارسال به پیاده‌سازی' : 'Stop & Transcribe'}</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Sample Evidence Presets Card */}
                            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-lg">
                                <div>
                                    <div className="flex items-center gap-2.5 mb-2">
                                        <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                                            <SparklesIcon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-white">
                                                {isRtl ? 'آزمون فوری با نمونه‌های واقعی ادله' : 'Instant Test with Real Evidence Samples'}
                                            </h4>
                                            <span className="text-[11px] text-slate-400">
                                                {isRtl ? 'یکی از سناریوهای آماده زیر را با یک کلیک تست کنید' : 'Click any preset forensic scenario to test instantly'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-2 mt-3">
                                        <button
                                            onClick={() => loadSampleEvidence(1)}
                                            className="w-full text-right rtl:text-right ltr:text-left px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-xs text-slate-300 transition flex items-center justify-between cursor-pointer group"
                                        >
                                            <span className="font-semibold text-amber-300 group-hover:text-amber-200">
                                                {isRtl ? '۱. جلسه بازپرسی و اقرار به دین مالی (۳ میلیارد ریال)' : '1. Interrogation & Financial Debt Admission'}
                                            </span>
                                            <ArrowRightIcon className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 rtl:rotate-180" />
                                        </button>

                                        <button
                                            onClick={() => loadSampleEvidence(2)}
                                            className="w-full text-right rtl:text-right ltr:text-left px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-xs text-slate-300 transition flex items-center justify-between cursor-pointer group"
                                        >
                                            <span className="font-semibold text-rose-300 group-hover:text-rose-200">
                                                {isRtl ? '۲. مکالمه مناقشه تجاری و ادعای اکراه و تهدید' : '2. Commercial Duress & Coercion Claim'}
                                            </span>
                                            <ArrowRightIcon className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 rtl:rotate-180" />
                                        </button>

                                        <button
                                            onClick={() => loadSampleEvidence(3)}
                                            className="w-full text-right rtl:text-right ltr:text-left px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-xs text-slate-300 transition flex items-center justify-between cursor-pointer group"
                                        >
                                            <span className="font-semibold text-sky-300 group-hover:text-sky-200">
                                                {isRtl ? '۳. شهادت شاهد تصادف و کشف تناقضات در زمان‌بندی' : '3. Witness Testimony & Contradiction Audit'}
                                            </span>
                                            <ArrowRightIcon className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 rtl:rotate-180" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* STEP 2: Loaded Media Inspector + Transcription + Forensic Config */}
                {multimediaState.file && (
                    <div className="space-y-6">
                        
                        {/* Media Player Card & Transcript Workspace */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            
                            {/* Left/Main Column: Media Player & File Inspector (5 Cols) */}
                            <div className="lg:col-span-5 space-y-4">
                                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
                                                <FilmIcon className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-xs sm:text-sm font-bold text-white truncate" title={multimediaState.file.name}>
                                                    {multimediaState.file.name}
                                                </h4>
                                                <span className="text-[10px] text-slate-400">
                                                    {(multimediaState.file.size / (1024 * 1024)).toFixed(2)} MB · {multimediaState.file.type || 'Text/Doc'}
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                setMultimediaState({
                                                    step: 'upload',
                                                    file: null,
                                                    mode: 'full',
                                                    analysisResult: '',
                                                    error: null,
                                                    progress: 0,
                                                    transcript: ''
                                                });
                                                setTranscript('');
                                            }}
                                            className="text-xs text-slate-400 hover:text-rose-400 transition cursor-pointer p-1 rounded-lg hover:bg-slate-800"
                                            title={isRtl ? 'حذف و بارگذاری فایل دیگر' : 'Remove File'}
                                        >
                                            <XIcon className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {/* Video Display */}
                                    {isVideo && mediaUrl && (
                                        <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-slate-800">
                                            <video 
                                                ref={videoElementRef}
                                                src={mediaUrl}
                                                controls
                                                className="w-full h-full object-contain"
                                                onTimeUpdate={(e) => setCurrentTime((e.target as any).currentTime)}
                                                onLoadedMetadata={(e) => setDuration((e.target as any).duration)}
                                                onPlay={() => setIsPlaying(true)}
                                                onPause={() => setIsPlaying(false)}
                                            />
                                        </div>
                                    )}

                                    {/* Audio Display & Waveform Bar */}
                                    {isAudio && mediaUrl && (
                                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                                            <audio 
                                                ref={audioElementRef}
                                                src={mediaUrl}
                                                onTimeUpdate={(e) => setCurrentTime((e.target as any).currentTime)}
                                                onLoadedMetadata={(e) => setDuration((e.target as any).duration)}
                                                onPlay={() => setIsPlaying(true)}
                                                onPause={() => setIsPlaying(false)}
                                            />

                                            {/* Custom Scrubber */}
                                            <div className="space-y-1">
                                                <input 
                                                    type="range"
                                                    min={0}
                                                    max={duration || 100}
                                                    value={currentTime}
                                                    onChange={(e) => {
                                                        const val = parseFloat(e.target.value);
                                                        setCurrentTime(val);
                                                        if (audioElementRef.current) audioElementRef.current.currentTime = val;
                                                    }}
                                                    className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                                                />
                                                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                                                    <span>{formatTime(currentTime)}</span>
                                                    <span>{formatTime(duration)}</span>
                                                </div>
                                            </div>

                                            {/* Audio Controls */}
                                            <div className="flex items-center justify-between pt-1">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => {
                                                            if (audioElementRef.current) {
                                                                if (isPlaying) {
                                                                    audioElementRef.current.pause();
                                                                } else {
                                                                    audioElementRef.current.play();
                                                                }
                                                            }
                                                        }}
                                                        className="p-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition cursor-pointer shadow-md active:scale-95"
                                                    >
                                                        {isPlaying ? (
                                                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                                <rect x="6" y="4" width="4" height="16" rx="1" />
                                                                <rect x="14" y="4" width="4" height="16" rx="1" />
                                                            </svg>
                                                        ) : (
                                                            <svg className="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24">
                                                                <polygon points="5 3 19 12 5 21 5 3" />
                                                            </svg>
                                                        )}
                                                    </button>

                                                    <button
                                                        onClick={() => {
                                                            if (audioElementRef.current) {
                                                                audioElementRef.current.currentTime = Math.max(0, currentTime - 5);
                                                            }
                                                        }}
                                                        className="p-1.5 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                                                        title="-5s"
                                                    >
                                                        -۵s
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            if (audioElementRef.current) {
                                                                audioElementRef.current.currentTime = Math.min(duration, currentTime + 5);
                                                            }
                                                        }}
                                                        className="p-1.5 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                                                        title="+5s"
                                                    >
                                                        +۵s
                                                    </button>
                                                </div>

                                                {/* Speed Selector */}
                                                <select
                                                    value={playbackRate}
                                                    onChange={(e) => {
                                                        const rate = parseFloat(e.target.value);
                                                        setPlaybackRate(rate);
                                                        if (audioElementRef.current) audioElementRef.current.playbackRate = rate;
                                                    }}
                                                    className="bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 rounded-lg px-2 py-1 outline-none cursor-pointer"
                                                >
                                                    <option value={0.75}>0.75x</option>
                                                    <option value={1}>1.0x</option>
                                                    <option value={1.25}>1.25x</option>
                                                    <option value={1.5}>1.5x</option>
                                                    <option value={2}>2.0x</option>
                                                </select>
                                            </div>
                                        </div>
                                    )}

                                    {/* Image Display */}
                                    {isImage && mediaUrl && (
                                        <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 max-h-72 flex items-center justify-center">
                                            <img src={mediaUrl} alt="Evidence" className="max-h-72 object-contain" />
                                        </div>
                                    )}

                                    {/* Written Document Badge */}
                                    {isWrittenDoc && !isAudio && !isVideo && !isImage && (
                                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
                                            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
                                                <DocumentTextIcon className="w-6 h-6" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-xs font-bold text-emerald-300">
                                                    {isRtl ? 'سند یا لایحه مکتوب آماده ممیزی' : 'Written Document Ready for Forensic Audit'}
                                                </div>
                                                <div className="text-[11px] text-slate-400 mt-0.5">
                                                    {transcript
                                                        ? (isRtl ? `${transcript.length.toLocaleString()} کاراکتر متن استخراج‌شده` : `${transcript.length.toLocaleString()} extracted characters`)
                                                        : (isRtl ? 'در حال استخراج متن...' : 'Extracting text...')}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Source Options Bar */}
                                    <div className="pt-2 border-t border-slate-800">
                                        <span className="text-[11px] font-bold text-slate-400 block mb-1.5">
                                            {isRtl ? 'منابع استناد و جستجوی برخط جمینای:' : 'Normative Grounding & Gemini Search:'}
                                        </span>
                                        <QuestionSourceOptionsBar 
                                            useKnowledgeBase={useKnowledgeBase}
                                            setUseKnowledgeBase={setUseKnowledgeBase}
                                            knowledgeBaseScope={knowledgeBaseScope}
                                            setKnowledgeBaseScope={setKnowledgeBaseScope}
                                            selectedFileNames={selectedFileNames}
                                            setSelectedFileNames={setSelectedFileNames}
                                            knowledgeBaseFiles={knowledgeBaseFiles}
                                            useLiveSearch={useLiveSearch}
                                            setUseLiveSearch={setLiveSearch}
                                            lang={lang}
                                            onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: Transcript & Diarization Panel (7 Cols) */}
                            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col justify-between">
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                        <div className="flex items-center gap-2">
                                            <DocumentTextIcon className="w-4 h-4 text-amber-400" />
                                            <h4 className="text-xs sm:text-sm font-bold text-white">
                                                {isRtl ? 'متن پیاده‌سازی‌شده با تفکیک گویندگان و زمان‌بندی' : 'Verbatim Transcript & Speaker Diarization'}
                                            </h4>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {isTranscribing ? (
                                                <div className="flex items-center gap-1.5 text-xs text-amber-400 animate-pulse font-bold">
                                                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                                                    <span>{isRtl ? 'در حال پیاده‌سازی صوت...' : 'Transcribing...'}</span>
                                                </div>
                                            ) : (
                                                <>
                                                    <button
                                                        onClick={() => setIsEditingTranscript(!isEditingTranscript)}
                                                        className="text-[11px] font-bold text-slate-300 hover:text-white px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 transition"
                                                    >
                                                        {isEditingTranscript ? (isRtl ? 'ذخیره متن' : 'Save Text') : (isRtl ? 'ویرایش متن' : 'Edit Text')}
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            if (multimediaState.file) startTranscription(multimediaState.file);
                                                        }}
                                                        className="text-[11px] font-bold text-amber-400 hover:text-amber-300 px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 transition"
                                                        title={isRtl ? 'پیاده‌سازی مجدد' : 'Re-transcribe'}
                                                    >
                                                        {isRtl ? 'پیاده‌سازی مجدد' : 'Re-transcribe'}
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Transcript Body Viewer / Editor */}
                                    <div className="min-h-56 max-h-72 overflow-y-auto bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2">
                                        {isTranscribing ? (
                                            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                                                <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                                                <p className="text-xs text-slate-400">
                                                    {isRtl ? 'موتور هوش مصنوعی در حال پیاده‌سازی دقیق گفتار با برچسب‌های زمانی است...' : 'AI speech engine transcribing verbatim utterances...'}
                                                </p>
                                            </div>
                                        ) : isEditingTranscript ? (
                                            <textarea 
                                                value={transcript}
                                                onChange={(e) => setTranscript(e.target.value)}
                                                className="w-full h-56 bg-transparent text-xs text-slate-200 outline-none resize-none font-mono leading-relaxed"
                                                placeholder={isRtl ? 'متن ترانسکریپت را اینجا وارد کنید...' : 'Enter transcript here...'}
                                            />
                                        ) : transcript ? (
                                            <div className="space-y-2 text-xs leading-relaxed">
                                                {transcript.split('\n').filter(line => line.trim()).map((line, idx) => {
                                                    const timestampMatch = line.match(/\[(\d{1,2}:\d{2})\]/);
                                                    return (
                                                        <div key={idx} className="flex items-start gap-2 p-1.5 rounded hover:bg-slate-900 transition group">
                                                            {timestampMatch && (
                                                                <button
                                                                    onClick={() => seekToTimestamp(timestampMatch[1])}
                                                                    className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold shrink-0 hover:bg-amber-500 hover:text-slate-950 transition cursor-pointer"
                                                                    title={isRtl ? `پرش پخش به ثانیه ${timestampMatch[1]}` : `Seek to ${timestampMatch[1]}`}
                                                                >
                                                                    {timestampMatch[0]}
                                                                </button>
                                                            )}
                                                            <span className="text-slate-200 flex-1">
                                                                {line.replace(/\[\d{1,2}:\d{2}\]/, '').trim()}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="py-12 text-center text-xs text-slate-500">
                                                {isRtl ? 'متنی موجود نیست. بر روی پیاده‌سازی کلیک کنید یا متن را ویرایش نمایید.' : 'No transcript available. Click Re-transcribe or paste text.'}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Custom Prompt / Specific question input */}
                                <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
                                    <label className="text-[11px] font-bold text-slate-400 block">
                                        {isRtl ? 'دستورات و پرسش‌های تکمیلی وکیل یا قاضی (اختیاری):' : 'Counsel Specific Focus & Directives (Optional):'}
                                    </label>
                                    <input 
                                        type="text"
                                        value={customInstruction}
                                        onChange={(e) => setCustomInstruction(e.target.value)}
                                        placeholder={isRtl ? 'مثلاً: بررسی دقیق وجود اکراه در پذیرش دین و انطباق با ماده ۱۹۰ قانون مدنی...' : 'e.g. Focus on involuntary duress under Contract Law...'}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500 transition"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* STEP 3: Forensic Profile Selection Grid */}
                        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                                        <ScaleIcon className="w-4 h-4 text-amber-400" />
                                        <span>{isRtl ? 'انتخاب پروفایل تخصصی کالبدشکافی ادله' : 'Select Forensic Evidentiary Profile'}</span>
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        {isRtl ? 'پروفایل متناسب با دعوا و نیاز دادرسی خود را انتخاب کنید' : 'Choose the evidentiary objective suited for your litigation'}
                                    </p>
                                </div>

                                {/* Fast / Full Mode Toggle */}
                                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
                                    <button
                                        onClick={() => setAnalysisMode('fast')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${analysisMode === 'fast' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
                                    >
                                        {isRtl ? 'بررسی سریع' : 'Fast Scan'}
                                    </button>
                                    <button
                                        onClick={() => setAnalysisMode('full')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${analysisMode === 'full' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
                                    >
                                        {isRtl ? 'کالبدشکافی کامل دکتری' : 'Doctoral Depth'}
                                    </button>
                                </div>
                            </div>

                            {/* Profiles Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                {FORENSIC_PROFILES.map((profile) => {
                                    const isSelected = selectedProfile === profile.key;
                                    const IconComponent = profile.icon;
                                    return (
                                        <div 
                                            key={profile.key}
                                            onClick={() => setSelectedProfile(profile.key)}
                                            className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                                                isSelected 
                                                    ? 'bg-slate-800/90 border-amber-500 ring-1 ring-amber-500/50 shadow-lg shadow-amber-500/10' 
                                                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                                            }`}
                                        >
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <div className={`p-2 rounded-lg bg-gradient-to-tr ${profile.accentColor} text-white shadow-md`}>
                                                        <IconComponent className="w-4 h-4" />
                                                    </div>
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-amber-300 border border-slate-700">
                                                        {isRtl ? profile.tagFa : profile.tagEn}
                                                    </span>
                                                </div>
                                                <h4 className="text-xs sm:text-sm font-bold text-white">
                                                    {isRtl ? profile.titleFa : profile.titleEn}
                                                </h4>
                                                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                                                    {isRtl ? profile.descFa : profile.descEn}
                                                </p>
                                            </div>

                                            <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                                                <span className={isSelected ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                                                    {isSelected ? (isRtl ? '● انتخاب شده' : '● Selected') : (isRtl ? 'انتخاب پروفایل' : 'Select')}
                                                </span>
                                                {isSelected && <CheckIcon className="w-3.5 h-3.5 text-amber-400" />}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Run Analysis Action Button */}
                            <div className="pt-2 flex justify-end">
                                <button
                                    onClick={executeForensicAnalysis}
                                    disabled={isAnalyzing || isTranscribing}
                                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                                >
                                    {isAnalyzing ? (
                                        <>
                                            <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
                                            <span>{isRtl ? 'در حال کالبدشکافی ماهوی ادله...' : 'Executing Multimodal Analysis...'}</span>
                                        </>
                                    ) : (
                                        <>
                                            <SparklesIcon className="w-4 h-4" />
                                            <span>{isRtl ? 'اجرای تحلیل فوق‌تخصصی ادله' : 'Run Forensic Legal Analysis'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* STEP 4: Analysis Report & Evidentiary Findings */}
                        {multimediaState.analysisResult && (
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4"
                            >
                                {/* Report Header & Actions */}
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                                            <GavelIcon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-base sm:text-lg font-bold text-white">
                                                {isRtl ? 'گزارش رسمی کالبدشکافی چندرسانه‌ای و استخراج ادله' : 'Official Forensic Multimedia Adjudication Report'}
                                            </h3>
                                            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                                                <span>{isRtl ? 'سامانه خِرَدیار' : 'KheradYar Engine'}</span>
                                                <span>·</span>
                                                <span>Gemini 4 Hydrogen Multimodal</span>
                                                <span>·</span>
                                                <span>{selectedCountry}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons Toolbar */}
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {/* Complete Response (Continue streaming without repetition) */}
                                        {!isAnalyzing && (
                                            <button
                                                type="button"
                                                onClick={handleContinueForensicAnalysis}
                                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                                title={isRtl ? 'ادامه و تکمیل ادامه گزارش کارشناسی بدون تکرار' : 'Continue & complete remaining report without repetition'}
                                            >
                                                <SparklesIcon className="w-3.5 h-3.5" />
                                                <span>{isRtl ? 'تکمیل پاسخ' : 'Complete Response'}</span>
                                            </button>
                                        )}

                                        {/* Copy Button */}
                                        <button
                                            onClick={copyReportText}
                                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                        >
                                            {copied ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardIcon className="w-3.5 h-3.5 text-slate-400" />}
                                            <span>{copied ? (isRtl ? 'کپی شد!' : 'Copied!') : (isRtl ? 'کپی گزارش' : 'Copy')}</span>
                                        </button>

                                        {/* Word Export */}
                                        <button
                                            onClick={exportToWord}
                                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-blue-400 hover:text-blue-300 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                            title="Export to Word"
                                        >
                                            <FileWordIcon className="w-3.5 h-3.5" />
                                            <span>Word</span>
                                        </button>

                                        {/* PDF Export */}
                                        <button
                                            onClick={exportToPdf}
                                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-rose-400 hover:text-rose-300 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                            title="Export to PDF"
                                        >
                                            <FilePdfIcon className="w-3.5 h-3.5" />
                                            <span>PDF</span>
                                        </button>

                                        {/* Slideshow */}
                                        {onSlideShowView && (
                                            <button
                                                onClick={() => onSlideShowView(multimediaState.analysisResult)}
                                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-400 hover:text-amber-300 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                                title={isRtl ? 'اسلایدشو' : 'Slideshow'}
                                            >
                                                <span>{isRtl ? 'پاورپوینت' : 'Slides'}</span>
                                            </button>
                                        )}

                                        {/* Fullscreen */}
                                        <button
                                            type="button"
                                            onClick={() => setManualFullScreenAnalysis(true)}
                                            className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-xs font-bold text-sky-300 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                            title={isRtl ? 'نمایش تمام‌صفحه گزارش' : 'Full Screen Report'}
                                        >
                                            <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                                            <span>{isRtl ? 'نمایش تمام‌صفحه' : 'Full Screen'}</span>
                                        </button>

                                        {/* Voice Player */}
                                        <button
                                            onClick={speakReport}
                                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 hover:text-amber-200 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                            title={isRtl ? 'شنیدن صوتی گزارش' : 'Listen'}
                                        >
                                            {isSpeaking ? (
                                                <>
                                                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                                                    <span>{isRtl ? 'توقف خوانش' : 'Stop'}</span>
                                                </>
                                            ) : (
                                                <span>{isRtl ? 'شنیدن صوتی' : 'Listen'}</span>
                                            )}
                                        </button>

                                        {/* Direct Transfer to Brief Drafting */}
                                        {onTransferToTool && (
                                            <button
                                                onClick={handleTransferToBrief}
                                                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-xs font-black text-white shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                                            >
                                                <GavelIcon className="w-3.5 h-3.5" />
                                                <span>{isRtl ? 'انتقال به نگارش لایحه دفاعیه' : 'Transfer to Brief Drafting'}</span>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Printable / Visible Report Content */}
                                <div 
                                    id="multimedia-report-content"
                                    className="prose prose-invert max-w-none text-slate-200 text-sm leading-relaxed font-sans bg-slate-950 p-6 rounded-xl border border-slate-800 whitespace-pre-wrap select-text"
                                >
                                    {multimediaState.analysisResult}
                                </div>
                            </motion.div>
                        )}
                    </div>
                )}
            </div>
            )}

            {/* Default Full-Screen Forensic Report Overlay */}
            {((isAnalyzing || Boolean(multimediaState.analysisResult)) &&
                (manualFullScreenAnalysis || (analysisRunSeq > 0 && dismissedAnalysisSeq !== analysisRunSeq))) && (
                <div
                    className={`fixed inset-0 z-[65] flex flex-col bg-slate-950 text-slate-100 animate-fadeIn ${isRtl ? 'rtl' : 'ltr'}`}
                    dir={isRtl ? 'rtl' : 'ltr'}
                >
                    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-md">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setDismissedAnalysisSeq(analysisRunSeq);
                                    setManualFullScreenAnalysis(false);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm transition cursor-pointer shrink-0"
                            >
                                {isRtl ? <ArrowRightIcon className="w-4 h-4" /> : <ArrowLeftIcon className="w-4 h-4" />}
                                <span>{isRtl ? 'بازگشت به نمای عادی' : 'Return to Normal View'}</span>
                            </button>
                            <span className="font-bold text-xs sm:text-sm text-amber-400 truncate">
                                {isRtl ? 'گزارش رسمی کالبدشکافی چندرسانه‌ای و استخراج ادله' : 'Official Forensic Multimedia Report'}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            {isAnalyzing ? (
                                <>
                                    <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                        {multimediaState.progress || 0}% · {formatTime(elapsedSecs)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleStopAnalysis}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-bold cursor-pointer"
                                    >
                                        <StopIcon className="w-3.5 h-3.5" />
                                        <span>{isRtl ? 'توقف' : 'Stop'}</span>
                                    </button>
                                </>
                            ) : multimediaState.analysisResult && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleContinueForensicAnalysis}
                                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
                                    >
                                        <SparklesIcon className="w-3.5 h-3.5" />
                                        <span>{isRtl ? 'تکمیل پاسخ' : 'Complete'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={copyReportText}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                                    >
                                        {copied ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                                        <span>{copied ? (isRtl ? 'کپی شد!' : 'Copied!') : (isRtl ? 'کپی' : 'Copy')}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={exportToWord}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-blue-400 flex items-center gap-1 cursor-pointer"
                                    >
                                        <FileWordIcon className="w-3.5 h-3.5" />
                                        <span>Word</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={exportToPdf}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-rose-400 flex items-center gap-1 cursor-pointer"
                                    >
                                        <FilePdfIcon className="w-3.5 h-3.5" />
                                        <span>PDF</span>
                                    </button>
                                    {onSlideShowView && (
                                        <button
                                            type="button"
                                            onClick={() => onSlideShowView(multimediaState.analysisResult)}
                                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-400 cursor-pointer"
                                        >
                                            {isRtl ? 'پاورپوینت' : 'Slides'}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={speakReport}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
                                    >
                                        {isSpeaking ? (isRtl ? 'توقف خوانش' : 'Stop Audio') : (isRtl ? 'شنیدن صوتی' : 'Listen')}
                                    </button>
                                    {onTransferToTool && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDismissedAnalysisSeq(analysisRunSeq);
                                                setManualFullScreenAnalysis(false);
                                                handleTransferToBrief();
                                            }}
                                            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-xs font-black text-white flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <GavelIcon className="w-3.5 h-3.5" />
                                            <span>{isRtl ? 'انتقال به نگارش لایحه' : 'Transfer to Brief'}</span>
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    </header>

                    <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6">
                        <div className="max-w-5xl mx-auto rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-7 shadow-2xl">
                            {multimediaState.analysisResult ? (
                                <MarkdownWithBoxes text={multimediaState.analysisResult} lang={lang} />
                            ) : (
                                <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                                    <span className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></span>
                                    <p className="text-sm font-bold text-amber-400">
                                        {isRtl ? 'در حال کالبدشکافی فوق‌تخصصی ادله و تدوین گزارش...' : 'Executing Doctoral Forensic Analysis...'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </main>
                </div>
            )}
        </div>
    );
};

export default MultimediaAnalysisView;
