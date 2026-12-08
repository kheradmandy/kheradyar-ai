import { Language } from '../types';

export interface ComplianceCharterDoc {
    id: 'zdr' | 'terms' | 'secrets' | 'dpa';
    titleFa: string;
    titleEn: string;
    subtitleFa: string;
    subtitleEn: string;
    bodyFa: string;
    bodyEn: string;
}

export const LEGAL_COMPLIANCE_CHARTERS: ComplianceCharterDoc[] = [
    {
        id: 'zdr',
        titleFa: '۱. منشور عدم نگهداری داده (ZDR)',
        titleEn: '1. Zero-Data-Retention (ZDR) Charter',
        subtitleFa: 'پردازش فرّار بدون ثبت پرامپت و اسناد در دیسک سرور',
        subtitleEn: 'Strict ephemeral memory transit with zero server disk logging',
        bodyFa: `### منشور رسمی عدم نگهداری داده (Zero-Data-Retention Policy)

۱. **پاک‌سازی کامل سمت سرور (Zero Server Disk Persistence):** کلیه پرامپت‌ها، لوایح، اسناد پرونده‌ها و ضمائم ارسالی در حافظه فرّار (RAM) درگاه پردازش منتقل شده و مطلقاً در هیچ فایل لاگ، پایگاه داده متمرکز یا فضای ذخیره‌سازی ابری ثبت نمی‌شوند.

۲. **ذخیره‌سازی محلی تحت کنترل کاربر (Local-First IndexedDB):** سوابق گفتگوها، کتابخانه پژوهشی و بایگانی پرونده‌های قضایی منحصراً در حافظه IndexedDB مرورگر خود کاربر نگهداری می‌گردند.

۳. **سرآیندهای سخت‌گیرانه ضدردیابی HTTP:** تمامی درخواست‌های درگاه \`/api\` با سرآیندهای \`Cache-Control: no-store, no-cache, must-revalidate, private\`، \`Referrer-Policy: no-referrer\` و \`X-KheradYar-ZDR: strict-ephemeral\` محافظت می‌شوند.

۴. **بافر موقت انتقال با انقضای خودکار (Ephemeral Chunk TTL):** قطعات موقت انتقال فایل‌های حجیم صرفاً برای مونتاژ در رم نگهداری شده و پس از ۱۲۰ ثانیه به‌طور خودکار محو می‌شوند.

۵. **منع آموزش مدل‌های هوش مصنوعی:** ارتباطات ابری از طریق کلیدهای اختصاصی سرور و درگاه رسمی توسعه‌دهندگان انجام می‌پذیرد و داده‌های کاربران وارد چرخه بازآموزش عمومی مدل‌ها نمی‌شوند.`,
        bodyEn: `### Zero-Data-Retention (ZDR) Architectural Charter

1. **Zero Server-Side Disk Persistence:** All legal queries, pleadings, evidentiary dossiers, and attachments transit strictly through ephemeral server memory and are never written to server logs, analytics databases, or third-party cloud buckets.

2. **Local-First Browser Sovereignty:** Chat history, Personal Library documents, and Case Archives reside exclusively inside the user's own browser IndexedDB.

3. **Hardened Anti-Tracking HTTP Headers:** All API gateway endpoints enforce \`Cache-Control: no-store, no-cache, must-revalidate, private\`, \`Referrer-Policy: no-referrer\`, and \`X-KheradYar-ZDR: strict-ephemeral\`.

4. **Automatic RAM Chunk Purge:** Temporary multipart upload chunks expire automatically from server memory after 120 seconds.

5. **Zero-Training Boundary:** Outbound model requests route via server-isolated API gateways separated from consumer model training pipelines.`,
    },
    {
        id: 'terms',
        titleFa: '۲. حدود مسئولیت قضات و وکلا',
        titleEn: '2. Judicial & Attorney Liability Terms',
        subtitleFa: 'استقلال رأی قاضی، جایگاه وکیل و تکلیف تطبیق نهایی',
        subtitleEn: 'Decision-support scope & practitioner verification duty',
        bodyFa: `### ضوابط استفاده حرفه‌ای و تفکیک مسئولیت حقوقی

۱. **ماهیت پشتیبان و منع جانشینی مقام قضایی یا وکیل:** «اندیشه از آنِ انسان است و هوش مصنوعی، یار هوشمند آن.» سامانه خِرَدیار هوشمند صرفاً ابزار پژوهش حقوقی، دسته‌بندی ادله و تنظیم پیش‌نویس است و جایگزین استقلال اجتهاد قاضی (اصول ۱۶۶ و ۱۶۷ قانون اساسی) یا تشخیص حرفه‌ای وکیل دادگستری نمی‌شود.

۲. **ممیزی استنادی ضدتوهم (Zero-Hallucination Citation Audit):** سامانه به صورت خودکار تمامی استنادات به اصول قانون اساسی، مواد قانونی و آرای وحدت رویه را با «بانک منقح قوانین و آرا» می‌سنجد و در صورت نسخ یا اصلاح، هشدار قرمز صادر می‌کند.

۳. **تکلیف تطبیق با روزنامه رسمی:** پیش از صدور دادنامه یا ثبت رسمی لایحه در سامانه ثنا، تطبیق نهایی آخرین اصلاحات در پایگاه ملی قوانین (\`qavanin.ir\`) و روزنامه رسمی کشور (\`rrk.ir\`) بر عهده کاربر متخصص است.`,
        bodyEn: `### Professional Use & Liability Boundaries for Judges and Attorneys

1. **Analytical Companion, Not a Substitute Adjudicator:** KheradYar AI operates strictly as a legal research, evidentiary structuring, and drafting assistant. It never replaces judicial independence or licensed attorney judgment.

2. **Deterministic Anti-Hallucination Audit:** Generated responses undergo automated post-synthesis verification against the Verified Legal Corpus to flag amended, repealed, or unindexed citations.

3. **Final Official Gazette Verification:** Licensed practitioners remain responsible for confirming final statutory amendments in official gazettes prior to court filing or judgment issuance.`,
    },
    {
        id: 'secrets',
        titleFa: '۳. حفاظت از پرونده‌ها و اسرار تجاری',
        titleEn: '3. Confidential Files & Trade Secrets',
        subtitleFa: 'لایه‌های سه‌گانه گمنام‌سازی و اجرای کاملاً آفلاین',
        subtitleEn: 'Three-tier redaction shield and air-gapped local AI execution',
        bodyFa: `### پروتکل حفاظت از اوراق محرمانه پرونده‌ها و اسرار تجاری

۱. **لایه نخست — سپر ناشناس‌سازی محلی (Client-Side PII Shield):** کد ملی معتبر، شماره همراه، ایمیل، شماره شبا (\`IR...\`)، شماره کارت بانکی و شماره پرونده پیش از خروج متن از مرورگر به توکن‌های برگشت‌پذیر تبدیل می‌شوند تا مدل ابری هرگز به هویت واقعی اصحاب دعوا دست نیابد.

۲. **لایه دوم — ایزوله‌سازی کتابخانه و بایگانی:** تمامی کتب، قراردادهای شرکتی و اوراق پرونده در محیط محلی کاربر باقی می‌مانند و میان کاربران به اشتراک گذاشته نمی‌شوند.

۳. **لایه سوم — حالت کاملاً آفلاین (Air-Gapped Local AI):** برای پرونده‌های امنیتی، محرمانه یا اسرار تجاری حساس، امکان اتصال به موتور بومی آفلاین (مانند Ollama یا LM Studio) بدون خروج یک بایت داده به اینترنت فراهم است.`,
        bodyEn: `### Protocol for Sealed Case Dossiers & Commercial Trade Secrets

1. **Tier 1 — Client-Side Reversible PII Redaction:** Validated National IDs, phone numbers, IBANs, bank cards, emails, and docket identifiers are anonymized locally inside the browser before outbound cloud transmission.

2. **Tier 2 — Strict Local Workspace Isolation:** Personal Library sources and proprietary contracts stay partitioned on the practitioner's device.

3. **Tier 3 — Air-Gapped Local Execution:** Ultra-sensitive proceedings or core trade secrets can be routed exclusively through local offline LLMs without external internet egress.`,
    },
    {
        id: 'dpa',
        titleFa: '۴. موافقت‌نامه پردازش داده (DPA)',
        titleEn: '4. Data Processing Addendum (DPA)',
        subtitleFa: 'استاندارد ایزوله‌سازی کلیدهای API و امنیت دسترسی',
        subtitleEn: 'Server-side credential isolation and transport safeguards',
        bodyFa: `### موافقت‌نامه فنی پردازش داده و ایزوله‌سازی درگاه‌ها (DPA)

۱. **انزوای کامل کلیدهای دسترسی:** هیچ‌یک از کلیدهای دسترسی موتورهای پردازشگر در کد سمت مرورگر قرار نمی‌گیرند و کلیه فراخوانی‌ها صرفاً از طریق پروکسی امن سمت سرور انجام می‌شوند.

۲. **رمزنگاری لایه انتقال:** کلیه ارتباطات بین مرورگر و سرور خِرَدیار و همچنین بین سرور و درگاه‌های هوش مصنوعی در بستر TLS رمزنگاری می‌شوند.

۳. **حق حذف فوری و حاکمیت داده:** کاربر در هر لحظه می‌تواند با پاک‌سازی حافظه مرورگر یا حذف گفتگوها، تمام ردپای محلی را بدون نیاز به درخواست از پشتیبانی حذف نماید.`,
        bodyEn: `### Technical Data Processing Addendum (DPA)

1. **Server-Side Credential Isolation:** Provider API credentials never ship to browser bundles; all model calls execute exclusively via hardened server-side proxies.

2. **Transport Encryption:** All client-to-server and server-to-provider exchanges run over encrypted TLS channels.

3. **Instant Erasure Control:** Users exercise unilateral deletion authority over local IndexedDB archives at any time without external retention remnants.`,
    },
];

export function formatCharterForExport(doc: ComplianceCharterDoc, lang: Language): string {
    const isFa = lang === 'fa';
    const title = isFa ? doc.titleFa : doc.titleEn;
    const subtitle = isFa ? doc.subtitleFa : doc.subtitleEn;
    const body = isFa ? doc.bodyFa : doc.bodyEn;
    return `# ${title}\n## ${subtitle}\n\n${body}`;
}
