/**
 * KheradYar AI — Official Flagship Google Gemini Model Catalog & Intelligent Routing
 * منحصراً بر پایه برترین نسخه‌های هوش مصنوعی Google Gemini (جمینای ۴ هیدروژن)
 */

export type AIModelFamily = 'gemini';

export interface AIModelDefinition {
  id: string;
  name: string;
  family: AIModelFamily;
  provider: string;
  version: string;
  badgeFa: string;
  badgeEn: string;
  contextWindow: string;
  speed: 'ultra-fast' | 'fast' | 'balanced' | 'deep-thinking';
  reasoningDepth: number; // 1 to 5
  descriptionFa: string;
  descriptionEn: string;
  strengthsFa: string[];
  strengthsEn: string[];
  bestForFa: string;
  bestForEn: string;
  isDefault?: boolean;
  engineType: 'cloud';
}

export const AI_MODELS_CATALOG: AIModelDefinition[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen (پرچمدار پیش‌فرض - استدلال دکتری عمیق High)',
    family: 'gemini',
    provider: 'Google DeepMind',
    version: 'Gemini 4 Hydrogen (Thinking HIGH)',
    badgeFa: 'برترین نسخه پایدار جمینای | ویژه اساتید، قضات و وکلای عالی‌رتبه | کانتکست ۱ میلیون توکن',
    badgeEn: 'Flagship Google Gemini | Tailored for Professors, Judges & Senior Counsel | 1M Context',
    contextWindow: '۱,۰۰۰,۰۰۰ توکن (بیش از ۳,۰۰۰ صفحه سند و کتاب)',
    speed: 'fast',
    reasoningDepth: 5,
    descriptionFa:
      'نسخه پرچمدار رسمی خِرَدیار بر پایه Google Gemini 4 Hydrogen با سطح تفکر عمیق (Thinking HIGH)، جستجوی زنده مستند، کانتکست میلیونی برای پرونده‌ها و کتابخانه شخصی، و نگارش استوار در تراز اساتید دانشگاه، قضات و وکلای پایه یک.',
    descriptionEn:
      'Official flagship Gemini 4 Hydrogen engine featuring High Thinking depth, live grounding, 1M context for complex dossiers and personal legal libraries, and scholarly drafting built for professors, judges, and senior attorneys.',
    strengthsFa: [
      'پاسخ‌های عمیق، دقیق و مستند در تراز اساتید دانشگاه، قضات و وکلای عالی‌رتبه',
      'انطباق صددرصدی با پروتکل منع اختصار و پاورقی طلایی ۴ خطی ضد توهم',
      'تفکر استدلالی عمیق (Thinking HIGH) بدون خطای تطبیق مواد قانونی',
      'پنجره کانتکست میلیونی برای تحلیل همزمان کتب دکترین، لوایح و پرونده‌های حجیم',
      'پشتیبانی بومی از جستجوی زنده قوانین و آرای وحدت رویه دیوان عالی کشور'
    ],
    strengthsEn: [
      'Deep, authoritative synthesis tailored for professors, judges, and high-ranking attorneys',
      'Strict adherence to Anti-Brevity Doctoral Protocol & 4-line Golden Pattern verification',
      'Adaptive High Thinking architectural precision across statutory norms',
      '1M context window for voluminous PDF libraries and appellate records',
      'Native Google Search grounding for live legislative and judicial updates'
    ],
    bestForFa: 'تمامی پژوهش‌های حقوقی، تحلیل پرونده‌ها، آرای قضایی، لوایح، قراردادها، مقالات علمی و کتابخانه شخصی',
    bestForEn: 'Doctoral legal research, judicial analysis, briefs, contracts, and personal library synthesis',
    isDefault: true,
    engineType: 'cloud'
  },
  {
    id: 'gemini-4-hydrogen-xhigh',
    name: 'Gemini 4 Hydrogen X-High (اوج تفکر فوق‌عمیق و عامل خودمختار)',
    family: 'gemini',
    provider: 'Google DeepMind',
    version: 'Gemini 4 Hydrogen (Thinking XHIGH)',
    badgeFa: 'حداکثر توان استدلال جمینای ۴ (X-High) | عامل خودمختار و پرونده‌های بغرنج',
    badgeEn: 'Peak Gemini 4 Reasoning (X-High) | Autonomous Agent & Complex Litigation',
    contextWindow: '۱,۰۰۰,۰۰۰+ توکن',
    speed: 'deep-thinking',
    reasoningDepth: 5,
    descriptionFa:
      'عمیق‌ترین سطح استدلال پرچمدار Google Gemini 4 با تفکر ممتد فوق‌بالا (Thinking XHIGH) برای عامل‌های خودمختار، نقد دیالکتیکی، تعارض غامض قوانین، داوری بین‌المللی و دفاعیات دیوان عالی کشور.',
    descriptionEn:
      'Maximum Thinking X-High tier of Google Gemini 4 Hydrogen dedicated to autonomous multi-stage agents, dialectical critique, conflict of laws, international arbitration, and Supreme Court advocacy.',
    strengthsFa: [
      'حداکثر عمق زنجیره استدلال منطقی و حقوقی (Thinking XHIGH)',
      'بهینه برای عامل خودمختار ۶مرحله‌ای و حسابرسی چندگانه مستندات',
      'کالبدشکافی دیالکتیکی تز/آنتی‌تز/سنتز و کشف رخنه‌های آرای بدوی و تجدیدنظر',
      'تسلط کامل بر حقوق تطبیقی و داوری تجاری بین‌الملل بدون خلط نظام‌های حقوقی'
    ],
    strengthsEn: [
      'Maximum extended Chain-of-Thought legal reasoning (Thinking XHIGH)',
      'Dedicated to the 6-stage Autonomous Research Agent and audit-trail synthesis',
      'Adversarial dialectical stress-testing and appellate error detection',
      'Strict separation of primary vs. comparative jurisdictions in cross-border law'
    ],
    bestForFa: 'عامل خودمختار پژوهشگر، دیوان عالی، حقوق تطبیقی، داوری بین‌الملل، تعارض ادله و آزمون دکتری',
    bestForEn: 'Autonomous research agent, Supreme Court cassation, comparative law, arbitration, and doctoral exams',
    engineType: 'cloud'
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash-Lite (پردازش آنی و وظایف کمکی سریع)',
    family: 'gemini',
    provider: 'Google DeepMind',
    version: 'Gemini 3.1 Flash-Lite',
    badgeFa: 'سرعت فوق‌العاده برای پردازش‌های جانبی، عنوان‌گذاری و دسته‌بندی',
    badgeEn: 'Ultra-Fast Auxiliary Processing, Classification & Triage',
    contextWindow: '۱,۰۰۰,۰۰۰ توکن',
    speed: 'ultra-fast',
    reasoningDepth: 4,
    descriptionFa:
      'مدل سریع خانواده جمینای برای محاسبات آنی مواعد شکلی دادرسی، پایش سریع اسناد و پردازش‌های کمکی همزمان (در پاسخ‌های تحلیلی و دکتری، جمینای ۴ به‌صورت خودکار به‌کار گرفته می‌شود).',
    descriptionEn:
      'High-speed Gemini helper tier for procedural deadline lookups, rapid triage, and auxiliary metadata operations.',
    strengthsFa: [
      'کمترین تأخیر در استخراج فهرست موضوعات و طبقه‌بندی اولیه پرونده‌ها',
      'پایش سریع فایل‌های بارگذاری‌شده در کتابخانه شخصی',
      'هماهنگ با ساختار امن و یکپارچه درگاه Google Gemini'
    ],
    strengthsEn: [
      'Lowest latency for rapid triage and preliminary document indexing',
      'Fast screening across uploaded personal library sources',
      'Seamless unified routing through the secure Google Gemini gateway'
    ],
    bestForFa: 'دسته‌بندی فوری اسناد، مواعد شکلی سریع و پیش‌پردازش فایل‌ها',
    bestForEn: 'Instant triage, procedural timelines, and rapid preliminary indexing',
    engineType: 'cloud'
  }
];

export const MODEL_FAMILIES: { id: AIModelFamily | 'all'; labelFa: string; labelEn: string; icon: string }[] = [
  { id: 'all', labelFa: 'همه نسخه‌های رسمی Gemini', labelEn: 'All Official Gemini Tiers', icon: '💎' },
  { id: 'gemini', labelFa: 'جمینای پرچمدار (Gemini 4)', labelEn: 'Flagship Gemini 4', icon: '✨' }
];

const MODEL_ID_SET = new Set(AI_MODELS_CATALOG.map((m) => m.id));

/**
 * Normalizes any legacy or non-Gemini model identifier strictly onto the best flagship Google Gemini model.
 */
export function normalizeToGeminiModelId(modelId?: string): string {
  const id = (modelId || '').trim().toLowerCase();
  if (id && MODEL_ID_SET.has(id)) {
    return id;
  }
  if (
    id.includes('xhigh') ||
    id.includes('o3') ||
    id.includes('o1') ||
    id.includes('reasoner') ||
    id.includes('r1') ||
    id.includes('thinking')
  ) {
    return 'gemini-4-hydrogen-xhigh';
  }
  if (id.includes('flash-lite') || id.includes('3.1-flash-lite')) {
    return 'gemini-3.1-flash-lite';
  }
  return 'gemini-4-hydrogen';
}

export function getAIModelById(modelId?: string): AIModelDefinition {
  const normalizedId = normalizeToGeminiModelId(modelId);
  return AI_MODELS_CATALOG.find((m) => m.id === normalizedId) || AI_MODELS_CATALOG[0];
}

/**
 * Intelligent Real-Time Gemini Recommendation Engine
 * Automatically selects between Gemini 4 Hydrogen (High Thinking) and Gemini 4 Hydrogen X-High (Deepest Reasoning).
 */
export function recommendModelForQuery(
  query: string,
  activeToolKey?: string,
  _isOffline?: boolean
): {
  recommendedModel: AIModelDefinition;
  reasonFa: string;
  reasonEn: string;
  matchCategoryFa: string;
} {
  const q = (query || '').toLowerCase().trim();

  const isDeepXHigh =
    activeToolKey === 'dialecticalReasoning' ||
    activeToolKey === 'comparativeAnalysis' ||
    activeToolKey === 'internationalTrade' ||
    activeToolKey === 'legislativeIntentAnalysis' ||
    activeToolKey === 'automationAgents' ||
    activeToolKey === 'peerReview' ||
    activeToolKey === 'deepExamDesigner' ||
    activeToolKey === 'citationVerifier' ||
    q.includes('دیالکتیک') ||
    q.includes('تعارض قوانین') ||
    q.includes('حقوق تطبیقی') ||
    q.includes('دیوان عالی') ||
    q.includes('فرجام') ||
    q.includes('اعاده دادرسی') ||
    q.includes('داوری') ||
    q.includes('آزمون دکتری') ||
    q.includes('استدلال عمیق') ||
    q.includes('مقاله علمی') ||
    q.includes('دکتری') ||
    q.includes('قاضی') ||
    q.includes('رای وحدت رویه');

  if (isDeepXHigh) {
    const xhigh = getAIModelById('gemini-4-hydrogen-xhigh');
    return {
      recommendedModel: xhigh,
      reasonFa:
        'برای تحلیل فوق‌عمیق در تراز اساتید دانشگاه، قضات و وکلای عالی‌رتبه و اجرای ابزارهای تحلیلی پیچیده، برترین سطح تفکر جمینای یعنی Gemini 4 Hydrogen X-High فعال گردید.',
      reasonEn:
        'Activated peak Google Gemini 4 Hydrogen X-High reasoning for doctoral synthesis, appellate critique, and comparative jurisprudence.',
      matchCategoryFa: 'اوج تفکر استدلالی Gemini 4 X-High'
    };
  }

  const defaultModel = getAIModelById('gemini-4-hydrogen');
  return {
    recommendedModel: defaultModel,
    reasonFa:
      'مدل پرچمدار رسمی خِرَدیار (Google Gemini 4 Hydrogen - Thinking HIGH): بهینه برای پاسخ‌های دقیق، عمیق و کاملاً مستند ویژه اساتید، قضات و وکلای دادگستری.',
    reasonEn:
      'Official flagship KheradYar engine (Google Gemini 4 Hydrogen - High Thinking): optimal for deep, authoritative, doctoral-standard legal synthesis.',
    matchCategoryFa: 'پرچمدار رسمی جمینای ۴ (استدلال دکتری High)'
  };
}

export const recommendAIModelForTask = recommendModelForQuery;
