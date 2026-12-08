
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chat, Language } from '../types';
import { PlusIcon, ChevronDownIcon, TrashIcon, ChatBubbleBottomCenterTextIcon, PencilIcon, CheckIcon, XIcon, SparklesIcon } from './Icons';
import { exportDatabase, importDatabase, triggerSafeDownload } from '../db';
import { ConfirmModal } from './ConfirmModal';

interface ConversationHistorySidebarProps {
    chats: Chat[];
    activeChatId: string;
    onNewChat: () => void;
    onSelectChat: (chatId: string) => void;
    onDeleteChat: (chatId: string) => void;
    onRenameChat: (chatId: string, newTitle: string) => void;
    lang: Language;
    userId?: string;
    isMaster?: boolean;
    onOpenOwnerManager?: () => void;
}

const ConversationHistorySidebar: React.FC<ConversationHistorySidebarProps> = ({ chats, activeChatId, onNewChat, onSelectChat, onDeleteChat, onRenameChat, lang, userId, isMaster = false, onOpenOwnerManager }) => {
    const [isHistoryVisible, setIsHistoryVisible] = useState(true);
    const [isBackupProcessing, setIsBackupProcessing] = useState(false);
    const [isRestoreProcessing, setIsRestoreProcessing] = useState(false);
    const [editingChatId, setEditingChatId] = useState<string | null>(null);
    const [editingTitle, setEditingTitle] = useState('');
    const editInputRef = useRef<HTMLInputElement>(null);
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        confirmText?: string;
        cancelText?: string;
        isAlert?: boolean;
        isSuccess?: boolean;
        onConfirm: () => void;
    }>({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => {}
    });

    useEffect(() => {
        if (editingChatId && editInputRef.current) {
            editInputRef.current.focus();
            editInputRef.current.select();
        }
    }, [editingChatId]);

    const handleStartRename = (e: React.MouseEvent, chat: Chat) => {
        e.stopPropagation();
        e.preventDefault();
        setEditingChatId(chat.id);
        setEditingTitle(chat.title);
    };

    const handleCommitRename = () => {
        if (!editingChatId) return;
        const trimmed = editingTitle.trim();
        if (trimmed) {
            onRenameChat(editingChatId, trimmed);
        }
        setEditingChatId(null);
        setEditingTitle('');
    };

    const handleCancelRename = () => {
        setEditingChatId(null);
        setEditingTitle('');
    };


    const groupedChats = useMemo(() => {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const sevenDaysAgo = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);

        return (chats || []).reduce((acc, chat) => {
            const chatDate = new Date(chat.createdAt);
            if (chatDate >= todayStart) {
                acc.today.push(chat);
            } else if (chatDate >= sevenDaysAgo) {
                acc.last7Days.push(chat);
            } else if (chatDate >= thirtyDaysAgo) {
                acc.last30Days.push(chat);
            } else {
                acc.older.push(chat);
            }
            return acc;
        }, { today: [] as Chat[], last7Days: [] as Chat[], last30Days: [] as Chat[], older: [] as Chat[] });
    }, [chats]);

    const groupLabels: Record<string, string> = lang === 'fa' ? {
        today: 'امروز',
        last7Days: 'هفته گذشته',
        last30Days: 'ماه گذشته',
        older: 'قدیمی‌تر'
    } : {
        today: 'Today',
        last7Days: 'Prev 7 days',
        last30Days: 'Prev 30 days',
        older: 'Older'
    };

    const renderChatGroup = (chatGroup: Chat[], title: string) => {
        if (chatGroup.length === 0) return null;
        return (
            <details open className="conversation-group mb-2" key={title}>
                <summary className="conversation-group-summary list-none flex justify-between items-center cursor-pointer hover:bg-[var(--color-bg-light)] rounded px-1">
                    <span className="truncate">{title}</span>
                </summary>
                <div className="space-y-0.5 pt-1">
                    {chatGroup.map(chat => {
                        const isEditing = editingChatId === chat.id;
                        return (
                            <div key={chat.id} className="group relative flex items-center w-full">
                                {isEditing ? (
                                    <div className="conversation-history-item active !overflow-visible !px-2 !py-1.5 flex items-center gap-1.5 w-full">
                                        <input
                                            ref={editInputRef}
                                            type="text"
                                            value={editingTitle}
                                            onChange={(e) => setEditingTitle(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleCommitRename();
                                                } else if (e.key === 'Escape') {
                                                    e.preventDefault();
                                                    handleCancelRename();
                                                }
                                            }}
                                            onBlur={handleCommitRename}
                                            aria-label={lang === 'fa' ? 'نام جدید گفتگو' : 'New conversation title'}
                                            className="flex-1 min-w-0 bg-slate-900/80 text-white placeholder-slate-400 text-xs font-medium px-2 py-1 rounded border border-white/30 outline-none focus:border-amber-400"
                                        />
                                        <button
                                            type="button"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleCommitRename();
                                            }}
                                            className="p-1 rounded hover:bg-emerald-500/25 text-emerald-300 transition-colors shrink-0 cursor-pointer"
                                            aria-label={lang === 'fa' ? 'ذخیره نام جدید' : 'Save title'}
                                            title={lang === 'fa' ? 'ذخیره' : 'Save'}
                                        >
                                            <CheckIcon className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleCancelRename();
                                            }}
                                            className="p-1 rounded hover:bg-slate-700/60 text-slate-200 transition-colors shrink-0 cursor-pointer"
                                            aria-label={lang === 'fa' ? 'لغو تغییر نام' : 'Cancel rename'}
                                            title={lang === 'fa' ? 'لغو' : 'Cancel'}
                                        >
                                            <XIcon className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => onSelectChat(chat.id)}
                                            className={`conversation-history-item flex-grow rtl:group-hover:pl-14 ltr:group-hover:pr-14 ${chat.id === activeChatId ? 'active' : ''}`}
                                            title={chat.title}
                                        >
                                            <ChatBubbleBottomCenterTextIcon />
                                            <span className="block truncate text-right rtl:text-right ltr:text-left">{chat.title}</span>
                                        </button>
                                        <div className="absolute rtl:left-1 ltr:right-1 flex items-center gap-0.5 z-50 md:invisible md:opacity-0 md:group-hover:visible md:group-hover:opacity-100 md:group-focus-within:visible md:group-focus-within:opacity-100 transition-all duration-200">
                                            <button
                                                type="button"
                                                onClick={(e) => handleStartRename(e, chat)}
                                                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                                    chat.id === activeChatId
                                                        ? 'text-white/90 hover:bg-white/20 hover:text-white'
                                                        : 'text-[var(--color-text-secondary)] hover:bg-amber-500/20 hover:text-amber-500'
                                                }`}
                                                aria-label={lang === 'fa' ? 'تغییر نام گفتگو' : 'Rename chat'}
                                                title={lang === 'fa' ? 'تغییر نام' : 'Rename'}
                                            >
                                                <PencilIcon className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(e) => { 
                                                    e.stopPropagation(); 
                                                    e.preventDefault();
                                                    setConfirmState({
                                                        isOpen: true,
                                                        title: lang === 'fa' ? 'حذف گفتگو' : 'Delete Conversation',
                                                        message: lang === 'fa' ? 'آیا از حذف این چت اطمینان دارید؟\nاین گفتگو و تمامی پیام‌های آن به طور دائمی پاک خواهند شد.' : 'Are you sure you want to delete this chat?\nThis conversation and all of its messages will be permanently deleted.',
                                                        onConfirm: () => {
                                                            onDeleteChat(chat.id);
                                                            setConfirmState(prev => ({ ...prev, isOpen: false }));
                                                        }
                                                    });
                                                }}
                                                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                                    chat.id === activeChatId
                                                        ? 'text-red-200 hover:bg-red-500/30 hover:text-white'
                                                        : 'text-red-500 hover:bg-red-500/20'
                                                }`}
                                                aria-label={lang === 'fa' ? 'حذف گفتگو' : 'Delete chat'}
                                                title={lang === 'fa' ? 'حذف' : 'Delete'}
                                            >
                                                <TrashIcon className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </details>
        );
    };

    const handleExportBackup = async () => {
        try {
            setIsBackupProcessing(true);
            const blob = await exportDatabase();
            triggerSafeDownload(blob, `KheradYar_Backup_${new Date().toISOString().slice(0, 10)}.kheradyar`);
            setConfirmState({
                isOpen: true,
                title: lang === 'fa' ? 'موفقیت‌آمیز' : 'Success',
                message: lang === 'fa' ? 'پکیج پشتیبان با موفقیت ساخته شد و دانلود آغاز گردید.' : 'Backup package created and download started successfully.',
                isAlert: true,
                isSuccess: true,
                confirmText: lang === 'fa' ? 'باشه' : 'OK',
                onConfirm: () => setConfirmState(prev => ({ ...prev, isOpen: false }))
            });
        } catch (error: any) {
            console.error("Backup failed:", error);
            setConfirmState({
                isOpen: true,
                title: lang === 'fa' ? 'خطا' : 'Error',
                message: lang === 'fa' ? `خطا در پشتیبان‌گیری از داده‌ها: ${error?.message || 'خطای نامشخص'}` : 'Error creating data backup!',
                isAlert: true,
                onConfirm: () => setConfirmState(prev => ({ ...prev, isOpen: false }))
            });
        } finally {
            setIsBackupProcessing(false);
        }
    };

    const handleImportBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setConfirmState({
            isOpen: true,
            title: lang === 'fa' ? 'بازیابی اطلاعات پشتیبان' : 'Restore Data Backup',
            message: lang === 'fa'
                ? 'هشدار: با بازیابی این فایل، کلیه چت‌ها، اسناد و پرونده‌های فعلی شما با اطلاعات فایل پشتیبان جایگزین خواهند شد. آیا مایل به ادامه هستید؟'
                : 'Warning: Importing this file will replace all current chats, documents, and cases with the backup data. Do you want to continue?',
            confirmText: lang === 'fa' ? 'بله، بازیابی شود' : 'Yes, restore',
            onConfirm: async () => {
                try {
                    setIsRestoreProcessing(true);
                    const summary = await importDatabase(file, undefined, userId || undefined);
                    setConfirmState({
                        isOpen: true,
                        title: lang === 'fa' ? 'موفقیت‌آمیز' : 'Success',
                        message: lang === 'fa'
                            ? `بازیابی اطلاعات با موفقیت انجام شد (${summary.restoredFiles} سند کتابخانه، ${summary.restoredCases} پرونده و ${summary.restoredChats} گفتگو).`
                            : `Data restored successfully (${summary.restoredFiles} library docs, ${summary.restoredCases} cases, ${summary.restoredChats} chats).`,
                        isAlert: true,
                        isSuccess: true,
                        confirmText: lang === 'fa' ? 'باشه' : 'OK',
                        onConfirm: () => {
                            setConfirmState(prev => ({ ...prev, isOpen: false }));
                        }
                    });
                } catch (err) {
                    console.error("Restore parsing error:", err);
                    setConfirmState({
                        isOpen: true,
                        title: lang === 'fa' ? 'خطا در بازیابی' : 'Restore Error',
                        message: lang === 'fa' ? 'فایل پشتیبان نامعتبر است یا مشکلی در خواندن آن پیش آمده است.' : 'Invalid backup file or corrupt data.',
                        isAlert: true,
                        onConfirm: () => setConfirmState(prev => ({ ...prev, isOpen: false }))
                    });
                } finally {
                    setIsRestoreProcessing(false);
                }
            }
        });

        event.target.value = '';
    };

    return (
        <div className="flex flex-col h-full">
            <div className="conversation-sidebar-header border-b border-[var(--color-border)]">
                <button onClick={onNewChat} className="new-chat-button">
                    <PlusIcon />
                    <span>{lang === 'fa' ? 'چت جدید' : 'New Chat'}</span>
                </button>
            </div>
            <div className="flex-grow overflow-y-auto">
                <div className="p-2">
                    <button onClick={() => setIsHistoryVisible(!isHistoryVisible)} className="all-chats-toggle !text-xs !p-1">
                        <span>{lang === 'fa' ? 'تاریخچه' : 'History'}</span>
                        <ChevronDownIcon className={`w-4 h-4 transition-transform duration-200 ${!isHistoryVisible ? '-rotate-90' : ''}`} />
                    </button>
                </div>
                {isHistoryVisible && (
                    <div className="conversation-history-list">
                        {renderChatGroup(groupedChats.today, groupLabels.today)}
                        {renderChatGroup(groupedChats.last7Days, groupLabels.last7Days)}
                        {renderChatGroup(groupedChats.last30Days, groupLabels.last30Days)}
                        {renderChatGroup(groupedChats.older, groupLabels.older)}
                    </div>
                )}
            </div>

            {/* Owner-Only Subscribers & 12-Hour Free Test Manager (Strictly hidden in guest/shared links) */}
            {isMaster && onOpenOwnerManager && (
                <div className="px-3 py-2.5 border-t border-[var(--color-border)] bg-amber-500/5 shrink-0">
                    <button
                        type="button"
                        onClick={onOpenOwnerManager}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/50 transition-all text-xs font-bold cursor-pointer shadow-xs"
                        title={lang === 'fa' ? 'مدیریت مشترکین، دوره تست رایگان ۱۲ ساعته و سوابق کاربران' : 'Manage Subscribers, 12-Hour Free Test & User History'}
                    >
                        <SparklesIcon className="w-4 h-4 text-amber-400 flex-shrink-0" />
                        <span className="truncate">{lang === 'fa' ? 'مدیریت مشترکین و تست ۱۲ ساعته' : 'Subscribers & 12h Test'}</span>
                    </button>
                </div>
            )}

            {/* Backup & Restore Panel at the very bottom of sidebar */}
            <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-bg-light)]/40 shrink-0">
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 justify-center text-[10px] font-bold text-[var(--color-text-secondary)]">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-amber-500">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
                        </svg>
                        <span>{lang === 'fa' ? 'پشتیبان‌گیری و انتقال داده‌ها' : 'Backup & Migration'}</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={handleExportBackup}
                            disabled={isBackupProcessing}
                            className="flex items-center justify-center gap-1 py-1.5 px-1 text-[10px] font-bold rounded-lg bg-amber-500/10 hover:bg-amber-500 hover:text-slate-950 text-amber-500 border border-amber-500/20 hover:border-amber-500 transition-all cursor-pointer disabled:opacity-50"
                            title={lang === 'fa' ? 'دانلود فایل پشتیبان حاوی کلیه چت‌ها و فایل‌ها' : 'Download database backup file'}
                        >
                            {isBackupProcessing ? '...' : (lang === 'fa' ? 'پشتیبان‌گیری' : 'Backup')}
                        </button>
                        
                        <label
                            className="flex items-center justify-center gap-1 py-1.5 px-1 text-[10px] font-bold rounded-lg bg-indigo-500/10 hover:bg-indigo-600 hover:text-white text-indigo-400 border border-indigo-500/20 hover:border-indigo-500 transition-all cursor-pointer disabled:opacity-50 text-center"
                            title={lang === 'fa' ? 'بارگذاری فایل پشتیبان و بازیابی کل اطلاعات' : 'Upload backup file to restore database'}
                        >
                            {isRestoreProcessing ? '...' : (lang === 'fa' ? 'بازیابی اطلاعات' : 'Restore')}
                            <input
                                type="file"
                                accept=".kheradyar,.json"
                                onChange={handleImportBackup}
                                disabled={isRestoreProcessing}
                                className="hidden"
                            />
                        </label>
                    </div>
                </div>
            </div>
            <ConfirmModal
                isOpen={confirmState.isOpen}
                title={confirmState.title}
                message={confirmState.message}
                confirmText={confirmState.confirmText}
                cancelText={confirmState.cancelText}
                isAlert={confirmState.isAlert}
                isSuccess={confirmState.isSuccess}
                onConfirm={confirmState.onConfirm}
                onCancel={confirmState.isAlert ? undefined : () => setConfirmState(prev => ({ ...prev, isOpen: false }))}
                lang={lang}
            />
        </div>
    );
};

export default ConversationHistorySidebar;
