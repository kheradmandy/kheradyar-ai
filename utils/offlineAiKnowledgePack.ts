import { ResponseMode } from '../types';

export const OFFLINE_AI_PACK_VERSION = '2026.12.1';

export interface OfflineKnowledgeEntry {
    id: string;
    mode: ResponseMode | 'both';
    jurisdiction: 'Iran' | 'International' | 'All';
    topicFa: string;
    topicEn: string;
    keywords: string[];
    statutoryAnchors: string[];
    doctrinalPrinciplesFa: string;
    doctrinalPrinciplesEn: string;
    analyticalChecklistFa: string[];
    analyticalChecklistEn: string[];
    criticalDistinctionFa: string;
    criticalDistinctionEn: string;
    inferencePerspectiveFa: string;
    inferencePerspectiveEn: string;
}

export const OFFLINE_AI_KNOWLEDGE_PACK: OfflineKnowledgeEntry[] = [
    {
        id: 'off_kp_contract_liability',
        mode: 'judicial',
        jurisdiction: 'Iran',
        topicFa: 'مسئولیت قراردادی، وجه التزام و تعدیل خسارات',
        topicEn: 'Contractual Liability, Liquidated Damages & Judicial Mitigation',
        keywords: ['قرارداد', 'خسارت', 'وجه التزام', 'تاخیر', 'فسخ', 'تعدیل', 'ماده ۲۳۰', 'ماده ۲۲۱', 'contract', 'penalty', 'damages', 'breach'],
        statutoryAnchors: [
            'ماده ۲۱۹ قانون مدنی (اصل لزوم قراردادها)',
            'ماده ۲۲۱ و ۲۲۲ قانون مدنی (شرایط مطالبه خسارت عدم انجام تعهد)',
            'ماده ۲۳۰ قانون مدنی (حاکمیت مبلغ مقطوع وجه التزام)',
            'ماده ۵۱۵ و ۵۲۲ قانون آیین دادرسی مدنی (مطالبه خسارت دادرسی و خسارت تأخیر تأدیه)',
        ],
        doctrinalPrinciplesFa:
            'در نظام حقوقی ایران، جمع بین اجرای عین تعهد و مطالبه وجه التزام بدل از انجام تعهد ممنوع است، مگر آنکه وجه التزام صراحتاً برای تأخیر در انجام تعهد پیش‌بینی شده باشد. افزون بر این، بر مبنای ماده ۲۳۰ قانون مدنی، دادگاه مجاز به تعدیل مبلغ مقطوع وجه التزام نیست؛ مگر در مواردی که شرط خلاف نظم عمومی، متضمن ربا یا مشمول قواعد خاص تعدیل (همچون مقررات نظام پولی یا احکام اضطراری) احراز شود.',
        doctrinalPrinciplesEn:
            'Under Iranian Civil Code Art. 230, stipulated liquidated damages are generally binding without judicial reduction unless structured specifically as a delay penalty or invalidated for public order/usury violations; cumulative recovery of both primary performance and substitution damages is barred.',
        analyticalChecklistFa: [
            'تفکیک دقیق «وجه التزام بدل از انجام اصل تعهد» از «وجه التزام تأخیر در انجام تعهد» در متن قرارداد',
            'احراز انقضای اجل قراردادی و مطالبه رسمی متعهدله پیش از طرح دعوا (ماده ۲۲۶ قانون مدنی)',
            'بررسی وجود قوه قاهره (مواد ۲۲۷ و ۲۲۹ قانون مدنی) جهت انتفای رابطه سببیت',
            'سنجش شمول ماده ۵۲۲ آیین دادرسی مدنی در تعهدات پولی و تفکیک از دین غیرپولی',
        ],
        analyticalChecklistEn: [
            'Distinguish substitution liquidated damages from delay-specific penalties',
            'Verify formal default demand (Art. 226) and expiration of cure windows',
            'Examine force majeure / extraneous cause defenses (Arts. 227 & 229)',
            'Verify statutory currency-indexation eligibility under CCP Art. 522',
        ],
        criticalDistinctionFa:
            'تفاوت بنیادین میان «مسئولیت قراردادی» (مبتنی بر نقض تعهد مسبوق به اراده و عدم نیاز به اثبات تقصیر در تعهدات به نتیجه) و «ضمان قهری» (مبتنی بر تسبیب و اتلاف خارج از قرارداد).',
        criticalDistinctionEn:
            'Core boundary between strict breach-based contractual liability (obligation of result) and extra-contractual tortious causation.',
        inferencePerspectiveFa:
            'در رویه‌های نوین شعب تجدیدنظر، هرگاه خسارت تأخیر تأدیه (ماده ۵۲۲) هم‌زمان با وجه التزام روزانه مطالبه شود، محاکم غالباً برای پرهیز از جمع دو ضمانت اجرای مضاعف بر سر یک تأخیر واحد، به حکم به میزان بیشتر یا تعدیل وجه التزام به نرخ شاخص تورم گرایش یافته‌اند.',
        inferencePerspectiveEn:
            'Appellate benches increasingly scrutinize simultaneous claims for daily contractual delay penalties and statutory Art. 522 inflation indexation to avoid duplicative recovery for a single breach.',
    },
    {
        id: 'off_kp_tort_causation',
        mode: 'both',
        jurisdiction: 'Iran',
        topicFa: 'مسئولیت مدنی، اتلاف، تسبیب و اجتماع اسباب',
        topicEn: 'Tort Liability, Causation & Concurrent Causes',
        keywords: ['مسئولیت مدنی', 'ضمان قهری', 'اتلاف', 'تسبیب', 'خسارت', 'زیان', 'تقصیر', 'ماده ۱', 'tort', 'liability', 'causation', 'negligence'],
        statutoryAnchors: [
            'مواد ۳۲۸ تا ۳۳۵ قانون مدنی (اتلاف و تسبیب)',
            'ماده ۱ قانون مسئولیت مدنی مصوب ۱۳۳۹',
            'ماده ۳۳۵ قانون مدنی و مواد ۵۲۶ و ۵۳۳ قانون مجازات اسلامی (اجتماع مباشر و سبب و تساوی اسباب)',
        ],
        doctrinalPrinciplesFa:
            'تحقق ضمان قهری مستلزم اثبات سه رکن است: ورود ضرر مشروع و مسلم، فعل زیان‌بار (یا تقصیر در تسبیب) و رابطه سببیت عرفی. در تعارض میان مباشر و سبب، اصل بر تقدم ضمان مباشر است مگر آنکه سبب در ارتکاب فعل یا ایجاد خطر «اقوی از مباشر» تشخیص داده شود.',
        doctrinalPrinciplesEn:
            'Non-contractual liability requires proof of recoverable certainty of loss, wrongful/negligent act, and adequate causation. Between direct actor (mobasher) and indirect cause (sabab), direct actor takes primary liability unless the indirect cause legally predominates.',
        analyticalChecklistFa: [
            'ارزیابی مشروعیت، مستقیم بودن و مسلم بودن ضرر (نفی خسارت احتمالی)',
            'تعیین نوع تقصیر (تعدی یا تفریط) یا قلمرو مسئولیت محض/خطر (نظیر حوادث رانندگی و کارگاهی)',
            'تعیین درصد استناد عرفی در فرض تعدد اسباب طولی یا عرضی',
        ],
        analyticalChecklistEn: [
            'Confirm damage certainty and directness',
            'Determine fault-based vs. strict/risk-allocation regime',
            'Allocate causation shares among concurrent tortfeasors',
        ],
        criticalDistinctionFa:
            'مرزبندی میان «ماده ۳۲۸ قانون مدنی (اتلاف غیرمبتنی بر تقصیر)» و «ماده ۱ قانون مسئولیت مدنی (مبتنی بر احراز تقصیر عمدی یا بی‌احتیاطی)».',
        criticalDistinctionEn:
            'Structural distinction between Civil Code Art. 328 strict destruction and Civil Liability Act Art. 1 fault-grounded causation.',
        inferencePerspectiveFa:
            'تحول تدریجی دکترین و رویه دیوان عالی کشور به‌سوی تفسیر موسع از «سبب اقوی» در فعالیت‌های صنعتی و سایبری سبب شده کارفرمایان و دارندگان سامانه‌های پرخطر حتی با وجود واسطه انسانی مستقیم، در پرتو نظریه ایجاد خطر مسئول شناخته شوند.',
        inferencePerspectiveEn:
            'Modern jurisprudence increasingly applies an expanded predominant-cause standard against enterprise operators and hazardous platform owners despite intermediate human actors.',
    },
    {
        id: 'off_kp_civil_procedure',
        mode: 'judicial',
        jurisdiction: 'Iran',
        topicFa: 'ایرادات شکلی دادرسی، صلاحیت و ادله اثبات دعوا',
        topicEn: 'Procedural Threshold Objections, Jurisdiction & Evidence Audit',
        keywords: ['آیین دادرسی', 'دادخواست', 'لایحه', 'ایراد', 'صلاحیت', 'سمت', 'مرور زمان', 'امر مختوم', 'اقرار', 'شهادت', 'evidence', 'pleading', 'jurisdiction'],
        statutoryAnchors: [
            'ماده ۸۴ تا ۹۰ قانون آیین دادرسی مدنی (ایرادات شکلی تا پایان اولین جلسه)',
            'مواد ۱۲۵۷ تا ۱۳۳۵ قانون مدنی (ادله اثبات دعوا: اقرار، اسناد، شهادت، امارات، قسم)',
            'ماده ۱۹۹ قانون آیین دادرسی مدنی (اختیار تحقیق محکمه‌پسند قاضی)',
        ],
        doctrinalPrinciplesFa:
            'طرح ایرادات شکلی از جمله عدم اهلیت، عدم توجه دعوا، اعتبار امر مختوم یا فقدان سمت باید پیش از ورود در ماهیت و حداکثر تا پایان اولین جلسه دادرسی مطرح گردد (به استثنای موارد مربوط به نظم عمومی که در هر مرحله قابل استماع است). در ارزیابی ادله، سند رسمی تنها با ادعای جعل (نه تردید و انکار) قابل تعرض است.',
        doctrinalPrinciplesEn:
            'Threshold procedural objections under CCP Arts. 84–90 must generally be raised by the end of the first hearing, except public-policy bars such as absolute lack of subject-matter jurisdiction or res judicata. Official notarized instruments may only be challenged via forgery proceedings.',
        analyticalChecklistFa: [
            'کنترل صلاحیت ذاتی و محلی دادگاه و وجود شرط داوری لازم‌الاجرا',
            'بررسی زنجیره سمت و احراز ذی‌نفعی خواهان (ماده ۲ قانون آیین دادرسی مدنی)',
            'تفکیک تعارض سند عادی با اظهارنامه، اقرار مرکب و امارات قضایی',
            'پایش مواعد واخواهی، تجدیدنظرخواهی و فرجام‌خواهی (مواد ۳۰۶، ۳۳۶ و ۳۹۷ آ.د.م)',
        ],
        analyticalChecklistEn: [
            'Verify subject-matter & territorial jurisdiction plus binding arbitration clauses',
            'Audit standing and legal interest under CCP Art. 2',
            'Separate private-instrument denials from official-deed forgery challenges',
            'Track appeal, opposition, and cassation statutory limitation windows',
        ],
        criticalDistinctionFa:
            'تمایز اساسی میان «قرار رد دعوا» (ناظر به نقص شکلی قابل تجدید طرح) و «حکم بطلان دعوا / بی‌حقی» (ناظر به ورود ماهوی و ایجاد اعتبار امر مختوم).',
        criticalDistinctionEn:
            'Procedural dismissal without prejudice vs. substantive judgment creating res judicata.',
        inferencePerspectiveFa:
            'در دعاوی پیچیده تجاری، بسیاری از شکست‌های دادرسی نه در ضعف حق ماهوی، بلکه در خلط دعوای «بطلان» با «فسخ» یا طرح هم‌زمان خواسته‌های متنافی ریشه دارد که پیش از ورود ماهوی منتهی به قرار عدم استماع می‌گردد.',
        inferencePerspectiveEn:
            'Many commercial claims fail on procedural inadmissibility rather than merits due to pleading mutually exclusive remedies such as simultaneous rescission and nullity.',
    },
    {
        id: 'off_kp_academic_methodology',
        mode: 'academic',
        jurisdiction: 'All',
        topicFa: 'روش‌شناسی پژوهش حقوقی، ساختار پایان‌نامه دکتری و مقاله ISC/Scopus',
        topicEn: 'Legal Research Methodology, Doctoral Thesis & Law Review Design',
        keywords: ['پژوهش', 'موضوع', 'پروپوزال', 'پایان نامه', 'رساله', 'مقاله', 'روش تحقیق', 'فرضیات', 'پیشینه', 'دکترین', 'thesis', 'proposal', 'research', 'methodology'],
        statutoryAnchors: [
            'اصول روش‌شناسی تحلیلی-توصیفی، تفسیری و تطبیقی در پژوهش حقوقی',
            'اصل تفکیک مسأله پژوهش (Research Gap) از شرح قوانین موضوعه',
            'استاندارد استناددهی مستند بدون تخلف از اصالت منابع (Zero Hallucination)',
        ],
        doctrinalPrinciplesFa:
            'مسأله پژوهشی در تراز دکتری و مجلات علمی ممتاز، صرفاً توصیف یک نهاد یا جمع‌آوری مواد قانونی نیست؛ بلکه ناظر به کشف یک خلأ تقنینی، تعارض میان آرای قضایی، یا ناکارآمدی مکتب فکری حاکم در پاسخ به نیازهای نوین است. فرضیه تحقیق باید متضمن گزاره‌ای آزمون‌پذیر و دارای قابلیت دفاع استدلالی در برابر نظریات رقیب باشد.',
        doctrinalPrinciplesEn:
            'Doctoral-level legal scholarship demands an explicit doctrinal tension, statutory contradiction, or comparative transplant puzzle rather than mere statutory description; every hypothesis must engage rival theories dialectically.',
        analyticalChecklistFa: [
            'تضمین هم‌راستایی عنوان، سوال اصلی، فرضیات، اهداف و سازمان‌دهی فصول',
            'تفکیک دقیق قلمرو نظام حقوقی اصلی از نظام‌های حقوقی تطبیقی',
            'ارائه نقد دکترینال با ارجاع به مکاتب و آرای متعارض بدون نقل قول یا شماره صفحه جعلی',
            'تنظیم چکیده ساختاری (مسأله، روش، یافته‌ها و پیشنهاد اصلاح قانون)',
        ],
        analyticalChecklistEn: [
            'Verify strict alignment across title, core question, hypotheses, and chapter outlines',
            'Isolate primary domestic jurisdiction from comparative benchmarks',
            'Synthesize rival academic schools without unverified page/chapter fabrications',
            'Craft structured abstract covering gap, methodology, findings, and de lege ferenda reform',
        ],
        criticalDistinctionFa:
            'مرز روشن میان «تفسیر لفظی و شرح متون قانونی» (پژوهش توصیفی سطح پایین) و «نقد اجتهادی و نظام‌مندسازی قواعد حقوقی» (پژوهش بنیادین/کاربردی دکتری).',
        criticalDistinctionEn:
            'Exegetical statute summary vs. normative, systemic doctoral doctrinal critique.',
        inferencePerspectiveFa:
            'نقطه عطف تبدیل یک یادداشت حقوقی به رساله یا مقاله قابل انتشار در نشریات علمی برتر، وجود بخش مستقل «پیشنهاد تقنینی و اصلاح رویه» متکی بر داده‌های تطبیقی و سازگاری سیستمی با اصول قانون اساسی و قواعد عمومی است.',
        inferencePerspectiveEn:
            'The hallmark elevating a survey into a publishable doctoral article is an actionable systemic reform proposal anchored in constitutional compatibility and comparative coherence.',
    },
    {
        id: 'off_kp_comparative_transplants',
        mode: 'academic',
        jurisdiction: 'International',
        topicFa: 'روش‌شناسی حقوق تطبیقی، پیوند حقوقی و تعارض نظام‌های رومی-ژرمنی و کامن‌لا',
        topicEn: 'Comparative Law Methodology, Legal Transplants & Civil vs. Common Law',
        keywords: ['تطبیقی', 'فرانسه', 'آمریکا', 'انگلیس', 'کامن لا', 'رومی ژرمنی', 'بین الملل', 'comparative', 'civil law', 'common law', 'transplant'],
        statutoryAnchors: [
            'روش کارکردگرایانه (Functional Method) در حقوق تطبیقی',
            'قواعد تفکیک نظام حقوق نوشته (Civil Law) از نظام رویه قضایی (Common Law)',
            'اصول قراردادهای تجاری بین‌المللی UNIDROIT و کنوانسیون بیع بین‌المللی CISG',
        ],
        doctrinalPrinciplesFa:
            'در پژوهش تطبیقی معتبر، نباید نهادهای حقوقی را صرفاً بر اساس شباهت واژگانی مقایسه کرد؛ بلکه باید کارکرد واقعی اجتماعی و اقتصادی آن نهاد را در هر نظام حقوقی بررسی نمود. اقتباس یا پیوند حقوقی (Legal Transplant) بدون سنجش بستر دادرسی، ضمانت اجرا و نظام ادله اثبات کشور پذیرنده منجر به ناکارآمدی یا تعارض سیستمی می‌شود.',
        doctrinalPrinciplesEn:
            'Rigorous comparative scholarship applies the functional method: comparing how different legal traditions solve equivalent socio-economic disputes rather than matching superficial terminology, while assessing institutional fit prior to legal transplantation.',
        analyticalChecklistFa: [
            'حفظ تفکیک کامل میان نظام حقوقی مبنا و نظام‌های حقوقی تطبیقی بدون خلط مفهومی',
            'تحلیل نهاد متناظر از چهار زاویه: مبنای فکری/فلسفی، ارکان تشکیل، ضمانت اجرا و رویه محاکم',
            'ارزیابی قابلیت بومی‌سازی و موانع ساختاری در نظام حقوقی مقصد',
        ],
        analyticalChecklistEn: [
            'Enforce strict conceptual separation between primary and comparative jurisdictions',
            'Compare philosophical rationale, structural elements, remedies, and court practice',
            'Assess institutional compatibility and transplant friction in the host system',
        ],
        criticalDistinctionFa:
            'تفکیک میان «مطالعه تطبیقی موازی» (توصیف جداگانه دو کشور) و «تحلیل تطبیقی تلفیقی و انتقادی» (سنجش وجوه اشتراک و افتراق و علت‌یابی تفاوت‌ها).',
        criticalDistinctionEn:
            'Parallel country-by-country summaries vs. analytical convergence/divergence comparative synthesis.',
        inferencePerspectiveFa:
            'بسیاری از شباهت‌های ظاهری میان نظام فقهی-موضوعه ایران و حقوق رومی-ژرمنی فرانسه در سطح مواد مدون، در مرحله «بار اثبات» و «اختیارات تعدیلی قاضی» تفاوت‌های عمیقی دارند که تنها با تحلیل آرای قضایی تطبیقی آشکار می‌گردد.',
        inferencePerspectiveEn:
            'Apparent statutory convergence between Civil Code traditions often conceals wide operational divergence in burden of proof and judicial discretion.',
    },
    {
        id: 'off_kp_international_arbitration',
        mode: 'both',
        jurisdiction: 'International',
        topicFa: 'داوری تجاری بین‌المللی، استقلال شرط داوری و ابطال/شناسایی آرای داوری',
        topicEn: 'International Commercial Arbitration, Separability & Recognition/Annulment',
        keywords: ['داوری', 'رای داوری', 'ابطال', 'نیویورک', 'آنسیترال', 'قانون داوری تجاری', 'arbitration', 'award', 'uncitral', 'icc', 'annulment'],
        statutoryAnchors: [
            'قانون داوری تجاری بین‌المللی ایران مصوب ۱۳۷۶',
            'مواد ۴۵۴ تا ۵۰۱ قانون آیین دادرسی مدنی (داوری داخلی)',
            'کنوانسیون نیویورک ۱۹۵۸ در خصوص شناسایی و اجرای آرای داوری خارجی',
            'قانون نمونه داوری تجاری بین‌المللی آنسیترال (UNCITRAL Model Law)',
        ],
        doctrinalPrinciplesFa:
            'دو رکن بنیادین داوری مدرن عبارت‌اند از: «اصل استقلال شرط داوری» (Separability) که به موجب آن بطلان یا فسخ قرارداد اصلی لزوماً به شرط داوری تسری نمی‌یابد، و «اصل صلاحیت نسبت به صلاحیت» (Kompetenz-Kompetenz) که اختیار مرجع داوری را برای تصمیم‌گیری اولیه درباره صلاحیت خویش تضمین می‌کند. نظارت دادگاه‌های دولتی محدود به موارد حصری ابطال یا عدم قابلیت اجرا (به‌ویژه نظم عمومی و حقوق دفاعی) است.',
        doctrinalPrinciplesEn:
            'Modern international arbitration rests on Separability and Kompetenz-Kompetenz, limiting judicial review strictly to narrow procedural annulment and New York Convention Art. V grounds rather than merits re-litigation.',
        analyticalChecklistFa: [
            'بررسی اهلیت طرفین و قابلیت ارجاع موضوع به داوری (اصل ۱۳۹ قانون اساسی در قراردادهای دولتی)',
            'تفکیک «قانون حاکم بر ماهیت دعوا» از «قانون مقر داوری (Lex Arbitri)» و «قانون حاکم بر شرط داوری»',
            'کنترل موارد حصری ابطال رای داور (عدول از حدود صلاحیت، نقض حق دفاع و مخالفت با نظم عمومی)',
        ],
        analyticalChecklistEn: [
            'Verify arbitrability and state-entity authorization (e.g., Constitution Art. 139)',
            'Separate governing substantive law, lex arbitri (seat), and arbitration-agreement law',
            'Audit exclusive annulment/non-recognition grounds (excess of mandate, due process, public policy)',
        ],
        criticalDistinctionFa:
            'تفاوت «ابطال رای داوری در دادگاه مقر» (با اثر سلبی فرامرزی احتمالی) از «امتناع از شناسایی و اجرا در کشور محل اموال» ذیل ماده ۵ کنوانسیون نیویورک.',
        criticalDistinctionEn:
            'Set-aside at the arbitral seat vs. territorial refusal of enforcement under NY Convention Art. V.',
        inferencePerspectiveFa:
            'در دعاوی داوری با طرف خارجی یا شرکت‌های دولتی، طرح به‌موقع ایراد عدم صلاحیت و پرهیز از شرکت در ماهیت بدون قید رزرو حق، سرنوشت نهایی امکان استناد به ابطال در مرحله نظارت قضایی را رقم می‌زند.',
        inferencePerspectiveEn:
            'Preserving timely jurisdictional objections prior to merits submissions is decisive for sustaining post-award judicial review.',
    },
    {
        id: 'off_kp_criminal_defense',
        mode: 'judicial',
        jurisdiction: 'Iran',
        topicFa: 'اصول دفاع کیفری، برائت، تفسیر مضیق و ادله اثبات در جرایم',
        topicEn: 'Criminal Defense Principles, Presumption of Innocence & Strict Interpretation',
        keywords: ['کیفری', 'جرم', 'شکوائیه', 'دفاع کیفری', 'برائت', 'تفسیر مضیق', 'سوء نیت', 'کلاهبرداری', 'خیانت در امانت', 'criminal', 'defense', 'mens rea'],
        statutoryAnchors: [
            'اصل ۳۷ قانون اساسی (اصل برائت) و ماده ۴ قانون آیین دادرسی کیفری',
            'مواد ۲، ۱۲۰ و ۲۱۷ قانون مجازات اسلامی (قاعده تفسیر مضیق نصوص جزایی و قاعده درء)',
            'مواد ۱۶۰ تا ۲۱۳ قانون مجازات اسلامی (نظام ادله اثبات کیفری: اقرار، شهادت، قسامه، علم قاضی)',
        ],
        doctrinalPrinciplesFa:
            'مسئولیت کیفری علاوه بر عنصر قانونی و مادی، مستلزم احراز سوءنیت خاص و عام (در جرایم عمدی) و عدم امکان توسل به قیاس یا تفسیر موسع علیه متهم است. هرگونه تردید متعارف در ارکان جرم یا شمول مجازات، وفق قاعده فقهی و قانونی «درء» (ماده ۱۲۰ ق.م.ا) و اصل برائت، باید به نفع متهم تفسیر شود.',
        doctrinalPrinciplesEn:
            'Criminal liability strictly demands proof beyond reasonable doubt across statutory, physical (actus reus), and mental (mens rea) elements, governed by strict statutory construction, prohibition of analogy, and the Islamic-statutory rule of doubt in favor of the accused (Art. 120).',
        analyticalChecklistFa: [
            'احراز رکن قانونی دقیق و تفکیک اختلاف حقوقی/قراردادی از وصف مجرمانه (نفی کیفری‌سازی تعهد مدنی)',
            'بررسی رکن روانی جرم (قصد نتیجه در جرایمی نظیر کلاهبرداری و سوءنیت در خیانت در امانت)',
            'ممیزی صحت تشریفات تحقیق و رعایت حقوق دفاعی متهم در دادسرا (مواد ۱۹۰ و ۱۹۵ آ.د.ک)',
        ],
        analyticalChecklistEn: [
            'Verify strict statutory element fit and guard against criminalizing civil contract disputes',
            'Audit specific intent requirements (fraudulent deceit, conversion intent)',
            'Examine investigative due-process compliance and right-to-counsel safeguards',
        ],
        criticalDistinctionFa:
            'مرزبندی دقیق میان «تخلف قراردادی مدنی» (عدم ایفای دین یا تأخیر تسلیم) و «جرم کلاهبرداری یا خیانت در امانت» (توسل به وسایل متقلبانه مقدم یا تصاحب/تلف مال امانی).',
        criticalDistinctionEn:
            'Strict boundary between civil contractual breach and criminal fraud/criminal breach of trust.',
        inferencePerspectiveFa:
            'بخش عمده قرارهای منع تعقیب در دعاوی تجاری-کیفری زمانی صادر می‌شود که وکیل مدافع با استناد به تاریخ مکاتبات و حسن نیت مقدم، تقدم تعهد مدنی بر هرگونه سوءنیت کیفری را مستدل سازد.',
        inferencePerspectiveEn:
            'Most dismissals in commercial-criminal cross-filings succeed when defense counsel documents pre-existing bona fide contractual performance negating initial mens rea.',
    },
    {
        id: 'off_kp_doctoral_writing',
        mode: 'academic',
        jurisdiction: 'All',
        topicFa: 'اصول نگارش علمی تراز دکتری و پروتکل پاورقی چهارخطی بدون توهم',
        topicEn: 'Doctoral Legal Writing & Four-Line Golden Pattern Footnotes',
        keywords: ['پاورقی', 'الگوی طلایی', 'نگارش علمی', 'کتاب', 'چاپ', 'ساختار فصل', 'نقد آرا', 'استنباط', 'footnote', 'golden pattern', 'academic writing'],
        statutoryAnchors: [
            'الزام تفکیک داده مستند دارای ارجاع [۱] از بخش مستقل استنباط حقوقی',
            'ممنوعیت ساخت شماره صفحه یا عنوان فصل بدون احراز قطعی',
            'پروتکل پاورقی چهارخطی شامل مشخصات کلان اثر، تبیین عینی اسمی، بند اعتبارسنجی (**توجه:**) و منبع مکمل',
        ],
        doctrinalPrinciplesFa:
            'نگارش تراز دکتری حقوق باید از اختصارنویسی، کلی‌گویی و کاربرد افعال توصیفی سست (مانند «نویسنده بیان می‌کند») در بخش تبیین پاورقی بپرهیزد و استدلال را با نگاشت دقیق بر نصوص قانونی و نقد آرای متعارض محاکم سامان دهد.',
        doctrinalPrinciplesEn:
            'Doctoral legal prose avoids superficial summaries and passive descriptive verbs in footnote analysis, grounding every claim in exact statutory provisions, doctrinal critique, and cleanly separated independent inference.',
        analyticalChecklistFa: [
            'شماره‌گذاری ترتیبی [۱]، [۲] در متن اصلی متناظر با پاورقی انتهایی',
            'رعایت شکست خطوط چهارگانه در پاورقی بدون درج شماره صفحه غیرقطعی',
            'افزودن بند تحلیلی مستقل استنباط حقوقی خِرَدیار در پایان هر بخش پاسخ',
        ],
        analyticalChecklistEn: [
            'Enforce sequential bracketed inline citations [1], [2] mapped to structured footnotes',
            'Follow four-line Golden Pattern break rules without unverified page numbers',
            'Append distinct independent legal inference section after cited authority',
        ],
        criticalDistinctionFa:
            'تفاوت میان «مستندسازی علمی بی‌نقص» (متکی به نص و کتاب معتبر) و «استنباط اجتهادی نویسنده» (با تیتر مستقل پس از استناد).',
        criticalDistinctionEn:
            'Strict separation between cited legal authorities and independent scholarly inference.',
        inferencePerspectiveFa:
            'در فضای پژوهش معاصر، تلفیق نظام‌مند مآخذ سنتی با رویه قضایی مستند و شفاف‌سازی مرز استنباط، اعتبار علمی اثر را در هیئت‌های داوری و کرسی‌های نقد به‌طور چشمگیری ارتقا می‌دهد.',
        inferencePerspectiveEn:
            'Transparently delineating cited sources from independent doctrinal reasoning significantly elevates credibility before academic review boards.',
    },
];
