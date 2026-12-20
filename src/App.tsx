import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileText,
  GearSix,
  MagnifyingGlass,
  Microphone,
  Plus,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import type { AppSettings, Order } from './types/order';
import { TRANSLATIONS } from './i18n/translations';
import {
  addDaysToDateKey,
  formatCompactUZS,
  formatNumberSpaces,
  formatShortDate,
  isoToLocalDateKey,
  toLocalDateKey,
} from './utils/format';
import {
  clearAllOrders,
  createOrderId,
  deleteOrder,
  exportOrdersJson,
  getAllOrders,
  getNextOrderNumber,
  importOrdersJson,
  saveOrder,
} from './storage/db';
import { loadSettings, saveSettings } from './storage/settings';
import { createSampleOrders } from './data/sampleOrders';
import { OrderRow } from './components/OrderRow';
import { VoiceOrderSheet } from './components/VoiceOrderSheet';
import { OrderDetailSheet } from './components/OrderDetailSheet';
import { SummarySheet } from './components/SummarySheet';
import { SettingsSheet } from './components/SettingsSheet';

type DayFilter = 'today' | 'yesterday' | 'all';

type ActiveSheet =
  | { kind: 'none' }
  | { kind: 'voice' }
  | { kind: 'manual' }
  | { kind: 'edit'; order: Order }
  | { kind: 'detail'; orderId: string }
  | { kind: 'summary' }
  | { kind: 'settings' };

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dayFilter, setDayFilter] = useState<DayFilter>('today');
  const [sheet, setSheet] = useState<ActiveSheet>({ kind: 'none' });
  const [toast, setToast] = useState<string | null>(null);

  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const refreshOrders = useCallback(async () => {
    try {
      const list = await getAllOrders();
      setOrders(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshOrders();
  }, [refreshOrders]);

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleToggleLanguage = () => {
    const nextLang =
      settings.language === 'uz_cyrl'
        ? 'uz_latn'
        : settings.language === 'uz_latn'
          ? 'ru'
          : 'uz_cyrl';
    handleUpdateSettings({
      ...settings,
      language: nextLang,
    });
  };

  const todayKey = toLocalDateKey(new Date());
  const yesterdayKey = addDaysToDateKey(new Date(), -1);

  const countsAndTodayKpi = useMemo(() => {
    let todayCount = 0;
    let todayPrepay = 0;
    let yesterdayCount = 0;

    for (const o of orders) {
      const dk = isoToLocalDateKey(o.createdAt);
      if (dk === todayKey) {
        todayCount += 1;
        todayPrepay += o.prepayment || 0;
      } else if (dk === yesterdayKey) {
        yesterdayCount += 1;
      }
    }

    return { todayCount, todayPrepay, yesterdayCount, totalCount: orders.length };
  }, [orders, todayKey, yesterdayKey]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders
      .filter((order) => {
        const dk = isoToLocalDateKey(order.createdAt);
        if (dayFilter === 'today' && dk !== todayKey) return false;
        if (dayFilter === 'yesterday' && dk !== yesterdayKey) return false;

        if (!query) return true;
        const haystack = [
          order.orderNumber,
          order.title,
          order.dimensions,
          order.obratka ?? '',
          order.podacha ?? '',
          order.tent ?? '',
          order.description,
          order.notes,
          order.clientName,
          order.clientPhone,
          order.address,
          order.rawTranscript,
          t.categories[order.category],
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, dayFilter, search, todayKey, yesterdayKey, t.categories]);

  // Group filtered orders by date for clean day-by-day scanning.
  const groupedByDay = useMemo(() => {
    const map = new Map<string, Order[]>();
    for (const o of filteredOrders) {
      const dk = isoToLocalDateKey(o.createdAt);
      const bucket = map.get(dk);
      if (bucket) {
        bucket.push(o);
      } else {
        map.set(dk, [o]);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredOrders]);

  const handleSaveOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    const nowIso = new Date().toISOString();
    const existing = orderData.id ? orders.find((o) => o.id === orderData.id) : undefined;

    const record: Order = existing
      ? {
          ...existing,
          ...orderData,
          id: existing.id,
          orderNumber: existing.orderNumber,
          createdAt: existing.createdAt,
          updatedAt: nowIso,
        }
      : {
          ...orderData,
          id: createOrderId(),
          orderNumber: getNextOrderNumber(orders),
          createdAt: nowIso,
          updatedAt: nowIso,
        };

    await saveOrder(record);
    await refreshOrders();
    if (!existing) {
      setDayFilter('today');
    }
    showToast(existing ? t.toastUpdated : t.toastSaved);
  };

  const handleApplyRetranscribe = async (order: Order, updatedFields: Partial<Order>) => {
    await saveOrder({
      ...order,
      ...updatedFields,
      updatedAt: new Date().toISOString(),
    });
    await refreshOrders();
  };

  const handleDeleteOrder = async (id: string) => {
    await deleteOrder(id);
    if (sheet.kind === 'detail' && sheet.orderId === id) {
      setSheet({ kind: 'none' });
    }
    await refreshOrders();
    showToast(t.toastDeleted);
  };

  const handleDeleteDay = async (_dateKey: string, ids: string[]) => {
    for (const id of ids) {
      await deleteOrder(id);
    }
    await refreshOrders();
    showToast(t.toastDayCleared(ids.length));
  };

  const handleLoadSamples = async () => {
    const samples = createSampleOrders(new Date(), lang);
    for (const sample of samples) {
      await saveOrder(sample);
    }
    await refreshOrders();
    showToast(t.toastSamplesLoaded(samples.length));
  };

  const handleExportJson = async () => {
    const json = await exportOrdersJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `temirdaftar-backup-${todayKey}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t.toastBackupExported);
  };

  const handleImportJson = async (text: string) => {
    try {
      const count = await importOrdersJson(text);
      await refreshOrders();
      showToast(t.toastBackupImported(count));
    } catch {
      showToast(t.toastBackupError);
    }
  };

  const handleClearAll = async () => {
    await clearAllOrders();
    await refreshOrders();
    showToast(t.toastCleared);
  };

  const detailOrder =
    sheet.kind === 'detail' ? orders.find((o) => o.id === sheet.orderId) ?? null : null;

  const formatGroupTitle = (dateKey: string): string => {
    if (dateKey === todayKey) return `${t.todayLabel} · ${formatShortDate(dateKey, lang)}`;
    if (dateKey === yesterdayKey) return `${t.yesterdayLabel} · ${formatShortDate(dateKey, lang)}`;
    return formatShortDate(dateKey, lang);
  };

  const filterChips: Array<{ id: DayFilter; label: string; count: number }> = [
    { id: 'today', label: t.filterToday, count: countsAndTodayKpi.todayCount },
    { id: 'yesterday', label: t.filterYesterday, count: countsAndTodayKpi.yesterdayCount },
    { id: 'all', label: t.filterAll, count: countsAndTodayKpi.totalCount },
  ];

  return (
    <div className="flex min-h-[100dvh] justify-center bg-[#E8E3DA]">
      <div className="relative flex min-h-[100dvh] w-full max-w-[480px] flex-col bg-[#F5F3EE] shadow-[0_0_40px_rgba(20,20,19,0.08)]">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-[#E2DDD4] bg-[#141413] px-4 pt-[calc(0.85rem+var(--safe-top))] pb-3.5 text-[#F5F3EE]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D9531E] text-white shadow-sm">
                <Microphone size={19} weight="fill" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[18px] font-extrabold leading-none tracking-tight text-[#F5F3EE]">
                  {t.appName}
                </h1>
                <p className="mt-1 truncate text-[11.5px] font-medium text-[#A9A49B]">
                  {t.tagline}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleToggleLanguage}
                className="font-mono-num rounded-lg border border-[#32302C] bg-[#22201D] px-2.5 py-1.5 text-[11.5px] font-bold text-[#F5F3EE] active:scale-95"
              >
                {lang === 'uz_cyrl' ? 'ЎЗ' : lang === 'uz_latn' ? 'UZ' : 'RU'}
              </button>
              <button
                type="button"
                onClick={() => setSheet({ kind: 'settings' })}
                aria-label={t.settingsTitle}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#32302C] bg-[#22201D] text-[#F5F3EE] active:scale-95"
              >
                <GearSix size={17} weight="bold" />
              </button>
            </div>
          </div>

          {/* 2-Column Today KPI Strip */}
          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#2B2925] bg-[#1E1D1A] px-3 py-2.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#9D988E]">
                {t.kpiTodayOrders}
              </p>
              <p className="mt-0.5 font-mono-num text-[22px] font-bold leading-none text-[#F5F3EE]">
                {countsAndTodayKpi.todayCount}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSheet({ kind: 'summary' })}
              className="rounded-xl border border-[#2B2925] bg-[#1E1D1A] px-3 py-2.5 text-left active:scale-[0.99]"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#9D988E]">
                {t.kpiTodayPrepay}
              </p>
              <p className="mt-0.5 truncate font-mono-num text-[20px] font-bold leading-none text-[#2DD4BF]">
                {formatCompactUZS(countsAndTodayKpi.todayPrepay, lang)}
              </p>
            </button>
          </div>
        </header>

        {/* Search & Day Filter Rail */}
        <section className="border-b border-[#E2DDD4] bg-[#F5F3EE] px-4 pt-3 pb-2.5">
          <div className="relative">
            <MagnifyingGlass
              size={16}
              weight="bold"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#78746C]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-[#E2DDD4] bg-white py-2.5 pl-9 pr-9 text-[14px] text-[#141413] placeholder:text-[#9A968E] focus:border-[#D9531E] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#78746C]"
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {filterChips.map((chip) => {
              const active = dayFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setDayFilter(chip.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[13px] font-bold transition-colors active:scale-95 ${
                    active
                      ? 'border-[#141413] bg-[#141413] text-[#F5F3EE]'
                      : 'border-[#E2DDD4] bg-white text-[#5C5A55]'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`font-mono-num rounded px-1 text-[10.5px] ${
                      active ? 'bg-white/20 text-white' : 'bg-[#EFECE6] text-[#3F3D39]'
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Main Capture List (grouped by day) */}
        <main className="flex-1 pb-[calc(6.75rem+var(--safe-bottom))]">
          {loading ? (
            <div className="space-y-3 p-4">
              <div className="h-24 rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
              <div className="h-24 rounded-xl bg-[#E2DDD4]/70 animate-skeleton" />
            </div>
          ) : orders.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E2DDD4] bg-white text-[#D9531E] shadow-sm">
                <Microphone size={30} weight="fill" />
              </div>
              <h2 className="text-[19px] font-bold text-[#141413]">{t.emptyTitle}</h2>
              <p className="mx-auto mt-1.5 max-w-[290px] text-[14px] leading-relaxed text-[#5C5A55]">
                {t.emptySubtitle}
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setSheet({ kind: 'voice' })}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D9531E] py-3.5 text-[15px] font-bold text-white shadow-sm active:scale-[0.98]"
                >
                  <Microphone size={18} weight="fill" />
                  <span>{t.emptyVoiceCta}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleLoadSamples()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2DDD4] bg-white py-3 text-[14px] font-bold text-[#141413] active:scale-[0.98]"
                >
                  <Sparkle size={16} weight="fill" className="text-[#D9531E]" />
                  <span>{t.emptyDemoCta}</span>
                </button>
              </div>
            </div>
          ) : groupedByDay.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <h2 className="text-[17px] font-bold text-[#141413]">
                {search ? t.noMatchesTitle : t.reportEmptyDay}
              </h2>
              <p className="mt-1 text-[13.5px] text-[#5C5A55]">
                {search ? t.noMatchesSubtitle : t.emptySubtitle}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setDayFilter('all');
                }}
                className="mt-4 rounded-xl border border-[#141413] bg-[#141413] px-4 py-2 text-[13px] font-bold text-[#F5F3EE] active:scale-95"
              >
                {t.filterAll}
              </button>
            </div>
          ) : (
            <div>
              {groupedByDay.map(([dateKey, dayList]) => {
                const dayPrepay = dayList.reduce((acc, o) => acc + (o.prepayment || 0), 0);
                return (
                  <section key={dateKey}>
                    <div className="flex items-center justify-between border-b border-[#E2DDD4] bg-[#EFECE6] px-4 py-1.5 text-[11.5px] font-bold text-[#5C5A55]">
                      <span>{formatGroupTitle(dateKey)}</span>
                      <span className="font-mono-num text-[#0F766E]">
                        {dayList.length} {t.unitPcs} · {formatNumberSpaces(dayPrepay)} {t.currency}
                      </span>
                    </div>
                    <div className="divide-y divide-[#E2DDD4] border-b border-[#E2DDD4]">
                      {dayList.map((order) => (
                        <OrderRow
                          key={order.id}
                          order={order}
                          lang={lang}
                          onSelect={(ord) => setSheet({ kind: 'detail', orderId: ord.id })}
                          onDelete={(id) => void handleDeleteOrder(id)}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </main>

        {/* Bottom Dock */}
        <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-[#E2DDD4] bg-white/95 px-6 pt-2.5 pb-[calc(0.65rem+var(--safe-bottom))] backdrop-blur-md">
          <div className="grid grid-cols-3 items-end gap-2">
            <button
              type="button"
              onClick={() => setSheet({ kind: 'manual' })}
              className="flex flex-col items-center gap-1 py-1 text-[#3F3D39] active:scale-95"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2DDD4] bg-[#F5F3EE]">
                <Plus size={20} weight="bold" />
              </div>
              <span className="text-[11px] font-bold">{t.dockManual}</span>
            </button>

            <button
              type="button"
              onClick={() => setSheet({ kind: 'voice' })}
              className="-mt-7 flex flex-col items-center gap-1 active:scale-95"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white bg-[#D9531E] text-white shadow-[0_8px_24px_rgba(217,83,30,0.42)]">
                <Microphone size={30} weight="fill" />
              </div>
              <span className="text-[11.5px] font-extrabold text-[#D9531E]">{t.dockVoice}</span>
            </button>

            <button
              type="button"
              onClick={() => setSheet({ kind: 'summary' })}
              className="flex flex-col items-center gap-1 py-1 text-[#3F3D39] active:scale-95"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2DDD4] bg-[#F5F3EE]">
                <FileText size={20} weight="bold" />
              </div>
              <span className="text-[11px] font-bold">{t.dockReport}</span>
            </button>
          </div>
        </nav>

        {/* Active Sheet Overlays */}
        {(sheet.kind === 'voice' || sheet.kind === 'manual' || sheet.kind === 'edit') && (
          <VoiceOrderSheet
            mode={sheet.kind}
            initialOrder={sheet.kind === 'edit' ? sheet.order : null}
            settings={settings}
            lang={lang}
            onClose={() => setSheet({ kind: 'none' })}
            onSave={handleSaveOrder}
            onToast={showToast}
          />
        )}

        {sheet.kind === 'detail' && detailOrder && (
          <OrderDetailSheet
            order={detailOrder}
            settings={settings}
            lang={lang}
            onClose={() => setSheet({ kind: 'none' })}
            onEdit={(ord) => setSheet({ kind: 'edit', order: ord })}
            onDelete={handleDeleteOrder}
            onApplyRetranscribe={handleApplyRetranscribe}
            onToast={showToast}
          />
        )}

        {sheet.kind === 'summary' && (
          <SummarySheet
            orders={orders}
            lang={lang}
            onClose={() => setSheet({ kind: 'none' })}
            onOpenOrder={(ord) => setSheet({ kind: 'detail', orderId: ord.id })}
            onDeleteDay={handleDeleteDay}
            onToast={showToast}
          />
        )}

        {sheet.kind === 'settings' && (
          <SettingsSheet
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onLoadSamples={handleLoadSamples}
            onClearAll={handleClearAll}
            onClose={() => setSheet({ kind: 'none' })}
          />
        )}

        {/* Toast */}
        {toast && (
          <div className="pointer-events-none fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-[#141413] px-4 py-2.5 text-[13px] font-semibold text-[#F5F3EE] shadow-lg animate-fade-in">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
