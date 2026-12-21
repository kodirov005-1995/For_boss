import { useEffect, useRef, useState } from 'react';
import {
  CaretDown,
  CaretUp,
  Check,
  Microphone,
  Minus,
  Plus,
  Sparkle,
  Stop,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import type {
  AppSettings,
  Language,
  Order,
  OrderCategory,
  ParsedOrderDraft,
  TranscriptionStatus,
} from '../types/order';
import { TRANSLATIONS } from '../i18n/translations';
import { formatDuration } from '../utils/format';
import { ALL_CATEGORIES, CategoryIcon } from './CategoryIcon';
import { AudioPlayerPill } from './AudioPlayerPill';
import {
  isRecordingSupported,
  VoiceRecorderSession,
  type VoiceSessionLike,
} from '../services/audioRecorder';
import {
  isNativeAndroidSpeechAvailable,
  NativeAndroidSpeechSession,
} from '../services/nativeSpeech';
import { parseTextSmart, transcribeAndParseAudio } from '../services/voicePipeline';
import { parseUzbekOrderText } from '../services/uzbekParser';
import { hasCyrillic, latinToUzbekCyrillic } from '../services/uzbekTranslit';
import { createOrderId, saveAudioBlob } from '../storage/db';

interface VoiceOrderSheetProps {
  mode: 'voice' | 'manual' | 'edit';
  initialOrder?: Order | null;
  settings: AppSettings;
  lang: Language;
  onClose: () => void;
  onSave: (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onToast: (message: string) => void;
}

type Phase = 'recording' | 'analyzing' | 'form';

interface FormState {
  category: OrderCategory;
  title: string;
  dimensions: string;
  quantity: number;
  obratka: string;
  podacha: string;
  tent: string;
  description: string;
  clientName: string;
  clientPhone: string;
  address: string;
  totalPriceInput: string;
  prepaymentInput: string;
  dueDate: string;
  notes: string;
  rawTranscript: string;
}

function makeInitialForm(order?: Order | null): FormState {
  if (!order) {
    return {
      category: 'pechka',
      title: '',
      dimensions: '',
      quantity: 1,
      obratka: '',
      podacha: '',
      tent: '',
      description: '',
      clientName: '',
      clientPhone: '',
      address: '',
      totalPriceInput: '',
      prepaymentInput: '',
      dueDate: '',
      notes: '',
      rawTranscript: '',
    };
  }

  return {
    category: order.category,
    title: order.title,
    dimensions: order.dimensions,
    quantity: order.quantity,
    obratka: order.obratka ?? '',
    podacha: order.podacha ?? '',
    tent: order.tent ?? '',
    description: order.description,
    clientName: order.clientName,
    clientPhone: order.clientPhone,
    address: order.address,
    totalPriceInput: order.totalPrice !== null ? String(order.totalPrice) : '',
    prepaymentInput: order.prepayment > 0 ? String(order.prepayment) : '',
    dueDate: order.dueDate ?? '',
    notes: order.notes,
    rawTranscript: order.rawTranscript,
  };
}

function applyDraftToForm(prev: FormState, draft: ParsedOrderDraft, lang: Language): FormState {
  const category = draft.category ?? prev.category;
  const fallbackTitle = draft.title || prev.title || TRANSLATIONS[lang].categories[category];
  return {
    ...prev,
    category,
    title: fallbackTitle,
    dimensions: draft.dimensions ?? prev.dimensions,
    quantity: draft.quantity ?? prev.quantity,
    obratka: draft.obratka || prev.obratka,
    podacha: draft.podacha || prev.podacha,
    tent: draft.tent || prev.tent,
    description: draft.description ?? prev.description,
    clientName: draft.clientName ?? prev.clientName,
    clientPhone: draft.clientPhone ?? prev.clientPhone,
    address: draft.address ?? prev.address,
    totalPriceInput:
      draft.totalPrice !== undefined && draft.totalPrice !== null
        ? String(draft.totalPrice)
        : prev.totalPriceInput,
    prepaymentInput:
      draft.prepayment !== undefined && draft.prepayment > 0
        ? String(draft.prepayment)
        : prev.prepaymentInput,
    dueDate: draft.dueDate ? draft.dueDate : prev.dueDate,
    notes: draft.notes ?? prev.notes,
    rawTranscript: draft.rawTranscript || prev.rawTranscript,
  };
}

function parseDigits(val: string): number | null {
  const digits = val.replace(/\D/g, '');
  if (!digits) return null;
  const num = Number(digits);
  return Number.isFinite(num) ? num : null;
}

interface SideFieldRowProps {
  label: string;
  value: string;
  quickSides: string[];
  placeholder: string;
  onChange: (val: string) => void;
}

function SideFieldRow({ label, value, quickSides, placeholder, onChange }: SideFieldRowProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
          {label}
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-28 rounded-lg border border-[#E2DDD4] bg-[#F5F3EE] px-2.5 py-1 text-right text-[12.5px] font-semibold text-[#141413] placeholder:font-normal placeholder:text-[#9A968E] focus:border-[#D9531E] focus:bg-white focus:outline-none"
        />
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {quickSides.map((side) => {
          const active = value.toLowerCase() === side.toLowerCase();
          return (
            <button
              key={side}
              type="button"
              onClick={() => onChange(active ? '' : side)}
              className={`rounded-lg border py-1.5 text-[12.5px] font-bold transition-colors active:scale-95 ${
                active
                  ? 'border-[#D9531E] bg-[#D9531E] text-white'
                  : 'border-[#E2DDD4] bg-[#F5F3EE] text-[#3F3D39]'
              }`}
            >
              {side}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VoiceOrderSheet({
  mode,
  initialOrder,
  settings,
  lang,
  onClose,
  onSave,
  onToast,
}: VoiceOrderSheetProps) {
  const t = TRANSLATIONS[lang];
  const [phase, setPhase] = useState<Phase>(mode === 'voice' ? 'recording' : 'form');
  const [form, setForm] = useState<FormState>(() => makeInitialForm(initialOrder));
  const [audioId, setAudioId] = useState<string | null>(initialOrder?.audioId ?? null);
  const [audioDurationSec, setAudioDurationSec] = useState<number | null>(
    initialOrder?.audioDurationSec ?? null
  );
  const [transcriptionStatus, setTranscriptionStatus] = useState<TranscriptionStatus>(
    initialOrder?.transcriptionStatus ?? 'none'
  );
  const [transcriptionError, setTranscriptionError] = useState<string | null>(
    initialOrder?.transcriptionError ?? null
  );
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>(Array(24).fill(0.16));
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [parsingText, setParsingText] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [showMoreFields, setShowMoreFields] = useState(() =>
    Boolean(initialOrder?.totalPrice || initialOrder?.dueDate || initialOrder?.address)
  );
  const sessionRef = useRef<VoiceSessionLike | null>(null);
  const usedNativeSpeechRef = useRef(false);
  const nativeSpeechErrorRef = useRef<string | null>(null);

  const quickSides = [t.sideRight, t.sideLeft, t.sideTop, t.sideBack];

  const startRecording = async () => {
    setMicError(null);
    setSaveError(null);
    setElapsedSec(0);
    setLiveTranscript('');
    setLevels(Array(24).fill(0.16));
    nativeSpeechErrorRef.current = null;

    const speechLang = lang === 'ru' ? 'ru-RU' : 'uz-UZ';
    const callbacks = {
      onLevels: (bars: number[]) => setLevels(bars),
      onElapsed: (secs: number) => setElapsedSec(secs),
      onLiveTranscript: (text: string) => setLiveTranscript(text),
    };

    // On Android APK without cloud API key, use native Android SpeechRecognizer
    // because Android System WebView does not expose webkitSpeechRecognition.
    const shouldTryNativeSpeech =
      settings.provider === 'offline' && (await isNativeAndroidSpeechAvailable());

    if (shouldTryNativeSpeech) {
      const nativeSession = new NativeAndroidSpeechSession(callbacks, {
        language: speechLang,
        onError: (msg) => {
          nativeSpeechErrorRef.current = msg;
        },
      });
      sessionRef.current = nativeSession;
      usedNativeSpeechRef.current = true;
      try {
        await nativeSession.start();
        return;
      } catch (err) {
        sessionRef.current = null;
        usedNativeSpeechRef.current = false;
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('PERMISSION_DENIED')) {
          setMicError(t.micPermissionError);
          return;
        }
        // Fall through to standard MediaRecorder if native speech could not start
      }
    }

    if (!isRecordingSupported()) {
      setMicError(t.micUnsupported);
      return;
    }

    const session = new VoiceRecorderSession(callbacks, speechLang);
    sessionRef.current = session;
    usedNativeSpeechRef.current = false;

    try {
      await session.start();
    } catch (err) {
      sessionRef.current = null;
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'UNSUPPORTED') {
        setMicError(t.micUnsupported);
      } else {
        setMicError(t.micPermissionError);
      }
    }
  };

  useEffect(() => {
    if (mode === 'voice') {
      void startRecording();
    }
    return () => {
      if (sessionRef.current) {
        sessionRef.current.cancel();
        sessionRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handleStopAndAnalyze = async () => {
    const session = sessionRef.current;
    if (!session) return;
    sessionRef.current = null;
    const wasNativeSpeech = usedNativeSpeechRef.current;

    setPhase('analyzing');
    try {
      const result = await session.stop();
      const outputScript = settings.language === 'uz_latn' ? 'latin' : 'cyrillic';

      if (wasNativeSpeech) {
        const transcript = (result.liveTranscript || liveTranscript).trim();
        const draft = parseUzbekOrderText(transcript, new Date(), outputScript);
        if (transcript) {
          setBannerText(null);
          setTranscriptionStatus('done');
          setTranscriptionError(null);
          onToast(t.toastParsed);
        } else {
          setBannerText(nativeSpeechErrorRef.current || t.offlineAudioBanner);
          setTranscriptionStatus('none');
          setTranscriptionError(nativeSpeechErrorRef.current);
        }
        setForm((prev) => applyDraftToForm(prev, draft, lang));
        setPhase('form');
        return;
      }

      if (result.blob && result.blob.size > 0) {
        const nextAudioId = `aud-${createOrderId()}`;
        try {
          await saveAudioBlob({
            id: nextAudioId,
            blob: result.blob,
            mimeType: result.mimeType,
            durationSec: result.durationSec,
            createdAt: new Date().toISOString(),
          });
          setAudioId(nextAudioId);
          setAudioDurationSec(result.durationSec);
        } catch {
          // Non-fatal if IndexedDB quota is full
        }
      }

      const pipeline = await transcribeAndParseAudio(
        result.blob,
        settings,
        result.liveTranscript || liveTranscript,
        new Date()
      );

      if (pipeline.warning) {
        setBannerText(t.failedAudioBanner);
        setTranscriptionStatus('failed');
        setTranscriptionError(pipeline.warning);
      } else if (pipeline.usedEngine === 'offline') {
        setBannerText(pipeline.draft.rawTranscript ? null : t.offlineAudioBanner);
        setTranscriptionStatus(pipeline.draft.rawTranscript ? 'done' : 'pending');
        setTranscriptionError(null);
      } else {
        setBannerText(null);
        setTranscriptionStatus(pipeline.draft.rawTranscript ? 'done' : 'pending');
        setTranscriptionError(null);
      }

      setForm((prev) => applyDraftToForm(prev, pipeline.draft, lang));
      setPhase('form');
    } catch (err) {
      const fallbackText = liveTranscript.trim();
      const outputScript = settings.language === 'uz_latn' ? 'latin' : 'cyrillic';
      const draft = parseUzbekOrderText(fallbackText, new Date(), outputScript);
      setForm((prev) => applyDraftToForm(prev, draft, lang));
      setBannerText(err instanceof Error ? err.message : t.failedAudioBanner);
      setPhase('form');
    }
  };

  const handleUseDemoSample = (sampleText: string) => {
    if (sessionRef.current) {
      sessionRef.current.cancel();
      sessionRef.current = null;
    }
    setPhase('analyzing');
    window.setTimeout(() => {
      const outputScript = settings.language === 'uz_latn' ? 'latin' : 'cyrillic';
      const draft = parseUzbekOrderText(sampleText, new Date(), outputScript);
      setForm((prev) => applyDraftToForm(prev, draft, lang));
      setTranscriptionStatus('done');
      setTranscriptionError(null);
      setBannerText(null);
      setPhase('form');
      onToast(t.toastParsed);
    }, 280);
  };

  const handleParseManualText = async () => {
    const text = form.rawTranscript.trim();
    if (!text) return;
    setParsingText(true);
    try {
      const draft = await parseTextSmart(text, settings, new Date());
      setForm((prev) => applyDraftToForm(prev, draft, lang));
      setTranscriptionStatus('done');
      onToast(t.toastParsed);
    } finally {
      setParsingText(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedTitle = form.title.trim() || t.categories[form.category];
    if (!resolvedTitle) {
      setTitleError(t.validationTitleRequired);
      onToast(t.validationTitleRequired);
      return;
    }
    setTitleError(null);
    setSaveError(null);
    setSaving(true);
    try {
      const totalPrice = parseDigits(form.totalPriceInput);
      const prepayment = parseDigits(form.prepaymentInput) ?? 0;

      await onSave({
        id: initialOrder?.id,
        category: form.category,
        title: resolvedTitle,
        description: form.description.trim(),
        dimensions: form.dimensions.trim(),
        quantity: Math.max(1, form.quantity),
        obratka: form.obratka.trim() || undefined,
        podacha: form.podacha.trim() || undefined,
        tent: form.tent.trim() || undefined,
        clientName: form.clientName.trim(),
        clientPhone: form.clientPhone.trim(),
        address: form.address.trim(),
        totalPrice,
        prepayment,
        dueDate: form.dueDate || null,
        status: initialOrder?.status ?? 'new',
        notes: form.notes.trim(),
        rawTranscript: form.rawTranscript.trim(),
        audioId,
        audioDurationSec,
        transcriptionStatus,
        transcriptionError,
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      setSaveError(msg);
      onToast(msg);
    } finally {
      setSaving(false);
    }
  };

  const showPechkaParams =
    form.category === 'pechka' || Boolean(form.obratka || form.podacha || form.tent);

  const sheetTitle =
    mode === 'edit'
      ? t.sheetEditTitle
      : mode === 'voice'
        ? t.sheetVoiceTitle
        : t.sheetManualTitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={() => {
        if (phase === 'form' && !saving) {
          onClose();
        }
      }}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[24px] bg-[#F5F3EE] shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Header */}
        <div className="flex items-center justify-between border-b border-[#E2DDD4] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            {phase === 'recording' && (
              <span className="h-2.5 w-2.5 rounded-full bg-[#D9531E] animate-pulse" />
            )}
            <h2 className="text-[17px] font-bold tracking-tight text-[#141413]">{sheetTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2DDD4] bg-[#F5F3EE] text-[#141413] active:scale-95"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Phase 1: Recording */}
        {phase === 'recording' && (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto px-5 py-6">
            <div className="flex flex-col items-center text-center">
              {micError ? (
                <div className="mb-5 w-full rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-left text-[13px] text-[#991B1B]">
                  <div className="flex items-start gap-2">
                    <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" />
                    <p>{micError}</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative mb-5 flex h-24 w-24 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-[#D9531E] animate-ember-pulse" />
                    <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#D9531E] text-white shadow-lg">
                      <Microphone size={36} weight="fill" />
                    </div>
                  </div>

                  <p className="font-mono-num text-[32px] font-bold tracking-tight text-[#141413]">
                    {formatDuration(elapsedSec)}
                  </p>
                  <p className="mt-1 text-[13px] font-medium text-[#D9531E]">{t.listeningLive}</p>
                  <p className="mt-1 max-w-[300px] text-[13px] text-[#5C5A55]">{t.recordingHint}</p>

                  <div
                    className="mt-6 flex h-14 w-full items-center justify-center gap-1 rounded-xl border border-[#E2DDD4] bg-white px-4"
                    aria-hidden="true"
                  >
                    {levels.map((lvl, idx) => (
                      <div
                        key={idx}
                        className="w-1.5 rounded-full bg-[#D9531E] transition-all duration-75"
                        style={{ height: `${Math.round(Math.max(12, lvl * 100))}%` }}
                      />
                    ))}
                  </div>

                  {liveTranscript && (
                    <div className="mt-4 w-full rounded-xl border border-[#E2DDD4] bg-white p-3 text-left text-[13px] text-[#141413]">
                      {lang !== 'uz_latn' && !hasCyrillic(liveTranscript)
                        ? latinToUzbekCyrillic(liveTranscript)
                        : liveTranscript}
                    </div>
                  )}
                </>
              )}

              <div className="mt-6 flex w-full gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-xl border border-[#E2DDD4] bg-white py-3.5 text-[15px] font-semibold text-[#141413] active:scale-[0.98]"
                >
                  {t.cancel}
                </button>
                {!micError && (
                  <button
                    type="button"
                    onClick={() => void handleStopAndAnalyze()}
                    className="flex flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#141413] py-3.5 text-[15px] font-bold text-[#F5F3EE] active:scale-[0.98]"
                  >
                    <Stop size={18} weight="fill" />
                    <span>{t.stopRecording}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-7 border-t border-[#E2DDD4] pt-4">
              <div className="mb-2.5">
                <p className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                  {t.demoHeading}
                </p>
                <p className="text-[12px] text-[#78746C]">{t.demoSubheading}</p>
              </div>
              <div className="flex flex-col gap-2">
                {t.uzSamples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleUseDemoSample(sample.text)}
                    className="flex flex-col items-start rounded-xl border border-[#E2DDD4] bg-white p-3 text-left transition-colors active:bg-[#FAF8F4]"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[#141413]">{sample.label}</span>
                      <Sparkle size={14} weight="fill" className="shrink-0 text-[#D9531E]" />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[12px] text-[#5C5A55]">{sample.text}</p>
                  </button>
                ))}
              </div>

              {micError && (
                <button
                  type="button"
                  onClick={() => setPhase('form')}
                  className="mt-3 w-full rounded-xl bg-[#141413] py-3 text-[14px] font-semibold text-white active:scale-[0.98]"
                >
                  {t.sheetManualTitle}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Phase 2: Skeleton Loading */}
        {phase === 'analyzing' && (
          <div className="flex-1 overflow-y-auto px-5 py-6">
            <div className="mb-5">
              <p className="text-[17px] font-bold text-[#141413]">{t.analyzingTitle}</p>
              <p className="mt-0.5 text-[13px] text-[#5C5A55]">{t.analyzingSubtitle}</p>
            </div>
            <div className="space-y-4">
              <div className="h-16 w-full rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-12 rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
                <div className="h-12 rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
              </div>
              <div className="h-28 w-full rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-12 rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
                <div className="h-12 rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
              </div>
            </div>
          </div>
        )}

        {/* Phase 3: Focused Capture Form */}
        {phase === 'form' && (
          <form noValidate onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 pb-8">
              {audioId && (
                <AudioPlayerPill
                  audioId={audioId}
                  durationSec={audioDurationSec}
                  lang={lang}
                />
              )}

              {bannerText && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] p-3 text-[12.5px] leading-snug text-[#92400E]">
                  <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" />
                  <span>{bannerText}</span>
                </div>
              )}

              {/* Uzbek transcript box with 1-tap parse */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.transcriptLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPhase('recording');
                        void startRecording();
                      }}
                      aria-label={t.dockVoice}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2DDD4] bg-white px-2 py-1 text-[11px] font-bold text-[#141413] active:scale-95"
                    >
                      <Microphone size={12} weight="fill" className="text-[#D9531E]" />
                      <span>{t.dockVoice}</span>
                    </button>
                    <button
                      type="button"
                      disabled={parsingText || !form.rawTranscript.trim()}
                      onClick={() => void handleParseManualText()}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D9531E]/40 bg-[#D9531E]/10 px-2.5 py-1 text-[11px] font-bold text-[#BF4415] disabled:opacity-40 active:scale-95"
                    >
                      <Sparkle size={12} weight="fill" />
                      <span>{parsingText ? '...' : t.parseFromText}</span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={form.rawTranscript}
                  onChange={(e) => setForm((f) => ({ ...f, rawTranscript: e.target.value }))}
                  placeholder={t.transcriptPlaceholder}
                  className="w-full resize-none rounded-xl border border-[#E2DDD4] bg-white px-3 py-2.5 text-[14px] text-[#141413] placeholder:text-[#9A968E] focus:border-[#D9531E] focus:outline-none"
                />
              </div>

              {/* Category selector */}
              <div className="flex flex-col gap-2">
                <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                  {t.formCategory}
                </label>
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                  {ALL_CATEGORIES.map((cat) => {
                    const active = form.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            category: cat,
                            title: f.title || t.categories[cat],
                          }))
                        }
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-semibold transition-colors active:scale-95 ${
                          active
                            ? 'border-[#141413] bg-[#141413] text-[#F5F3EE]'
                            : 'border-[#E2DDD4] bg-white text-[#3F3D39]'
                        }`}
                      >
                        <CategoryIcon category={cat} size={14} />
                        <span>{t.categories[cat]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                  {t.formTitle}
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    setTitleError(null);
                    setForm((f) => ({ ...f, title: e.target.value }));
                  }}
                  placeholder={t.formTitlePlaceholder}
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-[15px] font-semibold text-[#141413] placeholder:font-normal placeholder:text-[#9A968E] focus:border-[#D9531E] focus:outline-none ${
                    titleError ? 'border-[#C81E1E]' : 'border-[#E2DDD4]'
                  }`}
                />
                {titleError && <p className="text-[12px] font-medium text-[#C81E1E]">{titleError}</p>}
              </div>

              {/* Dimensions + Quantity */}
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.formDimensions}
                  </label>
                  <input
                    type="text"
                    value={form.dimensions}
                    onChange={(e) => setForm((f) => ({ ...f, dimensions: e.target.value }))}
                    placeholder={t.formDimensionsPlaceholder}
                    className="font-mono-num w-full rounded-xl border border-[#E2DDD4] bg-white px-3.5 py-2.5 text-[15px] font-bold text-[#141413] placeholder:font-normal placeholder:text-[#9A968E] focus:border-[#D9531E] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.formQuantity}
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-[#E2DDD4] bg-white">
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, quantity: Math.max(1, f.quantity - 1) }))}
                      className="flex h-[44px] w-10 items-center justify-center text-[#141413] active:bg-[#F5F3EE]"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={15} weight="bold" />
                    </button>
                    <span className="font-mono-num w-8 text-center text-[15px] font-bold text-[#141413]">
                      {form.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, quantity: f.quantity + 1 }))}
                      className="flex h-[44px] w-10 items-center justify-center text-[#141413] active:bg-[#F5F3EE]"
                      aria-label="Increase quantity"
                    >
                      <Plus size={15} weight="bold" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Dedicated structured fields: Обратка / Подача / ТЭН */}
              {showPechkaParams && (
                <div className="space-y-3 rounded-xl border border-[#E2DDD4] bg-white p-3.5">
                  <SideFieldRow
                    label={t.fieldObratka}
                    value={form.obratka}
                    quickSides={quickSides}
                    placeholder={t.sideOtherPlaceholder}
                    onChange={(val) => setForm((f) => ({ ...f, obratka: val }))}
                  />
                  <div className="border-t border-[#EFECE6]" />
                  <SideFieldRow
                    label={t.fieldPodacha}
                    value={form.podacha}
                    quickSides={quickSides}
                    placeholder={t.sideOtherPlaceholder}
                    onChange={(val) => setForm((f) => ({ ...f, podacha: val }))}
                  />
                  <div className="border-t border-[#EFECE6]" />
                  <SideFieldRow
                    label={t.fieldTent}
                    value={form.tent}
                    quickSides={quickSides}
                    placeholder={t.sideOtherPlaceholder}
                    onChange={(val) => setForm((f) => ({ ...f, tent: val }))}
                  />
                </div>
              )}

              {/* Client & Phone */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.formClientName}
                  </label>
                  <input
                    type="text"
                    value={form.clientName}
                    onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
                    placeholder={t.formClientPlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD4] bg-white px-3.5 py-2.5 text-[14px] text-[#141413] placeholder:text-[#9A968E] focus:border-[#D9531E] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.formPhone}
                  </label>
                  <input
                    type="tel"
                    value={form.clientPhone}
                    onChange={(e) => setForm((f) => ({ ...f, clientPhone: e.target.value }))}
                    placeholder={t.formPhonePlaceholder}
                    className="font-mono-num w-full rounded-xl border border-[#E2DDD4] bg-white px-3.5 py-2.5 text-[14px] text-[#141413] placeholder:text-[#9A968E] focus:border-[#D9531E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Prepayment (Заклад) - primary financial field */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold uppercase tracking-wider text-[#0F766E]">
                  {t.formPrepayment}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.prepaymentInput}
                  onChange={(e) => setForm((f) => ({ ...f, prepaymentInput: e.target.value }))}
                  placeholder="500000"
                  className="font-mono-num w-full rounded-xl border border-[#0F766E]/40 bg-white px-3.5 py-2.5 text-[15px] font-bold text-[#0F766E] placeholder:font-normal placeholder:text-[#9A968E] focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              {/* Notes (only extra remarks, not obratka/podacha/tent!) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                  {t.formNotes}
                </label>
                <textarea
                  rows={2}
                  value={form.notes || form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, notes: e.target.value, description: '' }))
                  }
                  placeholder={t.formNotesPlaceholder}
                  className="w-full resize-none rounded-xl border border-[#E2DDD4] bg-white px-3.5 py-2.5 text-[14px] text-[#141413] placeholder:text-[#9A968E] focus:border-[#D9531E] focus:outline-none"
                />
              </div>

              {/* Optional collapsed fields */}
              <button
                type="button"
                onClick={() => setShowMoreFields((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl border border-[#E2DDD4] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#5C5A55] active:bg-[#FAF8F4]"
              >
                <span>{showMoreFields ? t.lessFieldsToggle : t.moreFieldsToggle}</span>
                {showMoreFields ? <CaretUp size={15} weight="bold" /> : <CaretDown size={15} weight="bold" />}
              </button>

              {showMoreFields && (
                <div className="space-y-3 rounded-xl border border-[#E2DDD4] bg-white p-3.5">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                      {t.formTotalPrice}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.totalPriceInput}
                      onChange={(e) => setForm((f) => ({ ...f, totalPriceInput: e.target.value }))}
                      placeholder="1800000"
                      className="font-mono-num w-full rounded-xl border border-[#E2DDD4] bg-[#F5F3EE] px-3.5 py-2.5 text-[14px] text-[#141413] focus:border-[#D9531E] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-bold uppercase tracking-wider text-[#5C5A55]">
                      {t.formAddress}
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                      placeholder={t.formAddressPlaceholder}
                      className="w-full rounded-xl border border-[#E2DDD4] bg-[#F5F3EE] px-3.5 py-2.5 text-[14px] text-[#141413] focus:border-[#D9531E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Save Bar */}
            <div className="border-t border-[#E2DDD4] bg-white px-5 py-3 pb-[calc(0.75rem+var(--safe-bottom))]">
              {saveError && (
                <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] font-medium text-[#991B1B]">
                  <WarningCircle size={15} weight="bold" className="shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D9531E] py-3.5 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#BF4415] disabled:opacity-60 active:scale-[0.98]"
              >
                <Check size={18} weight="bold" />
                <span>{saving ? '...' : mode === 'edit' ? t.updateOrder : t.saveOrder}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
