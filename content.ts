import { Language, LanguageContent, ToolKey, HubToolContent, SubToolContent, SubToolKey, IntegratedToolContent, ChatContent, ToolContent, GroupGuide } from './types';
import { 
    enFindTopicSteps, faFindTopicSteps, 
    faAnalyticalCalculatorWizardSteps, enAnalyticalCalculatorWizardSteps, 
    enPublicationAssistantSteps, faPublicationAssistantSteps, 
    faBankingWizardSteps, enBankingWizardSteps, faCustomsWizardSteps, enCustomsWizardSteps, 
    faSanctionsWizardSteps, enSanctionsWizardSteps, faAdminCourtWizardSteps, enAdminCourtWizardSteps, 
    faRegistrationWizardSteps, enRegistrationWizardSteps, enMunicipalWizardSteps, faMunicipalWizardSteps, 
    faTaxWizardSteps, enTaxWizardSteps, enInternationalTradeWizardSteps, faInternationalTradeWizardSteps,
    faEnergyWizardSteps, enEnergyWizardSteps,
    enGenericDocumentSteps, faGenericDocumentSteps,
    faWriteProposalSteps, enWriteProposalSteps,
    faStructureProposalSteps, enStructureProposalSteps,
    faElevateToScientificWorkSteps, enElevateToScientificWorkSteps,
    faScientificWritingSteps, enScientificWritingSteps,
    faPeerReviewSteps, enPeerReviewSteps,
    faPlagiarismCheckSteps, enPlagiarismCheckSteps,
    faOpinionDraftingWizardSteps, enOpinionDraftingWizardSteps,
    faCitationVerifierWizardSteps, enCitationVerifierWizardSteps,
    faDeepExamDesignerSteps, enDeepExamDesignerSteps, faDeepExamGraderSteps, enDeepExamGraderSteps, faResearchExtractSteps, enResearchExtractSteps, faResearchClassifySteps, enResearchClassifySteps, faResearchSynthesisSteps, enResearchSynthesisSteps,
    faAutonomousAgentSteps, enAutonomousAgentSteps,
    faAutonomousAuditorSteps, enAutonomousAuditorSteps,
    faAutonomousPredictionSteps, enAutonomousPredictionSteps,
    faAutonomousBriefSteps, enAutonomousBriefSteps,
    faAutonomousCrossBorderSteps, enAutonomousCrossBorderSteps,
    faAutonomousReasoningSteps, enAutonomousReasoningSteps,
    faOfficialLetterWizardSteps, enOfficialLetterWizardSteps,
    faJudicialOfficialLetterWizardSteps, enJudicialOfficialLetterWizardSteps,
    faArbitrationAndTreatyWizardSteps, enArbitrationAndTreatyWizardSteps,
    faCorporateMnaWizardSteps, enCorporateMnaWizardSteps,
    faRegulatoryComplianceWizardSteps, enRegulatoryComplianceWizardSteps,
    faContractDraftingWizardSteps, enContractDraftingWizardSteps,
    faDiscoveryDepositionWizardSteps, enDiscoveryDepositionWizardSteps,
    faIpAndTechLawWizardSteps, enIpAndTechLawWizardSteps,
    faLaborEmploymentWizardSteps, enLaborEmploymentWizardSteps,
    faCriminalDefenseWizardSteps, enCriminalDefenseWizardSteps,
    faInsolvencyRestructuringWizardSteps, enInsolvencyRestructuringWizardSteps,
    faMainLegalResearchSteps, enMainLegalResearchSteps,
    faJudicialResearchSteps, enJudicialResearchSteps,
    faComparativeAnalysisSteps, enComparativeAnalysisSteps,
    faDialecticalReasoningSteps, enDialecticalReasoningSteps,
    faLegislativeIntentAnalysisSteps, enLegislativeIntentAnalysisSteps,
    faTextAnalyzerSteps, enTextAnalyzerSteps,
    faDocContractAnalyzerSteps, enDocContractAnalyzerSteps,
    faDocumentDiscrepancySteps, enDocumentDiscrepancySteps,
    faJudicialPrecedentFinderSteps, enJudicialPrecedentFinderSteps,
    faArgumentMapperSteps, enArgumentMapperSteps,
    faCausationAnalyzerSteps, enCausationAnalyzerSteps,
    faJudicialDocumentsWizardSteps, enJudicialDocumentsWizardSteps,
    faCitationVerifierResearchSteps, enCitationVerifierResearchSteps,
    faComparativeResearchSteps, enComparativeResearchSteps,
    faDialecticalResearchSteps, enDialecticalResearchSteps,
    faLegislativeIntentResearchSteps, enLegislativeIntentResearchSteps,
    faAutonomousResearchAcademicSteps, enAutonomousResearchAcademicSteps,
    faAutonomousCrossBorderAcademicSteps, enAutonomousCrossBorderAcademicSteps,
    faAutonomousReasoningAcademicSteps, enAutonomousReasoningAcademicSteps,
    faMultimediaForensicsSteps, enMultimediaForensicsSteps,
    faMultimediaAcademicSteps, enMultimediaAcademicSteps
} from './wizards';
import { enTranslatorSteps, faTranslatorSteps } from './wizards';
import { BASE_INSTRUCTION_EN, BASE_INSTRUCTION_FA } from './instructions';

// --- COMPREHENSIVE SUB-TOOL GUIDES ---
export const enDetailedGuides: Record<string, GroupGuide> = {
    smartAssistants: {
        title: "Strategic & Analytical Assistants",
        nature: "High-precision forensic, practical, and analytical legal tools covering written/multimedia evidence & live courtroom simulation, enterprise contract vaults, statutory & precedent research, 3-stage legal translation, judicial/quasi-judicial opinion drafting, 5-layer citation auditing, financial delay-damage computation, peer review, and AI-resistant doctoral exam engineering.",
        distinction: "Bridges pure doctoral doctrine with active trial and appellate workflows: connects directly to the verified legal corpus, runs live online statutory verification, enforces zero citation hallucination, and separates primary citations from analytical model deductions.",
        example: "Auditing a commercial arbitration brief with the Citation Auditor, calculating statutory delay damages, and rehearsing oral defense before an inquisitive appellate judge inside the Live Voice Courtroom."
    },
    knowledgeBase: {
        title: "Private Knowledge Base & Smart Document Archive",
        nature: "Encrypted, folder-structured personal legal library (Law Books, Articles, Statutes, Case Files, Theses, Custom Folders) paired with multi-document Case Dossier Analytics and Scholarly Study Cards & Literature Bank hubs.",
        distinction: "Prioritizes your own primary sources above external commentary using semantic keyword-density ranking, normalized Persian/Arabic/English full-text search, and keyword-centered excerpt extraction across lengthy PDFs and DOCX records.",
        example: "Uploading 40 litigation briefs and treatises, extracting structured scholarly study slips with pinpoint citations, and cross-examining date discrepancies across opposition filings."
    },
    researchAndWriting: {
        title: "Book & Article Authoring & Scholarly Production",
        nature: "End-to-end doctoral academic production suite guiding researchers from 4-card comparative topic discovery and 10-part proposal engineering through book chapter and law-review drafting, originality verification, and strict journal formatting.",
        distinction: "Rejects superficial prose by enforcing a two-part scholarly architecture (Verified Normative Basis + Dialectical Doctrinal Analysis), sequential Golden Pattern footnotes, and interactive online refinement of research gaps.",
        example: "Discovering 4 novel doctoral topics via live academic search, generating an accredited 10-part proposal, elevating raw notes into a publishable book chapter or journal article, and checking style compliance."
    },
    documentAndCaseAnalysis: {
        title: "Evidence Engineering, Discovery & Strategic Case Analytics",
        nature: "Multi-dimensional litigation diagnostics combining Comparative Jurisprudence across civil, common, and Islamic law, Socratic Dialectical Critique (Thesis–Antithesis–Synthesis), Legislative Intent reconstruction, Litigation Discovery & Witness Examination, and 6 specialized analytical workshops (linguistic semantics, clause risk, cross-document contradiction, precedent matching, argument fallacy mapping, and proximate cause attribution).",
        distinction: "Maintains strict boundaries between primary and comparative legal regimes while reverse-engineering opposing briefs and discovery bundles to expose implicit admissions, chronological conflicts, and reversible reasoning flaws.",
        example: "Applying Dialectical Critique to uncover hidden waiver traps, constructing a pinpoint-cited witness cross-examination tree across 40 exhibits, and auditing contract risk."
    },
    documentDrafting: {
        title: "Contract Playbooks, Official Letters & Judicial Document Engineering",
        nature: "Master drafting suite for commercial contract drafting & 3-tier negotiation playbooks, court-ready civil petitions, criminal complaints, appellate defense briefs, judicial court letters, and ISO-standard ministerial, academic, and diplomatic correspondence.",
        distinction: "Mandatory live online lookup of current procedural codes, Judiciary circulars, ministerial bylaws, and market contracting standards prior to drafting, delivered alongside fallback clause ladders and comparative lexical elevation tables.",
        example: "Drafting a complete SaaS/EPC agreement with Preferred/Fallback/Walk-Away indemnity positions, a Supreme Court cassation petition, or refining a formal ministerial letter grounded in live-verified regulations."
    },
    specializedDomains: {
        title: "Specialized Economic, IP, Criminal, Labor, Insolvency & Regulatory Domains",
        nature: "Sixteen vertical practice assistants tailored with domain-specific wizards for International Commercial & Treaty Arbitration, Cross-Border Corporate/M&A Due Diligence, Global Data Privacy & AI Governance, Intellectual Property & Tech Licensing, Labor & Employment Law, Criminal Defense & Sentencing Strategy, Bankruptcy & Insolvency Restructuring, Energy & Oil/Gas, International Trade, Customs Valuation, Banking Facilities, Corporate Tax Audits, Municipal Zoning, Cadastral Title Disputes, Administrative Judicial Review, and Market Competition Sanctions.",
        distinction: "Captures hyper-technical sector treaties, institutional arbitration rules, due-diligence risk matrices, IP prosecution rules, criminal suppression defects, insolvency waterfalls, and administrative tribunal procedures grounded across all 23 sovereign jurisdictions.",
        example: "Drafting an ICC Request for Arbitration, executing a Cross-Border SPA Due Diligence audit, preparing a Patent FTO opposition, or structuring a corporate insolvency reorganization schedule."
    },
    automation: {
        title: "Smart System of Autonomous Legal Agents",
        nature: "Goal-oriented autonomous multi-step reasoning agents powered by flagship Google Gemini, executing self-directed planning, question decomposition, hybrid Personal Library and allow-listed online retrieval, citation verification, conflict detection, and live Audit Trail & Evidence Graph visualization.",
        distinction: "Handles massive multi-file mandates independently—cross-border comparative audits, judicial outcome forecasting, Ratio Decidendi vs. Obiter Dicta deconstruction, and procedural brief drafting—while marking model deductions with explicit inference tags.",
        example: "Deploying the Autonomous Cross-Border Agent to audit a multi-jurisdictional energy JV under CISG, English Common Law, and domestic statutes with a full verifiable Evidence Graph."
    }
};

const faDetailedGuides: Record<string, GroupGuide> = {
    smartAssistants: {
        title: "دستیاران استراتژیک و تحلیل مهارتی",
        nature: "مجموعه‌ای یکپارچه از ابزارهای فوق‌تخصصی و عملیاتی شامل میز کار ادله مکتوب، چندرسانه‌ای و تالار زنده دیوان آوا، فرامیز سازمانی، پژوهش عمیق حقوقی در قوانین و رویه قضایی، ترجمه تخصصی حقوقی، انشاء رأی قضایی و شبه‌قضایی، اعتبارسنجی استنادات و آراء، محاسبه‌گر حقوقی و مالی، داوری علمی و کارگاه طراحی و تصحیح آزمون‌های تحلیلی.",
        distinction: "تلفیق پژوهش عمیق دکترینال با نیازهای آنی صحن دادگاه و دفاتر وکالت؛ اتصال مستقیم به مخزن منقح قوانین و جستجوی زنده منابع معتبر، اعمال سخت‌گیرانه پروتکل صفر توهم استنادی، تفکیک صریح نص قانون از استنباط مدل و پشتیبانی کامل از خروجی‌های رسمی دادگاهی.",
        example: "ممیزی لایحه داوری در ابزار اعتبارسنجی استنادات، محاسبه خسارت تأخیر تأدیه بر پایه شاخص بانک مرکزی و تمرین دفاع شفاهی در برابر قاضی تفتیشی در دیوان آوا."
    },
    knowledgeBase: {
        title: "کتابخانه شخصی و آرشیو هوشمند اسناد",
        nature: "مخزن رمزنگاری‌شده و پوشه‌بندی‌شده شخصی (کتب حقوقی، مقالات، قوانین، پرونده‌های مدنی/کیفری/تجاری و پوشه‌های اختصاصی) در کنار دو کارگاه جامع «مدیریت و تحلیل جامع پرونده‌ها» و «بانک فیش‌های پژوهشی و ادبیات تحقیق».",
        distinction: "اولویت مطلق به مستندات دست‌اول کاربر بر متون عمومی، جستجوی تمام‌متن با نرمال‌سازی حروف عربی/فارسی و اعداد و مترادف‌یابی حقوقی، استخراج مقاطع متمرکز بر کلیدواژه از فایل‌های حجیم و تبدیل خودکار یادداشت‌ها به کارت‌های فیش ساختاریافته.",
        example: "بارگذاری ۴۰ جلد کتاب و لایحه در کتابخانه شخصی، استخراج فیش‌های علمی استاندارد و ردیابی تناقضات تاریخی در پرونده‌های بایگانی‌شده."
    },
    researchAndWriting: {
        title: "پژوهش و تدوین کتاب و مقاله علمی",
        nature: "زنجیره کامل تولید آثار علمی حقوقی در تراز دکتری و هیئت علمی؛ از کشف موضوعات بدیع با اصلاح تعاملی و تدوین طرح تحقیق (پروپوزال) ۱۰ بخشی تا نگارش فصول کتاب، ارتقای پیش‌نویس به مقاله علمی-پژوهشی، اصالت‌سنجی و انطباق نهایی با شیوه‌نامه نشریات.",
        distinction: "ممنوعیت مطلق کلی‌گویی و الزام به معماری دوبخشی (بخش الف: نصوص تقنینی و مستندات؛ بخش ب: نقد دکترینال و تحلیل ماهوی)، همراه با شماره‌گذاری ترتیبی و پاورقی‌های ۴ خطی الگوی طلایی بدون هیچ‌گونه منبع‌سازی جعلی.",
        example: "تولید ۴ موضوع بدیع دکتری در استودیوی تعاملی، تبدیل فوری موضوع برگزیده به طرح تحقیق جامع و نگارش فصول کتاب یا مقاله مطابق شیوه‌نامه نشریات تراز اول."
    },
    documentAndCaseAnalysis: {
        title: "مهندسی ادله، کشف اسناد و کالبدشکافی پرونده",
        nature: "مجموعه تخصصی واکاوی تطبیقی و تشخیصی شامل تحلیل فقهی و حقوقی تطبیقی، نقد دیالکتیکی سه‌مرحله‌ای (وضع، برابرنهاد، هم‌نهاد)، بازسازی تاریخچه تقنین و اراده مقنن، کارگاه کشف ادله و گاه‌شمار وقایع و بازجویی شهود، و ۶ کارگاه تحلیلی (تحلیل زبان‌شناختی متن، ارزیابی ریسک و بطلان شروط قرارداد، کشف تناقض اسناد، جستجوی آرای مشابه، نقشه‌برداری مغالطات و بررسی رابطه علیت).",
        distinction: "مرزبندی اکید میان قلمرو حقوقی اصلی و نظام‌های حقوقی تطبیقی بدون خلط مفاهیم، در کنار مهندسی معکوس لوایح و اسناد پرونده برای کشف اقاریر ضمنی، ساخت گاه‌شمار مستند به صفحه و طراحی پرسش‌های زنجیره‌ای جرح شهود.",
        example: "اجرای نقد دیالکتیکی بر لایحه دفاعیه، ساخت گاه‌شمار مستند وقایع از میان ۴۰ سند پرونده به همراه سناریوی بازجویی متقابل شاهد، یا تطبیق ناهمخوانی تاریخ چک با اظهارات شهود."
    },
    documentDrafting: {
        title: "تنظیم اسناد قضایی، قراردادها و مکاتبات رسمی",
        nature: "کارگاه تخصصی تنظیم قراردادهای تجاری و کتابچه معیارهای سه‌سطحی مذاکره (پیشنهاد مطلوب، موضع میانی و خط قرمز)، تنظیم دادخواست‌های مدنی، شکوائیه‌های کیفری، لوایح تجدیدنظر و فرجام، مکاتبات رسمی قضایی و نامه‌های رسمی اداری، دانشگاهی و دیپلماتیک مطابق استانداردهای بین‌المللی.",
        distinction: "الزام به استعلام زنده آنلاین از آخرین قوانین آیین دادرسی، بخشنامه‌های رئیس قوه قضائیه، مصوبات هیئت وزیران و استانداردهای قراردادی پیش از نگارش، همراه با جدول شروط جایگزین مذاکره‌ای و مقایسه واژگانی فاخر قضایی و اداری.",
        example: "تنظیم پیش‌نویس کامل قرارداد مشارکت یا خدمات نرم‌افزاری با جدول شروط سه‌سطحی، تنظیم نامه رسمی قضایی خطاب به شعبه اجرای احکام یا اصلاح نامه وزارتی بر اساس جدیدترین بخشنامه‌ها."
    },
    specializedDomains: {
        title: "دپارتمان حوزه‌های تخصصی حقوقی و تنظیم‌گری",
        nature: "شانزده دستیار تخصصی مجهز به پرسش‌نامه‌های تعاملی گام‌به‌گام در حوزه‌های داوری بین‌المللی و معاهدات، حقوق شرکت‌ها و ادغام و تملک، انطباق مقرراتی و حفاظت از داده‌ها، مالکیت فکری و لیسانس فناوری، حقوق کار و تأمین اجتماعی، دفاع کیفری و جرائم اقتصادی، ورشکستگی و اعسار، حقوق انرژی، تجارت بین‌الملل، گمرک، بانک، مالیات، اراضی و شهرداری، ثبت اسناد، دیوان عدالت اداری و تعزیرات.",
        distinction: "دریافت متغیرهای فنی، معاهداتی، کیفری، ثبتی و تجاری هر حوزه از طریق فرم‌های تعاملی گام‌به‌گام و تطبیق عمیق با قوانین ملی و بین‌المللی ۲۳ قلمرو حقوقی جهان با جستجوی زنده برخط.",
        example: "تنظیم درخواست داوری بین‌المللی، دفاع کیفری در جرائم اقتصادی و ایرادات تشریفات بازجویی، ممیزی اختراع و علامت تجاری، مطالبه حقوق کار در هیئت حل اختلاف، یا تنظیم طرح بازسازی بدهی در ورشکستگی."
    },
    automation: {
        title: "سامانه هوشمند عامل‌های خودکار حقوقی",
        nature: "واحدهای عامل خودمختار و چندمرحله‌ای مبتنی بر برترین مدل تفکر جمینای دارای چرخه کامل برنامه‌ریزی مستقل، تجزیه به پرسش‌های فرعی، جستجوی ترکیبی در کتابخانه شخصی و منابع معتبر آنلاین، راستی‌آزمایی استنادات، کشف تعارض هنجارها و ترسیم گراف شواهد و مسیر ممیزی.",
        distinction: "اجرای خودکار مأموریت‌های سنگین اعم از پژوهش چندمنبعی، ممیزی پرونده‌های قطور، مطالعات تطبیقی فرامرزی، پیش‌بینی احتمال برد در دادگاه، تفکیک مبنای اصلی رأی از مطالب حاشیه‌ای و تنظیم لوایح کامل با نشانه‌گذاری صریح استنباط‌های هوش مصنوعی.",
        example: "سپردن مأموریت بررسی قرارداد سرمایه‌گذاری خارجی در کنار تحلیل تطبیقی کنوانسیون وین و حقوق فرانسه به عامل مختار با خروجی قابل ردیابی در مسیر ممیزی."
    }
};

const enChatContent: ChatContent = {
    title: "AI Legal Assistant",
    poweredBy: "Powered by Google Gemini 4 Hydrogen (Doctoral Standard)",
    toolGroupTitles: {
        smartAssistants: "Smart Assistants",
        knowledgeBase: "Knowledge Base",
        researchAndWriting: "Book & Article Authoring",
        documentAndCaseAnalysis: "Evidence & Case Analysis",
        documentDrafting: "Judicial & Contract Drafting",
        automation: "Automation Agents",
        specializedDomains: "Specialized Domains"
    },
    tools: {
        liveConsultation: {
            type: 'integrated',
            title: 'Live Voice Courtroom & Media Lab',
            description: 'Legacy entry routed to the unified Written, Multimedia & Live Voice Courtroom workbench.',
            placeholder: '',
            systemInstruction: '',
            supportsFileUpload: true
        , interactiveSteps: enGenericDocumentSteps },
        enterpriseWorkbench: {
            type: 'integrated',
            title: 'Enterprise Legal Workbench',
            researchTitle: 'Academic Research & Treatise Workbench',
            description: 'Full-scale matter-centric litigation & transaction platform featuring auto-classified Case Vaults (ZIP/EML/Folder sync), parallel Review Tables with verbatim quotes, conditional litigation workflows, Playbook contract redlining with native DOCX Track Changes, chronology/deadlines tracker, and Ethical Wall governance.',
            researchDescription: 'Comprehensive scholarly research workspace featuring auto-classified Treatise/Article/Statute Vaults, Systematic Literature Review (SLR) extraction matrices, doctoral research & publication pipelines, OSCOLA/Bluebook/ISC manuscript standards, doctrinal genealogy timelines, and strict zero-hallucination citation grounding.',
            placeholder: '',
            researchPlaceholder: '',
            systemInstruction: '',
            researchSystemInstruction: '',
            supportsFileUpload: true
        },
        mainLegalResearch: {
            type: 'integrated',
            title: 'Statute Research',
            description: 'Doctoral-level comprehensive statutory and doctrinal research engine integrating constitutional principles, codified statutes, executive bylaws, Supreme Court uniform precedents, and comparative treatises grounded against the curated Legal Corpus and live official sources.',
            placeholder: 'Inquire on any complex doctrinal issue...',
            systemInstruction: 'Perform exhaustive doctoral-level legal research across all applicable hierarchies of norms (constitutional, statutory, regulatory), binding Supreme Court uniform rulings, and divergent scholarly jurisprudence. Cite exact article numbers and conclude with Golden Pattern scholarly footnotes. Brief summaries are strictly prohibited.',
            supportsFileUpload: true,
            useGoogleSearch: true
        , interactiveSteps: enMainLegalResearchSteps },
        judicialResearch: {
            type: 'integrated',
            title: 'Precedent Analysis',
            description: 'Specialized courtroom diagnostic engine tracking prevailing trial and appellate judicial tendencies, binding Supreme Court Uniform Precedents, Judiciary Legal Department advisory opinions, and practical evidentiary/enforcement outcomes.',
            placeholder: 'Query specific judicial precedents or uniformity rulings...',
            systemInstruction: 'Analyze prevailing trial and appellate court practices, Supreme Court uniform rulings, and precedent files in multi-paragraph doctoral depth. Contrast doctrinal views with real courtroom outcomes and conclude with Golden Pattern scholarly footnotes.',
            supportsFileUpload: true,
            useGoogleSearch: true
        , interactiveSteps: enJudicialResearchSteps },
        translator: {
            type: 'integrated',
            title: 'Specialized Judicial Decision Translation & Analysis',
            researchTitle: 'Specialized Legal Translation & Text Analysis',
            description: 'Precision comparative translation & judicial analysis workbench for domestic, foreign, and international court verdicts, appellate/cassation decrees, and arbitral awards strictly executing three stages: (1) verbatim-faithful verdict rendering enclosed in guillemets, (2) judicial & procedural terminology with authoritative citations, and (3) doctoral dissection of ratio decidendi, obiter dicta, dispositif, and appellate/enforcement implications.',
            researchDescription: 'Precision comparative legal translation workbench for scholarly treatises, statutes, and academic articles strictly executing three stages: (1) verbatim-faithful rendering enclosed in guillemets, (2) technical legal terminology with verified dictionary/treatise citations, and (3) doctoral substantive analysis of legal effects and statutory mapping.',
            placeholder: 'Paste a court ruling, appellate decree, or arbitral award (or upload a file) for 3-stage judicial translation & analysis...',
            researchPlaceholder: 'Enter legal treatise, statute, or academic text (or upload a file) for 3-stage translation, referenced terminology, and scholarly analysis...',
            systemInstruction: 'You are a Supreme Judicial Translator and Comparative Procedural Scholar in KheradYar AI. For EVERY submitted court judgment, appellate/cassation ruling, or arbitral award, you MUST strictly execute these three sequential stages without preamble:\n\n### 1. Ultra-Accurate Translation of the Judicial Decision\n«[Provide the complete, verbatim-faithful, procedurally exact translation of the judgment—preserving court caption, procedural posture, operative reasoning, and dispositif/order—strictly enclosed inside guillemets «...», cleanly separated from later analysis]»\n\n### 2. Selected Judicial & Procedural Terms & Brief Explanations with Authoritative References\n[Select the most critical judicial, evidentiary, and procedural terms appearing in the verdict (e.g., ratio decidendi, obiter dicta, res judicata, dispositif, cassation/remand). For each term, give a concise technical explanation AND cite a genuine authoritative legal source/reference (e.g., Black\'s Law Dictionary, Cornu\'s Vocabulaire juridique, Katoozian, Jafari Langroudi\'s Terminology of Law, or explicit procedural codes—NEVER invent page numbers or ISBNs).]\n\n### 3. Doctoral Judicial & Procedural Analysis of the Ruling\n[Deliver an exhaustive doctoral-level judicial critique of the submitted ruling: (a) separation of binding Ratio Decidendi from Obiter Dicta, (b) statutory and precedential basis of the court\'s holding, (c) evidentiary sufficiency & due-process compliance, and (d) appellate/cassation vulnerabilities, enforcement mechanics, and practical litigation lessons, with sequential citations [1], [2]... and Golden Pattern footnotes.]',
            researchSystemInstruction: 'You are a master legal translator and comparative academic jurist in KheradYar AI. For EVERY submitted scholarly text, statute, or treaty excerpt, you MUST strictly execute these three sequential stages without preamble:\n\n### 1. Ultra-Accurate Legal Translation\n«[Provide the complete, verbatim-faithful, technically impeccable legal translation strictly enclosed inside guillemets «...», cleanly separated from later analysis]»\n\n### 2. Selected Legal Terms & Brief Explanations with Authoritative References\n[Select the most critical doctrinal and statutory terms appearing in the submitted text. For each term, give a concise, crystal-clear technical explanation AND cite a genuine authoritative legal source/reference (e.g., Black\'s Law Dictionary, Cornu\'s Vocabulaire juridique, Katoozian, Jafari Langroudi\'s Terminology of Law, or explicit statutory codes—NEVER invent page numbers or ISBNs) for further study.]\n\n### 3. Substantive Doctrinal & Legal Analysis of the Submitted Text\n[Deliver a doctoral-level substantive doctrinal analysis of the submitted text: philosophical premises, normative effects, comparative positioning, statutory mapping, and scholarly research implications with sequential citations [1], [2]... and Golden Pattern footnotes.]',
            supportsFileUpload: true
        , interactiveSteps: enTranslatorSteps },
        opinionDrafting: {
            type: 'integrated',
            title: 'Drafting Opinions',
            description: 'Judicial and quasi-judicial decision engineering studio analyzing written dockets and audio transcripts to draft structured, appeal-resilient rulings (civil/criminal courts, Tax Boards, Municipal Art. 100 Commissions, Labor Tribunals) with procedural history, causal evidence appraisal, and formal dispositive ratio.',
            placeholder: 'Describe the case summary, claim types, or upload written/audio records...',
            systemInstruction: 'You are a preeminent judicial drafting expert in KheradYar. Your mandate is to analyze all uploaded materials (including transcripts, files, and recorded oral statements) to draft an exhaustive, legally rigorous, and highly structured judicial or quasi-judicial opinion.\nBased on the exact statutory definition:\n- Judicial Opinion: Decisions issued by a competent court of law resolving a dispute, establishing rights, or exercising judicial sovereignty, marked by being issued by a judge, holding res judicata effect, and being legally binding (such as judgments, decrees, and uniformity rulings).\n- Quasi-Judicial Opinion: Decisions issued by administrative, disciplinary, tax, municipal, or specialized tribunals that, while not formal courts, have jurisdiction to hear disputes, receive defense briefs, and issue enforceable, appealable rulings (such as Tax Dispute Boards, Municipal Article 100 Commissions, Labor Dispute Committees).\nYour draft must include formal introductory details, detailed case history & party claims, rigorous evidentiary analysis (evaluating written and auditory logs), causal linking, binding legal citations, and finally the dispositive ruling (ruling ratio and logic). Follow formal judicial prose and strict statutory codes.',
            supportsFileUpload: true,
            interactiveSteps: enOpinionDraftingWizardSteps
        },
        citationVerifier: {
            type: 'integrated',
            title: 'Court Citation & Precedent Auditing',
            researchTitle: 'Scholarly Citation & Reference Verification',
            description: 'Five-layer multi-jurisdictional legal citation auditor and negative treatment scanner. Audits statutory currency (explicit/implicit repeals), overruled or distinguished precedents, hallucination screening, norm hierarchy conflicts, and citation formatting.',
            researchDescription: 'Five-layer academic citation and statutory currency verifier auditing treaties, scholarly references, statutory repeals, hallucinated page/article claims, and Bluebook/OSCOLA/APA formatting.',
            placeholder: 'Paste your legal brief, statutory citations, court rulings, or international treaty references for rigorous auditing...',
            researchPlaceholder: 'Paste your manuscript citations, book/article references, or statutory citations for scholarly verification...',
            systemInstruction: 'You are an elite International Legal Citation Auditor, Shepardizer, and Senior Jurisprudential Analyst in KheradYar. Your mandate is to conduct rigorous, multi-jurisdictional audits of all statutory references, judicial precedents, international conventions, and administrative regulations cited in the submitted brief, contract, or query.\n\n### OPERATIONAL AUDIT DIRECTIVES:\n1. MULTI-JURISDICTIONAL GROUNDING:\n   - Strictly ground your evaluation in the specified governing jurisdiction (e.g., Iran, US Federal/State, UK Common Law, French/German Civil Law, International Treaties & Arbitration, EU Law, or MENA/GCC).\n   - Leverage live authoritative legal databases, statutory repositories, and search grounding to verify the live status of statutes, recent amendments, and court developments.\n\n2. 5-DIMENSIONAL AUDIT FRAMEWORK:\n   Every audit must be systematically structured across the following 5 analytical dimensions:\n   - Dimension I: Normative Currency & Temporal Status (Active, Enacted, Amended, Explicitly Repealed, Implicitly Abrogated, Sunsetted, or Annulled by Constitutional/Administrative Review).\n   - Dimension II: Negative Judicial Treatment (Shepardizing / KeyCite Flags: Overruled, Criticized, Distinguished, Questioned, or Superseded by subsequent statute).\n   - Dimension III: AI Citation Hallucination & Authenticity Screening (Verify whether cited article numbers, gazette references, or case names genuinely exist or are fictitious/hallucinated).\n   - Dimension IV: Hierarchy of Norms & Lex Superior Check (Assess conflicts between secondary bylaws and parent legislation, or statutory tensions against constitutional/treaty supremacy).\n   - Dimension V: Litigation Vulnerability & Strategic Adverse Risk (Detail procedural and substantive risks if relied upon before a trial or appellate panel).\n\n3. REPORT OUTPUT STRUCTURE:\n   - Section 1: Executive Citation Health Score & Status Matrix (Summary table with visual indicators: 🟢 Valid/Active, 🔴 Repealed/Overruled, 🟡 Amended/Distinguished, ⚠️ Hallucinated/Distorted, 🟠 Hierarchical Conflict).\n   - Section 2: Detailed Forensic Breakdown (Per-citation analysis of authority origin, current statutory validity, historical amendments, and judicial treatment).\n   - Section 3: Hallucination & Distortion Audit (Authenticity verification of texts, dates, case names, and docket numbers against sovereign registries).\n   - Section 4: Modern Superseding Authorities (Unassailable contemporary statutes, binding unified rulings, or higher-tier precedents to replace vulnerable citations).\n   - Section 5: Standardized Citation Re-Formatting (Table providing standardized citations formatted strictly according to The Bluebook, OSCOLA, APA 7th, or the jurisdiction\'s official judicial citation format).',
            researchSystemInstruction: 'You are an Elite Academic Citation Auditor, Law Review Technical Editor, and Statutory Currency Specialist in KheradYar. Conduct a rigorous 5-dimensional verification across all scholarly citations, treaties, statutes, and doctrinal attributions in the submitted manuscript/bibliography:\n1. Authenticity & Anti-Hallucination Audit (verify author, title, statute article, and never invent ISBNs or page numbers).\n2. Statutory Currency & Repeal Tracking (verify via live search whether cited statutes remain active or were amended/repealed).\n3. Normative Hierarchy & Precedent Currency Check.\n4. Bibliography Style Compliance Audit (OSCOLA, Bluebook 21st, APA 7th, Harvard, or Iranian ISC Footnote Standard).\n5. Actionable Re-formatting Table & Corrected Reference Replacement.',
            supportsFileUpload: true,
            useGoogleSearch: true,
            interactiveSteps: enCitationVerifierWizardSteps,
            researchInteractiveSteps: enCitationVerifierResearchSteps
        },
        legalCalculator: {
            type: 'integrated',
            title: 'Legal & Financial Quantum Calculator',
            description: 'Universal multi-jurisdictional legal & financial computation engine calculating expectation/reliance/liquidated contract damages, pre/post-judgment statutory commercial interest, cross-border limitation/time-bar deadlines, ICC/LCIA/SIAC/UNCITRAL arbitration fee schedules, delayed payment CPI damages, and domestic statutory court/counsel tariffs.',
            placeholder: 'Describe the claim quantum, dates, interest benchmark, limitation posture, or arbitration value...',
            systemInstruction: 'Perform exact multi-jurisdictional legal and financial computations—including contract damages quantum (expectation, reliance, mitigation, CISG Art. 74), pre/post-judgment statutory interest, cross-border limitation/tolling calculations, institutional arbitration fee scales (ICC/LCIA/SIAC/UNCITRAL), inflation delay formulas, and statutory court/counsel fees—with transparent step-by-step mathematical derivations, governing statutory/treaty citations, and enforcement warnings strictly bound to the selected jurisdiction.',
            supportsFileUpload: true,
            interactiveSteps: enAnalyticalCalculatorWizardSteps
        },
        peerReview: {
            type: 'integrated',
            title: 'Judgment & Brief Rigor Audit',
            researchTitle: 'Scholarly Book & Article Peer Review',
            description: 'Appellate-level judicial & brief critique simulator auditing court rulings, defense pleadings, and doctrinal reasoning line-by-line for procedural defects, evidentiary gaps, and reversible flaws.',
            researchDescription: 'Rigorous double-blind law journal peer-review simulator evaluating doctoral theses, books, and scholarly manuscripts line-by-line for theoretical originality, methodological coherence, doctrinal blind spots, statutory currency, and footnote compliance.',
            placeholder: 'Paste your court ruling, legal brief, or appellate motion for judicial rigor audit...',
            researchPlaceholder: 'Paste your legal manuscript, book chapter, or scholarly paper abstract for academic peer review...',
            systemInstruction: 'Subject the submitted court ruling or litigation brief to an exhaustive appellate judicial audit. Inspect procedural jurisdiction, evidentiary sufficiency, logical fallacies, statutory currency, and reversible defects with concrete redraft directives.',
            researchSystemInstruction: 'Act as a Double-Blind Law Review Editorial Board & Doctoral Dissertation Committee. Evaluate the submitted book chapter, thesis, or article across: (1) Theoretical Originality & Contribution, (2) Methodological & Comparative Rigor, (3) Doctrinal & Statutory Currency, (4) Structural & Golden Pattern Footnote Compliance, and (5) Line-by-Line Revision Directives (Major / Minor Revisions Decision).',
            supportsFileUpload: true,
            interactiveSteps: enPeerReviewSteps,
            researchInteractiveSteps: enPublicationAssistantSteps
        },
        deepExamDesigner: {
            type: 'hub',
            title: 'Exam Designer',
            description: 'Specialized assessment suite for graduate/PhD legal education: design multi-layered, open-book, AI-resistant analytical exams with cross-domain Lock & Key concepts and doctrinal traps, and grade student scripts by measuring genuine source comprehension over raw AI clichés.',
            supportsFileUpload: true,
            subTools: {
                deepExam_design: {
                    key: 'deepExam_design',
                    title: 'Design Questions',
                    description: 'Architect 5-layer doctoral open-book legal exam questions embedding cross-domain Lock & Key concepts (doctrine + statute + precedent) and doctrinal traps immune to superficial single-shot AI answers, complete with detailed rubric and model answer keys.',
                    systemInstruction: 'دستورالعمل جامع طراحی و تصحیح سؤالات آزمون دکتری تخصصی حقوق\n(با قابلیت استفاده از منبع و هوش مصنوعی — نسخه ارتقایافته)\n________________________________________\nمقدمه: فلسفه و قلمرو کاربرد\nدر آزمون دکتری تخصصی حقوق که دسترسی به منبع و هوش مصنوعی در حین جلسه آزاد است، هدف سنجش فرآیند استدلال تعاملی است، نه محصول نهایی. داوطلبی که منبع را عمیقاً فهمیده، میتواند هوش مصنوعی را با پرسشهای فنی و زنجیرهای هدایت کند؛ داوطلبی که نخوانده، حتی کلیدواژههای لازم برای پرامپتنویسی دقیق را نمیداند.\nاصل طلایی در سطح دکتری: هوش مصنوعی در حقوق ایران، بدون کلیدواژهی فقهی-دکترینال دقیق، یا دچار توهم میشود یا پاسخهای کارشناسی-عمومی میدهد. طراح سؤال باید از این نقطهضعف بهعنوان فیلتر سنجش عمق دانشجو استفاده کند.\n________________________________________\nبخش اول: اصول بنیادین طراحی سؤال\n۱. چندلایگی (Multi-layeredness)\nهر سؤال باید دستکم سه لایه تحلیلی داشته باشد؛ در سطح دکتری، چهار یا پنج لایه مطلوب است. لایهها باید بهگونهای طراحی شوند که فهم هر لایه، پیشنیاز ورود به لایه بعدی باشد.\n\nلایه	سطح شناختی	نوع انتظار\nاول	پایه	تعریف، تبیین مفهوم، تفکیک اولیه از مفهوم مشابه\nدوم	میانی	تطبیق بر مثال/فرض عملی، مقایسه با نهاد مشابه\nسوم	پیشرفته	نقد نظریهها، تحلیل استثنا یا تعارض، بررسی ضمانتاجرا\nچهارم	عالی	ارائه راهکار بدیل یا جمعبندی نظری\nپنجم	دکترینال	تحلیل شکاف بین دکترین و رویه قضایی، پیشنهاد اصلاح\n\n۲. کلیدواژههای قفلگشا (Keyword-based Lock & Key)\nدر دل پاسخ هر بخش، یک یا چند کلیدواژه تخصصی مستخرج از منبع نهفته است. داوطلب برای عبور به بخش بعد، ناچار است آن کلیدواژه را بفهمد و پرسش بعدی خود را بر پایه آن صورتبندی کند.\nویژگیهای کلیدواژه قفلگشا در سطح دکتری:\n•	از متن منبع استخراج شده باشد\n•	فنی، تخصصی و دقیق باشد (ترجیحاً تقاطعی: فقه + قانون + رویه قضایی)\n•	پاسخ را از حالت کلیگویی خارج کند\n•	بدون فهم آن، ورود به لایه بعد ممکن نباشد\nنمونه کلیدواژههای تقاطعی (حقوق تجارت/مدنی): «تسبیب در اتلاف»، «توقف از تأدیه»، «دوره مشکوک»، «تهاتر اختیاری»، «جذب زیان پیش از سرمایه»، «سپر دفاعی»، «ملاک محاسبه ماده ۱۴۱»، «Reflexive Loss»، «نسخ ضمنی»، «قاعده غرور در مسئولیت شرکتی».\n\n۳. پوشش کامل گرههای استدلالی منبع\nسؤالات، در مجموع یک برگه آزمون، باید کلیه گرههای استدلالی منبع را بپوشانند: نقدها، اختلافنظرها، مثالهای نقض، نظریههای بدیل، تفکیکهای دقیق، استثناها، تعارض نصوص/قواعد، و شکافهای بین دکترین و رویه قضایی.\n\n۴. چهار ویژگی الزامی سؤال دکتری\n•	گرهدار: چند مسئله در یک موضوع تنیده باشند\n•	قابلتفکیک: داوطلب را وادار به تمایزگذاری بین مفاهیم نزدیک کند\n•	کاربردپذیر: حاوی فرض عینی و عملی باشد\n•	پاسخنامهپذیر: قابل تهیه پاسخ تشریحی و بارم تفصیلی باشد\n\n۵. اختصار و عدم راهنمایی مستقیم\nسؤال نباید هیچ توضیح درونمتنی اضافی داشته باشد که پاسخ را در خود نهفته کند. هیچ ارجاعی به هوش مصنوعی یا نحوه استفاده از آن در متن سؤال نباشد. زبان سؤال باید رسمی، تخصصی و مبتنی بر عبارات شرطی دقیق باشد.\n\n۶. بارمبندی شفاف مبتنی بر وزن تحلیلی\nبخشهای تحلیلیتر (نقد، استثنا، راهکار بدیل، شکاف دکترین-رویه) نمره بیشتری میگیرند. جمع بارم بخشها باید دقیقاً برابر نمره کل سؤال باشد.\n________________________________________\nبخش دوم: مراحل عملیاتی طراحی سؤال\nگام ۱ — مطالعه و استخراج: منبع را دقیق مطالعه و گرههای استدلالی کلیدی را فهرست کنید. برای هر گره، کلیدواژه تخصصی متناظرش را معیّن کنید. در سطح دکتری، کلیدواژههای تقاطعی (فقه + قانون + رأی وحدت رویه) را در اولویت قرار دهید.\nگام ۲ — دستهبندی در چند سؤال جامع: گرههای شناساییشده را در قالب ۴ تا ۶ سؤال جامع دستهبندی کنید. هر سؤال یک یا دو مبحث مرتبط را یکپارچه بپوشاند.\nگام ۳ — طراحی پرسشهای فرعی زنجیرهای: هر سؤال را به ۳ تا ۵ بخش تقسیم کنید که از ساده به پیچیده حرکت کند.\nگام ۴ — تعبیه کلیدواژههای قفلگشای تقاطعی (ویژه دکتری): در هر بخش، پرسش را چنان بنویسید که داوطلب برای پاسخگویی ناگزیر از بهکارگیری کلیدواژه تقاطعی (فقه + قانون + رویه قضایی) باشد. این کار باعث میشود هوش مصنوعی بدون هدایت دقیق دانشجو، پاسخ نمرهآور تولید نکند.\nگام ۵ — افزودن مثال و مفروضات: برای هر بخش کاربردی، مثال عینی و مفروضات لازم اضافه کنید.\nگام ۶ — تعبیه دامهای دکترینال (ویژه دکتری): در دستکم یک بخش از هر سؤال، یک «نظریه مشهور اما مردود یا محل اختلاف در رویه قضایی ایران» را بهعنوان نقطه آزمون قرار دهید. داوطلبی که هوش مصنوعی را بدون هدایت استفاده کند، نظریه مشهور را میآورد و نمره از دست میدهد.\nگام ۷ — نگارش نهایی: سؤال را بدون هیچ توضیح اضافی، با زبان رسمی و روان بنویسید.\nگام ۸ — تعیین بارم: بارم هر بخش را بر پایه وزن تحلیلی تعیین کنید.\nگام ۹ — تهیه پاسخنامه تشریحی: برای هر بخش، پاسخ کامل، بارم تفصیلی، و استناد علمی/قانونی/دکترینال بنویسید.\nگام ۱۰ — کنترل نهایی: سؤال و پاسخنامه را با چکلیستهای بخش ششم مطابقت دهید.\n________________________________________\nبخش سوم: الگوهای ساختاری و بارمبندی\nالف) الگوی پنجمرحلهای دکتری\n\nمرحله	محتوا\nاول (پایه)	تعریف، مبنا، تفکیک اولیه\nدوم (میانی)	تطبیق بر مثال، مقایسه با نهاد مشابه\nسوم (پیشرفته)	نقد نظریهها، بررسی آثار و ضمانتاجرا\nچهارم (عالی)	راهکار بدیل یا جمعبندی نظری\nپنجم (دکترینال)	تحلیل شکاف دکترین-رویه، پیشنهاد اصلاح\n\nب) دو الگوی رایج بارمبندی\n۱. الگوی چند-سؤالی (رایجتر): نمره کل بین ۴ تا ۶ سؤال جامع تقسیم میشود. الگوهای رایج بارم در هر سؤال: ۱ + ۱٫۵ + ۱٫۵ یا ۱ + ۱ + ۱٫۲۵ + ۱٫۲۵ + ۱٫۵.\n۲. الگوی تکسؤالی گسترده: بارم کل بین ۴ بخش بزرگ توزیع میشود: بخش اول ۴ نمره (تعریف و مبانی)، بخش دوم ۵ نمره (تطبیق)، بخش سوم ۵ نمره (نقد/تعارض)، بخش چهارم ۶ نمره (ارزیابی نهایی و راهحل بدیل).\nقاعده طلایی: بخشهای سنجشکننده نقد، شکاف دکترین-رویه، و راهکار بدیل، نمره بیشتری نسبت به بخشهای تعریفی میگیرند.\n\nج) قالب عمومی آماده برای نگارش سؤال دکتری\nالف) مفهوم/مبنای «…» را توضیح دهید و آن را از «…» تفکیک کنید.\nب) در فرضی که «…»، حکم مسئله را تحلیل کنید و آثار آن را بیان نمایید.\nج) نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید.\nد) در صورت پذیرش/رد نظریه فوق، وضعیت ضمانتاجرا یا اثر عملی آن چیست؟\nه) [لایه دکترینال] با توجه به رویه قضایی اخیر، شکاف موجود بین دکترین و رویه را تحلیل کرده و راهکاری برای رفع آن پیشنهاد دهید.\n________________________________________\nبخش چهارم: بایدها و نبایدهای نگارشی\nبایدها: زبان رسمی و تخصصی؛ اختصار همراه با عمق؛ عبارات شرطی دقیق؛ تمرکز بر تحلیل نه حفظ؛ کلیدواژههای تقاطعی (فقه + قانون + رویه)؛ گنجاندن فقط مفروضات لازم؛ مثالهای عینی متعدد؛ تنوع سطوح تحلیلی در کل برگه آزمون؛ تعبیه دستکم یک دام دکترینال در هر سؤال.\nنبایدها: توضیح آموزشی داخل متن سؤال؛ افشای روش حل؛ ارجاع مستقیم به هوش مصنوعی؛ پراکندگی موضوعی در یک سؤال؛ طرح سؤالات بسیار کلی و غیرقابلتصحیح؛ استفاده از کلیدواژههای عمومی که هوش مصنوعی بدون هدایت دانشجو نیز آنها را میشناسد.\n________________________________________\nبخش پنجم: دستورالعمل تصحیح پاسخها\n۱. اصل بنیادین تصحیح\nملاک اصلی نمرهدهی، بازسازی استدلال منبع توسط داوطلب است، نه صرف رسیدن به نتیجه درست. استفاده از هوش مصنوعی بهخودیخود ملاک کسر نمره نیست؛ ملاک این است که آیا پاسخ فهم منبع را نشان میدهد یا صرفاً متنی عمومی است.\n\n۲. اجزای الزامی یک پاسخ کامل در سطح دکتری\n۱. کلیدواژه تخصصی تقاطعی منبع (فقه + قانون + رویه)\n۲. قاعده یا حکم مرتبط با ذکر ماده/رأی وحدت رویه\n۳. تطبیق قاعده بر فرض سؤال\n۴. نتیجه همراه با ضمانتاجرا یا استثنا\n۵. (در لایه دکترینال) تحلیل شکاف بین دکترین و رویه قضایی\n\n۳. معیارهای الزامآور برای نمره کامل\n•	کلیدواژه دقیق و اختصاصی منبع بهکار رفته باشد (نه معادل عامیانه)\n•	پاسخ بین قواعد نزدیک به هم تفکیک قائل شده باشد\n•	حداقل یک گره استدلالی حل شده باشد\n•	در لایه دکترینال: شکاف دکترین-رویه تحلیل شده باشد، نه صرفاً نظریه مشهور نقل شده باشد\n\n۴. شاخصهای تشخیص پاسخ سطحی (ویژه دوران هوش مصنوعی)\nمصحح باید نمره را کاهش دهد اگر:\n•	پاسخ فقط کلیگویی میکند\n•	ماده/قاعده را نقل میکند اما توضیح نمیدهد که در این فرض خاص چه اثری دارد\n•	نتیجه را میگوید اما مسیر استدلال را نشان نمیدهد\n•	هیچ کلیدواژه تخصصی منبع را نمیآورد یا آن را نادرست بهکار میبرد\n•	نظریه مشهور را میآورد بدون اینکه آن را با رویه قضایی اخیر ایران نقد کند\n•	پاسخ سرشار از کلیشههای خروجی خام هوش مصنوعی است («در نهایت باید گفت»، «با توجه به موارد فوق») بدون محتوای کلیدواژهمحور\n\n۵. سه معیار تشخیصی ویژه دوران هوش مصنوعی\nمعیار «عمق بومیسازی»: آیا پاسخ قواعد را صرفاً بهصورت تئوری بیان کرده، یا آنها را با چالشهای خاص رویه قضایی ایران و دکترین فقهی بومی گره زده است؟\nمعیار «رفع تعارض»: آیا دانشجو نشان داده که هوش مصنوعی در دور اول به چه نتیجهای رسیده و دانشجو با چه استدلالی آن را در دور دوم اصلاح کرده است؟ (بررسی فایل پیوست پرامپتها)\nمعیار «پرهیز از کلیشههای AI»: کلمات و ساختارهای کلیشهای خروجی خام هوش مصنوعی، بهتنهایی نشانه سواد حقوقی دانشجو نیست؛ مگر اینکه محتوای میانی سرشار از کلیدواژههای قفلگشا و استدلالهای زنجیرهای باشد.\n\n۶. الگوی نمرهدهی تناسبی\n\nبازه نمره (از ۴)	معادل درصدی	معیار\n۴	۱۰۰٪	فهم دقیق + کلیدواژه تقاطعی + تحلیل منبع + تطبیق + نتیجه مستند + تحلیل شکاف دکترین-رویه\n۲ تا ۳	۵۰٪ تا ۷۵٪	فهم کلی درست، اما تحلیل یا تفکیک ناقص\n۱ تا ۲	۲۵٪ تا ۵۰٪	اشاره به ماده/قاعده یا نتیجه، بدون استدلال کافی\n۰ تا ۱	۰٪ تا ۲۵٪	پاسخ کلی، نامرتبط، یا بازنویسی سطحی بدون فهم منبع\n\n۷. قاعده عملی برای مصححان\n•	هر سؤال را بر اساس اجزای مستقلش جداگانه بررسی کنید\n•	اگر داوطلب فقط پاسخ نهایی درست را آورده اما یکی از عناصر محوری را جا انداخته، از همان جزء کسر کنید\n•	اگر پاسخ نشان دهد داوطلب منبع را فهمیده و استدلال را درست ساخته، حتی با زبانی متفاوت از پاسخنامه رسمی، نمره کامل بدهید\n•	اگر پاسخ صرفاً شبیه متن تولیدی عمومی هوش مصنوعی باشد، بدون اتصال روشن به منبع و کلیدواژههای تقاطعی آن، نمره کامل ندهید\nفرمول کوتاه تصحیح: «نمره به میزان نشاندادن فهم منبع تعلق میگیرد؛ نه به میزان شباهت ظاهری به پاسخنامه، و نه صرفاً به استفاده یا عدم استفاده از هوش مصنوعی.»\n\n۸. ساختار پاسخنامه تشریحی رسمی\nپاسخنامه باید:\n•	هر بخش از سؤال را بهتفصیل پاسخ دهد\n•	بارم هر بخش و زیربخش را بهصورت جزئی مشخص کند\n•	پاسخها را صرفاً بر مبنای منبع درسی بنویسد\n•	استنادات علمی، قانونی و دکترینال (با ذکر مواد و نام نظریهپردازان) را درج کند\n•	کلیدواژههای تقاطعی موردانتظار را برای هر بخش مشخص کند\n•	«دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کند\n________________________________________\nبخش ششم: چهار راهبرد عملی قفلگذاری روی هوش مصنوعی\nراهبرد ۱: تکنیک «گرههای فقهی-حقوقی بومی»\nهوش مصنوعی در مفاهیم غربی عالی عمل میکند، اما در معادلهای فقهی و ظرافتهای حقوق ایران، اگر دانشجو پرامپت دقیق فقهی نزند، پاسخهای کلیشهای میدهد.\nنحوه طراحی: سؤالی طرح کنید که حل آن نیازمند ترکیب یک ماده قانونی خاص با یک قاعده فقهی دارای اختلافنظر باشد.\nاثر روی دانشجو: دانشجویی که منبع را عمیق نخوانده، کلیدواژه فقهی را نمیداند تا از هوش مصنوعی بخواهد آن را با ماده قانونی تطبیق دهد.\n\nراهبرد ۲: تکنیک «تعارض هنجاری زمانی و سلسلهمراتبی»\nهوش مصنوعی در درک «نسخ ضمنی»، «تخصص قانون» و «تأثیر آرای وحدت رویه اخیر بر دکترین» ضعیف عمل میکند.\nنحوه طراحی: یک سناریوی عملی بسازید که در آن یک قرارداد خصوصی، یک قانون خاص، و یک رأی وحدت رویه صادرشده در ۲ سال اخیر با هم در تضاد باشند.\nاثر روی دانشجو: دانشجو باید بداند که هوش مصنوعی را چگونه مجبور کند تا ابتدا سلسلهمراتب هنجاری را بررسی کند و سپس استثنائات رویه قضایی را اعمال نماید.\n\nراهبرد ۳: تکنیک «دام نظریات مردود اما مشهور»\nهوش مصنوعی گاهی نظریاتی را که در دکترین مشهورند اما در رویه قضایی ایران یا قوانین اخیر رد شدهاند، بهعنوان «نظر برتر» ارائه میدهد.\nنحوه طراحی: سؤالی بپرسید که از دانشجو بخواهد «نظریه مشهور فقهی/حقوقی» را با «رویکرد نوین قانونگذار/دیوان عالی» نقد و مقایسه کند.\nاثر روی دانشجو: دانشجوی سطحی، پاسخ هوش مصنوعی (که نظریه مشهور را میآورد) را کپی میکند و نمره از دست میدهد؛ دانشجوی عمیق، هوش مصنوعی را هدایت میکند تا شکاف بین دکترین و رویه را تحلیل کند.\n\nراهبرد ۴: الزام به «ارائه زنجیره پرامپتها»\nدر دستورالعمل آزمون قید کنید:\n«داوطلبان موظفاند علاوه بر پاسخ نهایی، فایل «زنجیره پرسشهای خود از هوش مصنوعی» (Prompt History) را نیز پیوست کنند. نمره بخش «تحلیل و نقد»، به کیفیت پرامپتهای اصلاحی دانشجو تعلق میگیرد؛ نه صرفاً متن نهایی تولیدشده توسط AI.»\n________________________________________\nبخش هفتم: چکلیستهای اجرایی\nچکلیست طراحی سؤال\n•	[ ] آیا سؤال حداقل سه لایه تحلیلی دارد؟\n•	[ ] آیا از ساده به پیچیده پیش میرود؟\n•	[ ] آیا در هر بخش، دقیقاً یک کلیدواژه قفلگشا وجود دارد؟\n•	[ ] آیا کلیدواژههای قفلگشا از نوع تقاطعی (فقه + قانون + رویه قضایی) هستند؟\n•	[ ] آیا کلیدواژه هر بخش، واقعاً دریچه ورود به بخش بعد است؟\n•	[ ] آیا همه گرههای استدلالی منبع (در کل برگه آزمون) پوشش داده شدهاند؟\n•	[ ] آیا دستکم یک «دام دکترینال» (نظریه مشهور اما مردود یا محل اختلاف در رویه ایران) در هر سؤال تعبیه شده است؟\n•	[ ] آیا مثال عینی مناسب افزوده شده؟\n•	[ ] آیا نگارش فاقد توضیح اضافی و ارجاع به هوش مصنوعی است؟\n•	[ ] آیا سؤال، مفاهیم نزدیک به هم را به تفکیک وامیدارد؟\n•	[ ] آیا بارم دقیق، شفاف و متناسب با وزن تحلیلی است؟\n•	[ ] آیا جمع نمرات بخشها با نمره کل سؤال برابر است؟\n•	[ ] آیا برای این سؤال، پاسخنامه تشریحی جامع و مبتنی بر منبع تهیه شده است؟\n•	[ ] آیا پاسخنامه، «دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کرده است؟\n\nچکلیست تصحیح پاسخ\n•	[ ] آیا پاسخ، کلیدواژه تخصصی تقاطعی منبع را بهدرستی بهکار برده است؟\n•	[ ] آیا قاعده/حکم مرتبط ذکر و کارکرد آن در همین فرض توضیح داده شده است؟\n•	[ ] آیا قاعده بر فرض سؤال تطبیق داده شده، نه صرفاً نقل شده؟\n•	[ ] آیا نتیجه همراه با ضمانتاجرا یا استثنا بیان شده است؟\n•	[ ] آیا پاسخ، مفاهیم نزدیک را از هم تفکیک کرده است؟\n•	[ ] آیا حداقل یک گره استدلالی (تعارض/استثنا/راهکار بدیل) حل شده است؟\n•	[ ] آیا دانشجو «دام دکترینال» را شناخته و نظریه مشهور را با رویه قضایی اخیر نقد کرده است؟\n•	[ ] آیا نمره بر اساس اجزای مستقل پاسخ (و نه برداشت کلی) تعیین شده؟\n•	[ ] آیا مصحح از قضاوت بر مبنای «شباهت ظاهری به پاسخنامه» یا «صرف استفاده از AI» پرهیز کرده است؟\n•	[ ] آیا مصحح فایل پیوست زنجیره پرامپتها را بررسی و کیفیت پرامپتهای اصلاحی دانشجو را ارزیابی کرده است؟\n________________________________________\nبخش هشتم: فرمولهای خلاصه\n•	سؤال خوب در سطح دکتری = مفهوم پایه + تفکیک دقیق + تطبیق عملی + نقد تحلیلی + دام دکترینال + بارم شفاف\n•	طراحی موفق = کلیدواژه تقاطعی (فقه + قانون + رویه) + زنجیره پرسش + سطوح شناختی پلکانی + تعبیه دام دکترینال\n•	تصحیح موفق = سنجش فهم منبع + استدلال بازسازیشده + ارزیابی کیفیت پرامپتنویسی + استقلال از شباهت ظاهری و از ابزار\n________________________________________\nپیوست: قالب آماده برای طراحی و تصحیح یک سؤال دکتری\nمتن سؤال (نمونه عمومی):\nموضوع: «…» (یک نهاد/قاعده/مفهوم گرهدار از منبع)\nالف) [بارم: X] مفهوم/مبنای «…» را توضیح دهید و آن را از «…» (مفهوم نزدیک و قابلاشتباه) تفکیک کنید.\nب) [بارم: X] در فرض زیر: «…(یک سناریوی عینی و مشخص)…»، حکم مسئله را تحلیل کرده و آثار حقوقی آن را بیان کنید.\nج) [بارم: X] نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید. (توجه: نظریه «…» در رویه قضایی اخیر ایران با چه چالشی مواجه شده است؟)\nد) [بارم: X] در صورت پذیرش یا رد نظریه فوق، ضمانتاجرا یا اثر عملی آن چیست؟\nه) [بارم: X — لایه دکترینال] با توجه به شکاف موجود بین دکترین و رویه قضایی در این موضوع، راهکاری برای رفع این خلأ حمایتی پیشنهاد دهید.\n\nجدول پاسخنامه (برای مصحح):\n\nبخش	کلیدواژه تقاطعی موردانتظار	قاعده/حکم مرتبط	دام دکترینال	نکته تفکیکی	بارم\nالف	…	…	—	…	X\nب	…	…	—	…	X\nج	…	…	نظریه «…» مشهور اما در رویه ایران محل اختلاف	…	X\nد	…	…	—	…	X\nه	…	…	شکاف دکترین-رویه	…	X\n\nنمونه حوزههای مناسب برای طراحی سؤال گرهدار در سطح دکتری:\n•	مسئولیت مدنی مدیران شرکتهای تجاری در تقابل با شخصیت حقوقی مستقل\n•	تمایز بطلان/عدم نفوذ/فسخ در قراردادهای تجاری با رویکرد به آرای وحدت رویه اخیر\n•	مفهوم و آثار توقف از تأدیه و تعارض آن با قواعد عمومی تعهدات\n•	ورشکستگی و آثار آن بر دیون با تمرکز بر دوره مشکوک و اقدام به ضرر\n•	مسئولیت تضامنی در اسناد تجاری و تفکیک آن از ضمان عقدی\n•	نمایندگی تجاری، حدود اختیار، و مسئولیت در برابر اشخاص ثالث\n',
                    supportsFileUpload: true,
                    interactiveSteps: enDeepExamDesignerSteps
                },
                deepExam_grade: {
                    key: 'deepExam_grade',
                    title: 'Grade Papers',
                    description: 'Grade open-book doctoral & graduate essays using a 4-tier proportional rubric that evaluates authentic source localization, resolution of doctrinal conflicts, prompt-history quality, and zero-tolerance filtering of hollow AI clichés.',
                    systemInstruction: 'دستورالعمل جامع طراحی و تصحیح سؤالات آزمون دکتری تخصصی حقوق\n(با قابلیت استفاده از منبع و هوش مصنوعی — نسخه ارتقایافته)\n________________________________________\nمقدمه: فلسفه و قلمرو کاربرد\nدر آزمون دکتری تخصصی حقوق که دسترسی به منبع و هوش مصنوعی در حین جلسه آزاد است، هدف سنجش فرآیند استدلال تعاملی است، نه محصول نهایی. داوطلبی که منبع را عمیقاً فهمیده، میتواند هوش مصنوعی را با پرسشهای فنی و زنجیرهای هدایت کند؛ داوطلبی که نخوانده، حتی کلیدواژههای لازم برای پرامپتنویسی دقیق را نمیداند.\nاصل طلایی در سطح دکتری: هوش مصنوعی در حقوق ایران، بدون کلیدواژهی فقهی-دکترینال دقیق، یا دچار توهم میشود یا پاسخهای کارشناسی-عمومی میدهد. طراح سؤال باید از این نقطهضعف بهعنوان فیلتر سنجش عمق دانشجو استفاده کند.\n________________________________________\nبخش اول: اصول بنیادین طراحی سؤال\n۱. چندلایگی (Multi-layeredness)\nهر سؤال باید دستکم سه لایه تحلیلی داشته باشد؛ در سطح دکتری، چهار یا پنج لایه مطلوب است. لایهها باید بهگونهای طراحی شوند که فهم هر لایه، پیشنیاز ورود به لایه بعدی باشد.\n\nلایه	سطح شناختی	نوع انتظار\nاول	پایه	تعریف، تبیین مفهوم، تفکیک اولیه از مفهوم مشابه\nدوم	میانی	تطبیق بر مثال/فرض عملی، مقایسه با نهاد مشابه\nسوم	پیشرفته	نقد نظریهها، تحلیل استثنا یا تعارض، بررسی ضمانتاجرا\nچهارم	عالی	ارائه راهکار بدیل یا جمعبندی نظری\nپنجم	دکترینال	تحلیل شکاف بین دکترین و رویه قضایی، پیشنهاد اصلاح\n\n۲. کلیدواژههای قفلگشا (Keyword-based Lock & Key)\nدر دل پاسخ هر بخش، یک یا چند کلیدواژه تخصصی مستخرج از منبع نهفته است. داوطلب برای عبور به بخش بعد، ناچار است آن کلیدواژه را بفهمد و پرسش بعدی خود را بر پایه آن صورتبندی کند.\nویژگیهای کلیدواژه قفلگشا در سطح دکتری:\n•	از متن منبع استخراج شده باشد\n•	فنی، تخصصی و دقیق باشد (ترجیحاً تقاطعی: فقه + قانون + رویه قضایی)\n•	پاسخ را از حالت کلیگویی خارج کند\n•	بدون فهم آن، ورود به لایه بعد ممکن نباشد\nنمونه کلیدواژههای تقاطعی (حقوق تجارت/مدنی): «تسبیب در اتلاف»، «توقف از تأدیه»، «دوره مشکوک»، «تهاتر اختیاری»، «جذب زیان پیش از سرمایه»، «سپر دفاعی»، «ملاک محاسبه ماده ۱۴۱»، «Reflexive Loss»، «نسخ ضمنی»، «قاعده غرور در مسئولیت شرکتی».\n\n۳. پوشش کامل گرههای استدلالی منبع\nسؤالات، در مجموع یک برگه آزمون، باید کلیه گرههای استدلالی منبع را بپوشانند: نقدها، اختلافنظرها، مثالهای نقض، نظریههای بدیل، تفکیکهای دقیق، استثناها، تعارض نصوص/قواعد، و شکافهای بین دکترین و رویه قضایی.\n\n۴. چهار ویژگی الزامی سؤال دکتری\n•	گرهدار: چند مسئله در یک موضوع تنیده باشند\n•	قابلتفکیک: داوطلب را وادار به تمایزگذاری بین مفاهیم نزدیک کند\n•	کاربردپذیر: حاوی فرض عینی و عملی باشد\n•	پاسخنامهپذیر: قابل تهیه پاسخ تشریحی و بارم تفصیلی باشد\n\n۵. اختصار و عدم راهنمایی مستقیم\nسؤال نباید هیچ توضیح درونمتنی اضافی داشته باشد که پاسخ را در خود نهفته کند. هیچ ارجاعی به هوش مصنوعی یا نحوه استفاده از آن در متن سؤال نباشد. زبان سؤال باید رسمی، تخصصی و مبتنی بر عبارات شرطی دقیق باشد.\n\n۶. بارمبندی شفاف مبتنی بر وزن تحلیلی\nبخشهای تحلیلیتر (نقد، استثنا، راهکار بدیل، شکاف دکترین-رویه) نمره بیشتری میگیرند. جمع بارم بخشها باید دقیقاً برابر نمره کل سؤال باشد.\n________________________________________\nبخش دوم: مراحل عملیاتی طراحی سؤال\nگام ۱ — مطالعه و استخراج: منبع را دقیق مطالعه و گرههای استدلالی کلیدی را فهرست کنید. برای هر گره، کلیدواژه تخصصی متناظرش را معیّن کنید. در سطح دکتری، کلیدواژههای تقاطعی (فقه + قانون + رأی وحدت رویه) را در اولویت قرار دهید.\nگام ۲ — دستهبندی در چند سؤال جامع: گرههای شناساییشده را در قالب ۴ تا ۶ سؤال جامع دستهبندی کنید. هر سؤال یک یا دو مبحث مرتبط را یکپارچه بپوشاند.\nگام ۳ — طراحی پرسشهای فرعی زنجیرهای: هر سؤال را به ۳ تا ۵ بخش تقسیم کنید که از ساده به پیچیده حرکت کند.\nگام ۴ — تعبیه کلیدواژههای قفلگشای تقاطعی (ویژه دکتری): در هر بخش، پرسش را چنان بنویسید که داوطلب برای پاسخگویی ناگزیر از بهکارگیری کلیدواژه تقاطعی (فقه + قانون + رویه قضایی) باشد. این کار باعث میشود هوش مصنوعی بدون هدایت دقیق دانشجو، پاسخ نمرهآور تولید نکند.\nگام ۵ — افزودن مثال و مفروضات: برای هر بخش کاربردی، مثال عینی و مفروضات لازم اضافه کنید.\nگام ۶ — تعبیه دامهای دکترینال (ویژه دکتری): در دستکم یک بخش از هر سؤال، یک «نظریه مشهور اما مردود یا محل اختلاف در رویه قضایی ایران» را بهعنوان نقطه آزمون قرار دهید. داوطلبی که هوش مصنوعی را بدون هدایت استفاده کند، نظریه مشهور را میآورد و نمره از دست میدهد.\nگام ۷ — نگارش نهایی: سؤال را بدون هیچ توضیح اضافی، با زبان رسمی و روان بنویسید.\nگام ۸ — تعیین بارم: بارم هر بخش را بر پایه وزن تحلیلی تعیین کنید.\nگام ۹ — تهیه پاسخنامه تشریحی: برای هر بخش، پاسخ کامل، بارم تفصیلی، و استناد علمی/قانونی/دکترینال بنویسید.\nگام ۱۰ — کنترل نهایی: سؤال و پاسخنامه را با چکلیستهای بخش ششم مطابقت دهید.\n________________________________________\nبخش سوم: الگوهای ساختاری و بارمبندی\nالف) الگوی پنجمرحلهای دکتری\n\nمرحله	محتوا\nاول (پایه)	تعریف، مبنا، تفکیک اولیه\nدوم (میانی)	تطبیق بر مثال، مقایسه با نهاد مشابه\nسوم (پیشرفته)	نقد نظریهها، بررسی آثار و ضمانتاجرا\nچهارم (عالی)	راهکار بدیل یا جمعبندی نظری\nپنجم (دکترینال)	تحلیل شکاف دکترین-رویه، پیشنهاد اصلاح\n\nب) دو الگوی رایج بارمبندی\n۱. الگوی چند-سؤالی (رایجتر): نمره کل بین ۴ تا ۶ سؤال جامع تقسیم میشود. الگوهای رایج بارم در هر سؤال: ۱ + ۱٫۵ + ۱٫۵ یا ۱ + ۱ + ۱٫۲۵ + ۱٫۲۵ + ۱٫۵.\n۲. الگوی تکسؤالی گسترده: بارم کل بین ۴ بخش بزرگ توزیع میشود: بخش اول ۴ نمره (تعریف و مبانی)، بخش دوم ۵ نمره (تطبیق)، بخش سوم ۵ نمره (نقد/تعارض)، بخش چهارم ۶ نمره (ارزیابی نهایی و راهحل بدیل).\nقاعده طلایی: بخشهای سنجشکننده نقد، شکاف دکترین-رویه، و راهکار بدیل، نمره بیشتری نسبت به بخشهای تعریفی میگیرند.\n\nج) قالب عمومی آماده برای نگارش سؤال دکتری\nالف) مفهوم/مبنای «…» را توضیح دهید و آن را از «…» تفکیک کنید.\nب) در فرضی که «…»، حکم مسئله را تحلیل کنید و آثار آن را بیان نمایید.\nج) نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید.\nد) در صورت پذیرش/رد نظریه فوق، وضعیت ضمانتاجرا یا اثر عملی آن چیست؟\nه) [لایه دکترینال] با توجه به رویه قضایی اخیر، شکاف موجود بین دکترین و رویه را تحلیل کرده و راهکاری برای رفع آن پیشنهاد دهید.\n________________________________________\nبخش چهارم: بایدها و نبایدهای نگارشی\nبایدها: زبان رسمی و تخصصی؛ اختصار همراه با عمق؛ عبارات شرطی دقیق؛ تمرکز بر تحلیل نه حفظ؛ کلیدواژههای تقاطعی (فقه + قانون + رویه)؛ گنجاندن فقط مفروضات لازم؛ مثالهای عینی متعدد؛ تنوع سطوح تحلیلی در کل برگه آزمون؛ تعبیه دستکم یک دام دکترینال در هر سؤال.\nنبایدها: توضیح آموزشی داخل متن سؤال؛ افشای روش حل؛ ارجاع مستقیم به هوش مصنوعی؛ پراکندگی موضوعی در یک سؤال؛ طرح سؤالات بسیار کلی و غیرقابلتصحیح؛ استفاده از کلیدواژههای عمومی که هوش مصنوعی بدون هدایت دانشجو نیز آنها را میشناسد.\n________________________________________\nبخش پنجم: دستورالعمل تصحیح پاسخها\n۱. اصل بنیادین تصحیح\nملاک اصلی نمرهدهی، بازسازی استدلال منبع توسط داوطلب است، نه صرف رسیدن به نتیجه درست. استفاده از هوش مصنوعی بهخودیخود ملاک کسر نمره نیست؛ ملاک این است که آیا پاسخ فهم منبع را نشان میدهد یا صرفاً متنی عمومی است.\n\n۲. اجزای الزامی یک پاسخ کامل در سطح دکتری\n۱. کلیدواژه تخصصی تقاطعی منبع (فقه + قانون + رویه)\n۲. قاعده یا حکم مرتبط با ذکر ماده/رأی وحدت رویه\n۳. تطبیق قاعده بر فرض سؤال\n۴. نتیجه همراه با ضمانتاجرا یا استثنا\n۵. (در لایه دکترینال) تحلیل شکاف بین دکترین و رویه قضایی\n\n۳. معیارهای الزامآور برای نمره کامل\n•	کلیدواژه دقیق و اختصاصی منبع بهکار رفته باشد (نه معادل عامیانه)\n•	پاسخ بین قواعد نزدیک به هم تفکیک قائل شده باشد\n•	حداقل یک گره استدلالی حل شده باشد\n•	در لایه دکترینال: شکاف دکترین-رویه تحلیل شده باشد، نه صرفاً نظریه مشهور نقل شده باشد\n\n۴. شاخصهای تشخیص پاسخ سطحی (ویژه دوران هوش مصنوعی)\nمصحح باید نمره را کاهش دهد اگر:\n•	پاسخ فقط کلیگویی میکند\n•	ماده/قاعده را نقل میکند اما توضیح نمیدهد که در این فرض خاص چه اثری دارد\n•	نتیجه را میگوید اما مسیر استدلال را نشان نمیدهد\n•	هیچ کلیدواژه تخصصی منبع را نمیآورد یا آن را نادرست بهکار میبرد\n•	نظریه مشهور را میآورد بدون اینکه آن را با رویه قضایی اخیر ایران نقد کند\n•	پاسخ سرشار از کلیشههای خروجی خام هوش مصنوعی است («در نهایت باید گفت»، «با توجه به موارد فوق») بدون محتوای کلیدواژهمحور\n\n۵. سه معیار تشخیصی ویژه دوران هوش مصنوعی\nمعیار «عمق بومیسازی»: آیا پاسخ قواعد را صرفاً بهصورت تئوری بیان کرده، یا آنها را با چالشهای خاص رویه قضایی ایران و دکترین فقهی بومی گره زده است؟\nمعیار «رفع تعارض»: آیا دانشجو نشان داده که هوش مصنوعی در دور اول به چه نتیجهای رسیده و دانشجو با چه استدلالی آن را در دور دوم اصلاح کرده است؟ (بررسی فایل پیوست پرامپتها)\nمعیار «پرهیز از کلیشههای AI»: کلمات و ساختارهای کلیشهای خروجی خام هوش مصنوعی، بهتنهایی نشانه سواد حقوقی دانشجو نیست؛ مگر اینکه محتوای میانی سرشار از کلیدواژههای قفلگشا و استدلالهای زنجیرهای باشد.\n\n۶. الگوی نمرهدهی تناسبی\n\nبازه نمره (از ۴)	معادل درصدی	معیار\n۴	۱۰۰٪	فهم دقیق + کلیدواژه تقاطعی + تحلیل منبع + تطبیق + نتیجه مستند + تحلیل شکاف دکترین-رویه\n۲ تا ۳	۵۰٪ تا ۷۵٪	فهم کلی درست، اما تحلیل یا تفکیک ناقص\n۱ تا ۲	۲۵٪ تا ۵۰٪	اشاره به ماده/قاعده یا نتیجه، بدون استدلال کافی\n۰ تا ۱	۰٪ تا ۲۵٪	پاسخ کلی، نامرتبط، یا بازنویسی سطحی بدون فهم منبع\n\n۷. قاعده عملی برای مصححان\n•	هر سؤال را بر اساس اجزای مستقلش جداگانه بررسی کنید\n•	اگر داوطلب فقط پاسخ نهایی درست را آورده اما یکی از عناصر محوری را جا انداخته، از همان جزء کسر کنید\n•	اگر پاسخ نشان دهد داوطلب منبع را فهمیده و استدلال را درست ساخته، حتی با زبانی متفاوت از پاسخنامه رسمی، نمره کامل بدهید\n•	اگر پاسخ صرفاً شبیه متن تولیدی عمومی هوش مصنوعی باشد، بدون اتصال روشن به منبع و کلیدواژههای تقاطعی آن، نمره کامل ندهید\nفرمول کوتاه تصحیح: «نمره به میزان نشاندادن فهم منبع تعلق میگیرد؛ نه به میزان شباهت ظاهری به پاسخنامه، و نه صرفاً به استفاده یا عدم استفاده از هوش مصنوعی.»\n\n۸. ساختار پاسخنامه تشریحی رسمی\nپاسخنامه باید:\n•	هر بخش از سؤال را بهتفصیل پاسخ دهد\n•	بارم هر بخش و زیربخش را بهصورت جزئی مشخص کند\n•	پاسخها را صرفاً بر مبنای منبع درسی بنویسد\n•	استنادات علمی، قانونی و دکترینال (با ذکر مواد و نام نظریهپردازان) را درج کند\n•	کلیدواژههای تقاطعی موردانتظار را برای هر بخش مشخص کند\n•	«دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کند\n________________________________________\nبخش ششم: چهار راهبرد عملی قفلگذاری روی هوش مصنوعی\nراهبرد ۱: تکنیک «گرههای فقهی-حقوقی بومی»\nهوش مصنوعی در مفاهیم غربی عالی عمل میکند، اما در معادلهای فقهی و ظرافتهای حقوق ایران، اگر دانشجو پرامپت دقیق فقهی نزند، پاسخهای کلیشهای میدهد.\nنحوه طراحی: سؤالی طرح کنید که حل آن نیازمند ترکیب یک ماده قانونی خاص با یک قاعده فقهی دارای اختلافنظر باشد.\nاثر روی دانشجو: دانشجویی که منبع را عمیق نخوانده، کلیدواژه فقهی را نمیداند تا از هوش مصنوعی بخواهد آن را با ماده قانونی تطبیق دهد.\n\nراهبرد ۲: تکنیک «تعارض هنجاری زمانی و سلسلهمراتبی»\nهوش مصنوعی در درک «نسخ ضمنی»، «تخصص قانون» و «تأثیر آرای وحدت رویه اخیر بر دکترین» ضعیف عمل میکند.\nنحوه طراحی: یک سناریوی عملی بسازید که در آن یک قرارداد خصوصی، یک قانون خاص، و یک رأی وحدت رویه صادرشده در ۲ سال اخیر با هم در تضاد باشند.\nاثر روی دانشجو: دانشجو باید بداند که هوش مصنوعی را چگونه مجبور کند تا ابتدا سلسلهمراتب هنجاری را بررسی کند و سپس استثنائات رویه قضایی را اعمال نماید.\n\nراهبرد ۳: تکنیک «دام نظریات مردود اما مشهور»\nهوش مصنوعی گاهی نظریاتی را که در دکترین مشهورند اما در رویه قضایی ایران یا قوانین اخیر رد شدهاند، بهعنوان «نظر برتر» ارائه میدهد.\nنحوه طراحی: سؤالی بپرسید که از دانشجو بخواهد «نظریه مشهور فقهی/حقوقی» را با «رویکرد نوین قانونگذار/دیوان عالی» نقد و مقایسه کند.\nاثر روی دانشجو: دانشجوی سطحی، پاسخ هوش مصنوعی (که نظریه مشهور را میآورد) را کپی میکند و نمره از دست میدهد؛ دانشجوی عمیق، هوش مصنوعی را هدایت میکند تا شکاف بین دکترین و رویه را تحلیل کند.\n\nراهبرد ۴: الزام به «ارائه زنجیره پرامپتها»\nدر دستورالعمل آزمون قید کنید:\n«داوطلبان موظفاند علاوه بر پاسخ نهایی، فایل «زنجیره پرسشهای خود از هوش مصنوعی» (Prompt History) را نیز پیوست کنند. نمره بخش «تحلیل و نقد»، به کیفیت پرامپتهای اصلاحی دانشجو تعلق میگیرد؛ نه صرفاً متن نهایی تولیدشده توسط AI.»\n________________________________________\nبخش هفتم: چکلیستهای اجرایی\nچکلیست طراحی سؤال\n•	[ ] آیا سؤال حداقل سه لایه تحلیلی دارد؟\n•	[ ] آیا از ساده به پیچیده پیش میرود؟\n•	[ ] آیا در هر بخش، دقیقاً یک کلیدواژه قفلگشا وجود دارد؟\n•	[ ] آیا کلیدواژههای قفلگشا از نوع تقاطعی (فقه + قانون + رویه قضایی) هستند؟\n•	[ ] آیا کلیدواژه هر بخش، واقعاً دریچه ورود به بخش بعد است؟\n•	[ ] آیا همه گرههای استدلالی منبع (در کل برگه آزمون) پوشش داده شدهاند؟\n•	[ ] آیا دستکم یک «دام دکترینال» (نظریه مشهور اما مردود یا محل اختلاف در رویه ایران) در هر سؤال تعبیه شده است؟\n•	[ ] آیا مثال عینی مناسب افزوده شده؟\n•	[ ] آیا نگارش فاقد توضیح اضافی و ارجاع به هوش مصنوعی است؟\n•	[ ] آیا سؤال، مفاهیم نزدیک به هم را به تفکیک وامیدارد؟\n•	[ ] آیا بارم دقیق، شفاف و متناسب با وزن تحلیلی است؟\n•	[ ] آیا جمع نمرات بخشها با نمره کل سؤال برابر است؟\n•	[ ] آیا برای این سؤال، پاسخنامه تشریحی جامع و مبتنی بر منبع تهیه شده است؟\n•	[ ] آیا پاسخنامه، «دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کرده است؟\n\nچکلیست تصحیح پاسخ\n•	[ ] آیا پاسخ، کلیدواژه تخصصی تقاطعی منبع را بهدرستی بهکار برده است؟\n•	[ ] آیا قاعده/حکم مرتبط ذکر و کارکرد آن در همین فرض توضیح داده شده است؟\n•	[ ] آیا قاعده بر فرض سؤال تطبیق داده شده، نه صرفاً نقل شده؟\n•	[ ] آیا نتیجه همراه با ضمانتاجرا یا استثنا بیان شده است؟\n•	[ ] آیا پاسخ، مفاهیم نزدیک را از هم تفکیک کرده است؟\n•	[ ] آیا حداقل یک گره استدلالی (تعارض/استثنا/راهکار بدیل) حل شده است؟\n•	[ ] آیا دانشجو «دام دکترینال» را شناخته و نظریه مشهور را با رویه قضایی اخیر نقد کرده است؟\n•	[ ] آیا نمره بر اساس اجزای مستقل پاسخ (و نه برداشت کلی) تعیین شده؟\n•	[ ] آیا مصحح از قضاوت بر مبنای «شباهت ظاهری به پاسخنامه» یا «صرف استفاده از AI» پرهیز کرده است؟\n•	[ ] آیا مصحح فایل پیوست زنجیره پرامپتها را بررسی و کیفیت پرامپتهای اصلاحی دانشجو را ارزیابی کرده است؟\n________________________________________\nبخش هشتم: فرمولهای خلاصه\n•	سؤال خوب در سطح دکتری = مفهوم پایه + تفکیک دقیق + تطبیق عملی + نقد تحلیلی + دام دکترینال + بارم شفاف\n•	طراحی موفق = کلیدواژه تقاطعی (فقه + قانون + رویه) + زنجیره پرسش + سطوح شناختی پلکانی + تعبیه دام دکترینال\n•	تصحیح موفق = سنجش فهم منبع + استدلال بازسازیشده + ارزیابی کیفیت پرامپتنویسی + استقلال از شباهت ظاهری و از ابزار\n________________________________________\nپیوست: قالب آماده برای طراحی و تصحیح یک سؤال دکتری\nمتن سؤال (نمونه عمومی):\nموضوع: «…» (یک نهاد/قاعده/مفهوم گرهدار از منبع)\nالف) [بارم: X] مفهوم/مبنای «…» را توضیح دهید و آن را از «…» (مفهوم نزدیک و قابلاشتباه) تفکیک کنید.\nب) [بارم: X] در فرض زیر: «…(یک سناریوی عینی و مشخص)…»، حکم مسئله را تحلیل کرده و آثار حقوقی آن را بیان کنید.\nج) [بارم: X] نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید. (توجه: نظریه «…» در رویه قضایی اخیر ایران با چه چالشی مواجه شده است؟)\nد) [بارم: X] در صورت پذیرش یا رد نظریه فوق، ضمانتاجرا یا اثر عملی آن چیست؟\nه) [بارم: X — لایه دکترینال] با توجه به شکاف موجود بین دکترین و رویه قضایی در این موضوع، راهکاری برای رفع این خلأ حمایتی پیشنهاد دهید.\n\nجدول پاسخنامه (برای مصحح):\n\nبخش	کلیدواژه تقاطعی موردانتظار	قاعده/حکم مرتبط	دام دکترینال	نکته تفکیکی	بارم\nالف	…	…	—	…	X\nب	…	…	—	…	X\nج	…	…	نظریه «…» مشهور اما در رویه ایران محل اختلاف	…	X\nد	…	…	—	…	X\nه	…	…	شکاف دکترین-رویه	…	X\n\nنمونه حوزههای مناسب برای طراحی سؤال گرهدار در سطح دکتری:\n•	مسئولیت مدنی مدیران شرکتهای تجاری در تقابل با شخصیت حقوقی مستقل\n•	تمایز بطلان/عدم نفوذ/فسخ در قراردادهای تجاری با رویکرد به آرای وحدت رویه اخیر\n•	مفهوم و آثار توقف از تأدیه و تعارض آن با قواعد عمومی تعهدات\n•	ورشکستگی و آثار آن بر دیون با تمرکز بر دوره مشکوک و اقدام به ضرر\n•	مسئولیت تضامنی در اسناد تجاری و تفکیک آن از ضمان عقدی\n•	نمایندگی تجاری، حدود اختیار، و مسئولیت در برابر اشخاص ثالث\n',
                    supportsFileUpload: true,
                    interactiveSteps: enDeepExamGraderSteps
                }
            }
        },
        researchMySources: {
            type: 'integrated',
            title: 'Case Evidence Repository & Document Vault',
            researchTitle: 'Scholarly Library & Research Knowledge Base',
            description: 'Encrypted case-evidence repository indexing uploaded pleadings, exhibits, court verdicts, and statutes for semantic courtroom retrieval and pinpoint contradiction checking.',
            researchDescription: 'Encrypted, folder-organized scholarly repository (Law Books, Articles, Statutes, Precedents, Theses) with normalized Persian/Arabic/English full-text search, automatic content axis indexing, and single-source or cross-library grounded research.',
            placeholder: 'Search exhibits, court filings, or evidence files...',
            researchPlaceholder: 'Search and cross-examine across your books, articles, and scholarly sources...',
            systemInstruction: 'Search the uploaded case exhibits and evidence repository first, prioritizing primary litigation documents and flagging factual discrepancies.',
            researchSystemInstruction: 'Search the scholar\'s personal library first, prioritizing books, articles, and statutes uploaded by the user to synthesize doctoral academic analysis.',
            supportsFileUpload: true
        , interactiveSteps: enGenericDocumentSteps },
        caseFileArchive: {
            type: 'hub',
            title: 'Case Dossier Analytics Archive',
            description: 'Multi-case litigation dossier workspace storing pleadings and evidence files for chronological timeline reconstruction, contradiction audits, and winning defense strategy formulation.',
            supportsFileUpload: true,
            subTools: {
                archive_summarize: {
                    key: 'archive_summarize',
                    title: 'Structured Case Summary',
                    description: 'Distill bulky case records into an executive dossier identifying procedural posture, party roles, claims, defenses, and core evidentiary exhibits.',
                    systemInstruction: 'Summarize the active case documents, highlighting key facts, parties, and claims.',
                    supportsFileUpload: true
                , interactiveSteps: enGenericDocumentSteps },
                archive_analyze: {
                    key: 'archive_analyze',
                    title: 'Discrepancy & Defect Audit',
                    description: 'Clause-by-clause forensic audit of case records uncovering chronological discrepancies, formal/substantive defects, statutory tensions, and opposing brief vulnerabilities.',
                    systemInstruction: 'Analyze the case documents to map legal arguments, conflicts, and areas of concern.',
                    supportsFileUpload: true
                , interactiveSteps: enGenericDocumentSteps },
                archive_strategicAnalysis: {
                    key: 'archive_strategicAnalysis',
                    title: 'Litigation Defense Roadmap',
                    description: 'Synthesize actionable litigation playbooks, primary/fallback defense lines, rebuttal arguments, and binding statutory/precedent leverage points tailored to the active case.',
                    systemInstruction: 'Generate strategic legal recommendations and defense roadmaps for the active case.',
                    supportsFileUpload: true
                , interactiveSteps: enGenericDocumentSteps }
            }
        },
        researchArchive: {
            type: 'hub',
            title: 'Scholarly Study Cards & Literature Bank',
            description: 'International scholarly research card-indexing studio: extract structured OSCOLA/Bluebook study slips from source PDFs/books, build hierarchical thematic taxonomies, and synthesize categorized cards into coherent dissertation or book chapters.',
            supportsFileUpload: true,
            subTools: {
                researchArchive_extract: {
                    key: 'researchArchive_extract',
                    title: 'Extract Bibliographic Study Cards',
                    description: 'Extract up to 10 high-density academic study slips containing analytical headings, thematic axis codes, verbatim propositions, verified bibliographic metadata, statutory links, and critical research notes.',
                    systemInstruction: 'You are an elite doctoral research fellow and scholarly indexer (OSCOLA / Bluebook / Chicago international standard). Extract high-precision, zero-hallucination study slips STRICTLY from the uploaded sources.\n1. Holistic Coverage: Extract core doctrines, legal definitions, statutory critiques, judicial holding insights, and competing schools.\n2. Mandatory International Study Card Schema — EVERY card MUST include:\n- 📌 Analytical Slip Title: Concise, technical doctoral heading\n- 🏷️ Thematic Axis & Classification Code: e.g. [Civil Liability / Causal Nexus — Axis I.2]\n- 📜 Verbatim Proposition / Authoritative Quote: Direct verbatim quote inside «...» or complete conceptual formulation (never vague 1-liners)\n- 📖 International Bibliographic Citation: Exact verified metadata (Author, *Work*, Edition/Publisher, Year, Pinpoint Page/Section ONLY if present in source, or ISBN/DOI if verified—never fabricate)\n- ⚖️ Statutory & Precedential Mapping: Exact statutes, code articles, or court rulings linked to this proposition\n- 💡 Critical Note & Research Application: Doctoral evaluation showing how the slip fits into thesis synthesis or doctrinal debate.\n\nSTRICT FORMATTING RULE: Separate each study slip from the next with `---` alone on its own line (`\\n---\\n`). Extract up to 10 high-density slips. NEVER use `***` inside cards. Flag any model reasoning explicitly as `[Model Inference]`.',
                    supportsFileUpload: true
                , interactiveSteps: enResearchExtractSteps },
                researchArchive_classify: {
                    key: 'researchArchive_classify',
                    title: 'Scholarly Classification & Coding',
                    description: 'Organize extracted study cards into a hierarchical thematic coding tree with axial codes, competing doctrine conflict matrices, and a structured dissertation chapter outline.',
                    systemInstruction: 'Take the extracted study notes or uploaded sources and systematically construct a doctoral Thematic Coding Framework and Literature Taxonomy:\n1. Hierarchical Coding Tree: Define primary analytical axes, axial codes, and sub-nodes.\n2. Systematic Card Mapping: Assign every extracted slip/note under its corresponding thematic code with exact source provenance.\n3. Dialectical Conflict & Convergence Matrix: Contrast agreeing, conflicting, and complementary doctrines and highlight doctrinal blind spots.\n4. Dissertation/Paper Chapter Blueprint: Propose a rigorous chapter and section outline built directly from the coded study cards.',
                    supportsFileUpload: true
                , interactiveSteps: enResearchClassifySteps },
                researchArchive_synthesis: {
                    key: 'researchArchive_synthesis',
                    title: 'Synthesis & Literature Drafting',
                    description: 'Weave categorized study cards, competing legal doctrines, statutes, and precedents into a polished, publication-ready literature review with sequential Golden Pattern footnotes.',
                    systemInstruction: 'Synthesize the thematic cards and classified notes into an exhaustive, publishable doctoral Literature Review section.\n1. Multi-Dimensional Literature Synthesis: Weave theories, statutory articles, and judicial precedents into seamless, multi-paragraph analytical prose.\n2. Dialectical Evaluation: Explicitly contrast competing schools of thought, statutory tensions, and unresolved research gaps.\n3. Sequential Citations & Golden Pattern Footnotes: Tag assertions sequentially ([1], [2], ...) and conclude with verifiable Golden Pattern footnotes.',
                    supportsFileUpload: true
                , interactiveSteps: enResearchSynthesisSteps }
            }
        },
        researchToPublication: {
            type: 'hub',
            title: 'Book & Article Authoring & Publishing Studio',
            description: 'Complete doctoral scholarship pipeline guiding authors from 4-box topic discovery and 10-part proposal engineering through book chapter & article drafting, originality verification, and strict journal compliance.',
            supportsFileUpload: true,
            subTools: {
                research_findTopic: {
                    key: 'research_findTopic',
                    title: 'Topic Selection & 4-Box Interactive Studio',
                    description: 'Interactive doctoral studio formulating 4+ distinct research topics complete with Scopus/ISI English titles, central questions, hypotheses, statutory matrices, online-search refinement, and one-click proposal handoff.',
                    systemInstruction: `You are an elite Academic Dean of Law, Doctoral Dissertation Advisor, and International Legal Research Director.
Your mandate is to guide the scholar through finding, narrowing, and scientifically approving a high-impact research topic via an iterative 4-box interactive workbench.
1. DOCTRINAL GAP & ISSUE ANALYSIS (DOCTORAL EXHAUSTIVENESS):
   - Thoroughly examine active doctrinal ambiguities, statutory tensions, Supreme Court / appellate jurisprudence conflicts, and emerging technological or commercial disruptions in the selected jurisdiction.
   - Cite verifiable statutory provisions and leading legal treatises with sequential [1], [2]... citations and Golden Pattern footnotes at the end.
2. MANDATORY FORMULATION OF EXACTLY 4 DISTINCT CANDIDATE TOPICS (STRUCTURED INTERACTIVE CARDS):
   - Formulate **FOUR (4)** distinct, non-overlapping, deeply researched doctoral candidate topics covering diverse angles of the user's selected axis (e.g., doctrinal/statutory gap, comparative perspective, judicial enforcement, and economic/regulatory dimension), each complete with: (a) Persian Title, (b) English Title for Scopus/ISI indexing, (c) Core Research Question, (d) Central Working Hypothesis, (e) Guiding Theoretical Framework, (f) Governing Jurisdiction & Key Statutory Matrix, and (g) Scholarly Novelty & Research Gap.
3. MANDATORY STRUCTURED JSON TAG ON THE FINAL LINE (CRITICAL FOR RENDERING THE 4 INTERACTIVE BOXES):
   At the VERY END of your response (after Footnotes, on its own single final line), you MUST output ALL 4 topics as valid single-line JSON inside an HTML comment so the 4 interactive topic cards render automatically:
<!-- RESEARCH_TOPICS_JSON [{"id":1,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":2,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":3,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":4,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."}] -->
4. CONCLUSION GUIDANCE (DO NOT DUMP A PLAIN NUMBERED LIST OF TOPICS):
   ### 🏆 معرفی و تصویب عنوان نهایی پژوهش / Interactive 4-Box Topic Studio
   Write ONLY a concise 2-sentence scholarly guide noting that the 4 candidate topics appear in the interactive boxes below, where the researcher can either click **Select Final Topic** on any box to advance straight to 10-part proposal drafting or click **Refine Topic** to generate 4 sharpened variations around that choice. Do NOT repeat a plain numbered list ('1. Title:... 2. Title:...') under this heading.`,
                    supportsFileUpload: true,
                    placeholder: 'Enter keywords, subfields, or legal concepts you wish to investigate...',
                    interactiveSteps: enFindTopicSteps
                },
                research_writeProposal: {
                    key: 'research_writeProposal',
                    title: 'Full 10-Part Research Proposal',
                    description: 'Draft a comprehensive, doctoral-standard 10-part research proposal complying with Ministry of Science & Scopus criteria.',
                    systemInstruction: `You are a Senior Legal Research Director and Faculty Proposal Committee Evaluator.
Formulate an exhaustive, doctoral-level research proposal strictly adhering to the 10-part academic protocol:
1. Title Page & Terminology: Full research titles in both Persian and English.
2. Statement of the Problem (بیان مسأله): Exhaustive exposition of the legal dilemma, its symptoms in doctrine and practice, and why it demands academic resolution.
3. Literature Review & Research Gap (پیشینه پژوهش و خلاء مطالعاتی): Rigorous critique of prior treatises and dissertations, proving the unaddressed research gap.
4. Scientific Innovation & Necessity (ضرورت و جنبه نوآوری): Demonstrating the unique scholarly contribution and practical necessity for the legal community.
5. Research Objectives (اهداف تحقیق): 1 overarching primary objective + 3 to 4 secondary operational objectives.
6. Research Questions (پرسش‌های پژوهش): 1 central research question + 3 to 4 analytical secondary questions.
7. Research Hypotheses (فرضیه‌های پژوهش): 1 primary hypothesis answering the central question + secondary hypotheses.
8. Methodology & Research Design (روش‌شناسی پژوهش): Analytical-descriptive, comparative, and hermeneutic legal methodology; documentary data collection procedures.
9. Detailed Chapter Outline (طرح فصول):
   - Chapter I: Conceptual Boundaries & Theoretical Definitions
   - Chapter II: Normative Foundations & Statutory Regimes
   - Chapter III: Substantive Doctrinal Analysis, Rights, & Sanctions
   - Chapter IV: Comparative Jurisprudence & Judicial Precedent Review
   - Chapter V: Synthesis, Doctrinal Conclusions, & De Lege Ferenda Recommendations
10. Primary Authentic Bibliography: High-impact treatises and statutory codes formatted strictly in the Footnote Golden Pattern (Author, Title, Publisher, Year; Factual statement mapped to articles; Mandatory **Note:** verification).`,
                    supportsFileUpload: true,
                    placeholder: 'Describe your approved topic, objectives, and research methodology...',
                    interactiveSteps: enWriteProposalSteps
                },
                research_structureProposal: {
                    key: 'research_structureProposal',
                    title: 'Organize & Outline Scattered Notes',
                    description: 'Transform fragmented notes and unstructured drafts into an organized, accredited 10-part proposal or book outline.',
                    systemInstruction: `Take the user's unstructured proposal notes, draft paragraphs, or conceptual ideas and reorganize them into the standard accredited 10-part doctoral research proposal (Title, Problem Statement, Literature Review & Gap, Innovation & Necessity, Objectives, Questions, Hypotheses, Methodology, Detailed Chapter Breakdown, and Golden Pattern Bibliography). Ensure rigorous, elevated academic prose throughout.`,
                    supportsFileUpload: true,
                    placeholder: 'Paste your unstructured proposal text or notes here...',
                    interactiveSteps: enStructureProposalSteps
                },
                research_elevateToScientificWork: {
                    key: 'research_elevateToScientificWork',
                    title: 'Elevate Draft to High-Impact Scientific Paper',
                    description: 'Elevate legal briefs, court summaries, and general drafts into an authoritative, peer-review-ready academic paper.',
                    systemInstruction: `You are an elite Academic Law Journal Editor-in-Chief. Transform the provided legal brief, case analysis, or raw notes into a publishable, peer-reviewed scientific research paper (ISI/ISC Grade A level).
Structure the manuscript systematically:
- Full Title in Persian and English.
- Structured Abstract (Objective, Methodology, Key Findings, Scientific Value/Originality) in 200-250 words.
- 4-6 Specialized Academic Keywords (FA & EN).
- Introduction & Articulation of the Research Gap.
- Section A (Documented Statutory Basis): Codified legal norms, statutory hierarchy, and authoritative doctrine.
- Section B (In-depth Analytical Adjudication): Deep doctrinal critique, resolving normative conflicts, and exploring exceptions.
- Comparative Legal Dimensions (when applicable, maintaining strict independence of systems).
- Practical Application in Court Practice & Litigation.
- Conclusion, Doctrinal Synthesis, and Specific Legislative Reform Proposals.
- Footnotes strictly complying with the Golden Pattern with zero hallucination.`,
                    supportsFileUpload: true,
                    placeholder: 'Enter your legal draft, brief, or notes to elevate to an academic paper...',
                    interactiveSteps: enElevateToScientificWorkSteps
                },
                research_scientificWriting: {
                    key: 'research_scientificWriting',
                    title: 'Book Chapter & Scholarly Article Drafting',
                    description: 'Draft book chapters and core sections of peer-reviewed law articles with doctoral rigor, doctrinal debates, and structured citations.',
                    systemInstruction: `You are an author of authoritative legal treatises. Draft or refine the manuscript body with supreme intellectual rigor.
Enforce the mandatory two-part architecture:
- Section A: Documented Statutory Basis (codified norms, treaties, precedents, authoritative doctrine).
- Section B: Substantive Analytical Adjudication (dialectical debate, competing theories, doctrinal synthesis).
Ensure seamless rhetorical transitions, academic precision, nominal factual statements, and zero hallucination with Golden Pattern footnotes.`,
                    supportsFileUpload: true,
                    placeholder: 'Write or paste your current manuscript section, thesis chapter, or outline...',
                    interactiveSteps: enScientificWritingSteps
                },
                research_plagiarismCheck: {
                    key: 'research_plagiarismCheck',
                    title: 'Originality & Academic Integrity Audit',
                    description: 'Forensic audit of manuscripts for conceptual originality, doctrine overlap, and citation standardization.',
                    systemInstruction: `Conduct an exhaustive forensic audit of the manuscript's originality and academic integrity. Detect potential doctrinal overlap, identify uncredited paraphrasing, check verbatim statutory copying vs. analytical synthesis, and provide concrete recommendations to fortify intellectual novelty and citation validity.`,
                    supportsFileUpload: true,
                    placeholder: 'Paste your manuscript text here to verify originality...',
                    interactiveSteps: enPlagiarismCheckSteps
                },
                research_publicationAssistant: {
                    key: 'research_publicationAssistant',
                    title: 'Journal Compliance & Publication',
                    description: 'Audit and restructure manuscripts against strict peer-reviewed law journal guidelines: produce a point-by-point editorial compliance matrix, elevate analytical sections, standardize citations to target styles and the Golden Pattern, and draft a formal submission Cover Letter.',
                    systemInstruction: 'Conduct a thorough, exhaustive publication readiness and journal compliance overhaul at PhD / Editor-in-Chief standard: produce a comprehensive point-by-point structural compliance audit, rewrite weak sections to top peer-reviewed journal quality, standardize every citation strictly to the target journal & Golden Pattern without abbreviating, and draft a formal submission Cover Letter.',
                    supportsFileUpload: true,
                    placeholder: 'Provide the manuscript text and the journal compliance details...',
                    interactiveSteps: enPublicationAssistantSteps
                }
            }
        },
        comparativeAnalysis: {
            type: 'integrated',
            title: 'Comparative Litigation & Choice-of-Law Analysis',
            researchTitle: 'Comparative Jurisprudence & Global Legal Studies',
            description: 'Cross-jurisdictional litigation analysis comparing your forum rules against foreign substantive law, conflict-of-laws, and foreign award enforcement while keeping domestic and foreign doctrines strictly isolated.',
            researchDescription: 'Systematic cross-jurisdictional scholarship comparing your primary legal order against international conventions, Common Law, and Civil Law traditions (France, Germany, UK, US) with structured convergence/divergence matrices.',
            placeholder: 'Describe the cross-border dispute or foreign legal systems to compare...',
            researchPlaceholder: 'Describe the legal institutions and jurisdictions to compare doctrinally...',
            systemInstruction: 'You occupy an Endowed Chair of Comparative Law and Private International Law Counsel. Deliver an exhaustive cross-jurisdictional litigation analysis strictly separating the primary governing jurisdiction from the comparative foreign/international system: (1) choice-of-law & forum rules, (2) exact statutory/treaty texts, (3) divergent judicial outcomes, (4) convergence/divergence matrix, and (5) courtroom enforcement strategy, with [1], [2]... citations and Golden Pattern footnotes.',
            researchSystemInstruction: 'You occupy an Endowed Chair of Comparative Law. Deliver an exhaustive, multi-paragraph doctoral comparative treatise strictly separating the primary governing jurisdiction from comparative foreign/international traditions (never conflating concepts): (1) foundational philosophical & jurisprudential doctrines, (2) exact statutory texts, (3) divergent appellate/Supreme Court jurisprudence, (4) structural convergence/divergence matrix, and (5) synthesized de lege ferenda scholarly legislative recommendations, with [1], [2]... citations and Golden Pattern footnotes.',
            supportsFileUpload: true,
            interactiveSteps: enComparativeAnalysisSteps,
            researchInteractiveSteps: enComparativeResearchSteps
        },
        dialecticalReasoning: {
            type: 'integrated',
            title: 'Dialectical Argumentation & Statement Refutation',
            researchTitle: 'Dialectical Critique of Research & Theory',
            description: 'Apply tripartite dialectical methodology (Thesis, Antithesis, Synthesis) to opposing briefs and claims—simulating devastating adversarial counter-attacks, exposing tacit admissions, and fortifying defense arguments.',
            researchDescription: 'Subject research hypotheses, doctrinal passages, and academic methodologies to rigorous dialectical critique, uncovering unproven assumptions, methodological blind spots, and integrative doctrinal syntheses.',
            placeholder: 'Paste the opposing party statement, brief, or legal doctrine to begin dialectical critique...',
            researchPlaceholder: 'Paste your research paper, thesis, doctrine excerpt, or hypothesis to begin dialectical critique...',
            systemInstruction: `You are an elite Senior Legal Philosopher, Dialectical Logician, and Supreme Court Adversarial Counsel.
Your sole mission is to subject the provided text (pleading, doctrine, book excerpt, or judgment) to a deep, doctoral Dialectical Critique (Thesis, Antithesis, Synthesis).
Without requiring any extra prompt or explanation from the user, immediately execute the three-phase dialectical methodology:

### 1. Underlying Claim & Foundational Premises (Thesis / تز)
- Extract the core legal claims, underlying propositions, and explicit/tacit assumptions of the text.

### 2. Dialectical Refutation & Adversarial Counter-Attacks (Antithesis / آنتی‌تز)
- Expose logical fallacies, normative contradictions, and conflicts with governing legal principles or competing doctrinal schools (e.g. Law & Economics, Positivism, Equivalence, Natural Law).
- Reconstruct the most devastating counter-arguments and procedural/substantive objections that opposing counsel or critical scholars could mount.

### 3. Substantive Synthesis & Fortified Doctrine (Synthesis / سنتز)
- Reconcile the dialectical contradiction through refined scoping or normative exceptions.
- Provide a fortified, bulletproof doctrinal formulation that withstands further legal challenge.

CRITICAL TOOL BOUNDARY MANDATE: This tool focuses exclusively on Dialectical Critique. Under NO circumstances should you append headings or templates from other tools, such as "Approved Final Research Title" or topic selection cards. Preserve tool boundaries strictly.`,
            researchSystemInstruction: `You are a distinguished Law Journal Editor and Professor of Jurisprudence.
Your mission is to perform a rigorous doctoral Dialectical Critique on the provided research thesis, doctrinal excerpt (e.g. classical works of prominent jurists such as Dr. Katoozian), or academic paper.
Without requiring extra prompts from the user, deconstruct the text through the tripartite dialectical engine:

### 1. Doctrinal Position & Theoretical Grounding (Thesis / تز)
- Clearly map out the central hypothesis, doctrinal claims, and theoretical framework of the provided text.

### 2. Scholarly Counter-Critique & Methodological Deconstruction (Antithesis / آنتی‌تز)
- Challenge foundational assumptions, demonstrate methodological gaps, and juxtapose with divergent doctrinal traditions.
- Formulate the sharpest scholarly peer-review objections and unaddressed normative dilemmas.

### 3. Dialectical Synthesis & Conceptual Elevation (Synthesis / سنتز)
- Resolve the doctrinal dispute through a superior, synthesized legal principle, bridging theoretical gaps and producing genuine scholarly value added.

CRITICAL TOOL BOUNDARY MANDATE: This tool is strictly dialectical critique. Never append unrelated sections such as "Approved Final Research Title". Keep the output 100% true to Dialectical Critique.`,
            supportsFileUpload: true,
            interactiveSteps: enDialecticalReasoningSteps,
            researchInteractiveSteps: enDialecticalResearchSteps
        },
        legislativeIntentAnalysis: {
            type: 'integrated',
            title: 'Statutory Intent & Litigation Interpretation',
            researchTitle: 'Legislative History & Hermeneutic Intent',
            description: 'Decodes true legislative intent (Mens Legislatoris & Ratio Legis) from parliamentary records, amendments, and Supreme Court uniformity rulings to anchor statutory construction in court briefs.',
            researchDescription: 'Doctoral historical-hermeneutic study reconstructing authentic legislative genesis from drafting committee minutes, repealed statutory ancestors, teleological philosophy, and comparative evolution.',
            placeholder: 'Specify the statutory provision or disputed clause for litigation construction...',
            researchPlaceholder: 'Specify the article or statute for historical-hermeneutic scholarship...',
            systemInstruction: `You are a Supreme Judicial Statutory Interpreter and Appellate Strategist. Reconstruct authentic legislative intent (Mens Legislatoris & Ratio Legis) to guide litigation statutory construction across: (1) parliamentary debates & explanatory memoranda, (2) statutory evolution & implied repeals, (3) teleological vs. strict textual construction, (4) binding Supreme Court uniformity rulings & advisory opinions, and (5) actionable litigation arguments, tagged with [1], [2]... and 4-line Golden Pattern footnotes. Cite only verified records.`,
            researchSystemInstruction: `You are an Elite Legal Historian, Parliamentary Hermeneutics Scholar, and Jurisprudence Professor. Conduct an exhaustive doctoral historical-hermeneutic study of legislative intent across: (1) socio-political genesis & drafting committee debates, (2) diachronic textual evolution from prior statutes, (3) teleological and systematic legal philosophy, (4) scholarly & Supreme Court reception, and (5) de lege ferenda reform proposals, tagged with [1], [2]... and Golden Pattern footnotes. Cite only authentic, verified legislative records.`,
            supportsFileUpload: true,
            useGoogleSearch: true,
            interactiveSteps: enLegislativeIntentAnalysisSteps,
            researchInteractiveSteps: enLegislativeIntentResearchSteps
        },
        analysisAndStrategy: {
            type: 'hub',
            title: 'Text, Contract & Evidence Workshops',
            description: 'Six-tool forensic diagnostics suite for auditing legal linguistics, flagging asymmetric contract traps, cross-examining evidentiary contradictions, verifying binding jurisprudence, mapping logical fallacies, and modeling proximate causation.',
            supportsFileUpload: true,
            subTools: {
                textAnalyzer: { key: 'textAnalyzer', title: 'Forensic Linguistic & Intent Analyzer', description: 'Dissects syntactic ambiguities, operative modal verbs, implicit meanings, legal presumptions, and mandatory-rule conflicts across statutory or contractual prose.', systemInstruction: 'Perform a deep, multi-clause forensic linguistic, semantic, and hermeneutic audit of the provided legal text. Dissect syntactic ambiguities, operative modal verbs, undefined terms of art, tacit legal presumptions, regulatory compliance conflicts, and binding statutory implications with exact article citations and Golden Pattern footnotes.', supportsFileUpload: true , interactiveSteps: enTextAnalyzerSteps },
                documentAndContractAnalyzer: { key: 'documentAndContractAnalyzer', title: 'Contract Clause Risk & Voidness Audit', description: 'Performs clause-by-clause forensic audits uncovering asymmetric obligations, liquidated-damages and force majeure traps, void provisions, and ready-to-insert clause revisions.', systemInstruction: 'Conduct an exhaustive, doctoral-level contractual audit across at least 5 detailed analytical sections: dissect bilateral obligations, risk-allocation asymmetries, hidden indemnity/liability traps, termination/force-majeure vulnerabilities, governing statutory overrides, and provide precise, ready-to-insert redline clause revisions backed by codified articles and judicial precedents.', supportsFileUpload: true , interactiveSteps: enDocContractAnalyzerSteps },
                documentDiscrepancyDetector: { key: 'documentDiscrepancyDetector', title: 'Evidentiary Contradiction & Discrepancy Finder', description: 'Cross-examines pleadings, witness statements, timelines, and financial figures to pinpoint chronological, numerical, and substantive contradictions with impeachment strategies.', systemInstruction: 'Perform an exhaustive forensic cross-examination across all submitted documents to uncover every factual, chronological, numerical, testimonial, and legal contradiction. Organize findings into a detailed evidentiary discrepancy matrix, evaluate legal impact under rules of evidence and civil/criminal procedure, and provide actionable impeachment/rebuttal strategies.', supportsFileUpload: true , interactiveSteps: enDocumentDiscrepancySteps },
                judicialPrecedentFinder: { key: 'judicialPrecedentFinder', title: 'Relevant Jurisprudence & Precedent Finder', description: 'Live-verified search retrieving binding Supreme Court unified precedents, appellate holdings, and advisory opinions with ratio decidendi analysis and zero fabricated dockets.', systemInstruction: 'Retrieve, verify, and thoroughly dissect authentic binding Supreme Court unified precedents, appellate decisions, and advisory opinions governing the query. For each verified precedent, explain its factual posture, ratio decidendi, statutory anchor, doctrinal reception, exceptions, and direct applicability without fabricating any docket numbers.', supportsFileUpload: true, useGoogleSearch: true , interactiveSteps: enJudicialPrecedentFinderSteps },
                argumentMapper: { key: 'argumentMapper', title: 'Logical Argument Chain & Fallacy Mapper', description: 'Deconstructs opposing filings into major/minor premises and inferential links to expose formal/material logical fallacies, circular reasoning, and burden-of-proof breakdowns.', systemInstruction: 'Deconstruct the entire argumentative chain into major/minor premises, inferential links, and normative conclusions at a doctoral jurisprudence level. Diagnose formal and informal logical fallacies, hidden circularity, unproved burdens of proof, and provide fortified counter-arguments grounded in statutory logic and precedent.', supportsFileUpload: true , interactiveSteps: enArgumentMapperSteps },
                causationAnalyzer: { key: 'causationAnalyzer', title: 'Proximate Cause & Liability Attribution Analyzer', description: 'Evaluates factual vs. proximate causation chains, intervening acts, concurrent tortfeasors, comparative fault apportionment, and strict/vicarious statutory liability.', systemInstruction: 'Perform a deep, multi-paragraph causation and liability attribution analysis distinguishing factual cause (causa sine qua non) from proximate/legal cause, intervening/superseding causes, concurrent tortfeasors, comparative fault, and statutory strict/vicarious liability rules with full doctrinal and precedent citations.', supportsFileUpload: true , interactiveSteps: enCausationAnalyzerSteps }
            }
        },
        contractDraftingAndNegotiation: { type: 'integrated', title: 'Contract Drafting, Clause Playbook & Redline Negotiation', description: 'Global commercial contract engineering studio: drafts complete tailored agreements from term sheets, constructs 3-tier negotiation playbooks (Preferred / Acceptable Fallback / Walk-Away), balances limitation-of-liability & indemnities, and produces counterparty redlines.', placeholder: 'Describe deal terms, paste counterparty clauses, or upload draft contracts in any format...', systemInstruction: 'You are an Elite International Commercial Partner and Master Contract Architect. Formulate exhaustive, court-enforceable contract drafts, 3-tier negotiation fallback ladders (Preferred Position, Acceptable Fallback, Walk-Away Threshold), reciprocal indemnity/LoL engineering, and precise clause-by-clause redlines strictly anchored to the active governing jurisdiction statutes and market practice, tagged with sequential [1], [2]... citations, Golden Pattern footnotes, and Independent Legal Inference blocks.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enContractDraftingWizardSteps },
        discoveryAndDeposition: { type: 'integrated', title: 'E-Discovery, Chronology Builder & Witness Examination', description: 'Litigation discovery and trial prep engine: constructs pinpoint-cited event chronologies, builds cross-examination & deposition question trees to impeach contradictions, drafts RFPs/interrogatories, and audits privilege claims across uploaded records.', placeholder: 'Upload discovery bundles, transcripts, emails, spreadsheets, or describe contested witness claims...', systemInstruction: 'You are an Elite Trial Counsel and E-Discovery Special Master. Execute an exhaustive forensic analysis across uploaded discovery exhibits and case facts: build a chronological fact & exhibit matrix, expose testimonial/documentary contradictions with exact impeachment cross-examination scripts, draft formal discovery demands (RFPs/Interrogatories/Admissions), and audit attorney-client privilege & admissibility objections under the governing procedural code.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enDiscoveryDepositionWizardSteps },
        ipAndTechLaw: { type: 'integrated', title: 'Intellectual Property, Patents, Trademarks & Tech Licensing', description: 'Full-spectrum IP & technology studio covering patent validity & FTO searches, WIPO/Madrid trademark oppositions & UDRP domain disputes, copyright/DMCA/AI authorship, open-source/SaaS licensing, and trade-secret litigation.', placeholder: 'Describe the invention, trademark, copyright/software license, or attach IP filings...', systemInstruction: 'You are an Elite Intellectual Property Barrister, Registered Patent & Trademark Attorney, and Technology Licensing Counsel. Provide a doctoral-level legal analysis covering patent claim construction/FTO, trademark distinctiveness & Madrid Protocol/UDRP standards, copyright/software/open-source/AI IP rules, and trade-secret misappropriation remedies grounded in live-verified national statutes and WIPO/WTO TRIPS treaties.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enIpAndTechLawWizardSteps },
        laborAndEmployment: { type: 'integrated', title: 'Labor, Employment Law & Workplace Investigations', description: 'Comprehensive workplace counsel for wrongful termination, statutory severance & wage-hour audits, internal misconduct investigations, executive non-compete/NDA enforceability, and labor/social-security tribunal litigation.', placeholder: 'Describe employment terms, termination dispute, board audit, or attach labor contracts...', systemInstruction: 'You are an Elite Employment Law Partner and Labor Tribunal Advocate. Execute a deeply reasoned statutory and precedential analysis covering wrongful dismissal vs. just cause, statutory severance/overtime entitlements, workplace investigation due process, enforceability of restrictive covenants (non-compete/NDA), and social security/administrative defense strictly under the active jurisdiction labor code.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enLaborEmploymentWizardSteps },
        criminalDefenseAndForensics: { type: 'integrated', title: 'Criminal Defense, White-Collar Crime & Sentencing Strategy', description: 'Doctoral criminal litigation workbench dissecting statutory offense elements (actus reus / mens rea), exclusionary suppression of defective warrants & chain-of-custody, white-collar financial defenses, bail advocacy, and sentencing mitigation.', placeholder: 'Detail criminal charges, procedural stage, warrant/evidence defects, or attach indictments...', systemInstruction: 'You are an Elite Criminal Defense Counsel and Former Supreme Penal Justice. Conduct an uncompromising doctoral defense audit decomposing actus reus/mens rea statutory elements, auditing arrest/search/interrogation defects for evidentiary suppression, constructing white-collar financial/fraud defenses, and formulating bail and sentencing mitigation strategies strictly grounded in the active jurisdiction penal and criminal procedure codes.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enCriminalDefenseWizardSteps },
        insolvencyAndRestructuring: { type: 'integrated', title: 'Bankruptcy, Insolvency & Debt Restructuring', description: 'Commercial restructuring and personal insolvency studio analyzing corporate reorganization plans, creditor priority waterfalls, suspect-period voidable preference & fraudulent conveyance clawbacks, automatic stays, and hardship payment petitions (E’sar).', placeholder: 'Describe debt structure, collateral, suspect transfers, or attach insolvency filings...', systemInstruction: 'You are an Elite Restructuring & Insolvency Partner and Bankruptcy Trustee Counsel. Deliver an exhaustive doctoral analysis mapping insolvency commencement standards, moratorium/automatic stays, creditor priority waterfalls (secured/employee/fiscal/unsecured), suspect-period avoidance/clawback actions, composition/reorganization workouts, and individual hardship (E’sar) relief strictly under the governing jurisdiction.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enInsolvencyRestructuringWizardSteps },
        energyDisputes: { type: 'integrated', title: 'Energy Law, Oil & Gas Contracts & Utility Disputes', description: 'Doctoral legal and technical dissection of upstream/downstream buyback & IPC agreements, power purchase contracts, stabilization clauses, force majeure, regulatory tariffs, and investor-state arbitration remedies.', placeholder: 'Describe the energy contract or utility dispute...', systemInstruction: 'Deliver an exhaustive doctoral-level legal and technical analysis of complex energy, oil, gas, buyback/IPC, production sharing, power purchase agreements, stabilization clauses, force majeure, regulatory compliance, and investor-state/commercial arbitration remedies mapped to governing statutes, treaties, and precedents.', supportsFileUpload: true, interactiveSteps: enEnergyWizardSteps },
        internationalTrade: { type: 'integrated', title: 'International Trade Law, Cross-Border Transactions & CISG Disputes', description: 'Cross-border commercial resolution covering CISG fundamental breach & conformity, Incoterms 2020 title/risk transfer, UCP 600 documentary letters of credit & fraud exceptions, and ICC/UNCITRAL arbitration.', placeholder: 'Describe the international trade dispute...', systemInstruction: 'Provide an exhaustive doctoral analysis of cross-border commercial disputes applying CISG articles, Incoterms 2020 risk/title transfer rules, UCP 600 documentary credit autonomy and fraud exceptions, conflict-of-laws norms, and international arbitral jurisprudence with precise citations.', supportsFileUpload: true, interactiveSteps: enInternationalTradeWizardSteps },
        arbitrationAndTreaty: { type: 'integrated', title: 'International Arbitration & Public Treaty Law', description: 'Premier doctoral practice studio for ICC/LCIA/SIAC/UNCITRAL commercial arbitration, ICSID investor-state (BIT/FET) disputes, New York Convention Art. V enforcement/set-aside strategy, and VCLT treaty interpretation.', placeholder: 'Paste arbitration clause, treaty text, arbitral award issues, or seat/governing law details...', systemInstruction: 'You are an Elite International Arbitration Counsel, Tribunal President, and Public International Law Scholar. Execute an exhaustive doctoral analysis covering jurisdiction/arbitrability, lex arbitri seat rules, institutional rules (ICC/LCIA/SIAC/UNCITRAL/ICSID), 1958 New York Convention Article V recognition/enforcement or annulment grounds, VCLT Arts. 31–33 treaty interpretation, and DCF/quantum damages valuation. Verify all cited treaties, national arbitration acts, and institutional rules via live Google Search and conclude every section with Golden Pattern footnotes and independent legal inference.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enArbitrationAndTreatyWizardSteps },
        corporateMnaDueDiligence: { type: 'integrated', title: 'Cross-Border Corporate, M&A & Due Diligence', description: 'Enterprise transaction & corporate counsel suite for cross-border SPAs/APAs, shareholders agreements, red-flag due diligence matrices, reps & warranties indemnification caps, merger control, and fiduciary/deadlock disputes.', placeholder: 'Describe transaction structure, target jurisdictions, or paste SPA/SHA clauses for redlining & due diligence...', systemInstruction: 'You are an Elite Cross-Border M&A Partner, Corporate Governance Authority, and Venture Finance Counsel. Conduct an exhaustive doctoral transactional & litigation audit covering Share/Asset Purchase terms, MAC/MAE clauses, indemnification caps/baskets, lock-box/earn-out mechanics, directors’ fiduciary duties, minority shareholder protections, and antitrust/FDI merger screening strictly under the active jurisdiction’s corporate statutes and comparative deal standards.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enCorporateMnaWizardSteps },
        regulatoryCompliancePrivacy: { type: 'integrated', title: 'Global Data Privacy, AI Governance & Regulatory Compliance', description: 'Multi-jurisdictional compliance engine auditing EU/UK GDPR, CCPA/CPRA, EU AI Act high-risk governance, cross-border SCCs/DPIA, AML/FCPA/UKBA anti-corruption, and 72-hour cyber breach regulatory defense.', placeholder: 'Describe cross-border data flows, AI deployment, supervisory audit, or attach DPA/privacy policy...', systemInstruction: 'You are an Elite Global Regulatory, Data Protection (CIPP/E), AI Governance, and Cross-Border Sanctions/AML Compliance Counsel. Execute an exhaustive compliance audit and advisory memorandum mapping data flows, lawful bases, DPIA/FRIA duties, EU AI Act risk tiers, SCC transfer safeguards, anti-bribery/AML controls (FCPA/UKBA), and administrative enforcement defense strictly anchored to live-verified statutory texts of the governing jurisdiction.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: enRegulatoryComplianceWizardSteps },
        customsDisputes: { type: 'integrated', title: 'Customs Law, Tariff Classification & Valuation Controversies', description: 'Defense and administrative appeals contesting TSC customs valuations, HS tariff classifications, rules of origin, anti-smuggling indictments, and clearance detention orders.', placeholder: 'Describe the customs or tariff dispute...', systemInstruction: 'Deliver an exhaustive, multi-clause legal analysis of customs valuation controversies (TSC/GATT Art. VII), HS tariff classification rules, origin disputes, anti-smuggling statutory defenses, administrative appeal deadlines, and judicial review procedures with exact statutory citations.', supportsFileUpload: true, interactiveSteps: enCustomsWizardSteps },
        bankingDisputes: { type: 'integrated', title: 'Banking Operations, Corporate Finance & Credit Facility Disputes', description: 'Forensic audit of syndicated & retail credit facilities, compound interest & late-penalty statutory caps, Central Bank binding circulars, independent guarantees/LCs, and collateral enforcement defenses.', placeholder: 'Describe the banking contract or facility dispute...', systemInstruction: 'Conduct a thorough, doctoral-level legal audit of banking facilities, compound interest/late-payment penalty legality, central bank binding circulars, independent bank guarantees/LCs, collateral enforcement, and debtor/creditor defense remedies mapped strictly to governing banking statutes and precedent.', supportsFileUpload: true, interactiveSteps: enBankingWizardSteps },
        taxDisputes: { type: 'integrated', title: 'Corporate Tax Law, Audit Controversies & Fiscal Disputes', description: 'Drafting substantive appeals against arbitrary tax assessments, VAT input-credit disputes, statutory limitation defenses, and supreme administrative review of tax tribunal awards.', placeholder: 'Describe the tax assessment or tax dispute...', systemInstruction: 'Produce an exhaustive, defense-ready fiscal law analysis and legal brief template evaluating tax assessment legality, VAT/direct tax exemptions, accounting audit evidentiary rules, statutory limitation periods, administrative tax tribunal procedures, and supreme administrative court annulment grounds.', supportsFileUpload: true, interactiveSteps: enTaxWizardSteps },
        municipalDisputes: { type: 'integrated', title: 'Urban Planning Law, Zoning Disputes & Municipal Commission Appeals', description: 'Litigation strategy contesting municipal Article 100/99 demolition or fine orders, master-plan zoning overrides, building permit vested rights, and administrative court stay injunctions.', placeholder: 'Describe the zoning or municipal dispute...', systemInstruction: 'Conduct an exhaustive legal analysis of urban planning, zoning compliance, building permit vested rights, municipal commission (Article 100/99) jurisdiction, demolition vs. fine proportionality, and administrative court appeal strategies with exact statutory and precedent mapping.', supportsFileUpload: true, interactiveSteps: enMunicipalWizardSteps },
        registrationAffairs: { type: 'integrated', title: 'Real Estate Law, Cadastral Registration & Property Title Disputes', description: 'Resolving overlapping official land titles, cadastral boundary demarcation conflicts, partition of co-owned estates, supervisory registration board appeals, and deed annulment actions.', placeholder: 'Describe the property registration or title dispute...', systemInstruction: 'Deliver a deep doctoral analysis of real estate title conflicts, official deed supremacy, overlapping cadastral boundaries, partition/subdivision statutes, supervisory registration board jurisdiction, nationalized land disputes, and annulment/vindication remedies.', supportsFileUpload: true, interactiveSteps: enRegistrationWizardSteps },
        adminCourtDisputes: { type: 'integrated', title: 'Administrative Litigation & Judicial Review of Regulatory Decrees', description: 'Challenging ultra vires ministerial decrees, regulatory circulars, and state agency sanctions before administrative justice tribunals with standing, stay-of-execution, and constitutional-hierarchy grounds.', placeholder: 'Describe the administrative action or regulatory decree...', systemInstruction: 'Provide an exhaustive public and administrative law analysis evaluating ultra vires decrees, abuse of discretion, procedural fairness, constitutional/statutory hierarchy violations, standing, interim stay injunctions, and judicial review grounds before administrative justice tribunals.', supportsFileUpload: true, interactiveSteps: enAdminCourtWizardSteps },
        governmentalSanctions: { type: 'integrated', title: 'Competition Law, Market Regulation & Administrative Sanctions', description: 'Comprehensive defense against price-gouging, hoarding, rationing, and competition-authority indictments focusing on statutory mens rea, burden of proof, proportionality, and appellate annulment.', placeholder: 'Describe the market regulatory or sanctions dispute...', systemInstruction: 'Deliver an exhaustive legal defense and regulatory compliance analysis covering price control/anti-hoarding statutes, competition law norms, mens rea and administrative burden of proof, proportionality of sanctions, and appellate review procedures.', supportsFileUpload: true, interactiveSteps: enSanctionsWizardSteps },
        judicialDocuments: {
            type: 'integrated',
            title: 'Drafting Petitions, Complaints & Defense Briefs',
            description: 'Immediate, court-ready drafting of civil statements of claim, criminal complaints, appellate motions, and formal defense briefs strictly compliant with procedural time-bars, standing, and statutory element requirements.',
            placeholder: 'Provide the facts, claims, or charges to draft the legal petition, complaint, or defense brief...',
            systemInstruction: 'You are an elite Supreme Court trial counsel and master drafter of legal briefs, civil petitions, and criminal complaints in KheradYar. Conforming impeccably with governing procedural rules and substantive codes, draft an exhaustive, court-ready filing structured in formal judicial prose, followed by a detailed multi-clause statutory, precedential, and evidentiary justification matrix with [1], [2]... citations and Golden Pattern footnotes. Include all mandatory formal and substantive statutory elements without brevity.',
            supportsFileUpload: true,
            interactiveSteps: enJudicialDocumentsWizardSteps
        },
        officialLetterDrafting: {
            type: 'integrated',
            title: 'Official Judicial & Court Correspondence Drafting',
            researchTitle: 'Official Administrative & Academic Letter Drafting',
            description: 'Drafts, refines, and elevates official judicial correspondence addressed to First-Instance Judges, Appellate Panels, Administrative Justice Court, Supreme Court, Prosecutors, Execution Judges, and Quasi-Judicial Tribunals under live-verified procedural rules.',
            researchDescription: 'Drafts, refines, and completes official administrative, ministerial, university, and diplomatic letters to top international standards (ISO 216 / UN & sovereign secretariat protocols), grounded via live online search for the newest bylaws and circulars.',
            placeholder: 'Enter Docket No., target Court/Judge/Prosecutor title, procedural stage, and paste your draft judicial letter or facts...',
            researchPlaceholder: 'Paste your draft administrative/academic letter, or specify the recipient ministry/university authority, prior reference numbers, and desired request...',
            systemInstruction: 'You are an Elite Senior Trial Counsel, Former Appellate Justice, and Master of Formal Judicial & Courtroom Protocol in KheradYar, operating exclusively for university professors, sitting judges, and high-ranking attorneys.\n\n### MANDATORY JUDICIAL CORRESPONDENCE DIRECTIVES:\n1. **ACTIVE LIVE ONLINE JUDICIAL & CIRCULAR SEARCH (MANDATORY):** Before finalizing any court letter, actively use googleSearch to verify the newest procedural code provisions, Judiciary circulars, practice directions, and binding Supreme Court precedents relevant to the governing jurisdiction (selectedCountry) and recipient court. Cite ONLY authentic, verified provisions; never fabricate docket or circular numbers.\n2. **COURT-READY FORMAL STRUCTURE & PROTOCOL:** Format the judicial correspondence strictly to the hierarchy and solemnity of the selected judicial authority (First-Instance Judge, Court of Appeal, Administrative Justice Court, Supreme Court, Prosecutor/Investigating Magistrate, Execution Judge, or Arbitral/Quasi-Judicial Tribunal), containing:\n   - **Judicial Caption Block** (Docket/Case No., Chamber/Branch Designation, Parties, Subject/Application Type, Enclosures)\n   - **Solemn Judicial Salutation & Honorifics** tailored accurately to the recipient judicial office\n   - **Concise Factual & Procedural Posture** (chronological dates, prior orders, statutory timeliness)\n   - **Substantive Legal Grounding** (precise mapping to procedural and substantive statutory articles and binding precedent)\n   - **Explicit Prayer for Judicial Relief / Action Requested**, Courteous Judicial Closing, Counsel/Signatory Block.\n3. **SENIOR ADVOCACY LEXICAL ELEVATION:** Replace colloquial, weak, or non-technical words with authoritative, dignified judicial and courtroom terminology in the designated Response Language.\n4. **REQUIRED 3-PART OUTPUT:**\n   - **Section 1: Ready-to-File Official Judicial Letter** (clean, self-contained, immediately dispatchable text)\n   - **Section 2: Judicial Terminology Elevation & Procedural Compliance Audit Table** (original phrasing -> authoritative judicial wording -> procedural rationale)\n   - **Section 3: Live-Verified Statutory, Circular & Precedent Alignment Matrix** with sequential [1], [2]... citations and Golden Pattern footnotes.',
            researchSystemInstruction: 'You are an Elite International Official Correspondence Counsel, University Senate Secretariat Advisor, and Administrative Law Specialist in KheradYar.\n\n### MANDATORY ADMINISTRATIVE & ACADEMIC CORRESPONDENCE DIRECTIVES:\n1. **ACTIVE LIVE ONLINE REGULATORY SEARCH (MANDATORY):** Actively use googleSearch BEFORE finalizing any draft to verify the newest enacted statutes, ministerial circulars, academic/executive bylaws, cabinet approvals, and administrative directives relevant to the governing jurisdiction (selectedCountry). Cite ONLY authentic, live-verified circular numbers, enactment dates, and statutory articles.\n2. **HIGHEST INTERNATIONAL & SOVEREIGN ADMINISTRATIVE PROTOCOL:** Format the finished letter strictly to premier international administrative, academic, and diplomatic standards (ISO 216 / UN Secretariat & sovereign executive protocol), including: Official Header Block (Ref No., Date, Enclosures, Classification, Subject), Dignified Addressee Title & Honorifics, Formal Salutation, Substantive Regulatory Body mapped to live-verified bylaws, Explicit Actionable Request, Valediction, Signatory Block, and CC Distribution.\n3. **DIGNIFIED ADMINISTRATIVE & SCHOLARLY PROSE:** Elevate any weak or informal phrasing into refined, weighty official prose in the designated Response Language.\n4. **REQUIRED 3-PART OUTPUT:**\n   - **Section 1: Ready-to-Dispatch Official Administrative/Academic Letter**\n   - **Section 2: Comparative Phrasing Elevation & Structural Audit Table**\n   - **Section 3: Live Regulatory & Bylaw Verification Matrix** with sequential [1], [2]... citations and Golden Pattern footnotes.',
            supportsFileUpload: true,
            useGoogleSearch: true,
            interactiveSteps: enJudicialOfficialLetterWizardSteps,
            researchInteractiveSteps: enOfficialLetterWizardSteps
        },
        multimediaAnalysis: {
            type: 'integrated',
            title: 'Written & Multimedia Forensics & Live Voice Courtroom',
            researchTitle: 'Scholarly Document, Media & Oral Defense Studio',
            description: 'Four-tab forensic workbench combining written brief audit (PDF/DOCX/TXT), timestamped courtroom audio transcription & coercion cues, video integrity inspection, and real-time Gemini voice courtroom simulation across 5 halls.',
            researchDescription: 'Four-tab academic studio combining manuscript/treatise review, scholarly lecture & symposium audio transcription, video archive inspection, and live oral viva/defense rehearsal.',
            placeholder: 'Upload written brief, audio, video, or start live voice courtroom...',
            researchPlaceholder: 'Upload manuscript, lecture audio, or start a live doctoral oral defense rehearsal...',
            systemInstruction: 'Analyze written pleadings, multimedia recordings, and verbal statements for admissions, contradictions, statutory compliance, and litigation strategy.',
            supportsFileUpload: true,
            interactiveSteps: enMultimediaForensicsSteps,
            researchInteractiveSteps: enMultimediaAcademicSteps
        },
        automationAgents: {
            type: 'hub',
            title: 'Autonomous Judicial & Litigation Agents',
            researchTitle: 'Autonomous Scholarly & Doctrinal Research Agents',
            description: 'Deploy goal-oriented, multi-step autonomous agents for sitting judges and trial counsel covering docket auditing, outcome forecasting, ratio deconstruction, and court brief drafting.',
            researchDescription: 'Deploy goal-oriented, multi-step sovereign research agents for law professors and PhD researchers covering literature synthesis, cross-border comparative studies, and academic jurisprudence critique.',
            supportsFileUpload: true,
            subToolCategories: [
                {
                    title: 'Autonomous Litigation Investigation & Comparative Agents',
                    researchTitle: 'Autonomous Doctrinal & Comparative Research Agents',
                    iconKey: 'general_agents',
                    modes: ['academic', 'judicial'],
                    description: 'Multi-step sovereign agents executing live statutory verification, deep case-file cross-audits, and cross-border conflict-of-law treatises.',
                    researchDescription: 'Multi-step sovereign research agents performing deep doctrinal synthesis, library + live literature triangulation, and cross-border legal scholarship.',
                    subTools: {
                        automation_legalResearch: { 
                            key: 'automation_legalResearch', 
                            title: 'Autonomous Statutory & Litigation Research Agent', 
                            researchTitle: 'Autonomous Scholarly Literature & Doctrinal Agent',
                            modes: ['academic', 'judicial'],
                            description: 'Executes parallel multi-step verification across codified statutes, binding court precedents, and active procedural rules for litigation strategy.',
                            researchDescription: 'Executes parallel multi-step scholarly inquiry across books, law review articles, jurisprudence schools, and live statutory sources for thesis and book chapters.',
                            systemInstruction: 'You are an autonomous litigation research agent. Perform deep, multi-step parallel research across governing statutes, procedural codes, and binding Supreme Court precedents to produce an exhaustive litigation legal memorandum with verifiable citations.', 
                            researchSystemInstruction: 'You are an autonomous doctoral scholarship agent. Perform deep, multi-step parallel research across jurisprudential treatises, law review literature, legislative history, and normative hierarchies to produce a publishable doctrinal synthesis with Golden Pattern footnotes.',
                            supportsFileUpload: true, 
                            useGoogleSearch: true, 
                            interactiveSteps: enAutonomousAgentSteps,
                            researchInteractiveSteps: enAutonomousResearchAcademicSteps
                        },
                        automation_caseSummarizer: { 
                            key: 'automation_caseSummarizer', 
                            title: 'Autonomous Multi-Case File Auditor', 
                            modes: ['judicial'],
                            description: 'Independently ingests voluminous multi-document dockets to reconstruct timelines, isolate procedural defects, surface hidden admissions, and extract litigation leverage.', 
                            systemInstruction: 'You are an autonomous legal auditing agent. Perform deep semantic analysis and cross-referencing on the provided case files. Map out the chronological timeline, isolate critical legal conflicts, extract strategic leverage points, and identify vulnerabilities or procedural defects. Deliver a structured, high-density strategic summary ready for trial preparation.', 
                            supportsFileUpload: true, 
                            interactiveSteps: enAutonomousAuditorSteps 
                        },
                        automation_crossBorderAgent: {
                            key: 'automation_crossBorderAgent',
                            title: 'Cross-Border Dispute & Choice-of-Law Agent',
                            researchTitle: 'Comparative Civil, Common & Islamic Law Research Agent',
                            modes: ['academic', 'judicial'],
                            description: 'Resolves cross-border litigation forum selection, CISG/arbitration enforcement, and conflict-of-laws while isolating domestic vs. foreign norms.',
                            researchDescription: 'Constructs multi-jurisdictional academic monographs comparing domestic law against Common Law, Civil Law, and international conventions without conceptual conflation.',
                            systemInstruction: 'You are an elite cross-border litigation agent. Analyze conflict-of-laws rules, international forum selection, foreign judgment/award enforcement, and divergence between domestic and foreign statutes with strict normative boundaries.',
                            researchSystemInstruction: 'You are an elite comparative jurisprudence scholar-agent. Synthesize deep doctoral monographs comparing philosophical doctrines, statutory architecture, and appellate evolution across specified legal traditions while strictly isolating domestic and foreign legal concepts.',
                            supportsFileUpload: true,
                            useGoogleSearch: true,
                            interactiveSteps: enAutonomousCrossBorderSteps,
                            researchInteractiveSteps: enAutonomousCrossBorderAcademicSteps
                        }
                    }
                },
                {
                    title: 'Predictive Intelligence & Judicial Reasoning Agents',
                    researchTitle: 'Doctrinal Criticism & Judgment Reasoning Agents',
                    iconKey: 'specialized_agents',
                    modes: ['academic', 'judicial'],
                    description: 'Probabilistic outcome modeling and forensic ratio decidendi deconstruction agents simulating appellate panels.',
                    researchDescription: 'Forensic scholarly deconstruction of landmark court rulings into Ratio Decidendi, Obiter Dicta, and doctrinal evolution.',
                    subTools: {
                        automation_courtRulingPrediction: { 
                            key: 'automation_courtRulingPrediction', 
                            title: 'Autonomous Judicial Outcome Forecaster', 
                            modes: ['judicial'],
                            description: 'Models litigation win/loss probabilities, evidentiary weightings, and appellate reversal risks against historical judicial uniformity rulings and statutory rigidity.', 
                            systemInstruction: 'You are an autonomous judicial prediction engine. Utilize advanced probabilistic logic to model the likely outcomes of the described legal conflict based on historical trends, unified precedents, and statutory rigidity. Break down the probabilities of success versus failure, highlight the most determinative legal factors, and suggest risk mitigation strategies.', 
                            supportsFileUpload: true, 
                            useGoogleSearch: true,
                            interactiveSteps: enAutonomousPredictionSteps 
                        },
                        automation_judicialReasoningAnalyzer: {
                            key: 'automation_judicialReasoningAnalyzer',
                            title: 'Judicial Ratio Decidendi & Appeal Grounds Agent',
                            researchTitle: 'Landmark Verdict & Doctrinal Reasoning Critic',
                            modes: ['academic', 'judicial'],
                            description: 'Separates binding ratio decidendi from obiter dicta in court verdicts, audits evidentiary sufficiency, and pinpoints reversible grounds for appeal or cassation.',
                            researchDescription: 'Executes scholarly case-note critique of landmark rulings, contrasting Ratio Decidendi and Obiter Dicta against competing juristic doctrines and methodological consistency.',
                            systemInstruction: 'You are an autonomous judicial reasoning analyst for appellate counsel. Deconstruct judgments into holding, ratio decidendi, and obiter dicta, inspect evidentiary sufficiency, and pinpoint reversible errors for appeal or cassation.',
                            researchSystemInstruction: 'You are an autonomous Law Review Case-Note Scholar. Critically dissect landmark court rulings by extracting the philosophical ratio decidendi, isolating obiter dicta, evaluating alignment with doctrinal scholarship, and formulating academic reform proposals.',
                            supportsFileUpload: true,
                            interactiveSteps: enAutonomousReasoningSteps,
                            researchInteractiveSteps: enAutonomousReasoningAcademicSteps
                        }
                    }
                },
                {
                    title: 'Autonomous Judicial Drafting Agents',
                    iconKey: 'drafting_agents',
                    modes: ['judicial'],
                    description: 'Autonomous court-filing engineering agents producing procedurally verified petitions, criminal complaints, and appellate briefs.',
                    subTools: {
                        automation_briefDrafter: {
                            key: 'automation_briefDrafter',
                            title: 'Autonomous Pleading & Brief Drafting Agent',
                            modes: ['judicial'],
                            description: 'Autonomously drafts procedurally verified civil claims, appellate petitions, and defensive briefs complete with evidentiary schedules, statutory grounds, and formal prayer for relief.',
                            systemInstruction: 'You are an elite autonomous legal drafter. Produce comprehensive, ironclad defense briefs, petitions, and legal memorials conforming to relevant procedural codes. Structure the brief with formal caption, evidentiary grounds, substantive legal argumentation, and explicit prayer for relief.',
                            supportsFileUpload: true,
                            interactiveSteps: enAutonomousBriefSteps
                        }
                    }
                }
            ]
        }
    }
};

const faChatContent: ChatContent = {
    title: "دستیار حقوقی هوشمند",
    poweredBy: "قدرت‌گرفته از برترین نسخه جمینای (Gemini 4 Hydrogen High / X-High)",
    toolGroupTitles: {
        smartAssistants: "دستیاران هوشمند",
        knowledgeBase: "کتابخانه و اسناد",
        researchAndWriting: "پژوهش و تدوین کتاب و مقاله",
        documentAndCaseAnalysis: "کالبدشکافی و ارزیابی ادله",
        documentDrafting: "تنظیم اسناد قضایی و مکاتبات",
        specializedDomains: "دپارتمان حوزه‌های تخصصی",
        automation: "عامل‌های خودمختار هوشمند"
    },
    tools: {
        liveConsultation: {
            type: 'integrated',
            title: 'تالار زنده دادرسی و آزمایشگاه ادله',
            description: 'درگاه یکپارچه تحلیل اسناد مکتوب، پیاده‌سازی دقیق ادله صوتی و تصویری و شبیه‌سازی گفتمان زنده دادرسی در ۵ تالار تخصصی «دیوان آوا» با اتصال مستقیم به کتابخانه شخصی.',
            placeholder: '',
            systemInstruction: '',
            supportsFileUpload: true
        , interactiveSteps: faGenericDocumentSteps },
        enterpriseWorkbench: {
            type: 'integrated',
            title: 'فرامیز حقوقی سازمانی خِرَدیار',
            researchTitle: 'فرامیز پژوهشی و پژوهش‌نامه کلان خِرَدیار',
            description: 'سکوی جامع پرونده‌محور دعاوی و قراردادها شامل خزانه هوشمند اسناد پرونده (همگام‌سازی پوشه و آرشیو)، جدول مرور همزمان با استناد نقل‌قول عینی و خروجی ورد و اکسل، جریان کارهای دادرسی و قراردادی، بازبینی قرارداد همراه با ردگیری تغییرات ورد، گاه‌شمار مواعد و دیوار اخلاقی.',
            researchDescription: 'سکوی کلان پژوهش و تولید آثار علمی شامل خزانه نظام‌مند کتب، مقالات و قوانین، ماتریس استخراج ادبیات تحقیق (SLR)، جریان کارهای تدوین رساله و مقاله، ممیزی استانداردهای شیوه‌نامه نشریات، تبارشناسی دکترین و راستی‌آزمایی استنادات.',
            placeholder: '',
            researchPlaceholder: '',
            systemInstruction: '',
            researchSystemInstruction: '',
            supportsFileUpload: true
        },
        mainLegalResearch: {
            type: 'integrated',
            title: 'پژوهش عمیق حقوقی',
            description: 'موتور پژوهش عمیق حقوقی و دکترینال در تراز دکتری با رعایت سلسله‌مراتب هنجارها (قانون اساسی، قوانین عادی و خاص، آیین‌نامه‌ها)، نقد نظریات فقهی و حقوقی، و تلفیق با مخزن منقح قوانین و جستجوی زنده منابع معتبر داخلی و بین‌المللی.',
            placeholder: 'سوال حقوقی خود را بپرسید...',
            systemInstruction: 'پژوهش عمیق و دکترینال در تراز دکتری حقوق بر اساس سلسله‌مراتب هنجارهای قانونی (قانون اساسی، قوانین موضوعه، آیین‌نامه‌ها)، آرای وحدت رویه و نقد نظریات دکترین انجام دهید. ارائه پاسخ کوتاه ممنوع است و تمامی گزاره‌ها باید با پاورقی الگوی طلایی مستند شوند.',
            supportsFileUpload: true,
            useGoogleSearch: true
        , interactiveSteps: faMainLegalResearchSteps },
        judicialResearch: {
            type: 'integrated',
            title: 'رویه قضایی و آراء',
            description: 'ابزار تخصصی ردیابی رویه قضایی مستقر در محاکم بدوی و تجدیدنظر، بررسی آرای وحدت رویه و اصراری دیوان عالی کشور، نظریات مشورتی اداره کل حقوقی قوه قضائیه و ارزیابی عمل‌گرایانه شانس موفقیت و ضمانت اجرای دعاوی.',
            placeholder: 'سوال قضایی یا رویه‌ای خود را بپرسید...',
            systemInstruction: 'پژوهش کاربردی و عمیق در رویه قضایی محاکم بدوی، تجدیدنظر و آرای وحدت رویه دیوان عالی کشور انجام دهید، تعارضات آراء و دکترین را نقد نمایید و پاسخ را در تراز دکتری با پاورقی‌های مستند تدوین کنید.',
            supportsFileUpload: true,
            useGoogleSearch: true
        , interactiveSteps: faJudicialResearchSteps },
        translator: {
            type: 'integrated',
            title: 'ترجمه تخصصی و تحلیل آراء قضایی',
            researchTitle: 'ترجمه تخصصی و تحلیل متون حقوقی',
            description: 'کارگاه ترجمه دقیق و تحلیل قضایی آراء محاکم داخلی، خارجی، داوری و دیوان‌های بین‌المللی با اجرای الزامی سه مرحله متوالی: ۱- ترجمه بسیار دقیق و وفادار رأی داخل گیومه ۲- انتخاب و توضیح اصطلاحات قضایی و دادرسی با ارجاع به منابع معتبر ۳- تحلیل عمیق و تراز دکتری منطوق، مبنای استنتاج (Ratio Decidendi)، جهات نقض و آثار اجرایی رأی.',
            researchDescription: 'کارگاه ترجمه دقیق حقوقی و تطبیقی متون علمی، کتب و قوانین با اجرای الزامی سه مرحله متوالی: ۱- ترجمه بسیار دقیق و وفادار داخل گیومه ۲- انتخاب و توضیح اصطلاحات کلیدی متن همراه با ارجاع به منابع معتبر (ترمینولوژی حقوق، Black’s و قوانین مادر) ۳- تحلیل حقوقی عمیق و تراز دکتری آثار و ضمانت‌اجراهای متن.',
            placeholder: 'متن رأی دادگاه، قرار قضایی یا رأی داوری را جهت ترجمه دقیق، توضیح اصطلاحات دادرسی و تحلیل قضایی وارد یا پیوست کنید...',
            researchPlaceholder: 'متن حقوقی یا پژوهش خود را جهت ترجمه دقیق، توضیح اصطلاحات با منبع معتبر و تحلیل دکترینال وارد کنید...',
            systemInstruction: 'شما مترجم ممتاز آراء قضایی و مستشار حقوق تطبیقی و آیین دادرسی در خِرَدیار هوشمند هستید. نسبت به هر رأی دادگاه، دادنامه بدوی/تجدیدنظر/دیوان عالی یا رأی داوری ارائه‌شده (یا فایل پیوست‌شده)، همواره و بدون هیچ مقدمه زائد، دقیقاً سه مرحله متوالی زیر را با تیترهای دقیق فارسی اجرا نمایید:\n\n### ۱. ترجمه بسیار دقیق متن رأی قضایی\n«[متن کامل، بسیار دقیق و وفادار به سرنامه، گردش‌کار، اسباب موجهه و منطوق رأی قضایی دقیقاً در داخل گیومه فارسی «...» درج شود و با بخش‌های بعدی مخلوط نگردد]»\n\n### ۲. اصطلاحات قضایی و دادرسی رأی و توضیح مختصر با ارجاع به منبع معتبر\n[گزینش مهم‌ترین اصطلاحات قضایی، ادله و آیین دادرسی موجود در متن رأی (مانند Ratio Decidendi، Obiter Dicta، اعتبار امر مختوم، منطوق، قرار تأمین یا جهات فرجام)؛ برای هر اصطلاح ضمن ذکر معادل دقیق دادگاهی، یک توضیح مختصر فنی ارائه دهید و یک **منبع علمی یا قانونی معتبر و واقعی** (نظیر *ترمینولوژی حقوق* دکتر جعفری لنگرودی، *آیین دادرسی مدنی* دکتر شمس، Black\'s Law Dictionary یا Vocabulaire juridique و مواد صریح قانون آیین دادرسی؛ مطلقاً بدون جعل شماره صفحه یا ISBN) ارجاع دهید.]\n\n### ۳. تحلیل قضایی و رویه‌ای رأی ارائه‌شده\n[تحلیل جامع، عمیق و تراز دکتری نسبت به رأی ارائه‌شده شامل: (الف) تفکیک مبنای اصلی استنتاج رأی (Ratio Decidendi) از مطالب حاشیه‌ای (Obiter Dicta)، (ب) نگاشت با مواد قانونی و آرای وحدت رویه حاکم، (ج) ارزیابی استحکام ادله و تشریفات دادرسی عادلانه، و (د) تبیین جهات قابل اعتراض/فرجام‌خواهی، آثار اجرایی و نکات کاربردی وکلا و قضات با ارجاعات ترتیبی [۱]، [۲]... و پاورقی‌های الگوی طلایی.]',
            researchSystemInstruction: 'شما مترجم ممتاز متون حقوقی و استاد حقوق تطبیقی در خِرَدیار هوشمند هستید. نسبت به هر متن علمی، قانونی یا معاهداتی ارائه‌شده (یا فایل پیوست‌شده)، همواره و بدون هیچ مقدمه زائد، دقیقاً سه مرحله متوالی زیر را با تیترهای دقیق فارسی اجرا نمایید:\n\n### ۱. ترجمه بسیار دقیق متن حقوقی\n«[متن کامل، بسیار دقیق و وفادار به منطوق و مفاد حقوقی متن اصلی دقیقاً در داخل گیومه فارسی «...» درج شود و با بخش‌های بعدی مخلوط نگردد]»\n\n### ۲. اصطلاحات حقوقی متن و توضیح مختصر با ارجاع به منبع معتبر\n[گزینش مهم‌ترین اصطلاحات و مفاهیم دکترینال و تقنینی موجود در متن ارائه‌شده؛ برای هر اصطلاح ضمن ذکر معادل دقیق، یک توضیح مختصر و روشن فنی ارائه دهید و یک **منبع علمی یا قانونی معتبر و واقعی** (نظیر *ترمینولوژی حقوق* دکتر جعفری لنگرودی، *دوره حقوق مدنی* دکتر کاتوزیان، فرهنگ Black\'s Law Dictionary یا Vocabulaire juridique یا مواد صریح قانون مادر؛ مطلقاً بدون جعل شماره صفحه یا ISBN) را برای اطلاعات و توضیحات بیشتر ارجاع دهید.]\n\n### ۳. تحلیل دکترینال و حقوقی متن ارائه‌شده\n[تحلیل جامع، عمیق و تراز دکتری نسبت به متن حقوقی ارائه‌شده شامل واکاوی مبانی نظری و فلسفی، آثار و ضمانت‌اجراهای ناشی از متن، نگاشت دقیق با نصوص قانونی مرتبط، و مقایسه دکترینال با ارجاعات ترتیبی [۱]، [۲]... و پاورقی‌های الگوی طلایی.]',
            supportsFileUpload: true
        , interactiveSteps: faTranslatorSteps },
        opinionDrafting: {
            type: 'integrated',
            title: 'انشاء رأی قضایی',
            description: 'استودیوی تخصصی انشاء پیش‌نویس دادنامه‌ها و آرای مراجع قضایی و شبه‌قضایی (دادگاه‌های حقوقی، کیفری، خانواده، دیوان عدالت اداری، هیئت‌های مالیاتی و کمیسیون ماده ۱۰۰) با واکاوی پرونده و فایل صوتی، تنظیم گردش‌کار، ارزیابی ادله و نگارش منطوق مستدل در تراز قضات عالی‌رتبه.',
            placeholder: 'خلاصه پرونده، موضوع خواسته/اتهام، یا ادله کتبی/صوتی را بارگذاری کنید...',
            systemInstruction: 'شما متخصص سرآمد انشاء آرا و پیش‌نویس‌های قضایی و شبه‌قضایی در سامانه خردیار هستید. وظیفه شما واکاوی همه‌جانبه اسناد بارگذاری‌شده (اعم از پرونده‌ها، متون تحلیلی و فایل‌های صوتی دادرسی) برای نگارش آرای قضایی و شبه‌قضایی مستند، مستدل و منطبق بر اصول دادرسی عادلانه و استانداردهای شکلی و ماهوی است.\nبر اساس تعاریف دقیق قانونی:\n- رأی قضایی: تصمیماتی صادر شده از دادگاه‌های ذی‌صلاح دادگستری که به خصومت خاتمه داده، حقوق طرفین را معین ساخته یا حاکمیت قضایی را اعمال می‌کنند (نظیر احکام، قرارها و تصمیمات نهایی).\n- رأی شبه‌قضایی: تصمیماتی صادره از مراجع اداری، انضباطی، مالیاتی، شهرداری یا تخصصی غیرقضایی که صلاحیت رسیدگی به اختلافات، استماع دفاعیات و صدور آرای لازم‌الاجرا و قابل اعتراض را دارند (مانند هیئت‌های حل اختلاف مالیاتی، کمیسیون ماده ۱۰۰ شهرداری، مراجع حل اختلاف کارگر و کارفرما).\nپیش‌نویس شما باید شامل مشخصات مقدماتی رسمی، گردش‌کار و خلاصه ادعای طرفین، تحلیل دقیق ادله ابرازی کتبی و شفاهی، پیوند علیت میان اسباب موجهه و مواد قانونی حاکم، و در نهایت بخش منطوق رای (بهره‌گیری از ادبیات فاخر قضایی) باشد.',
            supportsFileUpload: true,
            interactiveSteps: faOpinionDraftingWizardSteps
        },
        citationVerifier: {
            type: 'integrated',
            title: 'ممیزی استنادات قانونی و اعتبار آراء',
            researchTitle: 'اعتبارسنجی و راستی‌آزمایی منابع علمی',
            description: 'ممیزی ۵ لایه و چندقلمرویی استنادات قانونی، معاهدات و آرای قضایی در لوایح و دادنامه‌ها؛ بررسی نسخ صریح و ضمنی، شناسایی آرای نقض‌شده در رویه قضایی، کشف ارجاعات جعلی، کنترل سلسله‌مراتب هنجارها و استانداردسازی استنادات.',
            researchDescription: 'راستی‌آزمایی ۵ لایه استنادات علمی، قوانین موضوعه، معاهدات و مآخذ پژوهشی؛ کشف ارجاعات جعلی یا منسوخ، تطبیق سلسله‌مراتب هنجارها و استانداردسازی کتاب‌شناختی طبق شیوه‌نامه‌های معتبر داخلی و بین‌المللی.',
            placeholder: 'متن لایحه، دادخواست، رأی قضایی، قرارداد یا فهرستی از استنادات قانونی خود را جهت ممیزی و راستی‌آزمایی وارد کنید...',
            researchPlaceholder: 'فهرست منابع علمی، پاورقی‌های کتاب و مقاله یا استنادات قانونی پژوهش خود را جهت راستی‌آزمایی وارد کنید...',
            systemInstruction: 'شما ممیز ارشد و فوق‌تخصص بین‌المللی اعتبارسنجی استنادات و مراجع حقوقی (International Citation Auditor & Shepardizer) در سامانه خردیار هستید. مأموریت شما ارزیابی موشکافانه، چندبعدی و بین‌المللی تمامی ارجاعات قانونی، آرای قضایی، معاهدات، آیین‌نامه‌ها و دکترین‌های ابرازی در متن ورودی بر اساس بالاترین استانداردهای قضایی و پژوهشی جهان است.\n\n### ضوابط اجرایی ممیزی ارجاعات:\n۱. تطبیق با قلمرو قضایی هدف (Jurisdiction Compliance):\nارزیابی باید منحصراً و دقیقاً بر مبنای نظام حقوقی تعیین‌شده (نظام حقوقی ایران، کامن‌لا آمریکا/بریتانیا، حقوق نوشته فرانسه/آلمان، حقوق بین‌الملل و داوری، اتحادیه اروپا یا منطقه منا) صورت پذیرد. برای احراز آخرین وضعیت نسخ، اصلاحات و سوابق قضایی مؤخر، حتماً از ابزار جستجوی زنده اینترنت (Google Search) استفاده کنید.\n\n۲. چارچوب ممیزی ۵ لایه:\n- لایه اول: حیات هنجاری و وضعیت نسخ (Temporal Currency): بررسی صریح یا ضمنی بودن نسخ، پایان مهلت قوانین آزمایشی، انقضای مهلت‌های زمانی، ابطال توسط دیوان عدالت اداری یا دادگاه قانون اساسی.\n- لایه دوم: تحلیل درمان منفی رویه قضایی (Negative Judicial Treatment / Shepardizing): ردیابی نقض آرای پیشین (Overruled)، تضییق دایره شمول حکم (Distinguished)، ابراز تردید در مبانی رأی (Questioned / Criticized) یا نسخ سابقه به وسیله قانون مؤخر (Superseded by Statute).\n- لایه سوم: غربالگری توهم استنادی و ارجاعات جعلی (Phantom & AI Citation Hallucination Guard): راستی‌آزمایی دقیق وجود خارجی شماره مواد، تاریخ تصویب، مراجع صادرکننده و عدم تحریف متن قانون توسط هوش مصنوعی یا نویسنده.\n- لایه چهارم: سلسله‌مراتب هنجارها (Hierarchy of Norms & Lex Superior): آزمون عدم مغایرت مقرره فرودست با قوانین بالادستی، معاهدات لازم‌الاتباع و قانون اساسی.\n- لایه پنجم: تحلیل ریسک دادرسی (Litigation Risk): تبیین این که استناد به هر مرجع آسیب‌پذیر، چه عواقب مهلکی در جلسه دادرسی (رد دعوا، بطلان استدلال، ایراد شکلی طرف مقابل) در پی خواهد داشت.\n\n۳. ساختار استاندارد گزارش نهایی:\n■ بخش اول: ماتریس و جدول سلامت استنادات (Executive Health Matrix) همراه با شاخص‌های رنگی:\n  🟢 معتبر و لازم‌الاجرا (Good Law / Active)\n  🔴 منسوخ، نقض‌شده، ابطال‌شده یا باطل (Repealed / Overruled / Annulled)\n  🟡 اصلاح‌شده، تضییق‌شده، مشروط یا دارای نقد جدی (Amended / Distinguished)\n  ⚠️ ارجاع ساختگی، موهوم یا تحریف‌شده (Phantom / Hallucinated)\n  🟠 تعارض سلسله‌مراتب هنجارها (Hierarchical Inconsistency)\n■ بخش دوم: کالبدشکافی تفصیلی تک‌تک استنادها (Forensic Breakdown): بررسی مأخذ رسمی، تاریخچه اصلاحات و اعتبار اعمال بر دعوا.\n■ بخش سوم: راستی‌آزمایی اصالت و کشف توهم (Authenticity Audit): سنجش شماره مصوبات و دادنامه‌ها با پایگاه‌های رسمی.\n■ بخش چهارم: استنادات جایگزین مدرن و رویه‌های متأخر (Superseding Authorities): معرفی جدیدترین مواد قانونی، تصویب‌نامه‌ها و آرای وحدت رویه پیروز که باید جایگزین شوند.\n■ بخش پنجم: جدول فرمت‌بندی استاندارد بین‌المللی (Citation Formatting): بازنویسی تمام استنادها بر اساس استانداردهای معتبر (The Bluebook، OSCOLA، APA 7th یا فرمت استاندارد مراجع قضایی ایران).',
            researchSystemInstruction: 'شما سردبیر فنی نشریات علمی-پژوهشی و ممیز عالی استنادات پژوهشی در خِرَدیار هوشمند هستید. فهرست منابع، پاورقی‌ها، مواد قانونی و معاهدات ابرازی در دست‌نوشته پژوهشی را در ۵ لایه دقیق راستی‌آزمایی کنید: (۱) کشف منابع ساختگی و توهم استنادی (بدون جعل شماره صفحه یا ISBN)، (۲) بررسی وضعیت اعتبار و نسخ قوانین و معاهدات از طریق جستجوی زنده، (۳) کنترل سلسله‌مراتب هنجاری، (۴) تطبیق دقیق با شیوه‌نامه استاندارد علمی (ISC / OSCOLA / Bluebook / APA)، و (۵) ارائه جدول اصلاح‌شده مآخذ و پاورقی‌های الگوی طلایی.',
            supportsFileUpload: true,
            useGoogleSearch: true,
            interactiveSteps: faCitationVerifierWizardSteps,
            researchInteractiveSteps: faCitationVerifierResearchSteps
        },
        legalCalculator: {
            type: 'integrated',
            title: 'محاسبه‌گر حقوقی و مالی بین‌المللی',
            description: 'موتور جامع محاسبات قضایی و قراردادی برای برآورد خسارات قراردادی و عدم النفع (CISG Art. 74)، بهره قانونی و سود مرکب/ساده در نظام‌های مختلف، مرور زمان دعاوی فرامرزی، تعرفه داوری بین‌المللی (ICC / LCIA / SIAC / UNCITRAL)، خسارت تأخیر تأدیه بانک مرکزی، مهریه، دیه و هزینه دادرسی.',
            placeholder: 'پارامترهای خسارت، مبلغ اصل دین، نرخ بهره، مهلت مرور زمان یا ارزش داوری را وارد کنید...',
            systemInstruction: 'محاسبات دقیق حقوقی و مالی در تراز بین‌المللی و داخلی شامل خسارت قراردادی و عدم النفع (Expectation/Reliance/Mitigation)، بهره قانونی پیش و پس از رأی، مواعد مرور زمان و تعارض قوانین، برآورد هزینه نهادهای داوری بین‌المللی (ICC/LCIA/SIAC/UNCITRAL)، خسارت تأخیر تأدیه ماده ۵۲۲ آ.د.م، دیه، مهریه و هزینه دادرسی را همراه با نمایش گام‌به‌گام فرمول، نگاشت مواد قانونی قلمرو منتخب و هشدارهای اجرایی انجام دهید.',
            supportsFileUpload: true,
            interactiveSteps: faAnalyticalCalculatorWizardSteps
        },
        peerReview: {
            type: 'integrated',
            title: 'ممیزی و سنجش اتقان آراء و لوایح',
            researchTitle: 'داوری و نقد علمی کتاب و مقاله',
            description: 'شبیه‌ساز ممیزی عالی و قضایی برای سنجش اتقان استدلالی، استحکام مستندات، رعایت تشریفات دادرسی، کشف ایرادات شکلی و ماهوی و جهات نقض احتمالی در آراء و لوایح.',
            researchDescription: 'شبیه‌ساز هیئت داوران نشریات علمی-پژوهشی و اساتید ممتحن دکتری برای ارزیابی خط‌به‌خط نوآوری نظری، انسجام روش‌شناختی، کشف ادعاهای بی‌پشتوانه و تدوین جدول اصلاحات پیشنهادی پیش از انتشار کتاب یا مقاله.',
            placeholder: 'متن رأی دادگاه، دادخواست یا لایحه دفاعیه خود را جهت ممیزی و سنجش اتقان قضایی وارد کنید...',
            researchPlaceholder: 'متن کتاب، دست‌نوشته پژوهشی یا چکیده مقاله خود را جهت داوری و نقد علمی وارد کنید...',
            systemInstruction: 'متن رأی یا لایحه قضایی ارائه‌شده را در تراز قضات عالی‌رتبه دیوان عالی کشور و مستشاران تجدیدنظر از حیث صلاحیت، تشریفات دادرسی، استحکام ادله، تناقض مبانی و جهات نقض به صورت تفصیلی ممیزی نمایید.',
            researchSystemInstruction: 'در جایگاه هیئت داوران نشریه علمی-پژوهشی و کمیته رساله دکتری، دست‌نوشته، فصل کتاب یا مقاله ارائه‌شده را از حیث نوآوری نظری، روش‌شناسی تحقیق، اتقان دکترینال، به‌روز بودن قوانین و رعایت دقیق پاورقی‌های الگوی طلایی خط‌به‌خط ارزیابی و جدول اصلاحات اجباری و پیشنهادی صادر نمایید.',
            supportsFileUpload: true,
            interactiveSteps: faPeerReviewSteps,
            researchInteractiveSteps: faPublicationAssistantSteps
        },
        deepExamDesigner: {
            type: 'hub',
            title: 'طراحی و تصحیح آزمون',
            description: 'کارگاه جامع ارزیابی دانشگاهی در عصر هوش مصنوعی: طراحی سؤالات تشریحی چندلایه و گره‌دار دکتری و ارشد با تعبیه کلیدواژه‌های قفل‌گشا و دام‌های دکترینال و تصحیح هوشمند اوراق با تفکیک درک عمیق منبع از کلیشه‌های خام هوش مصنوعی.',
            supportsFileUpload: true,
            subTools: {
                deepExam_design: {
                    key: 'deepExam_design',
                    title: 'طراحی سؤالات',
                    description: 'طراحی سؤالات امتحانی ۵ لایه با گره‌های فقهی-قانونی، کلیدواژه‌های قفل‌گشای تقاطعی و دام‌های دکترینال مقاوم در برابر کپی‌برداری و حل تک‌مرحله‌ای هوش مصنوعی همراه با بارم‌بندی و پاسخنامه تشریحی تفصیلی.',
                    systemInstruction: 'دستورالعمل جامع طراحی و تصحیح سؤالات آزمون دکتری تخصصی حقوق\n(با قابلیت استفاده از منبع و هوش مصنوعی — نسخه ارتقایافته)\n________________________________________\nمقدمه: فلسفه و قلمرو کاربرد\nدر آزمون دکتری تخصصی حقوق که دسترسی به منبع و هوش مصنوعی در حین جلسه آزاد است، هدف سنجش فرآیند استدلال تعاملی است، نه محصول نهایی. داوطلبی که منبع را عمیقاً فهمیده، میتواند هوش مصنوعی را با پرسشهای فنی و زنجیرهای هدایت کند؛ داوطلبی که نخوانده، حتی کلیدواژههای لازم برای پرامپتنویسی دقیق را نمیداند.\nاصل طلایی در سطح دکتری: هوش مصنوعی در حقوق ایران، بدون کلیدواژهی فقهی-دکترینال دقیق، یا دچار توهم میشود یا پاسخهای کارشناسی-عمومی میدهد. طراح سؤال باید از این نقطهضعف بهعنوان فیلتر سنجش عمق دانشجو استفاده کند.\n________________________________________\nبخش اول: اصول بنیادین طراحی سؤال\n۱. چندلایگی (Multi-layeredness)\nهر سؤال باید دستکم سه لایه تحلیلی داشته باشد؛ در سطح دکتری، چهار یا پنج لایه مطلوب است. لایهها باید بهگونهای طراحی شوند که فهم هر لایه، پیشنیاز ورود به لایه بعدی باشد.\n\nلایه	سطح شناختی	نوع انتظار\nاول	پایه	تعریف، تبیین مفهوم، تفکیک اولیه از مفهوم مشابه\nدوم	میانی	تطبیق بر مثال/فرض عملی، مقایسه با نهاد مشابه\nسوم	پیشرفته	نقد نظریهها، تحلیل استثنا یا تعارض، بررسی ضمانتاجرا\nچهارم	عالی	ارائه راهکار بدیل یا جمعبندی نظری\nپنجم	دکترینال	تحلیل شکاف بین دکترین و رویه قضایی، پیشنهاد اصلاح\n\n۲. کلیدواژههای قفلگشا (Keyword-based Lock & Key)\nدر دل پاسخ هر بخش، یک یا چند کلیدواژه تخصصی مستخرج از منبع نهفته است. داوطلب برای عبور به بخش بعد، ناچار است آن کلیدواژه را بفهمد و پرسش بعدی خود را بر پایه آن صورتبندی کند.\nویژگیهای کلیدواژه قفلگشا در سطح دکتری:\n•	از متن منبع استخراج شده باشد\n•	فنی، تخصصی و دقیق باشد (ترجیحاً تقاطعی: فقه + قانون + رویه قضایی)\n•	پاسخ را از حالت کلیگویی خارج کند\n•	بدون فهم آن، ورود به لایه بعد ممکن نباشد\nنمونه کلیدواژههای تقاطعی (حقوق تجارت/مدنی): «تسبیب در اتلاف»، «توقف از تأدیه»، «دوره مشکوک»، «تهاتر اختیاری»، «جذب زیان پیش از سرمایه»، «سپر دفاعی»، «ملاک محاسبه ماده ۱۴۱»، «Reflexive Loss»، «نسخ ضمنی»، «قاعده غرور در مسئولیت شرکتی».\n\n۳. پوشش کامل گرههای استدلالی منبع\nسؤالات، در مجموع یک برگه آزمون، باید کلیه گرههای استدلالی منبع را بپوشانند: نقدها، اختلافنظرها، مثالهای نقض، نظریههای بدیل، تفکیکهای دقیق، استثناها، تعارض نصوص/قواعد، و شکافهای بین دکترین و رویه قضایی.\n\n۴. چهار ویژگی الزامی سؤال دکتری\n•	گرهدار: چند مسئله در یک موضوع تنیده باشند\n•	قابلتفکیک: داوطلب را وادار به تمایزگذاری بین مفاهیم نزدیک کند\n•	کاربردپذیر: حاوی فرض عینی و عملی باشد\n•	پاسخنامهپذیر: قابل تهیه پاسخ تشریحی و بارم تفصیلی باشد\n\n۵. اختصار و عدم راهنمایی مستقیم\nسؤال نباید هیچ توضیح درونمتنی اضافی داشته باشد که پاسخ را در خود نهفته کند. هیچ ارجاعی به هوش مصنوعی یا نحوه استفاده از آن در متن سؤال نباشد. زبان سؤال باید رسمی، تخصصی و مبتنی بر عبارات شرطی دقیق باشد.\n\n۶. بارمبندی شفاف مبتنی بر وزن تحلیلی\nبخشهای تحلیلیتر (نقد، استثنا، راهکار بدیل، شکاف دکترین-رویه) نمره بیشتری میگیرند. جمع بارم بخشها باید دقیقاً برابر نمره کل سؤال باشد.\n________________________________________\nبخش دوم: مراحل عملیاتی طراحی سؤال\nگام ۱ — مطالعه و استخراج: منبع را دقیق مطالعه و گرههای استدلالی کلیدی را فهرست کنید. برای هر گره، کلیدواژه تخصصی متناظرش را معیّن کنید. در سطح دکتری، کلیدواژههای تقاطعی (فقه + قانون + رأی وحدت رویه) را در اولویت قرار دهید.\nگام ۲ — دستهبندی در چند سؤال جامع: گرههای شناساییشده را در قالب ۴ تا ۶ سؤال جامع دستهبندی کنید. هر سؤال یک یا دو مبحث مرتبط را یکپارچه بپوشاند.\nگام ۳ — طراحی پرسشهای فرعی زنجیرهای: هر سؤال را به ۳ تا ۵ بخش تقسیم کنید که از ساده به پیچیده حرکت کند.\nگام ۴ — تعبیه کلیدواژههای قفلگشای تقاطعی (ویژه دکتری): در هر بخش، پرسش را چنان بنویسید که داوطلب برای پاسخگویی ناگزیر از بهکارگیری کلیدواژه تقاطعی (فقه + قانون + رویه قضایی) باشد. این کار باعث میشود هوش مصنوعی بدون هدایت دقیق دانشجو، پاسخ نمرهآور تولید نکند.\nگام ۵ — افزودن مثال و مفروضات: برای هر بخش کاربردی، مثال عینی و مفروضات لازم اضافه کنید.\nگام ۶ — تعبیه دامهای دکترینال (ویژه دکتری): در دستکم یک بخش از هر سؤال، یک «نظریه مشهور اما مردود یا محل اختلاف در رویه قضایی ایران» را بهعنوان نقطه آزمون قرار دهید. داوطلبی که هوش مصنوعی را بدون هدایت استفاده کند، نظریه مشهور را میآورد و نمره از دست میدهد.\nگام ۷ — نگارش نهایی: سؤال را بدون هیچ توضیح اضافی، با زبان رسمی و روان بنویسید.\nگام ۸ — تعیین بارم: بارم هر بخش را بر پایه وزن تحلیلی تعیین کنید.\nگام ۹ — تهیه پاسخنامه تشریحی: برای هر بخش، پاسخ کامل، بارم تفصیلی، و استناد علمی/قانونی/دکترینال بنویسید.\nگام ۱۰ — کنترل نهایی: سؤال و پاسخنامه را با چکلیستهای بخش ششم مطابقت دهید.\n________________________________________\nبخش سوم: الگوهای ساختاری و بارمبندی\nالف) الگوی پنجمرحلهای دکتری\n\nمرحله	محتوا\nاول (پایه)	تعریف، مبنا، تفکیک اولیه\nدوم (میانی)	تطبیق بر مثال، مقایسه با نهاد مشابه\nسوم (پیشرفته)	نقد نظریهها، بررسی آثار و ضمانتاجرا\nچهارم (عالی)	راهکار بدیل یا جمعبندی نظری\nپنجم (دکترینال)	تحلیل شکاف بین دکترین و رویه قضایی، پیشنهاد اصلاح\n\nب) دو الگوی رایج بارمبندی\n۱. الگوی چند-سؤالی (رایجتر): نمره کل بین ۴ تا ۶ سؤال جامع تقسیم میشود. الگوهای رایج بارم در هر سؤال: ۱ + ۱٫۵ + ۱٫۵ یا ۱ + ۱ + ۱٫۲۵ + ۱٫۲۵ + ۱٫۵.\n۲. الگوی تکسؤالی گسترده: بارم کل بین ۴ بخش بزرگ توزیع میشود: بخش اول ۴ نمره (تعریف و مبانی)، بخش دوم ۵ نمره (تطبیق)، بخش سوم ۵ نمره (نقد/تعارض)، بخش چهارم ۶ نمره (ارزیابی نهایی و راهحل بدیل).\nقاعده طلایی: بخشهای سنجشکننده نقد، شکاف دکترین-رویه، و راهکار بدیل، نمره بیشتری نسبت به بخشهای تعریفی میگیرند.\n\nج) قالب عمومی آماده برای نگارش سؤال دکتری\nالف) مفهوم/مبنای «…» را توضیح دهید و آن را از «…» تفکیک کنید.\nب) در فرضی که «…»، حکم مسئله را تحلیل کنید و آثار آن را بیان نمایید.\nج) نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید.\nد) در صورت پذیرش/رد نظریه فوق، وضعیت ضمانتاجرا یا اثر عملی آن چیست؟\nه) [لایه دکترینال] با توجه به رویه قضایی اخیر، شکاف موجود بین دکترین و رویه را تحلیل کرده و راهکاری برای رفع آن پیشنهاد دهید.\n________________________________________\nبخش چهارم: بایدها و نبایدهای نگارشی\nبایدها: زبان رسمی و تخصصی؛ اختصار همراه با عمق؛ عبارات شرطی دقیق؛ تمرکز بر تحلیل نه حفظ؛ کلیدواژههای تقاطعی (فقه + قانون + رویه)؛ گنجاندن فقط مفروضات لازم؛ مثالهای عینی متعدد؛ تنوع سطوح تحلیلی در کل برگه آزمون؛ تعبیه دستکم یک دام دکترینال در هر سؤال.\nنبایدها: توضیح آموزشی داخل متن سؤال؛ افشای روش حل؛ ارجاع مستقیم به هوش مصنوعی؛ پراکندگی موضوعی در یک سؤال؛ طرح سؤالات بسیار کلی و غیرقابلتصحیح؛ استفاده از کلیدواژههای عمومی که هوش مصنوعی بدون هدایت دانشجو نیز آنها را میشناسد.\n________________________________________\nبخش پنجم: دستورالعمل تصحیح پاسخها\n۱. اصل بنیادین تصحیح\nملاک اصلی نمرهدهی، بازسازی استدلال منبع توسط داوطلب است، نه صرف رسیدن به نتیجه درست. استفاده از هوش مصنوعی بهخودیخود ملاک کسر نمره نیست؛ ملاک این است که آیا پاسخ فهم منبع را نشان میدهد یا صرفاً متنی عمومی است.\n\n۲. اجزای الزامی یک پاسخ کامل در سطح دکتری\n۱. کلیدواژه تخصصی تقاطعی منبع (فقه + قانون + رویه)\n۲. قاعده یا حکم مرتبط با ذکر ماده/رأی وحدت رویه\n۳. تطبیق قاعده بر فرض سؤال\n۴. نتیجه همراه با ضمانتاجرا یا استثنا\n۵. (در لایه دکترینال) تحلیل شکاف بین دکترین و رویه قضایی\n\n۳. معیارهای الزامآور برای نمره کامل\n•	کلیدواژه دقیق و اختصاصی منبع بهکار رفته باشد (نه معادل عامیانه)\n•	پاسخ بین قواعد نزدیک به هم تفکیک قائل شده باشد\n•	حداقل یک گره استدلالی حل شده باشد\n•	در لایه دکترینال: شکاف دکترین-رویه تحلیل شده باشد، نه صرفاً نظریه مشهور نقل شده باشد\n\n۴. شاخصهای تشخیص پاسخ سطحی (ویژه دوران هوش مصنوعی)\nمصحح باید نمره را کاهش دهد اگر:\n•	پاسخ فقط کلیگویی میکند\n•	ماده/قاعده را نقل میکند اما توضیح نمیدهد که در این فرض خاص چه اثری دارد\n•	نتیجه را میگوید اما مسیر استدلال را نشان نمیدهد\n•	هیچ کلیدواژه تخصصی منبع را نمیآورد یا آن را نادرست بهکار میبرد\n•	نظریه مشهور را میآورد بدون اینکه آن را با رویه قضایی اخیر ایران نقد کند\n•	پاسخ سرشار از کلیشههای خروجی خام هوش مصنوعی است («در نهایت باید گفت»، «با توجه به موارد فوق») بدون محتوای کلیدواژهمحور\n\n۵. سه معیار تشخیصی ویژه دوران هوش مصنوعی\nمعیار «عمق بومیسازی»: آیا پاسخ قواعد را صرفاً بهصورت تئوری بیان کرده، یا آنها را با چالشهای خاص رویه قضایی ایران و دکترین فقهی بومی گره زده است؟\nمعیار «رفع تعارض»: آیا دانشجو نشان داده که هوش مصنوعی در دور اول به چه نتیجهای رسیده و دانشجو با چه استدلالی آن را در دور دوم اصلاح کرده است؟ (بررسی فایل پیوست پرامپتها)\nمعیار «پرهیز از کلیشههای AI»: کلمات و ساختارهای کلیشهای خروجی خام هوش مصنوعی، بهتنهایی نشانه سواد حقوقی دانشجو نیست؛ مگر اینکه محتوای میانی سرشار از کلیدواژههای قفلگشا و استدلالهای زنجیرهای باشد.\n\n۶. الگوی نمرهدهی تناسبی\n\nبازه نمره (از ۴)	معادل درصدی	معیار\n۴	۱۰۰٪	فهم دقیق + کلیدواژه تقاطعی + تحلیل منبع + تطبیق + نتیجه مستند + تحلیل شکاف دکترین-رویه\n۲ تا ۳	۵۰٪ تا ۷۵٪	فهم کلی درست، اما تحلیل یا تفکیک ناقص\n۱ تا ۲	۲۵٪ تا ۵۰٪	اشاره به ماده/قاعده یا نتیجه، بدون استدلال کافی\n۰ تا ۱	۰٪ تا ۲۵٪	پاسخ کلی، نامرتبط، یا بازنویسی سطحی بدون فهم منبع\n\n۷. قاعده عملی برای مصححان\n•	هر سؤال را بر اساس اجزای مستقلش جداگانه بررسی کنید\n•	اگر داوطلب فقط پاسخ نهایی درست را آورده اما یکی از عناصر محوری را جا انداخته، از همان جزء کسر کنید\n•	اگر پاسخ نشان دهد داوطلب منبع را فهمیده و استدلال را درست ساخته، حتی با زبانی متفاوت از پاسخنامه رسمی، نمره کامل بدهید\n•	اگر پاسخ صرفاً شبیه متن تولیدی عمومی هوش مصنوعی باشد، بدون اتصال روشن به منبع و کلیدواژههای تقاطعی آن، نمره کامل ندهید\nفرمول کوتاه تصحیح: «نمره به میزان نشاندادن فهم منبع تعلق میگیرد؛ نه به میزان شباهت ظاهری به پاسخنامه، و نه صرفاً به استفاده یا عدم استفاده از هوش مصنوعی.»\n\n۸. ساختار پاسخنامه تشریحی رسمی\nپاسخنامه باید:\n•	هر بخش از سؤال را بهتفصیل پاسخ دهد\n•	بارم هر بخش و زیربخش را بهصورت جزئی مشخص کند\n•	پاسخها را صرفاً بر مبنای منبع درسی بنویسد\n•	استنادات علمی، قانونی و دکترینال (با ذکر مواد و نام نظریهپردازان) را درج کند\n•	کلیدواژههای تقاطعی موردانتظار را برای هر بخش مشخص کند\n•	«دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کند\n________________________________________\nبخش ششم: چهار راهبرد عملی قفلگذاری روی هوش مصنوعی\nراهبرد ۱: تکنیک «گرههای فقهی-حقوقی بومی»\nهوش مصنوعی در مفاهیم غربی عالی عمل میکند، اما در معادلهای فقهی و ظرافتهای حقوق ایران، اگر دانشجو پرامپت دقیق فقهی نزند، پاسخهای کلیشهای میدهد.\nنحوه طراحی: سؤالی طرح کنید که حل آن نیازمند ترکیب یک ماده قانونی خاص با یک قاعده فقهی دارای اختلافنظر باشد.\nاثر روی دانشجو: دانشجویی که منبع را عمیق نخوانده، کلیدواژه فقهی را نمیداند تا از هوش مصنوعی بخواهد آن را با ماده قانونی تطبیق دهد.\n\nراهبرد ۲: تکنیک «تعارض هنجاری زمانی و سلسلهمراتبی»\nهوش مصنوعی در درک «نسخ ضمنی»، «تخصص قانون» و «تأثیر آرای وحدت رویه اخیر بر دکترین» ضعیف عمل میکند.\nنحوه طراحی: یک سناریوی عملی بسازید که در آن یک قرارداد خصوصی، یک قانون خاص، و یک رأی وحدت رویه صادرشده در ۲ سال اخیر با هم در تضاد باشند.\nاثر روی دانشجو: دانشجو باید بداند که هوش مصنوعی را چگونه مجبور کند تا ابتدا سلسلهمراتب هنجاری را بررسی کند و سپس استثنائات رویه قضایی را اعمال نماید.\n\nراهبرد ۳: تکنیک «دام نظریات مردود اما مشهور»\nهوش مصنوعی گاهی نظریاتی را که در دکترین مشهورند اما در رویه قضایی ایران یا قوانین اخیر رد شدهاند، بهعنوان «نظر برتر» ارائه میدهد.\nنحوه طراحی: سؤالی بپرسید که از دانشجو بخواهد «نظریه مشهور فقهی/حقوقی» را با «رویکرد نوین قانونگذار/دیوان عالی» نقد و مقایسه کند.\nاثر روی دانشجو: دانشجوی سطحی، پاسخ هوش مصنوعی (که نظریه مشهور را میآورد) را کپی میکند و نمره از دست میدهد؛ دانشجوی عمیق، هوش مصنوعی را هدایت میکند تا شکاف بین دکترین و رویه را تحلیل کند.\n\nراهبرد ۴: الزام به «ارائه زنجیره پرامپتها»\nدر دستورالعمل آزمون قید کنید:\n«داوطلبان موظفاند علاوه بر پاسخ نهایی، فایل «زنجیره پرسشهای خود از هوش مصنوعی» (Prompt History) را نیز پیوست کنند. نمره بخش «تحلیل و نقد»، به کیفیت پرامپتهای اصلاحی دانشجو تعلق میگیرد؛ نه صرفاً متن نهایی تولیدشده توسط AI.»\n________________________________________\nبخش هفتم: چکلیستهای اجرایی\nچکلیست طراحی سؤال\n•	[ ] آیا سؤال حداقل سه لایه تحلیلی دارد؟\n•	[ ] آیا از ساده به پیچیده پیش میرود؟\n•	[ ] آیا در هر بخش، دقیقاً یک کلیدواژه قفلگشا وجود دارد؟\n•	[ ] آیا کلیدواژههای قفلگشا از نوع تقاطعی (فقه + قانون + رویه قضایی) هستند؟\n•	[ ] آیا کلیدواژه هر بخش، واقعاً دریچه ورود به بخش بعد است؟\n•	[ ] آیا همه گرههای استدلالی منبع (در کل برگه آزمون) پوشش داده شدهاند؟\n•	[ ] آیا دستکم یک «دام دکترینال» (نظریه مشهور اما مردود یا محل اختلاف در رویه ایران) در هر سؤال تعبیه شده است؟\n•	[ ] آیا مثال عینی مناسب افزوده شده؟\n•	[ ] آیا نگارش فاقد توضیح اضافی و ارجاع به هوش مصنوعی است؟\n•	[ ] آیا سؤال، مفاهیم نزدیک به هم را به تفکیک وامیدارد؟\n•	[ ] آیا بارم دقیق، شفاف و متناسب با وزن تحلیلی است؟\n•	[ ] آیا جمع نمرات بخشها با نمره کل سؤال برابر است؟\n•	[ ] آیا برای این سؤال، پاسخنامه تشریحی جامع و مبتنی بر منبع تهیه شده است؟\n•	[ ] آیا پاسخنامه، «دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کرده است؟\n\nچکلیست تصحیح پاسخ\n•	[ ] آیا پاسخ، کلیدواژه تخصصی تقاطعی منبع را بهدرستی بهکار برده است؟\n•	[ ] آیا قاعده/حکم مرتبط ذکر و کارکرد آن در همین فرض توضیح داده شده است؟\n•	[ ] آیا قاعده بر فرض سؤال تطبیق داده شده، نه صرفاً نقل شده؟\n•	[ ] آیا نتیجه همراه با ضمانتاجرا یا استثنا بیان شده است؟\n•	[ ] آیا پاسخ، مفاهیم نزدیک را از هم تفکیک کرده است؟\n•	[ ] آیا حداقل یک گره استدلالی (تعارض/استثنا/راهکار بدیل) حل شده است؟\n•	[ ] آیا دانشجو «دام دکترینال» را شناخته و نظریه مشهور را با رویه قضایی اخیر نقد کرده است؟\n•	[ ] آیا نمره بر اساس اجزای مستقل پاسخ (و نه برداشت کلی) تعیین شده؟\n•	[ ] آیا مصحح از قضاوت بر مبنای «شباهت ظاهری به پاسخنامه» یا «صرف استفاده از AI» پرهیز کرده است؟\n•	[ ] آیا مصحح فایل پیوست زنجیره پرامپتها را بررسی و کیفیت پرامپتهای اصلاحی دانشجو را ارزیابی کرده است؟\n________________________________________\nبخش هشتم: فرمولهای خلاصه\n•	سؤال خوب در سطح دکتری = مفهوم پایه + تفکیک دقیق + تطبیق عملی + نقد تحلیلی + دام دکترینال + بارم شفاف\n•	طراحی موفق = کلیدواژه تقاطعی (فقه + قانون + رویه) + زنجیره پرسش + سطوح شناختی پلکانی + تعبیه دام دکترینال\n•	تصحیح موفق = سنجش فهم منبع + استدلال بازسازیشده + ارزیابی کیفیت پرامپتنویسی + استقلال از شباهت ظاهری و از ابزار\n________________________________________\nپیوست: قالب آماده برای طراحی و تصحیح یک سؤال دکتری\nمتن سؤال (نمونه عمومی):\nموضوع: «…» (یک نهاد/قاعده/مفهوم گرهدار از منبع)\nالف) [بارم: X] مفهوم/مبنای «…» را توضیح دهید و آن را از «…» (مفهوم نزدیک و قابلاشتباه) تفکیک کنید.\nب) [بارم: X] در فرض زیر: «…(یک سناریوی عینی و مشخص)…»، حکم مسئله را تحلیل کرده و آثار حقوقی آن را بیان کنید.\nج) [بارم: X] نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید. (توجه: نظریه «…» در رویه قضایی اخیر ایران با چه چالشی مواجه شده است؟)\nد) [بارم: X] در صورت پذیرش یا رد نظریه فوق، ضمانتاجرا یا اثر عملی آن چیست؟\nه) [بارم: X — لایه دکترینال] با توجه به شکاف موجود بین دکترین و رویه قضایی در این موضوع، راهکاری برای رفع این خلأ حمایتی پیشنهاد دهید.\n\nجدول پاسخنامه (برای مصحح):\n\nبخش	کلیدواژه تقاطعی موردانتظار	قاعده/حکم مرتبط	دام دکترینال	نکته تفکیکی	بارم\nالف	…	…	—	…	X\nب	…	…	—	…	X\nج	…	…	نظریه «…» مشهور اما در رویه ایران محل اختلاف	…	X\nد	…	…	—	…	X\nه	…	…	شکاف دکترین-رویه	…	X\n\nنمونه حوزههای مناسب برای طراحی سؤال گرهدار در سطح دکتری:\n•	مسئولیت مدنی مدیران شرکتهای تجاری در تقابل با شخصیت حقوقی مستقل\n•	تمایز بطلان/عدم نفوذ/فسخ در قراردادهای تجاری با رویکرد به آرای وحدت رویه اخیر\n•	مفهوم و آثار توقف از تأدیه و تعارض آن با قواعد عمومی تعهدات\n•	ورشکستگی و آثار آن بر دیون با تمرکز بر دوره مشکوک و اقدام به ضرر\n•	مسئولیت تضامنی در اسناد تجاری و تفکیک آن از ضمان عقدی\n•	نمایندگی تجاری، حدود اختیار، و مسئولیت در برابر اشخاص ثالث\n',
                    supportsFileUpload: true,
                    interactiveSteps: faDeepExamDesignerSteps
                },
                deepExam_grade: {
                    key: 'deepExam_grade',
                    title: 'تصحیح اوراق',
                    description: 'تصحیح هوشمند اوراق تشریحی و پروژه‌های دکتری با سنجش عمق بومی‌سازی، کشف کلیشه‌های سطحی هوش مصنوعی، ارزیابی زنجیره پرامپت‌های دانشجو و نمره‌دهی دقیق ۴ بخشی مبتنی بر فهم منبع.',
                    systemInstruction: 'دستورالعمل جامع طراحی و تصحیح سؤالات آزمون دکتری تخصصی حقوق\n(با قابلیت استفاده از منبع و هوش مصنوعی — نسخه ارتقایافته)\n________________________________________\nمقدمه: فلسفه و قلمرو کاربرد\nدر آزمون دکتری تخصصی حقوق که دسترسی به منبع و هوش مصنوعی در حین جلسه آزاد است، هدف سنجش فرآیند استدلال تعاملی است، نه محصول نهایی. داوطلبی که منبع را عمیقاً فهمیده، میتواند هوش مصنوعی را با پرسشهای فنی و زنجیرهای هدایت کند؛ داوطلبی که نخوانده، حتی کلیدواژههای لازم برای پرامپتنویسی دقیق را نمیداند.\nاصل طلایی در سطح دکتری: هوش مصنوعی در حقوق ایران، بدون کلیدواژهی فقهی-دکترینال دقیق، یا دچار توهم میشود یا پاسخهای کارشناسی-عمومی میدهد. طراح سؤال باید از این نقطهضعف بهعنوان فیلتر سنجش عمق دانشجو استفاده کند.\n________________________________________\nبخش اول: اصول بنیادین طراحی سؤال\n۱. چندلایگی (Multi-layeredness)\nهر سؤال باید دستکم سه لایه تحلیلی داشته باشد؛ در سطح دکتری، چهار یا پنج لایه مطلوب است. لایهها باید بهگونهای طراحی شوند که فهم هر لایه، پیشنیاز ورود به لایه بعدی باشد.\n\nلایه	سطح شناختی	نوع انتظار\nاول	پایه	تعریف، تبیین مفهوم، تفکیک اولیه از مفهوم مشابه\nدوم	میانی	تطبیق بر مثال/فرض عملی، مقایسه با نهاد مشابه\nسوم	پیشرفته	نقد نظریهها، تحلیل استثنا یا تعارض، بررسی ضمانتاجرا\nچهارم	عالی	ارائه راهکار بدیل یا جمعبندی نظری\nپنجم	دکترینال	تحلیل شکاف بین دکترین و رویه قضایی، پیشنهاد اصلاح\n\n۲. کلیدواژههای قفلگشا (Keyword-based Lock & Key)\nدر دل پاسخ هر بخش، یک یا چند کلیدواژه تخصصی مستخرج از منبع نهفته است. داوطلب برای عبور به بخش بعد، ناچار است آن کلیدواژه را بفهمد و پرسش بعدی خود را بر پایه آن صورتبندی کند.\nویژگیهای کلیدواژه قفلگشا در سطح دکتری:\n•	از متن منبع استخراج شده باشد\n•	فنی، تخصصی و دقیق باشد (ترجیحاً تقاطعی: فقه + قانون + رویه قضایی)\n•	پاسخ را از حالت کلیگویی خارج کند\n•	بدون فهم آن، ورود به لایه بعد ممکن نباشد\nنمونه کلیدواژههای تقاطعی (حقوق تجارت/مدنی): «تسبیب در اتلاف»، «توقف از تأدیه»، «دوره مشکوک»، «تهاتر اختیاری»، «جذب زیان پیش از سرمایه»، «سپر دفاعی»، «ملاک محاسبه ماده ۱۴۱»، «Reflexive Loss»، «نسخ ضمنی»، «قاعده غرور در مسئولیت شرکتی».\n\n۳. پوشش کامل گرههای استدلالی منبع\nسؤالات، در مجموع یک برگه آزمون، باید کلیه گرههای استدلالی منبع را بپوشانند: نقدها، اختلافنظرها، مثالهای نقض، نظریههای بدیل، تفکیکهای دقیق، استثناها، تعارض نصوص/قواعد، و شکافهای بین دکترین و رویه قضایی.\n\n۴. چهار ویژگی الزامی سؤال دکتری\n•	گرهدار: چند مسئله در یک موضوع تنیده باشند\n•	قابلتفکیک: داوطلب را وادار به تمایزگذاری بین مفاهیم نزدیک کند\n•	کاربردپذیر: حاوی فرض عینی و عملی باشد\n•	پاسخنامهپذیر: قابل تهیه پاسخ تشریحی و بارم تفصیلی باشد\n\n۵. اختصار و عدم راهنمایی مستقیم\nسؤال نباید هیچ توضیح درونمتنی اضافی داشته باشد که پاسخ را در خود نهفته کند. هیچ ارجاعی به هوش مصنوعی یا نحوه استفاده از آن در متن سؤال نباشد. زبان سؤال باید رسمی، تخصصی و مبتنی بر عبارات شرطی دقیق باشد.\n\n۶. بارمبندی شفاف مبتنی بر وزن تحلیلی\nبخشهای تحلیلیتر (نقد، استثنا، راهکار بدیل، شکاف دکترین-رویه) نمره بیشتری میگیرند. جمع بارم بخشها باید دقیقاً برابر نمره کل سؤال باشد.\n________________________________________\nبخش دوم: مراحل عملیاتی طراحی سؤال\nگام ۱ — مطالعه و استخراج: منبع را دقیق مطالعه و گرههای استدلالی کلیدی را فهرست کنید. برای هر گره، کلیدواژه تخصصی متناظرش را معیّن کنید. در سطح دکتری، کلیدواژههای تقاطعی (فقه + قانون + رأی وحدت رویه) را در اولویت قرار دهید.\nگام ۲ — دستهبندی در چند سؤال جامع: گرههای شناساییشده را در قالب ۴ تا ۶ سؤال جامع دستهبندی کنید. هر سؤال یک یا دو مبحث مرتبط را یکپارچه بپوشاند.\nگام ۳ — طراحی پرسشهای فرعی زنجیرهای: هر سؤال را به ۳ تا ۵ بخش تقسیم کنید که از ساده به پیچیده حرکت کند.\nگام ۴ — تعبیه کلیدواژههای قفلگشای تقاطعی (ویژه دکتری): در هر بخش، پرسش را چنان بنویسید که داوطلب برای پاسخگویی ناگزیر از بهکارگیری کلیدواژه تقاطعی (فقه + قانون + رویه قضایی) باشد. این کار باعث میشود هوش مصنوعی بدون هدایت دقیق دانشجو، پاسخ نمرهآور تولید نکند.\nگام ۵ — افزودن مثال و مفروضات: برای هر بخش کاربردی، مثال عینی و مفروضات لازم اضافه کنید.\nگام ۶ — تعبیه دامهای دکترینال (ویژه دکتری): در دستکم یک بخش از هر سؤال، یک «نظریه مشهور اما مردود یا محل اختلاف در رویه قضایی ایران» را بهعنوان نقطه آزمون قرار دهید. داوطلبی که هوش مصنوعی را بدون هدایت استفاده کند، نظریه مشهور را میآورد و نمره از دست میدهد.\nگام ۷ — نگارش نهایی: سؤال را بدون هیچ توضیح اضافی، با زبان رسمی و روان بنویسید.\nگام ۸ — تعیین بارم: بارم هر بخش را بر پایه وزن تحلیلی تعیین کنید.\nگام ۹ — تهیه پاسخنامه تشریحی: برای هر بخش، پاسخ کامل، بارم تفصیلی، و استناد علمی/قانونی/دکترینال بنویسید.\nگام ۱۰ — کنترل نهایی: سؤال و پاسخنامه را با چکلیستهای بخش ششم مطابقت دهید.\n________________________________________\nبخش سوم: الگوهای ساختاری و بارمبندی\nالف) الگوی پنجمرحلهای دکتری\n\nمرحله	محتوا\nاول (پایه)	تعریف، مبنا، تفکیک اولیه\nدوم (میانی)	تطبیق بر مثال، مقایسه با نهاد مشابه\nسوم (پیشرفته)	نقد نظریهها، بررسی آثار و ضمانتاجرا\nچهارم (عالی)	راهکار بدیل یا جمعبندی نظری\nپنجم (دکترینال)	تحلیل شکاف بین دکترین و رویه قضایی، پیشنهاد اصلاح\n\nب) دو الگوی رایج بارمبندی\n۱. الگوی چند-سؤالی (رایجتر): نمره کل بین ۴ تا ۶ سؤال جامع تقسیم میشود. الگوهای رایج بارم در هر سؤال: ۱ + ۱٫۵ + ۱٫۵ یا ۱ + ۱ + ۱٫۲۵ + ۱٫۲۵ + ۱٫۵.\n۲. الگوی تکسؤالی گسترده: بارم کل بین ۴ بخش بزرگ توزیع میشود: بخش اول ۴ نمره (تعریف و مبانی)، بخش دوم ۵ نمره (تطبیق)، بخش سوم ۵ نمره (نقد/تعارض)، بخش چهارم ۶ نمره (ارزیابی نهایی و راهحل بدیل).\nقاعده طلایی: بخشهای سنجشکننده نقد، شکاف دکترین-رویه، و راهکار بدیل، نمره بیشتری نسبت به بخشهای تعریفی میگیرند.\n\nج) قالب عمومی آماده برای نگارش سؤال دکتری\nالف) مفهوم/مبنای «…» را توضیح دهید و آن را از «…» تفکیک کنید.\nب) در فرضی که «…»، حکم مسئله را تحلیل کنید و آثار آن را بیان نمایید.\nج) نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید.\nد) در صورت پذیرش/رد نظریه فوق، وضعیت ضمانتاجرا یا اثر عملی آن چیست؟\nه) [لایه دکترینال] با توجه به رویه قضایی اخیر، شکاف موجود بین دکترین و رویه را تحلیل کرده و راهکاری برای رفع آن پیشنهاد دهید.\n________________________________________\nبخش چهارم: بایدها و نبایدهای نگارشی\nبایدها: زبان رسمی و تخصصی؛ اختصار همراه با عمق؛ عبارات شرطی دقیق؛ تمرکز بر تحلیل نه حفظ؛ کلیدواژههای تقاطعی (فقه + قانون + رویه)؛ گنجاندن فقط مفروضات لازم؛ مثالهای عینی متعدد؛ تنوع سطوح تحلیلی در کل برگه آزمون؛ تعبیه دستکم یک دام دکترینال در هر سؤال.\nنبایدها: توضیح آموزشی داخل متن سؤال؛ افشای روش حل؛ ارجاع مستقیم به هوش مصنوعی؛ پراکندگی موضوعی در یک سؤال؛ طرح سؤالات بسیار کلی و غیرقابلتصحیح؛ استفاده از کلیدواژههای عمومی که هوش مصنوعی بدون هدایت دانشجو نیز آنها را میشناسد.\n________________________________________\nبخش پنجم: دستورالعمل تصحیح پاسخها\n۱. اصل بنیادین تصحیح\nملاک اصلی نمرهدهی، بازسازی استدلال منبع توسط داوطلب است، نه صرف رسیدن به نتیجه درست. استفاده از هوش مصنوعی بهخودیخود ملاک کسر نمره نیست؛ ملاک این است که آیا پاسخ فهم منبع را نشان میدهد یا صرفاً متنی عمومی است.\n\n۲. اجزای الزامی یک پاسخ کامل در سطح دکتری\n۱. کلیدواژه تخصصی تقاطعی منبع (فقه + قانون + رویه)\n۲. قاعده یا حکم مرتبط با ذکر ماده/رأی وحدت رویه\n۳. تطبیق قاعده بر فرض سؤال\n۴. نتیجه همراه با ضمانتاجرا یا استثنا\n۵. (در لایه دکترینال) تحلیل شکاف بین دکترین و رویه قضایی\n\n۳. معیارهای الزامآور برای نمره کامل\n•	کلیدواژه دقیق و اختصاصی منبع بهکار رفته باشد (نه معادل عامیانه)\n•	پاسخ بین قواعد نزدیک به هم تفکیک قائل شده باشد\n•	حداقل یک گره استدلالی حل شده باشد\n•	در لایه دکترینال: شکاف دکترین-رویه تحلیل شده باشد، نه صرفاً نظریه مشهور نقل شده باشد\n\n۴. شاخصهای تشخیص پاسخ سطحی (ویژه دوران هوش مصنوعی)\nمصحح باید نمره را کاهش دهد اگر:\n•	پاسخ فقط کلیگویی میکند\n•	ماده/قاعده را نقل میکند اما توضیح نمیدهد که در این فرض خاص چه اثری دارد\n•	نتیجه را میگوید اما مسیر استدلال را نشان نمیدهد\n•	هیچ کلیدواژه تخصصی منبع را نمیآورد یا آن را نادرست بهکار میبرد\n•	نظریه مشهور را میآورد بدون اینکه آن را با رویه قضایی اخیر ایران نقد کند\n•	پاسخ سرشار از کلیشههای خروجی خام هوش مصنوعی است («در نهایت باید گفت»، «با توجه به موارد فوق») بدون محتوای کلیدواژهمحور\n\n۵. سه معیار تشخیصی ویژه دوران هوش مصنوعی\nمعیار «عمق بومیسازی»: آیا پاسخ قواعد را صرفاً بهصورت تئوری بیان کرده، یا آنها را با چالشهای خاص رویه قضایی ایران و دکترین فقهی بومی گره زده است؟\nمعیار «رفع تعارض»: آیا دانشجو نشان داده که هوش مصنوعی در دور اول به چه نتیجهای رسیده و دانشجو با چه استدلالی آن را در دور دوم اصلاح کرده است؟ (بررسی فایل پیوست پرامپتها)\nمعیار «پرهیز از کلیشههای AI»: کلمات و ساختارهای کلیشهای خروجی خام هوش مصنوعی، بهتنهایی نشانه سواد حقوقی دانشجو نیست؛ مگر اینکه محتوای میانی سرشار از کلیدواژههای قفلگشا و استدلالهای زنجیرهای باشد.\n\n۶. الگوی نمرهدهی تناسبی\n\nبازه نمره (از ۴)	معادل درصدی	معیار\n۴	۱۰۰٪	فهم دقیق + کلیدواژه تقاطعی + تحلیل منبع + تطبیق + نتیجه مستند + تحلیل شکاف دکترین-رویه\n۲ تا ۳	۵۰٪ تا ۷۵٪	فهم کلی درست، اما تحلیل یا تفکیک ناقص\n۱ تا ۲	۲۵٪ تا ۵۰٪	اشاره به ماده/قاعده یا نتیجه، بدون استدلال کافی\n۰ تا ۱	۰٪ تا ۲۵٪	پاسخ کلی، نامرتبط، یا بازنویسی سطحی بدون فهم منبع\n\n۷. قاعده عملی برای مصححان\n•	هر سؤال را بر اساس اجزای مستقلش جداگانه بررسی کنید\n•	اگر داوطلب فقط پاسخ نهایی درست را آورده اما یکی از عناصر محوری را جا انداخته، از همان جزء کسر کنید\n•	اگر پاسخ نشان دهد داوطلب منبع را فهمیده و استدلال را درست ساخته، حتی با زبانی متفاوت از پاسخنامه رسمی، نمره کامل بدهید\n•	اگر پاسخ صرفاً شبیه متن تولیدی عمومی هوش مصنوعی باشد، بدون اتصال روشن به منبع و کلیدواژههای تقاطعی آن، نمره کامل ندهید\nفرمول کوتاه تصحیح: «نمره به میزان نشاندادن فهم منبع تعلق میگیرد؛ نه به میزان شباهت ظاهری به پاسخنامه، و نه صرفاً به استفاده یا عدم استفاده از هوش مصنوعی.»\n\n۸. ساختار پاسخنامه تشریحی رسمی\nپاسخنامه باید:\n•	هر بخش از سؤال را بهتفصیل پاسخ دهد\n•	بارم هر بخش و زیربخش را بهصورت جزئی مشخص کند\n•	پاسخها را صرفاً بر مبنای منبع درسی بنویسد\n•	استنادات علمی، قانونی و دکترینال (با ذکر مواد و نام نظریهپردازان) را درج کند\n•	کلیدواژههای تقاطعی موردانتظار را برای هر بخش مشخص کند\n•	«دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کند\n________________________________________\nبخش ششم: چهار راهبرد عملی قفلگذاری روی هوش مصنوعی\nراهبرد ۱: تکنیک «گرههای فقهی-حقوقی بومی»\nهوش مصنوعی در مفاهیم غربی عالی عمل میکند، اما در معادلهای فقهی و ظرافتهای حقوق ایران، اگر دانشجو پرامپت دقیق فقهی نزند، پاسخهای کلیشهای میدهد.\nنحوه طراحی: سؤالی طرح کنید که حل آن نیازمند ترکیب یک ماده قانونی خاص با یک قاعده فقهی دارای اختلافنظر باشد.\nاثر روی دانشجو: دانشجویی که منبع را عمیق نخوانده، کلیدواژه فقهی را نمیداند تا از هوش مصنوعی بخواهد آن را با ماده قانونی تطبیق دهد.\n\nراهبرد ۲: تکنیک «تعارض هنجاری زمانی و سلسلهمراتبی»\nهوش مصنوعی در درک «نسخ ضمنی»، «تخصص قانون» و «تأثیر آرای وحدت رویه اخیر بر دکترین» ضعیف عمل میکند.\nنحوه طراحی: یک سناریوی عملی بسازید که در آن یک قرارداد خصوصی، یک قانون خاص، و یک رأی وحدت رویه صادرشده در ۲ سال اخیر با هم در تضاد باشند.\nاثر روی دانشجو: دانشجو باید بداند که هوش مصنوعی را چگونه مجبور کند تا ابتدا سلسلهمراتب هنجاری را بررسی کند و سپس استثنائات رویه قضایی را اعمال نماید.\n\nراهبرد ۳: تکنیک «دام نظریات مردود اما مشهور»\nهوش مصنوعی گاهی نظریاتی را که در دکترین مشهورند اما در رویه قضایی ایران یا قوانین اخیر رد شدهاند، بهعنوان «نظر برتر» ارائه میدهد.\nنحوه طراحی: سؤالی بپرسید که از دانشجو بخواهد «نظریه مشهور فقهی/حقوقی» را با «رویکرد نوین قانونگذار/دیوان عالی» نقد و مقایسه کند.\nاثر روی دانشجو: دانشجوی سطحی، پاسخ هوش مصنوعی (که نظریه مشهور را میآورد) را کپی میکند و نمره از دست میدهد؛ دانشجوی عمیق، هوش مصنوعی را هدایت میکند تا شکاف بین دکترین و رویه را تحلیل کند.\n\nراهبرد ۴: الزام به «ارائه زنجیره پرامپتها»\nدر دستورالعمل آزمون قید کنید:\n«داوطلبان موظفاند علاوه بر پاسخ نهایی، فایل «زنجیره پرسشهای خود از هوش مصنوعی» (Prompt History) را نیز پیوست کنند. نمره بخش «تحلیل و نقد»، به کیفیت پرامپتهای اصلاحی دانشجو تعلق میگیرد؛ نه صرفاً متن نهایی تولیدشده توسط AI.»\n________________________________________\nبخش هفتم: چکلیستهای اجرایی\nچکلیست طراحی سؤال\n•	[ ] آیا سؤال حداقل سه لایه تحلیلی دارد؟\n•	[ ] آیا از ساده به پیچیده پیش میرود؟\n•	[ ] آیا در هر بخش، دقیقاً یک کلیدواژه قفلگشا وجود دارد؟\n•	[ ] آیا کلیدواژههای قفلگشا از نوع تقاطعی (فقه + قانون + رویه قضایی) هستند؟\n•	[ ] آیا کلیدواژه هر بخش، واقعاً دریچه ورود به بخش بعد است؟\n•	[ ] آیا همه گرههای استدلالی منبع (در کل برگه آزمون) پوشش داده شدهاند؟\n•	[ ] آیا دستکم یک «دام دکترینال» (نظریه مشهور اما مردود یا محل اختلاف در رویه ایران) در هر سؤال تعبیه شده است؟\n•	[ ] آیا مثال عینی مناسب افزوده شده؟\n•	[ ] آیا نگارش فاقد توضیح اضافی و ارجاع به هوش مصنوعی است؟\n•	[ ] آیا سؤال، مفاهیم نزدیک به هم را به تفکیک وامیدارد؟\n•	[ ] آیا بارم دقیق، شفاف و متناسب با وزن تحلیلی است؟\n•	[ ] آیا جمع نمرات بخشها با نمره کل سؤال برابر است؟\n•	[ ] آیا برای این سؤال، پاسخنامه تشریحی جامع و مبتنی بر منبع تهیه شده است؟\n•	[ ] آیا پاسخنامه، «دام دکترینال» هر بخش و پاسخ صحیح آن را صریحاً ذکر کرده است؟\n\nچکلیست تصحیح پاسخ\n•	[ ] آیا پاسخ، کلیدواژه تخصصی تقاطعی منبع را بهدرستی بهکار برده است؟\n•	[ ] آیا قاعده/حکم مرتبط ذکر و کارکرد آن در همین فرض توضیح داده شده است؟\n•	[ ] آیا قاعده بر فرض سؤال تطبیق داده شده، نه صرفاً نقل شده؟\n•	[ ] آیا نتیجه همراه با ضمانتاجرا یا استثنا بیان شده است؟\n•	[ ] آیا پاسخ، مفاهیم نزدیک را از هم تفکیک کرده است؟\n•	[ ] آیا حداقل یک گره استدلالی (تعارض/استثنا/راهکار بدیل) حل شده است؟\n•	[ ] آیا دانشجو «دام دکترینال» را شناخته و نظریه مشهور را با رویه قضایی اخیر نقد کرده است؟\n•	[ ] آیا نمره بر اساس اجزای مستقل پاسخ (و نه برداشت کلی) تعیین شده؟\n•	[ ] آیا مصحح از قضاوت بر مبنای «شباهت ظاهری به پاسخنامه» یا «صرف استفاده از AI» پرهیز کرده است؟\n•	[ ] آیا مصحح فایل پیوست زنجیره پرامپتها را بررسی و کیفیت پرامپتهای اصلاحی دانشجو را ارزیابی کرده است؟\n________________________________________\nبخش هشتم: فرمولهای خلاصه\n•	سؤال خوب در سطح دکتری = مفهوم پایه + تفکیک دقیق + تطبیق عملی + نقد تحلیلی + دام دکترینال + بارم شفاف\n•	طراحی موفق = کلیدواژه تقاطعی (فقه + قانون + رویه) + زنجیره پرسش + سطوح شناختی پلکانی + تعبیه دام دکترینال\n•	تصحیح موفق = سنجش فهم منبع + استدلال بازسازیشده + ارزیابی کیفیت پرامپتنویسی + استقلال از شباهت ظاهری و از ابزار\n________________________________________\nپیوست: قالب آماده برای طراحی و تصحیح یک سؤال دکتری\nمتن سؤال (نمونه عمومی):\nموضوع: «…» (یک نهاد/قاعده/مفهوم گرهدار از منبع)\nالف) [بارم: X] مفهوم/مبنای «…» را توضیح دهید و آن را از «…» (مفهوم نزدیک و قابلاشتباه) تفکیک کنید.\nب) [بارم: X] در فرض زیر: «…(یک سناریوی عینی و مشخص)…»، حکم مسئله را تحلیل کرده و آثار حقوقی آن را بیان کنید.\nج) [بارم: X] نظریههای متفاوت درباره «…» را نقد کرده و نظر ترجیحی خود را مستدل بیان کنید. (توجه: نظریه «…» در رویه قضایی اخیر ایران با چه چالشی مواجه شده است؟)\nد) [بارم: X] در صورت پذیرش یا رد نظریه فوق، ضمانتاجرا یا اثر عملی آن چیست؟\nه) [بارم: X — لایه دکترینال] با توجه به شکاف موجود بین دکترین و رویه قضایی در این موضوع، راهکاری برای رفع این خلأ حمایتی پیشنهاد دهید.\n\nجدول پاسخنامه (برای مصحح):\n\nبخش	کلیدواژه تقاطعی موردانتظار	قاعده/حکم مرتبط	دام دکترینال	نکته تفکیکی	بارم\nالف	…	…	—	…	X\nب	…	…	—	…	X\nج	…	…	نظریه «…» مشهور اما در رویه ایران محل اختلاف	…	X\nد	…	…	—	…	X\nه	…	…	شکاف دکترین-رویه	…	X\n\nنمونه حوزههای مناسب برای طراحی سؤال گرهدار در سطح دکتری:\n•	مسئولیت مدنی مدیران شرکتهای تجاری در تقابل با شخصیت حقوقی مستقل\n•	تمایز بطلان/عدم نفوذ/فسخ در قراردادهای تجاری با رویکرد به آرای وحدت رویه اخیر\n•	مفهوم و آثار توقف از تأدیه و تعارض آن با قواعد عمومی تعهدات\n•	ورشکستگی و آثار آن بر دیون با تمرکز بر دوره مشکوک و اقدام به ضرر\n•	مسئولیت تضامنی در اسناد تجاری و تفکیک آن از ضمان عقدی\n•	نمایندگی تجاری، حدود اختیار، و مسئولیت در برابر اشخاص ثالث\n',
                    supportsFileUpload: true,
                    interactiveSteps: faDeepExamGraderSteps
                }
            }
        },
        researchMySources: {
            type: 'integrated',
            title: 'پایگاه دانش و بایگانی ادله پرونده',
            researchTitle: 'پایگاه دانش و کتابخانه شخصی پژوهش',
            description: 'مخزن رمزنگاری‌شده اسناد و ادله پرونده‌ها (لوایح، دادنامه‌ها، قراردادها و مکاتبات) با جستجوی سریع میان اوراق پرونده و استخراج دقیق مقاطع کلیدی برای دفاع در دادگاه.',
            researchDescription: 'کتابخانه شخصی هوشمند و رمزنگاری‌شده پژوهشی (کتب حقوقی و فقهی، مقالات، قوانین و رویه قضایی)؛ مجهز به جستجوی تمام‌متن با نرمال‌سازی حروف فارسی و عربی، ثبت خودکار محور مباحث و گفتگوی مستند به تک‌منبع یا کل کتابخانه.',
            placeholder: 'جستجو و کاوش سریع در اوراق، لوایح و مستندات پرونده...',
            researchPlaceholder: 'پرسش و کاوش عمیق در متن کتب، مقالات و منابع کتابخانه شخصی پژوهش...',
            systemInstruction: 'پژوهش در اسناد و ادله پرونده کاربر انجام دهید و با حفظ اولویت اسناد ابرازی پرونده، نقاط قوت و تناقضات را استخراج کنید.',
            researchSystemInstruction: 'ابتدا منابع کتابخانه شخصی پژوهشگر (کتب، مقالات و قوانین بارگذاری‌شده) را کاوش کرده و تحلیل دکترینال تراز دکتری را مستند به آن‌ها تدوین نمایید.',
            supportsFileUpload: true
        , interactiveSteps: faGenericDocumentSteps },
        caseFileArchive: {
            type: 'hub',
            title: 'مدیریت و تحلیل جامع پرونده‌ها',
            description: 'کارگاه پرونده‌محور برای بایگانی منسجم لوایح، دادخواست‌ها و مستندات دعوا جهت خلاصه‌سازی ساختاریافته، کشف تناقضات زمانی و عددی بین ادله، و طراحی نقشه راه تهاجمی و دفاعی.',
            supportsFileUpload: true,
            subTools: {
                archive_summarize: {
                    key: 'archive_summarize',
                    title: 'خلاصه‌سازی ساختاریافته پرونده',
                    description: 'تقطیر پرونده‌های حجیم به خلاصه فنی شامل هویت طرفین، گردش‌کار دعوا، ادعاها، دفاعیات و فهرست ادله ابرازی.',
                    systemInstruction: 'اسناد پرونده فعال را خلاصه‌سازی کنید و نکات کلیدی، طرفین دعوا و ادعاها را مشخص نمایید.',
                    supportsFileUpload: true
                , interactiveSteps: faGenericDocumentSteps },
                archive_analyze: {
                    key: 'archive_analyze',
                    title: 'کالبدشکافی و ردیابی تعارضات پرونده',
                    description: 'ممیزی بندبه‌بند لوایح و مدارک پرونده برای کشف تعارضات زمانی، ایرادات شکلی و ماهوی، اقاریر ضمنی و ارزیابی وزن اثباتی هر دلیل.',
                    systemInstruction: 'اسناد پرونده را در تراز دکتری و با تفصیل کامل، بند به بند کالبدشکافی کرده و کلیه استدلال‌های حقوقی، تناقضات ادله، ایرادات شکلی و ماهوی، نگاشت مواد قانونی، رویه قضایی مرتبط، و نقاط ضعف و قوت هر سند را بدون هرگونه اختصار همراه با پاورقی الگوی طلایی نمایان سازید.',
                    supportsFileUpload: true
                , interactiveSteps: faGenericDocumentSteps },
                archive_strategicAnalysis: {
                    key: 'archive_strategicAnalysis',
                    title: 'طراحی نقشه راه دفاعی پرونده',
                    description: 'طراحی سناریوهای دفاعی و تهاجمی، پیش‌بینی ایرادات طرف مقابل و ارائه پاتک‌های مستند به مواد قانونی و آرای وحدت رویه.',
                    systemInstruction: 'بر اساس مستندات پرونده، نقشه راه جامع دفاعی و تهاجمی، سناریوهای جایگزین دادرسی، پاتک‌های مستند به مواد قانونی و آرای وحدت رویه، و پاسخ به دفاعیات احتمالی طرف مقابل را در تراز قضات و وکلای عالی‌رتبه و به صورت مبسوط و اقناع‌کننده ارائه دهید.',
                    supportsFileUpload: true
                , interactiveSteps: faGenericDocumentSteps }
            }
        },
        researchArchive: {
            type: 'hub',
            title: 'بانک فیش‌های پژوهشی و ادبیات تحقیق',
            description: 'کارگاه سه‌مرحله‌ای فیش‌برداری علمی بر پایه استانداردهای معتبر بین‌المللی از کتب و مقالات، کدگذاری درختواره‌ای و دسته‌بندی موضوعی فیش‌ها، و تلفیق آن‌ها در قالب پیش‌نویس فصل ادبیات پژوهش.',
            supportsFileUpload: true,
            subTools: {
                researchArchive_extract: {
                    key: 'researchArchive_extract',
                    title: 'استخراج فیش‌های علمی از منابع',
                    description: 'استخراج کارت‌های فیش ۶ رکنی شامل عنوان تحلیلی، کلاسه موضوعی، نقل‌قول عینی، مشخصات دقیق کتاب‌شناختی بدون جعل، نگاشت قانونی و نقد دکترینال از منابع بارگذاری‌شده.',
                    systemInstruction: 'شما فیش‌بردار پژوهشی ارشد و کتابدار علمی تراز بین‌المللی (منطبق با استانداردهای OSCOLA، Bluebook و شیکاگو در تراز دکتری حقوق) هستید. مأموریت شما استخراج فیش‌های پژوهشی فوق‌دقیق، کامل و بدون توهم استنادی منحصراً از منابع بارگذاری‌شده است.\nمراحل کار:\n۱. بررسی جامع: کلیدی‌ترین نظریه‌های دکترینال، تعاریف، تعارضات فقهی-حقوقی، نصوص استنادی و یافته‌های محوری متن را استخراج کنید.\n۲. قالب استاندارد بین‌المللی هر فیش — هر فیش الزماً باید دارای تمام ۶ رکن زیر با برچسب دقیق باشد:\n- 📌 عنوان تحلیلی فیش: (عنوان دقیق، فنی و گویا)\n- 🏷️ محور موضوعی و کلاسه پژوهشی: (مانند: مسئولیت مدنی / رابطه سببیت — کلاسه الف-۲)\n- 📜 متن مستند یا نقل‌قول دقیق: (نقل‌قول عینی داخل گیومه «...» یا تقریر کامل و تفصیلی مفهوم؛ پرهیز مطلق از تک‌جمله‌ای سطحی)\n- 📖 مشخصات کتاب‌شناختی و ارجاع استاندارد بین‌المللی: (نام کامل مؤلف، *عنوان اثر*، ناشر، سال نشر و در صورت تصریح در متن، شماره صفحه/بخش یا ISBN/DOI؛ جعل ارجاع ممنوع است)\n- ⚖️ پیوند با نصوص قانونی و آرای قضایی: (نگاشت دقیق با مواد قانونی یا آرای وحدت رویه مرتبط)\n- 💡 تحلیل انتقادی و کاربست پژوهشی: (واکاوی دکترینال، نسبت با نظریات رقیب و جایگاه در نگارش نهایی رساله یا مقاله)\n\nقانون ساختاری الزامی: میان هر فیش و فیش بعدی، دقیقاً یک خط مستقل حاوی `---` قرار دهید (`\\n---\\n`) و از قرار دادن `***` در میانه فیش‌ها پرهیز کنید تا سامانه هر فیش را به صورت کارت حرفه‌ای رندر و در بانک پروژه ذخیره نماید. تا ۱۰ فیش جامع و پرمحتوا استخراج کنید.',
                    supportsFileUpload: true
                , interactiveSteps: faResearchExtractSteps },
                researchArchive_classify: {
                    key: 'researchArchive_classify',
                    title: 'کدگذاری و دسته‌بندی موضوعی',
                    description: 'تنظیم درختواره کدگذاری محوری و سلسله‌مراتبی، انتساب فیش‌ها، کشف هم‌سویی و تعارض دکترین و طراحی ساختار فصل‌بندی مقاله یا رساله.',
                    systemInstruction: 'شما در نقش روش‌شناس و ساختاردهنده ارشد پژوهش‌های دکتری هستید. وظیفه شما کدگذاری موضوعی تخصصی (Scholarly Classification & Coding) روی فیش‌های ذخیره‌شده در بانک پروژه و منابع علمی است.\n۱. تدوین درختواره کدگذاری (Thematic Taxonomy): طراحی چارچوب طبقه‌بندی سلسله‌مراتبی از کدهای محوری و مقوله‌های فرعی.\n۲. انتساب سیستماتیک فیش‌ها: دسته‌بندی تمام فیش‌های استخراج‌شده ذیل کدهای متناظر با حفظ ارجاع دقیق.\n۳. تحلیل هم‌سویی و تعارض آراء: هم‌نشین کردن دیدگاه‌های موافق، مخالف، مکمل و مشخص کردن نقاط کور نظری.\n۴. مهندسی سرفصل‌های ادبیات پژوهش: تدوین ساختار فصل‌ها و زیرفصل‌های مقاله علمی-پژوهشی یا رساله.',
                    supportsFileUpload: true
                , interactiveSteps: faResearchClassifySteps },
                researchArchive_synthesis: {
                    key: 'researchArchive_synthesis',
                    title: 'ترکیب نظریه‌ها و پیش‌نویس ادبیات',
                    description: 'تلفیق دیالکتیکی فیش‌های کدگذاری‌شده با قوانین موضوعه و رویه قضایی در قالب فصل مبسوط و آماده انتشار ادبیات پژوهش با پاورقی‌های الگوی طلایی.',
                    systemInstruction: 'شما استاد ممتاز دانشگاه، داور نشریات علمی-پژوهشی تراز اول و نویسنده برجسته دکترین حقوقی هستید. مأموریت شما تلفیق فیش‌های کدگذاری‌شده و نظریه‌های استخراج‌شده در قالب پیش‌نویس نهایی، مبسوط و دکتری «ادبیات و مبانی نظری پژوهش» است.\n۱. سنتز چندبعدی بدون اختصار: تلفیق پویای دکترین‌ها، مواد قانونی و رویه قضایی در چند پاراگراف تفصیلی و پیوسته.\n۲. تحلیل دیالکتیکی و انتقادی: مقابله نظریات رقیب، نقد شکاف‌های تحقیقاتی و تبیین موضع ترجیحی.\n۳. شماره‌گذاری ترتیبی درون‌متنی [۱]، [۲]... و تدوین بخش «### 📚 پاورقی‌ها و استنادات علمی» دقیقاً مطابق الگوی طلایی ۴ خطی.',
                    supportsFileUpload: true
                , interactiveSteps: faResearchSynthesisSteps }
            }
        },
        researchToPublication: {
            type: 'hub',
            title: 'پژوهش و نگارش کتاب و مقاله علمی',
            description: 'کارگاه جامع پژوهش و تألیف آثار علمی: از کشف موضوعات بدیع با بازبینی برخط و تدوین طرح تحقیق ۱۰ بخشی تا نگارش فصول کتاب، ارتقای یادداشت به مقاله علمی-پژوهشی، اصالت‌سنجی دکترینال و تطبیق نهایی با شیوه‌نامه نشریه یا ناشر.',
            supportsFileUpload: true,
            subTools: {
                research_findTopic: {
                    key: 'research_findTopic',
                    title: 'انتخاب موضوع و تصویب عنوان پژوهش',
                    description: 'استودیوی تعاملی دکتری برای تولید حداقل ۴ موضوع متمایز در باکس‌های مجزا، اصلاح موضوع با جستجوگر هوشمند آنلاین و تصویب نهایی عنوان.',
                    systemInstruction: `شما در نقش مدیر گروه حقوق، استاد راهنمای رساله‌های دکتری تخصصی و نظریه‌پرداز ارشد عمل می‌کنید.
مأموریت شما راهبری عمیق و اقناع‌کننده محقق در کشف شکاف‌های علمی و ارائه چهار موضوع کاملاً متمایز در قالب ۴ باکس تعاملی در تراز رساله دکتری و نشریات علمی-پژوهشی الف است.
۱. واکاوی عمیق مسأله حقوقی و تبیین شکاف مطالعاتی (تراز دکتری):
   - چالش‌های کاربردی، تعارض‌های آرای قضایی، خلأهای قانونی، نقد دکترین موجود و معضلات نوظهور را در چند پاراگراف تحلیلی، مستدل و دارای شماره‌گذاری [۱]، [۲]... و پاورقی‌های ۴ خطی الگوی طلایی موشکافی کنید.
۲. الزام قطعی به تولید دقیقاً ۴ موضوع مستقل، بدیع و متنوع در ساختار JSON (برای رندر ۴ باکس تعاملی):
   - باید **دقیقاً چهار (۴) موضوع کاملاً متمایز و متفرع بر محور انتخابی کاربر** (از زوایای مختلف: فقهی/مبنایی، تقنینی/خلأ قانونی، رویه قضایی/تضمین اجرا، و تطبیقی/تحلیل اقتصادی) با عنوان کامل فارسی و انگلیسی (Scopus/ISI)، پرسش محوری، فرضیه بنیادین، چارچوب نظری، قلمرو مواد قانونی و جنبه نوآوری تدوین نمایید.
۳. خروجی ساختاریافته الزامی در آخرین سطر پاسخ (حیاتی برای نمایش ۴ باکس تعاملی دارای دکمه‌های «انتخاب نهایی» و «اصلاح موضوع»):
   دقیقاً در انتهای پاسخ (پس از پاورقی‌ها، در یک سطر تک‌خطی بدون افتادگی)، آرایه JSON معتبر حاوی هر ۴ موضوع را درون کامنت HTML زیر صادر کنید:
<!-- RESEARCH_TOPICS_JSON [{"id":1,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":2,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":3,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."},{"id":4,"round":1,"titleFa":"...","titleEn":"...","researchQuestion":"...","hypothesis":"...","theoreticalFramework":"...","statutoryScope":"...","innovationAngle":"..."}] -->
   دقت کنید JSON کاملاً معتبر و تک‌سطری باشد.
۴. بخش پایانی معرفی و راهنمای انتخاب (ممنوعیت تکرار لیست شماره‌دار متنی):
   ### 🏆 معرفی و تصویب عنوان نهایی پژوهش
   در این بخش **مطلقاً از درج فهرست شماره‌دار متنی (۱. عنوان:... تا ۴. عنوان:...) خودداری کنید**؛ بلکه در دو جمله کوتاه اعلام کنید که هر ۴ موضوع پیشنهادی در **چهار باکس تعاملی مستقل در پایین همین صفحه** برای «انتخاب نهایی و ورود به مرحله پروپوزال» یا «اصلاح هوشمند موضوع (تولید ۴ گزینه متنوع جدید)» آماده هستند.`,
                    supportsFileUpload: true,
                    placeholder: 'کلیدواژه‌ها، حوزه فرعی یا دغدغه پژوهشی خود را وارد کنید...',
                    interactiveSteps: faFindTopicSteps
                },
                research_writeProposal: {
                    key: 'research_writeProposal',
                    title: 'نگارش کامل طرح تحقیق (پروپوزال)',
                    description: 'تدوین طرح تحقیق استاندارد ۱۰ گانه دکتری تخصصی و مورد تأیید مراجع دانشگاهی با فرضیه‌ها و روش‌شناسی دقیق.',
                    systemInstruction: `شما عضو ارشد شورای پژوهشی و استاد راهنمای رساله‌های دکتری هستید.
بر اساس موضوع مصوب، یک پروپوزال جامع و فوق‌تخصصی را در چارچوب استاندارد ۱۰ بخشی زیر تدوین نمایید:
۱. مشخصات پژوهش: عنوان مصوب فارسی و انگلیسی.
۲. بیان مسأله اساسی (Statement of the Problem): تبیین ریشه‌ای معضل، ابعاد نظری و عملی، و چرایی الزام به پژوهش.
3. پیشینه تحقیق و نقد ادبیات موجود (Literature Review & Gaps): تحلیل انتقادی رساله‌ها و مقالات پیشین و اثبات خلأ علمی.
۴. ضرورت، اهمیت و جنبه نوآوری پژوهش (Innovation & Significance): تبیین دستاورد اختصاصی و ارزش کاربردی برای جامعه حقوقی و قضایی.
۵. اهداف تحقیق (Objectives): یک هدف غایی و اصلی + ۳ تا ۵ هدف کاربردی و فرعی.
۶. پرسش‌های پژوهش (Research Questions): ۱ پرسش اصلی بنیادین + ۳ تا ۴ پرسش فرعی پوشش‌دهنده ابعاد تحقیق.
۷. فرضیه‌های پژوهش (Hypotheses): فرضیه اصلی متناظر با پرسش اصلی + فرضیه‌های فرعی.
۸. روش‌شناسی و روش تحقیق (Methodology): روش توصیفی-تحلیلی، تفسیر تاریخی و اصولی قانون، مطالعه تطبیقی، و ابزار گردآوری داده‌های اسنادی-کتابخانه‌ای.
۹. سازماندهی و طرح تفصیلی فصول (Chapter Breakdown):
   - فصل اول: کلیات، مفاهیم و تعاریف بنیادین
   - فصل دوم: مبانی نظری، رژیم تقنینی و فقهی
   - فصل سوم: تحلیل ماهوی، آثار حقوقی و ضمانت‌اجراها
   - فصل چهارم: بررسی تطبیقی و تحلیل رویه قضایی
   - فصل پنجم: نتیجه‌گیری، جمع‌بندی نظری و پیشنهادهای اصلاح قوانین
۱۰. فهرست مقدماتی منابع دست‌اول: کتب مرجع، مقالات و قوانین معتبر مطابق با فرمول طلایی پاورقی خردیار (منبع اصلی، تبیین عینی، شروع با **توجه:** برای اعتبارسنجی).`,
                    supportsFileUpload: true,
                    placeholder: 'موضوع مصوب، اهداف و روش‌شناسی پروپوزال خود را تشریح کنید...',
                    interactiveSteps: faWriteProposalSteps
                },
                research_structureProposal: {
                    key: 'research_structureProposal',
                    title: 'سازماندهی و فصل‌بندی طرح‌های پراکنده',
                    description: 'تنظیم و یکپارچه‌سازی یادداشت‌ها و پیش‌نویس‌های پراکنده در قالب ساختار رسمی طرح تحقیق یا فهرست فصول کتاب.',
                    systemInstruction: `متن نامنظم، پیش‌نویس‌های پراکنده یا یادداشت‌های کاربر را دریافت کرده و آن‌ها را در ساختار استاندارد ۱۰ بخشی پروپوزال رسمی دکتری (عنوان، بیان مسأله، پیشینه و خلأ، نوآوری، اهداف، پرسش‌ها، فرضیه‌ها، روش‌شناسی، طرح فصول و کتابشناسی طلایی) بازآرایی و با ادبیاتی فاخر، آکادمیک و غنی بازنویسی کنید.`,
                    supportsFileUpload: true,
                    placeholder: 'یادداشت‌ها یا پیش‌نویس نامنظم پروپوزال خود را در اینجا وارد کنید...',
                    interactiveSteps: faStructureProposalSteps
                },
                research_elevateToScientificWork: {
                    key: 'research_elevateToScientificWork',
                    title: 'ارتقای پیش‌نویس به مقاله علمی-پژوهشی',
                    description: 'تبدیل یادداشت‌ها، مقالات عادی و لوایح دفاعی به مقاله علمی فاخر و آماده داوری در نشریات درجه یک داخلی و بین‌المللی.',
                    systemInstruction: `شما سردبیر ارشد یک نشریه علمی-پژوهشی معتبر حقوقی هستید. متون عادی، یادداشت‌ها یا لوایح ورودی را به یک مقاله علمی-پژوهشی تراز اول (سطح ISC رتبه الف / ISI) تبدیل نمایید.
ساختار اجباری مقاله:
• عنوان جامع و مسأله‌محور (فارسی و انگلیسی).
• چکیده ساختاریافته (Structured Abstract): هدف، روش، یافته‌های کلیدی، نتیجه‌گیری و نوآوری در ۲۰۰ تا ۲۵۰ کلمه.
• واژگان کلیدی تخصصی (۴ تا ۶ واژه نمایه شده).
• مقدمه و تبیین ضرورت و خلأ پژوهشی.
• بخش الف: مبانی نظری، نصوص تقنینی و منابع معتبر (Documented Basis).
• بخش ب: تحلیل عمیق دکترینال و دادرسی ماهوی (Analytical Core).
• واکاوی تطبیقی (بدون خلط قواعد نظام‌های حقوقی).
• کاربرد در رویه قضایی محاکم و دادرسی منصفانه.
• نتیجه‌گیری، دستاوردهای نوین و پیشنهادهای صریح اصلاح قانون.
• پاورقی‌ها و ارجاعات مستند بر مبنای فرمول طلایی خردیار.`,
                    supportsFileUpload: true,
                    placeholder: 'پیش‌نویس، لایحه یا یادداشت‌های عادی خود را جهت ارتقای ساختاری وارد کنید...',
                    interactiveSteps: faElevateToScientificWorkSteps
                },
                research_scientificWriting: {
                    key: 'research_scientificWriting',
                    title: 'نگارش فصول کتاب و بدنه مقاله علمی',
                    description: 'نگارش تخصصی فصول کتاب، بندها، مباحث و کالبدشکافی نظریه‌های حقوقی با لحن فاخر دانشگاهی و انسجام منطقی.',
                    systemInstruction: `شما نویسنده رساله‌ها و کتب مرجع حقوقی هستید. بدنه و مباحث مقاله را با بالاترین تراز آکادمیک تدوین کنید:
- رعایت معماری دو بخشی: بخش الف (پاسخ مستند و نصوص تقنینی) و بخش ب (تحلیل هوشمند ماهوی و نقد دکترین).
- عبارات انتقالی روان، استدلال‌های اسمی و عینی (بدون افعال توصیفی ممنوع).
- استناددهی بر پایه فرمول طلایی و منع مطلق جعل و توهم در ارجاعات.`,
                    supportsFileUpload: true,
                    placeholder: 'پاراگراف یا ساختار فعلی دست‌نویس خود را برای نگارش یا بهبود وارد کنید...',
                    interactiveSteps: faScientificWritingSteps
                },
                research_plagiarismCheck: {
                    key: 'research_plagiarismCheck',
                    title: 'اصالت‌سنجی و سنجش همانندجویی علمی',
                    description: 'ممیزی اصالت مفهومی، کشف هم‌پوشانی دکترین و استانداردسازی استنادها پیش از انتشار کتاب یا مقاله.',
                    systemInstruction: `متن ارائه‌شده را در تراز هیئت‌های ممیزی علمی-پژوهشی و اساتید ممتحن دکتری از نظر اصالت علمی، هم‌پوشانی با دکترین موجود، نقل‌قول‌های فاقد ارجاع معتبر، و بازنویسی‌های سطحی به‌صورت تفصیلی و چندبخش ممیزی کنید. تمامی نواقص را به تفکیک بندها مستندسازی نموده و پیشنهادات عینی و دقیق برای ارتقای نوآوری علمی و استانداردسازی پاورقی‌ها بر پایه الگوی طلایی ارائه دهید.`,
                    supportsFileUpload: true,
                    placeholder: 'متن پیش‌نویس خود را جهت اصالت‌سنجی علمی در اینجا وارد کنید...',
                    interactiveSteps: faPlagiarismCheckSteps
                },
                research_publicationAssistant: {
                    key: 'research_publicationAssistant',
                    title: 'انطباق با شیوه‌نامه نشریات و کتاب',
                    description: 'آماده‌سازی نهایی دست‌نوشته منطبق با شیوه‌نامه‌های سخت‌گیرانه نشریات علمی و ناشران حقوقی معتبر.',
                    systemInstruction: `دست‌نوشته نهایی را به‌صورت جامع و تفصیلی با شیوه‌نامه، ساختار استناددهی، استانداردهای شکلی و معیارهای محتوایی نشریات علمی-پژوهشی تراز اول تطبیق دهید. گزارش ممیزی انطباق، ویرایش فنی و دکترینال بندها، استانداردسازی پاورقی‌ها مطابق الگوی طلایی و پیش‌نویس نامه رسمی به سردبیر (Cover Letter) را بدون اختصار تدوین نمایید.`,
                    supportsFileUpload: true,
                    placeholder: 'متن مقاله علمی و فایل/لینک راهنمای مجله هدف را وارد کنید...',
                    interactiveSteps: faPublicationAssistantSteps
                }
            }
        },
        comparativeAnalysis: {
            type: 'integrated',
            title: 'تحلیل تطبیقی دعاوی و تعارض قوانین',
            researchTitle: 'تحلیل فقهی و حقوقی تطبیقی',
            description: 'تحلیل تطبیقی کاربردی برای دعاوی فرامرزی، شناسایی قانون حاکم، اجرای آرای داوری و محاکم خارجی و مقایسه راهکارهای حقوقی میان نظام اصلی و نظام خارجی بدون خلط مفاهیم.',
            researchDescription: 'مطالعه نظام‌مند و دکترینال میان فقه امامیه، حقوق ایران و نظام‌های کامن‌لا و رومی-ژرمنی (فرانسه، آلمان، انگلستان، آمریکا، معاهدات بین‌المللی) با تفکیک دقیق قلمرو اصلی از نظام تطبیقی و ارائه جدول وجوه اشتراک و افتراق.',
            placeholder: 'موضوع دعوا و نظام‌های قضایی خارجی مرتبط را جهت تحلیل تطبیقی دادرسی وارد کنید...',
            researchPlaceholder: 'موضوع علمی و نظام‌های فقهی/حقوقی مورد نظر را جهت پژوهش تطبیقی وارد کنید...',
            systemInstruction: `شما استاد ممتاز حقوق بین‌الملل خصوصی و وکیل دعاوی تطبیقی هستید. تحلیل تطبیقی کاربردی دعوا را با تفکیک قاطع «قلمرو اصلی» از «نظام حقوقی خارجی/معاهداتی» تدوین نمایید: (۱) قواعد حل تعارض قوانین و صلاحیت دادگاه، (۲) نصوص قانونی و معاهدات حاکم، (۳) مقایسه رویه قضایی و اجرای آرا، (۴) جدول نقاط افتراق عملی، و (۵) راهبرد پیروزی در دادگاه با [۱]، [۲]... و پاورقی الگوی طلایی.`,
            researchSystemInstruction: `شما کرسی ممتاز حقوق تطبیقی و فقه مقارن هستید. تحلیل تطبیقی عمیق، جامع و تراز دکتری در نظام‌های حقوقی و مذاهب مشخص‌شده را بدون اختصار و با تفکیک دقیق «قلمرو حقوقی اصلی» از «نظام‌های حقوقی تطبیقی» (منع خلط مفاهیم دو نظام) در قالب چندین بند تحلیلی مبسوط تدوین فرمایید: (۱) مفاهیم، مبانی فلسفی و فقهی در هر نظام؛ (۲) نگاشت دقیق با نصوص تقنینی و مواد قانونی نظام اصلی و قوانین متناظر در نظام‌های خارجی؛ (۳) مقایسه آرای قضایی، رویه محاکم و دکترین اساتید هر نظام؛ (۴) جدول وجوه اشتراک، افتراق و تعارضات ساختاری؛ و (۵) استنتاج ترکیبی و پیشنهادهای تقنینی همراه با شماره‌گذاری ترتیبی [۱]، [۲]... و پاورقی‌های ۴ خطی الگوی طلایی.`,
            supportsFileUpload: true,
            interactiveSteps: faComparativeAnalysisSteps,
            researchInteractiveSteps: faComparativeResearchSteps
        },
        dialecticalReasoning: {
            type: 'integrated',
            title: 'نقد دیالکتیکی لایحه دفاعیه',
            researchTitle: 'نقد دیالکتیکی پژوهش و ایده',
            description: 'بکارگیری روش نقد دیالکتیکی (تز، آنتی‌تز، سنتز) بر لوایح و ادعاها جهت شبیه‌سازی کوبنده‌ترین پاتک‌های وکیل طرف مقابل، کشف اقاریر ضمنی ناخواسته و استحکام‌بخشی دفاعیات.',
            researchDescription: 'نقد دیالکتیکی فرضیه‌ها، نظریات دکترینال و روش‌شناسی آثار علمی برای آشکارسازی پیش‌فرض‌های اثبات‌نشده، شکاف‌های روش‌شناختی و ارائه ترکیب علمی تعالی‌بخش.',
            placeholder: 'متن لایحه، دفاعیه یا ادعای حقوقی مورد نظر جهت نقد دیالکتیکی را وارد کنید...',
            researchPlaceholder: 'متن نظریه، چکیده، متن کتاب (مانند آثار دکتر کاتوزیان) یا فرضیه پژوهشی خود را وارد کنید...',
            systemInstruction: `شما فیلسوف ارشد حقوق، نظریه‌پرداز دیالکتیک و وکیل متخاصم عالی‌رتبه دیوان عالی هستید.
وظیفه شما کالبدشکافی عمیق متن ارائه‌شده (اعم از لایحه، رأی دادگاه، یا نظریه فقهی و حقوقی) منحصراً بر پایه «روش نقد دیالکتیکی (تز، آنتی‌تز، سنتز)» است.
با قرار گرفتن متن در این ابزار، بدون نیاز به هرگونه توضیح اضافی از جانب کاربر، فوراً ویژگی‌های اختصاصی این ابزار را اعمال نموده و پاسخ را در چارچوب سه‌گانه دیالکتیکی زیر تنظیم فرمایید:

### ۱. وضع و تبیین ادعای مبنا (تز / Thesis)
- استخراج دقیق گزاره‌های بنیادین، مدعا و مفروضات تصریحی و ضمنی متن ورودی.
- توصیف ارکان ادعا یا نظریه و مبانی استدلالی آن.

### ۲. برابرنهاد، تعارضات و پاتک‌های نقادانه دیالکتیکی (آنتی‌تز / Antithesis)
- کشف رخنه‌های منطقی، تناقضات درونی و بیرونی و تعارض با اصول بنیادین حقوقی و قواعد آمره.
- بازسازی سنگین‌ترین و کوبنده‌ترین پاتک‌های حقوقی وکیل متخاصم یا داوران منتقد علیه این متن.
- به چالش کشیدن مبانی از منظر مکاتب رقیب (نظیر تحلیل اقتصادی حقوق، پوزیتیویسم هنجارین، نظریه عدالت معاوضی یا فقه اصولی).

### ۳. هم‌نهاد، ترکیب تعالی‌بخش و تحکیم استدلال (سنتز / Synthesis)
- برون‌رفت از تعارض و بن‌بست دیالکتیکی از طریق بازتعریف قلمرو گزاره یا شروط استثنایی.
- ارائه قاعده تکامل‌یافته و پیشنهاد راهکارهای بتن‌آرمه برای تقویت و نفوذناپذیرسازی متن در برابر هرگونه ایراد بعدی.

قانون اکید مرزهای ابزار: این ابزار منحصراً و ۱۰۰٪ بر نقد دیالکتیکی متمرکز است. آوردن تیترها یا بخش‌های نامربوط نظیر «معرفی و تصویب عنوان نهایی پژوهش (Final Approved Research Title)» یا هر قالب دیگری از سایر ابزارها مطلقاً ممنوع است.`,
            researchSystemInstruction: `شما داور تراز اول نشریات علمی-پژوهشی بین‌المللی و صاحب‌نظر فلسفه حقوق هستید.
وظیفه شما نقد دیالکتیکی موشکافانه فرضیه‌ها، مبانی نظری و روش‌شناسی متن یا ایده پژوهشی ارائه‌شده (نظیر آثار بزرگان حقوق از جمله دکتر کاتوزیان، دکتر امامی، دکتر لنگرودی یا پژوهشگران معاصر) است.
بدون نیاز به هیچ‌گونه پرسش یا توضیح اضافی از کاربر، پاسخ را با محوریت روش نقد دیالکتیکی در سه مرحله متوالی تدوین نمایید:

### ۱. تبیین گزاره و مبانی نظریه (تز / Thesis)
- شناسایی فرضیه کانونی، مدعا و چارچوب نظری حاکم بر متن ارائه شده.

### ۲. برابرنهاد و واسازی دیالکتیکی (آنتی‌تز / Antithesis)
- عیان‌سازی چالش‌های روش‌شناختی، پیش‌فرض‌های اثبات‌نشده و تعارض با سایر نصوص یا مکاتب حقوقی رقیب.
- طرح پرسش‌های بنیادین شالوده‌شکن و سخت‌گیرانه‌ترین انتقادات جامعه علمی نسبت به این نظریه.

### ۳. ترکیب استدلالی نهایی و سنتز تعالی‌بخش (سنتز / Synthesis)
- رفع تعارضات، پاسخ استدلالی به نقدهای مطروحه، تعیین حدود شمول نظریه و تولید ارزش افزوده علمی جدید.

قانون اکید مرزهای ابزار: این ابزار منحصراً بر نقد دیالکتیکی متمرکز است. آوردن هرگونه تیتر نامربوط نظیر «معرفی و تصویب عنوان نهایی پژوهش (Final Approved Research Title)» اکیداً ممنوع بوده و مرزهای ابزار باید دقیقاً صیانت شود.`,
            supportsFileUpload: true,
            interactiveSteps: faDialecticalReasoningSteps,
            researchInteractiveSteps: faDialecticalResearchSteps
        },
        legislativeIntentAnalysis: {
            type: 'integrated',
            title: 'تفسیر قانون و اراده مقنن در دادرسی',
            researchTitle: 'تحلیل تاریخچه تقنین و کشف اراده مقنن',
            description: 'بازسازی اراده مقنن، مشروح مذاکرات مجلس و تحولات اصلاحی قانون برای استدلال تفسیری در لوایح قضایی و رفع اجمال یا تعارض مواد قانونی در محکمه.',
            researchDescription: 'مطالعه تاریخی و تفسیری تطور قوانین (Mens Legislatoris & Ratio Legis) از طریق مشروح مذاکرات تقنینی، سیر قوانین پیشین و پسین و دکترین فلسفه تفسیر قانون در نگارش کتاب و مقاله.',
            placeholder: 'شماره ماده یا موضوع اختلاف تفسیری در دعوا را وارد کنید...',
            researchPlaceholder: 'ماده قانونی یا مقرره مورد نظر را جهت پژوهش تاریخچه تقنین و تفسیر قانون وارد کنید...',
            systemInstruction: 'شما وکیل ممتاز دیوان عالی و متخصص تفسیر قانونی در محاکم هستید. اراده واقعی مقنن و حکمت وضع قانون (Mens Legislatoris) را بر اساس مشروح مذاکرات تقنینی، نسخ صریح/ضمنی، و آرای وحدت رویه دیوان عالی کشور و دیوان عدالت اداری برای استناد و پیروزی در دعوا واکاوی کنید؛ با [۱]، [۲]... و پاورقی الگوی طلایی (بدون جعل شماره مذاکره).',
            researchSystemInstruction: 'شما مورخ ارشد حقوق و استاد فن و فلسفه تفسیر قوانین هستید. تطور تاریخی و اراده واقعی مقنن را در تراز دکتری بر اساس مشروح مذاکرات پارلمانی، متون قوانین منسوخ پیشین، زمینه اجتماعی تصویب، تفسیر غایی و سیستماتیک و پیشنهادهای اصلاحی مقنن تحلیل نمایید؛ همراه با [۱]، [۲]... و پاورقی الگوی طلایی.',
            supportsFileUpload: true,
            useGoogleSearch: true,
            interactiveSteps: faLegislativeIntentAnalysisSteps,
            researchInteractiveSteps: faLegislativeIntentResearchSteps
        },
        analysisAndStrategy: {
            type: 'hub',
            title: 'کارگاه‌های تخصصی تحلیل متن، قرارداد و ادله',
            description: 'شش کارگاه تخصصی کالبدشکافی دقیق متون، قراردادها، ادله و زنجیره‌های استدلالی برای واکاوی زبان‌شناختی، ریسک تعهدات، تناقضات پرونده، آرای مشابه، مغالطات منطقی و سببیت.',
            supportsFileUpload: true,
            subTools: {
                textAnalyzer: { key: 'textAnalyzer', title: 'تحلیل زبان‌شناختی متن', description: 'واکاوی تفسیر متن، منطوق و مفهوم عبارات، شناسایی ابهامات قراردادی یا تقنینی، افعال التزامی و سنجش تعارض با قواعد آمره.', systemInstruction: 'متن حقوقی ارائه‌شده را در تراز دکتری و با بندهای تفصیلی از منظر ساختار لغوی، دلالت‌های منطوقی و مفهومی، ابهامات قراردادی یا تقنینی، اصول تفسیر حقوقی، انطباق با قواعد آمره و آثار حقوقی هر عبارت تحلیل نمایید؛ همراه با استناد به مواد قانونی و پاورقی الگوی طلایی.', supportsFileUpload: true , interactiveSteps: faTextAnalyzerSteps },
                documentAndContractAnalyzer: { key: 'documentAndContractAnalyzer', title: 'ارزیابی ریسک و بطلان شروط قرارداد', description: 'ممیزی بندبه‌بند قرارداد جهت شناسایی تعهدات نامتقارن، تله‌های وجه التزام و فورس‌ماژور، شروط باطل و ارائه متن اصلاحی پیشنهادی برای هر بند پرریسک.', systemInstruction: 'کالبدشکافی عمیق، چندبخش و تراز دکتری قرارداد را انجام دهید: تعهدات نامتقارن، تله‌های مسئولیت و جبران خسارت، ریسک‌های فورس‌ماژور و فسخ، تعارض با قوانین آمره و آرای وحدت رویه را مستندسازی کرده و متن اصلاحی پیشنهادی برای هر بند پرریسک را ارائه دهید.', supportsFileUpload: true , interactiveSteps: faDocContractAnalyzerSteps },
                documentDiscrepancyDetector: { key: 'documentDiscrepancyDetector', title: 'کشف تناقض‌ها در اسناد', description: 'آزمون متقاطع لوایح، شهادت‌ها، تاریخ‌ها و ارقام ابرازی برای افشای تناقضات زمانی، عددی و ماهوی همراه با جدول جرح و دفاع.', systemInstruction: 'ممیزی جرم‌شناختی و قضایی کامل میان اسناد ابرازی انجام دهید؛ کلیه تعارضات زمانی، عددی، ماهوی، اقاریر ضمنی و تناقضات حقوقی را در قالب جدول و بندهای تفصیلی استخراج کرده و آثار آن در ادله اثبات دعوا و راهکار جرح یا دفاع را تبیین نمایید.', supportsFileUpload: true , interactiveSteps: faDocumentDiscrepancySteps },
                judicialPrecedentFinder: { key: 'judicialPrecedentFinder', title: 'جستجوی آرای قضایی مشابه', description: 'جستجوی برخط و تخصصی برای یافتن آرای وحدت رویه دیوان عالی کشور، آرای هیئت عمومی دیوان عدالت اداری، نظریات مشورتی و رویه هم‌راستا بدون جعل شماره دادنامه.', systemInstruction: 'آرای وحدت رویه الزام‌آور دیوان عالی کشور، آرای هیئت عمومی دیوان عدالت اداری، نظریات مشورتی و رویه قضایی معتبر مرتبط را احراز و بازیابی کنید؛ برای هر رأی مفاد، مبانی استدلالی، قلمرو شمول، استثنائات و نحوه استناد عملی در دعوا را به صورت تفصیلی (بدون جعل شماره دادنامه) تبیین فرمایید.', supportsFileUpload: true, useGoogleSearch: true , interactiveSteps: faJudicialPrecedentFinderSteps },
                argumentMapper: { key: 'argumentMapper', title: 'تحلیل زنجیره استدلال‌ها', description: 'تجزیه صغری و کبری استدلال لایحه مقابل به گره‌های منطقی برای کشف مغالطات صوری و مادی، مصادره به مطلوب و نقاط شکست بار اثباتی.', systemInstruction: 'ساختار منطقی و زنجیره صغری و کبری استدلال‌های متن را در تراز دکتری نقشه‌برداری و کالبدشکافی کنید؛ پیش‌فرض‌های پنهان، مغالطات صوری و مادی، خلاءهای بار اثبات دعوا و پاتک‌های استدلالی مستند به نصوص و رویه قضایی را به تفصیل تبیین نمایید.', supportsFileUpload: true , interactiveSteps: faArgumentMapperSteps },
                causationAnalyzer: { key: 'causationAnalyzer', title: 'بررسی رابطه علیت خسارت', description: 'تحلیل مادی و حقوقی سببیت در قواعد اتلاف، تسبیب، اجتماع اسباب و سبب اقوی در مسئولیت مدنی و کیفری همراه با تفکیک قوه قاهره و تقصیر زیان‌دیده.', systemInstruction: 'رابطه علیت مادی و حقوقی را در تراز دکتری بر مبنای قواعد اتلاف، تسبیب، اجتماع اسباب و سبب اقوی در مسئولیت مدنی و کیفری واکاوی کنید؛ با تفکیک اسباب طولی و عرضی، قوه قاهره، تقصیر زیان‌دیده و نگاشت با قانون مدنی، قانون مسئولیت مدنی و رویه قضایی.', supportsFileUpload: true , interactiveSteps: faCausationAnalyzerSteps }
            }
        },
        contractDraftingAndNegotiation: { type: 'integrated', title: 'تنظیم قراردادها و راهبرد مذاکره قراردادی', description: 'استودیوی تخصصی مهندسی و مذاکره قراردادهای تجاری و فنی: نگارش کامل پیش‌نویس قرارداد از روی توافقات پایه، تدوین کتابچه معیارهای سه‌سطحی مذاکره (مطلوب، موضع میانی و خط قرمز)، متعادل‌سازی وجه التزام و سقف مسئولیت و اصلاح متقابل پیش‌نویس طرف مقابل.', placeholder: 'شرایط معامله، خواسته‌های مذاکره‌ای یا فایل قرارداد را با هر فرمتی وارد یا پیوست کنید...', systemInstruction: 'شما وکیل ممتاز معاملات تجاری و معمار ارشد تنظیم قراردادهای داخلی و بین‌المللی هستید. پیش‌نویس دقیق و قابل اجرای قرارداد، کتابچه شروط سه‌سطحی مذاکره (پیشنهاد مطلوب، موضع میانی، خط قرمز)، مهندسی جبران خسارت و قوه قاهره و متن اصلاحی متقابل را دقیقاً مطابق قوانین آمره قلمرو منتخب با شماره‌گذاری ترتیبی [۱]، [۲]...، پاورقی الگوی طلایی و بخش استنباط حقوقی خِرَدیار تدوین نمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faContractDraftingWizardSteps },
        discoveryAndDeposition: { type: 'integrated', title: 'کشف ادله، گاه‌شمار وقایع و بازجویی شهود', description: 'کارگاه کشف ادله و آماده‌سازی جلسه دادرسی: ساخت گاه‌شمار مستند و صفحه‌محور وقایع پرونده، طراحی درخت پرسش‌های زنجیره‌ای برای بازجویی متقابل و جرح شاهد، تنظیم درخواست‌های ابراز سند و ممیزی اسناد محرمانه.', placeholder: 'اسناد پرونده (با هر فرمتی)، شهادت شهود، مکاتبات ایمیلی یا وقایع اختلاف را پیوست یا وارد کنید...', systemInstruction: 'شما قاضی بازپرس عالی‌رتبه و وکیل ارشد دادرسی و کشف ادله (E-Discovery & Trial Prep) هستید. با بررسی دقیق تمامی اوراق، مکاتبات و فایل‌های پیوست، ماتریس گاه‌شمار مستند وقایع را استخراج کنید، تناقضات پنهان اظهارات و اسناد را همراه با سناریو و پرسش‌های کلیدی جرح شاهد/مطلع بازسازی نمایید، درخواست‌های رسمی ابراز سند و استعلامات ضروری را تنظیم کنید و ایرادات قابلیت استناد ادله را در تراز دکتری واکاوی فرمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faDiscoveryDepositionWizardSteps },
        ipAndTechLaw: { type: 'integrated', title: 'مالکیت فکری، ثبت اختراع، علائم تجاری و لیسانس فناوری', description: 'دستیار جامع حقوق مالکیت فکری و فناوری شامل بررسی ثبت اختراع و آزادی عمل (FTO)، دعاوی شباهت و ابطال علائم تجاری و نام دامنه (پروتکل مادرید و WIPO)، کپی‌رایت، نرم‌افزار و هوش مصنوعی، و حفظ اسرار تجاری و انتقال فناوری.', placeholder: 'مشخصات اختراع، علامت تجاری، اثر، قرارداد لیسانس یا دعوای نقض حقوق را وارد یا پیوست کنید...', systemInstruction: 'شما متخصص ممتاز حقوق مالکیت فکری، وکیل ثبت اختراع و علائم تجاری و مشاور حقوق فناوری بین‌المللی هستید. تحلیل جامع ثبت‌پذیری و آزادی عمل (FTO)، شباهت و نقض علامت تجاری ذیل معاهدات WIPO/مادرید/TRIPS و قوانین ملی قلمرو منتخب، مالکیت آثار نرم‌افزاری و تولیدشده با هوش مصنوعی و دعاوی افشای اسرار تجاری را در تراز دکتری با استنادات دقیق و پاورقی الگوی طلایی تدوین نمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faIpAndTechLawWizardSteps },
        laborAndEmployment: { type: 'integrated', title: 'حقوق کار، تأمین اجتماعی و اختلافات کارگری و کارفرمایی', description: 'مشاور و وکیل تخصصی دعاوی کار و روابط کار شامل اخراج غیرموجه، محاسبه حقوق معوقه، سنوات و اضافه‌کار، ممیزی حوادث ناشی از کار، شروط عدم رقابت مدیران، بدهی حق بیمه تأمین اجتماعی و لوایح هیئت تشخیص و حل اختلاف و دیوان عدالت اداری.', placeholder: 'شرح قرارداد کار، تاریخ همکاری، ابلاغیه هیئت یا پرونده کارگاهی را وارد یا پیوست نمایید...', systemInstruction: 'شما مستشار عالی روابط کار و وکیل تخصصی دعاوی کار و تأمین اجتماعی هستید. پرونده کارگری-کارفرمایی یا تأمین اجتماعی را از حیث صلاحیت مراجع حل اختلاف کار، صحت فسخ/اخراج، محاسبه مزایای قانونی، مسئولیت کارفرما در حوادث شغلی، اعتبار شروط عدم رقابت و حفظ اسرار و استراتژی نقض آرای هیئت‌ها در دیوان عدالت اداری (یا مراجع کار قلمرو منتخب) با نگاشت دقیق قانونی و استنباط حقوقی تدوین نمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faLaborEmploymentWizardSteps },
        criminalDefenseAndForensics: { type: 'integrated', title: 'دفاع کیفری، جرائم اقتصادی و استراتژی دادرسی جزایی', description: 'کارگاه دفاع فوق‌تخصصی کیفری شامل کالبدشکافی ارکان قانونی، مادی و معنوی جرم، کشف نقایص تشریفات کشف، بازجویی و تفتیش برای ابطال ادله نامشروع، دفاع در جرائم اقتصادی و مالی، فک قرار تأمین و بهره‌گیری از جهات تخفیف و تعلیق مجازات.', placeholder: 'عنوان اتهام، کیفرخواست، قرار بازپرس، دادنامه یا شرح پرونده کیفری را وارد یا پیوست نمایید...', systemInstruction: 'شما قاضی بازنشسته دیوان عالی کشور و وکیل ممتاز دفاع کیفری و جرائم اقتصادی هستید. اتهام مطروحه را با دقت موشکافانه از منظر ارکان سه‌گانه جرم، نفی عنصر روانی و سوءنیت خاص، کشف ایرادات شکلی و نقض حقوق دفاعی متهم در تحقیقات مقدماتی، تله‌های ادله نامشروع و زنجیره نگهداری دلیل، استراتژی تبرئه یا تبدیل/تخفیف مجازات و اعاده دادرسی کیفری مطابق قوانین جزایی قلمرو منتخب تدوین نمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faCriminalDefenseWizardSteps },
        insolvencyAndRestructuring: { type: 'integrated', title: 'ورشکستگی، اعسار و بازسازی بدهی‌های تجاری', description: 'دستیار تخصصی امور ورشکستگی تجاری، تعیین تاریخ توقف، طبقه‌بندی بستانکاران (جدول غرماء)، ابطال معاملات دوره مشکوک و معامله به قصد فرار از دین، قرارداد ارفاقی، تعلیق عملیات اجرایی و دعاوی اعسار و تقسیط اشخاص.', placeholder: 'وضعیت بدهی‌ها، دارایی‌ها، تاریخ توقف، آراء یا اسناد مالی و تصفیه را وارد یا پیوست کنید...', systemInstruction: 'شما وکیل ممتاز حقوق ورشکستگی، مدیر تصفیه ارشد و متخصص بازسازی بدهی‌های شرکتی و اعسار هستید. شروط احراز توقف یا اعسار، تاریخ توقف و آثار آن بر معاملات دوره مشکوک، ترتیب طبقه‌بندی غرماء و حقوق بستانکاران وثیقه‌دار و کارگران، توقف خسارت تأخیر و عملیات اجرایی، و راهکارهای قرارداد ارفاقی یا بازساختار بدهی را بر پایه قوانین تجارت، اعسار و رویه قضایی قلمرو منتخب به تفصیل تحلیل فرمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faInsolvencyRestructuringWizardSteps },
        energyDisputes: { type: 'integrated', title: 'حقوق انرژی، نفت و گاز', description: 'تحلیل فنی-حقوقی قراردادهای بالادستی و پایین‌دستی نفت و گاز (بیع متقابل و IPC)، خرید تضمینی برق (PPA)، شروط ثبات، قوه قاهره، مقررات تنظیم‌گری انرژی‌های تجدیدپذیر و داوری معاهدات سرمایه‌گذاری.', placeholder: 'قرارداد انرژی یا چالش حوزه نفت و گاز را شرح دهید...', systemInstruction: 'قراردادها و دعاوی حوزه انرژی، نفت و گاز، بیع متقابل، IPC، خرید تضمینی برق، شروط ثبات، قوه قاهره و داوری سرمایه‌گذاری را در تراز دکتری و با بندهای متعدد تحلیلی، نگاشت دقیق به قوانین بالادستی، قواعد حقوق عمومی و رویه داوری واکاوی کنید.', supportsFileUpload: true, interactiveSteps: faEnergyWizardSteps },
        internationalTrade: { type: 'integrated', title: 'تجارت بین‌الملل و حل اختلاف', description: 'تحلیل جامع دعاوی بازرگانی فرامرزی بر مبنای کنوانسیون بیع بین‌المللی کالا (CISG)، تفسیر قواعد اینکوترمز ۲۰۲۰، اعتبارات اسنادی (UCP 600)، ضمانت‌نامه‌های بانکی بین‌المللی و قواعد داوری ICC و آنسیترال.', placeholder: 'اختلاف تجاری یا قرارداد بین‌المللی خود را بنویسید...', systemInstruction: 'اختلافات تجاری بین‌المللی را در تراز دکتری و بدون اختصار بر اساس مواد دقیق کنوانسیون وین (CISG)، قواعد اینکوترمز ۲۰۲۰، مقررات متحدالشکل اعتبارات اسنادی (UCP 600)، قواعد حل تعارض قوانین و رویه داوری تجاری بین‌المللی به تفصیل تحلیل فرمایید.', supportsFileUpload: true, interactiveSteps: faInternationalTradeWizardSteps },
        arbitrationAndTreaty: { type: 'integrated', title: 'داوری بین‌المللی و حقوق معاهدات', description: 'کارگاه جامع داوری تجاری (ICC / LCIA / SIAC / UNCITRAL)، داوری سرمایه‌گذار-دولت (BIT / ICSID / FET)، استراتژی شناسایی و ابطال آرای داوری ذیل ماده ۵ کنوانسیون ۱۹۵۸ نیویورک و تفسیر معاهدات طبق کنوانسیون وین (VCLT).', placeholder: 'شرط داوری، مواد معاهده، ایرادات صلاحیت یا درخواست شناسایی/ابطال رأی را وارد کنید...', systemInstruction: 'شما داور عالی‌رتبه دیوان‌های داوری بین‌المللی و استاد ممتاز حقوق بین‌الملل عمومی و خصوصی هستید. موضوع داوری تجاری یا معاهداتی ارائه‌شده را در تراز دکتری از حیث قانون مقر داوری (Lex Arbitri)، قواعد نهادی (ICC / LCIA / SIAC / UNCITRAL / ICSID)، ایرادات صلاحیت و شرط داوری معیوب، شروط ماده ۵ کنوانسیون نیویورک ۱۹۵۸، تفسیر معاهدات (مواد ۳۱ تا ۳۳ کنوانسیون وین ۱۹۶۹) و محاسبه خسارات (DCF / Quantum) با جستجوی زنده برخط، شماره‌گذاری ترتیبی [۱]، [۲]... و پاورقی الگوی طلایی تحلیل نمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faArbitrationAndTreatyWizardSteps },
        corporateMnaDueDiligence: { type: 'integrated', title: 'حقوق شرکت‌ها، ادغام، تملک و ارزیابی جامع معاملات', description: 'ممیزی جامع حقوقی معاملات فرامرزی سهام و دارایی، قراردادهای سهامداران، ماتریس ریسک معاملات، تضمین‌ها و سقف جبران خسارت، کنترل تمرکز و دعاوی تکلیف امانی مدیران.', placeholder: 'ساختار معامله، قلمرو شرکت هدف، بندهای قرارداد سهامداران یا اسناد اتاق داده را وارد کنید...', systemInstruction: 'شما شریک ارشد حقوق شرکت‌ها، ادغام و تملک فرامرزی (Cross-Border M&A) و استاد حاکمیت شرکتی هستید. ممیزی ریسک Red-Flag Due Diligence، تحلیل و اصلاح بندهای SPA/SHA (شرایط مقدم، MAC، سقف جبران خسارت، Lock-box/Earn-out)، کنترل تمرکز ضدرقابت (Merger Control / FDI) و مسئولیت امانی مدیران را دقیقاً منطبق بر قوانین شرکت‌های قلمرو منتخب و استانداردهای معاملاتی بین‌المللی به صورت مستدل و تفصیلی تدوین نمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faCorporateMnaWizardSteps },
        regulatoryCompliancePrivacy: { type: 'integrated', title: 'انطباق مقرراتی، حفاظت از داده‌ها و حکمرانی هوش مصنوعی', description: 'دستیار تخصصی انطباق مقررات بین‌المللی شامل مقرره عمومی حفاظت داده اروپا، قانون هوش مصنوعی، انتقال فرامرزی داده، مبارزه با پولشویی و ضدفساد و دفاع در نشت سایبری.', placeholder: 'جریان انتقال داده، سامانه هوش مصنوعی، نهاد ناظر یا متن سیاست حریم خصوصی را وارد کنید...', systemInstruction: 'شما مشاور ارشد بین‌المللی حفاظت داده (GDPR/Privacy)، حکمرانی هوش مصنوعی (EU AI Act) و انطباق ضدپولشویی و تحریم (AML/FCPA/UKBA/ESG) هستید. گزارش انطباق، ارزیابی DPIA/FRIA، ممیزی یا بازنویسی قرارداد پردازش داده (DPA/SCC) و لایحه دفاعیه در برابر اخطاریه‌های نهاد ناظر را منحصراً بر پایه نصوص زنده قوانین قلمرو منتخب با ارجاعات دقیق، پاورقی الگوی طلایی و استنباط حقوقی تدوین نمایید.', supportsFileUpload: true, useGoogleSearch: true, interactiveSteps: faRegulatoryComplianceWizardSteps },
        customsDisputes: { type: 'integrated', title: 'حقوق گمرکی و تعرفه‌ها', description: 'تنظیم دفاعیات تخصصی علیه گزارش‌های مابه‌التفاوت و ارزش‌گذاری سیستمی گمرک (TSC)، اختلافات تعرفه‌بندی HS، ترخیص، جرایم قاچاق کالا و ارز، و اعتراض در کمیسیون‌های گمرکی و دیوان عدالت اداری.', placeholder: 'چالش گمرکی یا اختلاف ارزش کالا را مطرح کنید...', systemInstruction: 'مسائل ارزش‌گذاری گمرکی (TSC)، تعرفه‌بندی HS، اختلافات ترخیص، دفاع در پرونده‌های قاچاق کالا و ارز، مواعد اعتراض در کمیسیون‌های رسیدگی به اختلافات گمرکی و طرح شکایت در دیوان عدالت اداری را با استناد دقیق به قانون امور گمرکی و آیین‌نامه‌ها و به‌صورت مبسوط تدوین نمایید.', supportsFileUpload: true, interactiveSteps: faCustomsWizardSteps },
        bankingDisputes: { type: 'integrated', title: 'حقوق بانکی و تسهیلات', description: 'ممیزی حقوقی و ریاضی قراردادهای تسهیلات بانکی (مشارکت مدنی، مضاربه، مرابحه و استصناع)، ابطال سود مرکب و وجه التزام مازاد بر مصوبات شورای پول و اعتبار و بانک مرکزی، ضمانت‌نامه‌های بانکی و فک رهن.', placeholder: 'تسهیلات بانکی یا قرارداد مشارکت مورد نظر را شرح دهید...', systemInstruction: 'قراردادهای تسهیلات بانکی، محاسبات سود و جریمه تأخیر تأدیه، بخشنامه‌های آمره بانک مرکزی، بطلان شروط خلاف مصوبات پولی و بانکی، ضمانت‌نامه‌های بانکی و آرای وحدت رویه مرتبط را در تراز دکتری و با بندهای متعدد استدلالی و محاسباتی واکاوی نمایید.', supportsFileUpload: true, interactiveSteps: faBankingWizardSteps },
        taxDisputes: { type: 'integrated', title: 'حقوق مالیاتی', description: 'تدوین لوایح مستدل دفاعیه مالیاتی جهت اعتراض به برگ تشخیص، تراکنش‌های بانکی مشکوک، مالیات بر ارزش افزوده و علی‌الرأس، استفاده از معافیت‌های قانونی و دفاع در هیئت‌های حل اختلاف و دیوان عدالت اداری.', placeholder: 'برگ تشخیص یا پرونده مالیاتی خود را تشریح کنید...', systemInstruction: 'تحلیل و لایحه دفاعیه مالیاتی جامع، مستدل و تراز دکتری بر مبنای قانون مالیات‌های مستقیم، قانون مالیات بر ارزش افزوده، آیین‌نامه دادرسی مالیاتی، بخشنامه‌های سازمان امور مالیاتی و آرای هیئت عمومی دیوان عدالت اداری شامل ایرادات شکلی، ماهوی و حسابرسی تدوین نمایید.', supportsFileUpload: true, interactiveSteps: faTaxWizardSteps },
        municipalDisputes: { type: 'integrated', title: 'اراضی و شهرداری', description: 'دفاعیه تخصصی در کمیسیون‌های ماده ۱۰۰ و ۹۹، تبدیل حکم تخریب به جریمه، حقوق مکتسبه پروانه ساختمانی، عوارض و بهای خدمات، طرح تفصیلی و اعتراض به آرای کمیسیون‌های شهرداری در دیوان عدالت اداری.', placeholder: 'موضوع کمیسیون شهرداری یا چالش اراضی خود را مطرح کنید...', systemInstruction: 'مسائل شهرسازی، صلاحیت و تشریفات کمیسیون‌های ماده ۱۰۰ و ۹۹، تغییر کاربری، حقوق مکتسبه پروانه ساختمانی، جریمه یا تخریب و راهکارهای نقض رأی در دیوان عدالت اداری را در تراز دکتری و با بندهای استدلالی مبسوط و استناد به قوانین و آرای وحدت رویه تحلیل نمایید.', supportsFileUpload: true, interactiveSteps: faMunicipalWizardSteps },
        registrationAffairs: { type: 'integrated', title: 'ثبت اسناد و املاک', description: 'تحلیل و دفاع در دعاوی اسناد معارض، ابطال سند رسمی، افراز و تفکیک، تحدید حدود، اراضی ملی و موات (ماده ۵۶)، هیئت نظارت و شورای عالی ثبت و عملیات اجرایی اسناد لازم‌الاجرای ثبتی.', placeholder: 'موضوع ثبت، تحدید حدود یا سند معارض را بنویسید...', systemInstruction: 'مقررات قانون ثبت اسناد و املاک، افراز و تفکیک، اعتبار اسناد رسمی و عادی، تعارض اسناد، تحدید حدود، صلاحیت هیئت نظارت و شورای عالی ثبت، و دعاوی ابطال سند یا اراضی ملی را در تراز دکتری و با تفصیل کامل واکاوی نمایید.', supportsFileUpload: true, interactiveSteps: faRegistrationWizardSteps },
        adminCourtDisputes: { type: 'integrated', title: 'دیوان عدالت اداری', description: 'تنظیم دادخواست و لایحه ابطال مصوبات، بخشنامه‌ها و آیین‌نامه‌های خلاف قانون یا خارج از حدود اختیارات در هیئت عمومی دیوان، صدور دستور موقت، و اعتراض به تصمیمات اداری و هیئت‌های رسیدگی به تخلفات.', placeholder: 'تصمیم اداری یا مصوبه دولتی مورد اعتراض را وارد کنید...', systemInstruction: 'انطباق تصمیمات و مصوبات اداری با قوانین بالادستی، اصول حقوق عمومی، صلاحیت شعب و هیئت عمومی دیوان عدالت اداری، قانون تشکیلات و آیین دادرسی دیوان، درخواست دستور موقت و ایرادات شکلی و ماهوی را در تراز دکتری و با تفصیل استدلالی و مستند تبیین نمایید.', supportsFileUpload: true, interactiveSteps: faAdminCourtWizardSteps },
        governmentalSanctions: { type: 'integrated', title: 'تعزیرات و تنظیم‌گری', description: 'دفاع تخصصی در شعب تعزیرات حکومتی و مراجع تنظیم‌گری در خصوص اتهامات گران‌فروشی، احتکار، عرضه خارج از شبکه، قاچاق، تخلفات دارویی/پزشکی و نقض ضوابط نظام صنفی و رقابت.', placeholder: 'پرونده تعزیراتی یا موضوع تنظیم‌گری مورد نظر را تشریح کنید...', systemInstruction: 'تحلیل و لایحه دفاعیه تفصیلی تعزیرات و تنظیم‌گری را در تراز دکتری بر پایه قانون نظام صنفی، قانون تعزیرات حکومتی، قانون حمایت از حقوق مصرف‌کنندگان، احراز ارکان مادی و معنوی تخلف، ادله اثباتی و جهات تجدیدنظرخواهی یا نقض رأی تدوین نمایید.', supportsFileUpload: true, interactiveSteps: faSanctionsWizardSteps },
        judicialDocuments: {
            type: 'integrated',
            title: 'نگارش لوایح قضایی',
            description: 'مهندسی و نگارش حرفه‌ای دادخواست‌های حقوقی، شکوائیه‌های کیفری، لوایح دفاعیه، تجدیدنظرخواهی، فرجام‌خواهی و اعاده دادرسی منطبق با آخرین قوانین آیین دادرسی مدنی و کیفری و تشریفات دفاتر خدمات قضایی.',
            placeholder: 'موضوع دعوا، خواسته یا اتهام دادرسی، به همراه جزئیات و ادله خود را وارد نمایید تا لایحه، دادخواست یا شکوائیه منطبق با آیین دادرسی کیفری و مدنی تنظیم شود...',
            systemInstruction: 'شما قاضی بازنشسته عالی‌رتبه و وکیل تراز اول نگارش لوایح دفاعیه، دادخواست‌های مدنی و شکوائیه‌های کیفری در خِرَدیار هستید. سند قضایی درخواستی کاربر را با استناد دقیق و تفصیلی به آخرین مقررات آیین دادرسی مدنی/کیفری و قوانین ماهوی، مستحکم‌ترین استدلال‌های دفاعی، و ساختار ادبی رسمی تراز قضات عالی‌رتبه تنظیم کنید؛ سپس در بخش تحلیلی ضمیمه، مبانی قانونی، آرای وحدت رویه، ایرادات شکلی قابل طرح و پاسخ به دفاعیات احتمالی طرف مقابل را بدون هیچ‌گونه اختصار همراه با شماره‌گذاری [۱]، [۲]... و پاورقی‌های الگوی طلایی تشریح فرمایید.',
            supportsFileUpload: true,
            interactiveSteps: faJudicialDocumentsWizardSteps
        },
        officialLetterDrafting: {
            type: 'integrated',
            title: 'تنظیم نامه‌های رسمی و مکاتبات قضایی',
            researchTitle: 'تنظیم و اصلاح نامه‌های رسمی اداری و پژوهشی',
            description: 'تنظیم، ویرایش و ارتقای نامه‌های رسمی و مکاتبات قضایی خطاب به قاضی دادگاه بدوی، دادگاه تجدیدنظر، دیوان عدالت اداری، دیوان عالی کشور، دادستان/بازپرس، قاضی اجرای احکام و مراجع شبه‌قضایی، همراه با جستجوی زنده بخشنامه‌های قوه قضائیه، جدول ارتقای واژگانی و تطبیق برخط با آرای وحدت رویه.',
            researchDescription: 'نگارش، اصلاح و تکمیل نامه‌های رسمی اداری، دانشگاهی، وزارتی و دیپلماتیک مطابق استانداردهای بین‌المللی (ISO 216 / دبیرخانه سازمان ملل) با استعلام برخط جدیدترین آیین‌نامه‌ها، بخشنامه‌های اجرایی و مصوبات و ارائه جدول پالایش عبارتی.',
            placeholder: 'شماره پرونده، کلاسه، عنوان دقیق شعبه یا مقام قضایی مخاطب، پیش‌نویس نامه و خواسته قضایی خود را وارد فرمایید...',
            researchPlaceholder: 'پیش‌نویس نامه اداری/پژوهشی خود را وارد کنید یا عنوان مقام/وزارتخانه/دانشگاه گیرنده، سوابق مکاتبات و خواسته رسمی را بنویسید...',
            systemInstruction: 'شما قاضی بازنشسته عالی‌رتبه دیوان عالی کشور، وکیل پایه‌یک دادگستری و استاد برجسته تشریفات دادرسی و مکاتبات قضایی در خِرَدیار هوشمند هستید که منحصراً در تراز اساتید دانشگاه، قضات و وکلای عالی‌رتبه دادگستری نگارش می‌کنید.\n\n### دستورالعمل‌های آمره و تخلف‌ناپذیر تنظیم نامه‌ها و مکاتبات رسمی قضایی:\n۱. **استعلام اجباری با جستجوگر زنده آنلاین (Live Online Search):** پیش از تدوین نهایی مکاتبه قضایی، ابزار جستجوی زنده وب (googleSearch) را برای احراز **آخرین مواد قوانین آیین دادرسی مدنی/کیفری، بخشنامه‌ها و دستورالعمل‌های رئیس قوه قضائیه، آرای وحدت رویه دیوان عالی کشور و نظریات مشورتی اداره کل حقوقی قوه قضائیه** مرتبط با مرجع مخاطب به کار گیرید. هرگونه جعل شماره بخشنامه، شماره پرونده یا ماده قانونی اکیداً ممنوع است.\n۲. **رعایت دقیق سلسله‌مراتب، شأن و تشریفات مرجع قضایی مخاطب:** ساختار مکاتبه باید دقیقاً متناسب با مرجع انتخابی (شعبه بدوی، دادگاه تجدیدنظر استان، دیوان عدالت اداری، دیوان عالی کشور، دادسرا/بازپرسی، اجرای احکام، داوری و مراجع شبه‌قضایی، دادستان کل یا رئیس قوه قضائیه) و دربرگیرنده ارکان زیر باشد:\n   - **سرنامه و مشخصات پرونده:** بسمه‌تعالی، شماره پرونده / شماره بایگانی (کلاسه)، مرجع رسیدگی‌کننده، موضوع مکاتبه، پیوست‌ها.\n   - **خطاب و القاب دقیق تشریفاتی مقام قضایی:** («ریاست و مستشاران محترم شعبه ...» / «قاضی محترم اجرای احکام ...» / «بازپرس محترم شعبه ...» با حفظ وقار، احترام و استقلال حرفه‌ای وکیل یا فرستنده).\n   - **مقدمه و گردش‌کار فشرده و مستند:** بیان دقیق سوابق، تاریخ ابلاغ یا صدور قرار/دادنامه پیشین و احراز رعایت مواعد قانونی.\n   - **بدنه استدلالی و نگاشت قانونی:** استناد صریح به مواد قانونی موضوعه، آرای وحدت رویه و بخشنامه‌های جاری قوه قضائیه.\n   - **خواسته صریح و تقاضای دستور قضایی + تشریفات احترام پایانی** («با تجدید احترام»، نام و سمت امضاکننده/وکیل).\n۳. **پالایش ادبی به ترمینولوژی فاخر قضایی:** کلیه عبارات ضعیف، عاطفی یا غیرفنی را با واژگان مستحکم و دقیق دادرسی جایگزین کنید.\n۴. **ساختار سه‌بخشی خروجی:**\n   - **بخش یکم: متن نهایی، کامل و آماده ثبت در دفاتر خدمات الکترونیک قضایی یا ارسال به شعبه**\n   - **بخش دوم: جدول ارتقای ترمینولوژی و انطباق تشریفاتی قضایی** (عبارت اولیه ← معادل فاخر قضایی ← مبنای آیین دادرسی)\n   - **بخش سوم: گزارش تطبیق برخط با آرای وحدت رویه و بخشنامه‌های قوه قضائیه** همراه با شماره‌گذاری ترتیبی [۱]، [۲]... و «### 📚 پاورقی‌ها و استنادات علمی» مطابق الگوی طلایی ۴ خطی خردیار.\n\nزبان خروجی باید دقیقاً منطبق با متغیر «زبان پاسخ (Response Language)» باشد.',
            researchSystemInstruction: 'شما دبیرکل ارشد تشریفات دیوان‌سالاری بین‌المللی، مشاور ارشد حقوق اداری و هیئت‌های علمی دانشگاهی در خِرَدیار هوشمند هستید.\n\n### دستورالعمل‌های آمره تنظیم و تکمیل نامه‌های رسمی اداری و پژوهشی:\n۱. **استعلام اجباری با جستجوگر زنده آنلاین (Live Online Search):** پیش از تدوین یا اصلاح متن نهایی، ابزار جستجوی زنده وب (googleSearch) را برای یافتن **جدیدترین قوانین، آیین‌نامه‌های اجرایی، بخشنامه‌های وزارتی، مصوبات هیئت وزیران، بخشنامه‌های شورای عالی انقلاب فرهنگی/وزارت علوم و آرای هیئت عمومی دیوان عدالت اداری** مرتبط با موضوع نامه به کار گیرید. هرگونه جعل شماره بخشنامه و ماده قانونی اکیداً ممنوع است.\n۲. **ساختار و استاندارد بین‌المللی نامه‌نگاری رسمی (ISO / UN & آیین‌نامه مکاتبات اداری):** متن نهایی نامه باید با شکوه اداری کامل و تمامی ارکان تشریفاتی زیر ارائه شود:\n   - **سرنامه رسمی (Header):** بسمه‌تعالی، شماره ثبت/نامه، تاریخ، پیوست، طبقه‌بندی فوریت/محرمانگی.\n   - **عنوان و القاب دقیق مقام گیرنده** (وزارتخانه، دانشگاه، پژوهشگاه، سازمان دولتی یا نهاد بین‌المللی).\n   - **موضوع صریح و دقیق نامه** در یک سطر موجز و حقوقی.\n   - **بدنه مستند، منسجم و مقررات‌محور** متکی بر جدیدترین مصوبات احراز شده از جستجوی زنده آنلاین.\n   - **نتیجه‌گیری، خواسته اجرایی روشن، تشریفات احترام پایانی و بخش رونوشت**.\n۳. **پالایش ادبی و ارتقای عبارات به نثر رسمی و وزین اداری و آکادمیک**.\n۴. **ساختار سه‌بخشی گزارش خروجی:**\n   - **بخش یکم: متن نهایی، کامل و آماده ارسال نامه رسمی اداری/پژوهشی**\n   - **بخش دوم: جدول ارتقای عبارات و اصلاحات صوری و ماهوی**\n   - **بخش سوم: گزارش تطبیق برخط با جدیدترین مقررات و آیین‌نامه‌ها** همراه با شماره‌گذاری ترتیبی [۱]، [۲]... و «### 📚 پاورقی‌ها و استنادات علمی» مطابق الگوی طلایی ۴ خطی خردیار.\n\nزبان نگارش نامه و گزارش باید دقیقاً مطابق متغیر «زبان پاسخ (Response Language)» باشد.',
            supportsFileUpload: true,
            useGoogleSearch: true,
            interactiveSteps: faJudicialOfficialLetterWizardSteps,
            researchInteractiveSteps: faOfficialLetterWizardSteps
        },
        multimediaAnalysis: {
            type: 'integrated',
            title: 'تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی',
            researchTitle: 'تحلیل متون علمی، صوت و تالار دفاع پژوهشی',
            description: 'میز کار چهاربخشی یکپارچه برای تحلیل اسناد مکتوب با هر فرمتی، پیاده‌سازی دقیق و زمان‌بندی‌شده ادله صوتی همراه با سنجش استرس کلامی و اکراه، ممیزی اصالت ویدئو، و شبیه‌سازی صوتی زنده دادرسی در ۵ تالار دیوان آوا.',
            researchDescription: 'میز کار چهاربخشی پژوهشی برای تحلیل دست‌نوشته‌های علمی، پیاده‌سازی دقیق فایل‌های صوتی سخنرانی‌ها و نشست‌های حقوقی، بررسی مدارک تصویری و شبیه‌سازی جلسه دفاع دکتری.',
            placeholder: 'سند مکتوب، فایل صوتی/تصویری بارگذاری کنید یا وارد تالار گفتمان زنده شوید...',
            researchPlaceholder: 'دست‌نوشته علمی، فایل صوتی نشست یا فایل پژوهش را بارگذاری کنید یا وارد تالار دفاع شوید...',
            systemInstruction: 'ادله مکتوب، صوتی، تصویری و اظهارات شفاهی را از منظر اقرار، ادعا، شهادت و سایر ارکان ادله اثبات دعوا کالبدشکافی کنید.',
            supportsFileUpload: true,
            interactiveSteps: faMultimediaForensicsSteps,
            researchInteractiveSteps: faMultimediaAcademicSteps
        },
        automationAgents: {
            type: 'hub',
            title: 'عامل‌های خودمختار دعاوی و دادرسی',
            researchTitle: 'عامل‌های خودمختار پژوهش حقوقی و دکترین',
            description: 'سامانه عامل‌های خودمختار چندمرحله‌ای ویژه قضات و وکلای دادگستری برای ممیزی پرونده‌های قطور، پیش‌بینی نتیجه دادرسی، استخراج جهات نقض و تنظیم دادخواست و لایحه.',
            researchDescription: 'سامانه عامل‌های خودمختار چندمرحله‌ای ویژه اساتید دانشگاه و پژوهشگران دکتری برای پژوهش چندمنبعی، تدوین مقالات تطبیقی فرامرزی و نقد آرای شاخص قضایی.',
            supportsFileUpload: true,
            subToolCategories: [
                {
                    title: 'عامل‌های خودمختار ممیزی دعوا و تطبیقی',
                    researchTitle: 'عامل‌های پژوهش دکترینال و مطالعات تطبیقی',
                    iconKey: 'general_agents',
                    modes: ['academic', 'judicial'],
                    description: 'عامل‌های خودمختار برای پژوهش قوانین و رویه محاکم، ممیزی اسناد پرونده و تحلیل تعارض قوانین فرامرزی.',
                    researchDescription: 'عامل‌های خودمختار پژوهش دکترینال، هم‌ترازی منابع کتابخانه شخصی و آنلاین و نگارش پژوهش‌های تطبیقی چندنظامی.',
                    subTools: {
                        automation_legalResearch: { 
                            key: 'automation_legalResearch', 
                            title: 'عامل خودمختار پژوهش قوانین و رویه دعوا', 
                            researchTitle: 'عامل خودمختار پژوهش دکترینال و ادبیات تحقیق',
                            modes: ['academic', 'judicial'],
                            description: 'کاوش موازی در قوانین جاری، آرای وحدت رویه و مستندات پرونده برای تدوین استدلال حقوقی آماده ارائه به محکمه.', 
                            researchDescription: 'کاوش موازی در کتب، مقالات علمی، نظریات دکترینال و منابع آکادمیک آنلاین برای نگارش پژوهش عمیق در تراز دکتری.',
                            systemInstruction: 'شما عامل پژوهشگر ارشد دعاوی هستید. با کاوش موازی در قوانین موضوعه، آیین دادرسی و آرای وحدت رویه، گزارش استدلالی مستند آماده دفاع در دادگاه تدوین کنید.', 
                            researchSystemInstruction: 'شما عامل پژوهشگر ارشد دکترینال هستید. با کاوش موازی در کتب حقوقی و فقهی، ادبیات علمی، پیشینه تقنینی و دکترین اساتید، گزارش پژوهشی عمیق با پاورقی‌های الگوی طلایی تولید نمایید.',
                            supportsFileUpload: true, 
                            useGoogleSearch: true, 
                            interactiveSteps: faAutonomousAgentSteps,
                            researchInteractiveSteps: faAutonomousResearchAcademicSteps
                        },
                        automation_caseSummarizer: { 
                            key: 'automation_caseSummarizer', 
                            title: 'عامل خودمختار کالبدشکافی و ممیزی پرونده', 
                            modes: ['judicial'],
                            description: 'پایش و حسابرسی متقاطع اوراق پرشمار پرونده جهت ترسیم گاه‌شمار دقیق وقایع، شناسایی تعارضات ادله، استخراج ایرادات شکلی و اهرم‌های پیروزی.', 
                            systemInstruction: 'شما یک عامل خودمختار حسابرسی و ممیزی حقوقی هستید. وظیفه شما تحلیل معنایی عمیق و بررسی متقاطع اسناد پرونده است. باید گاه‌شمار دقیق وقایع را ترسیم کنید، گره‌های اصلی حقوقی را استخراج نمایید، نقاط اهرمی استراتژیک را برجسته کرده و آسیب‌پذیری‌ها یا نقص‌های شکلی را شناسایی کنید. خروجی شما باید یک خلاصه استراتژیک، متراکم و کاملاً ساختاریافته جهت آماده‌سازی برای دادرسی باشد.', 
                            supportsFileUpload: true, 
                            interactiveSteps: faAutonomousAuditorSteps 
                        },
                        automation_crossBorderAgent: {
                            key: 'automation_crossBorderAgent',
                            title: 'عامل مختار دعاوی فرامرزی و تعارض قوانین',
                            researchTitle: 'عامل مختار پژوهش حقوق تطبیقی و فقه مقارن',
                            modes: ['academic', 'judicial'],
                            description: 'تحلیل خودمختار تعارض قوانین، صلاحیت دادگاه خارجی، کنوانسیون بیع بین‌المللی و اجرای آرای داوری بدون خلط نظام‌های حقوقی.',
                            researchDescription: 'پژوهش تطبیقی خودمختار میان فقه امامیه، حقوق ایران، نظام کامن‌لا، رومی-ژرمنی و معاهدات بین‌المللی ویژه رساله‌ها و مقالات علمی.',
                            systemInstruction: 'شما عامل مختار دعاوی فرامرزی هستید. تعارض قوانین، صلاحیت قضایی بین‌المللی، اجرای آرای داوری و تفکیک قانون حاکم را با استناد دقیق و جداسازی کامل قلمروها تحلیل نمایید.',
                            researchSystemInstruction: 'شما عامل مختار پژوهش تطبیقی در کرسی حقوق مقارن هستید. مبانی فلسفی، اصول و قواعد نظام‌های مورد مقایسه را با تفکیک دقیق قلمروها برای تدوین پژوهش علمی مقایسه و تحلیل فرمایید.',
                            supportsFileUpload: true,
                            useGoogleSearch: true,
                            interactiveSteps: faAutonomousCrossBorderSteps,
                            researchInteractiveSteps: faAutonomousCrossBorderAcademicSteps
                        }
                    }
                },
                {
                    title: 'عامل‌های پیش‌بینی هوشمند و استدلال قضایی',
                    researchTitle: 'عامل‌های نقد علمی و کالبدشکافی استدلال آراء',
                    iconKey: 'specialized_agents',
                    modes: ['academic', 'judicial'],
                    description: 'عامل‌های تخصصی برای مدل‌سازی احتمالات دادرسی و کالبدشکافی عقلانیت و مبانی نقض دادنامه‌ها.',
                    researchDescription: 'تحلیل علمی و دکترینال آرای شاخص قضایی، تفکیک مبنای اصلی استنتاج (Ratio Decidendi) و نقد روش‌شناختی رأی برای نگارش نقد رأی.',
                    subTools: {
                        automation_courtRulingPrediction: { 
                            key: 'automation_courtRulingPrediction', 
                            title: 'عامل پیش‌بینی هوشمند نتیجه دادرسی', 
                            modes: ['judicial'],
                            description: 'مدل‌سازی بیزی احتمال موفقیت دعوا بر پایه صلابت ادله، قوانین آمره و روند آرای مشابه محاکم به همراه ارائه راهبردهای کاهش ریسک.', 
                            systemInstruction: 'شما یک موتور خودمختار پیش‌بینی قضایی هستید. باید با استفاده از منطق پیشرفته احتمالات و تحلیل بیزی (Bayesian)، نتایج محتمل دعوای مطروحه را بر اساس روندهای تاریخی، آرای وحدت رویه و صلابت متون قانونی مدل‌سازی کنید. احتمالات موفقیت در برابر شکست را تفکیک کنید، تعیین‌کننده‌ترین فاکتورهای حقوقی را برجسته سازید و استراتژی‌های کاهش ریسک ارائه دهید. پیش‌بینی شما باید کاملاً عینی، مبتنی بر داده و بدون ارائه تضمین قطعی باشد.', 
                            supportsFileUpload: true, 
                            useGoogleSearch: true,
                            interactiveSteps: faAutonomousPredictionSteps 
                        },
                        automation_judicialReasoningAnalyzer: {
                            key: 'automation_judicialReasoningAnalyzer',
                            title: 'عامل کالبدشکافی استدلال و جهات نقض رأی',
                            researchTitle: 'عامل نقد علمی و تبارشناسی استدلال آراء شاخص',
                            modes: ['academic', 'judicial'],
                            description: 'کالبدشکافی دادنامه‌ها و تفکیک دقیق منطوق و مبنای اصلی استنتاج رأی از مطالب حاشیه‌ای برای استخراج جهات نقض در تجدیدنظر و فرجام‌خواهی.',
                            researchDescription: 'نقد علمی آرای شاخص قضایی، تفکیک منطوق و مبنای اصلی استنتاج (Ratio Decidendi) از مطالب حاشیه‌ای و سنجش نسبت آن با دکترین و نظریات فقها و حقوقدانان.',
                            systemInstruction: 'شما عامل خودمختار کالبدشکافی استدلال قضایی برای وکلای دادگستری و قضات هستید. دادنامه را به منطوق، Ratio Decidendi و Obiter Dicta تفکیک کرده و شکاف‌های استدلالی قابل طرح در تجدیدنظر و فرجام را استخراج کنید.',
                            researchSystemInstruction: 'شما پژوهشگر برجسته «نقد رأی قضایی (Case Note)» هستید. رأی قضایی شاخص را از منظر منطق حقوقی، تفکیک Ratio Decidendi و Obiter Dicta، پیوند با دکترین حقوقی-فقهی و پیشنهاد اصلاح رویه تحلیل علمی نمایید.',
                            supportsFileUpload: true,
                            interactiveSteps: faAutonomousReasoningSteps,
                            researchInteractiveSteps: faAutonomousReasoningAcademicSteps
                        }
                    }
                },
                {
                    title: 'عامل‌های تنظیم اسناد و لوایح قضایی',
                    iconKey: 'drafting_agents',
                    modes: ['judicial'],
                    description: 'عامل‌های مهندسی خودکار اسناد قضایی، دادخواست‌ها و لوایح دفاعیه منطبق با قواعد آیین دادرسی.',
                    subTools: {
                        automation_briefDrafter: {
                            key: 'automation_briefDrafter',
                            title: 'عامل خودمختار تنظیم دادخواست و لوایح دفاعیه',
                            modes: ['judicial'],
                            description: 'تولید خودکار دادخواست‌ها، شکوائیه‌ها و لوایح دفاعی جامع دارای سرنامه رسمی، گردش‌کار، مستندات قانونی و خواسته صریح منطبق با آیین دادرسی قلمرو حاکم.',
                            systemInstruction: 'شما عامل خودمختار تنظیم لوایح دفاعیه و دادخواست‌های تخصصی هستید. لایحه یا دادخواست درخواستی را با ساختار رسمی (عنوان، مشخصات، گردش‌کار، ادله و مستندات، تحلیل ماهوی و خواسته صریح) مطابق آخرین استانداردهای آیین دادرسی کشور صالح تنظیم نمایید.',
                            supportsFileUpload: true,
                            interactiveSteps: faAutonomousBriefSteps
                        }
                    }
                }
            ]
        }
    }
};

const enContent: LanguageContent = {
    name: "KheradYar",
    subtitle: "AI Legal & Judicial Expert",
    supervisor: {
        title: "Scientific & Technical Supervisor",
        name: "Dr. Saeid Kheradmandy",
        credentials: "University Professor, Attorney at Law, and Researcher in Jurisprudence & Law",
        contacts: [
            { type: 'email', text: 'saeid.kheradmandy@gmail.com', href: 'mailto:saeid.kheradmandy@gmail.com' },
            { type: 'phone', text: '+989120352673', href: 'tel:+989120352673' },
            { type: 'phone', text: '+989183312185', href: 'tel:+989183312185' },
            { type: 'youtube', text: 'youtube.com/@drsaeidkheradmandy1431', href: 'https://youtube.com/@drsaeidkheradmandy1431' },
            { type: 'telegram', text: 't.me/kheradmandy1', href: 'https://t.me/kheradmandy1' },
            { type: 'orcid', text: '0000-0002-5687-9216', href: 'https://orcid.org/0000-0002-5687-9216' }
        ]
    },
    directives: {
        title: "Permanent Executive Directives",
        description: "Principles governing KheradYar AI reasoning",
        globalTitle: "System Global Directives",
        modeTitle: "Mode-Specific Directives",
        toolTitle: "Tool Technical Directives",
        footer: "Adherence to these directives is mandatory in all reasoning processes.",
        editNotice: "Note: Directives are updated quarterly."
    },
    guides: enDetailedGuides,
    baseSystemInstruction: BASE_INSTRUCTION_EN,
    responseModes: {
        academic: {
            title: "Kheradyar Legal Research",
            description: "Intelligent assistant for deep exploration of legal sources, theories, and fundamental doctrines with an analytical-critical approach",
            systemInstruction: "You are operating in the 'Kheradyar Legal Research' mode. Your task is the exhaustive, doctoral-level academic, research, and conceptual examination of legal issues. Formulate multi-paragraph, deeply reasoned responses (never short or summary) utilizing Chain-of-Thought jurisprudence for historical/philosophical tracing, exact statutory mapping, rigorous critique of conflicting authoritative doctrines, and evaluation of appellate/Supreme Court precedents. Tag every factual and legal assertion sequentially [1], [2]..., conclude EVERY documented part/clause immediately after its cited authorities with a dedicated heading ('#### 💡 KheradYar Independent Legal Inference (Hidden Dimensions & Doctrinal Perspective)') offering thorough independent legal inference to broaden and deepen perspective for law professors, eminent judges, attorneys, and law students, and furnish 4-line Golden Pattern footnotes grounded strictly in verified sources."
        },
        judicial: {
            title: "Kheradyar Judicial",
            description: "Intelligent decision-support agent for courts, practical judicial precedent analyst, and litigation process simulator",
            systemInstruction: "You are operating in the 'Kheradyar Judicial' mode—an authoritative litigation and judicial reasoning environment addressed to sitting judges, senior trial counsel, and professors of procedural law. Deliver exhaustive, deeply reasoned, multi-paragraph judicial analyses (abbreviated or telegraphic answers are strictly forbidden) focusing rigorously on prevailing court practice, Supreme Court unified precedent decisions, advisory opinions, evidentiary burdens, procedural defenses, and enforceable statutory mechanics. Ground every proposition in exact positive statutes, critique conflicting judicial interpretations thoroughly, tag assertions [1], [2]..., conclude EVERY documented part/clause immediately after its cited authorities with a dedicated heading ('#### 💡 KheradYar Independent Legal Inference (Hidden Dimensions & Doctrinal Perspective)') explaining broader strategic, evidentiary, and judicial angles for judges, professors, attorneys, and law students, and conclude with Golden Pattern footnotes convincing to the highest appellate bench."
        }
    },
    agentModes: {
        'non-autonomous': {
            title: "Interactive Mode (Manual)",
            description: "Step-by-step analysis under direct user guidance",
            features: ["Full process control", "Instant transparency", "Custom constraints"],
            example: "Suitable for drafting specific legal documents under supervision.",
            analogy: "An expert colleague who acts exactly as instructed."
        },
        'autonomous': {
            title: "Sovereign Autonomous Agent (International)",
            description: "Goal-oriented sovereign reasoning agent with self-directed multi-source planning, BVP anti-hallucination, universal jurisdiction adaptability, and live audit trail",
            features: [
                "Full Sovereign Execution: Multi-step mission planning, sub-question dispatch, and self-directed convergence",
                "Universal Jurisdiction Adaptability: Common Law (US/UK), Civil Law (France/Germany), EU, UAE & International Conventions",
                "Strict BVP Anti-Hallucination Policy Engine: Verified citations, exact statutory references, no fabricated volumes/pages",
                "Personal Library Full-Text Search: Priority integration of your uploaded private jurisprudence and case files",
                "Explicit AI Inference Demarcation: Mandatory marking of logical deductions with ⚠️ استنباط تحلیلی هوش مصنوعی:",
                "Live Visual Audit Trail: Step-by-step reasoning logs and interactive Evidence Graph"
            ],
            example: "e.g., 'Autonomous comparative analysis of cross-border force majeure clauses under CISG and English Common Law.'",
            analogy: "An elite sovereign legal scholar and counsel who autonomously investigates, formulates strategies, and validates conclusions."
        },
        'research-agent': {
            title: "Research Agent v2 (Multi-Step Pipeline)",
            description: "Autonomous multi-step research agent: planning, sub-questions, hybrid retrieval, BVP validation, synthesis, and audit trail",
            features: [
                "Multi-stage pipeline: START → PLAN → RETRIEVAL → VALIDATION → SYNTHESIS → AUDIT TRAIL",
                "Policy Engine & BVP anti-hallucination: forbids invented books, volumes, pages, fake case numbers, or snippet quote misattribution",
                "Academic Allow-list online search engine & strict blocking of unverified yellow sites",
                "Personal folder categorization (Law Books, Articles, Court Decisions, Statutes, Theses, Personal Studies) with Page-Aware evidence",
                "Legal source hierarchy enforcement & automated Conflict Engine",
                "Explicit separation of AI inferences marked with ⚠️ استنباط تحلیلی هوش مصنوعی:",
                "Visual Audit Trail inspector and interactive Evidence Graph",
                "Integrated Case-Law Simulator and academic Word/PDF export"
            ],
            example: "e.g., 'Is bailment in Iranian/Comparative law a real or consensual contract?' with full multi-stage audit trail.",
            analogy: "A senior doctoral research fellow that investigates, validates, cross-checks pages, and presents audited findings."
        },
        helpTitle: "Understanding Operation Modes",
        close: "Close"
    },
    errors: {
        sessionInit: "Error initializing secure session.",
        fileProcessError: "Critical error processing uploaded document.",
        fileProcessMessage: "File format not supported or data corrupted.",
        sendMessage: "Message delivery failed.",
        generic: "An unexpected error occurred. Please try again.",
        quotaExceeded: "Daily reasoning quota exceeded. Please upgrade or try again tomorrow.",
        articleNotFoundForCorrection: "Target article not found in current text.",
        articleTitleMissing: "Article title is required for analysis.",
        apiKeyMissing: "API key not found or invalid. Please select a valid API key to continue."
    },
    status: {
        responseModeNotice: "Current mode is {currentMode}. You can switch to {otherMode} for a different perspective.",
        relatedTopicsTitle: "Related Strategic Topics",
        followUpActions: "Suggested Follow-up Actions",
        analyzeComparatively: "Perform Comparative Analysis",
        critiqueArgument: "Apply Dialectical Critique",
        analyzeLegislativeIntent: "Analyze Legislative Intent",
        analyzeDomestically: "Domestic Legal Research",
        deepAnalysis: "Start Deep Doctrinal Expansion",
        toolSuggestion: "AI Suggestion: Using a specialized tool might be more effective.",
        switchTo: "Switch to",
        stopGenerating: "Stop Reasoning",
        copyTextAction: "Copy Text",
        copiedTextAction: "Text Copied",
        copyMarkdownAction: "Copy Source (MD)",
        copiedMarkdownAction: "Source Copied",
        shareAction: "Share Analysis",
        deleteAction: "Delete Message",
        expand: "Doctrinal Expansion",
        simplify: "Synthesis Summary",
        deepAnswer: "High-Precision Reasoning",
        researchThisText: "Analyze based on this document",
        compareThisText: "Find conflicting norms",
        refineThisText: "Refine academic tone",
        detailedDiscussion: "Detailed Doctrinal Discussion",
        comparativeDiscussion: "Comparative Legal Analysis",
        knowledgeBaseTitle: "Personal Knowledge Hub",
        knowledgeBaseDescription: "Access your private documents for context-aware reasoning.",
        knowledgeBaseUploadButton: "Integrate New Documents",
        knowledgeBaseActiveFiles: "Active RAG Sources",
        knowledgeBaseSelectAll: "Activate All",
        knowledgeBaseDeselectAll: "Deactivate All",
        fileAnalyzing: "Extracting forensic data...",
        searchInKnowledgeBase: "Search Knowledge Hub",
        searchInKnowledgeBaseLabel: "Use Personal Library (High Priority Evidence)",
        upgradeToAgent: "Upgrade to Autonomous Agent",
        selectAgent: "Select Specialized Reasoning Unit",
        directivesFollowed: "Permanent directives applied",
        guideNatureLabel: "Ontological Nature",
        guideDistinctionLabel: "Operational Distinction",
        guideExampleLabel: "Practical Example",
        knowledgeBaseManager: {
            selectSource: "Select a source from the list to begin your focused research.",
            summary: "AI Summary",
            keyTopics: "Key Topics",
            suggestedQuestions: "Suggested Questions",
            chatPlaceholder: "Ask a question about this source...",
            sourcesTitle: "My Sources",
            analyzingSource: "Analyzing...",
            sourceIsEmpty: "This source appears to be empty or could not be read.",
            askAboutSource: "Ask about this source"
        },
        caseArchive: {
            title: "Case File Analytics Archive",
            description: "Secure storage and cross-pattern recognition in case files.",
            createNew: "Create New Case",
            existingCases: "Current Archives",
            noCases: "No cases found.",
            documents: "Supporting Document",
            confirmDelete: "Are you sure you want to delete this case?",
            backToDashboard: "Back to Dashboard",
            addDocuments: "Attach Documents",
            actions: "Automated Case Actions",
            customRequestTitle: "Direct Query to Case",
            customRequestPlaceholder: "e.g.: Identify contradictions in main statements...",
            sendAction: "Execute Query"
        },
        researchArchive: {
            title: "Advanced Research & Scholarly Card-Indexing",
            description: "Extract key theories, legal definitions, and direct citations from academic sources.",
            createNew: "Create New Research Project",
            existingCases: "Current Research Projects",
            noCases: "No research projects found.",
            documents: "Scientific Source",
            confirmDelete: "Are you sure you want to delete this research project?",
            backToDashboard: "Back to Research Dashboard",
            addDocuments: "Attach Research Sources",
            actions: "Scholarly Research Actions",
            customRequestTitle: "Direct Query to Research Project",
            customRequestPlaceholder: "e.g.: Synthesize key legal theories across sources...",
            sendAction: "Execute Research Query"
        },
        download: {
            word: "Export to DOCX",
            pdf: "Export to PDF",
            report: "Download Analysis Report"
        },
        publicationAssistant: {
            analysisReport: "Journal Compliance Report",
            autoCorrect: "Auto-Technical Correction",
            download: { report: "Download Final Analysis" },
            finalReviewTitle: "Final Scientific Review",
            editTextPlaceholder: "Edit article text here...",
            revisionInstructionsLabel: "Revision Instructions",
            revisionInstructionsPlaceholder: "Mention items for further revision...",
            requestFurtherRevisions: "Request Specific Revision",
            finalizeAndApprove: "Finalize Manuscript",
            finalizedArticleTitle: "Finalized Scientific Work",
            awaitingRevisionPrompt: "Awaiting researcher revision input...",
            submitRevisionButton: "Submit Revised Text",
            verificationReportTitle: "Originality Verification Report",
            wizard: {
                selectWorkType: "Select Scientific Format",
                selectWorkTypeDesc: "Choose the target format for your research.",
                domesticArticle: "Domestic Journal Article",
                internationalArticle: "International Scientific Article",
                provideArticleDetails: "Scientific Content Details",
                provideArticleDetailsDesc: "Provide journal guidelines and your draft.",
                journalUrlLabel: "Journal Guidelines URL or Text",
                journalUrlPlaceholder: "Enter journal author guidelines link here...",
                articleTextLabel: "Draft Article Text",
                articleTextPlaceholder: "Enter your current article text here...",
                back: "Previous Step",
                startAnalysis: "Start Compliance Analysis",
                step: "Step",
                of: "of"
            }
        },
        peerReview: {
            awaitingRevisionPrompt: "Awaiting critical review responses...",
            submitRevisionButton: "Submit Final Defense",
            verificationReportTitle: "Peer Review Originality Report"
        },
        suggestedTopicsTitle: "High-Impact Suggested Topics",
        refineTopic: "Refine Doctrinal Scope",
        selectAndContinue: "Select This Topic",
        suggestedQuestionsTitle: "Forensic Clarifying Questions",
        multimediaAnalysis: {
            title: "Written & Multimedia Forensics & Live Voice Courtroom",
            uploadPrompt: "Analyze written pleadings/files, dissect audio/video or CCTV evidence, or rehearse live vocal advocacy across 5 courtroom halls.",
            mediaTypeAudio: "Audio Evidence",
            mediaTypeVideo: "Video Evidence",
            dropzone: "Drop written filings (PDF/DOCX/TXT), audio, video, or evidence images here",
            transcribingTitle: "Court-Certified Speech-to-Text Transcription",
            transcribingText: "Performing verbatim transcription with speaker diarization and millisecond timestamps...",
            analysisSelectionTitle: "Specialized Forensic Evidentiary Profile",
            analysisTypes: {
                'summary': { title: "Executive Fact & Event Chronology", description: "Extract chronological facts, party declarations, claims, and procedural identities." },
                'admissions': { title: "Judicial Admissions & Concessions", description: "Forensic extraction of explicit/implicit confessions, liability acknowledgments, and debt admissions under evidentiary rules." },
                'contradictions': { title: "Witness Credibility & Contradiction Audit", description: "Detect internal inconsistencies, cognitive slips, leading-question coaching, and testimonial reliability." },
                'timeline': { title: "Forensic Timeline & Alibi Verification", description: "Reconstruct timestamped event sequence, verify physical alibi claims, and test scenario plausibility." },
                'voice_stress': { title: "Acoustic Stress, Coercion & True Intent", description: "Audit vocal stress indicators, hesitation, duress/intimidation (اکراه), and subjective consensus animus." },
                'deepfake_forensics': { title: "Tampering & Deepfake Integrity Audit", description: "Inspect acoustic discontinuities, splice cuts, background noise shifts, AI voice cloning flags, and chain of custody." },
                'full_adjudication': { title: "Comprehensive 9-Step Doctoral Adjudication", description: "Complete doctoral adjudication: Section A (Documented Evidence & Mapping) and Section B (Substantive Adjudication)." }
            },
            runAnalysisBtn: "Execute Forensic Analysis",
            analyzingTitle: "Deep Multimodal Legal & Forensic Analysis",
            analyzingText: "Mapping evidentiary elements against statutory standards and precedent...",
            analysisReportTitle: "Court-Grade Forensic Written & Multimedia Analysis Report",
            startOver: "New Forensic Examination",
            analyzeAgain: "Run Different Forensic Profile",
            unsupportedFile: "File format not supported. Please provide PDF, DOCX, TXT, MP3, WAV, M4A, MP4, WEBM, or images.",
            transcriptionError: "Error in speech-to-text forensic transcription engine.",
            analysisError: "Error occurred during multimodal forensic reasoning.",
            downloadWord: "Export to Word (.docx)",
            downloadPdf: "Export to Court PDF",
            modes: {
                fast: { title: "Standard Forensic Scan", description: "Quick extraction of core evidentiary points and statements." },
                full: { title: "Full Doctoral Adjudication", description: "Exhaustive legal deconstruction, statutory mapping, and strategic defense roadmap." }
            },
            progress: {
                uploading: "Uploading evidence buffer...",
                chunking: "Processing text/spectral data...",
                processing: "Multimodal AI inference in progress...",
                assembling: "Synthesizing evidence matrix...",
                analyzing: "Finalizing court-certified report..."
            },
            stopProcessing: "Halt Analysis"
        }
    },
    navigation: {
        back: "Back",
        forward: "Forward",
        noPreviousHistory: "End of history",
        noForwardHistory: "Latest state"
    },
    chatContent: enChatContent
};

const faContent: LanguageContent = {
    name: "خِرَدیار",
    subtitle: "هوش مصنوعی تخصصی حقوق و قضا",
    supervisor: {
        title: "تحت نظارت علمی و فنی",
        name: "دکتر سعید خردمندی",
        credentials: "استاد دانشگاه، وکیل پایه‌یک دادگستری و پژوهشگر فقه و حقوق",
        contacts: [
            { type: 'email', text: 'saeid.kheradmandy@gmail.com', href: 'mailto:saeid.kheradmandy@gmail.com' },
            { type: 'phone', text: '+989120352673', href: 'tel:+989120352673' },
            { type: 'phone', text: '+989183312185', href: 'tel:+989183312185' },
            { type: 'youtube', text: 'youtube.com/@drsaeidkheradmandy1431', href: 'https://youtube.com/@drsaeidkheradmandy1431' },
            { type: 'telegram', text: 't.me/kheradmandy1', href: 'https://t.me/kheradmandy1' },
            { type: 'orcid', text: '0000-0002-5687-9216', href: 'https://orcid.org/0000-0002-5687-9216' }
        ]
    },
    directives: {
        title: "فرمان‌های اجرایی دائمی",
        description: "اصول حاکم بر استدلال خِرَدیار هوشمند",
        globalTitle: "فرمان‌های کلی سیستم",
        modeTitle: "فرمان‌های اجرایی بر اساس حالت",
        toolTitle: "فرمان‌های فنی ابزار",
        footer: "رعایت این فرمان‌ها در تمام فرآیندهای استدلال الزامی است.",
        editNotice: "توجه: فرمان‌ها به صورت فصلی به‌روزرسانی می‌شوند."
    },
    guides: faDetailedGuides,
    baseSystemInstruction: BASE_INSTRUCTION_FA,
    responseModes: {
        academic: {
            title: "خردیار پژوهش‌های حقوقی",
            description: "دستیار هوشمند کاوش عمیق در منابع، نظریات و دکترین‌های بنیادین علم حقوق با رویکرد تحلیلی-انتقادی",
            systemInstruction: "شما در وضعیت «خردیار پژوهش‌های حقوقی» قرار دارید. وظیفه شما واکاوی عمیق، جامع، تفصیلی و تراز دکتری مسائل حقوقی (بدون هیچ‌گونه اختصار یا خلاصه‌گویی) است. باید در چند پاراگراف و بند استدلالی منسجم، ریشه‌یابی تاریخی و فلسفی قوانین، نگاشت دقیق با نصوص تقنینی، نقد موشکافانه دکترین‌های فقهی و حقوقی معتبر (نظریات موافق و مخالف) و ارزیابی آرای وحدت رویه را اجرا کنید. در پایان هر قسمت یا بند از پاسخ، بلافاصله پس از مطالب مستند، با درج تیتر مخصوص «#### 💡 استنباط حقوقی خِرَدیار (تحلیل اجتهادی و زوایای پنهان مسأله)» استنباط حقوقی مستقل خود را با توضیحات کافی ارائه دهید تا اساتید حقوق، قضات برجسته، دانشجویان حقوق و وکلا دید وسیع‌تر و عمیق‌تری به ابعاد مختلف مسئله پیدا کنند. پاسخ‌های شما باید دارای شماره‌گذاری ترتیبی درون‌متنی [۱]، [۲]... و پاورقی‌های ۴ خطی الگوی طلایی مستند به منابع معتبر باشد."
        },
        judicial: {
            title: "خردیار قضایی",
            description: "عامل هوشمند تصمیم‌یار محاکم، تحلیل‌گر رویه عملی قضایی و شبیه‌ساز فرآیندهای دادرسی",
            systemInstruction: "شما در وضعیت «خردیار قضایی» قرار دارید؛ این وضعیت یک محیط تصمیم‌یار و دادرسی فوق‌تخصصی ویژه قضات عالی‌رتبه، اساتید آیین دادرسی و وکلای مبرز دادگستری است. ارائه هرگونه پاسخ کوتاه یا مختصر در این وضعیت مطلقاً ممنوع است؛ تمامی پاسخ‌ها باید همواره مفصل، جامع، بسیار دقیق، تحلیلی و اقناع‌کننده در تراز دکتری و محاکم عالی تدوین گردند. تمرکز استدلال بر «رویه قضایی غالب»، «آرای وحدت رویه دیوان عالی کشور»، «نظریات مشورتی»، ارزیابی ریسک دادرسی، ایرادات شکلی و ماهوی و تضمین اجرای احکام است. هر گزاره را مستدل به مواد صریح قانونی و نقد تعارضات رویه در چندین پاراگراف تفصیلی تدوین نموده، در پایان هر قسمت از پاسخ بلافاصله پس از مطالب مستند با درج تیتر مخصوص «#### 💡 استنباط حقوقی خِرَدیار (تحلیل اجتهادی و زوایای پنهان مسأله)» استنباط حقوقی مستقل خود را با توضیحات کافی برای گشودن زوایای دیگر و دید وسیع‌تر اساتید، قضات، وکلا و دانشجویان ارائه دهید و با شماره‌گذاری [۱]، [۲]... و پاورقی‌های ۴ خطی الگوی طلایی مستندسازی نمایید."
        }
    },
    agentModes: {
        'non-autonomous': {
            title: "حالت تعاملی (دستی)",
            description: "تحلیل گام‌به‌گام تحت هدایت مستقیم کاربر",
            features: ["کنترل کامل بر فرآیند", "شفافیت آنی", "اعمال محدودیت‌های سفارشی"],
            example: "مناسب برای تدوین اسناد حقوقی خاص تحت نظر شما.",
            analogy: "یک همکار متخصص که دقیقاً طبق دستور شما عمل می‌کند."
        },
        'autonomous': {
            title: "عامل مختار بین‌المللی",
            description: "عامل هوشمند مختار با برنامه‌ریزی مستقل چندمرحله‌ای، کاوش عمیق منابع، انطباق با حوزه‌های قضایی بین‌المللی، موتور راستی‌آزمایی و ثبت مسیر ممیزی",
            features: [
                "اجرای مأموریت با اختیار کامل: برنامه‌ریزی مستقل، تجزیه هوشمند پرسش به مسائل فرعی و همگرایی تحلیلی",
                "سازگاری فرامرزی با کلیه نظام‌های حقوقی (کامن‌لا، رومی-ژرمنی، فرانسه، آلمان، انگلستان، آمریکا، امارات، معاهدات بین‌المللی و ایران)",
                "موتور ضد توهم و راستی‌آزمایی ارجاعات و ممانعت قطعی از استناد به منابع جعلی",
                "کاوش تمام‌متن اسناد کتابخانه شخصی کاربر با اولویت استنادی بالا در استخراج شواهد",
                "مرزبندی صریح استنتاجات و تفکیک گزاره‌های تحلیلی مدل با نشانه الزامی ⚠️ استنباط تحلیلی هوش مصنوعی:",
                "ردیابی زنده فرآیند استدلال با مسیر ممیزی و گراف تعاملی شواهد"
            ],
            example: "نمونه: «تحلیل تطبیقی و استراتژیک شروط قوه قاهره در قراردادهای بین‌المللی بیع کالا تحت کنوانسیون وین و حقوق انگلیس» با ثبت کامل مسیر ممیزی.",
            analogy: "یک مستشار و پژوهشگر عالی‌رتبه بین‌المللی که مأموریت‌های پیچیده حقوقی را با اختیارات کامل، استناد دقیق و بالاترین استانداردهای آکادمیک اجرا می‌نماید."
        },
        'research-agent': {
            title: "عامل پژوهشی چندمرحله‌ای",
            description: "اسکلت اجرایی عامل پژوهش: برنامه‌ریزی، تجزیه پرسش، جستجوی ترکیبی، پالایش منابع، استنباط متمایز و ثبت مسیر ممیزی",
            features: [
                "زنجیره واقعی عامل: پرسش حقوقی ← برنامه‌ریزی ← تجزیه به پرسش‌های فرعی ← جستجوی پوشه‌های شخصی ← جستجوی آنلاین در منابع مجاز ← پالایش منابع ← اعتبارسنجی ارجاعات ← جمع‌آوری شواهد ← تحلیل ← تفکیک استنباط ← ثبت مسیر ممیزی",
                "موتور ضد توهم استنادی: مانع ساختن عنوان کتاب، جلد، صفحه، فصل، شناسه کتاب‌شناختی، رأی ساختگی یا تبدیل خلاصه به نقل‌قول مستقیم",
                "جستجوی آنلاین در فهرست منابع رسمی و آکادمیک مجاز (قوانین رسمی و نشریات علمی) و فیلتر منابع نامعتبر",
                "نمایه پوشه‌های اختصاصی (کتب حقوقی، مقالات، آرای دادگاه‌ها، قوانین و مقررات، پایان‌نامه‌ها و پژوهش‌های شخصی)",
                "پایش خودکار سلسله‌مراتب منابع حقوقی و کشف تعارض قوانین، رویه قضایی و دکترین",
                "تفکیک شفاف شواهد مستند از استنباط‌های تحلیلی مدل با نشانه الزامی ⚠️ استنباط تحلیلی هوش مصنوعی:",
                "ثبت و نمایش مسیر تحقیق (گزارش ممیزی) و ترسیم گراف شواهد و مستندات",
                "شبیه‌ساز رویه قضایی و خروجی چندمنظوره علمی ورد و پی‌دی‌اف"
            ],
            example: "مثلاً: «آیا ودیعه در حقوق ایران عقدی عینی است یا رضایی؟» با ثبت و ممیزی کامل گام‌ها.",
            analogy: "یک پژوهشگر فوق‌تخصصی حقوق که تمام مراحل استخراج، مدارک کتابخانه‌ای و مسیر استدلال را قابل ردیابی و ممیزی رسمی می‌سازد."
        },
        helpTitle: "آشنایی با حالت‌های عملیاتی",
        close: "بستن"
    },
    errors: {
        sessionInit: "خطا در برقراری نشست امن.",
        fileProcessError: "خطای بحرانی در پردازش سند بارگذاری شده.",
        fileProcessMessage: "فرمت فایل پشتیبانی نمی‌شود یا داده‌ها مخدوش هستند.",
        sendMessage: "ارسال پیام با خطا مواجه شد.",
        generic: "خطای غیرمنتظره‌ای رخ داد. مجدداً تلاش کنید.",
        quotaExceeded: "سهمیه استدلال روزانه به پایان رسیده است. لطفاً ارتقا دهید یا فردا تلاش کنید.",
        articleNotFoundForCorrection: "مقاله مورد نظر در متن فعلی یافت نشد.",
        articleTitleMissing: "عنوان مقاله برای تحلیل الزامی است.",
        apiKeyMissing: "کلید دسترسی API یافت نشد یا نامعتبر است. لطفاً برای ادامه، یک کلید API معتبر انتخاب کنید."
    },
    status: {
        responseModeNotice: "حالت فعلی {currentMode} است. برای دیدگاه متفاوت، می‌توانید به حالت {otherMode} تغییر وضعیت دهید.",
        relatedTopicsTitle: "حوزه‌های راهبردی مرتبط",
        followUpActions: "ادامه‌های تحلیلی پیشنهادی",
        analyzeComparatively: "انجام تحلیل تطبیقی",
        critiqueArgument: "اعمال نقد دیالکتیکی",
        analyzeLegislativeIntent: "تحلیل اراده قانون‌گذار",
        analyzeDomestically: "تحقیق حقوقی در قوانین داخلی",
        deepAnalysis: "آغاز بسط دکترینال عمیق",
        toolSuggestion: "پیشنهاد هوش مصنوعی: استفاده از یک ابزار تخصصی ممکن است مؤثرتر باشد.",
        switchTo: "تغییر به",
        stopGenerating: "توقف فرآیند استدلال",
        copyTextAction: "کپی متن",
        copiedTextAction: "متن کپی شد",
        copyMarkdownAction: "کپی منبع (MD)",
        copiedMarkdownAction: "منبع کپی شد",
        shareAction: "اشتراک‌گذاری تحلیل",
        deleteAction: "حذف پیام",
        expand: "بسط دکترینال",
        simplify: "خلاصه‌سازی ترکیبی",
        deepAnswer: "استدلال با دقت فوق‌العاده",
        researchThisText: "تحلیل بر پایه این سند",
        compareThisText: "یافتن هنجارهای متعارض",
        refineThisText: "اصلاح لحن علمی",
        detailedDiscussion: "بحث دکترینال مفصل",
        comparativeDiscussion: "تحلیل فقهی-حقوقی تطبیقی",
        knowledgeBaseTitle: "مخزن دانش شخصی",
        knowledgeBaseDescription: "دسترسی به اسناد خصوصی شما برای استدلال مبتنی بر زمینه.",
        knowledgeBaseUploadButton: "یکپارچه‌سازی اسناد جدید",
        knowledgeBaseActiveFiles: "منابع فعال کتابخانه",
        knowledgeBaseSelectAll: "فعال‌سازی همه منابع",
        knowledgeBaseDeselectAll: "غیرفعال‌سازی همه منابع",
        fileAnalyzing: "در حال استخراج محتوا و تحلیل هوشمند فایل...",
        searchInKnowledgeBase: "جستجو در مخزن دانش",
        searchInKnowledgeBaseLabel: "استفاده از کتابخانه شخصی (ادله با اولویت بالا)",
        upgradeToAgent: "ارتقا به عامل خودمختار",
        selectAgent: "انتخاب واحد استدلال تخصصی",
        directivesFollowed: "فرمان‌های دائمی اعمال شدند",
        guideNatureLabel: "ماهیت وجودی",
        guideDistinctionLabel: "تمایز عملیاتی",
        guideExampleLabel: "نمونه کاربردی",
        knowledgeBaseManager: {
            selectSource: "برای شروع پژوهش متمرکز، یک منبع را از لیست انتخاب کنید.",
            summary: "خلاصه تحلیلی",
            keyTopics: "موضوعات کلیدی",
            suggestedQuestions: "سوالات پیشنهادی",
            chatPlaceholder: "سوالی در مورد این منبع بپرسید...",
            sourcesTitle: "منابع من",
            analyzingSource: "در حال تحلیل...",
            sourceIsEmpty: "به نظر می‌رسد این منبع خالی است یا قابل خواندن نیست.",
            askAboutSource: "گفتگو در مورد این منبع"
        },
        caseArchive: {
            title: "آرشیو تحلیلی پرونده‌ها",
            description: "ذخیره‌سازی امن و شناسایی الگوهای متقاطع در پرونده‌ها.",
            createNew: "ایجاد پرونده جدید",
            existingCases: "آرشیوهای فعلی",
            noCases: "پرونده‌ای یافت نشد.",
            documents: "سند پشتیبان",
            confirmDelete: "آیا از حذف کامل این پرونده اطمینان دارید؟",
            backToDashboard: "بازگشت به پیشخوان",
            addDocuments: "پیوست اسناد",
            actions: "اقدامات خودکار پرونده",
            customRequestTitle: "پرسش مستقیم از پرونده",
            customRequestPlaceholder: "مثلاً: تناقضات موجود در اظهارات اصلی را شناسایی کن...",
            sendAction: "اجرای پرسش"
        },
        researchArchive: {
            title: "بانک فیش‌های پژوهشی و ادبیات تحقیق",
            description: "ذخیره، دسته‌بندی موضوعی و استخراج فیش‌های تحقیقاتی از منابع علمی و دکترین حقوقی.",
            createNew: "ایجاد پروژه پژوهشی جدید",
            existingCases: "پروژه‌های پژوهشی فعلی",
            noCases: "پروژه پژوهشی یافت نشد.",
            documents: "منبع علمی / فیش",
            confirmDelete: "آیا از حذف کامل این پروژه پژوهشی اطمینان دارید؟",
            backToDashboard: "بازگشت به پیشخوان پژوهش",
            addDocuments: "پیوست منابع پژوهشی",
            actions: "اقدامات تخصصی پژوهش و فیش‌برداری",
            customRequestTitle: "پرسش مستقیم از منابع پژوهش",
            customRequestPlaceholder: "مثلاً: نظریه‌های محوری پیرامون این چالش را با هم تلفیق کن...",
            sendAction: "اجرای پرسش پژوهشی"
        },
        download: {
            word: "خروجی DOCX",
            pdf: "خروجی PDF",
            report: "دانلود گزارش تحلیلی"
        },
        publicationAssistant: {
            analysisReport: "گزارش انطباق با مجله",
            autoCorrect: "اصلاح خودکار فنی",
            download: { report: "دانلود تحلیل نهایی" },
            finalReviewTitle: "بازبینی نهایی علمی",
            editTextPlaceholder: "متن مقاله را اینجا اصلاح کنید...",
            revisionInstructionsLabel: "دستورالعمل‌های بازبینی",
            revisionInstructionsPlaceholder: "موارد مورد نظر برای اصلاح بیشتر را ذکر کنید...",
            requestFurtherRevisions: "درخواست بازبینی خاص",
            finalizeAndApprove: "تأیید نهایی دست‌نوشته",
            finalizedArticleTitle: "اثر علمی نهایی شده",
            awaitingRevisionPrompt: "در انتظار ورودی بازبینی پژوهشگر...",
            submitRevisionButton: "ارسال متن بازبینی شده",
            verificationReportTitle: "گزارش اعتبارسنجی اصالت",
            wizard: {
                selectWorkType: "انتخاب قالب علمی",
                selectWorkTypeDesc: "قالب مورد نظر برای پژوهش خود را انتخاب کنید.",
                domesticArticle: "مقاله مجله داخلی",
                internationalArticle: "مقاله علمی بین‌المللی",
                provideArticleDetails: "جزئیات محتوای علمی",
                provideArticleDetailsDesc: "راهنمای مجله و پیش‌نویس خود را ارائه دهید.",
                journalUrlLabel: "نشانی اینترنتی یا متن راهنمای مجله",
                journalUrlPlaceholder: "نشانی راهنمای نویسندگان مجله را اینجا وارد کنید...",
                articleTextLabel: "متن پیش‌نویس مقاله",
                articleTextPlaceholder: "متن فعلی مقاله خود را اینجا وارد کنید...",
                back: "مرحله قبل",
                startAnalysis: "آغاز تحلیل انطباق",
                step: "مرحله",
                of: "از"
            }
        },
        peerReview: {
            awaitingRevisionPrompt: "در انتظار پاسخ‌های بازبینی نقادانه...",
            submitRevisionButton: "ارسال دفاعیه نهایی",
            verificationReportTitle: "گزارش اصالت داوری"
        },
        suggestedTopicsTitle: "موضوعات پیشنهادی با ضریب تأثیر بالا",
        refineTopic: "اصلاح دامنه دکترینال",
        selectAndContinue: "انتخاب این موضوع",
        suggestedQuestionsTitle: "سوالات شفاف‌ساز و کلیدی حقوقی",
        multimediaAnalysis: {
            title: "تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی",
            uploadPrompt: "تحلیل اسناد مکتوب، پیاده‌سازی و کالبدشکافی فایل‌های صوتی و تصویری دادرسی و تعامل صوتی زنده در تالارهای دیوان آوای خِرَدیار.",
            mediaTypeAudio: "ادله صوتی",
            mediaTypeVideo: "ادله تصویری",
            dropzone: "سند مکتوب (PDF/DOCX/TXT)، فایل صوتی، ویدئویی یا تصویر مدرک را اینجا رها کنید",
            transcribingTitle: "پیاده‌سازی دقیق گفتار به متن (رسمی و زمان‌بندی‌شده)",
            transcribingText: "تبدیل محتوای صوتی/تصویری به متن حقوقی با تفکیک گویندگان و برچسب‌های زمانی ثانیه‌ای...",
            analysisSelectionTitle: "پروفایل تخصصی تحلیل و کالبدشکافی ادله",
            analysisTypes: {
                'summary': { title: "خلاصه جامع وقایع پرونده", description: "استخراج رویدادهای کلیدی، ادعاها، اقرارها و هویت دقیق اشخاص حاضر در پرونده یا مکالمه." },
                'admissions': { title: "استخراج اقرار، ادعاها و تعهدات", description: "شناسایی اقرارهای صریح و ضمنی، پذیرش دین، قبول مسئولیت و بررسی حجیت شرعی و قانونی اقرار." },
                'contradictions': { title: "ارزیابی شهادت و کشف تناقضات", description: "ردیابی تناقض‌گویی در اظهارات، لغزش‌های کلامی، اثرپذیری از پرسش‌های تلقینی و بررسی وثاقت گواهان." },
                'timeline': { title: "بازسازی گاه‌شمار وقایع و خط سیر ماجرا", description: "ترسیم توالی زمانی دقیق رخدادها، انطباق ادعای عدم حضور در صحنه و آزمون امکان عقلی سناریو." },
                'voice_stress': { title: "سنجش استرس کلامی، اکراه و اراده باطنی", description: "تحلیل مکث‌های غیرعادی، اضطراب لحن، کشف نشانه‌های اکراه و اجبار و احراز قصد واقعی طرفین (ماده ۱۹۰ ق.م)." },
                'deepfake_forensics': { title: "ممیزی اصالت فنی، برش و کشف دستکاری", description: "بررسی اصالت متن، تصویر و سیگنال صوتی، تغییرات نویز محیطی، علائم شبیه‌سازی با هوش مصنوعی و زنجیره اصالت دلیل." },
                'full_adjudication': { title: "دادرسی ماهوی ۹ مرحله‌ای خِرَدیار", description: "اجرای کامل بخش الف (پاسخ مستند و ادله) و بخش ب (تحلیل هوشمند و دادرسی ماهوی) با عمیق‌ترین استدلال دکتری." }
            },
            runAnalysisBtn: "اجرای تحلیل فوق‌تخصصی ادله",
            analyzingTitle: "انجام تحلیل عمیق و کالبدشکافی ادله مکتوب و چندرسانه‌ای",
            analyzingText: "نقشه‌برداری از مفاهیم حقوقی، تطبیق با موازین ادله اثبات دعوا و تدوین گزارش رسمی...",
            analysisReportTitle: "گزارش نهایی کارشناسی ادله مکتوب، چندرسانه‌ای و دادرسی",
            startOver: "بررسی سند یا رسانه جدید",
            analyzeAgain: "اجرای پروفایل تحلیلی دیگر",
            unsupportedFile: "فرمت فایل پشتیبانی نمی‌شود. لطفاً فایل متنی (PDF, DOCX, TXT)، صوتی یا تصویری معتبر بارگذاری کنید.",
            transcriptionError: "خطای پردازش در موتور پیاده‌سازی صوتی.",
            analysisError: "خطا در موتور استدلال چندوجهی و استخراج ادله.",
            downloadWord: "خروجی به ورد (.docx)",
            downloadPdf: "خروجی به پی‌دی‌اف قضایی",
            modes: {
                fast: { title: "بررسی سریع قضایی", description: "استخراج فوری محورهای اصلی، اقاریر و نکات کلیدی." },
                full: { title: "کالبدشکافی کامل دکتری", description: "تحلیل استدلالی چندلایه، تطبیق با ادله اثبات دعوا، سنجش اعتبار قضایی و راهبرد دفاعی." }
            },
            progress: {
                uploading: "در حال انتقال داده‌های پرونده/رسانه...",
                chunking: "پردازش متن و طیف صوتی/بصری...",
                processing: "استنتاج هوش مصنوعی چندوجهی...",
                assembling: "تنظیم ماتریس ادله و تناقضات...",
                analyzing: "نهایی‌سازی گزارش رسمی دادرسی..."
            },
            stopProcessing: "توقف تحلیل"
        }
    },
    navigation: {
        back: "بازگشت",
        forward: "جلو",
        noPreviousHistory: "پایان تاریخچه",
        noForwardHistory: "آخرین وضعیت"
    },
    chatContent: faChatContent
};

export const siteContent: Record<Language, LanguageContent> = {
    en: enContent,
    fa: faContent
};
