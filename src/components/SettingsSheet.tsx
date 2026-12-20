import { useRef, useState } from 'react';
import {
  CheckCircle,
  DownloadSimple,
  Eye,
  EyeSlash,
  Sparkle,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import type { AppSettings, Language, VoiceProvider } from '../types/order';
import { TRANSLATIONS } from '../i18n/translations';
import { testProviderConnection } from '../services/voicePipeline';

interface SettingsSheetProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onExportJson: () => Promise<void>;
  onImportJson: (text: string) => Promise<void>;
  onLoadSamples: () => Promise<void>;
  onClearAll: () => Promise<void>;
  onClose: () => void;
}

export function SettingsSheet({
  settings,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onLoadSamples,
  onClearAll,
  onClose,
}: SettingsSheetProps) {
  const t = TRANSLATIONS[settings.language];
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const providers: Array<{ id: VoiceProvider; title: string; desc: string }> = [
    { id: 'openai', title: t.engineOpenAi, desc: t.engineOpenAiDesc },
    { id: 'gemini', title: t.engineGemini, desc: t.engineGeminiDesc },
    { id: 'offline', title: t.engineOffline, desc: t.engineOfflineDesc },
  ];

  const activeKeyValue =
    settings.provider === 'openai' ? settings.openaiApiKey : settings.geminiApiKey;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      if (settings.provider !== 'offline' && !activeKeyValue.trim()) {
        setTestResult({ ok: false, msg: t.connectionMissingKey });
        return;
      }
      const res = await testProviderConnection(settings);
      setTestResult({ ok: res.ok, msg: res.ok ? t.connectionOk : res.message });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await onImportJson(text);
    e.target.value = '';
  };

  const handleLang = (language: Language) => {
    onUpdateSettings({ ...settings, language });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[24px] bg-[#F5F3EE] shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2DDD4] bg-white px-5 py-3.5">
          <h2 className="text-[17px] font-bold text-[#141413]">{t.settingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2DDD4] bg-[#F5F3EE] text-[#141413] active:scale-95"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 pb-[calc(1.5rem+var(--safe-bottom))]">
          {/* Language */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
              {t.settingsLangTitle}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'uz_cyrl', label: 'Ўзбекча' },
                  { id: 'uz_latn', label: "O'zbekcha" },
                  { id: 'ru', label: 'Русский' },
                ] as const
              ).map((item) => {
                const active = settings.language === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLang(item.id)}
                    className={`rounded-xl border py-2.5 text-[13px] font-bold active:scale-[0.98] ${
                      active
                        ? 'border-[#141413] bg-[#141413] text-[#F5F3EE]'
                        : 'border-[#E2DDD4] bg-white text-[#3F3D39]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voice Engine Selection */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
              {t.settingsEngineTitle}
            </p>
            <div className="space-y-2">
              {providers.map((p) => {
                const active = settings.provider === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setTestResult(null);
                      onUpdateSettings({ ...settings, provider: p.id });
                    }}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors active:scale-[0.99] ${
                      active
                        ? 'border-[#D9531E] bg-white ring-1 ring-[#D9531E]/25'
                        : 'border-[#E2DDD4] bg-white'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        active ? 'border-[#D9531E] bg-[#D9531E]' : 'border-[#BDB7AC]'
                      }`}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold text-[#141413]">{p.title}</p>
                      <p className="mt-0.5 text-[12px] text-[#5C5A55]">{p.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {settings.provider !== 'offline' && (
              <div className="mt-3 space-y-2 rounded-xl border border-[#E2DDD4] bg-white p-3.5">
                <label className="block text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                  {settings.provider === 'openai' ? 'OpenAI' : 'Gemini'} {t.apiKeyLabel}
                </label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={activeKeyValue}
                    onChange={(e) => {
                      setTestResult(null);
                      const val = e.target.value;
                      onUpdateSettings(
                        settings.provider === 'openai'
                          ? { ...settings, openaiApiKey: val }
                          : { ...settings, geminiApiKey: val }
                      );
                    }}
                    placeholder={t.apiKeyPlaceholder}
                    className="font-mono-num w-full rounded-xl border border-[#E2DDD4] bg-[#F5F3EE] py-2.5 pl-3 pr-10 text-[13px] text-[#141413] focus:border-[#D9531E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C5A55]"
                    aria-label="Toggle API key visibility"
                  >
                    {showKey ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={testing}
                  onClick={() => void handleTest()}
                  className="w-full rounded-lg bg-[#141413] py-2 text-[13px] font-bold text-[#F5F3EE] disabled:opacity-50 active:scale-[0.98]"
                >
                  {testing ? t.testingConnection : t.testConnection}
                </button>

                {testResult && (
                  <div
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold ${
                      testResult.ok
                        ? 'bg-[#F0FDFA] text-[#0F766E]'
                        : 'bg-[#FEF2F2] text-[#991B1B]'
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle size={15} weight="bold" />
                    ) : (
                      <WarningCircle size={15} weight="bold" />
                    )}
                    <span>{testResult.msg}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Data & Backup */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
              {t.settingsDataTitle}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void onExportJson()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DDD4] bg-white py-2.5 text-[13px] font-semibold text-[#141413] active:scale-[0.98]"
              >
                <DownloadSimple size={15} weight="bold" />
                <span>{t.exportBackup}</span>
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DDD4] bg-white py-2.5 text-[13px] font-semibold text-[#141413] active:scale-[0.98]"
              >
                <UploadSimple size={15} weight="bold" />
                <span>{t.importBackup}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => void onLoadSamples()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DDD4] bg-white py-2.5 text-[13px] font-semibold text-[#141413] active:scale-[0.98]"
              >
                <Sparkle size={15} weight="fill" className="text-[#D9531E]" />
                <span>{t.loadSamples}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  void onClearAll();
                  setConfirmClear(false);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[13px] font-semibold active:scale-[0.98] ${
                  confirmClear
                    ? 'border-[#C81E1E] bg-[#C81E1E] text-white'
                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                <Trash size={15} weight="bold" />
                <span>{confirmClear ? t.confirmClearAll : t.clearAllData}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
