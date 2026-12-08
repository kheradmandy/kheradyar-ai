import React, { useState, useMemo } from 'react';
import { HistoryState, LanguageContent, ToolKey, SubToolKey, HubToolContent, SubToolContent, GroupGuide } from '../types';
import { WrenchScrewdriverIcon, XIcon, ChevronDownIcon, DocumentTextIcon, InsightGuideIcon, MagnifyingGlassIcon, LockClosedIcon } from './Icons';
import { subToolIconMap } from '../constants';
import GuideModal from './GuideModal';
import { scoreNormalizedFields } from '../utils/searchUtils';
import { isPaidOnlyTool } from '../services/subscriptionPlans';

interface ToolGroup {
    titleKey: keyof LanguageContent['chatContent']['toolGroupTitles'];
    tools: { key: ToolKey; icon: React.FC<{ className?: string }> }[];
}

interface ToolsSidebarProps {
    lang: 'fa' | 'en';
    isRightSidebarOpen: boolean;
    setIsRightSidebarOpen: (isOpen: boolean) => void;
    chatContent: LanguageContent['chatContent'];
    currentToolState: HistoryState;
    handleNavigate: (newState: HistoryState, prompt?: string) => void;
    expandedHub: ToolKey | null;
    setExpandedHub: (hub: ToolKey | null) => void;
    displayedToolGroups: ToolGroup[];
    guides: Record<string, GroupGuide>;
    status: LanguageContent['status'];
    onTriggerDetailedTutorial: (toolKey: string, subToolKey: string | null, title: string) => void;
    isJudicialResearchSite?: boolean;
    isPaid?: boolean;
}

const resolveKeysForGuide = (guideKey: string | null): { resolvedToolKey: string; resolvedSubToolKey: string | null } => {
    if (!guideKey) return { resolvedToolKey: '', resolvedSubToolKey: null };
    if (guideKey.startsWith('research_')) {
        return { resolvedToolKey: 'scientificResearchHub', resolvedSubToolKey: guideKey };
    }
    if (guideKey.startsWith('researchArchive_')) {
        return { resolvedToolKey: 'researchArchive', resolvedSubToolKey: guideKey };
    }
    if (guideKey.startsWith('archive_')) {
        return { resolvedToolKey: 'caseFileArchive', resolvedSubToolKey: guideKey };
    }
    if (guideKey.startsWith('deepExam_')) {
        return { resolvedToolKey: 'deepExamDesigner', resolvedSubToolKey: guideKey };
    }
    if (guideKey.startsWith('automation_')) {
        return { resolvedToolKey: 'automationAgents', resolvedSubToolKey: guideKey };
    }
    if (guideKey.startsWith('judicial_')) {
        return { resolvedToolKey: 'judicialResearch', resolvedSubToolKey: guideKey };
    }
    return { resolvedToolKey: guideKey, resolvedSubToolKey: null };
};

const ToolsSidebar: React.FC<ToolsSidebarProps> = ({
    lang,
    isRightSidebarOpen,
    setIsRightSidebarOpen,
    chatContent,
    currentToolState,
    handleNavigate,
    expandedHub,
    setExpandedHub,
    displayedToolGroups,
    guides,
    status,
    onTriggerDetailedTutorial,
    isJudicialResearchSite,
    isPaid = true
}) => {
    const [selectedGuide, setSelectedGuide] = useState<GroupGuide | null>(null);
    const [selectedGuideKey, setSelectedGuideKey] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const handleOpenGuide = (e: React.MouseEvent, guideKey: string) => {
        e.stopPropagation();
        const guide = guides[guideKey];
        if (guide) {
            setSelectedGuide(guide);
            setSelectedGuideKey(guideKey);
        }
    };

    const activeMode: 'academic' | 'judicial' = isJudicialResearchSite ? 'judicial' : 'academic';
    const isSubToolAllowedInMode = (st?: SubToolContent | null) =>
        !st?.modes || st.modes.includes(activeMode);

    // Smart Normalized + Synonym Search across tool titles, descriptions, categories, and sub-tools
    const filteredToolGroups = useMemo(() => {
        const query = searchQuery.trim();
        if (!query) return displayedToolGroups;

        return displayedToolGroups
            .map(group => {
                const groupTitle = chatContent.toolGroupTitles[group.titleKey] || '';
                const groupScore = scoreNormalizedFields(query, [{ text: groupTitle, weight: 8 }], { enableLegalSynonyms: true }).score;
                const groupMatches = groupScore > 0;

                const scoredTools = group.tools
                    .map(toolEntry => {
                        const tool = chatContent.tools[toolEntry.key];
                        if (!tool) return null;

                        const baseScore = scoreNormalizedFields(
                            query,
                            [
                                { text: tool.title, weight: 10 },
                                { text: 'researchTitle' in tool ? tool.researchTitle : '', weight: 9 },
                                { text: tool.description, weight: 5 },
                                { text: 'researchDescription' in tool ? tool.researchDescription : '', weight: 4 },
                            ],
                            { enableLegalSynonyms: true }
                        ).score;

                        let subMatchScore = 0;
                        if (tool.type === 'hub') {
                            if (tool.subTools) {
                                for (const st of Object.values(tool.subTools) as Array<SubToolContent | undefined>) {
                                    if (!st || !isSubToolAllowedInMode(st)) continue;
                                    subMatchScore += scoreNormalizedFields(
                                        query,
                                        [
                                            { text: st.title, weight: 8 },
                                            { text: st.researchTitle || '', weight: 8 },
                                            { text: st.description, weight: 4 },
                                            { text: st.researchDescription || '', weight: 4 },
                                        ],
                                        { enableLegalSynonyms: true }
                                    ).score;
                                }
                            }
                            if (tool.subToolCategories) {
                                for (const cat of tool.subToolCategories) {
                                    if (cat.modes && !cat.modes.includes(activeMode)) continue;
                                    subMatchScore += scoreNormalizedFields(
                                        query,
                                        [
                                            { text: cat.title, weight: 6 },
                                            { text: cat.researchTitle || '', weight: 6 },
                                            { text: cat.description, weight: 3 },
                                            { text: cat.researchDescription || '', weight: 3 },
                                        ],
                                        { enableLegalSynonyms: true }
                                    ).score;
                                    if (cat.subTools) {
                                        for (const st of Object.values(cat.subTools) as Array<SubToolContent | undefined>) {
                                            if (!st || !isSubToolAllowedInMode(st)) continue;
                                            subMatchScore += scoreNormalizedFields(
                                                query,
                                                [
                                                    { text: st.title, weight: 8 },
                                                    { text: st.researchTitle || '', weight: 8 },
                                                    { text: st.description, weight: 4 },
                                                    { text: st.researchDescription || '', weight: 4 },
                                                ],
                                                { enableLegalSynonyms: true }
                                            ).score;
                                        }
                                    }
                                }
                            }
                        }

                        const totalScore = baseScore + subMatchScore + (groupMatches ? 2 : 0);
                        return totalScore > 0 ? { toolEntry, totalScore } : null;
                    })
                    .filter((item): item is { toolEntry: { key: ToolKey; icon: React.FC<{ className?: string }> }; totalScore: number } => Boolean(item))
                    .sort((a, b) => b.totalScore - a.totalScore);

                return {
                    ...group,
                    tools: scoredTools.map(s => s.toolEntry),
                };
            })
            .filter(group => group.tools.length > 0);
    }, [displayedToolGroups, searchQuery, chatContent, activeMode]);

    return (
        <div className={`sidebar-container ${isRightSidebarOpen ? 'mobile-open' : 'closed'}`}>
            {selectedGuide && (
                <GuideModal 
                    isOpen={!!selectedGuide}
                    onClose={() => setSelectedGuide(null)}
                    guide={selectedGuide}
                    lang={lang}
                    natureLabel={status.guideNatureLabel}
                    distinctionLabel={status.guideDistinctionLabel}
                    exampleLabel={status.guideExampleLabel}
                    onDetailedTutorial={() => {
                        setSelectedGuide(null);
                        const { resolvedToolKey, resolvedSubToolKey } = resolveKeysForGuide(selectedGuideKey);
                        onTriggerDetailedTutorial(resolvedToolKey, resolvedSubToolKey, selectedGuide.title);
                    }}
                />
            )}
            
            {/* Header with Title and Close Button */}
            <div className="p-3.5 sm:p-4 border-b border-[var(--color-border)] flex-shrink-0 flex items-center justify-between bg-[var(--color-bg)] shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 flex-shrink-0">
                        <WrenchScrewdriverIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] truncate">
                            {lang === 'fa' ? 'ابزارهای تخصصی' : 'Specialized Tools'}
                        </h2>
                        <span className="text-[10px] text-[var(--color-text-tertiary)] block truncate">
                            {lang === 'fa'
                                ? (isJudicialResearchSite ? 'ابزارهای دعاوی، محاکم، قضاوت و وکالت' : 'ابزارهای پژوهش حقوقی و نگارش کتاب و مقاله')
                                : (isJudicialResearchSite ? 'Litigation, judicial & counsel tools' : 'Academic research & publication tools')}
                        </span>
                    </div>
                </div>
                <button 
                    onClick={() => setIsRightSidebarOpen(false)} 
                    className="p-2 rounded-xl hover:bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] border border-transparent hover:border-[var(--color-border)] transition-colors flex-shrink-0 cursor-pointer"
                    aria-label={lang === 'fa' ? 'بستن ابزارهای تخصصی' : 'Close Tools Panel'}
                    title={lang === 'fa' ? 'بستن ابزارهای تخصصی' : 'Close Tools Panel'}
                >
                    <XIcon className="w-5 h-5" />
                </button>
            </div>

            {/* Quick Search Box for instant filtering on mobile & desktop */}
            <div className="p-2.5 border-b border-[var(--color-border)] bg-[var(--color-bg-light)]/40 flex-shrink-0">
                <div className="relative flex items-center">
                    <MagnifyingGlassIcon className="w-4 h-4 text-[var(--color-text-tertiary)] absolute right-3 rtl:right-3 ltr:left-3 pointer-events-none" />
                    <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={lang === 'fa' ? 'جستجو در عنوان، کاربرد یا موضوع ابزار (مثلاً: ۵۲۲، فیش، قرارداد)...' : 'Search tools, keywords, or capabilities...'}
                        className="w-full text-xs py-2 pr-9 pl-8 rtl:pr-9 rtl:pl-8 ltr:pl-9 ltr:pr-8 bg-[var(--color-bg)] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-xl outline-none focus:border-[var(--color-primary-accent)] focus:ring-1 focus:ring-[var(--color-primary-accent)]/30 transition-all font-[Vazirmatn]"
                    />
                    {searchQuery && (
                        <button 
                            onClick={() => setSearchQuery('')}
                            className="absolute left-2.5 rtl:left-2.5 ltr:right-2.5 text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] p-0.5 rounded-full"
                        >
                            <XIcon className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Tools List Container */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2 select-none">
                {filteredToolGroups.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[var(--color-text-tertiary)]">
                        {lang === 'fa' ? 'ابزاری با این عنوان یافت نشد.' : 'No tools matched your search.'}
                    </div>
                ) : (
                    filteredToolGroups.map(group => (
                        <div key={group.titleKey} className="pb-1">
                            <div className="flex items-center justify-between sidebar-group-title py-1 px-1">
                                {group.titleKey === 'knowledgeBase' ? (
                                    <button 
                                        type="button"
                                        onClick={() => handleNavigate({ toolKey: 'researchMySources', subToolKey: null, action: null })}
                                        className={`flex items-center gap-1.5 text-right rtl:text-right ltr:text-left transition-colors cursor-pointer group/title ${
                                            currentToolState.toolKey === 'researchMySources' 
                                                ? 'text-[var(--color-primary-accent)]' 
                                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-primary-accent)]'
                                        }`}
                                        title={lang === 'fa' ? 'ورود به پایگاه دانش و مخزن اسناد' : 'Open Document Knowledge Base'}
                                    >
                                        <h3 className="truncate font-bold text-xs group-hover/title:underline">
                                            {chatContent.toolGroupTitles[group.titleKey]}
                                        </h3>
                                        <span className="text-[9px] px-1 py-0.2 bg-[var(--color-primary-accent)]/15 text-[var(--color-primary-accent)] rounded border border-[var(--color-primary-accent)]/30 font-semibold">
                                            {lang === 'fa' ? 'کتابخانه' : 'Library'}
                                        </span>
                                    </button>
                                ) : (
                                    <h3 className="truncate font-bold text-xs text-[var(--color-text-secondary)]">
                                        {chatContent.toolGroupTitles[group.titleKey]}
                                    </h3>
                                )}
                                {guides[group.titleKey] && (
                                    <button 
                                        onClick={(e) => handleOpenGuide(e, group.titleKey)}
                                        className="p-1 rounded hover:bg-[var(--color-bg-light)] text-[var(--color-primary-accent)] transition-colors group cursor-pointer"
                                        title={lang === 'fa' ? 'شناسنامه و راهنمای راهبردی' : 'Strategic Guide'}
                                    >
                                        <InsightGuideIcon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                    </button>
                                )}
                            </div>
                            
                            <div className="space-y-1 mt-1">
                                {group.tools.map(({ key, icon: Icon }) => {
                                     const tool = chatContent.tools[key];
                                     if (!tool) return null;

                                     if (tool.type === 'hub') {
                                        const isHubOpen = expandedHub === key || (searchQuery.trim().length > 0);
                                        const isHubActive = currentToolState.toolKey === key && !currentToolState.subToolKey;
                                        const hubDisplayTitle = (!isJudicialResearchSite && tool.researchTitle) ? tool.researchTitle : tool.title;

                                        return (
                                            <details 
                                                key={key} 
                                                open={isHubOpen} 
                                                onToggle={(e) => { 
                                                    if ((e.target as HTMLDetailsElement).open) {
                                                        setExpandedHub(key);
                                                    }
                                                }}
                                                className="border border-transparent rounded-xl overflow-hidden"
                                            >
                                                <summary 
                                                    className={`tool-button-accordion ${isHubActive ? 'active' : ''}`}
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        // Toggle accordion WITHOUT closing mobile sidebar
                                                        setExpandedHub(expandedHub === key ? null : key);
                                                    }}
                                                >
                                                    <Icon className="w-5 h-5 flex-shrink-0"/>
                                                    <span className="tool-title font-medium">{hubDisplayTitle}</span>
                                                    {isPaidOnlyTool(key) && !isPaid && (
                                                        <span className="flex-shrink-0 inline-flex" title={lang === 'fa' ? 'نیازمند اشتراک پولی' : 'Paid Subscription Required'}>
                                                            <LockClosedIcon className="w-3.5 h-3.5 text-amber-400" />
                                                        </span>
                                                    )}
                                                    <ChevronDownIcon className={`accordion-chevron w-4 h-4 flex-shrink-0 transition-transform ${isHubOpen ? 'rotate-180' : ''}`}/>
                                                </summary>
                                                
                                                <div className="pl-3 rtl:pl-0 rtl:pr-3 py-1 space-y-1 bg-[var(--color-bg-light)]/30 rounded-lg mt-0.5 border border-[var(--color-border)]/40">
                                                    {/* Direct launcher for general hub view */}
                                                    <div className="px-1 py-0.5">
                                                        <button
                                                            onClick={() => handleNavigate({ toolKey: key, subToolKey: null, action: null })}
                                                            className={`w-full text-xs font-bold py-1.5 px-2 rounded-lg border transition-all text-right rtl:text-right ltr:text-left flex items-center justify-between cursor-pointer ${
                                                                isHubActive
                                                                    ? 'bg-[var(--color-primary-accent)]/15 text-[var(--color-primary-accent)] border-[var(--color-primary-accent)]/40' 
                                                                    : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)] border-[var(--color-border)]/60 hover:text-[var(--color-text-primary)] hover:border-[var(--color-primary-accent)]/40'
                                                            }`}
                                                        >
                                                            <span className="truncate">
                                                                {lang === 'fa' ? `ورود به صفحه اصلی «${hubDisplayTitle}»` : `Open Hub: ${hubDisplayTitle}`}
                                                            </span>
                                                            <span className="text-[10px] opacity-70">←</span>
                                                        </button>
                                                    </div>

                                                    {/* Regular Sub-Tools */}
                                                    {tool.subTools && Object.values(tool.subTools).map((subTool: (SubToolContent & { key: SubToolKey; }) | undefined) => {
                                                        if (!subTool || !isSubToolAllowedInMode(subTool)) return null;
                                                        const SubIcon = subToolIconMap[subTool.key] || DocumentTextIcon;
                                                        const hasGuide = !!guides[subTool.key];
                                                        const isSubActive = currentToolState.toolKey === key && currentToolState.subToolKey === subTool.key;
                                                        const subDisplayTitle = (!isJudicialResearchSite && subTool.researchTitle) ? subTool.researchTitle : subTool.title;

                                                        return (
                                                             <div key={subTool.key} className="flex items-center group w-full">
                                                                <button 
                                                                    onClick={() => handleNavigate({ toolKey: key, subToolKey: subTool.key, action: null })} 
                                                                    className={`sub-tool-button-accordion flex-grow cursor-pointer ${isSubActive ? 'active' : ''}`}
                                                                >
                                                                    <SubIcon className="w-4 h-4 flex-shrink-0"/>
                                                                    <span className="tool-title">{subDisplayTitle}</span>
                                                                </button>
                                                                {hasGuide && (
                                                                    <button 
                                                                        onClick={(e) => handleOpenGuide(e, subTool.key)}
                                                                        className="p-1.5 ltr:mr-1 rtl:ml-1 opacity-40 group-hover:opacity-100 transition-opacity text-[var(--color-primary-accent)] hover:scale-110 cursor-pointer"
                                                                        title={lang === 'fa' ? 'راهنمای استراتژیک' : 'Strategic Guide'}
                                                                    >
                                                                        <InsightGuideIcon className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                             </div>
                                                        );
                                                    })}

                                                    {/* Sub-tool Categories */}
                                                    {tool.subToolCategories?.map(category => {
                                                        if (category.modes && !category.modes.includes(activeMode)) return null;
                                                        const visibleSubTools = category.subTools
                                                            ? (Object.values(category.subTools) as Array<(SubToolContent & { key: SubToolKey }) | undefined>).filter((st): st is SubToolContent & { key: SubToolKey } => Boolean(st && isSubToolAllowedInMode(st)))
                                                            : [];
                                                        if (visibleSubTools.length === 0) return null;
                                                        const catDisplayTitle = (!isJudicialResearchSite && category.researchTitle) ? category.researchTitle : category.title;
                                                        const catDisplayDescription = (!isJudicialResearchSite && category.researchDescription) ? category.researchDescription : category.description;
                                                        return (
                                                        <div key={category.title} className="pt-1.5 border-t border-[var(--color-border)]/30 mt-1">
                                                            <div className="flex items-center justify-between px-2 py-1">
                                                                <h4 className="text-[10px] font-bold text-[var(--color-text-tertiary)] uppercase opacity-85">{catDisplayTitle}</h4>
                                                                {catDisplayDescription && (
                                                                    <button 
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            setSelectedGuide({
                                                                                title: catDisplayTitle,
                                                                                nature: catDisplayDescription || "",
                                                                                distinction: lang === 'fa' ? "این دسته‌بندی بر اساس فرآیندهای خودکار و تحلیل چندجانبه طراحی شده است." : "This category is designed based on automatic processes and multilateral analysis.",
                                                                                example: lang === 'fa' ? "استفاده از این عامل‌ها برای وظایفی که نیاز به برنامه‌ریزی مستقل دارند." : "Using these agents for complex tasks requiring independent planning."
                                                                            });
                                                                        }}
                                                                        className="text-[var(--color-primary-accent)] opacity-40 hover:opacity-100 transition-opacity p-0.5 cursor-pointer"
                                                                    >
                                                                        <InsightGuideIcon className="w-3 h-3" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                            {visibleSubTools.map((subTool) => {
                                                                const SubIcon = subToolIconMap[subTool.key] || DocumentTextIcon;
                                                                const hasGuide = !!guides[subTool.key];
                                                                const isSubActive = currentToolState.toolKey === key && currentToolState.subToolKey === subTool.key;
                                                                const subDisplayTitle = (!isJudicialResearchSite && subTool.researchTitle) ? subTool.researchTitle : subTool.title;

                                                                return (
                                                                    <div key={subTool.key} className="flex items-center group w-full">
                                                                        <button 
                                                                            onClick={() => handleNavigate({ toolKey: key, subToolKey: subTool.key, action: null })} 
                                                                            className={`sub-tool-button-accordion flex-grow cursor-pointer ${isSubActive ? 'active' : ''}`}
                                                                        >
                                                                            <SubIcon className="w-4 h-4 flex-shrink-0"/>
                                                                            <span className="tool-title">{subDisplayTitle}</span>
                                                                        </button>
                                                                        {hasGuide && (
                                                                            <button 
                                                                                onClick={(e) => handleOpenGuide(e, subTool.key)}
                                                                                className="p-1.5 ltr:mr-1 rtl:ml-1 opacity-40 group-hover:opacity-100 transition-opacity text-[var(--color-primary-accent)] hover:scale-110 cursor-pointer"
                                                                                title={lang === 'fa' ? 'راهنمای استراتژیک' : 'Strategic Guide'}
                                                                            >
                                                                                <InsightGuideIcon className="w-3.5 h-3.5" />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                        );
                                                    })}
                                                </div>
                                            </details>
                                        );
                                     }

                                     // Non-hub standard tools
                                     const isToolActive = currentToolState.toolKey === key && !currentToolState.subToolKey;
                                     const toolTitle = (!isJudicialResearchSite && tool.type === 'integrated' && tool.researchTitle)
                                         ? tool.researchTitle
                                         : tool.title;

                                     return (
                                        <div key={key} className="flex items-center group w-full">
                                            <button 
                                                onClick={() => handleNavigate({ toolKey: key, subToolKey: null, action: null })} 
                                                className={`tool-button-accordion flex-grow cursor-pointer ${isToolActive ? 'active' : ''}`}
                                            >
                                                <Icon className="w-5 h-5 flex-shrink-0"/>
                                                <span className="tool-title">{toolTitle}</span>
                                                {isPaidOnlyTool(key) && !isPaid && (
                                                    <span className="flex-shrink-0 ms-auto inline-flex" title={lang === 'fa' ? 'نیازمند اشتراک پولی' : 'Paid Subscription Required'}>
                                                        <LockClosedIcon className="w-3.5 h-3.5 text-amber-400" />
                                                    </span>
                                                )}
                                            </button>
                                            {guides[key] && (
                                                <button 
                                                    onClick={(e) => handleOpenGuide(e, key)}
                                                    className="p-1.5 ltr:mr-1 rtl:ml-1 opacity-40 group-hover:opacity-100 transition-opacity text-[var(--color-primary-accent)] hover:scale-110 cursor-pointer"
                                                    title={lang === 'fa' ? 'راهنمای استراتژیک' : 'Strategic Guide'}
                                                >
                                                    <InsightGuideIcon className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                     );
                                })}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ToolsSidebar;
