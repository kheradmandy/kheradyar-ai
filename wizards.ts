import type { InteractiveStep, InteractiveStepOption } from './types';

// English and Persian options for Main Field of Study
export const enMainFieldOptions: readonly InteractiveStepOption[] = [
    { key: 'private_law', text: 'Private Law' },
    { key: 'criminal_law', text: 'Criminal Law and Criminology' },
    { key: 'public_law', text: 'Public Law' },
    { key: 'international_law', text: 'International Law' },
    { key: 'intellectual_property', text: 'Intellectual Property Law' }
];

export const faMainFieldOptions: readonly InteractiveStepOption[] = [
    { key: 'private_law', text: 'حقوق خصوصی' },
    { key: 'criminal_law', text: 'حقوق جزا و جرم‌شناسی' },
    { key: 'public_law', text: 'حقوق عمومی' },
    { key: 'international_law', text: 'حقوق بین‌الملل' },
    { key: 'intellectual_property', text: 'حقوق مالکیت فکری' }
];

// English and Persian options for Sub-Fields of Study, dependent on the Main Field
export const enSubFieldOptions: Record<string, readonly InteractiveStepOption[]> = {
    private_law: [
        { key: 'civil_law', text: 'Civil Law' },
        { key: 'commercial_law', text: 'Commercial Law' },
        { key: 'family_law', text: 'Family Law' }
    ],
    criminal_law: [
        { key: 'general_criminal_law', text: 'General Criminal Law' },
        { key: 'specific_criminal_law', text: 'Specific Criminal Law' },
        { key: 'criminal_procedure', text: 'Criminal Procedure' }
    ],
    public_law: [
        { key: 'constitutional_law', text: 'Constitutional Law' },
        { key: 'administrative_law', text: 'Administrative Law' },
        { key: 'financial_law', text: 'Financial Law' }
    ],
    international_law: [
        { key: 'public_international_law', text: 'Public International Law' },
        { key: 'private_international_law', text: 'Private International Law' },
        { key: 'international_trade_law', text: 'International Trade Law' }
    ],
    intellectual_property: [
        { key: 'patent_law', text: 'Patent Law' },
        { key: 'copyright_law', text: 'Copyright Law' },
        { key: 'trademark_law', text: 'Trademark Law' }
    ]
};

export const faSubFieldOptions: Record<string, readonly InteractiveStepOption[]> = {
    private_law: [
        { key: 'civil_law', text: 'حقوق مدنی' },
        { key: 'commercial_law', text: 'حقوق تجارت' },
        { key: 'family_law', text: 'حقوق خانواده' }
    ],
    criminal_law: [
        { key: 'general_criminal_law', text: 'حقوق جزای عمومی' },
        { key: 'specific_criminal_law', text: 'حقوق جزای اختصاصی' },
        { key: 'criminal_procedure', text: 'آیین دادرسی کیفری' }
    ],
    public_law: [
        { key: 'constitutional_law', text: 'حقوق اساسی' },
        { key: 'administrative_law', text: 'حقوق اداری' },
        { key: 'financial_law', text: 'حقوق مالی' }
    ],
    international_law: [
        { key: 'public_international_law', text: 'حقوق بین‌الملل عمومی' },
        { key: 'private_international_law', text: 'حقوق بین‌الملل خصوصی' },
        { key: 'international_trade_law', text: 'حقوق تجارت بین‌الملل' }
    ],
    intellectual_property: [
        { key: 'patent_law', text: 'حقوق ثبت اختراع' },
        { key: 'copyright_law', text: 'حقوق کپی‌رایت' },
        { key: 'trademark_law', text: 'حقوق علائم تجاری' }
    ]
};

// Helper for generating year options
const generateYearOptions = (startYear: number, endYear: number): readonly InteractiveStepOption[] => {
    const options: InteractiveStepOption[] = [];
    for (let i = endYear; i >= startYear; i--) {
        options.push({ key: i.toString(), text: i.toString() });
    }
    return options;
};

// Year and Month Options for Calculators
export const faYearOptions: readonly InteractiveStepOption[] = generateYearOptions(1370, 1405);
export const enYearOptions: readonly InteractiveStepOption[] = faYearOptions;

export const faPersianMonthOptions: readonly InteractiveStepOption[] = [
    { key: '1', text: 'فروردین' }, { key: '2', text: 'اردیبهشت' }, { key: '3', text: 'خرداد' },
    { key: '4', text: 'تیر' }, { key: '5', text: 'مرداد' }, { key: '6', text: 'شهریور' },
    { key: '7', text: 'مهر' }, { key: '8', text: 'آبان' }, { key: '9', text: 'آذر' },
    { key: '10', text: 'دی' }, { key: '11', text: 'بهمن' }, { key: '12', text: 'اسفند' }
];

export const enPersianMonthOptions: readonly InteractiveStepOption[] = [
    { key: '1', text: 'Farvardin' }, { key: '2', text: 'Ordibehesht' }, { key: '3', text: 'Khordad' },
    { key: '4', text: 'Tir' }, { key: '5', text: 'Mordad' }, { key: '6', text: 'Shahrivar' },
    { key: '7', text: 'Mehr' }, { key: '8', text: 'Aban' }, { key: '9', text: 'Azar' },
    { key: '10', text: 'Dey' }, { key: '11', text: 'Bahman' }, { key: '12', text: 'Esfand' }
];


// --- START OF ALL INTERACTIVE STEPS ---
// They are defined here to avoid circular dependencies and keep types clean.
// They are used by `content.ts`.

// --- WIZARD STEP DEFINITIONS ---

export const faCreateCaseSteps: readonly InteractiveStep[] = [
    { id: 'caseName', question: 'نام پرونده', inputType: 'text', placeholder: 'مثال: پرونده موکل آقای رضایی' },
    { id: 'caseFiles', question: 'اسناد پرونده', inputType: 'textarea', allowMultiple: true, description: 'اسناد مربوط به این پرونده را بارگذاری کنید.' }
];
export const enCreateCaseSteps: readonly InteractiveStep[] = [
    { id: 'caseName', question: 'Case Name', inputType: 'text', placeholder: 'e.g., Client Mr. Rezaei\'s Case' },
    { id: 'caseFiles', question: 'Case Documents', inputType: 'textarea', allowMultiple: true, description: 'Upload documents related to this case.' }
];

export const faCreateResearchSteps: readonly InteractiveStep[] = [
    { id: 'caseName', question: 'نام پروژه پژوهشی', inputType: 'text', placeholder: 'مثال: پژوهش مسئولیت مدنی هوش مصنوعی' },
    { id: 'caseFiles', question: 'منابع علمی و اسناد', inputType: 'textarea', allowMultiple: true, description: 'منابع علمی، مقالات یا کتب مربوط به این تحقیق را بارگذاری کنید.' }
];
export const enCreateResearchSteps: readonly InteractiveStep[] = [
    { id: 'caseName', question: 'Research Project Name', inputType: 'text', placeholder: 'e.g., Civil Liability of AI Research' },
    { id: 'caseFiles', question: 'Research Sources & Documents', inputType: 'textarea', allowMultiple: true, description: 'Upload academic resources, articles, or books related to this research.' }
];

// Contemporary & Emerging Issues Options
export const faContemporaryIssuesOptions: readonly InteractiveStepOption[] = [
    { key: 'ai_and_law', text: 'هوش مصنوعی، داده‌های کلان و الگوریتم‌های حقوقی' },
    { key: 'smart_contracts', text: 'قراردادهای هوشمند و فناوری بلاکچین' },
    { key: 'digital_assets', text: 'دارایی‌های دیجیتال، رمزارزها و متاورس' },
    { key: 'privacy_data_protection', text: 'حریم خصوصی، امنیت سایبری و حفاظت از داده‌ها' },
    { key: 'cybercrime', text: 'جرایم سایبری نوین، کلاهبرداری‌های فین‌تک و جعل عمیق' },
    { key: 'climate_and_energy', text: 'تغییرات اقلیمی، انرژی‌های تجدیدپذیر و حقوق محیط زیست' },
    { key: 'biotech_and_bioethics', text: 'زیست‌فناوری، مهندسی ژنتیک و اخلاق زیستی پزشکی' },
    { key: 'sanctions_and_trade', text: 'تحریم‌های اقتصادی بین‌المللی و ریسک‌های ژئوپلیتیک تجاری' },
    { key: 'platform_economy', text: 'اقتصاد پلتفرمی، پلتفرم‌های دیجیتال و حقوق رقابت' },
    { key: 'generative_ai_ip', text: 'حقوق مالکیت فکری آثار تولیدشده با هوش مصنوعی مولد' },
    { key: 'odr_and_digital_courts', text: 'حل‌وفصل آنلاین اختلافات (ODR) و دادگاه‌های دیجیتال' }
];

export const enContemporaryIssuesOptions: readonly InteractiveStepOption[] = [
    { key: 'ai_and_law', text: 'Artificial Intelligence, Big Data & Legal Algorithms' },
    { key: 'smart_contracts', text: 'Smart Contracts & Blockchain Technology' },
    { key: 'digital_assets', text: 'Digital Assets, Cryptocurrencies & Metaverse' },
    { key: 'privacy_data_protection', text: 'Privacy, Cybersecurity & Data Protection (GDPR)' },
    { key: 'cybercrime', text: 'Modern Cybercrime, Fintech Fraud & Deepfakes' },
    { key: 'climate_and_energy', text: 'Climate Change, Renewable Energy & Environmental Law' },
    { key: 'biotech_and_bioethics', text: 'Biotechnology, Genetic Engineering & Bioethics' },
    { key: 'sanctions_and_trade', text: 'International Economic Sanctions & Geopolitical Risks' },
    { key: 'platform_economy', text: 'Platform Economy, Digital Marketplaces & Antitrust' },
    { key: 'generative_ai_ip', text: 'Intellectual Property of Generative AI Works' },
    { key: 'odr_and_digital_courts', text: 'Online Dispute Resolution (ODR) & Digital Courts' }
];

// Legal Theory Options
export const faLegalTheoryOptions: readonly InteractiveStepOption[] = [
    { key: 'autonomy_of_will', text: 'نظریه اصالت فرد و حاکمیت اراده' },
    { key: 'distributive_justice', text: 'نظریه عدالت توزیعی و عدالت معاوضی' },
    { key: 'risk_theory', text: 'نظریه خطر و تضمین حق در مسئولیت مدنی' },
    { key: 'law_and_economics', text: 'نظریه تحلیل اقتصادی حقوق (Law & Economics)' },
    { key: 'legal_positivism', text: 'مکتب اثبات‌گرایی و پوزیتیویسم حقوقی' },
    { key: 'natural_law', text: 'مکتب حقوق طبیعی و مبانی بنیادین حقوق بشر' },
    { key: 'critical_legal_studies', text: 'مطالعات انتقادی حقوق (CLS) و برابری ساختاری' },
    { key: 'teleological_interpretation', text: 'نظریه تفسیر غایت‌شناسانه و واقع‌گرایی حقوقی' },
    { key: 'public_order_policy', text: 'نظریه نظم عمومی، منفعت عمومی و موازنه حقوق' },
    { key: 'proportionality_principle', text: 'اصل تناسب و موازنه منافع در دادرسی منصفانه' },
    { key: 'jurisprudential_maxims', text: 'قواعد فقهی تطبیقی (لاضرر، استصحاب، تسلیط، اقدام)' }
];

export const enLegalTheoryOptions: readonly InteractiveStepOption[] = [
    { key: 'autonomy_of_will', text: 'Autonomy of Will & Freedom of Contract' },
    { key: 'distributive_justice', text: 'Distributive & Commutative Justice' },
    { key: 'risk_theory', text: 'Risk Theory & Strict Liability' },
    { key: 'law_and_economics', text: 'Economic Analysis of Law (Law & Economics)' },
    { key: 'legal_positivism', text: 'Legal Positivism' },
    { key: 'natural_law', text: 'Natural Law & Fundamental Human Rights' },
    { key: 'critical_legal_studies', text: 'Critical Legal Studies (CLS)' },
    { key: 'teleological_interpretation', text: 'Teleological Interpretation & Legal Realism' },
    { key: 'public_order_policy', text: 'Public Policy, Public Order & Interest Balancing' },
    { key: 'proportionality_principle', text: 'Proportionality Principle & Fair Trial Standards' },
    { key: 'jurisprudential_maxims', text: 'Comparative Jurisprudential Doctrines' }
];

export const faFindTopicSteps: readonly InteractiveStep[] = [
    { id: 'mainField', question: '۱. حوزه اصلی حقوقی', inputType: 'options', options: faMainFieldOptions },
    { id: 'subField', question: '۲. حوزه فرعی تخصصی', inputType: 'options', allowMultiple: true, showIf: { stepId: 'mainField', answerKey: [] } },
    { id: 'contemporaryIssues', question: '۳. مسائل معاصر، نوظهور و چالش‌برانگیز', inputType: 'options', allowMultiple: true, options: faContemporaryIssuesOptions, showIf: { stepId: 'subField', answerKey: [] } },
    { id: 'legalTheory', question: '۴. مکاتب و نظریه‌های حقوقی پشتیبان', inputType: 'options', allowMultiple: true, options: faLegalTheoryOptions, showIf: { stepId: 'subField', answerKey: [] } },
    { 
        id: 'targetOutput', 
        question: '۵. مقطع و هدف آکادمیک پژوهش', 
        inputType: 'options', 
        options: [
            { key: 'phd_dissertation', text: 'رساله دکتری تخصصی حقوق و تدوین پروپوزال جامع' },
            { key: 'isc_grade_a', text: 'مقاله علمی ـ پژوهشی معتبر (رتبه الف وزارت علوم / ISC)' },
            { key: 'isi_scopus_q1', text: 'مقاله بین‌المللی با نمایه ISI / Scopus Q1' },
            { key: 'postdoc_monograph', text: 'پژوهش پسا‌دکتری و تألیف کتاب مرجع دکترینال' }
        ],
        showIf: { stepId: 'mainField', answerKey: [] }
    },
    { id: 'keywords', question: '۶. کلمات کلیدی، قلمرو موضوعی و تشریح دغدغه پژوهشی', inputType: 'textarea', placeholder: 'کلمات کلیدی، مسأله یا دغدغه پژوهشی خود را تشریح کنید (مثلاً: مسئولیت مدنی دارندگان سامانه‌های هوش مصنوعی، مقایسه حقوق ایران با مقررات اتحادیه اروپا)...', showIf: { stepId: 'mainField', answerKey: [] } }
];
export const enFindTopicSteps: readonly InteractiveStep[] = [
    { id: 'mainField', question: '1. Main Field of Law', inputType: 'options', options: enMainFieldOptions },
    { id: 'subField', question: '2. Specialized Sub-Field', inputType: 'options', allowMultiple: true, showIf: { stepId: 'mainField', answerKey: [] } },
    { id: 'contemporaryIssues', question: '3. Contemporary & Emerging Legal Issues', inputType: 'options', allowMultiple: true, options: enContemporaryIssuesOptions, showIf: { stepId: 'subField', answerKey: [] } },
    { id: 'legalTheory', question: '4. Supporting Legal Doctrines & Theories', inputType: 'options', allowMultiple: true, options: enLegalTheoryOptions, showIf: { stepId: 'subField', answerKey: [] } },
    { 
        id: 'targetOutput', 
        question: '5. Academic Objective & Output Target', 
        inputType: 'options', 
        options: [
            { key: 'phd_dissertation', text: 'Doctoral Dissertation & Formal Research Proposal' },
            { key: 'isc_grade_a', text: 'Accredited Scientific Research Paper (Ministry of Science / ISC)' },
            { key: 'isi_scopus_q1', text: 'International Peer-Reviewed Paper (ISI / Scopus Q1)' },
            { key: 'postdoc_monograph', text: 'Postdoctoral Treatise & Doctrinal Reference Monograph' }
        ],
        showIf: { stepId: 'mainField', answerKey: [] }
    },
    { id: 'keywords', question: '6. Keywords, Jurisdictional Scope & Research Inquiry', inputType: 'textarea', placeholder: 'Enter keywords, core dilemmas, or specific concepts (e.g., civil liability of AI operators under comparative law)...', showIf: { stepId: 'mainField', answerKey: [] } }
];

// --- NEW WIZARDS FOR INTEGRATED TOOLS ---
export const faMainLegalResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'researchField',
        question: '۱. حوزه اصلی حقوقی مورد پژوهش کدام است؟',
        inputType: 'options',
        options: faMainFieldOptions
    },
    {
        id: 'researchFocus',
        question: '۲. محورهای تحلیلی و منابع اولویت‌دار در پژوهش کدامند؟',
        description: 'جستجوگر زنده گزینه‌های تخصصی متناسب با حوزه منتخب را نیز پیشنهاد می‌دهد.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'statutory_hierarchy', text: 'تطبیق سلسله‌مراتب هنجارها (قانون اساسی، قوانین خاص، آیین‌نامه‌ها و نسخ ضمنی)' },
            { key: 'supreme_precedents', text: 'بررسی آرای وحدت رویه دیوان عالی کشور و دیوان عدالت اداری' },
            { key: 'doctrinal_critique', text: 'تحلیل و نقد نظریات دکترین برجسته حقوق و مبانی فقهی' },
            { key: 'comparative_treaties', text: 'تطبیق با معاهدات بین‌المللی و نظام‌های حقوقی تطبیقی' },
            { key: 'enforcement_remedies', text: 'واکاوی ضمانت‌اجراها، خسارات و موانع اجرایی در عمل' }
        ]
    },
    {
        id: 'researchDeliverable',
        question: '۳. قالب و هدف خروجی پژوهش را انتخاب کنید:',
        inputType: 'options',
        options: [
            { key: 'doctoral_memo', text: 'رساله و یادداشت تحلیلی جامع در تراز دکتری با استنادهای کامل' },
            { key: 'normative_conflict', text: 'گزارش حل تعارض قوانین، ابهامات تقنینی و تفسیر رسمی' },
            { key: 'litigation_doctrine', text: 'مبانی نظری و قانونی جهت بهره‌برداری مستقیم در لایحه یا رأی' }
        ]
    },
    {
        id: 'query',
        question: '۴. پرسش دقیق حقوقی، مواد قانونی مورد تردید یا فایل‌های مرتبط را وارد نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'موضوع حقوقی، مواد قانونی محل اختلاف یا پرسش تخصصی خود را شرح دهید و در صورت نیاز مستندات را پیوست کنید...',
        description: 'می‌توانید قوانین، لوایح، آرا یا مقالات مرجع را نیز بارگذاری نمایید.'
    }
];
export const enMainLegalResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'researchField',
        question: '1. Select the Primary Legal Field for Research:',
        inputType: 'options',
        options: enMainFieldOptions
    },
    {
        id: 'researchFocus',
        question: '2. Priority Analytical Axes & Normative Focus:',
        description: 'Live search will also surface specialized sub-issues tailored to your selected field.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'statutory_hierarchy', text: 'Norm Hierarchy Audit (Constitutional Supremacy, Statutes, Bylaws & Implicit Repeals)' },
            { key: 'supreme_precedents', text: 'Binding Supreme Court & Appellate Precedent Synthesis' },
            { key: 'doctrinal_critique', text: 'Scholarly Doctrine Critique & Philosophical Foundations' },
            { key: 'comparative_treaties', text: 'Cross-Border Conventions & Comparative Jurisprudence' },
            { key: 'enforcement_remedies', text: 'Remedies, Sanctions & Practical Enforcement Barriers' }
        ]
    },
    {
        id: 'researchDeliverable',
        question: '3. Select Target Research Output Format:',
        inputType: 'options',
        options: [
            { key: 'doctoral_memo', text: 'Exhaustive Doctoral Legal Memorandum with Pinpoint Citations' },
            { key: 'normative_conflict', text: 'Statutory Conflict Resolution & Hermeneutic Audit Report' },
            { key: 'litigation_doctrine', text: 'Authoritative Doctrinal Basis for Court Briefs or Opinions' }
        ]
    },
    {
        id: 'query',
        question: '4. Enter Your Detailed Legal Question or Attach Supporting Records:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe the legal dilemma, statutory articles at issue, or research query in detail...',
        description: 'You may also attach statutes, pleadings, rulings, or scholarly drafts.'
    }
];

export const faJudicialResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'courtForum',
        question: '۱. مرجع قضایی و قلمرو دادرسی مورد نظر کدام است؟',
        inputType: 'options',
        options: [
            { key: 'civil_general', text: 'محاکم عمومی حقوقی (بدوی و تجدیدنظر)' },
            { key: 'criminal_courts', text: 'دادسراها و محاکم کیفری یک و دو و انقلاب' },
            { key: 'supreme_court', text: 'دیوان عالی کشور (آرای وحدت رویه، اصراری و فرجام‌خواهی)' },
            { key: 'admin_justice', text: 'دیوان عدالت اداری (هیئت عمومی و شعب تجدیدنظر)' },
            { key: 'commercial_arbitration', text: 'مراجع داوری داخلی/بین‌المللی و دعاوی بازرگانی' },
            { key: 'family_special', text: 'محاکم خانواده و مراجع اختصاصی (کار، مالیات، ثبت)' }
        ]
    },
    {
        id: 'precedentIssue',
        question: '۲. محور اختلاف رویه‌ای یا ایراد قضایی کدام است؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'jurisdiction_standing', text: 'صلاحیت ذاتی و محلی، اهلیت، ذی‌نفعی و ایرادات شکلی' },
            { key: 'evidentiary_burden', text: 'بار اثبات دعوا، تعارض ادله، کارشناسی و اعتبار اسناد رسمی/عادی' },
            { key: 'contractual_remedies', text: 'بطلان، فسخ، انفساخ، خسارت قراردادی و تأخیر تأدیه' },
            { key: 'cassation_reversal', text: 'جهات نقض آرا، اعاده دادرسی و تعارض آرای شعب' },
            { key: 'enforcement_stay', text: 'تشریفات اجرای احکام، توقیف اموال، دستور موقت و ثالث اجرایی' }
        ]
    },
    {
        id: 'precedentDepth',
        question: '۳. کانون تمرکز در واکاوی رویه قضایی چیست؟',
        inputType: 'options',
        options: [
            { key: 'binding_uniformity', text: 'آرای وحدت رویه لازم‌الاتباع و نظریات مشورتی معتبر' },
            { key: 'prevailing_practice', text: 'تمایل عملی و رویه غالب شعب بدوی و تجدیدنظر در صدور رأی' },
            { key: 'split_resolution', text: 'تحلیل آرای متعارض محاکم و راهکار اقناع قاضی رسیدگی‌کننده' }
        ]
    },
    {
        id: 'query',
        question: '۴. موضوع پرونده، شماره/مفاد رأی محل تردید یا فایل‌های دادنامه را وارد کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'خلاصه موضوع دعوا، پرسش رویه‌ای یا متن آرای مورد نظر را بنویسید یا فایل را پیوست کنید...'
    }
];

export const enJudicialResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'courtForum',
        question: '1. Select the Target Judicial Forum & Proceeding Tier:',
        inputType: 'options',
        options: [
            { key: 'civil_general', text: 'Civil Trial & Appellate Courts' },
            { key: 'criminal_courts', text: 'Criminal Courts & Prosecutorial Tribunals' },
            { key: 'supreme_court', text: 'Supreme Court / Court of Cassation (Binding Precedents)' },
            { key: 'admin_justice', text: 'Administrative Justice Tribunals & Judicial Review' },
            { key: 'commercial_arbitration', text: 'Commercial Courts & Arbitral Tribunals' },
            { key: 'family_special', text: 'Family Courts & Specialized Boards (Labor, Tax, Registry)' }
        ]
    },
    {
        id: 'precedentIssue',
        question: '2. Core Procedural or Substantive Precedent Axis:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'jurisdiction_standing', text: 'Subject-Matter / Territorial Jurisdiction, Standing & Threshold Motions' },
            { key: 'evidentiary_burden', text: 'Burden of Proof, Documentary Weight, Expert Reports & Admissibility' },
            { key: 'contractual_remedies', text: 'Nullity, Rescission, Liquidated Damages & Statutory Interest' },
            { key: 'cassation_reversal', text: 'Appellate Reversal Grounds, Extraordinary Review & Circuit Splits' },
            { key: 'enforcement_stay', text: 'Judgment Execution, Asset Attachment, Stays & Third-Party Claims' }
        ]
    },
    {
        id: 'precedentDepth',
        question: '3. Precedent Analysis Focus:',
        inputType: 'options',
        options: [
            { key: 'binding_uniformity', text: 'Binding Supreme Court Uniform Rulings & Advisory Opinions' },
            { key: 'prevailing_practice', text: 'Prevailing Trial & Appellate Bench Tendencies' },
            { key: 'split_resolution', text: 'Resolving Conflicting Precedents & Persuasive Advocacy Strategy' }
        ]
    },
    {
        id: 'query',
        question: '4. Enter Case Posture, Precedent Question, or Attach Court Rulings:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe the procedural posture, legal issue, or attach rulings/briefs for precedent analysis...'
    }
];

export const faTranslatorSteps: readonly InteractiveStep[] = [
    { 
        id: 'text_to_translate', 
        question: 'متن یا سند جهت ترجمه تخصصی و تحلیل متون حقوقی', 
        description: 'متن حقوقی، ماده قانونی یا گزیده‌ای از قرارداد یا اسناد بین‌المللی را وارد نمایید (ترجمه دقیق، اصطلاحات با منبع معتبر، و تحلیل حقوقی ارائه می‌شود).',
        inputType: 'textarea', 
        placeholder: 'متن حقوقی یا قانون خارجی را اینجا بنویسید یا پیست کنید...' 
    }
];
export const enTranslatorSteps: readonly InteractiveStep[] = [
    { 
        id: 'text_to_translate', 
        question: 'Text or Document for Specialized Legal Translation & Analysis', 
        description: 'Enter the legal text, statutory article, or upload documents for 3-stage translation, referenced terminology, and legal analysis.',
        inputType: 'textarea', 
        placeholder: 'Type or paste the foreign or domestic legal text here...' 
    }
];

export const faComparativeAnalysisSteps: readonly InteractiveStep[] = [
    {
        id: 'comparativeAxis',
        question: '۱. حوزه حقوقی اصلی موضوع مطالعه تطبیقی کدام است؟',
        inputType: 'options',
        options: faMainFieldOptions
    },
    { 
        id: 'jurisdictions', 
        question: '۲. مقایسه میان نظام حقوقی پایه و کدام نظام‌های حقوقی تطبیقی انجام شود؟', 
        description: 'مبنای تحلیل بر قلمرو اصلی منتخب حفظ شده و نظام‌های زیر با تفکیک دقیق در بخش تطبیقی بررسی می‌شوند.',
        inputType: 'options', 
        allowMultiple: true, 
        options: [
            { key: 'iran', text: 'حقوق موضوعه ایران' }, 
            { key: 'france', text: 'حقوق فرانسه (نظام رومی-ژرمنی)' }, 
            { key: 'germany', text: 'حقوق آلمان (BGB)' },
            { key: 'common_law', text: 'نظام کامن‌لا (انگلستان و ایالات متحده)' }, 
            { key: 'islamic_law', text: 'فقه امامیه و فقه مقارن مذاهب' },
            { key: 'eu_international', text: 'مقررات اتحادیه اروپا و کنوانسیون‌های بین‌المللی' },
            { key: 'other', text: 'سایر نظام‌های حقوقی' }
        ]
    },
    { 
        id: 'other_jurisdictions', 
        question: '۳. نام سایر نظام‌های حقوقی مورد نظر را وارد کنید:', 
        inputType: 'text', 
        placeholder: 'مثلاً: حقوق سوئیس، ژاپن، امارات (با ویرگول جدا کنید)',
        showIf: { stepId: 'jurisdictions', answerKey: ['other'] } 
    },
    {
        id: 'comparativeFocus',
        question: '۴. رویکرد و هدف اصلی تحلیل تطبیقی چیست؟',
        inputType: 'options',
        options: [
            { key: 'doctrine_statutes_matrix', text: 'ماتریس جامع اشتراکات و افتراقات دکترین، مواد قانونی و رویه قضایی' },
            { key: 'legislative_reform', text: 'استخراج راهکارهای اصلاح قانون و نوآوری تقنینی برای نظام داخلی' },
            { key: 'cross_border_litigation', text: 'تبیین تعارض قوانین و انتخاب نظام کارآمدتر در قرارداد/دعوای فرامرزی' }
        ]
    },
    {
        id: 'documents',
        question: '۵. مفهوم حقوقی مورد مقایسه، پرسش دقیق یا مستندات مرتبط را وارد/پیوست نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'مثلاً: مقایسه مفهوم «سبب» و تقصیر سنگین در مسئولیت مدنی، یا شرط تغییر اوضاع و احوال (Hardship)...'
    }
];
export const enComparativeAnalysisSteps: readonly InteractiveStep[] = [
    {
        id: 'comparativeAxis',
        question: '1. Select the Core Legal Domain for Comparative Study:',
        inputType: 'options',
        options: enMainFieldOptions
    },
    { 
        id: 'jurisdictions', 
        question: '2. Which Legal Traditions Should Be Compared Against the Primary Jurisdiction?', 
        description: 'Your active governing jurisdiction remains the analytical anchor while foreign systems are isolated cleanly.',
        inputType: 'options', 
        allowMultiple: true, 
        options: [
            { key: 'iran', text: 'Iranian Codified Law' }, 
            { key: 'france', text: 'French Civil Law (Code Civil)' }, 
            { key: 'germany', text: 'German Civil Law (BGB)' },
            { key: 'common_law', text: 'Common Law (UK & US Federal/State)' }, 
            { key: 'islamic_law', text: 'Imami & Comparative Islamic Jurisprudence' },
            { key: 'eu_international', text: 'EU Regulations & International Conventions' },
            { key: 'other', text: 'Other Legal Systems' }
        ]
    },
    { 
        id: 'other_jurisdictions', 
        question: '3. Specify Any Additional Legal Systems to Compare:', 
        inputType: 'text', 
        placeholder: 'e.g., Swiss Code of Obligations, UAE Civil Code (comma-separated)',
        showIf: { stepId: 'jurisdictions', answerKey: ['other'] } 
    },
    {
        id: 'comparativeFocus',
        question: '4. Primary Objective of Comparative Synthesis:',
        inputType: 'options',
        options: [
            { key: 'doctrine_statutes_matrix', text: 'Comprehensive Convergence/Divergence Matrix (Doctrine, Statutes & Precedent)' },
            { key: 'legislative_reform', text: 'De Lege Ferenda Legislative Reform & Functional Legal Transposition' },
            { key: 'cross_border_litigation', text: 'Conflict-of-Laws & Forum-Selection Strategy for Cross-Border Matters' }
        ]
    },
    {
        id: 'documents',
        question: '5. Enter the Legal Concept, Statutory Issue, or Upload Comparative Texts:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'e.g., Comparing gross negligence liability caps, impossibility vs. hardship, or good faith obligations...'
    }
];

export const faDialecticalReasoningSteps: readonly InteractiveStep[] = [
    {
        id: 'dialecticalTarget',
        question: '۱. ماهیت متن یا استدلالی که قصد نقد دیالکتیکی آن را دارید چیست؟',
        inputType: 'options',
        options: [
            { key: 'opposing_brief', text: 'لایحه دفاعیه یا دادخواست طرف مقابل جهت طراحی پاتک کوبنده' },
            { key: 'own_draft', text: 'پیش‌نویس لایحه یا استدلال خودمان جهت کشف و ترمیم نقاط آسیب‌پذیر' },
            { key: 'court_verdict', text: 'رأی دادگاه یا قرار صادره جهت کشف جهات نقض و تجدیدنظر' },
            { key: 'scholarly_doctrine', text: 'نظریه علمی، فرضیه پژوهشی یا متن کتاب و مقاله دکترینال' }
        ]
    },
    {
        id: 'critiqueLens',
        question: '۲. نقد و برابرنهاد (آنتی‌تز) از کدام منظرهای حقوقی و فلسفی تقویت شود؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'mandatory_norms', text: 'تعارض با قواعد آمره، نظم عمومی و سلسله‌مراتب هنجارها' },
            { key: 'logical_fallacies', text: 'کشف مغالطات منطقی، اقاریر ضمنی و فروپاشی بار اثبات' },
            { key: 'law_economics', text: 'تحلیل اقتصادی حقوق، کارایی و بازتوزیع ریسک' },
            { key: 'jurisprudential_principles', text: 'مبانی فقه اصولی، عدالت معاوضی و انصاف قضایی' },
            { key: 'procedural_traps', text: 'ایرادات شکلی، مرور زمان، عدم صلاحیت و قابلیت استماع' }
        ]
    },
    {
        id: 'synthesisGoal',
        question: '۳. هدف نهایی مرحله هم‌نهاد (سنتز) چیست؟',
        inputType: 'options',
        options: [
            { key: 'rebuttal_fortress', text: 'ارائه استدلال جایگزین نفوذناپذیر و پاسخ قاطع دفاعی در محکمه' },
            { key: 'scholarly_synthesis', text: 'ترکیب نظری تعالی‌بخش و رفع تعارض دکترینال برای پژوهش علمی' },
            { key: 'balanced_benchmark', text: 'ارزیابی بی‌طرفانه قوت و ضعف هر دو موضع پیش از اقدام قضایی' }
        ]
    },
    {
        id: 'argument',
        question: '۴. استدلال حقوقی (تز)، متن لایحه یا نظریه را وارد یا فایل آن را بارگذاری نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'استدلال خود یا طرف مقابل، متن نظریه یا سند پشتیبان را تایپ یا پیوست کنید...'
    }
];
export const enDialecticalReasoningSteps: readonly InteractiveStep[] = [
    {
        id: 'dialecticalTarget',
        question: '1. What Is the Nature of the Argument or Text Under Critique?',
        inputType: 'options',
        options: [
            { key: 'opposing_brief', text: 'Opposing Party Brief or Claim (Build Adversarial Counter-Attacks)' },
            { key: 'own_draft', text: 'Own Draft Pleading or Position (Stress-Test & Fortify Vulnerabilities)' },
            { key: 'court_verdict', text: 'Judicial Verdict or Ruling (Expose Reversible Appellate Errors)' },
            { key: 'scholarly_doctrine', text: 'Research Hypothesis, Treatise Excerpt, or Doctrinal Theory' }
        ]
    },
    {
        id: 'critiqueLens',
        question: '2. Select Philosophical & Jurisprudential Critique Lenses (Antithesis):',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'mandatory_norms', text: 'Conflict with Mandatory Public Policy & Higher Norm Hierarchy' },
            { key: 'logical_fallacies', text: 'Formal/Material Fallacies, Tacit Admissions & Burden-of-Proof Gaps' },
            { key: 'law_economics', text: 'Economic Analysis of Law & Risk-Allocation Efficiency' },
            { key: 'jurisprudential_principles', text: 'Natural Law, Commutative Justice & Equitable Principles' },
            { key: 'procedural_traps', text: 'Threshold Procedural Traps, Time-Bars, Jurisdiction & Standing' }
        ]
    },
    {
        id: 'synthesisGoal',
        question: '3. Target Outcome of the Synthesis Phase:',
        inputType: 'options',
        options: [
            { key: 'rebuttal_fortress', text: 'Bulletproof Courtroom Rebuttal & Fortified Legal Formulation' },
            { key: 'scholarly_synthesis', text: 'Original Conceptual Synthesis Elevating Scholarly Literature' },
            { key: 'balanced_benchmark', text: 'Balanced Neutral Evaluation of Competing Doctrinal Strength' }
        ]
    },
    {
        id: 'argument',
        question: '4. Enter the Legal Argument (Thesis) or Upload Supporting Documents:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste your argument, opposing pleading, or doctrinal excerpt, or attach files...'
    }
];

export const faLegislativeIntentAnalysisSteps: readonly InteractiveStep[] = [
    {
        id: 'statuteFamily',
        question: '۱. قانون یا مقرره مورد نظر متعلق به کدام خانواده تقنینی است؟',
        inputType: 'options',
        options: [
            { key: 'civil_family', text: 'قانون مدنی، حمایت خانواده و احوال شخصیه' },
            { key: 'commercial_corporate', text: 'قانون تجارت، لایحه اصلاحی شرکت‌ها و بورس' },
            { key: 'penal_criminal_proc', text: 'قانون مجازات اسلامی، تعزیرات و آیین دادرسی کیفری' },
            { key: 'civil_proc_enforcement', text: 'آیین دادرسی مدنی و قانون اجرای احکام مدنی/ثبتی' },
            { key: 'constitutional_admin', text: 'قانون اساسی، تشکیلات دیوان عدالت و قوانین اداری/مالیاتی' },
            { key: 'treaty_special', text: 'قوانین خاص بخشی یا معاهدات الحاقی بین‌المللی' }
        ]
    },
    {
        id: 'hermeneuticFocus',
        question: '۲. ابعاد بازسازی تاریخچه تقنین و کشف اراده مقنن کدامند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'parliamentary_debates', text: 'مشروح مذاکرات مجلس، گزارش کمیسیون‌ها و مقدمه توجیهی لایحه' },
            { key: 'textual_evolution', text: 'تطور تاریخی متون، اصلاحات متوالی و قوانین منسوخ پیشین' },
            { key: 'teleological_ratio', text: 'تفسیر غایی (حکمت وضع قانون / Ratio Legis) و رفع نقص (Mischief Rule)' },
            { key: 'constitutional_review', text: 'نظرات شورای نگهبان / دادگاه قانون اساسی و انطباق با اصول بالادستی' },
            { key: 'judicial_construction', text: 'تفسیر قضایی در آرای وحدت رویه دیوان عالی و نظریات مشورتی' }
        ]
    },
    {
        id: 'law_article',
        question: '۳. کدام قانون یا ماده قانونی را می‌خواهید تحلیل کنید؟',
        inputType: 'text',
        placeholder: 'مثال: ماده ۱۹۰ و ۲۱۹ قانون مدنی یا ماده ۳ قانون مسئولیت مدنی'
    },
    {
        id: 'caseContext',
        question: '۴. ابهام عملی، فرض دعوا یا مستندات تقنینی مرتبط را (در صورت وجود) وارد/پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'توضیح دهید چه تعارض تفسیری پیش آمده است یا پیش‌نویس/مشروح مذاکرات را پیوست کنید (اختیاری)...'
    }
];
export const enLegislativeIntentAnalysisSteps: readonly InteractiveStep[] = [
    {
        id: 'statuteFamily',
        question: '1. Select the Legislative Code or Statutory Family:',
        inputType: 'options',
        options: [
            { key: 'civil_family', text: 'Civil Code, Obligations & Family Law' },
            { key: 'commercial_corporate', text: 'Commercial Code, Corporate Statutes & Securities' },
            { key: 'penal_criminal_proc', text: 'Penal Code & Criminal Procedure Statutes' },
            { key: 'civil_proc_enforcement', text: 'Civil Procedure & Judgment Enforcement Acts' },
            { key: 'constitutional_admin', text: 'Constitutional, Administrative Review & Fiscal Statutes' },
            { key: 'treaty_special', text: 'Specialized Sector Regulations & Ratified Treaties' }
        ]
    },
    {
        id: 'hermeneuticFocus',
        question: '2. Select Legislative History & Hermeneutic Reconstruction Dimensions:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'parliamentary_debates', text: 'Parliamentary Deliberations, Committee Minutes & Travaux Préparatoires' },
            { key: 'textual_evolution', text: 'Statutory Amendments, Predecessor Repeals & Draft Revisions' },
            { key: 'teleological_ratio', text: 'Teleological Purpose (Ratio Legis) & Mischief Rule' },
            { key: 'constitutional_review', text: 'Constitutional Council / Higher-Norm Constraints' },
            { key: 'judicial_construction', text: 'Authoritative Judicial Construction & Uniformity Rulings' }
        ]
    },
    {
        id: 'law_article',
        question: '3. Which law or legal article do you want to analyze?',
        inputType: 'text',
        placeholder: 'e.g., Article 190 of the Civil Code / UCC § 2-207 / Art. 1101 Code Civil'
    },
    {
        id: 'caseContext',
        question: '4. Ambiguity Posture or Legislative Records (Optional):',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe the interpretive controversy or attach legislative drafts/debates (optional)...'
    }
];

const genericTextStep: readonly InteractiveStep[] = [{ 
    id: 'text_input', 
    question: 'شرح موضوع و مستندات', 
    description: 'جزئیات موضوع را بنویسید یا جای‌گذاری کنید. همچنین در صورت نیاز می‌توانید فایل‌های مربوطه را پیوست نمایید.',
    inputType: 'textarea', 
    placeholder: 'جزئیات موضوع را شرح دهید...' 
}];
const genericTextStepEn: readonly InteractiveStep[] = [{ 
    id: 'text_input', 
    question: 'Description & Documents', 
    description: 'Type or paste the details of your matter. You can also attach any relevant files.',
    inputType: 'textarea', 
    placeholder: 'Describe the details of the matter...' 
}];

export const faTextAnalyzerSteps: readonly InteractiveStep[] = [
    {
        id: 'textNature',
        question: '۱. نوع متن حقوقی مورد واکاوی زبان‌شناختی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'contract_clause', text: 'بندهای قرارداد یا توافق‌نامه تجاری' },
            { key: 'statute_regulation', text: 'ماده قانونی، آیین‌نامه یا بخشنامه دولتی' },
            { key: 'pleading_ruling', text: 'متن لایحه، دادخواست یا دادنامه قضایی' },
            { key: 'will_deed', text: 'سند رسمی، وصیت‌نامه، وکالت‌نامه یا اقرارنامه' }
        ]
    },
    {
        id: 'linguisticFocus',
        question: '۲. کانون تحلیل زبان‌شناختی و تفسیر متن چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'ambiguity_vagueness', text: 'کشف اجمال، ابهام نحوی، دوپهلویی و اصطلاحات تعریف‌نشده' },
            { key: 'modal_obligations', text: 'تفکیک افعال التزامی و تکلیفی از اختیاری و اعلامی' },
            { key: 'implicature_presumptions', text: 'استخراج منطوق، مفهوم موافق/مخالف و امارات و اقاریر ضمنی' },
            { key: 'mandatory_override', text: 'تطبیق عبارات با قوانین آمره و اصول تفسیری حقوقی' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. متن کامل یا سند حقوقی را وارد یا بارگذاری نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن قرارداد، ماده قانونی یا بندهای مورد نظر را وارد یا پیوست کنید...'
    }
];
export const enTextAnalyzerSteps: readonly InteractiveStep[] = [
    {
        id: 'textNature',
        question: '1. Select the Type of Legal Text for Linguistic Dissection:',
        inputType: 'options',
        options: [
            { key: 'contract_clause', text: 'Contract Clauses or Commercial Agreements' },
            { key: 'statute_regulation', text: 'Statutory Articles or Regulatory Directives' },
            { key: 'pleading_ruling', text: 'Court Pleadings, Briefs, or Judicial Rulings' },
            { key: 'will_deed', text: 'Official Deeds, Powers of Attorney, or Declarations' }
        ]
    },
    {
        id: 'linguisticFocus',
        question: '2. Select Semantic & Hermeneutic Audit Priorities:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'ambiguity_vagueness', text: 'Syntactic Ambiguities, Vagueness & Undefined Terms of Art' },
            { key: 'modal_obligations', text: 'Operative Modal Verbs (Mandatory Covenants vs. Discretionary Conditions)' },
            { key: 'implicature_presumptions', text: 'Expressio Unius, Implied Meanings & Tacit Presumptions' },
            { key: 'mandatory_override', text: 'Mandatory-Rule Overrides & Strict Construction Canons' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Paste the Legal Text or Upload Documents:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste the contractual text, statute, or pleading excerpt, or attach files...'
    }
];

export const faDocContractAnalyzerSteps: readonly InteractiveStep[] = [
    {
        id: 'contractArchetype',
        question: '۱. نوع قرارداد یا سند تعهدآور مورد ممیزی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'commercial_sale_supply', text: 'قرارداد بیع، تأمین کالا، توزیع و نمایندگی تجاری' },
            { key: 'epc_construction', text: 'قرارداد پیمانکاری، ساخت، مشارکت در ساخت و EPC' },
            { key: 'tech_saas_ip', text: 'قرارداد فناوری، نرم‌افزار، لیسانس و خدمات پلتفرمی' },
            { key: 'corporate_shareholders', text: 'قرارداد مشارکت، سرمایه‌گذاری، سهامداران و کارگزاران' },
            { key: 'lease_labor_other', text: 'قرارداد اجاره تجاری، کار، مشاوره یا سایر عقود معین/نامعین' }
        ]
    },
    {
        id: 'riskAuditDimension',
        question: '۲. اولویت‌های ممیزی ریسک و تشخیص بطلان شروط چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'void_clauses', text: 'شناسایی شروط باطل، مبطل، مجهول یا مخالف قوانین آمره' },
            { key: 'asymmetric_liability', text: 'تله‌های نامتقارن جبران خسارت، وجه التزام و سقف مسئولیت' },
            { key: 'termination_fm', text: 'شروط یک‌جانبه فسخ، فورس‌ماژور، تغییر اوضاع و داوری' },
            { key: 'redline_replacement', text: 'ارائه متن اصلاحی جایگزین و امن برای تک‌تک بندهای پرریسک' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. متن قرارداد را پیست کرده یا فایل آن را در هر فرمتی بارگذاری نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن پیش‌نویس قرارداد و ضمایم آن را وارد یا فایل را بارگذاری کنید...'
    }
];
export const enDocContractAnalyzerSteps: readonly InteractiveStep[] = [
    {
        id: 'contractArchetype',
        question: '1. Select the Contract Category for Risk & Voidness Audit:',
        inputType: 'options',
        options: [
            { key: 'commercial_sale_supply', text: 'Commercial Sale, Supply, Distribution & Agency Agreements' },
            { key: 'epc_construction', text: 'Construction, EPC & Real Estate Development Agreements' },
            { key: 'tech_saas_ip', text: 'Technology, SaaS, IP Licensing & Outsourcing Contracts' },
            { key: 'corporate_shareholders', text: 'Joint Venture, Investment & Shareholders Agreements' },
            { key: 'lease_labor_other', text: 'Commercial Lease, Employment, Consulting & Other Contracts' }
        ]
    },
    {
        id: 'riskAuditDimension',
        question: '2. Select Audit & Voidness Detection Priorities:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'void_clauses', text: 'Void, Unenforceable, or Mandatory-Law Violating Provisions' },
            { key: 'asymmetric_liability', text: 'Asymmetric Indemnities, Liquidated Damages & Liability Traps' },
            { key: 'termination_fm', text: 'Unilateral Termination, Force Majeure, Hardship & Arbitration Clauses' },
            { key: 'redline_replacement', text: 'Ready-to-Insert Protective Redline Rewrites for Risky Clauses' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Paste Draft Contract Text or Upload Contract Files:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste your contract text or upload DOCX/PDF files for clause-by-clause audit...'
    }
];

export const faDocumentDiscrepancySteps: readonly InteractiveStep[] = [
    {
        id: 'documentBundleType',
        question: '۱. مجموعه اسناد مورد بررسی برای کشف تناقضات چیست؟',
        inputType: 'options',
        options: [
            { key: 'pleadings_exhibits', text: 'لوایح طرفین در برابر قراردادها، رسیدها و مکاتبات رسمی' },
            { key: 'witness_transcripts', text: 'اظهارات شهود، متداعیین و صورتجلسات دادرسی یا بازجویی' },
            { key: 'financial_records', text: 'صورت‌وضعیت‌ها، چک‌ها، فاکتورها و گزارش‌های کارشناسی مالی' },
            { key: 'multi_versions', text: 'نسخه‌های مختلف قرارداد، الحاقیه‌ها و اسناد ثبتی متعارض' }
        ]
    },
    {
        id: 'discrepancyFocus',
        question: '۲. چه نوع ناهمخوانی‌هایی در اولویت کشف و جدول‌بندی باشد؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'timeline_dates', text: 'تناقضات زمانی، توالی تاریخ‌ها و تقدم و تأخر اسناد' },
            { key: 'financial_figures', text: 'تفاوت ارقام مالی، مبالغ، متراژ، شماره چک یا شماره سریال' },
            { key: 'factual_admissions', text: 'تناقض اظهارات ماهوی و کشف اقاریر ضمنی طرف مقابل' },
            { key: 'impeachment_plan', text: 'ارائه استراتژی جرح شهود، تکذیب یا ادعای جعل/انکار' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. متن اسناد، اظهارات متعارض یا فایل‌های پرونده را بارگذاری نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متون یا فایل‌های چندگانه پرونده را وارد یا پیوست کنید تا جدول تناقضات استخراج شود...'
    }
];
export const enDocumentDiscrepancySteps: readonly InteractiveStep[] = [
    {
        id: 'documentBundleType',
        question: '1. Select the Record Set for Cross-Document Contradiction Audit:',
        inputType: 'options',
        options: [
            { key: 'pleadings_exhibits', text: 'Opposing Pleadings vs. Contracts, Receipts & Correspondence' },
            { key: 'witness_transcripts', text: 'Witness Testimony, Hearing Transcripts & Depositions' },
            { key: 'financial_records', text: 'Invoices, Financial Statements, Checks & Valuation Reports' },
            { key: 'multi_versions', text: 'Conflicting Contract Versions, Addenda & Title Deeds' }
        ]
    },
    {
        id: 'discrepancyFocus',
        question: '2. Priority Contradiction Categories to Flag:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'timeline_dates', text: 'Chronological Discrepancies & Event-Sequence Conflicts' },
            { key: 'financial_figures', text: 'Numerical, Accounting, Valuation & Serial mismatches' },
            { key: 'factual_admissions', text: 'Substantive Factual Contradictions & Tacit Party Admissions' },
            { key: 'impeachment_plan', text: 'Actionable Impeachment & Evidentiary Rebuttal Strategy' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Enter Conflicting Statements or Attach Case Record Files:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste multiple statements or attach exhibits for cross-examination matrix extraction...'
    }
];

export const faJudicialPrecedentFinderSteps: readonly InteractiveStep[] = [
    {
        id: 'precedentField',
        question: '۱. حوزه موضوعی رأی و رویه قضایی مورد جستجو کدام است؟',
        inputType: 'options',
        options: faMainFieldOptions
    },
    {
        id: 'precedentTier',
        question: '۲. نوع و تراز مراجع و آرای مورد نظر را انتخاب کنید:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'uniform_precedent', text: 'آرای وحدت رویه و آرای اصراری هیئت عمومی دیوان عالی کشور' },
            { key: 'admin_general', text: 'آرای هیئت عمومی و تخصصی دیوان عدالت اداری' },
            { key: 'appellate_practice', text: 'آرای متقن و مستقر محاکم تجدیدنظر استان و شعب عالی' },
            { key: 'advisory_opinions', text: 'نظریات مشورتی اداره کل حقوقی قوه قضائیه' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. موضوع دعوا، ماده قانونی محل تردید یا فرض عینی را بنویسید/پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'موضوع دقیق دعوا یا استعلام قضایی را وارد کنید تا آرای معتبر هم‌راستا بازیابی و تحلیل شود...'
    }
];
export const enJudicialPrecedentFinderSteps: readonly InteractiveStep[] = [
    {
        id: 'precedentField',
        question: '1. Select the Legal Field for Jurisprudence & Precedent Retrieval:',
        inputType: 'options',
        options: enMainFieldOptions
    },
    {
        id: 'precedentTier',
        question: '2. Select Target Judicial Authority Tiers:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'uniform_precedent', text: 'Binding Supreme Court & Uniform Precedent Rulings' },
            { key: 'admin_general', text: 'Constitutional & Administrative Supreme Panel Decisions' },
            { key: 'appellate_practice', text: 'Leading Intermediate Appellate Court Holdings' },
            { key: 'advisory_opinions', text: 'Official Judicial Advisory Opinions & Practice Directions' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Describe Your Legal Issue, Statutory Posture, or Attach Briefs:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe the exact dispute or legal issue to retrieve and dissect verified governing precedents...'
    }
];

export const faArgumentMapperSteps: readonly InteractiveStep[] = [
    {
        id: 'argumentSource',
        question: '۱. استدلال مورد کالبدشکافی منطقی متعلق به کدام سند است؟',
        inputType: 'options',
        options: [
            { key: 'opponent_pleading', text: 'لایحه دفاعیه یا تجدیدنظرخواهی طرف مقابل' },
            { key: 'court_judgment', text: 'اسباب موجهه و استدلال دادنامه صادره' },
            { key: 'our_argument', text: 'استدلال پیش‌نویس ما برای اطمینان از عدم وجود رخنه منطقی' },
            { key: 'academic_thesis', text: 'زنجیره استدلال نظری یا مقاله حقوقی' }
        ]
    },
    {
        id: 'fallacyAuditFocus',
        question: '۲. ابعاد نقشه‌برداری منطقی و کشف مغالطه کدامند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'syllogism_mapping', text: 'تفکیک صغری، کبری و پیوند استنتاجی هر ادعا' },
            { key: 'formal_informal_fallacy', text: 'کشف مغالطات صوری و مادی (مصادره به مطلوب، قیاس مع‌الفارق، خلط مبحث)' },
            { key: 'burden_of_proof_breaks', text: 'شناسایی گسست‌های بار اثباتی و پرش استدلالی بدون دلیل' },
            { key: 'counter_mapping', text: 'تولید زنجیره استدلال متقابل مستند به نص و منطق حقوقی' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. متن استدلال، لایحه یا رأی را وارد یا فایل آن را پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن مورد نظر را وارد یا پیوست نمایید تا ساختار صغری و کبری و مغالطات آن نقشه‌برداری شود...'
    }
];
export const enArgumentMapperSteps: readonly InteractiveStep[] = [
    {
        id: 'argumentSource',
        question: '1. Select the Source Document of the Legal Argument Chain:',
        inputType: 'options',
        options: [
            { key: 'opponent_pleading', text: 'Opposing Counsel Brief or Appellate Motion' },
            { key: 'court_judgment', text: 'Judicial Ratio Decidendi & Verdict Reasoning' },
            { key: 'our_argument', text: 'Own Draft Brief (Stress-Test Logical Continuity)' },
            { key: 'academic_thesis', text: 'Scholarly Thesis or Doctrinal Proof Chain' }
        ]
    },
    {
        id: 'fallacyAuditFocus',
        question: '2. Select Argument Mapping & Fallacy Diagnostics:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'syllogism_mapping', text: 'Deconstruct Major Premises, Minor Premises & Inferential Links' },
            { key: 'formal_informal_fallacy', text: 'Expose Formal/Informal Fallacies (Circularity, Non Sequitur, False Equivalence)' },
            { key: 'burden_of_proof_breaks', text: 'Locate Unsupported Evidentiary Leaps & Burden-of-Proof Failures' },
            { key: 'counter_mapping', text: 'Generate Counter-Syllogisms Anchored to Code & Precedent' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Paste the Reasoning Excerpt or Upload Document:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste the argument text or upload filings for logical chain decomposition...'
    }
];

export const faCausationAnalyzerSteps: readonly InteractiveStep[] = [
    {
        id: 'liabilityContext',
        question: '۱. حوزه مسئولیت و خسارت مورد تحلیل رابطه علیت کدام است؟',
        inputType: 'options',
        options: [
            { key: 'civil_tort', text: 'مسئولیت مدنی قهری، اتلاف و تسبیب (حوادث، خسارات فنی و پزشکی)' },
            { key: 'contractual_breach', text: 'مسئولیت قراردادی و انتساب خسارت مستقیم یا غیرمستقیم' },
            { key: 'criminal_causation', text: 'رابطه سببیت در جرائم کیفری (مباشرت، تسبیب، اجتماع اسباب)' },
            { key: 'vicarious_strict', text: 'مسئولیت کارفرما، دارندگان وسایل نقلیه، تولیدکنندگان یا سامانه‌های هوشمند' }
        ]
    },
    {
        id: 'causationAxis',
        question: '۲. گره‌های اصلی سببیت برای واکاوی و انتساب مسئولیت چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'concurrent_causes', text: 'اجتماع اسباب (تعیین سبب اقوی، مقدم در تأثیر یا تقسیم نسبی تقصیر)' },
            { key: 'intervening_force_majeure', text: 'بررسی سبب بیگانه، فورس‌ماژور و قطع رابطه علیت' },
            { key: 'contributory_fault', text: 'نقش تقصیر زیان‌دیده (قاعده اقدام) در کاهش یا اسقاط ضمان' },
            { key: 'factual_vs_legal', text: 'تفکیک سببیت مادی (شرط لازم) از سببیت حقوقی و خسارت قابل جبران' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. شرح حادثه، زنجیره وقایع، نظریه کارشناسی یا فایل پرونده را وارد/پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'ترتیب وقوع حادثه، نقش هر یک از عوامل و نظریه کارشناس را شرح دهید یا فایل را پیوست کنید...'
    }
];
export const enCausationAnalyzerSteps: readonly InteractiveStep[] = [
    {
        id: 'liabilityContext',
        question: '1. Select the Liability Context for Causation Attribution:',
        inputType: 'options',
        options: [
            { key: 'civil_tort', text: 'Civil Tort Liability (Personal Injury, Medical Malpractice, Property Damage)' },
            { key: 'contractual_breach', text: 'Contractual Breach & Foreseeable Damages Attribution' },
            { key: 'criminal_causation', text: 'Criminal Causation (Direct Agency, Indirect Cause & Concurrence)' },
            { key: 'vicarious_strict', text: 'Strict, Product, Employer Vicarious & AI Operator Liability' }
        ]
    },
    {
        id: 'causationAxis',
        question: '2. Core Causation & Fault Apportionment Nodes:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'concurrent_causes', text: 'Concurrent Tortfeasors & Comparative Fault Apportionment' },
            { key: 'intervening_force_majeure', text: 'Novus Actus Interveniens, Superseding Causes & Force Majeure' },
            { key: 'contributory_fault', text: 'Claimant Contributory Negligence & Assumption of Risk' },
            { key: 'factual_vs_legal', text: 'But-For Factual Cause vs. Proximate Legal Cause & Remoteness' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Describe the Sequence of Events, Expert Reports, or Attach Case Records:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Detail the timeline of causes, actors, expert opinions, or attach files...'
    }
];

export const faJudicialDocumentsWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'filingArchetype',
        question: '۱. نوع سند قضایی مورد نیاز برای تنظیم کدام است؟',
        inputType: 'options',
        options: [
            { key: 'civil_petition', text: 'دادخواست نخستین حقوقی (مطالبه، الزام، ابطال، خلع ید و...)' },
            { key: 'civil_defense', text: 'لایحه دفاعیه خوانده یا پاسخ به دادخواست در محاکم حقوقی' },
            { key: 'criminal_complaint', text: 'شکوائیه کیفری جامع همراه با تشریح ارکان جرم و ادله' },
            { key: 'criminal_defense', text: 'لایحه دفاعیه کیفری (در دادسرا یا دادگاه کیفری)' },
            { key: 'appellate_cassation', text: 'دادخواست و لایحه تجدیدنظرخواهی، فرجام‌خواهی یا اعاده دادرسی' },
            { key: 'interim_order', text: 'درخواست تأمین خواسته، دستور موقت یا تأمین دلیل فوری' }
        ]
    },
    {
        id: 'substantiveArea',
        question: '۲. موضوع ماهوی و قلمرو اختصاصی دعوا چیست؟',
        inputType: 'options',
        options: [
            { key: 'real_estate_contracts', text: 'املاک، معاملات، قراردادها و تعهدات مدنی' },
            { key: 'commercial_banking', text: 'دعاوی تجاری، شرکت‌ها، چک، سفته و تسهیلات بانکی' },
            { key: 'tort_damages', text: 'مسئولیت مدنی، خسارات و دعاوی پیمانکاری' },
            { key: 'family_inheritance', text: 'دعاوی خانواده، مهریه، طلاق، حضانت و ارث' },
            { key: 'economic_penal', text: 'جرائم علیه اموال و اشخاص (کلاهبرداری، خیانت، جعل، توهین و...)' },
            { key: 'admin_registration', text: 'دعاوی ثبتی، شهرداری و دیوان عدالت اداری' }
        ]
    },
    {
        id: 'pleadingStrategy',
        question: '۳. محورهای راهبردی اولویت‌دار در نگارش متن چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'threshold_objections', text: 'طرح ایرادات شکلی (صلاحیت، ذی‌نفعی، مرور زمان، اعتبار امر مختومه)' },
            { key: 'evidentiary_schedule', text: 'تنظیم دقیق ستون دلایل و منضمات و تطبیق سند با مواد قانون' },
            { key: 'precedent_reinforcement', text: 'تقویت استدلال با آرای وحدت رویه دیوان عالی و نظریات مشورتی' },
            { key: 'quantum_relief', text: 'محاسبه دقیق خواسته، خسارت تأخیر تأدیه و هزینه‌های دادرسی' }
        ]
    },
    {
        id: 'text_input',
        question: '۴. شرح وقایع، مشخصات طرفین، شماره پرونده (در صورت وجود) و مستندات را وارد یا بارگذاری کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'خواسته‌ها یا اتهامات، تاریخ‌های کلیدی، ادله موجود و مدارک پرونده را شرح دهید یا پیوست کنید...'
    }
];

export const enJudicialDocumentsWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'filingArchetype',
        question: '1. Select the Judicial Document or Court Pleading Type:',
        inputType: 'options',
        options: [
            { key: 'civil_petition', text: 'Initial Civil Statement of Claim / Complaint' },
            { key: 'civil_defense', text: 'Civil Defense Brief / Answer & Counterclaim' },
            { key: 'criminal_complaint', text: 'Formal Criminal Complaint (Elements & Evidence Mapping)' },
            { key: 'criminal_defense', text: 'Criminal Defense Memorial (Investigation / Trial Bench)' },
            { key: 'appellate_cassation', text: 'Appellate Brief, Cassation Petition, or Reconsideration Motion' },
            { key: 'interim_order', text: 'Preliminary Injunction, Asset Attachment, or Stay Application' }
        ]
    },
    {
        id: 'substantiveArea',
        question: '2. Select the Underlying Substantive Legal Field:',
        inputType: 'options',
        options: [
            { key: 'real_estate_contracts', text: 'Contracts, Real Property & Civil Obligations' },
            { key: 'commercial_banking', text: 'Commercial Litigation, Corporate, Banking & Negotiable Instruments' },
            { key: 'tort_damages', text: 'Tort Liability, Damages & Construction Claims' },
            { key: 'family_inheritance', text: 'Family Law, Estates & Succession Disputes' },
            { key: 'economic_penal', text: 'White-Collar, Fraud, Forgery & General Penal Offenses' },
            { key: 'admin_registration', text: 'Administrative Review, Zoning & Title Registry Actions' }
        ]
    },
    {
        id: 'pleadingStrategy',
        question: '3. Priority Strategic Elements to Embed in the Filing:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'threshold_objections', text: 'Threshold Procedural Objections (Jurisdiction, Standing, Time-Bar, Res Judicata)' },
            { key: 'evidentiary_schedule', text: 'Pinpoint Exhibit Schedule & Statutory Element Alignment' },
            { key: 'precedent_reinforcement', text: 'Binding Supreme Court & Appellate Precedent Reinforcement' },
            { key: 'quantum_relief', text: 'Precise Prayer for Relief, Interest & Legal Costs Quantum' }
        ]
    },
    {
        id: 'text_input',
        question: '4. Enter Case Facts, Parties, Docket Details, or Attach Exhibits:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'State claims or charges, key dates, available evidence, or attach prior rulings and exhibits...'
    }
];

export const faEvidenceAnalyzerSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enEvidenceAnalyzerSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faLegalRiskAssessorSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enLegalRiskAssessorSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faConflictAnalyzerSWOTSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enConflictAnalyzerSWOTSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faClaimDecompositionSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enClaimDecompositionSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faJudicialScenarioSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enJudicialScenarioSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faInterrogationDesignerSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enInterrogationDesignerSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faNegotiationAssistantSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enNegotiationAssistantSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faLegalPetitionWizardSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enLegalPetitionWizardSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faCriminalComplaintWizardSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enCriminalComplaintWizardSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faDefenseBriefWizardSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enDefenseBriefWizardSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faJudicialRulingAnalyzerSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enJudicialRulingAnalyzerSteps: readonly InteractiveStep[] = [...genericTextStepEn];

export const faWriteProposalSteps: readonly InteractiveStep[] = [
    {
        id: 'researchLevel',
        question: '۱. مقطع و قالب تدوین پروپوزال کدام است؟',
        inputType: 'options',
        options: [
            { key: 'phd', text: 'پروپوزال رسمی رساله دکتری تخصصی (Ph.D. Dissertation Proposal)' },
            { key: 'master', text: 'پروپوزال پایان‌نامه کارشناسی ارشد (Master\'s Thesis Proposal)' },
            { key: 'grant_project', text: 'طرح پژوهشی مصوب دانشگاهی و پسادکتری (Research Grant Proposal)' },
            { key: 'article_framework', text: 'طرح‌نامه و ساختار اولیه مقاله علمی ـ پژوهشی (Research Paper Outline)' }
        ]
    },
    {
        id: 'methodologyPreference',
        question: '۲. رویکرد و روش‌شناسی مد نظر در پژوهش چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'analytical_descriptive', text: 'توصیفی ـ تحلیلی (اسنادی و کتابخانه‌ای)' },
            { key: 'comparative', text: 'حقوق تطبیقی (ایران با فرانسه، کامن‌لا یا اسناد بین‌المللی)' },
            { key: 'hermeneutic', text: 'تفسیر اصولی، فقهی و کشف اراده مقنن' },
            { key: 'law_and_econ', text: 'تحلیل اقتصادی حقوق (Law & Economics)' }
        ]
    },
    {
        id: 'approvedTopic',
        question: '۳. عنوان مصوب یا موضوع نهایی پژوهش را وارد فرمایید:',
        description: 'عنوان نهایی تصویب‌شده در مرحله انتخاب موضوع یا عنوان مد نظر خود را وارد کنید.',
        inputType: 'textarea',
        placeholder: 'عنوان دقیق مصوب فارسی و در صورت تمایل عنوان انگلیسی...'
    },
    {
        id: 'problemAndInnovation',
        question: '۴. تشریح اولیه مسأله، دغدغه حقوقی و جنبه نوآوری:',
        description: 'چه مشکلی در قوانین یا رویه قضایی وجود دارد و پژوهش شما چه راه‌حل جدیدی ارائه می‌دهد؟',
        inputType: 'textarea',
        placeholder: 'بیان مسأله، آسیب‌های فعلی و جنبه نوآوری مورد انتظار را به اختصار بیان فرمایید...'
    },
    {
        id: 'supportingFiles',
        question: '۵. بارگذاری فایل‌های پشتیبان یا شیوه‌نامه دانشگاه (اختیاری):',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'در صورت داشتن منابع اختصاصی، مقالات مرجع، یا فرمت دانشگاه خود، آن‌ها را ضمیمه کنید.'
    }
];

export const enWriteProposalSteps: readonly InteractiveStep[] = [
    {
        id: 'researchLevel',
        question: '1. Select the Academic Degree & Proposal Framework:',
        inputType: 'options',
        options: [
            { key: 'phd', text: 'Doctoral Dissertation Proposal (Ph.D.)' },
            { key: 'master', text: 'Master\'s Thesis Proposal (LL.M.)' },
            { key: 'grant_project', text: 'University Research Grant & Postdoctoral Project' },
            { key: 'article_framework', text: 'Scientific Journal Paper Framework (Scopus/ISC)' }
        ]
    },
    {
        id: 'methodologyPreference',
        question: '2. Research Methodology & Doctrinal Design:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'analytical_descriptive', text: 'Analytical-Descriptive (Documentary & Archival)' },
            { key: 'comparative', text: 'Comparative Jurisprudence (Civil Law / Common Law / Treaties)' },
            { key: 'hermeneutic', text: 'Legal Hermeneutics & Jurisprudential Exegesis' },
            { key: 'law_and_econ', text: 'Economic Analysis of Law (Law & Economics)' }
        ]
    },
    {
        id: 'approvedTopic',
        question: '3. Approved Research Title & Core Inquiry:',
        description: 'Enter the finalized title approved during topic selection or your designated academic inquiry.',
        inputType: 'textarea',
        placeholder: 'Exact approved title in English and Persian...'
    },
    {
        id: 'problemAndInnovation',
        question: '4. Statement of the Problem & Innovation Dimension:',
        description: 'What doctrinal or practical tension exists, and what new analytical solution does this research offer?',
        inputType: 'textarea',
        placeholder: 'Briefly state the research problem, literature gap, and anticipated scholarly innovation...'
    },
    {
        id: 'supportingFiles',
        question: '5. Upload Supporting Documents or Guidelines (Optional):',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Attach any relevant articles, statutes, or university guidelines.'
    }
];
export const faStructureProposalSteps: readonly InteractiveStep[] = [
    {
        id: 'targetBlueprint',
        question: '۱. قالب مقصد برای سازماندهی یادداشت‌ها و پیش‌نویس کدام است؟',
        inputType: 'options',
        options: [
            { key: 'ten_part_proposal', text: 'طرح تحقیق (پروپوزال) رسمی ۱۰ بخشی دکتری و کارشناسی ارشد' },
            { key: 'book_outline', text: 'طرح تفصیلی فصول، گفتارها و بندهای کتاب علمی مرجع' },
            { key: 'journal_article_skeleton', text: 'ساختار استاندارد مقاله علمی ـ پژوهشی (چکیده، مقدمه، الف/ب، نتیجه‌گیری)' }
        ]
    },
    {
        id: 'restructuringFocus',
        question: '۲. اولویت‌های بازآرایی علمی متن پراکنده چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'gap_problem', text: 'استخراج دقیق بیان مسأله، خلأ پژوهشی و پرسش‌ها/فرضیه‌های متناظر' },
            { key: 'chapter_taxonomy', text: 'دسته‌بندی منطقی سرفصل‌ها و حذف هم‌پوشانی‌های تکراری' },
            { key: 'methodology_alignment', text: 'تنظیم روش‌شناسی پژوهش و هم‌راستاسازی کلیدواژه‌های تخصصی' }
        ]
    },
    { 
        id: 'text_to_structure', 
        question: '۳. متن پراکنده، فیش‌ها یا فایل پیش‌نویس خود را وارد یا بارگذاری کنید:', 
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن بدون ساختار، پیش‌نویس یا یادداشت‌های خود را اینجا وارد یا پیوست کنید...' 
    }
];
export const enStructureProposalSteps: readonly InteractiveStep[] = [
    {
        id: 'targetBlueprint',
        question: '1. Select Target Blueprint for Restructuring Your Notes:',
        inputType: 'options',
        options: [
            { key: 'ten_part_proposal', text: 'Accredited 10-Part Doctoral / Master\'s Research Proposal' },
            { key: 'book_outline', text: 'Reference Book Chapter, Section & Sub-Section Outline' },
            { key: 'journal_article_skeleton', text: 'Peer-Reviewed Journal Article Skeleton (Abstract, Gaps, Sections A/B)' }
        ]
    },
    {
        id: 'restructuringFocus',
        question: '2. Select Restructuring & Coherence Priorities:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'gap_problem', text: 'Articulate Problem Statement, Literature Gap & Paired Hypotheses' },
            { key: 'chapter_taxonomy', text: 'Enforce Logical Chapter Taxonomy & Eliminate Redundancies' },
            { key: 'methodology_alignment', text: 'Align Doctrinal Methodology & Specialized Keywords' }
        ]
    },
    { 
        id: 'text_to_structure', 
        question: '3. Paste Scattered Notes or Upload Draft Documents:', 
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste your unstructured text, draft, or notes here, or upload files...' 
    }
];
export const faElevateToScientificWorkSteps: readonly InteractiveStep[] = [
    {
        id: 'sourceMaterialType',
        question: '۱. ماهیت اثر اولیه که قصد ارتقای علمی آن را دارید چیست؟',
        inputType: 'options',
        options: [
            { key: 'litigation_brief', text: 'لایحه قضایی، دادخواست یا رأی دادگاه جهت تبدیل به مقاله علمی' },
            { key: 'research_notes', text: 'یادداشت‌های پراکنده، جزوه درسی یا گزارش تخصصی' },
            { key: 'draft_paper', text: 'پیش‌نویس اولیه مقاله که نیازمند ارتقا به تراز نشریات درجه یک است' }
        ]
    },
    {
        id: 'targetJournalTier',
        question: '۲. سطح مجله هدف و محورهای ارتقای ساختار مقاله کدامند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'isc_grade_a', text: 'استاندارد نشریات علمی ـ پژوهشی داخلی (رتبه الف / ISC)' },
            { key: 'isi_scopus', text: 'تراز نشریات بین‌المللی (ISI / Scopus Q1) با رویکرد تطبیقی' },
            { key: 'two_part_doctrine', text: 'تنظیم معماری دوبخشی (بخش الف: مستندات تقنینی؛ بخش ب: نقد دکترین)' },
            { key: 'legislative_reform', text: 'افزودن پیشنهادهای صریح اصلاح قانون و پاورقی‌های الگوی طلایی' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. متن پیش‌نویس، لایحه یا فایل‌های مأخذ خود را وارد یا پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن اولیه را وارد یا فایل آن را پیوست نمایید تا به مقاله علمی ـ پژوهشی تمام‌عیار ارتقا یابد...'
    }
];
export const enElevateToScientificWorkSteps: readonly InteractiveStep[] = [
    {
        id: 'sourceMaterialType',
        question: '1. Select the Source Material Type to Elevate:',
        inputType: 'options',
        options: [
            { key: 'litigation_brief', text: 'Court Brief, Pleadings, or Verdict Converted into Scholarly Article' },
            { key: 'research_notes', text: 'Draft Notes, Lecture Outline, or Policy White Paper' },
            { key: 'draft_paper', text: 'Early Manuscript Needing Elevation to Flagship Journal Rigor' }
        ]
    },
    {
        id: 'targetJournalTier',
        question: '2. Select Target Publication Tier & Structural Upgrades:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'isc_grade_a', text: 'Domestic Peer-Reviewed Law Review Standard (Grade A / ISC)' },
            { key: 'isi_scopus', text: 'International Top-Tier Law Journal Standard (ISI / Scopus Q1)' },
            { key: 'two_part_doctrine', text: 'Two-Part Architecture (Basis in Codified Law + Dialectical Critique)' },
            { key: 'legislative_reform', text: 'De Lege Ferenda Reform Proposals & Golden Pattern Footnotes' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Paste Your Draft Material or Upload Source Documents:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste your brief, notes, or draft manuscript, or upload files...'
    }
];
export const faScientificWritingSteps: readonly InteractiveStep[] = [
    {
        id: 'manuscriptSection',
        question: '۱. کدام بخش از کتاب یا مقاله علمی را تدوین یا تکمیل می‌کنید؟',
        inputType: 'options',
        options: [
            { key: 'intro_gap', text: 'مقدمه، طرح مسأله، ضرورت و تبیین خلأ نظری پژوهش' },
            { key: 'theoretical_basis', text: 'مبانی نظری، تاریخچه تقنین و اصول فقهی/فلسفی (فصل یا بخش الف)' },
            { key: 'substantive_analysis', text: 'مبحث اصلی و نقد دکترینال و رویه قضایی (فصل یا بخش ب)' },
            { key: 'comparative_conclusion', text: 'واکاوی تطبیقی و نتیجه‌گیری همراه با پیشنهادهای تقنینی' }
        ]
    },
    {
        id: 'writingRigor',
        question: '۲. استاندارد نگارشی و عمق استناددهی مورد نظر چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'nominal_academic_prose', text: 'نثر فاخر، عینی و اسمی تراز اساتید برجسته (منع افعال سطحی)' },
            { key: 'two_part_mandate', text: 'رعایت ساختار دوبخشی مستند به نصوص و استنباط حقوقی' },
            { key: 'golden_footnotes', text: 'درج شماره‌گذاری ترتیبی [۱] و پاورقی‌های ۴ خطی الگوی طلایی' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. رئوس مطالب، ساختار فصل یا متن فعلی دست‌نویس را وارد/پیوست نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'موضوع بخش، سرفصل‌ها یا متن اولیه خود را بنویسید یا فایل را بارگذاری کنید...'
    }
];
export const enScientificWritingSteps: readonly InteractiveStep[] = [
    {
        id: 'manuscriptSection',
        question: '1. Select the Book Chapter or Article Section to Draft:',
        inputType: 'options',
        options: [
            { key: 'intro_gap', text: 'Introduction, Problem Framing & Theoretical Gap Articulation' },
            { key: 'theoretical_basis', text: 'Foundational Norms, Legislative History & Jurisprudential Basis' },
            { key: 'substantive_analysis', text: 'Core Doctrinal Debate, Judicial Precedent Critique & Exceptions' },
            { key: 'comparative_conclusion', text: 'Comparative Synthesis, Conclusions & Legislative Reform Proposals' }
        ]
    },
    {
        id: 'writingRigor',
        question: '2. Select Academic Prose & Citation Rigor Profile:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'nominal_academic_prose', text: 'Elevated Objective Treatise Prose (Nominal Doctrinal Formulation)' },
            { key: 'two_part_mandate', text: 'Dual-Layer Architecture (Normative Basis + Analytical Adjudication)' },
            { key: 'golden_footnotes', text: 'Sequential [1] Citations with Zero-Hallucination Golden Pattern Footnotes' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Provide Section Outline, Notes, or Existing Draft Files:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Enter your chapter topic, bullet outline, or existing paragraphs, or attach files...'
    }
];
export const faPeerReviewSteps: readonly InteractiveStep[] = [
    {
        id: 'filingType',
        question: '۱. نوع سند قضایی یا لایحه هدف جهت ممیزی و سنجش اتقان کدام است؟',
        description: 'نوع رأی، قرار یا لایحه قضایی را برگزینید تا معیارهای ممیزی دادرسی متناسب فعال شوند.',
        inputType: 'options',
        options: [
            { key: 'court_judgment', text: 'دادنامه یا رأی محکمه (بدوی / تجدیدنظر / دیوان عالی)', description: 'ممیزی مستندات قانونی، جهات نقض فرجامی، تطابق ادله و منطق انشا' },
            { key: 'defense_brief', text: 'دادخواست، شکوائیه یا لایحه دفاعیه وکیل', description: 'ارزیابی استحکام دفاع، ایرادات شکلی ماده ۸۴، انسجام استدلال و پاسخ به ادله طرف مقابل' },
            { key: 'arbitral_award', text: 'رأی داوری یا لایحه داوری داخلی / بین‌المللی', description: 'بررسی جهات ابطال ماده ۴۸۹ آ.د.م و انطباق با شروط داوری و نظم عمومی' },
            { key: 'prosecution_indictment', text: 'قرار نهایی دادسرا، کیفرخواست یا لایحه اعتراض به قرار', description: 'سنجش انطباق رکن مادی و معنوی جرم، کفایت ادله اثباتی و رعایت تشریفات کیفری' }
        ]
    },
    {
        id: 'auditFocus',
        question: '۲. محورهای تخصصی ممیزی و سنجش اتقان کدامند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'procedural_defects', text: 'کشف نقایص شکلی، صلاحیت و ایرادات آیین دادرسی (جهات نقض)', description: 'مغایرت با اصول دادرسی عادلانه و مواعد قانونی' },
            { key: 'substantive_statutory', text: 'تطبیق دقیق با نصوص قانونی معتبر و آرای وحدت رویه لازم‌الاتباع', description: 'خطای در تطبیق ماده، استناد به قانون منسوخ یا تفسیر مخدوش' },
            { key: 'evidentiary_gaps', text: 'ممیزی وزن ادله، اقرار، سند، شهادت و نظریه کارشناسی', description: 'کشف تناقض‌های استدلالی و خلأهای اثباتی' },
            { key: 'redraft_fortification', text: 'بازنویسی و تقویت استدلالی بندهای آسیب‌پذیر با تراز دیوان عالی', description: 'ارائه عبارات اصلاحی مستند و محکمه‌پسند' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. متن کامل رأی، لایحه یا مستندات پرونده را وارد یا بارگذاری فرمایید:',
        description: 'می‌توانید متن رأی/لایحه را پیست کنید یا فایل‌های آن را با هر فرمتی پیوست نمایید.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن دادنامه، دادخواست یا لایحه دفاعیه را اینجا وارد یا پیوست کنید...'
    }
];
export const enPeerReviewSteps: readonly InteractiveStep[] = [
    {
        id: 'filingType',
        question: '1. Select Judicial Ruling or Filing Category for Rigor Audit:',
        description: 'Choose the procedural instrument to calibrate appellate and evidentiary review criteria.',
        inputType: 'options',
        options: [
            { key: 'court_judgment', text: 'Court Judgment or Appellate Order (First-Instance / Appellate / Supreme)', description: 'Audit statutory basis, reversible error grounds, evidentiary sufficiency, and ratio decidendi' },
            { key: 'defense_brief', text: 'Statement of Claim, Motion, or Trial / Appellate Defense Brief', description: 'Evaluate threshold procedural objections, burden of proof, counterarguments, and persuasiveness' },
            { key: 'arbitral_award', text: 'Domestic or International Arbitral Award / Memorial', description: 'Screen set-aside/annulment risks, jurisdictional scope, and public-policy compliance' },
            { key: 'prosecution_indictment', text: 'Indictment, Investigative Order, or Criminal Defense Submission', description: 'Verify actus reus/mens rea mapping, chain of custody, and criminal procedure safeguards' }
        ]
    },
    {
        id: 'auditFocus',
        question: '2. Select Specialized Judicial Audit Priorities:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'procedural_defects', text: 'Procedural Defects, Jurisdiction & Reversible Appellate Error Screening', description: 'Identify due-process violations and statutory deadline defects' },
            { key: 'substantive_statutory', text: 'Pinpoint Statutory Mapping & Binding Precedent Verification', description: 'Detect misapplied provisions, superseded authorities, or flawed construction' },
            { key: 'evidentiary_gaps', text: 'Evidentiary Weight, Witness Credibility & Expert Report Consistency', description: 'Expose reasoning gaps and uncorroborated factual findings' },
            { key: 'redraft_fortification', text: 'Appellate-Grade Clause Reinforcement & Counter-Brief Drafting', description: 'Provide hardened substitute paragraphs with authoritative citations' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Paste Full Court Ruling or Brief Text, or Upload Case Files:',
        description: 'Paste text directly or attach PDF, Word, or case documents for line-by-line judicial rigor auditing.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste your court ruling, pleading, or appellate brief here or attach files...'
    }
];
export const faPlagiarismCheckSteps: readonly InteractiveStep[] = [
    {
        id: 'auditDimension',
        question: '۱. محور اصلی ممیزی اصالت علمی و همانندجویی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'doctrinal_originality', text: 'سنجش اصالت نظری، تمایز با ادبیات موجود و کشف بازنویسی سطحی' },
            { key: 'citation_attribution', text: 'ممیزی ارجاع‌دهی دقیق و شناسایی نقل‌قول‌های فاقد منبع یا مخدوش' },
            { key: 'statute_vs_analysis', text: 'تفکیک متن عینی قوانین از تحلیل خلاقانه پژوهشگر و کاهش شباهت ظاهری' }
        ]
    },
    {
        id: 'strictnessStandard',
        question: '۲. سطح سخت‌گیری داوری و خروجی اصلاحی مورد نظر چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'phd_committee', text: 'سخت‌گیری هیئت ممیزه رساله دکتری و شورای انتشارات دانشگاه' },
            { key: 'journal_desk_audit', text: 'ضوابط همانندجویی نشریات علمی ـ پژوهشی (سمیم‌نور / ایرانداک / iThenticate)' },
            { key: 'rewrite_remediation', text: 'ارائه بازنویسی اصیل و پیشنهادهای عینی برای بندهای پرریسک' }
        ]
    },
    {
        id: 'text_input',
        question: '۳. متن دست‌نوشته، مقاله یا فایل آن را جهت اصالت‌سنجی وارد/بارگذاری نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن پژوهش خود را وارد کنید یا فایل Word/PDF را بارگذاری نمایید...'
    }
];
export const enPlagiarismCheckSteps: readonly InteractiveStep[] = [
    {
        id: 'auditDimension',
        question: '1. Select the Primary Academic Integrity & Originality Audit Focus:',
        inputType: 'options',
        options: [
            { key: 'doctrinal_originality', text: 'Doctrinal Novelty, Literature Differentiation & Patchwriting Detection' },
            { key: 'citation_attribution', text: 'Pinpoint Attribution Verification & Uncredited Paraphrase Screening' },
            { key: 'statute_vs_analysis', text: 'Separating Verbatim Statutes from Original Legal Synthesis' }
        ]
    },
    {
        id: 'strictnessStandard',
        question: '2. Select Audit Rigor & Remediation Deliverables:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'phd_committee', text: 'Doctoral Defense & University Press Committee Audit' },
            { key: 'journal_desk_audit', text: 'Peer-Reviewed Journal Desk-Screening (iThenticate / COPE Standards)' },
            { key: 'rewrite_remediation', text: 'Provide Original Scholarly Rewrites for High-Overlap Passages' }
        ]
    },
    {
        id: 'text_input',
        question: '3. Paste Your Manuscript Excerpt or Upload Full Document:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste your manuscript or upload Word/PDF files for integrity auditing...'
    }
];
export const faPublicationAssistantSteps: readonly InteractiveStep[] = [
    {
        id: 'indexingStandard',
        question: '۱. قالب و تراز نشریه یا ناشر کتاب هدف کدام است؟',
        inputType: 'options',
        options: [
            { key: 'iranian_isc_law', text: 'نشریات علمی ـ پژوهشی حقوقی داخلی (شیوه‌نامه وزارت علوم / ISC)' },
            { key: 'international_law_review', text: 'نشریات حقوقی بین‌المللی (OSCOLA / Bluebook / APA 7th — Scopus / ISI)' },
            { key: 'academic_book_press', text: 'انتشارات معتبر دانشگاهی و تدوین کتاب علمی' }
        ]
    },
    {
        id: 'complianceScope',
        question: '۲. اقدامات الزامی انطباق با شیوه‌نامه نشریه کدامند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'structure_abstract_audit', text: 'ممیزی چکیده ساختاریافته، واژگان کلیدی و ساختار فصول طبق شیوه‌نامه' },
            { key: 'citation_standardization', text: 'یکسان‌سازی تمام پاورقی‌ها و منابع بر پایه الگوی طلایی و شیوه‌نامه مجله' },
            { key: 'language_polish_cover', text: 'ارتقای نثر دانشگاهی و نگارش نامه رسمی به سردبیر (Cover Letter)' }
        ]
    },
    { id: 'url', question: '۳. لینک راهنما و شیوه‌نامه مجله هدف (URL - اختیاری)', description: 'نشانی صفحه «راهنمای نویسندگان» نشریه را وارد یا کپی کنید تا سامانه مستقیماً ضوابط مجله را مطالعه و با دست‌نوشته تطبیق دهد.', placeholder: 'https://journal.example.edu/author-guidelines', inputType: 'text' },
    { id: 'text_input', question: '۴. متن کامل دست‌نوشته، چکیده یا فایل مقاله و شیوه‌نامه را وارد/بارگذاری نمایید:', description: 'متن پژوهش را پیست کنید یا فایل‌های دست‌نوشته و شیوه‌نامه مجله را پیوست نمایید.', inputType: 'textarea', allowMultiple: true, placeholder: 'متن مقاله یا کتاب خود را اینجا وارد یا بارگذاری کنید...' }
];
export const enPublicationAssistantSteps: readonly InteractiveStep[] = [
    {
        id: 'indexingStandard',
        question: '1. Select Target Journal Indexing or Publisher Standard:',
        inputType: 'options',
        options: [
            { key: 'iranian_isc_law', text: 'Accredited Domestic Law Reviews (ISC / Ministry Standards)' },
            { key: 'international_law_review', text: 'International Peer-Reviewed Law Reviews (Bluebook / OSCOLA / APA 7th)' },
            { key: 'academic_book_press', text: 'Academic Book Monograph Publisher Guidelines' }
        ]
    },
    {
        id: 'complianceScope',
        question: '2. Select Mandatory Compliance Actions:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'structure_abstract_audit', text: 'Audit Structured Abstract, Keywords, Word Limits & Section Hierarchy' },
            { key: 'citation_standardization', text: 'Standardize Footnotes & Bibliography to Journal Style + Golden Pattern' },
            { key: 'language_polish_cover', text: 'Editorial Prose Polish & Formal Editor-in-Chief Cover Letter' }
        ]
    },
    { id: 'url', question: '3. Target Journal Guidelines URL (Optional)', description: 'Paste or copy the journal Author Guidelines link for live retrieval and formatting compliance verification.', placeholder: 'https://journal.example.edu/author-guidelines', inputType: 'text' },
    { id: 'text_input', question: '4. Paste Manuscript Text or Upload Article & Author Guideline Files:', description: 'Paste your manuscript or attach both the paper and any downloaded journal guidelines.', inputType: 'textarea', allowMultiple: true, placeholder: 'Paste your manuscript text or attach files...' }
];
export const faCourtRulingPredictionAgentSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enCourtRulingPredictionAgentSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faLegalResearchAgentSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enLegalResearchAgentSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faGenericDocumentSteps: readonly InteractiveStep[] = [...genericTextStep];
export const enGenericDocumentSteps: readonly InteractiveStep[] = [...genericTextStepEn];
export const faGenericDocumentSteps_NoFile: readonly InteractiveStep[] = [...genericTextStep];
export const enGenericDocumentSteps_NoFile: readonly InteractiveStep[] = [...genericTextStepEn];

export const faMultimediaForensicsSteps: readonly InteractiveStep[] = [
    {
        id: 'forensicMediaType',
        question: '۱. نوع دلیل چندرسانه‌ای یا تالار دادرسی زنده',
        description: 'نوع مدرک مکتوب، صوتی، ویدئویی یا شبیه‌سازی محکمه که قصد کالبدشکافی قضایی آن را دارید انتخاب فرمایید.',
        inputType: 'options',
        options: [
            { key: 'written_evidence', text: 'دلیل مکتوب و اسناد ضمیمه پرونده', description: 'تطبیق امضاها، تعارض تاریخ‌ها و ممیزی اصالت ادله کتبی' },
            { key: 'audio_coercion', text: 'فایل صوتی دادرسی، مکالمه یا اظهارات شهود', description: 'پیاده‌سازی زمان‌بندی‌شده همراه با کشف تناقض، استرس کلامی و اکراه' },
            { key: 'video_authenticity', text: 'سند ویدئویی، دوربین مداربسته یا گزارش تصویری', description: 'بازبینی فریم‌به‌فریم پیوستگی وقایع و ممیزی شواهد تصویری' },
            { key: 'live_voice_courtroom', text: 'شبیه‌سازی زنده دیوان آوای دادرسی (تالار ۵گانه)', description: 'جلسه شفاهی با قاضی، دادستان، وکیل طرف مقابل یا هیئت داوری' },
        ],
    },
    {
        id: 'evidentiaryGoal',
        question: '۲. هدف و معیار قضایی ممیزی ادله',
        description: 'محور اصلی بررسی از حیث ادله اثبات دعوا و قانون آیین دادرسی را مشخص کنید.',
        inputType: 'options',
        options: [
            { key: 'confession_contradiction', text: 'کشف اقرار، تناقض اظهارات و تعارض زمانی' },
            { key: 'duress_integrity', text: 'ارزیابی شائبه اکراه، اجبار و اصالت دلیل' },
            { key: 'cross_exam_questions', text: 'تدوین سوالات جرح و پرسش‌های استیضاحی جلسه دادگاه' },
        ],
    },
    {
        id: 'text_input',
        question: '۳. بارگذاری فایل دلیل یا شرح سناریوی جلسه دادرسی',
        description: 'فایل مکتوب، صوتی یا تصویری را پیوست نمایید یا شرح واقعه و پرسش کلیدی پرونده را وارد کنید.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'شرح واقعه پرونده، دقایق حساس فایل یا سوال قضایی را وارد کنید یا فایل پیوست نمایید...',
    },
];

export const enMultimediaForensicsSteps: readonly InteractiveStep[] = [
    {
        id: 'forensicMediaType',
        question: '1. Evidentiary Channel or Voice Courtroom Hall',
        description: 'Select whether auditing written pleadings, audio recordings, video evidence, or rehearsing live oral argument.',
        inputType: 'options',
        options: [
            { key: 'written_evidence', text: 'Written Litigation Exhibits & Case Briefs', description: 'Cross-check signatures, timeline discrepancies, and documentary compliance' },
            { key: 'audio_coercion', text: 'Courtroom Audio, Wiretap, or Witness Testimony', description: 'Timestamped transcription with verbal stress, coercion, and contradiction cues' },
            { key: 'video_authenticity', text: 'Video Footage & CCTV Integrity Audit', description: 'Event continuity review and visual corroboration under evidentiary rules' },
            { key: 'live_voice_courtroom', text: 'Live Voice Courtroom Simulation (5 Halls)', description: 'Interactive oral argument before Bench, Prosecutor, Arbitrator, or Jury' },
        ],
    },
    {
        id: 'evidentiaryGoal',
        question: '2. Primary Forensic & Procedural Objective',
        description: 'Select the controlling evidentiary benchmark under procedural and criminal/civil evidence law.',
        inputType: 'options',
        options: [
            { key: 'confession_contradiction', text: 'Extract Admissions & Impeachment Contradictions' },
            { key: 'duress_integrity', text: 'Assess Coercion, Voluntariness & Admissibility Chain' },
            { key: 'cross_exam_questions', text: 'Generate Cross-Examination & Rebuttal Questions' },
        ],
    },
    {
        id: 'text_input',
        question: '3. Attach Exhibit or Describe Hearing Context',
        description: 'Upload your written, audio, or video file or provide background facts and contested claims.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe key timestamps, witness claims, or attach case files...',
    },
];

export const faMultimediaAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'academicMediaType',
        question: '۱. نوع منبع علمی و کارگاه پژوهشی چندرسانه‌ای',
        description: 'قالب دست‌نوشته، صوت سخنرانی علمی، فیلم آموزشی یا تمرین دفاع دکتری را مشخص فرمایید.',
        inputType: 'options',
        options: [
            { key: 'manuscript_review', text: 'دست‌نوشته علمی، رساله یا مقاله پژوهشی', description: 'واکاوی انتقادی استدلال‌ها، روش تحقیق و انسجام ساختاری' },
            { key: 'lecture_symposium_audio', text: 'فایل صوتی کرسی نظریه‌پردازی، درس‌گفتار یا همایش', description: 'پیاده‌سازی دقیق، استخراج مکتب فکری و گزاره‌سازی علمی' },
            { key: 'video_archive_analysis', text: 'فایل تصویری نشست حقوقی یا دفاع آزمایشی', description: 'جمع‌بندی نکات کلیدی سخنران و نقد علمی مباحث مطروحه' },
            { key: 'doctoral_viva_rehearsal', text: 'شبیه‌سازی صوتی زنده جلسه دفاع رساله (Viva)', description: 'تمرین پاسخگویی به پرسش‌های سخت اساتید داور و راهنما' },
        ],
    },
    {
        id: 'scholarlyObjective',
        question: '۲. خروجی پژوهشی و روش‌شناختی مدنظر',
        description: 'نوع پردازش علمی مورد انتظار از فایل یا جلسه دفاع را انتخاب نمایید.',
        inputType: 'options',
        options: [
            { key: 'doctrinal_synthesis', text: 'استخراج نظریات اساتید و فیش‌برداری ساختاریافته' },
            { key: 'critique_defense_prep', text: 'طراحی پرسش‌های نقادانه هیئت داوران و پاسخ مستدل' },
            { key: 'citation_mapping', text: 'نگاشت مباحث شفاهی به مواد قانونی و منابع کتاب‌شناختی' },
        ],
    },
    {
        id: 'text_input',
        question: '۳. بارگذاری فایل علمی یا درج چکیده و محور دفاع',
        description: 'فایل صوتی، تصویری یا متنی پژوهش را بارگذاری کرده یا عنوان رساله و دغدغه علمی خود را وارد نمایید.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'عنوان پژوهش، نکات مورد تمرکز جلسه دفاع یا فایل علمی را وارد کنید...',
    },
];

export const enMultimediaAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'academicMediaType',
        question: '1. Scholarly Media Format or Oral Defense Mode',
        description: 'Choose manuscript review, lecture/symposium audio transcription, video analysis, or PhD viva rehearsal.',
        inputType: 'options',
        options: [
            { key: 'manuscript_review', text: 'Academic Manuscript, Thesis Chapter, or Law Review Draft', description: 'Structural, methodological, and doctrinal critique' },
            { key: 'lecture_symposium_audio', text: 'Symposium, Keynote, or Jurisprudential Lecture Audio', description: 'Timestamped transcription and doctrinal thesis extraction' },
            { key: 'video_archive_analysis', text: 'Academic Panel or Conference Video Archive', description: 'Key scholarly arguments, schools cited, and methodological synthesis' },
            { key: 'doctoral_viva_rehearsal', text: 'Live PhD Oral Defense / Viva Voce Rehearsal', description: 'Real-time academic panel questioning and counter-argument defense' },
        ],
    },
    {
        id: 'scholarlyObjective',
        question: '2. Research Synthesis Objective',
        description: 'Select the scholarly deliverable required from your uploaded media or oral defense.',
        inputType: 'options',
        options: [
            { key: 'doctrinal_synthesis', text: 'Extract Doctrinal Arguments & Structured Research Notes' },
            { key: 'critique_defense_prep', text: 'Anticipate Examiner Objections & Craft Model Defenses' },
            { key: 'citation_mapping', text: 'Map Spoken Authorities to Statutes & Golden Pattern Footnotes' },
        ],
    },
    {
        id: 'text_input',
        question: '3. Upload Research Media or Provide Thesis Abstract',
        description: 'Attach the scholarly manuscript/audio/video or enter your research abstract and defense focus.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Enter thesis topic, defense questions, or attach media/document...',
    },
];

// --- ADVANCED INTERNATIONAL CITATION AUDITOR & SHEPARDIZER WIZARD STEPS ---
export const faCitationVerifierWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'documentScope',
        question: '۱. نوع سند و زمینه کاربردی ارجاعات',
        description: 'ماهیت و قالب سندی که قصد پایش و اعتبارسنجی ارجاعات و استنادات آن را دارید انتخاب فرمایید.',
        inputType: 'options',
        options: [
            { key: 'litigation_brief', text: 'لایحه دفاعیه، دادخواست یا شکوائیه', description: 'دعاوی حقوقی، تجاری، کیفری و اداری در محاکم دادگستری' },
            { key: 'judicial_opinion', text: 'دادنامه، قرار، یا پیش‌نویس رأی قضایی', description: 'آرای محاکم بدوی، تجدیدنظر، دیوان عالی کشور یا هیئت‌های شبه‌قضایی' },
            { key: 'contract', text: 'قرارداد تجاری، بین‌المللی یا مالی', description: 'شروط قراردادی، اسناد بالادستی، اینکوترمز و اعتبارات اسنادی' },
            { key: 'academic_paper', text: 'مقاله علمی-پژوهشی، رساله دکتری یا کتاب', description: 'استنادهای دکترین، پیشینه تحقیق و استانداردهای مجلات معتبر' },
            { key: 'international_arbitration', text: 'لوایح و دادنامه‌های داوری بین‌المللی', description: 'دعاوی ICC، LCIA، آنسیترال (UNCITRAL) و معاهدات سرمایه‌گذاری' },
            { key: 'citation_list', text: 'فهرست گزیده‌ای از قوانین و آرای مورد استعلام', description: 'بررسی متمرکز وضعیت اعتبار تعدادی مواد قانونی یا دادنامه‌های مشخص' }
        ]
    },
    {
        id: 'legalJurisdiction',
        question: '۲. قلمرو قضایی و نظام حقوقی حاکم بر استنادات',
        description: 'نظام حقوقی و کشور مبنایی که استنادات بر اساس قوانین و رویه قضایی آن باید ارزیابی و راستی‌آزمایی شوند را تعیین فرمایید.',
        inputType: 'options',
        options: [
            { key: 'iran', text: 'جمهوری اسلامی ایران (قوانین مصوب، وحدت رویه و نظرات مشورتی)', description: 'قوانین مجلس، مصوبات مجمع، آرای وحدت رویه دیوان عالی، دیوان عدالت اداری' },
            { key: 'us_law', text: 'ایالات متحده آمریکا (US Federal & State Law)', description: 'Federal Statutes, SCOTUS, Circuit Courts, Restatements of the Law' },
            { key: 'uk_common_law', text: 'کامن‌لا بریتانیا، انگلستان و ولز (UK Common Law)', description: 'Acts of Parliament, UK Supreme Court, Privy Council & Precedents' },
            { key: 'civil_law_europe', text: 'حقوق نوشته اروپایی / رومی-ژرمنی (فرانسه، آلمان و سوئیس)', description: 'Code Civil, BGB, Cour de Cassation, Bundesgerichtshof' },
            { key: 'international_law', text: 'حقوق بین‌الملل، معاهدات ملل متحد و داوری بازرگانی', description: 'CISG, UN Treaties, ICJ Judgments, New York Convention 1958' },
            { key: 'eu_echr', text: 'حقوق اتحادیه اروپا و دادگاه حقوق بشر اروپا (EU & ECHR)', description: 'EU Regulations, Directives, CJEU (Curia), ECHR (HUDOC)' },
            { key: 'mena_gcc', text: 'منطقه منا و شورای همکاری خلیج فارس (امارات، عربستان، مصر)', description: 'Federal Laws, Cassation Courts, Sharia-Compliant Commercial Codes' },
            { key: 'comparative', text: 'تحلیل تطبیقی چندجانبه بین‌المللی (Comparative Systems)', description: 'تطبیق همزمان استنادها در دو یا چند نظام حقوقی و استخراج نقاط تمایز' }
        ]
    },
    {
        id: 'sourceTypes',
        question: '۳. دسته‌بندی منابع مرجع جهت پایش و ممیزی',
        description: 'کدام رده از هنجارها و اسناد حقوقی در این متن باید تحت تفتیش و ممیزی اعتبار قرار گیرند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'statutes', text: 'قوانین موضوعه، کدهای قانونی و مصوبات پارلمان', description: 'قانون مدنی، مجازات، تجارت، آیین دادرسی، Acts, Codes & Statutes' },
            { key: 'precedents', text: 'آرای وحدت رویه، سوابق قضایی و دادنامه‌های لازم‌الاتباع', description: 'Judicial Precedents, Leading Cases, Supreme Court Decisions' },
            { key: 'treaties', text: 'معاهدات، کنوانسیون‌های بین‌المللی و قوانین نمونه', description: 'Treaties, Bilateral Investment Treaties (BITs), Model Laws' },
            { key: 'regulations', text: 'آیین‌نامه‌ها، تصویب‌نامه‌های دولتی و بخشنامه‌های اجرایی', description: 'Executive Regulations, Decrees, Circulars & Statutory Instruments' },
            { key: 'advisory', text: 'نظریات مشورتی، تفاسیر رسمی و دکترین‌های برجسته حقوقی', description: 'Advisory Opinions, Restatements, Jurisprudential Scholarly Doctrine' }
        ]
    },
    {
        id: 'citationStandard',
        question: '۴. شیوه‌نامه استاندارد استناد و فرمت‌بندی ارجاعات',
        description: 'خروجی تصحیح استنادات بر اساس کدام استاندارد رسمی ارجاع‌دهی دانشگاهی یا قضایی تنظیم گردد؟',
        inputType: 'options',
        options: [
            { key: 'bluebook', text: 'استاندارد رسمی بلوبوک (The Bluebook / ALWD)', description: 'استاندارد مرجع بین‌المللی برای دادنامه‌ها و مقالات حقوقی (US Style)' },
            { key: 'oscola', text: 'استاندارد حقوقی آکسفورد (OSCOLA)', description: 'استاندارد دانشگاه‌های بریتانیا و کشورهای عضو نظام کامن‌لا' },
            { key: 'apa_chicago', text: 'استانداردهای علمی دانشگاهی (APA 7th / Chicago Style)', description: 'فرمت استاندارد نشریات علمی-پژوهشی و رساله‌های دکتری حقوق' },
            { key: 'judicial_ir', text: 'شیوه‌نامه استاندارد دادنامه‌ها و مراجع قضایی ایران', description: 'نام مصوبه، شماره دوره، تاریخ تصویب، مأخذ روزنامه رسمی، شماره دادنامه' },
            { key: 'ecli_celex', text: 'استانداردهای استنادی اتحادیه اروپا (CELEX / ECLI)', description: 'سیستم شناسه رویه قضایی اروپا و استناد به مصوبات اتحادیه اروپا' },
            { key: 'auto_detect', text: 'تشخیص هوشمند متناسب با قلمرو قضایی انتخابی', description: 'اعمال خودکار معتبرترین استاندارد ارجاع متناسب با حوزه حقوقی' }
        ]
    },
    {
        id: 'verificationDepth',
        question: '۵. ابعاد ارزیابی و سطوح اعتبارسنجی تحلیلی',
        description: 'چه جنبه‌هایی از ارجاعات باید در گزارش تخصصی مورد کالبدشکافی دقیق قرار گیرد؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'temporal_repeal', text: 'پایش حیات هنجاری: تشخیص نسخ صریح، نسخ ضمنی و اصلاحات', description: 'تشخیص دقیق مواد منسوخ، پایان مهلت آزمایشی و تغییرات قانون‌گذاری' },
            { key: 'shepardizing_negative', text: 'تحلیل درمان منفی رویه قضایی (Shepardizing / KeyCite Flags)', description: 'ردیابی نقض آرای پیشین (Overruled)، تضییق (Distinguished) یا تردید' },
            { key: 'phantom_hallucination', text: 'کشف ارجاعات جعلی، تحریف‌شده یا توهم هوش مصنوعی (Hallucination)', description: 'احراز وجود خارجی شماره ماده، دادنامه و عدم تحریف مفاد آن' },
            { key: 'hierarchy_conflict', text: 'آزمون سلسله‌مراتب هنجارها (Hierarchy of Norms & Lex Superior)', description: 'بررسی عدم تعارض آیین‌نامه با قانون و عدم تعارض قانون با قانون اساسی' },
            { key: 'superseding_alternatives', text: 'استخراج استنادات جایگزین مدرن و رویه‌های متأخر برنده', description: 'معرفی قوانین و آرای وحدت رویه جدیدتر جهت تقویت بنیادین استدلال' }
        ]
    },
    {
        id: 'legalText',
        question: '۶. متن حقوقی، گزاره‌های استنادی یا بارگذاری اسناد',
        description: 'متن کامل یا گزیده‌ای از لایحه، دادخواست، رأی یا فهرستی از استنادهای حقوقی مد نظر خود را وارد فرمایید (امکان پیوست فایل PDF، Word یا متنی نیز فراهم است).',
        inputType: 'textarea',
        placeholder: 'مثال: متن لایحه دفاعیه حاوی استناد به مواد قانونی، کنوانسیون‌های بین‌المللی یا آرای وحدت رویه...'
    }
];

export const enCitationVerifierWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'documentScope',
        question: '1. Document Type & Legal Context',
        description: 'Select the nature and context of the document containing the citations to be audited.',
        inputType: 'options',
        options: [
            { key: 'litigation_brief', text: 'Litigation Brief, Petition, or Pleadings', description: 'Civil, commercial, criminal, or administrative court submissions' },
            { key: 'judicial_opinion', text: 'Judicial Judgment, Ruling, or Court Decision', description: 'Trial, appellate, supreme court decisions or arbitral awards' },
            { key: 'contract', text: 'Commercial or International Agreement', description: 'Contractual covenants, governing law clauses, Incoterms, LC rules' },
            { key: 'academic_paper', text: 'Scholarly Law Review Article or Doctoral Thesis', description: 'Doctrinal scholarship, literature review, and academic footnotes' },
            { key: 'international_arbitration', text: 'International Arbitration Submissions or Awards', description: 'ICC, LCIA, UNCITRAL rules, and bilateral investment treaties' },
            { key: 'citation_list', text: 'Standalone Citation Inventory or Statutory Queries', description: 'Direct verification of specific statutes, sections, or judicial authorities' }
        ]
    },
    {
        id: 'legalJurisdiction',
        question: '2. Governing Legal Jurisdiction & System',
        description: 'Specify the governing legal system and sovereign jurisdiction against which all citations must be verified.',
        inputType: 'options',
        options: [
            { key: 'iran', text: 'Iran Legal System (Statutes, Supreme Court Precedents & Advisory Opinions)', description: 'Islamic Consultative Assembly laws, Supreme Court Unified Precedents' },
            { key: 'us_law', text: 'United States (US Federal & State Law)', description: 'US Code, Supreme Court (SCOTUS), Federal Circuit Courts, Restatements' },
            { key: 'uk_common_law', text: 'United Kingdom & Common Law (England & Wales)', description: 'Acts of Parliament, UK Supreme Court, Privy Council, English Reports' },
            { key: 'civil_law_europe', text: 'Continental Civil Law (France, Germany & Switzerland)', description: 'Code Civil, BGB, Cour de Cassation, Bundesgerichtshof' },
            { key: 'international_law', text: 'Public & Private International Law & Arbitration', description: 'CISG, UN Treaties, ICJ Judgments, New York Convention 1958' },
            { key: 'eu_echr', text: 'European Union & European Court of Human Rights (EU & ECHR)', description: 'EU Regulations, Directives, CJEU (Curia), ECHR (HUDOC)' },
            { key: 'mena_gcc', text: 'MENA & GCC Jurisdictions (UAE, Saudi Arabia, Egypt, Qatar)', description: 'Federal Laws, Cassation Court Rulings, Commercial & Civil Codes' },
            { key: 'comparative', text: 'Comparative Multi-Jurisdictional Cross-Audit', description: 'Simultaneous cross-jurisdictional verification and conflict resolution' }
        ]
    },
    {
        id: 'sourceTypes',
        question: '3. Legal Authority Categories for Audit',
        description: 'Which tiers of normative legal sources in this document should undergo rigorous auditing?',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'statutes', text: 'Statutes, Codes & Parliamentary Acts', description: 'Civil Codes, Penal Codes, Commercial Codes, Statutory Acts' },
            { key: 'precedents', text: 'Binding Precedents, Case Law & Judicial Decisions', description: 'Appellate rulings, Supreme Court precedents, stare decisis authorities' },
            { key: 'treaties', text: 'International Treaties, Conventions & Model Laws', description: 'Multilateral conventions, BITs, UNCITRAL Model Laws' },
            { key: 'regulations', text: 'Executive Regulations, Decrees & Administrative Circulars', description: 'Statutory instruments, ministerial bylaws, administrative orders' },
            { key: 'advisory', text: 'Advisory Opinions, Restatements & Scholarly Doctrines', description: 'Judicial advisory opinions, institutional commentaries, leading treatises' }
        ]
    },
    {
        id: 'citationStandard',
        question: '4. Citation Formatting Standard & Style Manual',
        description: 'Select the citation formatting standard to which references should be standardized and verified.',
        inputType: 'options',
        options: [
            { key: 'bluebook', text: 'The Bluebook: A Uniform System of Citation (ALWD)', description: 'Premier US standard for legal briefs, law review articles, and federal courts' },
            { key: 'oscola', text: 'Oxford Standard for Citation of Legal Authorities (OSCOLA)', description: 'Standard citation system for UK, Commonwealth, and international law journals' },
            { key: 'apa_chicago', text: 'Academic Standards (APA 7th Edition / Chicago Style)', description: 'Standard for interdisciplinary legal research and doctoral dissertations' },
            { key: 'judicial_ir', text: 'Official Iranian Judicial & Statutory Citation Standard', description: 'Official gazette number, legislative period, court ruling serial format' },
            { key: 'ecli_celex', text: 'European Legal Citation Standards (CELEX / ECLI)', description: 'Standard European Case Law Identifier and EU legislative numbering' },
            { key: 'auto_detect', text: 'Smart Auto-Detection based on Governing Jurisdiction', description: 'Automatically maps the most prestigious citation standard for the jurisdiction' }
        ]
    },
    {
        id: 'verificationDepth',
        question: '5. Auditing Dimensions & Analytical Depth',
        description: 'Select the depth and analytical dimensions of the citation verification report.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'temporal_repeal', text: 'Normative Currency: Explicit/Implicit Repeals & Amendments', description: 'Detects abrogated statutes, sunsetted provisions, and legislative modifications' },
            { key: 'shepardizing_negative', text: 'Negative Treatment Analysis (Shepardizing / KeyCite Flags)', description: 'Identifies overruled precedents, distinguished rulings, or questioned ratio' },
            { key: 'phantom_hallucination', text: 'Phantom / AI Citation Hallucination Detection', description: 'Detects non-existent statutes, invented cases, and distorted citations' },
            { key: 'hierarchy_conflict', text: 'Hierarchy of Norms & Constitutional Consistency (Lex Superior)', description: 'Evaluates statutory conflicts against constitutional and treaty benchmarks' },
            { key: 'superseding_alternatives', text: 'Modern Superseding Authorities & Superior Precedents', description: 'Recommends recent and unassailable statutes and precedent replacements' }
        ]
    },
    {
        id: 'legalText',
        question: '6. Legal Text, Citations, or Document Attachments',
        description: 'Paste your full legal brief, contract provisions, judgment text, or list of citations (file uploads in PDF/Word also supported).',
        inputType: 'textarea',
        placeholder: 'Paste the legal brief, pleading, or statutory citations for validation...'
    }
];


// --- UNIFIED ANALYTICAL CALCULATOR WIZARD STEPS ---

export const faAnalyticalCalculatorWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'calculationType',
        question: 'چه نوع محاسبه حقوقی یا مالی را می‌خواهید انجام دهید؟',
        inputType: 'options',
        options: [
            { key: 'contractDamages', text: 'خسارات قراردادی و عدم النفع (بین‌المللی)', description: 'محاسبه خسارت متوقعه، اعتمادی، وجه التزام و اصل کاهش خسارت (CISG Art. 74 / Hadley)' },
            { key: 'statutoryInterest', text: 'بهره قانونی و سود قراردادی پیش و پس از رأی', description: 'محاسبه بهره ساده و مرکب تجاری/دادگاهی بر اساس نرخ مرجع قلمرو منتخب' },
            { key: 'limitationPeriod', text: 'مرور زمان و مواعد قانونی طرح دعوا', description: 'تعیین تاریخ انقضای مرور زمان، تعلیق، انقطاع و تعارض قوانین مواعد در نظام‌های مختلف' },
            { key: 'arbitrationCosts', text: 'برآورد هزینه داوری بین‌المللی (ICC / LCIA / SIAC / UNCITRAL)', description: 'محاسبه تعرفه اداری دیوان داوری، دستمزد داوران و سپرده اولیه بر پایه ارزش خواسته' },
            { key: 'courtCosts', text: 'هزینه دادرسی', description: 'برای دعاوی مالی و غیرمالی' },
            { key: 'latePaymentDamages', text: 'خسارت تأخیر تأدیه', description: 'بر اساس شاخص‌های بانک مرکزی' },
            { key: 'dowry', text: 'مهریه', description: 'محاسبه ارزش روز مهریه نقدی یا سکه' },
            { key: 'diyah', text: 'دیه', description: 'برای صدمات مختلف بر اساس نرخ سالانه' },
            { key: 'arbitratorFee', text: 'حق‌الزحمه داوری داخلی', description: 'بر اساس تعرفه رسمی آیین‌نامه حق‌الزحمه داوری' },
            { key: 'lawyerFee', text: 'حق‌الوکاله وکیل', description: 'بر اساس تعرفه رسمی وکلا' },
            { key: 'expertFee', text: 'دستمزد کارشناس', description: 'بر اساس تعرفه رسمی کارشناسان' },
            { key: 'governmentalHalfTenth', text: 'نیم‌عشر اجرایی', description: 'هزینه دولتی اجرای احکام' },
            { key: 'notaryFee', text: 'هزینه دفترخانه', description: 'برای خدمات مختلف دفتر اسناد رسمی' }
        ]
    },
    // International Contract Damages Steps
    { id: 'contractDamages_measure', question: 'مبنای محاسبه خسارت قراردادی کدام است؟', inputType: 'options', options: [{ key: 'expectation', text: 'خسارت انتظار (Expectation / Loss of Bargain + Lost Profit)' }, { key: 'reliance', text: 'خسارت اعتماد (Reliance / Wasted Expenditure)' }, { key: 'restitution', text: 'استرداد عوضین و منافع غیرقانونی (Restitution)' }, { key: 'liquidated', text: 'ممیزی وجه التزام و سقف مسئولیت (Liquidated Damages vs Penalty)' }], showIf: { stepId: 'calculationType', answerKey: ['contractDamages'] } },
    { id: 'contractDamages_principalAndCurrency', question: 'ارزش قرارداد و مبلغ ادعایی (به همراه واحد پولی) چقدر است؟', inputType: 'text', placeholder: 'مثال: 2,500,000 USD', showIf: { stepId: 'calculationType', answerKey: ['contractDamages'] } },
    { id: 'contractDamages_breachDetails', question: 'شرح نقض تعهد، هزینه‌های جبرانی یا اقدامات کاهش خسارت (Mitigation) را بنویسید:', inputType: 'textarea', placeholder: 'مثال: عدم تحویل کالا در بندر روتردام، خرید جایگزین به نرخ بالاتر، عدم النفع از دست رفته...', showIf: { stepId: 'calculationType', answerKey: ['contractDamages'] } },

    // Statutory Interest Steps
    { id: 'statutoryInterest_principal', question: 'مبلغ اصل دین و واحد پول کدام است؟', inputType: 'text', placeholder: 'مثال: 750,000 EUR', showIf: { stepId: 'calculationType', answerKey: ['statutoryInterest'] } },
    { id: 'statutoryInterest_datesAndRate', question: 'تاریخ شروع/پاسخ، نرخ مرجع (قراردادی یا قانونی نظیر SOFR/EURIBOR/Statutory Rate) و نوع (ساده/مرکب) را ذکر کنید:', inputType: 'text', placeholder: 'مثال: از 2022-05-10 تا 2025-11-01، بهره قانونی تجاری سالانه 8% ساده', showIf: { stepId: 'calculationType', answerKey: ['statutoryInterest'] } },

    // Limitation Period Steps
    { id: 'limitationPeriod_claimNature', question: 'ماهیت دعوا و قانون حاکم کدام است؟', inputType: 'options', options: [{ key: 'contract', text: 'دعوای قراردادی (Contractual Claim)' }, { key: 'tort', text: 'مسئولیت مدنی و شبه جرم (Tort / Delict)' }, { key: 'administrative', text: 'دعوای اداری یا مالیاتی (Judicial Review / Tax)' }, { key: 'award_enforcement', text: 'اجرای رأی داوری یا حکم خارجی (Enforcement)' }], showIf: { stepId: 'calculationType', answerKey: ['limitationPeriod'] } },
    { id: 'limitationPeriod_dates', question: 'تاریخ حادث شدن نقض/زیان، تاریخ کشف ضرر و رویدادهای تعلیق/انقطاع (Tolling/Acknowledgment) را بنویسید:', inputType: 'textarea', placeholder: 'مثال: وقوع نقض در 2021-03-15، مکاتبه پذیرش بدهی در 2023-06-01...', showIf: { stepId: 'calculationType', answerKey: ['limitationPeriod'] } },

    // International Arbitration Costs Steps
    { id: 'arbitrationCosts_institution', question: 'نهاد و مقررات داوری کدام است؟', inputType: 'options', options: [{ key: 'icc', text: 'دیوان داوری اتاق بازرگانی بین‌المللی (ICC Rules)' }, { key: 'lcia', text: 'دادگاه داوری بین‌المللی لندن (LCIA)' }, { key: 'siac', text: 'مرکز داوری بین‌المللی سنگاپور (SIAC)' }, { key: 'uncitral', text: 'داوری موردی آنسیترال (UNCITRAL Ad Hoc)' }, { key: 'icsid', text: 'داوری سرمایه‌گذاری ایکسید (ICSID)' }], showIf: { stepId: 'calculationType', answerKey: ['arbitrationCosts'] } },
    { id: 'arbitrationCosts_disputeValue', question: 'ارزش کل خواسته و خواسته متقابل (به USD یا EUR) و تعداد داوران (تک‌داور یا ۳ داور) چیست؟', inputType: 'text', placeholder: 'مثال: 15,000,000 USD — هیئت داوری سه نفره', showIf: { stepId: 'calculationType', answerKey: ['arbitrationCosts'] } },

    // Court Costs Steps
    { id: 'courtCosts_claimType', question: 'نوع دعوا چیست؟', inputType: 'options', options: [{ key: 'financial', text: 'مالی' }, { key: 'non_financial', text: 'غیرمالی' }], showIf: { stepId: 'calculationType', answerKey: ['courtCosts'] } },
    { id: 'courtCosts_claimValue', question: 'ارزش خواسته (به ریال) چقدر است؟', inputType: 'text', placeholder: 'مثال: 5000000000', showIf: { stepId: 'courtCosts_claimType', answerKey: ['financial'] } },
    { id: 'courtCosts_proceedingStage', question: 'مرحله رسیدگی کدام است؟', inputType: 'options', options: [{ key: 'initial', text: 'مرحله بدوی' }, { key: 'appeal', text: 'مرحله تجدیدنظر' }, { key: 'cassation', text: 'مرحله فرجام‌خواهی' }], showIf: { stepId: 'calculationType', answerKey: ['courtCosts'] } },

    // Late Payment Damages Steps
    { id: 'latePaymentDamages_principalAmount', question: 'مبلغ اصل دین (به ریال) چقدر است؟', inputType: 'text', placeholder: '1000000000', showIf: { stepId: 'calculationType', answerKey: ['latePaymentDamages'] } },
    { id: 'latePaymentDamages_startDate', question: 'تاریخ سررسید دین چه زمانی بوده است؟', inputType: 'text', placeholder: 'مثال: ۱۳۸۵/۰۱/۱۵', showIf: { stepId: 'calculationType', answerKey: ['latePaymentDamages'] } },
    { id: 'latePaymentDamages_endDate', question: 'تا چه تاریخی محاسبه شود؟', inputType: 'text', placeholder: 'مثال: ۱۴۰۳/۰۵/۲۰ (برای امروز خالی بگذارید)', showIf: { stepId: 'calculationType', answerKey: ['latePaymentDamages'] } },

    // Dowry Steps
    { id: 'dowry_dowryType', question: 'نوع مهریه چیست؟', inputType: 'options', options: [{ key: 'cash', text: 'وجه نقد' }, { key: 'coins', text: 'سکه طلا' }], showIf: { stepId: 'calculationType', answerKey: ['dowry'] } },
    { id: 'dowry_amount', question: 'مبلغ (به ریال) یا تعداد سکه چقدر است؟', inputType: 'text', placeholder: '500000000', showIf: { stepId: 'calculationType', answerKey: ['dowry'] } },
    { id: 'dowry_yearOfMarriage', question: 'سال وقوع عقد چه سالی است؟', inputType: 'text', placeholder: '1380', showIf: { stepId: 'dowry_dowryType', answerKey: ['cash'] } },

    // Diyah Steps
    { id: 'diyah_injuryDescription', question: 'شرح صدمه وارده را بنویسید.', inputType: 'textarea', placeholder: 'مثال: شکستگی استخوان بینی', showIf: { stepId: 'calculationType', answerKey: ['diyah'] } },
    { id: 'diyah_yearOfPayment', question: 'دیه به نرخ چه سالی باید پرداخت شود؟', inputType: 'text', placeholder: '1403', showIf: { stepId: 'calculationType', answerKey: ['diyah'] } },

    // Arbitrator Fee Steps
    {
        id: 'arbitratorFee_panelType',
        question: 'ساختار داوری و مرجع تعیین حق‌الزحمه کدام است؟',
        inputType: 'options',
        options: [
            { key: 'sole_arbitrator', text: 'داور واحد (تک‌داور اختصاصی یا اتفاقی)' },
            { key: 'three_member_panel', text: 'هیئت داوری سه نفره (تقسیم حق‌الزحمه میان سرداور و داوران اختصاصی)' },
            { key: 'institutional_domestic', text: 'مرکز داوری اتاق بازرگانی یا کانون کارشناسان/وکلا' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['arbitratorFee'] }
    },
    { id: 'arbitratorFee_disputeValue', question: 'مبلغ مورد اختلاف (به ریال) چقدر است؟', inputType: 'text', placeholder: '20000000000', showIf: { stepId: 'calculationType', answerKey: ['arbitratorFee'] } },
    {
        id: 'arbitratorFee_stage',
        question: 'وضعیت رسیدگی و صدور رأی داوری چگونه است؟',
        inputType: 'options',
        options: [
            { key: 'final_award', text: 'صدور رأی نهایی و فصل خصومت کامل (۱۰۰٪ تعرفه)' },
            { key: 'settlement', text: 'انصراف، استرداد یا سازش پیش از صدور رأی (۵۰٪ تعرفه)' },
            { key: 'preliminary_jurisdiction', text: 'رسیدگی صرف به صلاحیت یا قرار اعدادی/ابطال شرط' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['arbitratorFee'] }
    },
    
    // Lawyer Fee Steps
    { id: 'lawyerFee_claimType', question: 'نوع دعوا چیست؟', inputType: 'options', options: [{ key: 'financial', text: 'مالی' }, { key: 'non_financial', text: 'غیرمالی یا کیفری' }], showIf: { stepId: 'calculationType', answerKey: ['lawyerFee'] } },
    { id: 'lawyerFee_claimValue', question: 'ارزش خواسته (به ریال) چقدر است؟', inputType: 'text', placeholder: '1000000000', showIf: { stepId: 'lawyerFee_claimType', answerKey: ['financial'] } },
    { id: 'lawyerFee_proceedingStage', question: 'مرحله رسیدگی کدام است؟', inputType: 'options', options: [{ key: 'initial', text: 'مرحله بدوی' }, { key: 'appeal', text: 'مرحله تجدیدنظر' }], showIf: { stepId: 'calculationType', answerKey: ['lawyerFee'] } },

    // Expert Fee Steps
    { id: 'expertFee_expertiseSubject', question: 'موضوع کارشناسی چیست؟', inputType: 'text', placeholder: 'مثال: ارزیابی ملک مسکونی', showIf: { stepId: 'calculationType', answerKey: ['expertFee'] } },
    { id: 'expertFee_assetValue', question: 'ارزش تقریبی موضوع کارشناسی یا خواسته پرونده (به ریال) چقدر است؟', inputType: 'text', placeholder: 'مثال: 50000000000 (در امور غیرمالی: غیرمالی قید شود)', showIf: { stepId: 'calculationType', answerKey: ['expertFee'] } },
    {
        id: 'expertFee_scope',
        question: 'تعداد کارشناسان و مرجع ارجاع کدام است؟',
        inputType: 'options',
        options: [
            { key: 'single_expert', text: 'کارشناس واحد رسمی دادگستری' },
            { key: 'three_panel', text: 'هیئت کارشناسی ۳ نفره (اعتراض اول)' },
            { key: 'five_seven_panel', text: 'هیئت کارشناسی ۵ یا ۷ نفره' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['expertFee'] }
    },

    // Governmental Half-Tenth Steps
    { id: 'governmentalHalfTenth_judgmentAmount', question: 'مبلغ محکوم به (به ریال) چقدر است؟', inputType: 'text', placeholder: '750000000', showIf: { stepId: 'calculationType', answerKey: ['governmentalHalfTenth'] } },
    {
        id: 'governmentalHalfTenth_enforcementStage',
        question: 'وضعیت اجرای حکم و اقدام محکوم‌علیه مطابق مواد ۱۵۸ و ۱۶۰ قانون اجرای احکام مدنی چیست؟',
        inputType: 'options',
        options: [
            { key: 'post_grace_forced', text: 'عدم پرداخت در مهلت ۱۰ روزه اجرائیه و ادامه عملیات توقیف (تمام نیم‌عشر)' },
            { key: 'within_10_days', text: 'تأدیه یا معرفی مال قابل استیفاء ظرف ۱۰ روز از ابلاغ اجرائیه (معافیت/تخفیف قانونی)' },
            { key: 'settlement_compromise', text: 'گزارش اصلاحی یا سازش و انصراف محکوم‌له پس از صدور اجرائیه (نصف نیم‌عشر)' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['governmentalHalfTenth'] }
    },
    {
        id: 'governmentalHalfTenth_payer',
        question: 'وضعیت محکوم‌علیه و درخواست اعسار از نیم‌عشر چگونه است؟',
        inputType: 'options',
        options: [
            { key: 'private_debtor', text: 'شخص حقیقی یا حقوقی غیردولتی (وصول نقدی یا تقسیط)' },
            { key: 'bankruptcy_esar', text: 'دارای حکم اعسار قطعی یا مشمول استثنائات قانونی پرداخت' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['governmentalHalfTenth'] }
    },

    // Notary Fee Steps
    { id: 'notaryFee_serviceType', question: 'نوع خدمت مورد نظر چیست؟', inputType: 'text', placeholder: 'مثال: تنظیم سند قطعی ملک', showIf: { stepId: 'calculationType', answerKey: ['notaryFee'] } },
    { id: 'notaryFee_transactionValue', question: 'مبلغ معامله یا ارزش سند (به ریال) چقدر است؟ (در صورت وجود)', inputType: 'text', placeholder: '30000000000', showIf: { stepId: 'calculationType', answerKey: ['notaryFee'] } }
];

export const enAnalyticalCalculatorWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'calculationType',
        question: 'What legal or financial computation do you want to perform?',
        inputType: 'options',
        options: [
            { key: 'contractDamages', text: 'International Contract Damages & Loss of Profit', description: 'Expectation, reliance, restitution, mitigation & liquidated damages vs penalty audit (CISG Art. 74 / Hadley)' },
            { key: 'statutoryInterest', text: 'Pre-Judgment & Post-Judgment Statutory Interest', description: 'Simple vs compound commercial interest computation under governing national or contract reference rates' },
            { key: 'limitationPeriod', text: 'Statutory Limitation & Cross-Border Time-Bar Calculator', description: 'Accrual, discovery rule, tolling/acknowledgment & choice-of-law deadline analysis' },
            { key: 'arbitrationCosts', text: 'International Arbitration Fee Scale (ICC / LCIA / SIAC / UNCITRAL)', description: 'Estimate administrative charges, tribunal fees & advance on costs by claim quantum' },
            { key: 'courtCosts', text: 'Court Filing Costs', description: 'For financial and non-financial claims' },
            { key: 'latePaymentDamages', text: 'Late Payment / Inflation Delay Damages', description: 'Based on Central Bank / statutory indices' },
            { key: 'dowry', text: 'Dowry (Mahriyeh)', description: 'Calculate current indexed value of cash or gold coin dowry' },
            { key: 'diyah', text: 'Diyah (Blood Money)', description: 'For various injuries based on the annual statutory rate' },
            { key: 'arbitratorFee', text: 'Domestic Arbitrator Fee', description: 'Based on the official domestic tariff' },
            { key: 'lawyerFee', text: 'Counsel / Lawyer Fee Tariff', description: 'Based on the official counsel tariff or fee shifting rules' },
            { key: 'expertFee', text: 'Expert Witness Fee', description: 'Based on the official expert witness tariff' },
            { key: 'governmentalHalfTenth', text: 'Execution Costs (Half-Tenth)', description: 'Governmental fee for executing judgments' },
            { key: 'notaryFee', text: 'Notary Public Fee', description: 'For various notary public services' }
        ]
    },
    // Contract Damages Steps
    { id: 'contractDamages_measure', question: 'Select the legal measure of damages:', inputType: 'options', options: [{ key: 'expectation', text: 'Expectation Damages (Loss of Bargain + Consequential Lost Profit)' }, { key: 'reliance', text: 'Reliance Interest (Wasted Pre-Contract & Performance Costs)' }, { key: 'restitution', text: 'Restitution / Unjust Enrichment Disgorgement' }, { key: 'liquidated', text: 'Liquidated Damages Clause Enforceability & Cap Audit' }], showIf: { stepId: 'calculationType', answerKey: ['contractDamages'] } },
    { id: 'contractDamages_principalAndCurrency', question: 'Contract price and total claimed loss (with currency):', inputType: 'text', placeholder: 'e.g., 2,500,000 USD', showIf: { stepId: 'calculationType', answerKey: ['contractDamages'] } },
    { id: 'contractDamages_breachDetails', question: 'Describe the breach, cover/replacement costs, mitigation steps, and foreseeability facts:', inputType: 'textarea', placeholder: 'e.g., Failure to deliver LNG cargo at Rotterdam; cover purchase at spot market premium...', showIf: { stepId: 'calculationType', answerKey: ['contractDamages'] } },

    // Statutory Interest Steps
    { id: 'statutoryInterest_principal', question: 'Enter the principal debt amount and currency:', inputType: 'text', placeholder: 'e.g., 750,000 EUR', showIf: { stepId: 'calculationType', answerKey: ['statutoryInterest'] } },
    { id: 'statutoryInterest_datesAndRate', question: 'Provide accrual dates, rate benchmark (Contractual / Statutory / SOFR / EURIBOR), and compounding method:', inputType: 'text', placeholder: 'e.g., From 2022-05-10 to 2025-11-01 at 8% p.a. simple statutory commercial interest', showIf: { stepId: 'calculationType', answerKey: ['statutoryInterest'] } },

    // Limitation Period Steps
    { id: 'limitationPeriod_claimNature', question: 'What is the cause of action?', inputType: 'options', options: [{ key: 'contract', text: 'Breach of Contract (Domestic or CISG)' }, { key: 'tort', text: 'Tort / Delict / Extra-Contractual Liability' }, { key: 'administrative', text: 'Administrative Judicial Review / Tax Appeal' }, { key: 'award_enforcement', text: 'Recognition & Enforcement of Foreign Judgment / Arbitral Award' }], showIf: { stepId: 'calculationType', answerKey: ['limitationPeriod'] } },
    { id: 'limitationPeriod_dates', question: 'Specify breach/injury date, discovery date, and any tolling, standstill, or debt-acknowledgment events:', inputType: 'textarea', placeholder: 'e.g., Breach occurred 2021-03-15; latent defect discovered 2022-09-10; written acknowledgment 2023-06-01...', showIf: { stepId: 'calculationType', answerKey: ['limitationPeriod'] } },

    // International Arbitration Costs Steps
    { id: 'arbitrationCosts_institution', question: 'Select the arbitral institution or rules:', inputType: 'options', options: [{ key: 'icc', text: 'ICC International Court of Arbitration' }, { key: 'lcia', text: 'London Court of International Arbitration (LCIA)' }, { key: 'siac', text: 'Singapore International Arbitration Centre (SIAC)' }, { key: 'uncitral', text: 'UNCITRAL Ad Hoc Arbitration' }, { key: 'icsid', text: 'ICSID Investor-State Arbitration' }], showIf: { stepId: 'calculationType', answerKey: ['arbitrationCosts'] } },
    { id: 'arbitrationCosts_disputeValue', question: 'Enter aggregate amount in dispute (claims + counterclaims in USD/EUR) and tribunal size:', inputType: 'text', placeholder: 'e.g., 15,000,000 USD — 3-member arbitral tribunal', showIf: { stepId: 'calculationType', answerKey: ['arbitrationCosts'] } },

    // Court Costs Steps
    { id: 'courtCosts_claimType', question: 'What is the type of claim?', inputType: 'options', options: [{ key: 'financial', text: 'Financial' }, { key: 'non_financial', text: 'Non-Financial' }], showIf: { stepId: 'calculationType', answerKey: ['courtCosts'] } },
    { id: 'courtCosts_claimValue', question: 'What is the value of the claim (in Rials)?', inputType: 'text', placeholder: 'e.g., 5000000000', showIf: { stepId: 'courtCosts_claimType', answerKey: ['financial'] } },
    { id: 'courtCosts_proceedingStage', question: 'What is the stage of the proceeding?', inputType: 'options', options: [{ key: 'initial', text: 'Initial Stage' }, { key: 'appeal', text: 'Appeal Stage' }, { key: 'cassation', text: 'Cassation Stage' }], showIf: { stepId: 'calculationType', answerKey: ['courtCosts'] } },

    // Late Payment Damages Steps
    { id: 'latePaymentDamages_principalAmount', question: 'What is the principal amount (in Rials)?', inputType: 'text', placeholder: '1000000000', showIf: { stepId: 'calculationType', answerKey: ['latePaymentDamages'] } },
    { id: 'latePaymentDamages_startDate', question: 'What was the due date of the debt?', inputType: 'text', placeholder: 'e.g., 1385/01/15', showIf: { stepId: 'calculationType', answerKey: ['latePaymentDamages'] } },
    { id: 'latePaymentDamages_endDate', question: 'Until what date should it be calculated?', inputType: 'text', placeholder: 'e.g., 1403/05/20 (leave blank for today)', showIf: { stepId: 'calculationType', answerKey: ['latePaymentDamages'] } },

    // Dowry Steps
    { id: 'dowry_dowryType', question: 'What is the type of dowry?', inputType: 'options', options: [{ key: 'cash', text: 'Cash' }, { key: 'coins', text: 'Gold Coins' }], showIf: { stepId: 'calculationType', answerKey: ['dowry'] } },
    { id: 'dowry_amount', question: 'What is the amount (in Rials) or number of coins?', inputType: 'text', placeholder: '500000000', showIf: { stepId: 'calculationType', answerKey: ['dowry'] } },
    { id: 'dowry_yearOfMarriage', question: 'What is the year of marriage?', inputType: 'text', placeholder: '1380', showIf: { stepId: 'dowry_dowryType', answerKey: ['cash'] } },

    // Diyah Steps
    { id: 'diyah_injuryDescription', question: 'Describe the injury.', inputType: 'textarea', placeholder: 'e.g., Broken nose bone', showIf: { stepId: 'calculationType', answerKey: ['diyah'] } },
    { id: 'diyah_yearOfPayment', question: 'For which year should the diyah rate be used?', inputType: 'text', placeholder: '1403', showIf: { stepId: 'calculationType', answerKey: ['diyah'] } },

    // Arbitrator Fee Steps
    {
        id: 'arbitratorFee_panelType',
        question: 'What is the arbitral panel structure?',
        inputType: 'options',
        options: [
            { key: 'sole_arbitrator', text: 'Sole Arbitrator' },
            { key: 'three_member_panel', text: 'Three-Member Arbitral Tribunal' },
            { key: 'institutional_domestic', text: 'Chamber of Commerce / Institutional Domestic Arbitration' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['arbitratorFee'] }
    },
    { id: 'arbitratorFee_disputeValue', question: 'What is the disputed amount (in Rials)?', inputType: 'text', placeholder: '20000000000', showIf: { stepId: 'calculationType', answerKey: ['arbitratorFee'] } },
    {
        id: 'arbitratorFee_stage',
        question: 'What stage did the arbitral proceeding reach?',
        inputType: 'options',
        options: [
            { key: 'final_award', text: 'Full Final Award Rendered (100% Tariff)' },
            { key: 'settlement', text: 'Consent Award / Pre-Hearing Settlement (Partial Tariff)' },
            { key: 'preliminary_jurisdiction', text: 'Bifurcated Jurisdiction / Preliminary Ruling Only' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['arbitratorFee'] }
    },

    // Lawyer Fee Steps
    { id: 'lawyerFee_claimType', question: 'What is the type of claim?', inputType: 'options', options: [{ key: 'financial', text: 'Financial' }, { key: 'non_financial', text: 'Non-Financial or Criminal' }], showIf: { stepId: 'calculationType', answerKey: ['lawyerFee'] } },
    { id: 'lawyerFee_claimValue', question: 'What is the value of the claim (in Rials)?', inputType: 'text', placeholder: '1000000000', showIf: { stepId: 'lawyerFee_claimType', answerKey: ['financial'] } },
    { id: 'lawyerFee_proceedingStage', question: 'What is the stage of the proceeding?', inputType: 'options', options: [{ key: 'initial', text: 'Initial Stage' }, { key: 'appeal', text: 'Appeal Stage' }], showIf: { stepId: 'calculationType', answerKey: ['lawyerFee'] } },

    // Expert Fee Steps
    { id: 'expertFee_expertiseSubject', question: 'What is the subject of the expert assessment?', inputType: 'text', placeholder: 'e.g., Appraisal of a residential property', showIf: { stepId: 'calculationType', answerKey: ['expertFee'] } },
    { id: 'expertFee_assetValue', question: 'What is the estimated asset or disputed value (in Rials)?', inputType: 'text', placeholder: 'e.g., 50000000000 (or Non-Financial)', showIf: { stepId: 'calculationType', answerKey: ['expertFee'] } },
    {
        id: 'expertFee_scope',
        question: 'Specify single expert vs panel composition:',
        inputType: 'options',
        options: [
            { key: 'single_expert', text: 'Single Official Court Expert' },
            { key: 'three_panel', text: '3-Member Expert Review Panel' },
            { key: 'five_seven_panel', text: '5- or 7-Member Senior Expert Panel' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['expertFee'] }
    },

    // Governmental Half-Tenth Steps
    { id: 'governmentalHalfTenth_judgmentAmount', question: 'What is the judgment amount (in Rials)?', inputType: 'text', placeholder: '750000000', showIf: { stepId: 'calculationType', answerKey: ['governmentalHalfTenth'] } },
    {
        id: 'governmentalHalfTenth_enforcementStage',
        question: 'Select the judgment execution compliance stage (Arts. 158 & 160 Civil Judgments Enforcement Act):',
        inputType: 'options',
        options: [
            { key: 'post_grace_forced', text: 'Unpaid past 10-day writ grace period / Compulsory attachment (Full 5%)' },
            { key: 'within_10_days', text: 'Paid or seizable asset tendered within 10 days of writ notice (Statutory exemption/reduction)' },
            { key: 'settlement_compromise', text: 'Consent settlement / withdrawal after writ issuance (Reduced tariff)' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['governmentalHalfTenth'] }
    },
    {
        id: 'governmentalHalfTenth_payer',
        question: 'Select judgment debtor status:',
        inputType: 'options',
        options: [
            { key: 'private_debtor', text: 'Private Individual or Commercial Entity' },
            { key: 'bankruptcy_esar', text: 'Insolvency / Hardship Decree (E’sar) or Statutory Exemption' }
        ],
        showIf: { stepId: 'calculationType', answerKey: ['governmentalHalfTenth'] }
    },

    // Notary Fee Steps
    { id: 'notaryFee_serviceType', question: 'What is the type of service?', inputType: 'text', placeholder: 'e.g., Definitive property deed', showIf: { stepId: 'calculationType', answerKey: ['notaryFee'] } },
    { id: 'notaryFee_transactionValue', question: 'What is the transaction value or document value (in Rials)? (if any)', inputType: 'text', placeholder: '30000000000', showIf: { stepId: 'calculationType', answerKey: ['notaryFee'] } }
];


// --- NEW BANKING WIZARD STEPS ---
export const faBankingWizardSteps: readonly InteractiveStep[] = [
    { 
        id: 'disputeDomain', 
        question: '۱. حوزه اصلی اختلاف بانکی شما چیست؟', 
        inputType: 'options', 
        options: [
            { key: 'loan', text: 'تسهیلات و تعهدات' },
            { key: 'guarantee', text: 'ضمانت‌نامه‌ها' },
            { key: 'lc', text: 'اعتبارات اسنادی' },
            { key: 'check', text: 'چک و اسناد تجاری' },
            { key: 'ebanking', text: 'پرداخت الکترونیک' },
            { key: 'mortgage', text: 'وثیقه و رهن' },
            { key: 'fraud', text: 'جرائم بانکی' }
        ] 
    },
    { 
        id: 'documents', 
        question: '۲. بارگذاری مستندات اصلی', 
        inputType: 'textarea', 
        allowMultiple: true, 
        description: 'قرارداد، صورت‌حساب، چک، ضمانت‌نامه، مکاتبات و... را بارگذاری کنید. سیستم اطلاعات را خودکار استخراج می‌کند.'
    },
    {
        id: 'loanIssues',
        question: '۳. موضوع دقیق اختلاف تسهیلات چیست؟',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeDomain', answerKey: ['loan'] },
        options: [
            { key: 'interest_dispute', text: 'اختلاف در محاسبه سود، کارمزد یا جریمه' },
            { key: 'reschedule_request', text: 'درخواست امهال، تقسیط یا اعسار' },
            { key: 'collection_dispute', text: 'اعتراض به نحوه وصول مطالبات یا اجرای وثیقه' },
            { key: 'contract_annulment', text: 'ادعای بطلان قرارداد یا شروط آن' }
        ]
    },
    {
        id: 'guaranteeIssues',
        question: '۳. موضوع دقیق اختلاف ضمانت‌نامه چیست؟',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeDomain', answerKey: ['guarantee'] },
        options: [
            { key: 'improper_call', text: 'اعتراض به اجرای (مطالبه وجه) ضمانت‌نامه' },
            { key: 'demand_payment', text: 'مطالبه وجه ضمانت‌نامه از بانک' },
            { key: 'extension_dispute', text: 'اختلاف در مورد تمدید یا ابطال ضمانت‌نامه' }
        ]
    },
    {
        id: 'lcIssues',
        question: '۳. موضوع دقیق اختلاف اعتبار اسنادی چیست؟',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeDomain', answerKey: ['lc'] },
        options: [
            { key: 'discrepancy', text: 'مغایرت اسنادی (Discrepancy)' },
            { key: 'bank_refusal', text: 'امتناع بانک از پرداخت وجه اعتبار' },
            { key: 'fraud_claim', text: 'ادعای تقلب در معامله یا اسناد' }
        ]
    },
    { 
        id: 'userNotes', 
        question: '۴. شرح مختصر پرونده و خواسته شما', 
        inputType: 'textarea', 
        placeholder: 'شرح دهید چه اتفاقی افتاده، طرفین چه کسانی هستند، مبالغ و تاریخ‌های کلیدی را ذکر کنید و خواسته خود را بیان نمایید.'
    },
    { 
        id: 'userGoal', 
        question: '۵. خروجی نهایی مورد نظر شما چیست؟', 
        inputType: 'options', 
        options: [
            { key: 'draft_claim', text: 'تنظیم پیش‌نویس دادخواست یا اعتراض' },
            { key: 'injunction_request', text: 'تنظیم درخواست توقف اجرا یا تأمین خواسته' },
            { key: 'negotiation_letter', text: 'تنظیم نامه مذاکره یا پیشنهاد مصالحه' }
        ]
    }
];

export const enBankingWizardSteps: readonly InteractiveStep[] = [
    { 
        id: 'disputeDomain', 
        question: '1. What is the main area of your banking dispute?', 
        inputType: 'options', 
        options: [
            { key: 'loan', text: 'Loans & Facilities' },
            { key: 'guarantee', text: 'Guarantees & Bonds' },
            { key: 'lc', text: 'Letters of Credit (LC)' },
            { key: 'check', text: 'Checks & Negotiable Instruments' },
            { key: 'ebanking', text: 'E-Banking & Payments' },
            { key: 'mortgage', text: 'Mortgage & Collateral' },
            { key: 'fraud', text: 'Banking Crimes' }
        ] 
    },
    { 
        id: 'documents', 
        question: '2. Upload Main Documents', 
        inputType: 'textarea', 
        allowMultiple: true, 
        description: 'Upload contracts, statements, checks, guarantees, correspondence, etc. The system will automatically extract information.'
    },
    {
        id: 'loanIssues',
        question: '3. What is the specific issue with the loan?',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeDomain', answerKey: ['loan'] },
        options: [
            { key: 'interest_dispute', text: 'Dispute over calculation of interest, fees, or penalties' },
            { key: 'reschedule_request', text: 'Request for rescheduling, installments, or insolvency' },
            { key: 'collection_dispute', text: 'Objection to collection methods or collateral execution' },
            { key: 'contract_annulment', text: 'Claim of contract or clause invalidity' }
        ]
    },
    {
        id: 'guaranteeIssues',
        question: '3. What is the specific issue with the guarantee?',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeDomain', answerKey: ['guarantee'] },
        options: [
            { key: 'improper_call', text: 'Objection to the call (demand for payment) on the guarantee' },
            { key: 'demand_payment', text: 'Demanding payment of the guarantee from the bank' },
            { key: 'extension_dispute', text: 'Dispute regarding the extension or cancellation of the guarantee' }
        ]
    },
    {
        id: 'lcIssues',
        question: '3. What is the specific issue with the Letter of Credit?',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeDomain', answerKey: ['lc'] },
        options: [
            { key: 'discrepancy', text: 'Document Discrepancy' },
            { key: 'bank_refusal', text: 'Bank\'s refusal to honor the credit' },
            { key: 'fraud_claim', text: 'Allegation of fraud in the transaction or documents' }
        ]
    },
    { 
        id: 'userNotes', 
        question: '4. Brief description of the case and your request', 
        inputType: 'textarea', 
        placeholder: 'Describe what happened, who the parties are, mention key amounts and dates, and state your request.'
    },
    { 
        id: 'userGoal', 
        question: '5. What is your desired final output?', 
        inputType: 'options', 
        options: [
            { key: 'draft_claim', text: 'Draft a petition or objection' },
            { key: 'injunction_request', text: 'Draft a request for an injunction or suspension' },
            { key: 'negotiation_letter', text: 'Draft a negotiation letter or settlement proposal' }
        ]
    }
];

// --- CUSTOMS WIZARD STEPS (NEW - DETAILED) ---
export const faCustomsWizardSteps: readonly InteractiveStep[] = [
    { 
        id: 'disputeType', 
        question: '۱. نوع اختلاف گمرکی شما چیست؟', 
        inputType: 'options', 
        options: [
            { key: 'valuation', text: 'ارزش‌گذاری کالا' },
            { key: 'classification', text: 'طبقه‌بندی تعرفه' },
            { key: 'origin', text: 'منشأ کالا' },
            { key: 'declaration', text: 'اظهارنامه و تشریفات' },
            { key: 'seizure', text: 'توقیف کالا یا دارایی' },
            { key: 'penalty', text: 'جرائم و تخلفات اداری' },
            { key: 'other', text: 'سایر موارد' }
        ]
    },
    { 
        id: 'documents', 
        question: '۲. بارگذاری مستندات اصلی', 
        inputType: 'textarea', 
        allowMultiple: true, 
        description: 'حداقل یک ابلاغیه، اظهارنامه، فاکتور یا بارنامه را بارگذاری کنید. سیستم به طور خودکار اطلاعات را استخراج می‌کند.'
    },
    {
        id: 'valuation_reasons',
        question: '۳. دلایل اعتراض به ارزش‌گذاری چیست؟',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['valuation'] },
        options: [
            { key: 'transaction_value_rejected', text: 'ارزش تراکنشی (قیمت خرید) پذیرفته نشده است' },
            { key: 'incorrect_method', text: 'روش ارزش‌گذاری گمرک نادرست است' },
            { key: 'adjustment_error', text: 'تعدیلات ارزش (هزینه حمل، بیمه) اشتباه محاسبه شده' },
            { key: 'transfer_pricing_issue', text: 'موضوع قیمت‌گذاری انتقالی در نظر گرفته نشده' }
        ]
    },
    {
        id: 'classification_reasons',
        question: '۳. دلایل اعتراض به طبقه‌بندی تعرفه چیست؟',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['classification'] },
        options: [
            { key: 'incorrect_hs_code', text: 'کد تعرفه (HS Code) اعمال‌شده اشتباه است' },
            { key: 'misinterpretation', text: 'تفسیر نادرست از قواعد طبقه‌بندی' },
            { key: 'exemption_not_applied', text: 'معافیت تعرفه‌ای اعمال نشده است' }
        ]
    },
    {
        id: 'seizure_reasons',
        question: '۳. دلیل توقیف کالا چیست و مبنای اعتراض شما کدام است؟',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['seizure'] },
        options: [
            { key: 'smuggling_allegation', text: 'اتهام قاچاق نادرست است' },
            { key: 'documentation_issue', text: 'نقص اسنادی ادعاشده صحیح نیست' },
            { key: 'procedural_error', text: 'فرآیند توقیف قانونی نبوده است' },
            { key: 'request_release_bond', text: 'درخواست آزادسازی با سپردن وثیقه' }
        ]
    },
     {
        id: 'penalty_reasons',
        question: '۳. دلیل جریمه چیست و مبنای اعتراض شما کدام است؟',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['penalty'] },
        options: [
            { key: 'no_intent', text: 'عدم وجود سوء نیت یا عمد' },
            { key: 'calculation_error', text: 'مبلغ جریمه اشتباه محاسبه شده' },
            { key: 'force_majeure', text: 'وجود شرایط فورس ماژور' },
            { key: 'legal_basis_dispute', text: 'مبنای قانونی جریمه مورد اختلاف است' }
        ]
    },
    { 
        id: 'briefDescription', 
        question: '۴. شرح مختصر پرونده', 
        inputType: 'textarea', 
        placeholder: 'شرح دهید چه اتفاقی افتاده، طرفین چه کسانی هستند، مبالغ و تاریخ‌های کلیدی را ذکر کنید و خواسته خود را بیان نمایید.'
    },
    { 
        id: 'userGoal', 
        question: '۵. خروجی مورد نظر شما چیست؟', 
        inputType: 'options', 
        options: [
            { key: 'administrative_appeal', text: 'پیش‌نویس اعتراض اداری' },
            { key: 'suspension_request', text: 'درخواست توقف اجرا / رفع توقیف فوری' },
            { key: 'analysis_strategy', text: 'تحلیل اولیه و پیشنهاد استراتژی' }
        ]
    }
];

export const enCustomsWizardSteps: readonly InteractiveStep[] = [
    { 
        id: 'disputeType', 
        question: '1. What is the type of your customs dispute?', 
        inputType: 'options', 
        options: [
            { key: 'valuation', text: 'Valuation of Goods' },
            { key: 'classification', text: 'Tariff Classification' },
            { key: 'origin', text: 'Country of Origin' },
            { key: 'declaration', text: 'Declaration & Formalities' },
            { key: 'seizure', text: 'Seizure of Goods or Assets' },
            { key: 'penalty', text: 'Penalties & Administrative Violations' },
            { key: 'other', text: 'Other' }
        ]
    },
    { 
        id: 'documents', 
        question: '2. Upload Main Documents', 
        inputType: 'textarea', 
        allowMultiple: true, 
        description: 'Upload at least one notice, declaration, invoice, or bill of lading. The system will automatically extract information.'
    },
    {
        id: 'valuation_reasons',
        question: '3. What are the reasons for objecting to the valuation?',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['valuation'] },
        options: [
            { key: 'transaction_value_rejected', text: 'Transaction value (purchase price) was not accepted' },
            { key: 'incorrect_method', text: 'Customs valuation method is incorrect' },
            { key: 'adjustment_error', text: 'Value adjustments (e.g., freight, insurance) were miscalculated' },
            { key: 'transfer_pricing_issue', text: 'Transfer pricing was not considered' }
        ]
    },
    {
        id: 'classification_reasons',
        question: '3. What are the reasons for objecting to the tariff classification?',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['classification'] },
        options: [
            { key: 'incorrect_hs_code', text: 'The applied HS Code is incorrect' },
            { key: 'misinterpretation', text: 'Misinterpretation of classification rules' },
            { key: 'exemption_not_applied', text: 'A tariff exemption was not applied' }
        ]
    },
    {
        id: 'seizure_reasons',
        question: '3. What is the reason for seizure and the basis of your objection?',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['seizure'] },
        options: [
            { key: 'smuggling_allegation', text: 'The smuggling allegation is incorrect' },
            { key: 'documentation_issue', text: 'The claimed documentary defect is not valid' },
            { key: 'procedural_error', text: 'The seizure process was not legal' },
            { key: 'request_release_bond', text: 'Requesting release upon posting a bond' }
        ]
    },
    {
        id: 'penalty_reasons',
        question: '3. What is the reason for the penalty and the basis of your objection?',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'disputeType', answerKey: ['penalty'] },
        options: [
            { key: 'no_intent', text: 'Lack of bad faith or intent' },
            { key: 'calculation_error', text: 'The penalty amount was miscalculated' },
            { key: 'force_majeure', text: 'Existence of force majeure conditions' },
            { key: 'legal_basis_dispute', text: 'The legal basis for the penalty is disputed' }
        ]
    },
    { 
        id: 'briefDescription', 
        question: '4. Brief Case Description', 
        inputType: 'textarea', 
        placeholder: 'Describe what happened, who the parties are, mention key amounts and dates, and state your request.'
    },
    { 
        id: 'userGoal', 
        question: '5. What is your desired output?', 
        inputType: 'options', 
        options: [
            { key: 'administrative_appeal', text: 'Draft an administrative appeal' },
            { key: 'suspension_request', text: 'Request suspension of execution / urgent release' },
            { key: 'analysis_strategy', text: 'Initial analysis and strategy proposal' }
        ]
    }
];

// --- NEW GOVERNMENTAL SANCTIONS WIZARD STEPS ---
export const faSanctionsWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'dispute_subject',
        question: '۱. موضوع اصلی تخلف تعزیراتی چیست؟',
        description: 'دسته اصلی اختلاف خود را انتخاب کنید تا ویزارد شما را راهنمایی کند.',
        inputType: 'options',
        options: [
            { key: 'pricing_hoarding', text: 'گران‌فروشی / احتکار', description: 'گران‌فروشی، عدم درج قیمت، احتکار کالاهای اساسی' },
            { key: 'substandard_food', text: 'کالای غیراستاندارد / مواد غذایی', description: 'عدم رعایت استاندارد، تخلفات بهداشتی، تقلب در کیفیت' },
            { key: 'smuggling_distribution', text: 'قاچاق / عرضه خارج از شبکه', description: 'عرضه کالای قاچاق یا کالای یارانه‌ای خارج از شبکه توزیع' },
            { key: 'invoicing', text: 'عدم صدور فاکتور / فاکتور صوری', description: 'فروش بدون فاکتور معتبر یا ارائه فاکتور خلاف واقع' },
            { key: 'misleading_ads', text: 'تبلیغات گمراه‌کننده', description: 'تبلیغ خلاف واقع در مورد کیفیت یا قیمت کالا و خدمات' },
            { key: 'unlicensed_activity', text: 'فعالیت بدون پروانه', description: 'فعالیت صنفی بدون داشتن پروانه کسب معتبر' },
            { key: 'other', text: 'سایر موارد' }
        ]
    },
    {
        id: 'documents',
        question: '۲. بارگذاری اسناد و مدارک',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'فاکتور، عکس محصول، گزارش بازرسی، ابلاغیه تعزیرات و سایر مدارک را بارگذاری کنید. هوش مصنوعی اطلاعات کلیدی را به صورت خودکار استخراج خواهد کرد.'
    },
    {
        id: 'pricing_hoarding_details',
        question: '۳. جزئیات تخلف (گران‌فروشی/احتکار)',
        inputType: 'textarea',
        showIf: { stepId: 'dispute_subject', answerKey: ['pricing_hoarding'] },
        placeholder: 'مقدار کالا، قیمت مصوب، قیمت فروش و سایر جزئیات را ذکر کنید...'
    },
    {
        id: 'substandard_food_details',
        question: '۳. جزئیات تخلف (کالای غیراستاندارد)',
        inputType: 'textarea',
        showIf: { stepId: 'dispute_subject', answerKey: ['substandard_food'] },
        placeholder: 'نوع عیب کالا (بهداشتی، کیفی)، شماره استاندارد (در صورت وجود) و محل خرید را ذکر کنید...'
    },
    {
        id: 'brief_description',
        question: '۴. شرح مختصر واقعه و خواسته شما',
        inputType: 'textarea',
        placeholder: 'خلاصه‌ای از اتفاقات، تاریخ‌های کلیدی، نام طرفین و خواسته نهایی خود را به طور خلاصه بیان کنید.',
    },
    {
        id: 'urgency',
        question: '۵. آیا موضوع شما فوریت دارد؟',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'بله، فوری است', description: 'نیاز به اقدام فوری مانند توقف عرضه یا توقیف کالا وجود دارد.' },
            { key: 'normal', text: 'خیر، عادی است', description: 'پرونده در روال عادی پیگیری می‌شود.' }
        ]
    },
    {
        id: 'userGoal',
        question: '۶. کدام خروجی حقوقی را نیاز دارید؟',
        description: 'هوش مصنوعی پیش‌نویس سند انتخابی شما را بر اساس اطلاعات ارائه شده تنظیم خواهد کرد.',
        inputType: 'options',
        options: [
            { key: 'complaint', text: 'پیش‌نویس شکوائیه تعزیراتی' },
            { key: 'injunction', text: 'پیش‌نویس درخواست توقف عرضه / توقیف کالا' },
            { key: 'lab_test', text: 'پیش‌نویس درخواست کارشناسی / آزمایشگاه' },
            { key: 'triage_report', text: 'گزارش تحلیلی پرونده (راهبرد و مدارک لازم)' }
        ]
    }
];

export const enSanctionsWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'dispute_subject',
        question: '1. What is the main subject of the sanction violation?',
        description: 'Select the main category of your dispute to guide the wizard.',
        inputType: 'options',
        options: [
            { key: 'pricing_hoarding', text: 'Overpricing / Hoarding', description: 'Overpricing, not displaying prices, hoarding essential goods' },
            { key: 'substandard_food', text: 'Substandard Goods / Food Items', description: 'Non-compliance with standards, health violations, quality fraud' },
            { key: 'smuggling_distribution', text: 'Smuggling / Out-of-Network Distribution', description: 'Distributing smuggled or subsidized goods outside the official network' },
            { key: 'invoicing', text: 'No Invoice / Fake Invoice', description: 'Sales without a valid invoice or providing a false invoice' },
            { key: 'misleading_ads', text: 'Misleading Advertising', description: 'False advertising regarding the quality or price of goods and services' },
            { key: 'unlicensed_activity', text: 'Unlicensed Activity', description: 'Operating a business without a valid license' },
            { key: 'other', text: 'Other' }
        ]
    },
    {
        id: 'documents',
        question: '2. Upload Documents and Evidence',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload invoices, product photos, inspection reports, sanction notices, and other documents. The AI will automatically extract key information.'
    },
    {
        id: 'pricing_hoarding_details',
        question: '3. Violation Details (Overpricing/Hoarding)',
        inputType: 'textarea',
        showIf: { stepId: 'dispute_subject', answerKey: ['pricing_hoarding'] },
        placeholder: 'Specify the quantity of goods, official price, sale price, and other details...'
    },
    {
        id: 'substandard_food_details',
        question: '3. Violation Details (Substandard Goods)',
        inputType: 'textarea',
        showIf: { stepId: 'dispute_subject', answerKey: ['substandard_food'] },
        placeholder: 'Specify the type of defect (health, quality), standard number (if any), and place of purchase...'
    },
    {
        id: 'brief_description',
        question: '4. Brief Description of Events and Your Request',
        inputType: 'textarea',
        placeholder: 'Briefly state what happened, key dates, names of parties, and your ultimate request.',
    },
    {
        id: 'urgency',
        question: '5. Is your matter urgent?',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'Yes, it is urgent', description: 'Requires immediate action like suspending sales or seizing goods.' },
            { key: 'normal', text: 'No, it is a standard procedure', description: 'The case will be pursued through normal channels.' }
        ]
    },
    {
        id: 'userGoal',
        question: '6. Which legal output do you need?',
        description: 'The AI will draft the selected document based on the information you have provided.',
        inputType: 'options',
        options: [
            { key: 'complaint', text: 'Draft a Sanctions Complaint' },
            { key: 'injunction', text: 'Draft a Request to Suspend Sales / Seize Goods' },
            { key: 'lab_test', text: 'Draft a Request for Expert / Lab Analysis' },
            { key: 'triage_report', text: 'Generate a Case Analysis Report (Strategy & Docs)' }
        ]
    }
];

// --- NEW ADMINISTRATIVE COURT WIZARD STEPS ---
const faAdminCourtUserGoalOptions = {
    annulment_petition: { key: 'annulment_petition', text: 'پیش‌نویس دادخواست ابطال تصمیم' },
    injunction_motion: { key: 'injunction_motion', text: 'پیش‌نویس درخواست دستور موقت / تعلیق اجرا' },
    compensation_claim: { key: 'compensation_claim', text: 'پیش‌نویس دادخواست مطالبه خسارت' },
    reinstatement_claim: { key: 'reinstatement_claim', text: 'پیش‌نویس دادخواست بازگشت به کار' },
    compel_issuance_petition: { key: 'compel_issuance_petition', text: 'پیش‌نویس دادخواست الزام به صدور مجوز' },
    triage_report: { key: 'triage_report', text: 'گزارش تحلیلی پرونده (راهبرد و مدارک لازم)' }
};

const enAdminCourtUserGoalOptions = {
    annulment_petition: { key: 'annulment_petition', text: 'Draft Annulment Petition' },
    injunction_motion: { key: 'injunction_motion', text: 'Draft Injunction / Stay of Execution Motion' },
    compensation_claim: { key: 'compensation_claim', text: 'Draft Compensation Claim' },
    reinstatement_claim: { key: 'reinstatement_claim', text: 'Draft Reinstatement Claim' },
    compel_issuance_petition: { key: 'compel_issuance_petition', text: 'Draft Petition to Compel Issuance' },
    triage_report: { key: 'triage_report', text: 'Case Analysis Report (Strategy & Required Docs)' }
};

const faAdminCourtFinalStepQuestion = '۶. کدام خروجی حقوقی را نیاز دارید؟';
const faAdminCourtFinalStepDescription = 'هوش مصنوعی پیش‌نویس سند انتخابی شما را بر اساس اطلاعات ارائه شده تنظیم خواهد کرد.';
const enAdminCourtFinalStepQuestion = '6. Which legal output do you need?';
const enAdminCourtFinalStepDescription = 'The AI will draft the selected document based on the information you have provided.';

export const faAdminCourtWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'disputeDomain',
        question: '۱. نوع پرونده شما در دیوان عدالت اداری چیست؟',
        description: 'دسته اصلی اختلاف خود را انتخاب کنید تا ویزارد شما را راهنمایی کند.',
        inputType: 'options',
        options: [
            { key: 'annulment', text: 'ابطال تصمیم/بخشنامه', description: 'اعتراض به آیین‌نامه‌ها، بخشنامه‌ها و مصوبات دولتی' },
            { key: 'employment', text: 'دعاوی استخدامی/انضباطی', description: 'شکایت از آرای هیأت‌های تخلفات، اخراج، بازنشستگی' },
            { key: 'procurement', text: 'مناقصه/قرارداد دولتی', description: 'اعتراض به نتایج مناقصه یا شرایط قراردادهای دولتی' },
            { key: 'expropriation', text: 'تملک/اجرای تصمیم اموال', description: 'اختلافات مربوط به تملک اراضی توسط دولت' },
            { key: 'compel_issuance', text: 'الزام به صدور مجوز/پروانه', description: 'در صورت امتناع دستگاه از صدور مجوزهای قانونی' },
            { key: 'compensation', text: 'مطالبه خسارت از دستگاه دولتی', description: 'خسارات ناشی از اقدامات یا تصمیمات غیرقانونی' },
            { key: 'injunction', text: 'درخواست مستقل دستور موقت', description: 'برای جلوگیری فوری از اجرای یک تصمیم اداری' }
        ]
    },
    {
        id: 'defendantAgency',
        question: '۲. طرف شکایت شما کدام دستگاه اجرایی است؟',
        inputType: 'text',
        placeholder: 'مثال: شهرداری تهران، وزارت بهداشت، سازمان تأمین اجتماعی'
    },
    {
        id: 'documents',
        question: '۳. بارگذاری اسناد و مدارک',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'رأی کمیسیون، مصوبه مورد اعتراض، اخطاریه‌ها و سایر مدارک را بارگذاری کنید. هوش مصنوعی اطلاعات کلیدی را به صورت خودکار استخراج خواهد کرد.'
    },
    {
        id: 'briefDescription',
        question: '۴. شرح مختصر واقعه و خواسته شما',
        inputType: 'textarea',
        placeholder: 'خلاصه‌ای از اتفاقات، تاریخ‌های کلیدی، نام طرفین و خواسته نهایی خود را به طور خلاصه بیان کنید.',
    },
    {
        id: 'urgency',
        question: '۵. آیا موضوع شما فوریت دارد؟',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'بله، فوری است', description: 'نیاز به اقدام فوری مانند دستور موقت یا توقف عملیات اجرایی وجود دارد.' },
            { key: 'normal', text: 'خیر، عادی است', description: 'پرونده در روال عادی اداری یا قضایی پیگیری می‌شود.' }
        ]
    },
    // Conditional Final Steps
    { id: 'userGoal_annulment', question: faAdminCourtFinalStepQuestion, description: faAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['annulment'] }, options: [ faAdminCourtUserGoalOptions.annulment_petition, faAdminCourtUserGoalOptions.injunction_motion, faAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_employment', question: faAdminCourtFinalStepQuestion, description: faAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['employment'] }, options: [ faAdminCourtUserGoalOptions.annulment_petition, faAdminCourtUserGoalOptions.reinstatement_claim, faAdminCourtUserGoalOptions.injunction_motion, faAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_procurement', question: faAdminCourtFinalStepQuestion, description: faAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['procurement'] }, options: [ faAdminCourtUserGoalOptions.annulment_petition, faAdminCourtUserGoalOptions.injunction_motion, faAdminCourtUserGoalOptions.compensation_claim, faAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_expropriation', question: faAdminCourtFinalStepQuestion, description: faAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['expropriation'] }, options: [ faAdminCourtUserGoalOptions.annulment_petition, faAdminCourtUserGoalOptions.compensation_claim, faAdminCourtUserGoalOptions.injunction_motion, faAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_compel_issuance', question: faAdminCourtFinalStepQuestion, description: faAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['compel_issuance'] }, options: [ faAdminCourtUserGoalOptions.compel_issuance_petition, faAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_compensation', question: faAdminCourtFinalStepQuestion, description: faAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['compensation'] }, options: [ faAdminCourtUserGoalOptions.compensation_claim, faAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_injunction', question: faAdminCourtFinalStepQuestion, description: faAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['injunction'] }, options: [ faAdminCourtUserGoalOptions.injunction_motion, faAdminCourtUserGoalOptions.triage_report ] }
];
export const enAdminCourtWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'disputeDomain',
        question: '1. What is your case type in the Administrative Court?',
        description: 'Select the main category of your dispute to guide the wizard.',
        inputType: 'options',
        options: [
            { key: 'annulment', text: 'Annulment of a Decision/Directive', description: 'Objecting to governmental regulations, circulars, and decisions' },
            { key: 'employment', text: 'Employment/Disciplinary Claims', description: 'Complaints against disciplinary board rulings, dismissal, retirement' },
            { key: 'procurement', text: 'Tender/Government Contract', description: 'Objecting to tender results or government contract terms' },
            { key: 'expropriation', text: 'Expropriation/Enforcement on Property', description: 'Disputes related to government land acquisition' },
            { key: 'compel_issuance', text: 'Compelling Issuance of a License/Permit', description: 'When an agency refuses to issue a legal permit' },
            { key: 'compensation', text: 'Claiming Damages from a Government Agency', description: 'Damages resulting from illegal actions or decisions' },
            { key: 'injunction', text: 'Independent Request for an Injunction', description: 'To urgently prevent the execution of an administrative decision' }
        ]
    },
    {
        id: 'defendantAgency',
        question: '2. Which administrative body are you suing?',
        inputType: 'text',
        placeholder: 'e.g., Tehran Municipality, Ministry of Health, Social Security Organization'
    },
    {
        id: 'documents',
        question: '3. Upload Documents and Evidence',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload commission rulings, the protested regulation, notices, and other documents. The AI will automatically extract key information.'
    },
    {
        id: 'briefDescription',
        question: '4. Brief Description of Events and Your Request',
        inputType: 'textarea',
        placeholder: 'Briefly describe what happened, key dates, names of parties, and your ultimate request.',
    },
    {
        id: 'urgency',
        question: '5. Is your matter urgent?',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'Yes, it is urgent', description: 'Requires immediate action like an injunction or stay of execution.' },
            { key: 'normal', text: 'No, it is a standard procedure', description: 'The case will be pursued through normal administrative or judicial channels.' }
        ]
    },
    // Conditional Final Steps
    { id: 'userGoal_annulment', question: enAdminCourtFinalStepQuestion, description: enAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['annulment'] }, options: [ enAdminCourtUserGoalOptions.annulment_petition, enAdminCourtUserGoalOptions.injunction_motion, enAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_employment', question: enAdminCourtFinalStepQuestion, description: enAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['employment'] }, options: [ enAdminCourtUserGoalOptions.annulment_petition, enAdminCourtUserGoalOptions.reinstatement_claim, enAdminCourtUserGoalOptions.injunction_motion, enAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_procurement', question: enAdminCourtFinalStepQuestion, description: enAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['procurement'] }, options: [ enAdminCourtUserGoalOptions.annulment_petition, enAdminCourtUserGoalOptions.injunction_motion, enAdminCourtUserGoalOptions.compensation_claim, enAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_expropriation', question: enAdminCourtFinalStepQuestion, description: enAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['expropriation'] }, options: [ enAdminCourtUserGoalOptions.annulment_petition, enAdminCourtUserGoalOptions.compensation_claim, enAdminCourtUserGoalOptions.injunction_motion, enAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_compel_issuance', question: enAdminCourtFinalStepQuestion, description: enAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['compel_issuance'] }, options: [ enAdminCourtUserGoalOptions.compel_issuance_petition, enAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_compensation', question: enAdminCourtFinalStepQuestion, description: enAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['compensation'] }, options: [ enAdminCourtUserGoalOptions.compensation_claim, enAdminCourtUserGoalOptions.triage_report ] },
    { id: 'userGoal_injunction', question: enAdminCourtFinalStepQuestion, description: enAdminCourtFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['injunction'] }, options: [ enAdminCourtUserGoalOptions.injunction_motion, enAdminCourtUserGoalOptions.triage_report ] }
];



// --- REVISED REGISTRATION AFFAIRS WIZARD STEPS (WITH CONDITIONAL LOGIC) ---
const faRegistrationUserGoalOptions = {
    rectification_request: { key: 'rectification_request', text: 'پیش‌نویس درخواست اصلاح ثبت' },
    annulment_request: { key: 'annulment_request', text: 'پیش‌نویس اعتراض ثبتی / درخواست ابطال' },
    possession_claim: { key: 'possession_claim', text: 'پیش‌نویس دادخواست رفع تصرف عدوانی' },
    injunction_request: { key: 'injunction_request', text: 'پیش‌نویس درخواست دستور موقت / توقف عملیات' },
    forgery_brief: { key: 'forgery_brief', text: 'پیش‌نویس لایحه مبنی بر جعل سند' },
    partition_claim: { key: 'partition_claim', text: 'پیش‌نویس دادخواست افراز و تقسیم مشاع' },
    triage_report: { key: 'triage_report', text: 'گزارش تحلیلی پرونده (تشخیص، راهبرد، مدارک لازم)' }
};

const enRegistrationUserGoalOptions = {
    rectification_request: { key: 'rectification_request', text: 'Draft a Request for Rectification of Registry' },
    annulment_request: { key: 'annulment_request', text: 'Draft a Registry Objection / Annulment Request' },
    possession_claim: { key: 'possession_claim', text: 'Draft a Claim for Recovery of Possession' },
    injunction_request: { key: 'injunction_request', text: 'Draft a Request for Interim Injunction / Stay of Proceedings' },
    forgery_brief: { key: 'forgery_brief', text: 'Draft a Legal Brief Regarding Document Forgery' },
    partition_claim: { key: 'partition_claim', text: 'Draft a Claim for Partition of Property' },
    triage_report: { key: 'triage_report', text: 'Generate a Case Analysis Report (Diagnosis, Strategy, Required Docs)' }
};

const faRegistrationFinalStepQuestion = '۵. کدام خروجی حقوقی را نیاز دارید؟';
const faRegistrationFinalStepDescription = 'هوش مصنوعی پیش‌نویس سند انتخابی شما را بر اساس اطلاعات ارائه شده تنظیم خواهد کرد.';
const enRegistrationFinalStepQuestion = '5. Which legal output do you need?';
const enRegistrationFinalStepDescription = 'The AI will draft the selected document based on the information you have provided.';

export const faRegistrationWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'disputeDomain',
        question: '۱. نوع پرونده ثبتی شما چیست؟',
        description: 'دسته اصلی اختلاف خود را انتخاب کنید تا ویزارد شما را راهنمایی کند.',
        inputType: 'options',
        options: [
            { key: 'ownership', text: 'مالکیت / ابطال سند' },
            { key: 'possession', text: 'رفع تصرف عدوانی' },
            { key: 'rectification', text: 'اصلاح ثبت (مساحت، پلاک، اشتباهات)' },
            { key: 'conflicting_docs', text: 'اسناد متعارض / تقدم وثایق' },
            { key: 'partition', text: 'افراز و تقسیم مشاع' },
            { key: 'forgery', text: 'جعل سند / ادعای مزور بودن' },
            { key: 'enforcement', text: 'اجرائیه ثبتی / اعتراض به اجرائیه' },
            { key: 'mortgage', text: 'سپرده و رهن ثبتی (رفع توقیف)' }
        ]
    },
    {
        id: 'documents',
        question: '۲. بارگذاری اسناد و مدارک',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'سند مالکیت، مبایعه‌نامه، ابلاغیه، نقشه ثبتی، یا هر مدرک مرتبط دیگری را بارگذاری کنید. هوش مصنوعی اطلاعات کلیدی را به صورت خودکار استخراج خواهد کرد.'
    },
    {
        id: 'userNotes',
        question: '۳. شرح مختصر واقعه و خواسته شما',
        inputType: 'textarea',
        placeholder: 'خلاصه‌ای از اتفاقات، تاریخ‌های کلیدی، نام طرفین و خواسته نهایی خود را به طور خلاصه بیان کنید.',
        description: 'هرچه جزئیات بیشتری ارائه دهید، خروجی دقیق‌تر خواهد بود.'
    },
    {
        id: 'urgency',
        question: '۴. آیا موضوع شما فوریت دارد؟',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'بله، فوری است', description: 'نیاز به اقدام فوری مانند دستور موقت یا توقف عملیات اجرایی وجود دارد.' },
            { key: 'normal', text: 'خیر، عادی است', description: 'پرونده در روال عادی اداری یا قضایی پیگیری می‌شود.' }
        ]
    },
    // Conditional Final Steps for Registration Affairs
    { id: 'userGoal_ownership', question: faRegistrationFinalStepQuestion, description: faRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['ownership', 'conflicting_docs', 'enforcement'] }, options: [ faRegistrationUserGoalOptions.annulment_request, faRegistrationUserGoalOptions.injunction_request, faRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_possession', question: faRegistrationFinalStepQuestion, description: faRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['possession'] }, options: [ faRegistrationUserGoalOptions.possession_claim, faRegistrationUserGoalOptions.injunction_request, faRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_rectification', question: faRegistrationFinalStepQuestion, description: faRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['rectification'] }, options: [ faRegistrationUserGoalOptions.rectification_request, faRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_partition', question: faRegistrationFinalStepQuestion, description: faRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['partition'] }, options: [ faRegistrationUserGoalOptions.partition_claim, faRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_forgery', question: faRegistrationFinalStepQuestion, description: faRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['forgery'] }, options: [ faRegistrationUserGoalOptions.forgery_brief, faRegistrationUserGoalOptions.annulment_request, faRegistrationUserGoalOptions.injunction_request, faRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_mortgage', question: faRegistrationFinalStepQuestion, description: faRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['mortgage'] }, options: [ faRegistrationUserGoalOptions.injunction_request, faRegistrationUserGoalOptions.triage_report ] }
];
export const enRegistrationWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'disputeDomain',
        question: '1. What is the type of your registration case?',
        description: 'Select the main category of your dispute to guide the wizard.',
        inputType: 'options',
        options: [
            { key: 'ownership', text: 'Ownership / Title Annulment' },
            { key: 'possession', text: 'Recovery of Possession' },
            { key: 'rectification', text: 'Rectification of Registry (Area, Plate, Errors)' },
            { key: 'conflicting_docs', text: 'Conflicting Documents / Mortgage Priority' },
            { key: 'partition', text: 'Partition of Jointly Owned Property' },
            { key: 'forgery', text: 'Document Forgery / Fraud Claim' },
            { key: 'enforcement', text: 'Registry Enforcement / Objection to Enforcement' },
            { key: 'mortgage', text: 'Registry Deposit & Mortgage (Release of Seizure)' }
        ]
    },
    {
        id: 'documents',
        question: '2. Upload Documents and Evidence',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload the title deed, sale agreement, official notice, survey map, or any other relevant document. The AI will automatically extract key information.'
    },
    {
        id: 'userNotes',
        question: '3. Brief Description of Events and Your Request',
        inputType: 'textarea',
        placeholder: 'Briefly state what happened, key dates, names of parties, and your ultimate request.',
        description: 'The more detail you provide, the more accurate the output will be.'
    },
    {
        id: 'urgency',
        question: '4. Is your matter urgent?',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'Yes, it is urgent', description: 'Requires immediate action like an injunction or stay of execution.' },
            { key: 'normal', text: 'No, it is a standard procedure', description: 'The case will be pursued through normal administrative or judicial channels.' }
        ]
    },
    // Conditional Final Steps for Registration Affairs
    { id: 'userGoal_ownership', question: enRegistrationFinalStepQuestion, description: enRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['ownership', 'conflicting_docs', 'enforcement'] }, options: [ enRegistrationUserGoalOptions.annulment_request, enRegistrationUserGoalOptions.injunction_request, enRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_possession', question: enRegistrationFinalStepQuestion, description: enRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['possession'] }, options: [ enRegistrationUserGoalOptions.possession_claim, enRegistrationUserGoalOptions.injunction_request, enRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_rectification', question: enRegistrationFinalStepQuestion, description: enRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['rectification'] }, options: [ enRegistrationUserGoalOptions.rectification_request, enRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_partition', question: enRegistrationFinalStepQuestion, description: enRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['partition'] }, options: [ enRegistrationUserGoalOptions.partition_claim, enRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_forgery', question: enRegistrationFinalStepQuestion, description: enRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['forgery'] }, options: [ enRegistrationUserGoalOptions.forgery_brief, enRegistrationUserGoalOptions.annulment_request, enRegistrationUserGoalOptions.injunction_request, enRegistrationUserGoalOptions.triage_report ] },
    { id: 'userGoal_mortgage', question: enRegistrationFinalStepQuestion, description: enRegistrationFinalStepDescription, inputType: 'options', showIf: { stepId: 'disputeDomain', answerKey: ['mortgage'] }, options: [ enRegistrationUserGoalOptions.injunction_request, enRegistrationUserGoalOptions.triage_report ] }
];


// --- NEW MUNICIPAL DISPUTES WIZARD STEPS ---
export const faMunicipalWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'dispute_subject',
        question: '۱. نوع پرونده شهرداری (یک‌کلیک)',
        inputType: 'options',
        options: [
            { key: 'taxes', text: 'اعتراض به عوارض' },
            { key: 'permit', text: 'پایان‌کار و پروانه ساخت' },
            { key: 'encroachment', text: 'رفع تصرف و تخریب' },
            { key: 'seizure', text: 'رفع توقیف اموال / حساب' },
            { key: 'administrative', text: 'شکایت اداری' },
            { key: 'contract', text: 'قرارداد پیمانکاری' },
            { key: 'other', text: 'سایر موارد' }
        ]
    },
    {
        id: 'documents',
        question: '۲. بارگذاری مدارک',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'حداقل ۱ فایل (ابلاغ، رأی، قبض، پروانه، عکس) را بارگذاری کنید. سیستم اطلاعات کلیدی را خودکار استخراج می‌کند.'
    },
    {
        id: 'tax_issues',
        question: '۳. انتخاب/تأیید نوع ادعا (عوارض)',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'dispute_subject', answerKey: ['taxes'] },
        options: [
            { key: 'calculation_error', text: 'اشتباه در محاسبه عوارض' },
            { key: 'exemption_issue', text: 'عدم اعمال معافیت یا تخفیف' },
            { key: 'period_error', text: 'اشتباه در دوره زمانی محاسبه' },
        ]
    },
    {
        id: 'permit_issues',
        question: '۳. انتخاب/تأیید نوع ادعا (پروانه/پایان‌کار)',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'dispute_subject', answerKey: ['permit'] },
        options: [
            { key: 'permit_denial', text: 'عدم صدور پروانه با وجود تکمیل مدارک' },
            { key: 'completion_denial', text: 'عدم صدور پایان‌کار' },
            { key: 'demolition_order', text: 'اعتراض به رأی تخریب' },
            { key: 'penalty_dispute', text: 'اعتراض به مبلغ جریمه' },
        ]
    },
    {
        id: 'encroachment_issues',
        question: '۳. انتخاب/تأیید نوع ادعا (تصرف/تخریب)',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'dispute_subject', answerKey: ['encroachment'] },
        options: [
            { key: 'illegal_demolition', text: 'اعتراض به دستور تخریب' },
            { key: 'damage_claim', text: 'مطالبه خسارت ناشی از عملیات شهرداری' },
            { key: 'ownership_dispute', text: 'اختلاف در مالکیت ملک' },
        ]
    },
    {
        id: 'userNotes',
        question: '۴. اطلاعات تکمیلی',
        inputType: 'textarea',
        placeholder: 'شرح مختصری از واقعه، تاریخ‌های کلیدی و خواسته خود را بیان کنید. (اختیاری)',
    },
    {
        id: 'urgency',
        question: '۵. فوریت پرونده',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'فوری - نیاز به توقف اجرا' },
            { key: 'normal', text: 'عادی' },
        ]
    },
    {
        id: 'userGoal',
        question: '۶. انتخاب خروجی نهایی',
        inputType: 'options',
        options: [
            { key: 'administrative_appeal', text: 'پیش‌نویس اعتراض اداری' },
            { key: 'injunction_request', text: 'درخواست توقف اجرا / دستور موقت' },
            { key: 'judicial_complaint', text: 'پیش‌نویس شکایت در هیأت حل اختلاف' },
            { key: 'negotiation_letter', text: 'نامه درخواست مذاکره' }
        ]
    }
];
export const enMunicipalWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'dispute_subject',
        question: '1. Municipality Case Type (One-click)',
        inputType: 'options',
        options: [
            { key: 'taxes', text: 'Objection to Levies/Taxes' },
            { key: 'permit', text: 'Building Permit & Completion Certificate' },
            { key: 'encroachment', text: 'Encroachment & Demolition' },
            { key: 'seizure', text: 'Release of Seized Property/Account' },
            { key: 'administrative', text: 'Administrative Complaint' },
            { key: 'contract', text: 'Contractor Agreement' },
            { key: 'other', text: 'Other' }
        ]
    },
    {
        id: 'documents',
        question: '2. Upload Documents',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload at least 1 file (notice, ruling, bill, permit, photo). The system will auto-extract key info.'
    },
    {
        id: 'tax_issues',
        question: '3. Select/Confirm Claim Type (Taxes)',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'dispute_subject', answerKey: ['taxes'] },
        options: [
            { key: 'calculation_error', text: 'Error in levy calculation' },
            { key: 'exemption_issue', text: 'Exemption or discount not applied' },
            { key: 'period_error', text: 'Error in calculation period' },
        ]
    },
    {
        id: 'permit_issues',
        question: '3. Select/Confirm Claim Type (Permit/Completion)',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'dispute_subject', answerKey: ['permit'] },
        options: [
            { key: 'permit_denial', text: 'Denial of permit despite complete documentation' },
            { key: 'completion_denial', text: 'Denial of completion certificate' },
            { key: 'demolition_order', text: 'Objection to demolition order' },
            { key: 'penalty_dispute', text: 'Objection to penalty amount' },
        ]
    },
    {
        id: 'encroachment_issues',
        question: '3. Select/Confirm Claim Type (Encroachment/Demolition)',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'dispute_subject', answerKey: ['encroachment'] },
        options: [
            { key: 'illegal_demolition', text: 'Objection to demolition order' },
            { key: 'damage_claim', text: 'Claim for damages from municipal operations' },
            { key: 'ownership_dispute', text: 'Dispute over property ownership' },
        ]
    },
    {
        id: 'userNotes',
        question: '4. Supplementary Information',
        inputType: 'textarea',
        placeholder: 'Provide a brief description of the event, key dates, and your request. (Optional)',
    },
    {
        id: 'urgency',
        question: '5. Case Urgency',
        inputType: 'options',
        options: [
            { key: 'urgent', text: 'Urgent - Requires stay of execution' },
            { key: 'normal', text: 'Normal' },
        ]
    },
    {
        id: 'userGoal',
        question: '6. Select Final Output',
        inputType: 'options',
        options: [
            { key: 'administrative_appeal', text: 'Draft Administrative Appeal' },
            { key: 'injunction_request', text: 'Request for Stay of Execution / Interim Order' },
            { key: 'judicial_complaint', text: 'Draft Complaint for Dispute Resolution Board' },
            { key: 'negotiation_letter', text: 'Negotiation Request Letter' }
        ]
    }
];


// --- NEW TAX DISPUTES WIZARD STEPS ---
export const faTaxWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'claimType',
        question: '۱. نوع دعوی مالیاتی شما چیست؟',
        inputType: 'options',
        options: [
            { key: 'assessment_appeal', text: 'اعتراض به برگ تشخیص مالیات' },
            { key: 'penalty_appeal', text: 'اعتراض به جریمه مالیاتی' },
            { key: 'vat_refund', text: 'اختلاف در استرداد مالیات بر ارزش افزوده' },
            { key: 'enforcement_appeal', text: 'اعتراض به عملیات اجرایی وصول مالیات' },
            { key: 'audit_dispute', text: 'اختلاف در نتایج حسابرسی/ممیزی' },
            { key: 'criminal', text: 'دفاع در جرائم مالیاتی' },
            { key: 'installment_request', text: 'درخواست بخشودگی یا تقسیط بدهی' },
        ]
    },
    {
        id: 'assessment_appeal_reasons',
        question: '۲. دلایل اصلی اعتراض شما به برگ تشخیص چیست؟',
        description: 'یک یا چند مورد را انتخاب کنید.',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'claimType', answerKey: ['assessment_appeal'] },
        options: [
            { key: 'income_miscalculation', text: 'اشتباه در محاسبه درآمد / مبنای مالیات' },
            { key: 'exemption_error', text: 'عدم اعمال معافیت‌های قانونی' },
            { key: 'unaccepted_costs', text: 'عدم پذیرش هزینه‌های قابل قبول' },
            { key: 'procedural_flaw', text: 'ایراد شکلی در فرآیند تشخیص یا ابلاغ' },
            { key: 'documentation_error', text: 'استناد به اسناد نادرست یا ناقص' },
        ]
    },
    {
        id: 'penalty_appeal_reasons',
        question: '۲. دلیل اعتراض شما به جریمه چیست؟',
        description: 'یک یا چند مورد را انتخاب کنید.',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'claimType', answerKey: ['penalty_appeal'] },
        options: [
            { key: 'calculation_error', text: 'اشتباه در محاسبه مبلغ جریمه' },
            { key: 'force_majeure', text: 'وجود دلایل خارج از اراده (فورس ماژور)' },
            { key: 'legal_basis_dispute', text: 'مبنای قانونی جریمه مورد اختلاف است' },
            { key: 'good_faith', text: 'اثبات حسن نیت و عدم عمد در تخلف' },
        ]
    },
    {
        id: 'tax_forum_stage',
        question: '۳. مرجع و مرحله کنونی رسیدگی مالیاتی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'primary_board', text: 'هیئت حل اختلاف مالیاتی بدوی (موضوع ماده ۲۳۸ / ۲۴۴ ق.م.م)' },
            { key: 'appellate_board', text: 'هیئت حل اختلاف مالیاتی تجدیدنظر و شورای عالی مالیاتی (ماده ۲۵۱)' },
            { key: 'admin_justice_court', text: 'دیوان عدالت اداری (اعتراض به رأی قطعی هیئت‌ها)' },
            { key: 'enforcement_stage', text: 'اجرائیات مالیاتی یا پیش از صدور برگ قطعی' }
        ]
    },
    { id: 'brief_description_merged', question: '۴. شرح مختصر و بارگذاری مستندات', inputType: 'textarea', allowMultiple: true, placeholder: 'شرح دهید چه اتفاقی افتاده، مبالغ کلیدی و تاریخ‌های مهم را ذکر کنید... (همچنین می‌توانید متن را پیست کرده یا فایل‌های مرتبط را بارگذاری کنید)' }
];
export const enTaxWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'claimType',
        question: '1. What is the type of your tax dispute?',
        inputType: 'options',
        options: [
            { key: 'assessment_appeal', text: 'Appeal against Tax Assessment Notice' },
            { key: 'penalty_appeal', text: 'Appeal against Tax Penalty' },
            { key: 'vat_refund', text: 'Dispute over VAT Refund' },
            { key: 'enforcement_appeal', text: 'Appeal against Tax Collection Enforcement' },
            { key: 'audit_dispute', text: 'Dispute over Audit/Inspection Results' },
            { key: 'criminal', text: 'Defense in Tax Crime Allegations' },
            { key: 'installment_request', text: 'Request for Amnesty or Installment Plan' },
        ]
    },
    {
        id: 'assessment_appeal_reasons',
        question: '2. What are the main reasons for your appeal against the assessment?',
        description: 'Select one or more options.',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'claimType', answerKey: ['assessment_appeal'] },
        options: [
            { key: 'income_miscalculation', text: 'Error in income/tax base calculation' },
            { key: 'exemption_error', text: 'Failure to apply legal exemptions' },
            { key: 'unaccepted_costs', text: 'Non-acceptance of deductible costs' },
            { key: 'procedural_flaw', text: 'Procedural flaw in the assessment or notification process' },
            { key: 'documentation_error', text: 'Reliance on incorrect or incomplete documents' },
        ]
    },
    {
        id: 'penalty_appeal_reasons',
        question: '2. What is the reason for your appeal against the penalty?',
        description: 'Select one or more options.',
        inputType: 'options',
        allowMultiple: true,
        showIf: { stepId: 'claimType', answerKey: ['penalty_appeal'] },
        options: [
            { key: 'calculation_error', text: 'Error in penalty amount calculation' },
            { key: 'force_majeure', text: 'Existence of force majeure reasons' },
            { key: 'legal_basis_dispute', text: 'The legal basis for the penalty is disputed' },
            { key: 'good_faith', text: 'Proof of good faith and lack of intent' },
        ]
    },
    {
        id: 'tax_forum_stage',
        question: '3. Select Current Tax Authority Forum or Appeal Stage:',
        inputType: 'options',
        options: [
            { key: 'primary_board', text: 'Initial Tax Assessment / First-Instance Tax Tribunal' },
            { key: 'appellate_board', text: 'Appellate Tax Board or Supreme Tax Council' },
            { key: 'admin_justice_court', text: 'Administrative Court / Judicial Review of Final Assessment' },
            { key: 'enforcement_stage', text: 'Tax Collection Enforcement or Pre-Assessment Audit' }
        ]
    },
    { id: 'brief_description_merged', question: '4. Description and Documents', inputType: 'textarea', allowMultiple: true, placeholder: 'Describe what happened, mention key amounts and important dates... (You can also paste text or upload relevant files)' }
];

// --- NEW INTERNATIONAL TRADE WIZARD STEPS ---
const faIncotermOptions: readonly InteractiveStepOption[] = [
    { key: 'EXW', text: 'EXW', description: 'تحویل در محل کار' },
    { key: 'FCA', text: 'FCA', description: 'تحویل به حمل‌کننده' },
    { key: 'CPT', text: 'CPT', description: 'کرایه حمل پرداخت‌شده تا' },
    { key: 'CIP', text: 'CIP', description: 'کرایه حمل و بیمه پرداخت‌شده تا' },
    { key: 'DAP', text: 'DAP', description: 'تحویل در محل' },
    { key: 'DPU', text: 'DPU', description: 'تحویل در محل تخلیه‌شده' },
    { key: 'DDP', text: 'DDP', description: 'تحویل با حقوق گمرکی پرداخت‌شده' },
    { key: 'FAS', text: 'FAS', description: 'تحویل در کنار کشتی' },
    { key: 'FOB', text: 'FOB', description: 'تحویل روی عرشه کشتی' },
    { key: 'CFR', text: 'CFR', description: 'هزینه و کرایه حمل' },
    { key: 'CIF', text: 'CIF', description: 'هزینه، بیمه و کرایه حمل' },
];

const enIncotermOptions: readonly InteractiveStepOption[] = [
    { key: 'EXW', text: 'EXW', description: 'Ex Works' },
    { key: 'FCA', text: 'FCA', description: 'Free Carrier' },
    { key: 'CPT', text: 'CPT', description: 'Carriage Paid To' },
    { key: 'CIP', text: 'CIP', description: 'Carriage and Insurance Paid To' },
    { key: 'DAP', text: 'DAP', description: 'Delivered at Place' },
    { key: 'DPU', text: 'DPU', description: 'Delivered at Place Unloaded' },
    { key: 'DDP', text: 'DDP', description: 'Delivered Duty Paid' },
    { key: 'FAS', text: 'FAS', description: 'Free Alongside Ship' },
    { key: 'FOB', text: 'FOB', description: 'Free On Board' },
    { key: 'CFR', text: 'CFR', description: 'Cost and Freight' },
    { key: 'CIF', text: 'CIF', description: 'Cost, Insurance and Freight' },
];

const faLcIssueOptions: readonly InteractiveStepOption[] = [
    { key: 'discrepancy', text: 'مغایرت اسنادی', description: 'عدم تطابق اسناد با شرایط اعتبار' },
    { key: 'dishonor', text: 'امتناع از پرداخت توسط بانک', description: 'عدم پذیرش اسناد توسط بانک' },
    { key: 'fraud', text: 'تقلب', description: 'کلاهبرداری در معامله یا اسناد' },
    { key: 'transferable', text: 'اعتبارات قابل انتقال', description: 'مشکلات مربوط به انتقال اعتبار به ذینفع دوم' }
];

const enLcIssueOptions: readonly InteractiveStepOption[] = [
    { key: 'discrepancy', text: 'Document Discrepancy', description: 'Documents do not comply with L/C terms' },
    { key: 'dishonor', text: 'Dishonor by Issuing Bank', description: 'Bank refuses to accept documents' },
    { key: 'fraud', text: 'Fraud', description: 'Fraud in the transaction or documents' },
    { key: 'transferable', text: 'Transferable L/Cs', description: 'Issues with transferring credit to a second beneficiary' },
];

const faTradeContractTypeOptions: readonly InteractiveStepOption[] = [
    { key: 'incoterms', text: 'قرارداد فروش کالا (Incoterms)', description: 'مبنای قواعد CIF, FOB, EXW, DDP و غیره' },
    { key: 'lc', text: 'اعتبار اسنادی (LC)', description: 'اختلافات مربوط به پرداخت از طریق بانک' },
    { key: 'sales_cisg', text: 'قرارداد بیع بین‌المللی (CISG)', description: 'کنوانسیون بیع بین‌المللی کالا' },
    { key: 'transport', text: 'قرارداد حمل‌ونقل بین‌المللی', description: 'CMR, Bill of Lading' },
    { key: 'insurance', text: 'بیمه حمل‌ونقل بین‌المللی' },
    { key: 'other', text: 'سایر موارد' },
];

const enTradeContractTypeOptions: readonly InteractiveStepOption[] = [
    { key: 'incoterms', text: 'Contract for Sale of Goods (Incoterms)', description: 'Based on rules like CIF, FOB, EXW, DDP, etc.' },
    { key: 'lc', text: 'Letter of Credit (LC)', description: 'Disputes related to payment through a bank' },
    { key: 'sales_cisg', text: 'Contract for International Sale of Goods (CISG)', description: 'Convention on Contracts for the International Sale of Goods' },
    { key: 'transport', text: 'International Transport Contract', description: 'CMR, Bill of Lading' },
    { key: 'insurance', text: 'International Transport Insurance' },
    { key: 'other', text: 'Other' },
];

export const faInternationalTradeWizardSteps: readonly InteractiveStep[] = [
    { id: 'contractType', question: '۱. نوع قرارداد یا موضوع اصلی تجارت بین‌الملل چیست؟', inputType: 'options', options: faTradeContractTypeOptions },
    { id: 'incotermRule', question: '۲. کدام قاعده اینکوترمز (Incoterms 2020) مورد استفاده قرار گرفته است؟', inputType: 'options', options: faIncotermOptions, showIf: { stepId: 'contractType', answerKey: ['incoterms'] } },
    { id: 'lcIssue', question: '۲. کدام ایراد یا اختلاف در اعتبار اسنادی (UCP 600) رخ داده است؟', inputType: 'options', options: faLcIssueOptions, showIf: { stepId: 'contractType', answerKey: ['lc'] } },
    {
        id: 'governingInstrument',
        question: 'سند بین‌المللی، کنوانسیون یا مقررات حاکم بر اختلاف کدام است؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'cisg_1980', text: 'کنوانسیون بیع بین‌المللی کالا (CISG 1980) و اصول UNIDROIT' },
            { key: 'ucp_incoterms', text: 'مقررات اتاق بازرگانی بین‌المللی (UCP 600 / URDG 758 / Incoterms 2020)' },
            { key: 'transport_conventions', text: 'قواعد لاهه-ویزبی، هامبورگ، روتردام یا کنوانسیون CMR و ورشو/مونترال' },
            { key: 'domestic_conflict', text: 'قانون منتخب قرارداد یا قواعد حل تعارض حقوق بین‌الملل خصوصی' }
        ]
    },
    {
        id: 'remedySought',
        question: 'خواسته و راهکار حقوقی مورد مطالبه کدام است؟',
        inputType: 'options',
        options: [
            { key: 'damages_mitigation', text: 'مطالبه خسارت، خرید جایگزین (Cover Purchase) و عدم النفع (ماده ۷۴ CISG)' },
            { key: 'fundamental_avoidance', text: 'فسخ قرارداد به استناد نقض اساسی (Fundamental Breach) و استرداد ثمن' },
            { key: 'injunction_payment', text: 'دستور موقت توقف پرداخت ضمانت‌نامه/LC یا الزام به پرداخت وجه اعتبار اسنادی' },
            { key: 'compliance_sanctions', text: 'ارزیابی ریسک تحریم‌ها، فورس ماژور صادراتی و گمرکی' }
        ]
    },
    { id: 'briefDescription_merged', question: 'لطفاً شرح دقیق وقایع، طرفین و مستندات پرونده تجاری را ارائه دهید (یا فایل پیوست نمایید):', inputType: 'textarea', allowMultiple: true, placeholder: 'شرح دهید چه اتفاقی افتاده، طرفین و مقر قرارداد کجاست، چه شروطی مندرج است و چه اقدامی صورت گرفته است...' }
];

export const enInternationalTradeWizardSteps: readonly InteractiveStep[] = [
    { id: 'contractType', question: '1. What is the international trade contract type or core subject?', inputType: 'options', options: enTradeContractTypeOptions },
    { id: 'incotermRule', question: '2. Which Incoterms 2020 rule governs delivery & risk transfer?', inputType: 'options', options: enIncotermOptions, showIf: { stepId: 'contractType', answerKey: ['incoterms'] } },
    { id: 'lcIssue', question: '2. What documentary discrepancy or payment dispute occurred under UCP 600?', inputType: 'options', options: enLcIssueOptions, showIf: { stepId: 'contractType', answerKey: ['lc'] } },
    {
        id: 'governingInstrument',
        question: 'Select the governing international convention or trade instrument:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'cisg_1980', text: 'UN CISG (1980) & UNIDROIT Commercial Principles' },
            { key: 'ucp_incoterms', text: 'ICC UCP 600 / ISBP / URDG 758 / Incoterms 2020' },
            { key: 'transport_conventions', text: 'Hague-Visby / Hamburg / Rotterdam Rules, CMR, or Montreal Convention' },
            { key: 'domestic_conflict', text: 'Governing Choice-of-Law Clause or Private International Law Rules' }
        ]
    },
    {
        id: 'remedySought',
        question: 'Identify the primary legal remedy or strategic objective:',
        inputType: 'options',
        options: [
            { key: 'damages_mitigation', text: 'Damages Quantum, Cover Purchase & Foreseeability (CISG Art. 74–77)' },
            { key: 'fundamental_avoidance', text: 'Contract Avoidance for Fundamental Breach (CISG Art. 25 / 49) & Restitution' },
            { key: 'injunction_payment', text: 'LC Honor Enforcement or Fraud-Exception Injunction Against Demand Guarantee' },
            { key: 'compliance_sanctions', text: 'Force Majeure (Art. 79 CISG), Export Controls, Sanctions & Customs Liability' }
        ]
    },
    { id: 'briefDescription_merged', question: 'Provide dispute facts, party domiciles, contract terms, and attach supporting trade files:', inputType: 'textarea', allowMultiple: true, placeholder: 'Describe the shipment/payment timeline, counterparties, bill of lading/LC terms, and attach documents...' }
];

// --- NEW ENERGY WIZARD STEPS ---
export const faEnergyWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'sector',
        question: 'پرونده شما مربوط به کدام بخش از صنعت انرژی است؟',
        inputType: 'options',
        options: [
            { key: 'oil_gas', text: 'نفت و گاز بالادستی (اکتشاف و تولید)' },
            { key: 'downstream', text: 'پالایشگاهی و پتروشیمی (پایین‌دستی)' },
            { key: 'power', text: 'نیروگاهی (برق)' },
            { key: 'renewables', text: 'انرژی‌های تجدیدپذیر' },
            { key: 'services', text: 'خدمات فنی و مهندسی' }
        ]
    },
    {
        id: 'contractType',
        question: 'نوع قرارداد اصلی مورد اختلاف چیست؟',
        inputType: 'options',
        options: [
            { key: 'epc', text: 'قرارداد پیمانکاری (EPC / PC)' },
            { key: 'offtake', text: 'قرارداد فروش محصول (Off-take / GSPA)' },
            { key: 'psa', text: 'قرارداد مشارکت در تولید (PSA)' },
            { key: 'investment', text: 'قرارداد سرمایه‌گذاری (فاینانس)' },
            { key: 'service', text: 'قرارداد خدمات' }
        ]
    },
    {
        id: 'disputeNature',
        question: 'ماهیت اصلی ادعا یا اختلاف چیست؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'delay', text: 'تأخیر در اجرای پروژه' },
            { key: 'cost_overrun', text: 'افزایش هزینه‌ها (Cost Overrun)' },
            { key: 'quality_defect', text: 'نقص در کیفیت یا عملکرد' },
            { key: 'payment', text: 'عدم پرداخت صورت‌وضعیت‌ها' },
            { key: 'termination', text: 'فسخ یا خاتمه قرارداد' },
            { key: 'force_majeure', text: 'ادعای فورس ماژور یا تحریم' }
        ]
    },
    { id: 'briefDescription_merged', question: 'لطفاً شرح مختصری از وقایع و ادعای خود ارائه دهید. شرح مختصر و بارگذاری مستندات', inputType: 'textarea', allowMultiple: true, placeholder: 'نقش خود، طرف مقابل، و خلاصه‌ای از مشکل پیش آمده را بیان کنید... (همچنین می‌توانید متن را پیست کرده یا فایل‌های مرتبط را بارگذاری کنید)' }
];

export const enEnergyWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'sector',
        question: 'Which energy sector does your case relate to?',
        inputType: 'options',
        options: [
            { key: 'oil_gas', text: 'Upstream Oil & Gas (Exploration & Production)' },
            { key: 'downstream', text: 'Refinery & Petrochemical (Downstream)' },
            { key: 'power', text: 'Power Plant (Electricity)' },
            { key: 'renewables', text: 'Renewable Energies' },
            { key: 'services', text: 'Technical & Engineering Services' }
        ]
    },
    {
        id: 'contractType',
        question: 'What is the main type of contract in dispute?',
        inputType: 'options',
        options: [
            { key: 'epc', text: 'EPC / PC Contract' },
            { key: 'offtake', text: 'Off-take / GSPA Contract' },
            { key: 'psa', text: 'Production Sharing Agreement (PSA)' },
            { key: 'investment', text: 'Investment (Finance) Agreement' },
            { key: 'service', text: 'Service Contract' }
        ]
    },
    {
        id: 'disputeNature',
        question: 'What is the main nature of the claim or dispute?',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'delay', text: 'Project Delays' },
            { key: 'cost_overrun', text: 'Cost Overrun' },
            { key: 'quality_defect', text: 'Quality or Performance Defects' },
            { key: 'payment', text: 'Non-payment of Invoices' },
            { key: 'termination', text: 'Contract Termination' },
            { key: 'force_majeure', text: 'Force Majeure or Sanctions Claim' }
        ]
    },
    { id: 'briefDescription_merged', question: 'Please provide a brief description of the events and your claim. Description and Documents', inputType: 'textarea', allowMultiple: true, placeholder: 'State your role, the opposing party, and a summary of the issue... (You can also paste text or upload relevant files)' }
];

// --- NEW OPINION DRAFTING WIZARD STEPS ---
export const faOpinionDraftingWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'opinionType',
        question: 'نوع رأی مدنظر شما چیست؟',
        inputType: 'options',
        options: [
            { key: 'judicial_judgment', text: 'رأی قضایی - حکم (ماهوی و قاطع دعوا از سوی دادگاه)' },
            { key: 'judicial_decree', text: 'رأی قضایی - قرار (شکلی یا مرافعه مقدماتی مانند قرار کارشناسی، امتناع از رسیدگی و...)' },
            { key: 'quasi_judicial', text: 'رأی شبه‌قضایی (هیئت‌های تشخیص/حل اختلاف اداره کار، کمیسیون‌های شهرداری، مالیاتی، انتظامی یا ثبتی)' }
        ]
    },
    {
        id: 'governingAuthority',
        question: 'مرجع صادرکننده رأی چیست؟',
        inputType: 'text',
        placeholder: 'مثلاً: دادگاه عمومی حقوقی تهران، شورای حل اختلاف، هیئت حل اختلاف مالیاتی، کمیسیون ماده ۱۰۰...'
    },
    {
        id: 'caseSummary',
        question: 'خلاصه جریان پرونده، ادعای خواهان/شاکی و دفاعیات خوانده/مشتکی‌عنه را شرح دهید.',
        inputType: 'textarea',
        placeholder: 'شرح مختصری از خواسته، منشأ اختلاف و دفاعیات طرفین را بنویسید...'
    },
    {
        id: 'discrepancyAuditing',
        question: 'آیا مایل به بررسی و پایش هوشمند تناقضات در اظهارات کتبی و صوتی بارگذاری‌شده هستید؟',
        inputType: 'options',
        options: [
            { key: 'yes_deep_audit', text: 'بله، تحلیل عمیق تناقضات و واکاوی رابطه سببیت ادله ابرازی انجام شود' },
            { key: 'no_basic_draft', text: 'خیر، صرفاً بر اساس خلاصه اعلامی رأی مستند صادر شود' }
        ]
    },
    {
        id: 'documentsAndAudio',
        question: 'بارگذاری اسناد مکتوب و فایل‌های صوتی پرونده (جلسه دادرسی، اظهارات متعاملین، شهادت شهود)',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'شما می‌توانید تمامی فایل‌های پی‌دی‌اف، متن لوایح، یا فایل صوتی ضبط‌شده جلسات دادرسی را تا هزار صفحه به صورت یکجا بارگذاری نمایید تا هوش مصنوعی پس از تحلیل دقیق آنها اقدام به انشاء رأی کند.'
    }
];

export const enOpinionDraftingWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'opinionType',
        question: 'What is the desired type of opinion?',
        inputType: 'options',
        options: [
            { key: 'judicial_judgment', text: 'Judicial Opinion - Judgment (Substantive and final decision)' },
            { key: 'judicial_decree', text: 'Judicial Opinion - Decree/Order (Procedural or interlocutory order)' },
            { key: 'quasi_judicial', text: 'Quasi-Judicial Opinion (Administrative, Labor, Tax, or Municipal Commission decision)' }
        ]
    },
    {
        id: 'governingAuthority',
        question: 'What is the issuing authority?',
        inputType: 'text',
        placeholder: 'e.g., General Civil Court, Tax Dispute Resolution Board, Municipal Commission Article 100...'
    },
    {
        id: 'caseSummary',
        question: 'Describe the case background, claimant allegations, and defendant counter-arguments.',
        inputType: 'textarea',
        placeholder: 'Enter a brief summary of the relief sought, dispute origin, and respective defenses...'
    },
    {
        id: 'discrepancyAuditing',
        question: 'Do you want an AI-driven smart audit of conflicts in the uploaded written and audio materials?',
        inputType: 'options',
        options: [
            { key: 'yes_deep_audit', text: 'Yes, execute a deep conflict audit and reconstruct the causal links of evidence' },
            { key: 'no_basic_draft', text: 'No, draft a reasoned opinion based only on the provided summary' }
        ]
    },
    {
        id: 'documentsAndAudio',
        question: 'Upload Written Documents and Audio Recordings (hearings, voice statements, depositions)',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'You can upload all PDF/text briefs, contracts, or recorded audio files of hearings/depositions (even up to thousands of pages cumulative) for deep forensic analysis and integrated drafting.'
    }
];

export const faDeepExamDesignerSteps: readonly InteractiveStep[] = [
    {
        id: 'legalField',
        question: '۱. حوزه تخصصی حقوقی آزمون را انتخاب کنید:',
        inputType: 'options',
        options: faMainFieldOptions
    },
    {
        id: 'examTopic',
        question: '۲. موضوع یا دکترین حقوقی محوری را شرح دهید:',
        inputType: 'textarea',
        placeholder: 'مثال: مسئولیت مدنی ناشی از تصمیمات عامل‌های هوشمند خودمختار با رویکرد تطبیقی، یا تحلیل رابطه سببیت در حوادث پزشکی زنجیره‌ای...',
        description: 'طراح سؤال بر مبنای این موضوع، سناریویی غامض، چندلایحه و سرشار از گره‌های تحلیلی طراحی خواهد کرد که صرفاً با کپی‌پیست از اینترنت یا هوش مصنوعی قابل حل نباشد.'
    },
    {
        id: 'academicLevel',
        question: '۳. سطح علمی و نوع آزمون هدف:',
        inputType: 'options',
        options: [
            { key: 'phd_qualifying', text: 'آزمون جامع دکتری تخصصی (سطح فوق‌العاده عمیق و تحلیلی)' },
            { key: 'phd_course', text: 'امتحان نهایی ترمی دوره دکتری (تحلیل دکترین و فرضیه‌سازی)' },
            { key: 'masters_seminar', text: 'آزمون سمینار یا پایان‌دوره کارشناسی ارشد (رویکرد تطبیقی و استدلالی)' }
        ]
    },
    {
        id: 'examMaterials',
        question: '۴. بارگذاری منابع یا آرا/اسناد پایه (اختیاری):',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'می‌توانید مقالات علمی، متون قوانین خارجی، آرای قضایی غامض یا پیش‌نویس لوایح مرتبط را بارگذاری کنید تا سؤال مستقیماً بر واکاوی و نقد این مستندات استوار شود.'
    },
    {
        id: 'examSourceScope',
        question: '۵. منبع محوری طراحی سؤالات آزمون:',
        inputType: 'options',
        options: [
            { key: 'hybrid', text: 'ترکیبی (استفاده از دانش عمومی حقوقی در کنار منبع بارگذاری شده)' },
            { key: 'uploaded_only', text: 'انحصاری (طراحی سؤالات صرفاً و منحصراً بر اساس منبع بارگذاری شده)' }
        ],
        description: 'تذکر: در صورت انتخاب گزینه انحصاری، حتماً باید در مرحله قبل فایل منبع را بارگذاری کرده باشید. در این حالت طراح آزمون صرفاً از اطلاعات موجود در آن فایل برای طرح سؤال استفاده خواهد کرد.'
    }
];

export const enDeepExamDesignerSteps: readonly InteractiveStep[] = [
    {
        id: 'legalField',
        question: '1. Select the Specialized Field of Law:',
        inputType: 'options',
        options: enMainFieldOptions
    },
    {
        id: 'examTopic',
        question: '2. Describe the Core Subject or Doctrinal Conflict:',
        inputType: 'textarea',
        placeholder: 'e.g., Civil liability arising from autonomous AI agent decisions from a comparative perspective, or analysis of causation in chain-medical-accidents...',
        description: 'The designer will draft a complex, multi-layered scenario rich in analytical nodes that cannot be solved by simple copy-paste or keyword search.'
    },
    {
        id: 'academicLevel',
        question: '3. Academic Level and Exam Type:',
        inputType: 'options',
        options: [
            { key: 'phd_qualifying', text: 'PhD Comprehensive/Qualifying Examination (Ultra-deep & analytical level)' },
            { key: 'phd_course', text: 'PhD Terminal Course Exam (Doctrinal analysis & hypothesis generation)' },
            { key: 'masters_seminar', text: 'Master\'s Seminar or Term-end Exam (Comparative & argumentative approach)' }
        ]
    },
    {
        id: 'examMaterials',
        question: '4. Upload Source Materials or Base Rulings (Optional):',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload academic papers, foreign statutes, complex court precedents, or draft briefs to make the exam questions strictly base on auditing and critiquing these materials.'
    },
    {
        id: 'examSourceScope',
        question: '5. Core Source for Question Design:',
        inputType: 'options',
        options: [
            { key: 'hybrid', text: 'Hybrid (Combine general legal knowledge with the uploaded source)' },
            { key: 'uploaded_only', text: 'Exclusive (Design questions strictly and solely based on the uploaded source)' }
        ],
        description: 'Note: If you select the exclusive option, you must have uploaded a source file in the previous step. The question designer will strictly and solely use the information within that file to design the questions.'
    }
];

export const faDeepExamGraderSteps: readonly InteractiveStep[] = [
    {
        id: 'gradingMode',
        question: '۱. رویکرد تصحیح و مقایسه اوراق امتحانی را انتخاب کنید:',
        inputType: 'options',
        options: [
            { key: 'individual_grading', text: 'تصحیح انفرادی و ارائه گزارش تفصیلی برای هر دانشجو' },
            { key: 'comparative_grading', text: 'تصحیح و مقایسه تحلیلی اوراق دانشجویان با یکدیگر' },
            { key: 'strict_ai_detection', text: 'ارزیابی سخت‌گیرانه با تمرکز بر کشف پاسخ‌های سطحیِ تولیدشده توسط هوش مصنوعی' }
        ]
    },
    {
        id: 'examSubjectField',
        question: '۲. حوزه تخصصی درس و معیارهای دکترینال ارزیابی:',
        inputType: 'options',
        options: faMainFieldOptions
    },
    {
        id: 'courseTitle',
        question: '۳. عنوان درس یا آزمون را وارد کنید:',
        inputType: 'textarea',
        placeholder: 'مثال: حقوق مدنی پیشرفته، حقوق تجارت بین‌الملل...'
    },
    {
        id: 'mainSources',
        question: '۴. بارگذاری منابع اصلی (اپن‌بوک):',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'فایل‌های منابع اصلی آزمون را که دانشجو به آنها دسترسی داشته است، بارگذاری کنید.'
    },
    {
        id: 'examQuestions',
        question: '۵. بارگذاری سؤالات آزمون و راهنمای تصحیح (کلید):',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'فایل سؤالات طراحی شده به همراه پاسخنامه معیار و کلیدواژه‌های ارزیابی را بارگذاری نمایید.'
    },
    {
        id: 'studentPapers',
        question: '۶. بارگذاری اوراق امتحانی دانشجویان:',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'پاسخنامه‌های دانشجویان را جهت تصحیح و ارزیابی عمق یادگیری بارگذاری کنید.'
    }
];

export const enDeepExamGraderSteps: readonly InteractiveStep[] = [
    {
        id: 'gradingMode',
        question: '1. Select Grading and Comparison Approach:',
        inputType: 'options',
        options: [
            { key: 'individual_grading', text: 'Individual Grading with Detailed Feedback per Student' },
            { key: 'comparative_grading', text: 'Analytical Grading and Comparison of Student Papers' },
            { key: 'strict_ai_detection', text: 'Strict Evaluation focusing on identifying superficial AI-generated responses' }
        ]
    },
    {
        id: 'examSubjectField',
        question: '2. Select the Course Legal Field & Rubric Focus:',
        inputType: 'options',
        options: enMainFieldOptions
    },
    {
        id: 'courseTitle',
        question: '3. Enter the Course or Exam Title:',
        inputType: 'textarea',
        placeholder: 'e.g., Advanced Civil Law, International Commercial Law...'
    },
    {
        id: 'mainSources',
        question: '4. Upload Main Exam Sources (Open-Book):',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload the primary source materials that the students had direct access to during the exam.'
    },
    {
        id: 'examQuestions',
        question: '5. Upload Exam Questions and Answer Key:',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload the exam questions along with the standard answer key and evaluation criteria.'
    },
    {
        id: 'studentPapers',
        question: '6. Upload Students\' Answer Sheets:',
        inputType: 'textarea',
        allowMultiple: true,
        description: 'Upload the answer sheets for grading and in-depth analytical evaluation.'
    }
];


// --- RESEARCH ARCHIVE WIZARD STEPS ---
export const faResearchExtractSteps: readonly InteractiveStep[] = [
    {
        id: 'research_topic',
        question: 'محور اصلی پژوهش یا کلیدواژه‌ها',
        description: 'موضوع اصلی یا کلماتی که قصد دارید فیش‌ها بر اساس آن‌ها استخراج شوند را وارد کنید.',
        inputType: 'text',
        placeholder: 'مثلاً: اصل حسن نیت در قراردادهای تجاری'
    },
    {
        id: 'extraction_depth',
        question: 'عمق و شیوه استخراج',
        description: 'تمایل دارید فیش‌برداری با چه جزئیاتی انجام شود؟',
        inputType: 'options',
        options: [
            { key: 'comprehensive', text: 'جامع و عمیق (استخراج تمامی نظریات، تعاریف و نقل‌قول‌ها)' },
            { key: 'summary', text: 'چکیده‌سازی (فقط مفاهیم کلیدی و نتایج مهم)' },
            { key: 'quotes_only', text: 'نقل‌قول مستقیم (فقط جملات عیناً با ارجاع به صفحه)' }
        ]
    },
    {
        id: 'files',
        question: 'بارگذاری منابع پژوهشی',
        description: 'فایل‌های منبع (PDF، Word و...) را جهت استخراج فیش بارگذاری کنید.',
        inputType: 'textarea'
    }
];

export const enResearchExtractSteps: readonly InteractiveStep[] = [
    {
        id: 'research_topic',
        question: 'Main Research Topic or Keywords',
        inputType: 'text',
        placeholder: 'e.g., Good faith principle in commercial contracts'
    },
    {
        id: 'extraction_depth',
        question: 'Extraction Depth',
        inputType: 'options',
        options: [
            { key: 'comprehensive', text: 'Comprehensive (all theories, definitions, quotes)' },
            { key: 'summary', text: 'Summary (only key concepts)' },
            { key: 'quotes_only', text: 'Direct Quotes Only' }
        ]
    },
    {
        id: 'files',
        question: 'Upload Research Sources',
        inputType: 'textarea'
    }
];

export const faResearchClassifySteps: readonly InteractiveStep[] = [
    {
        id: 'classification_theme',
        question: 'محورهای طبقه‌بندی',
        description: 'محورها یا سرفصل‌هایی که تمایل دارید فیش‌ها بر اساس آن‌ها دسته‌بندی شوند را بنویسید.',
        inputType: 'textarea',
        placeholder: 'مثلاً: ۱. تعاریف و مفاهیم ۲. رویه قضایی ۳. چالش‌های نظری...'
    },
    {
        id: 'files',
        question: 'بارگذاری فیش‌ها یا منابع خام',
        description: 'در صورتی که فایل‌های حاوی فیش‌های خام دارید بارگذاری کنید.',
        inputType: 'textarea'
    }
];

export const enResearchClassifySteps: readonly InteractiveStep[] = [
    {
        id: 'classification_theme',
        question: 'Classification Themes',
        inputType: 'textarea',
        placeholder: 'e.g., 1. Definitions 2. Case Law 3. Theoretical Challenges...'
    },
    {
        id: 'files',
        question: 'Upload Raw Notes or Sources',
        inputType: 'textarea'
    }
];

export const faResearchSynthesisSteps: readonly InteractiveStep[] = [
    {
        id: 'synthesis_goal',
        question: 'هدف تلفیق و خروجی نهایی',
        description: 'خروجی نهایی برای چه منظوری استفاده می‌شود؟',
        inputType: 'options',
        options: [
            { key: 'lit_review', text: 'ادبیات و مبانی نظری پژوهش (پایان‌نامه/مقاله)' },
            { key: 'argumentative', text: 'متن استدلالی و انتقادی جهت ارائه لایحه/دفاع' },
            { key: 'summary_report', text: 'گزارش راهبردی و خلاصه مدیریتی' }
        ]
    },
    {
        id: 'synthesis_focus',
        question: 'محور تمرکز در تلفیق',
        description: 'در ترکیب فیش‌ها روی چه موضوعی بیشتر تمرکز شود؟',
        inputType: 'textarea',
        placeholder: 'مثلاً: تمرکز بر تناقضات آرای قضایی با دکترین موجود...'
    },
    {
        id: 'files',
        question: 'بارگذاری فیش‌های کدگذاری‌شده',
        description: 'فایل فیش‌های دسته‌بندی شده را بارگذاری کنید.',
        inputType: 'textarea'
    }
];

export const enResearchSynthesisSteps: readonly InteractiveStep[] = [
    {
        id: 'synthesis_goal',
        question: 'Synthesis Goal',
        inputType: 'options',
        options: [
            { key: 'lit_review', text: 'Literature Review (Thesis/Article)' },
            { key: 'argumentative', text: 'Argumentative/Critical Text' },
            { key: 'summary_report', text: 'Executive Summary Report' }
        ]
    },
    {
        id: 'synthesis_focus',
        question: 'Synthesis Focus',
        inputType: 'textarea'
    },
    {
        id: 'files',
        question: 'Upload Classified Notes',
        inputType: 'textarea'
    }
];

// --- AUTONOMOUS SOVEREIGN AGENTS INTERACTIVE STEPS ---

export const faAutonomousAgentSteps: readonly InteractiveStep[] = [
    {
        id: 'target_jurisdiction',
        question: '۱. قلمرو قضایی و نظام حقوقی حاکم را انتخاب کنید:',
        description: 'عامل مختار بر پایه هنجارها، آراء و دکترین کدام نظام حقوقی تحقیق و استدلال نماید؟',
        inputType: 'options',
        options: [
            { key: 'Iran', text: 'ایران 🇮🇷 (حقوق اسلامی/نوشته)', description: 'قانون مدنی، قوانین خاص، آرای وحدت رویه و دکترین بومی' },
            { key: 'International', text: 'حقوق بین‌الملل و معاهدات 🌐', description: 'کنوانسیون‌ها (CISG)، دیوان لاهه (ICJ) و داوری تجاری بین‌المللی' },
            { key: 'USA', text: 'ایالات متحده آمریکا 🇺🇸 (کامن‌لا/فدرال)', description: 'US Code, SCOTUS Precedents, Restatements of Law' },
            { key: 'UK', text: 'انگلستان و ولز 🇬🇧 (کامن‌لا سنتی)', description: 'UK Supreme Court, Common Law Precedents, Equity' },
            { key: 'France', text: 'فرانسه 🇫🇷 (حقوق رومی-ژرمنی)', description: 'Code Civil, Cour de Cassation, دکترین کلاسیک و نوین' },
            { key: 'Germany', text: 'آلمان 🇩🇪 (حقوق مدون BGB)', description: 'BGB, Bundesgerichtshof, اصول حقوق قراردادهای ژرمنی' },
            { key: 'EU', text: 'اتحادیه اروپا 🇪🇺 (فراملی)', description: 'EU Regulations & Directives, CJEU (Curia), ECHR' },
            { key: 'UAE', text: 'امارات متحده عربی 🇦🇪 (حقوق تجاری/مدنی)', description: 'Federal Commercial & Civil Transactions Laws' },
            { key: 'Comparative', text: 'تحلیل تطبیقی چندجانبه (Comparative Law)', description: 'بررسی همزمان دو یا چند نظام حقوقی و استخراج وجوه افتراق' }
        ]
    },
    {
        id: 'autonomy_depth',
        question: '۲. سطح اختیار، خودگردانی و عمق تحلیلی عامل مختار:',
        description: 'عامل مختار مأموریت را با چه سطحی از کاوش و تفکیک هنجارها اجرا کند؟',
        inputType: 'options',
        options: [
            { key: 'sovereign_full', text: 'عامل مختار کامل (Sovereign 9-Step Pipeline + BVP Audit)', description: 'تفکیک مسئله، جستجوی موازی، اعتبارسنجی هنجارها، استنباط صریح و گراف شواهد' },
            { key: 'conflict_focused', text: 'تمرکز بر کشف و حل تعارضات هنجاری و دکترینال', description: 'شناسایی تناقضات میان ظاهر قانون، رویه قضایی و دکترین مسلط' },
            { key: 'actionable_strategy', text: 'طراحی استراتژی دادرسی و پیشنهاد متون اجرایی', description: 'پیشنهاد بندهای لایحه، الگوی دادنامه و تحلیل ریسک اجرایی' }
        ]
    },
    {
        id: 'evidence_sources',
        question: '۳. گستره منابع و ابزارهای کاوش:',
        description: 'تعیین محدوده استناددهی و اتصال به پایگاه‌های زنده برخط و کتابخانه شخصی.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'personal_library', text: 'کتابخانه شخصی (کتب، مقالات و پرونده‌های کاربر - اولویت اول)', description: 'اولویت قطعی استناد به متون و صفحات منابع بارگذاری‌شده کاربر' },
            { key: 'live_web_search', text: 'کاوش زنده در پایگاه‌های رسمی و آکادمیک (Allow-list)', description: 'اتصال به رپوزیتوری‌های دانشگاهی و رسمی sovereign databases' },
            { key: 'supreme_precedents', text: 'بانک آرای وحدت رویه و رویه قضایی مستقر', description: 'تطبیق موضع با آراء شعب عالی و هیئت‌های عمومی' }
        ]
    },
    {
        id: 'mission_objective',
        question: '۴. موضوع یا مأموریت پژوهشی عامل مختار را شرح دهید:',
        description: 'پرسش حقوقی، مسئله غامض فقهی-حقوقی، یا مأموریت جامع مورد نظر خود را به تفصیل تشریح فرمایید.',
        inputType: 'textarea',
        placeholder: 'مثال: آیا در حقوق تطبیقی و بیع بین‌المللی کالا (CISG)، شرط تحدید مسئولیت ناشی از تقصیر سنگین معتبر است؟...'
    },
    {
        id: 'files',
        question: '۵. پیوست اسناد، متون، یا مدارک اولیه (اختیاری)',
        description: 'در صورت نیاز به ارزیابی سندی خاص یا متن پیش‌نویس، فایل‌های خود را پیوست نمایید.',
        inputType: 'textarea'
    }
];

export const enAutonomousAgentSteps: readonly InteractiveStep[] = [
    {
        id: 'target_jurisdiction',
        question: '1. Select the Governing Jurisdiction & Legal System:',
        description: 'Select the legal architecture that the sovereign agent must embody and cite.',
        inputType: 'options',
        options: [
            { key: 'International', text: 'International Treaties & Arbitration 🌐', description: 'CISG, UN Conventions, ICJ, Commercial Arbitration Rules' },
            { key: 'USA', text: 'United States 🇺🇸 (Common Law / Federal)', description: 'US Code, SCOTUS Precedents, Restatements of the Law' },
            { key: 'UK', text: 'United Kingdom 🇬🇧 (Common Law / Precedents)', description: 'UK Supreme Court, English Reports, Equity doctrines' },
            { key: 'France', text: 'France 🇫🇷 (Civil Law / Napoleonic)', description: 'Code Civil, Cour de Cassation, leading French doctrine' },
            { key: 'Germany', text: 'Germany 🇩🇪 (Germanic Civil Law / BGB)', description: 'BGB, Bundesgerichtshof, German contract jurisprudence' },
            { key: 'EU', text: 'European Union 🇪🇺 (Supranational)', description: 'EU Regulations & Directives, CJEU (Curia), ECHR' },
            { key: 'Iran', text: 'Iran 🇮🇷 (Islamic & Civil Law)', description: 'Civil Code, Specific Statutes, Supreme Court Unified Precedents' },
            { key: 'Comparative', text: 'Multi-Jurisdictional Comparative Analysis', description: 'Cross-auditing multiple systems and mapping divergences' }
        ]
    },
    {
        id: 'autonomy_depth',
        question: '2. Autonomy Level & Depth of Reasoning:',
        description: 'Choose the execution rigor and pipeline depth.',
        inputType: 'options',
        options: [
            { key: 'sovereign_full', text: 'Full Sovereign Pipeline (9-Step Doctoral Adjudication + BVP Audit)', description: 'Decomposition, multi-source retrieval, inference separation, and evidence graph' },
            { key: 'conflict_focused', text: 'Normative & Doctrinal Conflict Resolution Focus', description: 'Highlighting contradictions between statutory wording, precedents, and doctrine' },
            { key: 'actionable_strategy', text: 'Litigation Strategy & Actionable Drafting Focus', description: 'Pleading clauses, judicial verdict models, and execution risk analysis' }
        ]
    },
    {
        id: 'evidence_sources',
        question: '3. Evidence Scope & Retrieval Grounding:',
        description: 'Select sources the agent should consult.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'personal_library', text: 'Personal Library (User Uploaded Books, Articles & Case Files)', description: 'Absolute citation priority to user grounding documents' },
            { key: 'live_web_search', text: 'Live Search on Sovereign Academic Portals (Allow-list)', description: 'Direct query to authoritative sovereign databases and journals' },
            { key: 'supreme_precedents', text: 'Supreme Court Precedents & Uniform Rulings', description: 'Alignment with prevailing appellate and cassation practices' }
        ]
    },
    {
        id: 'mission_objective',
        question: '4. Describe the Autonomous Agent Mission & Legal Inquiry:',
        description: 'Describe the substantive legal issue, complex doctrinal dilemma, or multi-jurisdictional mission.',
        inputType: 'textarea',
        placeholder: 'e.g., In cross-border sale of goods (CISG) and comparative law, is an exclusion of liability clause valid in cases of gross negligence?...'
    },
    {
        id: 'files',
        question: '5. Attach Supporting Documents or Files (Optional)',
        inputType: 'textarea'
    }
];

export const faAutonomousAuditorSteps: readonly InteractiveStep[] = [
    {
        id: 'adverse_risk_focus',
        question: '۱. محورهای تمرکز ممیزی و کالبدشکافی اسناد پرونده را انتخاب کنید:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'contradictions', text: 'کشف تعارضات اظهارات، تاریخ‌ها و ارقام بین اسناد' },
            { key: 'procedural_defects', text: 'بررسی ایرادات شکلی، صلاحیت، مواعد و تشریفات قانونی' },
            { key: 'evidentiary_weight', text: 'ارزیابی وزن اثباتی اسناد رسمی، عادی و شهادت شهود' },
            { key: 'leverage_points', text: 'استخراج نقاط اهرمی جهت تنظیم لایحه دفاعیه قاطع' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '۲. قلمرو قضایی حاکم بر دعوا کدام است؟',
        inputType: 'options',
        options: [
            { key: 'Iran', text: 'جمهوری اسلامی ایران (محاکم عمومی، انقلاب، دیوان عدالت)' },
            { key: 'International', text: 'مراجع داوری بین‌المللی (ICC, LCIA, UNCITRAL)' },
            { key: 'Foreign', text: 'محاکم خارجی (کامن‌لا / حقوق نوشته)' }
        ]
    },
    {
        id: 'audit_goal',
        question: '۳. هدف ممیزی، اصحاب دعوا و شرح پرونده را وارد نمایید:',
        description: 'مشخص فرمایید ممیزی اسناد با چه هدفی (کشف تعارضات، اعتبارسنجی ادله، یا استخراج نقاط اهرمی دفاع) انجام شود.',
        inputType: 'textarea',
        placeholder: 'شرح دعوا، طرفین و اسناد نیازمند ممیزی را وارد کنید...'
    },
    {
        id: 'files',
        question: '۴. بارگذاری اسناد پرونده (قراردادها، لوایح، دادنامه‌ها، شهادت‌نامه‌ها)',
        inputType: 'textarea'
    }
];

export const enAutonomousAuditorSteps: readonly InteractiveStep[] = [
    {
        id: 'adverse_risk_focus',
        question: '1. Select Audit Focus Dimensions:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'contradictions', text: 'Internal Discrepancies, Date Inconsistencies & Numerical Conflicts' },
            { key: 'procedural_defects', text: 'Procedural Flaws, Jurisdiction, Statute of Limitations & Service' },
            { key: 'evidentiary_weight', text: 'Probative Value Assessment of Documentary & Witness Evidence' },
            { key: 'leverage_points', text: 'Strategic Leverage Points for Courtroom Counter-Attack' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '2. Governing Judicial Forum:',
        inputType: 'options',
        options: [
            { key: 'International', text: 'International Commercial Arbitration (ICC, LCIA, UNCITRAL)' },
            { key: 'USA_UK', text: 'Common Law Courts (US Federal/State, UK High Court)' },
            { key: 'Civil_Law', text: 'Continental Civil Law Courts (France, Germany, EU)' },
            { key: 'Iran', text: 'Iran Judicial System' }
        ]
    },
    {
        id: 'audit_goal',
        question: '3. Case File & Document Audit Objective:',
        description: 'Define the audit goal (discovering inconsistencies, evidentiary weight assessment, or defense leverage extraction).',
        inputType: 'textarea',
        placeholder: 'Describe the case facts, parties, and the documents to audit...'
    },
    {
        id: 'files',
        question: '4. Upload Case Records, Contracts, and Briefs',
        inputType: 'textarea'
    }
];

export const faAutonomousPredictionSteps: readonly InteractiveStep[] = [
    {
        id: 'court_stage',
        question: '۱. مرحله دادرسی و مرجع رسیدگی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'initial', text: 'دادگاه بدوی (رسیدگی ماهوی نخستین)' },
            { key: 'appellate', text: 'دادگاه تجدیدنظر (اعتراض به رأی بدوی)' },
            { key: 'supreme', text: 'دیوان عالی کشور (فرجام‌خواهی یا وحدت رویه)' },
            { key: 'arbitration', text: 'هیئت داوری تجاری / بین‌المللی' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '۲. قلمرو قضایی حاکم را انتخاب کنید:',
        inputType: 'options',
        options: [
            { key: 'Iran', text: 'ایران (قوانین موضوعه و رویه قضایی محاکم)' },
            { key: 'USA', text: 'آمریکا (Federal/State Case Law)' },
            { key: 'UK', text: 'انگلستان (Common Law Precedents)' },
            { key: 'France', text: 'فرانسه (Cour de Cassation)' },
            { key: 'International', text: 'حقوق بین‌الملل و داوری تجاری' }
        ]
    },
    {
        id: 'dispute_summary',
        question: '۳. شرح ادعای خواهان، دفاعیات خوانده و وقایع محوری:',
        description: 'خلاصه وقایع، ارکان دعوا و دلایل ابرازی هر دو طرف را بیان فرمایید.',
        inputType: 'textarea',
        placeholder: 'شرح ماجرا و تعهدات طرفین...'
    },
    {
        id: 'files',
        question: '۴. بارگذاری دادخواست، لایحه دفاعیه یا آراء قبلی (اختیاری)',
        inputType: 'textarea'
    }
];

export const enAutonomousPredictionSteps: readonly InteractiveStep[] = [
    {
        id: 'court_stage',
        question: '1. Select Procedural Stage & Judicial Forum:',
        inputType: 'options',
        options: [
            { key: 'initial', text: 'First-Instance / Trial Court' },
            { key: 'appellate', text: 'Appellate Court Review' },
            { key: 'supreme', text: 'Supreme Court / Court of Cassation' },
            { key: 'arbitration', text: 'International Commercial Arbitration' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '2. Governing Jurisdiction:',
        inputType: 'options',
        options: [
            { key: 'International', text: 'International Law / UN Conventions' },
            { key: 'USA', text: 'United States (SCOTUS & Federal Circuits)' },
            { key: 'UK', text: 'United Kingdom (Supreme Court & English Precedents)' },
            { key: 'Civil_Law', text: 'Continental Europe (France, Germany)' },
            { key: 'Iran', text: 'Iran Legal System' }
        ]
    },
    {
        id: 'dispute_summary',
        question: '3. Summary of Claims, Defenses & Underlying Facts:',
        description: 'Provide the facts, the claimant cause of action, and the respondent defenses.',
        inputType: 'textarea',
        placeholder: 'Describe the conflict and evidence...'
    },
    {
        id: 'files',
        question: '4. Upload Pleadings or Court Documents (Optional)',
        inputType: 'textarea'
    }
];

export const faAutonomousBriefSteps: readonly InteractiveStep[] = [
    {
        id: 'brief_type',
        question: '۱. نوع سند قضایی مورد نیاز',
        inputType: 'options',
        options: [
            { key: 'defense_brief', text: 'لایحه دفاعیه جامع (پاسخ به دعوا و ایرادات شکلی/ماهوی)' },
            { key: 'petition', text: 'دادخواست نخستین (شامل خواسته، دلایل و ارکان قانونی)' },
            { key: 'appeal_brief', text: 'لایحه تجدیدنظرخواهی (اعتراض مستدل به دادنامه بدوی)' },
            { key: 'criminal_complaint', text: 'شکوائیه کیفری (ارکان مادی، معنوی و قانونی جرم)' },
            { key: 'arbitration_memorial', text: 'لایحه داوری تجاری بین‌المللی (Statement of Claim / Defense)' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '۲. قلمرو و مراجع قضایی رسیدگی‌کننده',
        inputType: 'options',
        options: [
            { key: 'Iran', text: 'محاکم جمهوری اسلامی ایران (منطبق بر ق.آ.د.م و ق.آ.د.ک)' },
            { key: 'International', text: 'داوری بین‌المللی (ICC, LCIA, UNCITRAL)' },
            { key: 'USA', text: 'محاکم فدرال یا ایالتی آمریکا (Federal Rules of Civil Procedure)' },
            { key: 'UK', text: 'محاکم بریتانیا (Civil Procedure Rules - CPR)' }
        ]
    },
    {
        id: 'claims_and_facts',
        question: '۳. شرح وقایع، ارکان دعوا و خواسته دقیق',
        inputType: 'textarea',
        placeholder: 'مشخصات اصحاب دعوا، شرح قرارداد یا واقعه، و خواسته نهایی را وارد کنید...'
    },
    {
        id: 'files',
        question: '۴. پیوست اسناد، مدارک، قرارداد یا دادنامه قبلی',
        inputType: 'textarea'
    }
];

export const enAutonomousBriefSteps: readonly InteractiveStep[] = [
    {
        id: 'brief_type',
        question: '1. Type of Judicial Pleading or Brief',
        inputType: 'options',
        options: [
            { key: 'defense_brief', text: 'Comprehensive Defense Brief (Plea to jurisdiction, merits & counter-claim)' },
            { key: 'petition', text: 'Initial Complaint / Statement of Claim' },
            { key: 'appeal_brief', text: 'Appellate Brief (Challenging trial court judgment)' },
            { key: 'arbitration_memorial', text: 'Arbitration Memorial (ICC / LCIA / UNCITRAL format)' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '2. Governing Procedural Framework & Jurisdiction',
        inputType: 'options',
        options: [
            { key: 'International', text: 'International Arbitration (UNCITRAL / IBA Rules on Evidence)' },
            { key: 'USA', text: 'US Federal / State Courts (FRCP standards)' },
            { key: 'UK', text: 'English High Court (Civil Procedure Rules - CPR)' },
            { key: 'Civil_Law', text: 'Continental European Courts' },
            { key: 'Iran', text: 'Iran Procedural Codes' }
        ]
    },
    {
        id: 'claims_and_facts',
        question: '3. Factual Background, Parties & Relief Sought',
        inputType: 'textarea',
        placeholder: 'Details of the dispute, breach, damages, and requested remedies...'
    },
    {
        id: 'files',
        question: '4. Attach Contracts, Prior Judgments, or Exhibits',
        inputType: 'textarea'
    }
];

export const faAutonomousCrossBorderSteps: readonly InteractiveStep[] = [
    {
        id: 'cross_border_regime',
        question: '۱. رژیم حقوقی و کنوانسیون‌های بین‌المللی حاکم را انتخاب کنید:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'cisg', text: 'کنوانسیون وین ۱۹۸۰ راجع به بیع بین‌المللی کالا (CISG)' },
            { key: 'new_york_1958', text: 'کنوانسیون نیویورک ۱۹۵۸ شناسایی و اجرای آرای داوری خارجی' },
            { key: 'incoterms_2020', text: 'مقررات اتاق بازرگانی بین‌المللی (Incoterms 2020 & UCP 600)' },
            { key: 'rome_regulation', text: 'مقررات اروپایی تعارض قوانین (Rome I / Rome II Regulations)' },
            { key: 'private_international_law', text: 'قواعد حل تعارض قوانین در حقوق بین‌الملل خصوصی داخلی' },
            { key: 'investment_treaties', text: 'معاهدات دوجانبه سرمایه‌گذاری (BITs) و دعاوی اکسید (ICSID)' }
        ]
    },
    {
        id: 'dispute_resolution_clause',
        question: '۲. شرط حل اختلاف و صلاحیت قضایی:',
        inputType: 'options',
        options: [
            { key: 'icc_arbitration', text: 'داوری اتاق بازرگانی بین‌المللی (ICC Paris)' },
            { key: 'lcia_arbitration', text: 'داوری لندن (LCIA)' },
            { key: 'uncitral_ad_hoc', text: 'داوری موردی مطابق قواعد آنسیترال (UNCITRAL Rules)' },
            { key: 'state_courts', text: 'محاکم دولتی دادگستری کشور منتخب' }
        ]
    },
    {
        id: 'dispute_narrative',
        question: '۳. شرح اختلاف حقوقی، قرارداد تجاری یا تعارض قوانین بین‌المللی:',
        description: 'روابط حقوقی میان طرفین، محل انعقاد، محل اجرا و تابعیت طرفین را بیان فرمایید.',
        inputType: 'textarea',
        placeholder: 'مثال: اختلاف پیرامون عدم مطابقت کالای تحویلی در قرارداد بیع میان شرکت آلمانی و خریدار ایرانی تحت اینکوترمز CIF...'
    },
    {
        id: 'files',
        question: '۴. بارگذاری متن قرارداد بین‌المللی، مکاتبات، اینویس یا شروط داوری',
        inputType: 'textarea'
    }
];

export const enAutonomousCrossBorderSteps: readonly InteractiveStep[] = [
    {
        id: 'cross_border_regime',
        question: '1. Select Governing International Conventions & Conflict of Laws:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'cisg', text: 'UN Convention on Contracts for the International Sale of Goods (CISG 1980)' },
            { key: 'new_york_1958', text: 'New York Convention 1958 on the Recognition & Enforcement of Foreign Arbitral Awards' },
            { key: 'incoterms_ucp', text: 'ICC Incoterms 2020 & Uniform Customs and Practice for Documentary Credits (UCP 600)' },
            { key: 'rome_regulations', text: 'EU Conflict of Laws: Rome I (Contracts) & Rome II (Torts)' },
            { key: 'investment_treaties', text: 'Bilateral Investment Treaties (BITs) & ICSID Arbitration' },
            { key: 'unidroit_principles', text: 'UNIDROIT Principles of International Commercial Contracts' }
        ]
    },
    {
        id: 'dispute_resolution_clause',
        question: '2. Dispute Resolution Mechanism & Forum Selection:',
        inputType: 'options',
        options: [
            { key: 'icc_arbitration', text: 'ICC International Court of Arbitration (Paris)' },
            { key: 'lcia_arbitration', text: 'London Court of International Arbitration (LCIA)' },
            { key: 'uncitral_ad_hoc', text: 'UNCITRAL Ad-Hoc Arbitration' },
            { key: 'state_courts', text: 'Domestic Sovereign Courts (Exclusive Forum Selection)' }
        ]
    },
    {
        id: 'dispute_narrative',
        question: '3. Cross-Border Dispute & Transaction Narrative:',
        description: 'Detail the transnational transaction, parties\' nationalities, places of business, and nature of the breach.',
        inputType: 'textarea',
        placeholder: 'e.g., Cross-border supply agreement between Swiss manufacturer and US distributor, invoking CISG force majeure and hardship...'
    },
    {
        id: 'files',
        question: '4. Upload International Contract, Invoices, or Notices',
        inputType: 'textarea'
    }
];

export const faAutonomousReasoningSteps: readonly InteractiveStep[] = [
    {
        id: 'analysis_focus',
        question: '۱. محورهای استخراج و کالبدشکافی استدلال دادنامه را انتخاب کنید:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'ratio_decidendi', text: 'استخراج علت تامه تصمیم (Ratio Decidendi) و تفکیک از سخنان حاشیه‌ای (Obiter Dicta)' },
            { key: 'precedent_consistency', text: 'سنجش انطباق با آرای وحدت رویه دیوان عالی و رویه مستقر' },
            { key: 'flaws_and_fallacies', text: 'کشف مغالطات استدلالی، تناقض در اسباب توجیهی و نقض اصول دادرسی' },
            { key: 'appeal_strategy', text: 'طراحی لوایح فرجام‌خواهی یا تجدیدنظر بر پایه نقاط ضعف دادنامه' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '۲. مرجع و نظام حقوقی صادرکننده دادنامه:',
        inputType: 'options',
        options: [
            { key: 'Iran', text: 'دیوان عالی کشور، دادگاه تجدیدنظر، یا دادگاه بدوی ایران' },
            { key: 'International', text: 'دیوان بین‌المللی دادگستری (ICJ) یا دیوان‌های داوری' },
            { key: 'Foreign', text: 'دیوان عالی یا دادگاه‌های استیناف آمریکا / انگلیس / فرانسه' }
        ]
    },
    {
        id: 'ruling_text',
        question: '۳. متن دادنامه، رأی یا قرار مورد کالبدشکافی را وارد نمایید:',
        description: 'متن رأی دادگاه را تایپ نمایید یا در مرحله بعد تصویر/فایل PDF آن را بارگذاری کنید.',
        inputType: 'textarea',
        placeholder: 'متن دادنامه صادرشده...'
    },
    {
        id: 'files',
        question: '۴. بارگذاری فایل دادنامه',
        inputType: 'textarea'
    }
];

export const enAutonomousReasoningSteps: readonly InteractiveStep[] = [
    {
        id: 'analysis_focus',
        question: '1. Select Judicial Reasoning Dissection Dimensions:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'ratio_decidendi', text: 'Extracting Ratio Decidendi vs Obiter Dicta' },
            { key: 'precedent_consistency', text: 'Assessing Consistency with Precedents and Stare Decisis' },
            { key: 'flaws_and_fallacies', text: 'Detecting Logical Fallacies, Evidentiary Gaps & Procedural Errors' },
            { key: 'appeal_strategy', text: 'Structuring Appellate Grounds for Reversal' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '2. Issuing Judicial Jurisdiction:',
        inputType: 'options',
        options: [
            { key: 'USA_UK', text: 'US Federal Appellate / SCOTUS / UK Supreme Court' },
            { key: 'Civil_Law', text: 'Continental European Supreme Courts (Cour de Cassation, BGH)' },
            { key: 'International', text: 'International Court of Justice (ICJ) / Permanent Court of Arbitration' },
            { key: 'Iran', text: 'Iran Supreme Court / Appellate Courts' }
        ]
    },
    {
        id: 'ruling_text',
        question: '3. Judicial Decision or Judgment Text for Dissection:',
        description: 'Paste the judgment text or upload the ruling document in the next step.',
        inputType: 'textarea',
        placeholder: 'Paste the full judgment text here...'
    },
    {
        id: 'files',
        question: '4. Upload Judgment Document (PDF/Word/Text)',
        inputType: 'textarea'
    }
];

export const faOfficialLetterWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'letter_category',
        question: '۱. نوع و ماهیت نامه رسمی اداری را انتخاب فرمایید',
        description: 'مشخص کنید که قصد تنظیم نامه جدید دارید یا اصلاح و تکمیل پیش‌نویس نامه موجود مطابق آخرین مقررات.',
        inputType: 'options',
        options: [
            {
                key: 'refine_complete',
                text: 'اصلاح، پالایش عبارتی و تکمیل پیش‌نویس نامه اداری موجود',
                description: 'ارتقای نثر به عبارت‌های رسمی و وزین + به‌روزرسانی مستندات بر اساس آخرین آیین‌نامه‌ها و بخشنامه‌ها'
            },
            {
                key: 'regulatory_inquiry_license',
                text: 'درخواست رسمی، صدور مجوز، استعلام مقرراتی یا مکاتبه با وزارتخانه‌ها و سازمان‌های دولتی',
                description: 'مستند به قانون مدیریت خدمات کشوری، قوانین خاص بخشی و مصوبات روز هیئت وزیران'
            },
            {
                key: 'admin_objection_petition',
                text: 'نامه اعتراض رسمی اداری، تظلم‌خواهی، پاسخ به اخطاریه یا دفاعیه دستگاه اجرایی',
                description: 'درج مواعد قانونی، تذکر محترمانه ضمانت‌اجرای اداری و قابلیت طرح در دیوان عدالت اداری'
            },
            {
                key: 'inter_organizational_directive',
                text: 'مکاتبه رسمی بین‌سازمانی، هیئت‌مدیره، مدیران ارشد یا ابلاغیه و بخشنامه اجرایی',
                description: 'رعایت سلسله‌مراتب تشریفات اداری، ساختار ارجاع و رونوشت‌دهی استاندارد'
            },
            {
                key: 'international_diplomatic_correspondence',
                text: 'مکاتبه رسمی بین‌المللی، دیپلماتیک یا تجاری طبق استانداردهای ISO / سازمان ملل',
                description: 'انطباق کامل با پروتکل مکاتبات رسمی بین‌المللی، سرنامه‌های استاندارد و زبان رسمی مقصد'
            }
        ]
    },
    {
        id: 'protocol_register',
        question: '۲. سطح تشریفات، لحن و استاندارد نگارش بین‌المللی/ملی',
        inputType: 'options',
        options: [
            {
                key: 'sovereign_dignified',
                text: 'رسمی عالی، وزین و حاکمیتی (شیوه‌نامه استاندارد مکاتبات مقامات ارشد، قضایی و وزارتی)',
                description: 'کاربرد عبارات فاخر، تشریفات خطاب شایسته و قاطعیت مؤدبانه اداری'
            },
            {
                key: 'un_iso_protocol',
                text: 'استاندارد بین‌المللی ISO 216 و پروتکل مکاتبات رسمی دبیرخانه‌های بین‌المللی (UN/ICC)',
                description: 'چیدمان و ساختار منطبق با برترین معیارهای نامه‌نگاری رسمی در سازمان‌های فراملی'
            },
            {
                key: 'executive_corporate',
                text: 'رسمی اجرایی و شرکتی-بانکی (مکاتبات مدیران عامل، بانک‌ها و نهادهای مالی و تنظیم‌گری)',
                description: 'نثر دقیق، حقوقی‌محور، شفاف و حرفه‌ای با رعایت مصوبات شورای پول و اعتبار و تجارت'
            },
            {
                key: 'courteous_persuasive',
                text: 'بسیار مؤدبانه، متین و پیگیرانه برای تسریع در اقدام یا رفع مانع اداری',
                description: 'حفظ شأن طرفین ضمن تثبیت مکتوب حقوق قانونی و مطالبه پاسخ مستدل'
            }
        ]
    },
    {
        id: 'live_regulatory_focus',
        question: '۳. محورهای جستجوی زنده آنلاین برای انطباق با جدیدترین مقررات و آیین‌نامه‌ها',
        description: 'موتور جستجوگر زنده آنلاین پیش از تکمیل نامه، موارد انتخاب‌شده را از جدیدترین منابع رسمی استعلام و در متن نامه لحاظ می‌کند.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            {
                key: 'latest_circulars_bylaws',
                text: 'استعلام زنده جدیدترین آیین‌نامه‌ها، بخشنامه‌ها و مصوبات هیئت وزیران مرتبط با موضوع',
                isLiveSearch: true,
                source: 'جستجوی زنده آنلاین مقررات'
            },
            {
                key: 'authority_jurisdiction_verify',
                text: 'احراز صلاحیت قانونی مرجع مخاطب و استناد دقیق به قوانین بالادستی و مصوبات مجلس',
                isLiveSearch: true,
                source: 'پایگاه قوانین و روزنامه رسمی'
            },
            {
                key: 'admin_court_harmonization',
                text: 'بررسی آخرین آرای هیئت عمومی دیوان عدالت اداری درباره بخشنامه‌های مرتبط (عدم ابطال یا اصلاح)',
                isLiveSearch: true,
                source: 'آرای دیوان عدالت اداری'
            },
            {
                key: 'phrasing_refinement',
                text: 'پالایش کامل ادبی، جایگزینی واژگان ضعیف یا محاوره‌ای با عبارات رسمی و وزین اداری',
                description: 'ارائه جدول مقایسه‌ای عبارات اصلاح‌شده در پایان سند'
            }
        ]
    },
    {
        id: 'letter_details_and_draft',
        question: '۴. متن پیش‌نویس نامه، مشخصات فرستنده/گیرنده، موضوع و درخواست اجرایی را وارد یا فایل آن را بارگذاری نمایید',
        description: 'می‌توانید پیش‌نویس فعلی، نامه دریافتی جهت پاسخ، یا شرح موضوع، عنوان دقیق مقام گیرنده، شماره/تاریخ مکاتبات قبلی و هدف نهایی را بنویسید یا تصویر/فایل PDF/Word آن را پیوست کنید.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'مثال: پیش‌نویس نامه خطاب به مدیرکل محترم ... جهت درخواست ... (یا متن فعلی نامه را اینجا جای‌گذاری کنید تا با جدیدترین مقررات و عبارات رسمی و وزین اصلاح و تکمیل شود)'
    }
];

export const enOfficialLetterWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'letter_category',
        question: '1. Select the Type & Nature of the Official Administrative Letter',
        description: 'Specify whether you are drafting a new official letter from scratch or refining and completing an existing draft under the latest regulations.',
        inputType: 'options',
        options: [
            {
                key: 'refine_complete',
                text: 'Refine, Polish Phrasing & Complete an Existing Administrative Draft',
                description: 'Elevates tone to dignified formal prose and updates citations with the newest active bylaws & circulars'
            },
            {
                key: 'regulatory_inquiry_license',
                text: 'Official Regulatory Request, Permit Application, or Ministerial / Agency Inquiry',
                description: 'Grounded in governing administrative statutes, sector directives, and recent cabinet decrees'
            },
            {
                key: 'admin_objection_petition',
                text: 'Formal Administrative Objection, Agency Appeal, Notice Response, or Institutional Defense',
                description: 'Embeds statutory response deadlines, polite assertion of rights, and administrative review readiness'
            },
            {
                key: 'inter_organizational_directive',
                text: 'Inter-Organizational Executive Correspondence, Board Memo, or Official Circular/Directive',
                description: 'Follows sovereign institutional protocol, routing headers, and standardized CC distribution'
            },
            {
                key: 'international_diplomatic_correspondence',
                text: 'International Diplomatic, Embassy, UN Agency, or ISO-Compliant Executive Correspondence',
                description: 'Conforms to top-tier international diplomatic salutations, ISO 216 formatting, and authoritative register'
            }
        ]
    },
    {
        id: 'protocol_register',
        question: '2. Protocol Standard, Register & Authoritative Tone',
        inputType: 'options',
        options: [
            {
                key: 'sovereign_dignified',
                text: 'High Sovereign, Ministerial & Judicial Protocol Register',
                description: 'Stately honorifics, refined formal diction, and authoritative institutional clarity'
            },
            {
                key: 'un_iso_protocol',
                text: 'International UN / Diplomatic / ISO Secretariat Correspondence Standard',
                description: 'Formatted to the highest international executive & intergovernmental protocol benchmarks'
            },
            {
                key: 'executive_corporate',
                text: 'Corporate Executive, Banking & Regulatory Compliance Register',
                description: 'Crisp, legally watertight phrasing suited for boards, central banks, and regulators'
            },
            {
                key: 'courteous_persuasive',
                text: 'Highly Courteous, Dignified & Reasoned Follow-Up / Expedited Petition',
                description: 'Maintains diplomatic deference while placing statutory obligations clearly on record'
            }
        ]
    },
    {
        id: 'live_regulatory_focus',
        question: '3. Live Online Search Grounding for Latest Regulations & Bylaws',
        description: 'Before completing the letter, the live online search engine queries official sources for the selected regulatory checkpoints.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            {
                key: 'latest_circulars_bylaws',
                text: 'Live Search for Newest Executive Bylaws, Ministerial Circulars & Government Decrees',
                isLiveSearch: true,
                source: 'Live Online Regulatory Search'
            },
            {
                key: 'authority_jurisdiction_verify',
                text: 'Verify Statutory Competence of the Recipient Authority & Controlling Positive Law',
                isLiveSearch: true,
                source: 'Official Statutes & Gazette'
            },
            {
                key: 'admin_court_harmonization',
                text: 'Verify Latest Administrative Court / Judicial Review Rulings Affecting Circulars',
                isLiveSearch: true,
                source: 'Live Administrative Case Law'
            },
            {
                key: 'phrasing_refinement',
                text: 'Comprehensive Lexical Elevation: Replace Informal/Weak Phrases with Dignified Official Diction',
                description: 'Includes a comparative Phrasing Revision & Regulatory Alignment Table'
            }
        ]
    },
    {
        id: 'letter_details_and_draft',
        question: '4. Enter Existing Draft, Recipient/Sender Details, Subject & Action Request (or Upload Document)',
        description: 'Paste your draft letter, the incoming agency notice you are replying to, or outline the recipient title, prior reference numbers, core facts, and desired outcome.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'e.g., Draft or paste your letter addressed to the Director General / Ministry of ... requesting ... (live online search will verify current regulations and elevate phrasing)'
    }
];

export const faJudicialOfficialLetterWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'recipient_judicial_authority',
        question: '۱. مرجع یا مقام قضایی مخاطب مکاتبه رسمی را انتخاب فرمایید',
        description: 'نوع خطاب، سلسله‌مراتب قضایی، تشریفات قانونی (درخواست، استحضار، تقاضای دستور یا ارجاع) و مواد آیین دادرسی دقیقاً متناسب با مقام منتخب تنظیم می‌شود.',
        inputType: 'options',
        options: [
            {
                key: 'court_first_instance_judge',
                text: 'قاضی محترم شعبه دادگاه بدوی / نخستین (حقوقی، کیفری، خانواده، انقلاب)',
                description: 'مکاتبات پرونده‌محور (درخواست استعلام، تقاضای تأمین، اعطای مهلت، استمهال یا ارائه توضیح پرونده)'
            },
            {
                key: 'appellate_court_panel',
                text: 'رئیس و مستشاران محترم شعبه دادگاه تجدیدنظر استان',
                description: 'تذکر جهات نقض یا ابرام، تقاضای استماع اظهارات، اعمال ماده ۳۴۸ و تشریفات دادگاه تجدیدنظر'
            },
            {
                key: 'admin_justice_court',
                text: 'ریاست، هیئت عمومی یا شعب محترم دیوان عدالت اداری',
                description: 'درخواست ابطال بخشنامه و مصوبه، تقاضای دستور موقت یا اجرای احکام اداری (قانون دیوان عدالت اداری)'
            },
            {
                key: 'supreme_court_panel',
                text: 'ریاست و مستشاران محترم شعب دیوان عالی کشور',
                description: 'تقاضای اعمال ماده ۴۷۷ آیین دادرسی کیفری، طرح تعارض آرا جهت وحدت رویه یا پیگیری پرونده فرجامی'
            },
            {
                key: 'prosecutor_investigator',
                text: 'دادستان محترم / بازپرس یا دادیار محترم دادسرای عمومی و انقلاب',
                description: 'درخواست تعقیب، تکمیل تحقیقات مقدماتی، فک یا تبدیل قرار تأمین کیفری و استرداد اموال توقیفی'
            },
            {
                key: 'execution_judge',
                text: 'قاضی محترم اجرای احکام مدنی / کیفری',
                description: 'تقاضای توقیف عملیات اجرایی، رفع توقیف، تقسیط یا اعسار اجرایی، اعمال ماده ۳ نحوه اجرای محکومیت‌های مالی'
            },
            {
                key: 'quasi_judicial_arbitration',
                text: 'مراجع شبه‌قضایی، هیئت‌های تخصصی (مالیاتی، ماده ۱۰۰، کار) و داوری',
                description: 'نامه‌های رسمی خطاب به داور مرضی‌الطرفین، هیئت حل اختلاف و کمیسیون‌های شبه‌قضایی'
            },
            {
                key: 'high_judicial_officials',
                text: 'رئیس کل دادگستری استان / دادستان کل کشور / ریاست محترم قوه قضائیه',
                description: 'تظلم‌خواهی، گزارش تخلف انتظامی قضات/اداری، اعمال ماده ۴۷۷ یا مکاتبات حاکمیتی عالی قضایی'
            }
        ]
    },
    {
        id: 'judicial_letter_nature',
        question: '۲. موضوع و ماهیت حقوقی مکاتبه یا درخواست قضایی را تعیین کنید',
        inputType: 'options',
        options: [
            {
                key: 'refine_judicial_draft',
                text: 'پالایش و ارتقای پیش‌نویس نامه/مکاتبه قضایی موجود به تراز قضات و وکلای عالی‌رتبه',
                description: 'تطبیق با تشریفات آیین دادرسی مدنی/کیفری و جایگزینی واژگان ضعیف با ترمینولوژی فاخر قضایی'
            },
            {
                key: 'procedural_request_memo',
                text: 'درخواست دستور قضایی، استعلام رسمی، نیابت قضایی، یا رفع نقص و استمهال دادرسی',
                description: 'قالب فنی مختصر و مستدل با ذکر شماره پرونده، کلاسه، و نص ماده قانونی مجوز'
            },
            {
                key: 'article_477_or_supervision',
                text: 'تقاضای اعمال ماده ۴۷۷ (خلاف شرع بیّن)، نظارت قضایی، یا اعلام تعارض آرا (ماده ۴۷۱ ق.آ.د.ک)',
                description: 'نگارش در بالاترین تراز تشریفات دیوان عالی کشور و ریاست قوه قضائیه'
            },
            {
                key: 'enforcement_or_bail_letter',
                text: 'مکاتبه در مرحله اجرای احکام، رفع ممنوع‌الخروجی، تعدیل/فک قرار تأمین یا توقیف عملیات',
                description: 'مستند به قانون اجرای احکام مدنی، آیین دادرسی کیفری و بخشنامه‌های جاری قوه قضائیه'
            },
            {
                key: 'reply_judicial_notice',
                text: 'پاسخ رسمی به اخطاریه، ابلاغیه، گزارش کارشناس رسمی دادگستری یا استعلام شعبه',
                description: 'رعایت ضرب‌الاجل قانونی و تحکیم موضع موکل یا فرستنده در پرونده'
            }
        ]
    },
    {
        id: 'live_judicial_grounding',
        question: '۳. محورهای استعلام برخط رویه قضایی، بخشنامه‌های قوه قضائیه و آرای وحدت رویه',
        description: 'جستجوگر زنده آنلاین پیش از تکمیل نامه، آخرین بخشنامه‌های رئیس قوه قضائیه و آرای وحدت رویه مرتبط را راستی‌آزمایی می‌کند.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            {
                key: 'judiciary_circulars_477',
                text: 'جستجوی زنده آخرین بخشنامه‌ها و دستورالعمل‌های قوه قضائیه (از جمله دستورالعمل ماده ۴۷۷، صلح و اجرای احکام)',
                isLiveSearch: true,
                source: 'بخشنامه‌های جاری قوه قضائیه'
            },
            {
                key: 'supreme_court_precedents',
                text: 'تطبیق با جدیدترین آرای وحدت رویه هیئت عمومی دیوان عالی کشور و نظریات مشورتی اداره کل حقوقی',
                isLiveSearch: true,
                source: 'دیوان عالی کشور و اداره حقوقی'
            },
            {
                key: 'phrasing_judicial_elevation',
                text: 'ارتقای کامل واژگان به ادبیات اصیل و تشریفاتی محاکم (جدول مقایسه عبارات اصلاح‌شده)',
                description: 'حذف کلیه عبارات غیرفنی و جایگزینی با اصطلاحات مستحکم آیین دادرسی'
            }
        ]
    },
    {
        id: 'judicial_letter_details',
        question: '۴. شماره پرونده/کلاسه، مشخصات شعبه/مقام مخاطب، پیش‌نویس یا شرح ماوقع را وارد یا فایل پرونده را بارگذاری نمایید',
        description: 'شماره پرونده، کلاسه، نام/سمت دقیق مقام قضایی یا مرجع مخاطب، سوابق قرارها/دادنامه‌ها و خواسته دقیق خود را بنویسید یا تصویر/فایل اخطاریه و لایحه را پیوست کنید.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'مثال: شماره پرونده ... کلاسه ... خطاب به ریاست محترم شعبه ... دادگاه عمومی حقوقی/تجدیدنظر استان ... جهت تقاضای ... (یا پیش‌نویس نامه خود را اینجا وارد فرمایید)'
    }
];

export const enJudicialOfficialLetterWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'recipient_judicial_authority',
        question: '1. Select the Target Court, Judge, Prosecutor, or Judicial Authority',
        description: 'Salutations, statutory hierarchy, procedural captions, and formal relief prayers are tailored strictly to the selected judicial recipient.',
        inputType: 'options',
        options: [
            {
                key: 'court_first_instance_judge',
                text: 'Presiding Judge — Court of First Instance (Civil, Criminal, Family, Commercial)',
                description: 'Case-specific motions, judicial inquiries, evidentiary preservation, continuances, or court notices'
            },
            {
                key: 'appellate_court_panel',
                text: 'Presiding Judge & Appellate Justices — Court of Appeal',
                description: 'Appellate procedural correspondence, supplemental submissions, and requests for oral argument'
            },
            {
                key: 'admin_justice_court',
                text: 'Administrative Justice Court / Council of State / Judicial Review Chamber',
                description: 'Petitions for interim suspension of administrative decrees, annulment inquiries, and enforcement letters'
            },
            {
                key: 'supreme_court_panel',
                text: 'Chief Justice & Justices of the Supreme Court / Cassation Chambers',
                description: 'Supreme Court cassation correspondence, extraordinary review petitions, and precedent conflict notifications'
            },
            {
                key: 'prosecutor_investigator',
                text: 'Public Prosecutor / Investigating Magistrate / District Attorney',
                description: 'Requests to pursue investigation, modify or lift bail/detention orders, or release seized property'
            },
            {
                key: 'execution_judge',
                text: 'Execution / Enforcement of Judgments Judge & Bailiff Office',
                description: 'Letters seeking stay of execution, attachment release, installment orders, or enforcement compliance'
            },
            {
                key: 'quasi_judicial_arbitration',
                text: 'Arbitral Tribunals (ICC/Domestic) & Quasi-Judicial Commissions',
                description: 'Official letters to sole arbitrators, arbitral panels, tax/labor tribunals, and regulatory boards'
            },
            {
                key: 'high_judicial_officials',
                text: 'Attorney General / Chief Provincial Justice / Head of the Judiciary',
                description: 'High-level sovereign judicial petitions, extraordinary supervisory review, and disciplinary notices'
            }
        ]
    },
    {
        id: 'judicial_letter_nature',
        question: '2. Specify the Procedural Nature & Objective of the Judicial Letter',
        inputType: 'options',
        options: [
            {
                key: 'refine_judicial_draft',
                text: 'Refine & Elevate Existing Judicial Letter to Supreme Court / Senior Counsel Standard',
                description: 'Polishes court terminology, procedural compliance captions, and dignified judicial deference'
            },
            {
                key: 'procedural_request_memo',
                text: 'Formal Request for Judicial Order, Subpoena, Letters Rogatory, or Filing Extension',
                description: 'Concise court-ready letter citing docket number, caption, and controlling procedural rule'
            },
            {
                key: 'article_477_or_supervision',
                text: 'Extraordinary Supervisory Review / Conflict of Precedents Petition',
                description: 'Structured to top appellate/Supreme Court protocol standards'
            },
            {
                key: 'enforcement_or_bail_letter',
                text: 'Execution Stay, Asset Release, Travel Ban Lifting, or Bail Modification Request',
                description: 'Grounded in judgment enforcement statutes and judicial directives'
            },
            {
                key: 'reply_judicial_notice',
                text: 'Official Reply to Court Summons, Judicial Notice, or Court-Appointed Expert Report',
                description: 'Preserves statutory deadlines and safeguards party rights on record'
            }
        ]
    },
    {
        id: 'live_judicial_grounding',
        question: '3. Live Online Grounding for Judicial Precedents & Judiciary Circulars',
        description: 'Live search verifies the newest judicial circulars, procedural codes, and appellate/Supreme Court rulings before finalizing.',
        inputType: 'options',
        allowMultiple: true,
        options: [
            {
                key: 'judiciary_circulars_477',
                text: 'Live Search for Latest Judiciary Directives, Practice Directions & Procedural Circulars',
                isLiveSearch: true,
                source: 'Live Judiciary Circulars'
            },
            {
                key: 'supreme_court_precedents',
                text: 'Cross-Check Binding Supreme Court Precedents & Official Legal Advisory Opinions',
                isLiveSearch: true,
                source: 'Supreme Court & Advisory Law'
            },
            {
                key: 'phrasing_judicial_elevation',
                text: 'Full Courtroom Lexical Elevation & Before/After Terminology Revision Table',
                description: 'Replaces informal phrasing with crisp judicial & procedural diction'
            }
        ]
    },
    {
        id: 'judicial_letter_details',
        question: '4. Enter Docket/Case Number, Exact Court/Judge Title, Draft Text & Relief Requested (or Upload File)',
        description: 'Provide the docket number, chamber/judge name, key procedural dates, prior rulings, and exact relief requested, or attach the court notice/draft.',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'e.g., Docket No. ..., Addressed to the Honorable Judge of Branch ..., requesting ... (or paste your draft judicial letter)'
    }
];

// --- INTERNATIONAL FLAGSHIP PRACTICE WIZARDS ---

export const faArbitrationAndTreatyWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'arbitrationForum',
        question: '۱. نوع داوری و سند حاکم بر اختلاف چیست؟',
        inputType: 'options',
        options: [
            { key: 'commercial_icc_lcia', text: 'داوری تجاری بین‌المللی (ICC / LCIA / SIAC / UNCITRAL)', description: 'اختلافات قراردادهای پیمانکاری، تجاری، انرژی و مشارکت‌های بین‌المللی' },
            { key: 'investor_state_isds', text: 'داوری سرمایه‌گذار-دولت و معاهدات دوجانبه (BIT / ICSID / ECT)', description: 'سلب مالکیت، استاندارد رفتار عادلانه (FET)، شرط چتری (Umbrella Clause)' },
            { key: 'ny_convention_enforcement', text: 'شناسایی و اجرای آرای داوری خارجی (کنوانسیون ۱۹۵۸ نیویورک)', description: 'دفاعیات و ایرادات ماده ۵ کنوانسیون نیویورک و نظم عمومی بین‌المللی' },
            { key: 'state_treaty_icj', text: 'اختلافات معاهداتی حقوق بین‌الملل عمومی و تفسیری (VCLT / ICJ / WTO)', description: 'تفسیر معاهدات طبق مواد ۳۱ تا ۳۳ کنوانسیون ۱۹۶۹ وین و مسئولیت بین‌المللی دولت‌ها' }
        ]
    },
    {
        id: 'arbitralSeatAndGoverningLaw',
        question: '۲. مقر داوری (Lex Arbitri)، قانون حاکم ماهوی و مقررات نهادی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'seat_paris_icc', text: 'مقر پاریس یا ژنو — قواعد ICC / حقوق نوشته یا UNIDROIT' },
            { key: 'seat_london_lcia', text: 'مقر لندن (UK Arbitration Act 1996) — قواعد LCIA / حقوق انگلیس' },
            { key: 'seat_singapore_difc', text: 'مقر سنگاپور یا دبی (SIAC / DIAC / DIFC) — مدل آنسیترال' },
            { key: 'seat_icsid_ad_hoc', text: 'نظام خودبسنده ایکسید (ICSID Convention) یا داوری موردی UNCITRAL' }
        ]
    },
    {
        id: 'arbitrationTaskGoal',
        question: '۳. مأموریت دقیق و خروجی مورد نظر شما چیست؟',
        inputType: 'options',
        options: [
            { key: 'draft_rfa_memorial', text: 'تنظیم درخواست داوری (Notice / Request for Arbitration) یا لایحه دفاعی' },
            { key: 'jurisdiction_pathological', text: 'بررسی صلاحیت دیوان، شرط داوری معیوب (Pathological Clause) و ایرادات شکلی' },
            { key: 'set_aside_enforcement', text: 'استراتژی ابطال رأی در دادگاه مقر (Set Aside) یا جلوگیری از اجرا ذیل ماده ۵ نیویورک' },
            { key: 'quantum_interest', text: 'ارزیابی خسارات (DCF / Quantum) و تطبیق رویه داوری (Jus Mundi / ICCA)' }
        ]
    },
    {
        id: 'arbitrationDetails',
        question: '۴. متن شرط داوری، خلاصه قرارداد/معاهده، سمت موکل و جزئیات پرونده را وارد کنید (یا پیوست نمایید):',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'شرط داوری، تاریخ‌ها، سمت خواهان یا خوانده و ادعاهای کلیدی را بنویسید...'
    }
];

export const enArbitrationAndTreatyWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'arbitrationForum',
        question: '1. Select the arbitration regime or international treaty framework:',
        inputType: 'options',
        options: [
            { key: 'commercial_icc_lcia', text: 'International Commercial Arbitration (ICC / LCIA / SIAC / UNCITRAL)', description: 'Cross-border EPC, energy, supply, JV, and commercial contract disputes' },
            { key: 'investor_state_isds', text: 'Investor-State & BIT Arbitration (ICSID / ECT / UNCITRAL ISDS)', description: 'Expropriation, Fair & Equitable Treatment (FET), MFN & Umbrella Clauses' },
            { key: 'ny_convention_enforcement', text: 'Recognition & Enforcement of Foreign Awards (1958 NY Convention)', description: 'Article V enforcement defenses, due process & international public policy' },
            { key: 'state_treaty_icj', text: 'Public International Law & Treaty Interpretation (VCLT / ICJ / WTO)', description: 'Treaty construction under VCLT Arts. 31–33 & ILC Articles on State Responsibility' }
        ]
    },
    {
        id: 'arbitralSeatAndGoverningLaw',
        question: '2. Identify the Arbitral Seat (Lex Arbitri), Substantive Law & Institutional Rules:',
        inputType: 'options',
        options: [
            { key: 'seat_paris_icc', text: 'Paris or Geneva Seat — ICC Rules / Civil Law or UNIDROIT Principles' },
            { key: 'seat_london_lcia', text: 'London Seat (UK Arbitration Act 1996) — LCIA / English Law' },
            { key: 'seat_singapore_difc', text: 'Singapore or Dubai (SIAC / DIAC / DIFC) — UNCITRAL Model Law' },
            { key: 'seat_icsid_ad_hoc', text: 'Self-Contained ICSID Convention or Ad Hoc UNCITRAL Regime' }
        ]
    },
    {
        id: 'arbitrationTaskGoal',
        question: '3. Select your strategic deliverable:',
        inputType: 'options',
        options: [
            { key: 'draft_rfa_memorial', text: 'Draft Request / Notice of Arbitration or Memorial on the Merits' },
            { key: 'jurisdiction_pathological', text: 'Bifurcated Jurisdictional Objections, Arbitrability & Pathological Clause Audit' },
            { key: 'set_aside_enforcement', text: 'Annulment / Set-Aside at the Seat or Art. V New York Convention Defense' },
            { key: 'quantum_interest', text: 'Valuation / Damages Quantum (DCF, Expropriation Date) & Arbitral Precedents' }
        ]
    },
    {
        id: 'arbitrationDetails',
        question: '4. Paste the arbitration clause, treaty provisions, party posture, and core facts (or attach briefs/contracts):',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste the exact arbitration clause, governing law, client role (Claimant/Respondent), and key chronology...'
    }
];

export const faCorporateMnaWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'mnaTransactionType',
        question: '۱. نوع معامله شرکتی، ادغام یا حاکمیت شرکتی چیست؟',
        inputType: 'options',
        options: [
            { key: 'spa_acquisition', text: 'خرید سهام یا دارایی (Share/Asset Purchase Agreement — M&A)' },
            { key: 'shareholders_jv', text: 'قرارداد سهامداران و مشارکت انتفاعی فرامرزی (SHA & Joint Venture)' },
            { key: 'venture_financing', text: 'تأمین مالی سرمایه‌گذاری خطرپذیر و تبدیل سهام (VC / SAFE / Convertible Note)' },
            { key: 'fiduciary_deadlock', text: 'دعاوی سهامداران، نقض تکلیف امانی مدیران و بن‌بست مدیریتی (Deadlock & Oppression)' }
        ]
    },
    {
        id: 'mnaFocusArea',
        question: '۲. محور اصلی ممیزی حقوقی و اصلاح قرارداد کدام است؟',
        inputType: 'options',
        options: [
            { key: 'red_flag_dd', text: 'ممیزی جامع ریسک‌های هشداردهنده و ماتریس خطر معاملاتی' },
            { key: 'reps_indemnity', text: 'اصلاح تضمین‌ها، تعهدات جبرانی، سقف جبران خسارت و شرط تغییر نامساعد اساسی' },
            { key: 'antitrust_fdi', text: 'کنترل تمرکز، ضوابط ضدتراست و مجوز سرمایه‌گذاری خارجی' },
            { key: 'closing_escrow', text: 'شرایط مقدم بر اختتام معامله، حساب امانی و تعدیل قیمت معامله' }
        ]
    },
    {
        id: 'mnaDetails',
        question: '۳. شرح ساختار معامله، سهم‌الشرکه، قلمرو شرکت هدف و اسناد پیوست را وارد کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'ساختار معامله، موضع خریدار/فروشنده، بندهای مورد نگرانی و پیوست‌ها را بنویسید...'
    }
];

export const enCorporateMnaWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'mnaTransactionType',
        question: '1. Select the corporate transaction, M&A deal structure, or governance dispute:',
        inputType: 'options',
        options: [
            { key: 'spa_acquisition', text: 'Cross-Border Share / Asset Acquisition (SPA / APA / Carve-Out)' },
            { key: 'shareholders_jv', text: 'Shareholders Agreement (SHA), Drag/Tag-Along & Joint Venture Structuring' },
            { key: 'venture_financing', text: 'Venture Capital, Preferred Equity, SAFE & Convertible Debt Financing' },
            { key: 'fiduciary_deadlock', text: 'Director Fiduciary Duties, Minority Oppression & Board Deadlock Litigation' }
        ]
    },
    {
        id: 'mnaFocusArea',
        question: '2. Choose the primary Due Diligence or Negotiation focus:',
        inputType: 'options',
        options: [
            { key: 'red_flag_dd', text: 'Full Red-Flag Legal Due Diligence Report & Risk Remediation Matrix' },
            { key: 'reps_indemnity', text: 'Reps & Warranties, Indemnification Caps/Baskets, MAC & Disclosure Schedule Audit' },
            { key: 'antitrust_fdi', text: 'Merger Control, Competition Filings & Foreign Direct Investment Screening' },
            { key: 'closing_escrow', text: 'Closing Conditions Precedent, Locked-Box vs Completion Accounts & Earn-Out' }
        ]
    },
    {
        id: 'mnaDetails',
        question: '3. Provide deal value, jurisdiction of target entities, client posture (Buyer/Seller/Founder), or attach transaction docs:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe transaction terms, governing law, client posture, and paste contract clauses or attach your Data Room files...'
    }
];

export const faRegulatoryComplianceWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'complianceDomain',
        question: '۱. حوزه انطباق مقرراتی، حریم خصوصی یا حکمرانی فناوری کدام است؟',
        inputType: 'options',
        options: [
            { key: 'gdpr_privacy', text: 'حفاظت از داده‌های شخصی و حریم خصوصی (GDPR / CCPA-CPRA / UK GDPR / قوانین داخلی)' },
            { key: 'ai_act_governance', text: 'حکمرانی هوش مصنوعی و ریسک الگوریتمی (EU AI Act / تعهدات شفافیت و مسئولیت مدنی AI)' },
            { key: 'aml_sanctions_esg', text: 'مبارزه با پولشویی، تحریم‌های فرامرزی، ضدفساد (AML / FCPA / UKBA) و گزارش‌دهی ESG' },
            { key: 'cyber_incident', text: 'مدیریت حقوقی رخداد سایبری، نشت داده و اطلاع‌رسانی ۷۲ ساعته به رگولاتور' }
        ]
    },
    {
        id: 'complianceDeliverable',
        question: '۲. اقدام حقوقی و خروجی مورد نظر شما کدام است؟',
        inputType: 'options',
        options: [
            { key: 'gap_audit_dpia', text: 'ممیزی انطباق (Compliance Gap Matrix) و ارزیابی اثر حفاظت از داده (DPIA / LIA)' },
            { key: 'dpa_scc_draft', text: 'تنظیم و اصلاح قرارداد پردازش داده (DPA) و بندهای انتقال فرامرزی (SCCs / BCRs)' },
            { key: 'enforcement_defense', text: 'تنظیم لایحه دفاعیه در برابر جرائم و اخطاریه‌های نهاد ناظر (DPA / ICO / FTC / FinCEN)' },
            { key: 'internal_policy', text: 'تدوین منشور انطباق سازمانی، سیاست حفظ حریم خصوصی و دستورالعمل پاسخگویی کارکنان' }
        ]
    },
    {
        id: 'complianceDetails',
        question: '۳. مشخصات جریان داده، قلمرو فعالیت، ریسک یا متن سیاست/قرارداد مورد بررسی را وارد کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'نوع داده‌ها، کشورهای مبدأ و مقصد انتقال، نقش کنترل‌کننده/پردازشگر و جزئیات را بنویسید...'
    }
];

export const enRegulatoryComplianceWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'complianceDomain',
        question: '1. Select the global regulatory compliance, privacy, or technology governance regime:',
        inputType: 'options',
        options: [
            { key: 'gdpr_privacy', text: 'Global Data Privacy & Protection (EU/UK GDPR, CCPA/CPRA, LGPD, DIFC/PDPL)' },
            { key: 'ai_act_governance', text: 'AI Governance, High-Risk Classification & Algorithmic Liability (EU AI Act / NIST)' },
            { key: 'aml_sanctions_esg', text: 'Anti-Bribery, AML/KYC, Export Controls & Corporate ESG (FCPA / UKBA / CSRD)' },
            { key: 'cyber_incident', text: 'Data Breach Legal Response, 72-Hour Supervisory Notification & Class-Action Risk' }
        ]
    },
    {
        id: 'complianceDeliverable',
        question: '2. Select your required compliance deliverable:',
        inputType: 'options',
        options: [
            { key: 'gap_audit_dpia', text: 'Regulatory Gap Assessment & Data Protection Impact Assessment (DPIA / FRIA)' },
            { key: 'dpa_scc_draft', text: 'Draft/Redline Data Processing Agreement (DPA), EU SCCs & Transfer Impact Assessment' },
            { key: 'enforcement_defense', text: 'Regulatory Investigation Defense & Administrative Penalty Mitigation Brief' },
            { key: 'internal_policy', text: 'Enterprise Compliance Charter, Whistleblower Protocol & Privacy Notice' }
        ]
    },
    {
        id: 'complianceDetails',
        question: '3. Specify data flows, target jurisdictions, entity role (Controller/Processor/Deployer), or attach policies/DPAs:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe data categories, cross-border transfers, regulatory authority inquiry details, or paste your DPA/policy...'
    }
];





export const faContractDraftingWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'contractMode',
        question: '۱. نوع عملیات تنظیم یا مذاکره قراردادی مورد نظر شما کدام است؟',
        inputType: 'options',
        options: [
            { key: 'draft_full', text: 'تنظیم کامل پیش‌نویس قرارداد تجاری یا فنی استاندارد از روی چارچوب توافقات پایه' },
            { key: 'clause_playbook', text: 'تدوین شروط سه‌سطحی مذاکره (پیشنهاد مطلوب، موضع میانی و خط قرمز انصراف)' },
            { key: 'redline_counter', text: 'اصلاح متقابل و تدوین پیش‌نویس جایگزین برای متن طرف مقابل' },
            { key: 'indemnity_lol', text: 'بازمهندسی شروط جبران خسارت، سقف مسئولیت، قوه قاهره و فسخ' }
        ]
    },
    {
        id: 'contractPartyPosture',
        question: '۲. موضع حقوقی موکل و نوع قرارداد کدام است؟',
        inputType: 'options',
        options: [
            { key: 'buyer_client', text: 'کارفرما / خریدار / سرمایه‌گذار (اولویت تضامین اجرا، سطح خدمات و سقف جبران خسارت بالا)' },
            { key: 'vendor_licensor', text: 'پیمانکار / فروشنده / ارائه‌دهنده فناوری (محدودسازی مسئولیت غیرمستقیم و حفظ مالکیت فکری)' },
            { key: 'balanced_jv', text: 'توافق متوازن مشارکت مدنی یا سرمایه‌گذاری مشترک' },
            { key: 'saas_msa', text: 'قرارداد کلان خدمات، نرم‌افزار ابری، نمایندگی انحصاری یا توزیع' }
        ]
    },
    {
        id: 'contractDetails',
        question: '۳. شرایط کلیدی معامله، مبلغ، قانون حاکم یا فایل قرارداد/پیش‌نویس طرف مقابل را وارد یا پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'مشخصات طرفین، موضوع قرارداد، خواسته‌های مذاکره‌ای یا متن قرارداد را وارد یا فایل را پیوست کنید...'
    }
];

export const enContractDraftingWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'contractMode',
        question: '1. Select your contract drafting or negotiation playbook workflow:',
        inputType: 'options',
        options: [
            { key: 'draft_full', text: 'Draft Complete Commercial Agreement from Term Sheet / Deal Parameters' },
            { key: 'clause_playbook', text: 'Generate 3-Tier Negotiation Playbook (Preferred / Acceptable Fallback / Walk-Away)' },
            { key: 'redline_counter', text: 'Redline Counterparty Draft & Formulate Persuasive Negotiation Rationale' },
            { key: 'indemnity_lol', text: 'Re-engineer Limitation of Liability, Indemnities, Warranties, SLA & Termination' }
        ]
    },
    {
        id: 'contractPartyPosture',
        question: '2. Specify client posture and agreement archetype:',
        inputType: 'options',
        options: [
            { key: 'buyer_client', text: 'Buyer / Customer / Investor (Strict Performance SLAs, Reps & Uncapped IP/Breach Remedies)' },
            { key: 'vendor_licensor', text: 'Vendor / Contractor / Licensor (Liability Caps, Consequential Waiver & IP Retention)' },
            { key: 'balanced_jv', text: 'Balanced Joint Venture, Consortium or Strategic Partnership Agreement' },
            { key: 'saas_msa', text: 'Enterprise Master Services Agreement (MSA), SaaS Subscription, Distribution or EPC' }
        ]
    },
    {
        id: 'contractDetails',
        question: '3. Provide deal terms, governing law, negotiation priorities, or attach draft contracts:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe transaction scope, caps, commercial goals, or paste/attach counterparty contract text...'
    }
];

export const faDiscoveryDepositionWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'discoveryStage',
        question: '۱. محور اصلی کارگاه کشف ادله و آماده‌سازی دادرسی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'chronology_matrix', text: 'ساخت گاه‌شمار جامع وقایع پرونده و ماتریس انطباق ادله و اسناد ابرازی' },
            { key: 'witness_cross_exam', text: 'طراحی سناریو و پرسش‌های زنجیره‌ای جرح شاهد، بازجویی متقابل و آشکارسازی تناقضات' },
            { key: 'interrogatories_rfp', text: 'تنظیم درخواست‌های رسمی ابراز سند، کارشناسی، استعلام ثبتی و بانکی و پرسش‌نامه ادله' },
            { key: 'privilege_audit', text: 'ممیزی جدول اسناد محرمانه، اسناد مخدوش و ترتیب اولویت‌بندی ادله دفاعی' }
        ]
    },
    {
        id: 'discoveryForum',
        question: '۲. مرجع دادرسی و جایگاه موکل یا پژوهشگر در ارائه ادله چیست؟',
        inputType: 'options',
        options: [
            { key: 'civil_commercial_court', text: 'دعاوی حقوقی و بازرگانی (دفاع در برابر ادله مقابل یا اثبات ادعا)' },
            { key: 'arbitration_redfern', text: 'داوری تجاری و بین‌المللی (ماتریس ابراز سند و قواعد IBA)' },
            { key: 'criminal_investigation', text: 'دادرسی کیفری (بازجویی شهود، جرح مطلع و نفی زنجیره دلیل)' },
            { key: 'regulatory_inquiry', text: 'رسیدگی‌های اداری، تعزیراتی یا دیوان عدالت اداری' }
        ]
    },
    {
        id: 'discoveryDetails',
        question: '۳. خلاصه وقایع، اظهارات شهود/طرفین، ایرادات ادله یا فایل‌های اسناد پرونده را وارد/پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن صورتجلسات، مکاتبات، شهادت‌ها یا فایل‌های پرونده (PDF/DOCX/EML/ZIP/XLSX) را پیوست یا وارد نمایید...'
    }
];

export const enDiscoveryDepositionWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'discoveryStage',
        question: '1. Select the E-Discovery, Chronology, or Witness Examination workflow:',
        inputType: 'options',
        options: [
            { key: 'chronology_matrix', text: 'Build Pinpoint-Cited Event Chronology & Cross-Exhibit Fact Matrix' },
            { key: 'witness_cross_exam', text: 'Construct Deposition / Cross-Examination Question Tree & Impeachment Traps' },
            { key: 'interrogatories_rfp', text: 'Draft Requests for Production (RFP), Interrogatories, Admissions & Subpoena Scope' },
            { key: 'privilege_audit', text: 'Audit Attorney-Client Privilege / Work-Product Claims & Admissibility Objections' }
        ]
    },
    {
        id: 'discoveryForum',
        question: '2. Select Proceeding Forum & Discovery Regime:',
        inputType: 'options',
        options: [
            { key: 'civil_commercial_court', text: 'Civil & Commercial Litigation (Rule 26/34 & Evidentiary Motions)' },
            { key: 'arbitration_redfern', text: 'International Arbitration (Redfern Schedule & IBA Rules on Taking of Evidence)' },
            { key: 'criminal_investigation', text: 'Criminal Defense & Evidentiary Suppression Hearing' },
            { key: 'regulatory_inquiry', text: 'Regulatory Investigation or Administrative Subpoena Response' }
        ]
    },
    {
        id: 'discoveryDetails',
        question: '3. Summarize contested facts, witness statements, discovery disputes, or attach record files:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste transcripts, emails, exhibits, or attach your discovery bundle (PDF, DOCX, EML, XLSX, ZIP)...'
    }
];

export const faIpAndTechLawWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'ipDomain',
        question: '۱. حوزه حقوق مالکیت فکری و فناوری مورد نظر کدام است؟',
        inputType: 'options',
        options: [
            { key: 'patent_fto', text: 'ثبت اختراع، نقض ادعاهای فنی و بررسی آزادی عمل و سابقه دانش پیشین' },
            { key: 'trademark_madrid', text: 'علائم تجاری، شباهت گمراه‌کننده، نام دامنه، پروتکل مادرید و ابطال ثبت رقیب' },
            { key: 'copyright_ai_software', text: 'حقوق پدیدآورنده، نرم‌افزار، متن‌باز، حقوق مادی و معنوی و آثار هوش مصنوعی' },
            { key: 'trade_secret_licensing', text: 'افشای اسرار تجاری، قراردادهای انتقال فناوری، امتیاز تجاری و لیسانس انحصاری یا غیرانحصاری' }
        ]
    },
    {
        id: 'ipActionGoal',
        question: '۲. اقدام حقوقی یا هدف عملی مورد نظر شما چیست؟',
        inputType: 'options',
        options: [
            { key: 'clearance_prosecution', text: 'بررسی قابلیت ثبت، استعلام پیشینه و راهبرد ثبت داخلی/بین‌المللی' },
            { key: 'infringement_enforcement', text: 'اخطاریه رسمی نقض حق، مطالبه خسارت و دستور موقت توقف نقض' },
            { key: 'invalidity_defense', text: 'دفاع در برابر ادعای نقض یا طرح دعوای ابطال ثبت رقیب' },
            { key: 'licensing_drafting', text: 'تنظیم و ممیزی قرارداد انتقال فناوری، حق امتیاز و حفاظت از اسرار' }
        ]
    },
    {
        id: 'ipDetails',
        question: '۳. جزئیات اثر، اختراع، علامت، قرارداد لیسانس یا دعوای نقض حقوق را شرح دهید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'شماره ثبت، شرح کالا/خدمت، قلمرو ثبت (ملی/WIPO/USPTO/EUIPO)، قرارداد یا لایحه را وارد کنید...'
    }
];

export const enIpAndTechLawWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'ipDomain',
        question: '1. Select the Intellectual Property & Technology Law domain:',
        inputType: 'options',
        options: [
            { key: 'patent_fto', text: 'Patentability, Validity Challenge, Claim Construction & Freedom-to-Operate (FTO)' },
            { key: 'trademark_madrid', text: 'Trademarks, Likelihood of Confusion, Madrid Protocol & Domain UDRP Disputes' },
            { key: 'copyright_ai_software', text: 'Copyright, DMCA, Open-Source / SaaS Licensing & Generative AI IP Ownership' },
            { key: 'trade_secret_licensing', text: 'Trade Secret Misappropriation, Technology Transfer & IP Licensing Agreements' }
        ]
    },
    {
        id: 'ipActionGoal',
        question: '2. Select Target IP Legal Strategy or Action:',
        inputType: 'options',
        options: [
            { key: 'clearance_prosecution', text: 'Clearance Audit, Prior-Art Screening & Domestic/WIPO Prosecution Strategy' },
            { key: 'infringement_enforcement', text: 'Cease-and-Desist Notice, Preliminary Injunction & Damages Recovery' },
            { key: 'invalidity_defense', text: 'Non-Infringement Defense, Opposition, or Invalidity Cancellation Action' },
            { key: 'licensing_drafting', text: 'Drafting/Auditing Licensing, Assignment, or Tech-Transfer Agreements' }
        ]
    },
    {
        id: 'ipDetails',
        question: '3. Describe registration posture, infringement claims, licensing scope, or attach filings:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Specify jurisdictions (WIPO/USPTO/EUIPO/National), marks/patents, or attach agreements/office actions...'
    }
];

export const faLaborEmploymentWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'laborTopic',
        question: '۱. موضوع اختلاف یا مشاوره حقوق کار و تأمین اجتماعی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'termination_severance', text: 'اخراج غیرموجه، بازگشت به کار، حق سنوات، عیدی، اضافه‌کار و مطالبات مزدی' },
            { key: 'workplace_investigation', text: 'ممیزی انضباطی، تخلفات شغلی، حوادث ناشی از کار و دفاع در هیئت تشخیص و حل اختلاف' },
            { key: 'executive_restrictive', text: 'قراردادهای مدیران کلیدی، شروط عدم رقابت، عدم جذب و حفظ اسرار' },
            { key: 'social_security', text: 'بدهی حق بیمه تأمین اجتماعی، مشاغل سخت و زیان‌آور، بازرسی کارگاهی و اعتراض در دیوان' }
        ]
    },
    {
        id: 'representationSide',
        question: '۲. جایگاه موکل و مرجع رسیدگی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'employee_claimant', text: 'نمایندگی کارگر یا مدیر (مطالبه حقوق، بازگشت به کار و لغو اخراج)' },
            { key: 'employer_defense', text: 'نمایندگی کارفرما/شرکت (دفاعیه هیئت تشخیص/حل اختلاف یا اصلاح قرارداد)' },
            { key: 'admin_appeal_stage', text: 'اعتراض به رأی قطعی هیئت حل اختلاف در دیوان عدالت اداری' }
        ]
    },
    {
        id: 'laborDetails',
        question: '۳. تاریخ شروع و قطع همکاری، نوع قرارداد، رأی هیئت یا جزئیات پرونده را وارد نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'جزئیات قرارداد کار، مستندات واریز حقوق، ابلاغیه یا لایحه دفاعیه را بنویسید یا پیوست کنید...'
    }
];

export const enLaborEmploymentWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'laborTopic',
        question: '1. Select the Labor, Employment & Workplace Compliance track:',
        inputType: 'options',
        options: [
            { key: 'termination_severance', text: 'Wrongful Termination, Severance Packages, Wage/Overtime & Misclassification' },
            { key: 'workplace_investigation', text: 'Internal Workplace Investigations, Harassment/Discrimination & Tribunal Defense' },
            { key: 'executive_restrictive', text: 'Executive Employment Agreements, Non-Compete, Non-Solicit & IP Assignment' },
            { key: 'social_security', text: 'Labor Audits, Social Security / Payroll Assessments & Regulatory Appeals' }
        ]
    },
    {
        id: 'representationSide',
        question: '2. Select Party Posture & Procedural Forum:',
        inputType: 'options',
        options: [
            { key: 'employee_claimant', text: 'Employee / Executive Representation (Claiming Severance or Reinstatement)' },
            { key: 'employer_defense', text: 'Employer / Corporate HR Counsel (Tribunal Defense & Policy Audit)' },
            { key: 'admin_appeal_stage', text: 'Judicial Review / Appeal of Final Labor Board Ruling' }
        ]
    },
    {
        id: 'laborDetails',
        question: '3. Describe employment tenure, disputed claims, governing labor code, or attach contracts:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Specify role, termination grounds, collective agreements, or attach notices and tribunal records...'
    }
];

export const faCriminalDefenseWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'criminalStage',
        question: '۱. محور اصلی تحلیل و استراتژی دفاع کیفری کدام است؟',
        inputType: 'options',
        options: [
            { key: 'elements_audit', text: 'کالبدشکافی ارکان سه‌گانه جرم (قانونی، مادی، معنوی) و نفی سوءنیت خاص/عام' },
            { key: 'suppression_procedure', text: 'ممیزی نقایص تشریفات کشف، بازجویی، تفتیش، زنجیره نگهداری دلیل و بطلان ادله نامشروع' },
            { key: 'white_collar', text: 'دفاع تخصصی در جرائم اقتصادی، مالی، کلاهبرداری، پولشویی، خیانت در امانت و جعل' },
            { key: 'bail_mitigation', text: 'تقاضای فک/تخفیف قرار تأمین، کیفیات مخففه، تعلیق مجازات، آزادی مشروط و اعاده دادرسی کیفری' }
        ]
    },
    {
        id: 'criminalProceduralStage',
        question: '۲. پرونده در کدام مرحله از دادرسی کیفری قرار دارد؟',
        inputType: 'options',
        options: [
            { key: 'prosecutor_investigation', text: 'تحقیقات مقدماتی در دادسرا و دفاع از قرار جلب یا تقاضای منع تعقیب' },
            { key: 'trial_court', text: 'رسیدگی بدوی در دادگاه کیفری یک یا دو (دفاع در برابر کیفرخواست)' },
            { key: 'appeal_supreme_retrial', text: 'تجدیدنظرخواهی، فرجام‌خواهی دیوان عالی یا اعاده دادرسی کیفری (ماده ۴۷۴)' },
            { key: 'execution_sentence', text: 'اجرای احکام کیفری (تعلیق، آزادی مشروط، تخفیف و پابند الکترونیک)' }
        ]
    },
    {
        id: 'criminalDetails',
        question: '۳. عنوان اتهامی، ادله پرونده، قرار بازپرس یا دادنامه را وارد/پیوست کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن کیفرخواست، قرار بازپرس، دادنامه یا شرح پرونده را بنویسید یا فایل را پیوست نمایید...'
    }
];

export const enCriminalDefenseWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'criminalStage',
        question: '1. Select the Criminal Defense & Forensic Litigation strategy track:',
        inputType: 'options',
        options: [
            { key: 'elements_audit', text: 'Statutory Elements Deconstruction (Actus Reus / Mens Rea / Causation Gaps)' },
            { key: 'suppression_procedure', text: 'Evidentiary Suppression, Search/Warrant Defects & Chain-of-Custody Audit' },
            { key: 'white_collar', text: 'White-Collar Defense (Fraud, Embezzlement, Anti-Money Laundering, Bribery & Cyber)' },
            { key: 'bail_mitigation', text: 'Bail Advocacy, Plea Strategy, Mitigating Factors & Appellate / Habeas Remedies' }
        ]
    },
    {
        id: 'criminalProceduralStage',
        question: '2. Select Current Criminal Procedural Stage:',
        inputType: 'options',
        options: [
            { key: 'prosecutor_investigation', text: 'Pre-Indictment Investigation, Grand Jury / Magistrate Defense' },
            { key: 'trial_court', text: 'Trial Court Defense & Motion to Dismiss / Suppress Evidence' },
            { key: 'appeal_supreme_retrial', text: 'Appellate Review, Supreme Court Petition, or Post-Conviction Relief' },
            { key: 'execution_sentence', text: 'Sentencing Mitigation, Parole, Commutation, or Restitution Defense' }
        ]
    },
    {
        id: 'criminalDetails',
        question: '3. Detail charges, contested evidence, or attach indictments/rulings:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste indictment, warrant affidavit, trial transcript, or attach case files...'
    }
];

export const faInsolvencyRestructuringWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'insolvencyTrack',
        question: '۱. حوزه تخصصی ورشکستگی، اعسار یا بازسازی مالی مورد نظر کدام است؟',
        inputType: 'options',
        options: [
            { key: 'corporate_bankruptcy', text: 'اعلام توقف و ورشکستگی شرکت تجاری، تعیین تاریخ توقف و قرارداد ارفاقی' },
            { key: 'creditor_priority', text: 'جدول غرماء، طبقه‌بندی بستانکاران (وثیقه‌دار، کارگران، مالیات، عادی) و استرداد عین' },
            { key: 'clawback_avoidance', text: 'ابطال معاملات دوره مشکوک، معاملات به قصد فرار از دین و صیانت از حقوق بستانکاران' },
            { key: 'esar_restructuring', text: 'دعوای اعسار اشخاص حقیقی، تقسیط محکوم‌به، تعلیق عملیات اجرایی و بازساختار بدهی بانکی' }
        ]
    },
    {
        id: 'partyPosture',
        question: '۲. جایگاه و سمت متقاضی در پرونده تصفیه یا اعسار چیست؟',
        inputType: 'options',
        options: [
            { key: 'debtor_company', text: 'شرکت یا تاجر مدیون (طرح توقف، قرارداد ارفاقی یا جلوگیری از ورشکستگی به تقصیر/تقلب)' },
            { key: 'creditor_claimant', text: 'بستانکار یا دارنده وثیقه (مطالبه سهم غرماء، ابطال معامله به ضرر یا استرداد عین)' },
            { key: 'individual_esar', text: 'شخص حقیقی محکوم‌علیه (دعوای اعسار از محکوم‌به یا هزینه دادرسی و تقسیط)' }
        ]
    },
    {
        id: 'insolvencyDetails',
        question: '۳. وضعیت بدهی‌ها، دارایی‌ها، تاریخ توقف، آرا یا مستندات مالی شرکت/مدیون را وارد کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'شرح مطالبات بستانکاران، وثایق، صورت‌جلسه تصفیه یا لایحه دفاعیه را وارد یا پیوست نمایید...'
    }
];

export const enInsolvencyRestructuringWizardSteps: readonly InteractiveStep[] = [
    {
        id: 'insolvencyTrack',
        question: '1. Select the Bankruptcy, Insolvency & Debt Restructuring focus:',
        inputType: 'options',
        options: [
            { key: 'corporate_bankruptcy', text: 'Corporate Reorganization, Insolvency Filing, Moratorium / Automatic Stay & Workouts' },
            { key: 'creditor_priority', text: 'Creditor Priority Waterfall, Secured Lien Perfection & Insolvency Estate Distribution' },
            { key: 'clawback_avoidance', text: 'Suspect-Period Voidable Preferences & Fraudulent Conveyance Clawback Analysis' },
            { key: 'esar_restructuring', text: 'Individual Insolvency / Hardship Installments (E’sar) & Enforcement Stay Relief' }
        ]
    },
    {
        id: 'partyPosture',
        question: '2. Select Client Role & Insolvency Posture:',
        inputType: 'options',
        options: [
            { key: 'debtor_company', text: 'Corporate Debtor / Management (Stay Protection, Workouts & Director Liability Shield)' },
            { key: 'creditor_claimant', text: 'Secured or Unsecured Creditor (Proof of Claim, Clawback Recovery & Priority Defense)' },
            { key: 'individual_esar', text: 'Individual Debtor Seeking Hardship Installment Relief (E’sar)' }
        ]
    },
    {
        id: 'insolvencyDetails',
        question: '3. Provide debtor liabilities, secured assets, suspect transaction dates, or attach filings:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe capital structure, creditor classes, court orders, or attach financial/insolvency files...'
    }
];

// =========================================================================
// RESEARCH-MODE DEDICATED INTERACTIVE WIZARDS (SCHOLARLY / DOCTORAL TRACK)
// Strictly distinct from Judicial / Litigation steps per Mode Differentiation Policy
// =========================================================================

export const faCitationVerifierResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'citation_style_target',
        question: '۱. شیوه‌نامه استناددهی و استاندارد علمی مورد ارزیابی کدام است؟',
        description: 'استاندارد پاورقی و کتاب‌شناسی نشریه علمی-پژوهشی یا کتاب حقوقی خود را انتخاب کنید.',
        inputType: 'options',
        options: [
            { key: 'golden_pattern_fa', text: 'شیوه‌نامه جامع حقوقی ایران و الگوی ۴ خطی خِرَدیار (مؤلف، اثر، تبیین عینی، اعتبارسنجی)' },
            { key: 'oscola_ox', text: 'استاندارد دانشگاه آکسفورد (OSCOLA) ویژه مقالات و کتب انگلیسی/تطبیقی' },
            { key: 'bluebook_us', text: 'استاندارد حقوقی آمریکا (The Bluebook) برای قوانین، معاهدات و رویه قضایی' },
            { key: 'apa_chicago', text: 'شیوه‌نامه APA 7th یا Chicago برای پژوهش‌های میان‌رشته‌ای حقوق و اقتصاد/فلسفه' }
        ]
    },
    {
        id: 'verification_focus',
        question: '۲. لایه‌های اصلی راستی‌آزمایی منابع علمی و تقنینی کدامند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'hallucination_guard', text: 'کشف ارجاعات ساختگی، شماره صفحات جعلی و انتسابات اشتباه به مؤلفان (Zero Hallucination)' },
            { key: 'statutory_currency', text: 'بررسی نسخ صریح/ضمنی قوانین و اصلاحات تقنینی استنادشده در دست‌نوشته' },
            { key: 'primary_vs_secondary', text: 'سنجش اتقان علمی منابع (تفکیک منابع دست اول دکتری از وبلاگ‌ها و مآخذ درجه‌دو)' },
            { key: 'bibliographic_normalization', text: 'یکدست‌سازی و بازنویسی کامل کتاب‌شناسی و پاورقی‌های کتاب یا مقاله' }
        ]
    },
    {
        id: 'citations_input',
        question: '۳. فهرست پاورقی‌ها، کتاب‌شناسی یا متن دارای استناد مقاله/رساله را وارد یا پیوست نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن پژوهش یا فهرست منابع علمی، کتب، مقالات، مواد قانونی و معاهدات را اینجا وارد کنید...'
    }
];

export const enCitationVerifierResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'citation_style_target',
        question: '1. Select the Academic Legal Citation Standard for Manuscript Verification:',
        description: 'Choose the target law journal or doctoral thesis bibliographic style.',
        inputType: 'options',
        options: [
            { key: 'oscola_ox', text: 'OSCOLA (Oxford Standard for Citation of Legal Authorities)' },
            { key: 'bluebook_us', text: 'The Bluebook (Law Review Academic Style — Uniform Citations)' },
            { key: 'apa_chicago', text: 'Chicago / APA 7th (Interdisciplinary Law & Economics / Jurisprudence)' },
            { key: 'golden_pattern', text: 'KheradYar 4-Line Doctoral Analytical Footnote Pattern' }
        ]
    },
    {
        id: 'verification_focus',
        question: '2. Select Scholarly Verification & Integrity Checks:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'hallucination_guard', text: 'Phantom Reference & AI Hallucination Detection (Books, DOIs, Case Citations)' },
            { key: 'statutory_currency', text: 'Normative Currency Audit (Repealed, Amended, or Superseded Statutes in Drafts)' },
            { key: 'primary_vs_secondary', text: 'Authority Tiering (Distinguishing Canonical Treatises & Treaties from Secondary Summaries)' },
            { key: 'bibliographic_normalization', text: 'Automated Footnote & Bibliography Standardization' }
        ]
    },
    {
        id: 'citations_input',
        question: '3. Paste Manuscript Excerpts, Footnotes, or Bibliography (or attach manuscript):',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste your article footnotes, thesis bibliography, or statutory references for verification...'
    }
];

export const faComparativeResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'research_objective',
        question: '۱. هدف علمی پژوهش تطبیقی در تراز کتاب، مقاله یا رساله دکتری چیست؟',
        inputType: 'options',
        options: [
            { key: 'conceptual_genealogy', text: 'تبارشناسی مفهومی و فلسفی یک نهاد حقوقی میان نظام‌های حقوقی' },
            { key: 'doctrinal_gap_reform', text: 'کشف خلأهای تقنینی نظام اصلی و پیشنهاد اصلاح قانون (De Lege Ferenda)' },
            { key: 'fiqh_modern_comparative', text: 'مطالعه تطبیقی فقه امامیه و حقوق ایران با نظام‌های رومی-ژرمنی و کامن‌لا' },
            { key: 'thesis_chapter_matrix', text: 'تدوین فصل تطبیقی رساله دکتری یا مقاله ISI/علمی-پژوهشی همراه با ماتریس تطابق' }
        ]
    },
    {
        id: 'comparative_pairings',
        question: '۲. نظام‌های حقوقی یا مکاتب مورد مقایسه (با تفکیک اکید از قلمرو اصلی) کدامند؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'france_civil', text: 'حقوق فرانسه (Code Civil و دکترین فرانسوی)' },
            { key: 'germany_bgb', text: 'حقوق آلمان (BGB و نظام پندکتی)' },
            { key: 'common_law_uk_us', text: 'کامن‌لا (انگلستان و ایالات متحده آمریکا — رویه قضایی و Equity)' },
            { key: 'international_unidroit', text: 'اسناد همسان بین‌المللی (CISG، اصول UNIDROIT و حقوق اتحادیه اروپا)' }
        ]
    },
    {
        id: 'comparative_topic',
        question: '۳. موضوع دقیق پژوهش تطبیقی، کلیدواژه‌ها یا فصل رساله را بیان کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'مثال: مقایسه تطبیقی نظریه تغییر بنیادین اوضاع و احوال (Hardship / Imprévision) در حقوق ایران، فرانسه و اصول UNIDROIT...'
    }
];

export const enComparativeResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'research_objective',
        question: '1. Select the Scholarly Comparative Law Research Methodology:',
        inputType: 'options',
        options: [
            { key: 'functional_micro', text: 'Functional Micro-Comparison of Specific Doctrines & Statutory Remedies' },
            { key: 'conceptual_genealogy', text: 'Historical & Jurisprudential Genealogy Across Legal Traditions' },
            { key: 'de_lege_ferenda', text: 'Law Reform & Normative Gap Synthesis (De Lege Ferenda Proposal)' },
            { key: 'thesis_matrix', text: 'Doctoral Dissertation Chapter / Law Review Convergence-Divergence Matrix' }
        ]
    },
    {
        id: 'comparative_pairings',
        question: '2. Select Comparative Legal Systems to Contrast Against Governing Law:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'france_civil', text: 'French Civil Law Tradition (Code Civil & Cour de Cassation)' },
            { key: 'germany_bgb', text: 'Germanic Pandectist Tradition (BGB & BGH Jurisprudence)' },
            { key: 'common_law_uk_us', text: 'Anglo-American Common Law (English Equity, UKSC & US Restatements)' },
            { key: 'international_unidroit', text: 'Transnational Harmonization (CISG, UNIDROIT & EU Directives)' }
        ]
    },
    {
        id: 'comparative_topic',
        question: '3. Specify the Comparative Legal Doctrine, Thesis Chapter, or Research Question:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'e.g., Functional comparison of good faith in pre-contractual negotiations across Civil Law, Common Law, and UNIDROIT...'
    }
];

export const faDialecticalResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'critique_target',
        question: '۱. موضوع یا اثر علمی مورد نقد دیالکتیکی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'classical_treatise', text: 'نقد دیالکتیکی نظریات دکترین کلاسیک و معاصر (مانند دوره حقوق مدنی کاتوزیان، امامی یا فقهی)' },
            { key: 'thesis_hypothesis', text: 'آزمون استحکام فرضیه رساله دکتری یا طرح پژوهشی در برابر اشکالات ممتحنان' },
            { key: 'draft_article', text: 'چالش‌کشی علمی و فلسفی پیش‌نویس مقاله پژوهشی پیش از ارسال به مجله' },
            { key: 'school_clash', text: 'تقابل دو مکتب حقوقی رقیب (مثلاً تحلیل اقتصادی حقوق در برابر نظریه عدالت معاوضی)' }
        ]
    },
    {
        id: 'antithesis_lens',
        question: '۲. زاویه دید انتقادی (آنتی‌تز) بر مبنای کدام مکاتب فلسفه حقوق و روش‌شناسی اعمال شود؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'analytical_positivism', text: 'پوزیتیویسم تحلیلی و منطق هنجاری (تعارض درونی با ساختار قانون)' },
            { key: 'law_and_economics', text: 'تحلیل اقتصادی حقوق (کارایی تخصیصی، هزینه مبادله و انگیزه‌ها)' },
            { key: 'usuli_fiqh', text: 'فقه اصولی و قواعد فقهی مقارن (لاضرر، تسلیط، غرور و تعارض ادله)' },
            { key: 'empirical_judicial', text: 'جامعه‌شناسی حقوق و نقد رئالیستی در آینه آرای واقعی محاکم' }
        ]
    },
    {
        id: 'theory_text',
        question: '۳. نظریه، فرضیه یا متن پژوهشی خود را برای نقد دیالکتیکی (تز / آنتی‌تز / سنتز) وارد نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن نظریه علمی، چکیده مقاله، بخش رساله یا قول دکترینال مورد نقد را وارد یا فایل آن را پیوست کنید...'
    }
];

export const enDialecticalResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'critique_target',
        question: '1. What scholarly work or hypothesis is under Dialectical Critique?',
        inputType: 'options',
        options: [
            { key: 'classical_treatise', text: 'Canonical Treatise or Established Doctrinal Orthodoxy' },
            { key: 'thesis_hypothesis', text: 'Doctoral Dissertation Hypothesis & Viva Defense Stress-Test' },
            { key: 'draft_article', text: 'Pre-Submission Law Review Article Manuscript' },
            { key: 'school_clash', text: 'Theoretical Clash Between Competing Schools of Jurisprudence' }
        ]
    },
    {
        id: 'antithesis_lens',
        question: '2. Select Jurisprudential & Methodological Lenses for Antithesis:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'analytical_positivism', text: 'Analytical Positivism & Normative Coherence Critique' },
            { key: 'law_and_economics', text: 'Law & Economics (Efficiency, Transaction Costs & Behavioral Incentives)' },
            { key: 'natural_law_justice', text: 'Natural Law, Corrective Justice & Constitutional Morality' },
            { key: 'legal_realism', text: 'Legal Realism, Critical Legal Studies & Empirical Courtroom Impact' }
        ]
    },
    {
        id: 'theory_text',
        question: '3. Paste the Research Hypothesis, Manuscript Excerpt, or Doctrinal Passage:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Enter the scholarly argument, dissertation hypothesis, or classical treatise claim to critique...'
    }
];

export const faLegislativeIntentResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'hermeneutic_lens',
        question: '۱. رویکرد پژوهش در تاریخچه تقنین و کشف اراده مقنن کدام است؟',
        inputType: 'options',
        options: [
            { key: 'parliamentary_genesis', text: 'بازسازی مشروح مذاکرات مجلس، پیش‌نویس لوایح و گزارش کمیسیون‌های تخصصی' },
            { key: 'evolutionary_genealogy', text: 'تبارشناسی تحولات ماده قانونی در ادوار تاریخی و قوانین منسوخ پیشین' },
            { key: 'teleological_constitutional', text: 'تفسیر غایی، سیستماتیک و سنجش نسبت متن با اصول قانون اساسی و شرع' },
            { key: 'comparative_transplantation', text: 'واکاوی ریشه اقتباس تطبیقی قانون (مثلاً ترجمه یا اقتباس از کد ناپلئون یا کنوانسیون‌ها)' }
        ]
    },
    {
        id: 'research_depth',
        question: '۲. سطح مستندسازی تاریخی و تحلیل دکترینال پژوهش چه باشد؟',
        inputType: 'options',
        options: [
            { key: 'doctoral_treatise', text: 'رساله و مقاله تخصصی تاریخ حقوق و تفسیر تقنینی (با سیر تاریخی کامل)' },
            { key: 'reform_critique', text: 'نقد سیاستی و ارزیابی شکست یا موفقیت قانون در تحقق هدف مقنن (Policy Critique)' }
        ]
    },
    {
        id: 'statute_query',
        question: '۳. ماده قانونی، عنوان لایحه یا پرسش تفسیری و تاریخی قانون را مشخص نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'مثال: ریشه تاریخی، مشروح مذاکرات و تحول مفهوم «اهلیت» یا «نظم عمومی» در قانون مدنی یا قانون تجارت...'
    }
];

export const enLegislativeIntentResearchSteps: readonly InteractiveStep[] = [
    {
        id: 'hermeneutic_lens',
        question: '1. Select the Historical & Hermeneutic Research Lens:',
        inputType: 'options',
        options: [
            { key: 'parliamentary_genesis', text: 'Travaux Préparatoires, Parliamentary Debates & Committee Explanatory Reports' },
            { key: 'evolutionary_genealogy', text: 'Diachronic Statutory Evolution Across Repealed & Amended Enactments' },
            { key: 'teleological_constitutional', text: 'Teleological & Purposive Constitutional Hermeneutics' },
            { key: 'comparative_transplantation', text: 'Legal Transplantation Origin & Comparative Model Tracing' }
        ]
    },
    {
        id: 'research_depth',
        question: '2. Select Academic Framing:',
        inputType: 'options',
        options: [
            { key: 'doctoral_treatise', text: 'Doctoral Legal History & Statutory Hermeneutics Essay' },
            { key: 'reform_critique', text: 'Legislative Policy Assessment & Statutory Reform Critique' }
        ]
    },
    {
        id: 'statute_query',
        question: '3. Specify the Statute, Enactment Era, or Archival Research Question:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'e.g., Legislative genealogy and originalist vs purposive construction of Article ...'
    }
];

export const faAutonomousResearchAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'research_deliverable',
        question: '۱. محصول علمی نهایی عامل خودمختار پژوهشی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'doctoral_monograph', text: 'گزارش پژوهشی جامع در تراز فصل رساله دکتری یا کتاب علمی' },
            { key: 'literature_matrix', text: 'مرور نظام‌مند ادبیات پژوهش (Systematic Literature Review) و شناسایی شکاف علمی' },
            { key: 'isc_isi_paper', text: 'ساختار و مبانی مقاله علمی-پژوهشی یا بین‌المللی (ISI / Scopus)' }
        ]
    },
    {
        id: 'doctrinal_rigor',
        question: '۲. سطح عمق دکترینال و فلسفه حقوق در کاوش عامل:',
        inputType: 'options',
        options: [
            { key: 'theoretical_synthesis', text: 'تحلیل چندمکتبی، تبیین مبانی فقهی-فلسفی و نقد آرای اساتید برجسته' },
            { key: 'normative_taxonomy', text: 'دسته‌بندی سلسله‌مراتبی نصوص، آرای وحدت رویه و معاهدات بین‌المللی' }
        ]
    },
    {
        id: 'evidence_sources',
        question: '۳. گستره منابع علمی، کتابخانه شخصی و پایگاه‌های دانشگاهی:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'personal_library', text: 'کتب و مقالات بارگذاری‌شده در کتابخانه شخصی (اولویت اول)' },
            { key: 'live_web_search', text: 'کاوش زنده در مجلات علمی معتبر، دایرةالمعارف‌های حقوقی و رپوزیتوری‌های دانشگاهی' },
            { key: 'supreme_precedents', text: 'واکاوی رویه دیوان عالی کشور به‌عنوان آینه عملی دکترین' }
        ]
    },
    {
        id: 'mission_objective',
        question: '۴. پرسش محوری پژوهش، فرضیه رساله یا سرفصل تحقیق را شرح دهید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'موضوع پژوهش، پرسش‌های اصلی و فرعی، و فرضیات کتاب یا مقاله خود را بنویسید...'
    }
];

export const enAutonomousResearchAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'research_deliverable',
        question: '1. Select the Target Scholarly Research Output:',
        inputType: 'options',
        options: [
            { key: 'doctoral_monograph', text: 'Doctoral Dissertation Chapter or Legal Monograph Treatise' },
            { key: 'literature_matrix', text: 'Systematic Literature Review (SLR) & Doctrinal Research Gap Audit' },
            { key: 'isc_isi_paper', text: 'Peer-Reviewed Law Journal Article Architecture' }
        ]
    },
    {
        id: 'doctrinal_rigor',
        question: '2. Select Jurisprudential & Theoretical Depth:',
        inputType: 'options',
        options: [
            { key: 'theoretical_synthesis', text: 'Multi-School Philosophical & Canonical Treatise Critique' },
            { key: 'normative_taxonomy', text: 'Hierarchical Statutory, Treaty & Appellate Doctrine Mapping' }
        ]
    },
    {
        id: 'evidence_sources',
        question: '3. Select Bibliographic & Grounding Sources:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'personal_library', text: 'User Personal Library (Uploaded Treatises, PDFs & Notes — Priority 1)' },
            { key: 'live_web_search', text: 'Live Sovereign & Academic Law Repository Grounding' },
            { key: 'supreme_precedents', text: 'Apex Court Precedents as Doctrinal Validation' }
        ]
    },
    {
        id: 'mission_objective',
        question: '4. State Your Core Research Question, Thesis Hypothesis, or Chapter Scope:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Describe your scholarly inquiry, research questions, and theoretical hypotheses...'
    }
];

export const faAutonomousCrossBorderAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'comparative_focus',
        question: '۱. محور اصلی پژوهش تطبیقی در سطح کتاب یا مقاله علمی کدام است؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'cisg_unidroit', text: 'اسناد همسان تجاری بین‌المللی (CISG / اصول UNIDROIT) در برابر حقوق ملی' },
            { key: 'civil_vs_common', text: 'تقابل ساختاری حقوق رومی-ژرمنی (فرانسه و آلمان) با کامن‌لا (انگلستان و آمریکا)' },
            { key: 'islamic_comparative', text: 'فقه امامیه و نظام حقوقی ایران در سنجش تطبیقی با مکاتب غربی' },
            { key: 'eu_transnational', text: 'حقوق فراملی اتحادیه اروپا، دیوان لاهه و کنوانسیون‌های چندجانبه' }
        ]
    },
    {
        id: 'academic_method',
        question: '۲. روش‌شناسی پژوهش تطبیقی چه ساختاری داشته باشد؟',
        inputType: 'options',
        options: [
            { key: 'functional_method', text: 'روش کارکردی (Functional Comparative Method) با جدول همگرایی و واگرایی' },
            { key: 'doctrinal_reform', text: 'پیشنهاد بازطراحی تقنینی و همگراسازی حقوق داخلی (Harmonization Thesis)' }
        ]
    },
    {
        id: 'dispute_narrative',
        question: '۳. موضوع، نهاد حقوقی یا فرضیه تطبیقی مورد پژوهش را تشریح کنید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'مثال: تحلیل تطبیقی مسئولیت پیش‌قراردادی (Culpa in Contrahendo) در حقوق فرانسه، آلمان، کامن‌لا و ایران...'
    }
];

export const enAutonomousCrossBorderAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'comparative_focus',
        question: '1. Select the Comparative Legal Traditions & Transnational Regimes:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'cisg_unidroit', text: 'Transnational Harmonization (CISG & UNIDROIT Principles) vs Domestic Code' },
            { key: 'civil_vs_common', text: 'Continental Civil Law (France / Germany) vs Anglo-American Common Law' },
            { key: 'islamic_comparative', text: 'Islamic Jurisprudence & Civil Codes vs Western Doctrinal Frameworks' },
            { key: 'eu_transnational', text: 'Supranational EU Regulations, ECHR & ICJ Customary Law' }
        ]
    },
    {
        id: 'academic_method',
        question: '2. Select Comparative Law Methodology:',
        inputType: 'options',
        options: [
            { key: 'functional_method', text: 'Functional Method with Doctrinal Convergence/Divergence Matrix' },
            { key: 'doctrinal_reform', text: 'De Lege Ferenda Statutory Reform & Legal Harmonization Essay' }
        ]
    },
    {
        id: 'dispute_narrative',
        question: '3. Specify the Comparative Doctrine, Hypothesis, or Manuscript Scope:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'e.g., Comparative academic study of pre-contractual liability (culpa in contrahendo) across French, German, English, and Iranian law...'
    }
];

export const faAutonomousReasoningAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'jurisprudential_lens',
        question: '۱. محور نقد علمی و دکترینال رأی قضایی در تراز پژوهش دکتری کدام است؟',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'ratio_anatomy', text: 'کالبدشکافی منطقی مبنای استنتاج دادگاه (Ratio Decidendi) و نسبت با نظریه حقوقی' },
            { key: 'doctrine_vs_precedent', text: 'واکاوی شکاف میان دکترین دانشگاهی اساتید حقوق و رویه عملی محاکم عالی' },
            { key: 'hermeneutic_method', text: 'سنجش روش تفسیر قاضی (تفسیر مضیق، موسع، غایی یا اجتهادی) در آرای وحدت رویه' },
            { key: 'academic_case_note', text: 'نگارش «تعلیقه علمی بر رأی قضایی» (Academic Case Note / Note de jurisprudence)' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '۲. مرجع عالی صادرکننده رأی مورد نقد علمی کدام است؟',
        inputType: 'options',
        options: [
            { key: 'Iran', text: 'هیئت عمومی دیوان عالی کشور یا دیوان عدالت اداری ایران' },
            { key: 'International', text: 'دیوان بین‌المللی دادگستری (ICJ)، دیوان اروپایی حقوق بشر یا دیوان‌های داوری' },
            { key: 'Foreign', text: 'دیوان عالی آمریکا (SCOTUS)، بریتانیا (UKSC) یا دیوان نقض فرانسه (Cour de Cassation)' }
        ]
    },
    {
        id: 'ruling_text',
        question: '۳. متن رأی وحدت رویه، دادنامه یا شماره/موضوع رأی را برای نگارش تعلیقه علمی وارد نمایید:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'متن رأی یا شماره رأی وحدت رویه و سؤالات پژوهشی خود پیرامون مبانی استدلالی آن را وارد یا پیوست کنید...'
    }
];

export const enAutonomousReasoningAcademicSteps: readonly InteractiveStep[] = [
    {
        id: 'jurisprudential_lens',
        question: '1. Select the Academic Jurisprudence & Case-Note Dissection Angle:',
        inputType: 'options',
        allowMultiple: true,
        options: [
            { key: 'ratio_anatomy', text: 'Logical & Philosophical Deconstruction of Ratio Decidendi vs Obiter Dicta' },
            { key: 'doctrine_vs_precedent', text: 'Doctrinal-Judicial Divergence Audit (Scholars vs Apex Courts)' },
            { key: 'hermeneutic_method', text: 'Judicial Hermeneutics (Originalism, Purposivism, Literalism & Equity)' },
            { key: 'academic_case_note', text: 'Publishable Law Review Case Note (Note de jurisprudence)' }
        ]
    },
    {
        id: 'jurisdiction',
        question: '2. Issuing Apex Court or Tribunal:',
        inputType: 'options',
        options: [
            { key: 'USA_UK', text: 'US Supreme Court (SCOTUS) / UK Supreme Court' },
            { key: 'Civil_Law', text: 'Cour de Cassation / German BGH / Constitutional Courts' },
            { key: 'International', text: 'International Court of Justice (ICJ) / ECHR / ICSID Tribunals' },
            { key: 'Iran', text: 'Iran Supreme Court General Board (Uniform Rulings) / Administrative Court' }
        ]
    },
    {
        id: 'ruling_text',
        question: '3. Paste the Ruling Excerpt, Uniform Precedent, or Case-Note Inquiry:',
        inputType: 'textarea',
        allowMultiple: true,
        placeholder: 'Paste the judgment text or cite the apex court decision to critically analyze for scholarly publication...'
    }
];
