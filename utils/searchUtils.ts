/**
 * Unified Bilingual Search Normalization, Legal Synonym Expansion & Relevance Ranking Utility
 * Supports Persian, Arabic, English, digit folding (۰-۹ / ٠-٩ -> 0-9),
 * Persian light morphological matching, legal abbreviations, and snippet extraction.
 */

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeSearchDigits(input: string): string {
    if (!input) return '';
    let out = '';
    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        const pIdx = PERSIAN_DIGITS.indexOf(ch);
        if (pIdx !== -1) {
            out += String(pIdx);
            continue;
        }
        const aIdx = ARABIC_DIGITS.indexOf(ch);
        if (aIdx !== -1) {
            out += String(aIdx);
            continue;
        }
        out += ch;
    }
    return out;
}

export function normalizeSearchText(input: string): string {
    if (!input) return '';
    return normalizeSearchDigits(input)
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .replace(/ي/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/ة/g, 'ه')
        .replace(/أ|إ|آ/g, 'ا')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ی')
        .replace(/[\u200c\u200f\u200e]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

const STOP_WORDS = new Set([
    'در', 'به', 'از', 'که', 'را', 'این', 'آن', 'با', 'برای', 'است', 'بود', 'باشد',
    'شود', 'می', 'های', 'ها', 'یا', 'و', 'بر', 'تا', 'هر', 'هم', 'اگر', 'چون',
    'the', 'and', 'of', 'in', 'to', 'for', 'is', 'are', 'with', 'that', 'this', 'by', 'or', 'on', 'an', 'as',
]);

const PROTECTED_STEMS = new Set([
    'ایران', 'قانون', 'دیوان', 'پیمان', 'جبران', 'عنوان', 'زمان', 'میزان', 'مکان', 'نشان',
    'آیین', 'ضمان', 'دکترین', 'ارکان', 'اسکان', 'بنیان', 'اعیان', 'حوالجات', 'مقررات',
]);

export function stemPersianSearchToken(token: string): string {
    if (!token || token.length < 5 || PROTECTED_STEMS.has(token)) return token;
    if (token.endsWith('های') && token.length >= 6) return token.slice(0, -3);
    if (token.endsWith('ترین') && token.length >= 7) return token.slice(0, -4);
    if (token.endsWith('ها') && token.length >= 5) return token.slice(0, -2);
    if (token.endsWith('ات') && token.length >= 6 && !token.endsWith('بات') && !token.endsWith('ذات')) {
        return token.slice(0, -2);
    }
    return token;
}

export const PERSIAN_LEGAL_ABBREVIATIONS: Array<[RegExp, string]> = [
    [/ق\s*\.\s*آ\s*\.\s*د\s*\.\s*م|آ\s*\.\s*د\s*\.\s*م/gi, 'قانون آیین دادرسی مدنی'],
    [/ق\s*\.\s*آ\s*\.\s*د\s*\.\s*ک|آ\s*\.\s*د\s*\.\s*ک/gi, 'قانون آیین دادرسی کیفری'],
    [/ق\s*\.\s*م\s*\.\s*ا/gi, 'قانون مجازات اسلامی'],
    [/ق\s*\.\s*م\s*\.\s*م/gi, 'قانون مالیاتهای مستقیم'],
    [/ق\s*\.\s*م(?![\u0600-\u06FF.])/gi, 'قانون مدنی'],
    [/ق\s*\.\s*ت(?![\u0600-\u06FF.])/gi, 'قانون تجارت'],
    [/ق\s*\.\s*ا(?![\u0600-\u06FF.])/gi, 'قانون اساسی'],
    [/ق\s*\.\s*ث(?![\u0600-\u06FF.])/gi, 'قانون ثبت اسناد و املاک'],
    [/د\s*\.\s*ع\s*\.\s*ا/gi, 'دیوان عدالت اداری'],
];

export function expandLegalAbbreviations(text: string): string {
    let out = normalizeSearchDigits(text || '');
    for (const [pattern, replacement] of PERSIAN_LEGAL_ABBREVIATIONS) {
        out = out.replace(pattern, replacement);
    }
    return out;
}

export const LEGAL_SYNONYM_GROUPS: string[][] = [
    ['تاخیر تادیه', 'دیرکرد', 'شاخص تورم', '۵۲۲', '522', 'بانک مرکزی', 'خسارت تاخیر', 'delayed payment', 'inflation'],
    ['مسئولیت مدنی', 'ضمان قهری', 'اتلاف', 'تسبیب', 'خسارت', '۳۲۸', '328', '۳۳۱', '331', 'tort', 'liability'],
    ['قرارداد', 'عقد', 'معامله', 'توافق', 'شروط ضمن عقد', 'متعاملین', 'contract', 'agreement'],
    ['فسخ', 'اقاله', 'انفساخ', 'بطلان', 'عدم نفوذ', 'انحلال', 'rescission', 'termination', 'annulment'],
    ['دلیل', 'ادله', 'شهادت', 'اقرار', 'سند رسمی', 'بار اثبات', '۱۲۵۷', '1257', '۱۲۸۴', '1284', 'evidence', 'proof'],
    ['وحدت رویه', 'دیوان عالی', 'هیئت عمومی', 'رویه قضایی', 'precedent', 'supreme court'],
    ['داوری', 'حکمیت', 'شرط داوری', 'arbitration', 'cisg', 'ucp600'],
    ['رای', 'دادنامه', 'حکم', 'قرار', 'رونوشت رای', 'judgment', 'opinion', 'verdict'],
    ['پروپوزال', 'طرح تحقیق', 'پایان نامه', 'رساله', 'مقاله', 'پژوهش', 'proposal', 'thesis', 'manuscript'],
    ['فیش', 'فیش برداری', 'کدگذاری', 'یادداشت علمی', 'index card', 'slips', 'taxonomy'],
    ['شهرداری', 'کمیسیون ماده 100', 'ماده 100', 'تغییر کاربری', 'تخریب', 'شهرسازی', 'zoning', 'municipal'],
    ['ثبت', 'املاک', 'سند معارض', 'افراز', 'تفکیک', 'تحدید حدود', 'cadastral', 'title'],
    ['مالیات', 'برگ تشخیص', 'ارزش افزوده', 'دیوان عدالت', 'tax', 'vat'],
    ['نامه رسمی', 'مکاتبه اداری', 'پیشنهاد نامه', 'بخشنامه', 'iso', 'correspondence', 'letter'],
    ['وکیل', 'لایحه', 'دادخواست', 'شکواییه', 'دفاعیه', 'brief', 'pleading', 'petition'],
    ['صوت', 'تصویر', 'ویدئو', 'دیوان آوا', 'چندرسانه', 'audio', 'video', 'voice', 'courtroom'],
];

export function expandQueryWithSynonyms(normQuery: string): string[] {
    const baseTokens = tokenizeSearchQuery(normQuery);
    const expanded = new Set<string>(baseTokens);

    for (const token of baseTokens) {
        const stemmed = stemPersianSearchToken(token);
        if (stemmed && stemmed !== token) expanded.add(stemmed);
    }

    for (const group of LEGAL_SYNONYM_GROUPS) {
        const hit = group.some((term) => {
            const nt = normalizeSearchText(term);
            return normQuery.includes(nt) || baseTokens.includes(nt);
        });
        if (hit) {
            for (const syn of group) {
                const ns = normalizeSearchText(syn);
                expanded.add(ns);
                for (const sub of ns.split(' ')) {
                    if (sub.length >= 2 && !STOP_WORDS.has(sub)) {
                        expanded.add(sub);
                    }
                }
            }
        }
    }

    return Array.from(expanded);
}

export function tokenizeSearchQuery(normQuery: string): string[] {
    return normQuery
        .replace(/[.,;:!?«»()\[\]{}""''/\\\-–—،؛؟]/g, ' ')
        .split(' ')
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export interface SearchableField {
    text?: string | null;
    weight: number;
}

export interface MatchScoreResult {
    score: number;
    matchedTerms: string[];
}

export function scoreNormalizedFields(
    rawQuery: string,
    fields: SearchableField[],
    options?: { enableLegalSynonyms?: boolean }
): MatchScoreResult {
    const normQuery = normalizeSearchText(expandLegalAbbreviations(rawQuery));
    if (!normQuery) return { score: 1, matchedTerms: [] };

    const coreTokens = tokenizeSearchQuery(normQuery);
    const synonymTerms = options?.enableLegalSynonyms ? expandQueryWithSynonyms(normQuery) : coreTokens;
    const matchedTerms = new Set<string>();
    let totalScore = 0;

    const normalizedFields = fields
        .filter((f) => Boolean(f.text && f.text.trim()))
        .map((f) => ({
            norm: normalizeSearchText(f.text || ''),
            weight: f.weight,
        }));

    // Full exact phrase match gets high priority
    for (const field of normalizedFields) {
        if (field.norm.includes(normQuery)) {
            totalScore += field.weight * 6;
            matchedTerms.add(normQuery);
        }
    }

    // Core token hits
    let coreHitCount = 0;
    for (const token of coreTokens) {
        const stem = stemPersianSearchToken(token);
        let tokenMatchedAny = false;
        for (const field of normalizedFields) {
            if (field.norm.includes(token)) {
                totalScore += field.weight * 2.2;
                matchedTerms.add(token);
                tokenMatchedAny = true;
            } else if (stem !== token && field.norm.includes(stem)) {
                totalScore += field.weight * 1.4;
                matchedTerms.add(stem);
                tokenMatchedAny = true;
            }
        }
        if (tokenMatchedAny) coreHitCount++;
    }

    // All core tokens matched across fields -> strong multi-token coverage bonus
    if (coreTokens.length > 1 && coreHitCount === coreTokens.length) {
        totalScore += 18;
    }

    // Synonym expansion (lower weight so direct hits always rank above synonyms)
    if (options?.enableLegalSynonyms) {
        for (const syn of synonymTerms) {
            if (coreTokens.includes(syn) || syn === normQuery) continue;
            for (const field of normalizedFields) {
                if (field.norm.includes(syn)) {
                    totalScore += field.weight * 0.75;
                    matchedTerms.add(syn);
                }
            }
        }
    }

    return {
        score: totalScore,
        matchedTerms: Array.from(matchedTerms),
    };
}

/**
 * Extracts a contextual excerpt centered on the densest / earliest query term match.
 */
export function extractBestSearchSnippet(
    rawText: string,
    rawQuery: string,
    maxLength: number = 220
): string {
    if (!rawText) return '';
    const cleaned = rawText.replace(/\s+/g, ' ').trim();
    if (!rawQuery || !rawQuery.trim()) return cleaned.slice(0, maxLength);

    const normQuery = normalizeSearchText(rawQuery);
    const tokens = tokenizeSearchQuery(normQuery);
    const normLower = normalizeSearchText(cleaned);

    let bestPos = normLower.indexOf(normQuery);
    if (bestPos === -1) {
        for (const token of tokens) {
            const idx = normLower.indexOf(token);
            if (idx !== -1 && (bestPos === -1 || idx < bestPos)) {
                bestPos = idx;
            }
        }
    }

    if (bestPos === -1) {
        return cleaned.slice(0, maxLength) + (cleaned.length > maxLength ? '...' : '');
    }

    // Approximate mapping back to original cleaned text index
    const ratio = cleaned.length / Math.max(1, normLower.length);
    const approxStart = Math.max(0, Math.floor(bestPos * ratio) - Math.floor(maxLength * 0.3));
    const slice = cleaned.slice(approxStart, approxStart + maxLength).trim();
    return `${approxStart > 0 ? '...' : ''}${slice}${approxStart + maxLength < cleaned.length ? '...' : ''}`;
}
