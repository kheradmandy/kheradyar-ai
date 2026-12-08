import React, { useState, useEffect, useRef } from 'react';
import { AIEngineConfig, Language } from '../types';
import {
  XIcon,
  SparklesIcon,
  CheckIcon,
  GraduationCapIcon,
  GlobeIcon,
  ShieldCheckIcon
} from './Icons';
import {
  DEFAULT_AI_ENGINE_CONFIG,
  getAIEngineConfig,
  getDefaultLiveSearchEnabled,
  setDefaultLiveSearchEnabled
} from '../services/localAiService';
import { AI_MODELS_CATALOG, getAIModelById, normalizeToGeminiModelId } from '../services/aiModelCatalog';
import { getServerCapabilities, ServerCapabilities } from '../services/geminiService';

interface AIEngineSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  config?: AIEngineConfig;
  currentConfig?: AIEngineConfig;
  onSaveConfig: (newConfig: Partial<AIEngineConfig>) => void;
  lang: Language;
}

export const AIEngineSelectorModal: React.FC<AIEngineSelectorModalProps> = ({
  isOpen,
  onClose,
  config,
  currentConfig,
  onSaveConfig,
  lang
}) => {
  const isFa = lang === 'fa';
  const resolvedConfig = config || currentConfig || DEFAULT_AI_ENGINE_CONFIG;
  const [selectedModelId, setSelectedModelId] = useState<string>(
    normalizeToGeminiModelId(resolvedConfig.selectedModelId)
  );
  const [autoSelectModel, setAutoSelectModel] = useState<boolean>(resolvedConfig.autoSelectModel ?? true);
  const [liveSearchEnabled, setLiveSearchEnabled] = useState<boolean>(() =>
    resolvedConfig.liveSearchEnabled !== undefined ? resolvedConfig.liveSearchEnabled : getDefaultLiveSearchEnabled()
  );
  const [serverCaps, setServerCaps] = useState<ServerCapabilities | null>(null);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (isOpen && !wasOpen) {
      const storedCfg = getAIEngineConfig();
      const nextCfg = config || currentConfig || storedCfg || DEFAULT_AI_ENGINE_CONFIG;
      setSelectedModelId(normalizeToGeminiModelId(nextCfg.selectedModelId));
      setAutoSelectModel(nextCfg.autoSelectModel ?? true);
      setLiveSearchEnabled(
        nextCfg.liveSearchEnabled !== undefined ? nextCfg.liveSearchEnabled : getDefaultLiveSearchEnabled()
      );
      getServerCapabilities(true).then(setServerCaps).catch(() => {});
    }
  }, [isOpen, config, currentConfig]);

  if (!isOpen) return null;

  const activeModel = getAIModelById(selectedModelId);

  const handleApplyAndSave = () => {
    const cleanModel = normalizeToGeminiModelId(selectedModelId);
    setDefaultLiveSearchEnabled(liveSearchEnabled);
    onSaveConfig({
      ...DEFAULT_AI_ENGINE_CONFIG,
      engineType: 'cloud',
      selectedModelId: cleanModel,
      autoSelectModel,
      isManualSelection: !autoSelectModel,
      geminiApiKey: '',
      geminiDirectConnection: false,
      liveSearchEnabled,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      dir={isFa ? 'rtl' : 'ltr'}
    >
      <div className="bg-[var(--color-bg)] border border-amber-500/40 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-[var(--color-text-primary)]">
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-l from-slate-900 via-[#152036] to-slate-900 border-b border-amber-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500/25 to-blue-600/20 border border-amber-400/50 flex items-center justify-center shadow-lg">
              <SparklesIcon className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-black text-white flex items-center gap-2 flex-wrap">
                <span>
                  {isFa
                    ? 'مرکز هوشمند موتور Google Gemini 4'
                    : 'Exclusive Google Gemini 4 Engine Hub'}
                </span>
                <span className="text-[10px] sm:text-xs bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full font-bold">
                  Gemini-Only Flagship
                </span>
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
                {isFa
                  ? 'برای جلوگیری از هرگونه اختلال، سامانه منحصراً بر پایه برترین نسخه Google Gemini تنظیم شده است.'
                  : 'Engineered exclusively on flagship Google Gemini 4 tiers for maximum analytical stability.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={isFa ? 'بستن' : 'Close'}
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[var(--color-surface)]/40">
          {/* Permanent Executive Audience Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/12 via-emerald-500/8 to-blue-500/10 border border-amber-500/35 flex items-start gap-3">
            <GraduationCapIcon className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs leading-relaxed">
              <div className="font-black text-amber-300">
                {isFa
                  ? 'فرمان اجرایی ثابت و دائمی سامانه خِرَدیار هوشمند'
                  : 'Permanent Executive Audience Mandate'}
              </div>
              <p className="text-slate-200">
                {isFa
                  ? 'ارائه پاسخ‌های دقیق، عمیق، موشکافانه و کاملاً مستند در تراز دکتری برای مخاطبانی که از اساتید دانشگاه، قضات و وکلای عالی‌رتبه دادگستری هستند، به‌عنوان اصل تغییرناپذیر در تمامی پردازش‌های جمینای ۴ اعمال می‌شود.'
                  : 'Every response is permanently calibrated for university law professors, judges, and high-ranking attorneys-at-law with exhaustive doctoral-level depth and zero citation hallucination.'}
              </p>
            </div>
          </div>

          {/* Server Connection Status (Managed via Server Secrets, never prompting visitors for API keys) */}
          <div
            className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
              serverCaps?.seamlessServerAccess || serverCaps?.geminiConfigured
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            <ShieldCheckIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              {serverCaps?.seamlessServerAccess || serverCaps?.geminiConfigured
                ? isFa
                  ? 'اتصال امن سرور به هسته Google Gemini 4 برقرار است (بر پایه متغیر GEMINI_API_KEY در بخش Settings > Secrets همین اپلیکیشن؛ هر کاربر در نسخه اختصاصی/ریمیکس می‌تواند از سهمیه رایگان یا پولی حساب Google AI Studio خود استفاده کند).'
                  : 'Secure server connection to Google Gemini 4 is active via Settings > Secrets (GEMINI_API_KEY). Personal remixes automatically use their own Google AI Studio quota.'
                : isFa
                ? 'برای فعال‌سازی موتور هوش مصنوعی، کلید GEMINI_API_KEY را در بخش Settings > Secrets محیط Google AI Studio (با سهمیه رایگان یا پولی حساب خودتان) ثبت فرمایید.'
                : 'To enable AI processing, set GEMINI_API_KEY in Google AI Studio Settings > Secrets using your free or paid Gemini quota.'}
            </div>
          </div>

          {/* Smart Auto Mode Toggle */}
          <div className="p-4 rounded-2xl bg-[var(--color-bg)] border border-[var(--color-border)] flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-black">
                {isFa
                  ? 'انتخاب هوشمند خودکار میان سطوح تفکر جمینای ۴ (توصیه‌شده)'
                  : 'Smart Auto-Tiering Across Gemini 4 Thinking Levels (Recommended)'}
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                {isFa
                  ? 'به‌طور خودکار برای پژوهش‌های روزمره از Gemini 4 Hydrogen (High) و برای عامل خودمختار، نقد دیالکتیکی و تعارض قوانین از Gemini 4 Hydrogen X-High استفاده می‌کند.'
                  : 'Automatically assigns Gemini 4 Hydrogen High for standard doctoral analysis and X-High for autonomous multi-stage agents & comparative conflicts.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutoSelectModel(!autoSelectModel)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex-shrink-0 ${
                autoSelectModel
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
              }`}
            >
              {autoSelectModel ? (isFa ? '✓ خودکار فعال' : '✓ Auto Active') : isFa ? 'دستی ثابت' : 'Manual Fixed'}
            </button>
          </div>

          {/* Gemini Live Google Search Grounding */}
          <div className="p-4 rounded-2xl bg-[var(--color-bg)] border border-emerald-500/35 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-black flex items-center gap-2 text-emerald-500">
                <GlobeIcon className="w-4 h-4 shrink-0" />
                <span>
                  {isFa
                    ? 'جستجوی برخط جمینای (Google Search Grounding)'
                    : 'Gemini Live Web Search (Google Search Grounding)'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">
                {isFa
                  ? 'فعال‌سازی جستجوی زنده Google Search درون هسته Google Gemini 4 در تمامی بخش‌ها برای دسترسی به جدیدترین قوانین و آرای وحدت رویه.'
                  : 'Enables native Google Search grounding inside Google Gemini 4 across Chat, Research Agent, Forensics, Peer Review, and Enterprise Workbench.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLiveSearchEnabled(!liveSearchEnabled)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex-shrink-0 ${
                liveSearchEnabled
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
              }`}
            >
              {liveSearchEnabled ? (isFa ? '✓ جستجوی برخط فعال' : '✓ Live Search On') : (isFa ? 'غیرفعال' : 'Off')}
            </button>
          </div>

          {/* 3 Flagship Gemini Models List */}
          <div className="space-y-3">
            <h3 className="text-xs font-black text-[var(--color-text-secondary)] uppercase tracking-wide">
              {isFa ? 'انتخاب نسخه پرچمدار Google Gemini:' : 'Select Official Google Gemini Tier:'}
            </h3>

            <div className="grid grid-cols-1 gap-3">
              {AI_MODELS_CATALOG.map((model) => {
                const isSelected = selectedModelId === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => setSelectedModelId(model.id)}
                    className={`w-full text-right rtl:text-right ltr:text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500 shadow-lg ring-1 ring-amber-500/30'
                        : 'bg-[var(--color-bg)] border-[var(--color-border)] hover:border-amber-500/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black">{model.name}</span>
                          {model.isDefault && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-bold">
                              {isFa ? 'پیش‌فرض پرچمدار' : 'Default Flagship'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-bold text-amber-500">
                          {isFa ? model.badgeFa : model.badgeEn}
                        </p>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border ${
                          isSelected
                            ? 'bg-amber-500 border-amber-500 text-slate-950'
                            : 'border-[var(--color-border)]'
                        }`}
                      >
                        {isSelected && <CheckIcon className="w-4 h-4" />}
                      </div>
                    </div>

                    <p className="text-xs text-[var(--color-text-secondary)] mt-2 leading-relaxed">
                      {isFa ? model.descriptionFa : model.descriptionEn}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(isFa ? model.strengthsFa : model.strengthsEn).slice(0, 3).map((st, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2.5 py-1 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)]"
                        >
                          • {st}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:px-6 bg-[var(--color-surface)] border-t border-[var(--color-border)] flex items-center justify-between gap-3 flex-wrap">
          <div className="text-xs text-[var(--color-text-secondary)]">
            {isFa ? 'مدل انتخاب‌شده:' : 'Active Selection:'}{' '}
            <strong className="text-[var(--color-text-primary)]">{activeModel.version}</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-xs font-bold hover:bg-[var(--color-surface-hover)] cursor-pointer"
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleApplyAndSave}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              {isFa ? 'ذخیره و فعال‌سازی Gemini 4' : 'Save & Activate Gemini 4'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
