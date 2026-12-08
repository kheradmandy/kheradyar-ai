import React, { useState } from 'react';
import { Language } from '../types';
import { XIcon, GavelIcon, ClipboardIcon, FileWordIcon, FilePdfIcon, CheckIcon } from './Icons';
import { generateCaseLawSimulation } from '../services/researchAgentService';
import { processMarkdown } from '../utils/markdownProcessor';
import FileSaver from 'file-saver';
import { Packer, Document, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';

interface CaseLawSimulatorModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialContext?: string;
    selectedCountry?: string;
    lang: Language;
}

export const CaseLawSimulatorModal: React.FC<CaseLawSimulatorModalProps> = ({
    isOpen,
    onClose,
    initialContext = '',
    selectedCountry = 'Iran',
    lang
}) => {
    const [contextInput, setContextInput] = useState(initialContext);
    const [simulationResult, setSimulationResult] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const handleRunSimulation = async () => {
        if (!contextInput.trim()) return;
        setIsGenerating(true);
        setSimulationResult('');
        try {
            const result = await generateCaseLawSimulation(contextInput, selectedCountry, lang);
            setSimulationResult(result);
        } catch (err: any) {
            console.error("Simulation error:", err);
            setSimulationResult(lang === 'fa' ? `خطا در اجرای شبیه‌ساز: ${err?.message || 'خطای سرور'}` : `Simulation error: ${err?.message}`);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(simulationResult);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownloadWord = () => {
        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        text: lang === 'fa' ? 'شبیه‌ساز دادگاه و پرونده قضایی خردیار' : 'KherdYar Case-Law Simulation',
                        heading: HeadingLevel.TITLE,
                        alignment: AlignmentType.CENTER
                    }),
                    new Paragraph({ text: '' }),
                    ...simulationResult.split('\n\n').map(p => new Paragraph({
                        children: [new TextRun({ text: p, font: 'Vazirmatn' })]
                    }))
                ]
            }]
        });
        Packer.toBlob(doc).then(blob => {
            FileSaver.saveAs(blob, `CaseLaw_Simulation_${Date.now()}.docx`);
        });
    };

    const handleDownloadPdf = () => {
        const element = document.getElementById('case-law-simulation-content');
        if (!element) return;
        const opt = {
            margin: [10, 10, 10, 10],
            filename: `CaseLaw_Simulation_${Date.now()}.pdf`,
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
                <div className="p-4 sm:p-5 border-b border-[var(--color-border)] flex items-center justify-between gap-2 bg-[var(--color-bg-light)]">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex-shrink-0">
                            <GavelIcon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] truncate">
                                {lang === 'fa' ? 'شبیه‌ساز پیشرفته پرونده و دادرسی قضایی (Case-Law Simulator)' : 'Case-Law Simulator & Mock Trial Engine'}
                            </h2>
                            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5 line-clamp-2">
                                {lang === 'fa' 
                                    ? 'فرض مسئله → لایحه خواهان → لایحه خوانده → رأی بدوی → تجدیدنظر → رأی تجدیدنظر → نقد آراء → ترمینولوژی → نکات کاربردی'
                                    : 'Facts → Plaintiff Brief → Defense Brief → First-Instance Ruling → Appeal → Appellate Judgment → Critique → Terminology → Strategy'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--color-bg)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-colors flex-shrink-0">
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Input Context Bar */}
                <div className="p-4 sm:p-5 border-b border-[var(--color-border)] bg-[var(--color-bg)] space-y-3">
                    <label className="text-xs font-bold text-[var(--color-text-primary)] block">
                        {lang === 'fa' ? 'موضوع حقوقی یا سناریوی اولیه پرونده:' : 'Legal Dispute Issue or Initial Case Facts:'}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <textarea
                            value={contextInput}
                            onChange={e => setContextInput(e.target.value)}
                            placeholder={lang === 'fa' ? 'مثلاً: اختلاف در ماهیت عقد ودیعه و مسئولیت امین در تلف مال امانی...' : 'e.g. Contractual dispute on bailment qualification and bailee liability...'}
                            rows={2}
                            className="flex-1 p-3 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary-accent)] resize-none"
                        />
                        <button
                            onClick={() => handleRunSimulation()}
                            disabled={isGenerating || !contextInput.trim()}
                            className="px-5 py-2.5 sm:py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 flex-shrink-0 transition-all shadow-md"
                        >
                            {isGenerating ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>{lang === 'fa' ? 'در حال شبیه‌سازی...' : 'Simulating...'}</span>
                                </>
                            ) : (
                                <>
                                    <GavelIcon className="w-4 h-4" />
                                    <span>{lang === 'fa' ? 'اجرای شبیه‌سازی دادگاه' : 'Run Mock Trial'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Simulation Output Area */}
                <div className="flex-1 overflow-y-auto p-6">
                    {!simulationResult && !isGenerating ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-8 text-[var(--color-text-secondary)] opacity-60">
                            <GavelIcon className="w-16 h-16 mb-4 text-amber-500/50" />
                            <h4 className="font-bold text-sm mb-1">
                                {lang === 'fa' ? 'شبیه‌ساز ۹ مرحله‌ای آماده اجراست' : '9-Part Judicial Simulator Ready'}
                            </h4>
                            <p className="text-xs max-w-md">
                                {lang === 'fa' 
                                    ? 'موضوع مورد نظر خود را وارد کنید تا لایحه‌ها، احکام دادگاه بدوی و تجدیدنظر و نقد علمی توسط موتور دکتری شبیه‌سازی شوند.'
                                    : 'Enter the legal topic to simulate pleadings, first-instance verdict, appellate ruling, and practical trial notes.'}
                            </p>
                        </div>
                    ) : isGenerating ? (
                        <div className="h-full flex flex-col items-center justify-center p-8 space-y-4">
                            <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-xs font-bold text-amber-400">
                                {lang === 'fa' ? 'در حال تنظیم لوایح طرفین و نگارش آراء بدوی و تجدیدنظر...' : 'Drafting pleadings and simulating judicial judgments...'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center justify-end gap-2 mb-2">
                                <button onClick={handleCopy} className="action-button !text-xs !py-1.5 !px-3">
                                    {copied ? <CheckIcon className="w-3.5 h-3.5 text-green-400" /> : <ClipboardIcon className="w-3.5 h-3.5" />}
                                    <span>{copied ? (lang === 'fa' ? 'کپی شد' : 'Copied') : (lang === 'fa' ? 'کپی متن' : 'Copy')}</span>
                                </button>
                                <button onClick={handleDownloadWord} className="action-button !text-xs !py-1.5 !px-3">
                                    <FileWordIcon className="w-3.5 h-3.5 word-icon" />
                                    <span>Word</span>
                                </button>
                                <button onClick={handleDownloadPdf} className="action-button !text-xs !py-1.5 !px-3">
                                    <FilePdfIcon className="w-3.5 h-3.5 pdf-icon" />
                                    <span>PDF</span>
                                </button>
                            </div>
                            <div 
                                id="case-law-simulation-content" 
                                className="article-content leading-relaxed text-sm bg-[var(--color-bg-light)] p-6 rounded-xl border border-[var(--color-border)] shadow-sm"
                                dangerouslySetInnerHTML={{ __html: processMarkdown(simulationResult) }}
                            />
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-bg-light)] flex items-center justify-between">
                    <span className="text-xs text-[var(--color-text-tertiary)] font-mono">
                        KherdYar Case-Law Simulator • Governing: {selectedCountry}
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
