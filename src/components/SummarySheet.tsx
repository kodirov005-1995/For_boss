import { useMemo, useState } from 'react';
import {
  CalendarBlank,
  CaretLeft,
  CaretRight,
  FileXls,
  ShareNetwork,
  Trash,
  X,
} from '@phosphor-icons/react';
import type { Language, Order } from '../types/order';
import { TRANSLATIONS } from '../i18n/translations';
import {
  addDaysToDateKey,
  formatDailyOrdersCsv,
  formatDailyReportShareText,
  formatNumberSpaces,
  formatShortDate,
  formatTimeHM,
  formatUZS,
  isoToLocalDateKey,
  parseDateKey,
  toLocalDateKey,
} from '../utils/format';

interface SummarySheetProps {
  orders: Order[];
  lang: Language;
  onClose: () => void;
  onOpenOrder: (order: Order) => void;
  onDeleteDay: (dateKey: string, ids: string[]) => Promise<void>;
  onToast: (message: string) => void;
}

export function SummarySheet({
  orders,
  lang,
  onClose,
  onOpenOrder,
  onDeleteDay,
  onToast,
}: SummarySheetProps) {
  const t = TRANSLATIONS[lang];
  const todayKey = toLocalDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [confirmClearDay, setConfirmClearDay] = useState(false);

  const dayOrders = useMemo(() => {
    return orders
      .filter((o) => isoToLocalDateKey(o.createdAt) === selectedDate)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [orders, selectedDate]);

  const totalPrepay = useMemo(
    () => dayOrders.reduce((acc, o) => acc + (o.prepayment || 0), 0),
    [dayOrders]
  );

  const shiftDate = (delta: number) => {
    const parsed = parseDateKey(selectedDate) ?? new Date();
    setConfirmClearDay(false);
    setSelectedDate(addDaysToDateKey(parsed, delta));
  };

  const handleExportCsv = () => {
    const csv = formatDailyOrdersCsv(selectedDate, dayOrders, lang);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `temirdaftar-${selectedDate}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(t.toastCsvExported);
  };

  const handleShareDailyReport = async () => {
    const text = formatDailyReportShareText(selectedDate, dayOrders, lang);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${t.appName} — ${selectedDate}`, text });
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

  const handleClearDayClick = async () => {
    if (!confirmClearDay) {
      setConfirmClearDay(true);
      return;
    }
    await onDeleteDay(
      selectedDate,
      dayOrders.map((o) => o.id)
    );
    setConfirmClearDay(false);
  };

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
        <div className="flex items-center justify-between border-b border-[#E2DDD4] bg-white px-5 py-3.5">
          <div>
            <h2 className="text-[17px] font-bold text-[#141413]">{t.reportTabDaily}</h2>
            <p className="font-mono-num text-[11.5px] text-[#5C5A55]">
              {formatShortDate(selectedDate, lang)}
            </p>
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

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 pb-[calc(1.5rem+var(--safe-bottom))]">
          {/* Date stepper */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label={t.prevDayAria}
              className="flex h-[42px] w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2DDD4] bg-white text-[#141413] active:scale-95"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
            <div className="relative flex flex-1 items-center">
              <CalendarBlank
                size={16}
                weight="bold"
                className="pointer-events-none absolute left-3 text-[#5C5A55]"
              />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setConfirmClearDay(false);
                  setSelectedDate(e.target.value);
                }}
                aria-label={t.reportDateLabel}
                className="font-mono-num w-full rounded-xl border border-[#E2DDD4] bg-white py-2.5 pl-9 pr-3 text-[14px] font-semibold text-[#141413] focus:border-[#D9531E] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              aria-label={t.nextDayAria}
              className="flex h-[42px] w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2DDD4] bg-white text-[#141413] active:scale-95"
            >
              <CaretRight size={16} weight="bold" />
            </button>
            {selectedDate !== todayKey && (
              <button
                type="button"
                onClick={() => {
                  setConfirmClearDay(false);
                  setSelectedDate(todayKey);
                }}
                className="shrink-0 rounded-xl border border-[#141413] bg-[#141413] px-2.5 py-2.5 text-[12px] font-bold text-[#F5F3EE] active:scale-95"
              >
                {t.reportTodayBtn}
              </button>
            )}
          </div>

          {/* 2 crisp daily KPIs */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#E2DDD4] bg-white p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C5A55]">
                {t.reportOrdersCount}
              </p>
              <p className="mt-1 font-mono-num text-[24px] font-bold leading-none text-[#141413]">
                {dayOrders.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#0F766E]/30 bg-[#F0FDFA] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                {t.reportPrepayReceived}
              </p>
              <p className="mt-1 font-mono-num text-[17px] font-bold leading-tight text-[#0F766E]">
                {formatUZS(totalPrepay, lang)}
              </p>
            </div>
          </div>

          {/* Excel-style table */}
          {dayOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D3CDC2] bg-white p-6 text-center text-[13.5px] text-[#5C5A55]">
              {t.reportEmptyDay}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#D8D2C6] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr className="bg-[#141413] text-[#F5F3EE]">
                      <th className="border-r border-[#2B2925] px-2 py-2 font-mono-num font-bold">
                        №
                      </th>
                      <th className="border-r border-[#2B2925] px-2.5 py-2 font-bold">
                        {t.colTime}
                      </th>
                      <th className="border-r border-[#2B2925] px-2.5 py-2 font-bold">
                        {t.colOrderSize}
                      </th>
                      <th className="border-r border-[#2B2925] px-2.5 py-2 font-bold">
                        {t.fieldObratka}
                      </th>
                      <th className="border-r border-[#2B2925] px-2.5 py-2 font-bold">
                        {t.fieldPodacha}
                      </th>
                      <th className="border-r border-[#2B2925] px-2.5 py-2 font-bold">
                        {t.fieldTent}
                      </th>
                      <th className="border-r border-[#2B2925] px-2.5 py-2 font-bold">
                        {t.colClient}
                      </th>
                      <th className="border-r border-[#2B2925] px-2.5 py-2 text-right font-bold">
                        {t.colPrepay}
                      </th>
                      <th className="px-2.5 py-2 font-bold">{t.colSpecs}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayOrders.map((order, idx) => (
                      <tr
                        key={order.id}
                        onClick={() => {
                          onClose();
                          onOpenOrder(order);
                        }}
                        className={`cursor-pointer border-t border-[#E2DDD4] transition-colors active:bg-[#EFECE6] ${
                          idx % 2 === 1 ? 'bg-[#FAF8F4]' : 'bg-white'
                        }`}
                      >
                        <td className="border-r border-[#E2DDD4] px-2 py-2 font-mono-num font-semibold text-[#5C5A55]">
                          {idx + 1}
                        </td>
                        <td className="border-r border-[#E2DDD4] px-2.5 py-2 font-mono-num text-[#5C5A55]">
                          {formatTimeHM(order.createdAt)}
                        </td>
                        <td className="border-r border-[#E2DDD4] px-2.5 py-2">
                          <div className="font-bold text-[#141413]">
                            {order.title}
                            {order.quantity > 1 ? ` x${order.quantity}` : ''}
                          </div>
                          {order.dimensions && (
                            <div className="font-mono-num text-[11.5px] font-semibold text-[#5C5A55]">
                              {order.dimensions}
                            </div>
                          )}
                        </td>
                        <td className="border-r border-[#E2DDD4] px-2.5 py-2 font-semibold text-[#141413]">
                          {order.obratka || '—'}
                        </td>
                        <td className="border-r border-[#E2DDD4] px-2.5 py-2 font-semibold text-[#141413]">
                          {order.podacha || '—'}
                        </td>
                        <td className="border-r border-[#E2DDD4] px-2.5 py-2 font-semibold text-[#141413]">
                          {order.tent || '—'}
                        </td>
                        <td className="border-r border-[#E2DDD4] px-2.5 py-2">
                          <div className="font-semibold text-[#141413]">
                            {order.clientName || '—'}
                          </div>
                          {order.clientPhone && (
                            <div className="font-mono-num text-[11px] text-[#5C5A55]">
                              {order.clientPhone}
                            </div>
                          )}
                        </td>
                        <td className="border-r border-[#E2DDD4] px-2.5 py-2 text-right font-mono-num font-bold text-[#0F766E]">
                          {formatNumberSpaces(order.prepayment || 0)}
                        </td>
                        <td className="px-2.5 py-2 text-[11.5px] text-[#3F3D39]">
                          {[order.description, order.notes].filter(Boolean).join('; ') || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[#141413] bg-[#F5F3EE] font-bold">
                      <td colSpan={7} className="border-r border-[#E2DDD4] px-2.5 py-2 text-[#141413]">
                        {t.reportTotalRow}: {dayOrders.length} {t.unitPcs}
                      </td>
                      <td className="border-r border-[#E2DDD4] px-2.5 py-2 text-right font-mono-num text-[#0F766E]">
                        {formatNumberSpaces(totalPrepay)}
                      </td>
                      <td className="px-2.5 py-2 text-[11px] font-medium text-[#5C5A55]">
                        {t.currency}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* Export / Share / Clear Day Actions */}
          {dayOrders.length > 0 && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#141413] py-3 text-[13.5px] font-bold text-[#F5F3EE] active:scale-[0.98]"
                >
                  <FileXls size={17} weight="bold" />
                  <span>{t.exportCsv}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareDailyReport()}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DDD4] bg-white py-3 text-[13.5px] font-bold text-[#141413] active:scale-[0.98]"
                >
                  <ShareNetwork size={16} weight="bold" />
                  <span>{t.reportShareBtn}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleClearDayClick()}
                className={`flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[13px] font-semibold transition-colors active:scale-[0.98] ${
                  confirmClearDay
                    ? 'border-[#C81E1E] bg-[#C81E1E] text-white'
                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                <Trash size={15} weight="bold" />
                <span>{confirmClearDay ? t.confirmClearDay : t.clearDay}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
