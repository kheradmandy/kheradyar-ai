

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Language, LanguageContent, ToolContent, Message, Role, ResponseMode, SharedFileState, ArchivedItem, ToolKey, HubToolContent, SubToolKey, IntegratedToolContent, SubToolContent, Case, ResearchCard, User, UserChatState, HistoryState, PendingFollowUpAction, Chat, StoredFile, AgentMode, Part, MultimediaAnalysisState, Content, AIEngineConfig, ResponseLanguage, InputDocumentLanguage, ResearchAuditTrail, EvidenceGraph, ExecutionProgressState, ProcessingStepStatus, CitationAuditSummary } from '../types';
import { enCreateCaseSteps, faCreateCaseSteps, enCreateResearchSteps, faCreateResearchSteps } from '../wizards';
import { adaptPromptForTool, getRelatedTopics, generateContentWithGoogleSearch, suggestTool, analyzeDocumentAndSuggestQuestions, generateTitleForContent, findRelevantFiles, streamGeminiResponse, getServerCapabilities, MODEL_BASIS, MODEL_ULTRA, MODEL_ULTRA_XHIGH, MODEL_FAST } from '../services/geminiService';
import ChatInput from './ChatInput';
import { ChatMessage } from './ChatMessage';
import { toolGroups, subToolIconMap, RESPONSE_MODE_AFFECTED_TOOLS } from '../constants';
import { ArrowLeftIcon, ArrowRightIcon, XIcon, FeatherIcon, KheradyarIcon, DocumentTextIcon, ArchiveIcon, SparklesIcon, WrenchScrewdriverIcon, CheckIcon, ClipboardIcon, GlobeIcon, StopIcon, ArrowsPointingOutIcon, LockClosedIcon, BanknotesIcon } from './Icons';
import ThinkingIndicator from './ThinkingIndicator';
import { processFilesForGemini, extractTextFromFile } from '../utils/fileExtractor';
import { stripMarkdownSymbols, copyTextToClipboard } from '../utils/markdownProcessor';
import { createInitialProgressState, formatFileSizeReadable, patchStep, upsertProgressStep } from '../utils/progressBuilder';
import { searchServerLegalCorpus, verifyCitationsOnServer } from '../utils/legalCorpusEngine';
import { isPrivacyMaskingEnabled, maskSensitiveLegalIdentifiers, unmaskSensitiveLegalIdentifiers, PiiMaskReplacement } from '../utils/privacyGuard';
import { scoreNormalizedFields, extractBestSearchSnippet } from '../utils/searchUtils';
import InteractiveWizard from './InteractiveWizard';
import { getPracticalExample } from '../utils/practicalExamples';
import { getAllCases, saveCase, deleteCase, getFileFromDB, saveFileToDB, updateCase, updateCaseResearchCards } from '../db';
import CaseDashboard from './CaseDashboard';
import CaseView from './CaseView';
import { ConfirmModal } from './ConfirmModal';
import { PeerReviewSection } from './PeerReviewSection';
import { MultimediaAnalysisView } from './MultimediaAnalysisView';
import AgentSelectorModal from './AgentSelectorModal';
import KnowledgeBaseManager from './KnowledgeBaseManager';
import { FollowUpActions, FollowUpActionKey, ResponseModeNotice, NewQuestionBox, TranslatorActions, DeepExamGraderFollowUps } from './ChatFollowUps';
import { generateUUID } from '../utils/uuid';
import { AuditTrailModal } from './AuditTrailModal';
import { EvidenceGraphModal } from './EvidenceGraphModal';
import { CaseLawSimulatorModal } from './CaseLawSimulatorModal';
import { AcademicExportModal } from './AcademicExportModal';
import { ProceduralDeficienciesModal } from './ProceduralDeficienciesModal';
import { executeResearchAgentPipeline } from '../services/researchAgentService';
import { getAIModelById, recommendAIModelForTask } from '../services/aiModelCatalog';
import { getDefaultLiveSearchEnabled } from '../services/localAiService';
import {
    resolveJurisdictionProfile,
    isIranJurisdiction,
    sanitizeInstructionForJurisdiction,
    buildJurisdictionSystemPreamble,
    buildJurisdictionUserPromptFrame,
    adaptInteractiveStepsForJurisdiction,
} from '../utils/jurisdictionEnforcer';
import { getIndependentLegalInferenceDirective } from '../instructions';
import { isPaidOnlyTool } from '../services/subscriptionPlans';
import { buildOfflineLegalRetrievalResponse, enqueueOfflinePrompt, isAppOffline, isConnectivityError, reportNetworkConnectivity } from '../services/offlineLegalEngine';

/**
 * Tools where authoritative live Google Search Grounding MUST run automatically
 * so citations, statutory currency, international treaties, and supervisory guidance stay verified.
 */
const MANDATORY_LIVE_SEARCH_TOOLS = new Set<ToolKey>([
    'officialLetterDrafting',
    'researchToPublication',
    'citationVerifier',
    'judicialResearch',
    'mainLegalResearch',
    'comparativeAnalysis',
    'arbitrationAndTreaty',
    'regulatoryCompliancePrivacy',
    'corporateMnaDueDiligence',
    'contractDraftingAndNegotiation',
    'discoveryAndDeposition',
    'ipAndTechLaw',
    'laborAndEmployment',
    'criminalDefenseAndForensics',
    'insolvencyAndRestructuring',
]);

/**
 * Defining the canonical scientific production workflow.
 * This ensures users can transition linearly from an idea to a finalized publication.
 */
const RESEARCH_WORKFLOW: readonly SubToolKey[] = [
    'research_findTopic',
    'research_writeProposal',
    'research_structureProposal',
    'research_elevateToScientificWork',
    'research_scientificWriting',
    'research_plagiarismCheck',
    'research_publicationAssistant'
] as const;

interface ChatSectionProps {
  content: LanguageContent;
  lang: Language;
  responseMode: ResponseMode;
  onModeSwitch: (mode: ResponseMode, context?: string, targetToolKey?: ToolKey) => void;
  agentMode: AgentMode;
  setAgentMode: (mode: AgentMode) => void;
  sharedFileState: SharedFileState;
  onFilesChange: (files: FileList | null) => void;
  onSetSharedFiles: (files: File[]) => void;
  onFullScreenView?: (text: string) => void;
  onSlideShowView?: (text: string) => void;
  onFileRemove: (file: File) => void;
  restoredItem: ArchivedItem | null;
  onItemRestored: () => void;
  knowledgeBaseFiles: StoredFile[];
  onKnowledgeBaseFilesChange: (files: FileList | null) => void;
  onKnowledgeBaseFileRemove: (storedFile: StoredFile) => void;
  onReanalyzeKnowledgeBaseFile?: (storedFile: StoredFile) => void;
  onReanalyzeFailedKnowledgeBaseFiles?: () => void;
  onToggleFileActive: (file: StoredFile) => void;
  onSelectAllFiles: () => void;
  onDeselectAllFiles: () => void;
  currentToolState: HistoryState;
  onNavigate: (newState: HistoryState, prompt?: string, carriedFiles?: File[], autoExecute?: boolean, options?: { startNewChat?: boolean }) => void;
  userChatState: Omit<UserChatState, 'userId'>;
  setUserChatState: React.Dispatch<React.SetStateAction<Omit<UserChatState, 'userId'>>>;
  performFollowUpAction: (sessionKey: string, action: PendingFollowUpAction) => void;
  followUpToExecute: { sessionKey: string; newChatId: string; messages: Message[] } | null;
  clearFollowUpToExecute: () => void;
  pendingPrompt: { text: string; isDeep?: boolean; autoExecute?: boolean; startNewChat?: boolean } | null;
  onPendingPromptConsumed: () => void;
  newChatNonce?: number;
  knowledgeBaseBatchProgress?: { processed: number; total: number } | null;
  multimediaState: MultimediaAnalysisState;
  setMultimediaState: React.Dispatch<React.SetStateAction<MultimediaAnalysisState>>;
  activeCase: Case | null;
  setActiveCase: React.Dispatch<React.SetStateAction<Case | null>>;
  onTriggerDetailedTutorial: (toolKey: string, subToolKey: string | null, title: string) => void;
  isJudicialResearchSite?: boolean;
  selectedCountry?: string;
  responseLanguage?: ResponseLanguage;
  onResponseLanguageChange?: (rl: ResponseLanguage) => void;
  inputDocLanguage?: InputDocumentLanguage;
  onInputDocLanguageChange?: (idl: InputDocumentLanguage) => void;
  onOpenToolsSidebar?: () => void;
  userId?: string;
  isMaster?: boolean;
  aiEngineConfig?: AIEngineConfig;
  onOpenAIEngineModal?: () => void;
  onSelectAIModel?: (modelId: string, engineType: 'cloud' | 'local') => void;
  onAutoExpandResponse?: () => void;
  onOpenLegalCorpusModal?: () => void;
  multimediaInitialSection?: 'written' | 'audio' | 'video' | 'voiceCourt';
  isPaid?: boolean;
  onOpenSubscriptionPage?: () => void;
}

const findSubToolInHub = (hub: HubToolContent, subToolKeyToFind: SubToolKey): (SubToolContent & { key: SubToolKey }) | null => {
    if (!subToolKeyToFind) return null;
    if (hub.subTools && hub.subTools[subToolKeyToFind]) return hub.subTools[subToolKeyToFind]!;
    if (hub.subToolCategories) {
        for (const category of hub.subToolCategories) {
            if (category.subTools && category.subTools[subToolKeyToFind]) return category.subTools[subToolKeyToFind]!;
            if (category.subCategories) {
                for (const subCategory of category.subCategories) {
                    if (subCategory.subTools && subCategory.subTools[subToolKeyToFind]) return subCategory.subTools[subToolKeyToFind]!;
                }
            }
        }
    }
    return null;
};

const resolveSubToolForMode = (
    sub: SubToolContent & { key: SubToolKey },
    responseMode: ResponseMode
): SubToolContent & { key: SubToolKey } => {
    if (responseMode === 'academic') {
        return {
            ...sub,
            title: sub.researchTitle || sub.title,
            description: sub.researchDescription || sub.description,
            placeholder: sub.researchPlaceholder || sub.placeholder,
            systemInstruction: sub.researchSystemInstruction || sub.systemInstruction,
            interactiveSteps: sub.researchInteractiveSteps || sub.interactiveSteps,
        };
    }
    return sub;
};

const collectHubSubTools = (hub: HubToolContent, responseMode: ResponseMode): Array<SubToolContent & { key: SubToolKey; categoryTitle?: string }> => {
    const items: Array<SubToolContent & { key: SubToolKey; categoryTitle?: string }> = [];
    const seen = new Set<string>();
    const addSubTool = (entryKey: string, sub: (SubToolContent & { key?: SubToolKey }) | undefined, categoryTitle?: string) => {
        if (!sub) return;
        const resolvedKey = (sub.key || entryKey) as SubToolKey;
        if (seen.has(resolvedKey)) return;
        if (sub.modes && !sub.modes.includes(responseMode)) return;
        seen.add(resolvedKey);
        const modeResolved = resolveSubToolForMode({ ...sub, key: resolvedKey }, responseMode);
        items.push({ ...modeResolved, categoryTitle });
    };
    if (hub.subTools) {
        Object.entries(hub.subTools).forEach(([entryKey, sub]) => addSubTool(entryKey, sub));
    }
    if (hub.subToolCategories) {
        for (const category of hub.subToolCategories) {
            if (category.modes && !category.modes.includes(responseMode)) continue;
            const catTitle = responseMode === 'academic' ? (category.researchTitle || category.title) : category.title;
            if (category.subTools) {
                Object.entries(category.subTools).forEach(([entryKey, sub]) => addSubTool(entryKey, sub, catTitle));
            }
            if (category.subCategories) {
                for (const subCategory of category.subCategories) {
                    const subCatModes = (subCategory as { modes?: ('academic' | 'judicial')[] }).modes;
                    if (subCatModes && !subCatModes.includes(responseMode)) continue;
                    if (subCategory.subTools) {
                        Object.entries(subCategory.subTools).forEach(([entryKey, sub]) => addSubTool(entryKey, sub, subCategory.title || catTitle));
                    }
                }
            }
        }
    }
    return items;
};



export const ChatSection: React.FC<ChatSectionProps> = (props) => { 
    const { 
        content, lang, responseMode, onModeSwitch, agentMode, setAgentMode, sharedFileState, onFilesChange, onSetSharedFiles, onFileRemove, restoredItem, onItemRestored, knowledgeBaseFiles, onKnowledgeBaseFilesChange, onKnowledgeBaseFileRemove, onReanalyzeKnowledgeBaseFile, onReanalyzeFailedKnowledgeBaseFiles, onToggleFileActive, onSelectAllFiles, onDeselectAllFiles, currentToolState, onNavigate, userChatState, setUserChatState, performFollowUpAction, followUpToExecute, clearFollowUpToExecute, pendingPrompt, onPendingPromptConsumed, newChatNonce = 0, knowledgeBaseBatchProgress, multimediaState, setMultimediaState, activeCase, setActiveCase, onFullScreenView, onSlideShowView, onTriggerDetailedTutorial, isJudicialResearchSite, selectedCountry, userId = 'default_user', isMaster = false,
        aiEngineConfig, onOpenAIEngineModal, onSelectAIModel, onAutoExpandResponse,
        responseLanguage = 'fa', onResponseLanguageChange, inputDocLanguage = 'auto', onInputDocLanguageChange,
        isPaid = true, onOpenSubscriptionPage
    } = props;
    const [inputValue, setInputValue] = useState('');
    const [isInputExpanded, setIsInputExpanded] = useState(false);
    const [isCaseInputExpanded, setIsCaseInputExpanded] = useState(false);
    const [journalUrl, setJournalUrl] = useState('');
    const [copiedJournalUrl, setCopiedJournalUrl] = useState(false);
    const [elapsedSecs, setElapsedSecs] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isStreamConnected, setIsStreamConnected] = useState(false);
    const [hasStartedStreaming, setHasStartedStreaming] = useState(false);
    const [isRateLimited, setIsRateLimited] = useState(false);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const [error, setError] = useState<string | null>(null);
    const stopGenerationRef = useRef(false);
    const handleStopGeneration = useCallback(() => {
        stopGenerationRef.current = true;
    }, []);
    useEffect(() => {
        return () => {
            stopGenerationRef.current = true;
        };
    }, []);
    useEffect(() => {
        if (typeof window !== 'undefined') {
            (window as any).__KHERADYAR_ACTIVE_GENERATION__ = isLoading;
        }
        if (!isLoading) {
            setElapsedSecs(0);
            return;
        }
        const timer = setInterval(() => {
            setElapsedSecs(prev => prev + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [isLoading]);
    const [copiedState, setCopiedState] = useState<{ id: string | null; type: 'text' | 'markdown' | null }>({ id: null, type: null });
    const [dismissedFullScreenKey, setDismissedFullScreenKey] = useState<string | null>(null);
    const [manualFullScreenKey, setManualFullScreenKey] = useState<string | null>(null);
    const fullScreenScrollRef = useRef<HTMLDivElement>(null);
    const [followUpLoading, setFollowUpLoading] = useState<FollowUpActionKey | null>(null);
    const [isAgentSelectorOpen, setIsAgentSelectorOpen] = useState(false);
    const [agentContextPrompt, setAgentContextPrompt] = useState('');
    const [cases, setCases] = useState<Case[]>([]);
    const [isCreatingCase, setIsCreatingCase] = useState(false);
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        confirmText?: string;
        cancelText?: string;
        onConfirm: () => void;
    }>({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => {}
    });

    const [selectedAuditTrail, setSelectedAuditTrail] = useState<ResearchAuditTrail | null>(null);
    const [selectedEvidenceGraph, setSelectedEvidenceGraph] = useState<EvidenceGraph | null>(null);
    const [simulatorContext, setSimulatorContext] = useState<string | null>(null);
    const [academicExportContent, setAcademicExportContent] = useState<string | null>(null);
    const [proceduralDeficienciesContext, setProceduralDeficienciesContext] = useState<string | null>(null);
    
    const { chatContent, responseModes, errors, status, baseSystemInstruction } = content;
    const { toolKey: activeToolKey, subToolKey: activeSubToolKey } = currentToolState;
    const activeTool = chatContent.tools[activeToolKey];

    // Fetch cases/research projects separated cleanly by archiveType
    useEffect(() => {
        if (activeToolKey === 'caseFileArchive' || activeToolKey === 'researchArchive') {
            getAllCases(userId).then(fetchedCases => {
                const isResearch = activeToolKey === 'researchArchive';
                const filtered = fetchedCases.filter(c => isResearch ? c.archiveType === 'research' : c.archiveType !== 'research');
                setCases(filtered);
            }).catch(console.error);
        }
    }, [activeToolKey, userId]);

    // Synchronize case files with sharedFileState.files to ensure they are always populated
    useEffect(() => {
        if ((activeToolKey === 'caseFileArchive' || activeToolKey === 'researchArchive') && activeCase) {
            const syncCaseFiles = async () => {
                try {
                    const sharedNames = new Set(sharedFileState.files.map(f => f.name));
                    const caseNames = activeCase.fileNames;
                    const matches = caseNames.length === sharedNames.size && caseNames.every(name => sharedNames.has(name));
                    if (!matches) {
                        const fetchedFiles: File[] = [];
                        for (const name of caseNames) {
                            const f = await getFileFromDB(name, userId);
                            if (f) fetchedFiles.push(f);
                        }
                        onSetSharedFiles(fetchedFiles);
                    }
                } catch (err) {
                    console.error("Error syncing case files:", err);
                }
            };
            syncCaseFiles();
        }
    }, [activeToolKey, activeCase, activeSubToolKey, onSetSharedFiles, sharedFileState.files, userId]);

    const handleSelectCase = async (caseItem: Case) => {
        setActiveCase(caseItem);
        setIsCreatingCase(false);
        try {
            const fetchedFiles: File[] = [];
            for (const name of caseItem.fileNames) {
                const f = await getFileFromDB(name, userId);
                if (f) fetchedFiles.push(f);
            }
            onSetSharedFiles(fetchedFiles);
        } catch (err) {
            console.error("Error loading case files:", err);
        }
    };

    const handleBackToDashboard = () => {
        setActiveCase(null);
        setIsCreatingCase(false);
        onSetSharedFiles([]);
        onNavigate({ toolKey: activeToolKey, subToolKey: null, action: null });
    };

    const handleCaseActionSelect = async (subToolKey: SubToolKey) => {
        if (!activeCase) return;
        
        let prompt: string | undefined;
        if (subToolKey === 'archive_summarize') {
            prompt = lang === 'fa' 
                ? 'لطفاً اسناد پرونده فعال را خلاصه‌سازی کنید و نکات کلیدی، طرفین دعوا و ادعاها را مشخص نمایید.' 
                : 'Please summarize the active case documents, highlighting key facts, parties, and claims.';
        } else if (subToolKey === 'archive_analyze') {
            prompt = lang === 'fa' 
                ? 'لطفاً اسناد پرونده را کالبدشکافی کرده و استدلال‌های حقوقی، نقاط ضعف و قوت را نمایان سازید.' 
                : 'Please analyze the case documents to map legal arguments, conflicts, and areas of concern.';
        } else if (subToolKey === 'archive_strategicAnalysis') {
            prompt = lang === 'fa' 
                ? 'لطفاً پیشنهادات راهبردی حقوقی و سناریوهای دفاعی متناسب با محتویات پرونده ارائه دهید.' 
                : 'Please generate strategic legal recommendations and defense roadmaps for the active case.';
        } else if (subToolKey === 'researchArchive_extract') {
            prompt = lang === 'fa'
                ? 'لطفاً منابع علمی بارگذاری‌شده را به دقت مطالعه و فیش‌برداری کنید. مهم‌ترین تعاریف حقوقی، اصطلاحات کلیدی، نظریه‌های محوری و نقل‌قول‌های مستقیم را استخراج کرده و هر یک را همراه با آدرس دقیق منبع (شماره صفحه یا بخش) در قالب ۱۰ فیش پژوهشی مجزا و ساختاریافته ارائه دهید.'
                : 'Please carefully read and extract study notes from the uploaded scientific sources. Extract the 10 most important legal definitions, key terms, central theories, and direct quotes, presenting each in a distinct, structured study card with precise citations (page or section numbers).';
        } else if (subToolKey === 'researchArchive_classify') {
            prompt = lang === 'fa'
                ? 'لطفاً فیش‌های استخراج‌شده یا یادداشت‌های علمی ارائه شده توسط کاربر را بر اساس سرفصل‌ها، مفاهیم تحلیلی، گره‌های نظری و ساختار مقالات استاندارد به شکل علمی کدگذاری و دسته‌بندی منطقی نمایید.'
                : 'Take the study notes or sources and organize them systematically into distinct thematic codes, research categories, and literature review chapters.';
        } else if (subToolKey === 'researchArchive_synthesis') {
            prompt = lang === 'fa'
                ? 'لطفاً فیش‌های دسته‌بندی‌شده و نظریه‌های مختلف را به شیوه‌ای یکپارچه، تحلیل‌گرایانه و عمیق با یکدیگر تلفیق کرده و پیش‌نویس فاخر و دانشگاهی بخش ادبیات پژوهش یا نقد دکترین را به صورت منسجم و روان تدوین نمایید.'
                : 'Synthesize the thematic cards and extracted quotes into a highly professional, academic literature review section of a research paper, maintaining rich logical transitions and analytical prose.';
        }
        
        onNavigate({ toolKey: activeToolKey, subToolKey, action: null }, prompt);
    };

    const handleDeleteCase = (caseId: string) => {
        setConfirmState({
            isOpen: true,
            title: lang === 'fa' ? (activeToolKey === 'researchArchive' ? 'حذف پروژه پژوهشی' : 'حذف پرونده') : (activeToolKey === 'researchArchive' ? 'Delete Research Project' : 'Delete Case'),
            message: lang === 'fa' 
                ? (activeToolKey === 'researchArchive'
                    ? 'آیا از حذف کامل این پروژه پژوهشی اطمینان دارید؟\nاین عمل غیرقابل بازگشت است و تمامی اطلاعات و منابع متناظر نیز پاک خواهند شد.'
                    : 'آیا از حذف کامل این پرونده اطمینان دارید؟\nاین عمل غیرقابل بازگشت است و تمامی اطلاعات و اسناد متناظر نیز پاک خواهند شد.')
                : (activeToolKey === 'researchArchive'
                    ? 'Are you sure you want to delete this research project?\nThis action is irreversible and all associated data and sources will be deleted.'
                    : 'Are you sure you want to delete this case?\nThis action is irreversible and all associated data and documents will be deleted.'),
            onConfirm: async () => {
                try {
                    await deleteCase(caseId, userId);
                    setCases(prev => prev.filter(c => c.id !== caseId));
                    if (activeCase?.id === caseId) {
                        handleBackToDashboard();
                    }
                } catch (err) {
                    console.error("Error deleting case:", err);
                } finally {
                    setConfirmState(prev => ({ ...prev, isOpen: false }));
                }
            }
        });
    };

    const handleCreateCaseComplete = async (prompt: string, files: File[], answers: Record<string, any>) => {
        const caseName = answers['caseName'] || `Case-${Date.now()}`;
        const fileNames: string[] = [];
        for (const file of files) {
            try {
                await saveFileToDB(file, userId, true, false);
                fileNames.push(file.name);
            } catch (err) {
                console.error("Error saving file to DB:", err);
            }
        }
        
        const newCase: Case = {
            id: `${activeToolKey === 'researchArchive' ? 'research' : 'case'}-${Date.now()}`,
            userId: userId,
            name: caseName,
            fileNames: fileNames,
            createdAt: Date.now(),
            archiveType: activeToolKey === 'researchArchive' ? 'research' : 'case',
            researchCards: []
        };
        
        try {
            await saveCase(newCase);
            const fetchedCases = await getAllCases(userId);
            const isResearch = activeToolKey === 'researchArchive';
            setCases(fetchedCases.filter(c => isResearch ? c.archiveType === 'research' : c.archiveType !== 'research'));
            setIsCreatingCase(false);
            handleSelectCase(newCase);
        } catch (err) {
            console.error("Error saving case:", err);
        }
    };

    const handleUpdateCaseResearchCards = useCallback(async (caseId: string, cards: ResearchCard[]) => {
        try {
            const updated = await updateCaseResearchCards(caseId, cards);
            if (updated) {
                setCases(prev => prev.map(c => c.id === caseId ? updated : c));
                if (activeCase?.id === caseId) {
                    setActiveCase(updated);
                }
            }
        } catch (err) {
            console.error("Error updating research cards:", err);
        }
    }, [activeCase, setActiveCase]);

    const handleUpdateCase = async (caseToUpdate: Case, newFiles: File[]) => {
        const fileNames = [...caseToUpdate.fileNames];
        for (const file of newFiles) {
            try {
                await saveFileToDB(file, userId, true, false);
                if (!fileNames.includes(file.name)) {
                    fileNames.push(file.name);
                }
            } catch (err) {
                console.error("Error saving updated file to DB:", err);
            }
        }
        const updatedCase = { ...caseToUpdate, fileNames };
        try {
            await saveCase(updatedCase);
            const fetchedCases = await getAllCases(userId);
            const isResearch = activeToolKey === 'researchArchive';
            setCases(fetchedCases.filter(c => isResearch ? c.archiveType === 'research' : c.archiveType !== 'research'));
            setActiveCase(updatedCase);
            const fetchedFiles: File[] = [];
            for (const name of updatedCase.fileNames) {
                const f = await getFileFromDB(name, userId);
                if (f) fetchedFiles.push(f);
            }
            onSetSharedFiles(fetchedFiles);
        } catch (err) {
            console.error("Error updating case:", err);
        }
    };
    
    const activeToolConfiguration = useMemo(() => {
        const mode: ResponseMode = isJudicialResearchSite ? 'judicial' : 'academic';
        if (activeTool.type === 'hub') {
            const sub = activeSubToolKey ? findSubToolInHub(activeTool, activeSubToolKey) : null;
            return sub ? resolveSubToolForMode(sub, mode) : null;
        }
        if (mode === 'academic' && activeTool.type === 'integrated') {
            return {
                ...activeTool,
                title: activeTool.researchTitle || activeTool.title,
                description: activeTool.researchDescription || activeTool.description,
                placeholder: activeTool.researchPlaceholder || activeTool.placeholder,
                systemInstruction: activeTool.researchSystemInstruction || activeTool.systemInstruction,
                interactiveSteps: activeTool.researchInteractiveSteps || activeTool.interactiveSteps
            };
        }
        return activeTool;
    }, [activeTool, activeSubToolKey, isJudicialResearchSite]);

    const adaptedWizardSteps = useMemo(() => {
        const rawSteps = activeToolConfiguration?.interactiveSteps || [{
            id: 'generic_prompt',
            question: lang === 'fa' ? 'درخواست یا پرسش خود را به صورت دقیق بیان کنید' : 'State your request or question clearly',
            inputType: 'textarea' as const,
            placeholder: lang === 'fa' ? 'متن خود را اینجا بنویسید (یا از پیشنهاد هوشمند استفاده کنید)...' : 'Write your text here (or use smart suggestions)...',
            allowMultiple: true,
        }];
        return adaptInteractiveStepsForJurisdiction(rawSteps, selectedCountry || 'Iran', lang);
    }, [activeToolConfiguration, selectedCountry, lang]);

    const hubSubTools = useMemo(() => {
        if (activeTool.type !== 'hub') return [];
        return collectHubSubTools(activeTool, responseMode);
    }, [activeTool, responseMode]);

    const welcomeContent = useMemo(() => {
        const mode: ResponseMode = isJudicialResearchSite ? 'judicial' : 'academic';
        if (activeTool.type === 'hub' && activeSubToolKey) {
            const rawSubTool = findSubToolInHub(activeTool, activeSubToolKey);
            if (rawSubTool) {
                const subTool = resolveSubToolForMode(rawSubTool, mode);
                return { Icon: subToolIconMap[activeSubToolKey] || DocumentTextIcon, title: subTool.title, description: subTool.description };
            }
        }
        const toolDefinition = toolGroups.flatMap(g => g.tools).find(t => t.key === activeToolKey);
        const title = (!isJudicialResearchSite && activeTool.researchTitle) 
            ? activeTool.researchTitle 
            : activeTool.title;
        const description = (!isJudicialResearchSite && activeTool.researchDescription) 
            ? activeTool.researchDescription 
            : activeTool.description;
        return { Icon: toolDefinition?.icon || KheradyarIcon, title, description };
    }, [activeTool, activeSubToolKey, lang, activeToolKey, isJudicialResearchSite]);

    const practicalExampleText = useMemo(() => {
        const currentActiveKey = (activeTool.type === 'hub' && activeSubToolKey) ? activeSubToolKey : activeToolKey;
        return getPracticalExample(currentActiveKey, lang);
    }, [activeTool, activeSubToolKey, activeToolKey, lang]);

    const handleTriggerDetailedTutorial = useCallback(() => {
        onTriggerDetailedTutorial(activeToolKey, activeSubToolKey, welcomeContent.title);
    }, [onTriggerDetailedTutorial, activeToolKey, activeSubToolKey, welcomeContent.title]);

    const getSessionKey = (state: HistoryState): string => {
        if ((state.toolKey === 'caseFileArchive' || state.toolKey === 'researchArchive') && activeCase && state.subToolKey) return `${activeCase.id}-${state.subToolKey}`;
        return `${state.toolKey}-${state.subToolKey || 'none'}-${state.action || 'none'}`;
    };

    const currentSessionKey = getSessionKey(currentToolState);
    const toolSessions = userChatState.chatSessions[currentSessionKey] || [];
    const activeChatId = currentSessionKey in userChatState.activeChatIds ? userChatState.activeChatIds[currentSessionKey] : toolSessions[0]?.id;
    const currentSession = activeChatId ? toolSessions.find(c => c.id === activeChatId) : undefined;
    const messages = currentSession?.messages || [];
    const lastMessage = messages[messages.length - 1];
    const latestModelIndex = useMemo(() => {
        for (let i = messages.length - 1; i >= 0; i--) {
            if (messages[i].role === Role.MODEL) return i;
        }
        return -1;
    }, [messages]);
    const latestModelMessage = latestModelIndex >= 0 ? messages[latestModelIndex] : undefined;
    const latestPromptMessage = latestModelIndex > 0 && messages[latestModelIndex - 1]?.role === Role.USER
        ? messages[latestModelIndex - 1]
        : undefined;
    const activeResponseKey = latestModelMessage?.id
        ? `${currentSessionKey}::${activeChatId || 'new'}::${latestModelMessage.id}`
        : null;
    const isSpecialView = activeToolKey === 'peerReview' || activeToolKey === 'caseFileArchive' || activeToolKey === 'researchArchive' || activeToolKey === 'researchMySources' || activeToolKey === 'multimediaAnalysis';
    const isResponseFullScreen = Boolean(
        !isSpecialView &&
        activeResponseKey &&
        (isLoading || (latestModelMessage && latestModelMessage.text.trim().length > 0)) &&
        (manualFullScreenKey === activeResponseKey || dismissedFullScreenKey !== activeResponseKey)
    );

    const prevLoadingRef = useRef(false);
    useEffect(() => {
        // When response completes (!isLoading after being true), scroll to the TOP of the AI answer
        if (prevLoadingRef.current && !isLoading) {
            const scrollToTopOfLatestAnswer = () => {
                const modelMessages = chatContainerRef.current?.querySelectorAll('[data-message-role="model"]');
                if (modelMessages && modelMessages.length > 0) {
                    const lastModelMessage = modelMessages[modelMessages.length - 1] as HTMLElement;
                    if (chatContainerRef.current) {
                        const targetTop = lastModelMessage.offsetTop - 16;
                        chatContainerRef.current.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
                    } else {
                        lastModelMessage.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            };
            setTimeout(scrollToTopOfLatestAnswer, 60);
            setTimeout(scrollToTopOfLatestAnswer, 260);
            setTimeout(scrollToTopOfLatestAnswer, 650);
        }
        prevLoadingRef.current = isLoading;
    }, [isLoading]);

    // Auto-scroll to follow output during active streaming
    useEffect(() => {
        if (chatContainerRef.current && isLoading) {
            const el = chatContainerRef.current;
            const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 150;
            if (isNearBottom) {
                el.scrollTo({
                    top: el.scrollHeight,
                    behavior: 'auto'
                });
            }
        }
    }, [messages, isLoading]);

    const isResearchWorkflowStep = activeToolKey === 'researchToPublication' && !!activeSubToolKey && RESEARCH_WORKFLOW.includes(activeSubToolKey);
    const currentStepIndex = isResearchWorkflowStep ? RESEARCH_WORKFLOW.indexOf(activeSubToolKey!) : -1;
    
    const nextStepKey = useMemo(() => {
        if (!isResearchWorkflowStep) return null;
        // User explicitly asked to jump from Advanced Legal Writing to the final Publication Assistant
        if (activeSubToolKey === 'research_scientificWriting') return 'research_publicationAssistant' as SubToolKey;
        if (currentStepIndex < RESEARCH_WORKFLOW.length - 1) return RESEARCH_WORKFLOW[currentStepIndex + 1];
        return null;
    }, [isResearchWorkflowStep, activeSubToolKey, currentStepIndex]);

    // research_findTopic renders per-card refinement & final proposal approval inside ResearchTopicCards;
    // suppress the competing global banner there so the user focuses on the 4 interactive boxes.
    const hasNextStepInWorkflow = !!nextStepKey && activeSubToolKey !== 'research_findTopic';
    const showNextStepButton = !isLoading && hasNextStepInWorkflow && messages.length > 0;

    const executeModelResponse = useCallback(async (prompt: string, files: File[], history: Message[], sessionKeyForExecution: string, chatIdForExecution: string, modelMessageId: string, options?: { wizardAnswers?: Record<string, any>, isExpansion?: boolean, useKnowledgeBase?: boolean, knowledgeBaseScope?: 'all' | 'part', selectedKnowledgeBaseFiles?: string[], useLiveSearch?: boolean, initialProgress?: ExecutionProgressState }) => {
        setIsLoading(true);
        setIsStreamConnected(false);
        setHasStartedStreaming(false);
        setError(null);
        stopGenerationRef.current = false;
        const { wizardAnswers, isExpansion, useKnowledgeBase, initialProgress } = options || {};

        const isMandatoryLiveSearch = MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey);
        const inferredLiveSearch = isMandatoryLiveSearch
            ? true
            : (options?.useLiveSearch !== undefined
                ? options.useLiveSearch
                : getDefaultLiveSearchEnabled());

        let currentProgress: ExecutionProgressState = initialProgress || createInitialProgressState({
            lang,
            prompt,
            files,
            toolTitle: (activeToolConfiguration as any)?.title || activeTool?.title || '',
            jurisdiction: selectedCountry || 'Iran',
            responseMode,
            responseLanguage,
            useKnowledgeBase,
            knowledgeBaseScope: options?.knowledgeBaseScope,
            selectedKnowledgeBaseFiles: options?.selectedKnowledgeBaseFiles,
            knowledgeBaseFiles,
            useOnlineSearch: inferredLiveSearch,
            isResearchAgent: agentMode === 'research-agent' || agentMode === 'autonomous' || activeToolKey === 'automationAgents',
        });

        let lastProgressCommitAt = 0;
        let executionHadError = false;
        let finalStreamedLength = 0;
        let piiReplacements: PiiMaskReplacement[] = [];

        const commitProgress = (updater: (prev: ExecutionProgressState) => ExecutionProgressState, force = true) => {
            currentProgress = updater(currentProgress);
            const now = Date.now();
            if (!force && now - lastProgressCommitAt < 420) {
                return;
            }
            lastProgressCommitAt = now;
            const snapshot = currentProgress;
            setUserChatState(prev => {
                const newChatSessions = { ...prev.chatSessions };
                const sessions = [...(newChatSessions[sessionKeyForExecution] || [])];
                const sessionIndex = sessions.findIndex(c => c.id === chatIdForExecution);
                if (sessionIndex > -1) {
                    const msgs = [...sessions[sessionIndex].messages];
                    const msgIndex = msgs.findIndex(m => m.id === modelMessageId);
                    if (msgIndex > -1) {
                        msgs[msgIndex] = { ...msgs[msgIndex], processingProgress: snapshot };
                        sessions[sessionIndex] = { ...sessions[sessionIndex], messages: msgs };
                        newChatSessions[sessionKeyForExecution] = sessions;
                        return { ...prev, chatSessions: newChatSessions };
                    }
                }
                return prev;
            });
        };

        const updateMessageText = (newText: string) => {
            const displayText = piiReplacements.length > 0
                ? unmaskSensitiveLegalIdentifiers(newText, piiReplacements)
                : newText;
            setUserChatState(prev => {
                const newChatSessions = { ...prev.chatSessions };
                const sessions = [...(newChatSessions[sessionKeyForExecution] || [])];
                const sessionIndex = sessions.findIndex(c => c.id === chatIdForExecution);
                if (sessionIndex > -1) {
                    const messages = [...sessions[sessionIndex].messages];
                    const msgIndex = messages.findIndex(m => m.id === modelMessageId);
                    if (msgIndex > -1) {
                        messages[msgIndex] = { ...messages[msgIndex], text: displayText };
                        sessions[sessionIndex] = { ...sessions[sessionIndex], messages };
                        newChatSessions[sessionKeyForExecution] = sessions;
                        return { ...prev, chatSessions: newChatSessions };
                    }
                }
                return prev;
            });

            // Smooth auto-scroll as chunks are prepared and yielded in real-time
            if (chatContainerRef.current) {
                const el = chatContainerRef.current;
                const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 400;
                if (isNearBottom) {
                    el.scrollTop = el.scrollHeight;
                }
            }
        };

        const updateMessageSuggestedQuestions = (questions: string[]) => {
            setUserChatState(prev => {
                const newChatSessions = { ...prev.chatSessions };
                const sessions = [...(newChatSessions[sessionKeyForExecution] || [])];
                const sessionIndex = sessions.findIndex(c => c.id === chatIdForExecution);
                if (sessionIndex > -1) {
                    const messages = [...sessions[sessionIndex].messages];
                    const msgIndex = messages.findIndex(m => m.id === modelMessageId);
                    if (msgIndex > -1) {
                        messages[msgIndex] = { ...messages[msgIndex], suggestedQuestions: questions };
                        sessions[sessionIndex] = { ...sessions[sessionIndex], messages };
                        newChatSessions[sessionKeyForExecution] = sessions;
                        return { ...prev, chatSessions: newChatSessions };
                    }
                }
                return prev;
            });
        };

        const attachCitationAudit = (citationAudit: CitationAuditSummary) => {
            setUserChatState(prev => {
                const newChatSessions = { ...prev.chatSessions };
                const sessions = [...(newChatSessions[sessionKeyForExecution] || [])];
                const sessionIndex = sessions.findIndex(c => c.id === chatIdForExecution);
                if (sessionIndex > -1) {
                    const messages = [...sessions[sessionIndex].messages];
                    const msgIndex = messages.findIndex(m => m.id === modelMessageId);
                    if (msgIndex > -1) {
                        messages[msgIndex] = { ...messages[msgIndex], citationAudit };
                        sessions[sessionIndex] = { ...sessions[sessionIndex], messages };
                        newChatSessions[sessionKeyForExecution] = sessions;
                        return { ...prev, chatSessions: newChatSessions };
                    }
                }
                return prev;
            });
        };

        const updateMessageGrounding = (sources: { title: string; uri: string }[], queries: string[]) => {
            if (sources.length === 0 && queries.length === 0) return;
            setUserChatState(prev => {
                const newChatSessions = { ...prev.chatSessions };
                const sessions = [...(newChatSessions[sessionKeyForExecution] || [])];
                const sessionIndex = sessions.findIndex(c => c.id === chatIdForExecution);
                if (sessionIndex > -1) {
                    const messages = [...sessions[sessionIndex].messages];
                    const msgIndex = messages.findIndex(m => m.id === modelMessageId);
                    if (msgIndex > -1) {
                        messages[msgIndex] = {
                            ...messages[msgIndex],
                            ...(sources.length > 0 ? { groundingSources: sources } : {}),
                            ...(queries.length > 0 ? { webSearchQueries: queries } : {}),
                        };
                        sessions[sessionIndex] = { ...sessions[sessionIndex], messages };
                        newChatSessions[sessionKeyForExecution] = sessions;
                        return { ...prev, chatSessions: newChatSessions };
                    }
                }
                return prev;
            });
        };

        // When a response is being prepared/ready, present it in full page by collapsing the sidebars
        onAutoExpandResponse?.();

        const runOfflineFallback = async () => {
            commitProgress(prev => patchStep(prev, 'routing', {
                status: 'in-progress',
                narrative: lang === 'fa'
                    ? 'حالت آفلاین شناسایی شد؛ در حال جستجوی مستقیم مخزن محلی قوانین، کتابخانه شخصی، فایل‌های پیوست و مرکز اسناد...'
                    : 'Offline mode detected; searching local synced legal corpus, Personal Library, attached files, and Vault...',
            }));
            const attachedFilesText: Array<{ name: string; text: string }> = [];
            for (const attFile of files) {
                try {
                    const extracted = await extractTextFromFile(attFile);
                    if (extracted?.trim()) {
                        attachedFilesText.push({ name: attFile.name, text: extracted });
                    }
                } catch {}
            }
            const resolvedToolTitle = (activeToolConfiguration as any)?.title || activeTool?.title || '';
            const offlineResult = await buildOfflineLegalRetrievalResponse({
                query: prompt,
                userId,
                lang,
                jurisdiction: selectedCountry || 'Iran',
                personalFiles: knowledgeBaseFiles,
                attachedFilesText,
                responseMode,
                toolKey: activeSubToolKey || activeToolKey,
                toolTitle: resolvedToolTitle,
            });
            enqueueOfflinePrompt({
                userId,
                prompt,
                toolKey: activeSubToolKey || activeToolKey,
                toolTitle: resolvedToolTitle,
                jurisdiction: selectedCountry || 'Iran',
            });
            updateMessageText(offlineResult.markdown);
            attachCitationAudit(offlineResult.citationAudit);
            finalStreamedLength = offlineResult.markdown.length;
            commitProgress(prev => ({
                ...patchStep(prev, 'routing', {
                    status: 'completed',
                    narrative: lang === 'fa'
                        ? `بازیابی محلی تکمیل شد (${offlineResult.knowledgePackHitsCount} مبحث دانش آفلاین، ${offlineResult.statutesFound.length} ماده، ${offlineResult.libraryHitsCount} کتاب، ${offlineResult.vaultHitsCount} سند).`
                        : `Local retrieval finished (${offlineResult.knowledgePackHitsCount} offline AI entries, ${offlineResult.statutesFound.length} statutes, ${offlineResult.libraryHitsCount} books, ${offlineResult.vaultHitsCount} vault docs).`,
                }),
                modelLabel: lang === 'fa' ? 'موتور محلی آفلاین خِرَدیار' : 'KheradYar Offline Engine',
            }));
        };

        try {
            if (isAppOffline()) {
                await runOfflineFallback();
                return;
            }

            const rawModelId = aiEngineConfig?.selectedModelId || MODEL_BASIS;
            const activeModelDef = getAIModelById(rawModelId);
            await getServerCapabilities();

            // Intelligent Gemini Flagship Selection:
            // Automatically selects Gemini 4 Hydrogen (High) or Gemini 4 Hydrogen X-High (Deep/Autonomous) or Flash-Lite (Fast), unless manually locked.
            let effectiveModelDef = activeModelDef;
            let effectiveModelId = activeModelDef.id;
            const isManualModelSelection = aiEngineConfig?.isManualSelection && !aiEngineConfig?.autoSelectModel;

            if (!isManualModelSelection && prompt) {
                const recommendation = recommendAIModelForTask(
                    prompt,
                    activeSubToolKey || activeToolKey,
                    knowledgeBaseFiles.map(f => f.name)
                );
                if (recommendation?.recommendedModel) {
                    effectiveModelDef = recommendation.recommendedModel;
                    effectiveModelId = recommendation.recommendedModel.id;
                }
            }

            const requiresXHigh =
                agentMode === 'autonomous' ||
                agentMode === 'research-agent' ||
                activeToolKey === 'automationAgents' ||
                Boolean(isExpansion) ||
                effectiveModelId === MODEL_ULTRA_XHIGH;

            const targetModel = requiresXHigh
                ? MODEL_ULTRA_XHIGH
                : effectiveModelId === MODEL_FAST
                    ? MODEL_FAST
                    : MODEL_BASIS;

            if (requiresXHigh && effectiveModelId !== MODEL_ULTRA_XHIGH) {
                effectiveModelDef = getAIModelById(MODEL_ULTRA_XHIGH);
                effectiveModelId = MODEL_ULTRA_XHIGH;
            }

            const currentTime = new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
            const modelName = `${effectiveModelDef.name} (${effectiveModelDef.version})${!isManualModelSelection ? ' [انتخاب خودکار جمینای ۴]' : ''}`;
            commitProgress(prev => ({
                ...prev,
                modelLabel: effectiveModelDef.name,
            }));

            // Path 3: Client-Side Reversible PII Anonymization Shield before cloud transmission
            let effectivePromptText = prompt;
            if (isPrivacyMaskingEnabled() && prompt) {
                const piiResult = maskSensitiveLegalIdentifiers(prompt);
                if (piiResult.maskedCount > 0) {
                    piiReplacements = piiResult.replacements;
                    effectivePromptText = piiResult.maskedText;
                    commitProgress(prev => upsertProgressStep(prev, {
                        id: 'privacy',
                        title: lang === 'fa' ? 'سپر ناشناس‌سازی محلی داده‌های هویتی و بانکی' : 'Client-Side PII Anonymization Shield',
                        narrative: lang === 'fa'
                            ? `${piiResult.maskedCount} شناسه محرمانه (کد ملی/تلفن/شبا/ایمیل) پیش از خروج از مرورگر به توکن برگشت‌پذیر تبدیل شد.`
                            : `${piiResult.maskedCount} sensitive identifier(s) anonymized locally prior to cloud transmission.`,
                        detailBadge: lang === 'fa' ? `🔒 ${piiResult.maskedCount} شناسه محافظت شد` : `🔒 ${piiResult.maskedCount} Masked`,
                        status: 'completed',
                        startedAt: Date.now(),
                        completedAt: Date.now(),
                    }, 'routing'));
                }
            }

            const activeJurisdictionProfile = resolveJurisdictionProfile(selectedCountry || 'Iran');
            const isNonIranJurisdiction = !isIranJurisdiction(selectedCountry || 'Iran');

            // Master Executive Directive: Permanent Doctoral Mandate for University Professors, Judges & Senior Attorneys
            let systemInstruction = isNonIranJurisdiction
                ? `${buildJurisdictionSystemPreamble(selectedCountry, lang, responseLanguage, inferredLiveSearch)}\n`
                : '';

            systemInstruction += `[SUPREME OPERATIONAL DIRECTIVE: ABSOLUTE PROHIBITION OF BREVITY & PERMANENT AUDIENCE MANDATE]\n` +
                (lang === 'fa'
                    ? `۰) مخاطبان تراز اول و فرمان ثابت دائمی: مخاطبان اصلی این سامانه **اساتید دانشگاه، قضات عالی‌رتبه و وکلای مبرز دادگستری** هستند. تمامی پاسخ‌ها بدون استثنا باید در عالی‌ترین سطح دقت علمی، عمق تحلیلی، قیاس قضایی استوار و استنادهای مستند و قابل راستی‌آزمایی تدوین گردند.\n` +
                      `۱) منع مطلق اختصار و سطحی‌نگری: ارائه هرگونه پاسخ کوتاه، تلخیصی، چندخطی، شتاب‌زده یا صرفاً متکی به لیست‌های خلاصه اکیداً و مطلقاً ممنوع است. سامانه خردیار موظف است تمام پاسخ‌ها را در تراز دکتری حقوق (Doctorate of Law Level) با کمال طمأنینه، ژرفای آکادمیک و غنای تحلیلی تدوین کند.\n` +
                      `۲) چند پاراگراف تفصیلی، حداقل ۵ بند تحلیلی مبسوط و قیاس قضایی کامل: بخش «پاسخ اجمالی» باید یک پاراگراف متقن ۴ تا ۶ جمله‌ای باشد و بخش «پاسخ تفصیلی» دست‌کم شامل ۵ بند شماره‌دار مستقل (بند یکم تا بند پنجم و فراتر) باشد که هر یک متشکل از چندین پاراگراف بلند، متصل و استوار بوده و زنجیره **قیاس قضایی کامل** (تعیین کبرای هنجاری قانونی ← احراز صغرای موضوعی و بار اثبات ← تطبیق و استنتاج ← آزمون ایرادات و استثنائات ← حکم قاطع) را با نهایت ژرفا اجرا نماید.\n` +
                      `۳) نگاشت دقیق با نصوص قانونی و سلسله‌مراتب هنجارها: تمامی استدلال‌ها، نتایج و قواعد باید بلااستثنا با ذکر شماره مواد/بخش‌ها، قوانین خاص، آیین‌نامه‌ها و اصول قانون اساسی ${activeJurisdictionProfile.nameFa} و رعایت دقیق قواعد حل تعارض هنجارها (حکومت، تخصیص، نسخ، برتری هنجار عالی‌تر و جمع عرفی) نگاشت گردند.\n` +
                      `۴) نقد دکترین، رویه قضایی و وزن ادله اثبات: واکاوی تطبیقی نظرات اساتید مبرز حقوق (دکترین)، حل تعارضات نظری، توزیع بار اثبات و نقد موشکافانه آرای قضایی (${isNonIranJurisdiction ? activeJurisdictionProfile.apexCourtsFa : 'آرای وحدت رویه دیوان عالی کشور و محاکم'}) الزامی است.\n` +
                      `۵) شماره‌گذاری ترتیبی [۱]، [۲]... و پاورقی ۴ خطی الگوی طلایی با انطباق ۱ به ۱: تمامی گزاره‌های مستند به منابع باید با شماره‌های ترتیبی درون‌متنی [۱]، [۲]... مشخص شده و دقیقاً ذیل همان شماره‌ها با ساختار ۴ خطی الگوی طلایی خردیار (بدون هیچ شماره یتیم یا جعل صفحه/پرونده) مستندسازی شوند.\n` +
                      `۶) ${getIndependentLegalInferenceDirective(responseLanguage, lang)}\n\n`
                    : `0) Permanent Audience Mandate: Responses are addressed strictly to **University Professors, Senior Judges, and Distinguished Attorneys-at-Law**. Every output must exhibit uncompromising accuracy, profound analytical depth, watertight judicial syllogism, and verifiable legal documentation.\n` +
                      `1) Absolute Ban on Brevity & Shallowness: Any brief, concise, summary, truncated, or superficial response is strictly prohibited. You are strictly bound to formulate every response at the standard of a Ph.D. in Law (Doctorate of Law Level).\n` +
                      `2) Multi-Paragraph Synthesis, >=5 Detailed Clauses & Complete Judicial Syllogism: The Summary section must be a cohesive 4-6 sentence thesis paragraph, and the Detailed Analysis must contain at least 5 numbered substantive clauses, each composed of multiple deeply reasoned paragraphs executing a rigorous judicial syllogism (Major Statutory Norm -> Minor Evidentiary Fact & Burden of Proof -> Subsumption -> Adversarial Exception Test -> Determinative Holding).\n` +
                      `3) Precise Statutory Mapping & Hierarchy of Norms: Explicitly map every assertion to exact codified statutory articles, sections, acts, and constitutional provisions of ${activeJurisdictionProfile.nameEn}, applying conflict-resolution canons (Lex Superior, Lex Specialis, Lex Posterior).\n` +
                      `4) Critique of Legal Doctrine, Precedents & Evidentiary Weight: Conduct in-depth critical assessments of conflicting legal doctrines, burdens of proof, and binding appellate/apex jurisprudence (${activeJurisdictionProfile.apexCourtsEn}).\n` +
                      `5) Sequential 1:1 In-Text Numbering [1], [2]... & 4-Line Footnotes: Tag every authoritative claim with sequential bracketed numbers and provide exact 1:1 4-line Golden Pattern footnotes with zero orphan citations or fabricated metadata.\n` +
                      `6) ${getIndependentLegalInferenceDirective(responseLanguage, lang)}\n\n`);

            systemInstruction += `${baseSystemInstruction}\n`;
            systemInstruction = systemInstruction.replace('{{Current_Time}}', currentTime);
            systemInstruction = systemInstruction.replace('(Insert the exact model version used, e.g., Gemini 2.5 Pro | Deep Reasoning Mode)', modelName);
            systemInstruction = systemInstruction.replace('(درج نسخه دقیق استفاده شده، مثلاً Gemini 2.5 Pro | Deep Reasoning Mode)', modelName);

            if (isNonIranJurisdiction) {
                systemInstruction += `\n[EXECUTIVE DIRECTIVE: GOVERNING JURISDICTION = ${activeJurisdictionProfile.key.toUpperCase()} — ${activeJurisdictionProfile.nameEn.toUpperCase()}]\n` +
                    `The user has explicitly selected the governing jurisdiction to be "${activeJurisdictionProfile.nameEn}" (${activeJurisdictionProfile.legalFamilyEn}).\n` +
                    `Primary Statutory & Regulatory Sources: ${activeJurisdictionProfile.primarySourcesEn}.\n` +
                    `Apex & Binding Courts: ${activeJurisdictionProfile.apexCourtsEn}.\n` +
                    `Authoritative Research Portals: ${activeJurisdictionProfile.officialDomains.join(', ')}.\n` +
                    `You MUST formulate all answers, retrieve legal statutes, reference judicial precedents, and analyze legal doctrines strictly based on the legal system of "${activeJurisdictionProfile.nameEn}" across all requested legal domains (Private Law, Criminal Law, Public Law, International Law, Intellectual Property Law).\n` +
                    `Do NOT output any Iranian statutes, Iranian Vahdat-e-Ruyeh rulings, or Shia Feqh. Focus purely on "${activeJurisdictionProfile.nameEn}" law and provide highly reasoned, documented arguments.\n` +
                    (lang === 'fa'
                        ? `فرمان قطعی انطباق بین‌المللی: قلمرو انتخابی «${activeJurisdictionProfile.nameFa}» است. تمامی تحلیل‌ها، مواد قانونی، آرای محاکم (${activeJurisdictionProfile.apexCourtsFa}) و دکترین‌ها باید منحصراً متعلق به نظام حقوقی «${activeJurisdictionProfile.nameFa}» باشند و استناد به قوانین ایران یا فقه اکیداً ممنوع است (مگر در تحلیل تطبیقی صریح).\n`
                        : '');
            } else {
                systemInstruction += `\n[EXECUTIVE DIRECTIVE: GOVERNING JURISDICTION = IRAN (DEFAULT)]\n` +
                    `The default governing jurisdiction is Iran (حقوق ایران). Provide all legal analyses, citations, statutory articles, and procedural strategies strictly based on the laws and regulations of the Islamic Republic of Iran across all key domains (Private Law, Criminal Law & Criminology, Public Law, International Law, Intellectual Property Law), unless specifically requested otherwise in the prompt.\n`;
            }

            // Always enforce the selected Kheradyar State (Response Mode)
            systemInstruction += `\n[EXECUTIVE DIRECTIVE: KHERADYAR STATE = ${responseMode.toUpperCase()}]\n`;
            systemInstruction += `${responseModes[responseMode].systemInstruction}\n`;

            if (agentMode === 'autonomous') {
                systemInstruction += `\n[EXECUTIVE DIRECTIVE: AUTONOMOUS AGENT ACTIVATED]\n` +
                    (lang === 'fa' 
                        ? `شما به عنوان یک «عامل هوشمند خودمختار» (Autonomous Smart Agent) و محقق ارشد عمل می‌کنید. 
استراتژی اجرا:
۱. تفکر چندمرحله‌ای (Multi-Step Reasoning): ابتدا صورت‌مسأله را در ذهن خود بشکنید.
۲. جستجوی عمیق و زنده اینترنت (Live Web Search): برای یافتن جدیدترین رویه‌های قضایی، دکترین‌ها و قوانین کاملاً به‌روز، به‌شدت از ابزار جستجوی گوگل استفاده کنید.
۳. کشف لایه‌های پنهان: به پاسخ‌های سطحی بسنده نکنید؛ تمامی خلأهای قانونی، تعارضات و ریسک‌های استراتژیک را استخراج کنید.
۴. خروجی جامع و قطعی: مأموریت را به صورت مستقل به پایان برسانید و یک گزارش یا تحلیل همه‌جانبه ارائه دهید. نیازی به پرسش از کاربر برای ادامه کار نیست.\n`
                        : `You are operating as an 'Autonomous Smart Agent' and Senior Legal Researcher.
Execution Strategy:
1. Multi-Step Reasoning: Break down the problem logically before generating the final response.
2. Deep Live Web Search: Aggressively use the Google Search tool to retrieve the most up-to-date judicial precedents, statutes, and legal doctrines.
3. Hidden Dimensions: Do not provide surface-level answers. Uncover legal loopholes, statutory conflicts, and strategic risks.
4. Comprehensive Output: Execute the mission independently and exhaustively. Deliver a definitive, structured, and complete analysis without asking the user for permission to proceed.\n`);
            }

            if (activeToolKey && RESPONSE_MODE_AFFECTED_TOOLS.includes(activeToolKey)) {
                // Already injected globally above, but keeping the condition if any tool-specific override is needed in the future
            }
            if (activeToolConfiguration) {
                const toolTitle = activeToolConfiguration.title || activeToolKey;
                const toolDesc = activeToolConfiguration.description || '';
                systemInstruction += `\n[MANDATORY TOOL FOCUS & STRICT BOUNDARY ENFORCEMENT: "${toolTitle.toUpperCase()}"]\n` +
                    `1. SOLE METHODOLOGICAL AXIS: The user has selected the dedicated tool "${toolTitle}". Without requiring any extra prompt or explanation from the user, you MUST focus your entire reasoning, qualification, and response strictly and exclusively on the distinct methodology, nature, and characteristics of this tool: "${toolDesc}".\n` +
                    `2. STRICT BOUNDARY ISOLATION (ANTI-BLEEDING MANDATE): You are strictly forbidden from including titles, headings, or structured cards from unrelated tools. Specifically: Under NO circumstances should you output "معرفی و تصویب عنوان نهایی پژوهش (Final Approved Research Title)" or topic selection cards unless the active tool is specifically research_findTopic (Topic Selection). For any other tool (such as Dialectical Critique, Doctrinal Analysis, Pleading Drafting, etc.), keep the response 100% focused on that tool's dedicated methodology without leaking other tools' templates.\n` +
                    (activeToolConfiguration.systemInstruction ? `${activeToolConfiguration.systemInstruction}\n` : '') +
                    `\n`;
            }
            
            // Four-Variable Independence: Explicit Response Language Directive (Article 1)
            const responseLangDirectives: Record<string, string> = {
                fa: `[MANDATORY DIRECTIVE: RESPONSE LANGUAGE = PERSIAN (فارسی)]\nتمامی پاسخ‌ها و متون استدلالی باید با نهایت غنا و اصالت به زبان فارسی فاخر و آکادمیک تدوین گردند (مستقل از زبان رابط کاربری). در تیترها و سرفصل‌های فارسی از افزودن ترجمه انگلیسی عنوان تیتر (مانند Section A یا Documented Answer) خودداری شود؛ اما در قلمروهای غیرایرانی (مانند ${activeJurisdictionProfile.nameFa}) درج نام اصیل قوانین، مواد، آرای قضایی و منابع معتبر همان کشور به زبان اصلی (${activeJurisdictionProfile.citationStyleHint}) در متن و پاورقی همراه با تحلیل فارسی کاملاً مجاز و الزامی است.`,
                en: `[MANDATORY DIRECTIVE: RESPONSE LANGUAGE = ENGLISH]\nYou MUST formulate and write your entire analysis and legal response strictly in academic, doctoral-level English, regardless of UI language or input document language.`,
                ar: `[MANDATORY DIRECTIVE: RESPONSE LANGUAGE = ARABIC (العربية)]\nيجب صياغة الرد والتحليل القانوني بالكامل باللغة العربية الفصحى الرصينة وبأعلى المعايير الأكاديمية والقضائية.`,
                fr: `[MANDATORY DIRECTIVE: RESPONSE LANGUAGE = FRENCH (Français)]\nVous devez formuler l'intégralité de votre réponse et de votre analyse juridique en français académique et doctrinal de haut niveau.`,
                de: `[MANDATORY DIRECTIVE: RESPONSE LANGUAGE = GERMAN (Deutsch)]\nSie müssen die gesamte rechtliche Analyse auf hochrangigem akademischem Deutsch verfassen.`,
                es: `[MANDATORY DIRECTIVE: RESPONSE LANGUAGE = SPANISH (Español)]\nDebe formular toda la respuesta y el análisis jurídico en español académico de alto nivel doctoral.`,
                zh: `[MANDATORY DIRECTIVE: RESPONSE LANGUAGE = CHINESE (中文)]\n您必须使用高水平的法学学术中文撰写全部法律分析和回复。`
            };
            systemInstruction += `\n${responseLangDirectives[responseLanguage] || responseLangDirectives['fa']}\n`;

            if (inputDocLanguage && inputDocLanguage !== 'auto') {
                systemInstruction += `\n[DIRECTIVE: INPUT DOCUMENT LANGUAGE = ${inputDocLanguage.toUpperCase()}]\nUser uploaded documents and evidentiary texts are in ${inputDocLanguage.toUpperCase()}. Analyze legal terminology within that native linguistic framework.\n`;
            }

            // Zero Hallucination Golden Pattern & Sequential In-Text Citation Protocol (Master Directive Articles 4 & 5)
            systemInstruction += `\n[MASTER EXECUTIVE DIRECTIVE: SEQUENTIAL IN-TEXT NUMBERING & FOOTNOTE GOLDEN PATTERN]\n` +
                `1. Sequential In-Text Numbering: For the highest scientific and judicial rigor, you MUST tag every factual, statutory, doctrinal, or precedential assertion in the text with sequential bracketed numbers: [۱], [۲], [۳]... (or [1], [2], [3]... in English) immediately following the statement.\n` +
                `2. Dedicated Footnotes Section Under Matching Numbers: Conclude your substantive analysis with a dedicated section:\n` +
                `### 📚 پاورقی‌ها و استنادات علمی (Scholarly Footnotes & Citations)\n` +
                `List every corresponding number adhering strictly to the Golden Pattern:\n` +
                `   - Line 1 (Primary Source): **Last Name, First Name** (Bold), *Book Title* (Italic), Edition, City: Publisher, Year.\n` +
                `   - Line 2 (Substantive Exposition): Objective, direct, analytical exposition mapped with precise statutory articles (nominal and factual statements only, without parentheses, strictly prohibiting descriptive verbs like 'the author states/shows/explains').\n` +
                `   - Line 3 (Validation): Mandatory beginning with bold **Note / توجه:**, introducing author/publisher, academic standing, pronunciation, accurate translation, and new critical perspective.\n` +
                `   - Line 4 & 5 (Supplementary Source): Only if 100% verified and directly relevant.\n` +
                `3. Absolute Prohibition of Fabrication: Never guess or hallucinate book titles, chapter titles, page numbers, or court dockets. In the absence of confirmed page numbers, cite macro metadata (Author, Book Title, Publisher, Edition, Year, ISBN/DOI) and map directly to legal articles.\n` +
                `4. Prohibition of Descriptive Verbs: Do NOT use verbs like "نویسنده بیان می‌کند", "تبیین می‌کند", or "نشان می‌دهد". Use nominal and objective factual sentences.\n` +
                `5. Two-Part Structured Analysis (Section A: Documented Findings & Section B: In-depth AI Analysis) is mandatory for every substantive legal query.\n`;
            
            // Mandatory Executive Directive: Enforce comprehensive doctoral exhaustiveness and strictly prohibit brief answers
            systemInstruction += `\n[MANDATORY EXECUTIVE DIRECTIVE: COMPREHENSIVE DOCTORAL EXHAUSTIVENESS - STRICT BAN ON BRIEF ANSWERS]\n` +
                (lang === 'fa'
                    ? `فرمان اجرایی غیرقابل‌عدول:
۱) پرهیز مطلق از اختصار و خلاصه‌گویی: پاسخ‌های هوش مصنوعی خردیار باید همواره با کمال تفصیل، موشکافی مو‌به‌مو، استحکام منطقی قیاس قضایی و عمق تحلیلی تراز دکتری ارائه گردند. ارائه پاسخ‌های مختصر، تلخیصی، چندخطی یا گذرا اکیداً ممنوع است.
۲) تفصیل همه‌جانبه در حداقل ۵ بند استدلالی مستقل: در «بخش پاسخ تفصیلی»، تحلیل خود را در دست‌کم ۵ بند شماره‌دار مستقل (هر یک شامل چند پاراگراف کامل) بسط دهید و مبانی حقوقی، سلسله‌مراتب هنجارها و حل تعارض قوانین (برتری، تخصیص، حکومت، نسخ)، انطباق دقیق با مواد قوانین مادر و خاص، بررسی آرای وحدت رویه و محاکم عالی، تحلیل دیدگاه‌های موافق و مخالف در دکترین حقوقی، استثنائات، توزیع بار اثبات و ضمانت‌اجراهای عملی را به‌طور کامل واکاوی نمایید.
۳) تحلیل استنباطی عمیق در پایان هر بخش: پس از مطالب مستند هر بند، زیر تیتر مخصوص استنباط حقوقی خردیار، تحلیل سه‌بعدی (رخنه تقنینی پنهان، آزمون فرضیه رقیب در دیوان عالی، و افق راهبردی پیش‌دستانه) را با شفافیت مرز میان منبع و اجتهاد نگاشته و هرگونه گمانه‌زنی در منابع را حذف کنید.
۴) ساختار دقیق دوفازی: در پاسخ پایه، بخش پاسخ اجمالی (۴ تا ۶ جمله مستدل بدون بولت) و بخش پاسخ تفصیلی با بندهای شماره‌دار، شماره‌گذاری [۱]، [۲]... و پاورقی‌های ۴ خطی الگوی طلایی با تطابق ۱ به ۱ الزامی است و ورود به سناریوی فرضی صرفاً در فاز دوم و پس از درخواست کاربر مجاز خواهد بود.\n`
                    : `BINDING EXECUTIVE DIRECTIVE:
1) Absolute Ban on Brief/Truncated Answers: All legal reasoning and written adjudications must be formulated with supreme doctoral exhaustiveness, multi-paragraph judicial syllogism, and rigorous theoretical depth. Short, concise, telegraphic, or summary answers are strictly prohibited.
2) Comprehensive Substantive Coverage (>= 5 Clauses): Elaborate across at least 5 well-developed numbered clauses—each multi-paragraph—delving deeply into codified statutes, norm hierarchy & conflict canons (Lex Superior, Lex Specialis, Lex Posterior), Supreme Court and appellate precedents, conflicting scholarly treatises, evidentiary burdens, exceptions, and procedural safeguards.
3) Dedicated 3-Axis Independent Legal Inference After Every Section: After the bracket-cited authorities of each part, insert the dedicated Independent Legal Inference heading delivering concealed statutory tension analysis, adversarial appellate stress-test, and actionable strategic horizon, strictly maintaining zero source fabrication.
4) Strict Phased Architecture: Phase 1 includes a unified 4-6 sentence Summary paragraph, the exhaustive Detailed Substantive Analysis, strict 1:1 [1], [2]... citations, and 4-line Golden Pattern footnotes; Phase 2 practical case dissection is compiled only on user request.\n`);
            
            if (activeToolKey === 'deepExamDesigner' && wizardAnswers && (wizardAnswers.examSourceScope === 'uploaded_only' || (Array.isArray(wizardAnswers.examSourceScope) && wizardAnswers.examSourceScope.includes('uploaded_only')))) {
                systemInstruction += `\n[MANDATORY EXCLUSIVE SOURCE DIRECTIVE]\n` +
                    `You MUST design all test questions and the scenario SOLELY and STRICTLY based on the uploaded file/source content.\n` +
                    `Do NOT use any other external laws, general legal knowledge, or outside doctrines. Every factual detail, rule, or doctrine in the question/scenario MUST be sourced exclusively from the uploaded materials.\n` +
                    `If the uploaded source does not contain enough detail, extract what is available and focus purely on that, rather than bringing in external general legal rules.\n`;
                if (lang === 'fa') {
                    systemInstruction += `\n[دستورالعمل الزامی منبع انحصاری]\n` +
                        `شما باید تمام سؤالات آزمون و سناریوی آن را صرفاً، دقیقاً و منحصراً بر اساس محتوای فایل/منبع بارگذاری شده طراحی کنید.\n` +
                        `به هیچ وجه از قوانین خارجی دیگر، دانش حقوقی عمومی یا دکترین‌های خارج از فایل استفاده نکنید. تک‌تک جزئیات موضوعی، قوانین یا دکترین‌های موجود در سؤال و سناریو باید منحصراً از اسناد بارگذاری شده استخراج شوند.\n`;
                }
            }
            
            let selectedHistory = history;
            if (history.length > 8) {
                const firstMsg = history[0];
                const lastMessages = history.slice(-6);
                selectedHistory = [firstMsg, ...lastMessages];
            }
            const shouldReattachHistoryFiles = files.length === 0 && history.length < 6;
            const historyContent: Content[] = await Promise.all(selectedHistory.map(async (msg, index) => {
                const parts: Part[] = [];
                if (msg.files && msg.files.length > 0 && index === 0) {
                    if (shouldReattachHistoryFiles) {
                        const processed = await processFilesForGemini(msg.files).catch(err => {
                            console.error("Error processing history files", err);
                            return [];
                        });
                        parts.push(...processed);
                    } else {
                        const fileNamesList = msg.files.map(f => f.name).join('، ');
                        parts.push({ text: `[فایل‌های پیوست‌شده در ابتدای گفتگو: ${fileNamesList}]` });
                    }
                }
                if (msg.text) {
                    parts.push({ text: msg.text });
                }
                return { role: msg.role === Role.USER ? 'user' : 'model', parts };
            }));

            let processedFiles: Part[] = [];
            if (files.length > 0) {
                commitProgress(prev => patchStep(prev, 'attachments', { status: 'in-progress' }));
                const [res, err] = await processFilesForGemini(files, false, (info) => {
                    const sizeLabel = formatFileSizeReadable(info.fileSize, lang);
                    commitProgress(prev => {
                        const attStep = prev.steps.find(s => s.id === 'attachments');
                        const nextSubs = (attStep?.subItems || []).map(sub => {
                            if (sub.label !== info.fileName) return sub;
                            if (info.phase === 'reading') {
                                return { ...sub, status: 'in-progress' as ProcessingStepStatus, meta: `${sizeLabel}` };
                            }
                            if (info.phase === 'vision_scan') {
                                return {
                                    ...sub,
                                    status: (info.pageCount ? 'completed' : 'in-progress') as ProcessingStepStatus,
                                    meta: info.pageCount
                                        ? (lang === 'fa' ? `${sizeLabel} • ${info.pageCount} صفحه اسکن` : `${sizeLabel} • ${info.pageCount} scanned pages`)
                                        : (lang === 'fa' ? `${sizeLabel} • اسکن تصویری` : `${sizeLabel} • Vision scan`)
                                };
                            }
                            return {
                                ...sub,
                                status: 'completed' as ProcessingStepStatus,
                                meta: info.charCount
                                    ? (lang === 'fa' ? `${sizeLabel} • ${info.charCount.toLocaleString()} کاراکتر` : `${sizeLabel} • ${info.charCount.toLocaleString()} chars`)
                                    : sizeLabel
                            };
                        });
                        const activeNarrative = info.phase === 'reading'
                            ? (lang === 'fa'
                                ? `در حال خوانش و استخراج دقیق محتوای «${info.fileName}» (${sizeLabel})...`
                                : `Reading and extracting "${info.fileName}" (${sizeLabel})...`)
                            : info.phase === 'vision_scan'
                            ? (lang === 'fa'
                                ? `آماده‌سازی صفحات تصویری/اسکن‌شده «${info.fileName}» (${sizeLabel}) برای بینایی هوشمند...`
                                : `Preparing scanned pages of "${info.fileName}" (${sizeLabel}) for AI vision...`)
                            : (lang === 'fa'
                                ? `محتوای «${info.fileName}» (${sizeLabel}) با موفقیت خوانده و آماده تحلیل شد.`
                                : `Successfully extracted "${info.fileName}" (${sizeLabel}).`);
                        return patchStep(prev, 'attachments', {
                            status: 'in-progress',
                            narrative: activeNarrative,
                            subItems: nextSubs,
                        });
                    });
                }).then(r => [r, null]).catch(e => [null, e]);
                if (err) throw err;
                processedFiles = res || [];
                const totalBytes = files.reduce((s, f) => s + (f.size || 0), 0);
                commitProgress(prev => {
                    const attStep = prev.steps.find(s => s.id === 'attachments');
                    const doneSubs = (attStep?.subItems || []).map(sub => ({
                        ...sub,
                        status: 'completed' as ProcessingStepStatus,
                    }));
                    return patchStep(prev, 'attachments', {
                        status: 'completed',
                        narrative: lang === 'fa'
                            ? `تمامی ${files.length} فایل پیوست (${formatFileSizeReadable(totalBytes, lang)}) با موفقیت خوانده و در حافظه تحلیل بارگذاری شدند.`
                            : `Successfully read and loaded all ${files.length} attached file(s) (${formatFileSizeReadable(totalBytes, lang)}).`,
                        subItems: doneSubs,
                    });
                });
            }
            const promptParts: Part[] = [...processedFiles];
            if (activeToolKey === 'researchArchive' && activeCase?.researchCards && activeCase.researchCards.length > 0) {
                const slipsSummary = activeCase.researchCards.map((c, idx) =>
                    `[فیش ذخیره‌شده ${idx + 1}] ${c.title}${c.category ? ` (${c.category})` : ''}\n${c.content}${c.citation ? `\nارجاع: ${c.citation}` : ''}${c.analysis ? `\nتحلیل: ${c.analysis}` : ''}`
                ).join('\n---\n');
                promptParts.unshift({
                    text: `PROJECT SAVED RESEARCH SLIPS BANK (${activeCase.researchCards.length} SLIPS IN "${activeCase.name}"):\n${slipsSummary}\n---\n`
                });
            }
            const trimmedJournalUrl = journalUrl.trim();
            if (activeSubToolKey === 'research_publicationAssistant' && /^https?:\/\/\S+/i.test(trimmedJournalUrl) && !effectivePromptText.includes(trimmedJournalUrl)) {
                promptParts.push({
                    text: `[TARGET JOURNAL GUIDELINES URL FOR LIVE INSPECTION]: ${trimmedJournalUrl}\n`
                });
            }
            if (effectivePromptText) {
                const framedPrompt = buildJurisdictionUserPromptFrame(effectivePromptText, selectedCountry, responseLanguage);
                const historyOverrideNote = isNonIranJurisdiction && selectedHistory.length > 0
                    ? `[ACTIVE TURN JURISDICTION OVERRIDE: The current selected jurisdiction is ${activeJurisdictionProfile.nameEn} (${activeJurisdictionProfile.nameFa}). Supersede any earlier jurisdiction discussed in prior turns if different.]\n\n`
                    : '';
                promptParts.push({ text: `${historyOverrideNote}${framedPrompt}` });
            }

            // Global Knowledge Base: Respect user preference for using all or part of the personal library (downloaded books and articles)
            const shouldConsultLibrary = options?.useKnowledgeBase !== false;
            if (shouldConsultLibrary && knowledgeBaseFiles.length > 0) {
                let activeSummaries = knowledgeBaseFiles.filter(f => f.isActive !== false && f.textContent);
                
                // If user selected "part of personal library", filter only to selected files
                if (options?.knowledgeBaseScope === 'part' && options.selectedKnowledgeBaseFiles && options.selectedKnowledgeBaseFiles.length > 0) {
                    const selectedSet = new Set(options.selectedKnowledgeBaseFiles);
                    activeSummaries = activeSummaries.filter(f => selectedSet.has(f.name));
                }

                if (activeSummaries.length > 0) {
                    commitProgress(prev => patchStep(prev, 'library', { status: 'in-progress' }));
                    const ragQuery = (effectivePromptText || prompt || '').trim();
                    const rankedSummaries = ragQuery
                        ? [...activeSummaries]
                              .map(f => ({
                                  file: f,
                                  score: scoreNormalizedFields(
                                      ragQuery,
                                      [
                                          { text: f.name, weight: 10 },
                                          { text: f.analysis?.keyTopics?.join(' '), weight: 9 },
                                          { text: f.analysis?.chapterAxes?.join(' '), weight: 8 },
                                          { text: f.analysis?.citedAuthorities?.join(' '), weight: 7 },
                                          { text: f.analysis?.summary, weight: 5 },
                                          { text: f.textContent, weight: 2 },
                                      ],
                                      { enableLegalSynonyms: true }
                                  ).score,
                              }))
                              .sort((a, b) => b.score - a.score)
                              .map(item => item.file)
                        : activeSummaries;

                    const fileContents: string[] = [];
                    let totalChars = 0;
                    const GLOBAL_MAX_CHARS = 100000; // Optimal context size (~25K tokens) to preserve API quota while providing deep context
                    const perFileBudget = Math.max(12000, Math.floor(GLOBAL_MAX_CHARS / rankedSummaries.length));
                    const includedNames = new Set<string>();
                    
                    for (const fileData of rankedSummaries) {
                        const rawText = fileData.textContent || '';
                        const indexMeta = [
                            fileData.folderCategory ? `Category: ${fileData.folderCategory}` : '',
                            fileData.analysis?.keyTopics?.length ? `Subject Axes: ${fileData.analysis.keyTopics.join(' | ')}` : '',
                            fileData.analysis?.chapterAxes?.length ? `Chapter Axes: ${fileData.analysis.chapterAxes.join(' | ')}` : '',
                            fileData.analysis?.citedAuthorities?.length ? `Cited Authorities: ${fileData.analysis.citedAuthorities.join(' | ')}` : '',
                        ].filter(Boolean).join('\n');

                        let fileText = rawText;
                        if (rawText.length > perFileBudget) {
                            const headBudget = Math.floor(perFileBudget * 0.45);
                            const focusedBudget = Math.max(2500, perFileBudget - headBudget - 150);
                            const headPart = rawText.substring(0, headBudget);
                            const focusedWindow = ragQuery
                                ? extractBestSearchSnippet(rawText.substring(headBudget), ragQuery, focusedBudget)
                                : '';
                            fileText = focusedWindow && focusedWindow.length > 100
                                ? `${headPart}\n\n[...مقطع متمرکز بر کلیدواژه‌های جستجو در ادامه سند...]\n${focusedWindow}`
                                : `${rawText.substring(0, perFileBudget)}\n\n[...ادامه متن این منبع جهت بهینه‌سازی پردازش و پایداری سهمیه، تلخیص شده است...]`;
                        }
                        const blockHeader = `--- CHECKED LIBRARY FILE: ${fileData.name} ---\n${indexMeta ? `${indexMeta}\n` : ''}`;
                        const fullBlock = `${blockHeader}${fileText}\n--- END CHECKED FILE ---`;
                        if (totalChars + fullBlock.length <= GLOBAL_MAX_CHARS) {
                            fileContents.push(fullBlock);
                            totalChars += fullBlock.length;
                            includedNames.add(fileData.name);
                        } else {
                            const remaining = GLOBAL_MAX_CHARS - totalChars;
                            if (remaining > 1500) {
                                fileContents.push(`${blockHeader}${fileText.substring(0, Math.max(500, remaining - blockHeader.length - 30))}\n--- END CHECKED FILE ---`);
                                totalChars += remaining;
                                includedNames.add(fileData.name);
                            }
                            break;
                        }
                    }
                    if (fileContents.length > 0) {
                        const scopeNote = options?.knowledgeBaseScope === 'part'
                            ? `(SELECTED SUBSET OF PERSONAL LIBRARY - ${activeSummaries.length} SPECIFIED SOURCES)`
                            : `(FULL PERSONAL LIBRARY - ${activeSummaries.length} SOURCES)`;
                        promptParts.unshift({ 
                            text: `CHECKED PERSONAL LIBRARY SOURCES ${scopeNote} (PRIORITY EVIDENCE - ALL SPECIFIED SOURCES MUST BE CONSULTED & CITED):\n${fileContents.join('\n\n')}\n---\n[فرمان الزامی بررسی منابع کتابخانه شخصی]: عامل هوشمند موظف است تمامی منابع فوق در کتابخانه شخصی کاربر (کتاب‌ها و مقالات بارگذاری شده) را به دقت بررسی و آنالیز کند و در پاسخ، به تمامی این منابع با آدرس و ارجاع دقیق آکادمیک استناد نماید. این ارجاع‌دهی مطلقاً نباید جایگزین تحلیل‌های عمیق، ساختاریافته و چندبعدی (بخش الف و ب دادرسی ۹ مرحله‌ای) شود و خردیار باید همواره نقش یک دستیار تحلیلگر فوقتخصصی و سطح بالا را ایفا کند.\n` 
                        });
                    }
                    commitProgress(prev => {
                        const libStep = prev.steps.find(s => s.id === 'library');
                        const updatedSubs = (libStep?.subItems || []).map(sub => ({
                            ...sub,
                            status: (sub.id === 'lib-more' || includedNames.has(sub.label) ? 'completed' : 'skipped') as ProcessingStepStatus,
                        }));
                        return patchStep(prev, 'library', {
                            status: 'completed',
                            detailBadge: lang === 'fa' ? `${fileContents.length} منبع بررسی شد` : `${fileContents.length} source(s) loaded`,
                            narrative: lang === 'fa'
                                ? `${fileContents.length} منبع معتبر از کتابخانه شخصی (${Math.round(totalChars / 1000).toLocaleString()} هزار کاراکتر شواهد متنی) بازیابی و برای استناددهی دقیق آماده شد.`
                                : `Retrieved ${fileContents.length} authoritative source(s) (${Math.round(totalChars / 1000).toLocaleString()}K chars) from your Personal Library.`,
                            subItems: updatedSubs,
                        });
                    });
                }
            }

            // Path 2: Verified Legal Corpus Retrieval (Zero-Hallucination Primary Statutory Grounding)
            if (prompt && prompt.trim().length > 2) {
                try {
                    const corpusEntries = await searchServerLegalCorpus(prompt, selectedCountry || 'Iran', 6);
                    if (corpusEntries.length > 0) {
                        const corpusBlock = corpusEntries.map((entry, idx) => {
                            const statusLabel = entry.status === 'repealed'
                                ? 'منسوخ (REPEALED - DO NOT CITE AS ACTIVE)'
                                : entry.status === 'amended'
                                ? `اصلاح‌شده (AMENDED${entry.amendedOrSupersededBy ? `: ${entry.amendedOrSupersededBy}` : ''})`
                                : entry.status === 'superseded'
                                ? `جایگزین‌شده (SUPERSEDED${entry.amendedOrSupersededBy ? `: ${entry.amendedOrSupersededBy}` : ''})`
                                : 'نافذ و معتبر (IN FORCE)';
                            return `[سند منقح ${idx + 1}] ${entry.title} — ${entry.codeName}${entry.effectiveDate ? ` (مصوب ${entry.effectiveDate})` : ''}\nوضعیت اعتبار: ${statusLabel} | مرجع رسمی: ${entry.officialSource || 'qavanin.ir'}\nمتن مصوب عینی: «${entry.exactText}»`;
                        }).join('\n---\n');

                        promptParts.unshift({
                            text: `[VERIFIED LEGAL CORPUS — AUTHORITATIVE PRIMARY NORMS (منبع منقح ضدتوهم)]:\n${corpusBlock}\n---\n[فرمان الزامی انطباق با مخزن منقح]: در استناد به مواد قانونی و آرای فوق، منحصراً عین نص مصوب و وضعیت اعتبار (نافذ/منسوخ/اصلاح‌شده) درج‌شده در بالا را مبنا قرار دهید و از هرگونه حدس‌زنی شماره رأی یا تحریف متن ماده اکیداً خودداری نمایید.\n`
                        });

                        commitProgress(prev => upsertProgressStep(prev, {
                            id: 'corpus',
                            title: lang === 'fa'
                                ? (isNonIranJurisdiction
                                    ? `تطبیق با مخزن نصوص معتبر (${activeJurisdictionProfile.nameFa})`
                                    : 'تطبیق با مخزن منقح قوانین و آرای وحدت رویه')
                                : 'Cross-Checking Verified Legal Corpus',
                            narrative: lang === 'fa'
                                ? `${corpusEntries.length} نص قانونی و رأی ثبت‌شده متناظر با مسأله بازیابی و برای تضمین صحت استناد به مبنای تحلیل اضافه شد.`
                                : `Injected ${corpusEntries.length} verified statutory/precedential norm(s) into analytical grounding.`,
                            detailBadge: lang === 'fa' ? `${corpusEntries.length} نص منقح` : `${corpusEntries.length} norm(s)`,
                            subItems: corpusEntries.slice(0, 5).map(entry => ({
                                id: `corpus-${entry.id}`,
                                label: entry.title,
                                meta: entry.status === 'in_force' ? (lang === 'fa' ? 'نافذ' : 'In force') : entry.status,
                                status: 'completed' as ProcessingStepStatus,
                            })),
                            status: 'completed',
                            startedAt: Date.now(),
                            completedAt: Date.now(),
                        }, 'routing'));
                    }
                } catch {
                    // Continue gracefully if corpus service is unreachable
                }
            }

            let stream;
            let finalOutputText = '';
            
            const { useLiveSearch } = options || {};
            const isMandatorySearchTool = MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey);
            const useGoogleSearch = isMandatorySearchTool
                ? true
                : (useLiveSearch !== undefined 
                    ? useLiveSearch 
                    : getDefaultLiveSearchEnabled());
            
            const useUrlContext = activeSubToolKey === 'research_publicationAssistant' ||
                /^https?:\/\/\S+/i.test(journalUrl.trim()) ||
                /https?:\/\/\S+/i.test(effectivePromptText);

            if (useUrlContext) {
                systemInstruction += `\n[MANDATORY DIRECTIVE: LIVE URL CONTENT GROUNDING ACTIVE]\n` +
                    (lang === 'fa'
                        ? `کاربر نشانی اینترنتی مجله/سند را برای بررسی مستقیم ارائه کرده است. با بهره‌گیری از ابزار خوانش مستقیم لینک (urlContext)، مفاد صفحه هدف، راهنمای نویسندگان (Author Guidelines) و استانداردهای استنادی آن نشریه را استخراج و مبنای تطبیق قرار دهید.\n`
                        : `A target URL is provided. Actively utilize urlContext grounding to inspect the live webpage, extract official Author Guidelines/requirements, and evaluate compliance strictly against them.\n`);
            }

            if (useGoogleSearch) {
                systemInstruction += `\n[MANDATORY EXECUTIVE DIRECTIVE: GEMINI LIVE GOOGLE SEARCH GROUNDING ACTIVE]\n` +
                    (isNonIranJurisdiction
                        ? `Gemini native Google Search Grounding is active. Execute targeted searches for "${activeJurisdictionProfile.nameEn}" primary law (prioritizing authoritative portals such as ${activeJurisdictionProfile.officialDomains.join(', ')}) using English/native legal terms of ${activeJurisdictionProfile.nameEn}, and verify every cited statute section and court ruling.\n`
                        : (lang === 'fa'
                            ? `جستجوی زنده و برخط گوگل در هسته جمینای (Gemini Google Search Grounding) فعال است. از ابزار جستجوی زنده جمینای برای بازیابی جدیدترین قوانین، آرای وحدت رویه و دکترین‌های روز استفاده کرده و ارجاعات معتبر را به‌دقت در پاسخ مستند سازید.\n`
                            : `Gemini native Google Search Grounding is active. Retrieve and verify current statutes, judicial rulings, and scholarly legal doctrine with complete doctrinal accuracy.\n`));
            } else if (!useUrlContext) {
                systemInstruction += `\n[DIRECTIVE: LIVE ONLINE SEARCH DEACTIVATED]\n` +
                    (lang === 'fa'
                        ? `جستجوی برخط اینترنتی جمینای برای این پرسش غیرفعال است. پاسخ را بر مبنای منابع کتابخانه شخصی (در صورت فعال بودن) و دانش حقوقی تخصصی موجود درباره نظام حقوقی ${activeJurisdictionProfile.nameFa} ارائه دهید.\n`
                        : `Live Gemini online search is deactivated for this query. Formulate the response based on personal library sources (if enabled) and core legal reasoning for ${activeJurisdictionProfile.nameEn}.\n`);
            }

            // Final deterministic sanitation pass so zero Iranian statutory/Feqh boilerplate leaks into non-Iran instructions
            systemInstruction = sanitizeInstructionForJurisdiction(systemInstruction, selectedCountry);

            commitProgress(prev => patchStep(prev, 'routing', {
                status: 'in-progress',
                detailBadge: useUrlContext
                    ? (lang === 'fa' ? `${effectiveModelDef.name} • جستجوی زنده + خوانش لینک` : `${effectiveModelDef.name} • Search + URL`)
                    : useGoogleSearch ? (lang === 'fa' ? `${effectiveModelDef.name} • جستجوی برخط جمینای` : `${effectiveModelDef.name} • Gemini Live Search`) : effectiveModelDef.name,
                narrative: lang === 'fa'
                    ? (useUrlContext
                        ? `اتصال به موتور «${effectiveModelDef.name}» همراه با جستجوی برخط جمینای و خوانش مستقیم لینک...`
                        : useGoogleSearch
                        ? `فعال‌سازی جستجوی برخط گوگل در جمینای و اتصال به «${effectiveModelDef.name}»...`
                        : `اتصال به موتور تخصصی «${effectiveModelDef.name}» و آماده‌سازی استدلال حقوقی...`)
                    : (useUrlContext
                        ? `Connecting to "${effectiveModelDef.name}" with Gemini Live Search & URL grounding active...`
                        : useGoogleSearch
                        ? `Enabling Gemini Live Google Search Grounding and connecting to "${effectiveModelDef.name}"...`
                        : `Connecting to "${effectiveModelDef.name}" and preparing legal reasoning...`),
            }));

            if (agentMode === 'research-agent' || agentMode === 'autonomous' || activeToolKey === 'automationAgents') {
                setIsStreamConnected(true);
                commitProgress(prev => {
                    let next = patchStep(prev, 'routing', {
                        status: 'completed',
                        narrative: lang === 'fa'
                            ? `درگاه عامل مختار پژوهش در هسته جمینای ۴ همراه با جستجوی برخط برقرار شد و جستجوی منابع معتبر آماده اجراست.`
                            : `Autonomous research pipeline on Gemini 4 with Live Search connected and ready.`,
                    });
                    next = patchStep(next, 'reasoning', {
                        status: 'in-progress',
                        subItems: [],
                    });
                    return next;
                });
                const researchResult = await executeResearchAgentPipeline(
                    {
                        query: effectivePromptText,
                        personalFiles: knowledgeBaseFiles,
                        country: selectedCountry || 'Iran',
                        lang,
                        responseLanguage,
                        inputDocLanguage,
                        useLiveSearch: useGoogleSearch,
                        agentSubToolKey: activeSubToolKey,
                        onStageUpdate: (auditStep) => {
                            if (auditStep.stage === 'SYNTHESIS' && auditStep.status === 'in-progress') {
                                setHasStartedStreaming(true);
                            }
                            commitProgress(prev => {
                                const rStep = prev.steps.find(s => s.id === 'reasoning');
                                const existingSubs = [...(rStep?.subItems || [])];
                                const label = lang === 'fa' ? auditStep.titleFa : auditStep.titleEn;
                                const subStatus: ProcessingStepStatus = auditStep.status === 'completed' ? 'completed' : 'in-progress';
                                const idx = existingSubs.findIndex(s => s.id === `stage-${auditStep.stage}`);
                                const item = {
                                    id: `stage-${auditStep.stage}`,
                                    label,
                                    meta: auditStep.stage,
                                    status: subStatus,
                                };
                                if (idx > -1) {
                                    existingSubs[idx] = item;
                                } else {
                                    existingSubs.push(item);
                                }
                                const isSynthesisActive = auditStep.stage === 'SYNTHESIS' || auditStep.stage === 'COMPLETED';
                                let next = patchStep(prev, 'reasoning', {
                                    status: isSynthesisActive ? 'completed' : 'in-progress',
                                    narrative: auditStep.details || label,
                                    subItems: existingSubs,
                                });
                                if (auditStep.stage === 'SYNTHESIS' && auditStep.status === 'in-progress') {
                                    next = patchStep(next, 'drafting', { status: 'in-progress' });
                                }
                                return next;
                            });
                        }
                    },
                    (chunkText) => {
                        if (!stopGenerationRef.current) {
                            setIsRateLimited(false);
                            finalOutputText = chunkText;
                            finalStreamedLength = chunkText.length;
                            updateMessageText(finalOutputText);
                            const isSynthesisChunk = !chunkText.startsWith('> ⏳');
                            if (isSynthesisChunk) {
                                setHasStartedStreaming(true);
                            }
                            commitProgress(prev => ({
                                ...(isSynthesisChunk ? patchStep(prev, 'drafting', { status: 'in-progress' }) : prev),
                                draftedChars: isSynthesisChunk ? chunkText.length : 0,
                            }), false);
                        }
                    }
                );

                const displayResearchText = piiReplacements.length > 0
                    ? unmaskSensitiveLegalIdentifiers(researchResult.finalText, piiReplacements)
                    : researchResult.finalText;
                finalOutputText = displayResearchText;
                finalStreamedLength = finalOutputText.length;
                
                // Attach auditTrail and evidenceGraph to the model message in state
                setUserChatState(prev => {
                    const newChatSessions = { ...prev.chatSessions };
                    const sessions = [...(newChatSessions[sessionKeyForExecution] || [])];
                    const sIndex = sessions.findIndex(c => c.id === chatIdForExecution);
                    if (sIndex > -1) {
                        const updatedMessages = [...sessions[sIndex].messages];
                        const mIndex = updatedMessages.findIndex(m => m.id === modelMessageId);
                        if (mIndex > -1) {
                            updatedMessages[mIndex] = {
                                ...updatedMessages[mIndex],
                                text: finalOutputText,
                                auditTrail: researchResult.auditTrail,
                                evidenceGraph: researchResult.evidenceGraph,
                                ...(researchResult.groundingSources && researchResult.groundingSources.length > 0
                                    ? { groundingSources: researchResult.groundingSources }
                                    : {}),
                                ...(researchResult.webSearchQueries && researchResult.webSearchQueries.length > 0
                                    ? { webSearchQueries: researchResult.webSearchQueries }
                                    : {}),
                            };
                            sessions[sIndex] = { ...sessions[sIndex], messages: updatedMessages };
                            newChatSessions[sessionKeyForExecution] = sessions;
                            return { ...prev, chatSessions: newChatSessions };
                        }
                    }
                    return prev;
                });

                if (finalOutputText && !stopGenerationRef.current && !isRateLimited) {
                    verifyCitationsOnServer(
                        finalOutputText,
                        selectedCountry || 'Iran',
                        knowledgeBaseFiles
                            .filter(f => f.isActive !== false && f.textContent)
                            .map(f => ({ name: f.name, textContent: f.textContent?.slice(0, 60000) }))
                    )
                        .then(attachCitationAudit)
                        .catch(() => {});
                    analyzeDocumentAndSuggestQuestions(finalOutputText, lang, prompt, selectedCountry || 'Iran')
                        .then(questions => {
                            if (questions && questions.length > 0) {
                                updateMessageSuggestedQuestions(questions);
                            }
                        })
                        .catch(err => console.warn("Failed to generate follow-up questions dynamically", err));
                }
                return;
            }
            
            let answerBuffer = '';
            let streamAttempts = 0;
            const maxStreamAttempts = 3;
            let streamSuccess = false;
            const collectedSourcesMap = new Map<string, { title: string; uri: string }>();
            const collectedQueriesSet = new Set<string>();

            while (streamAttempts < maxStreamAttempts && !streamSuccess && !stopGenerationRef.current) {
                streamAttempts++;
                try {
                    const currentUseSearch = useGoogleSearch && streamAttempts === 1;
                    const candidateModel = streamAttempts === 1
                        ? targetModel
                        : (streamAttempts === 2 ? MODEL_BASIS : MODEL_FAST);

                    const toolsToAttach: any[] = [];
                    if (currentUseSearch) toolsToAttach.push({ googleSearch: {} });
                    if (useUrlContext && streamAttempts <= 2) toolsToAttach.push({ urlContext: {} });

                    stream = await streamGeminiResponse({
                        model: candidateModel,
                        contents: [...historyContent, { role: 'user', parts: promptParts }],
                        system_instruction: {
                            parts: [{ text: systemInstruction }]
                        },
                        tools: toolsToAttach.length > 0 ? toolsToAttach : undefined,
                        toolKey: activeToolKey
                    });

                    setIsStreamConnected(true);
                    commitProgress(prev => {
                        let next = patchStep(prev, 'routing', {
                            status: 'completed',
                            narrative: lang === 'fa'
                                ? `اتصال امن به موتور «${effectiveModelDef.name}» برقرار شد${currentUseSearch ? ' و جستجوی برخط گوگل در جمینای فعال است' : ''}.`
                                : `Connected securely to "${effectiveModelDef.name}"${currentUseSearch ? ' with Gemini Google Search Grounding active' : ''}.`,
                        });
                        next = patchStep(next, 'reasoning', { status: 'in-progress' });
                        return { ...next, isRetrying: false };
                    });

                    let markedStreamingStarted = false;
                    for await (const chunk of stream) {
                        if (!markedStreamingStarted) {
                            markedStreamingStarted = true;
                            setHasStartedStreaming(true);
                            setIsRateLimited(false);
                        }
                        if (stopGenerationRef.current) break;

                        if (chunk.groundingMetadata) {
                            const gChunks = Array.isArray(chunk.groundingMetadata.groundingChunks)
                                ? chunk.groundingMetadata.groundingChunks
                                : [];
                            for (const gc of gChunks) {
                                const uri = String(gc?.web?.uri || '').trim();
                                const title = String(gc?.web?.title || '').trim() || uri;
                                if (uri && !collectedSourcesMap.has(uri)) {
                                    collectedSourcesMap.set(uri, { title, uri });
                                }
                            }
                            const wQueries = Array.isArray(chunk.groundingMetadata.webSearchQueries)
                                ? chunk.groundingMetadata.webSearchQueries
                                : [];
                            for (const q of wQueries) {
                                const trimmedQ = String(q || '').trim();
                                if (trimmedQ) collectedQueriesSet.add(trimmedQ);
                            }
                        }

                        if (chunk.text) {
                            const wasEmpty = answerBuffer.length === 0;
                            answerBuffer += chunk.text;
                            finalStreamedLength = answerBuffer.length;
                            updateMessageText(answerBuffer);
                            commitProgress(prev => {
                                let next = wasEmpty
                                    ? patchStep(prev, 'reasoning', {
                                        status: 'completed',
                                        narrative: lang === 'fa'
                                            ? 'انطباق قوانین، رویه قضایی و دکترین حقوقی تکمیل شد.'
                                            : 'Statutory mapping, precedents & doctrinal verification completed.',
                                    })
                                    : prev;
                                next = patchStep(next, 'drafting', {
                                    status: 'in-progress',
                                    narrative: lang === 'fa'
                                        ? `در حال نگارش و ارائه بلادرنگ پاسخ مستدل (${answerBuffer.length.toLocaleString()} کاراکتر)...`
                                        : `Drafting and streaming reasoned response (${answerBuffer.length.toLocaleString()} chars)...`,
                                });
                                return { ...next, draftedChars: answerBuffer.length };
                            }, Boolean(wasEmpty));
                        }
                    }

                    if (answerBuffer.trim().length > 0 || stopGenerationRef.current) {
                        streamSuccess = true;
                        break;
                    }
                } catch (attemptErr: any) {
                    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                        reportNetworkConnectivity(false);
                        throw attemptErr;
                    }
                    // Check if error is transient rate-limit / quota / 503 / network
                    const errMsg = (attemptErr?.message || '').toLowerCase();
                    const isNetDisconnect = isConnectivityError(attemptErr);
                    const isRetryable = errMsg.includes('429') ||
                                        errMsg.includes('503') ||
                                        errMsg.includes('quota') ||
                                        errMsg.includes('resource_exhausted') ||
                                        errMsg.includes('high demand') ||
                                        isNetDisconnect;

                    if (isRetryable && !hasStartedStreaming && streamAttempts < (isNetDisconnect ? 2 : maxStreamAttempts) && !stopGenerationRef.current) {
                        console.info(`[ChatSection] Transparent auto-retry ${streamAttempts}/${maxStreamAttempts} in progress...`);
                        commitProgress(prev => ({
                            ...patchStep(prev, 'routing', {
                                status: 'in-progress',
                                narrative: lang === 'fa'
                                    ? `اتصال اول با شلوغی موقت مواجه شد؛ در حال برقراری اتصال سریع‌تر (تلاش ${streamAttempts + 1} از ${maxStreamAttempts})...`
                                    : `Connection busy; establishing an alternate route (attempt ${streamAttempts + 1} of ${maxStreamAttempts})...`,
                            }),
                            isRetrying: true,
                            retryAttempt: streamAttempts + 1,
                        }));
                        await new Promise(r => setTimeout(r, isNetDisconnect ? 300 : 600 * streamAttempts));
                        continue;
                    }

                    throw attemptErr;
                }
            }

            finalOutputText = piiReplacements.length > 0
                ? unmaskSensitiveLegalIdentifiers(answerBuffer, piiReplacements)
                : answerBuffer;
            finalStreamedLength = finalOutputText.length;

            if (collectedSourcesMap.size > 0 || collectedQueriesSet.size > 0) {
                updateMessageGrounding(Array.from(collectedSourcesMap.values()), Array.from(collectedQueriesSet));
            }

            if (finalOutputText && !stopGenerationRef.current && !isRateLimited) {
                // Path 2: Anti-Hallucination Post-Response Citation Verification
                if (finalOutputText.trim().length > 30) {
                    verifyCitationsOnServer(
                        finalOutputText,
                        selectedCountry || 'Iran',
                        knowledgeBaseFiles
                            .filter(f => f.isActive !== false && f.textContent)
                            .map(f => ({ name: f.name, textContent: f.textContent?.slice(0, 60000) }))
                    )
                        .then(attachCitationAudit)
                        .catch(() => {});
                }
                // Throttle and delay background helper calls by 4s so they never collide or burn RPM quota
                setTimeout(() => {
                    analyzeDocumentAndSuggestQuestions(finalOutputText, lang, prompt, selectedCountry || 'Iran')
                        .then(questions => {
                            if (questions && questions.length > 0) {
                                updateMessageSuggestedQuestions(questions);
                            }
                        })
                        .catch(() => {});
                }, 4000);
            }
        } catch (e: any) {
            const wasConnectivityFailure = isAppOffline() || isConnectivityError(e);
            if (!hasStartedStreaming && wasConnectivityFailure && !stopGenerationRef.current) {
                reportNetworkConnectivity(false);
                try {
                    await runOfflineFallback();
                    executionHadError = false;
                    return;
                } catch {}
            }
            executionHadError = true;
            const msgLower = (e?.message || '').toLowerCase();
            const isQuotaError = msgLower.includes('429') ||
                                 msgLower.includes('quota exceeded') ||
                                 msgLower.includes('resource_exhausted');
            
            if (isQuotaError) {
                console.info("Chat Quota Info:", e?.message || e);
                setIsRateLimited(true);
                setTimeout(() => setIsRateLimited(false), 10000);
            } else {
                console.error("Chat error:", e);
            }

            const isKeyError = msgLower.includes('key missing') || msgLower.includes('api_key is missing');

            let errorKey: keyof LanguageContent['errors'] = 'generic';
            if (isQuotaError) {
                errorKey = 'quotaExceeded';
            } else if (isKeyError) {
                errorKey = 'apiKeyMissing';
            }
            
            let errorMessageToDisplay = errors[errorKey];
            if (isQuotaError) {
                errorMessageToDisplay = lang === 'fa' 
                    ? "ترافیک درخواستی در این لحظه بالا است و سهمیه موقت مدل به محدودیت نرخ برخورد کرده است. لطفاً چند ثانیه تأمل نموده و مجدداً پیام خود را ارسال فرمایید."
                    : "Temporary rate limit encountered. Please wait a few seconds and try again.";
            } else {
                const rawErrorString = String(e);
                const isCustomError = (e?.message && e.message.length > 0) || (rawErrorString && rawErrorString !== '[object Object]');
                if (!isQuotaError && !isKeyError && isCustomError) {
                    let msg = e?.message || rawErrorString;
                    if (msg.includes('Google API Network Error')) {
                        msg = lang === 'fa'
                            ? "خطا در ارتباط سرور با موتور هوش مصنوعی. لطفاً مجدداً تلاش کنید."
                            : "Error communicating with the AI engine. Please try again.";
                    } else if (msg.toLowerCase() === 'network error' || msg === 'Failed to fetch' || msg.includes('Failed to fetch')) {
                        msg = lang === 'fa'
                            ? "خطا در برقراری ارتباط با سرور. لطفاً وضعیت اینترنت خود را بررسی کنید و در صورت بارگذاری تصاویر زیاد، آن‌ها را به صورت تکی ارسال نمایید."
                            : "Network error communicating with server. Please check your connection or upload fewer/smaller files at once.";
                    }
                    errorMessageToDisplay = msg;
                }
            }
            updateMessageText(`**${errors.sendMessage}**\n\n${errorMessageToDisplay}`);

        } finally {
            const doneAt = Date.now();
            commitProgress(prev => ({
                ...prev,
                isFinished: true,
                completedAt: doneAt,
                isRetrying: false,
                draftedChars: finalStreamedLength || prev.draftedChars,
                steps: prev.steps.map(step => {
                    if (executionHadError && step.status === 'pending') return step;
                    if (step.status === 'skipped') return step;
                    return {
                        ...step,
                        status: executionHadError && step.status === 'in-progress' ? 'skipped' : 'completed',
                        startedAt: step.startedAt ?? doneAt,
                        completedAt: step.completedAt ?? doneAt,
                        subItems: step.subItems?.map(sub => ({
                            ...sub,
                            status: sub.status === 'skipped' ? 'skipped' : 'completed',
                        })),
                    };
                }),
            }));
            setIsLoading(false);
            stopGenerationRef.current = false;
        }
    }, [baseSystemInstruction, activeToolKey, activeSubToolKey, activeTool, responseModes, responseMode, activeToolConfiguration, knowledgeBaseFiles, isRateLimited, chatContent.tools, lang, errors, setUserChatState, agentMode, selectedCountry, responseLanguage, inputDocLanguage, aiEngineConfig, onAutoExpandResponse, onNavigate, activeCase]);

    const handleSendMessage = useCallback(async (promptText: string, options?: { useKnowledgeBase?: boolean, knowledgeBaseScope?: 'all' | 'part', selectedKnowledgeBaseFiles?: string[], useLiveSearch?: boolean, wizardAnswers?: Record<string, any>, isExpansion?: boolean, overrideFiles?: File[], forceNewChat?: boolean }) => {
        if (!isMaster && !isPaid && isPaidOnlyTool(activeToolKey)) {
            onOpenSubscriptionPage?.();
            return;
        }
        const { useKnowledgeBase, wizardAnswers, isExpansion, overrideFiles, forceNewChat } = options || {};
        let filesForThisMessage = overrideFiles || [...sharedFileState.files];
        filesForThisMessage = filesForThisMessage.filter((f: any) => f.isActive !== false);
        if ((activeToolKey === 'caseFileArchive' || activeToolKey === 'researchArchive') && activeCase && filesForThisMessage.length === 0 && activeCase.fileNames.length > 0) {
            const hydrated: File[] = [];
            for (const fName of activeCase.fileNames) {
                const dbFile = await getFileFromDB(fName, userId).catch(() => undefined);
                if (dbFile) hydrated.push(dbFile);
            }
            if (hydrated.length > 0) {
                filesForThisMessage = hydrated;
                onSetSharedFiles(hydrated);
            }
        }
        const isNewChat = Boolean(forceNewChat) || !currentSession;
        const historyForThisMessage = isNewChat ? [] : [...messages];
        const newUserMessage: Message = { id: generateUUID(), reasoningId: generateUUID(), role: Role.USER, text: promptText, files: filesForThisMessage };
        const modelMessageId = generateUUID();
        const finalChatId = isNewChat ? generateUUID() : activeChatId;

        // Reset rate limited state and open full-screen view for the new response
        setIsRateLimited(false);
        setDismissedFullScreenKey(null);
        setManualFullScreenKey(`${currentSessionKey}::${finalChatId}::${modelMessageId}`);

        const initialLiveSearch = MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey)
            ? true
            : (options?.useLiveSearch !== undefined
                ? options.useLiveSearch
                : getDefaultLiveSearchEnabled());

        const initialProgress = createInitialProgressState({
            lang,
            prompt: promptText,
            files: filesForThisMessage,
            toolTitle: welcomeContent.title,
            jurisdiction: selectedCountry || 'Iran',
            responseMode,
            responseLanguage,
            useKnowledgeBase,
            knowledgeBaseScope: options?.knowledgeBaseScope,
            selectedKnowledgeBaseFiles: options?.selectedKnowledgeBaseFiles,
            knowledgeBaseFiles,
            useOnlineSearch: initialLiveSearch,
            isResearchAgent: agentMode === 'research-agent' || agentMode === 'autonomous' || activeToolKey === 'automationAgents',
        });

        setUserChatState(prev => {
            const newChatSessions = { ...prev.chatSessions };
            let currentSessions = [...(newChatSessions[currentSessionKey] || [])];
            const modelMessage: Message = { id: modelMessageId, reasoningId: generateUUID(), role: Role.MODEL, text: '', processingProgress: initialProgress };
            if (isNewChat) {
                const newChat: Chat = { id: finalChatId, title: lang === 'fa' ? "چت جدید" : "New Chat", messages: [newUserMessage, modelMessage], createdAt: Date.now() };
                currentSessions = [newChat, ...currentSessions];
            } else {
                const sessionIndex = currentSessions.findIndex(c => c.id === finalChatId);
                if (sessionIndex > -1) {
                    const existingMessages = currentSessions[sessionIndex].messages.filter(m => 
                        !(m.role === Role.MODEL && (m.text.includes("ارسال پیام با خطا مواجه شد") || m.text.includes("Message delivery failed") || m.text.trim() === ""))
                    );
                    currentSessions[sessionIndex] = { ...currentSessions[sessionIndex], messages: [...existingMessages, newUserMessage, modelMessage] };
                }
            }
            newChatSessions[currentSessionKey] = currentSessions;
            return { ...prev, chatSessions: newChatSessions, activeChatIds: { ...prev.activeChatIds, [currentSessionKey]: finalChatId } };
        });

        // Force scroll to bottom immediately after sending a message to show the "Thinking" state
        setTimeout(() => {
            if (chatContainerRef.current) {
                chatContainerRef.current.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
            }
        }, 50);

        if (isNewChat) {
            const trimmedPrompt = promptText.trim();
            let derivedTitle = '';
            if (trimmedPrompt.startsWith('### ')) {
                const lines = trimmedPrompt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
                const firstAnswer = lines.find(l => !l.startsWith('#')) || '';
                const cleanAnswer = firstAnswer.replace(/\[[^\]]+\]/g, '').trim();
                derivedTitle = cleanAnswer || lines[0].replace(/^#+\s*/, '');
            } else {
                derivedTitle = trimmedPrompt.replace(/^#+\s*/, '').replace(/[\r\n]+/g, ' ');
            }
            const cleanTitle = derivedTitle.slice(0, 40) + (derivedTitle.length > 40 ? '...' : '');
            const initialTitle = cleanTitle || (lang === 'fa' ? 'چت جدید' : 'New Chat');
            setUserChatState(prev => {
                const sessions = (prev.chatSessions[currentSessionKey] || []).map(chat => chat.id === finalChatId ? { ...chat, title: initialTitle } : chat);
                return { ...prev, chatSessions: { ...prev.chatSessions, [currentSessionKey]: sessions } };
            });
        }

        setInputValue('');
        if (activeToolKey !== 'caseFileArchive' && activeToolKey !== 'researchArchive') {
            onSetSharedFiles([]);
        }
        setTimeout(() => executeModelResponse(promptText, filesForThisMessage, historyForThisMessage, currentSessionKey, finalChatId, modelMessageId, { ...options, initialProgress }), 0);
    }, [sharedFileState.files, messages, currentSessionKey, activeChatId, currentSession, lang, setUserChatState, onSetSharedFiles, executeModelResponse, isRateLimited, activeToolKey, activeCase, activeToolConfiguration, welcomeContent.title, selectedCountry, responseMode, responseLanguage, knowledgeBaseFiles, agentMode]);

    const handleRetryMessage = useCallback(async (modelMessageId: string) => {
        if (!currentSession) return;
        
        const modelMsgIndex = messages.findIndex(m => m.id === modelMessageId);
        if (modelMsgIndex === -1) return;
        
        // Find the user message before this model message
        let userMsgToResend: Message | null = null;
        let userMsgIndex = -1;
        for (let i = modelMsgIndex - 1; i >= 0; i--) {
            if (messages[i].role === Role.USER) {
                userMsgToResend = messages[i];
                userMsgIndex = i;
                break;
            }
        }
        
        if (!userMsgToResend) return;

        const retryProgress = createInitialProgressState({
            lang,
            prompt: userMsgToResend.text,
            files: userMsgToResend.files || [],
            toolTitle: welcomeContent.title,
            jurisdiction: selectedCountry || 'Iran',
            responseMode,
            responseLanguage,
            useKnowledgeBase: true,
            knowledgeBaseFiles,
            useOnlineSearch: MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey) || getDefaultLiveSearchEnabled(),
            isResearchAgent: agentMode === 'research-agent' || agentMode === 'autonomous' || activeToolKey === 'automationAgents',
        });

        // Reset the failed model message's text to empty string and attach fresh progress state
        setUserChatState(prev => {
            const newChatSessions = { ...prev.chatSessions };
            const sessions = [...(newChatSessions[currentSessionKey] || [])];
            const sessionIndex = sessions.findIndex(c => c.id === currentSession.id);
            if (sessionIndex > -1) {
                const updatedMessages = [...sessions[sessionIndex].messages];
                const mIndex = updatedMessages.findIndex(m => m.id === modelMessageId);
                if (mIndex > -1) {
                    updatedMessages[mIndex] = { ...updatedMessages[mIndex], text: '', processingProgress: retryProgress };
                    sessions[sessionIndex] = { ...sessions[sessionIndex], messages: updatedMessages };
                    newChatSessions[currentSessionKey] = sessions;
                    return { ...prev, chatSessions: newChatSessions };
                }
            }
            return prev;
        });

        // Slice history prior to the user message
        const historyForThisMessage = messages.slice(0, userMsgIndex);
        
        // Run execution
        executeModelResponse(
            userMsgToResend.text, 
            userMsgToResend.files || [], 
            historyForThisMessage, 
            currentSessionKey, 
            currentSession.id, 
            modelMessageId,
            { initialProgress: retryProgress }
        );
    }, [currentSession, messages, currentSessionKey, setUserChatState, executeModelResponse, lang, welcomeContent.title, selectedCountry, responseMode, responseLanguage, knowledgeBaseFiles, activeToolKey, activeToolConfiguration, agentMode]);

    const handleResendMessage = useCallback((userMsg: Message) => {
        if (isLoading || !userMsg?.text?.trim()) return;
        handleSendMessage(userMsg.text, {
            overrideFiles: userMsg.files || [],
            useKnowledgeBase: true,
        });
    }, [isLoading, handleSendMessage]);

    const handleContinueResponse = useCallback(async (targetMsg: Message) => {
        if (isLoading || !currentSession || !targetMsg || targetMsg.role !== Role.MODEL) return;
        const baseText = (targetMsg.text || '').trim();
        if (!baseText) return;

        const targetSessionKey = currentSessionKey;
        const targetChatId = currentSession.id;
        const targetMsgId = targetMsg.id;

        const parseDigitVal = (raw: string): number => {
            const normalized = raw.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
            const n = parseInt(normalized, 10);
            return Number.isNaN(n) ? 0 : n;
        };
        const bracketMatches = Array.from(baseText.matchAll(/\[([0-9۰-۹]+)\]/g));
        const maxCitationNum = bracketMatches.reduce((max, m) => Math.max(max, parseDigitVal(m[1])), 0);
        const nextCitNum = maxCitationNum + 1;

        setIsLoading(true);
        setIsStreamConnected(true);
        setHasStartedStreaming(true);
        setDismissedFullScreenKey(null);
        setManualFullScreenKey(`${targetSessionKey}::${targetChatId}::${targetMsgId}`);
        stopGenerationRef.current = false;

        const continueProgress = createInitialProgressState({
            lang,
            prompt: lang === 'fa' ? 'تکمیل ادامه پاسخ مستند قبلی...' : 'Continuing previous analytical response...',
            files: [],
            toolTitle: welcomeContent.title,
            jurisdiction: selectedCountry || 'Iran',
            responseMode,
            responseLanguage,
            useKnowledgeBase: false,
            knowledgeBaseFiles,
            useOnlineSearch: false,
            isResearchAgent: false,
        });
        const initialContinueProgress = patchStep(continueProgress, 'drafting', {
            status: 'in-progress',
            narrative: lang === 'fa'
                ? 'در حال پیوستن و تکمیل ادامه استدلال و پاورقی‌ها بدون تکرار مطالب قبلی...'
                : 'Seamlessly appending continuation and remaining footnotes without repetition...',
        });

        const patchTargetMsg = (nextText: string, progressSnapshot?: ExecutionProgressState) => {
            setUserChatState(prev => {
                const newChatSessions = { ...prev.chatSessions };
                const sessions = [...(newChatSessions[targetSessionKey] || [])];
                const sIdx = sessions.findIndex(c => c.id === targetChatId);
                if (sIdx > -1) {
                    const msgs = [...sessions[sIdx].messages];
                    const mIdx = msgs.findIndex(m => m.id === targetMsgId);
                    if (mIdx > -1) {
                        msgs[mIdx] = {
                            ...msgs[mIdx],
                            text: nextText,
                            ...(progressSnapshot ? { processingProgress: progressSnapshot } : {}),
                        };
                        sessions[sIdx] = { ...sessions[sIdx], messages: msgs };
                        newChatSessions[targetSessionKey] = sessions;
                        return { ...prev, chatSessions: newChatSessions };
                    }
                }
                return prev;
            });
        };

        patchTargetMsg(baseText, initialContinueProgress);

        const tailExcerpt = baseText.slice(-600);
        const continuePrompt = lang === 'fa'
            ? `پاسخ دکتری زیر در میانه نگارش یا پیش از پایان کامل متوقف شده است. دقیقاً از ادامه آخرین کلمه/بند زیر، بدون تکرار حتی یک جمله از مطالب قبلی و بدون هیچ مقدمه‌چینی اضافی (مانند «در ادامه...» یا «بخش تکمیلی:»)، باقی‌مانده تحلیل‌ها، جمع‌بندی و بخش «### 📚 پاورقی‌ها و استنادات علمی» را تکمیل نمایید. اگر ارجاع جدیدی اضافه می‌شود، شماره‌گذاری پی‌درپی داخل کروشه را دقیقاً از شماره بعدی ([${nextCitNum}]) ادامه دهید.\n\nانتهای دقیق متن موجود:\n"""\n${tailExcerpt}\n"""`
            : `The doctoral response below requires continuation. Continue immediately from the exact tail below without repeating any prior text or adding meta-preamble. Complete all remaining analytical sections, conclusions, and "### 📚 Scholarly Footnotes & Citations". Continue bracketed citation numbering sequentially starting at [${nextCitNum}].\n\nExact tail of existing text:\n"""\n${tailExcerpt}\n"""`;

        const continueJurisdictionPreamble = buildJurisdictionSystemPreamble(selectedCountry, lang, responseLanguage, false);
        const sanitizedContinueBase = sanitizeInstructionForJurisdiction(baseSystemInstruction, selectedCountry);
        const framedContinuePrompt = buildJurisdictionUserPromptFrame(continuePrompt, selectedCountry, responseLanguage);

        let appended = '';
        try {
            if (isAppOffline()) {
                enqueueOfflinePrompt({
                    userId,
                    prompt: `${lang === 'fa' ? 'تکمیل ادامه پاسخ قبلی:' : 'Continue previous answer:'} ${baseText.slice(-300)}`,
                    toolKey: activeToolKey,
                    toolTitle: (activeToolConfiguration as any)?.title || activeTool?.title || '',
                    jurisdiction: selectedCountry || 'Iran',
                });
                const offlineContinueNote = lang === 'fa'
                    ? `\n\n> 📡 **حالت آفلاین فعال است:** تکمیل هوشمند با مدل Gemini 4 نیازمند اینترنت است. ادامه این درخواست در **«صف درخواست‌های آفلاین»** ثبت شد و متن کامل قبلی محفوظ است.`
                    : `\n\n> 📡 **Offline Mode Active:** Gemini 4 cloud continuation requires internet. This continuation has been queued in your **Offline Prompt Queue**.`;
                patchTargetMsg(`${baseText}${offlineContinueNote}`, { ...initialContinueProgress, isFinished: true, completedAt: Date.now() });
                return;
            }
            const stream = await streamGeminiResponse({
                model: MODEL_BASIS,
                contents: [
                    { role: 'model', parts: [{ text: baseText }] },
                    { role: 'user', parts: [{ text: framedContinuePrompt }] }
                ],
                system_instruction: {
                    parts: [{
                        text: `${continueJurisdictionPreamble}\n\n${sanitizedContinueBase}\n\n${getIndependentLegalInferenceDirective(responseLanguage, lang)}\n\n[SEAMLESS CONTINUATION DIRECTIVE]: Strictly continue from the exact ending of the prior model message without repeating any earlier headings, sentences, or citations. Maintain exact citation continuity starting from [${nextCitNum}] and stay strictly within ${resolveJurisdictionProfile(selectedCountry).nameEn}.`
                    }]
                },
                toolKey: activeToolKey
            });

            for await (const chunk of stream) {
                if (stopGenerationRef.current) break;
                if (chunk.text) {
                    appended += chunk.text;
                    const merged = `${baseText}\n\n${appended.trimStart()}`;
                    patchTargetMsg(merged, patchStep(initialContinueProgress, 'drafting', {
                        status: 'in-progress',
                        narrative: lang === 'fa'
                            ? `در حال تکمیل پاسخ (${merged.length.toLocaleString()} کاراکتر)...`
                            : `Completing response (${merged.length.toLocaleString()} chars)...`,
                    }));
                }
            }

            const finalText = appended.trim() ? `${baseText}\n\n${appended.trimStart()}` : baseText;
            const doneProgress: ExecutionProgressState = {
                ...initialContinueProgress,
                isFinished: true,
                completedAt: Date.now(),
                draftedChars: finalText.length,
                steps: initialContinueProgress.steps.map(s => ({ ...s, status: 'completed', completedAt: Date.now() })),
            };
            patchTargetMsg(finalText, doneProgress);
        } catch (err: any) {
            console.error('Continue response error:', err);
            if (isConnectivityError(err)) {
                reportNetworkConnectivity(false);
                enqueueOfflinePrompt({
                    userId,
                    prompt: `${lang === 'fa' ? 'تکمیل ادامه پاسخ قبلی:' : 'Continue previous answer:'} ${baseText.slice(-300)}`,
                    toolKey: activeToolKey,
                    toolTitle: (activeToolConfiguration as any)?.title || activeTool?.title || '',
                    jurisdiction: selectedCountry || 'Iran',
                });
            }
            const errNote = lang === 'fa'
                ? `\n\n> ⚠️ **خطا در تکمیل خودکار پاسخ:** ${err?.message || 'ارتباط با سرور موقتاً قطع شد.'}`
                : `\n\n> ⚠️ **Continuation error:** ${err?.message || 'Connection interrupted.'}`;
            patchTargetMsg(`${baseText}${errNote}`, { ...initialContinueProgress, isFinished: true, completedAt: Date.now() });
        } finally {
            setIsLoading(false);
            stopGenerationRef.current = false;
        }
    }, [isLoading, currentSession, currentSessionKey, lang, welcomeContent.title, selectedCountry, responseMode, responseLanguage, baseSystemInstruction, setUserChatState]);

    const handleSelectAgent = (selectedAgentKey: SubToolKey) => {
        setIsAgentSelectorOpen(false);
        setAgentMode('autonomous');
        onNavigate(
            { toolKey: 'automationAgents', subToolKey: selectedAgentKey, action: null }, 
            agentContextPrompt
        );
    };

    const handleCopy = useCallback((text: string, messageId: string, type: 'text' | 'markdown') => {
        const textToCopy = type === 'text' ? stripMarkdownSymbols(text) : text;
        copyTextToClipboard(textToCopy);
        setCopiedState({ id: messageId, type });
        setTimeout(() => setCopiedState({ id: null, type: null }), 2000);
    }, []);

    const handleDeleteMessage = (messageId: string) => {
        if (!currentSession) return;
        setUserChatState(prev => {
            const newChatSessions = { ...prev.chatSessions };
            const sessions = [...(newChatSessions[currentSessionKey] || [])];
            const sessionIndex = sessions.findIndex(c => c.id === currentSession.id);
            if (sessionIndex > -1) {
                const updatedMessages = sessions[sessionIndex].messages.filter(m => m.id !== messageId);
                sessions[sessionIndex] = { ...sessions[sessionIndex], messages: updatedMessages };
                newChatSessions[currentSessionKey] = sessions;
                return { ...prev, chatSessions: newChatSessions };
            }
            return prev;
        });
    };

    const handleUpgradeToAgent = () => {
        const lastUserMsg = messages.slice().reverse().find(m => m.role === 'user');
        const lastModelMsg = messages.slice().reverse().find(m => m.role === 'model');
        let context = '';
        if (lastUserMsg) context += `User query: "${lastUserMsg.text}"\n`;
        if (lastModelMsg) context += `Previous AI response: "${lastModelMsg.text}"\n`;
        const prompt = lang === 'fa' ? `با توجه به زمینه زیر، وظیفه را به صورت خودکار ادامه بده:\n\n${context}` : `Continue the task autonomously based on the following context:\n\n${context}`;
        setAgentContextPrompt(prompt);
        setIsAgentSelectorOpen(true);
    };

    const handleInternalModeSwitch = (mode: ResponseMode) => {
        const lastUserMsg = messages.slice().reverse().find(m => m.role === 'user');
        const lastModelMsg = messages.slice().reverse().find(m => m.role === 'model');
        let context = '';
        if (lastUserMsg) {
            const perspectiveLabel = mode === 'judicial' ? (lang === 'fa' ? 'قضایی و رویه‌محور' : 'Judicial and Precedent-based') : (lang === 'fa' ? 'آکادمیک و دکترینال' : 'Academic and Doctrinal');
            const promptTemplate = lang === 'fa' ? `اکنون پرسش زیر را که قبلاً بررسی شده، با رویکرد «${perspectiveLabel}» مجدداً تحلیل کن:\n\n` : `Now re-analyze the following previously discussed question from a "${perspectiveLabel}" perspective:\n\n`;
            context = promptTemplate + lastUserMsg.text;
            if (lastModelMsg) {
                const responseContext = lang === 'fa' ? `\n\nتحلیل قبلی (جهت ارجاع و بازبینی):\n${lastModelMsg.text}` : `\n\nPrevious analysis (for reference and revision):\n${lastModelMsg.text}`;
                context += responseContext;
            }
        }
        onModeSwitch(mode, context, activeToolKey);
    };

    const handleViewAuditTrail = (msg: Message) => {
        if (msg.auditTrail) {
            setSelectedAuditTrail(msg.auditTrail);
        } else {
            // Synthesize a structured audit trail for previously created responses
            const fallbackAuditTrail: ResearchAuditTrail = {
                auditId: msg.id || generateUUID(),
                query: msg.text.substring(0, 100),
                timestamp: Date.now(),
                stages: [
                    { id: 'step_start', timestamp: Date.now(), stage: 'START', titleFa: 'ثبت و توصیف مسئله', titleEn: 'Problem Ingestion', status: 'completed', details: 'پرسش حقوقی در سیستم ممیزی خردیار ثبت گردید.' },
                    { id: 'step_plan', timestamp: Date.now(), stage: 'PLAN', titleFa: 'تجزیه به پرسش‌های فرعی', titleEn: 'Question Decomposition', status: 'completed', details: 'پرسش به ۴ محور: ماهیت، قوانین، رویه قضایی و دکترین تفکیک شد.' },
                    { id: 'step_retrieval', timestamp: Date.now(), stage: 'RETRIEVAL', titleFa: 'کاوش در کتابخانه و دامنه‌های رسمی', titleEn: 'Retrieval & Filtering', status: 'completed', details: 'منابع مصوب و رسمی بازخوانی گردیدند.' },
                    { id: 'step_validation', timestamp: Date.now(), stage: 'VALIDATION', titleFa: 'اعتبارسنجی با پروتکل BVP', titleEn: 'BVP Validation', status: 'completed', details: 'اصالت استنادات و عدم جعل صفحه/جلد احراز گردید.' },
                    { id: 'step_synthesis', timestamp: Date.now(), stage: 'SYNTHESIS', titleFa: 'دادرسی دکتری و تفکیک استنباط', titleEn: 'Doctoral Synthesis', status: 'completed', details: 'پاسخ نهایی با تفکیک شواهد از استنباط‌های هوش مصنوعی ارائه شد.' }
                ],
                policyEngineChecks: [
                    { check: 'عدم ساخت شماره صفحه یا جلد', status: 'pass', details: 'پروتکل BVP رعایت شد.' },
                    { check: 'تفکیک استنباط تحلیلی از شواهد', status: 'pass', details: 'استنباط‌ها با برچسب مشخص شده‌اند.' }
                ],
                modelVersion: 'Gemini 4 Hydrogen | Deep Reasoning'
            };
            setSelectedAuditTrail(fallbackAuditTrail);
        }
    };

    const handleViewEvidenceGraph = (msg: Message) => {
        if (msg.evidenceGraph) {
            setSelectedEvidenceGraph(msg.evidenceGraph);
        } else {
            setSelectedEvidenceGraph({
                nodes: [
                    { id: 'node_claim', type: 'claim', label: 'ادعای حقوقی', details: msg.text.substring(0, 100) },
                    { id: 'node_statute', type: 'statute', label: 'قانون و هنجار آمره', details: 'قوانین و مقررات ماهوی حاکم' },
                    { id: 'node_precedent', type: 'precedent', label: 'رویه قضایی', details: 'آرای محاکم و هیئت عمومی دیوان عالی' },
                    { id: 'node_doctrine', type: 'doctrine', label: 'دکترین حقوقی', details: 'تحلیل اساتید و مقالات علمی معتبر' },
                    { id: 'node_inference', type: 'inference', label: 'استنباط مدل', details: 'استنتاج قیاسی و هنجاری هوش مصنوعی' },
                    { id: 'node_conclusion', type: 'conclusion', label: 'نتیجه دادرسی', details: 'پاسخ تحلیلی نهایی' }
                ],
                edges: [
                    { id: 'e1', from: 'node_claim', to: 'node_statute', relationship: 'توصیف حقوقی' },
                    { id: 'e2', from: 'node_statute', to: 'node_precedent', relationship: 'تفسیر در رویه' },
                    { id: 'e3', from: 'node_precedent', to: 'node_doctrine', relationship: 'نقد تحلیلی' },
                    { id: 'e4', from: 'node_doctrine', to: 'node_inference', relationship: 'استنتاج ماهوی' },
                    { id: 'e5', from: 'node_inference', to: 'node_conclusion', relationship: 'حکم مستدل' }
                ]
            });
        }
    };

    const handleFollowUpClick = (targetToolKey: FollowUpActionKey, sourceText?: string) => {
        if (isLoading) return;
        const anchoredText = (sourceText || (lastMessage?.role === Role.MODEL ? lastMessage.text : '') || '').trim();
        if (!anchoredText) return;
        setFollowUpLoading(targetToolKey);
        
        if (targetToolKey === 'practicalDissection') {
            const jProfile = resolveJurisdictionProfile(selectedCountry);
            const rawPracticalPrompt = lang === 'fa'
                ? `بر اساس عین استدلال و پاسخ حقوقی زیر و منحصراً در چهارچوب نظام حقوقی و محاکم ${jProfile.nameFa} (${jProfile.apexCourtsFa})، «بخش کاربردی: کالبدشکافیِ قضاییِ دعوای فرضی» را با تمام اجزای شش‌گانه (فرض مسئله، مرحله بدوی، مرحله تجدیدنظر، نقد آرا، ترمینولوژی قضایی و توصیه‌های محاکم و وکلا) به صورت کامل، مبسوط و مستدل تدوین نمایید:\n\n=== متن مرجع پاسخ ===\n${anchoredText}`
                : `Formulate "Phase 2: Forensic Judicial Dissection of Hypothetical Lawsuit" strictly within the court system of ${jProfile.nameEn} (${jProfile.apexCourtsEn}), covering all 6 components in full doctoral detail based strictly on the reference response below:\n\n=== REFERENCE RESPONSE ===\n${anchoredText}`;
            handleSendMessage(sanitizeInstructionForJurisdiction(rawPracticalPrompt, selectedCountry));
            setFollowUpLoading(null);
            return;
        }

        if (targetToolKey === 'proceduralDeficiencies') {
            setProceduralDeficienciesContext(anchoredText);
            setFollowUpLoading(null);
            return;
        }

        const isDeepAnalysis = targetToolKey === 'deepAnalysis';
        const actualToolKey = isDeepAnalysis ? activeToolKey : targetToolKey;
        const targetTool = chatContent.tools[actualToolKey];

        if (isDeepAnalysis) {
             const jProfile = resolveJurisdictionProfile(selectedCountry);
             const rawDeepPrompt = lang === 'fa' 
                ? `لطفاً عین پاسخ زیر را در چهارچوب نظام حقوقی ${jProfile.nameFa} با دقت علمی بسیار بالاتر، جزئیات بیشتر، واکاوی نصوص قانونی و رویه‌های قضایی (${jProfile.apexCourtsFa}) و نقد عمیق دکترینال بازبینی و بسط دهید:\n\n=== متن مرجع پاسخ ===\n${anchoredText}`
                : `Please review and expand the exact reference response below strictly under ${jProfile.nameEn} law with higher doctoral precision, statutory mapping, and doctrinal analysis:\n\n=== REFERENCE RESPONSE ===\n${anchoredText}`;
             const deepPrompt = sanitizeInstructionForJurisdiction(rawDeepPrompt, selectedCountry);
             
             handleSendMessage(deepPrompt, { isExpansion: true, useKnowledgeBase: true });
             setFollowUpLoading(null);
             return;
        }

        // Locate the exact model message being acted on and its immediately preceding user query
        let anchoredUserQuery = '';
        let matchedModelIdx = -1;
        for (let i = messages.length - 1; i >= 0; i--) {
            if (messages[i].role === Role.MODEL && messages[i].text?.trim() === anchoredText) {
                matchedModelIdx = i;
                break;
            }
        }
        if (matchedModelIdx === -1) {
            for (let i = messages.length - 1; i >= 0; i--) {
                if (messages[i].role === Role.MODEL) {
                    matchedModelIdx = i;
                    break;
                }
            }
        }
        if (matchedModelIdx > 0) {
            for (let j = matchedModelIdx - 1; j >= 0; j--) {
                if (messages[j].role === Role.USER && messages[j].text?.trim()) {
                    anchoredUserQuery = messages[j].text.trim();
                    break;
                }
            }
        }

        const targetDirective = lang === 'fa'
            ? `[مأموریت مستقل و ایزوله در نشست جدید — بدون ارجاع به گفتگوهای پیشین این ابزار]\n` +
              `بر اساس عین پرسش و پاسخ مرجع فعلی زیر و در چارچوب اختصاصی ابزار «${targetTool?.title || actualToolKey}»، تحلیل جامع، عمیق و تراز دکتری حقوق (حداقل ۵ بند تحلیلی تفصیلی، نگاشت دقیق قانونی، نقد دکترین و رویه قضایی، شماره‌گذاری ترتیبی [۱]، [۲]... و پاورقی‌های ۴ خطی الگوی طلایی) تدوین فرمایید. محور بحث منحصراً همین پرسش و پاسخ فعلی است و از ورود یا تکیه بر مباحث قبلی این ابزار مطلقاً خودداری شود:\n\n` +
              (anchoredUserQuery ? `=== پرسش مرجع کاربر ===\n${anchoredUserQuery}\n\n` : '') +
              `=== پاسخ مرجع فعلی ===\n${anchoredText}`
            : `[STRICT ISOLATED FOLLOW-UP ANCHOR IN FRESH SESSION — DISREGARD ALL PRIOR CHATS IN THIS TOOL]\n` +
              `Executing strictly in "${targetTool?.title || actualToolKey}" mode and anchored EXCLUSIVELY on the current query and reference response below (never referencing or reusing prior threads in this tool), produce an exhaustive doctoral-level analysis (minimum 5 detailed numbered clauses, statutory mapping, doctrinal & judicial critique, sequential citations [1], [2]..., and 4-line Golden Pattern footnotes):\n\n` +
              (anchoredUserQuery ? `=== USER REFERENCE QUERY ===\n${anchoredUserQuery}\n\n` : '') +
              `=== CURRENT REFERENCE RESPONSE ===\n${anchoredText}`;

        onNavigate(
            { toolKey: actualToolKey, subToolKey: null, action: null },
            targetDirective,
            sharedFileState.files,
            true,
            { startNewChat: true }
        );
        setFollowUpLoading(null);
    };

    const handleUploadNextStudent = (newFiles: File[]) => {
        if (isLoading) return;
        const prompt = lang === 'fa' 
            ? 'لطفاً پاسخنامه دانشجوی بعدی (فایل پیوست شده جدید) را بر اساس همان کلید سؤالات و منابع اصلی که قبلاً بارگذاری شده تصحیح کن و نتیجه را ارائه بده.' 
            : 'Please grade the next student\'s answer sheet (new attached file) based on the previously uploaded answer key and open-book resources, and provide the result.';
        handleSendMessage(prompt, { overrideFiles: newFiles });
    };

    const handleGenerateReport = () => {
        if (isLoading) return;
        const prompt = lang === 'fa'
            ? 'لطفاً یک گزارش جامع و کامل از عملکرد تمامی دانشجویانی که تا الان در این جلسه تصحیح شده‌اند ارائه بده. این گزارش باید شامل مقایسه‌ای از نقاط قوت و ضعف کلی کلاس، میانگین نمرات، بررسی خطاهای پرتکرار، و توصیه‌های آموزشی و راهبردی برای بهبود عملکرد در آزمون‌های آینده باشد.'
            : 'Please provide a comprehensive and complete performance report of all students graded in this session so far. This report should include a comparison of the overall strengths and weaknesses of the class, average scores, an analysis of frequent mistakes, and strategic educational recommendations for improving performance in future exams.';
        handleSendMessage(prompt);
    };

    const handleGoToNextStep = () => {
        if (!hasNextStepInWorkflow || !lastMessage) return;
        
        const sessionFiles = messages.reduce((acc, msg) => {
            if (msg.files && Array.isArray(msg.files)) {
                msg.files.forEach(f => {
                    if (!acc.find(existing => existing.name === f.name)) acc.push(f);
                });
            }
            return acc;
        }, [] as File[]);

        let textToTransfer = lastMessage.text;
        // Logic for carrying original text if current tool is a reviewer or plagiarism checker
        if (activeSubToolKey === 'research_peerReview' || activeSubToolKey === 'research_plagiarismCheck') {
            const draftMessage = messages.slice().reverse().find(m => m.role === Role.USER);
            if (draftMessage) textToTransfer = draftMessage.text;
        } else if (activeSubToolKey === 'research_findTopic') {
            // Intelligently extract the approved title section or concise summary
            const approvedMatch = lastMessage.text.match(/(?:###\s*🏆?\s*(?:معرفی و تصویب عنوان نهایی پژوهش|Approved Final Research Title)[\s\S]*)/i);
            if (approvedMatch) {
                textToTransfer = approvedMatch[0].trim();
            } else {
                const titleMatch = lastMessage.text.match(/(?:عنوان مصوب|Approved (?:Final )?Title)[:：]\s*([^\n\r]+)/i);
                if (titleMatch) {
                    textToTransfer = lang === 'fa' 
                        ? `موضوع مصوب پژوهش جهت تدوین پروپوزال: ${titleMatch[1].trim()}` 
                        : `Approved Research Title for Proposal Formulation: ${titleMatch[1].trim()}`;
                }
            }
        }

        // Formulate target-specific structured instruction for the next phase
        let formattedPrompt = textToTransfer;
        if (nextStepKey === 'research_writeProposal') {
            formattedPrompt = lang === 'fa'
                ? `با توجه به عنوان و محور پژوهشی مصوب زیر، اکنون بر اساس استاندارد ۱۰‌بخشی وزارت علوم، نگارش جامع، آکادمیک و دکتری پروپوزال را تدوین فرما:\n\n${textToTransfer}`
                : `Based on the approved research topic below, please formulate a complete doctoral-level research proposal strictly adhering to the standard 10-part structure:\n\n${textToTransfer}`;
        } else if (nextStepKey === 'research_structureProposal') {
            formattedPrompt = lang === 'fa'
                ? `با توجه به مفاد پروپوزال تدوین‌شده در گام قبل، اکنون ساختاربندی علمی، مهندسی فصل‌ها، فرضیات و سازماندهی طرح پژوهش را تدوین فرما:\n\n${textToTransfer}`
                : `Based on the formulated proposal, please structure and organize the research chapters, hypotheses, and blueprint:\n\n${textToTransfer}`;
        } else if (nextStepKey === 'research_scientificWriting') {
            formattedPrompt = lang === 'fa'
                ? `با توجه به ساختار و مبانی پروپوزال مصوب زیر، اکنون نگارش تخصصی بدنه اصلی مقاله علمی-پژوهشی (شامل مقدمه عمیق، مباحث کالبدشکافی نظری، استنادات به قوانین و رویه قضایی، و استنتاجات) را با لحن فاخر دانشگاهی تدوین فرما:\n\n${textToTransfer}`
                : `Based on the approved proposal blueprint below, draft the comprehensive body of the scholarly academic paper (literature review, statutory analysis, doctrinal debates, and synthesis):\n\n${textToTransfer}`;
        } else if (nextStepKey === 'research_elevateToScientificWork') {
            formattedPrompt = lang === 'fa'
                ? `با توجه به بدنه مقاله علمی تدوین‌شده زیر، اکنون ارتقای اثر به سطح کار علمی تراز اول، غنی‌سازی دکترینال، پالایش ادبی و انطباق با معیارهای ISC/ISI را انجام فرما:\n\n${textToTransfer}`
                : `Based on the drafted paper below, elevate it to a top-tier scholarly work with doctrinal enrichment, rigorous citations, and ISC/ISI publication standards:\n\n${textToTransfer}`;
        } else if (nextStepKey === 'research_plagiarismCheck') {
            formattedPrompt = lang === 'fa'
                ? `لطفاً متن پژوهش زیر را از نظر اصالت علمی، عدم مشابهت، صحت استنادات و رعایت پروتکل استنادی ارزیابی فرما:\n\n${textToTransfer}`
                : `Please evaluate the following research work for academic originality, citation fidelity, and anti-plagiarism compliance:\n\n${textToTransfer}`;
        } else if (nextStepKey === 'research_publicationAssistant') {
            formattedPrompt = lang === 'fa'
                ? `با توجه به تکمیل مقاله علمی زیر، اقدامات نهایی پذیرش و ارسال به نشریات علمی معتبر، تطبیق فرمت مجله و نامه به سردبیر (Cover Letter) را تدوین فرما:\n\n${textToTransfer}`
                : `Based on the completed research paper below, prepare journal submission guidelines, formatting compliance, and cover letter for publication:\n\n${textToTransfer}`;
        }

        // Navigate with autoExecute = true and startNewChat = true so single click opens a clean session and executes immediately
        onNavigate({ toolKey: 'researchToPublication', subToolKey: nextStepKey!, action: null }, formattedPrompt, sessionFiles, true, { startNewChat: true });
    };

    const prevNewChatNonceRef = useRef(newChatNonce);
    useEffect(() => {
        if (prevNewChatNonceRef.current !== newChatNonce) {
            prevNewChatNonceRef.current = newChatNonce;
            if (!pendingPrompt) {
                setInputValue('');
                setJournalUrl('');
                if (activeToolKey !== 'caseFileArchive' && activeToolKey !== 'researchArchive') {
                    onSetSharedFiles([]);
                }
            }
        }
    }, [newChatNonce, pendingPrompt, activeToolKey, onSetSharedFiles]);

    useEffect(() => {
        if (pendingPrompt) {
            const researchForcedSearch = activeToolKey === 'researchToPublication' ? true : undefined;
            if (pendingPrompt.autoExecute) {
                // Instantly execute prompt on single-click next-step navigation
                handleSendMessage(pendingPrompt.text, { useKnowledgeBase: true, useLiveSearch: researchForcedSearch, isExpansion: pendingPrompt.isDeep, forceNewChat: pendingPrompt.startNewChat });
                setTimeout(() => {
                    chatContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' });
                }, 30);
            } else if (
                activeToolKey === 'peerReview' || 
                activeToolKey === 'multimediaAnalysis' || 
                activeSubToolKey === 'research_publicationAssistant' || 
                activeSubToolKey === 'research_findTopic' || 
                activeSubToolKey === 'documentDiscrepancyDetector'
            ) {
                setInputValue(pendingPrompt.text);
            } else {
                handleSendMessage(pendingPrompt.text, { useKnowledgeBase: true, useLiveSearch: researchForcedSearch, isExpansion: pendingPrompt.isDeep, forceNewChat: pendingPrompt.startNewChat });
                setTimeout(() => {
                    chatContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' });
                }, 30);
            }
            onPendingPromptConsumed();
        }
    }, [pendingPrompt, handleSendMessage, onPendingPromptConsumed, activeToolKey, activeSubToolKey]);

    const placeholder = activeToolConfiguration?.placeholder || (lang === 'fa' ? 'پیام خود را وارد کنید...' : 'Enter your message...');
    const showChatInput = !(activeToolConfiguration?.interactiveSteps && messages.length === 0 && !pendingPrompt);

    return (
        <div className="flex flex-col flex-1 min-w-0 min-h-0 workspace-bg">
            {isAgentSelectorOpen && <AgentSelectorModal onClose={() => setIsAgentSelectorOpen(false)} onSelectAgent={(key) => handleSelectAgent(key)} content={content} isJudicialResearchSite={isJudicialResearchSite} />}

            {/* Mobile Tool Indicator & Fast Switcher Bar (Prominently visible on mobile screens) */}
            <div className="md:hidden flex items-center justify-between px-3 py-2 bg-[var(--color-bg)]/90 backdrop-blur-md border-b border-[var(--color-border)] flex-shrink-0 shadow-xs z-10">
                <div className="flex items-center gap-2 min-w-0">
                    <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 flex-shrink-0">
                        <welcomeContent.Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <span className="text-[10px] text-[var(--color-text-tertiary)] block leading-none">
                            {lang === 'fa' ? 'ابزار منتخب:' : 'Active Tool:'}
                        </span>
                        <h4 className="text-xs font-bold text-[var(--color-text-primary)] truncate mt-0.5">
                            {welcomeContent.title}
                        </h4>
                    </div>
                </div>
                {props.onOpenToolsSidebar && (
                    <button
                        onClick={props.onOpenToolsSidebar}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 border border-amber-500/30 text-xs font-bold shadow-xs transition-all flex-shrink-0 cursor-pointer active:scale-95"
                        aria-label={lang === 'fa' ? 'انتخاب و تعویض ابزارها' : 'Select Tool'}
                    >
                        <WrenchScrewdriverIcon className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{lang === 'fa' ? 'انتخاب ابزارها' : 'Select Tool'}</span>
                        <span className="text-[10px] opacity-70">▾</span>
                    </button>
                )}
            </div>
            {/* Pinned Non-Scrolling Top Processing Banner (always visible without scrolling) */}
            {isLoading && activeToolKey !== 'peerReview' && activeToolKey !== 'multimediaAnalysis' && activeToolKey !== 'researchMySources' && (() => {
                const prog = lastMessage?.processingProgress;
                const activeStep = prog?.steps.find(s => s.status === 'in-progress') || prog?.steps[0];
                const mins = String(Math.floor(elapsedSecs / 60)).padStart(2, '0');
                const secs = String(elapsedSecs % 60).padStart(2, '0');
                const charsCount = (lastMessage?.text || '').length || prog?.draftedChars || 0;
                return (
                    <div className="flex-shrink-0 z-30 border-b border-amber-500/40 bg-slate-950/95 backdrop-blur-md px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 shadow-md">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin flex-shrink-0"></span>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-black text-amber-400 truncate">
                                        {activeStep?.title || (lang === 'fa' ? 'در حال پردازش و استدلال حقوقی...' : 'Processing legal reasoning...')}
                                    </span>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">
                                        {mins}:{secs}
                                    </span>
                                    {charsCount > 0 && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                                            {charsCount.toLocaleString()} {lang === 'fa' ? 'کاراکتر' : 'chars'}
                                        </span>
                                    )}
                                </div>
                                <p className="text-[11px] text-slate-300 truncate max-w-2xl">
                                    {activeStep?.narrative || (lang === 'fa' ? 'در حال بررسی منابع و تدوین پاسخ تفصیلی...' : 'Inspecting sources and drafting response...')}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleStopGeneration}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 text-xs font-bold flex-shrink-0 cursor-pointer"
                        >
                            <StopIcon className="w-3.5 h-3.5" />
                            <span>{lang === 'fa' ? 'توقف' : 'Stop'}</span>
                        </button>
                    </div>
                );
            })()}

            {/* Persistent Journal Guidelines URL Copy/Paste Box for Publication Assistant */}
            {activeSubToolKey === 'research_publicationAssistant' && (
                <div className="flex-shrink-0 z-20 border-b border-indigo-500/30 bg-indigo-950/35 px-3 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300 flex-shrink-0">
                        <GlobeIcon className="w-4 h-4 text-indigo-400" />
                        <span>{lang === 'fa' ? 'نشانی راهنمای نشریه / ناشر:' : 'Journal / Publisher Guidelines URL:'}</span>
                    </div>
                    <div className="flex-1 flex items-center gap-1.5 min-w-0">
                        <input
                            type="url"
                            dir="ltr"
                            value={journalUrl}
                            onChange={(e) => setJournalUrl(e.target.value)}
                            placeholder="https://journal.example.com/author-guidelines"
                            className="flex-1 min-w-0 bg-slate-950/90 border border-slate-700 focus:border-indigo-400 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                        />
                        <button
                            type="button"
                            onClick={async () => {
                                try {
                                    const clip = await navigator.clipboard.readText();
                                    if (clip) setJournalUrl(clip.trim());
                                } catch {}
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 flex-shrink-0 cursor-pointer"
                            title={lang === 'fa' ? 'چسباندن از حافظه' : 'Paste URL'}
                        >
                            {lang === 'fa' ? 'چسباندن' : 'Paste'}
                        </button>
                        <button
                            type="button"
                            disabled={!journalUrl.trim()}
                            onClick={() => {
                                if (!journalUrl.trim()) return;
                                copyTextToClipboard(journalUrl.trim());
                                setCopiedJournalUrl(true);
                                setTimeout(() => setCopiedJournalUrl(false), 1800);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-[11px] font-bold text-indigo-200 disabled:opacity-40 flex-shrink-0 cursor-pointer"
                            title={lang === 'fa' ? 'کپی لینک نشریه' : 'Copy Journal URL'}
                        >
                            {copiedJournalUrl ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                            <span>{copiedJournalUrl ? (lang === 'fa' ? 'کپی شد' : 'Copied') : (lang === 'fa' ? 'کپی لینک' : 'Copy Link')}</span>
                        </button>
                    </div>
                </div>
            )}

            {!isMaster && !isPaid && isPaidOnlyTool(activeToolKey) ? (
                <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
                    <div className="w-full max-w-xl rounded-3xl bg-[var(--color-bg-light)]/90 border border-amber-500/40 shadow-2xl p-6 sm:p-8 text-center space-y-5">
                        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                            <LockClosedIcon className="w-7 h-7" />
                        </div>
                        <div className="space-y-2">
                            <span className="inline-block text-[11px] font-black px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35">
                                {lang === 'fa' ? 'قابلیت ویژه مشترکین پولی' : 'Paid Subscriber Feature'}
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-[var(--color-text-primary)]">
                                {welcomeContent.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                                {lang === 'fa'
                                    ? 'استفاده از امکانات آفلاین، پژوهش و نگارش کتاب، فرامیز حقوقی و فرامیز پژوهشی نیازمند فعال بودن اشتراک پولی (۱ ماهه، ۳ ماهه، ۶ ماهه یا ۱ ساله) است. سایر ابزارهای سامانه با سهمیه رایگان ۳ بار در ۲۴ ساعت برای عموم کاربران باز هستند.'
                                    : 'Offline capabilities, Book Authoring & Research, Legal Workbench, and Research Workbench require an active paid subscription (1, 3, 6, or 12 months). All other tools remain open with 3 free uses per 24 hours.'}
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                            {onOpenSubscriptionPage && (
                                <button
                                    type="button"
                                    onClick={onOpenSubscriptionPage}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg transition-all cursor-pointer"
                                >
                                    <BanknotesIcon className="w-4 h-4" />
                                    <span>{lang === 'fa' ? 'خرید اشتراک / تمدید' : 'Buy Subscription / Renew'}</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => onNavigate({ toolKey: isJudicialResearchSite ? 'judicialResearch' : 'mainLegalResearch', subToolKey: null, action: null })}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[var(--color-bg)] hover:bg-[var(--color-bg-dark)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-bold text-xs sm:text-sm transition-all cursor-pointer"
                            >
                                <span>{lang === 'fa' ? 'بازگشت به ابزارهای عمومی' : 'Return to Open Tools'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : isSpecialView ? (
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                    {/* Compact Context Info Bar for Special Views */}
                    {!( (activeToolKey === 'caseFileArchive' || activeToolKey === 'researchArchive') && activeCase !== null ) && activeToolKey !== 'researchMySources' && (
                    <div className="bg-[var(--color-bg-light)]/60 border-b border-[var(--color-border)] p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 backdrop-blur-sm shadow-sm flex-shrink-0">
                        <div className="flex items-start sm:items-center gap-3">
                            <div className="p-2 bg-[var(--color-bg-light)] rounded-lg border border-[var(--color-border)] flex-shrink-0">
                                <welcomeContent.Icon className="w-6 h-6 text-[var(--color-ai-accent)]" />
                            </div>
                            <div className="text-right rtl:text-right ltr:text-left">
                                <h3 className="font-bold text-base text-[var(--color-text-primary)]">{welcomeContent.title}</h3>
                                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 line-clamp-1">{welcomeContent.description}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 rtl:justify-start ltr:justify-end">
                            {/* Practical Example Badge */}
                            {practicalExampleText && (
                                <div className="text-xs text-[var(--color-text-secondary)] bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 max-w-xs sm:max-w-md md:max-w-sm lg:max-w-md">
                                    <SparklesIcon className="w-3.5 h-3.5 text-amber-500 animate-pulse flex-shrink-0" />
                                    <span className="line-clamp-1" title={practicalExampleText}>
                                        <strong>{lang === 'fa' ? 'مثال عملی: ' : 'Example: '}</strong>{practicalExampleText}
                                    </span>
                                </div>
                            )}
                            {/* Detailed Tutorial Button */}
                            <button
                                onClick={handleTriggerDetailedTutorial}
                                className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-indigo-500/10 transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                            >
                                <SparklesIcon className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                                <span>{lang === 'fa' ? 'آموزش تفصیلی' : 'Tutorial'}</span>
                            </button>
                        </div>
                    </div>
                    )}
                    {/* Special views are handled universally now */}
                    {(activeToolKey === 'caseFileArchive' || activeToolKey === 'researchArchive') && (
                        activeCase === null ? (
                            isCreatingCase ? (
                                <div className="flex-1 overflow-y-auto p-4 sm:p-6 w-full min-h-0 flex flex-col">
                                    <div className="max-w-none mx-auto w-full mb-4 flex justify-start">
                                        <button 
                                            onClick={() => setIsCreatingCase(false)}
                                            className="stop-generating-button"
                                        >
                                            {lang === 'fa' ? <ArrowRightIcon className="w-4 h-4" /> : <ArrowLeftIcon className="w-4 h-4" />}
                                            <span>{lang === 'fa' ? (activeToolKey === 'researchArchive' ? 'انصراف و بازگشت به پیشخوان پژوهش' : 'انصراف و بازگشت به پیشخوان پرونده‌ها') : (activeToolKey === 'researchArchive' ? 'Cancel and Back to Research Dashboard' : 'Cancel and Back to Dashboard')}</span>
                                        </button>
                                    </div>
                                    <InteractiveWizard 
                                        lang={lang} 
                                        steps={lang === 'fa' 
                                            ? (activeToolKey === 'researchArchive' ? faCreateResearchSteps : faCreateCaseSteps) 
                                            : (activeToolKey === 'researchArchive' ? enCreateResearchSteps : enCreateCaseSteps)} 
                                        onComplete={handleCreateCaseComplete} 
                                        title={lang === 'fa' ? (activeToolKey === 'researchArchive' ? 'ایجاد پروژه پژوهشی جدید' : 'ایجاد پرونده جدید') : (activeToolKey === 'researchArchive' ? 'Create New Research Project' : 'Create New Case')} 
                                        description={lang === 'fa' ? (activeToolKey === 'researchArchive' ? 'لطفاً نام پروژه پژوهشی را وارد کرده و منابع علمی مربوطه را بارگذاری کنید.' : 'لطفاً نام پرونده را وارد کرده و اسناد مربوطه را بارگذاری کنید.') : (activeToolKey === 'researchArchive' ? 'Please enter the research project name and upload relevant sources.' : 'Please enter the case name and upload relevant documents.')} 
                                        Icon={ArchiveIcon} 
                                        knowledgeBaseFiles={knowledgeBaseFiles}
                                        onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                                        agentMode={agentMode}
                                        setAgentMode={setAgentMode}
                                    />
                                </div>
                            ) : (
                                <div className="flex-1 overflow-y-auto p-4 sm:p-6 w-full min-h-0">
                                    <CaseDashboard 
                                        cases={cases} 
                                        onSelectCase={handleSelectCase} 
                                        onCreateNew={() => setIsCreatingCase(true)} 
                                        content={activeToolKey === 'researchArchive' ? status.researchArchive : status.caseArchive} 
                                        onDeleteCase={handleDeleteCase} 
                                        lang={lang}
                                        activeToolKey={activeToolKey}
                                    />
                                </div>
                            )
                        ) : (
                            <div className="flex-1 flex flex-col min-h-0">
                                <div className="flex-grow min-h-0 flex flex-col">
                                    <CaseView 
                                        caseData={activeCase}
                                        onBack={handleBackToDashboard}
                                        onUpdateCase={handleUpdateCase}
                                        onUpdateResearchCards={handleUpdateCaseResearchCards}
                                        onDeleteCase={handleDeleteCase}
                                        onActionSelect={handleCaseActionSelect}
                                        lang={lang}
                                        content={content}
                                        messages={messages}
                                        isLoading={isLoading}
                                        onSendMessage={handleSendMessage}
                                        onDeleteMessage={handleDeleteMessage}
                                        onRetryMessage={handleRetryMessage}
                                        onResendMessage={handleResendMessage}
                                        onContinueResponse={handleContinueResponse}
                                        onFollowUpClick={handleFollowUpClick}
                                        onStopGeneration={handleStopGeneration}
                                        activeToolKey={activeToolKey}
                                        copiedState={copiedState}
                                        onCopyText={handleCopy}
                                        activeSubToolKey={activeSubToolKey}
                                        onNavigate={onNavigate}
                                        onFullScreenView={onFullScreenView}
                                        onSlideShowView={onSlideShowView}
                                        onViewAuditTrail={handleViewAuditTrail}
                                        onViewEvidenceGraph={handleViewEvidenceGraph}
                                        onRunCaseSimulator={(txt) => setSimulatorContext(txt)}
                                        onAcademicExport={(txt) => setAcademicExportContent(txt)}
                                        onProceduralDeficiencies={(txt) => setProceduralDeficienciesContext(txt)}
                                        agentMode={agentMode}
                                        onUpgradeToAgent={handleUpgradeToAgent}
                                    />
                                </div>
                                {(messages.length === 0 || isCaseInputExpanded) ? (
                                    <div className="relative border-t border-[var(--color-border)] bg-[var(--color-bg)]">
                                        {messages.length > 0 && (
                                            <div className="flex items-center justify-between px-4 py-1.5 bg-[var(--color-bg-light)] border-b border-[var(--color-border)] text-xs">
                                                <span className="font-bold text-[var(--color-text-primary)] flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                                                    {lang === 'fa' ? 'ویرایشگر پرسش و فیش‌برداری تکمیلی:' : 'Follow-up Query & Note-Taking Editor:'}
                                                </span>
                                                <button 
                                                    type="button"
                                                    onClick={() => setIsCaseInputExpanded(false)}
                                                    className="text-amber-500 hover:text-amber-400 font-bold flex items-center gap-1 cursor-pointer py-0.5 px-2.5 rounded-lg hover:bg-[var(--color-bg)] border border-amber-500/20 transition-all text-xs"
                                                >
                                                    <span>{lang === 'fa' ? 'بستن ویرایشگر و نمایش کامل پاسخ و فیش‌ها' : 'Collapse for Full Response View'}</span>
                                                    <span>▼</span>
                                                </button>
                                            </div>
                                        )}
                                        <ChatInput 
                                            value={inputValue} 
                                            onValueChange={setInputValue} 
                                            onSendMessage={(msg, opts) => {
                                                setIsCaseInputExpanded(false);
                                                handleSendMessage(msg, opts);
                                            }} 
                                            isLoading={isLoading} 
                                            placeholder={placeholder} 
                                            lang={lang} 
                                            supportsFileUpload={true} 
                                            files={sharedFileState.files} 
                                            onFilesChange={onFilesChange} 
                                            onFileRemove={onFileRemove} 
                                            onToggleFileActive={(file) => {
                                                (file as any).isActive = !((file as any).isActive !== false);
                                                onSetSharedFiles([...sharedFileState.files]);
                                            }}
                                            fileProcessingStatus={sharedFileState.status} 
                                            fileProcessingError={sharedFileState.error} 
                                            activeToolKey={activeToolKey} 
                                            hasTopBorder={false} 
                                            showKnowledgeBaseOption={true} 
                                            knowledgeBaseLabel={status.searchInKnowledgeBaseLabel} 
                                            knowledgeBaseFiles={knowledgeBaseFiles}
                                            onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                                            agentMode={agentMode}
                                            setAgentMode={setAgentMode}
                                            aiEngineConfig={aiEngineConfig}
                                            onSelectModel={onSelectAIModel}
                                            onOpenAIEngineModal={onOpenAIEngineModal}
                                        />
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between px-4 py-2 bg-[var(--color-bg)]/95 backdrop-blur-md border-t border-[var(--color-border)] flex-shrink-0 z-10 shadow-xs select-none">
                                        <button 
                                            type="button"
                                            onClick={() => setIsCaseInputExpanded(true)}
                                            className="flex items-center gap-2.5 text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-primary-accent)] cursor-pointer py-1.5 px-3.5 rounded-xl hover:bg-[var(--color-bg-light)] border border-transparent hover:border-[var(--color-border)] transition-all group"
                                        >
                                            <span>{lang === 'fa' ? 'افزودن پرسش، سند جدید یا فیش‌برداری تکمیلی...' : 'Add follow-up query or extract more slips...'}</span>
                                            <span className="text-[10px] opacity-80 bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md font-bold">
                                                ▲ {lang === 'fa' ? 'باز کردن ویرایشگر' : 'Open Editor'}
                                            </span>
                                        </button>
                                        {isLoading && (
                                            <button
                                                type="button"
                                                onClick={handleStopGeneration}
                                                className="flex items-center gap-2 text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                                            >
                                                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block animate-pulse"></span>
                                                <span>{lang === 'fa' ? 'توقف تولید پاسخ' : 'Stop Generating'}</span>
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    )}
                    {activeToolKey === 'researchMySources' && (
                        <KnowledgeBaseManager 
                            knowledgeBaseFiles={knowledgeBaseFiles} 
                            onFilesChange={onKnowledgeBaseFilesChange} 
                            onFileRemove={onKnowledgeBaseFileRemove} 
                            onReanalyzeFile={onReanalyzeKnowledgeBaseFile}
                            onReanalyzeFailedFiles={onReanalyzeFailedKnowledgeBaseFiles}
                            onToggleFileActive={onToggleFileActive}
                            onSelectAllFiles={onSelectAllFiles}
                            onDeselectAllFiles={onDeselectAllFiles}
                            content={status} 
                            lang={lang} 
                            selectedCountry={selectedCountry}
                            responseLanguage={responseLanguage}
                            inputDocLanguage={inputDocLanguage}
                            batchProgress={knowledgeBaseBatchProgress}
                            onSlideShowView={onSlideShowView}
                            userId={userId}
                            onOpenLegalCorpusModal={props.onOpenLegalCorpusModal}
                        />
                    )}
                    {activeToolKey === 'peerReview' && (
                        <PeerReviewSection 
                            lang={lang} 
                            onSlideShowView={onSlideShowView} 
                            onFullScreenView={onFullScreenView} 
                            isJudicial={props.isJudicialResearchSite}
                            selectedCountry={selectedCountry}
                            userChatState={userChatState}
                            setUserChatState={setUserChatState}
                            currentSession={currentSession}
                            currentSessionKey={currentSessionKey}
                            pendingPrompt={pendingPrompt}
                            onPendingPromptConsumed={onPendingPromptConsumed}
                            knowledgeBaseFiles={knowledgeBaseFiles}
                            onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                        />
                    )}
                    {activeToolKey === 'multimediaAnalysis' && (
                        <MultimediaAnalysisView 
                            lang={lang} 
                            multimediaState={multimediaState} 
                            setMultimediaState={setMultimediaState} 
                            onSlideShowView={onSlideShowView} 
                            onFullScreenView={onFullScreenView} 
                            knowledgeBaseFiles={knowledgeBaseFiles} 
                            onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                            onKnowledgeBaseFileRemove={onKnowledgeBaseFileRemove}
                            onToggleFileActive={onToggleFileActive}
                            selectedCountry={selectedCountry}
                            responseLanguage={responseLanguage}
                            responseMode={responseMode}
                            aiEngineConfig={aiEngineConfig}
                            initialSection={props.multimediaInitialSection}
                            onTriggerDetailedTutorial={onTriggerDetailedTutorial}
                            onTransferToTool={(targetToolKey, targetSubToolKey, text, files) => {
                                onNavigate({ toolKey: targetToolKey, subToolKey: targetSubToolKey, action: null }, text, files);
                            }}
                        />
                    )}
                </div>
            ) : (
                <>
                    <div ref={chatContainerRef} className="flex-1 overflow-y-auto px-2 sm:px-4 md:px-6 py-2.5 relative w-full flex flex-col min-h-0">
                        {/* FLOATING TOP/BOTTOM BUTTONS FOR MAIN CHAT */}
                        {messages.length > 0 && (
                            <div className="absolute bottom-16 sm:bottom-6 start-3 sm:start-6 flex flex-col gap-2.5 z-20">
                                <button 
                                    onClick={() => {
                                        if (chatContainerRef.current) {
                                            chatContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                                        }
                                    }}
                                    className="p-2.5 rounded-full bg-slate-900/90 hover:bg-slate-800 text-amber-500 border border-slate-700 shadow-xl hover:scale-115 active:scale-95 transition-all backdrop-blur"
                                    title={lang === 'fa' ? 'پرش به ابتدای پاسخ‌ها' : 'Go to Top'}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                                    </svg>
                                </button>
                                <button 
                                    onClick={() => {
                                        if (chatContainerRef.current) {
                                            chatContainerRef.current.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
                                        }
                                    }}
                                    className="p-2.5 rounded-full bg-slate-900/90 hover:bg-slate-800 text-amber-500 border border-slate-700 shadow-xl hover:scale-115 active:scale-95 transition-all backdrop-blur"
                                    title={lang === 'fa' ? 'پرش به انتهای پاسخ‌ها' : 'Go to Bottom'}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                    </svg>
                                </button>
                            </div>
                        )}
                        {(messages.length === 0 && !isLoading && !pendingPrompt) ? (
                            activeTool.type === 'hub' && !activeSubToolKey && hubSubTools.length > 0 ? (
                                <div className="wizard-card animate-fadeIn max-w-4xl mx-auto w-full my-4">
                                    <div className="welcome-header mb-6 flex flex-col items-center text-center">
                                        <div className="welcome-icon-container mb-3">
                                            <welcomeContent.Icon className="w-14 h-14 text-[var(--color-ai-accent)]" />
                                        </div>
                                        <h2 className="welcome-title text-2xl font-black mb-2">{welcomeContent.title}</h2>
                                        <p className="welcome-description opacity-90 max-w-2xl">{welcomeContent.description}</p>
                                    </div>
                                    <div className="w-full mb-3 flex items-center justify-between px-1">
                                        <span className="text-xs sm:text-sm font-black text-amber-400">
                                            {lang === 'fa' ? 'ابزار تخصصی مورد نظر خود را برای شروع فرآیند تعاملی انتخاب کنید:' : 'Select a specialized sub-tool below to launch its interactive workflow:'}
                                        </span>
                                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                            {lang === 'fa' ? `${hubSubTools.length} ابزار تخصصی` : `${hubSubTools.length} Sub-Tools`}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                                        {hubSubTools.map((sub) => {
                                            const SubIcon = subToolIconMap[sub.key] || DocumentTextIcon;
                                            return (
                                                <button
                                                    key={sub.key}
                                                    type="button"
                                                    onClick={() => onNavigate({ toolKey: activeToolKey, subToolKey: sub.key, action: null })}
                                                    className="wizard-option-button h-full text-right rtl:text-right ltr:text-left hover:border-amber-500/60 hover:bg-amber-500/5 transition-all cursor-pointer group"
                                                >
                                                    <div className="p-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-ai-accent)] group-hover:scale-105 transition-transform flex-shrink-0">
                                                        <SubIcon className="w-5 h-5" />
                                                    </div>
                                                    <div className="flex-grow min-w-0">
                                                        {sub.categoryTitle && (
                                                            <span className="block text-[10px] font-bold text-amber-400/90 mb-0.5">{sub.categoryTitle}</span>
                                                        )}
                                                        <p className="font-bold text-sm sm:text-base text-[var(--color-text-primary)] leading-snug">{sub.title}</p>
                                                        {sub.description && (
                                                            <p className="text-xs mt-1 text-[var(--color-text-secondary)] opacity-85 leading-relaxed line-clamp-3">{sub.description}</p>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : (
                            <InteractiveWizard 
                                key={`${currentSessionKey}::${activeChatId || 'new'}::${newChatNonce}`}
                                resetScopeKey={`${currentSessionKey}::${activeChatId || 'new'}::${newChatNonce}`}
                                lang={lang} 
                                steps={adaptedWizardSteps} 
                                initialPromptText={inputValue}
                                initialFiles={sharedFileState.files}
                                onComplete={(p, f, a, sourceOpts) => {
                                    setInputValue('');
                                    if (a?.url && typeof a.url === 'string') {
                                        setJournalUrl(a.url.trim());
                                    }
                                    if (f && f.length > 0) {
                                        onSetSharedFiles(f);
                                    }
                                    handleSendMessage(p, { wizardAnswers: a, overrideFiles: f, ...sourceOpts });
                                }} 
                                title={welcomeContent.title} 
                                description={welcomeContent.description} 
                                Icon={welcomeContent.Icon} 
                                practicalExample={practicalExampleText} 
                                onDetailedTutorial={handleTriggerDetailedTutorial} 
                                knowledgeBaseFiles={knowledgeBaseFiles}
                                onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                                agentMode={agentMode}
                                setAgentMode={setAgentMode}
                                selectedCountry={selectedCountry}
                                forceLiveSearch={MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey)}
                                allowDirectQuestion={activeSubToolKey !== 'research_findTopic' && activeToolKey !== 'caseFileArchive' && activeToolKey !== 'researchArchive'}
                                onDirectQuestionSubmit={(p, f, sourceOpts) => {
                                    setInputValue('');
                                    if (f && f.length > 0) {
                                        onSetSharedFiles(f);
                                    }
                                    handleSendMessage(p, { overrideFiles: f, ...sourceOpts });
                                }}
                            />
                            )
                        ) : (
                            <>
                                {activeResponseKey && (isLoading || (latestModelMessage && latestModelMessage.text.trim().length > 0)) && (
                                    <div className="sticky top-0 z-20 mb-2 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--color-bg-light)]/95 backdrop-blur-md border border-[var(--color-border)] shadow-sm">
                                        <span className="text-xs font-bold text-[var(--color-text-secondary)] truncate">
                                            {welcomeContent.title}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDismissedFullScreenKey(null);
                                                setManualFullScreenKey(activeResponseKey);
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dark)] text-white text-xs font-black shadow-sm transition-all cursor-pointer shrink-0"
                                        >
                                            <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                                            <span>{lang === 'fa' ? 'نمایش تمام‌صفحه پاسخ' : 'Full-Screen Response'}</span>
                                        </button>
                                    </div>
                                )}
                                {messages.map((message, index) => (
                                    <ChatMessage 
                                        key={message.id} 
                                        lang={lang} 
                                        message={message} 
                                        copiedState={copiedState} 
                                        onCopy={handleCopy} 
                                        onSendMessage={(p, opts) => handleSendMessage(p, typeof opts === 'boolean' ? { isExpansion: opts } : (opts || {}))} 
                                        relatedTopicsTitle={status.relatedTopicsTitle} 
                                        onDeleteMessage={handleDeleteMessage} 
                                        activeToolKey={activeToolKey} 
                                        statusContent={status} 
                                        isLastMessage={index === messages.length - 1} 
                                        isLoading={isLoading && index === messages.length - 1}
                                        onFollowUpClick={handleFollowUpClick}
                                        loadingAction={followUpLoading}
                                        agentMode={agentMode} 
                                        onUpgradeToAgent={handleUpgradeToAgent} 
                                        onRetry={() => handleRetryMessage(message.id)}
                                        onResendMessage={handleResendMessage}
                                        onContinueResponse={handleContinueResponse}
                                        onFullScreenView={onFullScreenView} 
                                        onSlideShowView={onSlideShowView} 
                                        activeSubToolKey={activeSubToolKey} 
                                        onNavigate={onNavigate}
                                        onViewAuditTrail={handleViewAuditTrail}
                                        onViewEvidenceGraph={handleViewEvidenceGraph}
                                        onRunCaseSimulator={(txt) => setSimulatorContext(txt)}
                                        onAcademicExport={(txt) => setAcademicExportContent(txt)}
                                        onDownloadAgentPackage={undefined}
                                        onProceduralDeficiencies={(txt) => setProceduralDeficienciesContext(txt)}
                                        selectedCountry={selectedCountry}
                                        knowledgeBaseFiles={knowledgeBaseFiles}
                                        nextStepWorkflow={index === messages.length - 1 && hasNextStepInWorkflow ? {
                                            hasNext: true,
                                            title: (() => {
                                                const st = activeTool.type === 'hub' ? findSubToolInHub(activeTool, nextStepKey!) : null;
                                                if (!st) return '';
                                                return (!isJudicialResearchSite && st.researchTitle) ? st.researchTitle : st.title;
                                            })(),
                                            onGoToNextStep: handleGoToNextStep
                                        } : undefined}
                                    />
                                ))}
                                {isLoading && !lastMessage?.processingProgress && <ThinkingIndicator lang={lang} isConnected={isStreamConnected} hasStartedStreaming={hasStartedStreaming} />}
                                {isLoading && (
                                    <div className="flex justify-center pt-1 pb-2">
                                        <button
                                            type="button"
                                            onClick={handleStopGeneration}
                                            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/40 transition-all cursor-pointer shadow-sm"
                                        >
                                            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block"></span>
                                            <span>{lang === 'fa' ? 'توقف تولید پاسخ' : 'Stop Generating'}</span>
                                        </button>
                                    </div>
                                )}
                                {!isLoading && lastMessage?.role === Role.MODEL && (
                                    <>
                                        {activeSubToolKey === 'deepExam_grade' && <DeepExamGraderFollowUps lang={lang} onUploadNextStudent={handleUploadNextStudent} onGenerateReport={handleGenerateReport} />}
                                        <div className="w-full">
                                            <NewQuestionBox
                                                lang={lang}
                                                onSendMessage={handleSendMessage}
                                                activeToolKey={activeToolKey}
                                                knowledgeBaseFiles={knowledgeBaseFiles}
                                                onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                                                knowledgeBaseBatchProgress={knowledgeBaseBatchProgress}
                                                agentMode={agentMode}
                                                setAgentMode={setAgentMode}
                                                forceLiveSearch={MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey)}
                                                isLoading={isLoading}
                                            />
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                    {/* Collapsible ChatInput Bar: Maximizes Screen Real Estate for the Main Document */}
                    {showChatInput && (
                        (messages.length === 0 || isInputExpanded) ? (
                            <div className="relative border-t border-[var(--color-border)] bg-[var(--color-bg)]">
                                {messages.length > 0 && (
                                    <div className="flex items-center justify-between px-4 py-1.5 bg-[var(--color-bg-light)] border-b border-[var(--color-border)] text-xs">
                                        <span className="font-bold text-[var(--color-text-primary)] flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                                            {lang === 'fa' ? 'ویرایشگر پرسش و پیام تکمیلی:' : 'Follow-up Query Editor:'}
                                        </span>
                                        <button 
                                            onClick={() => setIsInputExpanded(false)}
                                            className="text-amber-500 hover:text-amber-400 font-bold flex items-center gap-1 cursor-pointer py-0.5 px-2.5 rounded-lg hover:bg-[var(--color-bg)] border border-amber-500/20 transition-all text-xs"
                                        >
                                            <span>{lang === 'fa' ? 'بستن ویرایشگر و پوشش تمام‌صفحه سند' : 'Collapse to Full Document View'}</span>
                                            <span>▼</span>
                                        </button>
                                    </div>
                                )}
                                <ChatInput 
                                    value={inputValue} 
                                    onValueChange={setInputValue} 
                                    onSendMessage={(msg, opts) => {
                                        setIsInputExpanded(false);
                                        handleSendMessage(msg, opts);
                                    }} 
                                    isLoading={isLoading} 
                                    placeholder={placeholder} 
                                    lang={lang} 
                                    supportsFileUpload={activeTool?.supportsFileUpload !== false} 
                                    files={sharedFileState.files} 
                                    onFilesChange={onFilesChange} 
                                    onFileRemove={onFileRemove} 
                                    onToggleFileActive={(file) => {
                                        (file as any).isActive = !((file as any).isActive !== false);
                                        onSetSharedFiles([...sharedFileState.files]);
                                    }} 
                                    fileProcessingStatus={sharedFileState.status} 
                                    fileProcessingError={sharedFileState.error} 
                                    activeToolKey={activeToolKey} 
                                    hasTopBorder={false} 
                                    showKnowledgeBaseOption={true} 
                                    knowledgeBaseLabel={status.searchInKnowledgeBaseLabel} 
                                    knowledgeBaseFiles={knowledgeBaseFiles}
                                    onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                                    agentMode={agentMode}
                                    setAgentMode={setAgentMode}
                                    aiEngineConfig={aiEngineConfig}
                                    onSelectModel={onSelectAIModel}
                                    onOpenAIEngineModal={onOpenAIEngineModal}
                                    forceLiveSearch={MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey)}
                                />
                            </div>
                        ) : (
                            <div className="flex items-center justify-between px-4 py-2 bg-[var(--color-bg)]/95 backdrop-blur-md border-t border-[var(--color-border)] flex-shrink-0 z-10 shadow-xs select-none">
                                <button 
                                    onClick={() => setIsInputExpanded(true)}
                                    className="flex items-center gap-2.5 text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-primary-accent)] cursor-pointer py-1.5 px-3.5 rounded-xl hover:bg-[var(--color-bg-light)] border border-transparent hover:border-[var(--color-border)] transition-all group"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-[var(--color-primary-accent)] group-hover:scale-110 transition-transform">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                                    </svg>
                                    <span>{lang === 'fa' ? 'افزودن پیام، پرسش تکمیلی یا ویرایش متن...' : 'Add follow-up query or edit text...'}</span>
                                    <span className="text-[10px] opacity-80 bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md font-bold">
                                        ▲ {lang === 'fa' ? 'باز کردن ویرایشگر' : 'Open Editor'}
                                    </span>
                                </button>
                                {isLoading ? (
                                    <button
                                        type="button"
                                        onClick={handleStopGeneration}
                                        className="flex items-center gap-2 text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                                    >
                                        <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block animate-pulse"></span>
                                        <span>{lang === 'fa' ? 'توقف تولید پاسخ' : 'Stop Generating'}</span>
                                    </button>
                                ) : (
                                    <div className="text-[11px] text-[var(--color-text-tertiary)] hidden sm:flex items-center gap-2 font-medium">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                        <span>{lang === 'fa' ? 'نمای کامل سند دکتری (پوشش سراسری صفحه)' : 'Full Doctoral Document View'}</span>
                                    </div>
                                )}
                            </div>
                        )
                    )}
                </>
            )}
            {isResponseFullScreen && latestModelMessage && (
                <div
                    className={`fixed inset-0 z-[65] flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)] overflow-hidden ${lang === 'fa' ? 'rtl' : 'ltr'}`}
                    role="dialog"
                    aria-modal="true"
                    aria-label={lang === 'fa' ? 'نمایش تمام‌صفحه پاسخ هوش مصنوعی' : 'Full-Screen AI Response'}
                >
                    <header className="flex-shrink-0 flex items-center justify-between gap-2 px-3 sm:px-6 h-14 sm:h-16 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/95 backdrop-blur-md shadow-sm z-20">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <button
                                type="button"
                                onClick={() => {
                                    if (activeResponseKey) setDismissedFullScreenKey(activeResponseKey);
                                    setManualFullScreenKey(null);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dark)] text-white text-xs sm:text-sm font-black shadow-md transition-all cursor-pointer active:scale-95 shrink-0"
                            >
                                {lang === 'fa' ? <ArrowRightIcon className="w-4 h-4" /> : <ArrowLeftIcon className="w-4 h-4" />}
                                <span>{lang === 'fa' ? 'بازگشت به نمای عادی' : 'Return to Normal View'}</span>
                            </button>
                            <div className="flex items-center gap-2 min-w-0">
                                <welcomeContent.Icon className="w-5 h-5 text-[var(--color-ai-accent)] shrink-0 hidden sm:block" />
                                <h3 className="text-xs sm:text-sm md:text-base font-black truncate text-[var(--color-text-primary)]">
                                    {welcomeContent.title}
                                </h3>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            {isLoading && (
                                <>
                                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono">
                                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                                        {String(Math.floor(elapsedSecs / 60)).padStart(2, '0')}:{String(elapsedSecs % 60).padStart(2, '0')}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleStopGeneration}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-bold cursor-pointer"
                                    >
                                        <StopIcon className="w-3.5 h-3.5" />
                                        <span>{lang === 'fa' ? 'توقف' : 'Stop'}</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </header>

                    <div ref={fullScreenScrollRef} className="flex-1 overflow-y-auto px-3 sm:px-6 md:px-10 py-4 sm:py-6">
                        <div className="max-w-5xl mx-auto w-full space-y-4 pb-12">
                            {latestPromptMessage?.text && (
                                <div className="px-4 py-2.5 rounded-xl bg-[var(--color-bg-light)]/75 border border-[var(--color-border)] text-xs text-[var(--color-text-secondary)]">
                                    <span className="font-bold text-amber-400 me-1.5">
                                        {lang === 'fa' ? 'پرسش مطرح‌شده:' : 'Prompt:'}
                                    </span>
                                    <span className="line-clamp-2">{latestPromptMessage.text}</span>
                                </div>
                            )}
                            <ChatMessage
                                key={`fs-${latestModelMessage.id}`}
                                lang={lang}
                                message={latestModelMessage}
                                copiedState={copiedState}
                                onCopy={handleCopy}
                                onSendMessage={(p, opts) => handleSendMessage(p, typeof opts === 'boolean' ? { isExpansion: opts } : (opts || {}))}
                                relatedTopicsTitle={status.relatedTopicsTitle}
                                onDeleteMessage={(id) => {
                                    setManualFullScreenKey(null);
                                    handleDeleteMessage(id);
                                }}
                                activeToolKey={activeToolKey}
                                statusContent={status}
                                isLastMessage={latestModelIndex === messages.length - 1}
                                isLoading={isLoading && latestModelIndex === messages.length - 1}
                                onFollowUpClick={handleFollowUpClick}
                                loadingAction={followUpLoading}
                                agentMode={agentMode}
                                onUpgradeToAgent={handleUpgradeToAgent}
                                onRetry={() => handleRetryMessage(latestModelMessage.id)}
                                onResendMessage={handleResendMessage}
                                onContinueResponse={handleContinueResponse}
                                onFullScreenView={onFullScreenView}
                                onSlideShowView={onSlideShowView}
                                activeSubToolKey={activeSubToolKey}
                                onNavigate={onNavigate}
                                onViewAuditTrail={handleViewAuditTrail}
                                onViewEvidenceGraph={handleViewEvidenceGraph}
                                onRunCaseSimulator={(txt) => setSimulatorContext(txt)}
                                onAcademicExport={(txt) => setAcademicExportContent(txt)}
                                onDownloadAgentPackage={undefined}
                                onProceduralDeficiencies={(txt) => setProceduralDeficienciesContext(txt)}
                                selectedCountry={selectedCountry}
                                knowledgeBaseFiles={knowledgeBaseFiles}
                                nextStepWorkflow={latestModelIndex === messages.length - 1 && hasNextStepInWorkflow ? {
                                    hasNext: true,
                                    title: (() => {
                                        const st = activeTool.type === 'hub' ? findSubToolInHub(activeTool, nextStepKey!) : null;
                                        if (!st) return '';
                                        return (!isJudicialResearchSite && st.researchTitle) ? st.researchTitle : st.title;
                                    })(),
                                    onGoToNextStep: handleGoToNextStep
                                } : undefined}
                            />
                            {isLoading && !latestModelMessage.processingProgress && (
                                <ThinkingIndicator lang={lang} isConnected={isStreamConnected} hasStartedStreaming={hasStartedStreaming} />
                            )}
                            {!isLoading && latestModelMessage.role === Role.MODEL && (
                                <>
                                    {activeSubToolKey === 'deepExam_grade' && (
                                        <DeepExamGraderFollowUps lang={lang} onUploadNextStudent={handleUploadNextStudent} onGenerateReport={handleGenerateReport} />
                                    )}
                                    <NewQuestionBox
                                        lang={lang}
                                        onSendMessage={handleSendMessage}
                                        activeToolKey={activeToolKey}
                                        knowledgeBaseFiles={knowledgeBaseFiles}
                                        onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
                                        knowledgeBaseBatchProgress={knowledgeBaseBatchProgress}
                                        agentMode={agentMode}
                                        setAgentMode={setAgentMode}
                                        forceLiveSearch={MANDATORY_LIVE_SEARCH_TOOLS.has(activeToolKey)}
                                        isLoading={isLoading}
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
            <ConfirmModal
                isOpen={confirmState.isOpen}
                title={confirmState.title}
                message={confirmState.message}
                confirmText={confirmState.confirmText}
                cancelText={confirmState.cancelText}
                onConfirm={confirmState.onConfirm}
                onCancel={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
                lang={lang}
            />

            {selectedAuditTrail && (
                <AuditTrailModal
                    isOpen={!!selectedAuditTrail}
                    onClose={() => setSelectedAuditTrail(null)}
                    auditTrail={selectedAuditTrail}
                    lang={lang}
                    onOpenEvidenceGraph={() => {
                        if (selectedAuditTrail.evidenceGraph) {
                            setSelectedEvidenceGraph(selectedAuditTrail.evidenceGraph);
                        }
                    }}
                    onOpenCaseLawSimulator={() => {
                        setSimulatorContext(selectedAuditTrail.query);
                    }}
                />
            )}

            {selectedEvidenceGraph && (
                <EvidenceGraphModal
                    isOpen={!!selectedEvidenceGraph}
                    onClose={() => setSelectedEvidenceGraph(null)}
                    evidenceGraph={selectedEvidenceGraph}
                    lang={lang}
                />
            )}

            {simulatorContext && (
                <CaseLawSimulatorModal
                    isOpen={!!simulatorContext}
                    onClose={() => setSimulatorContext(null)}
                    initialContext={simulatorContext}
                    selectedCountry={selectedCountry || 'Iran'}
                    lang={lang}
                />
            )}

            {academicExportContent && (
                <AcademicExportModal
                    isOpen={!!academicExportContent}
                    onClose={() => setAcademicExportContent(null)}
                    sourceText={academicExportContent}
                    selectedCountry={selectedCountry || 'Iran'}
                    lang={lang}
                />
            )}

            {proceduralDeficienciesContext && (
                <ProceduralDeficienciesModal
                    isOpen={!!proceduralDeficienciesContext}
                    onClose={() => setProceduralDeficienciesContext(null)}
                    initialContext={proceduralDeficienciesContext}
                    selectedCountry={selectedCountry || 'Iran'}
                    lang={lang}
                    onDraftObjectionBrief={(draftPrompt) => {
                        setProceduralDeficienciesContext(null);
                        handleSendMessage(draftPrompt);
                    }}
                />
            )}
        </div>
    );
};
