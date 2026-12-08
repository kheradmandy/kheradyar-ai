
export interface LanguageContent {
  name: string;
  subtitle: string;
  supervisor: {
    title: string;
    name: string;
    credentials: string;
    contacts: {
        type: 'email' | 'phone' | 'youtube' | 'telegram' | 'orcid' | 'map';
        text: string;
        href: string;
    }[];
  };
  directives: {
      title: string;
      description: string;
      globalTitle: string;
      modeTitle: string;
      toolTitle: string;
      footer: string;
      editNotice: string;
  };
  guides: Record<string, GroupGuide>;
  baseSystemInstruction: string;
  responseModes: Record<ResponseMode, ResponseModeContent>;
  agentModes: Record<AgentMode, AgentModeDetail> & { helpTitle: string; close: string; };
  errors: {
    sessionInit: string;
    fileProcessError: string;
    fileProcessMessage: string;
    sendMessage: string;
    generic: string;
    quotaExceeded: string;
    articleNotFoundForCorrection: string;
    articleTitleMissing: string;
    apiKeyMissing: string;
  };
  status: {
    responseModeNotice: string;
    relatedTopicsTitle: string;
    followUpActions: string;
    analyzeComparatively: string;
    critiqueArgument: string;
    analyzeLegislativeIntent: string;
    analyzeDomestically: string;
    deepAnalysis: string;
    toolSuggestion: string;
    switchTo: string;
    stopGenerating: string;
    copyTextAction: string;
    copiedTextAction: string;
    copyMarkdownAction: string;
    copiedMarkdownAction: string;
    shareAction: string;
    deleteAction: string;
    expand: string;
    simplify: string;
    deepAnswer: string;
    researchThisText: string;
    compareThisText: string;
    refineThisText: string;
    detailedDiscussion: string;
    comparativeDiscussion: string;
    knowledgeBaseTitle: string;
    knowledgeBaseDescription: string;
    knowledgeBaseUploadButton: string;
    knowledgeBaseActiveFiles: string;
    knowledgeBaseSelectAll: string;
    knowledgeBaseDeselectAll: string;
    fileAnalyzing: string;
    searchInKnowledgeBase: string;
    searchInKnowledgeBaseLabel: string;
    upgradeToAgent: string;
    selectAgent: string;
    directivesFollowed: string;
    guideNatureLabel: string;
    guideDistinctionLabel: string;
    guideExampleLabel: string;
    knowledgeBaseManager: {
      selectSource: string;
      summary: string;
      keyTopics: string;
      suggestedQuestions: string;
      chatPlaceholder: string;
      sourcesTitle: string;
      analyzingSource: string;
      sourceIsEmpty: string;
      askAboutSource: string;
    };
    caseArchive: {
      title: string;
      description: string;
      createNew: string;
      existingCases: string;
      noCases: string;
      documents: string;
      confirmDelete: string;
      backToDashboard: string;
      addDocuments: string;
      actions: string;
      customRequestTitle: string;
      customRequestPlaceholder: string;
      sendAction: string;
    };
    researchArchive: {
      title: string;
      description: string;
      createNew: string;
      existingCases: string;
      noCases: string;
      documents: string;
      confirmDelete: string;
      backToDashboard: string;
      addDocuments: string;
      actions: string;
      customRequestTitle: string;
      customRequestPlaceholder: string;
      sendAction: string;
    };
    download: {
      word: string;
      pdf: string;
      report: string;
    };
    publicationAssistant: {
      analysisReport: string;
      autoCorrect: string;
      download: {
        report: string;
      };
      finalReviewTitle: string;
      editTextPlaceholder: string;
      revisionInstructionsLabel: string;
      revisionInstructionsPlaceholder: string;
      requestFurtherRevisions: string;
      finalizeAndApprove: string;
      finalizedArticleTitle: string;
      awaitingRevisionPrompt: string;
      submitRevisionButton: string;
      verificationReportTitle: string;
      wizard: {
        selectWorkType: string;
        selectWorkTypeDesc: string;
        domesticArticle: string;
        internationalArticle: string;
        provideArticleDetails: string;
        provideArticleDetailsDesc: string;
        journalUrlLabel: string;
        journalUrlPlaceholder: string;
        articleTextLabel: string;
        articleTextPlaceholder: string;
        back: string;
        startAnalysis: string;
        step: string;
        of: string;
      }
    };
    peerReview: {
        awaitingRevisionPrompt: string;
        submitRevisionButton: string;
        verificationReportTitle: string;
    };
    suggestedTopicsTitle: string;
    refineTopic: string;
    selectAndContinue: string;
    suggestedQuestionsTitle: string;
    multimediaAnalysis: {
      title: string;
      uploadPrompt: string;
      mediaTypeAudio: string;
      mediaTypeVideo: string;
      dropzone: string;
      transcribingTitle: string;
      transcribingText: string;
      analysisSelectionTitle: string;
      analysisTypes: Record<string, { title: string; description: string; }>;
      runAnalysisBtn: string;
      analyzingTitle: string;
      analyzingText: string;
      analysisReportTitle: string;
      startOver: string;
      analyzeAgain: string;
      unsupportedFile: string;
      transcriptionError: string;
      analysisError: string;
      downloadWord: string;
      downloadPdf: string;
      modes: {
        fast: { title: string; description: string; };
        full: { title: string; description: string; };
      };
      progress: {
        uploading: string;
        chunking: string;
        processing: string;
        assembling: string;
        analyzing: string;
      };
      stopProcessing: string;
    };
  };
  navigation: {
    back: string;
    forward: string;
    noPreviousHistory: string;
    noForwardHistory: string;
  };
  chatContent: ChatContent;
}

export interface InlineData {
  mimeType: string;
  data: string;
}

export interface Part {
  text?: string;
  inlineData?: InlineData;
}

export interface Content {
  role: 'user' | 'model';
  parts: Part[];
}

export type Language = 'fa' | 'en';
export type UILanguage = Language;
export type ResponseLanguage = 'fa' | 'en' | 'ar' | 'fr' | 'de' | 'es' | 'zh';
export type InputDocumentLanguage = 'auto' | 'fa' | 'en' | 'ar' | 'fr' | 'de';
export type LegalJurisdiction = string;
export type Theme = 'light' | 'dark';
export type ResponseMode = 'academic' | 'judicial';
export type AgentMode = 'non-autonomous' | 'autonomous' | 'research-agent';

// --- GOOGLE GEMINI FLAGSHIP AI ENGINE TYPES ---
export type AIEngineType = 'cloud';

export interface AIEngineConfig {
  engineType: AIEngineType;
  selectedModelId?: string;
  isManualSelection?: boolean; // When true, manual selection overrides automatic selection
  autoSelectModel?: boolean;   // When true or default, AI chooses optimal Gemini 4 tier based on query and tool
  temperature: number;
  geminiApiKey?: string;
  geminiDirectConnection?: boolean;
  liveSearchEnabled?: boolean;
}


// --- RESEARCH AGENT V2 & V3 MULTI-STEP TYPES ---
export type LegalFolderCategory = 
  | 'law_books' 
  | 'articles' 
  | 'court_rulings' 
  | 'statutes' 
  | 'civil_cases'
  | 'criminal_cases'
  | 'commercial_cases'
  | 'administrative_cases'
  | 'theses' 
  | 'personal_research' 
  | 'general'
  | string;

export type ResearchStage = 'START' | 'PLAN' | 'RETRIEVAL' | 'VALIDATION' | 'SYNTHESIS' | 'COMPLETED';

export interface AuditTrailStep {
  id: string;
  stage: ResearchStage;
  titleFa: string;
  titleEn: string;
  status: 'pending' | 'in-progress' | 'completed' | 'warning' | 'error';
  timestamp: number;
  details: string;
  data?: any;
}

export interface EvidenceItem {
  id: string;
  sourceType: 'personal_library' | 'online_academic' | 'statute' | 'precedent' | 'international_treaty';
  sourceTitle: string;
  folderCategory?: LegalFolderCategory;
  pageNumber?: number | string;
  paragraphSnippet?: string;
  url?: string;
  hierarchyRank: number; // 1: statute/precedent, 2: treaty, 3: court ruling, 4: academic article, 5: university book, 6: supplementary
  hierarchyLabelFa?: string;
  bvpVerified: boolean;
  bvpNotes?: string;
  isAiInference?: boolean;
}

export interface ConflictItem {
  id: string;
  topic: string;
  sourceA: { title: string; stance: string; type: string };
  sourceB: { title: string; stance: string; type: string };
  resolutionMethod: string; // تخصیص، نسخ، اصل عملی، وحدت رویه، یا اعلام عدم ترجیح
  analyticalSummary: string;
}

export interface EvidenceGraphNode {
  id: string;
  type: 'claim' | 'statute' | 'precedent' | 'doctrine' | 'page_snippet' | 'inference' | 'conclusion';
  label: string;
  details?: string;
  citation?: string;
  confidence?: number;
}

export interface EvidenceGraphEdge {
  id: string;
  from: string;
  to: string;
  relationship: string; // e.g. "مستند به", "متعارض با", "نتیجه‌گیری", "تخصیص‌دهنده", "مؤید"
}

export interface EvidenceGraph {
  nodes: EvidenceGraphNode[];
  edges: EvidenceGraphEdge[];
}

export interface ResearchPlan {
  mainQuery: string;
  subQuestions: string[];
  searchQueries: { category: string; query: string; purpose: string }[];
  personalLibraryTargets: { folder: LegalFolderCategory; expectedEvidence: string }[];
  onlineAllowListDomains: string[];
  validationRules: string[];
}

export interface ResearchAuditTrail {
  auditId: string;
  query: string;
  timestamp: number;
  stages: AuditTrailStep[];
  plan?: ResearchPlan;
  evidenceCollected?: EvidenceItem[];
  conflictsIdentified?: ConflictItem[];
  policyEngineChecks: {
    check: string;
    status: 'pass' | 'flagged';
    details: string;
  }[];
  evidenceGraph?: EvidenceGraph;
  modelVersion: string;
  governingJurisdiction?: string;
  agentSubToolKey?: SubToolKey;
}

export interface GroupGuide {
  title: string;
  nature: string;
  distinction: string;
  example: string;
}

export interface ResponseModeContent {
  title: string;
  description: string;
  systemInstruction: string;
}

export interface ChatContent {
  title: string;
  poweredBy: string;
  toolGroupTitles: {
    smartAssistants: string;
    knowledgeBase: string;
    researchAndWriting: string;
    documentAndCaseAnalysis: string;
    documentDrafting: string;
    specializedDomains: string;
    automation: string;
  };
  tools: Record<ToolKey, ToolContent>;
}

export interface AgentModeDetail {
    title: string;
    description: string;
    features: string[];
    example: string;
    analogy: string;
}

export enum Role {
    USER = 'user',
    MODEL = 'model',
}

export type ProcessingStepStatus = 'pending' | 'in-progress' | 'completed' | 'skipped';

export interface ProcessingStepSubItem {
    id: string;
    label: string;
    meta?: string;
    status: ProcessingStepStatus;
}

export interface ProcessingStepItem {
    id: string;
    title: string;
    narrative: string;
    detailBadge?: string;
    subItems?: ProcessingStepSubItem[];
    status: ProcessingStepStatus;
    startedAt?: number;
    completedAt?: number;
}

export interface ExecutionProgressState {
    startedAt: number;
    completedAt?: number;
    isFinished?: boolean;
    understandingSummary: string;
    requirements: string[];
    toolTitle?: string;
    jurisdiction?: string;
    responseLanguageLabel?: string;
    modelLabel?: string;
    steps: ProcessingStepItem[];
    draftedChars?: number;
    reasoningChars?: number;
    isRetrying?: boolean;
    retryAttempt?: number;
}

export type LegalCorpusCategory = 'constitutional_principle' | 'statute' | 'unified_ruling' | 'advisory_opinion';
export type LegalNormType = LegalCorpusCategory;
export type LegalNormStatus = 'in_force' | 'amended' | 'repealed' | 'superseded';

export interface LegalCorpusEntry {
    id: string;
    type: LegalNormType;
    jurisdiction: string; // e.g., 'Iran', 'France', 'United States', 'International Law'
    codeName: string; // e.g., 'قانون مدنی' or 'هیئت عمومی دیوان عالی کشور'
    articleOrRulingNumber: string; // e.g., '190' or '810'
    title: string; // e.g., 'ماده ۱۹۰ قانون مدنی' or 'رأی وحدت رویه شماره ۸۱۰'
    exactText: string;
    status: LegalNormStatus;
    effectiveDate?: string;
    amendedOrSupersededBy?: string;
    officialSource?: string; // e.g., 'qavanin.ir' | 'rrk.ir'
    hierarchyRank: number; // 1: Constitution, 2: Statute/Unified Ruling, 3: Advisory Opinion
    keywords: string[];
    relatedArticles?: string[];
    verifiedBy: 'core_anchor' | 'admin_import' | 'official_dataset' | 'library_extract';
    verifiedAt: number;
}

export interface LegalCorpusStats {
    total: number;
    coreAnchorCount: number;
    importedCount: number;
    byType: Record<LegalNormType, number>;
    byStatus: Record<LegalNormStatus, number>;
    jurisdictions: string[];
    repealedOrAmended: number;
    lastUpdatedAt: number | null;
}

export type CitationCheckVerdict = 'verified_in_force' | 'warning_amended_or_repealed' | 'unindexed_check_gazette';

export interface CitationVerificationItem {
    rawCitation: string;
    citationType: LegalNormType;
    detectedNumber: string;
    detectedCode?: string;
    verdict: CitationCheckVerdict;
    matchedEntry?: LegalCorpusEntry;
    personalLibraryMatches?: string[];
    noteFa: string;
    noteEn: string;
}

export interface CitationAuditSummary {
    auditedAt: number;
    totalCitationsDetected: number;
    verifiedCount: number;
    warningCount: number;
    unverifiedExternalCount: number;
    items: CitationVerificationItem[];
}

export interface SecurityPostureInfo {
    zeroRetentionMode: boolean;
    noDiskPromptLogging: boolean;
    chunkBufferTtlSeconds: number;
    serverSideProxyOnly: boolean;
    securityHeadersActive: boolean;
    clientSidePiiMaskingSupported: boolean;
    activeProviders: {
        gemini: boolean;
    };
    defaultSearchAxis?: string;
    corpusStats: LegalCorpusStats;
    serverTimestamp: number;
}

export interface Message {
    id: string;
    reasoningId: string;
    role: Role;
    text: string;
    isAnalysis?: boolean;
    files?: File[];
    suggestedQuestions?: string[];
    auditTrail?: ResearchAuditTrail;
    evidenceGraph?: EvidenceGraph;
    caseLawSimulation?: string;
    researchStage?: ResearchStage;
    responseLanguage?: ResponseLanguage;
    jurisdiction?: string;
    processingProgress?: ExecutionProgressState;
    citationAudit?: CitationAuditSummary;
    groundingSources?: { title: string; uri: string }[];
    webSearchQueries?: string[];
}

export interface Suggestion {
  title: string;
  description: string;
}

// --- USER & AUTH ---
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'user';
  createdAt: number;
  isSubscribed: boolean;
  trialEndsAt?: number;
  subscriptionEndsAt?: number;
}

// --- CHAT STATE ---
export interface Chat {
    id: string;
    title: string;
    messages: Message[];
    createdAt: number;
    responseLanguage?: ResponseLanguage;
    jurisdiction?: string;
}

export interface UserChatState {
    userId: string;
    chatSessions: Record<string, Chat[]>; 
    activeChatIds: Record<string, string>;
}


// --- SHARED FILE STATE ---
export type FileProcessingStatus = 'idle' | 'processing' | 'success' | 'error';

export interface SharedFileState {
  files: File[];
  processedContent: Part[];
  status: FileProcessingStatus;
  error: string | null;
}

export interface StoredFile {
  name: string;
  userId: string;
  file: File;
  isActive?: boolean;
  isKnowledgeBase?: boolean; // True if part of the global Knowledge Base, False if local to a specific section/case
  folderCategory?: LegalFolderCategory;
  pageCount?: number;
  textContent?: string;
  analysis?: {
    summary: string;
    keyTopics: string[];
    chapterAxes?: string[];
    citedAuthorities?: string[];
    suggestedQuestions: string[];
    folderCategory?: LegalFolderCategory;
    analyzedAt?: number;
  };
  processingStatus?: 'queued' | 'saving' | 'extracting' | 'analyzing' | 'complete' | 'error';
  processingError?: string;
}

export interface ArchivedItem {
  id: string;
  userId: string;
  timestamp: number;
  toolKey: ToolKey;
  subToolKey: SubToolKey | null;
  action: 'generate' | null;
  toolTitle: string;
  userPrompt: string;
  modelResponse?: string;
}

export interface ResearchCard {
  id: string;
  title: string;
  content: string;
  citation?: string;
  analysis?: string;
  category?: string;
  categoryCode?: string;
  statutoryLinks?: string;
  tags?: string[];
  createdAt: number;
  sourceMessageId?: string;
}

export interface Case {
  id: string;
  userId: string;
  name: string;
  fileNames: string[];
  createdAt: number;
  archiveType?: 'case' | 'research';
  researchCards?: ResearchCard[];
}

export interface CaseAction {
    key: SubToolKey;
    title: string;
    description: string;
    systemInstruction: string;
}

export interface HistoryState {
    toolKey: ToolKey;
    subToolKey: SubToolKey | null;
    action: 'generate' | null;
}

export interface PendingFollowUpAction {
    text: string;
    files: File[];
    targetToolKey: ToolKey;
    targetSubToolKey?: SubToolKey | null;
}

// --- CHAT TOOL TYPES ---
export type SubToolKey = 
    | 'textAnalyzer'
    | 'documentAndContractAnalyzer'
    | 'documentDiscrepancyDetector'
    | 'evidenceAnalyzer'
    | 'judicialPrecedentFinder'
    | 'argumentMapper'
    | 'causationAnalyzer'
    | 'analytical_calculator_wizard'
    | 'tax_wizard'
    | 'municipal_wizard'
    | 'adminCourt_wizard'
    | 'sanctions_wizard'
    | 'customs_wizard'
    | 'generateLegalPetition'
    | 'generateCriminalComplaint'
    | 'generateDefenseBrief'
    | 'writOfProtest'
    | 'officialDeclaration'
    | 'localAffidavit'
    | 'evidencePreservationRequest'
    | 'retrialRequest'
    | 'cassationBriefRequest'
    | 'appealBriefRequest'
    | 'interimOrderRequest'
    | 'judicialRuling'
    | 'officialSummons'
    | 'judicialOrders'
    | 'judicialDeputation'
    | 'interrogationRecord'
    | 'settlementReport'
    | 'enforcementWrit'
    | 'judicialDirective'
    | 'powerOfAttorney'
    | 'attachedAgreement'
    | 'mediationMinutes'
    | 'expertWitnessReport'
    | 'siteInspectionReport'
    | 'registration_wizard'
    | 'conflictAnalyzer'
    | 'claimElementDecomposer'
    | 'judicialScenarioAnalyst'
    | 'interrogationScenarioDesigner'
    | 'negotiationAssistant'
    | 'legalRiskAssessor'
    | 'research_findTopic'
    | 'research_writeProposal'
    | 'research_structureProposal'
    | 'research_elevateToScientificWork'
    | 'research_scientificWriting'
    | 'research_peerReview'
    | 'research_plagiarismCheck'
    | 'research_publicationAssistant'
    | 'researchArchive_extract'
    | 'researchArchive_classify'
    | 'researchArchive_synthesis'
    | 'deepExam_design'
    | 'deepExam_grade'
    | 'archive_summarize'
    | 'archive_analyze'
    | 'archive_strategicAnalysis'
    | 'archive_ongoingCases'
    | 'archive_closedCases'
    | 'archive_autoAnalyze'
    | 'archive_advancedIndex'
    | 'archive_legalTagging'
    | 'archive_timedAlerts'
    | 'archive_emailNotifications'
    | 'archive_caseAttachments'
    | 'archive_notes'
    | 'archive_remindersChecklists'
    | 'archive_advancedSearch'
    | 'archive_linkRelatedCases'
    | 'archive_toolIntegration'
    | 'international_trade_wizard'
    | 'notebook_chat'
    | 'notebook_summarize'
    | 'notebook_faq'
    | 'notebook_glossary'
    | 'transcription'
    | 'videoTranscription'
    | 'automation_legalResearch'
    | 'automation_briefDrafter'
    | 'automation_caseRiskAnalysis'
    | 'automation_courtRulingPrediction'
    | 'automation_caseSummarizer'
    | 'automation_judicialReasoningAnalyzer'
    | 'automation_judgmentReviewer'
    | 'automation_legalCalculator'
    | 'automation_contractManager'
    | 'automation_hearingManager'
    | 'automation_dashboardAgent'
    | 'automation_clientInteractionAgent'
    | 'automation_crossBorderAgent'
    | 'banking_wizard'
    | 'otherInCategory';


export type ToolKey =
    | 'mainLegalResearch'
    | 'judicialResearch'
    | 'translator'
    | 'analysisAndStrategy'
    | 'judicialDocuments'
    | 'officialLetterDrafting'
    | 'legalCalculator'
    | 'opinionDrafting'
    | 'internationalTrade'
    | 'taxDisputes'
    | 'municipalDisputes'
    | 'registrationAffairs'
    | 'researchToPublication'
    | 'caseFileArchive'
    | 'researchArchive'
    | 'adminCourtDisputes'
    | 'governmentalSanctions'
    | 'customsDisputes'
    | 'bankingDisputes'
    | 'energyDisputes'
    | 'peerReview'
    | 'deepExamDesigner'
    | 'comparativeAnalysis'
    | 'dialecticalReasoning'
    | 'legislativeIntentAnalysis'
    | 'researchMySources'
    | 'citationVerifier'
    | 'multimediaAnalysis'
    | 'automationAgents'
    | 'liveConsultation'
    | 'enterpriseWorkbench'
    | 'arbitrationAndTreaty'
    | 'corporateMnaDueDiligence'
    | 'regulatoryCompliancePrivacy'
    | 'contractDraftingAndNegotiation'
    | 'discoveryAndDeposition'
    | 'ipAndTechLaw'
    | 'laborAndEmployment'
    | 'criminalDefenseAndForensics'
    | 'insolvencyAndRestructuring';

export interface HubToolContent {
    type: 'hub';
    title: string;
    researchTitle?: string;
    description: string;
    researchDescription?: string;
    supportsFileUpload: boolean;
    subTools?: Partial<Record<SubToolKey, SubToolContent & { key: SubToolKey }>>;
    subToolCategories?: SubToolCategory[];
}

export interface IntegratedToolContent {
    type: 'integrated';
    title: string;
    researchTitle?: string;
    description: string;
    researchDescription?: string;
    placeholder: string;
    researchPlaceholder?: string;
    systemInstruction: string;
    researchSystemInstruction?: string;
    supportsFileUpload: boolean;
    useGoogleSearch?: boolean;
    interactiveSteps?: readonly InteractiveStep[];
    researchInteractiveSteps?: readonly InteractiveStep[];
}

export type ToolContent = HubToolContent | IntegratedToolContent;

export interface SubToolContent {
    title: string;
    researchTitle?: string;
    description: string;
    researchDescription?: string;
    systemInstruction: string;
    researchSystemInstruction?: string;
    correctionInstruction?: string;
    supportsFileUpload: boolean;
    placeholder?: string;
    researchPlaceholder?: string;
    useGoogleSearch?: boolean;
    interactiveSteps?: readonly InteractiveStep[];
    researchInteractiveSteps?: readonly InteractiveStep[];
    modes?: ('academic' | 'judicial')[];
}

export interface SubToolCategory {
    title: string;
    researchTitle?: string;
    iconKey: string;
    description?: string; // High-level doctrinal description
    researchDescription?: string;
    modes?: ('academic' | 'judicial')[];
    subTools?: Partial<Record<SubToolKey, SubToolContent & { key: SubToolKey }>>;
    subCategories?: {
        title: string;
        subTools: Partial<Record<SubToolKey, SubToolContent & { key: SubToolKey }>>;
    }[];
}

export interface QuestionSourceOptions {
  useKnowledgeBase: boolean;
  knowledgeBaseScope?: 'all' | 'part';
  selectedKnowledgeBaseFiles?: string[];
  useLiveSearch: boolean;
}

export interface InteractiveStepOption {
    key: string;
    text: string;
    description?: string;
    source?: string;
    isLiveSearch?: boolean;
}

export interface InteractiveStep {
    id: string;
    question: string;
    description?: string;
    inputType: 'text' | 'textarea' | 'options' | 'file';
    placeholder?: string;
    options?: readonly InteractiveStepOption[];
    allowMultiple?: boolean;
    showIf?: { stepId: string; answerKey: string | string[] };
}

export type AnalysisStep = 'upload' | 'modeSelection' | 'typeSelection' | 'processing' | 'report';
export type AnalysisMode = 'fast' | 'full';

export interface MultimediaAnalysisState {
    step: AnalysisStep;
    file: File | null;
    mode: AnalysisMode;
    analysisResult: string;
    error: null | string;
    progress: number;
    transcript?: string;
    analysisType?: string;
    timeline?: Array<{ time: string; speaker?: string; text: string; tag?: string }>;
    admissions?: string[];
    contradictions?: string[];
    forensicNotes?: string[];
    audioUrl?: string;
    customPrompt?: string;
}

export type ProceduralSeverity = 'critical' | 'curable' | 'secondary';

export type ProceduralCategory = 
    | 'jurisdiction' 
    | 'standing' 
    | 'formal_requirements' 
    | 'plea_in_bar' 
    | 'time_limits' 
    | 'costs_and_stamps' 
    | 'other';

export interface ProceduralDeficiencyItem {
    id: string;
    title: string;
    category: ProceduralCategory;
    categoryLabel: string;
    severity: ProceduralSeverity;
    severityLabel: string;
    statutoryBasis: string;
    hierarchyLevel: string;
    description: string;
    judicialConsequence: string;
    remedyAdvice: string;
    resolved: boolean;
}

export type PaidRenewalPlan = 'monthly_1m' | 'quarterly_3m' | 'semiannual_6m' | 'annual_12m';

export type RenewalPlan = 'unsubscribed' | 'trial_12h' | PaidRenewalPlan;

export interface SubscriptionPlanSpec {
    id: PaidRenewalPlan;
    durationDays: number;
    amountToman: number;
    amountTomanFormattedFa: string;
    labelFa: string;
    labelEn: string;
    badgeFa?: string;
    badgeEn?: string;
}

export interface FreeDailyQuotaStatus {
    limit: number;
    used: number;
    remaining: number;
    resetAt: number | null;
    hasPaidSubscription: boolean;
    isOwner: boolean;
}

export interface PaymentCallbackNotice {
    status: 'success' | 'canceled' | 'failed';
    refId?: string | null;
    cardPan?: string | null;
    amountToman?: number;
    emailMasked?: string;
    message: string;
}

export interface ExpiryEmailNotice {
    to: string;
    replyTo: string;
    subject: string;
    bodyText: string;
    sentAt: number;
    sentViaProvider: 'resend' | 'webhook' | 'client_mailto_fallback';
    providerMessageId?: string;
}

export type UserHistoryEventType =
    | 'registered_free'
    | 'device_test_activated'
    | 'free_trial_activated'
    | 'renewal_submitted'
    | 'queued_advance_renewal'
    | 'auto_activated'
    | 'approved'
    | 'suspended'
    | 'rejected'
    | 'expired'
    | 'profile_updated';

export interface UserStatusHistoryEntry {
    id: string;
    guestId: string;
    ownerUid?: string;
    email: string;
    fullName?: string;
    eventType: UserHistoryEventType;
    previousStatus: 'none' | 'active' | 'expired' | 'suspended' | 'pending';
    newStatus: 'active' | 'expired' | 'suspended' | 'pending' | 'rejected';
    previousPlan?: RenewalPlan | 'none';
    newPlan: RenewalPlan;
    amountToman?: number;
    expiresAt?: number;
    note?: string;
    changedBy?: string;
    timestamp: number;
}

export type DeviceCategory = 'desktop' | 'mobile';

export interface BoundDevicesSummary {
    desktopCount: number;
    mobileCount: number;
    maxDesktop: number;
    maxMobile: number;
    desktopBound: boolean;
    mobileBound: boolean;
}

export interface GuestTrialInfo {
    guestId: string;
    ownerUid?: string;
    email: string;
    fullName?: string;
    registeredAt: number;
    expiresAt: number;
    remainingMs: number;
    remainingDays: number;
    remainingHours?: number;
    remainingMinutes?: number;
    plan: RenewalPlan;
    status?: 'active' | 'expired' | 'suspended';
    stopReason?: string;
    amountToman?: number;
    isExpired: boolean;
    isAutoDeviceTest?: boolean;
    queuedMonthsCount?: number;
    queuedStartsAt?: number;
    renewalEmail: string;
    deviceIds?: string[];
    deviceSlots?: Record<string, DeviceCategory>;
    boundDevices?: BoundDevicesSummary;
    approvedByEmail?: string;
    expiryEmailSentAt?: number;
    expiryNotice?: ExpiryEmailNotice;
    statusHistory?: UserStatusHistoryEntry[];
}

export interface ReceiptVerificationOutcome {
    verifiedMatch: boolean;
    verificationSummary: string;
    extractedAmountToman?: number;
    extractedTrackingCode?: string;
    isValidBankReceipt?: boolean;
    amountMatched?: boolean;
    recipientMatched?: boolean;
    detectedRecipientOrCard?: string;
    reasonFa?: string;
}

export interface RenewalRequestRecord {
    id: string;
    ownerUid?: string;
    guestId: string;
    email: string;
    fullName?: string;
    plan: PaidRenewalPlan;
    planLabelFa: string;
    durationDays: number;
    amountToman: number;
    isAdvanceQueue?: boolean;
    scheduledStartsAt?: number;
    scheduledExpiresAt?: number;
    receiptRef?: string;
    receiptHash?: string;
    receiptFileName: string;
    receiptMimeType: string;
    receiptDataUrl: string;
    note?: string;
    status: 'pending' | 'auto_activated' | 'approved' | 'rejected' | 'suspended';
    autoActivated?: boolean;
    verificationSummary?: string;
    stopReason?: string;
    approvedRenewalToken?: string;
    approvedByEmail?: string;
    emailDispatchProvider?: 'resend' | 'webhook' | 'client_mailto_fallback';
    createdAt: number;
    updatedAt: number;
}

// ============================================================================
// HARVEY-GRADE ENTERPRISE LEGAL WORKBENCH TYPES (KheradYar Enterprise Suite)
// ============================================================================

export type VaultSourceChannel = 'upload' | 'zip_archive' | 'email_eml' | 'folder_sync' | 'personal_library';

export type VaultDocumentCategory =
    | 'law_book'
    | 'article'
    | 'pleading'
    | 'ruling'
    | 'contract'
    | 'corporate_charter'
    | 'notice'
    | 'financial'
    | 'evidence'
    | 'correspondence'
    | 'statute'
    | 'other';

export interface VaultDocumentChunk {
    id: string;
    pageNumber: number;
    paragraphIndex: number;
    text: string;
}

export interface VaultDocument {
    id: string;
    vaultId: string;
    userId: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
    sourceChannel: VaultSourceChannel;
    relativePath?: string;
    emailMeta?: {
        subject?: string;
        from?: string;
        to?: string;
        date?: string;
    };
    pageCount: number;
    textContent: string;
    chunks: VaultDocumentChunk[];
    indexedAt: number;
    tags?: string[];
    documentCategory?: VaultDocumentCategory;
    categoryLabelFa?: string;
    categoryLabelEn?: string;
    sortPriority?: number;
    citationHandle?: string;
    extractedParties?: string[];
    extractedDates?: string[];
    keyTopics?: string[];
    chapterAxes?: string[];
    citedAuthorities?: string[];
    shortSummary?: string;
    analysisStatus?: 'ok' | 'partial' | 'error';
    analysisError?: string;
    categorizedAt?: number;
}

export interface EthicalWallPolicy {
    enabled: boolean;
    restrictedPrincipals: string[]; // Conflicted parties / opposing counsels isolated from this Matter
    authorizedReviewers: string[];
    wallReason: string;
    updatedAt: number;
}

export interface MatterVault {
    id: string;
    userId: string;
    matterCode: string;
    title: string;
    description?: string;
    jurisdiction: string;
    clientName?: string;
    opposingParty?: string;
    viewOnlyRestricted: boolean; // Disables copy/export/prompt disclosure on sensitive matters
    ethicalWall: EthicalWallPolicy;
    documentCount: number;
    createdAt: number;
    updatedAt: number;
}

export type ReviewColumnOutputType = 'text' | 'risk' | 'date' | 'amount' | 'clause';

export interface ReviewColumn {
    id: string;
    title: string;
    question: string;
    outputType: ReviewColumnOutputType;
}

export type ReviewRiskLevel = 'low' | 'medium' | 'high' | 'critical' | 'neutral';

export interface ReviewCell {
    docId: string;
    columnId: string;
    value: string;
    riskLevel: ReviewRiskLevel;
    clauseQuote: string;
    pageOrSectionRef: string;
    reasoning: string;
    quoteVerifiedInDoc?: boolean;
    verifiedByLawyer?: boolean;
    modelUsed?: string;
    updatedAt: number;
    status?: 'ok' | 'error';
    errorMessage?: string;
}

export interface ReviewTable {
    id: string;
    vaultId: string;
    userId: string;
    title: string;
    columns: ReviewColumn[];
    cells: Record<string, ReviewCell>; // key: `${docId}::${columnId}`
    lastSyncedAt?: number;
    createdAt: number;
    updatedAt: number;
}

export interface PlaybookRule {
    id: string;
    clauseCategory: string;
    standardPosition: string;
    redLine: string;
    fallbackPosition: string;
    preferredLanguage?: string;
    severity: 'critical' | 'high' | 'medium';
}

export interface LegalPlaybook {
    id: string;
    userId: string;
    name: string;
    description?: string;
    jurisdiction: string;
    partyRoleDefault: 'first_party' | 'counterparty' | 'neutral_arbitrator';
    rules: PlaybookRule[];
    isBuiltIn?: boolean;
    modeScope?: 'academic' | 'judicial' | 'all';
    createdAt: number;
    updatedAt: number;
}

export interface MatterMemoryProfile {
    id: string;
    userId: string;
    vaultId?: string; // Global firm memory if omitted, matter-specific if set
    firmOrLawyerName: string;
    draftingTone: string;
    citationConvention: string;
    standingInstructions: string;
    bannedPhrases?: string;
    updatedAt: number;
}

export type RedlineClauseStatus = 'acceptable' | 'negotiate' | 'red_line_violation';
export type RedlineDecisionState = 'pending' | 'accepted' | 'rejected' | 'fallback_selected';

export interface RedlineClauseItem {
    clauseId: string;
    clauseTitle: string;
    status: RedlineClauseStatus;
    originalText: string;
    proposedText: string;
    fallbackText?: string;
    matchedRuleTitle?: string;
    legalRationale: string;
    pageOrParagraphRef: string;
    decision: RedlineDecisionState;
}

export interface ContractRedlineReport {
    id: string;
    userId: string;
    vaultId?: string;
    documentName: string;
    playbookId: string;
    playbookName: string;
    partySide: 'first_party' | 'counterparty' | 'neutral_arbitrator';
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    executiveSummary: string;
    clauses: RedlineClauseItem[];
    modelUsed: string;
    createdAt: number;
}

export type WorkflowStepKind =
    | 'extract_vault'
    | 'review_table'
    | 'playbook_redline'
    | 'conditional_branch'
    | 'citation_audit'
    | 'doctoral_memo';

export interface WorkflowConditionRule {
    field: 'risk_count_high_or_critical' | 'redline_violations' | 'unverified_citations' | 'output_contains';
    operator: 'gt' | 'eq' | 'contains';
    value: string;
    trueStepId?: string;
    falseStepId?: string;
}

export interface WorkflowStepNode {
    id: string;
    title: string;
    kind: WorkflowStepKind;
    promptTemplate: string;
    thinkingLevel: 'fast' | 'high' | 'xhigh';
    condition?: WorkflowConditionRule;
}

export interface LegalWorkflowDefinition {
    id: string;
    userId: string;
    name: string;
    description: string;
    category: 'due_diligence' | 'litigation' | 'contract_negotiation' | 'compliance' | 'research_literature' | 'doctoral_audit';
    steps: WorkflowStepNode[];
    isBuiltIn?: boolean;
    modeScope?: 'academic' | 'judicial' | 'all';
    createdAt: number;
    updatedAt: number;
}

export interface WorkflowStepExecutionResult {
    stepId: string;
    stepTitle: string;
    kind: WorkflowStepKind;
    status: 'completed' | 'skipped_by_branch' | 'error';
    outputText: string;
    branchDecision?: 'true_branch' | 'false_branch';
    modelUsed?: string;
    durationMs: number;
    citationSummary?: CitationAuditSummary;
}

export interface WorkflowExecutionRun {
    id: string;
    workflowId: string;
    workflowName: string;
    vaultId?: string;
    startedAt: number;
    completedAt: number;
    stepResults: WorkflowStepExecutionResult[];
}

export interface QuoteGroundingCheckItem {
    docId: string;
    docName: string;
    columnTitle: string;
    quotedText: string;
    pageOrSectionRef: string;
    matchedExactInSource: boolean;
    matchedNormalizedInSource: boolean;
}

export interface GroundingAndBenchReport {
    evaluatedAt: number;
    vaultId?: string;
    citationAudit: CitationAuditSummary;
    totalCellsAudited: number;
    quotesVerifiedExact: number;
    quotesVerifiedNormalized: number;
    quotesUnmatched: number;
    cellChecks: QuoteGroundingCheckItem[];
}

export interface CommandCenterAuditEntry {
    id: string;
    userId: string;
    vaultId?: string;
    vaultTitle?: string;
    actionType:
        | 'vault_created'
        | 'vault_renamed'
        | 'vault_deleted'
        | 'document_ingested'
        | 'review_table_synced'
        | 'workflow_executed'
        | 'contract_redlined'
        | 'docx_redline_exported'
        | 'grounding_audit_run'
        | 'ethical_wall_updated'
        | 'view_only_toggled'
        | 'blocked_by_governance'
        | 'version_compared'
        | 'matter_intelligence_run'
        | 'pii_redacted';
    summary: string;
    jurisdiction?: string;
    responseLanguage?: string;
    modelUsed?: string;
    timestamp: number;
}

export interface BlacklineClauseChange {
    clauseTitle: string;
    changeType: 'added' | 'removed' | 'modified' | 'shifted_risk';
    v1Excerpt: string;
    v2Excerpt: string;
    riskDelta: 'improved' | 'degraded' | 'neutral';
    legalImpactAnalysis: string;
}

export interface MissingClauseGap {
    clauseTitle: string;
    importance: 'critical' | 'high' | 'recommended';
    statutoryRationale: string;
    suggestedModelClause: string;
}

export interface BlacklineCompareReport {
    docV1Name: string;
    docV2Name: string;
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
    createdAt: number;
}

export interface MatterChronologyItem {
    id: string;
    dateOrPeriod: string;
    actorOrParty: string;
    eventSummary: string;
    sourceDocName: string;
    pageOrRef: string;
    contradictionFlag: boolean;
    opposingStatement?: string;
    contradictionNote?: string;
    crossExamQuestion?: string;
}

export interface MatterDeadlineItem {
    id: string;
    obligationTitle: string;
    dueDateOrWindow: string;
    isoDateHint?: string;
    severity: 'critical' | 'high' | 'medium';
    statutoryOrContractBasis: string;
    responsibleParty: string;
    sourceDocName: string;
    actionRequired: string;
}

export interface MatterIntelligenceReport {
    vaultTitle: string;
    executiveSummary: string;
    chronology: MatterChronologyItem[];
    deadlines: MatterDeadlineItem[];
    modelUsed: string;
    createdAt: number;
}

export interface PrivilegeLogEntry {
    id: string;
    docName: string;
    privilegeCategory: 'attorney_client' | 'work_product' | 'trade_secret' | 'privacy_redaction';
    redactionCount: number;
    redactedTypes: string[];
    legalBasis: string;
    maskedPreview: string;
    maskedFullText: string;
}
