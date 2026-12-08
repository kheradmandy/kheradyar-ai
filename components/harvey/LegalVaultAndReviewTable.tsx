import React, { useState, useRef, useEffect, useMemo } from 'react';
import type {
    Language,
    ResponseMode,
    ResponseLanguage,
    InputDocumentLanguage,
    MatterVault,
    VaultDocument,
    VaultDocumentCategory,
    ReviewTable,
    ReviewColumn,
    ReviewCell,
    StoredFile,
} from '../../types';
import { generateUUID } from '../../utils/uuid';
import { expandArchiveAndFiles, extractStructuredVaultChunks, isIgnoredSystemOrTempFile } from '../../utils/fileExtractor';
import { saveVaultDocument, deleteVaultDocument, saveReviewTable, saveMatterVault, appendCommandAudit } from '../../services/harveyDb';
import { extractReviewDocRowApi, classifyVaultDocApi } from '../../services/harveyService';
import { isAppOffline } from '../../services/offlineLegalEngine';
import { downloadReviewTableCsv, downloadReviewTableDocx } from '../../utils/redlineDocxExporter';
import { copyTextToClipboard } from '../../utils/markdownProcessor';
import {
    VAULT_CATEGORY_DEFINITIONS,
    getCategoryDefinition,
    classifyAndEnrichVaultDocument,
    sortVaultDocuments,
    type VaultSortMode,
} from '../../utils/vaultDocClassifier';
import { scoreNormalizedFields } from '../../utils/searchUtils';

interface Props {
    lang: Language;
    responseMode?: ResponseMode;
    userId: string;
    jurisdiction: string;
    responseLanguage: ResponseLanguage;
    inputDocLanguage: InputDocumentLanguage;
    vault: MatterVault | null;
    docs: VaultDocument[];
    tables: ReviewTable[];
    knowledgeBaseFiles: StoredFile[];
    onRefreshVaultData: () => Promise<void>;
    onCreateVault: (title: string, clientName: string, opposingParty: string) => Promise<void>;
}

const DEFAULT_COLUMNS = (isFa: boolean, isResearchMode: boolean): ReviewColumn[] =>
    isResearchMode
        ? [
              {
                  id: 'col-thesis',
                  title: isFa ? 'مدعا و فرضیه اصلی اثر' : 'Core Thesis & Hypothesis',
                  question: isFa
                      ? 'مسأله اصلی پژوهش، ادعای بنیادین نویسنده و فرضیه محوری این سند چیست؟'
                      : 'Identify the central research question, primary thesis, and core legal hypothesis argued in this source.',
                  outputType: 'text',
              },
              {
                  id: 'col-methodology',
                  title: isFa ? 'روش‌شناسی و مبانی نظری' : 'Methodology & Theoretical Basis',
                  question: isFa
                      ? 'روش تحقیق (توصیفی-تحلیلی، تطبیقی، تاریخی، اجتهادی) و چارچوب نظری یا مکتب حقوقی مورد اتکای اثر چیست؟'
                      : 'Extract the research methodology, doctrinal framework, and jurisprudential school relied upon.',
                  outputType: 'clause',
              },
              {
                  id: 'col-authorities',
                  title: isFa ? 'نصوص قانونی، فقهی و دکترین' : 'Primary Statutes, Doctrine & Sources',
                  question: isFa
                      ? 'مهم‌ترین مواد قانونی، قواعد فقهی، معاهدات بین‌المللی یا نظریات دکترین مورد استناد در این منبع کدامند؟'
                      : 'List the principal statutory articles, doctrinal authorities, and treaties cited in this document.',
                  outputType: 'clause',
              },
              {
                  id: 'col-gap',
                  title: isFa ? 'نوآوری علمی و خلأ پژوهشی' : 'Scholarly Contribution & Research Gaps',
                  question: isFa
                      ? 'یافته نوآورانه این اثر چیست و چه نقاط ضعف استدلالی، ابهامات یا خلأهای پژوهشی قابل نقد دارد؟'
                      : 'Evaluate the original scholarly contribution alongside methodological weaknesses, critiques, or open research gaps.',
                  outputType: 'risk',
              },
          ]
        : [
              {
                  id: 'col-parties',
                  title: isFa ? 'طرفین و صلاحیت' : 'Parties & Capacity',
                  question: isFa
                      ? 'نام دقیق طرفین قرارداد یا دعوا، سمت حقوقی و وضعیت اهلیت/نمایندگی آن‌ها چیست؟'
                      : 'Identify exact contracting parties, legal capacities, and signatory authority.',
                  outputType: 'text',
              },
              {
                  id: 'col-law',
                  title: isFa ? 'قانون حاکم و حل اختلاف' : 'Governing Law & Forum',
                  question: isFa
                      ? 'قانون حاکم بر قرارداد و مرجع حل اختلاف یا شرط داوری چیست؟'
                      : 'Extract governing law, dispute resolution forum, and arbitration rules.',
                  outputType: 'clause',
              },
              {
                  id: 'col-liability',
                  title: isFa ? 'سقف مسئولیت و جرایم' : 'Liability Cap & Penalties',
                  question: isFa
                      ? 'آیا سقف مسئولیت مدنی یا وجه التزام و جریمه تأخیر پیش‌بینی شده است؟ میزان دقیق و ریسک آن را مشخص کنید.'
                      : 'Identify liability caps, liquidated damages, delay penalties, and uncapped carve-outs.',
                  outputType: 'amount',
              },
              {
                  id: 'col-termination',
                  title: isFa ? 'شروط فسخ و تغییر کنترل' : 'Termination & CoC',
                  question: isFa
                      ? 'شروط فسخ، مهلت اخطار قبلی، و شرط تغییر کنترل (Change of Control) یا واگذاری چیست؟'
                      : 'Extract termination triggers, notice periods, assignment restrictions, and Change of Control.',
                  outputType: 'risk',
              },
          ];

export const LegalVaultAndReviewTable: React.FC<Props> = ({
    lang,
    responseMode = 'judicial',
    userId,
    jurisdiction,
    responseLanguage,
    inputDocLanguage,
    vault,
    docs,
    tables,
    knowledgeBaseFiles,
    onRefreshVaultData,
    onCreateVault,
}) => {
    const isFa = lang === 'fa';
    const isResearchMode = responseMode === 'academic';
    const fileInputRef = useRef<HTMLInputElement>(null);
    const folderInputRef = useRef<HTMLInputElement>(null);
    const stopMatrixRef = useRef<boolean>(false);
    const backfilledIdsRef = useRef<Set<string>>(new Set());

    const [newMatterTitle, setNewMatterTitle] = useState('');
    const [newClientName, setNewClientName] = useState('');
    const [newOpposingParty, setNewOpposingParty] = useState('');
    const [isIngesting, setIsIngesting] = useState(false);
    const [ingestStatus, setIngestStatus] = useState<string | null>(null);

    const [activeTableId, setActiveTableId] = useState<string>('');
    const [fastBatchMode, setFastBatchMode] = useState<boolean>(false);
    const [autoSyncOnUpload, setAutoSyncOnUpload] = useState<boolean>(true);
    const [isRunningMatrix, setIsRunningMatrix] = useState<boolean>(false);
    const [syncingDocId, setSyncingDocId] = useState<string | null>(null);
    const [reanalyzingDocId, setReanalyzingDocId] = useState<string | null>(null);
    const reuploadFileInputRef = useRef<HTMLInputElement>(null);
    const [reuploadTargetDoc, setReuploadTargetDoc] = useState<VaultDocument | null>(null);
    const [matrixProgress, setMatrixProgress] = useState<{ done: number; total: number } | null>(null);
    const [matrixError, setMatrixError] = useState<string | null>(null);

    const [categoryFilter, setCategoryFilter] = useState<VaultDocumentCategory | 'all'>('all');
    const [sortMode, setSortMode] = useState<VaultSortMode>('canonical');
    const [vaultSearchQuery, setVaultSearchQuery] = useState<string>('');

    const [newColTitle, setNewColTitle] = useState('');
    const [newColQuestion, setNewColQuestion] = useState('');
    const [showAddCol, setShowAddCol] = useState(false);

    const [inspectedCellKey, setInspectedCellKey] = useState<string | null>(null);
    const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

    const activeTable: ReviewTable | null =
        tables.find((t) => t.id === activeTableId) || tables[0] || null;

    // Normalize & enrich any legacy uncategorized or unindexed documents immediately on load
    useEffect(() => {
        if (!vault || docs.length === 0) return;
        const uncategorized = docs.filter(
            (d) =>
                (!d.documentCategory ||
                    d.sortPriority === undefined ||
                    !d.categorizedAt ||
                    (d.textContent && d.textContent.trim().length > 20 && (!d.keyTopics || d.keyTopics.length === 0))) &&
                !backfilledIdsRef.current.has(d.id)
        );
        if (uncategorized.length === 0) return;

        uncategorized.forEach((d) => backfilledIdsRef.current.add(d.id));
        let cancelled = false;
        (async () => {
            for (let idx = 0; idx < uncategorized.length; idx++) {
                if (cancelled) return;
                const enriched = classifyAndEnrichVaultDocument(uncategorized[idx], idx + 1);
                await saveVaultDocument(enriched);
            }
            if (!cancelled) {
                await onRefreshVaultData();
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [vault?.id, docs, onRefreshVaultData]);

    const sortedDocs = useMemo(() => sortVaultDocuments(docs, sortMode), [docs, sortMode]);

    const categoryCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        for (const d of sortedDocs) {
            const cat = d.documentCategory || 'other';
            counts[cat] = (counts[cat] || 0) + 1;
        }
        return counts;
    }, [sortedDocs]);

    const visibleDocs = useMemo(() => {
        const byCat =
            categoryFilter === 'all'
                ? sortedDocs
                : sortedDocs.filter((d) => (d.documentCategory || 'other') === categoryFilter);
        const q = vaultSearchQuery.trim();
        if (!q) return byCat;

        return byCat
            .map((doc) => {
                const rowCellsText = activeTable
                    ? activeTable.columns
                          .map((c) => activeTable.cells[`${doc.id}::${c.id}`]?.value || '')
                          .join(' ')
                    : '';
                const { score } = scoreNormalizedFields(
                    q,
                    [
                        { text: doc.name, weight: 12 },
                        { text: doc.keyTopics?.join(' '), weight: 9.5 },
                        { text: doc.chapterAxes?.join(' '), weight: 8.5 },
                        { text: doc.citedAuthorities?.join(' '), weight: 7.5 },
                        { text: doc.extractedParties?.join(' '), weight: 10 },
                        { text: doc.extractedDates?.join(' '), weight: 8 },
                        { text: doc.emailMeta?.subject, weight: 8 },
                        { text: doc.shortSummary, weight: 7 },
                        { text: rowCellsText, weight: 6 },
                        { text: doc.textContent, weight: 2 },
                    ],
                    { enableLegalSynonyms: true }
                );
                return { doc, score };
            })
            .filter((item) => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .map((item) => item.doc);
    }, [sortedDocs, categoryFilter, vaultSearchQuery, activeTable]);

    const buildDistributedSample = (rawText: string): string => {
        const clean = (rawText || '').trim();
        if (clean.length <= 24000) return clean;
        const midStart = Math.max(10000, Math.floor(clean.length / 2) - 3500);
        return `${clean.slice(0, 10000)}\n\n[...MIDDLE...]\n\n${clean.slice(midStart, midStart + 7000)}\n\n[...END...]\n\n${clean.slice(-7000)}`;
    };

    const runAiClassificationForVaultDoc = async (docRecord: VaultDocument, refreshAfter = true): Promise<VaultDocument> => {
        const cleanText = (docRecord.textContent || '').trim();
        if (cleanText.length < 15) {
            const failedDoc: VaultDocument = {
                ...docRecord,
                analysisStatus: 'error',
                analysisError: isFa ? 'متن قابل خواندن از این سند استخراج نشد.' : 'No readable text extracted from this document.',
            };
            await saveVaultDocument(failedDoc);
            if (refreshAfter) await onRefreshVaultData();
            return failedDoc;
        }
        if (isAppOffline()) {
            const offlineDoc: VaultDocument = {
                ...docRecord,
                analysisStatus: docRecord.keyTopics?.length ? 'partial' : 'error',
                analysisError: isFa
                    ? 'متن و دسته‌بندی اولیه به‌صورت آفلاین ثبت شد؛ برای تحلیل عمیق هوش مصنوعی پس از اتصال اینترنت «بررسی مجدد» بزنید.'
                    : 'Extracted & categorized offline; click Re-analyze when online for deep AI indexing.',
            };
            await saveVaultDocument(offlineDoc);
            if (refreshAfter) await onRefreshVaultData();
            return offlineDoc;
        }
        try {
            const aiMeta = await classifyVaultDocApi({
                docName: docRecord.name,
                textSample: buildDistributedSample(cleanText),
                jurisdiction,
                responseLanguage,
            });
            const catKey = (VAULT_CATEGORY_DEFINITIONS.some((c) => c.key === aiMeta.documentCategory)
                ? aiMeta.documentCategory
                : docRecord.documentCategory) as VaultDocumentCategory;
            const catDef = getCategoryDefinition(catKey);
            const upgraded: VaultDocument = {
                ...docRecord,
                documentCategory: catKey,
                categoryLabelFa: catDef.labelFa,
                categoryLabelEn: catDef.labelEn,
                sortPriority: catDef.sortPriority,
                extractedParties:
                    aiMeta.extractedParties?.length > 0
                        ? aiMeta.extractedParties
                        : docRecord.extractedParties,
                extractedDates:
                    aiMeta.extractedDates?.length > 0
                        ? aiMeta.extractedDates
                        : docRecord.extractedDates,
                keyTopics:
                    aiMeta.keyTopics && aiMeta.keyTopics.length > 0
                        ? aiMeta.keyTopics
                        : docRecord.keyTopics,
                chapterAxes:
                    aiMeta.chapterAxes && aiMeta.chapterAxes.length > 0
                        ? aiMeta.chapterAxes
                        : docRecord.chapterAxes,
                citedAuthorities:
                    aiMeta.citedAuthorities && aiMeta.citedAuthorities.length > 0
                        ? aiMeta.citedAuthorities
                        : docRecord.citedAuthorities,
                shortSummary: aiMeta.shortSummary || docRecord.shortSummary,
                analysisStatus: 'ok',
                analysisError: undefined,
                categorizedAt: Date.now(),
            };
            await saveVaultDocument(upgraded);
            if (refreshAfter) await onRefreshVaultData();
            return upgraded;
        } catch (err: any) {
            const partialDoc: VaultDocument = {
                ...docRecord,
                analysisStatus: docRecord.keyTopics?.length ? 'partial' : 'error',
                analysisError: err?.message || (isFa ? 'خطا در تحلیل و محوربندی هوشمند' : 'AI content indexing failed'),
            };
            await saveVaultDocument(partialDoc);
            if (refreshAfter) await onRefreshVaultData();
            return partialDoc;
        }
    };

    const handleReanalyzeVaultDoc = async (doc: VaultDocument) => {
        if (!vault) return;
        setReanalyzingDocId(doc.id);
        setMatrixError(null);
        try {
            let workingDoc = doc;
            // If extracted text is missing, see if matching Personal Library file has text/File or prompt targeted re-upload
            if (!(workingDoc.textContent || '').trim() || (workingDoc.textContent || '').trim().length < 15) {
                const kbMatch = knowledgeBaseFiles.find((kb) => kb.name === workingDoc.name);
                if (kbMatch?.file) {
                    const extracted = await extractStructuredVaultChunks(kbMatch.file);
                    workingDoc = classifyAndEnrichVaultDocument({
                        ...workingDoc,
                        textContent: extracted.text,
                        pageCount: extracted.pageCount,
                        chunks: extracted.chunks.map((c) => ({
                            id: c.id,
                            pageNumber: c.pageNumber,
                            paragraphIndex: c.paragraphIndex,
                            text: c.text,
                        })),
                        analysisError: undefined,
                    });
                } else {
                    setReuploadTargetDoc(doc);
                    setReanalyzingDocId(null);
                    reuploadFileInputRef.current?.click();
                    return;
                }
            }
            const updated = await runAiClassificationForVaultDoc(workingDoc, true);
            setIngestStatus(
                updated.analysisStatus === 'ok'
                    ? (isFa ? `سند «${doc.name}» مجدداً بررسی، دسته‌بندی و محوربندی شد.` : `Re-analyzed & indexed "${doc.name}".`)
                    : (isFa ? `تحلیل مجدد «${doc.name}» با خطا مواجه شد.` : `Re-analysis failed for "${doc.name}".`)
            );
        } catch (err: any) {
            setMatrixError(err?.message || 'Re-analysis failed.');
        } finally {
            setReanalyzingDocId(null);
        }
    };

    const handleReuploadForFailedDoc = async (fileList: FileList | null) => {
        const target = reuploadTargetDoc;
        setReuploadTargetDoc(null);
        if (!target || !fileList || fileList.length === 0 || !vault) return;
        const file = fileList[0];
        setReanalyzingDocId(target.id);
        setMatrixError(null);
        try {
            const extracted = await extractStructuredVaultChunks(file);
            const refreshed = classifyAndEnrichVaultDocument({
                ...target,
                name: file.name || target.name,
                mimeType: file.type || target.mimeType,
                sizeBytes: file.size || target.sizeBytes,
                emailMeta: extracted.emailMeta,
                pageCount: extracted.pageCount,
                textContent: extracted.text,
                chunks: extracted.chunks.map((c) => ({
                    id: c.id,
                    pageNumber: c.pageNumber,
                    paragraphIndex: c.paragraphIndex,
                    text: c.text,
                })),
                analysisError: undefined,
                indexedAt: Date.now(),
            });
            await saveVaultDocument(refreshed);
            await runAiClassificationForVaultDoc(refreshed, true);
            setIngestStatus(
                isFa ? `فایل «${file.name}» مجدداً استخراج و نمایه‌سازی شد.` : `Re-extracted and indexed "${file.name}".`
            );
        } catch (err: any) {
            const errMsg = err?.message || (isFa ? 'خطا در خوانش مجدد فایل' : 'File re-extraction failed');
            await saveVaultDocument({ ...target, analysisStatus: 'error', analysisError: errMsg });
            await onRefreshVaultData();
            setMatrixError(errMsg);
        } finally {
            setReanalyzingDocId(null);
        }
    };

    const handleReanalyzeFailedVaultDocs = async () => {
        if (!vault) return;
        const targets = sortedDocs.filter((d) =>
            d.analysisStatus === 'error' ||
            d.analysisStatus === 'partial' ||
            !d.keyTopics ||
            d.keyTopics.length === 0
        );
        if (targets.length === 0) return;
        setIsIngesting(true);
        setMatrixError(null);
        let done = 0;
        for (const doc of targets) {
            setIngestStatus(
                isFa
                    ? `بررسی مجدد و استخراج محورهای موضوعی (${done + 1}/${targets.length}): ${doc.name}`
                    : `Re-analyzing (${done + 1}/${targets.length}): ${doc.name}`
            );
            setReanalyzingDocId(doc.id);
            await runAiClassificationForVaultDoc(doc, false);
            done++;
        }
        setReanalyzingDocId(null);
        await onRefreshVaultData();
        setIsIngesting(false);
        setIngestStatus(
            isFa ? `بررسی مجدد ${done} سند تکمیل شد.` : `Completed re-analysis of ${done} document(s).`
        );
    };

    const handleFilesIngest = async (rawFiles: FileList | File[] | null) => {
        if (!rawFiles || rawFiles.length === 0 || !vault) return;
        setIsIngesting(true);
        setMatrixError(null);
        try {
            const expanded = await expandArchiveAndFiles(Array.from(rawFiles));
            if (expanded.length === 0) {
                setIngestStatus(isFa ? 'فایل متنی یا حقوقی قابل استخراج در بسته یافت نشد.' : 'No supported documents found.');
                return;
            }
            let processed = 0;
            const savedNewDocs: VaultDocument[] = [];
            const failedFiles: string[] = [];
            for (let i = 0; i < expanded.length; i++) {
                const item = expanded[i];
                setIngestStatus(
                    isFa
                        ? `در حال نمایه‌سازی و دسته‌بندی خودکار (${i + 1}/${expanded.length}): ${item.file.name}`
                        : `Indexing & categorizing (${i + 1}/${expanded.length}): ${item.file.name}`
                );
                try {
                    const extracted = await extractStructuredVaultChunks(item.file);
                    const rawRecord: VaultDocument = {
                        id: generateUUID(),
                        vaultId: vault.id,
                        userId,
                        name: item.file.name,
                        mimeType: item.file.type || 'application/octet-stream',
                        sizeBytes: item.file.size,
                        sourceChannel: item.sourceChannel,
                        relativePath: item.relativePath,
                        emailMeta: extracted.emailMeta,
                        pageCount: extracted.pageCount,
                        textContent: extracted.text,
                        chunks: extracted.chunks.map((c) => ({
                            id: c.id,
                            pageNumber: c.pageNumber,
                            paragraphIndex: c.paragraphIndex,
                            text: c.text,
                        })),
                        indexedAt: Date.now(),
                    };
                    const docRecord = classifyAndEnrichVaultDocument(rawRecord, docs.length + processed + 1);
                    await saveVaultDocument(docRecord);
                    savedNewDocs.push(docRecord);
                    processed++;

                    // Deep AI content classification + subject axes recording for every ingested doc
                    runAiClassificationForVaultDoc(docRecord, true).catch(() => {});
                } catch (fileErr: any) {
                    const errMsg = fileErr?.message || (isFa ? 'خطا در تجزیه متن فایل' : 'Text extraction failed');
                    failedFiles.push(`${item.file.name} (${errMsg})`);
                    const failedRecord: VaultDocument = {
                        id: generateUUID(),
                        vaultId: vault.id,
                        userId,
                        name: item.file.name,
                        mimeType: item.file.type || 'application/octet-stream',
                        sizeBytes: item.file.size,
                        sourceChannel: item.sourceChannel,
                        relativePath: item.relativePath,
                        pageCount: 1,
                        textContent: '',
                        chunks: [],
                        documentCategory: 'other',
                        analysisStatus: 'error',
                        analysisError: errMsg,
                        indexedAt: Date.now(),
                    };
                    await saveVaultDocument(failedRecord).catch(() => {});
                }
            }

            if (processed > 0) {
                await saveMatterVault({
                    ...vault,
                    documentCount: docs.length + processed,
                    updatedAt: Date.now(),
                });

                await appendCommandAudit({
                    userId,
                    vaultId: vault.id,
                    vaultTitle: vault.title,
                    actionType: 'document_ingested',
                    summary: isResearchMode
                        ? (isFa
                            ? `${processed} منبع علمی به خزانه پژوهش «${vault.title}» افزوده، دسته‌بندی موضوعی و صفحه‌بندی شد.`
                            : `Ingested, categorized, and page-indexed ${processed} scholarly sources into Research Vault "${vault.title}".`)
                        : (isFa
                            ? `${processed} سند به خزانه پرونده «${vault.title}» افزوده، دسته‌بندی موضوعی و صفحه‌بندی شد.`
                            : `Ingested, categorized, and page-indexed ${processed} documents into Vault "${vault.title}".`),
                    jurisdiction,
                    responseLanguage,
                });

                await onRefreshVaultData();
                setIngestStatus(
                    isFa
                        ? `${processed} سند با موفقیت نمایه‌سازی و دسته‌بندی موضوعی شد.`
                        : `${processed} documents indexed and categorized.`
                );

                if (autoSyncOnUpload && savedNewDocs.length > 0) {
                    await runReviewMatrix(true, [...docs, ...savedNewDocs], savedNewDocs.map((d) => d.id));
                }
            } else {
                setIngestStatus(null);
            }

            if (failedFiles.length > 0) {
                setMatrixError(
                    isFa
                        ? `خطا در خوانش ${failedFiles.length} فایل: ${failedFiles.join(' | ')}`
                        : `Could not read ${failedFiles.length} file(s): ${failedFiles.join(' | ')}`
                );
            }
        } catch (err: any) {
            setMatrixError(err?.message || 'Document ingestion failed.');
        } finally {
            setIsIngesting(false);
        }
    };

    const handleImportFromPersonalLibrary = async () => {
        if (!vault || knowledgeBaseFiles.length === 0) return;
        setIsIngesting(true);
        setMatrixError(null);
        try {
            const existingNames = new Set(docs.map((d) => d.name));
            let imported = 0;
            const importedDocs: VaultDocument[] = [];
            const failedLibraryFiles: string[] = [];
            for (const kb of knowledgeBaseFiles) {
                if (existingNames.has(kb.name) || isIgnoredSystemOrTempFile(kb.name)) continue;
                try {
                    let text = kb.textContent || '';
                    let chunks = [] as VaultDocument['chunks'];
                    let pageCount = kb.pageCount || 1;
                    if (kb.file && (!text || text.length < 30)) {
                        const extracted = await extractStructuredVaultChunks(kb.file);
                        text = extracted.text;
                        chunks = extracted.chunks;
                        pageCount = extracted.pageCount;
                    } else {
                        const paras = text.split(/\n{2,}/).filter((p) => p.trim());
                        chunks = (paras.length > 0 ? paras : [text]).slice(0, 80).map((p, i) => ({
                            id: `kb-${i + 1}`,
                            pageNumber: Math.floor(i / 4) + 1,
                            paragraphIndex: (i % 4) + 1,
                            text: p.trim(),
                        }));
                    }

                    const mappedCat: VaultDocumentCategory | undefined =
                        kb.folderCategory === 'law_books' ? 'law_book'
                        : kb.folderCategory === 'articles' ? 'article'
                        : kb.folderCategory === 'statutes' ? 'statute'
                        : kb.folderCategory === 'court_rulings' ? 'ruling'
                        : kb.folderCategory === 'commercial_cases' ? 'contract'
                        : (kb.folderCategory === 'civil_cases' || kb.folderCategory === 'criminal_cases' || kb.folderCategory === 'administrative_cases') ? 'pleading'
                        : undefined;

                    const enriched = classifyAndEnrichVaultDocument(
                        {
                            id: generateUUID(),
                            vaultId: vault.id,
                            userId,
                            name: kb.name,
                            mimeType: kb.file?.type || 'application/octet-stream',
                            sizeBytes: kb.file?.size || text.length,
                            sourceChannel: 'personal_library',
                            pageCount,
                            textContent: text,
                            chunks,
                            documentCategory: mappedCat,
                            keyTopics: kb.analysis?.keyTopics,
                            chapterAxes: kb.analysis?.chapterAxes,
                            citedAuthorities: kb.analysis?.citedAuthorities,
                            shortSummary: kb.analysis?.summary,
                            analysisStatus: kb.processingStatus === 'error' ? 'error' : kb.analysis?.keyTopics?.length ? 'ok' : undefined,
                            analysisError: kb.processingError,
                            indexedAt: Date.now(),
                        },
                        docs.length + imported + 1
                    );
                    await saveVaultDocument(enriched);
                    importedDocs.push(enriched);
                    imported++;
                    if (!enriched.keyTopics || enriched.keyTopics.length === 0) {
                        runAiClassificationForVaultDoc(enriched, true).catch(() => {});
                    }
                } catch (kbErr: any) {
                    failedLibraryFiles.push(`${kb.name}${kbErr?.message ? ` (${kbErr.message})` : ''}`);
                }
            }

            if (imported > 0) {
                await saveMatterVault({ ...vault, documentCount: docs.length + imported, updatedAt: Date.now() });
                await appendCommandAudit({
                    userId,
                    vaultId: vault.id,
                    vaultTitle: vault.title,
                    actionType: 'document_ingested',
                    summary: isFa
                        ? `${imported} منبع از کتابخانه شخصی به خزانه «${vault.title}» منتقل و دسته‌بندی شد.`
                        : `Synced and categorized ${imported} Personal Library files into Vault "${vault.title}".`,
                    jurisdiction,
                });
                await onRefreshVaultData();
                if (autoSyncOnUpload && importedDocs.length > 0) {
                    await runReviewMatrix(true, [...docs, ...importedDocs], importedDocs.map((d) => d.id));
                }
            }
            if (failedLibraryFiles.length > 0) {
                setMatrixError(
                    isFa
                        ? `برخی فایل‌های کتابخانه قابل خوانش نبودند: ${failedLibraryFiles.join(' | ')}`
                        : `Some Personal Library files could not be read: ${failedLibraryFiles.join(' | ')}`
                );
            }
            setIngestStatus(
                imported > 0
                    ? isFa
                        ? `${imported} فایل از کتابخانه شخصی وارد خزانه و دسته‌بندی شد.`
                        : `Imported and categorized ${imported} files from Personal Library.`
                    : isFa
                    ? 'تمام فایل‌های معتبر کتابخانه شخصی پیش‌تر در این خزانه موجود بودند.'
                    : 'All valid Personal Library files are already in this Vault.'
            );
        } catch (err: any) {
            setMatrixError(err?.message || 'Library import error.');
        } finally {
            setIsIngesting(false);
        }
    };

    const ensureActiveTable = async (): Promise<ReviewTable | null> => {
        if (!vault) return null;
        if (activeTable) return activeTable;
        const fresh: ReviewTable = {
            id: generateUUID(),
            vaultId: vault.id,
            userId,
            title: isResearchMode
                ? (isFa ? 'ماتریس استخراج ادبیات تحقیق و دکترین' : 'Scholarly Literature Review Matrix')
                : (isFa ? 'ماتریس ممیزی اسناد پرونده' : 'Matter Review Matrix'),
            columns: DEFAULT_COLUMNS(isFa, isResearchMode),
            cells: {},
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };
        await saveReviewTable(fresh);
        await onRefreshVaultData();
        setActiveTableId(fresh.id);
        return fresh;
    };

    const handleAddColumn = async () => {
        if (!newColTitle.trim() || !newColQuestion.trim()) return;
        const tbl = await ensureActiveTable();
        if (!tbl) return;
        const col: ReviewColumn = {
            id: generateUUID(),
            title: newColTitle.trim(),
            question: newColQuestion.trim(),
            outputType: 'text',
        };
        await saveReviewTable({ ...tbl, columns: [...tbl.columns, col], updatedAt: Date.now() });
        setNewColTitle('');
        setNewColQuestion('');
        setShowAddCol(false);
        await onRefreshVaultData();
    };

    const runReviewMatrix = async (
        onlyMissingRows: boolean,
        overrideDocs?: VaultDocument[],
        onlyDocIds?: string[]
    ) => {
        const sourceDocs = sortVaultDocuments(overrideDocs || docs, 'canonical');
        if (!vault || sourceDocs.length === 0) return;
        setMatrixError(null);
        const tbl = await ensureActiveTable();
        if (!tbl) return;

        const targetDocTasks: Array<{ doc: VaultDocument; columnsToRun: ReviewColumn[] }> = [];
        for (const doc of sourceDocs) {
            if (onlyDocIds && !onlyDocIds.includes(doc.id)) continue;
            const columnsToRun: ReviewColumn[] = [];
            for (const col of tbl.columns) {
                const cellKey = `${doc.id}::${col.id}`;
                const existing = tbl.cells[cellKey];
                if (existing?.verifiedByLawyer) continue; // Never overwrite lawyer-verified cells
                if (onlyMissingRows && existing && existing.status !== 'error' && existing.value) continue;
                columnsToRun.push(col);
            }
            if (columnsToRun.length > 0) {
                targetDocTasks.push({ doc, columnsToRun });
            }
        }

        if (targetDocTasks.length === 0) {
            setIngestStatus(
                isResearchMode
                    ? (isFa
                        ? 'تمام سطرها و ستون‌های ماتریس هم‌اکنون با منابع خزانه پژوهش همگام هستند.'
                        : 'All Literature Matrix rows are already synced with current Research Vault sources.')
                    : (isFa
                        ? 'تمام سطرها و ستون‌های جدول هم‌اکنون با اسناد خزانه همگام هستند.'
                        : 'All Review Table rows are already synced with current Vault documents.')
            );
            return;
        }

        stopMatrixRef.current = false;
        setIsRunningMatrix(true);
        setMatrixProgress({ done: 0, total: targetDocTasks.length });

        const updatedCells: Record<string, ReviewCell> = { ...tbl.cells };
        let completedDocs = 0;
        let failedDocs = 0;
        let lastErrMessage = '';
        let stoppedEarly = false;

        try {
            // Batched row-level sync: 1 call per document extracts ALL columns at once (concurrency = 2 docs)
            const CONCURRENCY_DOCS = 2;
            for (let i = 0; i < targetDocTasks.length; i += CONCURRENCY_DOCS) {
                if (stopMatrixRef.current) {
                    stoppedEarly = true;
                    break;
                }
                const batch = targetDocTasks.slice(i, i + CONCURRENCY_DOCS);
                const settled = await Promise.allSettled(
                    batch.map(async ({ doc, columnsToRun }) => {
                        if (stopMatrixRef.current) return;
                        setSyncingDocId(doc.id);
                        try {
                            const rowRes = await extractReviewDocRowApi({
                                docId: doc.id,
                                docName: doc.name,
                                documentCategory: doc.categoryLabelFa || doc.documentCategory,
                                chunks: doc.chunks,
                                columns: columnsToRun.map((c) => ({
                                    id: c.id,
                                    title: c.title,
                                    question: c.question,
                                    outputType: c.outputType,
                                })),
                                jurisdiction,
                                responseLanguage,
                                inputDocLanguage,
                                uiLang: lang,
                                fastBatch: fastBatchMode,
                            });

                            for (const cRes of rowRes.cells) {
                                const cellKey = `${doc.id}::${cRes.columnId}`;
                                updatedCells[cellKey] = {
                                    docId: doc.id,
                                    columnId: cRes.columnId,
                                    value: cRes.value,
                                    riskLevel: cRes.riskLevel,
                                    clauseQuote: cRes.clauseQuote,
                                    pageOrSectionRef: cRes.pageOrSectionRef,
                                    reasoning: cRes.reasoning,
                                    quoteVerifiedInDoc: cRes.quoteVerifiedInDoc,
                                    verifiedByLawyer: false,
                                    modelUsed: cRes.modelUsed || rowRes.modelUsed,
                                    status: 'ok',
                                    updatedAt: Date.now(),
                                };
                            }
                            completedDocs++;
                        } catch (docErr: any) {
                            failedDocs++;
                            const msg = docErr?.message || (isFa ? 'خطای ارتباط یا محدودیت API' : 'API or network error');
                            lastErrMessage = msg;
                            for (const col of columnsToRun) {
                                const cellKey = `${doc.id}::${col.id}`;
                                updatedCells[cellKey] = {
                                    docId: doc.id,
                                    columnId: col.id,
                                    value: isFa ? 'خطا در همگام‌سازی (نیازمند تلاش مجدد)' : 'Sync error (Retry needed)',
                                    riskLevel: 'neutral',
                                    clauseQuote: '',
                                    pageOrSectionRef: '-',
                                    reasoning: msg,
                                    quoteVerifiedInDoc: false,
                                    verifiedByLawyer: false,
                                    status: 'error',
                                    errorMessage: msg,
                                    updatedAt: Date.now(),
                                };
                            }
                        } finally {
                            setMatrixProgress({ done: completedDocs + failedDocs, total: targetDocTasks.length });
                        }
                    })
                );

                // Persist incrementally after each doc batch (fault-isolated)
                void settled;
                await saveReviewTable({
                    ...tbl,
                    cells: { ...updatedCells },
                    lastSyncedAt: Date.now(),
                    updatedAt: Date.now(),
                });

                if (stopMatrixRef.current) {
                    stoppedEarly = true;
                    break;
                }
            }

            if (failedDocs > 0) {
                setMatrixError(
                    isFa
                        ? `همگام‌سازی ${completedDocs} سند با موفقیت انجام شد، اما ${failedDocs} سند با خطا مواجه شد: ${lastErrMessage}`
                        : `Synced ${completedDocs} document(s), ${failedDocs} failed: ${lastErrMessage}`
                );
            } else {
                setIngestStatus(
                    stoppedEarly
                        ? isFa
                            ? `همگام‌سازی پس از ${completedDocs} سند متوقف و ذخیره شد.`
                            : `Stopped after syncing ${completedDocs} document(s).`
                        : isFa
                        ? `همگام‌سازی یکپارچه ${completedDocs} سند در تمام ستون‌ها تکمیل و ذخیره شد.`
                        : `Batch row sync completed cleanly across ${completedDocs} document(s).`
                );
            }

            await appendCommandAudit({
                userId,
                vaultId: vault.id,
                vaultTitle: vault.title,
                actionType: 'review_table_synced',
                summary: stoppedEarly
                    ? isResearchMode
                        ? isFa
                            ? `پردازش ماتریس ادبیات تحقیق «${tbl.title}» پس از همگام‌سازی ${completedDocs} منبع متوقف و ذخیره شد.`
                            : `Literature Matrix "${tbl.title}" stopped after syncing ${completedDocs} source(s).`
                        : isFa
                        ? `پردازش جدول مرور «${tbl.title}» پس از همگام‌سازی ${completedDocs} سند متوقف و ذخیره شد.`
                        : `Review Table "${tbl.title}" stopped after syncing ${completedDocs} document(s).`
                    : isResearchMode
                    ? isFa
                        ? `ماتریس ادبیات تحقیق «${tbl.title}» برای ${completedDocs} منبع علمی موفق (${failedDocs} خطا) همگام شد.`
                        : `Literature Matrix "${tbl.title}" row-synced ${completedDocs} source(s) (${failedDocs} errors).`
                    : isFa
                    ? `جدول مرور «${tbl.title}» به‌صورت ردیفی برای ${completedDocs} سند موفق (${failedDocs} خطا) همگام شد.`
                    : `Review Table "${tbl.title}" row-synced ${completedDocs} doc(s) (${failedDocs} errors).`,
                jurisdiction,
                responseLanguage,
                modelUsed: fastBatchMode ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen',
            });

            await onRefreshVaultData();
        } catch (err: any) {
            setMatrixError(err?.message || 'Matrix execution interrupted.');
        } finally {
            setIsRunningMatrix(false);
            setSyncingDocId(null);
            setMatrixProgress(null);
            stopMatrixRef.current = false;
        }
    };

    const handleMarkCellVerified = async (cellKey: string) => {
        if (!activeTable || !activeTable.cells[cellKey]) return;
        const current = activeTable.cells[cellKey];
        const nextCells = {
            ...activeTable.cells,
            [cellKey]: {
                ...current,
                verifiedByLawyer: !current.verifiedByLawyer,
                updatedAt: Date.now(),
            },
        };
        await saveReviewTable({ ...activeTable, cells: nextCells, updatedAt: Date.now() });
        await onRefreshVaultData();
    };

    const handleExportMatrix = async (format: 'csv' | 'docx') => {
        if (!vault || !activeTable) return;
        if (vault.viewOnlyRestricted) {
            await appendCommandAudit({
                userId,
                vaultId: vault.id,
                vaultTitle: vault.title,
                actionType: 'blocked_by_governance',
                summary: isResearchMode
                    ? isFa
                        ? 'درخواست خروجی‌گرفتن از ماتریس ادبیات تحقیق به دلیل فعال بودن «حالت محدودیت فقط-مشاهده (View-Only)» مسدود شد.'
                        : 'Blocked Literature Matrix export due to active View-Only Governance Restriction.'
                    : isFa
                    ? 'درخواست خروجی‌گرفتن از جدول مرور به دلیل فعال بودن «حالت محدودیت فقط-مشاهده (View-Only)» مسدود شد.'
                    : 'Blocked Review Table export due to active View-Only Governance Restriction.',
            });
            setMatrixError(
                isResearchMode
                    ? isFa
                        ? 'خروجی و کپی در این پروژه پژوهشی به دلیل فعال بودن سیاست «فقط-مشاهده (View-Only Governance)» غیرفعال است.'
                        : 'Export is disabled on this Research Project due to active View-Only Governance Restriction.'
                    : isFa
                    ? 'خروجی و کپی در این پرونده به دلیل فعال بودن سیاست «فقط-مشاهده (View-Only Governance)» غیرفعال است.'
                    : 'Export is disabled on this Matter due to active View-Only Governance Restriction.'
            );
            return;
        }
        const exportDocs = visibleDocs.length > 0 ? visibleDocs : sortedDocs;
        if (format === 'csv') {
            downloadReviewTableCsv(activeTable, exportDocs, lang);
        } else {
            await downloadReviewTableDocx(activeTable, exportDocs, lang);
        }
    };

    const inspectedCell = inspectedCellKey && activeTable ? activeTable.cells[inspectedCellKey] : null;
    const inspectedDoc = inspectedCell ? docs.find((d) => d.id === inspectedCell.docId) : null;
    const inspectedCol = inspectedCell && activeTable ? activeTable.columns.find((c) => c.id === inspectedCell.columnId) : null;

    if (!vault) {
        return (
            <div className="max-w-2xl mx-auto my-8 p-6 rounded-xl border border-slate-800 bg-slate-900/70 space-y-4">
                <div>
                    <h3 className="text-base font-bold text-slate-100">
                        {isResearchMode
                            ? (isFa ? 'ایجاد اولین مخزن و پروژه پژوهشی' : 'Create Your First Research Corpus Vault')
                            : (isFa ? 'ایجاد اولین خزانه اسناد پرونده' : 'Create Your First Matter Vault')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                        {isResearchMode
                            ? (isFa
                                ? 'مخزن پژوهش بستر متمرکز مقالات، کتب حقوقی، پایان‌نامه‌ها و منابع فقهی است؛ منابع PDF، Word و آرشیوهای ZIP به‌صورت خودکار دسته‌بندی و در جدول ادبیات تحقیق فیش‌برداری و تحلیل می‌شوند.'
                                : 'Organize treatises, journal articles, theses, and statutes into page-indexed Research Vaults for structured Literature Review Matrix synthesis.')
                            : (isFa
                                ? 'خزانه پرونده جایگزین محدودیت پنجره متنی است؛ اسناد قراردادها، PDF، Word، آرشیو ZIP و ایمیل‌های EML به‌صورت صفحه‌بندی‌شده ذخیره و در جدول مرور همزمان تحلیل می‌شوند.'
                                : 'Organize hundreds of filings, ZIP archives, and .EML emails into page-indexed Matter Vaults for parallel Review Table extraction.')}
                    </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                        type="text"
                        dir="auto"
                        value={newMatterTitle}
                        onChange={(e) => setNewMatterTitle(e.target.value)}
                        placeholder={
                            isResearchMode
                                ? (isFa ? 'عنوان پروژه پژوهشی (مثلاً: مقاله مسئولیت مدنی هوش مصنوعی)' : 'Research Project Title (e.g., AI Tort Liability Study)')
                                : (isFa ? 'عنوان پرونده (مثلاً: قرارداد فاینانس ۱۴۰۴)' : 'Matter Title (e.g., Series B Acquisition)')
                        }
                        className="sm:col-span-3 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:border-amber-400 outline-none select-text caret-amber-400"
                    />
                    <input
                        type="text"
                        dir="auto"
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        placeholder={
                            isResearchMode
                                ? (isFa ? 'نام پژوهشگر / دانشگاه (اختیاری)' : 'Lead Researcher / Institution (optional)')
                                : (isFa ? 'نام موکل (اختیاری)' : 'Client Name (optional)')
                        }
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:border-amber-400 outline-none select-text caret-amber-400"
                    />
                    <input
                        type="text"
                        dir="auto"
                        value={newOpposingParty}
                        onChange={(e) => setNewOpposingParty(e.target.value)}
                        placeholder={
                            isResearchMode
                                ? (isFa ? 'ژورنال یا فصلنامه هدف / نظام حقوقی تطبیقی' : 'Target Journal / Comparative Jurisdiction')
                                : (isFa ? 'طرف مقابل / تعارض منافع' : 'Counterparty / Conflict Check')
                        }
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:border-amber-400 outline-none select-text caret-amber-400"
                    />
                    <button
                        type="button"
                        disabled={!newMatterTitle.trim()}
                        onClick={async () => {
                            await onCreateVault(newMatterTitle.trim(), newClientName.trim(), newOpposingParty.trim());
                            setNewMatterTitle('');
                            setNewClientName('');
                            setNewOpposingParty('');
                        }}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                    >
                        {isResearchMode
                            ? (isFa ? 'ایجاد مخزن پژوهش' : 'Initialize Research Vault')
                            : (isFa ? 'ایجاد خزانه پرونده' : 'Initialize Matter Vault')}
                    </button>
                </div>
            </div>
        );
    }

    const unanalyzedDocsCount = activeTable
        ? sortedDocs.filter((d) =>
              activeTable.columns.some((c) => {
                  const cell = activeTable.cells[`${d.id}::${c.id}`];
                  return !cell || cell.status === 'error';
              })
          ).length
        : sortedDocs.length;

    const failedOrIncompleteVaultCount = sortedDocs.filter(
        (d) => d.analysisStatus === 'error' || d.analysisStatus === 'partial' || !d.keyTopics || d.keyTopics.length === 0
    ).length;

    return (
        <div className="flex flex-col gap-4 pb-4">
            {/* Hidden file inputs */}
            <input
                ref={reuploadFileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                    handleReuploadForFailedDoc(e.target.files);
                    e.target.value = '';
                }}
            />
            <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                    handleFilesIngest(e.target.files);
                    e.target.value = '';
                }}
            />
            <input
                ref={folderInputRef}
                type="file"
                multiple
                // @ts-ignore - webkitdirectory supported in Chromium/Firefox/Edge for DMS folder sync
                webkitdirectory=""
                className="hidden"
                onChange={(e) => {
                    handleFilesIngest(e.target.files);
                    e.target.value = '';
                }}
            />

            {/* Top Ingestion & Control Toolbar */}
            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/75 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        disabled={isIngesting}
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors disabled:opacity-50"
                    >
                        {isResearchMode
                            ? (isFa ? '+ بارگذاری کتاب، مقاله، قوانین / ZIP' : '+ Upload Treatises, Articles / ZIP')
                            : (isFa ? '+ بارگذاری اسناد / ZIP / ایمیل EML' : '+ Upload Docs / ZIP / EML')}
                    </button>
                    <button
                        type="button"
                        disabled={isIngesting}
                        onClick={() => folderInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs cursor-pointer transition-colors"
                    >
                        {isFa ? 'همگام‌سازی پوشه محلی (DMS)' : 'Sync Local Folder'}
                    </button>
                    {knowledgeBaseFiles.length > 0 && (
                        <button
                            type="button"
                            disabled={isIngesting}
                            onClick={handleImportFromPersonalLibrary}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 font-semibold text-xs cursor-pointer transition-colors tabular-nums"
                        >
                            {isFa
                                ? `وارد کردن از کتابخانه شخصی (${knowledgeBaseFiles.length})`
                                : `Import Personal Library (${knowledgeBaseFiles.length})`}
                        </button>
                    )}
                    {failedOrIncompleteVaultCount > 0 && (
                        <button
                            type="button"
                            disabled={isIngesting || !!reanalyzingDocId}
                            onClick={handleReanalyzeFailedVaultDocs}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/45 text-rose-200 font-bold text-xs cursor-pointer transition-colors tabular-nums disabled:opacity-50"
                            title={isFa ? 'بررسی مجدد محتوا، دسته‌بندی و ثبت محور مباحث اسناد خطادار یا ناقص' : 'Re-analyze failed or unindexed documents'}
                        >
                            {isFa
                                ? `بررسی مجدد اسناد ناقص/خطادار (${failedOrIncompleteVaultCount})`
                                : `Re-analyze Failed/Incomplete (${failedOrIncompleteVaultCount})`}
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                        {isResearchMode
                            ? (isFa ? `تعداد منابع علمی: ${docs.length}` : `Scholarly Sources: ${docs.length}`)
                            : (isFa ? `تعداد اسناد: ${docs.length}` : `Documents: ${docs.length}`)}
                    </span>
                    <span>·</span>
                    <span>
                        {isFa
                            ? `مجموع صفحات نمایه‌شده: ${docs.reduce((acc, d) => acc + (d.pageCount || 1), 0)}`
                            : `Indexed Pages: ${docs.reduce((acc, d) => acc + (d.pageCount || 1), 0)}`}
                    </span>
                    {vault.viewOnlyRestricted && (
                        <>
                            <span>·</span>
                            <span className="text-rose-400 font-bold">
                                {isFa ? 'حالت محدودیت فقط-مشاهده فعال' : 'VIEW-ONLY LOCK ACTIVE'}
                            </span>
                        </>
                    )}
                </div>
            </div>

            {ingestStatus && (
                <div className="px-3.5 py-2 rounded-lg border border-emerald-500/30 bg-emerald-950/30 text-emerald-300 text-xs flex items-center justify-between">
                    <span>{ingestStatus}</span>
                    <button type="button" onClick={() => setIngestStatus(null)} className="text-emerald-400 hover:text-white text-xs cursor-pointer">
                        ✕
                    </button>
                </div>
            )}

            {matrixError && (
                <div className="px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-950/40 text-rose-200 text-xs flex items-center justify-between">
                    <span>{matrixError}</span>
                    <button type="button" onClick={() => setMatrixError(null)} className="text-rose-300 hover:text-white text-xs cursor-pointer">
                        ✕
                    </button>
                </div>
            )}

            {/* Review Table Execution Bar */}
            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-100">
                        {activeTable?.title ||
                            (isResearchMode
                                ? (isFa ? 'جدول استخراج و فیش‌برداری ادبیات تحقیق' : 'Structured Literature Matrix')
                                : (isFa ? 'جدول مرور ساختاریافته اسناد' : 'Structured Review Table'))}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setShowAddCol((s) => !s)}
                        className="px-2.5 py-1 rounded-md border border-slate-700 bg-slate-950 hover:border-amber-400/60 text-xs text-amber-300 font-semibold cursor-pointer"
                    >
                        {isFa ? '+ افزودن ستون استخراج' : '+ Add Extraction Column'}
                    </button>
                    <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={fastBatchMode}
                            onChange={(e) => setFastBatchMode(e.target.checked)}
                            className="accent-amber-500"
                        />
                        <span>{isFa ? 'پردازش دسته‌ای سریع (Flash-Lite)' : 'Fast Batch (3.1 Flash-Lite)'}</span>
                    </label>
                    <label
                        className="flex items-center gap-1.5 text-xs text-emerald-300 cursor-pointer"
                        title={
                            isFa
                                ? 'بلافاصله پس از بارگذاری اسناد جدید، ستون‌های جدول مرور به‌صورت خودکار استخراج و همگام می‌شوند'
                                : 'Automatically sync Review Table rows right after uploading documents'
                        }
                    >
                        <input
                            type="checkbox"
                            checked={autoSyncOnUpload}
                            onChange={(e) => setAutoSyncOnUpload(e.target.checked)}
                            className="accent-emerald-500"
                        />
                        <span>{isFa ? 'همگام‌سازی خودکار پس از بارگذاری' : 'Auto-Sync on Upload'}</span>
                    </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {isRunningMatrix && matrixProgress && (
                        <span className="text-xs text-amber-300 font-semibold tabular-nums">
                            {isFa
                                ? `همگام‌سازی ردیف ${matrixProgress.done} از ${matrixProgress.total} سند...`
                                : `Syncing doc row ${matrixProgress.done}/${matrixProgress.total}...`}
                        </span>
                    )}
                    {isRunningMatrix && (
                        <button
                            type="button"
                            onClick={() => {
                                stopMatrixRef.current = true;
                            }}
                            className="px-3 py-1.5 rounded-lg border border-rose-500/50 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-bold text-xs cursor-pointer transition-colors"
                        >
                            {isFa ? 'توقف پردازش' : 'Stop Batch'}
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={isRunningMatrix || docs.length === 0}
                        onClick={() => runReviewMatrix(true)}
                        className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-bold text-xs cursor-pointer disabled:opacity-40 tabular-nums"
                        title={isFa ? 'فقط اسناد جدید یا خطادار را تحلیل می‌کند و داده‌های تأییدشده قبلی را حفظ می‌نماید' : 'Processes only new or failed documents without overwriting verified cells'}
                    >
                        {isFa
                            ? `همگام‌سازی ردیف‌های جدید (${unanalyzedDocsCount})`
                            : `Sync New Rows (${unanalyzedDocsCount})`}
                    </button>
                    <button
                        type="button"
                        disabled={isRunningMatrix || docs.length === 0}
                        onClick={() => runReviewMatrix(false)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer disabled:opacity-40"
                    >
                        {isResearchMode
                            ? (isFa ? 'اجرای کامل ماتریس ادبیات تحقیق' : 'Run Full Literature Matrix')
                            : (isFa ? 'اجرای کامل ماتریس مرور' : 'Run Full Matrix')}
                    </button>
                    {activeTable && docs.length > 0 && (
                        <>
                            <button
                                type="button"
                                onClick={() => handleExportMatrix('csv')}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
                            >
                                CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => handleExportMatrix('docx')}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
                            >
                                Word (.docx)
                            </button>
                        </>
                    )}
                </div>
            </div>

            {showAddCol && (
                <div className="p-3 rounded-xl border border-amber-500/30 bg-slate-950/80 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                        type="text"
                        dir="auto"
                        value={newColTitle}
                        onChange={(e) => setNewColTitle(e.target.value)}
                        placeholder={isFa ? 'عنوان ستون (مثلاً: حق مالکیت فکری)' : 'Column Title (e.g. IP Ownership)'}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                    />
                    <input
                        type="text"
                        dir="auto"
                        value={newColQuestion}
                        onChange={(e) => setNewColQuestion(e.target.value)}
                        placeholder={isFa ? 'سؤال دقیق حقوقی برای استخراج از اسناد...' : 'Exact legal extraction prompt for this column...'}
                        className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-amber-400 select-text caret-amber-400"
                    />
                    <button
                        type="button"
                        onClick={handleAddColumn}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                        {isFa ? 'ذخیره ستون' : 'Add Column'}
                    </button>
                </div>
            )}

            {/* Category Filter Bar + Canonical Legal Sort Strip */}
            {sortedDocs.length > 0 && (
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-400 me-1">
                            {isFa ? 'دسته‌بندی خودکار:' : 'Categories:'}
                        </span>
                        <button
                            type="button"
                            onClick={() => setCategoryFilter('all')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors tabular-nums ${
                                categoryFilter === 'all'
                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                        >
                            {isFa ? `همه (${sortedDocs.length})` : `All (${sortedDocs.length})`}
                        </button>
                        {VAULT_CATEGORY_DEFINITIONS.filter((def) => (categoryCounts[def.key] || 0) > 0).map((def) => (
                            <button
                                key={def.key}
                                type="button"
                                onClick={() => setCategoryFilter(def.key)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors tabular-nums ${
                                    categoryFilter === def.key
                                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                                        : `${def.badgeClass} hover:opacity-90`
                                }`}
                            >
                                {isFa ? `${def.labelFa} (${categoryCounts[def.key]})` : `${def.labelEn} (${categoryCounts[def.key]})`}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <div className="relative">
                            <input
                                type="text"
                                dir="auto"
                                value={vaultSearchQuery}
                                onChange={(e) => setVaultSearchQuery(e.target.value)}
                                placeholder={isFa ? 'جستجو در خزانه و ماتریس...' : 'Search vault & matrix...'}
                                className="px-2.5 py-1 pe-6 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400 select-text caret-amber-400 w-44 sm:w-52"
                            />
                            {vaultSearchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setVaultSearchQuery('')}
                                    className="absolute inset-y-0 end-1.5 flex items-center text-slate-400 hover:text-white text-[10px] cursor-pointer"
                                    title={isFa ? 'پاک کردن جستجو' : 'Clear search'}
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-semibold">
                            {isFa ? 'ترتیب نمایش:' : 'Sort:'}
                        </span>
                        <select
                            value={sortMode}
                            onChange={(e) => setSortMode(e.target.value as VaultSortMode)}
                            className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-bold text-slate-200 outline-none focus:border-amber-400 select-text"
                        >
                            <option value="canonical">{isFa ? 'اولویت حقوقی و دادرسی (پیش‌فرض)' : 'Canonical Legal Hierarchy'}</option>
                            <option value="date_desc">{isFa ? 'جدیدترین بارگذاری' : 'Newest Indexed'}</option>
                            <option value="name_asc">{isFa ? 'نام سند (الفبایی)' : 'Name (A-Z)'}</option>
                            <option value="size_desc">{isFa ? 'حجم فایل (بزرگ‌ترین)' : 'Largest Size'}</option>
                        </select>
                    </div>
                </div>
            )}

            {/* Main Grid: Matrix + Pinpoint Source Drawer */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className={`${inspectedCell ? 'lg:col-span-8' : 'lg:col-span-12'} min-h-[380px] max-h-[68vh] overflow-auto rounded-xl border border-slate-800 bg-slate-950/80`}>
                    {visibleDocs.length === 0 ? (
                        <div className="p-10 text-center text-xs text-slate-400 space-y-2">
                            <p className="font-bold text-slate-300">
                                {docs.length === 0
                                    ? isResearchMode
                                        ? (isFa ? 'این خزانه پژوهشی هنوز منبع علمی ندارد.' : 'This Research Vault has no scholarly sources yet.')
                                        : (isFa ? 'این خزانه پرونده هنوز سندی ندارد.' : 'This Matter Vault has no documents yet.')
                                    : isFa ? 'منبعی در این دسته‌بندی یافت نشد.' : 'No items match this category filter.'}
                            </p>
                            <p>
                                {docs.length === 0
                                    ? isResearchMode
                                        ? (isFa
                                            ? 'فایل‌های PDF، Word، مقالات، کتب حقوقی و قوانین یا منابع کتابخانه شخصی را برای دسته‌بندی موضوعی و استخراج همزمان در ماتریس ادبیات تحقیق بارگذاری کنید.'
                                            : 'Upload PDF/DOCX treatises, journal articles, statutes, or sync from Personal Library to populate the Literature Matrix.')
                                        : (isFa
                                            ? 'فایل‌های PDF، Word، آرشیو ZIP، ایمیل‌های EML یا اسناد کتابخانه شخصی را برای دسته‌بندی خودکار و تحلیل همزمان در جدول مرور بارگذاری کنید.'
                                            : 'Upload PDFs, DOCX, ZIP packages, .EML emails, or import from your Personal Library to auto-categorize and populate the Review Table.')
                                    : isFa
                                    ? 'فیلتر «همه» را انتخاب کنید تا تمامی موارد نمایش داده شوند.'
                                    : 'Select "All" to view all items.'}
                            </p>
                        </div>
                    ) : (
                        <table className="w-full border-collapse text-xs">
                            <thead className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800">
                                <tr>
                                    <th className="p-3 text-start font-bold text-slate-300 min-w-[235px] border-e border-slate-800">
                                        {isResearchMode
                                            ? (isFa ? 'منبع علمی / دسته‌بندی و محورهای اثر' : 'Research Source & Classification')
                                            : (isFa ? 'سند / دسته‌بندی و اطلاعات پایه' : 'Vault Document & Classification')}
                                    </th>
                                    {(activeTable?.columns || DEFAULT_COLUMNS(isFa, isResearchMode)).map((col) => (
                                        <th key={col.id} className="p-3 text-start font-bold text-slate-300 min-w-[210px] border-e border-slate-800">
                                            <div>{col.title}</div>
                                            <div className="text-[10px] font-normal text-slate-500 truncate max-w-[220px]" title={col.question}>
                                                {col.question}
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/80">
                                {visibleDocs.map((doc, rowIdx) => {
                                    const catDef = getCategoryDefinition(doc.documentCategory);
                                    const isThisRowSyncing = syncingDocId === doc.id;
                                    const isThisReanalyzing = reanalyzingDocId === doc.id;
                                    const hasDocError = doc.analysisStatus === 'error' || !doc.textContent || doc.textContent.trim().length < 15;
                                    return (
                                    <tr key={doc.id} className="hover:bg-slate-900/40 align-top">
                                        <td className="p-3 border-e border-slate-800/80 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px] font-bold tabular-nums">
                                                    #{rowIdx + 1}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${catDef.badgeClass}`}>
                                                    {isFa ? catDef.labelFa : catDef.labelEn}
                                                </span>
                                                {hasDocError && (
                                                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold">
                                                        {isFa ? 'خطای استخراج' : 'Error'}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="font-bold text-slate-100 break-words" title={doc.citationHandle || doc.name}>
                                                {doc.name}
                                            </div>
                                            <div className="text-[10px] text-slate-400 tabular-nums">
                                                {doc.pageCount} {isFa ? 'صفحه' : 'p'} · {doc.sourceChannel}
                                                {doc.extractedDates && doc.extractedDates.length > 0 ? ` · ${doc.extractedDates[0]}` : ''}
                                            </div>
                                            {doc.analysisError && (
                                                <div className="text-[10px] text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded px-1.5 py-0.5 line-clamp-2" title={doc.analysisError}>
                                                    {doc.analysisError}
                                                </div>
                                            )}
                                            {doc.keyTopics && doc.keyTopics.length > 0 && (
                                                <div className="flex flex-wrap gap-1 pt-0.5">
                                                    {doc.keyTopics.slice(0, 3).map((topic, ti) => (
                                                        <span key={ti} className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-[9px] text-amber-200/90 max-w-[160px] truncate" title={topic}>
                                                            {topic}
                                                        </span>
                                                    ))}
                                                    {doc.keyTopics.length > 3 && (
                                                        <span className="text-[9px] text-slate-500 font-mono">+{doc.keyTopics.length - 3}</span>
                                                    )}
                                                </div>
                                            )}
                                            {doc.extractedParties && doc.extractedParties.length > 0 && (
                                                <div className="text-[10px] text-slate-300 truncate max-w-[220px]" title={doc.extractedParties.join(' | ')}>
                                                    {isFa ? 'اشخاص: ' : 'Parties: '}
                                                    {doc.extractedParties.slice(0, 2).join('، ')}
                                                </div>
                                            )}
                                            {doc.emailMeta?.subject && (
                                                <div className="text-[10px] text-sky-300 truncate max-w-[220px]">
                                                    {doc.emailMeta.subject}
                                                </div>
                                            )}
                                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    disabled={isRunningMatrix || !!reanalyzingDocId}
                                                    onClick={() => handleReanalyzeVaultDoc(doc)}
                                                    className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-40 ${
                                                        hasDocError
                                                            ? 'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white'
                                                            : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/35 text-amber-300'
                                                    }`}
                                                    title={isFa ? 'تحلیل و دسته‌بندی مجدد محتوا و ثبت محور مباحث سند' : 'Re-analyze content, category & subject axes'}
                                                >
                                                    {isThisReanalyzing
                                                        ? (isFa ? 'در حال بررسی...' : 'Analyzing...')
                                                        : (isFa ? 'بررسی مجدد' : 'Re-analyze')}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isRunningMatrix || hasDocError}
                                                    onClick={() => runReviewMatrix(false, sortedDocs, [doc.id])}
                                                    className="px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[10px] text-emerald-300 font-bold cursor-pointer disabled:opacity-40"
                                                >
                                                    {isThisRowSyncing
                                                        ? isFa ? 'در حال همگام‌سازی...' : 'Syncing...'
                                                        : isResearchMode
                                                        ? (isFa ? 'همگام‌سازی این منبع' : 'Sync Source')
                                                        : (isFa ? 'همگام‌سازی این سند' : 'Sync Doc')}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isRunningMatrix}
                                                    onClick={async () => {
                                                        await deleteVaultDocument(doc.id);
                                                        await saveMatterVault({
                                                            ...vault,
                                                            documentCount: Math.max(0, docs.length - 1),
                                                            updatedAt: Date.now(),
                                                        });
                                                        if (inspectedCellKey?.startsWith(`${doc.id}::`)) {
                                                            setInspectedCellKey(null);
                                                        }
                                                        await onRefreshVaultData();
                                                    }}
                                                    className="text-[10px] text-rose-400 hover:text-rose-300 cursor-pointer disabled:opacity-40"
                                                >
                                                    {isResearchMode ? (isFa ? 'حذف منبع' : 'Remove') : (isFa ? 'حذف سند' : 'Remove')}
                                                </button>
                                            </div>
                                        </td>

                                        {(activeTable?.columns || DEFAULT_COLUMNS(isFa, isResearchMode)).map((col) => {
                                            const key = `${doc.id}::${col.id}`;
                                            const cell = activeTable?.cells[key];
                                            const isSelected = inspectedCellKey === key;
                                            const isErrorCell = cell?.status === 'error';
                                            const riskBorder = isErrorCell
                                                ? 'border-rose-500/60 bg-rose-950/35'
                                                : cell?.riskLevel === 'critical' || cell?.riskLevel === 'high'
                                                ? 'border-rose-500/40 bg-rose-950/20'
                                                : cell?.riskLevel === 'medium'
                                                ? 'border-amber-500/40 bg-amber-950/15'
                                                : cell?.riskLevel === 'low'
                                                ? 'border-emerald-500/30 bg-emerald-950/15'
                                                : 'border-slate-800';

                                            return (
                                                <td key={col.id} className="p-2.5 border-e border-slate-800/80">
                                                    {cell ? (
                                                        isErrorCell ? (
                                                            <div className="p-2 rounded-lg border border-rose-500/50 bg-rose-950/30 space-y-1.5">
                                                                <div className="text-[11px] font-bold text-rose-300">
                                                                    {cell.value}
                                                                </div>
                                                                <div className="text-[10px] text-rose-200/80 line-clamp-2">
                                                                    {cell.errorMessage || cell.reasoning}
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    disabled={isRunningMatrix}
                                                                    onClick={() => runReviewMatrix(false, sortedDocs, [doc.id])}
                                                                    className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-40"
                                                                >
                                                                    {isFa ? 'تلاش مجدد' : 'Retry Row'}
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => setInspectedCellKey(key)}
                                                                className={`w-full text-start p-2 rounded-lg border transition-colors cursor-pointer ${riskBorder} ${
                                                                    isSelected ? 'ring-1 ring-amber-400' : 'hover:border-slate-600'
                                                                } ${vault.viewOnlyRestricted ? 'select-none' : ''}`}
                                                            >
                                                                <div className="text-slate-100 font-medium line-clamp-3 leading-relaxed">
                                                                    {cell.value}
                                                                </div>
                                                                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                                                                    <span
                                                                        className={
                                                                            cell.riskLevel === 'critical' || cell.riskLevel === 'high'
                                                                                ? 'text-rose-400 font-bold'
                                                                                : cell.riskLevel === 'medium'
                                                                                ? 'text-amber-300 font-bold'
                                                                                : 'text-emerald-400 font-semibold'
                                                                        }
                                                                    >
                                                                        {cell.riskLevel.toUpperCase()} · {cell.pageOrSectionRef}
                                                                    </span>
                                                                    <span>
                                                                        {cell.verifiedByLawyer
                                                                            ? isFa
                                                                                ? 'تأیید وکیل'
                                                                                : 'Verified'
                                                                            : cell.quoteVerifiedInDoc
                                                                            ? isFa
                                                                                ? 'نقل‌قول منطبق'
                                                                                : 'Pinned'
                                                                            : ''}
                                                                    </span>
                                                                </div>
                                                            </button>
                                                        )
                                                    ) : (
                                                        <div className="flex flex-col items-start gap-1">
                                                            <span className="text-[11px] text-slate-500">
                                                                {isThisRowSyncing
                                                                    ? isFa ? 'در حال استخراج...' : 'Extracting...'
                                                                    : isFa ? 'در انتظار همگام‌سازی' : 'Pending sync'}
                                                            </span>
                                                            {!isRunningMatrix && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => runReviewMatrix(true, sortedDocs, [doc.id])}
                                                                    className="text-[10px] text-amber-300/90 hover:text-amber-200 underline cursor-pointer"
                                                                >
                                                                    {isFa ? 'همگام‌سازی فوری' : 'Sync now'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Pinpoint Source Verification Side Panel */}
                {inspectedCell && inspectedDoc && (
                    <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-900/90 p-4 flex flex-col gap-3 min-h-[320px] max-h-[68vh] overflow-y-auto">
                        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
                            <div className="min-w-0">
                                <div className="text-xs font-bold text-amber-300 truncate">{inspectedCol?.title}</div>
                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                    {inspectedDoc.name} · {inspectedCell.pageOrSectionRef}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectedCellKey(null)}
                                className="text-slate-400 hover:text-white text-xs cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className={`space-y-2 text-xs ${vault.viewOnlyRestricted ? 'select-none' : ''}`}>
                            <div className="font-bold text-slate-200">{isFa ? 'نتیجه استخراج‌شده:' : 'Extracted Finding:'}</div>
                            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 leading-relaxed">
                                {inspectedCell.value}
                            </div>

                            <div className="font-bold text-slate-200 pt-1">
                                {isFa ? 'نقل‌قول مستقیم در سند مبدأ:' : 'Verbatim Source Pinpoint:'}
                            </div>
                            <blockquote className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/30 text-amber-100 text-[11px] leading-relaxed">
                                «{inspectedCell.clauseQuote}»
                            </blockquote>
                            <div className="text-[10px] text-slate-400 tabular-nums">
                                {inspectedCell.quoteVerifiedInDoc
                                    ? isFa
                                        ? 'وضعیت انطباق متنی: تطابق مستقیم در متن مبدأ تأیید شد.'
                                        : 'Text Grounding: Verbatim substring matched in indexed source.'
                                    : isResearchMode
                                    ? (isFa
                                        ? 'وضعیت انطباق متنی: نیازمند بررسی دقیق پژوهشگر در صفحه ارجاعی.'
                                        : 'Text Grounding: Manual scholarly review recommended at pinned page.')
                                    : (isFa
                                        ? 'وضعیت انطباق متنی: نیازمند بررسی چشمی وکیل در صفحه ارجاعی.'
                                        : 'Text Grounding: Manual counsel review recommended at pinned page.')}
                            </div>

                            <div className="font-bold text-slate-200 pt-1">
                                {isResearchMode
                                    ? (isFa ? 'تحلیل علمی و دکترینال:' : 'Scholarly & Doctrinal Analysis:')
                                    : (isFa ? 'استدلال حقوقی:' : 'Legal Reasoning:')}
                            </div>
                            <p className="text-[11px] text-slate-300 leading-relaxed">{inspectedCell.reasoning}</p>
                        </div>

                        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2 mt-auto">
                            <button
                                type="button"
                                onClick={() => inspectedCellKey && handleMarkCellVerified(inspectedCellKey)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                                    inspectedCell.verifiedByLawyer
                                        ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                                        : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200'
                                }`}
                            >
                                {inspectedCell.verifiedByLawyer
                                    ? isResearchMode
                                        ? (isFa ? 'تأییدشده توسط پژوهشگر ✓' : 'Verified by Scholar ✓')
                                        : (isFa ? 'تأییدشده توسط وکیل ✓' : 'Verified by Counsel ✓')
                                    : isResearchMode
                                    ? (isFa ? 'ثبت تأیید پژوهشگر' : 'Mark Verified')
                                    : (isFa ? 'ثبت تأیید وکیل' : 'Mark Verified')}
                            </button>
                            {!vault.viewOnlyRestricted && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        await copyTextToClipboard(`${inspectedCell.value}\n\n[${inspectedDoc.name} · ${inspectedCell.pageOrSectionRef}]\n"${inspectedCell.clauseQuote}"`);
                                        setCopiedNotice(isFa ? 'کپی شد' : 'Copied');
                                        setTimeout(() => setCopiedNotice(null), 2000);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                                >
                                    {copiedNotice || (isFa ? 'کپی استناد' : 'Copy Pinpoint')}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
