import React, { useState } from 'react';
import { EvidenceGraph, EvidenceGraphNode, Language } from '../types';
import { XIcon, SparklesIcon, ShieldCheckIcon, ScaleIcon, BookIcon, GavelIcon } from './Icons';

interface EvidenceGraphModalProps {
    isOpen: boolean;
    onClose: () => void;
    evidenceGraph: EvidenceGraph | null;
    lang: Language;
}

const nodeTypeIcons: Record<string, any> = {
    claim: SparklesIcon,
    statute: ScaleIcon,
    precedent: GavelIcon,
    doctrine: BookIcon,
    page_snippet: BookIcon,
    inference: SparklesIcon,
    conclusion: ShieldCheckIcon
};

const nodeTypeColors: Record<string, { bg: string; text: string; border: string }> = {
    claim: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
    statute: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    precedent: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
    doctrine: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
    page_snippet: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' },
    inference: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30' },
    conclusion: { bg: 'bg-green-500/15', text: 'text-green-400', border: 'border-green-500/40' }
};

export const EvidenceGraphModal: React.FC<EvidenceGraphModalProps> = ({
    isOpen,
    onClose,
    evidenceGraph,
    lang
}) => {
    const [selectedNode, setSelectedNode] = useState<EvidenceGraphNode | null>(null);

    if (!isOpen || !evidenceGraph) return null;

    const { nodes, edges } = evidenceGraph;

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
            <div 
                className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden" 
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-5 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-bg-light)]">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                            <SparklesIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
                                {lang === 'fa' ? 'گراف هوشمند شواهد و پیوندهای استنادی (Evidence Graph)' : 'Evidence Graph & Doctrinal Relational Map'}
                            </h2>
                            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
                                {lang === 'fa' ? 'اتصال مستقیم ادعا → قانون → رویه قضایی → دکترین → صفحه سند → استنباط → نتیجه' : 'Direct connection of Claim → Statute → Precedent → Doctrine → Evidence Page → Inference → Verdict'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--color-bg)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-colors">
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Graph View Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Visual Vertical Node Pipeline */}
                    <div className="max-w-2xl mx-auto space-y-3">
                        {nodes.map((node, index) => {
                            const colors = nodeTypeColors[node.type] || nodeTypeColors.claim;
                            const IconComponent = nodeTypeIcons[node.type] || SparklesIcon;
                            const isSelected = selectedNode?.id === node.id;
                            const outgoingEdge = edges.find(e => e.from === node.id);

                            return (
                                <React.Fragment key={node.id}>
                                    <div 
                                        onClick={() => setSelectedNode(node)}
                                        className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between ${colors.bg} ${isSelected ? 'border-[var(--color-primary-accent)] shadow-lg scale-[1.02]' : colors.border} hover:border-[var(--color-primary-accent)]/60`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-lg bg-[var(--color-bg)] ${colors.text}`}>
                                                <IconComponent className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <div className="text-[10px] font-mono uppercase tracking-wider opacity-70">
                                                    NODE #{index + 1} • {node.type}
                                                </div>
                                                <h4 className="text-sm font-bold text-[var(--color-text-primary)]">
                                                    {node.label}
                                                </h4>
                                                {node.details && (
                                                    <p className="text-xs text-[var(--color-text-secondary)] mt-1 line-clamp-2">
                                                        {node.details}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-xs font-semibold text-[var(--color-text-tertiary)]">
                                            {lang === 'fa' ? 'جزئیات' : 'Inspect'} →
                                        </div>
                                    </div>

                                    {/* Arrow to Next Node */}
                                    {outgoingEdge && (
                                        <div className="flex flex-col items-center justify-center py-1">
                                            <div className="w-0.5 h-3 bg-[var(--color-border)]"></div>
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-bg-light)] border border-[var(--color-border)] text-[var(--color-text-secondary)] my-0.5 shadow-xs">
                                                {outgoingEdge.relationship}
                                            </span>
                                            <div className="w-0.5 h-3 bg-[var(--color-border)]"></div>
                                        </div>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>

                    {/* Node Inspector Drawer */}
                    {selectedNode && (
                        <div className="p-5 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-primary-accent)]/50 mt-6 shadow-md animate-fadeIn">
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="text-sm font-bold text-[var(--color-primary-accent)] flex items-center gap-2">
                                    <SparklesIcon className="w-4 h-4" />
                                    <span>{lang === 'fa' ? 'کالبدشکافی گره انتخاب‌شده:' : 'Node Details:'} {selectedNode.label}</span>
                                </h4>
                                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--color-bg)] text-[var(--color-text-secondary)]">
                                    Type: {selectedNode.type}
                                </span>
                            </div>
                            <div className="p-3 bg-[var(--color-bg)] rounded-lg border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] leading-relaxed">
                                {selectedNode.details || (lang === 'fa' ? 'اطلاعات تفصیلی در دسترس نیست.' : 'No extra details recorded.')}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-bg-light)] flex items-center justify-between">
                    <span className="text-xs text-[var(--color-text-tertiary)] font-mono">
                        Evidence Graph Engine v2 • Graph Nodes: {nodes.length}
                    </span>
                    <button 
                        onClick={onClose} 
                        className="px-5 py-2 rounded-xl bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-hover)] text-white text-xs font-bold transition-all"
                    >
                        {lang === 'fa' ? 'بستن گراف' : 'Close Graph'}
                    </button>
                </div>
            </div>
        </div>
    );
};
