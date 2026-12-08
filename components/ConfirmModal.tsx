import React from 'react';
import { XIcon } from './Icons';

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel?: () => void;
    lang: 'fa' | 'en';
    isAlert?: boolean;
    isSuccess?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    title,
    message,
    confirmText,
    cancelText,
    onConfirm,
    onCancel,
    lang,
    isAlert = false,
    isSuccess = false
}) => {
    if (!isOpen) return null;

    const defaultConfirm = confirmText || (isAlert ? (lang === 'fa' ? 'تایید' : 'OK') : (lang === 'fa' ? 'بله، حذف شود' : 'Yes, delete'));
    const defaultCancel = cancelText || (lang === 'fa' ? 'انصراف' : 'Cancel');

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget && onCancel) {
            onCancel();
        }
    };

    let confirmButtonClass = "px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-white active:scale-95 transition-all shadow-md ";
    if (isSuccess) {
        confirmButtonClass += "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/10";
    } else if (isAlert) {
        confirmButtonClass += "bg-[var(--color-primary-accent)] hover:opacity-90 shadow-indigo-500/10";
    } else {
        confirmButtonClass += "bg-[var(--color-danger)] hover:bg-red-600 shadow-red-500/10";
    }

    return (
        <div 
            id="confirm-modal-overlay"
            onClick={handleBackdropClick}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4 animate-fadeIn"
        >
            <div 
                id="confirm-modal-container"
                className="bg-[var(--color-bg-light)] border border-[var(--color-border)] rounded-2xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col transform transition-all scale-100"
                dir={lang === 'fa' ? 'rtl' : 'ltr'}
            >
                {/* Header */}
                <div className="flex justify-between items-center px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                    <h3 id="confirm-modal-title" className="text-base font-bold text-[var(--color-text-primary)]">
                        {title}
                    </h3>
                    {onCancel && (
                        <button 
                            id="confirm-modal-close-btn"
                            onClick={onCancel}
                            className="text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-light)] p-1.5 rounded-lg transition-all"
                            aria-label="Close"
                        >
                            <XIcon className="w-5 h-5" />
                        </button>
                    )}
                </div>

                {/* Content */}
                <div className="p-6">
                    <p id="confirm-modal-message" className="text-sm leading-relaxed text-[var(--color-text-secondary)] whitespace-pre-line">
                        {message}
                    </p>
                </div>

                {/* Footer Actions */}
                <div className="px-5 py-4 bg-[var(--color-bg)] border-t border-[var(--color-border)] flex justify-end gap-3">
                    {!isAlert && onCancel && (
                        <button
                            id="confirm-modal-cancel-btn"
                            type="button"
                            onClick={onCancel}
                            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-text-primary)] transition-all"
                        >
                            {defaultCancel}
                        </button>
                    )}
                    <button
                        id="confirm-modal-confirm-btn"
                        type="button"
                        onClick={onConfirm}
                        className={confirmButtonClass}
                    >
                        {defaultConfirm}
                    </button>
                </div>
            </div>
        </div>
    );
};
