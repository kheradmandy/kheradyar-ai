import React, { useState } from 'react';
import { Language } from '../types';
import { XIcon, FileWordIcon, FilePdfIcon, CheckIcon, SparklesIcon, GraduationCapIcon } from './Icons';
import { processMarkdown } from '../utils/markdownProcessor';
import FileSaver from 'file-saver';
import { Packer, Document, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';
import { streamGeminiResponse, MODEL_ULTRA } from '../services/geminiService';
import { getDefaultLiveSearchEnabled } from '../services/localAiService';
import {
    resolveJurisdictionProfile,
    isIranJurisdiction,
    sanitizeInstructionForJurisdiction,
    buildJurisdictionSystemPreamble,
    buildJurisdictionUserPromptFrame,
} from '../utils/jurisdictionEnforcer';

export type AcademicFormatType = 
    | 'journal_article'
    | 'book_chapter'
    | 'research_report'
    | 'judicial_note'
    | 'expert_opinion'
    | 'legal_brief'
    | 'educational_courseware';

interface AcademicExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    sourceText: string;
    lang: Language;
    selectedCountry?: string;
}

export const AcademicExportModal: React.FC<AcademicExportModalProps> = ({
    isOpen,
    onClose,
    sourceText,
    lang,
    selectedCountry = 'Iran'
}) => {
    const [selectedFormat, setSelectedFormat] = useState<AcademicFormatType>('journal_article');
    const [convertedText, setConvertedText] = useState('');
    const [isConverting, setIsConverting] = useState(false);

    if (!isOpen) return null;

    const formats: { key: AcademicFormatType; labelFa: string; labelEn: string; descFa: string }[] = [
        { 
            key: 'journal_article', 
            labelFa: 'مقاله علمی پژوهشی (Journal Article)', 
            labelEn: 'Academic Journal Article',
            descFa: 'همراه با چکیده، واژگان کلیدی، طرح مسئله، روش‌شناسی، نقد دکترین و نتیجه‌گیری آکادمیک'
        },
        { 
            key: 'book_chapter', 
            labelFa: 'فصل کتاب دانشگاهی (Book Chapter)', 
            labelEn: 'Book Chapter',
            descFa: 'ساختار کتاب مرجع با مدخل‌های تشریحی، مبانی نظری و پیوندهای موضوعی عمیق'
        },
        { 
            key: 'research_report', 
            labelFa: 'گزارش پژوهشی تخصصی (Research Report)', 
            labelEn: 'Strategic Research Report',
            descFa: 'چکیده اجرایی، یافته‌های کلیدی، تحلیل ریسک و راهکارهای سیاست‌گذاری تقنینی'
        },
        { 
            key: 'judicial_note', 
            labelFa: 'یادداشت و نقد قضایی (Judicial Note)', 
            labelEn: 'Judicial Note & Case Analysis',
            descFa: isIranJurisdiction(selectedCountry)
                ? 'تحلیل نقادانه رویه دادگاه‌ها، توصیف انطباق با آرای وحدت رویه و بازخورد کاربردی محاکم'
                : `تحلیل نقادانه رویه دادگاه‌ها، تطبیق با آرای محاکم عالی (${resolveJurisdictionProfile(selectedCountry).apexCourtsFa}) و بازخورد کاربردی`
        },
        { 
            key: 'expert_opinion', 
            labelFa: 'گزارش کارشناسی رسمی (Expert Opinion)', 
            labelEn: 'Expert Witness Forensic Report',
            descFa: 'تدوین به شیوه گزارش کارشناس رسمی دادگستری با تحلیل ادله، علیت و نظریه فنی'
        },
        { 
            key: 'legal_brief', 
            labelFa: 'لایحه دفاعیه دادگاه (Court Brief)', 
            labelEn: 'Formal Court Defense Brief',
            descFa: 'تنظیم لایحه رسمی با استدلال‌های شکلی، ایرادات دادرسی و دفاعیات ماهوی مستند'
        },
        { 
            key: 'educational_courseware', 
            labelFa: 'محتوای آموزشی و درسنامه (Educational Courseware)', 
            labelEn: 'Courseware & Teaching Notes',
            descFa: 'اهداف یادگیری، تشریح گام‌به‌گام با نمودار مفهومی، نکات کلیدی و تست‌های خودآزمایی'
        }
    ];

    const handleConvert = async () => {
        setIsConverting(true);
        setConvertedText('');
        const activeFormatMeta = formats.find(f => f.key === selectedFormat);

        const jProfile = resolveJurisdictionProfile(selectedCountry);
        const liveSearch = getDefaultLiveSearchEnabled();
        const exportSysInst = sanitizeInstructionForJurisdiction(
            buildJurisdictionSystemPreamble(selectedCountry, lang, lang === 'en' ? 'en' : 'fa', liveSearch),
            selectedCountry
        );

        const rawPrompt = `You are the Academic Transformation Engine of KherdYar.
Transform the following legal research response into a high-level academic format: "${activeFormatMeta?.labelFa}" (${selectedFormat}).
Description of target format: ${activeFormatMeta?.descFa}.
Governing Jurisdiction: ${jProfile.nameEn} (${jProfile.nameFa}) — Citation style: ${jProfile.citationStyleHint}.
Language: ${lang === 'fa' ? 'Persian' : 'English'}.

CRITICAL REQUIREMENTS:
- Structure the content perfectly according to the conventions of the chosen academic format.
- Preserve all precise citations, statutes, court rulings, and analytical depth strictly within ${jProfile.nameEn} (${jProfile.nameFa}). Do NOT substitute laws of another jurisdiction.
- Include all standard components (e.g. Title, Abstract/Summary, Keywords, Structured Headings, Citations, Conclusions).
- Ensure professional and scholarly prose throughout.

Original Research Content:
"""
${sourceText}
"""`;

        const prompt = buildJurisdictionUserPromptFrame(rawPrompt, selectedCountry, lang === 'en' ? 'en' : 'fa');

        try {
            const stream = await streamGeminiResponse({
                model: MODEL_ULTRA,
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                system_instruction: { parts: [{ text: exportSysInst }] },
                generation_config: { temperature: 0.25 },
                tools: liveSearch ? [{ googleSearch: {} }] : undefined,
            });
            let full = '';
            for await (const chunk of stream) {
                if (chunk.text) {
                    full += chunk.text;
                    setConvertedText(full);
                }
            }
        } catch (err: any) {
            console.error("Conversion error:", err);
            setConvertedText(lang === 'fa' ? `خطا در بازآفرینی قالب علمی: ${err?.message}` : `Conversion error: ${err?.message}`);
        } finally {
            setIsConverting(false);
        }
    };

    const handleDownloadWord = () => {
        const textToUse = convertedText || sourceText;
        const activeFormatMeta = formats.find(f => f.key === selectedFormat);
        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        text: activeFormatMeta?.labelFa || 'اثر علمی خردیار',
                        heading: HeadingLevel.TITLE,
                        alignment: AlignmentType.CENTER
                    }),
                    new Paragraph({ text: '' }),
                    ...textToUse.split('\n\n').map(p => new Paragraph({
                        children: [new TextRun({ text: p, font: 'Vazirmatn' })]
                    }))
                ]
            }]
        });
        Packer.toBlob(doc).then(blob => {
            FileSaver.saveAs(blob, `KherdYar_${selectedFormat}_${Date.now()}.docx`);
        });
    };

    const handleDownloadPdf = () => {
        const element = document.getElementById('academic-export-rendered-content');
        if (!element) return;
        const opt = {
            margin: [10, 10, 10, 10],
            filename: `KherdYar_${selectedFormat}_${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        html2pdf().from(element).set(opt).save();
    };

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
            <div 
                className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden" 
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-5 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-bg-light)]">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[var(--color-ai-accent)]">
                            <GraduationCapIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
                                {lang === 'fa' ? 'تبدیل و خروجی علمی چندمنظوره (Academic Multi-Format)' : 'Scholarly Multi-Format Document Export'}
                            </h2>
                            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
                                {lang === 'fa' 
                                    ? 'تبدیل مستقیم پاسخ تحقیق به مقاله، فصل کتاب، گزارش، لایحه دفاعیه یا درسنامه' 
                                    : 'Transform research findings directly into journal articles, book chapters, or briefs'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--color-bg)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-colors">
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Format Selector Bar */}
                <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                    <label className="text-xs font-bold text-[var(--color-text-secondary)] mb-2 block">
                        {lang === 'fa' ? 'قالب علمی و دانشگاهی مورد نظر را انتخاب کنید:' : 'Select Target Scholarly Format:'}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {formats.map(fmt => (
                            <button
                                key={fmt.key}
                                onClick={() => setSelectedFormat(fmt.key)}
                                className={`p-2.5 rounded-xl border text-right rtl:text-right ltr:text-left transition-all text-xs font-semibold ${selectedFormat === fmt.key ? 'bg-[var(--color-primary-accent)]/15 border-[var(--color-primary-accent)] text-[var(--color-text-primary)]' : 'bg-[var(--color-bg-light)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border)]/80'}`}
                            >
                                <span className="block truncate">{lang === 'fa' ? fmt.labelFa : fmt.labelEn}</span>
                            </button>
                        ))}
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-[var(--color-border)]">
                        <span className="text-[11px] text-[var(--color-text-tertiary)]">
                            {formats.find(f => f.key === selectedFormat)?.descFa}
                        </span>
                        <button
                            onClick={handleConvert}
                            disabled={isConverting}
                            className="px-5 py-2 rounded-xl bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-hover)] disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 flex-shrink-0 transition-all shadow-md"
                        >
                            {isConverting ? (
                                <>
                                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>{lang === 'fa' ? 'در حال بازآفرینی قالب...' : 'Formatting...'}</span>
                                </>
                            ) : (
                                <>
                                    <SparklesIcon className="w-3.5 h-3.5" />
                                    <span>{lang === 'fa' ? 'بازآفرینی به این قالب' : 'Transform Document'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Rendered Preview Area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border)]">
                        <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                            {lang === 'fa' ? 'پیش‌نمایش سند علمی آماده چاپ:' : 'Document Preview:'}
                        </span>
                        <div className="flex items-center gap-2">
                            <button onClick={handleDownloadWord} className="action-button !text-xs !py-1.5 !px-3">
                                <FileWordIcon className="w-3.5 h-3.5 word-icon" />
                                <span>{lang === 'fa' ? 'دانلود فایل Word (.docx)' : 'Word (.docx)'}</span>
                            </button>
                            <button onClick={handleDownloadPdf} className="action-button !text-xs !py-1.5 !px-3">
                                <FilePdfIcon className="w-3.5 h-3.5 pdf-icon" />
                                <span>{lang === 'fa' ? 'دانلود فایل PDF (.pdf)' : 'PDF (.pdf)'}</span>
                            </button>
                        </div>
                    </div>
                    <div 
                        id="academic-export-rendered-content" 
                        className="article-content leading-relaxed text-sm bg-[var(--color-bg-light)] p-6 rounded-xl border border-[var(--color-border)] shadow-sm"
                        dangerouslySetInnerHTML={{ __html: processMarkdown(convertedText || sourceText) }}
                    />
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-bg-light)] flex items-center justify-between">
                    <span className="text-xs text-[var(--color-text-tertiary)] font-mono">
                        KherdYar Academic Production Engine
                    </span>
                    <button 
                        onClick={onClose} 
                        className="px-5 py-2 rounded-xl bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-primary)] text-xs font-bold transition-all"
                    >
                        {lang === 'fa' ? 'بستن' : 'Close'}
                    </button>
                </div>
            </div>
        </div>
    );
};
