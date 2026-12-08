import React, { useMemo, useState } from 'react';
import { Language, ToolKey } from '../types';
import {
    splitMarkdownIntoSegments,
    processMarkdown,
    hasRtlCharacters,
    copyTextToClipboard,
    downloadTextAsWordDocx,
} from '../utils/markdownProcessor';
import { ClipboardIcon, CheckIcon, FileWordIcon, DocumentTextIcon, CodeBracketIcon } from './Icons';

interface MarkdownWithBoxesProps {
    text: string;
    lang: Language;
    activeToolKey?: ToolKey;
    messageId?: string;
    onMouseUp?: (event: React.MouseEvent) => void;
    className?: string;
}

interface InteractiveBoxCardProps {
    content: string;
    langTag?: string;
    isCode?: boolean;
    isStreaming?: boolean;
    index: number;
    lang: Language;
    activeToolKey?: ToolKey;
    messageId?: string;
}

const InteractiveBoxCard: React.FC<InteractiveBoxCardProps> = ({
    content,
    langTag,
    isCode = false,
    isStreaming = false,
    index,
    lang,
    activeToolKey,
    messageId,
}) => {
    const [copied, setCopied] = useState(false);
    const [exportingWord, setExportingWord] = useState(false);
    const [exportedWord, setExportedWord] = useState(false);

    const isContentRtl = useMemo(() => {
        if (isCode) return false;
        return hasRtlCharacters(content) || lang === 'fa';
    }, [content, isCode, lang]);

    const handleCopyBox = async () => {
        const ok = await copyTextToClipboard(content.trim());
        if (ok) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleDownloadBoxWord = async () => {
        if (exportingWord || !content.trim()) return;
        setExportingWord(true);
        try {
            const boxNum = index + 1;
            const prefix = activeToolKey === 'officialLetterDrafting' ? 'KheradYar-Official-Letter' : 'KheradYar-Boxed-Text';
            const suffix = messageId ? `-${messageId.slice(0, 6)}` : '';
            const filename = `${prefix}-${boxNum}${suffix}.docx`;
            const title = activeToolKey === 'officialLetterDrafting'
                ? (lang === 'fa' ? 'نامه رسمی اداری — خردیار هوشمند' : 'Official Administrative Letter — KheradYar AI')
                : (lang === 'fa' ? 'متن مستند داخل کادر — خردیار هوشمند' : 'Boxed Document — KheradYar AI');

            await downloadTextAsWordDocx(content.trim(), filename, lang, title);
            setExportedWord(true);
            setTimeout(() => setExportedWord(false), 2000);
        } catch (err) {
            console.error('Failed to export boxed text to Word:', err);
        } finally {
            setExportingWord(false);
        }
    };

    const headerLabel = useMemo(() => {
        if (isCode) {
            return langTag ? langTag.toUpperCase() : (lang === 'fa' ? 'کد / ساختار' : 'Code');
        }
        if (activeToolKey === 'officialLetterDrafting') {
            return lang === 'fa' ? 'متن رسمی آماده ارسال و چاپ' : 'Ready-to-Send Official Letter';
        }
        return lang === 'fa' ? 'متن آماده داخل کادر' : 'Boxed Text / Draft';
    }, [isCode, langTag, activeToolKey, lang]);

    return (
        <div
            className="my-4 rounded-2xl border border-slate-700/90 bg-slate-900 text-slate-100 shadow-lg overflow-hidden"
            data-boxed-segment="true"
        >
            {/* Interactive Action Toolbar for Box Content */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 bg-slate-800/95 border-b border-slate-700/80 select-none">
                <div className="flex items-center gap-2 min-w-0">
                    {isCode ? (
                        <CodeBracketIcon className="w-4 h-4 text-sky-400 shrink-0" />
                    ) : (
                        <DocumentTextIcon className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="text-xs font-bold text-slate-200 truncate">
                        {headerLabel}
                    </span>
                    {isStreaming && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
                            {lang === 'fa' ? 'در حال نگارش...' : 'Drafting...'}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={handleCopyBox}
                        disabled={!content.trim()}
                        className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                            copied
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : 'bg-slate-900/90 hover:bg-slate-700 text-slate-200 border-slate-600/80 hover:border-slate-500'
                        }`}
                        title={lang === 'fa' ? 'کپی متن داخل کادر' : 'Copy text inside box'}
                    >
                        {copied ? (
                            <>
                                <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
                                <span>{lang === 'fa' ? 'کپی شد' : 'Copied'}</span>
                            </>
                        ) : (
                            <>
                                <ClipboardIcon className="w-3.5 h-3.5 text-amber-300" />
                                <span>{lang === 'fa' ? 'کپی متن' : 'Copy'}</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={handleDownloadBoxWord}
                        disabled={exportingWord || !content.trim()}
                        className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                            exportedWord
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : 'bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border-blue-500/40 hover:border-blue-400'
                        }`}
                        title={lang === 'fa' ? 'ساخت و دانلود فایل ورد (.docx) از متن داخل کادر' : 'Create & download Word (.docx) file from this box'}
                    >
                        <FileWordIcon className="w-3.5 h-3.5 text-blue-400" />
                        <span>
                            {exportedWord
                                ? (lang === 'fa' ? 'ساخته شد' : 'Created')
                                : exportingWord
                                ? (lang === 'fa' ? 'در حال ساخت...' : 'Creating...')
                                : (lang === 'fa' ? 'فایل ورد (Word)' : 'Word (.docx)')}
                        </span>
                    </button>
                </div>
            </div>

            {/* Box Content Area */}
            {isCode ? (
                <pre
                    dir="ltr"
                    className="p-4 sm:p-5 text-left font-mono text-[0.95rem] leading-relaxed overflow-x-auto text-slate-100 whitespace-pre select-text m-0"
                >
                    <code>{content}</code>
                </pre>
            ) : (
                <div
                    dir={isContentRtl ? 'rtl' : 'ltr'}
                    className={`p-4 sm:p-6 font-sans text-[1.03rem] sm:text-[1.07rem] leading-[2.05] text-slate-100 whitespace-pre-wrap break-words select-text ${
                        isContentRtl ? 'text-right' : 'text-left'
                    }`}
                >
                    {content}
                </div>
            )}
        </div>
    );
};

const MemoizedMarkdownChunk = React.memo<{ content: string }>(({ content }) => {
    const html = useMemo(() => ({ __html: processMarkdown(content) }), [content]);
    return <div dangerouslySetInnerHTML={html} />;
});

export const MarkdownWithBoxes: React.FC<MarkdownWithBoxesProps> = React.memo(({
    text,
    lang,
    activeToolKey,
    messageId,
    onMouseUp,
    className = '',
}) => {
    const segments = useMemo(() => splitMarkdownIntoSegments(text), [text]);

    if (!segments.length) return null;

    let boxCounter = 0;

    return (
        <div className={className} onMouseUp={onMouseUp}>
            {segments.map((seg, idx) => {
                if (seg.type === 'box') {
                    const currentBoxIdx = boxCounter++;
                    return (
                        <InteractiveBoxCard
                            key={`box-${idx}`}
                            content={seg.content}
                            langTag={seg.langTag}
                            isCode={seg.isCode}
                            isStreaming={seg.isStreaming}
                            index={currentBoxIdx}
                            lang={lang}
                            activeToolKey={activeToolKey}
                            messageId={messageId}
                        />
                    );
                }

                return <MemoizedMarkdownChunk key={`md-${idx}`} content={seg.content} />;
            })}
        </div>
    );
});
