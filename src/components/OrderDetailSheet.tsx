import { useState } from 'react';
import {
  MapPin,
  PencilSimple,
  Phone,
  ShareNetwork,
  Sparkle,
  Trash,
  X,
} from '@phosphor-icons/react';
import type { AppSettings, Language, Order } from '../types/order';
import { TRANSLATIONS } from '../i18n/translations';
import {
  buildTelHref,
  formatShortDate,
  formatShareText,
  formatTimeHM,
  formatUZS,
  isoToLocalDateKey,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { AudioPlayerPill } from './AudioPlayerPill';
import { getAudioBlob } from '../storage/db';
import { transcribeAndParseAudio } from '../services/voicePipeline';

interface OrderDetailSheetProps {
  order: Order;
  settings: AppSettings;
  lang: Language;
  onClose: () => void;
  onEdit: (order: Order) => void;
  onDelete: (id: string) => Promise<void>;
  onApplyRetranscribe: (order: Order, updatedFields: Partial<Order>) => Promise<void>;
  onToast: (message: string) => void;
}

export function OrderDetailSheet({
  order,
  settings,
  lang,
  onClose,
  onEdit,
  onDelete,
  onApplyRetranscribe,
  onToast,
}: OrderDetailSheetProps) {
  const t = TRANSLATIONS[lang];
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [retranscribing, setRetranscribing] = useState(false);
  const telHref = buildTelHref(order.clientPhone);

  const handleShare = async () => {
    const text = formatShareText(order, lang);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${t.appName} ${order.orderNumber}`, text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      onToast(t.shareCopiedHint);
    } catch {
      onToast(t.toastCopied);
    }
  };

  const handleRetranscribe = async () => {
    if (!order.audioId) return;
    setRetranscribing(true);
    try {
      const record = await getAudioBlob(order.audioId);
      if (!record) {
        onToast(t.audioMissing);
        return;
      }
      const res = await transcribeAndParseAudio(
        record.blob,
        settings,
        order.rawTranscript,
        new Date()
      );
      await onApplyRetranscribe(order, {
        category: res.draft.category ?? order.category,
        title: res.draft.title || order.title,
        dimensions: res.draft.dimensions || order.dimensions,
        obratka: res.draft.obratka || order.obratka,
        podacha: res.draft.podacha || order.podacha,
        tent: res.draft.tent || order.tent,
        description: res.draft.description || order.description,
        quantity: res.draft.quantity ?? order.quantity,
        clientName: res.draft.clientName || order.clientName,
        clientPhone: res.draft.clientPhone || order.clientPhone,
        address: res.draft.address || order.address,
        totalPrice: res.draft.totalPrice ?? order.totalPrice,
        prepayment: res.draft.prepayment ?? order.prepayment,
        dueDate: res.draft.dueDate ?? order.dueDate,
        rawTranscript: res.draft.rawTranscript || order.rawTranscript,
        transcriptionStatus: res.warning ? 'failed' : res.draft.rawTranscript ? 'done' : 'pending',
        transcriptionError: res.warning ?? null,
      });
      onToast(t.toastRetranscribed);
    } finally {
      setRetranscribing(false);
    }
  };

  const createdDateKey = isoToLocalDateKey(order.createdAt);
  const hasParams = Boolean(order.dimensions || order.obratka || order.podacha || order.tent);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[24px] bg-[#F5F3EE] shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E2DDD4] bg-white px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2DDD4] bg-[#F5F3EE] text-[#141413]">
              <CategoryIcon category={order.category} size={22} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-[12px] font-bold text-[#D9531E]">
                  {order.orderNumber}
                </span>
                <span className="text-[12px] text-[#5C5A55]">
                  {t.categories[order.category]}
                </span>
              </div>
              <h2 className="truncate text-[19px] font-bold text-[#141413]">
                {order.title}{' '}
                {order.quantity > 1 && (
                  <span className="font-mono-num text-[15px] font-semibold text-[#5C5A55]">
                    x{order.quantity}
                  </span>
                )}
              </h2>
              <p className="mt-0.5 font-mono-num text-[11px] text-[#78746C]">
                {t.createdAtLabel}: {formatShortDate(createdDateKey, lang)} {formatTimeHM(order.createdAt)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E2DDD4] bg-[#F5F3EE] text-[#141413] active:scale-95"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 pb-8">
          {/* Structured Order Dimensions & Pechka Parameters */}
          {hasParams && (
            <div className="grid grid-cols-2 gap-2.5">
              {order.dimensions && (
                <div className="rounded-xl border border-[#E2DDD4] bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.formDimensions}
                  </p>
                  <p className="mt-0.5 font-mono-num text-[16px] font-bold text-[#141413]">
                    {order.dimensions}
                  </p>
                </div>
              )}
              {order.obratka && (
                <div className="rounded-xl border border-[#E2DDD4] bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.fieldObratka}
                  </p>
                  <p className="mt-0.5 text-[16px] font-bold text-[#141413]">{order.obratka}</p>
                </div>
              )}
              {order.podacha && (
                <div className="rounded-xl border border-[#E2DDD4] bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.fieldPodacha}
                  </p>
                  <p className="mt-0.5 text-[16px] font-bold text-[#141413]">{order.podacha}</p>
                </div>
              )}
              {order.tent && (
                <div className="rounded-xl border border-[#E2DDD4] bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
                    {t.fieldTent}
                  </p>
                  <p className="mt-0.5 text-[16px] font-bold text-[#141413]">{order.tent}</p>
                </div>
              )}
            </div>
          )}

          {/* Client, Phone, Prepayment, Address */}
          <div className="divide-y divide-[#EFECE6] rounded-xl border border-[#E2DDD4] bg-white px-3.5">
            <div className="flex items-center justify-between py-2.5 text-[14px]">
              <span className="text-[#5C5A55]">{t.formClientName}</span>
              <span className="font-semibold text-[#141413]">{order.clientName || '—'}</span>
            </div>
            <div className="flex items-center justify-between py-2.5 text-[14px]">
              <span className="text-[#5C5A55]">{t.formPhone}</span>
              <span className="font-mono-num font-semibold text-[#141413]">
                {order.clientPhone || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5 text-[14px]">
              <span className="text-[#5C5A55]">{t.prepayShort}</span>
              <span className="font-mono-num font-bold text-[#0F766E]">
                {formatUZS(order.prepayment, lang)}
              </span>
            </div>
            {order.totalPrice !== null && (
              <div className="flex items-center justify-between py-2.5 text-[14px]">
                <span className="text-[#5C5A55]">{t.priceShort}</span>
                <span className="font-mono-num font-bold text-[#141413]">
                  {formatUZS(order.totalPrice, lang)}
                </span>
              </div>
            )}
            {order.address && (
              <div className="flex items-start justify-between gap-3 py-2.5 text-[14px]">
                <span className="inline-flex shrink-0 items-center gap-1 text-[#5C5A55]">
                  <MapPin size={14} />
                  {t.formAddress}
                </span>
                <span className="text-right font-medium text-[#141413]">{order.address}</span>
              </div>
            )}
          </div>

          {/* Extra notes / remarks */}
          {(order.description || order.notes) && (
            <div className="rounded-xl border border-[#E2DDD4] bg-white p-3.5">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
                {t.formNotes}
              </p>
              <p className="border-l-2 border-[#D9531E] pl-2.5 text-[14px] leading-snug text-[#141413]">
                {[order.description, order.notes].filter(Boolean).join('\n')}
              </p>
            </div>
          )}

          {/* Voice clip & raw transcript */}
          {(order.audioId || order.rawTranscript) && (
            <div className="space-y-2.5 rounded-xl border border-[#E2DDD4] bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
                  {t.detailVoiceNote}
                </p>
                {order.audioId && (
                  <button
                    type="button"
                    disabled={retranscribing}
                    onClick={() => void handleRetranscribe()}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D9531E]/40 bg-[#D9531E]/10 px-2.5 py-1 text-[11px] font-bold text-[#BF4415] disabled:opacity-50 active:scale-95"
                  >
                    <Sparkle size={12} weight="fill" />
                    <span>{retranscribing ? t.retranscribing : t.retranscribeBtn}</span>
                  </button>
                )}
              </div>

              {order.audioId && (
                <AudioPlayerPill
                  audioId={order.audioId}
                  durationSec={order.audioDurationSec}
                  lang={lang}
                />
              )}

              <p className="text-[13px] leading-relaxed text-[#3F3D39]">
                {order.rawTranscript || t.detailNoTranscript}
              </p>
            </div>
          )}

          {/* Call & Share */}
          <div className="grid grid-cols-2 gap-2">
            {telHref ? (
              <a
                href={telHref}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#141413] py-3 text-[14px] font-bold text-[#F5F3EE] active:scale-[0.98]"
              >
                <Phone size={16} weight="bold" />
                <span>{t.callClient}</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="flex items-center justify-center gap-2 rounded-xl bg-[#E2DDD4] py-3 text-[14px] font-semibold text-[#78746C]"
              >
                <Phone size={16} weight="bold" />
                <span>{t.callClient}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleShare()}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#E2DDD4] bg-white py-3 text-[14px] font-bold text-[#141413] active:scale-[0.98]"
            >
              <ShareNetwork size={16} weight="bold" />
              <span>{t.shareOrder}</span>
            </button>
          </div>

          {/* Edit / Two-tap Delete */}
          <div className="grid grid-cols-2 gap-2 pt-1 pb-[var(--safe-bottom)]">
            <button
              type="button"
              onClick={() => onEdit(order)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DDD4] bg-white py-2.5 text-[13.5px] font-semibold text-[#141413] active:scale-[0.98]"
            >
              <PencilSimple size={15} weight="bold" />
              <span>{t.editOrder}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!confirmDelete) {
                  setConfirmDelete(true);
                  return;
                }
                void onDelete(order.id);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[13.5px] font-semibold transition-colors active:scale-[0.98] ${
                confirmDelete
                  ? 'border-[#C81E1E] bg-[#C81E1E] text-white'
                  : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
              }`}
            >
              <Trash size={15} weight="bold" />
              <span>{confirmDelete ? t.confirmDelete : t.deleteOrder}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
