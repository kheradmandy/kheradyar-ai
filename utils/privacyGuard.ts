const PRIVACY_MASKING_STORAGE_KEY = 'kheradyar_privacy_masking_enabled';

export interface PiiMaskReplacement {
    token: string;
    original: string;
    kind: 'national_id' | 'phone' | 'iban' | 'bank_card' | 'email' | 'docket';
}

export interface PiiMaskResult {
    maskedText: string;
    replacements: PiiMaskReplacement[];
    maskedCount: number;
}

export function isPrivacyMaskingEnabled(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return localStorage.getItem(PRIVACY_MASKING_STORAGE_KEY) === 'true';
    } catch {
        return false;
    }
}

export function setPrivacyMaskingEnabled(enabled: boolean): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(PRIVACY_MASKING_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
        // Ignore storage errors
    }
}

const toEnglishDigits = (s: string): string => {
    const fa = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    const ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    let out = s;
    for (let i = 0; i < 10; i++) {
        out = out.replace(new RegExp(fa[i], 'g'), String(i));
        out = out.replace(new RegExp(ar[i], 'g'), String(i));
    }
    return out;
};

const isValidIranianNationalCode = (raw: string): boolean => {
    const digits = toEnglishDigits(raw).replace(/\D/g, '');
    if (digits.length !== 10) return false;
    if (/^(\d)\1{9}$/.test(digits)) return false;
    const check = Number(digits[9]);
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        sum += Number(digits[i]) * (10 - i);
    }
    const rem = sum % 11;
    return (rem < 2 && check === rem) || (rem >= 2 && check === 11 - rem);
};

/**
 * Masks sensitive personal, banking, contact, and docket identifiers before sending text
 * to external cloud AI models, returning a reversible local map for browser-only restoration.
 */
export function maskSensitiveLegalIdentifiers(input: string): PiiMaskResult {
    if (!input || !input.trim()) {
        return { maskedText: input, replacements: [], maskedCount: 0 };
    }

    let maskedText = input;
    const replacements: PiiMaskReplacement[] = [];
    const seenOriginals = new Map<string, string>();
    const counters: Record<PiiMaskReplacement['kind'], number> = {
        iban: 0,
        bank_card: 0,
        email: 0,
        phone: 0,
        national_id: 0,
        docket: 0,
    };

    const labelsFa: Record<PiiMaskReplacement['kind'], string> = {
        iban: 'شماره_شبا',
        bank_card: 'شماره_کارت',
        email: 'ایمیل_محرمانه',
        phone: 'تلفن_محرمانه',
        national_id: 'کد_ملی',
        docket: 'شماره_پرونده_محرمانه',
    };

    const allocateToken = (original: string, kind: PiiMaskReplacement['kind']): string => {
        const existing = seenOriginals.get(original);
        if (existing) return existing;
        counters[kind] += 1;
        const token = `[${labelsFa[kind]}_${counters[kind]}]`;
        seenOriginals.set(original, token);
        replacements.push({ token, original, kind });
        return token;
    };

    // 1. Labeled Judicial Case / Docket Numbers (شماره پرونده / دادنامه / کلاسه / Case No.)
    maskedText = maskedText.replace(
        /((?:شماره\s*(?:پرونده|دادنامه|بایگانی|کلاسه)|کلاسه\s*پرونده|Case\s*(?:No\.?|Number)|Docket\s*(?:No\.?|Number))\s*[:：#]?\s*)([0-9۰-۹A-Za-z\/\-]{5,24})/gi,
        (_full, prefix, code) => `${prefix}${allocateToken(code, 'docket')}`
    );

    // 2. Sheba IBAN (IR + 24 digits)
    maskedText = maskedText.replace(/\bIR[0-9۰-۹]{24}\b/gi, match => allocateToken(match, 'iban'));

    // 3. 16-digit Bank Card Numbers (with optional hyphens or spaces)
    maskedText = maskedText.replace(/(?<![0-9۰-۹])[0-9۰-۹]{4}[-\s]?[0-9۰-۹]{4}[-\s]?[0-9۰-۹]{4}[-\s]?[0-9۰-۹]{4}(?![0-9۰-۹])/g, match =>
        allocateToken(match, 'bank_card')
    );

    // 4. Email addresses
    maskedText = maskedText.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, match =>
        allocateToken(match, 'email')
    );

    // 5. Iranian Mobile Numbers (+989..., 00989..., 09...)
    maskedText = maskedText.replace(/(?:\+98|0098|0)9[0-9۰-۹]{9}\b/g, match =>
        allocateToken(match, 'phone')
    );

    // 6. Iranian 10-digit National IDs (only verified check-digit national codes)
    maskedText = maskedText.replace(/(?<![0-9۰-۹])[0-9۰-۹]{10}(?![0-9۰-۹])/g, match => {
        if (isValidIranianNationalCode(match)) {
            return allocateToken(match, 'national_id');
        }
        return match;
    });

    return {
        maskedText,
        replacements,
        maskedCount: replacements.length,
    };
}

export function unmaskSensitiveLegalIdentifiers(text: string, replacements: PiiMaskReplacement[]): string {
    if (!text || !replacements || replacements.length === 0) return text;
    let output = text;
    for (const item of replacements) {
        output = output.split(item.token).join(item.original);
    }
    return output;
}
