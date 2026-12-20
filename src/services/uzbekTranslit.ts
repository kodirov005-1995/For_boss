export function hasCyrillic(text: string): boolean {
  return /[\u0400-\u04FF]/.test(text);
}

const SINGLE_MAP: Record<string, string> = {
  a: 'а',
  b: 'б',
  c: 'с',
  d: 'д',
  e: 'е',
  f: 'ф',
  g: 'г',
  h: 'ҳ',
  i: 'и',
  j: 'ж',
  k: 'к',
  l: 'л',
  m: 'м',
  n: 'н',
  o: 'о',
  p: 'п',
  q: 'қ',
  r: 'р',
  s: 'с',
  t: 'т',
  u: 'у',
  v: 'в',
  w: 'в',
  x: 'х',
  y: 'й',
  z: 'з',
};

const APOSTROPHE_RE = /['\u2018\u2019\u02BC\u02BB`´]/;

function isLetter(ch: string): boolean {
  return /[A-Za-z]/.test(ch);
}

function isUpper(ch: string): boolean {
  return ch >= 'A' && ch <= 'Z';
}

function matchCase(source: string, target: string): string {
  if (!source) return target;
  if (source.length > 1 && source === source.toUpperCase() && /[A-Z]/.test(source)) {
    return target.toUpperCase();
  }
  if (isUpper(source[0])) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

function translitWord(word: string): string {
  const chars = Array.from(word);
  let out = '';
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i];
    const next = chars[i + 1] ?? '';
    const lower = ch.toLowerCase();
    const nextLower = next.toLowerCase();
    const atWordStart = i === 0;

    // Apostrophe digraphs: o', g'
    if ((lower === 'o' || lower === 'g') && next && APOSTROPHE_RE.test(next)) {
      const target = lower === 'o' ? 'ў' : 'ғ';
      out += matchCase(ch, target);
      i += 2;
      continue;
    }

    // Two-letter digraphs: sh, ch, ya, yo, yu, ts, ye (at word start)
    const pair = lower + nextLower;
    if (pair === 'sh') {
      out += matchCase(ch + next, 'ш');
      i += 2;
      continue;
    }
    if (pair === 'ch') {
      out += matchCase(ch + next, 'ч');
      i += 2;
      continue;
    }
    if (pair === 'ya') {
      out += matchCase(ch + next, 'я');
      i += 2;
      continue;
    }
    if (pair === 'yo') {
      out += matchCase(ch + next, 'ё');
      i += 2;
      continue;
    }
    if (pair === 'yu') {
      out += matchCase(ch + next, 'ю');
      i += 2;
      continue;
    }
    if (pair === 'ts') {
      out += matchCase(ch + next, 'ц');
      i += 2;
      continue;
    }
    if (pair === 'ye' && atWordStart) {
      out += matchCase(ch + next, 'е');
      i += 2;
      continue;
    }

    // Standalone apostrophe inside a word (tutuq belgisi) -> hard sign ъ
    if (APOSTROPHE_RE.test(ch)) {
      const prev = i > 0 ? chars[i - 1] : '';
      if (isLetter(prev) && isLetter(next)) {
        out += isUpper(prev) && isUpper(next) ? 'Ъ' : 'ъ';
      } else {
        out += ch;
      }
      i += 1;
      continue;
    }

    // Word-initial e -> э (mid-word e -> е)
    if (lower === 'e') {
      const target = atWordStart ? 'э' : 'е';
      out += matchCase(ch, target);
      i += 1;
      continue;
    }

    if (SINGLE_MAP[lower]) {
      out += matchCase(ch, SINGLE_MAP[lower]);
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

export function latinToUzbekCyrillic(input: string): string {
  if (!input) return '';
  // Preserve URLs and phone numbers untouched, transliterate Latin words (including apostrophes).
  const tokenRe = /(https?:\/\/\S+)|(\+?\d[\d\s\-()]{5,}\d)|([A-Za-z][A-Za-z'\u2018\u2019\u02BC\u02BB`´]*)/g;
  return input.replace(tokenRe, (match, url?: string, phone?: string, word?: string) => {
    if (url) return url;
    if (phone) return phone;
    if (word) return translitWord(word);
    return match;
  });
}
