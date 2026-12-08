import { ExecutionProgressState, Language, ProcessingStepItem, ProcessingStepStatus, ResponseLanguage, ResponseMode, StoredFile } from '../types';

export function formatFileSizeReadable(bytes: number, lang: Language): string {
    if (!bytes || bytes <= 0) return lang === 'fa' ? 'کم‌حجم' : 'Small';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getResponseLanguageDisplay(rl: ResponseLanguage | undefined, lang: Language): string {
    const mapFa: Record<string, string> = {
        fa: 'فارسی آکادمیک',
        en: 'انگلیسی تخصصی',
        ar: 'عربی فصیح',
        fr: 'فرانسوی حقوقی',
        de: 'آلمانی حقوقی',
        es: 'اسپانیایی حقوقی',
        zh: 'چینی حقوقی',
    };
    const mapEn: Record<string, string> = {
        fa: 'Academic Persian',
        en: 'Academic English',
        ar: 'Classical Arabic',
        fr: 'Legal French',
        de: 'Legal German',
        es: 'Legal Spanish',
        zh: 'Legal Chinese',
    };
    const key = rl || 'fa';
    return lang === 'fa' ? (mapFa[key] || 'فارسی') : (mapEn[key] || 'English');
}

function extractPromptRequirements(prompt: string, lang: Language, files: File[], libraryCount: number, useOnlineSearch: boolean): string[] {
    const reqs: string[] = [];
    const cleaned = (prompt || '').trim();

    if (cleaned) {
        // Look for explicit numbered/bulleted clauses or meaningful sentences from the user's actual prompt
        const lines = cleaned
            .split(/\r?\n+/)
            .map(l => l.replace(/^[\s•\-*۰-۹0-9.)]+/, '').trim())
            .filter(l => l.length > 4);

        if (lines.length > 1) {
            for (const line of lines.slice(0, 3)) {
                reqs.push(line.length > 130 ? `${line.slice(0, 127)}...` : line);
            }
        } else {
            const firstLine = lines[0] || cleaned;
            reqs.push(firstLine.length > 160 ? `${firstLine.slice(0, 157)}...` : firstLine);
        }
    }

    if (files.length > 0) {
        const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);
        const sizeStr = formatFileSizeReadable(totalBytes, lang);
        reqs.push(
            lang === 'fa'
                ? `خوانش و تحلیل دقیق ${files.length} فایل پیوست (${sizeStr})`
                : `Read and extract content from ${files.length} attached file(s) (${sizeStr})`
        );
    }

    if (libraryCount > 0) {
        reqs.push(
            lang === 'fa'
                ? `تطبیق و استناد با ${libraryCount} منبع فعال در کتابخانه شخصی`
                : `Cross-reference ${libraryCount} active source(s) in Personal Library`
        );
    }

    if (useOnlineSearch) {
        reqs.push(
            lang === 'fa'
                ? 'جستجوی برخط Google Search در هسته جمینای ۴ برای آخرین قوانین، آرای وحدت رویه و منابع علمی'
                : 'Live Google Search grounding via Gemini 4 across statutes, precedents & scholarly web'
        );
    }

    reqs.push(
        lang === 'fa'
            ? 'تدوین تحلیلی در تراز دکتری با نگاشت مواد قانونی و استنادات مستند'
            : 'Formulate doctoral-level synthesis with verified statutory mapping & citations'
    );

    return reqs;
}

export interface BuildInitialProgressParams {
    lang: Language;
    prompt: string;
    files: File[];
    toolTitle: string;
    jurisdiction?: string;
    responseMode: ResponseMode;
    responseLanguage?: ResponseLanguage;
    useKnowledgeBase?: boolean;
    knowledgeBaseScope?: 'all' | 'part';
    selectedKnowledgeBaseFiles?: string[];
    knowledgeBaseFiles: StoredFile[];
    useOnlineSearch: boolean;
    isResearchAgent?: boolean;
}

export function createInitialProgressState(params: BuildInitialProgressParams): ExecutionProgressState {
    const {
        lang,
        prompt,
        files,
        toolTitle,
        jurisdiction = 'Iran',
        responseMode,
        responseLanguage = 'fa',
        useKnowledgeBase = true,
        knowledgeBaseScope = 'all',
        selectedKnowledgeBaseFiles,
        knowledgeBaseFiles,
        useOnlineSearch,
        isResearchAgent = false,
    } = params;

    const now = Date.now();
    const isFa = lang === 'fa';
    const jurisdictionLabel = jurisdiction === 'Iran'
        ? (isFa ? 'حقوق ایران' : 'Iranian Law')
        : jurisdiction;
    const responseModeLabel = responseMode === 'judicial'
        ? (isFa ? 'خردیار قضایی و رویه‌محور' : 'Judicial & Precedent Mode')
        : (isFa ? 'خردیار پژوهشی و دکترینال' : 'Academic & Doctrinal Mode');
    const respLangLabel = getResponseLanguageDisplay(responseLanguage, lang);

    // Determine real active library files
    let activeLibFiles = knowledgeBaseFiles.filter(f => f.isActive !== false && f.textContent);
    if (useKnowledgeBase === false) {
        activeLibFiles = [];
    } else if (knowledgeBaseScope === 'part' && selectedKnowledgeBaseFiles && selectedKnowledgeBaseFiles.length > 0) {
        const selectedSet = new Set(selectedKnowledgeBaseFiles);
        activeLibFiles = activeLibFiles.filter(f => selectedSet.has(f.name));
    }

    const totalAttachmentBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
    const totalAttachmentLabel = formatFileSizeReadable(totalAttachmentBytes, lang);

    const understandingSummary = isFa
        ? `من درخواست شما را دریافت و با دقت بررسی کردم. در چارچوب «${toolTitle}» (${jurisdictionLabel} • ${responseModeLabel})، این مأموریت با تمرکز بر محورهای زیر آماده می‌شود:`
        : `I have received and understood your request. Within "${toolTitle}" (${jurisdictionLabel} • ${responseModeLabel}), your response is being prepared around:`;

    const requirements = extractPromptRequirements(prompt, lang, files, activeLibFiles.length, useOnlineSearch);

    const steps: ProcessingStepItem[] = [
        {
            id: 'intent',
            title: isFa ? 'درک صورت مسأله و تثبیت چارچوب حقوقی' : 'Query Comprehension & Legal Framing',
            narrative: isFa
                ? `صورت مسأله دریافت و چارچوب تحلیلی بر مبنای «${jurisdictionLabel}» و زبان خروجی «${respLangLabel}» تنظیم شد.`
                : `Query parsed and analytical scope locked to "${jurisdictionLabel}" in ${respLangLabel}.`,
            detailBadge: `${jurisdictionLabel}`,
            status: 'completed',
            startedAt: now,
            completedAt: now,
        },
    ];

    if (files.length > 0) {
        const isHeavy = totalAttachmentBytes > 200 * 1024 || files.length > 1;
        steps.push({
            id: 'attachments',
            title: isFa ? 'خوانش و استخراج مستندات پیوست' : 'Reading & Extracting Attached Documents',
            narrative: isFa
                ? (isHeavy
                    ? `ابتدا باید فایل‌های پیوست (${totalAttachmentLabel}) را با دقت بخوانم تا ساختار، مواد و مباحث کلیدی آن‌ها استخراج شود...`
                    : `ابتدا فایل پیوست (${totalAttachmentLabel}) را می‌خوانم تا محتوای دقیق آن وارد تحلیل شود...`)
                : `Reading attached document(s) (${totalAttachmentLabel}) to extract full text and structure...`,
            detailBadge: isFa ? `${files.length} فایل • ${totalAttachmentLabel}` : `${files.length} file(s) • ${totalAttachmentLabel}`,
            subItems: files.map((f, idx) => ({
                id: `file-${idx}-${f.name}`,
                label: f.name,
                meta: formatFileSizeReadable(f.size, lang),
                status: 'pending' as ProcessingStepStatus,
            })),
            status: 'in-progress',
            startedAt: now,
        });
    }

    if (knowledgeBaseFiles.length > 0 || useKnowledgeBase !== false) {
        if (activeLibFiles.length > 0) {
            const visibleLibs = activeLibFiles.slice(0, 6).map((f, idx) => ({
                id: `lib-${idx}-${f.name}`,
                label: f.name,
                meta: f.textContent ? `${Math.round(f.textContent.length / 1000)}K ${isFa ? 'کاراکتر' : 'chars'}` : undefined,
                status: 'pending' as ProcessingStepStatus,
            }));
            if (activeLibFiles.length > 6) {
                visibleLibs.push({
                    id: 'lib-more',
                    label: isFa ? `و ${activeLibFiles.length - 6} منبع دیگر در کتابخانه شخصی` : `and ${activeLibFiles.length - 6} more sources in Personal Library`,
                    meta: undefined,
                    status: 'pending' as ProcessingStepStatus,
                });
            }
            steps.push({
                id: 'library',
                title: isFa ? 'بازخوانی و تطبیق منابع کتابخانه شخصی' : 'Consulting Personal Library Sources',
                narrative: isFa
                    ? `بررسی و استخراج شواهد از ${activeLibFiles.length} منبع معتبر فعال در کتابخانه شخصی شما...`
                    : `Cross-referencing ${activeLibFiles.length} active source(s) from your Personal Library...`,
                detailBadge: isFa ? `${activeLibFiles.length} منبع` : `${activeLibFiles.length} source(s)`,
                subItems: visibleLibs,
                status: files.length > 0 ? 'pending' : 'in-progress',
                startedAt: files.length > 0 ? undefined : now,
            });
        }
    }

    steps.push({
        id: 'routing',
        title: isFa ? 'اتصال به هسته Google Gemini 4 و جستجوی برخط' : 'Connecting Google Gemini 4 Engine & Live Search',
        narrative: isFa
            ? (useOnlineSearch
                ? 'فعال‌سازی کاوش برخط Google Search در موتور استدلال پیشرفته جمینای ۴ برای استناد دقیق...'
                : 'آماده‌سازی درگاه امن پردازش و مسیریابی به موتور استدلال جمینای ۴...')
            : (useOnlineSearch
                ? 'Enabling live Google Search grounding inside the Gemini 4 reasoning engine...'
                : 'Establishing secure AI gateway and routing to the Gemini 4 reasoning engine...'),
        detailBadge: useOnlineSearch ? (isFa ? 'کاوش برخط: Gemini Search' : 'Search: Gemini Grounding') : undefined,
        status: 'pending',
    });

    steps.push({
        id: 'reasoning',
        title: isFa
            ? (isResearchAgent ? 'اجرای زنجیره ممیزی و اعتبارسنجی عامل مختار' : 'تحلیل دکترینال، انطباق نصوص و اعتبارسنجی استنادات')
            : (isResearchAgent ? 'Autonomous Agent Audit & Verification Pipeline' : 'Doctrinal Analysis, Statutory Mapping & Verification'),
        narrative: isFa
            ? (isResearchAgent
                ? 'تجزیه مسأله، بازیابی سلسله‌مراتبی منابع، اجرای فیلتر ضد توهم (BVP) و کشف تعارضات...'
                : 'موشکافی ابعاد ماهوی و شکلی، نگاشت دقیق مواد قانونی، بررسی رویه قضایی و کنترل اصالت استنادات...')
            : (isResearchAgent
                ? 'Decomposing sub-questions, retrieving hierarchical evidence, running BVP anti-hallucination checks...'
                : 'Analyzing substantive & procedural layers, mapping statutory articles, reviewing precedents & verifying citations...'),
        status: 'pending',
    });

    steps.push({
        id: 'drafting',
        title: isFa ? 'تدوین و نگارش بلادرنگ پاسخ نهایی مستدل' : 'Drafting & Streaming Final Reasoned Response',
        narrative: isFa
            ? 'نگارش ساختاریافته پاسخ مستند و ارائه خط‌به‌خط متن به موازات تکمیل استدلال...'
            : 'Composing structured doctoral response and streaming content in real time...',
        status: 'pending',
    });

    return {
        startedAt: now,
        isFinished: false,
        understandingSummary,
        requirements,
        toolTitle,
        jurisdiction: jurisdictionLabel,
        responseLanguageLabel: respLangLabel,
        steps,
        draftedChars: 0,
        reasoningChars: 0,
    };
}

export function patchStep(
    prev: ExecutionProgressState,
    stepId: string,
    patch: Partial<ProcessingStepItem>
): ExecutionProgressState {
    const now = Date.now();
    return {
        ...prev,
        steps: prev.steps.map(step => {
            if (step.id !== stepId) return step;
            const nextStatus = patch.status ?? step.status;
            return {
                ...step,
                ...patch,
                startedAt: step.startedAt ?? (nextStatus === 'in-progress' || nextStatus === 'completed' ? now : undefined),
                completedAt: nextStatus === 'completed' ? (patch.completedAt ?? step.completedAt ?? now) : step.completedAt,
            };
        }),
    };
}

export function upsertProgressStep(
    prev: ExecutionProgressState,
    item: ProcessingStepItem,
    beforeStepId: string = 'routing'
): ExecutionProgressState {
    const exists = prev.steps.some(s => s.id === item.id);
    if (exists) {
        return patchStep(prev, item.id, item);
    }
    const idx = prev.steps.findIndex(s => s.id === beforeStepId);
    const nextSteps = [...prev.steps];
    if (idx >= 0) {
        nextSteps.splice(idx, 0, item);
    } else {
        nextSteps.push(item);
    }
    return {
        ...prev,
        steps: nextSteps,
    };
}

