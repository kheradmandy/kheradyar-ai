import React, { useState, useRef, useEffect, useId, useMemo } from 'react';
import { SendIcon, PaperclipIcon, XIcon, GlobeIcon, BrainwaveIcon, LibraryIcon, MicrophoneIcon } from './Icons';
import { FileProcessingStatus, ToolKey, AgentMode, StoredFile, Language, AIEngineConfig } from '../types';
import { QuestionSourceOptionsBar } from './QuestionSourceOptionsBar';
import { getDefaultLiveSearchEnabled, setDefaultLiveSearchEnabled } from '../services/localAiService';

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: any) => void;
  onerror: (event: any) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface ChatInputProps {
  value: string;
  onValueChange: React.Dispatch<React.SetStateAction<string>>;
  onSendMessage: (message: string, options?: { 
    useKnowledgeBase?: boolean; 
    knowledgeBaseScope?: 'all' | 'part'; 
    selectedKnowledgeBaseFiles?: string[];
    useLiveSearch?: boolean;
  }) => void;
  isLoading: boolean;
  placeholder: string;
  lang: string;
  supportsFileUpload: boolean;
  hideAttachmentButton?: boolean;
  files: File[];
  onFilesChange: (files: FileList | null) => void;
  onFileRemove: (file: File) => void;
  onToggleFileActive?: (file: File) => void;
  isReadOnly?: boolean;
  fileProcessingStatus: FileProcessingStatus;
  fileProcessingError: string | null;
  activeToolKey: ToolKey;
  hasTopBorder?: boolean;
  showKnowledgeBaseOption?: boolean;
  knowledgeBaseLabel?: string;
  knowledgeBaseFiles?: StoredFile[];
  onKnowledgeBaseFilesChange?: (files: FileList | null) => void;
  agentMode?: AgentMode;
  setAgentMode?: (mode: AgentMode) => void;
  aiEngineConfig?: AIEngineConfig;
  onSelectModel?: (modelId: string, engineType: 'cloud' | 'local') => void;
  onOpenAIEngineModal?: () => void;
  forceLiveSearch?: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ 
    value,
    onValueChange,
    onSendMessage, 
    isLoading, 
    placeholder,
    lang,
    supportsFileUpload,
    hideAttachmentButton = false,
    files,
    onFilesChange,
    onFileRemove,
    onToggleFileActive,
    isReadOnly = false,
    fileProcessingStatus,
    fileProcessingError,
    activeToolKey,
    hasTopBorder = true,
    showKnowledgeBaseOption = false,
    knowledgeBaseLabel = "Search in Knowledge Base",
    knowledgeBaseFiles = [],
    onKnowledgeBaseFilesChange,
    agentMode,
    setAgentMode,
    aiEngineConfig,
    onSelectModel,
    onOpenAIEngineModal,
    forceLiveSearch = false
}) => {
  
  const [useKnowledgeBase, setUseKnowledgeBase] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kheradyar_pref_use_kb');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const [knowledgeBaseScope, setKnowledgeBaseScope] = useState<'all' | 'part'>(() => {
    try {
      const saved = localStorage.getItem('kheradyar_pref_kb_scope');
      return (saved === 'part' ? 'part' : 'all');
    } catch {
      return 'all';
    }
  });

  const [selectedFileNames, setSelectedFileNames] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('kheradyar_pref_selected_files');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [useLiveSearch, setLiveSearch] = useState<boolean>(() => getDefaultLiveSearchEnabled());

  useEffect(() => {
    const syncPrefs = () => {
      setLiveSearch(getDefaultLiveSearchEnabled());
    };
    window.addEventListener('kheradyar_live_search_pref_changed', syncPrefs);
    return () => window.removeEventListener('kheradyar_live_search_pref_changed', syncPrefs);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('kheradyar_pref_use_kb', String(useKnowledgeBase));
    } catch {}
  }, [useKnowledgeBase]);

  useEffect(() => {
    try {
      localStorage.setItem('kheradyar_pref_kb_scope', knowledgeBaseScope);
    } catch {}
  }, [knowledgeBaseScope]);

  useEffect(() => {
    try {
      localStorage.setItem('kheradyar_pref_selected_files', JSON.stringify(selectedFileNames));
    } catch {}
  }, [selectedFileNames]);

  useEffect(() => {
    setDefaultLiveSearchEnabled(useLiveSearch);
  }, [useLiveSearch]);
    
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputId = useId();

  const fileAcceptType = undefined;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [value]);
  
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return;
    const recognition = new SpeechRecognitionAPI();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang === 'fa' ? 'fa-IR' : (lang === 'en' ? 'en-US' : lang || 'fa-IR');
    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
      }
      if (finalTranscript) {
        const currentVal = valueRef.current;
        onValueChange((currentVal ? currentVal + ' ' : '') + finalTranscript.trim());
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
    };
  }, [onValueChange, lang]);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.lang = lang === 'fa' ? 'fa-IR' : (lang || 'fa-IR');
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        recognitionRef.current.stop();
        setTimeout(() => {
          try {
            recognitionRef.current.start();
            setIsListening(true);
          } catch {}
        }, 100);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((value.trim() || files.length > 0) && !isLoading) {
      onSendMessage(value.trim(), { 
        useKnowledgeBase, 
        knowledgeBaseScope, 
        selectedKnowledgeBaseFiles: selectedFileNames, 
        useLiveSearch: forceLiveSearch || useLiveSearch,
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if ((value.trim() || files.length > 0) && !isLoading) {
            onSendMessage(value.trim(), { 
              useKnowledgeBase, 
              knowledgeBaseScope, 
              selectedKnowledgeBaseFiles: selectedFileNames, 
              useLiveSearch: forceLiveSearch || useLiveSearch,
            });
        }
    }
  };
  
  return (
    <div className={`chat-input-container p-3 sm:p-4 flex flex-col gap-2.5 ${hasTopBorder ? 'with-top-border' : ''} ${agentMode === 'autonomous' ? 'ring-2 ring-indigo-500/40 bg-indigo-500/[0.03]' : useKnowledgeBase || useLiveSearch ? 'ring-1 ring-blue-500/20 bg-blue-500/[0.02]' : ''} transition-all duration-300 rounded-t-2xl`}>
        {/* Mandatory Two Options: Personal Library (All or Part) and Gemini Live Search */}
        <div className="px-1">
          <QuestionSourceOptionsBar 
            lang={lang as Language}
            knowledgeBaseFiles={knowledgeBaseFiles}
            onKnowledgeBaseFilesChange={onKnowledgeBaseFilesChange}
            useKnowledgeBase={useKnowledgeBase}
            setUseKnowledgeBase={setUseKnowledgeBase}
            knowledgeBaseScope={knowledgeBaseScope}
            setKnowledgeBaseScope={setKnowledgeBaseScope}
            selectedFileNames={selectedFileNames}
            setSelectedFileNames={setSelectedFileNames}
            useLiveSearch={forceLiveSearch || useLiveSearch}
            setUseLiveSearch={setLiveSearch}
            forceLiveSearch={forceLiveSearch}
            agentMode={agentMode}
            setAgentMode={setAgentMode}
          />
        </div>

        {files.length > 0 && (
            <div className="file-list-container space-y-1.5 max-h-28 overflow-y-auto p-1.5 bg-[var(--color-bg-light)]/50 rounded-lg border border-[var(--color-border)]/50">
                {files.map((file, index) => {
                    const isCurrentActive = (file as any).isActive !== false;
                    return (
                        <div key={`${file.name}-${index}`} className={`file-display flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-all ${isCurrentActive ? 'bg-[var(--color-bg)] border-[var(--color-primary-accent)]/30 shadow-sm' : 'bg-[var(--color-bg)]/40 border-[var(--color-border)] opacity-60'}`}>
                            {/* Selectable Checkbox */}
                            <input 
                                type="checkbox"
                                checked={isCurrentActive}
                                onChange={() => {
                                    if (onToggleFileActive) onToggleFileActive(file);
                                }}
                                className="w-4 h-4 text-[var(--color-primary-accent)] bg-transparent border-[var(--color-border)] rounded focus:ring-[var(--color-primary-accent)] cursor-pointer flex-shrink-0"
                                title={lang === 'fa' ? (isCurrentActive ? 'فعال (ارسال به هوش مصنوعی)' : 'غیرفعال') : (isCurrentActive ? 'Active (Consulted by AI)' : 'Inactive')}
                            />
                            
                            <PaperclipIcon className={`w-4 h-4 flex-shrink-0 ${isCurrentActive ? 'text-[var(--color-primary-accent)]' : 'text-[var(--color-text-tertiary)]'}`} />
                            <span className={`file-display-name flex-grow truncate ${isCurrentActive ? 'text-[var(--color-text-primary)] font-semibold' : 'text-[var(--color-text-tertiary)] line-through'}`} title={file.name}>{file.name}</span>
                            <button 
                                type="button"
                                onClick={() => onFileRemove(file)} 
                                className="file-remove-btn p-1 rounded-full text-rose-500 hover:bg-rose-500/10 transition-colors flex-shrink-0"
                                title={lang === 'fa' ? 'حذف سند' : 'Delete Document'}
                            >
                                <XIcon className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    );
                })}
            </div>
        )}

        {/* Unified Prompt Input Box with Send Button Directly Inside */}
        <form onSubmit={handleSubmit} className="w-full">
            <div className="relative flex flex-col w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-md focus-within:border-[var(--color-primary-accent)] focus-within:ring-2 focus-within:ring-[var(--color-primary-accent)]/20 transition-all p-3">
                <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={(e) => onValueChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    className="w-full bg-transparent text-[var(--color-text-primary)] placeholder-[var(--color-text-tertiary)] focus:outline-none text-sm sm:text-base font-medium resize-none min-h-[48px] max-h-48 leading-relaxed font-[Vazirmatn]"
                    rows={1}
                    disabled={isLoading}
                />
                
                {/* Action Bar Located Directly Inside the Question Box */}
                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--color-border)]/50 mt-1">
                    <div className="flex items-center gap-1 sm:gap-2">
                        {!hideAttachmentButton && supportsFileUpload && (
                            <>
                                <label 
                                    htmlFor={fileInputId} 
                                    className={`p-1.5 sm:p-2 rounded-xl text-[var(--color-text-tertiary)] hover:text-[var(--color-primary-accent)] hover:bg-[var(--color-bg-light)] transition-all flex items-center justify-center ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                    title={lang === 'fa' ? 'پیوست سند یا پرونده' : 'Attach Document'}
                                >
                                    <PaperclipIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                </label>
                                <input id={fileInputId} type="file" onChange={(e) => onFilesChange(e.target.files)} className="hidden" multiple disabled={isLoading} />
                            </>
                        )}
                        {typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) && (
                            <button 
                                type="button" 
                                onClick={toggleListening} 
                                className={`p-1.5 sm:p-2 rounded-xl transition-all ${isListening ? 'bg-rose-500 text-white animate-pulse' : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-primary-accent)] hover:bg-[var(--color-bg-light)]'}`}
                                title={lang === 'fa' ? 'تایپ صوتی هوشمند' : 'Voice Typing'}
                            >
                                <MicrophoneIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                        )}
                        <span className="text-[11px] text-[var(--color-text-tertiary)] hidden sm:inline-block">
                            {lang === 'fa' ? 'Enter برای ارسال، Shift+Enter برای خط جدید' : 'Press Enter to send'}
                        </span>
                    </div>

                    {/* Submit Button Inside the Box */}
                    <button 
                        type="submit" 
                        disabled={isLoading || (!value.trim() && files.length === 0)} 
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer flex-shrink-0 ${
                            isLoading || (!value.trim() && files.length === 0)
                                ? 'bg-slate-700/40 text-slate-400 opacity-50 cursor-not-allowed shadow-none'
                                : 'bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-500/25 ring-1 ring-white/10'
                        }`}
                        title={lang === 'fa' ? 'ارسال سریع پرسش' : 'Send'}
                    >
                        {isLoading ? (
                            <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
                        ) : (
                            <>
                                <span>{lang === 'fa' ? 'ارسال' : 'Send'}</span>
                                <SendIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 rtl:rotate-180" />
                            </>
                        )}
                    </button>
                </div>
            </div>
        </form>
    </div>
  );
};

export default ChatInput;