import { AIEngineConfig } from '../types';
import { normalizeToGeminiModelId } from './aiModelCatalog';

export const DEFAULT_AI_ENGINE_CONFIG: AIEngineConfig = {
  engineType: 'cloud',
  selectedModelId: 'gemini-4-hydrogen',
  isManualSelection: false,
  autoSelectModel: true,
  temperature: 0.3,
  geminiApiKey: '',
  geminiDirectConnection: false,
  liveSearchEnabled: true,
};

const BASE_STORAGE_KEY = 'kheradyar_ai_engine_config';
const LIVE_SEARCH_PREF_KEY = 'kheradyar_pref_live_search';

export function getDefaultLiveSearchEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = localStorage.getItem(LIVE_SEARCH_PREF_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setDefaultLiveSearchEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const nextStr = enabled ? 'true' : 'false';
    if (localStorage.getItem(LIVE_SEARCH_PREF_KEY) === nextStr) {
      return;
    }
    localStorage.setItem(LIVE_SEARCH_PREF_KEY, nextStr);
    window.dispatchEvent(
      new CustomEvent('kheradyar_live_search_pref_changed', {
        detail: { enabled },
      })
    );
  } catch {
    // Ignore storage errors cleanly
  }
}

export function sanitizeExternalUrl(rawUrl?: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getActiveGuestScope(): string {
  if (typeof window === 'undefined') return 'anon';
  return (localStorage.getItem('kheradyar_active_guest_id') || 'anon').trim() || 'anon';
}

function getScopedStorageKey(): string {
  return `${BASE_STORAGE_KEY}_${getActiveGuestScope()}`;
}

export function sanitizeGeminiApiKey(raw?: string): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u200B-\u200F\uFEFF\u202A-\u202E\s"']+/g, '').trim();
}

export function isVertexExpressApiKey(raw?: string): boolean {
  return sanitizeGeminiApiKey(raw).startsWith('AQ.');
}

export function isLikelyValidGeminiApiKey(raw?: string): boolean {
  const cleaned = sanitizeGeminiApiKey(raw);
  return /^(AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z._-]{20,})$/.test(cleaned);
}

export function hasPersonalCloudApiKey(config?: AIEngineConfig): boolean {
  const cfg = config || getAIEngineConfig();
  return isLikelyValidGeminiApiKey(cfg.geminiApiKey);
}

export function getAIEngineConfig(): AIEngineConfig {
  if (typeof window === 'undefined') return DEFAULT_AI_ENGINE_CONFIG;
  try {
    const scopedKey = getScopedStorageKey();
    const raw = localStorage.getItem(scopedKey);
    if (!raw) {
      return {
        ...DEFAULT_AI_ENGINE_CONFIG,
        geminiDirectConnection: false,
        liveSearchEnabled: getDefaultLiveSearchEnabled(),
      };
    }
    const parsed = JSON.parse(raw);
    const cleanedKey = sanitizeGeminiApiKey(parsed.geminiApiKey);
    const effectiveGeminiKey = cleanedKey && isLikelyValidGeminiApiKey(cleanedKey) ? cleanedKey : '';
    const selectedModelId = normalizeToGeminiModelId(parsed.selectedModelId);
    return {
      ...DEFAULT_AI_ENGINE_CONFIG,
      engineType: 'cloud',
      selectedModelId,
      isManualSelection: Boolean(parsed.isManualSelection),
      autoSelectModel: parsed.autoSelectModel !== false,
      temperature: typeof parsed.temperature === 'number' ? parsed.temperature : 0.3,
      geminiApiKey: effectiveGeminiKey,
      geminiDirectConnection: false,
      liveSearchEnabled:
        parsed.liveSearchEnabled !== undefined
          ? Boolean(parsed.liveSearchEnabled)
          : getDefaultLiveSearchEnabled(),
    };
  } catch {
    return DEFAULT_AI_ENGINE_CONFIG;
  }
}

export function saveAIEngineConfig(config: Partial<AIEngineConfig>): AIEngineConfig {
  if (typeof window === 'undefined') return DEFAULT_AI_ENGINE_CONFIG;
  try {
    const scopedKey = getScopedStorageKey();
    const current = getAIEngineConfig();
    const mergedModel = normalizeToGeminiModelId(
      config.selectedModelId !== undefined ? config.selectedModelId : current.selectedModelId
    );
    const nextGeminiKey =
      config.geminiApiKey !== undefined
        ? sanitizeGeminiApiKey(config.geminiApiKey)
        : sanitizeGeminiApiKey(current.geminiApiKey);
    const nextLiveSearch =
      config.liveSearchEnabled !== undefined
        ? Boolean(config.liveSearchEnabled)
        : current.liveSearchEnabled ?? getDefaultLiveSearchEnabled();
    const updated: AIEngineConfig = {
      ...DEFAULT_AI_ENGINE_CONFIG,
      ...current,
      ...config,
      geminiApiKey: nextGeminiKey,
      engineType: 'cloud',
      selectedModelId: mergedModel,
      geminiDirectConnection: false,
      liveSearchEnabled: nextLiveSearch,
    };
    localStorage.setItem(scopedKey, JSON.stringify(updated));
    setDefaultLiveSearchEnabled(nextLiveSearch);
    window.dispatchEvent(new CustomEvent('kheradyar_ai_engine_changed', { detail: updated }));
    return updated;
  } catch (e) {
    console.error('Failed to save AI engine config', e);
    return DEFAULT_AI_ENGINE_CONFIG;
  }
}

export function shouldUseLocalAI(_config?: AIEngineConfig): boolean {
  return false;
}

export function isLocalEngineActive(_config?: AIEngineConfig): boolean {
  return false;
}
