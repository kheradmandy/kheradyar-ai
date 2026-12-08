import DOMPurify from 'dompurify';
import { Paragraph, TextRun, AlignmentType, HeadingLevel, Document, Packer } from 'docx';
import FileSaver from 'file-saver';
import { Language } from '../types';

export interface MarkdownSegment {
    type: 'markdown' | 'box';
    content: string;
    langTag?: string;
    isCode?: boolean;
    isStreaming?: boolean;
}

const CODE_LANGUAGES = new Set([
    'json', 'js', 'javascript', 'ts', 'typescript', 'tsx', 'jsx',
    'py', 'python', 'bash', 'sh', 'shell', 'zsh', 'powershell',
    'sql', 'html', 'css', 'scss', 'xml', 'yaml', 'yml', 'toml',
    'c', 'cpp', 'csharp', 'cs', 'java', 'go', 'rust', 'php', 'ruby', 'swift', 'kotlin', 'diff'
]);

const RTL_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export const hasRtlCharacters = (text: string): boolean => RTL_CHAR_REGEX.test(text);

export const isCodeBlockLanguage = (langTag: string, content: string): boolean => {
    const normalized = (langTag || '').trim().toLowerCase();
    if (normalized && CODE_LANGUAGES.has(normalized)) {
        return true;
    }
    if (!normalized || ['text', 'txt', 'letter', 'markdown', 'md', 'rtl', 'fa', 'ar', 'draft', 'document', 'plaintext'].includes(normalized)) {
        return false;
    }
    if (hasRtlCharacters(content)) {
        return false;
    }
    return false;
};

export const stripHiddenResearchMetadata = (text: string): string => {
    if (!text) return '';
    return text
        .replace(/<!--\s*RESEARCH_TOPICS_JSON[\s\S]*?-->/gi, '')
        .replace(/<!--\s*RESEARCH_TOPICS_JSON[\s\S]*$/gi, '')
        .trim();
};

export const splitMarkdownIntoSegments = (text: string): MarkdownSegment[] => {
    const cleanedText = stripHiddenResearchMetadata(text);
    if (!cleanedText) return [];
    const segments: MarkdownSegment[] = [];
    const fencedRegex = /```([^\n`]*)\r?\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = fencedRegex.exec(cleanedText)) !== null) {
        if (match.index > lastIndex) {
            const before = cleanedText.slice(lastIndex, match.index);
            if (before.trim()) {
                segments.push({ type: 'markdown', content: before });
            }
        }
        const langTag = (match[1] || '').trim();
        const boxContent = (match[2] || '').replace(/^\n+|\n+$/g, '');
        segments.push({
            type: 'box',
            content: boxContent,
            langTag,
            isCode: isCodeBlockLanguage(langTag, boxContent),
            isStreaming: false,
        });
        lastIndex = fencedRegex.lastIndex;
    }

    const remaining = cleanedText.slice(lastIndex);
    if (remaining) {
        // Check if there is an unclosed streaming fenced block at the tail
        const unclosedMatch = remaining.match(/```([^\n`]*)\r?\n([\s\S]*)$/);
        if (unclosedMatch && unclosedMatch.index !== undefined) {
            const before = remaining.slice(0, unclosedMatch.index);
            if (before.trim()) {
                segments.push({ type: 'markdown', content: before });
            }
            const langTag = (unclosedMatch[1] || '').trim();
            const boxContent = (unclosedMatch[2] || '').replace(/^\n+/, '');
            segments.push({
                type: 'box',
                content: boxContent,
                langTag,
                isCode: isCodeBlockLanguage(langTag, boxContent),
                isStreaming: true,
            });
        } else if (remaining.trim()) {
            segments.push({ type: 'markdown', content: remaining });
        }
    }

    return segments;
};

export const copyTextToClipboard = async (value: string): Promise<boolean> => {
    if (!value) return false;
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(value);
            return true;
        }
    } catch {
        // Fallback below for restricted iframe contexts
    }

    try {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, value.length);
        const copied = document.execCommand('copy');
        document.body.removeChild(textarea);
        return copied;
    } catch {
        return false;
    }
};

const escapeHtmlEntities = (str: string): string =>
    str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

export const processMarkdown = (text: string): string => {
    if (!text) return '';
    let processedText = stripHiddenResearchMetadata(text).trim();

    // Pre-clean redundant blank lines around markdown headings so text sits close to title
    processedText = processedText
        .replace(/\n{3,}(#{1,6}\s)/g, '\n\n$1')
        .replace(/(#{1,6}[^\n]+)\n{2,}/g, '$1\n');

    // 1. Fenced Code / Document Blocks (```...```) - Respect RTL prose vs LTR programming code
    processedText = processedText.replace(/```([a-zA-Z0-9_\-]*)\r?\n([\s\S]*?)```/g, (_match, langTag, code) => {
        const trimmed = (code || '').trim();
        const escaped = escapeHtmlEntities(trimmed);
        const isCode = isCodeBlockLanguage(langTag || '', trimmed);
        if (isCode) {
            return `<pre dir="ltr" class="my-3 p-3.5 bg-slate-900 text-slate-100 rounded-xl overflow-x-auto text-[1.02rem] font-mono border border-slate-800 text-left leading-relaxed"><code>${escaped}</code></pre>`;
        }
        const isRtlBox = hasRtlCharacters(trimmed);
        return `<pre dir="${isRtlBox ? 'rtl' : 'ltr'}" class="my-3 p-4 sm:p-5 bg-slate-900 text-slate-100 rounded-xl whitespace-pre-wrap break-words text-[1.04rem] font-sans border border-slate-700/80 ${isRtlBox ? 'text-right' : 'text-left'} leading-[2] shadow-inner">${escaped}</pre>`;
    });

    // 2. Blockquotes (> ...)
    processedText = processedText.replace(/^>\s?(.*$)/gm, '<blockquote class="my-2.5 border-r-4 border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 p-3 rounded-l-xl text-[var(--color-text-primary)] font-medium text-[1.05rem] leading-relaxed">$1</blockquote>');

    // 3. Convert markdown headers to HTML with compact, academic, high-legibility styling
    processedText = processedText
        .replace(/^#### (.*$)/gm, '<h4 class="text-base font-bold text-[var(--color-text-primary)] mt-2 mb-0.5 leading-snug">$1</h4>')
        .replace(/^### (.*$)/gm, '<h3 class="text-lg font-bold text-[var(--color-text-primary)] mt-2.5 mb-0.5 leading-snug">$1</h3>')
        .replace(/^## (.*$)/gm, '<h2 class="text-xl font-black text-[var(--color-text-primary)] mt-3 mb-1 leading-snug">$1</h2>')
        .replace(/^# (.*$)/gm, '<h1 class="text-2xl font-black text-[var(--color-text-primary)] mt-3.5 mb-1 leading-tight">$1</h1>')
        .replace(/\*\*(.*?)\*\*/g, '<strong class="font-black text-[var(--color-text-primary)]">$1</strong>') // Bold
        .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>') // Italic
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, rawUrl) => {
            const trimmedUrl = String(rawUrl || '').trim();
            const isSafeUrl = /^(?:https?:\/\/|mailto:|\/(?!\/)|#)/i.test(trimmedUrl);
            if (!isSafeUrl) {
                return label;
            }
            const safeHref = escapeHtmlEntities(trimmedUrl);
            return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="source-link">${label}</a>`;
        })
        // In-text numbered citations [1], [2], [۱], [۲]
        .replace(/\[([0-9\u06F0-\u06F9]+)\](?!\()/g, '<sup class="citation-ref inline-flex items-center justify-center font-bold text-amber-500 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1 py-0.2 rounded text-[0.8em] mx-0.5 leading-none shadow-xs align-super">[$1]</sup>')
        .replace(/^(?:---|___|\*\*\*)\s*$/gm, '<hr class="my-4 border-t border-[var(--color-border)] opacity-60" />');
        
    // 4. Unordered lists (supports *, -, •)
    processedText = processedText.replace(/^((?:(?:[\*\-•]\s).*(?:\n|$))+)/gm, (match) => {
        const listItems = match.split('\n')
            .filter(line => line.trim() !== '')
            .map(line => `<li class="my-1 leading-relaxed">${line.replace(/^[\*\-•]\s/, '').trim()}</li>`)
            .join('');
        return `<ul class="list-disc pr-5 my-2 text-[1.05rem] leading-relaxed">${listItems}</ul>`;
    });

    // 5. Ordered lists (supports both English and Persian numerals without resetting multi-line blocks to 1)
    const toAsciiNumber = (numStr: string): number => {
        const ascii = numStr.replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
        const parsed = parseInt(ascii, 10);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    };
    const orderedListRegex = /^((?:[\d\u06F0-\u06F9]+\.\s.*(?:\n|$))+)/gm;
    const orderedListItemRegex = /^([\d\u06F0-\u06F9]+)\.\s+/;
    processedText = processedText.replace(orderedListRegex, (match) => {
        const lines = match.split('\n').filter(line => line.trim() !== '');
        if (lines.length === 0) return match;
        const firstMatch = lines[0].match(orderedListItemRegex);
        const startNum = firstMatch ? toAsciiNumber(firstMatch[1]) : 1;
        const listItems = lines
            .map(line => {
                const m = line.match(orderedListItemRegex);
                const valAttr = m ? ` value="${toAsciiNumber(m[1])}"` : '';
                return `<li${valAttr} class="my-1 leading-relaxed">${line.replace(orderedListItemRegex, '').trim()}</li>`;
            })
            .join('');
        return `<ol start="${startNum}" class="list-decimal pr-5 my-2 text-[1.05rem] leading-relaxed">${listItems}</ol>`;
    });

    // 6. Handle newlines and remove any break tags immediately around headers, lists, and quotes
    processedText = processedText.replace(/\n/g, '<br />');

    // Strip ALL <br /> immediately preceding or following headings h1-h6
    processedText = processedText
        .replace(/(?:<br \/>\s*)+(<h[1-6][^>]*>)/gi, '$1')
        .replace(/(<\/h[1-6]>)(?:\s*<br \/>)+/gi, '$1');

    // Collapse multiple consecutive breaks into a single break to maintain neat academic rhythm
    processedText = processedText.replace(/(?:<br \/>\s*){2,}/g, '<br />');

    // Clean up breaks around lists, quotes, pre, and hr
    processedText = processedText
        .replace(/(?:<br \/>\s*)+(<[uo]l(?:\s[^>]*)?>)/gi, '$1')
        .replace(/(<\/[uo]l>)(?:\s*<br \/>)+/gi, '$1')
        .replace(/(?:<br \/>\s*)+(<blockquote[^>]*>)/gi, '$1')
        .replace(/(<\/blockquote>)(?:\s*<br \/>)+/gi, '$1')
        .replace(/(?:<br \/>\s*)+(<pre[^>]*>)/gi, '$1')
        .replace(/(<\/pre>)(?:\s*<br \/>)+/gi, '$1')
        .replace(/(?:<br \/>\s*)+(<hr[^>]*>)/gi, '$1')
        .replace(/(<hr[^>]*>)(?:\s*<br \/>)+/gi, '$1');

    // 6.5 Highlight KheradYar Independent Legal Inference sections into an elevated analytical callout card
    const INFERENCE_HEADING_RE = /<h4[^>]*>((?:(?!<\/h4>)[\s\S])*?(?:💡|استنباط حقوقی|Independent Legal Inference|الاستنباط القانوني|Inférence Juridique|Unabhängige Juristische|Inferencia Jurídica|独立法理推演)(?:(?!<\/h4>)[\s\S])*?)<\/h4>([\s\S]*?)(?=<h[1-4]\b|<hr\b|$)/gi;
    processedText = processedText.replace(INFERENCE_HEADING_RE, (_full, headingInner: string, bodyHtml: string) => {
        const cleanBody = (bodyHtml || '').replace(/^(?:\s*<br\s*\/?>)+|(?:\s*<br\s*\/?>)+$/gi, '').trim();
        const plainHeading = headingInner.replace(/<[^>]+>/g, '');
        const isInferenceRtl = hasRtlCharacters(plainHeading) || hasRtlCharacters(cleanBody.replace(/<[^>]+>/g, ''));
        const dirAttr = isInferenceRtl ? 'rtl' : 'ltr';
        const badgeLabel = isInferenceRtl
            ? 'تحلیل اجتهادی اختصاصی خِرَدیار'
            : 'KheradYar AI Legal Inference';
        return `<div class="kheradyar-inference-card" dir="${dirAttr}" data-allow-copy="true">` +
            `<div class="kheradyar-inference-header">` +
                `<span class="kheradyar-inference-badge">${badgeLabel}</span>` +
                `<h4 class="kheradyar-inference-title">${headingInner}</h4>` +
            `</div>` +
            (cleanBody ? `<div class="kheradyar-inference-body">${cleanBody}</div>` : '') +
        `</div>`;
    });

    // 7. Sanitize the generated HTML
    const sanitizedHtml = DOMPurify.sanitize(processedText, {
        USE_PROFILES: { html: true },
        ADD_ATTR: ['target', 'class', 'dir', 'start', 'value', 'data-allow-copy'],
    });
    
    return sanitizedHtml;
};

export const stripMarkdownSymbols = (text: string): string => {
    if (!text) return '';
    let clean = stripHiddenResearchMetadata(text).trim();
    
    // Remove code fence delimiter lines while preserving content inside boxes
    clean = clean.replace(/^```[a-zA-Z0-9_\-]*\s*$/gm, '');

    // Remove bold and italics
    clean = clean.replace(/\*\*(.*?)\*\*/g, '$1');
    clean = clean.replace(/\*(.*?)\*/g, '$1');
    clean = clean.replace(/__(.*?)__/g, '$1');
    clean = clean.replace(/_(.*?)_/g, '$1');
    
    // Remove inline code ticks
    clean = clean.replace(/`([^`]+)`/g, '$1');
    
    // Remove links format [Text](url) -> Text
    clean = clean.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
    
    // Remove headers formatting #, ##, ###, ####
    clean = clean.replace(/^#+\s+/gm, '');
    
    // Convert generic bullets to standard text dash bullets
    clean = clean.replace(/^[\*\-•]\s+/gm, '- ');
    
    return clean.trim();
};

export const processMarkdownForDocx = (text: string, lang: Language): Paragraph[] => {
    const cleanSourceText = stripHiddenResearchMetadata(text);
    if (!cleanSourceText) return [];

    const effectiveIsRtl = lang === 'fa' || hasRtlCharacters(cleanSourceText);

    const createTextRunWithOptions = (options: any) => {
        const finalOptions = { ...options };
        if (effectiveIsRtl) {
            finalOptions.rightToLeft = true;
            finalOptions.noProof = true;
        }
        return new TextRun(finalOptions);
    };

    const alignment = effectiveIsRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
    const paragraphs: Paragraph[] = [];
    const lines = cleanSourceText.split('\n');
    
    for (const rawLine of lines) {
        const trimmedLine = rawLine.trim();

        // Skip markdown code fence delimiters (``` or ```text etc.)
        if (/^```[a-zA-Z0-9_\-]*\s*$/.test(trimmedLine)) {
            continue;
        }

        if (trimmedLine === '') {
            paragraphs.push(new Paragraph({ children: [] }));
            continue;
        }

        // Horizontal rule
        if (/^(?:---|___|\*\*\*)$/.test(trimmedLine)) {
            continue;
        }

        // Headings # .. ####
        const headingMatch = trimmedLine.match(/^(#{1,4})\s+(.*)$/);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const headingText = headingMatch[2].replace(/\*\*/g, '');
            const isInferenceHeading = level === 4 && /💡|استنباط حقوقی|Independent Legal Inference|الاستنباط القانوني|Inférence Juridique|Unabhängige Juristische|Inferencia Jurídica|独立法理推演/i.test(headingText);
            const headingLevel =
                level === 1 ? HeadingLevel.HEADING_1 :
                level === 2 ? HeadingLevel.HEADING_2 :
                level === 3 ? HeadingLevel.HEADING_3 :
                HeadingLevel.HEADING_4;
            const fontSize = level === 1 ? 32 : level === 2 ? 30 : 28;
            paragraphs.push(new Paragraph({
                children: [createTextRunWithOptions({
                    text: headingText,
                    bold: true,
                    size: fontSize,
                    ...(isInferenceHeading ? { color: '047857' } : {}),
                })],
                heading: headingLevel,
                bidirectional: effectiveIsRtl,
                alignment: alignment,
                spacing: { before: isInferenceHeading ? 180 : 120, after: isInferenceHeading ? 80 : 100 }
            }));
            continue;
        }
        
        // Bulleted List
        const bulletMatch = trimmedLine.match(/^(\*\s|•\s|-\s)/);
        if (bulletMatch) {
            const itemText = trimmedLine.substring(bulletMatch[0].length).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
            paragraphs.push(new Paragraph({
                children: [createTextRunWithOptions({ text: itemText })],
                bullet: { level: 0 },
                bidirectional: effectiveIsRtl,
                alignment: alignment,
            }));
            continue;
        }
        
        // Numbered List — preserve exact parsed item numeral so multi-line footnotes never drift in Word
        const numMatch = trimmedLine.match(/^([\d\u06F0-\u06F9]+)\.\s+/);
        if (numMatch) {
            const itemText = trimmedLine.substring(numMatch[0].length).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
            const children: TextRun[] = [createTextRunWithOptions({ text: `${numMatch[1]}. `, bold: true })];
            const boldParts = itemText.split('**');
            boldParts.forEach((part, idx) => {
                if (part) {
                    children.push(createTextRunWithOptions({
                        text: part,
                        bold: idx % 2 === 1,
                    }));
                }
            });
            paragraphs.push(new Paragraph({
                children,
                bidirectional: effectiveIsRtl,
                alignment: alignment,
                spacing: { before: 80, after: 80 },
            }));
            continue;
        }

        // Clean inline links before bold splitting
        const lineWithoutLinks = rawLine.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');

        // Regular text with bold
        const parts = lineWithoutLinks.split('**');
        const children: TextRun[] = [];
        parts.forEach((part, index) => {
            if (part) {
                children.push(createTextRunWithOptions({
                    text: part,
                    bold: index % 2 === 1,
                }));
            }
        });
        
        if (children.length > 0) {
            paragraphs.push(new Paragraph({
                children: children,
                bidirectional: effectiveIsRtl,
                alignment: alignment,
                spacing: { after: 100 }
            }));
        }
    }
    return paragraphs;
};

export const downloadTextAsWordDocx = async (
    text: string,
    filename: string,
    uiLang: Language,
    title = 'KheradYar AI Document'
): Promise<void> => {
    const isRtl = uiLang === 'fa' || hasRtlCharacters(text);
    const paragraphs = processMarkdownForDocx(text, isRtl ? 'fa' : 'en');
    const doc = new Document({
        sections: [{
            properties: {
                page: {
                    margin: { top: 850, right: 850, bottom: 850, left: 850 },
                },
            },
            children: paragraphs,
        }],
        creator: 'KheradYar AI',
        title,
        styles: {
            paragraphStyles: [{
                id: 'default-paragraph',
                name: 'Default Paragraph',
                basedOn: 'Normal',
                next: 'Normal',
                run: {
                    size: 24,
                    font: isRtl ? 'Vazirmatn' : 'Roboto',
                },
            }],
        },
        numbering: {
            config: [{
                reference: 'default-numbering',
                levels: [{
                    level: 0,
                    format: 'decimal',
                    text: '%1.',
                    alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                }],
            }],
        },
    });
    const blob = await Packer.toBlob(doc);
    FileSaver.saveAs(blob, filename.endsWith('.docx') ? filename : `${filename}.docx`);
};

