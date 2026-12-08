import React from 'react';
import { Case, Language, ToolKey } from '../types';
import { BookmarkIcon, FeatherIcon, TrashIcon, KheradyarIcon } from './Icons';

interface CaseDashboardProps {
    cases: Case[];
    onSelectCase: (caseData: Case) => void;
    onCreateNew: () => void;
    content: any;
    onDeleteCase: (caseId: string) => void;
    lang?: Language;
    activeToolKey?: ToolKey;
}

const CaseDashboard: React.FC<CaseDashboardProps> = ({
    cases,
    onSelectCase,
    onCreateNew,
    content,
    onDeleteCase,
    lang = 'fa',
    activeToolKey = 'caseFileArchive',
}) => {
    const isRtl = lang === 'fa';
    const isResearch = activeToolKey === 'researchArchive';

    const handleDelete = (e: React.MouseEvent, caseId: string) => {
        e.stopPropagation();
        onDeleteCase(caseId);
    };

    const bannerTitle = isResearch
        ? (isRtl ? 'خِـــرَدیــار هــوشمــند | فیش‌برداری علمی و مدیریت پروژه‌های پژوهشی' : 'KheradYar AI | Scholarly Card-Indexing & Research Projects')
        : (isRtl ? 'خِـــرَدیــار هــوشمــند | بایگانی و مدیریت هوشمند پرونده‌ها' : 'KheradYar AI | Smart Case Filing & Diagnostics');

    return (
        <div className="m-auto flex flex-col items-center gap-4 p-4 sm:p-6 w-full max-w-none md:max-w-7xl">
            {/* Official Application Logo on Intermediate Case Dashboard */}
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--color-bg-light)] border border-amber-500/30 text-amber-500 shadow-md hover:border-amber-400 transition-all">
                <KheradyarIcon className="w-8 h-8 rounded-full" expandable lang={lang} />
                <span className="text-xs sm:text-sm font-black font-lalezar header-gradient-text tracking-wide">
                    {bannerTitle}
                </span>
            </div>

            <BookmarkIcon className="w-16 h-16 text-[var(--color-ai-accent)] opacity-40" />
            <h3 className="text-xl sm:text-2xl font-bold text-[var(--color-text-primary)]">{content.title}</h3>
            <p className="welcome-message-text">{content.description}</p>
            
            <button
                type="button"
                onClick={onCreateNew}
                className="w-full max-w-xs mt-4 stop-generating-button !rounded-lg justify-center !py-3 !text-base !bg-[var(--color-primary-accent)] !text-white !border-transparent hover:!bg-[var(--color-primary-accent-dark)]"
            >
                <FeatherIcon className="w-5 h-5" />
                <span className="font-bold">{content.createNew}</span>
            </button>
            
            <div className="w-full mt-6 pt-6 border-t border-[var(--color-border)]">
                <h4 className="font-semibold text-center text-[var(--color-text-secondary)] mb-4">{content.existingCases}</h4>
                {cases.length > 0 ? (
                    <div className="space-y-3">
                        {cases.map(caseItem => {
                            const cardsCount = caseItem.researchCards?.length || 0;
                            return (
                                <div key={caseItem.id} className="relative group">
                                    <button
                                        onClick={() => onSelectCase(caseItem)}
                                        className="archive-item-header-button w-full"
                                    >
                                        <div className={`flex flex-col items-start ${isRtl ? 'text-right' : 'text-left'}`}>
                                            <p className="archive-item-prompt-title">{caseItem.name}</p>
                                            <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
                                                {new Date(caseItem.createdAt).toLocaleDateString(isRtl ? 'fa-IR' : 'en-US')}
                                                {' • '}
                                                {caseItem.fileNames.length} {content.documents}
                                                {isResearch && cardsCount > 0 && (
                                                    <span className="text-amber-400 font-bold">
                                                        {isRtl ? ` • ${cardsCount} فیش ذخیره‌شده` : ` • ${cardsCount} Saved Slips`}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </button>
                                    <button
                                        onClick={(e) => handleDelete(e, caseItem.id)}
                                        className="absolute top-1/2 -translate-y-1/2 ltr:right-3 rtl:left-3 p-2 rounded-full text-[var(--color-text-tertiary)] hover:bg-[var(--color-danger)] hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                        aria-label={isRtl ? 'حذف' : 'Delete case'}
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-center text-[var(--color-text-secondary)] py-4">{content.noCases}</p>
                )}
            </div>
        </div>
    );
};

export default CaseDashboard;
