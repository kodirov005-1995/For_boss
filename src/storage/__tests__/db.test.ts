import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllOrders,
  deleteOrder,
  exportOrdersJson,
  getAllOrders,
  getAudioBlob,
  getNextOrderNumber,
  importOrdersJson,
  saveAudioBlob,
  saveOrder,
} from '../db';
import type { Order } from '../../types/order';

function makeOrder(overrides: Partial<Order> = {}): Order {
  const now = new Date().toISOString();
  return {
    id: overrides.id ?? 'ord-1',
    orderNumber: overrides.orderNumber ?? '#101',
    category: 'pechka',
    title: 'Pechka',
    description: "Obratkasi o'ng tomonda",
    dimensions: '26 x 36 sm',
    quantity: 1,
    clientName: 'Akmal aka',
    clientPhone: '+998 90 123 45 67',
    address: '',
    totalPrice: 1_800_000,
    prepayment: 500_000,
    dueDate: '2026-12-20',
    status: 'new',
    notes: '',
    rawTranscript: "Pechka 26 ga 36, obratkasi o'ng tomonda",
    audioId: null,
    audioDurationSec: null,
    transcriptionStatus: 'done',
    transcriptionError: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('IndexedDB storage', () => {
  beforeEach(async () => {
    await clearAllOrders();
  });

  it('saves, lists, and deletes orders alongside audio blobs', async () => {
    await saveAudioBlob({
      id: 'aud-1',
      blob: new Blob(['voice-data'], { type: 'audio/webm' }),
      mimeType: 'audio/webm',
      durationSec: 6,
      createdAt: new Date().toISOString(),
    });
    const order = makeOrder({ id: 'ord-a', audioId: 'aud-1', audioDurationSec: 6 });
    await saveOrder(order);

    const all = await getAllOrders();
    expect(all).toHaveLength(1);
    expect(all[0].title).toBe('Pechka');

    const audio = await getAudioBlob('aud-1');
    expect(audio).not.toBeNull();
    expect(audio?.durationSec).toBe(6);
    expect(audio?.blob.size).toBeGreaterThan(0);
    expect(audio?.mimeType).toBe('audio/webm');

    await deleteOrder('ord-a');
    expect(await getAllOrders()).toHaveLength(0);
    expect(await getAudioBlob('aud-1')).toBeNull();
  });

  it('generates sequential order numbers', () => {
    expect(getNextOrderNumber([])).toBe('#101');
    expect(
      getNextOrderNumber([makeOrder({ orderNumber: '#101' }), makeOrder({ id: '2', orderNumber: '#109' })])
    ).toBe('#110');
  });

  it('exports and imports orders JSON backup cleanly', async () => {
    await saveOrder(makeOrder({ id: 'exp-1', orderNumber: '#101', title: 'Pechka' }));
    await saveOrder(makeOrder({ id: 'exp-2', orderNumber: '#102', title: 'Darvoza' }));

    const backup = await exportOrdersJson();
    await clearAllOrders();
    expect(await getAllOrders()).toHaveLength(0);

    const count = await importOrdersJson(backup);
    expect(count).toBe(2);
    const restored = await getAllOrders();
    expect(restored.map((o) => o.title).sort()).toEqual(['Darvoza', 'Pechka']);
  });
});
