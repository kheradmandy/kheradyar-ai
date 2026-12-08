
import React, { useEffect, useRef } from 'react';
import { Language } from '../types';
import { XIcon, EnvelopeIcon, PhoneIcon, YouTubeIcon, TelegramIcon, KheradyarIcon, OrcidIcon, MapPinIcon } from './Icons';

interface SupervisorInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    content: {
        title: string;
        name: string;
        credentials: string;
        contacts: {
            type: 'email' | 'phone' | 'youtube' | 'telegram' | 'orcid' | 'map';
            text: string;
            href: string;
        }[];
    };
    lang: Language;
}

const iconMap = {
    email: EnvelopeIcon,
    phone: PhoneIcon,
    youtube: YouTubeIcon,
    telegram: TelegramIcon,
    orcid: OrcidIcon,
    map: MapPinIcon,
};

const SupervisorInfoModal: React.FC<SupervisorInfoModalProps> = ({ isOpen, onClose, content, lang }) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (isOpen) {
            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') onClose();
            };
            document.addEventListener('keydown', handleEscape);
            closeButtonRef.current?.focus();
            return () => document.removeEventListener('keydown', handleEscape);
        }
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const isRtl = lang === 'fa';

    return (
        <div className="auth-modal-overlay" onClick={onClose}>
            <div 
                ref={modalRef}
                className="auth-modal-content !max-w-xl flex flex-col items-center text-center p-5 sm:p-8 animate-fadeIn overflow-hidden"
                onClick={e => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="supervisor-name"
            >
                <button 
                    ref={closeButtonRef}
                    onClick={onClose} 
                    className="absolute top-4 end-4 p-2 rounded-full hover:bg-[var(--color-bg-light)] text-[var(--color-text-tertiary)] transition-colors"
                    aria-label={lang === 'fa' ? 'بستن' : 'Close'}
                >
                    <XIcon className="w-6 h-6" />
                </button>

                <div className="mb-5 flex flex-col items-center gap-2">
                    <KheradyarIcon
                        className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl shadow-lg"
                        expandable
                        lang={lang}
                        title={lang === 'fa' ? 'مشاهده لوگو در ابعاد بزرگتر' : 'View logo in larger size'}
                    />
                    <span className="text-[11px] text-[var(--color-text-tertiary)] font-medium">
                        {lang === 'fa' ? 'برای مشاهده در ابعاد بزرگتر روی لوگو کلیک کنید' : 'Click the logo to enlarge'}
                    </span>
                </div>

                <div className="space-y-2 mb-8">
                    <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary-accent)] opacity-80">{content.title}</p>
                    <h2 id="supervisor-name" className="text-3xl sm:text-4xl font-black text-[var(--color-text-primary)] font-lalezar">{content.name}</h2>
                    <p className="text-sm sm:text-base font-bold text-[var(--color-text-secondary)] leading-relaxed max-w-md mx-auto whitespace-pre-line">{content.credentials}</p>
                </div>

                <div className="w-full space-y-3 mb-8">
                    {content.contacts.map((contact, index) => {
                        const Icon = iconMap[contact.type];
                        const isMap = contact.type === 'map';
                        return (
                            <a 
                                key={index}
                                href={contact.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-4 p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-light)]/50 hover:bg-[var(--color-bg-light)] hover:border-[var(--color-primary-accent)] transition-all group ${isRtl ? 'flex-row-reverse text-right' : 'text-left'}`}
                            >
                                <div className="p-2 rounded-lg bg-[var(--color-bg)] group-hover:text-[var(--color-primary-accent)] transition-colors flex-shrink-0">
                                    <Icon className="w-5 h-5" />
                                </div>
                                <span
                                    dir={!isMap ? 'ltr' : undefined}
                                    className={`text-sm font-semibold truncate ${!isMap ? '[unicode-bidi:isolate]' : 'whitespace-normal line-clamp-2'}`}
                                >
                                    {contact.text}
                                </span>
                            </a>
                        );
                    })}
                </div>

                <div className="mt-8 pt-6 border-t border-[var(--color-border)] w-full">
                    <p className="text-[10px] text-[var(--color-text-tertiary)] opacity-60 font-mono tracking-tighter">
                        .KheradYar AI. Developed by intelligent reasoning systems 2025 ©
                    </p>
                </div>
            </div>
        </div>
    );
};

export default SupervisorInfoModal;
