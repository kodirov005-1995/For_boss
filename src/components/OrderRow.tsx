import { useState } from 'react';
import { Phone, Trash } from '@phosphor-icons/react';
import type { Language, Order } from '../types/order';
import { TRANSLATIONS } from '../i18n/translations';
import { formatNumberSpaces, formatTimeHM } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { AudioPlayerPill } from './AudioPlayerPill';

interface OrderRowProps {
  order: Order;
  lang: Language;
  onSelect: (order: Order) => void;
  onDelete: (id: string) => void;
}

export function OrderRow({ order, lang, onSelect, onDelete }: OrderRowProps) {
  const t = TRANSLATIONS[lang];
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const hasTechSpecs = Boolean(order.obratka || order.podacha || order.tent);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      window.setTimeout(() => setConfirmingDelete(false), 3000);
      return;
    }
    onDelete(order.id);
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(order)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(order);
        }
      }}
      className="relative cursor-pointer bg-white px-4 py-3.5 transition-colors active:bg-[#FAF8F4]"
    >
      {/* Top Row: Category + Order # + Title + Time */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2DDD4] bg-[#F5F3EE] text-[#141413]">
            <CategoryIcon category={order.category} size={18} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-num text-[11px] font-semibold text-[#D9531E]">
                {order.orderNumber}
              </span>
              <h3 className="truncate text-[16px] font-bold leading-tight text-[#141413]">
                {order.title}
              </h3>
              {order.quantity > 1 && (
                <span className="font-mono-num rounded bg-[#141413] px-1.5 py-0.5 text-[11px] font-semibold text-[#F5F3EE]">
                  x{order.quantity}
                </span>
              )}
              {order.dimensions && (
                <span className="font-mono-num rounded-md border border-[#E2DDD4] bg-[#F5F3EE] px-1.5 py-0.5 text-[12px] font-bold text-[#141413]">
                  {order.dimensions}
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] text-[#5C5A55]">
              {order.clientName && (
                <span className="truncate font-semibold text-[#2F2E2B]">{order.clientName}</span>
              )}
              {order.clientPhone && (
                <span className="font-mono-num inline-flex items-center gap-1 text-[12px]">
                  <Phone size={11} weight="bold" />
                  {order.clientPhone}
                </span>
              )}
            </div>
          </div>
        </div>

        <span className="font-mono-num shrink-0 text-[11.5px] font-medium text-[#78746C]">
          {formatTimeHM(order.createdAt)}
        </span>
      </div>

      {/* Dedicated structured fields for Pechka: Обратка / Подача / ТЭН */}
      {hasTechSpecs && (
        <div className="mt-2 ml-[46px] flex flex-wrap gap-1.5">
          {order.obratka && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2DDD4] bg-[#FAF8F4] px-2 py-0.5 text-[12px]">
              <span className="text-[#5C5A55]">{t.fieldObratka}:</span>
              <span className="font-bold text-[#141413]">{order.obratka}</span>
            </span>
          )}
          {order.podacha && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2DDD4] bg-[#FAF8F4] px-2 py-0.5 text-[12px]">
              <span className="text-[#5C5A55]">{t.fieldPodacha}:</span>
              <span className="font-bold text-[#141413]">{order.podacha}</span>
            </span>
          )}
          {order.tent && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2DDD4] bg-[#FAF8F4] px-2 py-0.5 text-[12px]">
              <span className="text-[#5C5A55]">{t.fieldTent}:</span>
              <span className="font-bold text-[#141413]">{order.tent}</span>
            </span>
          )}
        </div>
      )}

      {/* Extra notes / remarks */}
      {(order.description || order.notes) && (
        <p className="mt-1.5 ml-[46px] line-clamp-2 border-l-2 border-[#D9531E]/40 pl-2 text-[12.5px] leading-snug text-[#3F3D39]">
          {[order.description, order.notes].filter(Boolean).join(' · ')}
        </p>
      )}

      {/* Audio pill / pending transcription */}
      {(order.audioId ||
        order.transcriptionStatus === 'pending' ||
        order.transcriptionStatus === 'failed') && (
        <div className="mt-2 ml-[46px] flex flex-wrap items-center gap-2">
          {order.audioId && (
            <AudioPlayerPill
              audioId={order.audioId}
              durationSec={order.audioDurationSec}
              lang={lang}
              compact
            />
          )}
          {(order.transcriptionStatus === 'pending' || order.transcriptionStatus === 'failed') && (
            <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-medium text-[#92400E]">
              {t.pendingAudioBadge}
            </span>
          )}
        </div>
      )}

      {/* Bottom Row: Prepayment / Price & Quick Delete after ERP entry */}
      <div className="mt-2.5 ml-[46px] flex items-center justify-between gap-2 border-t border-[#EFECE6] pt-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px]">
          {order.prepayment > 0 ? (
            <span className="font-mono-num font-bold text-[#0F766E]">
              {t.prepayShort}: {formatNumberSpaces(order.prepayment)} {t.currency}
            </span>
          ) : (
            <span className="text-[#858179]">{t.prepayShort}: 0 {t.currency}</span>
          )}
          {order.totalPrice !== null && (
            <span className="font-mono-num text-[12px] text-[#5C5A55]">
              {t.priceShort}: {formatNumberSpaces(order.totalPrice)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleDeleteClick}
          aria-label={t.quickDeleteAria}
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors active:scale-95 ${
            confirmingDelete
              ? 'border-[#C81E1E] bg-[#C81E1E] text-white'
              : 'border-[#E2DDD4] bg-[#F5F3EE] text-[#5C5A55]'
          }`}
        >
          <Trash size={12} weight="bold" />
          {confirmingDelete && <span>{t.deleteOrder}</span>}
        </button>
      </div>
    </article>
  );
}
