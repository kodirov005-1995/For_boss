import type { DueUrgency, Language, Order } from '../types/order';
import { TRANSLATIONS } from '../i18n/translations';

const MONTHS_UZ = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const MONTHS_UZ_CYRL = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isoToLocalDateKey(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString.slice(0, 10);
  return toLocalDateKey(parsed);
}

export function addDaysToDateKey(base: Date, days: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return toLocalDateKey(d);
}

export function parseDateKey(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatNumberSpaces(value: number): string {
  const rounded = Math.round(value);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatUZS(amount: number | null | undefined, lang: Language): string {
  if (amount === null || amount === undefined) {
    return TRANSLATIONS[lang].noPrice;
  }
  return `${formatNumberSpaces(amount)} ${TRANSLATIONS[lang].currency}`;
}

export function formatCompactUZS(amount: number, lang: Language): string {
  const unit = TRANSLATIONS[lang].currency;
  if (amount >= 1_000_000) {
    const mln = amount / 1_000_000;
    const formatted = Number.isInteger(mln) ? mln.toString() : mln.toFixed(1).replace(/\.0$/, '');
    return lang === 'uz_latn' ? `${formatted} mln` : `${formatted} млн`;
  }
  if (amount >= 1_000) {
    const k = Math.round(amount / 1_000);
    if (lang === 'uz_latn') return `${k} ming`;
    if (lang === 'uz_cyrl') return `${k} минг`;
    return `${k} тыс.`;
  }
  return `${formatNumberSpaces(amount)} ${unit}`;
}

export function getRemainingAmount(order: Pick<Order, 'totalPrice' | 'prepayment'>): number {
  if (order.totalPrice === null || order.totalPrice === undefined) return 0;
  return Math.max(0, order.totalPrice - (order.prepayment || 0));
}

export function getDiffDaysFromToday(dueDate: string, now: Date = new Date()): number | null {
  const target = parseDateKey(dueDate);
  if (!target) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 86_400_000;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

export function getDueUrgency(
  dueDate: string | null,
  status: Order['status'],
  now: Date = new Date()
): DueUrgency {
  if (!dueDate || status === 'delivered') return 'none';
  const diff = getDiffDaysFromToday(dueDate, now);
  if (diff === null) return 'none';
  if (diff < 0) return 'overdue';
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  return 'upcoming';
}

export function formatDueDate(
  dueDate: string | null,
  lang: Language,
  now: Date = new Date()
): string {
  const t = TRANSLATIONS[lang];
  if (!dueDate) return t.noDueDate;
  const target = parseDateKey(dueDate);
  if (!target) return dueDate;

  const diff = getDiffDaysFromToday(dueDate, now);
  if (diff !== null) {
    if (diff < 0) return t.daysLate(Math.abs(diff));
    if (diff === 0) return t.dueToday;
    if (diff === 1) return t.dueTomorrow;
  }

  const months = lang === 'uz_latn' ? MONTHS_UZ : lang === 'uz_cyrl' ? MONTHS_UZ_CYRL : MONTHS_RU;
  return `${target.getDate()} ${months[target.getMonth()]}`;
}

export function formatShortDate(dateKey: string, lang: Language): string {
  const target = parseDateKey(dateKey);
  if (!target) return dateKey;
  const months = lang === 'uz_latn' ? MONTHS_UZ : lang === 'uz_cyrl' ? MONTHS_UZ_CYRL : MONTHS_RU;
  return `${target.getDate()} ${months[target.getMonth()]} ${target.getFullYear()}`;
}

export function formatTimeHM(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0 || !Number.isFinite(seconds)) return '00:00';
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildTelHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return `tel:${digits}`;
  if (digits.startsWith('998')) return `tel:+${digits}`;
  if (digits.length === 9) return `tel:+998${digits}`;
  return `tel:${digits}`;
}

export function formatShareText(order: Order, lang: Language): string {
  const t = TRANSLATIONS[lang];
  const lines: string[] = [
    `${t.appName} ${order.orderNumber} — ${order.title} (${order.quantity} ${t.unitPcs})`,
    `${t.detailStatusTitle}: ${t.statuses[order.status]}`,
  ];
  if (order.dimensions) lines.push(`${t.formDimensions}: ${order.dimensions}`);
  if (order.obratka) lines.push(`${t.fieldObratka}: ${order.obratka}`);
  if (order.podacha) lines.push(`${t.fieldPodacha}: ${order.podacha}`);
  if (order.tent) lines.push(`${t.fieldTent}: ${order.tent}`);
  if (order.description) lines.push(`${t.formSpecs}: ${order.description}`);
  if (order.clientName) lines.push(`${t.formClientName}: ${order.clientName}`);
  if (order.clientPhone) lines.push(`${t.formPhone}: ${order.clientPhone}`);
  if (order.address) lines.push(`${t.formAddress}: ${order.address}`);
  if (order.dueDate) lines.push(`${t.formDueDate}: ${formatDueDate(order.dueDate, lang)}`);
  if (order.totalPrice !== null) {
    lines.push(`${t.priceShort}: ${formatUZS(order.totalPrice, lang)}`);
    lines.push(`${t.prepayShort}: ${formatUZS(order.prepayment, lang)}`);
    lines.push(`${t.balanceShort}: ${formatUZS(getRemainingAmount(order), lang)}`);
  }
  if (order.notes) lines.push(`${t.formNotes}: ${order.notes}`);
  return lines.join('\n');
}

export function formatDailyReportShareText(
  dateKey: string,
  dayOrders: Order[],
  lang: Language
): string {
  const t = TRANSLATIONS[lang];
  const totalPrepay = dayOrders.reduce((acc, o) => acc + (o.prepayment || 0), 0);

  const header = [
    `${t.appName} — ${t.reportTabDaily} (${formatShortDate(dateKey, lang)})`,
    `${t.reportOrdersCount}: ${dayOrders.length}`,
    `${t.reportPrepayReceived}: ${formatUZS(totalPrepay, lang)}`,
    '',
  ];

  const body = dayOrders.map((o, idx) => {
    const titleLine = [
      `${idx + 1}. ${o.title}${o.quantity > 1 ? ` x${o.quantity}` : ''}`,
      o.dimensions ? `(${o.dimensions})` : '',
      formatTimeHM(o.createdAt),
    ]
      .filter(Boolean)
      .join(' ');
    const techParts = [
      o.obratka ? `${t.fieldObratka}: ${o.obratka}` : '',
      o.podacha ? `${t.fieldPodacha}: ${o.podacha}` : '',
      o.tent ? `${t.fieldTent}: ${o.tent}` : '',
    ].filter(Boolean);
    const specLine = [...techParts, o.description, o.notes].filter(Boolean).join('; ');
    const clientLine = [o.clientName, o.clientPhone].filter(Boolean).join(', ');
    const prepayLine =
      o.prepayment > 0
        ? `${t.prepayShort}: ${formatUZS(o.prepayment, lang)}`
        : `${t.prepayShort}: 0 ${t.currency}`;

    return [
      titleLine,
      specLine ? `   ${specLine}` : '',
      clientLine ? `   ${clientLine}` : '',
      `   ${prepayLine}`,
    ]
      .filter(Boolean)
      .join('\n');
  });

  return [...header, ...body].join('\n');
}

function csvCell(value: string | number): string {
  const str = String(value).replace(/\r?\n/g, ' ');
  if (str.includes(';') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatDailyOrdersCsv(
  dateKey: string,
  dayOrders: Order[],
  lang: Language
): string {
  const t = TRANSLATIONS[lang];
  const headers = [
    '№',
    t.colTime,
    t.formTitle,
    t.formDimensions,
    t.formQuantity,
    t.fieldObratka,
    t.fieldPodacha,
    t.fieldTent,
    t.formClientName,
    t.formPhone,
    t.prepayShort,
    t.formNotes,
  ];

  const rows = dayOrders.map((o, idx) => [
    idx + 1,
    formatTimeHM(o.createdAt),
    o.title,
    o.dimensions,
    o.quantity,
    o.obratka || '',
    o.podacha || '',
    o.tent || '',
    o.clientName,
    o.clientPhone,
    o.prepayment || 0,
    [o.description, o.notes].filter(Boolean).join('; '),
  ]);

  const totalPrepay = dayOrders.reduce((acc, o) => acc + (o.prepayment || 0), 0);
  const totalRow = [
    t.reportTotalRow,
    formatShortDate(dateKey, lang),
    `${dayOrders.length} ${t.unitPcs}`,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    totalPrepay,
    '',
  ];

  const lines = [headers, ...rows, totalRow].map((row) => row.map(csvCell).join(';'));
  // UTF-8 BOM + semicolon delimiter ensures Excel opens Uzbek Cyrillic directly into columns.
  return `\uFEFF${lines.join('\r\n')}`;
}
