
import React from 'react';
import { LanguageContent, HubToolContent, SubToolContent, SubToolKey } from '../types';
import { XIcon, DocumentTextIcon, SparklesIcon, InformationCircleIcon } from './Icons';
import { categoryIconMap, subToolIconMap } from '../constants';

interface AgentSelectorModalProps {
    onClose: () => void;
    onSelectAgent: (subToolKey: SubToolKey) => void;
    content: LanguageContent;
    isJudicialResearchSite?: boolean;
}

const AgentSelectorModal: React.FC<AgentSelectorModalProps> = ({ onClose, onSelectAgent, content, isJudicialResearchSite = false }) => {
    const automationAgentsTool = content.chatContent.tools.automationAgents as HubToolContent;
    const isRtl = content.supervisor.contacts[0].text.includes('تهران');
    const activeMode: 'academic' | 'judicial' = isJudicialResearchSite ? 'judicial' : 'academic';

    return (
        <div className="auth-modal-overlay !z-[90]">
            <div className="auth-modal-content !max-w-4xl !p-0 overflow-hidden bg-[var(--color-bg)]">
                <div className="p-6 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <SparklesIcon className="w-6 h-6 text-[var(--color-primary-accent)]" />
                        <h3 className="text-xl font-bold">{content.status.selectAgent}</h3>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-[var(--color-bg-light)] transition-colors">
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[70vh] overflow-y-auto">
                    {automationAgentsTool.subToolCategories?.map(category => {
                        if (category.modes && !category.modes.includes(activeMode)) return null;
                        const visibleAgents = category.subTools
                            ? Object.values(category.subTools).filter((ag): ag is SubToolContent & { key: SubToolKey } => Boolean(ag && (!ag.modes || ag.modes.includes(activeMode))))
                            : [];
                        if (visibleAgents.length === 0) return null;
                        return (
                        <div key={category.title} className="flex flex-col gap-4">
                            <div className="flex items-center gap-3 pb-2 border-b border-[var(--color-border)]">
                                {React.createElement(categoryIconMap[category.iconKey], { className: 'w-5 h-5 text-[var(--color-primary-accent)]' })}
                                <h4 className="font-bold text-lg text-[var(--color-text-primary)]">
                                    <span>{category.title}</span>
                                </h4>
                            </div>
                            <div className="space-y-3">
                                {visibleAgents.map((agent) => {
                                    const AgentIcon = subToolIconMap[agent.key] || DocumentTextIcon;
                                    return (
                                        <button 
                                            key={agent.key} 
                                            onClick={() => onSelectAgent(agent.key)}
                                            className="group text-start w-full p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-light)]/30 hover:border-[var(--color-primary-accent)] hover:bg-[var(--color-bg-light)] transition-all flex items-start gap-4 shadow-sm hover:shadow-md"
                                        >
                                            <div className="p-2.5 bg-[var(--color-bg)] group-hover:bg-[var(--color-primary-accent)]/10 rounded-xl flex-shrink-0 transition-colors">
                                                <AgentIcon className="w-6 h-6 text-[var(--color-primary-accent)]"/>
                                            </div>
                                            <div className="flex flex-col gap-1 min-w-0">
                                                <span className="font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary-accent)] transition-colors truncate">
                                                    {agent.title}
                                                </span>
                                                <span className="text-xs leading-relaxed text-[var(--color-text-secondary)] opacity-90">
                                                    {agent.description}
                                                </span>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                        );
                    })}
                </div>

                <div className="p-6 bg-[var(--color-bg-light)]/30 border-t border-[var(--color-border)] flex items-center gap-3">
                    <InformationCircleIcon className="w-5 h-5 text-[var(--color-text-tertiary)]" />
                    <p className="text-xs text-[var(--color-text-tertiary)] italic">
                        {isRtl 
                            ? 'عامل‌های خودمختار قادر به تفکر چند مرحله‌ای، جستجوی وب و انجام وظایف پیچیده بدون دخالت مستمر کاربر هستند.'
                            : 'Autonomous agents are capable of multi-step reasoning, web searching, and executing complex tasks without continuous user intervention.'}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AgentSelectorModal;
