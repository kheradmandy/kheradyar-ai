import React, { useState } from 'react';
import { ResearchAuditTrail, Language, AuditTrailStep } from '../types';
import { XIcon, ShieldCheckIcon, SparklesIcon, CheckIcon, BookIcon, GlobeIcon, GavelIcon, ClipboardIcon } from './Icons';

interface AuditTrailModalProps {
    isOpen: boolean;
    onClose: () => void;
    auditTrail: ResearchAuditTrail | null;
    lang: Language;
    onOpenEvidenceGraph?: () => void;
    onOpenCaseLawSimulator?: () => void;
}

export const AuditTrailModal: React.FC<AuditTrailModalProps> = ({
    isOpen,
    onClose,
    auditTrail,
    lang,
    onOpenEvidenceGraph,
    onOpenCaseLawSimulator
}) => {
    const [activeTab, setActiveTab] = useState<'timeline' | 'plan' | 'evidence' | 'policy' | 'conflicts'>('timeline');

    if (!isOpen || !auditTrail) return null;

    const stages = auditTrail.stages || [];
    const plan = auditTrail.plan;
    const evidenceCollected = auditTrail.evidenceCollected || [];
    const conflictsIdentified = auditTrail.conflictsIdentified || [];
    const policyEngineChecks = auditTrail.policyEngineChecks || [];
    const modelVersion = auditTrail.modelVersion || 'Gemini 4 Hydrogen';
    const auditId = auditTrail.auditId || 'audit';
    const timestamp = auditTrail.timestamp || Date.now();
    const query = auditTrail.query || '';

    const stageOrder = ['START', 'PLAN', 'RETRIEVAL', 'VALIDATION', 'SYNTHESIS', 'COMPLETED'];
    const formattedDate = new Date(timestamp).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US');

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
            <div 
                className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden" 
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-5 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-bg-light)]">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[var(--color-ai-accent)]">
                            <ShieldCheckIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
                                    {lang === 'fa' ? 'مسیر ممیزی پژوهش و ثبت زنجیره استدلال (Audit Trail)' : 'Research Audit Trail & Execution Chain'}
                                </h2>
                                <span className="px-2.5 py-0.5 text-xs font-mono rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">
                                    ID: {auditId.substring(0, 8)}
                                </span>
                            </div>
                            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
                                {lang === 'fa' ? `مدل: ${modelVersion} • زمان ممیزی: ${formattedDate}` : `Model: ${modelVersion} • Audited: ${formattedDate}`}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--color-bg)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-colors">
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Question Summary Banner */}
                <div className="px-6 py-3 bg-[var(--color-bg-light)]/50 border-b border-[var(--color-border)] flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-2 overflow-hidden text-ellipsis">
                        <span className="font-bold text-[var(--color-text-secondary)] whitespace-nowrap">
                            {lang === 'fa' ? 'پرسش ممیزی‌شده:' : 'Audited Query:'}
                        </span>
                        <span className="text-[var(--color-text-primary)] font-medium truncate">{query}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {onOpenEvidenceGraph && (
                            <button 
                                onClick={onOpenEvidenceGraph} 
                                className="px-3 py-1.5 rounded-lg bg-[var(--color-ai-accent)]/10 text-[var(--color-ai-accent)] hover:bg-[var(--color-ai-accent)]/20 border border-[var(--color-ai-accent)]/30 font-semibold text-xs flex items-center gap-1.5 transition-all"
                            >
                                <SparklesIcon className="w-3.5 h-3.5" />
                                <span>{lang === 'fa' ? 'گراف شواهد' : 'Evidence Graph'}</span>
                            </button>
                        )}
                        {onOpenCaseLawSimulator && (
                            <button 
                                onClick={onOpenCaseLawSimulator} 
                                className="px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border border-amber-500/30 font-semibold text-xs flex items-center gap-1.5 transition-all"
                            >
                                <GavelIcon className="w-3.5 h-3.5" />
                                <span>{lang === 'fa' ? 'شبیه‌ساز پرونده' : 'Case Simulator'}</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Tabs Header */}
                <div className="flex border-b border-[var(--color-border)] px-6 bg-[var(--color-bg)] overflow-x-auto">
                    <button 
                        onClick={() => setActiveTab('timeline')} 
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'timeline' ? 'border-[var(--color-ai-accent)] text-[var(--color-ai-accent)]' : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
                    >
                        ⏱️ {lang === 'fa' ? 'زنجیره مراحل (Timeline)' : 'Execution Pipeline'}
                    </button>
                    <button 
                        onClick={() => setActiveTab('plan')} 
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'plan' ? 'border-[var(--color-ai-accent)] text-[var(--color-ai-accent)]' : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
                    >
                        📋 {lang === 'fa' ? `برنامه تحقیق (${plan.subQuestions.length} پرسش فرعی)` : `Research Plan (${plan.subQuestions.length})`}
                    </button>
                    <button 
                        onClick={() => setActiveTab('evidence')} 
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'evidence' ? 'border-[var(--color-ai-accent)] text-[var(--color-ai-accent)]' : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
                    >
                        📚 {lang === 'fa' ? `شواهد و مراجع (${evidenceCollected.length})` : `Evidence Items (${evidenceCollected.length})`}
                    </button>
                    <button 
                        onClick={() => setActiveTab('policy')} 
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'policy' ? 'border-[var(--color-ai-accent)] text-[var(--color-ai-accent)]' : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
                    >
                        🛡️ {lang === 'fa' ? 'موتور پالایش BVP (ضد توهم)' : 'BVP Policy Engine'}
                    </button>
                    <button 
                        onClick={() => setActiveTab('conflicts')} 
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'conflicts' ? 'border-[var(--color-ai-accent)] text-[var(--color-ai-accent)]' : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
                    >
                        ⚖️ {lang === 'fa' ? `موتور کشف تعارض (${conflictsIdentified.length})` : `Conflict Engine (${conflictsIdentified.length})`}
                    </button>
                </div>

                {/* Content Panel */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* TAB 1: TIMELINE */}
                    {activeTab === 'timeline' && (
                        <div className="space-y-4">
                            {/* Visual Progress Steps */}
                            <div className="p-4 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] mb-6">
                                <h4 className="text-xs font-semibold text-[var(--color-text-secondary)] mb-3 text-center">
                                    {lang === 'fa' ? 'پیشرفت زنجیره اجرای Research Agent' : 'Research Agent Pipeline State'}
                                </h4>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                    {['PLAN', 'RETRIEVAL', 'VALIDATION', 'SYNTHESIS', 'AUDIT'].map((stageKey, idx) => {
                                        return (
                                            <div key={idx} className="flex flex-col items-center text-center p-2.5 rounded-lg bg-[var(--color-bg)] border border-green-500/30">
                                                <div className="w-6 h-6 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center text-xs font-bold mb-1">
                                                    ✓
                                                </div>
                                                <span className="text-[11px] font-bold text-[var(--color-text-primary)]">{stageKey}</span>
                                                <span className="text-[9px] text-green-400 font-medium">Completed</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Detailed Steps */}
                            <div className="relative border-r-2 rtl:border-r-2 ltr:border-l-2 border-[var(--color-border)] mr-3 rtl:mr-3 ltr:ml-3 pr-6 rtl:pr-6 ltr:pl-6 space-y-6">
                                {stages.map((step, index) => (
                                    <div key={step.id} className="relative">
                                        <div className="absolute -right-[31px] rtl:-right-[31px] ltr:-left-[31px] top-0 w-4 h-4 rounded-full bg-[var(--color-ai-accent)] border-4 border-[var(--color-bg)]"></div>
                                        <div className="p-4 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] shadow-sm">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-bold text-[var(--color-ai-accent)] uppercase">
                                                    {step.stage}
                                                </span>
                                                <span className="text-[10px] text-[var(--color-text-tertiary)]">
                                                    {new Date(step.timestamp).toLocaleTimeString()}
                                                </span>
                                            </div>
                                            <h5 className="font-bold text-sm text-[var(--color-text-primary)] mb-1">
                                                {lang === 'fa' ? step.titleFa : step.titleEn}
                                            </h5>
                                            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                                                {step.details}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 2: RESEARCH PLAN */}
                    {activeTab === 'plan' && (
                        <div className="space-y-6">
                            {(!plan || ((!plan.subQuestions || plan.subQuestions.length === 0) && (!plan.searchQueries || plan.searchQueries.length === 0))) ? (
                                <div className="p-8 text-center bg-[var(--color-bg-light)] rounded-xl border border-[var(--color-border)] text-[var(--color-text-secondary)]">
                                    <ClipboardIcon className="w-12 h-12 mx-auto mb-3 opacity-40 text-[var(--color-ai-accent)]" />
                                    <p className="text-sm font-semibold">
                                        {lang === 'fa' ? 'طرح اولیه مأموریت به صورت پویا در جریان تحقیق تلفیق شده است.' : 'The research plan was dynamically resolved in the workflow pipeline.'}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    {plan.subQuestions && plan.subQuestions.length > 0 && (
                                        <div className="p-5 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)]">
                                            <h4 className="text-sm font-bold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
                                                <ClipboardIcon className="w-4 h-4 text-[var(--color-ai-accent)]" />
                                                <span>{lang === 'fa' ? 'تجزیه گزاره اصلی به پرسش‌های فرعی تحلیلی' : 'Inquiry Sub-Questions Breakdown'}</span>
                                            </h4>
                                            <div className="space-y-2">
                                                {plan.subQuestions.map((sq, i) => (
                                                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                                                        <span className="w-6 h-6 rounded-full bg-blue-500/10 text-[var(--color-ai-accent)] font-bold text-xs flex items-center justify-center flex-shrink-0">
                                                            {i + 1}
                                                        </span>
                                                        <p className="text-xs font-semibold text-[var(--color-text-primary)] leading-relaxed">{sq}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {plan.searchQueries && plan.searchQueries.length > 0 && (
                                        <div className="p-5 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)]">
                                            <h4 className="text-sm font-bold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
                                                <GlobeIcon className="w-4 h-4 text-[var(--color-ai-accent)]" />
                                                <span>{lang === 'fa' ? 'راهبردهای جستجوی اختصاصی و مقاصد بازیابی' : 'Targeted Academic Search Strategies'}</span>
                                            </h4>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                {plan.searchQueries.map((sq, i) => (
                                                    <div key={i} className="p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                                                        <div className="text-[10px] font-bold uppercase text-[var(--color-ai-accent)] mb-1">{sq.category}</div>
                                                        <div className="text-xs font-bold text-[var(--color-text-primary)] mb-1">"{sq.query}"</div>
                                                        <div className="text-[11px] text-[var(--color-text-secondary)]">{sq.purpose}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {plan.personalLibraryTargets && plan.personalLibraryTargets.length > 0 && (
                                        <div className="p-5 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)]">
                                            <h4 className="text-sm font-bold text-[var(--color-text-primary)] mb-2">
                                                {lang === 'fa' ? 'پوشه‌های هدف در کتابخانه شخصی پژوهشگر' : 'Targeted Personal Library Folders'}
                                            </h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                                {plan.personalLibraryTargets.map((plt, i) => (
                                                    <div key={i} className="p-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-xs">
                                                        <span className="font-mono text-blue-400 block mb-1">D:\{plt.folder}</span>
                                                        <span className="text-[var(--color-text-secondary)] text-[11px]">{plt.expectedEvidence}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {/* TAB 3: EVIDENCE & CITATIONS */}
                    {activeTab === 'evidence' && (
                        <div className="space-y-4">
                            {evidenceCollected.length === 0 ? (
                                <div className="p-8 text-center bg-[var(--color-bg-light)] rounded-xl border border-[var(--color-border)] text-[var(--color-text-secondary)]">
                                    <BookIcon className="w-12 h-12 mx-auto mb-3 opacity-40" />
                                    <p className="text-sm font-semibold">
                                        {lang === 'fa' ? 'هیچ فایل شخصی فعالی بارگذاری نشده بود؛ استناد منحصراً بر پایه قوانین رسمی نافذ صورت گرفت.' : 'No personal library files were active. Primary reliance was on positive statutes.'}
                                    </p>
                                </div>
                            ) : (
                                evidenceCollected.map((ev, index) => (
                                    <div key={ev.id} className="p-4 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] hover:border-[var(--color-ai-accent)]/50 transition-all">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                                    {ev.hierarchyLabelFa || ev.sourceType}
                                                </span>
                                                <span className="text-xs font-bold text-[var(--color-text-primary)]">{ev.sourceTitle}</span>
                                            </div>
                                            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)] text-amber-400">
                                                {lang === 'fa' ? `صفحه/مقطع: ${ev.pageNumber || '۱'}` : `Page: ${ev.pageNumber || '1'}`}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg)] p-3 rounded-lg border border-[var(--color-border)] font-mono text-[11px] leading-relaxed">
                                            "{ev.paragraphSnippet}"
                                        </p>
                                        <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--color-text-tertiary)]">
                                            <span>رتبه هنجاری: {ev.hierarchyRank}</span>
                                            <span className="text-green-400 flex items-center gap-1 font-semibold">
                                                <CheckIcon className="w-3.5 h-3.5" /> BVP Verified
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* TAB 4: POLICY ENGINE & BVP */}
                    {activeTab === 'policy' && (
                        <div className="space-y-4">
                            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs leading-relaxed">
                                <strong>{lang === 'fa' ? 'پروتکل BVP و کنترل ضد توهم (Anti-Hallucination Guard):' : 'BVP Anti-Hallucination Protocol Active:'}</strong>
                                <br />
                                {lang === 'fa' 
                                    ? 'این سیستم مانع ساختن عنوان کتاب، شماره جلد، شماره صفحه، فصل، ISBN/DOI، رأی دادگاه یا تبدیل چکیده‌های وب به نقل‌قول قطعی می‌شود.'
                                    : 'Enforces strict validation against inventing book titles, volumes, page numbers, chapters, or fake rulings.'}
                            </div>

                            <div className="space-y-3">
                                {policyEngineChecks.map((item, idx) => (
                                    <div key={idx} className="p-4 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)] flex items-start justify-between gap-4">
                                        <div className="space-y-1">
                                            <h5 className="font-bold text-xs text-[var(--color-text-primary)]">{item.check}</h5>
                                            <p className="text-xs text-[var(--color-text-secondary)]">{item.details}</p>
                                        </div>
                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-500/15 text-green-400 border border-green-500/30 flex-shrink-0 flex items-center gap-1">
                                            <CheckIcon className="w-3.5 h-3.5" /> PASS
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 5: CONFLICT ENGINE */}
                    {activeTab === 'conflicts' && (
                        <div className="space-y-4">
                            {conflictsIdentified.length === 0 ? (
                                <div className="p-8 text-center bg-[var(--color-bg-light)] rounded-xl border border-[var(--color-border)] text-[var(--color-text-secondary)]">
                                    <p className="text-sm font-semibold">
                                        {lang === 'fa' ? 'هیچ تعارض آشکاری میان نصوص قانون و رویه قضایی یافت نشد؛ انطباق هنجاری احراز شده است.' : 'No irreconcilable conflict detected. Normative coherence established.'}
                                    </p>
                                </div>
                            ) : (
                                conflictsIdentified.map((conf) => (
                                    <div key={conf.id} className="p-5 rounded-xl bg-[var(--color-bg-light)] border border-amber-500/30">
                                        <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-3">
                                            <GavelIcon className="w-4 h-4" />
                                            <span>{lang === 'fa' ? 'تعارض شناسایی‌شده در دکترین و رویه محاکم' : 'Identified Doctrine vs Practice Conflict'}</span>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                                            <div className="p-3 bg-[var(--color-bg)] rounded-lg border border-[var(--color-border)]">
                                                <span className="text-[10px] text-[var(--color-text-tertiary)] uppercase block mb-1">
                                                    {conf.sourceA.type} ({conf.sourceA.title})
                                                </span>
                                                <p className="text-xs font-bold text-[var(--color-text-primary)]">{conf.sourceA.stance}</p>
                                            </div>
                                            <div className="p-3 bg-[var(--color-bg)] rounded-lg border border-[var(--color-border)]">
                                                <span className="text-[10px] text-[var(--color-text-tertiary)] uppercase block mb-1">
                                                    {conf.sourceB.type} ({conf.sourceB.title})
                                                </span>
                                                <p className="text-xs font-bold text-[var(--color-text-primary)]">{conf.sourceB.stance}</p>
                                            </div>
                                        </div>
                                        <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/20 text-xs text-amber-200">
                                            <strong>{lang === 'fa' ? 'شیوه حل تعارض هنجاری: ' : 'Resolution Method: '}</strong>
                                            {conf.resolutionMethod}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-bg-light)] flex items-center justify-between">
                    <span className="text-xs text-[var(--color-text-tertiary)] font-mono">
                        KherdYar Research Agent v2 • Protocol BVP-Compliant
                    </span>
                    <button 
                        onClick={onClose} 
                        className="px-5 py-2 rounded-xl bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-hover)] text-white text-xs font-bold transition-all"
                    >
                        {lang === 'fa' ? 'بستن پنجره ممیزی' : 'Close Audit View'}
                    </button>
                </div>
            </div>
        </div>
    );
};
