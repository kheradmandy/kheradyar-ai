import type { Language, VaultDocument, VaultDocumentCategory } from '../types';

export interface VaultCategoryDefinition {
    key: VaultDocumentCategory;
    labelFa: string;
    labelEn: string;
    sortPriority: number;
    badgeClass: string;
    keywords: RegExp;
}

export const VAULT_CATEGORY_DEFINITIONS: VaultCategoryDefinition[] = [
    {
        key: 'law_book',
        labelFa: 'کتب حقوقی و فقهی',
        labelEn: 'Legal / Fiqh Book',
        sortPriority: 22,
        badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
        keywords: /(کتب\s+حقوقی|کتاب\s+|شرح\s+(قانون|لمعه|مکاسب|شرایع)|حقوق\s+(مدنی|جزا|کیفری|تجارت|اساسی|اداری|بین‌الملل|کار|ثبت|خانواده)|آیین\s+دادرسی|فقه\s+|اصول\s+فقه|تحریر\s+الوسیله|شرایع|مکاسب|جواهر|مبسوط|کاتوزیان|صفایی|شهیدی|لنگرودی|امامی|شمس|اردبیلی|گلدوزیان|جلد\s+(?:اول|دوم|سوم|چهارم|پنجم|[۰-۹0-9]+)|فصل\s+(?:اول|دوم|سوم|چهارم|[۰-۹0-9]+)|مبحث\s+(?:اول|دوم|سوم|[۰-۹0-9]+)|گفتار\s+(?:اول|دوم|سوم|[۰-۹0-9]+)|نوبت\s+چاپ|انتشارات|treatise|monograph|textbook|jurisprudence|commentary)/i,
    },
    {
        key: 'article',
        labelFa: 'مقالات علمی و پژوهشی',
        labelEn: 'Scholarly Article',
        sortPriority: 24,
        badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
        keywords: /(چکیده\s*:?|کلیدواژه|واژگان\s+کلیدی|فصلنامه|نشریه\s+علمی|پژوهش‌?نامه|مقاله\s+علمی|پژوهش\s+در\s+|مقاله\s+|doi\s*:|issn\s*:|abstract\s*:|keywords\s*:|law\s+review|journal\s+of)/i,
    },
    {
        key: 'statute',
        labelFa: 'قانون، مقرره و آیین‌نامه',
        labelEn: 'Statute / Regulation',
        sortPriority: 10,
        badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
        keywords: /(مصوب\s*[۱۳۱۴][۰-۹]{2}|(?:^|\n|\s)قانون\s+(مدنی|تجارت|مجازات|آیین|اساسی|کار|بیمه|مالیات|ثبت|حمایت|شورای|دیوان|تشکیلات|تأمین|پولی|بانکی)|مجموعه\s+قوانین|ماده\s*[۰-۹0-9]+\s*[-–:]|تبصره\s*[۰-۹0-9]*\s*[-–:]|آیین‌?نامه|بخشنامه|دستورالعمل|مصوبه|رأی\s+وحدت\s+رویه|مجلس\s+شورای|هیئت\s+وزیران|statute|regulation|bylaw|act\s+of|code\s+article)/i,
    },
    {
        key: 'ruling',
        labelFa: 'رویه قضایی، رأی و دادنامه',
        labelEn: 'Court Ruling / Precedent',
        sortPriority: 20,
        badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
        keywords: /(دادنامه|رأی\s+دادگاه|حکم\s+دادگاه|رویه\s+قضایی|قرار\s+(تأمین|منع|موقوفی|رد|اعدادی)|تجدیدنظر|فرجام|دیوان\s+عالی|دیوان\s+عدالت|کمیسیون\s+ماده|judgment|verdict|court\s+order|ruling|award|decree|precedent)/i,
    },
    {
        key: 'pleading',
        labelFa: 'دادخواست، شکوائیه و لایحه',
        labelEn: 'Pleading / Petition / Brief',
        sortPriority: 30,
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
        keywords: /(دادخواست|شکوائیه|لایحه|دفاعیه|ورشکستگی|توقف|واخواهی|اعاده\s+دادرسی|خواهان|خوانده|متهم|شاکی|petition|complaint|pleading|brief|motion|claimant|bankruptcy)/i,
    },
    {
        key: 'contract',
        labelFa: 'قرارداد و الحاقیه',
        labelEn: 'Contract / Agreement',
        sortPriority: 40,
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
        keywords: /(قرارداد|توافق‌?نامه|تفاهم‌?نامه|مبایعه‌?نامه|اجاره‌?نامه|پیمان|الحاقیه|ضمانت‌?نامه|contract|agreement|mou|addendum|amendment|nda|sla|msa|lease)/i,
    },
    {
        key: 'corporate_charter',
        labelFa: 'اساسنامه و اسناد شرکتی',
        labelEn: 'Corporate Charter / Governance',
        sortPriority: 50,
        badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
        keywords: /(اساسنامه|صورتجلسه\s+(هیئت\s+مدیره|مجمع)|آگهی\s+تغییرات|سهام‌?دار|مدیرعامل|روزنامه\s+رسمی|ثبت\s+شرکت|articles\s+of\s+association|bylaws|charter|board\s+resolution|shareholder)/i,
    },
    {
        key: 'notice',
        labelFa: 'اظهارنامه و اخطاریه رسمی',
        labelEn: 'Legal Notice / Demand',
        sortPriority: 60,
        badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
        keywords: /(اظهار\s?نامه|اخطاریه|ابلاغیه|تذکر\s+کتبی|تأمین\s+دلیل|legal\s+notice|demand\s+letter|cease\s+and\s+desist|summons|subpoena)/i,
    },
    {
        key: 'financial',
        labelFa: 'گزارش مالی، ترازنامه و دیون',
        labelEn: 'Financial Statement / Audit',
        sortPriority: 70,
        badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
        keywords: /(وضعیت\s+مالی|ترازنامه|صورت\s+مالی|سود\s+و\s+زیان|حسابرسی|دارایی|بدهی|مطالبات|فاکتور|چک|سفته|گردش\s+حساب|مالیاتی|balance\s+sheet|financial|invoice|ledger|audit|tax\s+return|statement\s+of\s+accounts)/i,
    },
    {
        key: 'evidence',
        labelFa: 'دلیل، کارشناسی و مستندات پیوست',
        labelEn: 'Evidence / Expert Report',
        sortPriority: 80,
        badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
        keywords: /(نظریه\s+کارشناس|کارشناسی|استشهادیه|گزارش\s+ضابط|سند\s+مالکیت|وکالت‌?نامه|قبض|رسید|expert\s+report|affidavit|deed|exhibit|power\s+of\s+attorney|evidence)/i,
    },
    {
        key: 'correspondence',
        labelFa: 'مکاتبات و ایمیل‌های اداری/تجاری',
        labelEn: 'Correspondence / Email',
        sortPriority: 90,
        badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
        keywords: /(نامه\s+اداری|مکاتبه|رونوشت|ایمیل|موضوع\s*:|subject\s*:|correspondence|memorandum|memo|email|\.eml$)/i,
    },
    {
        key: 'other',
        labelFa: 'سایر مستندات پرونده',
        labelEn: 'General Matter Document',
        sortPriority: 100,
        badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
        keywords: /.*/i,
    },
];

export const getCategoryDefinition = (cat?: VaultDocumentCategory): VaultCategoryDefinition => {
    return VAULT_CATEGORY_DEFINITIONS.find((c) => c.key === cat) || VAULT_CATEGORY_DEFINITIONS[VAULT_CATEGORY_DEFINITIONS.length - 1];
};

function toLatinDigits(str: string): string {
    return str
        .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function extractDatesFromDocument(name: string, textContent: string): string[] {
    const corpus = `${name}\n${(textContent || '').slice(0, 6000)}`;
    const normalized = toLatinDigits(corpus);
    const patterns = [
        /\b(?:13|14)\d{2}[\/\-](?:0?[1-9]|1[0-2])[\/\-](?:0?[1-9]|[12]\d|3[01])\b/g,
        /\b(?:19|20)\d{2}[\/\-](?:0?[1-9]|1[0-2])[\/\-](?:0?[1-9]|[12]\d|3[01])\b/g,
        /(?:سال|مورخ|تاریخ)\s*((?:13|14)\d{2})\b/g,
        /\b((?:13|14)\d{2})\b/g,
    ];
    const found = new Set<string>();
    for (const pat of patterns) {
        let m: RegExpExecArray | null;
        while ((m = pat.exec(normalized)) !== null) {
            const val = (m[1] || m[0] || '').trim();
            if (val) found.add(val);
            if (found.size >= 4) break;
        }
        if (found.size >= 4) break;
    }
    return Array.from(found);
}

export function extractPartiesFromDocument(name: string, textContent: string): string[] {
    const corpus = `${name}\n${(textContent || '').slice(0, 5000)}`;
    const parties = new Set<string>();
    const patterns = [
        /شرکت\s+[\u0600-\u06FF\s‌]{2,45}?(?=[،.\n()«»:]|$)/g,
        /پتروشیمی\s+[\u0600-\u06FF\s‌]{2,35}?(?=[،.\n()«»:]|$)/g,
        /(?:خواهان|خوانده|شاکی|متهم|موکل|کارفرما|پیمانکار|فروشنده|خریدار)\s*[:：]\s*([^\n،.;]{2,45})/g,
        /\b[A-Z][A-Za-z0-9&\s.,-]{2,40}(?:Inc\.|LLC|Ltd\.|Corp\.|Co\.|GmbH|PLC)\b/g,
    ];
    for (const pat of patterns) {
        let m: RegExpExecArray | null;
        while ((m = pat.exec(corpus)) !== null) {
            const candidate = (m[1] || m[0] || '').replace(/\s+/g, ' ').trim();
            if (candidate.length >= 3 && candidate.length <= 55) {
                parties.add(candidate);
            }
            if (parties.size >= 4) break;
        }
        if (parties.size >= 4) break;
    }
    return Array.from(parties);
}

export function extractShortSummary(textContent: string): string {
    const clean = (textContent || '')
        .replace(/\[(?:سند|فایل)[^\]]*\]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!clean) return '';
    return clean.length > 220 ? `${clean.slice(0, 217)}...` : clean;
}

export function extractChapterAxesFromDocument(textContent: string): string[] {
    const clean = (textContent || '').trim();
    if (!clean) return [];
    const lines = clean.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const axes: string[] = [];
    const seen = new Set<string>();
    const headingRe = /^(?:فصل\s+[\u0600-\u06FF0-9۰-۹]+|بخش\s+[\u0600-\u06FF0-9۰-۹]+|مبحث\s+[\u0600-\u06FF0-9۰-۹]+|گفتار\s+[\u0600-\u06FF0-9۰-۹]+|باب\s+[\u0600-\u06FF0-9۰-۹]+|کتاب\s+[\u0600-\u06FF0-9۰-۹]+|#{1,3}\s+.+|Chapter\s+\d+|Section\s+\d+|Part\s+[IVX0-9]+|[0-9۰-۹]+[.)\-]\s+[\u0600-\u06FFA-Za-z])/i;
    for (const line of lines) {
        if (line.length < 6 || line.length > 110) continue;
        if (headingRe.test(line)) {
            const normalized = line.replace(/^#+\s*/, '').replace(/\s+/g, ' ').trim();
            if (!seen.has(normalized)) {
                seen.add(normalized);
                axes.push(normalized);
                if (axes.length >= 10) break;
            }
        }
    }
    return axes;
}

export function extractKeyTopicsFromDocument(name: string, textContent: string): string[] {
    const clean = (textContent || '').trim();
    if (!clean) return [];
    const corpus = `${name}\n${clean.slice(0, 6000)}\n${clean.slice(Math.floor(clean.length / 2), Math.floor(clean.length / 2) + 4000)}\n${clean.slice(-4000)}`;
    const topics = new Set<string>();
    // Check explicit keyword line if article/paper
    const kwMatch = corpus.match(/(?:کلیدواژه(?:‌ها)?|واژگان\s+کلیدی|keywords?)\s*[:：]\s*([^\n]{5,240})/i);
    if (kwMatch && kwMatch[1]) {
        kwMatch[1].split(/[،,;؛|\-–]/).forEach((k) => {
            const t = k.trim();
            if (t.length >= 3 && t.length <= 50) topics.add(t);
        });
    }
    // Pull structural headings as initial subject axes
    for (const ax of extractChapterAxesFromDocument(clean)) {
        if (topics.size >= 8) break;
        topics.add(ax);
    }
    return Array.from(topics).slice(0, 8);
}

/**
 * Deterministically classifies and enriches a VaultDocument IMMEDIATELY on ingestion or load
 * so documents never sit uncategorized or unsorted.
 */
export function classifyAndEnrichVaultDocument(doc: VaultDocument, orderHint = 1): VaultDocument {
    const titleSample = `${doc.name} ${doc.relativePath || ''} ${doc.emailMeta?.subject || ''}`;
    const rawBody = (doc.textContent || '').trim();
    const midIdx = Math.floor(rawBody.length / 2);
    const bodySample = `${rawBody.slice(0, 4500)}\n${rawBody.slice(midIdx, midIdx + 2500)}`;

    // Check filename/title strongly first (academic books/articles/rulings take precedence over statute citations in titles)
    let matched: VaultCategoryDefinition | undefined;
    for (const def of VAULT_CATEGORY_DEFINITIONS) {
        if (def.key === 'other') continue;
        if (def.keywords.test(titleSample)) {
            matched = def;
            break;
        }
    }
    if (!matched) {
        // Score content matches across head & middle to pick best category if filename wasn't descriptive
        let bestScore = 0;
        for (const def of VAULT_CATEGORY_DEFINITIONS) {
            if (def.key === 'other') continue;
            const globalPat = new RegExp(def.keywords.source, 'gi');
            const matches = bodySample.match(globalPat);
            const score = matches ? matches.length : 0;
            if (score > bestScore) {
                bestScore = score;
                matched = def;
            }
        }
    }
    if (!matched) {
        matched = doc.sourceChannel === 'email_eml'
            ? getCategoryDefinition('correspondence')
            : getCategoryDefinition('other');
    }

    const extractedDates = doc.extractedDates?.length
        ? doc.extractedDates
        : extractDatesFromDocument(doc.name, rawBody);
    const extractedParties = doc.extractedParties?.length
        ? doc.extractedParties
        : extractPartiesFromDocument(doc.name, rawBody);
    const shortSummary = doc.shortSummary || extractShortSummary(rawBody);
    const chapterAxes = doc.chapterAxes?.length
        ? doc.chapterAxes
        : extractChapterAxesFromDocument(rawBody);
    const keyTopics = doc.keyTopics?.length
        ? doc.keyTopics
        : extractKeyTopicsFromDocument(doc.name, rawBody);

    const hasReadableText = rawBody.length >= 15;
    const analysisStatus: VaultDocument['analysisStatus'] = !hasReadableText
        ? 'error'
        : doc.analysisStatus || (keyTopics.length > 0 ? 'ok' : 'partial');
    const analysisError = !hasReadableText
        ? (doc.analysisError || 'متن قابل خواندن از این سند استخراج نشد')
        : doc.analysisError;

    const citationHandle = `[${matched.labelFa} | سند ${orderHint}] ${doc.name}`;

    const existingTags = new Set(doc.tags || []);
    existingTags.add(matched.labelFa);

    return {
        ...doc,
        documentCategory: matched.key,
        categoryLabelFa: matched.labelFa,
        categoryLabelEn: matched.labelEn,
        sortPriority: matched.sortPriority,
        citationHandle,
        extractedDates,
        extractedParties,
        keyTopics,
        chapterAxes,
        shortSummary,
        analysisStatus,
        analysisError,
        tags: Array.from(existingTags),
        categorizedAt: doc.categorizedAt || Date.now(),
    };
}

export type VaultSortMode = 'canonical' | 'date_desc' | 'name_asc' | 'size_desc';

export function sortVaultDocuments(docs: VaultDocument[], sortMode: VaultSortMode = 'canonical'): VaultDocument[] {
    const copy = docs.map((d, idx) =>
        d.documentCategory && d.sortPriority !== undefined ? d : classifyAndEnrichVaultDocument(d, idx + 1)
    );
    copy.sort((a, b) => {
        if (sortMode === 'name_asc') {
            return (a.name || '').localeCompare(b.name || '', 'fa');
        }
        if (sortMode === 'date_desc') {
            return (b.indexedAt || 0) - (a.indexedAt || 0);
        }
        if (sortMode === 'size_desc') {
            return (b.sizeBytes || 0) - (a.sizeBytes || 0);
        }
        // Canonical procedural order: sortPriority asc -> extracted earliest/latest year -> name -> indexedAt
        const pa = a.sortPriority ?? 100;
        const pb = b.sortPriority ?? 100;
        if (pa !== pb) return pa - pb;
        return (a.name || '').localeCompare(b.name || '', 'fa');
    });
    return copy.map((d, idx) => ({
        ...d,
        citationHandle: `[${d.categoryLabelFa || getCategoryDefinition(d.documentCategory).labelFa} | سند ${idx + 1}] ${d.name}`,
    }));
}

export function buildStructuredVaultContext(docs: VaultDocument[], lang: Language = 'fa', maxTotalChars = 100000): string {
    const sorted = sortVaultDocuments(docs, 'canonical');
    if (sorted.length === 0) return '';
    const perDocCap = Math.max(8000, Math.floor(maxTotalChars / sorted.length));
    let used = 0;
    const blocks: string[] = [];

    for (let i = 0; i < sorted.length; i++) {
        const d = sorted[i];
        const catLabel = lang === 'fa'
            ? (d.categoryLabelFa || getCategoryDefinition(d.documentCategory).labelFa)
            : (d.categoryLabelEn || getCategoryDefinition(d.documentCategory).labelEn);
        const datesStr = d.extractedDates?.length ? d.extractedDates.join('، ') : (lang === 'fa' ? 'نامشخص' : 'N/A');
        const partiesStr = d.extractedParties?.length ? d.extractedParties.join(' | ') : (lang === 'fa' ? 'مستخرج از متن' : 'See text');
        const axesStr = d.keyTopics?.length ? d.keyTopics.join(' · ') : '';
        const chaptersStr = d.chapterAxes?.length ? d.chapterAxes.join(' · ') : '';
        const header = [
            `=== [${lang === 'fa' ? 'سند شماره‌گذاری‌شده' : 'SORTED DOC'} #${i + 1}] ${d.name} ===`,
            `Category: ${catLabel} (${d.documentCategory || 'other'}) | Pages: ${d.pageCount} | Dates: ${datesStr} | Parties: ${partiesStr}`,
            axesStr ? `Recorded Subject Axes: ${axesStr}` : '',
            chaptersStr ? `Chapter Axes: ${chaptersStr}` : '',
            `Citation Pin Handle: ${d.citationHandle || d.name}`,
        ].filter(Boolean).join('\n');
        const chunkBody = (d.chunks || [])
            .map((c) => `[Page ${c.pageNumber}, Para ${c.paragraphIndex}] ${c.text}`)
            .join('\n')
            .slice(0, perDocCap);
        const entry = `${header}\n${chunkBody}`;
        if (used + entry.length > maxTotalChars && blocks.length > 0) break;
        blocks.push(entry);
        used += entry.length;
    }

    return blocks.join('\n\n---\n\n');
}
