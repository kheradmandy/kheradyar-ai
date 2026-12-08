import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { Language, ProceduralDeficiencyItem, ProceduralSeverity, ProceduralCategory } from '../types';
import { XIcon, ShieldCheckIcon, ScaleIcon, ClipboardDocumentCheckIcon, ClipboardIcon, CheckIcon, FileWordIcon, FilePdfIcon, SparklesIcon, PlusIcon, ArrowPathIcon } from './Icons';
import { extractProceduralDeficiencies } from '../services/researchAgentService';
import FileSaver from 'file-saver';
import { Packer, Document, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';

interface ProceduralDeficienciesModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialContext?: string;
    selectedCountry?: string;
    lang: Language;
    onDraftObjectionBrief?: (prompt: string) => void;
}

export const ProceduralDeficienciesModal: React.FC<ProceduralDeficienciesModalProps> = ({
    isOpen,
    onClose,
    initialContext = '',
    selectedCountry = 'Iran',
    lang,
    onDraftObjectionBrief
}) => {
    const isFa = lang === 'fa';
    const [pleadingText, setPleadingText] = useState(initialContext);
    const [items, setItems] = useState<ProceduralDeficiencyItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [filterCategory, setFilterCategory] = useState<string>('all');
    const [filterSeverity, setFilterSeverity] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [copied, setCopied] = useState(false);
    const [showAddCustom, setShowAddCustom] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newStatute, setNewStatute] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newSeverity, setNewSeverity] = useState<ProceduralSeverity>('curable');

    // Sync input when initialContext changes
    useEffect(() => {
        if (initialContext) {
            setPleadingText(initialContext);
        }
    }, [initialContext]);

    // Initial extraction on open
    useEffect(() => {
        if (isOpen) {
            handleAnalyze();
        }
    }, [isOpen]);

    // Prevent body background scrolling while open
    useEffect(() => {
        if (!isOpen) return;
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, [isOpen]);

    const handleAnalyze = async (customText?: string) => {
        const textToProcess = customText !== undefined ? customText : pleadingText;
        setIsLoading(true);
        try {
            const result = await extractProceduralDeficiencies(
                textToProcess || 'دادخواست مطالبه وجه و خسارات با وکالت‌نامه و ضمائم عادی',
                selectedCountry,
                lang
            );
            setItems(result);
        } catch (err) {
            console.error("Failed to extract procedural deficiencies:", err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleResolved = (id: string) => {
        setItems(prev => prev.map(item => 
            item.id === id ? { ...item, resolved: !item.resolved } : item
        ));
    };

    const handleAddCustomItem = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        const newItem: ProceduralDeficiencyItem = {
            id: `custom-${Date.now()}`,
            title: newTitle.trim(),
            category: 'other',
            categoryLabel: isFa ? 'ایراد الحاقی دستی' : 'Custom Objection',
            severity: newSeverity,
            severityLabel: newSeverity === 'critical' 
                ? (isFa ? 'مانع استماع (رد فوری)' : 'Critical / Fatal') 
                : newSeverity === 'curable' 
                    ? (isFa ? 'موجب اخطار رفع نقص' : 'Curable Defect') 
                    : (isFa ? 'تشریفاتی' : 'Secondary'),
            statutoryBasis: newStatute.trim() || (isFa ? 'قانون آیین دادرسی مدنی' : 'Civil Procedure Code'),
            hierarchyLevel: isFa ? 'قانون آمره دادرسی' : 'Procedural Law',
            description: newDesc.trim() || (isFa ? 'ایراد و نقص شکلی اضافه شده توسط کاربر' : 'Custom procedural deficiency noted by user'),
            judicialConsequence: newSeverity === 'critical' 
                ? (isFa ? 'صدور قرار رد دعوا' : 'Dismissal of claim') 
                : (isFa ? 'صدور اخطار رفع نقص ۱۰ روزه' : 'Notice to cure'),
            remedyAdvice: isFa ? 'اصلاح دادخواست و ارائه دفاعیه متناسب' : 'Amend pleading and file supplemental motion',
            resolved: false
        };

        setItems(prev => [newItem, ...prev]);
        setNewTitle('');
        setNewStatute('');
        setNewDesc('');
        setShowAddCustom(false);
    };

    // Filter items
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const matchesCat = filterCategory === 'all' || item.category === filterCategory;
            const matchesSev = filterSeverity === 'all' || item.severity === filterSeverity;
            const matchesSearch = !searchQuery.trim() || 
                item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.statutoryBasis.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.description.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCat && matchesSev && matchesSearch;
        });
    }, [items, filterCategory, filterSeverity, searchQuery]);

    // Statistics
    const stats = useMemo(() => {
        const total = items.length;
        const resolved = items.filter(i => i.resolved).length;
        const critical = items.filter(i => i.severity === 'critical').length;
        const curable = items.filter(i => i.severity === 'curable').length;
        const secondary = items.filter(i => i.severity === 'secondary').length;
        return { total, resolved, critical, curable, secondary };
    }, [items]);

    const handleCopyChecklist = () => {
        const text = items.map((item, idx) => {
            const status = item.resolved ? (isFa ? '✅ [برطرف شد]' : '✅ [Resolved]') : (isFa ? '❌ [نیازمند اقدام]' : '❌ [Action Required]');
            return `${idx + 1}. ${status} ${item.title}\n   • ${isFa ? 'مستند قانونی:' : 'Statutory Basis:'} ${item.statutoryBasis} (${item.hierarchyLevel})\n   • ${isFa ? 'درجه اهمیت:' : 'Severity:'} ${item.severityLabel}\n   • ${isFa ? 'شرح نقص:' : 'Defect:'} ${item.description}\n   • ${isFa ? 'ضمانت‌اجرا:' : 'Sanction:'} ${item.judicialConsequence}\n   • ${isFa ? 'راهکار رفع نقص:' : 'Remedy:'} ${item.remedyAdvice}\n`;
        }).join('\n');

        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownloadWord = () => {
        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        text: isFa ? 'چک‌لیست ممیزی ایرادات شکلی دادخواست و لوایح (خِرَدیار هوشمند)' : 'KheradYar Procedural Deficiencies Checklist',
                        heading: HeadingLevel.TITLE,
                        alignment: AlignmentType.CENTER
                    }),
                    new Paragraph({ text: '' }),
                    new Paragraph({
                        text: isFa 
                            ? `آمار کل: ${stats.total} مورد | مانع استماع: ${stats.critical} | قابل رفع نقص: ${stats.curable} | رفع‌شده: ${stats.resolved}`
                            : `Total: ${stats.total} | Fatal: ${stats.critical} | Curable: ${stats.curable} | Resolved: ${stats.resolved}`,
                        alignment: AlignmentType.CENTER
                    }),
                    new Paragraph({ text: '' }),
                    ...items.flatMap((item, idx) => [
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: `${idx + 1}. [${item.resolved ? (isFa ? 'رفع شد' : 'Resolved') : (isFa ? 'اقدام لازم' : 'Pending')}] ${item.title}`,
                                    bold: true,
                                    font: 'Vazirmatn'
                                })
                            ]
                        }),
                        new Paragraph({
                            children: [
                                new TextRun({ text: `• ${isFa ? 'مستند سلسله‌مراتب قوانین:' : 'Statutory Basis:'} ${item.statutoryBasis} - ${item.hierarchyLevel}\n`, font: 'Vazirmatn' }),
                                new TextRun({ text: `• ${isFa ? 'شرح ایراد:' : 'Description:'} ${item.description}\n`, font: 'Vazirmatn' }),
                                new TextRun({ text: `• ${isFa ? 'ضمانت‌اجرای قضایی:' : 'Judicial Effect:'} ${item.judicialConsequence}\n`, font: 'Vazirmatn' }),
                                new TextRun({ text: `• ${isFa ? 'راهکار رفع نقص / دفاع:' : 'Remedy Advice:'} ${item.remedyAdvice}\n`, font: 'Vazirmatn' })
                            ]
                        }),
                        new Paragraph({ text: '' })
                    ])
                ]
            }]
        });

        Packer.toBlob(doc).then(blob => {
            FileSaver.saveAs(blob, `Procedural_Deficiencies_Checklist_${Date.now()}.docx`);
        });
    };

    const handleDownloadPdf = () => {
        const element = document.getElementById('procedural-checklist-printable');
        if (!element) return;
        const opt = {
            margin: [10, 10, 10, 10],
            filename: `Procedural_Deficiencies_Checklist_${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        html2pdf().from(element).set(opt).save();
    };

    const handleTriggerDraftBrief = () => {
        if (!onDraftObjectionBrief) return;
        const objectionsSummary = items
            .filter(i => !i.resolved)
            .map((i, idx) => `${idx + 1}. ${i.title} (${i.statutoryBasis}) - ${i.description}`)
            .join('\n');

        const prompt = isFa
            ? `بر اساس چک‌لیست ایرادات شکلی استخراج‌شده، لطفاً یک «لایحه رسمی دفاعیه و ایرادات شکلی (مستنداً به ماده ۸۴ و مواد ۵۱ و ۵۳ قانون آیین دادرسی مدنی)» به تفکیک بندهای قانونی، با لحن قاطع و رسمی قضایی، خطاب به دادگاه رسیدگی‌کننده، جهت تقاضای صدور قرار رد دعوا / اخطار رفع نقص تدوین فرمایید:\n\nایرادات احصاء‌شده:\n${objectionsSummary}`
            : `Based on the extracted procedural deficiencies checklist, draft a formal Court Motion Raising Procedural Objections (pursuant to statutory Civil Procedure Codes), articulating each ground with doctoral rigor and requesting dismissal or formal notice to cure:\n\n${objectionsSummary}`;

        onClose();
        onDraftObjectionBrief(prompt);
    };

    if (!isOpen) return null;

    const modalContent = (
        <div 
            className={`fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4 md:p-6 ${isFa ? 'rtl font-[Vazirmatn]' : 'ltr font-sans'}`}
            id="procedural-deficiencies-modal"
        >
            <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-2xl w-full max-w-5xl h-[92vh] max-h-[920px] flex flex-col shadow-2xl overflow-hidden animate-fadeIn">
                
                {/* Modal Top Header */}
                <header className="px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-bg-light)] flex items-center justify-between flex-shrink-0 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
                            <ClipboardDocumentCheckIcon className="w-6 h-6 text-amber-400" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-black text-[var(--color-text-primary)] truncate flex items-center gap-2">
                                <span>{isFa ? 'چک‌لیست تعاملی ایرادات شکلی (Procedural Deficiencies)' : 'Interactive Procedural Deficiencies Checklist'}</span>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 hidden sm:inline-block">
                                    {isFa ? 'سلسله‌مراتب قوانین' : 'Hierarchy of Laws'}
                                </span>
                            </h2>
                            <p className="text-xs text-[var(--color-text-secondary)] truncate">
                                {isFa 
                                    ? 'استخراج و پایش خودکار ایرادات صلاحیت، اهلیت و سمت، شرایط دادخواست، موانع رسیدگی و مواعد قانونی' 
                                    : 'Automated extraction of jurisdictional, standing, formal, and statutory procedural flaws'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            onClick={() => handleAnalyze()}
                            disabled={isLoading}
                            className="p-2 rounded-xl text-amber-400 hover:bg-amber-500/15 border border-amber-500/30 transition-all cursor-pointer"
                            title={isFa ? 'تحلیل مجدد دادخواست / لوایح' : 'Re-analyze Pleading'}
                        >
                            <ArrowPathIcon className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                        </button>
                        <button 
                            onClick={onClose}
                            className="p-2 rounded-xl text-[var(--color-text-secondary)] hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-all cursor-pointer"
                            title={isFa ? 'بستن' : 'Close'}
                        >
                            <XIcon className="w-5 h-5" />
                        </button>
                    </div>
                </header>

                {/* Dashboard Stats & Source Accordion */}
                <div className="p-4 bg-[var(--color-bg)]/50 border-b border-[var(--color-border)]/60 flex-shrink-0 space-y-3">
                    {/* Stat Badges */}
                    <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                                {isFa ? `کل ایرادات: ${stats.total}` : `Total Deficiencies: ${stats.total}`}
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/40 font-bold flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                                {isFa ? `🔴 مانع استماع (رد دعوا): ${stats.critical}` : `Critical (Bar): ${stats.critical}`}
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/40 font-bold">
                                {isFa ? `🟡 اخطار رفع نقص: ${stats.curable}` : `Curable: ${stats.curable}`}
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 font-bold">
                                {isFa ? `✅ رفع‌نقص‌شده: ${stats.resolved} از ${stats.total}` : `Resolved: ${stats.resolved}/${stats.total}`}
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setShowAddCustom(!showAddCustom)}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--color-bg-light)] hover:bg-blue-500/15 text-blue-400 border border-blue-500/30 transition-all cursor-pointer"
                            >
                                <PlusIcon className="w-3.5 h-3.5" />
                                <span>{isFa ? 'افزودن ایراد سفارشی' : 'Add Custom'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Collapsible Custom Item Form */}
                    {showAddCustom && (
                        <form onSubmit={handleAddCustomItem} className="p-3 rounded-xl bg-[var(--color-bg-light)] border border-blue-500/40 space-y-2 animate-fadeIn text-xs">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <input
                                    type="text"
                                    value={newTitle}
                                    onChange={e => setNewTitle(e.target.value)}
                                    placeholder={isFa ? 'عنوان ایراد شکلی...' : 'Defect Title...'}
                                    className="px-2.5 py-1.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-primary)]"
                                    required
                                />
                                <input
                                    type="text"
                                    value={newStatute}
                                    onChange={e => setNewStatute(e.target.value)}
                                    placeholder={isFa ? 'مستند قانونی (مثلاً ماده ۸۴ بند ۱)' : 'Statutory Article...'}
                                    className="px-2.5 py-1.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-primary)]"
                                />
                                <select
                                    value={newSeverity}
                                    onChange={e => setNewSeverity(e.target.value as ProceduralSeverity)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-primary)] cursor-pointer"
                                >
                                    <option value="critical">{isFa ? '🔴 مانع استماع (رد دعوا)' : 'Critical / Dismissal'}</option>
                                    <option value="curable">{isFa ? '🟡 قابل رفع (اخطار رفع نقص)' : 'Curable / Defect Notice'}</option>
                                    <option value="secondary">{isFa ? '🟢 تشریفاتی ثانویه' : 'Secondary'}</option>
                                </select>
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={newDesc}
                                    onChange={e => setNewDesc(e.target.value)}
                                    placeholder={isFa ? 'شرح مختصر و راهکار...' : 'Brief explanation & remedy...'}
                                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-primary)]"
                                />
                                <button
                                    type="submit"
                                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all cursor-pointer"
                                >
                                    {isFa ? 'ثبت در چک‌لیست' : 'Add to Checklist'}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Filter & Search Bar */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                            <button
                                onClick={() => setFilterSeverity('all')}
                                className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterSeverity === 'all' ? 'bg-amber-500 text-slate-900' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                            >
                                {isFa ? 'همه سطوح' : 'All Severities'}
                            </button>
                            <button
                                onClick={() => setFilterSeverity('critical')}
                                className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterSeverity === 'critical' ? 'bg-rose-500 text-white' : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'}`}
                            >
                                {isFa ? '🔴 مانع استماع' : 'Fatal'}
                            </button>
                            <button
                                onClick={() => setFilterSeverity('curable')}
                                className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterSeverity === 'curable' ? 'bg-amber-500 text-slate-900' : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'}`}
                            >
                                {isFa ? '🟡 اخطار رفع نقص' : 'Curable'}
                            </button>
                        </div>

                        <div className="relative min-w-[180px] sm:min-w-[240px]">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder={isFa ? 'جستجو در ایرادات و مواد قانونی...' : 'Search defects & statutes...'}
                                className="w-full px-3 py-1.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-tertiary)] outline-none focus:border-amber-400"
                            />
                        </div>
                    </div>
                </div>

                {/* Main Interactive Checklist Body */}
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 custom-scrollbar" id="procedural-checklist-printable">
                    {isLoading ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
                            <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
                            <p className="font-bold text-sm text-amber-400">
                                {isFa 
                                    ? 'در حال ممیزی هوشمند دادخواست و استخراج سلسله‌مراتب ایرادات شکلی...' 
                                    : 'Scrutinizing pleading and extracting statutory procedural deficiencies...'}
                            </p>
                            <p className="text-xs text-[var(--color-text-secondary)]">
                                {isFa 
                                    ? 'تطبیق با مواد ۵۱، ۵۳، ۵۷، ۸۴، ۱۰۳ ق.م.م و آیین دادرسی دادگاه‌ها' 
                                    : 'Mapping against mandatory procedural codes and judicial preclusions'}
                            </p>
                        </div>
                    ) : filteredItems.length === 0 ? (
                        <div className="py-16 text-center space-y-2">
                            <ShieldCheckIcon className="w-12 h-12 text-emerald-400 mx-auto opacity-70" />
                            <p className="font-bold text-sm text-[var(--color-text-primary)]">
                                {isFa ? 'هیچ ایراد شکلی در این دسته‌بندی یافت نشد.' : 'No procedural deficiencies found matching the filter.'}
                            </p>
                            <p className="text-xs text-[var(--color-text-secondary)]">
                                {isFa ? 'برای افزودن ایراد جدید، دکمه «افزودن ایراد سفارشی» را بزنید.' : 'Click "Add Custom" to record any manual objections.'}
                            </p>
                        </div>
                    ) : (
                        filteredItems.map((item, index) => {
                            const isCritical = item.severity === 'critical';
                            const isCurable = item.severity === 'curable';

                            return (
                                <div
                                    key={item.id}
                                    className={`p-4 rounded-2xl border transition-all duration-200 ${
                                        item.resolved 
                                            ? 'bg-emerald-500/5 border-emerald-500/30 opacity-75' 
                                            : isCritical
                                                ? 'bg-rose-500/5 border-rose-500/30 hover:border-rose-500/60 shadow-xs'
                                                : 'bg-[var(--color-bg-light)] border-[var(--color-border)] hover:border-amber-400/50 shadow-xs'
                                    }`}
                                >
                                    <div className="flex items-start gap-3.5">
                                        {/* Interactive Checkbox */}
                                        <button
                                            type="button"
                                            onClick={() => handleToggleResolved(item.id)}
                                            className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer flex-shrink-0 ${
                                                item.resolved
                                                    ? 'bg-emerald-500 border-emerald-400 text-slate-900 shadow-sm'
                                                    : 'border-slate-500 hover:border-amber-400 bg-[var(--color-bg)]'
                                            }`}
                                            title={item.resolved 
                                                ? (isFa ? 'علامت‌گذاری به عنوان نیازمند اقدام' : 'Mark as Pending') 
                                                : (isFa ? 'علامت‌گذاری به عنوان برطرف‌شده' : 'Mark as Resolved')}
                                        >
                                            {item.resolved && <CheckIcon className="w-3.5 h-3.5 stroke-[3]" />}
                                        </button>

                                        {/* Deficiency Details */}
                                        <div className="flex-1 min-w-0 space-y-2">
                                            <div className="flex items-center justify-between flex-wrap gap-2">
                                                <div className="flex items-center gap-2 flex-wrap min-w-0">
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase border shrink-0 ${
                                                        isCritical 
                                                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' 
                                                            : isCurable
                                                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                                                : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                                    }`}>
                                                        {item.severityLabel}
                                                    </span>
                                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                                                        {item.statutoryBasis}
                                                    </span>
                                                    <h3 className={`text-sm font-black text-[var(--color-text-primary)] ${item.resolved ? 'line-through text-slate-400' : ''}`}>
                                                        {item.title}
                                                    </h3>
                                                </div>

                                                <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold shrink-0 ${
                                                    item.resolved ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                                                }`}>
                                                    {item.resolved ? (isFa ? '✓ بررسی و رفع شد' : '✓ Resolved') : (isFa ? '⏳ نیازمند اقدام' : '⏳ Action Needed')}
                                                </span>
                                            </div>

                                            {/* Factual Description */}
                                            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                                                {item.description}
                                            </p>

                                            {/* Judicial Consequence & Action Advice */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-[var(--color-border)]/50 text-[11px]">
                                                <div className="flex items-start gap-1.5 p-2 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]/40">
                                                    <ScaleIcon className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                                                    <div>
                                                        <span className="font-bold text-amber-400">{isFa ? 'ضمانت‌اجرای قضایی: ' : 'Judicial Sanction: '}</span>
                                                        <span className="text-[var(--color-text-secondary)]">{item.judicialConsequence}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-1.5 p-2 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]/40">
                                                    <SparklesIcon className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                                                    <div>
                                                        <span className="font-bold text-blue-400">{isFa ? 'راهکار رفع نقص / دفاع: ' : 'Actionable Remedy: '}</span>
                                                        <span className="text-[var(--color-text-secondary)]">{item.remedyAdvice}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </main>

                {/* Modal Footer / Tool Actions */}
                <footer className="px-5 py-3.5 border-t border-[var(--color-border)] bg-[var(--color-bg-light)] flex items-center justify-between flex-wrap gap-2.5 flex-shrink-0 text-xs">
                    {/* Secondary Export Tools */}
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={handleCopyChecklist}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all cursor-pointer"
                        >
                            {copied ? <CheckIcon className="w-4 h-4 text-emerald-400" /> : <ClipboardIcon className="w-4 h-4" />}
                            <span>{copied ? (isFa ? 'کپی شد!' : 'Copied!') : (isFa ? 'کپی متن چک‌لیست' : 'Copy Checklist')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadWord}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-blue-400 transition-all cursor-pointer"
                        >
                            <FileWordIcon className="w-4 h-4 text-blue-400" />
                            <span>Word</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadPdf}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-rose-400 transition-all cursor-pointer"
                        >
                            <FilePdfIcon className="w-4 h-4 text-rose-400" />
                            <span>PDF</span>
                        </button>
                    </div>

                    {/* Primary Drafting Action */}
                    {onDraftObjectionBrief && (
                        <button
                            type="button"
                            onClick={handleTriggerDraftBrief}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 shadow-md shadow-amber-500/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                        >
                            <ScaleIcon className="w-4 h-4 text-slate-950" />
                            <span>{isFa ? '📝 تدوین خودکار لایحه ایرادات شکلی' : '📝 Draft Procedural Objections Motion'}</span>
                        </button>
                    )}
                </footer>
            </div>
        </div>
    );

    return ReactDOM.createPortal(modalContent, document.body);
};
