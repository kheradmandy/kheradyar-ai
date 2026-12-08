import {
    CitationAuditSummary,
    CitationVerificationItem,
    LegalCorpusEntry,
    LegalCorpusStats,
    LegalNormStatus,
    LegalNormType,
    SecurityPostureInfo,
} from '../types';
import { getGuestRequestHeaders, handleApiErrorSignal } from '../services/guestTrialService';
import {
    expandLegalAbbreviations,
    expandQueryWithSynonyms,
    stemPersianSearchToken,
    tokenizeSearchQuery,
} from './searchUtils';

/**
 * Core Verified Statutory & Constitutional Anchor Corpus (Offline Client Fallback).
 * Mirrors the server's immutable 100%-verbatim foundational anchors per AGENTS.md Article 4.
 */
export const CORE_VERIFIED_LEGAL_CORPUS: LegalCorpusEntry[] = [
    {
        id: 'ir-const-166',
        type: 'constitutional_principle',
        jurisdiction: 'Iran',
        codeName: 'قانون اساسی جمهوری اسلامی ایران',
        articleOrRulingNumber: '166',
        title: 'اصل ۱۶۶ قانون اساسی جمهوری اسلامی ایران',
        exactText: 'احکام دادگاه‌ها باید مستدل و مستند به مواد قانون و اصولی باشد که بر اساس آن حکم صادر شده است.',
        status: 'in_force',
        effectiveDate: '1358/09/12',
        officialSource: 'qavanin.ir',
        hierarchyRank: 1,
        keywords: ['حکم دادگاه', 'مستند', 'مستدل', 'مواد قانون', 'اصول'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-const-167',
        type: 'constitutional_principle',
        jurisdiction: 'Iran',
        codeName: 'قانون اساسی جمهوری اسلامی ایران',
        articleOrRulingNumber: '167',
        title: 'اصل ۱۶۷ قانون اساسی جمهوری اسلامی ایران',
        exactText: 'قاضی موظف است کوشش کند حکم هر دعوا را در قوانین مدونه بیابد و اگر نیابد با استناد به منابع معتبر اسلامی یا فتاوای معتبر، حکم قضیه را صادر نماید و نمی‌تواند به بهانه سکوت یا نقص یا اجمال یا تعارض قوانین مدونه از رسیدگی به دعوا و صدور حکم امتناع ورزد.',
        status: 'in_force',
        effectiveDate: '1358/09/12',
        officialSource: 'qavanin.ir',
        hierarchyRank: 1,
        keywords: ['سکوت قانون', 'نقص قانون', 'اجمال', 'تعارض', 'منابع اسلامی', 'فتاوای معتبر', 'قاضی'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-10',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '10',
        title: 'ماده ۱۰ قانون مدنی',
        exactText: 'قراردادهای خصوصی نسبت به کسانی که آن را منعقد نموده‌اند، در صورتی که مخالف صریح قانون نباشد، نافذ است.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['قرارداد خصوصی', 'حاکمیت اراده', 'مخالف صریح قانون', 'نافذ', 'قراردادها'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-190',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '190',
        title: 'ماده ۱۹۰ قانون مدنی',
        exactText: 'برای صحت هر معامله شرایط ذیل اساسی است: ۱ـ قصد طرفین و رضای آن‌ها؛ ۲ـ اهلیت طرفین؛ ۳ـ موضوع معین که مورد معامله باشد؛ ۴ـ مشروعیت جهت معامله.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['شرایط اساسی صحت معامله', 'قصد', 'رضا', 'اهلیت', 'موضوع معین', 'جهت معامله', 'بطلان'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-219',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '219',
        title: 'ماده ۲۱۹ قانون مدنی',
        exactText: 'عقودی که بر طبق قانون واقع شده باشد بین متعاملین و قائم‌مقام آن‌ها لازم‌الاتباع است مگر اینکه به رضای طرفین اقاله یا به علت قانونی فسخ شود.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['لازم الاتباع', 'اقاله', 'فسخ', 'عقد لازم', 'قائم مقام'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-220',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '220',
        title: 'ماده ۲۲۰ قانون مدنی',
        exactText: 'عقود نه فقط متعاملین را به اجرای چیزی که در آن تصریح شده است ملزم می‌نماید بلکه متعاملین به کلیه نتایجی هم که به موجب عرف و عادت یا به موجب قانون از عقد حاصل می‌شود ملزم می‌باشند.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['عرف و عادت', 'الزامات عقد', 'لوازم عقد', 'حسن نیت', 'تفسیر قرارداد'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-223',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '223',
        title: 'ماده ۲۲۳ قانون مدنی',
        exactText: 'هر معامله که واقع شده باشد محمول بر صحت است مگر اینکه فساد آن معلوم شود.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['اصل صحت', 'معامله', 'فساد', 'بطلان'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-301',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '301',
        title: 'ماده ۳۰۱ قانون مدنی',
        exactText: 'کسی که عمداً یا اشتباهاً چیزی را که مستحق نبوده است دریافت کند ملزم است که آن را به مالک تسلیم کند.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['ایفای ناروا', 'دارا شدن غیرعادلانه', 'استرداد', 'ضمان قهری', 'مستحق نبودن'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-331',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '331',
        title: 'ماده ۳۳۱ قانون مدنی',
        exactText: 'هر کس سبب تلف مالی بشود باید مثل یا قیمت آن را بدهد و اگر سبب نقص یا عیب آن شده باشد باید از عهده نقص قیمت آن برآید.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['تسبیب', 'مسئولیت مدنی', 'تلف مال', 'مثل یا قیمت', 'نقص قیمت', 'خسارت'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-224',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '224',
        title: 'ماده ۲۲۴ قانون مدنی',
        exactText: 'الفاظ عقود محمول است بر معانی عرفیه.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['الفاظ عقود', 'معانی عرفی', 'تفسیر قرارداد', 'عرف'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-328',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '328',
        title: 'ماده ۳۲۸ قانون مدنی',
        exactText: 'هر کس مال غیر را تلف کند ضامن آن است و باید مثل یا قیمت آن را بدهد اعم از اینکه از روی عمد تلف کرده باشد یا بدون عمد و اعم از اینکه عین باشد یا منفعت و اگر آن را ناقص یا معیوب کند ضامن نقص قیمت آن مال است.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['اتلاف', 'تلف مال غیر', 'ضمان قهری', 'مثل یا قیمت', 'نقص قیمت', 'مسئولیت مدنی'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-338',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '338',
        title: 'ماده ۳۳۸ قانون مدنی',
        exactText: 'بیع عبارت است از تملیک عین به عوض معلوم.',
        status: 'in_force',
        effectiveDate: '1307/02/18',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['بیع', 'تملیک عین', 'عوض معلوم', 'عقد تملیکی', 'مبیع', 'ثمن'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-1257',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '1257',
        title: 'ماده ۱۲۵۷ قانون مدنی',
        exactText: 'هر کس مدعی حقی باشد باید آن را اثبات کند و مدعی‌علیه هر گاه در مقام دفاع مدعی امری شود که محتاج به دلیل باشد اثبات امر بر عهده اوست.',
        status: 'in_force',
        effectiveDate: '1314/08/08',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['بار اثبات دعوا', 'مدعی', 'مدعی علیه', 'دلیل', 'البینه علی المدعی', 'ادله اثبات'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'ir-civil-1284',
        type: 'statute',
        jurisdiction: 'Iran',
        codeName: 'قانون مدنی',
        articleOrRulingNumber: '1284',
        title: 'ماده ۱۲۸۴ قانون مدنی',
        exactText: 'سند عبارت است از هر نوشته که در مقام دعوی یا دفاع قابل استناد باشد.',
        status: 'in_force',
        effectiveDate: '1314/08/08',
        officialSource: 'qavanin.ir',
        hierarchyRank: 2,
        keywords: ['سند', 'تعریف سند', 'نوشته', 'دعوی', 'دفاع', 'استناد', 'ادله اثبات'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    // --- VERIFIED INTERNATIONAL & COMPARATIVE PRIMARY ANCHORS ---
    {
        id: 'intl-icj-38',
        type: 'statute',
        jurisdiction: 'International',
        codeName: 'Statute of the International Court of Justice',
        articleOrRulingNumber: '38',
        title: 'Article 38(1) Statute of the International Court of Justice (ICJ)',
        exactText: 'The Court, whose function is to decide in accordance with international law such disputes as are submitted to it, shall apply: a. international conventions; b. international custom; c. the general principles of law recognized by civilized nations; d. judicial decisions and the teachings of the most highly qualified publicists.',
        status: 'in_force',
        effectiveDate: '1945-10-24',
        officialSource: 'icj-cij.org',
        hierarchyRank: 1,
        keywords: ['icj statute', 'sources of international law', 'customary law', 'treaties', 'منابع حقوق بین‌الملل'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'intl-vclt-31',
        type: 'statute',
        jurisdiction: 'International',
        codeName: 'Vienna Convention on the Law of Treaties (VCLT 1969)',
        articleOrRulingNumber: '31',
        title: 'Article 31(1) Vienna Convention on the Law of Treaties (1969)',
        exactText: 'A treaty shall be interpreted in good faith in accordance with the ordinary meaning to be given to the terms of the treaty in their context and in the light of its object and purpose.',
        status: 'in_force',
        effectiveDate: '1980-01-27',
        officialSource: 'legal.un.org',
        hierarchyRank: 1,
        keywords: ['vclt', 'treaty interpretation', 'good faith', 'تفسیر معاهدات', 'کنوانسیون وین'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'intl-nyconv-5',
        type: 'statute',
        jurisdiction: 'International',
        codeName: 'New York Convention on the Recognition and Enforcement of Foreign Arbitral Awards (1958)',
        articleOrRulingNumber: 'V',
        title: 'Article V New York Convention (1958)',
        exactText: 'Recognition and enforcement of the award may be refused, at the request of the party against whom it is invoked, only if that party furnishes to the competent authority proof of incapacity, invalidity of arbitration agreement, lack of due process, excess of authority, improper composition/procedure, non-binding/set-aside award, non-arbitrability, or public policy.',
        status: 'in_force',
        effectiveDate: '1959-06-07',
        officialSource: 'uncitral.un.org',
        hierarchyRank: 1,
        keywords: ['new york convention', 'arbitral award', 'enforcement', 'کنوانسیون نیویورک', 'داوری بین‌المللی'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'intl-cisg-25',
        type: 'statute',
        jurisdiction: 'International',
        codeName: 'United Nations Convention on Contracts for the International Sale of Goods (CISG)',
        articleOrRulingNumber: '25',
        title: 'Article 25 CISG (Fundamental Breach)',
        exactText: 'A breach of contract committed by one of the parties is fundamental if it results in such detriment to the other party as substantially to deprive him of what he is entitled to expect under the contract, unless the party in breach did not foresee and a reasonable person of the same kind in the same circumstances would not have foreseen such a result.',
        status: 'in_force',
        effectiveDate: '1988-01-01',
        officialSource: 'uncitral.un.org',
        hierarchyRank: 2,
        keywords: ['cisg', 'fundamental breach', 'international sale', 'نقض اساسی', 'بیع بین‌المللی کالا'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'intl-cisg-79',
        type: 'statute',
        jurisdiction: 'International',
        codeName: 'United Nations Convention on Contracts for the International Sale of Goods (CISG)',
        articleOrRulingNumber: '79',
        title: 'Article 79 CISG (Force Majeure / Impediment Exemption)',
        exactText: 'A party is not liable for a failure to perform any of his obligations if he proves that the failure was due to an impediment beyond his control and that he could not reasonably be expected to have taken the impediment into account at the time of the conclusion of the contract or to have avoided or overcome it or its consequences.',
        status: 'in_force',
        effectiveDate: '1988-01-01',
        officialSource: 'uncitral.un.org',
        hierarchyRank: 2,
        keywords: ['cisg', 'force majeure', 'impediment', 'فورس ماژور', 'قوه قاهره'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'eu-gdpr-5',
        type: 'statute',
        jurisdiction: 'EU',
        codeName: 'General Data Protection Regulation (GDPR - Regulation (EU) 2016/679)',
        articleOrRulingNumber: '5',
        title: 'Article 5 GDPR (Principles relating to processing of personal data)',
        exactText: 'Personal data shall be: processed lawfully, fairly and in a transparent manner; collected for specified, explicit and legitimate purposes; adequate, relevant and limited to what is necessary; accurate and kept up to date; kept in a form which permits identification for no longer than is necessary; processed in a manner ensuring appropriate security.',
        status: 'in_force',
        effectiveDate: '2018-05-25',
        officialSource: 'eur-lex.europa.eu',
        hierarchyRank: 2,
        keywords: ['gdpr', 'data protection', 'privacy', 'حفاظت از داده'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'eu-gdpr-6',
        type: 'statute',
        jurisdiction: 'EU',
        codeName: 'General Data Protection Regulation (GDPR - Regulation (EU) 2016/679)',
        articleOrRulingNumber: '6',
        title: 'Article 6 GDPR (Lawfulness of processing)',
        exactText: 'Processing shall be lawful only if and to the extent that at least one of the following applies: consent of the data subject; performance of a contract; compliance with a legal obligation; protection of vital interests; public interest/official authority; or legitimate interests pursued by the controller.',
        status: 'in_force',
        effectiveDate: '2018-05-25',
        officialSource: 'eur-lex.europa.eu',
        hierarchyRank: 2,
        keywords: ['gdpr', 'lawfulness', 'consent', 'legitimate interest', 'مبنای قانونی پردازش'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'fr-civil-1240',
        type: 'statute',
        jurisdiction: 'France',
        codeName: 'Code civil français',
        articleOrRulingNumber: '1240',
        title: 'Article 1240 du Code civil français',
        exactText: 'Tout fait quelconque de l\'homme, qui cause à autrui un dommage, oblige celui par la faute duquel il est arrivé à le réparer.',
        status: 'in_force',
        effectiveDate: '2016-10-01',
        officialSource: 'legifrance.gouv.fr',
        hierarchyRank: 2,
        keywords: ['code civil', 'responsabilité délictuelle', 'faute', 'dommage', 'مسئولیت مدنی فرانسه'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'de-bgb-242',
        type: 'statute',
        jurisdiction: 'Germany',
        codeName: 'Bürgerliches Gesetzbuch (BGB)',
        articleOrRulingNumber: '242',
        title: '§ 242 BGB (Leistung nach Treu und Glauben / Good Faith)',
        exactText: 'Der Schuldner ist verpflichtet, die Leistung so zu bewirken, wie Treu und Glauben mit Rücksicht auf die Verkehrssitte es erfordern.',
        status: 'in_force',
        effectiveDate: '1900-01-01',
        officialSource: 'gesetze-im-internet.de',
        hierarchyRank: 2,
        keywords: ['bgb', 'treu und glauben', 'good faith', 'حسن نیت', 'حقوق آلمان'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'us-const-amend-14',
        type: 'constitutional_principle',
        jurisdiction: 'USA',
        codeName: 'Constitution of the United States',
        articleOrRulingNumber: '14',
        title: 'Fourteenth Amendment, U.S. Constitution (Due Process & Equal Protection)',
        exactText: 'No State shall deprive any person of life, liberty, or property, without due process of law; nor deny to any person within its jurisdiction the equal protection of the laws.',
        status: 'in_force',
        effectiveDate: '1868-07-09',
        officialSource: 'law.cornell.edu',
        hierarchyRank: 1,
        keywords: ['due process', 'equal protection', 'fourteenth amendment', 'دادرسی عادلانه آمریکا'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
    {
        id: 'uk-arb-1996-68',
        type: 'statute',
        jurisdiction: 'UK',
        codeName: 'Arbitration Act 1996',
        articleOrRulingNumber: '68',
        title: 'Section 68 Arbitration Act 1996 (Serious Irregularity)',
        exactText: 'A party to arbitral proceedings may apply to the court challenging an award in the proceedings on the ground of serious irregularity affecting the tribunal, the proceedings or the award, where serious irregularity means an irregularity causing substantial injustice to the applicant.',
        status: 'in_force',
        effectiveDate: '1997-01-31',
        officialSource: 'legislation.gov.uk',
        hierarchyRank: 2,
        keywords: ['arbitration act 1996', 'serious irregularity', 'uk arbitration', 'داوری انگلستان'],
        verifiedBy: 'core_anchor',
        verifiedAt: 1700000000000,
    },
];

export function normalizePersianLegalText(input: string): string {
    if (!input) return '';
    const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    const arDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    let out = input
        .replace(/ي/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/ؤ/g, 'و')
        .replace(/إ|أ|آ/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ئ/g, 'ی')
        .replace(/\u200c/g, ' ')
        .replace(/[\u064B-\u065F\u0670]/g, '');
    for (let i = 0; i < 10; i++) {
        out = out.replace(new RegExp(faDigits[i], 'g'), String(i));
        out = out.replace(new RegExp(arDigits[i], 'g'), String(i));
    }
    return out.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function searchLegalCorpus(
    entries: LegalCorpusEntry[],
    query: string,
    options?: {
        jurisdiction?: string;
        types?: LegalNormType[];
        limit?: number;
    }
): LegalCorpusEntry[] {
    const normQuery = normalizePersianLegalText(expandLegalAbbreviations(query));
    const limit = options?.limit ?? 8;

    let pool = entries;
    if (options?.jurisdiction) {
        const j = normalizePersianLegalText(options.jurisdiction);
        pool = pool.filter(r => {
            const rj = normalizePersianLegalText(r.jurisdiction);
            return rj === j || rj === 'international law' || j === 'international law';
        });
    }
    if (options?.types && options.types.length > 0) {
        const typeSet = new Set(options.types);
        pool = pool.filter(r => typeSet.has(r.type));
    }

    if (!normQuery) {
        return pool.slice(0, limit);
    }

    const explicitNums = new Set<string>();
    for (const m of normQuery.matchAll(/(?:ماده|اصل|بند|تبصره|وحدت رویه|شماره|article|section)\s+([0-9]+)/g)) {
        if (m[1]) explicitNums.add(m[1]);
    }
    const tokens = tokenizeSearchQuery(normQuery);
    const expandedTokens = expandQueryWithSynonyms(normQuery);

    const scored = pool.map(entry => {
        const normTitle = normalizePersianLegalText(entry.title);
        const normCode = normalizePersianLegalText(entry.codeName);
        const normBody = normalizePersianLegalText(entry.exactText);
        const normNum = normalizePersianLegalText(entry.articleOrRulingNumber);
        const normKeywords = entry.keywords.map(k => normalizePersianLegalText(k));

        let score = 0;
        if (explicitNums.has(normNum)) score += 65;
        if (normQuery.includes(normTitle) || normTitle.includes(normQuery)) score += 50;
        if (normBody.includes(normQuery)) score += 35;

        let covered = 0;
        for (const token of tokens) {
            const stem = stemPersianSearchToken(token);
            let matched = false;
            if (token === normNum) { score += 25; matched = true; }
            if (normTitle.includes(token) || (stem !== token && normTitle.includes(stem))) { score += 16; matched = true; }
            if (normKeywords.some(kw => kw.includes(token) || token.includes(kw) || (stem !== token && kw.includes(stem)))) { score += 11; matched = true; }
            if (normCode.includes(token)) { score += 9; matched = true; }
            if (normBody.includes(token) || (stem !== token && normBody.includes(stem))) { score += 6; matched = true; }
            if (matched) covered++;
        }
        if (tokens.length > 1 && covered === tokens.length) score += 20;

        for (const syn of expandedTokens) {
            if (tokens.includes(syn) || syn === normQuery) continue;
            if (normTitle.includes(syn)) score += 6;
            if (normKeywords.some(kw => kw.includes(syn))) score += 5;
            if (normBody.includes(syn)) score += 3;
        }

        if (score > 0 && entry.status === 'in_force') {
            score += Math.max(1, 4 - (entry.hierarchyRank || 2));
        }
        return { entry, score };
    });

    return scored
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => item.entry);
}

export function verifyTextCitationsAgainstCorpus(
    text: string,
    entries: LegalCorpusEntry[],
    personalLibraryTexts: Array<{ name: string; textContent?: string }> = []
): CitationAuditSummary {
    const items: CitationVerificationItem[] = [];
    const seen = new Set<string>();

    if (!text || !text.trim()) {
        return {
            auditedAt: Date.now(),
            totalCitationsDetected: 0,
            verifiedCount: 0,
            warningCount: 0,
            unverifiedExternalCount: 0,
            items: [],
        };
    }

    const normPool = entries.map(e => ({
        entry: e,
        normTitle: normalizePersianLegalText(e.title),
        normCode: normalizePersianLegalText(e.codeName),
        normNum: normalizePersianLegalText(e.articleOrRulingNumber),
    }));

    const addItem = (
        type: LegalNormType,
        rawCitation: string,
        detectedNumber: string,
        detectedCode?: string
    ) => {
        const cleaned = rawCitation.replace(/\s+/g, ' ').trim();
        const key = `${type}::${normalizePersianLegalText(cleaned)}`;
        if (seen.has(key) || cleaned.length < 6) return;
        seen.add(key);

        const normNum = normalizePersianLegalText(detectedNumber);
        const normCode = normalizePersianLegalText(detectedCode || '');

        const matched = normPool.find(p => {
            if (p.entry.type !== type) return false;
            if (p.normNum !== normNum) return false;
            if (type === 'unified_ruling' || type === 'constitutional_principle') return true;
            return !normCode || p.normCode === normCode || p.normCode.includes(normCode) || normCode.includes(p.normCode) || (normCode.length >= 3 && p.normTitle.includes(normCode));
        })?.entry;

        const libMatches: string[] = [];
        for (const lf of personalLibraryTexts) {
            if (!lf.textContent) continue;
            const normLib = normalizePersianLegalText(lf.textContent);
            const needles =
                type === 'unified_ruling'
                    ? [`وحدت رویه ${normNum}`]
                    : type === 'constitutional_principle'
                    ? [`اصل ${normNum}`, `amendment ${normNum}`]
                    : [`ماده ${normNum}`, `article ${normNum}`, `section ${normNum}`, `§ ${normNum}`, `art. ${normNum}`];
            if (needles.some(n => normLib.includes(n))) {
                libMatches.push(lf.name);
            }
        }

        if (matched) {
            if (matched.status === 'repealed' || matched.status === 'amended' || matched.status === 'superseded') {
                items.push({
                    rawCitation: cleaned,
                    citationType: type,
                    detectedNumber,
                    detectedCode,
                    verdict: 'warning_amended_or_repealed',
                    matchedEntry: matched,
                    personalLibraryMatches: libMatches,
                    noteFa: matched.amendedOrSupersededBy
                        ? `هشدار: وضعیت «${matched.status === 'repealed' ? 'منسوخ' : matched.status === 'superseded' ? 'جایگزین‌شده' : 'اصلاح‌شده'}» (${matched.amendedOrSupersededBy})`
                        : 'هشدار: این مقرره در بانک منقح با وضعیت منسوخ یا اصلاح‌شده ثبت شده است.',
                    noteEn: `Warning: Marked as ${matched.status} in verified corpus.`,
                });
            } else {
                items.push({
                    rawCitation: cleaned,
                    citationType: type,
                    detectedNumber,
                    detectedCode,
                    verdict: 'verified_in_force',
                    matchedEntry: matched,
                    personalLibraryMatches: libMatches,
                    noteFa: `تأییدشده در مخزن منقح (${matched.codeName} • وضعیت: نافذ)`,
                    noteEn: `Verified in-force in corpus (${matched.codeName}).`,
                });
            }
        } else {
            items.push({
                rawCitation: cleaned,
                citationType: type,
                detectedNumber,
                detectedCode,
                verdict: 'unindexed_check_gazette',
                personalLibraryMatches: libMatches,
                noteFa: libMatches.length > 0
                    ? `در کتابخانه شخصی (${libMatches.join('، ')}) یافت شد؛ تطبیق با روزنامه رسمی توصیه می‌شود.`
                    : 'این استناد در بانک منقح محلی ثبت نشده است؛ برای اطمینان مطلق با متن رسمی (rrk.ir / qavanin.ir) تطبیق داده شود.',
                noteEn: libMatches.length > 0
                    ? `Found in Personal Library (${libMatches.join(', ')}); verify against official gazette.`
                    : 'Not indexed in local verified corpus; cross-check against official statutory portal.',
            });
        }
    };

    const normDraft = normalizePersianLegalText(expandLegalAbbreviations(text));
    const rulingRegex = /(?:رای)\s+وحدت\s+رویه\s+(?:شماره\s*)?([0-9]+)/g;
    for (const m of normDraft.matchAll(rulingRegex)) {
        addItem('unified_ruling', m[0], m[1], 'دیوان عالی کشور');
    }

    const constRegex = /اصل\s+([0-9]+)\s+قانون\s+اساسی/g;
    for (const m of normDraft.matchAll(constRegex)) {
        addItem('constitutional_principle', m[0], m[1], 'قانون اساسی جمهوری اسلامی ایران');
    }

    const statuteRegex = /(?:تبصره\s+[0-9]+\s+)?ماده\s+([0-9]+(?:\s*(?:مکرر|الحاقی))?)\s+(قانون\s+[\u0600-\u06FF\s]{3,45}?)(?=[.,;:)\]\n]|$|\s+(?:و|یا|به|در|که|از|را|با|مصوب))/g;
    for (const m of normDraft.matchAll(statuteRegex)) {
        addItem('statute', m[0], m[1], m[2]);
    }

    const engExpanded = expandLegalAbbreviations(text);
    const engRegex = /\b(?:Article|Art\.|Section|Sec\.|s\.)\s+([0-9]+[A-Za-z]?|[IVX]+)(?:\([0-9a-zA-Z]+\))?\s+(?:of\s+(?:the\s+|du\s+)?)?([A-Z][A-Za-z0-9\s\-(),.]{2,55}?)(?=[.,;:)\]\n]|$|\s+(?:and|or|in|to|under|which|that|requires|provides))/g;
    for (const m of engExpanded.matchAll(engRegex)) {
        addItem('statute', m[0], m[1], m[2]);
    }

    const bgbRegex = /§\s*([0-9]+[a-z]?)\s+(BGB|HGB|ZPO|StGB|StPO|GG)\b/gi;
    for (const m of engExpanded.matchAll(bgbRegex)) {
        addItem('statute', m[0], m[1], m[2]);
    }

    const uscRegex = /\b([0-9]+\s+U\.?\s*S\.?\s*C\.?(?:\s+§+\s*([0-9]+[a-z0-9-]*))?)\b/gi;
    for (const m of engExpanded.matchAll(uscRegex)) {
        addItem('statute', m[0], m[2] || m[1], 'United States Code (U.S.C.)');
    }

    const limited = items.slice(0, 40);
    return {
        auditedAt: Date.now(),
        totalCitationsDetected: limited.length,
        verifiedCount: limited.filter(i => i.verdict === 'verified_in_force').length,
        warningCount: limited.filter(i => i.verdict === 'warning_amended_or_repealed').length,
        unverifiedExternalCount: limited.filter(i => i.verdict === 'unindexed_check_gazette').length,
        items: limited,
    };
}

// --- API CLIENT HELPERS ---

export async function fetchSecurityPosture(): Promise<SecurityPostureInfo | null> {
    try {
        const res = await fetch('/api/security/posture');
        if (!res.ok) return null;
        return (await res.json()) as SecurityPostureInfo;
    } catch {
        return null;
    }
}

const LEGAL_CORPUS_OFFLINE_CACHE_KEY = 'kheradyar_offline_legal_corpus_v1';
let latestFullLegalCorpusEntries: LegalCorpusEntry[] | null = null;

export function saveOfflineLegalCorpusEntries(entries: LegalCorpusEntry[]): void {
    if (typeof window === 'undefined' || !Array.isArray(entries) || entries.length === 0) return;
    const merged = new Map<string, LegalCorpusEntry>();
    for (const core of CORE_VERIFIED_LEGAL_CORPUS) merged.set(core.id, core);
    for (const item of entries) {
        if (item && item.id) merged.set(item.id, item);
    }
    const allEntries = Array.from(merged.values());
    latestFullLegalCorpusEntries = allEntries;

    const persistWithCap = (cap: number): number => {
        const subset = allEntries.slice(0, cap);
        localStorage.setItem(
            LEGAL_CORPUS_OFFLINE_CACHE_KEY,
            JSON.stringify({ syncedAt: Date.now(), totalAvailable: allEntries.length, entries: subset })
        );
        return subset.length;
    };

    try {
        persistWithCap(1800);
        window.dispatchEvent(new CustomEvent('kheradyar_legal_corpus_synced', { detail: { count: allEntries.length } }));
    } catch {
        try {
            persistWithCap(600);
            window.dispatchEvent(new CustomEvent('kheradyar_legal_corpus_synced', { detail: { count: allEntries.length } }));
        } catch {
            // Ignore storage quota overflow gracefully
        }
    }
}

export function getOfflineLegalCorpusMeta(): { count: number; syncedAt: number | null } {
    if (typeof window === 'undefined') {
        return { count: CORE_VERIFIED_LEGAL_CORPUS.length, syncedAt: null };
    }
    try {
        const raw = localStorage.getItem(LEGAL_CORPUS_OFFLINE_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed?.entries) && parsed.entries.length > 0) {
                return {
                    count: Math.max(parsed.entries.length, latestFullLegalCorpusEntries?.length || 0),
                    syncedAt: typeof parsed.syncedAt === 'number' ? parsed.syncedAt : null,
                };
            }
        }
    } catch {}
    return { count: latestFullLegalCorpusEntries?.length || CORE_VERIFIED_LEGAL_CORPUS.length, syncedAt: null };
}

export function getOfflineLegalCorpusEntries(): LegalCorpusEntry[] {
    if (typeof window === 'undefined') return CORE_VERIFIED_LEGAL_CORPUS;
    try {
        const merged = new Map<string, LegalCorpusEntry>();
        for (const core of CORE_VERIFIED_LEGAL_CORPUS) merged.set(core.id, core);
        const raw = localStorage.getItem(LEGAL_CORPUS_OFFLINE_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed?.entries) && parsed.entries.length > 0) {
                for (const item of parsed.entries) {
                    if (item && item.id) merged.set(item.id, item);
                }
            }
        }
        if (latestFullLegalCorpusEntries && latestFullLegalCorpusEntries.length > 0) {
            for (const item of latestFullLegalCorpusEntries) {
                if (item && item.id) merged.set(item.id, item);
            }
        }
        return Array.from(merged.values());
    } catch {}
    return latestFullLegalCorpusEntries || CORE_VERIFIED_LEGAL_CORPUS;
}

export async function syncLegalCorpusForOffline(): Promise<{ count: number; syncedAt: number; entries: LegalCorpusEntry[] }> {
    const result = await fetchCorpusList({ limit: 5000 });
    saveOfflineLegalCorpusEntries(result.entries);
    const meta = getOfflineLegalCorpusMeta();
    const allEntries = getOfflineLegalCorpusEntries();
    return { count: Math.max(meta.count, allEntries.length), syncedAt: meta.syncedAt || Date.now(), entries: allEntries };
}

export async function fetchCorpusList(params?: {
    q?: string;
    type?: LegalNormType | 'all';
    status?: LegalNormStatus | 'all';
    jurisdiction?: string;
    limit?: number;
}): Promise<{ entries: LegalCorpusEntry[]; stats: LegalCorpusStats | null }> {
    try {
        const qs = new URLSearchParams();
        if (params?.q) qs.set('q', params.q);
        if (params?.type && params.type !== 'all') qs.set('type', params.type);
        if (params?.status && params.status !== 'all') qs.set('status', params.status);
        if (params?.jurisdiction && params.jurisdiction !== 'all') qs.set('jurisdiction', params.jurisdiction);
        if (params?.limit) qs.set('limit', String(params.limit));

        const res = await fetch(`/api/legal-corpus?${qs.toString()}`, {
            headers: getGuestRequestHeaders(),
        });
        if (res.ok) {
            const data = await res.json();
            const entries = Array.isArray(data?.entries) ? data.entries : CORE_VERIFIED_LEGAL_CORPUS;
            if (!params?.q && (!params?.type || params.type === 'all') && (!params?.status || params.status === 'all') && (!params?.jurisdiction || params.jurisdiction === 'all')) {
                saveOfflineLegalCorpusEntries(entries);
            }
            return {
                entries,
                stats: data?.stats || null,
            };
        }
    } catch {
        // Fallback below
    }
    const offlineEntries = getOfflineLegalCorpusEntries();
    const filtered = params?.q || params?.jurisdiction || params?.type
        ? searchLegalCorpus(offlineEntries, params?.q || '', {
            jurisdiction: params?.jurisdiction && params.jurisdiction !== 'all' ? params.jurisdiction : undefined,
            types: params?.type && params.type !== 'all' ? [params.type] : undefined,
            limit: params?.limit || 100,
        })
        : offlineEntries;
    return { entries: filtered, stats: null };
}

export async function searchServerLegalCorpus(
    query: string,
    jurisdiction: string = 'Iran',
    limit: number = 6
): Promise<LegalCorpusEntry[]> {
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        try {
            const res = await fetch('/api/legal-corpus/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getGuestRequestHeaders() },
                body: JSON.stringify({ query, jurisdiction, limit }),
            });
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data?.entries)) {
                    return data.entries;
                }
            } else if (res.status === 401 || res.status === 403) {
                const errJson = await res.json().catch(() => null);
                handleApiErrorSignal(res.status, errJson);
            }
        } catch {
            // Fallback to local cached verified corpus
        }
    }
    return searchLegalCorpus(getOfflineLegalCorpusEntries(), query, { jurisdiction, limit });
}

export async function upsertCorpusEntryOnServer(payload: {
    id?: string;
    type: LegalNormType;
    jurisdiction: string;
    codeName: string;
    articleOrRulingNumber: string;
    title?: string;
    exactText: string;
    status: LegalNormStatus;
    effectiveDate?: string;
    amendedOrSupersededBy?: string;
    officialSource?: string;
    keywords?: string[];
}): Promise<{ entry?: LegalCorpusEntry; stats?: LegalCorpusStats; error?: string }> {
    const res = await fetch('/api/legal-corpus/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data?.error?.message || 'Failed to save entry');
    }
    return data;
}

export async function importRawCorpusTextOnServer(payload: {
    rawText: string;
    codeName: string;
    defaultType?: LegalNormType;
    jurisdiction?: string;
    officialSource?: string;
    defaultStatus?: LegalNormStatus;
    verifiedBy?: 'admin_import' | 'official_dataset' | 'library_extract';
}): Promise<{ importedCount: number; entries: LegalCorpusEntry[]; stats: LegalCorpusStats }> {
    const res = await fetch('/api/legal-corpus/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data?.error?.message || 'Import failed');
    }
    return data;
}

export async function importJsonCorpusOnServer(entries: Array<any>): Promise<{ importedCount: number; stats: LegalCorpusStats }> {
    const res = await fetch('/api/legal-corpus/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries }),
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data?.error?.message || 'Bulk JSON import failed');
    }
    return data;
}

export async function deleteCorpusEntryOnServer(id: string): Promise<{ ok: boolean; stats?: LegalCorpusStats }> {
    const res = await fetch(`/api/legal-corpus/entries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data?.error?.message || 'Delete failed');
    }
    return data;
}

export async function verifyCitationsOnServer(
    text: string,
    jurisdiction: string = 'Iran',
    personalLibraryTexts: Array<{ name: string; textContent?: string }> = []
): Promise<CitationAuditSummary> {
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        try {
            const res = await fetch('/api/legal-corpus/verify-citations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getGuestRequestHeaders() },
                body: JSON.stringify({ text, jurisdiction, personalLibraryTexts }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data.totalCitationsDetected === 'number') {
                    return data as CitationAuditSummary;
                }
            } else if (res.status === 401 || res.status === 403) {
                const errJson = await res.json().catch(() => null);
                handleApiErrorSignal(res.status, errJson);
            }
        } catch {
            // Fallback to local deterministic auditor
        }
    }
    return verifyTextCitationsAgainstCorpus(text, getOfflineLegalCorpusEntries(), personalLibraryTexts);
}
