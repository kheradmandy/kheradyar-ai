
import React from 'react';
import { SubToolKey, ToolKey } from './types';
import { 
    StopIcon, FilmIcon, FileWordIcon, FilePdfIcon, DatabaseIcon, FeatherIcon, ViewfinderCircleIcon, LanguagesIcon, BookmarkIcon, 
    GavelIcon, CalculatorIcon, GlobeIcon, BuildingIcon, BeakerIcon, ArchiveIcon, ShieldExclamationIcon, TruckIcon, BanknotesIcon, 
    MicroscopeIcon, ArrowsRightLeftIcon, ChatBubbleBottomCenterTextIcon, PuzzlePieceIcon, SunIcon, MoonIcon, BookIcon, 
    ChevronDownIcon, GraduationCapIcon, ScaleIcon, Bars3Icon, KheradyarIcon, ArrowLeftIcon, ArrowRightIcon, UserIcon, XIcon, 
    EnvelopeIcon, PhoneIcon, PlusIcon, WrenchScrewdriverIcon, DocumentTextIcon, ClipboardIcon, CheckIcon, ShareIcon, TrashIcon, 
    CodeBracketIcon, ShieldCheckIcon, SparklesIcon, BrainwaveIcon, PaperclipIcon, SendIcon, MicrophoneIcon, YouTubeIcon, 
    TelegramIcon, UKFlagIcon, IranFlagIcon, BoltIcon, LibraryIcon, SignalIcon, EnterpriseWorkbenchIcon
} from './components/Icons';

interface ToolGroup {
  titleKey: keyof {
        smartAssistants: string;
        knowledgeBase: string;

        researchAndWriting: string;
        documentAndCaseAnalysis: string;
        documentDrafting: string;
        specializedDomains: string;
        automation: string;
    };
  tools: { key: ToolKey; icon: React.FC<{ className?: string }> }[];
}

export const RESPONSE_MODE_AFFECTED_TOOLS: ToolKey[] = [
    'mainLegalResearch',
    'judicialResearch',
    'enterpriseWorkbench',
    'citationVerifier',
    'peerReview',
    'comparativeAnalysis',
    'dialecticalReasoning',
    'legislativeIntentAnalysis',
    'analysisAndStrategy',
    'opinionDrafting',
    'officialLetterDrafting',
    'automationAgents'
];

// Define tools for "Legal Research" Site (Research, Book & Article Authoring + Shared Tools)
export const LEGAL_RESEARCH_TOOLS: ToolKey[] = [
    'mainLegalResearch',
    'enterpriseWorkbench',
    'translator',
    'citationVerifier',
    'researchMySources',
    'researchArchive',
    'researchToPublication',
    'peerReview',
    'deepExamDesigner',
    'comparativeAnalysis',
    'dialecticalReasoning',
    'legislativeIntentAnalysis',
    'multimediaAnalysis',
    'officialLetterDrafting',
    'automationAgents'
];

// Define tools for "Judicial Research" Site (Litigation, Courts, Judges, Counsel + Shared Tools)
export const JUDICIAL_RESEARCH_TOOLS: ToolKey[] = [
    'judicialResearch',
    'enterpriseWorkbench',
    'translator',
    'opinionDrafting',
    'citationVerifier',
    'legalCalculator',
    'peerReview',
    'researchMySources',
    'caseFileArchive',
    'comparativeAnalysis',
    'dialecticalReasoning',
    'legislativeIntentAnalysis',
    'analysisAndStrategy',
    'discoveryAndDeposition',
    'multimediaAnalysis',
    'judicialDocuments',
    'contractDraftingAndNegotiation',
    'officialLetterDrafting',
    'automationAgents',
    'energyDisputes',
    'internationalTrade',
    'arbitrationAndTreaty',
    'corporateMnaDueDiligence',
    'regulatoryCompliancePrivacy',
    'ipAndTechLaw',
    'laborAndEmployment',
    'criminalDefenseAndForensics',
    'insolvencyAndRestructuring',
    'customsDisputes',
    'bankingDisputes',
    'taxDisputes',
    'municipalDisputes',
    'registrationAffairs',
    'adminCourtDisputes',
    'governmentalSanctions'
];

export const toolGroups: ToolGroup[] = [
    {
        titleKey: 'smartAssistants',
        tools: [
            { key: 'mainLegalResearch', icon: BrainwaveIcon },
            { key: 'judicialResearch', icon: GavelIcon },
            { key: 'enterpriseWorkbench', icon: EnterpriseWorkbenchIcon },
            { key: 'translator', icon: LanguagesIcon },
            { key: 'opinionDrafting', icon: ScaleIcon },
            { key: 'citationVerifier', icon: ShieldCheckIcon },
            { key: 'legalCalculator', icon: CalculatorIcon }
        ]
    },
    {
        titleKey: 'knowledgeBase',
        tools: [
            { key: 'researchMySources', icon: DatabaseIcon },
            { key: 'caseFileArchive', icon: ArchiveIcon },
            { key: 'researchArchive', icon: ArchiveIcon }
        ]
    },
    {
        titleKey: 'researchAndWriting',
        tools: [
            { key: 'researchToPublication', icon: GraduationCapIcon },
            { key: 'peerReview', icon: MicroscopeIcon },
            { key: 'deepExamDesigner', icon: ClipboardIcon },
            { key: 'comparativeAnalysis', icon: ArrowsRightLeftIcon },
            { key: 'dialecticalReasoning', icon: ChatBubbleBottomCenterTextIcon },
            { key: 'legislativeIntentAnalysis', icon: BookIcon }
        ]
    },
    {
        titleKey: 'documentAndCaseAnalysis',
        tools: [
            { key: 'analysisAndStrategy', icon: MicroscopeIcon },
            { key: 'discoveryAndDeposition', icon: ViewfinderCircleIcon },
            { key: 'multimediaAnalysis', icon: FilmIcon }
        ]
    },
    {
        titleKey: 'documentDrafting',
        tools: [
            { key: 'judicialDocuments', icon: FeatherIcon },
            { key: 'contractDraftingAndNegotiation', icon: ClipboardIcon },
            { key: 'officialLetterDrafting', icon: EnvelopeIcon }
        ]
    },
    {
        titleKey: 'automation',
        tools: [
            { key: 'automationAgents', icon: SparklesIcon }
        ]
    },
    {
        titleKey: 'specializedDomains',
        tools: [
            { key: 'energyDisputes', icon: BoltIcon },
            { key: 'internationalTrade', icon: GlobeIcon },
            { key: 'arbitrationAndTreaty', icon: ScaleIcon },
            { key: 'corporateMnaDueDiligence', icon: BuildingIcon },
            { key: 'regulatoryCompliancePrivacy', icon: ShieldCheckIcon },
            { key: 'ipAndTechLaw', icon: SparklesIcon },
            { key: 'laborAndEmployment', icon: UserIcon },
            { key: 'criminalDefenseAndForensics', icon: GavelIcon },
            { key: 'insolvencyAndRestructuring', icon: BanknotesIcon },
            { key: 'customsDisputes', icon: TruckIcon },
            { key: 'bankingDisputes', icon: BanknotesIcon },
            { key: 'taxDisputes', icon: BanknotesIcon },
            { key: 'municipalDisputes', icon: BuildingIcon },
            { key: 'registrationAffairs', icon: DocumentTextIcon },
            { key: 'adminCourtDisputes', icon: GavelIcon },
            { key: 'governmentalSanctions', icon: ShieldExclamationIcon }
        ]
    }
];

export const subToolIconMap: Partial<Record<SubToolKey, React.FC<{ className?: string }>>> = {
    // Analysis & Strategy
    textAnalyzer: DocumentTextIcon,
    documentAndContractAnalyzer: DocumentTextIcon,
    judicialPrecedentFinder: GavelIcon,
    argumentMapper: ArrowsRightLeftIcon,
    causationAnalyzer: PuzzlePieceIcon,
    evidenceAnalyzer: MicroscopeIcon,
    legalRiskAssessor: ShieldExclamationIcon,
    conflictAnalyzer: SparklesIcon,
    claimElementDecomposer: PuzzlePieceIcon,
    judicialScenarioAnalyst: BrainwaveIcon,
    interrogationScenarioDesigner: ChatBubbleBottomCenterTextIcon,
    negotiationAssistant: ChatBubbleBottomCenterTextIcon,

    // Research to Publication
    research_findTopic: ViewfinderCircleIcon,
    research_writeProposal: FeatherIcon,
    research_structureProposal: DocumentTextIcon,
    research_elevateToScientificWork: GraduationCapIcon,
    research_scientificWriting: FeatherIcon,
    research_peerReview: MicroscopeIcon,
    research_plagiarismCheck: ShieldCheckIcon,
    research_publicationAssistant: SparklesIcon,

    // Document Drafting
    generateLegalPetition: FeatherIcon,
    generateCriminalComplaint: FeatherIcon,
    generateDefenseBrief: FeatherIcon,

    // Automation
    automation_legalResearch: BrainwaveIcon,
    automation_briefDrafter: FeatherIcon,
    automation_courtRulingPrediction: GavelIcon,
    automation_caseSummarizer: DocumentTextIcon,
    automation_judicialReasoningAnalyzer: BrainwaveIcon,
    automation_crossBorderAgent: GlobeIcon,

    // Research Archive Subtools
    researchArchive_extract: DocumentTextIcon,
    researchArchive_classify: BookmarkIcon,
    researchArchive_synthesis: FeatherIcon
};

export const categoryIconMap: Record<string, React.FC<{ className?: string }>> = {
    analysis: MicroscopeIcon,
    strategy: SparklesIcon,
    research: GraduationCapIcon,
    writing: FeatherIcon,
    review: ShieldCheckIcon,
    civil_docs: DocumentTextIcon,
    criminal_docs: DocumentTextIcon,
    admin_docs: DocumentTextIcon,
    general_agents: BrainwaveIcon,
    specialized_agents: SparklesIcon,
    drafting_agents: FeatherIcon,
    international_agents: GlobeIcon
};

export const countries = [
    { key: 'Iran', labelFa: 'ایران 🇮🇷 (نظام حقوقی جامع ایران)', labelEn: 'Iran 🇮🇷 (Comprehensive Iranian Legal System)' },
    { key: 'USA', labelFa: 'آمریکا 🇺🇸 (کامن‌لا / فدرال و ایالات)', labelEn: 'United States 🇺🇸 (Common Law / Federal)' },
    { key: 'UK', labelFa: 'انگلستان 🇬🇧 (کامن‌لا / رویه قضایی و استاتو)', labelEn: 'United Kingdom 🇬🇧 (Common Law / Precedents)' },
    { key: 'France', labelFa: 'فرانسه 🇫🇷 (حقوق رومی-ژرمنی / کد ناپلئون)', labelEn: 'France 🇫🇷 (Civil Law / Code Civil)' },
    { key: 'Germany', labelFa: 'آلمان 🇩🇪 (حقوق ژرمنی / BGB مدون)', labelEn: 'Germany 🇩🇪 (Civil Law / BGB Germanic)' },
    { key: 'Canada', labelFa: 'کانادا 🇨🇦 (کامن‌لا / نظام دوفرهنگی کبک)', labelEn: 'Canada 🇨🇦 (Common Law / Quebec Civil)' },
    { key: 'Australia', labelFa: 'استرالیا 🇦🇺 (کامن‌لا / رویه قضایی فدرال)', labelEn: 'Australia 🇦🇺 (Common Law / High Court)' },
    { key: 'Switzerland', labelFa: 'سوئیس 🇨🇭 (حقوق مدنی مدون / ZGB)', labelEn: 'Switzerland 🇨🇭 (Civil Law / ZGB Swiss)' },
    { key: 'Japan', labelFa: 'ژاپن 🇯🇵 (حقوق مدون / شش قانون روپو)', labelEn: 'Japan 🇯🇵 (Civil Law / Six Codes)' },
    { key: 'Singapore', labelFa: 'سنگاپور 🇸🇬 (کامن‌لا / هاب داوری و تجارت بین‌الملل)', labelEn: 'Singapore 🇸🇬 (Common Law / Commercial Hub)' },
    { key: 'India', labelFa: 'هندوستان 🇮🇳 (کامن‌لا / قوانین مدون پارلمان)', labelEn: 'India 🇮🇳 (Common Law / Statutory)' },
    { key: 'UAE', labelFa: 'امارات 🇦🇪 (حقوق مدنی / تجاری و شرعی ترکیبی)', labelEn: 'UAE 🇦🇪 (Mixed Civil / DIFC / Sharia)' },
    { key: 'Qatar', labelFa: 'قطر 🇶🇦 (حقوق مدنی / تجاری و شرعی ترکیبی)', labelEn: 'Qatar 🇶🇦 (Mixed Civil / QFC / Sharia)' },
    { key: 'SaudiArabia', labelFa: 'عربستان 🇸🇦 (حقوق شرعی / نظام تقنین نوین)', labelEn: 'Saudi Arabia 🇸🇦 (Codified Sharia & Civil Transactions Law)' },
    { key: 'Egypt', labelFa: 'مصر 🇪🇬 (حقوق مدنی سنهوری / ترکیبی عربی)', labelEn: 'Egypt 🇪🇬 (Mixed Sanhouri Civil Law)' },
    { key: 'Turkey', labelFa: 'ترکیه 🇹🇷 (حقوق نوشته رومی-ژرمنی)', labelEn: 'Turkey 🇹🇷 (Civil Law / Continental)' },
    { key: 'China', labelFa: 'چین 🇨🇳 (حقوق مدنی سوسیالیستی / کتاب قانون مدنی ۲۰۲۱)', labelEn: 'China 🇨🇳 (Civil Code of PRC / Socialist)' },
    { key: 'Russia', labelFa: 'روسیه 🇷🇺 (حقوق رومی-ژرمنی / قانون مدنی فدرال)', labelEn: 'Russia 🇷🇺 (Civil Law / Federal Codes)' },
    { key: 'Lebanon', labelFa: 'لبنان 🇱🇧 (حقوق مدنی فرانسه / سیستم احوال شخصیه)', labelEn: 'Lebanon 🇱🇧 (Civil Law / French Heritage)' },
    { key: 'Iraq', labelFa: 'عراق 🇮🇶 (حقوق مدنی ترکیبی سنهوری / اسلامی)', labelEn: 'Iraq 🇮🇶 (Civil Code / Mixed Islamic)' },
    { key: 'Brazil', labelFa: 'برزیل 🇧🇷 (حقوق مدون آمریکای لاتین)', labelEn: 'Brazil 🇧🇷 (Civil Law / Latin America)' },
    { key: 'EU', labelFa: 'اتحادیه اروپا 🇪🇺 (نظام حقوقی فراملی / معاهدات و CJEU)', labelEn: 'European Union 🇪🇺 (Supranational / CJEU)' },
    { key: 'International', labelFa: 'حقوق بین‌الملل 🌐 (دیوان لاهه ICJ / کنوانسیون‌های ژنو و وین)', labelEn: 'International Law 🌐 (ICJ / Treaties & Custom)' }
];

export const RESPONSE_LANGUAGES = [
    { key: 'fa', labelFa: 'فارسی (پیش‌فرض)', labelEn: 'Persian (Default)', flag: '🇮🇷' },
    { key: 'en', labelFa: 'English (انگلیسی)', labelEn: 'English', flag: '🇬🇧' },
    { key: 'ar', labelFa: 'العربية (عربی)', labelEn: 'Arabic', flag: '🇸🇦' },
    { key: 'fr', labelFa: 'Français (فرانسوی)', labelEn: 'French', flag: '🇫🇷' },
    { key: 'de', labelFa: 'Deutsch (آلمانی)', labelEn: 'German', flag: '🇩🇪' },
    { key: 'es', labelFa: 'Español (اسپانیایی)', labelEn: 'Spanish', flag: '🇪🇸' },
    { key: 'zh', labelFa: '中文 (چینی)', labelEn: 'Chinese', flag: '🇨🇳' }
] as const;

export const INPUT_DOC_LANGUAGES = [
    { key: 'auto', labelFa: 'تشخیص خودکار (Auto)', labelEn: 'Auto Detect' },
    { key: 'fa', labelFa: 'فارسی (Persian)', labelEn: 'Persian' },
    { key: 'en', labelFa: 'English (انگلیسی)', labelEn: 'English' },
    { key: 'ar', labelFa: 'العربية (عربی)', labelEn: 'Arabic' },
    { key: 'fr', labelFa: 'Français (فرانسوی)', labelEn: 'French' },
    { key: 'de', labelFa: 'Deutsch (آلمانی)', labelEn: 'German' }
] as const;

