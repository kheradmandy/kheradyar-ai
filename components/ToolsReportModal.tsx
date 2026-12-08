import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { 
    XIcon, 
    InsightGuideIcon, 
    GraduationCapIcon, 
    MicroscopeIcon, 
    ClipboardIcon, 
    ChatBubbleBottomCenterTextIcon, 
    FilmIcon, 
    SignalIcon, 
    ScaleIcon, 
    DocumentTextIcon, 
    GlobeIcon, 
    BrainwaveIcon,
    LanguageIcon,
    CalculatorIcon,
    SparklesIcon,
    FolderIcon,
    EnvelopeIcon,
    BookIcon,
    ShieldCheckIcon
} from './Icons';
import { scoreNormalizedFields } from '../utils/searchUtils';

interface ToolsReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    lang: 'fa' | 'en';
}

interface ToolReportItem {
    id: string;
    titleFa: string;
    titleEn: string;
    icon: React.FC<{ className?: string }>;
    categoryFa: string;
    categoryEn: string;
    natureFa: string;
    natureEn: string;
    distinctionFa: string;
    distinctionEn: string;
    exampleFa: string;
    exampleEn: string;
    valueFa: string;
    valueEn: string;
}

export const ToolsReportModal: React.FC<ToolsReportModalProps> = ({ isOpen, onClose, lang }) => {
    const [activeTab, setActiveTab] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const isRtl = lang === 'fa';

    useEffect(() => {
        if (isOpen) {
            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') onClose();
            };
            document.addEventListener('keydown', handleEscape);
            return () => document.removeEventListener('keydown', handleEscape);
        }
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const reportItems: ToolReportItem[] = [
        {
            id: 'research_publication',
            titleFa: '۱. پژوهش و نگارش کتاب و مقاله علمی با هدایت هوشمند',
            titleEn: '1. Legal Research, Book & Scholarly Writing Studio',
            icon: GraduationCapIcon,
            categoryFa: 'نگارش و پژوهش علمی',
            categoryEn: 'Academic & Research',
            natureFa: 'موتور جامع هدایت گام‌به‌گام پژوهش حقوقی به همراه بازیابی هوشمند از کتابخانه شخصی برای پیشبرد محقق از مرحله کشف موضوع، شناسایی خلأهای دکترینال و مرور پیشینه تا تدوین گزاره‌های علمی، نگارش فصول کتاب یا مقاله و تنظیم فرمت متناسب با نشریات معتبر.',
            natureEn: 'A comprehensive step-by-step legal research wizard combined with multi-dimensional RAG assisting scholars from topic discovery, doctrinal gap analysis, and literature review to hypothesis framing, chapter drafting, and journal formatting.',
            distinctionFa: 'تلفیق خودکار پیشینه پژوهش با متون کتابخانه شخصی، ممانعت از کلی‌گویی با تبیین دقیق مسئله حقوقی، تنظیم زنجیره استدلال بر اساس شیوه‌نامه‌های وزارت علوم و نشریات بین‌المللی، و اعمال سخت‌گیرانه پروتکل عدم توهم استنادی.',
            distinctionEn: 'Automatically synthesizes personal literature archives with external norms, prevents generalities through rigorous legal problem structuring, enforces academic style guides, and guarantees zero citation hallucination.',
            exampleFa: 'تدوین مقاله علمی-پژوهشی در موضوع «مسئولیت مدنی ناشی از تصمیم‌گیری الگوریتم‌های هوش مصنوعی با تکیه بر ماده ۱ قانون مسئولیت مدنی و مطالعه تطبیقی با حقوق فرانسه» همراه با استخراج خودکار آرای قضایی پیرامون سببیت زیان‌بار.',
            exampleEn: 'Formulating a peer-reviewed research article on "Civil Liability for Autonomous AI Algorithms under Tort Law with a Comparative Study of French Strict Liability," automatically extracting causal precedents.',
            valueFa: 'افزایش قطعی اتقان علمی متون و ارتقای احتمال پذیرش در نشریات معتبر علمی-پژوهشی و بین‌المللی بدون بازگشت به جهت ایرادات روش‌شناسی.',
            valueEn: 'Maximizes doctrinal precision and secures top-tier journal acceptance rates by eliminating methodological vulnerabilities.'
        },
        {
            id: 'scientific_critique',
            titleFa: '۲. داوری تخصصی دکترینال و نقد نقادانه مقالات',
            titleEn: '2. Doctrinal Peer Review & Scholarly Critique',
            icon: MicroscopeIcon,
            categoryFa: 'نگارش و پژوهش علمی',
            categoryEn: 'Academic & Research',
            natureFa: 'شبیه‌ساز هیئت داوران سرآمد و سخت‌گیر نشریات تراز اول حقوقی جهت ارزیابی نقادانه روش‌شناسی، اعتبارسنجی فرضیات، عیارسنجی اصالت علمی و نقد خط‌به‌خط ساختار مقاله.',
            natureEn: 'Simulates a rigorous peer-review board of top legal journals to critically evaluate research methodology, validate doctrinal hypotheses, and stress-test manuscript arguments.',
            distinctionFa: 'ارزیابی بی‌رحمانه ادعاهای کلی، شناسایی عبارات فاقد رفرنس قانونی، ردیابی تناقضات میان مقدمه و نتیجه‌گیری، و ارائه جدول پیشنهادات اصلاحی سازنده متناسب با انتظارات سردبیران مجلات.',
            distinctionEn: 'Aggressively flags unsupported claims, unreferenced assertions, systemic contradictions between premises and conclusions, and generates actionable revision tables.',
            exampleFa: 'داوری مقاله ارسال‌شده با موضوع «ماهیت حقوقی دارایی‌های دیجیتال در حقوق تجارت» و افشای فقدان تحلیل تعارض میان ماده ۱۴۱ لایحه اصلاحی قانون تجارت و توقف از تأدیه در ورشکستگی صرافی‌های رمزارز.',
            exampleEn: 'Peer-reviewing a manuscript on "Digital Assets in Commercial Law" and identifying a fatal gap regarding corporate insolvency under the Commercial Code.',
            valueFa: 'پیش‌بینی دقیق بازخورد داوران واقعی نشریات و تضمین رفع پیش‌دستانه ایرادات قبل از ارسال نهایی.',
            valueEn: 'Preemptively eliminates referee objections and guarantees smooth publication clearances.'
        },
        {
            id: 'exam_designer',
            titleFa: '۳. طراحی سؤالات امتحانی تحلیلی بر پایه سطوح عالی شناختی و مقاوم در برابر کپی‌برداری و هوش مصنوعی',
            titleEn: '3. Analytical Exam Designer (High-Cognitive & AI-Resistant)',
            icon: ClipboardIcon,
            categoryFa: 'نگارش و پژوهش علمی',
            categoryEn: 'Academic & Research',
            natureFa: 'طراحی آزمون‌های تشریحی چندلایه ویژه مقاطع دکتری و کارشناسی‌ارشد حقوق با تمرکز انحصاری بر سطوح تحلیل، ارزیابی و استنباط هرم بلوم و تعبیه الگوی کلیدواژه‌های تقاطعی قفل‌گشا.',
            natureEn: 'Designs multi-layered essay examinations for doctoral and master legal studies, targeting Bloom\'s Taxonomy (Analysis, Evaluation, Synthesis) using a revolutionary Lock & Key mechanism.',
            distinctionFa: 'تقسیم سؤال به لایه‌های به‌هم‌پیوسته که پاسخ هر لایه حاوی کلیدواژه قفل‌گشایی است که بدون کشف آن، ورود به لایه بعدی یا هدایت هوش مصنوعی ناممکن است؛ ممانعت از حل تک‌مرحله‌ای با چت‌بات‌های عمومی.',
            distinctionEn: 'Structures interconnected problem tiers where each step generates an essential analytical key needed to unlock subsequent tiers, defeating generic single-prompt AI answering.',
            exampleFa: 'طراحی سناریوی پیچیده پیرامون «تعارض ماده ۵۲۲ آیین دادرسی مدنی در محاسبه خسارت تأخیر تأدیه با شروط وجه التزام مقطوع بانکی در زمان ورشکستگی بدهکار دارای وثیقه» همراه با کلید تصحیح ۲۰ امتیازی و بارم‌بندی تفصیلی.',
            exampleEn: 'Creating an intricate scenario examining tensions between statutory delay damages and liquidated damages in secured corporate bankruptcy.',
            valueFa: 'سنجش واقعی و موثق عمق فهم دانشجو از منابع درسی در آزمون‌های با کتاب و هوش مصنوعی آزاد.',
            valueEn: 'Provides genuine evaluation of student legal cognition in open-book, AI-accessible examination environments.'
        },
        {
            id: 'dialectical_critique',
            titleFa: '۴. نقد دیالکتیکی و شبیه‌سازی پاتک‌های حقوقی طرف دعوا',
            titleEn: '4. Dialectical Brief Critique & Adversarial Rebuttal',
            icon: ChatBubbleBottomCenterTextIcon,
            categoryFa: 'کالبدشکافی اسناد و پرونده',
            categoryEn: 'Case & Document Diagnostics',
            natureFa: 'اعمال چارچوب دیالکتیکی (وضع، برابرنهاد و هم‌نهاد) بر روی متن لوایح و دادخواست‌ها برای بازسازی دقیق استدلال‌های وکیل طرف مقابل و پیش‌بینی کوبنده‌ترین پاتک‌ها و ایرادات شکلی و ماهوی قاضی.',
            natureEn: 'Applies dialectical logic (Thesis, Antithesis, Synthesis) to pleadings, reconstructing opposing counsel\'s harshest objections and procedural maneuvers.',
            distinctionFa: 'بررسی موشکافانه لایحه جهت کشف اقرارهای ضمنی ناخواسته، شناسایی کلماتی که بار اثباتی را معکوس می‌سازند، و تدوین دفاعیات متقابل خنثی‌ساز پیش از تشکیل جلسه دادگاه.',
            distinctionEn: 'Scans briefs for accidental implicit admissions, words reversing the burden of proof, and crafts preemptive rebuttal arguments.',
            exampleFa: 'ارزیابی لایحه دفاعیه در دعوای فسخ قرارداد به استناد خیار غبن و کشف این خطر که درج عبارت «اسقاط کافه خیارات» بدون استثنا کردن صریح تدلیس، موجب رد قاطع دعوا خواهد شد.',
            exampleEn: 'Analyzing a contract rescission brief and detecting that an unconditioned waiver of options inadvertently eliminates fraud claims.',
            valueFa: 'پیش‌گیری از غافل‌گیری در صحن دادگاه و تبدیل یک لایحه آسیب‌پذیر به یک زره دفاعی غیرقابل‌نفوذ.',
            valueEn: 'Prevents courtroom ambushes and fortifies pleadings into impenetrable defensive positions.'
        },
        {
            id: 'multimedia_divan_ava',
            titleFa: '۵. تحلیل ادله مکتوب، چندرسانه‌ای و دیوان آوای دادرسی (کارگاه یکپارچه)',
            titleEn: '5. Written & Multimedia Forensics & Live Voice Courtroom Workbench',
            icon: FilmIcon,
            categoryFa: 'کالبدشکافی اسناد و پرونده',
            categoryEn: 'Case & Document Diagnostics',
            natureFa: 'میز کار یکپارچه و فرادستی برای کالبدشکافی اسناد مکتوب و لوایح پرونده، پیاده‌سازی رسمی و زمان‌بندی‌شده ادله صوتی و تصویری و همچنین تعامل صوتی زنده در ۵ تالار شبیه‌ساز دادرسی دیوان آوا.',
            natureEn: 'A unified courtroom workbench integrating written pleading forensics, timestamped audio/video evidence dissection, and real-time voice courtroom simulation across 5 specialized halls.',
            distinctionFa: 'گردآوری ۴ بخش تخصصی در یک درگاه واحد: تحلیل اسناد مکتوب، آزمایشگاه صوت، آزمایشگاه ویدئو و شبیه‌ساز صوتی زنده دادرسی با انتقال مستقیم رونوشت مذاکرات به کالبدشکافی ادله و اتصال به کتابخانه شخصی.',
            distinctionEn: 'Combines 4 modes in a single workspace (Written Filings, Audio Lab, Video Lab, and 5-Room Live Voice Courtroom) with direct transcript-to-forensic handoff and Personal Library grounding.',
            exampleFa: 'کالبدشکافی لایحه مکتوب و نوار صوتی مکالمه در اختلاف پیمانکاری برای استخراج اقرارها، و بلافاصله تمرین دفاع شفاهی در برابر قاضی تفتیشی در تب دیوان آوا.',
            exampleEn: 'Analyzing written briefs and recorded negotiations to extract admissions, then rehearsing oral defense before an inquisitive appellate judge inside the Live Voice Courtroom tab.',
            valueFa: 'تجمیع کامل چرخه ممیزی ادله کتبی/چندرسانه‌ای و آمادگی دفاع شفاهی در یک محیط سریع، منسجم و بدون پراکندگی.',
            valueEn: 'Unifies the entire documentary/multimedia evidentiary audit and oral courtroom rehearsal workflow in one cohesive suite.'
        },
        {
            id: 'citation_verifier',
            titleFa: '۶. اعتبارسنجی ارجاعات و استنادات بین‌المللی',
            titleEn: '6. Multi-Jurisdictional Citation & Authority Auditor',
            icon: ScaleIcon,
            categoryFa: 'دستیاران استراتژیک هوشمند',
            categoryEn: 'Strategic Smart Assistants',
            natureFa: 'ممیزی ۵ لایه و راستی‌آزمایی موشکافانه تمامی ارجاعات قانونی، آرای قضایی، معاهدات بین‌المللی و دکترین‌های ابرازی در لوایح و قراردادها.',
            natureEn: 'A 5-layer audit verifying statutory validity, negative judicial treatment, repeal status, and standardization across legal systems.',
            distinctionFa: 'ردیابی نسخ صریح و ضمنی، بررسی نقض آرای پیشین در رویه قضایی، غربالگری قاطع توهم‌های استنادی هوش مصنوعی، کنترل سلسله‌مراتب هنجارها، و بازنویسی استنادات طبق استانداردهای رسمی.',
            distinctionEn: 'Detects explicit/implicit repeals, overruled precedents, AI citation hallucinations, hierarchical norm conflicts, and standardizes citations.',
            exampleFa: 'بررسی لایحه دفاعیه و کشف این موضوع که ماده استنادی از قانون تشدید مجازات مرتکبین ارتشا و اختلاس به موجب تبصره قانون مؤخر کاهش مجازات حبس تعزیری دچار دگرگونی در حداقل نصاب شده است.',
            exampleEn: 'Auditing a defense brief to identify that a cited anti-corruption clause was implicitly amended by subsequent sentencing legislation.',
            valueFa: 'جلوگیری از استناد به قوانین منسوخ یا آرای نقض‌شده و تضمین سلامت ۱۰۰ درصدی اسناد قضایی.',
            valueEn: 'Prevents reliance on abrogated statutes or overturned precedents, guaranteeing zero legal vulnerabilities.'
        },
        {
            id: 'opinion_drafting',
            titleFa: '۷. انشاء رأی قضایی و شبه‌قضایی',
            titleEn: '7. Judicial & Quasi-Judicial Opinion Drafting',
            icon: DocumentTextIcon,
            categoryFa: 'دستیاران استراتژیک هوشمند',
            categoryEn: 'Strategic Smart Assistants',
            natureFa: 'موتور فوق‌تخصصی تولید پیش‌نویس تصمیمات مراجع قضایی دادگستری و مراجع شبه‌قضایی (کمیسیون ماده ۱۰۰ شهرداری، هیئت‌های حل اختلاف مالیاتی و اداره کار) بر پایه اصول دادرسی عادلانه.',
            natureEn: 'Drafts judicial decisions for formal courts and quasi-judicial rulings for administrative, tax, and municipal tribunals based on due process standards.',
            distinctionFa: 'تفکیک دقیق مقدمات رسمی، گردش‌کار دعوا، تحلیل ادله ابرازی کتبی و شفاهی، اثبات رابطه سببیت، و تدوین بخش منطوق با ادبیات فاخر و استحکام آرای مراجع عالی قضایی.',
            distinctionEn: 'Strict separation of procedural history, evidentiary appraisal, statutory causation, and robust dispositive ratio in formal judicial prose.',
            exampleFa: 'انشاء دادنامه دادگاه عمومی حقوقی در دعوای الزام به تنظیم سند رسمی یک دستگاه آپارتمان با احراز مالکیت رسمی، رد مدافعات خوانده پیرامون فسخ شفاهی، و محکومیت به پرداخت خسارت تأخیر روزانه.',
            exampleEn: 'Drafting a formal judicial decree ordering official deed registration while dismissing oral waiver defenses and granting liquidated delay damages.',
            valueFa: 'صرفه‌جویی در ساعت‌ها نگارش دادنامه‌ها همراه با ارتقای استحکام استدلالی و صیانت از نقض در مراجع تجدیدنظر.',
            valueEn: 'Saves hours of judicial drafting while safeguarding decisions against appellate reversal.'
        },
        {
            id: 'case_reading',
            titleFa: '۸. مدیریت و تحلیل جامع پرونده‌ها',
            titleEn: '8. Comprehensive Case Management & Forensic Analysis',
            icon: FolderIcon,
            categoryFa: 'کالبدشکافی اسناد و پرونده',
            categoryEn: 'Case & Document Diagnostics',
            natureFa: 'مهندسی معکوس و واکاوی پرونده‌های قطور چندصد صفحه‌ای حقوقی و کیفری؛ بازخوانی کالبدشکافانه اسناد جهت استخراج گاه‌شمار رویدادها، تناقضات ادله و ماتریس ریسک.',
            natureEn: 'Reverse-engineers bulky case records, extracting a chronological event timeline, evidentiary contradictions, and procedural risk matrices.',
            distinctionFa: 'تبدیل انبوهی از اوراق پراکنده به جدول زمانی منسجم، شناسایی تعارض میان اسناد عادی و رسمی، کشف نقاط آسیب‌پذیر موکل و تعیین محورهای پیروزی در دفاع.',
            distinctionEn: 'Transforms chaotic case files into an integrated timeline, spotting discrepancies between private contracts and official deeds.',
            exampleFa: 'کالبدشکافی پرونده کلاهبرداری ملکی ۳۰۰ صفحه‌ای و استخراج تناقض تاریخ مبایعه‌نامه عادی با تاریخ استعلام ثبتی و اثبات جعل مفادی تاریخ مقدم.',
            exampleEn: 'Forensically dissecting a 300-page real estate fraud file, uncovering date discrepancies proving simulated pre-dated contracts.',
            valueFa: 'تسلط همه‌جانبه بر ظرایف و ابعاد پنهان پرونده در کسری از زمان و رهایی از خطای انسانی ناشی از اوراق حجیم.',
            valueEn: 'Grants total command over massive case dockets within minutes, eliminating human oversight risks.'
        },
        {
            id: 'legal_translator',
            titleFa: '۹. ترجمه تخصصی و تحلیل متون حقوقی (سه مرحله‌ای)',
            titleEn: '9. Three-Stage Specialized Legal Translation & Text Analysis',
            icon: LanguageIcon,
            categoryFa: 'دستیاران استراتژیک هوشمند',
            categoryEn: 'Strategic Smart Assistants',
            natureFa: 'موتور ترجمه عمیق و آکادمیک متون، اسناد تجاری و قوانین تطبیقی در ۳ فاز متوالی و الزامی با رعایت دقیق مفاد فرمان اجرایی جامع.',
            natureEn: 'Academic translation & analysis engine processing international legal texts across 3 mandatory sequential stages per the Master Executive Directive.',
            distinctionFa: 'اجرای مرحله اول (ترجمه بسیار دقیق متن حقوقی)، مرحله دوم (انتخاب اصطلاحات حقوقی متن و توضیح مختصر هر اصطلاح با ارجاع به منبع معتبر برای مطالعه بیشتر) و مرحله سوم (تحلیل حقوقی عمیق متن ارائه‌شده).',
            distinctionEn: 'Executes Stage 1 (Ultra-Accurate Translation), Stage 2 (Selected Legal Terminology with Concise Explanation & Authoritative Citations), and Stage 3 (Doctoral Substantive Legal Analysis).',
            exampleFa: 'ترجمه ماده ۱۲ قانون مدنی آلمان پیرامون حق بر نام، استخراج اصطلاحات خطر اشتباه و اصل تناسب همراه با ارجاع به ترمینولوژی حقوق و کتب مرجع، و تحلیل حقوقی ضمانت‌اجراهای آن.',
            exampleEn: 'Translating Section 12 of the German Civil Code (BGB), analyzing "Gefahr der Verwechslung" with dictionary/treatise citations, and delivering full legal analysis.',
            valueFa: 'درک بی‌نقص متون حقوقی بین‌المللی با ارجاعات مستند ترمینولوژیک و تحلیل عمیق آثار حقوقی آن.',
            valueEn: 'Ensures absolute comprehension of cross-border legal texts backed by verified terminology references and full doctrinal analysis.'
        },
        {
            id: 'legal_calculator',
            titleFa: '۱۰. محاسبه‌گر حقوقی و خسارت تأخیر تأدیه قضایی',
            titleEn: '10. Precision Legal & Delay Damages Calculator',
            icon: CalculatorIcon,
            categoryFa: 'دستیاران استراتژیک هوشمند',
            categoryEn: 'Strategic Smart Assistants',
            natureFa: 'محاسبه ریاضی و مستند خسارت تأخیر تأدیه بر مبنای شاخص تورمی بانک مرکزی (ماده ۵۲۲ قانون آیین دادرسی مدنی)، دیه قانونی، مهریه و حقوق مالیاتی.',
            natureEn: 'Statutory calculation engine computing delayed payment damages using Central Bank inflation indices, legal wergild (diyeh), and judicial fees.',
            distinctionFa: 'دسترسی به آخرین شاخص‌های ماهانه بانک مرکزی، تفکیک سال و ماه سررسید، محاسبه دقیق سهم‌الارث در طبقات مختلف، و صدور صورت‌حساب رسمی قابل ضمیمه به دادخواست.',
            distinctionEn: 'Applies official Central Bank consumer price indices dynamically, computing exact statutory compensation tables formatted for court submission.',
            exampleFa: 'محاسبه خسارت تأخیر وجه التزام چک برگشتی از خرداد ۱۳۹۶ تا بهمن ۱۴۰۳ با درج دقیق فرمول و ارقام حاصل از جدول شاخص کل سالانه و ماهانه بانک مرکزی.',
            exampleEn: 'Calculating delayed payment interest on a dishonored commercial draft across multi-year inflation tables pursuant to procedural codes.',
            valueFa: 'حذف احتمال خطای محاسباتی در مطالبات مالی و ارائه جدول مستند برای پذیرش بی‌چون‌وچرای کارشناسان رسمی دادگستری.',
            valueEn: 'Eliminates arithmetic disputes in court claims by generating certified calculation schedules.'
        },
        {
            id: 'autonomous_agents',
            titleFa: '۱۱. سامانه عامل‌های خودکار حقوقی با برنامه‌ریزی مستقل',
            titleEn: '11. Sovereign Autonomous Legal Agents Suite',
            icon: SparklesIcon,
            categoryFa: 'سامانه عامل‌های خودکار',
            categoryEn: 'Autonomous Agents',
            natureFa: 'واحدهای استدلال چندمرحله‌ای خودمختار با قابلیت تجزیه خودکار مسائل حقوقی، کاوش عمیق منابع کتابخانه، تطبیق با نظام‌های بین‌المللی و ثبت گزارش ممیزی کامل.',
            natureEn: 'Autonomous multi-step reasoning units capable of self-planning, recursive sub-querying, personal archive search, and verifiable audit trailing.',
            distinctionFa: 'اجرای مستقل مأموریت‌های طولانی بدون نیاز به هدایت مکرر کاربر، تفکیک الزامی استنباط‌های تحلیلی هوش مصنوعی از گزاره‌های مستند، مجهز به موتور ضد توهم و ترسیم گراف تعاملی شواهد.',
            distinctionEn: 'Independent execution of complex research missions, strict visual demarcation of model inferences from hard evidence, and evidence graph modeling.',
            exampleFa: 'واگذاری مأموریت ارزیابی انطباق قرارداد سرمایه‌گذاری خارجی مشترک با مقررات ارزی بانک مرکزی و قوانین داوری تجاری بین‌المللی همراه با استخراج ماتریس تعارضات.',
            exampleEn: 'Deploying an autonomous agent to audit a joint-venture investment contract against central bank currency controls and arbitration treaties.',
            valueFa: 'آزادسازی وقت حقوق‌دانان از پژوهش‌های وقت‌گیر و ارائه کارشناسی جامع در سطح یک تیم مستشار ارشد.',
            valueEn: 'Frees senior jurists from repetitive research, delivering complete doctoral-grade advisory dossiers automatically.'
        },
        {
            id: 'official_letter_drafting',
            titleFa: '۱۲. تنظیم و اصلاح نامه‌های رسمی اداری با استاندارد بین‌المللی و جستجوگر زنده مقررات',
            titleEn: '12. Official Administrative Letter Drafting & Live Regulatory Compliance',
            icon: EnvelopeIcon,
            categoryFa: 'دستیاران استراتژیک هوشمند',
            categoryEn: 'Strategic Smart Assistants',
            natureFa: 'موتور فوق‌تخصصی تنظیم، پالایش عبارتی و تکمیل مکاتبات رسمی اداری و دیپلماتیک مطابق استانداردهای بین‌المللی (ISO 216 / دبیرخانه سازمان ملل) و آیین‌نامه‌های مکاتبات رسمی، متصل به موتور جستجوگر زنده آنلاین.',
            natureEn: 'A specialized correspondence engine for drafting, refining, and completing official administrative and diplomatic letters to international ISO/UN standards, wired directly to a live online regulatory search engine.',
            distinctionFa: 'استعلام بلادرنگ وب برای کشف جدیدترین آیین‌نامه‌ها، بخشنامه‌ها، مصوبات هیئت وزیران و آرای دیوان عدالت اداری پیش از نگارش نهایی؛ جایگزینی عبارت‌های ضعیف یا محاوره‌ای با نثر رسمی، فاخر و وزین اداری همراه با جدول تطبیقی اصلاحات.',
            distinctionEn: 'Actively queries live online legal repositories for the latest bylaws, circulars, and decrees prior to drafting, while elevating weak prose into authoritative, dignified administrative wording with a comparative revision matrix.',
            exampleFa: 'تکمیل و ارتقای نامه رسمی خطاب به سازمان امور مالیاتی یا وزارت صمت جهت رفع مسدودی مجوز فعالیت با استناد زنده به آخرین بخشنامه صادره سال جاری و تنظیم سرنامه، رونوشت‌ها و تشریفات خطاب بین‌المللی.',
            exampleEn: 'Refining a formal executive petition to a regulatory ministry requesting license reinstatement grounded in the current year’s live-verified ministerial circular and ISO correspondence formatting.',
            valueFa: 'تضمین اتقان حقوقی، به‌روزبودن صددرصدی مستندات اداری و اثرگذاری فوری مکاتبات نزد مقامات عالی و نهادهای بین‌المللی.',
            valueEn: 'Guarantees legal authority, real-time regulatory currency, and executive polish for high-stakes institutional communications.'
        },
        {
            id: 'enterprise_workbench',
            titleFa: '۱۳. فرامیز حقوقی سازمانی خِرَدیار (خزانه اسناد، جدول مرور و ردگیری تغییرات)',
            titleEn: '13. Enterprise Legal Workbench (Matter Vault, Review Table & Playbook Redlining)',
            icon: ShieldCheckIcon,
            categoryFa: 'کارگاه‌های سازمانی و دفاعی',
            categoryEn: 'Enterprise & Litigation',
            natureFa: 'سکوی جامع پرونده‌محور سازمانی شامل خزانه هوشمند اسناد با دسته‌بندی خودکار، ماتریس مرور همزمان ده‌ها سند با استناد صفحه‌محور، جریان کارهای شرطی، بازبینی بندهای قرارداد با کتابچه معیارهای حقوقی و خروجی ردگیری تغییرات واقعی در فایل ورد، همراه با حاکمیت دیوار اخلاقی.',
            natureEn: 'A full-scale enterprise legal platform uniting matter-centric Document Vaults, auto-synced Review Tables with pinpoint quotes, conditional Workflows, Playbook redlining with true DOCX Track Changes, and strict Ethical Wall governance.',
            distinctionFa: 'هر پاسخ در ماتریس مرور مستقیماً به نقل‌قول عینی و شماره صفحه سند مبدأ سنجاق می‌شود و تفاوت بین استناد تأییدشده و نیازمند بازبینی را فوراً نمایش می‌دهد.',
            distinctionEn: 'Every Review Table extraction is anchored directly to a verbatim pinpoint quote and page reference inside the indexed source document.',
            exampleFa: 'ورود ۵۰ قرارداد پیمانکاری و الحاقیه در خزانه، استخراج همزمان سقف مسئولیت و شرط داوری برای همه اسناد در یک جدول و تولید نسخه اصلاح‌شده Word با ردگیری تغییرات.',
            exampleEn: 'Ingesting 50 vendor agreements, populating a comparative Review Table for liability caps and arbitration clauses, and exporting a DOCX with redlined Playbook revisions.',
            valueFa: 'ارتقای کارایی تیم‌های حقوقی شرکت‌ها و دفاتر وکالت از مرور دستی پرخطا به ممیزی ساختاریافته و قابل ممیزی.',
            valueEn: 'Transforms manual document review into auditable, pinpoint-verified enterprise legal engineering.'
        },
        {
            id: 'research_archive_cards',
            titleFa: '۱۴. فیش‌برداری علمی استاندارد بین‌المللی، کدگذاری و سنتز ادبیات',
            titleEn: '14. International Scholarly Card-Indexing, Thematic Coding & Literature Synthesis',
            icon: BookIcon,
            categoryFa: 'نگارش و پژوهش علمی',
            categoryEn: 'Academic & Research',
            natureFa: 'کارگاه سه‌مرحله‌ای پژوهش آکادمیک: استخراج فیش‌های استاندارد OSCOLA/Bluebook از منابع بارگذاری‌شده (عنوان تحلیلی، کلاسه، نقل‌قول عینی، مشخصات کتاب‌شناختی، نگاشت قانونی و نقد انتقادی)، کدگذاری درختواره‌ای و تلفیق دیالکتیکی فیش‌ها در قالب فصل ادبیات تحقیق.',
            natureEn: 'A three-stage scholarly card-indexing system: extracting 6-element academic index slips from sources, constructing hierarchical thematic taxonomies, and synthesizing coded slips into publication-grade literature reviews.',
            distinctionFa: 'تفکیک خودکار کارت‌های فیش با جداکننده ساختاری و ذخیره مستقیم در بانک پروژه پژوهشی بدون هیچ‌گونه ارجاع‌سازی یا حدس شماره صفحه.',
            distinctionEn: 'Parses structured study cards automatically into persistent project banks while strictly forbidding fabricated pages or references.',
            exampleFa: 'استخراج ۱۰ فیش جامع از کتب حقوق مدنی و آرای وحدت رویه پیرامون شرط تحدید مسئولیت، دسته‌بندی زیر ۳ محور موضوعی و تبدیل آن‌ها به پیش‌نویس فصل دوم رساله.',
            exampleEn: 'Extracting 10 doctoral index cards from treatises and case files on limitation of liability, coding them across 3 axes, and drafting a cohesive literature chapter.',
            valueFa: 'جایگزینی روش‌های سنتی و پراکنده فیش‌برداری با نظام متمرکز، قابل جستجو و آماده تبدیل به متن علمی.',
            valueEn: 'Replaces fragmented manual note-taking with a structured, searchable academic knowledge pipeline.'
        },
        {
            id: 'statute_and_judicial_research',
            titleFa: '۱۵. پژوهش عمیق حقوقی در قوانین موضوعه و ردیابی رویه قضایی محاکم',
            titleEn: '15. Comprehensive Statute Research & Prevailing Judicial Precedent Analysis',
            icon: ScaleIcon,
            categoryFa: 'دستیاران استراتژیک هوشمند',
            categoryEn: 'Strategic Smart Assistants',
            natureFa: 'دو موتور هم‌تراز در تراز دکتری برای تحلیل سلسله‌مراتب هنجارهای قانونی (قانون اساسی، قوانین موضوعه، آیین‌نامه‌ها) و کاوش رویه‌های عملی دادگاه‌های بدوی، تجدیدنظر، دیوان عالی کشور و نظریات مشورتی همراه با جستجوی زنده وب و بانک منقح.',
            natureEn: 'Dual doctoral-grade research engines dissecting codified norm hierarchies alongside prevailing trial, appellate, Supreme Court uniform rulings, and advisory opinions via live web and verified corpus grounding.',
            distinctionFa: 'جداسازی کامل استدلال دکترینال از رویه واقعی محاکم، همراه با نقد تعارض آراء و مستندسازی پاورقی‌های ۴ خطی الگوی طلایی.',
            distinctionEn: 'Explicitly separates theoretical doctrine from practical courtroom tendencies, reconciling divergent precedents with Golden Pattern footnotes.',
            exampleFa: 'بررسی قابلیت تعدیل وجه التزام قراردادی میان ماده ۲۳۰ قانون مدنی، رویه شعب حقوقی تهران و آرای وحدت رویه دیوان عالی کشور.',
            exampleEn: 'Examining judicial enforceability of liquidated damages across Civil Code provisions, appellate jurisprudence, and Supreme Court uniform precedents.',
            valueFa: 'اطمینان از اتقان استنادهای قانونی و انطباق کامل استراتژی دعوا با رویه زنده محاکم.',
            valueEn: 'Anchors legal strategy firmly in current codified statutes and active judicial behavior.'
        },
        {
            id: 'comparative_and_legislative',
            titleFa: '۱۶. تحلیل حقوق تطبیقی و تاریخچه تقنین (اراده مقنن)',
            titleEn: '16. Comparative Jurisprudence & Legislative History / Intent Reconstruction',
            icon: GlobeIcon,
            categoryFa: 'نگارش و پژوهش علمی',
            categoryEn: 'Academic & Research',
            natureFa: 'تحلیل تطبیقی بین فقه امامیه، نظام حقوق ایران و سیستم‌های کامن‌لا/رومی-ژرمنی بدون خلط مفاهیم، در کنار بازسازی تاریخی-تحلیلی اراده واقعی قانون‌گذار از خلال مشروح مذاکرات مجلس، پیش‌نویس لوایح و تحولات تقنینی.',
            natureEn: 'Rigorous comparative analysis across Shiite jurisprudence, Iranian law, Common Law, and Civil Law systems without conflation, paired with legislative intent reconstruction from parliamentary debates and drafting histories.',
            distinctionFa: 'اعمال سخت‌گیرانه اصل استقلال قلمروها در مطالعات تطبیقی و مرزبندی میان تفسیر لفظی، منطقی و تاریخی قوانین.',
            distinctionEn: 'Enforces strict separation between primary governing law and comparative jurisdictions while dissecting textual vs. teleological statutory interpretation.',
            exampleFa: 'تطبیق نهاد «انتظار مشروع» در حقوق فرانسه با قاعده لاضرر و اصل لزوم در حقوق ایران و ردیابی مذاکرات تصویب قانون دیوان عدالت اداری.',
            exampleEn: 'Comparing legitimate expectation in French administrative law with domestic principles alongside legislative intent tracing of administrative review acts.',
            valueFa: 'ارتقای کیفیت پژوهش‌های دکتری و استحکام لوایح استنادی در تفسیر قوانین مبهم یا متعارض.',
            valueEn: 'Elevates doctrinal scholarship and statutory construction briefs in ambiguous or contested disputes.'
        },
        {
            id: 'specialized_regulatory_domains',
            titleFa: '۱۷. دپارتمان تخصصی حوزه‌های تنظیم‌گری (انرژی، تجارت بین‌الملل، بانکی، مالیاتی، گمرکی، ثبت، شهرداری، تعزیرات)',
            titleEn: '17. Specialized Regulatory Practice Units (Energy, Trade, Banking, Tax, Customs, Title, Zoning & Competition)',
            icon: GlobeIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: '۹ دستیار تخصصی عمودی مجهز به ویزاردهای اختصاصی برای تحلیل قراردادهای بیع متقابل و IPC، داوری CISG و UCP600، تسهیلات بانکی، برگ تشخیص مالیاتی، ارزش‌گذاری گمرکی TSC، کمیسیون ماده ۱۰۰ شهرداری، اسناد معارض ثبتی، ابطال مصوبات در دیوان عدالت و تعزیرات حکومتی.',
            natureEn: 'Nine vertical practice engines equipped with custom wizards covering oil/gas IPCs, CISG/Incoterms/UCP600 trade, banking facilities, corporate tax audits, TSC customs valuation, municipal Article 100, cadastral registration, administrative judicial review, and competition sanctions.',
            distinctionFa: 'پرسش‌نامه‌های گام‌به‌گام بومی‌سازی‌شده برای هر حوزه جهت استخراج پارامترهای کلیدی پیش از نگارش لایحه یا تحلیل ریسک.',
            distinctionEn: 'Domain-tailored interactive wizards capture sector-specific regulatory metrics before drafting briefs or risk audits.',
            exampleFa: 'تنظیم دفاعیه فنی هیئت حل اختلاف مالیاتی پیرامون تراکنش‌های بانکی مشکوک یا اعتراض به رأی تخریب کمیسیون ماده ۱۰۰ شهرداری.',
            exampleEn: 'Drafting a technical defense before the Tax Dispute Resolution Board or appealing a municipal zoning demolition order.',
            valueFa: 'پوشش دقیق ظرایف بخشنامه‌ای و رویه‌ای کمیسیون‌ها و مراجع تخصصی شبه‌قضایی.',
            valueEn: 'Captures specialized sector circulars and tribunal procedures often missed by generalist tools.'
        },
        {
            id: 'knowledge_base_rag',
            titleFa: '۱۸. پایگاه دانش اختصاصی (کتابخانه هوشمند با بازیابی معنایی)',
            titleEn: '18. Personal Knowledge Hub (Multi-Folder Semantic RAG Library)',
            icon: FolderIcon,
            categoryFa: 'کارگاه‌های سازمانی و دفاعی',
            categoryEn: 'Enterprise & Litigation',
            natureFa: 'مخزن رمزنگاری‌شده محلی کاربر با ساختار پوشه‌بندی پرونده‌ها، کتب مرجع، مقالات و آرای قضایی، مجهز به موتور جستجوی تمام‌متن با نرمال‌سازی حروف عربی/فارسی، مترادف‌یاب حقوقی و استخراج برش‌های متمرکز بر کلیدواژه برای تزریق هوشمند به هوش مصنوعی.',
            natureEn: 'Encrypted local repository organizing case files, reference books, articles, and rulings across custom folders, powered by normalized full-text legal synonym search and keyword-centered RAG windowing.',
            distinctionFa: 'اولویت مطلق اسناد شخصی کاربر در استدلال هوش مصنوعی، نمایش پیش‌نمایش دقیق بخش منطبق روی کارت سند و قابلیت گفتگو با تک‌سند یا کل کتابخانه.',
            distinctionEn: 'Prioritizes user-uploaded documents above generic doctrine, displaying matched text snippets on cards with single-doc or full-library grounded chat.',
            exampleFa: 'جستجوی عبارت «دیرکرد» در ۵۰ پرونده و کتاب بارگذاری‌شده، رتبه‌بندی اسناد دارای ماده ۵۲۲ و استخراج دقیق بخش مرتبط از میان ده‌ها صفحه پی‌دی‌اف.',
            exampleEn: 'Searching a concept across 50 uploaded case files and extracting exact relevant passages from long PDFs automatically.',
            valueFa: 'جلوگیری از نشت اطلاعات محرمانه به بیرون و تضمین استناد دقیق هوش مصنوعی به منابع دست‌اول خود کاربر.',
            valueEn: 'Protects confidential files locally while grounding AI analysis strictly in your primary source repository.'
        },
        {
            id: 'arbitration_treaty_suite',
            titleFa: '۱۹. داوری بین‌المللی و حقوق معاهدات (ICC / LCIA / ICSID / نیویورک)',
            titleEn: '19. International Commercial & Treaty Arbitration (ICC / LCIA / ICSID / NY Convention)',
            icon: ScaleIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: 'دستیار جامع داوری تجاری بین‌المللی و داوری سرمایه‌گذار-دولت (ISDS/BIT)، بررسی صلاحیت دیوان، شرط داوری معیوب، تفسیر معاهدات ذیل کنوانسیون وین (VCLT) و استراتژی ابطال یا اجرای رأی طبق ماده ۵ کنوانسیون ۱۹۵۸ نیویورک.',
            natureEn: 'Full-spectrum international arbitration studio covering ICC/LCIA/SIAC/UNCITRAL rules, ICSID investor-state (BIT/FET) claims, VCLT treaty construction, pathological clauses, and New York Convention Art. V enforcement/set-aside strategy.',
            distinctionFa: 'تفکیک دقیق قانون مقر (Lex Arbitri) از قانون ماهوی قرارداد، اتصال برخط به قواعد نهادی داوری و برآورد خسارات اقتصادی (DCF/Quantum).',
            distinctionEn: 'Separates Lex Arbitri seat law from substantive contract law with live institutional rules lookup and economic damages quantum guidance.',
            exampleFa: 'تنظیم ایرادات صلاحیتی دوشقه‌ای یا لایحه منع اجرای رأی داوری خارجی مستند به بند ۱ و ۲ ماده ۵ کنوانسیون نیویورک.',
            exampleEn: 'Drafting a bifurcated jurisdictional objection or opposing enforcement of a foreign arbitral award under New York Convention Art. V(1)/(2).',
            valueFa: 'تأمین ابزار هم‌تراز با پلتفرم‌های تخصصی داوری بین‌المللی (نظیر Jus Mundi) برای پرونده‌های فرامرزی.',
            valueEn: 'Delivers international tribunal-ready counsel workflows comparable to specialized global arbitration platforms.'
        },
        {
            id: 'corporate_mna_due_diligence',
            titleFa: '۲۰. حقوق شرکت‌ها، ادغام و تملک و ممیزی ریسک معاملات',
            titleEn: '20. Cross-Border Corporate, M&A & Legal Due Diligence',
            icon: DocumentTextIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: 'کارگاه حقوقی معاملات شرکتی شامل قراردادهای خرید سهام، دارایی و سهامداران، ممیزی ریسک‌های هشداردهنده اتاق داده، تنظیم و اصلاح تضمین‌ها و سقف جبران خسارت، کنترل تمرکز و سرمایه‌گذاری خارجی و دعاوی تکلیف امانی مدیران و بن‌بست سهامداران.',
            natureEn: 'Enterprise deal counsel engine for Share/Asset Purchase Agreements, Shareholders Agreements, Red-Flag Due Diligence matrices, indemnity caps/MAC redlining, merger control/FDI screening, and shareholder oppression/deadlock litigation.',
            distinctionFa: 'نگاشت مستقیم تعهدات معاملاتی و مسئولیت مدیران با قانون شرکت‌های قلمرو حقوقی انتخابی و استانداردهای معاملاتی روز دنیا.',
            distinctionEn: 'Maps deal mechanics, locked-box/earn-out terms, and fiduciary duties directly to the selected sovereign jurisdiction’s corporate statutes.',
            exampleFa: 'ممیزی قرارداد خرید سهام فرامرزی، اصلاح بند تغییر نامساعد اساسی و استخراج ریسک‌های شرط عدم رقابت.',
            exampleEn: 'Auditing a cross-border SPA, redlining Material Adverse Change (MAC) carve-outs, and flagging antitrust/FDI closing conditions.',
            valueFa: 'کاهش چشمگیر زمان کشف ریسک‌های پنهان در معاملات کلان و قراردادهای سرمایه‌گذاری.',
            valueEn: 'Accelerates transactional risk triage and redline negotiation to international BigLaw standards.'
        },
        {
            id: 'regulatory_compliance_privacy',
            titleFa: '۲۱. انطباق مقرراتی، حفاظت از داده‌ها و حکمرانی هوش مصنوعی',
            titleEn: '21. Global Data Privacy (GDPR), AI Governance & Compliance',
            icon: ShieldCheckIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: 'سامانه جامع انطباق مقررات جهانی حریم خصوصی و حفاظت از داده‌ها، رتبه‌بندی ریسک و تعهدات قانون هوش مصنوعی اروپا، ارزیابی اثر حفاظت از داده، قراردادهای پردازش و انتقال فرامرزی داده، قوانین ضدپولشویی و ضدفساد و مدیریت ۷۲ ساعته نقض داده.',
            natureEn: 'Multi-jurisdictional compliance auditor covering EU/UK GDPR, CCPA/CPRA, EU AI Act risk-tier obligations, DPIA/FRIA assessments, DPA/SCC cross-border transfers, AML/FCPA/UKBA/ESG controls, and 72-hour data-breach response.',
            distinctionFa: 'رصد همزمان الزامات فراسرزمینی رگولاتورهای بین‌المللی و داخلی با جستجوی برخط آخرین رویه‌های نهادهای ناظر.',
            distinctionEn: 'Tracks extraterritorial supervisory rules alongside domestic statutes using live search grounding of active regulatory guidance.',
            exampleFa: 'ممیزی قرارداد پردازش داده با شرکت فناوری اروپایی و ارزیابی انتقال فرامرزی مطابق مقررات حفاظت از داده‌های اروپا.',
            exampleEn: 'Redlining an international Data Processing Agreement and conducting a Transfer Impact Assessment under GDPR Articles 6 and 46.',
            valueFa: 'پیشگیری از جرائم سنگین رگولاتوری و انطباق کامل سازمان‌ها با استانداردهای حریم خصوصی و هوش مصنوعی.',
            valueEn: 'Protects international enterprises against steep supervisory fines across global privacy, AML, and AI regimes.'
        },
        {
            id: 'contract_drafting_negotiation',
            titleFa: '۲۲. تنظیم قراردادها و راهبرد مذاکره قراردادی',
            titleEn: '22. Commercial Contract Drafting, Clause Playbook & Negotiation Redlining',
            icon: ClipboardIcon,
            categoryFa: 'کارگاه‌های سازمانی و دفاعی',
            categoryEn: 'Enterprise & Litigation',
            natureFa: 'استودیوی تنظیم حرفه‌ای قرارداد از روی توافقات پایه، تولید جدول شروط جایگزین سه‌سطحی (پیشنهاد مطلوب، موضع میانی و خط قرمز انصراف)، متعادل‌سازی جبران خسارت و سقف مسئولیت و نگارش اصلاحات متقابل.',
            natureEn: 'Full-cycle commercial contract studio generating agreements from term sheets, 3-tier fallback negotiation playbooks (Preferred / Fallback / Walk-Away), indemnity/LoL balancing, and persuasive counterparty redlines.',
            distinctionFa: 'ترکیب همزمان پیش‌نویس آماده امضا، متن بند جایگزین برای شرایط بن‌بست مذاکره و توجیه حقوقی متقاعدکننده برای طرف مقابل در هر قلمرو.',
            distinctionEn: 'Pairs execution-ready contract language with calibrated fallback tiers and negotiation talking points grounded in market practice and governing law.',
            exampleFa: 'تنظیم پیش‌نویس کامل قرارداد نرم‌افزار ابری یا خدمات سازمانی و تهیه شروط سه سطحی برای بند سقف مسئولیت و مالکیت کدهای نرم‌افزار.',
            exampleEn: 'Drafting an enterprise MSA/SaaS agreement alongside Preferred, Fallback, and Walk-Away language for liability caps and IP ownership.',
            valueFa: 'کاهش چشمگیر زمان چرخه مذاکرات قراردادی و صیانت از منافع موکل در برابر تله‌های پیش‌نویس طرف مقابل.',
            valueEn: 'Accelerates deal closing cycles while safeguarding core commercial and liability protections.'
        },
        {
            id: 'discovery_deposition',
            titleFa: '۲۳. کشف ادله الکترونیک، گاه‌شمار پرونده و بازجویی شهود',
            titleEn: '23. E-Discovery Chronology, Exhibit Matrix & Deposition Cross-Examination',
            icon: MicroscopeIcon,
            categoryFa: 'کالبدشکافی اسناد و پرونده',
            categoryEn: 'Case & Document Diagnostics',
            natureFa: 'موتور کشف ادله و آماده‌سازی دادرسی شامل استخراج گاه‌شمار دقیق رویدادها از میان صدها سند و ایمیل، ترسیم درخت پرسش‌های زنجیره‌ای بازجویی متقابل برای جرح شهود، تنظیم درخواست‌های ابراز سند و ممیزی جدول اسناد محرمانه.',
            natureEn: 'Litigation discovery and trial workbench extracting pinpoint-cited event chronologies, building impeachment cross-examination question trees, drafting RFPs/interrogatories, and auditing privilege logs.',
            distinctionFa: 'اتصال هر گزاره زمانی به نام فایل و صفحه دقیق سند، کشف خودکار تضاد در اظهارات متعدد شاهد و طراحی تله‌های اقرارگیری در جلسه دادگاه.',
            distinctionEn: 'Ties every chronological fact to exact exhibit citations while surfacing impeachment traps across multi-round witness statements.',
            exampleFa: 'تحلیل ۸۰ ایمیل و صورتجلسه پرونده پیمانکاری، افشای تناقض زمانی ادعای تأخیر و تدوین سناریوی بازپرسی متقابل مدیر پروژه.',
            exampleEn: 'Analyzing 80 project emails and transcripts to expose delay-notice contradictions and produce a leading deposition outline.',
            valueFa: 'آمادگی کامل وکیل در جلسات استماع و تبدیل حجم انبوه اسناد پراکنده به نقشه راه اقرارگیری و اثبات دعوا.',
            valueEn: 'Arms trial counsel with courtroom-ready chronologies and structured cross-examination scripts.'
        },
        {
            id: 'ip_tech_law',
            titleFa: '۲۴. مالکیت فکری، ثبت اختراع، علائم تجاری و لیسانس فناوری',
            titleEn: '24. Intellectual Property, Patents, Trademarks & Technology Licensing',
            icon: SparklesIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: 'دستیار تخصصی ثبت و دعاوی اختراعات و آزادی عمل (FTO)، علائم تجاری و پروتکل مادرید (WIPO / UDRP)، کپی‌رایت، نرم‌افزار متن‌باز و حقوق مالکیت آثار هوش مصنوعی، و دعاوی نقض اسرار تجاری.',
            natureEn: 'Dedicated IP practice workbench covering patent claim construction & FTO, trademark distinctiveness & Madrid Protocol/UDRP disputes, copyright/open-source/AI IP ownership, and trade-secret remedies.',
            distinctionFa: 'انطباق همزمان با قوانین ملی ثبت اختراع و علائم قلمرو انتخابی در کنار معاهدات WIPO، موافقت‌نامه TRIPS و استانداردهای بین‌المللی لیسانس فناوری.',
            distinctionEn: 'Synthesizes national IP registry rules with WIPO treaties, TRIPS standards, and global SaaS/technology transfer norms.',
            exampleFa: 'تنظیم لایحه اعتراض به ثبت علامت تجاری گمراه‌کننده ذیل پروتکل مادرید و ممیزی شروط لیسانس کدهای متن‌باز در معامله سرمایه‌گذاری.',
            exampleEn: 'Drafting a Madrid Protocol trademark opposition brief and auditing open-source license contamination risks prior to acquisition.',
            valueFa: 'محافظت مؤثر از دارایی‌های نامشهود، برند و فناوری‌های کلیدی در برابر نقض یا تعارض ثبت در بازارهای داخلی و جهانی.',
            valueEn: 'Safeguards patents, brands, software assets, and trade secrets across domestic and cross-border registries.'
        },
        {
            id: 'labor_employment',
            titleFa: '۲۵. حقوق کار، تأمین اجتماعی و اختلافات کارگری و کارفرمایی',
            titleEn: '25. Labor, Employment Law & Workplace Tribunal Advocacy',
            icon: FolderIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: 'کارگاه تنظیم دفاعیات و لوایح در مراجع حل اختلاف کار و تأمین اجتماعی شامل دعاوی اخراج غیرموجه، محاسبه سنوات و اضافه‌کار، حوادث کار، اعتبار شروط عدم رقابت (Non-Compete)، و اعتراض به جرائم بیمه‌ای در دیوان عدالت اداری.',
            natureEn: 'Workplace law and tribunal workbench covering wrongful dismissal, statutory severance/overtime claims, internal misconduct investigations, non-compete/NDA enforceability, and payroll/social-security appeals.',
            distinctionFa: 'تحلیل همزمان روابط قراردادی فردی و قواعد آمره حمایت از کارگر و مقررات تأمین اجتماعی در قلمرو منتخب.',
            distinctionEn: 'Balances contractual restrictive covenants against mandatory statutory labor protections and administrative social-security rules.',
            exampleFa: 'تدوین لایحه دفاعیه هیئت حل اختلاف کار پیرامون فسخ قرارداد مدیر اجرایی و سنجش اعتبار شرط عدم رقابت پس از پایان همکاری.',
            exampleEn: 'Drafting a tribunal defense against constructive dismissal claims and auditing post-termination non-compete validity.',
            valueFa: 'پیشگیری از جرائم کارگاهی، خسارات سنگین اخراج و تضمین رعایت تشریفات انضباطی و بیمه‌ای.',
            valueEn: 'Reduces workplace litigation exposure and structures defensible employment, severance, and compliance postures.'
        },
        {
            id: 'criminal_defense_forensics',
            titleFa: '۲۶. دفاع کیفری، جرائم اقتصادی و استراتژی دادرسی جزایی',
            titleEn: '26. Criminal Defense, White-Collar Litigation & Sentencing Forensics',
            icon: ScaleIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: 'دستیار دفاع فوق‌تخصصی کیفری شامل تجزیه ارکان سه‌گانه جرم و نفی سوءنیت، ممیزی نقایص تشریفات کشف، بازجویی و تفتیش برای ابطال ادله نامشروع، دفاع در جرائم اقتصادی و مالی، قرار تأمین و جهات تخفیف یا اعاده دادرسی کیفری.',
            natureEn: 'Criminal defense studio auditing actus reus/mens rea statutory elements, exclusionary-rule suppression motions for defective warrants and chain-of-custody, white-collar defenses, bail advocacy, and sentencing mitigation.',
            distinctionFa: 'تمرکز دقیق بر ایرادات شکلی دادسرا، نقض حقوق دفاعی متهم، فقدان سوءنیت خاص و مستندسازی جهات تبرئه یا تخفیف مجازات.',
            distinctionEn: 'Systematically targets prosecutorial burden gaps, constitutional/procedural suppression grounds, and calibrated sentencing factors.',
            exampleFa: 'کالبدشکافی کیفرخواست جرم کلاهبرداری یا خیانت در امانت تجاری و استخراج ایرادات تفتیش غیرقانونی و فقدان رکن روانی.',
            exampleEn: 'Deconstructing mens rea gaps in a white-collar fraud indictment and drafting a suppression motion for warrant scope violations.',
            valueFa: 'ارتقای استحکام دفاع کیفری از مرحله تحقیقات مقدماتی دادسرا تا دیوان عالی کشور.',
            valueEn: 'Equips defense counsel with rigorous procedural and substantive shields from investigation through appellate review.'
        },
        {
            id: 'insolvency_restructuring',
            titleFa: '۲۷. ورشکستگی، اعسار و بازسازی بدهی‌های تجاری',
            titleEn: '27. Bankruptcy, Corporate Insolvency & Debt Restructuring',
            icon: DocumentTextIcon,
            categoryFa: 'حوزه‌های تخصصی و تنظیم‌گری',
            categoryEn: 'Regulatory Domains',
            natureFa: 'کارگاه حقوقی امور تصفیه، ورشکستگی و بازسازی بدهی شامل تعیین تاریخ توقف، طبقه‌بندی اولویت بستانکاران (جدول غرماء)، ابطال معاملات دوره مشکوک و فرار از دین، قرارداد ارفاقی، تعلیق اجرائیات و دعاوی اعسار و تقسیط.',
            natureEn: 'Restructuring and insolvency assistant analyzing reorganization plans, automatic stay relief, creditor priority waterfalls, suspect-period voidable preferences and fraudulent conveyances, and hardship installment petitions (E’sar).',
            distinctionFa: 'نگاشت دقیق قواعد تصفیه و طبقه‌بندی طلبکاران وثیقه‌دار و عادی همراه با محاسبه اثر توقف بر خسارات تأخیر تأدیه و ضمانت‌نامه‌ها.',
            distinctionEn: 'Maps statutory insolvency waterfalls, clawback look-back windows, and stay protections under the governing commercial code.',
            exampleFa: 'تدوین لایحه تعیین تاریخ توقف و ابطال انتقال مال در دوره مشکوک یا تنظیم قرارداد ارفاقی نجات شرکت تولیدی.',
            exampleEn: 'Structuring a suspect-period fraudulent transfer clawback claim alongside a court-approved creditor composition workout.',
            valueFa: 'حفظ ارزش دارایی‌های قابل احیا، صیانت از حقوق بستانکاران یا مدیون معسر و جلوگیری از تضییع وثایق.',
            valueEn: 'Maximizes estate recovery and protects priority rights during distressed workouts and insolvency proceedings.'
        }
    ];

    const categories = [
        { key: 'all', titleFa: 'همه ابزارها', titleEn: 'All Tools' },
        { key: 'Academic & Research', titleFa: 'نگارش و پژوهش علمی', titleEn: 'Academic & Research' },
        { key: 'Case & Document Diagnostics', titleFa: 'کالبدشکافی اسناد و پرونده', titleEn: 'Case Diagnostics' },
        { key: 'Strategic Smart Assistants', titleFa: 'دستیاران استراتژیک هوشمند', titleEn: 'Strategic Assistants' },
        { key: 'Regulatory Domains', titleFa: 'حوزه‌های تخصصی و تنظیم‌گری', titleEn: 'Regulatory Domains' },
        { key: 'Enterprise & Litigation', titleFa: 'کارگاه‌های سازمانی و دفاعی', titleEn: 'Enterprise & Litigation' },
        { key: 'Autonomous Agents', titleFa: 'سامانه عامل‌های خودکار', titleEn: 'Autonomous Agents' }
    ];

    const filteredItems = reportItems.filter(item => {
        const matchesCategory = activeTab === 'all' || item.categoryEn === activeTab;
        if (!matchesCategory) return false;
        const query = searchQuery.trim();
        if (!query) return true;
        return scoreNormalizedFields(
            query,
            [
                { text: item.titleFa, weight: 10 },
                { text: item.titleEn, weight: 10 },
                { text: item.natureFa, weight: 6 },
                { text: item.natureEn, weight: 6 },
                { text: item.distinctionFa, weight: 5 },
                { text: item.distinctionEn, weight: 5 },
                { text: item.exampleFa, weight: 4 },
                { text: item.exampleEn, weight: 4 },
                { text: item.valueFa, weight: 4 },
                { text: item.valueEn, weight: 4 },
            ],
            { enableLegalSynonyms: true }
        ).score > 0;
    });

    const modalNode = (
        <div
            className="fixed inset-0 w-screen h-screen z-[1200] bg-slate-900 text-slate-100 flex flex-col overflow-hidden animate-fadeIn"
            dir={isRtl ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
        >
            <div className="w-full h-full flex flex-col overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 p-5 sm:p-6 flex items-center justify-between border-b border-amber-500/20">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-amber-500/10 rounded-2xl border border-amber-500/30 text-amber-400">
                            <InsightGuideIcon className="w-8 h-8" />
                        </div>
                        <div className="text-right rtl:text-right ltr:text-left">
                            <h2 className="text-xl sm:text-2xl font-black text-white font-lalezar tracking-wide">
                                {isRtl ? 'شناسنامه و گزارش جامع ابزارهای فوق‌تخصصی خِرَدیار' : 'KheradYar Specialized Tools Technical Report'}
                            </h2>
                            <p className="text-xs text-slate-300 mt-1">
                                {isRtl ? 'تبیین ماهیت، تمایز عملیاتی و نمونه‌های کاربردی با ذکر مثال حقوقی' : 'Technical architecture, operational distinctions, and practical legal cases'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer border border-slate-700/60">
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>

                {/* Sub-Header: Search & Categories */}
                <div className="p-3 sm:p-4 border-b border-slate-800 bg-slate-950/60 flex flex-col md:flex-row gap-3 justify-between items-center">
                    {/* Categories Tabs */}
                    <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
                        {categories.map(cat => (
                            <button
                                key={cat.key}
                                onClick={() => setActiveTab(cat.key)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${activeTab === cat.key ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20' : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 text-slate-300'}`}
                            >
                                {isRtl ? cat.titleFa : cat.titleEn}
                            </button>
                        ))}
                    </div>

                    {/* Search Field */}
                    <div className="relative w-full md:w-72">
                        <input
                            type="text"
                            placeholder={isRtl ? 'جستجو در نام ابزار یا مثال‌ها...' : 'Search tools or legal cases...'}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full px-3.5 py-1.5 text-xs rounded-xl border border-slate-700 bg-slate-900 text-slate-100 placeholder-slate-400 outline-none focus:border-amber-500"
                        />
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-900">
                    {filteredItems.length > 0 ? (
                        filteredItems.map(item => {
                            const Icon = item.icon;
                            return (
                                <div 
                                    key={item.id} 
                                    className="p-5 rounded-2xl bg-slate-850/80 border border-slate-800 hover:border-amber-500/40 transition-all flex flex-col gap-4 shadow-lg"
                                >
                                    {/* Tool Title Block (No English in Persian title) */}
                                    <div className="flex items-start gap-4">
                                        <div className="p-3 bg-amber-500/10 rounded-2xl text-amber-400 border border-amber-500/20 flex-shrink-0">
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <div className="text-right rtl:text-right ltr:text-left flex-1 min-w-0">
                                            <span className="text-[10px] uppercase font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full inline-block mb-1.5">
                                                {isRtl ? item.categoryFa : item.categoryEn}
                                            </span>
                                            <h3 className="text-base sm:text-lg font-black text-white font-lalezar tracking-wide">
                                                {isRtl ? item.titleFa : item.titleEn}
                                            </h3>
                                        </div>
                                    </div>

                                    {/* Block 1: Nature (ماهیت) */}
                                    <div className="p-3.5 bg-slate-900/90 rounded-xl border border-slate-800">
                                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                            <strong className="text-amber-400 font-bold ml-1.5">{isRtl ? '۱. ماهیت:' : '1. Nature:'}</strong>
                                            {isRtl ? item.natureFa : item.natureEn}
                                        </p>
                                    </div>

                                    {/* Block 2: Operational Distinction (تمایز) */}
                                    <div className="p-3.5 bg-slate-900/90 rounded-xl border border-slate-800">
                                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                            <strong className="text-blue-400 font-bold ml-1.5">{isRtl ? '۲. تمایز عملیاتی:' : '2. Operational Distinction:'}</strong>
                                            {isRtl ? item.distinctionFa : item.distinctionEn}
                                        </p>
                                    </div>

                                    {/* Block 3: Practical Example with Concrete Case (نمونه کاربردی با ذکر مثال حقوقی) */}
                                    <div className="p-3.5 bg-amber-500/10 rounded-xl border border-amber-500/30">
                                        <p className="text-xs sm:text-sm text-amber-200 leading-relaxed font-medium">
                                            <strong className="text-amber-400 font-bold ml-1.5">{isRtl ? '۳. نمونه کاربردی با ذکر مثال حقوقی:' : '3. Practical Legal Example:'}</strong>
                                            {isRtl ? item.exampleFa : item.exampleEn}
                                        </p>
                                    </div>

                                    {/* Strategic Applied Value */}
                                    <div className="pt-2 flex items-center gap-2 text-xs text-emerald-400 font-medium">
                                        <span>💡</span>
                                        <p className="leading-relaxed">
                                            <strong className="text-emerald-300 font-bold">{isRtl ? 'ارزش افزوده راهبردی: ' : 'Strategic Value: '}</strong>
                                            {isRtl ? item.valueFa : item.valueEn}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="text-center py-12 text-slate-400 text-xs font-medium">
                            {isRtl ? 'ابزاری یافت نشد. عبارت دیگری را جستجو کنید.' : 'No tools found matching your query.'}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-slate-800 bg-slate-950/70 flex justify-between items-center">
                    <p className="text-[11px] text-slate-400 font-medium">
                        {isRtl ? 'شناسنامه رسمی ابزارهای خِرَدیار هوشمند — منطبق با فرمان اجرایی جامع' : 'Official KheradYar Intelligence Audit Records'}
                    </p>
                    <button 
                        onClick={onClose}
                        className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-amber-500/20 cursor-pointer"
                    >
                        {isRtl ? 'بستن گزارش' : 'Close Report'}
                    </button>
                </div>
            </div>
        </div>
    );

    if (typeof document !== 'undefined') {
        return ReactDOM.createPortal(modalNode, document.body);
    }

    return modalNode;
};
