import type {
    MatterVault,
    VaultDocument,
    ReviewTable,
    LegalPlaybook,
    MatterMemoryProfile,
    LegalWorkflowDefinition,
    WorkflowExecutionRun,
    ContractRedlineReport,
    CommandCenterAuditEntry,
    Language,
} from '../types';
import { generateUUID } from '../utils/uuid';

const DB_NAME = 'KheradYarEnterpriseDB';
const DB_VERSION = 1;

const STORES = {
    vaults: 'vaults',
    vaultDocs: 'vault_documents',
    reviewTables: 'review_tables',
    playbooks: 'playbooks',
    memories: 'matter_memories',
    workflows: 'workflows',
    workflowRuns: 'workflow_runs',
    redlineReports: 'redline_reports',
    auditLog: 'command_audit_log',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function ensureEnterpriseStores(db: IDBDatabase): void {
    const createStore = (name: string, idxFields: string[] = ['userId']) => {
        if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath: 'id' });
            for (const idx of idxFields) {
                store.createIndex(idx, idx, { unique: false });
            }
        }
    };
    createStore(STORES.vaults, ['userId']);
    createStore(STORES.vaultDocs, ['userId', 'vaultId']);
    createStore(STORES.reviewTables, ['userId', 'vaultId']);
    createStore(STORES.playbooks, ['userId']);
    createStore(STORES.memories, ['userId', 'vaultId']);
    createStore(STORES.workflows, ['userId']);
    createStore(STORES.workflowRuns, ['userId', 'workflowId']);
    createStore(STORES.redlineReports, ['userId', 'vaultId']);
    createStore(STORES.auditLog, ['userId', 'vaultId']);
}

function openEnterpriseDBWithVersion(version?: number): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = version !== undefined ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME);
        req.onupgradeneeded = () => {
            ensureEnterpriseStores(req.result);
        };
        req.onsuccess = () => {
            const db = req.result;
            db.onversionchange = () => {
                db.close();
                dbPromise = null;
            };
            const missingStore = Object.values(STORES).some((s) => !db.objectStoreNames.contains(s));
            if (missingStore) {
                const nextVer = db.version + 1;
                db.close();
                openEnterpriseDBWithVersion(nextVer).then(resolve, reject);
                return;
            }
            resolve(db);
        };
        req.onerror = () => {
            const err = req.error;
            if (version !== undefined && err?.name === 'VersionError') {
                openEnterpriseDBWithVersion(undefined).then(resolve, reject);
                return;
            }
            dbPromise = null;
            reject(err);
        };
    });
}

function openEnterpriseDB(): Promise<IDBDatabase> {
    if (dbPromise) return dbPromise;
    dbPromise = openEnterpriseDBWithVersion(DB_VERSION);
    return dbPromise;
}

async function getAllByUser<T extends { userId?: string }>(storeName: string, userId: string): Promise<T[]> {
    if (!userId) return [];
    const db = await openEnterpriseDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        if (store.indexNames.contains('userId')) {
            const req = store.index('userId').getAll(userId);
            req.onsuccess = () => resolve((req.result as T[]) || []);
            req.onerror = () => reject(req.error);
        } else {
            const req = store.getAll();
            req.onsuccess = () => {
                const rows = (req.result as T[]) || [];
                resolve(rows.filter((r) => r.userId === userId));
            };
            req.onerror = () => reject(req.error);
        }
    });
}

async function putRecord<T>(storeName: string, record: T): Promise<void> {
    const db = await openEnterpriseDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

async function deleteRecord(storeName: string, id: string): Promise<void> {
    const db = await openEnterpriseDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// --- AUDIT LOGGING ---
export async function appendCommandAudit(entry: Omit<CommandCenterAuditEntry, 'id' | 'timestamp'>): Promise<CommandCenterAuditEntry> {
    const full: CommandCenterAuditEntry = {
        ...entry,
        id: generateUUID(),
        timestamp: Date.now(),
    };
    await putRecord(STORES.auditLog, full);
    return full;
}

export async function listCommandAudits(userId: string): Promise<CommandCenterAuditEntry[]> {
    const items = await getAllByUser<CommandCenterAuditEntry>(STORES.auditLog, userId);
    return items.sort((a, b) => b.timestamp - a.timestamp);
}

// --- MATTER VAULTS ---
export async function listMatterVaults(userId: string): Promise<MatterVault[]> {
    const list = await getAllByUser<MatterVault>(STORES.vaults, userId);
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveMatterVault(vault: MatterVault): Promise<void> {
    await putRecord(STORES.vaults, { ...vault, updatedAt: Date.now() });
}

export async function deleteMatterVault(vaultId: string, userId: string): Promise<void> {
    const docs = await listVaultDocuments(userId, vaultId);
    for (const d of docs) await deleteRecord(STORES.vaultDocs, d.id);
    const tables = await listReviewTables(userId, vaultId);
    for (const t of tables) await deleteRecord(STORES.reviewTables, t.id);
    const memories = await listMatterMemories(userId);
    for (const m of memories) {
        if (m.vaultId === vaultId) await deleteRecord(STORES.memories, m.id);
    }
    const redlines = await listRedlineReports(userId, vaultId);
    for (const r of redlines) await deleteRecord(STORES.redlineReports, r.id);
    await deleteRecord(STORES.vaults, vaultId);
}

// --- VAULT DOCUMENTS ---
export async function listVaultDocuments(userId: string, vaultId?: string): Promise<VaultDocument[]> {
    const all = await getAllByUser<VaultDocument>(STORES.vaultDocs, userId);
    const filtered = vaultId ? all.filter((d) => d.vaultId === vaultId) : all;
    return filtered.sort((a, b) => b.indexedAt - a.indexedAt);
}

export async function saveVaultDocument(doc: VaultDocument): Promise<void> {
    await putRecord(STORES.vaultDocs, doc);
}

export async function deleteVaultDocument(docId: string): Promise<void> {
    await deleteRecord(STORES.vaultDocs, docId);
}

// --- REVIEW TABLES ---
export async function listReviewTables(userId: string, vaultId?: string): Promise<ReviewTable[]> {
    const all = await getAllByUser<ReviewTable>(STORES.reviewTables, userId);
    const filtered = vaultId ? all.filter((t) => t.vaultId === vaultId) : all;
    return filtered.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveReviewTable(table: ReviewTable): Promise<void> {
    await putRecord(STORES.reviewTables, { ...table, updatedAt: Date.now() });
}

export async function deleteReviewTable(tableId: string): Promise<void> {
    await deleteRecord(STORES.reviewTables, tableId);
}

// --- PLAYBOOKS & MATTER MEMORY ---
export function getBuiltInPlaybooks(userId: string, lang: Language, jurisdiction: string): LegalPlaybook[] {
    const now = Date.now();
    const isFa = lang === 'fa';
    return [
        {
            id: `builtin-academic-journal-std-${userId}`,
            userId,
            modeScope: 'academic',
            name: isFa
                ? 'شیوه‌نامه استاندارد علمی-پژوهشی، الگوی پاورقی طلایی و منع توهم'
                : 'Scholarly Law Review, Golden Pattern Citation & Zero-Hallucination Standard',
            description: isFa
                ? 'ممیزی اصالت استنادات علمی و تقنینی، انسجام روش‌شناختی، تفکیک قلمرو اصلی از تطبیقی و تطبیق با شیوه‌نامه‌های ISC / OSCOLA / Bluebook.'
                : 'Audits source authenticity, statutory currency, doctrinal originality, primary-vs-comparative isolation, and OSCOLA/Bluebook formatting.',
            jurisdiction,
            partyRoleDefault: 'neutral_arbitrator',
            isBuiltIn: true,
            createdAt: now + 2,
            updatedAt: now + 2,
            rules: [
                {
                    id: 'acad-rule-zero-hallucination',
                    clauseCategory: isFa ? 'صحت استناد و ممنوعیت منبع‌سازی فرضی' : 'Source Authenticity & Zero Fabricated Citations',
                    standardPosition: isFa
                        ? 'هر استناد قانونی یا علمی باید متکی به نص معتبر یا اثر منتشرشده واقعی با تفکیک مرز داده مستند از استنباط پژوهشی باشد.'
                        : 'Every cited statute, precedent, and treatise must map to verifiable real-world authorities without fabricated pages or ISBNs.',
                    redLine: isFa
                        ? 'ذکر شماره صفحه، شماره فصل کتاب یا دادنامه بدون احراز قطعی ۱۰۰٪ و خلط استنباط مدل با نص کتاب ممنوع است.'
                        : 'Fabricating chapter titles, unverified page numbers, ISBNs, or blending AI inference with cited quotes is strictly prohibited.',
                    fallbackPosition: isFa
                        ? 'در نبود شماره صفحه، استناد به مشخصات کلان اثر و ماده قانونی دقیق جایگزین شود.'
                        : 'Limit reference to verified author, work title, publisher/statute article, and year.',
                    severity: 'critical',
                },
                {
                    id: 'acad-rule-comparative-boundary',
                    clauseCategory: isFa ? 'تفکیک قلمرو حقوقی اصلی از نظام‌های تطبیقی' : 'Jurisdictional Boundary Isolation (Domestic vs. Comparative)',
                    standardPosition: isFa
                        ? 'مبنای تحلیل قلمرو حقوقی اصلی است و نظام خارجی صرفاً در بند مستقل تطبیقی بدون خلط مفاهیم بررسی می‌شود.'
                        : 'Anchor core analysis in the governing jurisdiction; isolate comparative traditions in dedicated comparative sections.',
                    redLine: isFa
                        ? 'تلفیق ناهمگون اصطلاحات کامن‌لا یا فقه در استنتاج حقوق موضوعه داخلی بدون تبیین نهاد معادل ممنوع است.'
                        : 'Conflating Common Law remedies or foreign doctrines directly into domestic statutory doctrine.',
                    fallbackPosition: isFa
                        ? 'ارائه جدول وجوه اشتراک، افتراق و چالش بومی‌سازی برای هر نهاد تطبیقی.'
                        : 'Present explicit convergence/divergence matrix noting structural transplants.',
                    severity: 'high',
                },
                {
                    id: 'acad-rule-doctoral-depth',
                    clauseCategory: isFa ? 'عمق استدلال دکترینال و نقد رویه' : 'Doctoral Depth & Dialectical Originality',
                    standardPosition: isFa
                        ? 'نقد عمیق نظریات متعارض اساتید، تحلیل آرای وحدت رویه و ارائه نوآوری علمی مستند.'
                        : 'Engage competing doctrinal schools dialectically, critique Supreme Court jurisprudence, and articulate original value.',
                    redLine: isFa
                        ? 'کلی‌گویی سطحی، تکرار بدیهیات کتاب‌های درسی یا حذف نقد دکترینال.'
                        : 'Superficial textbook summaries lacking doctrinal tension or original thesis.',
                    fallbackPosition: isFa
                        ? 'افزودن بند مستقل «استنباط علمی و زوایای پنهان مسأله» در پایان مبحث.'
                        : 'Append structured doctrinal critique & de lege ferenda reform section.',
                    severity: 'high',
                },
            ],
        },
        {
            id: `builtin-commercial-playbook-${userId}`,
            userId,
            modeScope: 'judicial',
            name: isFa
                ? 'کتابچه معیارهای استاندارد قراردادهای تجاری و سرمایه‌گذاری'
                : 'Enterprise Commercial & M&A Contract Playbook',
            description: isFa
                ? 'موازین خط قرمز سقف مسئولیت، تغییر کنترل، فورس ماژور، داوری و محرمانگی برای دفاع از موکل.'
                : 'Standard positions, red lines & fallback clauses for liability cap, CoC, termination, governing law, and IP indemnity.',
            jurisdiction,
            partyRoleDefault: 'first_party',
            isBuiltIn: true,
            createdAt: now,
            updatedAt: now,
            rules: [
                {
                    id: 'rule-liability-cap',
                    clauseCategory: isFa ? 'سقف مسئولیت مدنی و خسارات تبعی' : 'Limitation of Liability & Consequential Damages',
                    standardPosition: isFa
                        ? 'سقف مسئولیت قراردادی محدود به کل مبالغ پرداختی ۱۲ ماه اخیر؛ معافیت متقابل از خسارات غیرمستقیم و عدم‌النفع.'
                        : 'Aggregate liability capped at 12 months fees paid; mutual waiver of consequential and indirect damages.',
                    redLine: isFa
                        ? 'پذیرش مسئولیت نامحدود (Unlimited Liability) یا جبران خسارت عدم‌النفع بدون سقف پولی ممنوع است.'
                        : 'Uncapped liability for general breach or unilateral indemnity for indirect loss is strictly prohibited.',
                    fallbackPosition: isFa
                        ? 'افزایش سقف تا ۲ برابر مبلغ کل قرارداد صرفاً برای نقض محرمانگی و مالکیت فکری (Super-Cap).'
                        : 'Super-cap at 2x contract value strictly limited to IP infringement and confidentiality breaches.',
                    severity: 'critical',
                },
                {
                    id: 'rule-termination',
                    clauseCategory: isFa ? 'شرایط فسخ، اقاله و اخطار قبلی' : 'Termination for Convenience & Cure Period',
                    standardPosition: isFa
                        ? 'فسخ یک‌طرفه بدون علت منوط به اخطار کتبی ۶۰ روزه؛ مهلت ۳۰ روزه رفع نقض (Cure Period) پیش از فسخ به‌علت تخلف.'
                        : 'Termination for convenience requires 60 days prior written notice; 30-day cure period for material breach.',
                    redLine: isFa
                        ? 'حق فسخ آنی و بدون اخطار و بدون مهلت رفع تخلف برای طرف مقابل بدون پرداخت هزینه کارهای انجام‌شده ممنوع است.'
                        : 'Immediate termination without cause or without payment for completed milestones is a red line.',
                    fallbackPosition: isFa
                        ? 'مهلت رفع نقض ۱۵ روزه و پرداخت خسارت منصفانه معادل هزینه تعهدات غیرقابل بازگشت.'
                        : '15-day cure window plus reimbursement of committed non-cancellable costs.',
                    severity: 'high',
                },
                {
                    id: 'rule-dispute-law',
                    clauseCategory: isFa ? 'قانون حاکم و مرجع حل اختلاف / داوری' : 'Governing Law & Arbitration / Venue',
                    standardPosition: isFa
                        ? 'حاکمیت قوانین قلمرو منتخب؛ حل اختلاف از طریق داوری نهادی سه‌نفره پس از ۳۰ روز مذاکره دوستانه.'
                        : 'Governing law matches selected jurisdiction; 30-day good-faith escalation followed by 3-arbitrator institutional arbitration.',
                    redLine: isFa
                        ? 'ارجاع به دادگاه‌های خارجی یک‌جانبه طرف مقابل یا سلب حق اعتراض به رأی داوری خارج از قواعد آمره ممنوع است.'
                        : 'Exclusive foreign jurisdiction favoring counterparty or waiver of mandatory statutory due-process review.',
                    fallbackPosition: isFa
                        ? 'داوری در مرکز داوری اتاق بازرگانی یا دادگاه صلاحیت‌دار محل اجرای اصلی تعهد.'
                        : 'Neutral institutional arbitration seated at primary place of performance.',
                    severity: 'high',
                },
                {
                    id: 'rule-force-majeure',
                    clauseCategory: isFa ? 'قوه قاهره (فورس ماژور) و تغییر شرایط' : 'Force Majeure & Hardship (Change in Circumstances)',
                    standardPosition: isFa
                        ? 'تعلیق متقابل تعهدات در حوادث غیرمترقبه خارجی غیرقابل دفع؛ حق فسخ بدون جریمه پس از تداوم بیش از ۹۰ روز.'
                        : 'Mutual suspension during unforeseen external events; penalty-free termination if lasting over 90 days.',
                    redLine: isFa
                        ? 'تکلیف یک‌جانبه متعهد به جبران خسارت یا پرداخت وجه التزام تأخیر در زمان فورس ماژور یا تحریم قاهر.'
                        : 'Requiring liquidated damages or strict performance during verified Force Majeure events.',
                    fallbackPosition: isFa
                        ? 'کاهش دوره تداوم به ۶۰ روز و مذاکره اجباری تعدیل قیمت در صورت اختلال زنجیره تأمین.'
                        : '60-day threshold with mandatory good-faith commercial renegotiation.',
                    severity: 'medium',
                },
            ],
        },
        {
            id: `builtin-litigation-defense-${userId}`,
            userId,
            modeScope: 'judicial',
            name: isFa
                ? 'کتابچه معیارهای ممیزی آیین دادرسی و دفاع قضایی (شکلی و ماهوی)'
                : 'Litigation Defense & Procedural Audit Playbook',
            description: isFa
                ? 'کنترل ایرادات شکلی، مرور زمان، اهلیت، صلاحیت و تناقض ادله پیش از تقدیم لایحه یا قرارداد.'
                : 'Checks jurisdiction, standing, limitation periods, evidentiary burden, and contradiction traps.',
            jurisdiction,
            partyRoleDefault: 'first_party',
            isBuiltIn: true,
            createdAt: now,
            updatedAt: now,
            rules: [
                {
                    id: 'rule-jurisdiction-standing',
                    clauseCategory: isFa ? 'صلاحیت ذاتی/محلی و سمت قانونی' : 'Subject-Matter Jurisdiction & Legal Standing',
                    standardPosition: isFa
                        ? 'احراز دقیق سمت، ذی‌نفعی و صلاحیت مرجع رسیدگی‌کننده مستند به قانون آیین دادرسی حاکم.'
                        : 'Verify capacity, legal interest (standing), and statutory competence of forum.',
                    redLine: isFa
                        ? 'پذیرش صلاحیت یا اقرار ضمنی در مرجع فاقد صلاحیت ذاتی یا بدون وکالت‌نامه معتبر.'
                        : 'Waiving jurisdictional defenses or admitting standing without documentary proof.',
                    fallbackPosition: isFa
                        ? 'طرح ایراد شکلی در اولین جلسه دادرسی هم‌زمان با دفاع ماهوی احتیاطی.'
                        : 'Plead procedural objection in limine alongside alternative substantive defenses.',
                    severity: 'critical',
                },
                {
                    id: 'rule-liquidated-damages',
                    clauseCategory: isFa ? 'وجه التزام، خسارت تأخیر تأدیه و شرط جزا' : 'Liquidated Damages & Delay Penalties',
                    standardPosition: isFa
                        ? 'تناسب وجه التزام با خسارت واقعی و رعایت قواعد آمره نرخ تأخیر و تعدیل قضایی.'
                        : 'Proportionate pre-estimated damages aligned with statutory interest caps and mandatory law.',
                    redLine: isFa
                        ? 'شرط جمع هم‌زمان اصل تعهد، خسارت تأخیر و وجه التزام غیرمتعارف مغایر نظم عمومی.'
                        : 'Cumulative enforcement of primary performance plus punitive unconscionable daily penalties.',
                    fallbackPosition: isFa
                        ? 'تعدیل وجه التزام به میزان شاخص رسمی تورم یا سقف ۱۰٪ ارزش تعهد انجام‌نشده.'
                        : 'Cap penalty at official CPI index or 10% of undelivered portion value.',
                    severity: 'high',
                },
            ],
        },
    ];
}

export async function listPlaybooks(
    userId: string,
    lang: Language,
    jurisdiction: string,
    responseMode?: 'academic' | 'judicial'
): Promise<LegalPlaybook[]> {
    const saved = await getAllByUser<LegalPlaybook>(STORES.playbooks, userId);
    const builtIns = getBuiltInPlaybooks(userId, lang, jurisdiction).filter(
        (b) => !responseMode || !b.modeScope || b.modeScope === 'all' || b.modeScope === responseMode
    );
    const savedIds = new Set(saved.map((p) => p.id));
    const merged = [...saved, ...builtIns.filter((b) => !savedIds.has(b.id))];
    return merged.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function savePlaybook(pb: LegalPlaybook): Promise<void> {
    await putRecord(STORES.playbooks, { ...pb, updatedAt: Date.now() });
}

export async function deletePlaybook(playbookId: string): Promise<void> {
    await deleteRecord(STORES.playbooks, playbookId);
}

export async function listMatterMemories(userId: string): Promise<MatterMemoryProfile[]> {
    const items = await getAllByUser<MatterMemoryProfile>(STORES.memories, userId);
    return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveMatterMemory(mem: MatterMemoryProfile): Promise<void> {
    await putRecord(STORES.memories, { ...mem, updatedAt: Date.now() });
}

export async function listRedlineReports(userId: string, vaultId?: string): Promise<ContractRedlineReport[]> {
    const all = await getAllByUser<ContractRedlineReport>(STORES.redlineReports, userId);
    const filtered = vaultId ? all.filter((r) => r.vaultId === vaultId) : all;
    return filtered.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveRedlineReport(report: ContractRedlineReport): Promise<void> {
    await putRecord(STORES.redlineReports, report);
}

// --- WORKFLOWS & EXECUTION RUNS ---
export function getBuiltInWorkflows(userId: string, lang: Language): LegalWorkflowDefinition[] {
    const now = Date.now();
    const isFa = lang === 'fa';
    return [
        {
            id: `builtin-wf-academic-slr-${userId}`,
            userId,
            modeScope: 'academic',
            name: isFa
                ? 'جریان کار مرور نظام‌مند ادبیات تحقیق (SLR) و تدوین فصل کتاب / مقاله دکتری'
                : 'Systematic Literature Review (SLR) & Doctoral Paper Synthesis Workflow',
            description: isFa
                ? 'استخراج نظریات اساتید و نصوص قانونی از کتب و مقالات، کشف شکاف پژوهشی با شاخه شرطی، و تدوین فصل کتاب یا مقاله مستند با پاورقی الگوی طلایی.'
                : 'Extracts doctrinal theses and statutes across Vault sources, branches on research gaps, and drafts an academic manuscript with Golden Pattern footnotes.',
            category: 'research_literature',
            isBuiltIn: true,
            createdAt: now + 2,
            updatedAt: now + 2,
            steps: [
                {
                    id: 'acad-step-extract',
                    title: isFa ? '۱. استخراج نظریات دکترینال، مآخذ و مواد قانونی از خزانه علمی' : '1. Vault Treatise & Statutory Literature Extraction',
                    kind: 'extract_vault',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'کلیه کتب، مقالات و قوانین موجود در خزانه را بررسی کرده و در قالب ماتریس: الف) فرضیه اصلی هر منبع، ب) مکاتب فقهی/حقوقی، ج) مواد قانونی مستند، د) تعارض نظریات و شکاف پژوهشی [RESEARCH_GAP] را استخراج کن.'
                        : 'Extract across all scholarly Vault sources: (a) core theses, (b) doctrinal schools, (c) statutory anchors, and (d) unresolved scholarly conflicts tagged [RESEARCH_GAP].',
                },
                {
                    id: 'acad-step-branch',
                    title: isFa ? '۲. دروازه ارزیابی شکاف علمی و نوآوری نظریه' : '2. Conditional Research Gap & Originality Gate',
                    kind: 'conditional_branch',
                    thinkingLevel: 'fast',
                    promptTemplate: isFa
                        ? 'بررسی احراز شکاف پژوهشی [RESEARCH_GAP] برای ورود به نگارش مقاله انتقادی-نوآورانه.'
                        : 'Evaluate extraction output for [RESEARCH_GAP] to route toward novel critical thesis synthesis.',
                    condition: {
                        field: 'output_contains',
                        operator: 'contains',
                        value: 'RESEARCH_GAP',
                        trueStepId: 'acad-step-novel-paper',
                        falseStepId: 'acad-step-comparative-review',
                    },
                },
                {
                    id: 'acad-step-novel-paper',
                    title: isFa ? '۳-الف. تدوین مقاله علمی-پژوهشی یا فصل کتاب با سنتز نوآورانه' : '3A. Novel Doctoral Chapter & Critical Synthesis',
                    kind: 'doctoral_memo',
                    thinkingLevel: 'xhigh',
                    promptTemplate: isFa
                        ? 'بر مبنای شکاف علمی شناسایی‌شده، متن کامل علمی در تراز مجلات ISC / Scopus و رساله دکتری شامل طرح مسأله، نقد دکترین و رویه، فرضیه پیشنهادی و نتیجه‌گیری تدوین کن.'
                        : 'Draft a doctoral-tier book chapter or law review section resolving the identified research gap with comparative critique and original synthesis.',
                },
                {
                    id: 'acad-step-comparative-review',
                    title: isFa ? '۳-ب. مرور تحلیلی جامع ادبیات تحقیق (Integrative Review)' : '3B. Comprehensive Integrative Literature Synthesis',
                    kind: 'doctoral_memo',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'مرور نظام‌مند و تطبیقی ادبیات حقوقی موجود در خزانه را با دسته‌بندی مکاتب، تبارشناسی تاریخی و ارجاعات دقیق تدوین کن.'
                        : 'Synthesize a structured integrative literature review mapping doctrinal consensus and legislative evolution.',
                },
                {
                    id: 'acad-step-cites',
                    title: isFa ? '۴. راستی‌آزمایی نهایی استنادات و پاورقی‌های الگوی طلایی' : '4. Final Scholarly Citation & Golden Pattern Audit',
                    kind: 'citation_audit',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'کلیه استنادات قوانین، آرا و منابع کتاب‌شناختی را برای حذف هرگونه شماره صفحه یا منبع نامطمئن ممیزی و به پاورقی استاندارد تبدیل کن.'
                        : 'Audit every statutory and scholarly citation for zero hallucination and reformat into Golden Pattern academic footnotes.',
                },
            ],
        },
        {
            id: `builtin-wf-doctoral-audit-${userId}`,
            userId,
            modeScope: 'academic',
            name: isFa
                ? 'جریان کار ممیزی پیش از دفاع رساله دکتری و داوری مقاله علمی'
                : 'Doctoral Dissertation & Law Review Pre-Submission Audit Workflow',
            description: isFa
                ? 'کالبدشکافی تعارضات درونی دست‌نوشته، کنترل اعتبار قوانین استنادی، و تدوین گزارش داوری هیئت علمی.'
                : 'Audits internal manuscript consistency, statutory currency of citations, and outputs a formal Peer-Review Referee Report.',
            category: 'doctoral_audit',
            isBuiltIn: true,
            createdAt: now + 1,
            updatedAt: now + 1,
            steps: [
                {
                    id: 'doc-step-audit',
                    title: isFa ? '۱. بررسی تعارضات روش‌شناختی و انسجام فصل‌ها' : '1. Methodological & Structural Consistency Scan',
                    kind: 'extract_vault',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'تمامی بخش‌های دست‌نوشته/رساله در خزانه را از نظر تکرار، تناقض مبانی نظری، خلاء استدلالی و انطباق روش تحقیق ممیزی کن.'
                        : 'Audit uploaded manuscript drafts for doctrinal contradictions, unproven hypotheses, and methodological gaps.',
                },
                {
                    id: 'doc-step-statutes',
                    title: isFa ? '۲. راستی‌آزمایی اعتبار قوانین و جلوگیری از توهم استنادی' : '2. Statutory Currency & Anti-Hallucination Audit',
                    kind: 'citation_audit',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'تمامی مواد قانونی، مصوبات و آرای وحدت رویه ذکرشده در دست‌نوشته را از جهت نسخ صریح/ضمنی و اصالت مأخذ بررسی کن.'
                        : 'Verify every cited statute, treaty, and judicial precedent for repeal status and authenticity.',
                },
                {
                    id: 'doc-step-referee',
                    title: isFa ? '۳. گزارش تفصیلی داور علمی و نقشه راه اصلاحات' : '3. Comprehensive Peer-Review Report & Revision Matrix',
                    kind: 'doctoral_memo',
                    thinkingLevel: 'xhigh',
                    promptTemplate: isFa
                        ? 'گزارش داوری تراز اساتید ممتاز شامل نقاط قوت، ایرادات جوهری، ایرادات شکلی/پاورقی و جدول اصلاحات پیشنهادی تدوین کن.'
                        : 'Deliver an actionable Academic Referee Report detailing major revisions, doctrinal fortifications, and citation corrections.',
                },
            ],
        },
        {
            id: `builtin-wf-ma-dd-${userId}`,
            userId,
            modeScope: 'judicial',
            name: isFa
                ? 'جریان کار هوشمند ممیزی جامع قراردادها (Due Diligence + شاخه شرطی ریسک)'
                : 'Enterprise Due Diligence & Conditional Risk Escalation Workflow',
            description: isFa
                ? 'استخراج ساختاریافته اسناد خزانه، ارزیابی شرطی سطح ریسک، ممیزی استنادات قانونی و تدوین یادداشت نهایی تراز دکتری.'
                : 'Extracts core liabilities across Vault docs, branches conditionally on risk exposure, verifies authorities, and drafts a Partner Memo.',
            category: 'due_diligence',
            isBuiltIn: true,
            createdAt: now,
            updatedAt: now,
            steps: [
                {
                    id: 'step-extract',
                    title: isFa ? '۱. استخراج ریسک‌ها و تعهدات کلیدی از اسناد خزانه' : '1. Vault Cross-Document Obligation & Risk Extraction',
                    kind: 'extract_vault',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'کلیه اسناد خزانه را بررسی کرده و در قالب ماتریس ساختاریافته: الف) طرفین و تعهدات اصلی، ب) سقف مسئولیت و جرایم، ج) شروط فسخ و تغییر کنترل، د) وضعیت انطباق قانونی و موارد دارای ریسک بالا [HIGH_RISK] را با ذکر دقیق نام سند و شماره صفحه استخراج کن.'
                        : 'Analyze all Vault documents and extract: (a) Parties & core covenants, (b) Liability caps & liquidated damages, (c) Termination & Change-of-Control triggers, (d) Any high-risk non-compliant provisions tagged [HIGH_RISK] with exact file names and page citations.',
                },
                {
                    id: 'step-branch',
                    title: isFa ? '۲. دروازه مسیریابی شرطی (بررسی وجود ریسک بالا / خط قرمز)' : '2. Conditional Risk Escalation Gate',
                    kind: 'conditional_branch',
                    thinkingLevel: 'fast',
                    promptTemplate: isFa
                        ? 'بررسی وجود کلیدواژه ریسک بالا یا تعارض بحرانی در خروجی مرحله ۱ جهت انتخاب شاخه تدوین فهرست مسائل بحرانی.'
                        : 'Evaluate prior extraction for [HIGH_RISK] flags or statutory conflicts to determine escalation branch.',
                    condition: {
                        field: 'output_contains',
                        operator: 'contains',
                        value: 'HIGH_RISK',
                        trueStepId: 'step-issues-redline',
                        falseStepId: 'step-clean-memo',
                    },
                },
                {
                    id: 'step-issues-redline',
                    title: isFa ? '۳-الف. تدوین فهرست مسائل بحرانی (Issues List) و لایحه اصلاحی' : '3A. Critical Issues List & Remedial Counter-Clauses',
                    kind: 'doctoral_memo',
                    thinkingLevel: 'xhigh',
                    promptTemplate: isFa
                        ? 'با توجه به شناسایی مخاطرات بالا، یک «فهرست مسائل بحرانی (Issues List)» تراز دکتری شامل تحلیل حقوقی ماده به ماده، نگاشت با نصوص قانونی حاکم، نقد رویه قضایی و متن دقیق بندهای اصلاحی جایگزین تدوین کن.'
                        : 'Given elevated risk flags, prepare a comprehensive Doctoral Legal Issues List with statutory mapping, judicial risk evaluation, and exact remedial replacement clauses.',
                },
                {
                    id: 'step-clean-memo',
                    title: isFa ? '۳-ب. گزارش اجرایی تأیید و تطبیق حقوقی (Clean Closing Memo)' : '3B. Clean Executive Closing & Compliance Memo',
                    kind: 'doctoral_memo',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'گزارش نهایی تأیید انطباق قراردادها با قوانین آمره و رویه قضایی را با ذکر مستندات و پیوست استنادات تراز دکتری تدوین کن.'
                        : 'Draft a comprehensive legal compliance & closing memo citing verified statutory authorities and pinpoint document references.',
                },
                {
                    id: 'step-cite-audit',
                    title: isFa ? '۴. ممیزی نهایی اصالت استنادات و اعتبارسنجی نصوص' : '4. Final Statutory & Authority Integrity Audit',
                    kind: 'citation_audit',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'کلیه مواد قانونی، اصول و آرای استنادشده در مراحل قبل را لیست کرده، وضعیت اعتبار فعلی (لازم‌الاجرا / اصلاحی / منسوخ) و عدم توهم استنادی آن‌ها را ممیزی و جمع‌بندی کن.'
                        : 'Audit every statute, regulation, and ruling cited in preceding steps for current validity, repeal/amendment status, and pinpoint accuracy.',
                },
            ],
        },
        {
            id: `builtin-wf-litigation-${userId}`,
            userId,
            modeScope: 'judicial',
            name: isFa
                ? 'جریان کار دادرسی و کالبدشکافی تعارض ادله پرونده'
                : 'Litigation Discovery Contradiction & Defense Brief Workflow',
            description: isFa
                ? 'هم‌سنجی اظهارات، ایمیل‌ها و اسناد پرونده برای کشف تناقض زمانی، ممیزی ایرادات شکلی و تدوین لایحه دفاعیه مستند.'
                : 'Cross-examines discovery emails & filings for factual contradictions, audits procedural defects, and drafts a courtroom defense brief.',
            category: 'litigation',
            isBuiltIn: true,
            createdAt: now,
            updatedAt: now,
            steps: [
                {
                    id: 'lit-step-timeline',
                    title: isFa ? '۱. گاه‌شمار وقایع و استخراج تناقضات اظهارات و ایمیل‌ها' : '1. Chronology & Evidentiary Contradiction Matrix',
                    kind: 'extract_vault',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'از تمام اسناد و مکاتبات ایمیل پرونده، گاه‌شمار دقیق تاریخی رویدادها را بساز و هرگونه تعارض میان اقاریر، تاریخ‌ها، مبالغ و امضاها را با نام فایل و صفحه استخراج کن.'
                        : 'Construct an exact chronological timeline across all pleadings and email exhibits, flagging every date, amount, or factual contradiction with file/page pins.',
                },
                {
                    id: 'lit-step-procedural',
                    title: isFa ? '۲. ممیزی ایرادات شکلی آیین دادرسی و اعتبار استنادات' : '2. Procedural Objections & Citation Audit',
                    kind: 'citation_audit',
                    thinkingLevel: 'high',
                    promptTemplate: isFa
                        ? 'ایرادات شکلی قابل طرح (صلاحیت، سمت، مرور زمان، اعتبار امر مختوم، اهلیت) را مستند به قوانین آیین دادرسی و آرای وحدت رویه استخراج کن.'
                        : 'Audit all threshold procedural defenses (jurisdiction, standing, limitation periods, res judicata) under governing procedural statutes.',
                },
                {
                    id: 'lit-step-brief',
                    title: isFa ? '۳. تدوین پیش‌نویس لایحه دفاعیه استدلالی تراز دکتری' : '3. Doctoral-Grade Litigation Defense Brief',
                    kind: 'doctoral_memo',
                    thinkingLevel: 'xhigh',
                    promptTemplate: isFa
                        ? 'بر پایه تناقضات مکشوفه و ایرادات شکلی و ماهوی مراحل پیشین، یک لایحه دفاعیه کامل، کوبنده و مستند به نصوص قانونی و دکترین با پاورقی‌های استاندارد تدوین کن.'
                        : 'Synthesize the evidentiary contradictions and procedural defenses into a comprehensive, citation-backed litigation defense brief with Golden Pattern footnotes.',
                },
            ],
        },
    ];
}

export async function listWorkflows(
    userId: string,
    lang: Language,
    responseMode?: 'academic' | 'judicial'
): Promise<LegalWorkflowDefinition[]> {
    const saved = await getAllByUser<LegalWorkflowDefinition>(STORES.workflows, userId);
    const builtIns = getBuiltInWorkflows(userId, lang).filter(
        (w) => !responseMode || !w.modeScope || w.modeScope === 'all' || w.modeScope === responseMode
    );
    const savedIds = new Set(saved.map((w) => w.id));
    const merged = [...saved, ...builtIns.filter((b) => !savedIds.has(b.id))];
    return merged.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveWorkflow(wf: LegalWorkflowDefinition): Promise<void> {
    await putRecord(STORES.workflows, { ...wf, updatedAt: Date.now() });
}

export async function deleteWorkflow(wfId: string): Promise<void> {
    await deleteRecord(STORES.workflows, wfId);
}

export async function listWorkflowRuns(userId: string): Promise<(WorkflowExecutionRun & { userId: string })[]> {
    const all = await getAllByUser<WorkflowExecutionRun & { userId: string }>(STORES.workflowRuns, userId);
    return all.sort((a, b) => b.startedAt - a.startedAt);
}

export async function saveWorkflowRun(run: WorkflowExecutionRun & { userId: string }): Promise<void> {
    await putRecord(STORES.workflowRuns, run);
}
