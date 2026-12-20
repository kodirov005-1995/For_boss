import { describe, expect, it } from 'vitest';
import { parseUzbekOrderText } from '../uzbekParser';
import { formatDailyOrdersCsv } from '../../utils/format';
import type { Order } from '../../types/order';

// Fixed Wednesday reference date: 2026-12-16
const REF_DATE = new Date(2026, 11, 16, 10, 0, 0);

describe('parseUzbekOrderText', () => {
  it('extracts dedicated obratka, podacha, and tent fields in Cyrillic from Cyrillic input', () => {
    const res = parseUzbekOrderText(
      'Печка 26 га 36, обраткаси ўнг томонда, подачаси чап томонда, тент ўнг тарафда',
      REF_DATE,
      'cyrillic'
    );
    expect(res.category).toBe('pechka');
    expect(res.title).toBe('Печка');
    expect(res.dimensions).toBe('26 x 36 см');
    expect(res.obratka).toBe('Ўнг');
    expect(res.podacha).toBe('Чап');
    expect(res.tent).toBe('Ўнг');
    // Must NOT dump obratka/podacha/tent into description notes!
    expect(res.description).toBeUndefined();
  });

  it('transliterates Latin dictation into dedicated Cyrillic fields by default', () => {
    const res = parseUzbekOrderText(
      "Pechka 26 ga 36, obratkasi o'ng tomonda, podachasi chap tomonda, tent o'ng tarafda, Akmal aka 90 123 45 67, 500 ming zaklad",
      REF_DATE
    );
    expect(res.title).toBe('Печка');
    expect(res.dimensions).toBe('26 x 36 см');
    expect(res.obratka).toBe('Ўнг');
    expect(res.podacha).toBe('Чап');
    expect(res.tent).toBe('Ўнг');
    expect(res.clientName).toBe('Акмал ака');
    expect(res.clientPhone).toBe('+998 90 123 45 67');
    expect(res.prepayment).toBe(500_000);
  });

  it('keeps Latin output when outputScript is explicitly latin', () => {
    const res = parseUzbekOrderText(
      "Ikkita pechka 80 ga 60, obratkasi o'ng tomonda, Akmal aka, 90 123 45 67, narxi 3 million 200 ming so'm, 1 million zaklad berdi, juma kunga.",
      REF_DATE,
      'latin'
    );
    expect(res.category).toBe('pechka');
    expect(res.title).toBe('Pechka');
    expect(res.quantity).toBe(2);
    expect(res.dimensions).toBe('80 x 60 sm');
    expect(res.obratka).toBe("O'ng");
    expect(res.clientName).toBe('Akmal aka');
    expect(res.totalPrice).toBe(3_200_000);
    expect(res.prepayment).toBe(1_000_000);
    expect(res.dueDate).toBe('2026-12-18');
  });

  it('parses Uzbek Cyrillic panjara order with еттита (7)', () => {
    const res = parseUzbekOrderText(
      'Еттита дераза панжараси 150 га 120 см, Дилшод опа, 93-555-12-34, жами 2 миллион 400 минг сўм, 800 минг аванс, эртага.',
      REF_DATE,
      'cyrillic'
    );
    expect(res.category).toBe('panjara');
    expect(res.title).toBe('Дераза панжараси');
    expect(res.quantity).toBe(7);
    expect(res.dimensions).toBe('150 x 120 см');
    expect(res.clientName).toBe('Дилшод опа');
    expect(res.clientPhone).toBe('+998 93 555 12 34');
    expect(res.totalPrice).toBe(2_400_000);
    expect(res.prepayment).toBe(800_000);
    expect(res.dueDate).toBe('2026-12-17');
  });

  it('parses Uzbek Cyrillic reshotka (решётка) word properly', () => {
    const res = parseUzbekOrderText(
      'Тўртта дераза решётка 150 га 120 см, Дилшод опа, 93 555 12 34',
      REF_DATE,
      'cyrillic'
    );
    expect(res.category).toBe('panjara');
    expect(res.quantity).toBe(4);
  });

  it('parses darvoza with yarim million and address', () => {
    const res = parseUzbekOrderText(
      'Bitta katta darvoza 3.5 ga 2.5 metr, Rustam aka uchun, telefon +998998887766, manzil Sergeli mahalla. Narxi 6 yarim million, 2 million zaklad, indinga.',
      REF_DATE,
      'latin'
    );
    expect(res.category).toBe('darvoza');
    expect(res.quantity).toBe(1);
    expect(res.dimensions).toBe('3.5 x 2.5 m');
    expect(res.clientName).toBe('Rustam aka');
    expect(res.clientPhone).toBe('+998 99 888 77 66');
    expect(res.address).toContain('Sergeli');
    expect(res.totalPrice).toBe(6_500_000);
    expect(res.prepayment).toBe(2_000_000);
    expect(res.dueDate).toBe('2026-12-18');
  });

  it('parses naves with labeled dimensions and bugun deadline', () => {
    const res = parseUzbekOrderText(
      "Naves eni 4 metr balandligi 3 metr, 850 ming so'm, bugun.",
      REF_DATE,
      'latin'
    );
    expect(res.category).toBe('naves');
    expect(res.dimensions).toBe('4 x 3 m');
    expect(res.totalPrice).toBe(850_000);
    expect(res.dueDate).toBe('2026-12-16');
  });

  it('handles empty input gracefully', () => {
    expect(parseUzbekOrderText('   ', REF_DATE).rawTranscript).toBe('');
  });
});

describe('formatDailyOrdersCsv', () => {
  it('generates UTF-8 BOM semicolon CSV with dedicated obratka, podacha, tent columns', () => {
    const sample: Order = {
      id: '1',
      orderNumber: '#101',
      category: 'pechka',
      title: 'Печка',
      description: '',
      dimensions: '26 x 36 см',
      quantity: 1,
      obratka: 'Ўнг',
      podacha: 'Чап',
      tent: 'Ўнг',
      clientName: 'Акмал ака',
      clientPhone: '+998 90 123 45 67',
      address: '',
      totalPrice: null,
      prepayment: 500_000,
      dueDate: null,
      status: 'new',
      notes: 'Қалин листдан',
      rawTranscript: '',
      audioId: null,
      audioDurationSec: null,
      transcriptionStatus: 'done',
      transcriptionError: null,
      createdAt: '2026-12-19T10:15:00.000Z',
      updatedAt: '2026-12-19T10:15:00.000Z',
    };

    const csv = formatDailyOrdersCsv('2026-12-19', [sample], 'uz_cyrl');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Обратка;Подача;ТЭН');
    expect(csv).toContain('Печка;26 x 36 см;1;Ўнг;Чап;Ўнг;Акмал ака;+998 90 123 45 67;500000;Қалин листдан');
    expect(csv).toContain('Жами;');
  });
});
