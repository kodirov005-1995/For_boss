import type { AudioClipRecord, Order } from '../types/order';

const DB_NAME = 'temirdaftar-db';
const DB_VERSION = 1;
const ORDERS_STORE = 'orders';
const AUDIO_STORE = 'audioBlobs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ORDERS_STORE)) {
        db.createObjectStore(ORDERS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

function waitTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export async function getAllOrders(): Promise<Order[]> {
  const db = await openDb();
  try {
    return await new Promise<Order[]>((resolve, reject) => {
      const tx = db.transaction(ORDERS_STORE, 'readonly');
      const store = tx.objectStore(ORDERS_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as Order[]) || []);
      req.onerror = () => reject(req.error ?? new Error('Failed to load orders'));
    });
  } finally {
    db.close();
  }
}

export async function saveOrder(order: Order): Promise<Order> {
  const db = await openDb();
  try {
    const tx = db.transaction(ORDERS_STORE, 'readwrite');
    tx.objectStore(ORDERS_STORE).put(order);
    await waitTx(tx);
    return order;
  } finally {
    db.close();
  }
}

export async function deleteOrder(id: string): Promise<void> {
  const db = await openDb();
  try {
    const existing = await new Promise<Order | undefined>((resolve, reject) => {
      const tx = db.transaction(ORDERS_STORE, 'readonly');
      const req = tx.objectStore(ORDERS_STORE).get(id);
      req.onsuccess = () => resolve(req.result as Order | undefined);
      req.onerror = () => reject(req.error ?? new Error('Failed to read order before delete'));
    });

    const storeNames = existing?.audioId ? [ORDERS_STORE, AUDIO_STORE] : [ORDERS_STORE];
    const tx = db.transaction(storeNames, 'readwrite');
    tx.objectStore(ORDERS_STORE).delete(id);
    if (existing?.audioId) {
      tx.objectStore(AUDIO_STORE).delete(existing.audioId);
    }
    await waitTx(tx);
  } finally {
    db.close();
  }
}

export async function clearAllOrders(): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction([ORDERS_STORE, AUDIO_STORE], 'readwrite');
    tx.objectStore(ORDERS_STORE).clear();
    tx.objectStore(AUDIO_STORE).clear();
    await waitTx(tx);
  } finally {
    db.close();
  }
}

export async function saveAudioBlob(record: AudioClipRecord): Promise<AudioClipRecord> {
  const db = await openDb();
  try {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).put(record);
    await waitTx(tx);
    return record;
  } finally {
    db.close();
  }
}

export async function getAudioBlob(id: string): Promise<AudioClipRecord | null> {
  const db = await openDb();
  try {
    return await new Promise<AudioClipRecord | null>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readonly');
      const req = tx.objectStore(AUDIO_STORE).get(id);
      req.onsuccess = () => resolve((req.result as AudioClipRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed to load audio clip'));
    });
  } finally {
    db.close();
  }
}

export async function deleteAudioBlob(id: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).delete(id);
    await waitTx(tx);
  } finally {
    db.close();
  }
}

export function getNextOrderNumber(existingOrders: Order[]): string {
  let maxNum = 100;
  for (const order of existingOrders) {
    const match = /(\d+)/.exec(order.orderNumber);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `#${maxNum + 1}`;
}

export function createOrderId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface BackupPayload {
  version: number;
  exportedAt: string;
  orders: Order[];
}

export async function exportOrdersJson(): Promise<string> {
  const orders = await getAllOrders();
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    orders,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importOrdersJson(jsonText: string): Promise<number> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid JSON backup file');
  }

  const rawOrders = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as BackupPayload).orders)
      ? (parsed as BackupPayload).orders
      : null;

  if (!rawOrders) {
    throw new Error('Backup JSON must contain an orders array');
  }

  const validOrders = rawOrders.filter(
    (item): item is Order =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as Order).id === 'string' &&
      typeof (item as Order).title === 'string'
  );

  if (validOrders.length === 0 && rawOrders.length > 0) {
    throw new Error('No valid orders found in backup');
  }

  const db = await openDb();
  try {
    const tx = db.transaction(ORDERS_STORE, 'readwrite');
    const store = tx.objectStore(ORDERS_STORE);
    for (const order of validOrders) {
      store.put({
        ...order,
        orderNumber: order.orderNumber || '#101',
        category: order.category || 'boshqa',
        description: order.description || '',
        dimensions: order.dimensions || '',
        quantity: Number(order.quantity) > 0 ? Number(order.quantity) : 1,
        clientName: order.clientName || '',
        clientPhone: order.clientPhone || '',
        address: order.address || '',
        totalPrice: typeof order.totalPrice === 'number' ? order.totalPrice : null,
        prepayment: typeof order.prepayment === 'number' ? order.prepayment : 0,
        dueDate: order.dueDate ?? null,
        status: order.status || 'new',
        notes: order.notes || '',
        rawTranscript: order.rawTranscript || '',
        audioId: order.audioId ?? null,
        audioDurationSec: order.audioDurationSec ?? null,
        transcriptionStatus: order.transcriptionStatus || 'none',
        transcriptionError: order.transcriptionError ?? null,
        createdAt: order.createdAt || new Date().toISOString(),
        updatedAt: order.updatedAt || new Date().toISOString(),
      });
    }
    await waitTx(tx);
    return validOrders.length;
  } finally {
    db.close();
  }
}
