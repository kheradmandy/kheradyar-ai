
import React, { useState, useRef, useEffect } from 'react';
import { AgentMode, AgentModeDetail } from '../types';
import { ChevronDownIcon, BrainwaveIcon, ChatBubbleBottomCenterTextIcon, InformationCircleIcon, XIcon, WrenchScrewdriverIcon, SparklesIcon } from './Icons';

const agentModeIcons: Record<AgentMode, React.FC<{className?: string}>> = {
    'non-autonomous': ChatBubbleBottomCenterTextIcon,
    'autonomous': BrainwaveIcon,
    'research-agent': SparklesIcon,
};

interface AgentModeSelectorProps {
  agentMode: AgentMode;
  setAgentMode: (mode: AgentMode) => void;
  content: Record<AgentMode, AgentModeDetail> & { helpTitle: string; close: string; };
}

const AgentModeSelector: React.FC<AgentModeSelectorProps> = ({ agentMode, setAgentMode, content }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [wrapperRef]);
    
    return (
        <div className="relative" ref={wrapperRef}>
            <button 
                onClick={() => setIsOpen(!isOpen)} 
                className={`selector-button w-full justify-between ${isOpen ? 'pressed' : ''}`}
                aria-haspopup="true"
                aria-expanded={isOpen}
            >
                <div className="flex items-center gap-2">
                    {agentMode === 'research-agent' && <SparklesIcon className="w-5 h-5 text-amber-400" />}
                    {agentMode === 'autonomous' && React.createElement(agentModeIcons[agentMode], { className: "w-5 h-5 text-[var(--color-ai-accent)]"})}
                    {agentMode === 'non-autonomous' && React.createElement(agentModeIcons[agentMode], { className: "w-5 h-5"})}
                    <span className="font-semibold text-sm">{content[agentMode].title}</span>
                </div>
                <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1.5 shadow-xl animate-fadeIn z-30">
                    <div className="flex flex-col gap-1.5">
                        {(['non-autonomous', 'autonomous', 'research-agent'] as AgentMode[]).map(key => {
                            const ModeIcon = agentModeIcons[key];
                            return (
                                <button 
                                    key={key} 
                                    onClick={() => { 
                                        setAgentMode(key); 
                                        setIsOpen(false); 
                                    }}
                                    className={`w-full p-2.5 rounded-xl border transition-all text-right rtl:text-right ltr:text-left flex flex-col gap-1.5 cursor-pointer ${
                                        agentMode === key 
                                            ? 'bg-[var(--color-primary-accent)]/15 border-[var(--color-primary-accent)] text-[var(--color-text-primary)] shadow-xs' 
                                            : 'bg-[var(--color-bg-light)]/50 border-transparent hover:border-[var(--color-border)] hover:bg-[var(--color-bg-light)] text-[var(--color-text-secondary)]'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2 w-full">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <ModeIcon className={`w-4 h-4 flex-shrink-0 ${key === 'research-agent' ? 'text-amber-400' : key === 'autonomous' ? 'text-purple-400' : 'text-blue-400'}`} />
                                            <span className="font-bold text-xs text-[var(--color-text-primary)] leading-tight">
                                                {content[key].title}
                                            </span>
                                        </div>
                                        {key === 'research-agent' && (
                                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap flex-shrink-0">
                                                v2 Multi-Step
                                            </span>
                                        )}
                                        {key === 'autonomous' && (
                                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 whitespace-nowrap flex-shrink-0">
                                                Sovereign
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] leading-relaxed opacity-85 text-[var(--color-text-secondary)] pr-6 rtl:pr-6 ltr:pl-6">
                                        {content[key].description}
                                    </p>
                                </button>
                            )
                        })}
                        <div className="h-px bg-[var(--color-border)] my-0.5"></div>
                        <button
                            onClick={() => { setIsHelpOpen(true); setIsOpen(false); }}
                            className="w-full p-2 rounded-lg text-center flex items-center justify-center gap-2 text-xs font-semibold text-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent)]/10 transition-colors cursor-pointer"
                        >
                            <InformationCircleIcon className="w-4 h-4" />
                            <span>{content.helpTitle}</span>
                        </button>
                    </div>
                </div>
            )}

            {isHelpOpen && (
                <div className="auth-modal-overlay" onClick={() => setIsHelpOpen(false)}>
                    <div className="auth-modal-content !max-w-4xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setIsHelpOpen(false)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-[var(--color-bg-light)]">
                            <XIcon className="w-6 h-6" />
                        </button>
                        <h2 className="text-xl font-bold text-center mb-6 text-[var(--color-text-primary)]">{content.helpTitle}</h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Manual Mode Card */}
                            <div className="p-6 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-border)]">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2 bg-blue-500/10 rounded-lg">
                                        <WrenchScrewdriverIcon className="w-6 h-6 text-blue-500" />
                                    </div>
                                    <h3 className="text-lg font-bold text-[var(--color-text-primary)]">{content['non-autonomous'].title}</h3>
                                </div>
                                <p className="text-sm text-[var(--color-text-secondary)] mb-4">{content['non-autonomous'].description}</p>
                                <ul className="space-y-3 mb-6">
                                    {content['non-autonomous'].features.map((feature, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]">
                                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0"></span>
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="p-3 bg-[var(--color-bg)] rounded-lg border border-[var(--color-border)] mb-4">
                                    <p className="text-xs text-[var(--color-text-secondary)] italic">{content['non-autonomous'].example}</p>
                                </div>
                                <div className="pt-4 border-t border-[var(--color-border)]">
                                    <p className="text-sm font-medium text-[var(--color-text-primary)]">💡 {content['non-autonomous'].analogy}</p>
                                </div>
                            </div>

                            {/* Agent Mode Card */}
                            <div className="p-6 rounded-xl bg-[var(--color-bg-light)] border border-[var(--color-primary-accent)] shadow-lg shadow-blue-500/5">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2 bg-[var(--color-primary-accent)]/10 rounded-lg">
                                        <BrainwaveIcon className="w-6 h-6 text-[var(--color-primary-accent)]" />
                                    </div>
                                    <h3 className="text-lg font-bold text-[var(--color-primary-accent)]">{content['autonomous'].title}</h3>
                                </div>
                                <p className="text-sm text-[var(--color-text-secondary)] mb-4">{content['autonomous'].description}</p>
                                <ul className="space-y-3 mb-6">
                                    {content['autonomous'].features.map((feature, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]">
                                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--color-primary-accent)] flex-shrink-0"></span>
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="p-3 bg-[var(--color-bg)] rounded-lg border border-[var(--color-border)] mb-4">
                                    <p className="text-xs text-[var(--color-text-secondary)] italic">{content['autonomous'].example}</p>
                                </div>
                                <div className="pt-4 border-t border-[var(--color-border)]">
                                    <p className="text-sm font-medium text-[var(--color-text-primary)]">💡 {content['autonomous'].analogy}</p>
                                </div>
                            </div>

                            {/* Research Agent v2 Mode Card */}
                            <div className="p-6 rounded-xl bg-[var(--color-bg-light)] border-2 border-amber-500/60 shadow-lg shadow-amber-500/10">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2 bg-amber-500/10 rounded-lg">
                                        <SparklesIcon className="w-6 h-6 text-amber-500" />
                                    </div>
                                    <h3 className="text-lg font-bold text-amber-400">{content['research-agent'].title}</h3>
                                </div>
                                <p className="text-sm text-[var(--color-text-secondary)] mb-4">{content['research-agent'].description}</p>
                                <ul className="space-y-3 mb-6">
                                    {content['research-agent'].features.slice(0, 4).map((feature, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]">
                                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0"></span>
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="p-3 bg-[var(--color-bg)] rounded-lg border border-[var(--color-border)] mb-4">
                                    <p className="text-xs text-[var(--color-text-secondary)] italic">{content['research-agent'].example}</p>
                                </div>
                                <div className="pt-4 border-t border-[var(--color-border)]">
                                    <p className="text-sm font-medium text-[var(--color-text-primary)]">💡 {content['research-agent'].analogy}</p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 flex justify-center">
                            <button 
                                onClick={() => setIsHelpOpen(false)}
                                className="px-6 py-2 rounded-lg bg-[var(--color-bg-light)] hover:bg-[var(--color-bg-lighter)] border border-[var(--color-border)] text-[var(--color-text-primary)] transition-colors"
                            >
                                {content.close}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AgentModeSelector;
