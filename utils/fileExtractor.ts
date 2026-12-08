import { Part } from '../types';
import JSZip from 'jszip';
import * as mammoth from 'mammoth';

interface PdfJs {
    getDocument: (src: string | ArrayBuffer) => {
        promise: Promise<PdfDocument>;
    };
    GlobalWorkerOptions: {
        workerSrc: string;
    };
    version?: string;
}

interface PdfDocument {
    numPages: number;
    getPage: (pageNumber: number) => Promise<PdfPage>;
}

interface PdfPage {
    getViewport: (options: { scale: number }) => any;
    render: (options: { canvasContext: CanvasRenderingContext2D; viewport: any }) => { promise: Promise<void> };
    getTextContent: () => Promise<{ items: { str: string }[] }>;
    cleanup: () => void;
}

const MIME_BY_EXTENSION: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.doc': 'application/msword',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.xlsm': 'application/vnd.ms-excel.sheet.macroEnabled.12',
    '.xls': 'application/vnd.ms-excel',
    '.odt': 'application/vnd.oasis.opendocument.text',
    '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
    '.odp': 'application/vnd.oasis.opendocument.presentation',
    '.epub': 'application/epub+zip',
    '.rtf': 'application/rtf',
    '.txt': 'text/plain',
    '.md': 'text/markdown',
    '.csv': 'text/csv',
    '.tsv': 'text/tab-separated-values',
    '.json': 'application/json',
    '.jsonl': 'application/x-ndjson',
    '.xml': 'application/xml',
    '.html': 'text/html',
    '.htm': 'text/html',
    '.xhtml': 'application/xhtml+xml',
    '.yaml': 'text/yaml',
    '.yml': 'text/yaml',
    '.toml': 'text/plain',
    '.ini': 'text/plain',
    '.log': 'text/plain',
    '.sql': 'text/plain',
    '.srt': 'text/plain',
    '.vtt': 'text/vtt',
    '.eml': 'message/rfc822',
    '.mbox': 'application/mbox',
    '.msg': 'application/vnd.ms-outlook',
    '.ics': 'text/calendar',
    '.vcf': 'text/vcard',
    '.zip': 'application/zip',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.bmp': 'image/bmp',
    '.svg': 'image/svg+xml',
    '.tif': 'image/tiff',
    '.tiff': 'image/tiff',
    '.heic': 'image/heic',
    '.heif': 'image/heif',
    '.avif': 'image/avif',
    '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.ogg': 'audio/ogg',
    '.opus': 'audio/opus',
    '.flac': 'audio/flac',
    '.weba': 'audio/webm',
    '.amr': 'audio/amr',
    '.mp4': 'video/mp4',
    '.mov': 'video/quicktime',
    '.webm': 'video/webm',
    '.mkv': 'video/x-matroska',
    '.avi': 'video/x-msvideo',
    '.wmv': 'video/x-ms-wmv',
    '.flv': 'video/x-flv',
    '.m4v': 'video/x-m4v',
    '.3gp': 'video/3gpp',
};

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.tif', '.tiff', '.heic', '.heif', '.avif', '.ico']);
const AUDIO_EXTENSIONS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.opus', '.flac', '.weba', '.amr']);
const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.webm', '.mkv', '.avi', '.wmv', '.flv', '.m4v', '.3gp']);

export function getExtensionLower(fileName: string): string {
    const base = (fileName || '').split('/').pop()?.split('\\').pop() || '';
    const idx = base.lastIndexOf('.');
    return idx >= 0 ? base.slice(idx).toLowerCase() : '';
}

export function inferMimeType(file: File): string {
    if (file.type && file.type !== 'application/octet-stream') {
        return file.type;
    }
    const ext = getExtensionLower(file.name);
    return MIME_BY_EXTENSION[ext] || file.type || 'application/octet-stream';
}

export function isMediaFile(file: File): boolean {
    const mime = inferMimeType(file).toLowerCase();
    const ext = getExtensionLower(file.name);
    return (
        (mime.startsWith('image/') && !ext.endsWith('.svg') && mime !== 'image/svg+xml') ||
        mime.startsWith('audio/') ||
        mime.startsWith('video/') ||
        IMAGE_EXTENSIONS.has(ext) ||
        AUDIO_EXTENSIONS.has(ext) ||
        VIDEO_EXTENSIONS.has(ext)
    );
}

async function loadPdfJsFromWindow(): Promise<any> {
    if ((window as any).pdfjsLib) {
        return (window as any).pdfjsLib;
    }

    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
        script.onload = () => {
            const pdfjs = (window as any).pdfjsLib;
            if (pdfjs) {
                pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
                resolve(pdfjs);
            } else {
                reject(new Error('pdfjsLib not found on window after script load'));
            }
        };
        script.onerror = () => {
            reject(new Error('Failed to load pdf.js from CDN'));
        };
        document.head.appendChild(script);
    });
}

async function getPdfJs(): Promise<any> {
    try {
        const pdfjs = (await import('pdfjs-dist/build/pdf.min.mjs')) as any;
        // @ts-ignore
        const pdfjsWorkerUrl = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl.default || pdfjsWorkerUrl;
        return pdfjs;
    } catch (e) {
        console.warn('Failed to import local pdfjs-dist, falling back to CDN script tag...', e);
        try {
            return await loadPdfJsFromWindow();
        } catch (cdnErr) {
            console.error('All PDF.js load attempts failed:', cdnErr);
            throw new Error('امکان بارگذاری کتابخانه پردازش فایل‌های PDF وجود ندارد. لطفاً اتصال اینترنت خود را بررسی کنید.');
        }
    }
}

const arrayBufferCache = new Map<string, ArrayBuffer>();

export async function getFileArrayBuffer(file: File): Promise<ArrayBuffer> {
    const cacheKey = `${file.name}_${file.size}_${file.lastModified}`;
    if (arrayBufferCache.has(cacheKey)) {
        return arrayBufferCache.get(cacheKey)!.slice(0);
    }
    const buffer = await file.arrayBuffer();
    arrayBufferCache.set(cacheKey, buffer);
    return buffer.slice(0);
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    const chunks: string[] = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
    }
    return btoa(chunks.join(''));
}

async function fileToGenerativePart(
    file: File,
    maxDimension: number = 1000,
    jpegQuality: number = 0.6
): Promise<Part> {
    const mime = inferMimeType(file);
    const ext = getExtensionLower(file.name);
    const isImage = mime.startsWith('image/') || IMAGE_EXTENSIONS.has(ext);

    if (isImage) {
        return new Promise<Part>(async (resolve, reject) => {
            try {
                const objectUrl = URL.createObjectURL(file);
                const img = new Image();
                img.onload = () => {
                    try {
                        URL.revokeObjectURL(objectUrl);
                        let width = img.width;
                        let height = img.height;

                        if (width > maxDimension || height > maxDimension) {
                            const ratio = Math.min(maxDimension / width, maxDimension / height);
                            width = Math.max(1, Math.round(width * ratio));
                            height = Math.max(1, Math.round(height * ratio));
                        }

                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) {
                            return reject(new Error('Could not get canvas context'));
                        }
                        ctx.drawImage(img, 0, 0, width, height);

                        const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
                        const base64 = dataUrl.split(',')[1] || '';
                        canvas.width = 0;
                        canvas.height = 0;
                        resolve({
                            inlineData: {
                                mimeType: 'image/jpeg',
                                data: base64,
                            },
                        });
                    } catch (err) {
                        reject(err);
                    }
                };
                img.onerror = async () => {
                    URL.revokeObjectURL(objectUrl);
                    // Fallback for TIFF / HEIC / HEIF / AVIF / exotic image formats that Chromium canvas can't rasterize natively
                    try {
                        if (file.size <= 14 * 1024 * 1024) {
                            const buf = await getFileArrayBuffer(file);
                            resolve({
                                inlineData: {
                                    mimeType: mime.startsWith('image/') ? mime : 'image/jpeg',
                                    data: arrayBufferToBase64(buf),
                                },
                            });
                        } else {
                            reject(new Error(`تصویر '${file.name}' بیش از سقف مجاز ۱۴ مگابایت است.`));
                        }
                    } catch (fallbackErr) {
                        reject(fallbackErr);
                    }
                };
                img.src = objectUrl;
            } catch (err) {
                reject(err);
            }
        });
    }

    // Audio/Video/Other multimodal inlineData — cap at 14MB binary for safe reverse-proxy transfer
    if (file.size > 14 * 1024 * 1024) {
        throw new Error(
            `حجم فایل رسانه‌ای ${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} مگابایت) بیشتر از سقف مجاز ۱۴ مگابایت در هر درخواست است. لطفاً فایل را فشرده کنید یا بخش کوتاه‌تری از آن را بارگذاری نمایید.`
        );
    }
    const buffer = await getFileArrayBuffer(file);
    const resolvedMime =
        mime && mime !== 'application/octet-stream'
            ? mime
            : AUDIO_EXTENSIONS.has(ext)
            ? 'audio/mpeg'
            : VIDEO_EXTENSIONS.has(ext)
            ? 'video/mp4'
            : 'application/octet-stream';

    return {
        inlineData: {
            mimeType: resolvedMime,
            data: arrayBufferToBase64(buffer),
        },
    };
}

const partsCache = new Map<string, Part[]>();

export interface FileExtractionProgressInfo {
    fileName: string;
    fileSize: number;
    phase: 'reading' | 'extracted' | 'vision_scan';
    charCount?: number;
    pageCount?: number;
}

export function isIgnoredSystemOrTempFile(fileName: string): boolean {
    const baseName = fileName.split('/').pop()?.split('\\').pop() || fileName;
    const lowerBase = baseName.toLowerCase();
    return (
        baseName.startsWith('~$') ||
        baseName.startsWith('._') ||
        lowerBase === '.ds_store' ||
        lowerBase === 'thumbs.db' ||
        lowerBase === 'desktop.ini'
    );
}

export async function processFilesForGemini(
    files: File[],
    returnOnlyMedia: boolean = false,
    onFileProgress?: (info: FileExtractionProgressInfo) => void
): Promise<Part[]> {
    const cleanFiles = (files || []).filter((f) => f && !isIgnoredSystemOrTempFile(f.name));
    if (cleanFiles.length === 0) return [];
    const cacheKey = cleanFiles.map((f) => `${f.name}_${f.size}_${f.lastModified}`).join('|') + '_' + returnOnlyMedia;
    if (partsCache.has(cacheKey)) {
        if (onFileProgress) {
            for (const f of cleanFiles) {
                onFileProgress({ fileName: f.name, fileSize: f.size, phase: 'extracted' });
            }
        }
        return partsCache.get(cacheKey)!;
    }

    const allParts: Part[] = [];
    const textFileContents: string[] = [];
    const mediaFiles: File[] = [];

    // Expand .zip archives transparently if dropped/attached directly in chat, wizard, or follow-ups
    const queueFiles: File[] = [];
    for (const f of cleanFiles) {
        const lower = f.name.toLowerCase();
        if (lower.endsWith('.zip') || f.type === 'application/zip' || f.type === 'application/x-zip-compressed') {
            try {
                const expanded = await expandArchiveAndFiles([f]);
                if (expanded.length > 0) {
                    const maxUnpacked = expanded.slice(0, 25);
                    for (const item of maxUnpacked) {
                        queueFiles.push(item.file);
                    }
                    if (expanded.length > 25) {
                        textFileContents.push(
                            `[ARCHIVE NOTICE (${f.name}): Unpacked first 25 of ${expanded.length} files inside ZIP archive.]`
                        );
                    }
                } else {
                    queueFiles.push(f);
                }
            } catch {
                queueFiles.push(f);
            }
        } else {
            queueFiles.push(f);
        }
    }

    for (const file of queueFiles) {
        onFileProgress?.({ fileName: file.name, fileSize: file.size, phase: 'reading' });

        const lowerFileName = file.name.toLowerCase();
        const mime = inferMimeType(file).toLowerCase();
        const isPdf = mime === 'application/pdf' || lowerFileName.endsWith('.pdf');

        if (isMediaFile(file)) {
            mediaFiles.push(file);
            continue;
        }

        // Handle PDF + EVERY structured/text/office/spreadsheet/ebook/legacy/arbitrary format via universal extractor
        try {
            let text = await extractTextFromFile(file);
            const isImageOnlyPlaceholder =
                text.includes('[سند فاقد متن قابل خوانش') || text.includes('[سند به صورت تصویری یا اسکن‌شده');

            if (text.trim().length > 0 && !isImageOnlyPlaceholder) {
                const MAX_FILE_CHARS = 100000;
                const originalLen = text.length;
                if (text.length > MAX_FILE_CHARS) {
                    text =
                        text.substring(0, MAX_FILE_CHARS) +
                        '\n\n[توجه: این سند به دلیل محدودیت حجم کوتاه شده است. / Note: This document has been truncated due to size limits.]';
                }
                textFileContents.push(`--- START OF FILE: ${file.name} ---\n\n${text}\n\n--- END OF FILE: ${file.name} ---`);
                onFileProgress?.({ fileName: file.name, fileSize: file.size, phase: 'extracted', charCount: originalLen });
            }

            if (isPdf && (text.trim().length === 0 || isImageOnlyPlaceholder)) {
                console.warn(`No text extracted from PDF '${file.name}'. Treating it as an image-based document.`);
                onFileProgress?.({ fileName: file.name, fileSize: file.size, phase: 'vision_scan' });
                mediaFiles.push(file);
            }
        } catch (err) {
            // Even on hard PDF/extraction exception, never drop user context silently — rethrow explicit actionable PDF errors only
            throw err;
        }
    }

    if (textFileContents.length > 0 && !returnOnlyMedia) {
        let combinedText = textFileContents.join('\n\n');
        const MAX_COMBINED_TEXT_CHARS = 150000;
        if (combinedText.length > MAX_COMBINED_TEXT_CHARS) {
            combinedText =
                combinedText.substring(0, MAX_COMBINED_TEXT_CHARS) +
                '\n\n[توجه: اسناد بارگذاری‌شده به دلیل محدودیت حجم، در مجموع کوتاه شده‌اند. / Note: Uploaded documents have been truncated in total due to size limits.]';
        }
        allParts.push({ text: combinedText });
    }

    const MAX_TOTAL_MEDIA_BASE64_BYTES = 9 * 1024 * 1024;
    let totalMediaBase64Bytes = 0;
    const totalMediaFiles = mediaFiles.length;
    const adaptiveMaxDim = totalMediaFiles > 8 ? 720 : totalMediaFiles > 3 ? 850 : 1000;
    const adaptiveQuality = totalMediaFiles > 8 ? 0.42 : totalMediaFiles > 3 ? 0.5 : 0.6;

    for (const file of mediaFiles) {
        if (totalMediaBase64Bytes >= MAX_TOTAL_MEDIA_BASE64_BYTES) {
            allParts.push({
                text: `[SYSTEM NOTICE: Attachment '${file.name}' was omitted because cumulative media attachments reached the safe server proxy limit (~9MB). Suggest analyzing remaining files in smaller batches.]`,
            });
            continue;
        }

        const isPdf = inferMimeType(file) === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        if (isPdf) {
            try {
                const pdfjs = await getPdfJs();
                const pdf = await pdfjs.getDocument(await getFileArrayBuffer(file)).promise;

                const MAX_IMAGE_PAGES = 10;
                const pagesToProcess = Math.min(pdf.numPages, MAX_IMAGE_PAGES);
                const pdfScale = totalMediaFiles > 2 ? 0.65 : 0.8;
                const pdfQuality = totalMediaFiles > 2 ? 0.42 : 0.5;

                allParts.push({ text: `\n[--- شروع فایل تصویری/اسکن‌شده: ${file.name} ---]\n` });
                let processedPages = 0;
                for (let i = 1; i <= pagesToProcess; i++) {
                    if (totalMediaBase64Bytes >= MAX_TOTAL_MEDIA_BASE64_BYTES) {
                        break;
                    }
                    const page = await pdf.getPage(i);
                    const viewport = page.getViewport({ scale: pdfScale });
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d');

                    if (context) {
                        canvas.height = viewport.height;
                        canvas.width = viewport.width;

                        await page.render({ canvasContext: context, viewport: viewport }).promise;

                        const dataUrl = canvas.toDataURL('image/jpeg', pdfQuality);
                        const base64 = dataUrl.split(',')[1] || '';
                        totalMediaBase64Bytes += base64.length;
                        processedPages++;
                        allParts.push({ text: `صفحه ${i} از فایل ${file.name}:` });
                        allParts.push({
                            inlineData: {
                                mimeType: 'image/jpeg',
                                data: base64,
                            },
                        });
                    }

                    if (page.cleanup) page.cleanup();
                    canvas.width = 0;
                    canvas.height = 0;
                }
                allParts.push({ text: `\n[--- پایان فایل تصویری/اسکن‌شده: ${file.name} ---]\n` });

                if (pdf.numPages > processedPages) {
                    console.warn(`PDF truncated: processed first ${processedPages} pages of ${pdf.numPages} to stay within safe upload limits.`);
                    allParts.push({
                        text: `[SYSTEM NOTICE: Scanned PDF '${file.name}': processed ${processedPages} of ${pdf.numPages} pages within safe payload budget.]`,
                    });
                }
                onFileProgress?.({ fileName: file.name, fileSize: file.size, phase: 'vision_scan', pageCount: processedPages });
            } catch (err: any) {
                if (err.name === 'PasswordException') {
                    throw new Error(`خطا: فایل PDF با نام '${file.name}' دارای رمز عبور است. لطفاً ابتدا رمز فایل را حذف کرده و مجدداً بارگذاری نمایید.`);
                }
                console.error(`Error processing PDF ${file.name} as image:`, err);
                throw new Error(
                    `خطا در پردازش تصویری فایل PDF با نام '${file.name}'. علت محتمل: فایل آسیب‌دیده است یا رمزگذاری غیرقابل دسترس دارد. راهکار: با گزینه "Print to PDF" مجدداً فایل را ذخیره کنید.`
                );
            }
        } else {
            const nearBudget = totalMediaBase64Bytes > 6 * 1024 * 1024;
            const part = await fileToGenerativePart(
                file,
                nearBudget ? 680 : adaptiveMaxDim,
                nearBudget ? 0.38 : adaptiveQuality
            );
            const dataLen = (part as any)?.inlineData?.data?.length || 0;
            if (totalMediaBase64Bytes + dataLen > MAX_TOTAL_MEDIA_BASE64_BYTES && totalMediaBase64Bytes > 0) {
                allParts.push({
                    text: `[SYSTEM NOTICE: Media '${file.name}' exceeded cumulative ~9MB single-request upload budget. Please send in smaller batches if needed.]`,
                });
                continue;
            }
            totalMediaBase64Bytes += dataLen;
            allParts.push({ text: `\n[--- فایل رسانه‌ای/تصویری: ${file.name} ---]\n` });
            allParts.push(part);
            onFileProgress?.({ fileName: file.name, fileSize: file.size, phase: 'extracted' });
        }
    }

    partsCache.set(cacheKey, allParts);
    return allParts;
}

const textCache = new Map<string, string>();

// --- Universal Encoding & Format Helpers ---

function decodeBufferSmart(arrayBuffer: ArrayBuffer): string {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length === 0) return '';

    // Check BOM headers first
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le', { fatal: false }).decode(arrayBuffer);
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be', { fatal: false }).decode(arrayBuffer);
    }
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
        return new TextDecoder('utf-8', { fatal: false }).decode(arrayBuffer);
    }

    // Try strict UTF-8
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(arrayBuffer);
    } catch {
        // Check if UTF-16LE without BOM (frequent ASCII-null pattern)
        let evenNulls = 0;
        const sampleLen = Math.min(bytes.length, 400);
        for (let i = 1; i < sampleLen; i += 2) {
            if (bytes[i] === 0x00) evenNulls++;
        }
        if (sampleLen > 20 && evenNulls / (sampleLen / 2) > 0.35) {
            return new TextDecoder('utf-16le', { fatal: false }).decode(arrayBuffer);
        }

        // Try Windows-1256 (standard legacy Persian/Arabic encoding) if high-bit Arabic chars appear
        try {
            const win1256 = new TextDecoder('windows-1256', { fatal: false }).decode(arrayBuffer);
            if (/[\u0600-\u06FF]/.test(win1256)) {
                return win1256;
            }
        } catch {
            // ignore if browser lacks windows-1256
        }

        return new TextDecoder('utf-8', { fatal: false }).decode(arrayBuffer);
    }
}

function isMostlyPrintableText(sample: string): boolean {
    if (!sample) return false;
    const len = Math.min(sample.length, 2000);
    let controlCount = 0;
    for (let i = 0; i < len; i++) {
        const code = sample.charCodeAt(i);
        if (code === 0xfffd || (code < 32 && code !== 9 && code !== 10 && code !== 13)) {
            controlCount++;
        }
    }
    return controlCount / len < 0.08;
}

function extractReadableStringsFromBinary(arrayBuffer: ArrayBuffer, fileName: string, mime: string): string {
    const bytes = new Uint8Array(arrayBuffer);
    const segments: string[] = [];
    const seen = new Set<string>();

    const pushCleanSegment = (raw: string) => {
        const cleaned = raw.replace(/\s+/g, ' ').trim();
        if (cleaned.length < 4) return;
        // Skip internal OLE / binary boilerplate strings
        if (/^(Root Entry|WordDocument|1Table|0Table|SummaryInformation|DocumentSummaryInformation|CompObj|MsoDataStore|Microsoft Word|Normal\.dotm?|Times New Roman|Arial|Calibri)$/i.test(cleaned)) {
            return;
        }
        if (/^[0-9A-F]{8}-[0-9A-F]{4}-/i.test(cleaned)) return;
        if (!seen.has(cleaned)) {
            seen.add(cleaned);
            segments.push(cleaned);
        }
    };

    // Pass 1: UTF-16LE Unicode runs (captures Persian/Arabic/Latin inside legacy .doc, .xls, .ppt, .msg)
    let utf16Run = '';
    for (let i = 0; i + 1 < bytes.length; i += 2) {
        const code = bytes[i] | (bytes[i + 1] << 8);
        const isReadableChar =
            (code >= 0x0020 && code <= 0x007e) ||
            code === 0x000a ||
            code === 0x000d ||
            code === 0x0009 ||
            (code >= 0x0600 && code <= 0x06ff) ||
            (code >= 0x0750 && code <= 0x077f) ||
            (code >= 0xfb50 && code <= 0xfdff) ||
            (code >= 0xfe70 && code <= 0xfeff) ||
            code === 0x200c ||
            code === 0x200d ||
            (code >= 0x00a0 && code <= 0x024f);

        if (isReadableChar) {
            utf16Run += String.fromCharCode(code);
        } else {
            if (utf16Run.length >= 4) pushCleanSegment(utf16Run);
            utf16Run = '';
        }
    }
    if (utf16Run.length >= 4) pushCleanSegment(utf16Run);

    // Pass 2: Windows-1256 / ASCII 8-bit text runs (captures legacy 8-bit Persian/English strings inside binary docs)
    let winDecoder: TextDecoder | null = null;
    try {
        winDecoder = new TextDecoder('windows-1256', { fatal: false });
    } catch {
        winDecoder = null;
    }

    const runBytes: number[] = [];
    const flush8BitRun = () => {
        if (runBytes.length >= 5) {
            const arr = new Uint8Array(runBytes);
            const str = winDecoder ? winDecoder.decode(arr) : new TextDecoder('utf-8', { fatal: false }).decode(arr);
            if (/[\u0600-\u06FFA-Za-z0-9]{3,}/.test(str)) {
                pushCleanSegment(str);
            }
        }
        runBytes.length = 0;
    };

    for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        const isOkByte =
            (b >= 0x20 && b <= 0x7e) ||
            b === 0x0a ||
            b === 0x0d ||
            b === 0x09 ||
            (b >= 0xc0 && b <= 0xff) ||
            b === 0x81 ||
            b === 0x8d ||
            b === 0x8e ||
            b === 0x90 ||
            b === 0x98 ||
            b === 0x9d ||
            b === 0x9e ||
            b === 0xa1 ||
            b === 0xba ||
            b === 0xbf;
        if (isOkByte) {
            runBytes.push(b);
        } else {
            flush8BitRun();
        }
    }
    flush8BitRun();

    const header = `[فایل استخراج‌شده | File Metadata: ${fileName} | MIME: ${mime} | Size: ${bytes.length.toLocaleString()} bytes]`;
    if (segments.length === 0) {
        return `${header}\n[توجه: این فایل دارای ساختار باینری فاقد رشته متنی قابل‌خوانش مستقیم است. در صورت نیاز به OCR یا تحلیل دیداری، فایل را در قالب تصویر یا PDF بارگذاری یا محتوای آن را پیوست کنید.]`;
    }
    return `${header}\n\n${segments.join('\n')}`;
}

function stripHtmlContent(rawHtml: string): string {
    const cleaned = rawHtml
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<head[\s\S]*?<\/head>/gi, ' ')
        .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/section|\/article)[^>]*>/gi, '\n')
        .replace(/<(td|th)[^>]*>/gi, ' | ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&zwnj;/gi, '\u200c')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    return cleaned;
}

async function extractTextFromDocxXmlFallback(arrayBuffer: ArrayBuffer): Promise<string> {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const parser = new DOMParser();
    const parts: string[] = [];
    const targetXmls = Object.keys(zip.files)
        .filter((k) => /^word\/(document|header\d+|footer\d+|footnotes|endnotes)\.xml$/i.test(k))
        .sort();

    for (const path of targetXmls) {
        const xmlStr = await zip.files[path].async('text');
        const doc = parser.parseFromString(xmlStr, 'application/xml');
        const pNodes = doc.getElementsByTagName('w:p');
        const lines: string[] = [];
        for (let i = 0; i < pNodes.length; i++) {
            const tNodes = pNodes[i].getElementsByTagName('w:t');
            let line = '';
            for (let j = 0; j < tNodes.length; j++) {
                line += tNodes[j].textContent || '';
            }
            if (line.trim()) lines.push(line.trim());
        }
        if (lines.length > 0) {
            parts.push(lines.join('\n'));
        }
    }
    return parts.join('\n\n');
}

async function extractTextFromSpreadsheetZip(arrayBuffer: ArrayBuffer, ext: string): Promise<string> {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const parser = new DOMParser();

    if (ext === '.ods') {
        const contentFile = zip.files['content.xml'];
        if (!contentFile) return '';
        const xmlStr = await contentFile.async('text');
        const doc = parser.parseFromString(xmlStr, 'application/xml');
        const tables = doc.getElementsByTagName('table:table');
        const out: string[] = [];
        for (let t = 0; t < tables.length; t++) {
            const sheetName = tables[t].getAttribute('table:name') || `Sheet ${t + 1}`;
            const rows = tables[t].getElementsByTagName('table:table-row');
            const rowLines: string[] = [];
            for (let r = 0; r < rows.length; r++) {
                const cells = rows[r].getElementsByTagName('table:table-cell');
                const vals: string[] = [];
                for (let c = 0; c < cells.length; c++) {
                    const text = (cells[c].textContent || '').replace(/\s+/g, ' ').trim();
                    if (text) vals.push(text);
                }
                if (vals.length > 0) rowLines.push(`| ${vals.join(' | ')} |`);
            }
            if (rowLines.length > 0) {
                out.push(`[Sheet: ${sheetName}]\n${rowLines.join('\n')}`);
            }
        }
        return out.join('\n\n');
    }

    // XLSX / XLSM
    const sharedStrings: string[] = [];
    const ssFile = zip.files['xl/sharedStrings.xml'];
    if (ssFile) {
        const ssXml = await ssFile.async('text');
        const ssDoc = parser.parseFromString(ssXml, 'application/xml');
        const siNodes = ssDoc.getElementsByTagName('si');
        for (let i = 0; i < siNodes.length; i++) {
            const tNodes = siNodes[i].getElementsByTagName('t');
            let combined = '';
            for (let j = 0; j < tNodes.length; j++) {
                combined += tNodes[j].textContent || '';
            }
            sharedStrings.push(combined);
        }
    }

    const sheetNames: string[] = [];
    const wbFile = zip.files['xl/workbook.xml'];
    if (wbFile) {
        const wbXml = await wbFile.async('text');
        const wbDoc = parser.parseFromString(wbXml, 'application/xml');
        const sheetEls = wbDoc.getElementsByTagName('sheet');
        for (let i = 0; i < sheetEls.length; i++) {
            sheetNames.push(sheetEls[i].getAttribute('name') || `Sheet ${i + 1}`);
        }
    }

    const sheetFiles = Object.keys(zip.files)
        .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
        .sort((a, b) => {
            const na = parseInt(a.match(/sheet(\d+)/i)?.[1] || '0', 10);
            const nb = parseInt(b.match(/sheet(\d+)/i)?.[1] || '0', 10);
            return na - nb;
        });

    const out: string[] = [];
    for (let idx = 0; idx < sheetFiles.length; idx++) {
        const sheetXml = await zip.files[sheetFiles[idx]].async('text');
        const sDoc = parser.parseFromString(sheetXml, 'application/xml');
        const rows = sDoc.getElementsByTagName('row');
        const rowLines: string[] = [];

        for (let r = 0; r < rows.length && r < 2500; r++) {
            const cells = rows[r].getElementsByTagName('c');
            const vals: string[] = [];
            for (let c = 0; c < cells.length; c++) {
                const cell = cells[c];
                const cellType = cell.getAttribute('t');
                let val = '';
                if (cellType === 's') {
                    const vNode = cell.getElementsByTagName('v')[0];
                    const sIdx = vNode ? parseInt(vNode.textContent || '-1', 10) : -1;
                    val = sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : '';
                } else if (cellType === 'inlineStr') {
                    val = cell.textContent || '';
                } else {
                    const vNode = cell.getElementsByTagName('v')[0];
                    val = vNode ? vNode.textContent || '' : cell.textContent || '';
                }
                const cleaned = val.replace(/\s+/g, ' ').trim();
                if (cleaned) vals.push(cleaned);
            }
            if (vals.length > 0) {
                rowLines.push(`| ${vals.join(' | ')} |`);
            }
        }

        if (rowLines.length > 0) {
            const label = sheetNames[idx] || `Sheet ${idx + 1}`;
            out.push(`[Sheet: ${label}]\n${rowLines.join('\n')}`);
        }
    }

    return out.join('\n\n');
}

async function extractTextFromOpenDocumentTextOrPresentation(arrayBuffer: ArrayBuffer): Promise<string> {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const contentFile = zip.files['content.xml'];
    if (!contentFile) return '';
    const xmlStr = await contentFile.async('text');
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlStr, 'application/xml');
    const lines: string[] = [];
    const blocks = doc.querySelectorAll('p, h');
    blocks.forEach((node) => {
        const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) lines.push(text);
    });
    if (lines.length === 0) {
        return stripHtmlContent(xmlStr);
    }
    return lines.join('\n\n');
}

async function extractTextFromEpub(arrayBuffer: ArrayBuffer): Promise<string> {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const htmlFiles = Object.keys(zip.files)
        .filter((k) => /\.(xhtml|html|htm)$/i.test(k) && !zip.files[k].dir)
        .sort();
    const chapters: string[] = [];
    for (const path of htmlFiles) {
        const raw = await zip.files[path].async('text');
        const cleaned = stripHtmlContent(raw);
        if (cleaned.length > 20) {
            chapters.push(`[${path}]\n${cleaned}`);
        }
    }
    return chapters.join('\n\n');
}

async function extractTextFromFileInternal(file: File): Promise<string> {
    const arrayBuffer = await getFileArrayBuffer(file);
    const lowerName = file.name.toLowerCase();
    const ext = getExtensionLower(file.name);
    const mime = inferMimeType(file).toLowerCase();

    // Check magic bytes to recognize misnamed files (e.g., RTF or HTML or ZIP saved with .doc extension)
    const headBytes = new Uint8Array(arrayBuffer.slice(0, 16));
    const headAscii = String.fromCharCode(...headBytes);
    const isMagicPdf = headAscii.startsWith('%PDF-');
    const isMagicZip = headBytes.length >= 2 && headBytes[0] === 0x50 && headBytes[1] === 0x4b;
    const isMagicRtf = headAscii.trimStart().startsWith('{\\rtf');
    const isMagicHtml = /^\s*<(?:!doctype\s+html|html|head|body)/i.test(headAscii);

    const isPdf = isMagicPdf || mime === 'application/pdf' || ext === '.pdf';
    const isDocx = mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || ext === '.docx';
    const isPptx = mime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' || ext === '.pptx';
    const isSpreadsheetZip = ext === '.xlsx' || ext === '.xlsm' || ext === '.ods';
    const isOdtOdp = ext === '.odt' || ext === '.odp';
    const isEpub = ext === '.epub' || mime === 'application/epub+zip';
    const isEmail = ext === '.eml' || ext === '.mbox' || mime === 'message/rfc822';
    const isRtf = isMagicRtf || ext === '.rtf' || mime === 'application/rtf' || mime === 'text/rtf';
    const isHtml = isMagicHtml || ext === '.html' || ext === '.htm' || ext === '.xhtml' || mime === 'text/html';
    const isXmlLike = ext === '.xml' || ext === '.svg' || mime === 'application/xml' || mime === 'text/xml' || mime === 'image/svg+xml';

    if (isMediaFile(file)) {
        return `[فایل رسانه‌ای/تصویری: ${file.name} | نوع: ${mime} | حجم: ${file.size.toLocaleString()} بایت — آماده تحلیل دیداری/شنیداری در بخش گفتگو یا کارگاه ادله چندرسانه‌ای]`;
    }

    if (isPdf) {
        try {
            const pdfjs = await getPdfJs();
            const pdf = await pdfjs.getDocument(arrayBuffer).promise;

            const MAX_TEXT_PAGES = 2000;
            const pagesToRead = Math.min(pdf.numPages, MAX_TEXT_PAGES);
            const PDF_BATCH_SIZE = 12;
            const textContents: string[] = [];

            for (let startPage = 1; startPage <= pagesToRead; startPage += PDF_BATCH_SIZE) {
                const endPage = Math.min(startPage + PDF_BATCH_SIZE - 1, pagesToRead);
                const batchPromises: Promise<string>[] = [];
                for (let i = startPage; i <= endPage; i++) {
                    batchPromises.push(
                        (async () => {
                            try {
                                const page = await pdf.getPage(i);
                                const textContent = await page.getTextContent();
                                const pageText = textContent.items.map((item: any) => item.str).join(' ');
                                if (page.cleanup) page.cleanup();
                                return pageText;
                            } catch (e) {
                                console.error(`Error reading page ${i}:`, e);
                                return '';
                            }
                        })()
                    );
                }
                const batchResults = await Promise.all(batchPromises);
                textContents.push(...batchResults);
            }

            const finalText = textContents.join('\n\n');
            if (finalText.trim().length < 50) {
                return '[سند به صورت تصویری یا اسکن‌شده شناسایی شد. هوش مصنوعی قادر به رؤیت تصاویر پیوست‌شده این فایل است. محتوای این فایل مستقیماً توسط بینایی ماشین (AI Vision) از روی عکس‌ها بررسی خواهد شد.]';
            }
            return finalText;
        } catch (err: any) {
            if (err.name === 'PasswordException') {
                throw new Error(`خطا: فایل PDF با نام '${file.name}' دارای رمز عبور است. لطفاً ابتدا رمز فایل را حذف کرده و مجدداً بارگذاری نمایید.`);
            }
            console.error(`Error extracting text from PDF ${file.name}:`, err);
            throw new Error(
                `خطا در خوانش فایل PDF با نام '${file.name}'. علت محتمل: فایل آسیب‌دیده، فرمت غیرمعمول و یا استفاده از فونت‌های غیرقابل استخراج است. راهکار: لطفاً فایل را در یک نرم‌افزار PDF باز کرده و با گزینه "Print to PDF" مجدداً ذخیره کنید.`
            );
        }
    }

    if (isDocx && isMagicZip) {
        if (isIgnoredSystemOrTempFile(file.name)) {
            throw new Error(`فایل '${file.name}' یک فایل قفل موقت Word است و حاوی متن سند نیست.`);
        }
        try {
            const result = await mammoth.extractRawText({ arrayBuffer });
            if (result.value && result.value.trim().length > 0) {
                return result.value;
            }
        } catch {
            // Fall through to XML parser
        }
        try {
            const xmlText = await extractTextFromDocxXmlFallback(arrayBuffer);
            if (xmlText.trim().length > 0) return xmlText;
        } catch {
            // Fall through to binary recovery
        }
    }

    if (isPptx && isMagicZip) {
        return extractTextFromPptx(arrayBuffer);
    }

    if (isSpreadsheetZip && isMagicZip) {
        try {
            const sheetText = await extractTextFromSpreadsheetZip(arrayBuffer, ext);
            if (sheetText.trim().length > 0) return sheetText;
        } catch (err) {
            console.warn(`Spreadsheet XML parse failed for ${file.name}, using fallback:`, err);
        }
    }

    if (isOdtOdp && isMagicZip) {
        try {
            const odText = await extractTextFromOpenDocumentTextOrPresentation(arrayBuffer);
            if (odText.trim().length > 0) return odText;
        } catch (err) {
            console.warn(`OpenDocument parse failed for ${file.name}, using fallback:`, err);
        }
    }

    if (isEpub && isMagicZip) {
        try {
            const epubText = await extractTextFromEpub(arrayBuffer);
            if (epubText.trim().length > 0) return epubText;
        } catch (err) {
            console.warn(`EPUB parse failed for ${file.name}, using fallback:`, err);
        }
    }

    // Generic ZIP archive (if passed straight into extractTextFromFile)
    if (isMagicZip && !isDocx && !isPptx) {
        try {
            const expanded = await expandArchiveAndFiles([file]);
            if (expanded.length > 0) {
                const aggregated: string[] = [];
                for (const item of expanded.slice(0, 15)) {
                    if (isMediaFile(item.file)) {
                        aggregated.push(`[فایل رسانه‌ای درون بسته: ${item.relativePath || item.file.name}]`);
                    } else {
                        const innerText = await extractTextFromFileInternal(item.file).catch(() => '');
                        if (innerText.trim()) {
                            aggregated.push(`--- فایل درون بایگانی: ${item.relativePath || item.file.name} ---\n${innerText.slice(0, 15000)}`);
                        }
                    }
                }
                if (aggregated.length > 0) {
                    return aggregated.join('\n\n');
                }
            }
        } catch {
            // Fall through
        }
    }

    if (isRtf) {
        const raw = decodeBufferSmart(arrayBuffer);
        return stripRtfMarkup(raw);
    }

    if (isEmail) {
        const raw = decodeBufferSmart(arrayBuffer);
        return parseEmlContent(raw).body;
    }

    if (isHtml) {
        const raw = decodeBufferSmart(arrayBuffer);
        return stripHtmlContent(raw);
    }

    if (isXmlLike) {
        const raw = decodeBufferSmart(arrayBuffer);
        const textOnly = stripHtmlContent(raw);
        return textOnly.trim().length > 10 ? textOnly : raw;
    }

    // Plain text, structured text (.txt, .md, .json, .csv, .tsv, .yaml, .sql, .log, .srt, .vtt, code, etc.) OR misnamed text files
    const decoded = decodeBufferSmart(arrayBuffer);
    if (isMostlyPrintableText(decoded) && decoded.trim().length > 0) {
        return decoded;
    }

    // Universal binary / legacy Office (.doc, .xls, .ppt, .msg, .pages, .wpd, arbitrary binary) recovery
    return extractReadableStringsFromBinary(arrayBuffer, file.name, mime);
}

function stripRtfMarkup(raw: string): string {
    if (!raw || !raw.trim().startsWith('{\\rtf')) return raw;
    return raw
        .replace(/\{\\\*(?:[^{}]|\{[^{}]*\})*\}/g, ' ')
        .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info)(?:[^{}]|\{[^{}]*\})*\}/gi, ' ')
        .replace(/\\u(-?\d+)\??/g, (_m, code) => {
            const num = parseInt(code, 10);
            const charCode = num < 0 ? num + 65536 : num;
            return String.fromCharCode(charCode);
        })
        .replace(/\\par\b|\\line\b/gi, '\n')
        .replace(/\\tab\b/gi, '\t')
        .replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
        .replace(/[{}]/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export async function extractTextFromFile(file: File): Promise<string> {
    const cacheKey = `${file.name}_${file.size}_${file.lastModified}`;
    if (textCache.has(cacheKey)) {
        return textCache.get(cacheKey)!;
    }
    const text = await extractTextFromFileInternal(file);
    textCache.set(cacheKey, text);
    return text;
}

export async function extractTextFromPptx(arrayBuffer: ArrayBuffer): Promise<string> {
    try {
        const zip = await JSZip.loadAsync(arrayBuffer);
        const slideTextParts: string[] = [];
        const parser = new DOMParser();

        const slideFiles = Object.keys(zip.files)
            .filter((name) => name.startsWith('ppt/slides/slide') && name.endsWith('.xml'))
            .sort((a, b) => {
                const numA = parseInt(a.replace('ppt/slides/slide', '').replace('.xml', ''), 10);
                const numB = parseInt(b.replace('ppt/slides/slide', '').replace('.xml', ''), 10);
                return numA - numB;
            });

        for (const slideFile of slideFiles) {
            const slideXml = await zip.files[slideFile].async('text');
            const doc = parser.parseFromString(slideXml, 'application/xml');
            const textNodes = doc.getElementsByTagName('a:t');
            const slideText: string[] = [];

            for (let i = 0; i < textNodes.length; i++) {
                const nodeText = textNodes[i].textContent;
                if (nodeText && nodeText.trim()) {
                    slideText.push(nodeText.trim());
                }
            }

            const slideNum = slideFile.replace('ppt/slides/slide', '').replace('.xml', '');
            let notesLine = '';
            const notesPath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
            if (zip.files[notesPath]) {
                try {
                    const notesXml = await zip.files[notesPath].async('text');
                    const nDoc = parser.parseFromString(notesXml, 'application/xml');
                    const nNodes = nDoc.getElementsByTagName('a:t');
                    const nTexts: string[] = [];
                    for (let i = 0; i < nNodes.length; i++) {
                        const nt = nNodes[i].textContent;
                        if (nt && nt.trim()) nTexts.push(nt.trim());
                    }
                    if (nTexts.length > 0) {
                        notesLine = `\n[Speaker Notes]: ${nTexts.join(' ')}`;
                    }
                } catch {
                    // ignore speaker notes errors
                }
            }

            if (slideText.length > 0 || notesLine) {
                slideTextParts.push(`[Slide ${slideNum}]\n${slideText.join(' ')}${notesLine}`);
            }
        }

        return slideTextParts.join('\n\n');
    } catch (err: any) {
        console.error('Error extracting text from PPTX:', err);
        throw new Error(
            `خطا در خوانش محتوای متنی پاورپوینت. علت محتمل: ساختار فایل آسیب‌دیده یا دارای المان‌های غیرمتنی پیچیده است. راهکار: فایل را به صورت PDF خروجی بگیرید و بارگذاری کنید.`
        );
    }
}

export interface ExpandedVaultFileItem {
    file: File;
    sourceChannel: 'upload' | 'zip_archive' | 'email_eml';
    relativePath?: string;
}

export interface ExtractedVaultResult {
    text: string;
    pageCount: number;
    chunks: Array<{ id: string; pageNumber: number; paragraphIndex: number; text: string }>;
    emailMeta?: {
        subject?: string;
        from?: string;
        to?: string;
        date?: string;
    };
}

export function parseEmlContent(raw: string): {
    body: string;
    emailMeta: { subject?: string; from?: string; to?: string; date?: string };
} {
    const normalized = raw.replace(/\r\n/g, '\n');
    const splitIdx = normalized.indexOf('\n\n');
    const headerBlock = splitIdx > 0 ? normalized.slice(0, splitIdx) : '';
    const bodyBlock = splitIdx > 0 ? normalized.slice(splitIdx + 2) : normalized;

    const getHeader = (name: string): string | undefined => {
        const re = new RegExp(`^${name}:\\s*(.+)$`, 'im');
        const m = re.exec(headerBlock);
        return m ? m[1].trim() : undefined;
    };

    const emailMeta = {
        subject: getHeader('Subject'),
        from: getHeader('From'),
        to: getHeader('To'),
        date: getHeader('Date'),
    };

    const cleanedBody = bodyBlock
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/=\n/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    const headerSummary = [
        emailMeta.subject ? `Subject: ${emailMeta.subject}` : '',
        emailMeta.from ? `From: ${emailMeta.from}` : '',
        emailMeta.to ? `To: ${emailMeta.to}` : '',
        emailMeta.date ? `Date: ${emailMeta.date}` : '',
    ]
        .filter(Boolean)
        .join('\n');

    return {
        body: headerSummary ? `${headerSummary}\n\n${cleanedBody}` : cleanedBody,
        emailMeta,
    };
}

export async function expandArchiveAndFiles(files: File[]): Promise<ExpandedVaultFileItem[]> {
    const result: ExpandedVaultFileItem[] = [];

    for (const file of files) {
        if (!file || isIgnoredSystemOrTempFile(file.name)) {
            continue;
        }
        const lowerName = file.name.toLowerCase();
        if (lowerName.endsWith('.zip')) {
            try {
                const buf = await getFileArrayBuffer(file);
                const zip = await JSZip.loadAsync(buf);
                const entries = Object.keys(zip.files).sort();
                for (const entryPath of entries) {
                    const entry = zip.files[entryPath];
                    if (entry.dir || entryPath.startsWith('__MACOSX') || isIgnoredSystemOrTempFile(entryPath)) {
                        continue;
                    }
                    const blob = await entry.async('blob');
                    const baseName = entryPath.split('/').pop() || entryPath;
                    const ext = getExtensionLower(baseName);
                    const inferredMime = MIME_BY_EXTENSION[ext] || blob.type || 'application/octet-stream';
                    const extractedFile = new File([blob], baseName, { type: inferredMime });
                    result.push({
                        file: extractedFile,
                        sourceChannel: ext === '.eml' || ext === '.mbox' ? 'email_eml' : 'zip_archive',
                        relativePath: `${file.name}/${entryPath}`,
                    });
                }
            } catch (err: any) {
                console.warn(`Could not unpack ZIP '${file.name}':`, err?.message || err);
            }
            continue;
        }

        const isEmail = lowerName.endsWith('.eml') || lowerName.endsWith('.mbox');
        result.push({
            file,
            sourceChannel: isEmail ? 'email_eml' : 'upload',
            relativePath: (file as any).webkitRelativePath || undefined,
        });
    }

    return result;
}

function splitParagraphChunks(pageText: string, pageNumber: number): Array<{ id: string; pageNumber: number; paragraphIndex: number; text: string }> {
    const rawParas = pageText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0);

    if (rawParas.length === 0 && pageText.trim()) {
        return [{ id: `p${pageNumber}-1`, pageNumber, paragraphIndex: 1, text: pageText.trim() }];
    }

    const chunks: Array<{ id: string; pageNumber: number; paragraphIndex: number; text: string }> = [];
    let buffer = '';
    let idx = 1;
    for (const para of rawParas) {
        if ((buffer + '\n\n' + para).length > 1100 && buffer.length > 0) {
            chunks.push({ id: `p${pageNumber}-${idx}`, pageNumber, paragraphIndex: idx, text: buffer.trim() });
            idx++;
            buffer = para;
        } else {
            buffer = buffer ? `${buffer}\n\n${para}` : para;
        }
    }
    if (buffer.trim()) {
        chunks.push({ id: `p${pageNumber}-${idx}`, pageNumber, paragraphIndex: idx, text: buffer.trim() });
    }
    return chunks;
}

export async function extractStructuredVaultChunks(file: File): Promise<ExtractedVaultResult> {
    const lowerName = file.name.toLowerCase();
    const isPdf = inferMimeType(file) === 'application/pdf' || lowerName.endsWith('.pdf');
    const isEmail = lowerName.endsWith('.eml') || lowerName.endsWith('.mbox');

    if (isPdf) {
        const buffer = await getFileArrayBuffer(file);
        const pdfjs = await getPdfJs();
        const pdf = await pdfjs.getDocument(buffer).promise;
        const maxPages = Math.min(pdf.numPages, 600);
        const allChunks: ExtractedVaultResult['chunks'] = [];
        const pageTexts: string[] = [];

        for (let p = 1; p <= maxPages; p++) {
            try {
                const page = await pdf.getPage(p);
                const tc = await page.getTextContent();
                const pageStr = tc.items.map((item: any) => item.str).join(' ').trim();
                if (page.cleanup) page.cleanup();
                if (pageStr) {
                    pageTexts.push(`[صفحه ${p} / Page ${p}]\n${pageStr}`);
                    allChunks.push(...splitParagraphChunks(pageStr, p));
                }
            } catch {
                // Skip unreadable page cleanly
            }
        }

        const fullText = pageTexts.join('\n\n');
        if (!fullText.trim()) {
            const fallbackText = '[سند PDF اسکن‌شده یا فاقد لایه متنی قابل استخراج — برای OCR دقیق در گفتگو بارگذاری شود]';
            return {
                text: fallbackText,
                pageCount: pdf.numPages,
                chunks: [{ id: 'p1-1', pageNumber: 1, paragraphIndex: 1, text: fallbackText }],
            };
        }

        return {
            text: fullText,
            pageCount: pdf.numPages,
            chunks: allChunks,
        };
    }

    if (isEmail) {
        const raw = decodeBufferSmart(await getFileArrayBuffer(file));
        const { body, emailMeta } = parseEmlContent(raw);
        return {
            text: body,
            pageCount: 1,
            chunks: splitParagraphChunks(body, 1),
            emailMeta,
        };
    }

    const plainText = await extractTextFromFile(file);
    const chunks: ExtractedVaultResult['chunks'] = [];
    const paras = plainText.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    let currentPage = 1;
    let pageCharCount = 0;
    let paraIdx = 1;
    let currentBuffer = '';

    for (const para of paras) {
        if ((currentBuffer + '\n\n' + para).length > 1100 && currentBuffer) {
            chunks.push({ id: `p${currentPage}-${paraIdx}`, pageNumber: currentPage, paragraphIndex: paraIdx, text: currentBuffer.trim() });
            paraIdx++;
            currentBuffer = para;
        } else {
            currentBuffer = currentBuffer ? `${currentBuffer}\n\n${para}` : para;
        }
        pageCharCount += para.length;
        if (pageCharCount >= 2800) {
            if (currentBuffer) {
                chunks.push({ id: `p${currentPage}-${paraIdx}`, pageNumber: currentPage, paragraphIndex: paraIdx, text: currentBuffer.trim() });
                currentBuffer = '';
            }
            currentPage++;
            pageCharCount = 0;
            paraIdx = 1;
        }
    }
    if (currentBuffer.trim()) {
        chunks.push({ id: `p${currentPage}-${paraIdx}`, pageNumber: currentPage, paragraphIndex: paraIdx, text: currentBuffer.trim() });
    }

    return {
        text: plainText,
        pageCount: Math.max(1, currentPage),
        chunks: chunks.length > 0 ? chunks : [{ id: 'p1-1', pageNumber: 1, paragraphIndex: 1, text: plainText.slice(0, 1200) }],
    };
}
