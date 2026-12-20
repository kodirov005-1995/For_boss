import type { OrderCategory, ParsedOrderDraft, UzbekScript } from '../types/order';
import { addDaysToDateKey } from '../utils/format';
import { hasCyrillic, latinToUzbekCyrillic } from './uzbekTranslit';

function normalizeApostrophes(input: string): string {
  return input
    .replace(/[\u2018\u2019\u02BC\u02BB`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ҳ: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: "'",
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: "o'",
  қ: 'q',
  ғ: "g'",
};

function toSearchLatin(text: string): string {
  const lower = normalizeApostrophes(text).toLowerCase();
  let out = '';
  for (const ch of lower) {
    out += CYRILLIC_TO_LATIN[ch] ?? ch;
  }
  return out;
}

const CATEGORY_RULES: Array<{
  category: OrderCategory;
  titleLatn: string;
  titleCyrl: string;
  patterns: RegExp[];
}> = [
  {
    category: 'pechka',
    titleLatn: 'Pechka',
    titleCyrl: 'Печка',
    patterns: [/\b(pechka\w*|pech\w*|kotyol\w*|kotel\w*|qozon\w*|titan\w*)\b/i],
  },
  {
    category: 'panjara',
    titleLatn: 'Panjara',
    titleCyrl: 'Панжара',
    patterns: [
      /\b(panjara\w*|reshotka\w*|reshetka\w*|reshyotka\w*|reshetk\w*|gril\w*)\b/i,
    ],
  },
  {
    category: 'darvoza',
    titleLatn: 'Darvoza',
    titleCyrl: 'Дарвоза',
    patterns: [/\b(darvoza\w*|vorota\w*|kalitka\w*)\b/i],
  },
  {
    category: 'naves',
    titleLatn: 'Naves',
    titleCyrl: 'Навес',
    patterns: [/\b(naves\w*|soyabon\w*|kozyrek\w*|kozirok\w*)\b/i],
  },
  {
    category: 'eshik',
    titleLatn: 'Eshik',
    titleCyrl: 'Эшик',
    patterns: [/\b(eshik\w*|dver\w*)\b/i],
  },
  {
    category: 'zabor',
    titleLatn: 'Zabor',
    titleCyrl: 'Забор',
    patterns: [/\b(zabor\w*|to'siq\w*|tosiq\w*|ograda\w*|devor\w*)\b/i],
  },
];

function detectCategoryAndTitle(
  latin: string,
  outputScript: UzbekScript
): { category: OrderCategory; title: string } {
  const cyrl = outputScript === 'cyrillic';
  for (const rule of CATEGORY_RULES) {
    if (rule.patterns.some((re) => re.test(latin))) {
      if (rule.category === 'panjara' && /\b(deraza|oyna|okno)\b/i.test(latin)) {
        return {
          category: 'panjara',
          title: cyrl ? 'Дераза панжараси' : 'Deraza panjarasi',
        };
      }
      if (rule.category === 'eshik' && /\b(temir|metall|kirish)\b/i.test(latin)) {
        return {
          category: 'eshik',
          title: cyrl ? 'Темир эшик' : 'Temir eshik',
        };
      }
      return {
        category: rule.category,
        title: cyrl ? rule.titleCyrl : rule.titleLatn,
      };
    }
  }
  return { category: 'boshqa', title: '' };
}

function extractPhone(raw: string): { phone: string; stripped: string } {
  const phoneRegex =
    /(?:\+?998[\s\-()]*)?(?:33|50|55|77|88|90|91|93|94|95|97|98|99)[\s\-()]*\d{3}[\s\-]*\d{2}[\s\-]*\d{2}/g;
  const matches = raw.match(phoneRegex);
  if (!matches || matches.length === 0) {
    return { phone: '', stripped: raw };
  }

  const candidate = matches[0];
  let digits = candidate.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('998')) {
    digits = digits.slice(3);
  }
  if (digits.length !== 9) {
    return { phone: '', stripped: raw };
  }

  const formatted = `+998 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
  return { phone: formatted, stripped: raw.replace(candidate, ' ') };
}

function replaceUzbekDimensionWords(text: string): string {
  return text
    .replace(/\b(\d+)\s+yarim\b/gi, (_, n: string) => `${n}.5`)
    .replace(/\byarim\s+metr\b/gi, '0.5 metr');
}

function resolveDimensionUnit(
  a: number,
  b: number,
  rawUnit: string,
  outputScript: UzbekScript
): string {
  const cyrl = outputScript === 'cyrillic';
  if (rawUnit === 'm' || rawUnit === 'metr') return cyrl ? 'м' : 'm';
  if (rawUnit === 'sm' || rawUnit === 'cm' || rawUnit === 'santimetr') return cyrl ? 'см' : 'sm';
  if (!Number.isInteger(a) || !Number.isInteger(b) || Math.max(a, b) <= 10) {
    return cyrl ? 'м' : 'm';
  }
  return cyrl ? 'см' : 'sm';
}

function extractDimensions(
  latin: string,
  outputScript: UzbekScript
): { dimensions: string; stripped: string } {
  const prepared = replaceUzbekDimensionWords(latin);

  const labeledMatch =
    /(?:eni|shirina)\s*(\d+(?:[.,]\d+)?)\s*(?:metr|m|santimetr|sm|cm)?[,;\s]+(?:balandligi|bo'yi|boyi|uzunligi|visota|dlina)\s*(\d+(?:[.,]\d+)?)\s*(metr|m|santimetr|sm|cm)?/i.exec(
      prepared
    );
  if (labeledMatch) {
    const a = labeledMatch[1].replace(',', '.');
    const b = labeledMatch[2].replace(',', '.');
    const unitRaw = (labeledMatch[3] || '').toLowerCase();
    const unit = resolveDimensionUnit(Number(a), Number(b), unitRaw, outputScript);
    return {
      dimensions: `${a} x ${b} ${unit}`,
      stripped: prepared.replace(labeledMatch[0], ' '),
    };
  }

  const pairRegex =
    /(\d+(?:[.,]\d+)?)\s*(metr|m|santimetr|sm|cm)?\s*(?:ga|x|×|\*|na)\s*(\d+(?:[.,]\d+)?)\s*(metr|m|santimetr|sm|cm)?/i;
  const pairMatch = pairRegex.exec(prepared);
  if (pairMatch) {
    const a = pairMatch[1].replace(',', '.');
    const b = pairMatch[3].replace(',', '.');
    const unitRaw = (pairMatch[4] || pairMatch[2] || '').toLowerCase();
    const unit = resolveDimensionUnit(Number(a), Number(b), unitRaw, outputScript);
    return {
      dimensions: `${a} x ${b} ${unit}`,
      stripped: prepared.replace(pairMatch[0], ' '),
    };
  }

  return { dimensions: '', stripped: prepared };
}

const SIDE_LATN_CAP: Record<string, string> = {
  "o'ng": "O'ng",
  chap: 'Chap',
  tepa: 'Tepa',
  past: 'Past',
  old: 'Old',
  orqa: 'Orqa',
  "o'rta": "O'rta",
};

const SIDE_CYRL_CAP: Record<string, string> = {
  "o'ng": 'Ўнг',
  chap: 'Чап',
  tepa: 'Тепа',
  past: 'Паст',
  old: 'Олд',
  orqa: 'Орқа',
  "o'rta": 'Ўрта',
};

function normalizeSideValue(rawSide: string, outputScript: UzbekScript): string {
  let side = rawSide.toLowerCase();
  if (side === 'ong' || side === 'sprava' || side === 'pravo') side = "o'ng";
  if (side === 'sleva' || side === 'levo') side = 'chap';
  if (side === 'sverxu' || side === 'sverhu') side = 'tepa';
  if (side === 'szadi') side = 'orqa';
  if (side === 'orta') side = "o'rta";
  if (outputScript === 'cyrillic') {
    return SIDE_CYRL_CAP[side] ?? latinToUzbekCyrillic(side);
  }
  return SIDE_LATN_CAP[side] ?? side;
}

interface TechnicalFields {
  obratka: string;
  podacha: string;
  tent: string;
  extraDescription: string;
}

function extractTechnicalFields(rawOriginal: string, outputScript: UzbekScript): TechnicalFields {
  const normalized = normalizeApostrophes(rawOriginal);
  const latin = toSearchLatin(normalized);
  const cyrl = outputScript === 'cyrillic';

  const sidePattern =
    "(o'ng|ong|chap|tepa|past|old|orqa|o'rta|orta|sprava|sleva|pravo|levo|sverxu|sverhu|szadi)(?:\\s+(?:tomon\\w*|taraf\\w*))?";

  const obratkaMatch = new RegExp(`\\bobratka\\w*\\s+(?:[-:]\\s*)?${sidePattern}`, 'i').exec(latin);
  const podachaMatch = new RegExp(`\\bpodacha\\w*\\s+(?:[-:]\\s*)?${sidePattern}`, 'i').exec(latin);
  const tentMatch = new RegExp(`\\b(?:tent|ten)\\w*\\s+(?:[-:]\\s*)?${sidePattern}`, 'i').exec(latin);

  const extraFound: string[] = [];
  const extraRules: Array<{ labelLatn: string; labelCyrl: string; regex: RegExp }> = [
    {
      labelLatn: 'Eshikchasi',
      labelCyrl: 'Эшикчаси',
      regex: new RegExp(`\\b(?:eshikcha|kalitka)\\w*\\s+${sidePattern}`, 'i'),
    },
    {
      labelLatn: "Mo'ri",
      labelCyrl: 'Мўри',
      regex: new RegExp(`\\b(?:mori|mo'ri|d[iy]moxod|truba)\\w*\\s+${sidePattern}`, 'i'),
    },
  ];

  for (const rule of extraRules) {
    const match = rule.regex.exec(latin);
    if (match) {
      const sideLabel = normalizeSideValue(match[1], outputScript).toLowerCase();
      const suffix = cyrl
        ? /taraf/i.test(match[0])
          ? 'тарафда'
          : 'томонда'
        : /taraf/i.test(match[0])
          ? 'tarafda'
          : 'tomonda';
      extraFound.push(`${cyrl ? rule.labelCyrl : rule.labelLatn} ${sideLabel} ${suffix}`);
    }
  }

  return {
    obratka: obratkaMatch ? normalizeSideValue(obratkaMatch[1], outputScript) : '',
    podacha: podachaMatch ? normalizeSideValue(podachaMatch[1], outputScript) : '',
    tent: tentMatch ? normalizeSideValue(tentMatch[1], outputScript) : '',
    extraDescription: extraFound.join(', '),
  };
}

const UZ_NUMBER_WORDS: Record<string, number> = {
  bitta: 1,
  bir: 1,
  ikkita: 2,
  ikki: 2,
  uchta: 3,
  uch: 3,
  "to'rtta": 4,
  tortta: 4,
  "to'rt": 4,
  tort: 4,
  beshta: 5,
  besh: 5,
  oltita: 6,
  olti: 6,
  yettita: 7,
  yetti: 7,
  ettita: 7,
  etti: 7,
  sakkizta: 8,
  sakkiz: 8,
  "to'qqizta": 9,
  toqqizta: 9,
  "to'qqiz": 9,
  toqqiz: 9,
  "o'nta": 10,
  onta: 10,
  "o'n": 10,
  on: 10,
};

function extractQuantity(latinWithoutDimPhoneMoney: string): number | undefined {
  const digitUnit = /\b(\d{1,3})\s*(?:ta|dona|shtuk|sht|komplekt|juft)\b/i.exec(
    latinWithoutDimPhoneMoney
  );
  if (digitUnit) {
    const val = Number(digitUnit[1]);
    if (val >= 1 && val <= 500) return val;
  }

  const spokenTa =
    /\b(bitta|ikkita|uchta|to'rtta|tortta|beshta|oltita|yettita|ettita|sakkizta|to'qqizta|toqqizta|o'nta|onta)\b/i.exec(
      latinWithoutDimPhoneMoney
    );
  if (spokenTa) {
    const val = UZ_NUMBER_WORDS[spokenTa[1].toLowerCase()];
    if (val) return val;
  }

  const spokenWithUnit =
    /\b(bir|ikki|uch|to'rt|tort|besh|olti|yetti|etti|sakkiz|to'qqiz|toqqiz|o'n)\s+(?:ta|dona|sht|pechka|panjara|reshotka|reshyotka|darvoza|naves|eshik|zabor)\b/i.exec(
      latinWithoutDimPhoneMoney
    );
  if (spokenWithUnit) {
    const val = UZ_NUMBER_WORDS[spokenWithUnit[1].toLowerCase()];
    if (val) return val;
  }

  return undefined;
}

interface MoneyToken {
  amount: number;
  start: number;
  end: number;
  contextBefore: string;
  contextAfter: string;
}

function parseSpokenMoney(latin: string): {
  totalPrice: number | null | undefined;
  prepayment: number | undefined;
  stripped: string;
} {
  const prepared = latin
    .replace(/\b(\d+)\s+yarim\s*(million|mln)\b/gi, '$1.5 $2')
    .replace(/\byarim\s*(million|mln)\b/gi, '0.5 $1');

  const moneyRegex =
    /(?:(\d+(?:[.,]\d+)?)\s*(?:million|mln)(?:\s*(\d{1,3})\s*(?:ming|tis\w*|k))?)|(?:(\d+(?:[.,]\d+)?)\s*(?:ming|tis\w*|k)(?:\s*so'?m|\s*sum)?)|(\d{1,3}(?:[\s.,]\d{3})+)(?:\s*(?:so'?m|sum))?|(\d{5,9})\s*(?:so'?m|sum)?/gi;

  const tokens: MoneyToken[] = [];
  let match: RegExpExecArray | null;
  while ((match = moneyRegex.exec(prepared)) !== null) {
    let amount = 0;
    if (match[1]) {
      const mln = Number(match[1].replace(',', '.'));
      const extraMing = match[2] ? Number(match[2]) : 0;
      amount = Math.round(mln * 1_000_000 + extraMing * 1_000);
    } else if (match[3]) {
      const ming = Number(match[3].replace(',', '.'));
      amount = Math.round(ming * 1_000);
    } else if (match[4]) {
      amount = Number(match[4].replace(/[\s.,]/g, ''));
    } else if (match[5]) {
      amount = Number(match[5]);
    }

    if (amount >= 10_000) {
      const start = match.index;
      const end = start + match[0].length;
      const contextBefore = prepared.slice(Math.max(0, start - 28), start).toLowerCase();
      const contextAfter = prepared.slice(end, Math.min(prepared.length, end + 28)).toLowerCase();
      tokens.push({ amount, start, end, contextBefore, contextAfter });
    }
  }

  if (tokens.length === 0) {
    return { totalPrice: undefined, prepayment: undefined, stripped: latin };
  }

  const prepayKeyword =
    /\b(zaklad|zaklat|avans|oldindan|predoplata|tashlab\s*ketdi|berib\s*ketdi|berdi|qoldirdi|topshirdi)\b/i;
  const totalKeyword = /\b(narxi|narx|jami|hammasi|itogo|bo'ldi|boldi|kelishdik|summa|stoit)\b/i;

  let prepayment: number | undefined;
  let totalPrice: number | null | undefined;
  const usedAsPrepay = new Set<number>();

  tokens.forEach((tok, idx) => {
    const nearPrepayAfter = prepayKeyword.test(tok.contextAfter.split(/[,;.]/)[0] ?? '');
    const nearPrepayBefore = prepayKeyword.test(tok.contextBefore.split(/[,;.]/).pop() ?? '');
    const explicitlyTotalBefore = totalKeyword.test(tok.contextBefore.split(/[,;.]/).pop() ?? '');

    if ((nearPrepayAfter || nearPrepayBefore) && !explicitlyTotalBefore && prepayment === undefined) {
      prepayment = tok.amount;
      usedAsPrepay.add(idx);
    }
  });

  const totalCandidates = tokens.filter((_, idx) => !usedAsPrepay.has(idx));
  if (totalCandidates.length > 0) {
    const explicit = totalCandidates.find((tok) =>
      totalKeyword.test(tok.contextBefore.split(/[,;.]/).pop() ?? '')
    );
    totalPrice = explicit
      ? explicit.amount
      : Math.max(...totalCandidates.map((t) => t.amount));
  }

  let stripped = prepared;
  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const tok = tokens[i];
    stripped = `${stripped.slice(0, tok.start)} ${stripped.slice(tok.end)}`;
  }

  return { totalPrice, prepayment, stripped };
}

const WEEKDAYS: Array<{ index: number; patterns: RegExp[] }> = [
  { index: 0, patterns: [/\byakshanba\w*\b/i, /\bvoskresen\w*\b/i] },
  { index: 1, patterns: [/\bdushanba\w*\b/i, /\bponedelnik\w*\b/i] },
  { index: 2, patterns: [/\bseshanba\w*\b/i, /\bvtornik\w*\b/i] },
  { index: 3, patterns: [/\bchorshanba\w*\b/i, /\bsred[auy]\b/i] },
  { index: 4, patterns: [/\bpayshanba\w*\b/i, /\bchetverg\w*\b/i] },
  { index: 5, patterns: [/\bjuma\w*\b/i, /\bpyatnits\w*\b/i] },
  { index: 6, patterns: [/\bshanba\w*\b/i, /\bsubbot\w*\b/i] },
];

const MONTH_MAP: Record<string, number> = {
  yanvar: 0,
  fevral: 1,
  mart: 2,
  aprel: 3,
  may: 4,
  iyun: 5,
  iyul: 6,
  avgust: 7,
  sentyabr: 8,
  oktyabr: 9,
  noyabr: 10,
  dekabr: 11,
  yanvarya: 0,
  fevralya: 1,
  marta: 2,
  aprelya: 3,
  maya: 4,
  iyunya: 5,
  iyulya: 6,
  avgusta: 7,
  sentyabrya: 8,
  oktyabrya: 9,
  noyabrya: 10,
  dekabrya: 11,
};

function extractDueDate(latin: string, referenceDate: Date): string | null | undefined {
  if (/\b(bugun|segodnya)\b/i.test(latin)) {
    return addDaysToDateKey(referenceDate, 0);
  }
  if (/\b(ertaga|zavtra)\b/i.test(latin)) {
    return addDaysToDateKey(referenceDate, 1);
  }
  if (/\b(indin|indinga|indindan|poslezavtra)\b/i.test(latin)) {
    return addDaysToDateKey(referenceDate, 2);
  }
  const inDays = /\b(\d{1,2})\s*(?:kundan\s*keyin|kunda|kunga|dney|dnya)\b/i.exec(latin);
  if (inDays) {
    const n = Number(inDays[1]);
    if (n >= 1 && n <= 90) return addDaysToDateKey(referenceDate, n);
  }
  if (/\b(bir\s*hafta\w*|keyingi\s*hafta\w*|cherez\s*nedelyu)\b/i.test(latin)) {
    return addDaysToDateKey(referenceDate, 7);
  }

  for (const wd of WEEKDAYS) {
    if (wd.patterns.some((re) => re.test(latin))) {
      const current = referenceDate.getDay();
      let delta = wd.index - current;
      if (delta <= 0) delta += 7;
      return addDaysToDateKey(referenceDate, delta);
    }
  }

  const namedMonth = /\b(\d{1,2})[-\s]*(?:inchi\s*)?([a-z']+)\b/i.exec(latin);
  if (namedMonth) {
    const day = Number(namedMonth[1]);
    const monthKey = namedMonth[2].toLowerCase().replace(/'/g, '');
    const monthIdx = Object.entries(MONTH_MAP).find(([k]) => monthKey.startsWith(k))?.[1];
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      let year = referenceDate.getFullYear();
      const candidate = new Date(year, monthIdx, day);
      if (candidate.getTime() < referenceDate.getTime() - 86_400_000) {
        year += 1;
      }
      const resolved = new Date(year, monthIdx, day);
      return addDaysToDateKey(resolved, 0);
    }
  }

  const numericDate = /\b(\d{1,2})\.(\d{1,2})\b/.exec(latin);
  if (numericDate) {
    const day = Number(numericDate[1]);
    const monthIdx = Number(numericDate[2]) - 1;
    if (day >= 1 && day <= 31 && monthIdx >= 0 && monthIdx <= 11) {
      let year = referenceDate.getFullYear();
      const candidate = new Date(year, monthIdx, day);
      if (candidate.getTime() < referenceDate.getTime() - 86_400_000) {
        year += 1;
      }
      const resolved = new Date(year, monthIdx, day);
      return addDaysToDateKey(resolved, 0);
    }
  }

  return undefined;
}

const IGNORED_NAMES = new Set([
  'pechka',
  'panjara',
  'reshotka',
  'reshetka',
  'reshyotka',
  'darvoza',
  'naves',
  'eshik',
  'zabor',
  'obratkasi',
  'podachasi',
  'narxi',
  'jami',
  'zaklad',
  'avans',
  'manzil',
  'telefon',
  'bugun',
  'ertaga',
  'indin',
  'indinga',
  'bitta',
  'ikkita',
  'uchta',
  'deraza',
  'katta',
  'kichik',
]);

function extractClientName(rawOriginal: string, outputScript: UzbekScript): string {
  const normalized = normalizeApostrophes(rawOriginal);

  const honorific =
    /([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ][A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ']{2,})\s+(aka|opa|uka|singil|amaki|xola|tog'a|ака|опа|ука|сингил|амаки|хола|тоға)/i.exec(
      normalized
    );
  if (honorific) {
    const rawFirst = honorific[1];
    const clean = toSearchLatin(rawFirst);
    if (!IGNORED_NAMES.has(clean)) {
      const cap = rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1);
      const formatted = `${cap} ${honorific[2].toLowerCase()}`;
      return outputScript === 'cyrillic' && !hasCyrillic(formatted)
        ? latinToUzbekCyrillic(formatted)
        : formatted;
    }
  }

  const keywordBefore =
    /(?:mijoz|klient|zakazchik|клиент|мижоз)\s+([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ][A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ']{2,})/i.exec(
      normalized
    );
  if (keywordBefore) {
    const name = keywordBefore[1];
    const cap = name.charAt(0).toUpperCase() + name.slice(1);
    return outputScript === 'cyrillic' && !hasCyrillic(cap) ? latinToUzbekCyrillic(cap) : cap;
  }

  const forPattern =
    /([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ][A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ']{2,})\s+(?:uchun|buyurtma\s*berdi|учун|буюртма\s*берди)/i.exec(
      normalized
    );
  if (forPattern && !IGNORED_NAMES.has(toSearchLatin(forPattern[1]))) {
    const name = forPattern[1];
    const cap = name.charAt(0).toUpperCase() + name.slice(1);
    return outputScript === 'cyrillic' && !hasCyrillic(cap) ? latinToUzbekCyrillic(cap) : cap;
  }

  return '';
}

function extractAddress(rawOriginal: string, outputScript: UzbekScript): string {
  const normalized = normalizeApostrophes(rawOriginal);
  const explicit =
    /(?:manzil|adres|адрес|манзил)[:\s]+([^.;\n,]+(?:,\s*(?:ko'cha|кўча|dom|дом|uy|уй|kv|кв|kvartira|квартира)[^.;\n,]*)?)/i.exec(
      normalized
    );
  if (explicit) {
    const addr = explicit[1].trim();
    return outputScript === 'cyrillic' && !hasCyrillic(addr) ? latinToUzbekCyrillic(addr) : addr;
  }

  const neighborhood =
    /([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ0-9'-]+(?:\s+[A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ0-9'-]+)?\s+(?:mahalla|маҳалла|махалла|tuman|туман|kvartal|квартал|mavze|мавзе))/i.exec(
      normalized
    );
  if (neighborhood) {
    const addr = neighborhood[1].trim();
    return outputScript === 'cyrillic' && !hasCyrillic(addr) ? latinToUzbekCyrillic(addr) : addr;
  }

  return '';
}

export function parseUzbekOrderText(
  rawText: string,
  referenceDate: Date = new Date(),
  outputScript: UzbekScript = 'cyrillic'
): ParsedOrderDraft {
  const cleanedRaw = normalizeApostrophes(rawText);
  if (!cleanedRaw) {
    return { rawTranscript: '' };
  }

  const latin = toSearchLatin(cleanedRaw);
  const { category, title } = detectCategoryAndTitle(latin, outputScript);
  const { phone, stripped: afterPhone } = extractPhone(cleanedRaw);
  const afterPhoneLatin = toSearchLatin(afterPhone);
  const { dimensions, stripped: afterDim } = extractDimensions(afterPhoneLatin, outputScript);
  const { totalPrice, prepayment, stripped: afterMoney } = parseSpokenMoney(afterDim);
  const quantity = extractQuantity(afterMoney);
  const tech = extractTechnicalFields(cleanedRaw, outputScript);
  const clientName = extractClientName(cleanedRaw, outputScript);
  const address = extractAddress(cleanedRaw, outputScript);
  const dueDate = extractDueDate(latin, referenceDate);

  const outputTranscript =
    outputScript === 'cyrillic' && !hasCyrillic(cleanedRaw)
      ? latinToUzbekCyrillic(cleanedRaw)
      : cleanedRaw;

  const draft: ParsedOrderDraft = {
    category,
    rawTranscript: outputTranscript,
  };

  if (title) draft.title = title;
  if (dimensions) draft.dimensions = dimensions;
  if (tech.obratka) draft.obratka = tech.obratka;
  if (tech.podacha) draft.podacha = tech.podacha;
  if (tech.tent) draft.tent = tech.tent;
  if (tech.extraDescription) draft.description = tech.extraDescription;
  if (quantity !== undefined) draft.quantity = quantity;
  if (clientName) draft.clientName = clientName;
  if (phone) draft.clientPhone = phone;
  if (address) draft.address = address;
  if (totalPrice !== undefined) draft.totalPrice = totalPrice;
  if (prepayment !== undefined) draft.prepayment = prepayment;
  if (dueDate !== undefined) draft.dueDate = dueDate;

  return draft;
}
