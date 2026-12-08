export interface PracticalExample {
    fa: string;
    en: string;
}

export const PRACTICAL_EXAMPLES: Record<string, PracticalExample> = {
    // --- MAIN TOOLS ---
    liveConsultation: {
        fa: "شبیه‌سازی گفتمان زنده دادرسی و کالبدشکافی ادله مکتوب، صوتی و تصویری در یک میز کار یکپارچه جهت کشف تعارضات و تدوین لایحه دفاعیه فوری.",
        en: "Integrated written/audio/video evidence forensics combined with live courtroom voice simulation to expose contradictions and generate instant defense briefs."
    },
    mainLegalResearch: {
        fa: "واکاوی مبانی فقهی و حقوقی قابلیت مطالبه خسارت کاهش ارزش پول ملی مازاد بر نرخ تورم اعلامی بانک مرکزی.",
        en: "Analyzing the jurisprudential and legal bases of claiming damages for the depreciation of national currency value in excess of the official inflation rate."
    },
    judicialResearch: {
        fa: "ردیابی آرای صادر شده از شعب دیوان عالی کشور در خصوص مسئولیت مدنی ناشی از خطای پزشکی بدون اخذ برائت‌نامه.",
        en: "Tracking Supreme Court judgments regarding civil liability arising from medical malpractice in the absence of an explicit waiver."
    },
    translator: {
        fa: "ترجمه بسیار دقیق بند قرارداد یا لایحه داوری بین‌المللی همراه با توضیح اصطلاحات کلیدی با ارجاع به منابع معتبر و تحلیل حقوقی عمیق متن.",
        en: "Precision three-stage legal translation: verbatim legal rendering, key terminology breakdown with authoritative references, and full doctrinal analysis."
    },
    citationVerifier: {
        fa: "ممیزی ۵ بعدی لایحه داوری تجاری بین‌المللی: اعتبارسنجی استناد به کنوانسیون وین (CISG)، بررسی نسخ ضمنی مقررات ارزی بانک مرکزی، کشف آرای نقض‌شده (Overruled) دیوان عالی، و استانداردسازی ارجاعات طبق The Bluebook.",
        en: "5-Dimensional audit of an international commercial brief: verifying CISG treaty citations, detecting implicit repeals of central bank foreign exchange regulations, Shepardizing overruled Supreme Court precedents, and standardizing citations according to The Bluebook."
    },
    legalCalculator: {
        fa: "محاسبه خسارت تأخیر تأدیه طلب تجاری ۵ میلیارد ریالی از سال ۱۳۹۸ تا ۱۴۰۵ بر اساس شاخص تورم سالانه و ماهیانه بانک مرکزی.",
        en: "Calculating the delayed payment interest on a 5 billion IRR commercial debt from 2019 to 2026 based on the Central Bank's annual and monthly inflation index."
    },
    peerReview: {
        fa: "ارزیابی ساختاری و نقد منطقی مقاله علمی-پژوهشی در موضوع چالش‌های مسئولیت مدنی هوش مصنوعی در نظام حقوقی ایران.",
        en: "Structural evaluation and critical peer review of a scholarly paper concerning the civil liability challenges of AI in the Iranian legal framework."
    },
    deepExamDesigner: {
        fa: "طراحی یک آزمون جامع شبیه‌سازی‌شده چندلایه و فرضی مقاوم در برابر هوش مصنوعی در خصوص مسئولیت مدنی ناشی از کدهای غامض قراردادهای هوشمند.",
        en: "Designing a simulated, multi-layered, AI-resistant comprehensive exam scenario concerning civil liability arising from smart contract buggy codes."
    },
    researchMySources: {
        fa: "جستجوی متقاطع در ۱۰ پرونده قبلی بارگذاری شده برای یافتن نحوه دفاع در قبال دعوای ابطال سند مالکیت رسمی.",
        en: "Cross-searching through 10 previously uploaded case files to identify winning defense patterns against property title annulment claims."
    },
    caseFileArchive: {
        fa: "کالبدشکافی جامع لایحه تقدیمی خواهان در دعوای خلع ید برای کشف تعارضات تاریخ تصرف با مندرجات معاینه محلی.",
        en: "Comprehensive deconstruction of the plaintiff's brief in an eviction lawsuit to expose discrepancies in possession dates relative to local inspection reports."
    },
    researchToPublication: {
        fa: "تبدیل پروپوزال دانشگاهی در زمینه ابعاد حقوقی ارزهای دیجیتال به یک مقاله علمی-پژوهشی استاندارد و آماده سابمیت به نشریات معتبر.",
        en: "Transforming a university proposal on the legal dimensions of cryptocurrencies into a standard, peer-ready scientific manuscript."
    },
    comparativeAnalysis: {
        fa: "تحلیل تطبیقی نهاد 'وجه التزام قرارداد' در حقوق ایران، فقه امامیه و حقوق فرانسه از منظر قابلیت تعدیل قضایی.",
        en: "Comparative analysis of 'liquidated damages' in Iranian law, Shiite jurisprudence, and French law regarding the possibility of judicial adjustment."
    },
    dialecticalReasoning: {
        fa: "بازسازی فرضی سناریوی دفاعی وکیل شاکی در دعوای خیانت در امانت و تدوین لوایح رد آن به روش سقراطی.",
        en: "Reconstructing the opposing counsel's hypothetical arguments in a breach of trust lawsuit and drafting dialectical refutations."
    },
    legislativeIntentAnalysis: {
        fa: "واکاوی مشروح مذاکرات مجلس شورای اسلامی در زمان تصویب ماده ۲ قانون پیش‌فروش ساختمان برای احراز قصد واقعی قانون‌گذار.",
        en: "Investigating the parliamentary debates during the enactment of Article 2 of the Building Pre-sale Law to determine the true legislative intent."
    },
    analysisAndStrategy: {
        fa: "استخراج الگوهای پنهان ریسک تعهدی در یک پیش‌نویس قرارداد مشارکت در ساخت ۴۰ واحدی.",
        en: "Extracting hidden risk patterns and lopsided commitment structures in a 40-unit joint-venture construction draft."
    },
    energyDisputes: {
        fa: "واکاوی شروط فورس ماژور و انتقال ریسک در قراردادهای بیع متقابل بیع گاز طبیعی فیمابین شرکت ملی نفت و خریدار بین‌المللی.",
        en: "Reviewing force majeure and risk-transfer clauses in buyback natural gas contracts between the National Oil Company and international buyers."
    },
    internationalTrade: {
        fa: "حل تعارضات مربوط به مسئولیت متصدی حمل دریایی طبق مقررات کنوانسیون لاهه-ویزبی در یک فقره دعوای تجارت خارجی.",
        en: "Resolving marine carrier liability conflicts under the Hague-Visby Rules in an international trade dispute."
    },
    customsDisputes: {
        fa: "اعتراض به مابه التفاوت ارزش‌گذاری گمرکی (سیستمی TSC) برای کالاهای ترخیص شده بخش فناوری بر اساس معیارهای قانونی گمرک.",
        en: "Appealing a customs valuation discrepancy (TSC system) for imported tech goods based on statutory customs valuation rules."
    },
    bankingDisputes: {
        fa: "طرح دعوای ابطال سود مرکب و وجه التزام مازاد بر مصوبات شورای پول و اعتبار در تسهیلات مشارکت مدنی یک واحد تولیدی.",
        en: "Litigating the annulment of compound interest and excess delayed penalties on a manufacturing plant's banking facility."
    },
    taxDisputes: {
        fa: "تدوین لایحه دفاعیه جهت اعتراض به برگ تشخیص مالیات بر تراکنش‌های بانکی مشکوک شخص حقیقی با استناد به بخشنامه‌های جدید دیوان عدالت اداری.",
        en: "Drafting a defense brief appealing a tax assessment on suspicious bank transactions using the latest Administrative Court rulings."
    },
    municipalDisputes: {
        fa: "اعتراض به رای تخریب کمیسیون ماده ۱۰۰ شهرداری به دلیل تغییر کاربری مسکونی به تجاری و تبدیل آن به جریمه نقدی بر اساس اصول شهرسازی.",
        en: "Appealing a demolition order from Municipal Commission Article 100 for unauthorized commercial zoning conversion, advocating for a fine instead."
    },
    registrationAffairs: {
        fa: "دفاع در پرونده صدور سند مالکیت معارض و پیگیری مراحل رسیدگی در هیئت نظارت ثبتی و شورای عالی ثبت.",
        en: "Defending against a conflicting property title registration and navigating the dispute through the land registry's supervisory board."
    },
    adminCourtDisputes: {
        fa: "ابطال مصوبه خلاف قانون هیئت وزیران یا بخشنامه دولتی در هیئت عمومی دیوان عدالت اداری به دلیل خروج از حدود اختیارات تقنینی.",
        en: "Petitioning the General Assembly of the Court of Administrative Justice to annul an ultra vires government circular or cabinet decree."
    },
    governmentalSanctions: {
        fa: "تدوین دفاعیه حرفه‌ای برای شرکت توزیع‌کننده تجهیزات پزشکی متهم به عرضه خارج از شبکه دارو و اثبات انطباق با مقررات تنظیم‌گری و صنفی.",
        en: "Drafting a professional defense for a medical supply distributor accused of irregular distribution channels, proving compliance with state regulations."
    },
    judicialDocuments: {
        fa: "مهندسی نگارش یک دادخواست الزام به ایفای تعهدات قراردادی، خسارت تأخیر و وجه التزام روزانه با ساختار صوری و ماهوی استاندارد.",
        en: "Engineering a high-precision civil petition for specific performance of contractual obligations and delayed performance damages."
    },
    officialLetterDrafting: {
        fa: "اصلاح و تکمیل نامه رسمی خطاب به اداره کل امور مالیاتی یا وزارت صمت برای رفع تعلیق مجوز با استعلام زنده آخرین بخشنامه‌ها و آیین‌نامه‌های جاری و نثر دیپلماتیک و وزین اداری.",
        en: "Drafting and elevating a formal executive letter to a regulatory ministry requesting license reinstatement, verified live against the newest circulars and executive bylaws under international ISO protocol."
    },
    multimediaAnalysis: {
        fa: "تحلیل اسناد مکتوب، پیاده‌سازی فایل‌های صوتی/تصویری دادرسی و شبیه‌سازی صوتی زنده دادگاه در تالارهای تخصصی دیوان آوای خِرَدیار.",
        en: "Analyzing written filings, transcribing audio/video evidence, and rehearsing oral advocacy inside the unified Live Voice Courtroom workbench."
    },
    automationAgents: {
        fa: "فعال‌سازی عامل هوشمند برای بررسی متقاطع و مستقل ۱۰۰ برگ قرارداد سرمایه‌گذاری خطرپذیر و تهیه گزارش ۱۲ صفحه‌ای از مخاطرات راهبردی آن.",
        en: "Deploying an autonomous agent to cross-examine a 100-page venture capital agreement and compile a 12-page strategic risk report."
    },

    // --- SUB TOOLS ---
    archive_summarize: {
        fa: "خلاصه‌سازی یک لایحه ۳۰ صفحه‌ای پرونده کلاهبرداری شبکه‌ای برای استخراج سریع نقش هر یک از متهمان.",
        en: "Summarizing a 30-page complex network fraud case to rapidly extract each co-defendant's specific role."
    },
    archive_analyze: {
        fa: "ردیابی تناقضات ظریف میان شهادت شهود در برگه بازجویی کلانتری با اظهارات ثبت‌شده نزد بازپرس پرونده.",
        en: "Tracking subtle discrepancies between police interrogation logs and subsequent statements registered by the investigative magistrate."
    },
    archive_strategicAnalysis: {
        fa: "طراحی سناریوهای دفاعی بر مبنای اصل لزوم قراردادها در مقابل ادعای غبن فاحش طرف مقابل.",
        en: "Designing strategic defense pathways leveraging contract stability principles to counter claims of gross lesion (Ghabn-e-Fahesh)."
    },
    textAnalyzer: {
        fa: "کشف مفاهیم پنهان تفسیری و اراده باطنی طرفین از خلال کاربرد واژه 'انتقال مالکیت' در قالب صلح‌نامه معوض.",
        en: "Uncovering latent intent and hermeneutic meanings from the usage of 'property transfer' phrasing within a mutual settlement agreement."
    },
    documentAndContractAnalyzer: {
        fa: "ارزیابی ریسک‌های حقوقی شرط داوری یک‌طرفه و سلب حق تجدیدنظرخواهی در قرارداد مشارکت تجاری.",
        en: "Assessing the legal risks of a unilateral arbitration clause and waiver of appeal rights in a commercial partnership draft."
    },
    documentDiscrepancyDetector: {
        fa: "کشف ناهمخوانی‌های تاریخ سررسید چک مستند دعوا با مندرجات ظهرنویسی و اقرارهای مکتوب خواهان.",
        en: "Identifying critical contradictions between the cheque's maturity date and the endorsement logs or written confessions of the plaintiff."
    },
    judicialPrecedentFinder: {
        fa: "ردیابی آرای وحدت رویه صادر شده در دیوان عالی کشور پیرامون نحوه تملک اراضی توسط شهرداری‌ها بدون پرداخت بهای عادله.",
        en: "Finding Supreme Court precedent rulings regarding municipal land acquisitions without fair market valuation payouts."
    },
    argumentMapper: {
        fa: "نقشه‌برداری زنجیره استدلالی خواهان در دعوای فسخ به علت تخلف از شرط فعل، جهت رد ادعای فوریت اعمال فسخ.",
        en: "Mapping out the logical argument chain of the plaintiff in a contract rescission claim to systematically disprove the timely exercise of rescission rights."
    },
    causationAnalyzer: {
        fa: "واکاوی علیت در پرونده تصادف زنجیره‌ای و تعیین سهم تقصیر اسباب متعدد (مباشر و مسبب) طبق قانون مجازات اسلامی.",
        en: "Analyzing causation in multi-vehicle collisions and attributing liability shares among multiple causes (direct vs. indirect causes) under the penal code."
    },
    automation_legalResearch: {
        fa: "مأموریت به عامل برای پژوهش عمیق حقوقی پیرامون ابعاد حقوقی و فقهی اجاره به شرط تملیک در بانکداری اسلامی.",
        en: "Tasking the autonomous agent to conduct comprehensive research on the legal aspects of lease-to-own agreements in Islamic banking."
    },
    automation_caseSummarizer: {
        fa: "واکاوی پرونده کلان اخلال در نظام اقتصادی جهت شناسایی روابط مالی متهمین و استخراج ماتریس تعارضات ادله.",
        en: "Auditing a voluminous economic system disruption file to trace co-defendants' financial linkages and extract evidence conflict matrices."
    },
    automation_courtRulingPrediction: {
        fa: "شبیه‌سازی درصد موفقیت در دعوای مطالبه وجه التزام قراردادی با بررسی آماری آرای مشابه شعب دادگاه تجاری تهران.",
        en: "Modeling the probability of prevailing in a liquidated damages claim by analyzing historical trends across Tehran commercial courts."
    },
    research_findTopic: {
        fa: "ردیابی موضوعات نوظهور و دارای خلاء پژوهشی در حوزه حقوق بین‌الملل سایبری و حاکمیت داده‌ها.",
        en: "Identifying emerging topics and critical research gaps in international cyber law and data sovereignty."
    },
    research_writeProposal: {
        fa: "تدوین بیان مسئله، پرسش‌های اصلی و فرضیه‌های یک پایان‌نامه دکتری حقوق در موضوع مسئولیت مدنی خودروهای خودران.",
        en: "Structuring the problem statement, primary research questions, and hypotheses for a PhD thesis on self-driving car civil liability."
    },
    research_structureProposal: {
        fa: "طراحی چارت و چارچوب فصول پیشنهادی پایان‌نامه حقوق مالکیت فکری برای انطباق با استانداردهای دانشگاه‌های تراز اول.",
        en: "Drafting the conceptual structure and chapter outlines of an IP law thesis to meet high-tier academic standards."
    },
    research_elevateToScientificWork: {
        fa: "بازنویسی ادبی و ساختاری یک گزارش حقوقی توصیفی ساده به یک نوشتار علمی-تحلیلی با غنای تئوریک بالا.",
        en: "Rewriting a basic descriptive legal report into a highly analytic, theoretically rich scholarly draft."
    },
    research_scientificWriting: {
        fa: "نگارش بخش پیشینه تحقیق و بررسی جامع نظرات دکترین در زمینه چالش‌های ابطال رای داوری تجاری بین‌المللی.",
        en: "Writing the literature review and synthesis of doctrinal views concerning international commercial arbitration annulments."
    },
    research_peerReview: {
        fa: "داوری مقاله نگارش شده در زمینه مالکیت دارایی‌های دیجیتال در ارث و استخراج ایرادات اساسی متدلوژیک آن.",
        en: "Simulating double-blind peer review for a draft on digital inheritance to pinpoint methodological errors and structural gaps."
    },
    research_plagiarismCheck: {
        fa: "بررسی مقاله از حیث سرقت علمی ادبی یا مفهومی و ارائه پیشنهادهای بازنویسی برای به حداقل رساندن درصد مشابهت.",
        en: "Auditing a manuscript for literary or conceptual plagiarism and generating dynamic rephrasing suggestions to reduce similarity index."
    },
    research_publicationAssistant: {
        fa: "فرمت‌بندی و پایش ارجاعات مقاله منطبق با شیوه‌نامه نگارش تفصیلی نشریات معتبر ISI و علمی-پژوهشی داخلی.",
        en: "Reformatting references and citations to conform exactly to the detailed guidelines of high-impact international or local legal journals."
    },
    enterpriseWorkbench: {
        fa: "تجمیع ۵۰ قرارداد پیمانکاری و لایحه در خزانه اسناد پرونده، اجرای جدول مرور همزمان با ستون نقل‌قول مستقیم مبدأ و اعمال کتابچه معیارهای اصلاحی روی فایل ورد.",
        en: "Consolidating 50 construction contracts in a Matter Vault, running an auto-synced Review Table with verbatim pinpoint quotes, and executing Playbook DOCX Track Changes."
    },
    opinionDrafting: {
        fa: "تنظیم پیش‌نویس دادنامه حقوقی در دعوای الزام به تنظیم سند رسمی و خسارت تأخیر روزانه با گردش‌کار کامل، تحلیل ادله مکتوب و صوتی و منطوق مستند به مواد قانونی.",
        en: "Drafting a formal judicial decree ordering property deed registration and liquidated delay damages with complete procedural history, evidentiary matrix, and statutory dispositive ratio."
    },
    researchArchive: {
        fa: "استخراج فیش‌های پژوهشی استاندارد بین‌المللی از منابع دکتری، کدگذاری موضوعی سلسله‌مراتبی و تلفیق فیش‌ها در قالب فصل ادبیات تحقیق.",
        en: "Extracting OSCOLA/Bluebook study cards from doctoral sources, organizing them into an axial thematic taxonomy, and synthesizing them into a literature review chapter."
    },
    researchArchive_extract: {
        fa: "فیش‌برداری نظام‌مند از دوره حقوق مدنی دکتر کاتوزیان و آرای وحدت رویه پیرامون شرط عدم مسئولیت در قراردادهای حمل‌ونقل با ارجاعات کتاب‌شناختی دقیق.",
        en: "Extracting verifiable study slips from leading civil law treatises and Supreme Court precedents on liability exclusion clauses in carriage contracts."
    },
    researchArchive_classify: {
        fa: "کدگذاری محوری و درختواره موضوعی ۸۰ فیش علمی در حوزه حاکمیت داده و حقوق مالکیت فکری برای فصل‌بندی دقیق رساله دکتری.",
        en: "Constructing a hierarchical thematic taxonomy and axial coding tree across 80 scholarly index cards for a doctoral IP and data governance dissertation."
    },
    researchArchive_synthesis: {
        fa: "سنتز و تلفیق دیالکتیکی فیش‌های کدگذاری‌شده پیرامون نظریه تقصیر و خطر در مسئولیت مدنی و تولید پیش‌نویس منسجم پیشینه پژوهش.",
        en: "Dialectically synthesizing categorized study cards comparing fault-based vs. strict liability regimes into a publication-ready literature review."
    },
    deepExam_design: {
        fa: "طراحی سؤال آزمون جامع دکتری حقوق تجارت با گره‌های فقهی-قانونی، دام دکترینال و کلیدواژه‌های قفل‌گشا در ۵ لایه شناختی.",
        en: "Designing a 5-tier doctoral commercial law exam question featuring doctrinal traps and cross-domain Lock & Key concepts resistant to generic AI copying."
    },
    deepExam_grade: {
        fa: "تصحیح اوراق تشریحی دانشجویان بر اساس بازسازی استدلال منبع، کشف کلیشه‌های خام هوش مصنوعی و ارائه جدول بارم جزئی ۴ بخشی.",
        en: "Grading open-book student scripts by evaluating source argument reconstruction, flagging unguided AI clichés, and scoring against a granular 4-part rubric."
    },
    automation_crossBorderAgent: {
        fa: "مقایسه تطبیقی شروط تغییر شرایط اقتصادی (Hardship) در قراردادهای انرژی میان حقوق ایران، اصول قراردادهای تجاری بین‌المللی (UNIDROIT) و حقوق فرانسه.",
        en: "Autonomous cross-border comparative study of contract hardship doctrines across Iranian law, UNIDROIT Principles, and French Civil Code revisions."
    },
    automation_judicialReasoningAnalyzer: {
        fa: "کالبدشکافی دادنامه تجدیدنظر در پرونده اختلاف سهامداران، تفکیک مبنای استنتاج (Ratio Decidendi) از حواشی رأی و استخراج جهات نقض فرجامی در دیوان عالی.",
        en: "Dissecting an appellate shareholder-dispute judgment into ratio decidendi vs. obiter dicta and pinpointing reversible legal errors for Supreme Court cassation."
    },
    automation_briefDrafter: {
        fa: "تولید خودکار لایحه تجدیدنظرخواهی مستدل در دعوای ابطال رأی داوری با رعایت دقیق مواعد و ایرادات شکلی ماده ۴۸۹ قانون آیین دادرسی مدنی.",
        en: "Autonomously drafting a statutory appeal brief seeking annulment of an arbitral award grounded strictly in mandatory procedural defects and statutory deadlines."
    },
    arbitrationAndTreaty: {
        fa: "تنظیم درخواست داوری ICC با مقر ژنو در اختلاف قرارداد ساخت نیروگاه و دفاع در برابر ایراد نظم عمومی ماده ۵ کنوانسیون ۱۹۵۸ نیویورک.",
        en: "Drafting a Geneva-seated ICC Request for Arbitration in an EPC power-plant dispute alongside an Art. V New York Convention enforcement strategy."
    },
    corporateMnaDueDiligence: {
        fa: "ارزیابی ریسک‌های هشداردهنده در معامله خرید سهام فرامرزی، بازنویسی سقف جبران خسارت و بررسی تکلیف امانی هیئت مدیره.",
        en: "Executing a Red-Flag cross-border SPA legal due diligence audit, redlining indemnity caps/MAC clauses, and reviewing board fiduciary obligations."
    },
    regulatoryCompliancePrivacy: {
        fa: "تدوین ماتریس انطباق با مقررات حفاظت از داده‌های اروپا و قانون هوش مصنوعی اروپا، اصلاح قرارداد پردازش داده و مدیریت رخداد نشت داده در ۷۲ ساعت.",
        en: "Building an EU GDPR & EU AI Act high-risk compliance gap matrix, redlining Standard Contractual Clauses (DPA/SCC), and managing 72-hour breach reporting."
    },
    contractDraftingAndNegotiation: {
        fa: "تنظیم پیش‌نویس کامل قرارداد نرم‌افزار ابری و لیسانس سازمانی به همراه کتابچه شروط سه‌سطحی مذاکره (مطلوب، موضع میانی و خط قرمز) در بندهای جبران خسارت و مالکیت فکری.",
        en: "Drafting a complete enterprise SaaS MSA from a term sheet alongside a 3-tier negotiation playbook (Preferred / Fallback / Walk-Away) for indemnities, liability caps, and IP."
    },
    discoveryAndDeposition: {
        fa: "ساخت گاه‌شمار مستند وقایع از میان ۸۰ سند و ایمیل پرونده اختلاف پیمانکاری، استخراج تناقضات اظهارات مدیر پروژه و طراحی پرسش‌های زنجیره‌ای جرح شاهد در جلسه دادرسی.",
        en: "Building a pinpoint-cited exhibit chronology across 80 emails and site logs, exposing witness timeline contradictions, and crafting a leading deposition cross-examination tree."
    },
    ipAndTechLaw: {
        fa: "ارزیابی آزادی عمل (FTO) و اعتبار ادعاهای اختراع در حوزه پردازش هوشمند، تنظیم اعتراض به شباهت علامت تجاری طبق پروتکل مادرید و بررسی شروط لیسانس نرم‌افزار متن‌باز.",
        en: "Conducting a patent Freedom-to-Operate (FTO) and prior-art invalidity assessment, drafting a Madrid Protocol trademark opposition, and auditing open-source/AI IP ownership clauses."
    },
    laborAndEmployment: {
        fa: "تنظیم لایحه دفاعیه در هیئت حل اختلاف کار پیرامون ادعای اخراج غیرموجه مدیر فنی، محاسبه سنوات و اضافه‌کار، و ارزیابی اعتبار شرط عدم رقابت پس از قطع همکاری.",
        en: "Drafting a wrongful termination defense and statutory severance audit before the labor tribunal, alongside evaluating enforceability of post-termination non-compete covenants."
    },
    criminalDefenseAndForensics: {
        fa: "کالبدشکافی ارکان جرم و ایرادات شکلی قرار جلب به دادرسی در پرونده اتهام کلاهبرداری و خیانت در امانت تجاری همراه با ابطال ادله تفتیش فاقد مجوز معتبر و تقاضای فک قرار بازداشت.",
        en: "Deconstructing mens rea statutory gaps in a white-collar fraud indictment, moving to suppress defective search/chain-of-custody evidence, and arguing bail & sentencing mitigation."
    },
    insolvencyAndRestructuring: {
        fa: "تنظیم لایحه تعیین تاریخ توقف و ابطال معامله دوره مشکوک شرکت بدهکار، طراحی جدول اولویت بستانکاران (وثیقه‌دار و کارگران) و تدوین قرارداد ارفاقی بازسازی بدهی.",
        en: "Structuring a corporate reorganization workout, auditing suspect-period fraudulent conveyance clawbacks, mapping the secured/unsecured creditor priority waterfall, and filing a stay."
    }
};

export function getPracticalExample(key: string, lang: 'fa' | 'en'): string {
    const exampleObj = PRACTICAL_EXAMPLES[key];
    if (exampleObj) {
        return exampleObj[lang];
    }
    return '';
}
