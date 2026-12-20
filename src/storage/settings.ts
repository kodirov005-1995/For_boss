import type { AppSettings, Language, VoiceProvider } from '../types/order';

const SETTINGS_KEY = 'temirdaftar_settings_v1';

function getEnvKeys(): { openai: string; gemini: string } {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  return {
    openai: (env.VITE_OPENAI_API_KEY ?? '').trim(),
    gemini: (env.VITE_GEMINI_API_KEY ?? '').trim(),
  };
}

function getDefaultProvider(openaiKey: string, geminiKey: string): VoiceProvider {
  if (openaiKey) return 'openai';
  if (geminiKey) return 'gemini';
  return 'offline';
}

function resolveSavedLanguage(raw: unknown): Language {
  if (raw === 'uz_cyrl' || raw === 'uz_latn' || raw === 'ru') return raw;
  // Migrate legacy 'uz' preference directly to Uzbek Cyrillic as requested.
  if (raw === 'uz') return 'uz_cyrl';
  return 'uz_cyrl';
}

export function loadSettings(): AppSettings {
  const envKeys = getEnvKeys();
  const defaults: AppSettings = {
    language: 'uz_cyrl',
    provider: getDefaultProvider(envKeys.openai, envKeys.gemini),
    openaiApiKey: envKeys.openai,
    geminiApiKey: envKeys.gemini,
  };

  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    const openaiApiKey = (
      (typeof saved.openaiApiKey === 'string' ? saved.openaiApiKey : '') ||
      envKeys.openai ||
      ''
    ).trim();
    const geminiApiKey = (
      (typeof saved.geminiApiKey === 'string' ? saved.geminiApiKey : '') ||
      envKeys.gemini ||
      ''
    ).trim();
    const provider: VoiceProvider =
      saved.provider === 'openai' || saved.provider === 'gemini' || saved.provider === 'offline'
        ? saved.provider
        : getDefaultProvider(openaiApiKey, geminiApiKey);

    return {
      language: resolveSavedLanguage(saved.language),
      provider,
      openaiApiKey,
      geminiApiKey,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in restricted WebViews.
  }
}
