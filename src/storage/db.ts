import type { AudioClipRecord, Order } from '../types/order';

const DB_NAME = 'temirdaftar-db';
const DB_VERSION = 1;
const ORDERS_STORE = 'orders';
const AUDIO_STORE = 'audioBlobs';
const FALLBACK_ORDERS_KEY = 'temirdaftar_orders_fallback_v1';

interface StoredAudioRecord {
  id: string;
  bytes?: ArrayBuffer;
  blob?: Blob;
  mimeType: string;
  durationSec: number;
  createdAt: string;
}

function readFallbackOrders(): Order[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(FALLBACK_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackOrders(orders: Order[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FALLBACK_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

async function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  if (typeof FileReader !== 'undefined') {
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result instanceof ArrayBuffer) {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read audio bytes'));
        }
      };
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read audio bytes'));
      reader.readAsArrayBuffer(blob);
    });
  }
  return new ArrayBuffer(0);
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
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
  try {
    const db = await openDb();
    try {
      const idbOrders = await new Promise<Order[]>((resolve, reject) => {
        const tx = db.transaction(ORDERS_STORE, 'readonly');
        const store = tx.objectStore(ORDERS_STORE);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as Order[]) || []);
        req.onerror = () => reject(req.error ?? new Error('Failed to load orders'));
      });

      const fallback = readFallbackOrders();
      if (fallback.length === 0) return idbOrders;

      // Merge any orders saved during an IndexedDB outage without losing newer edits
      const byId = new Map<string, Order>();
      for (const item of fallback) byId.set(item.id, item);
      for (const item of idbOrders) byId.set(item.id, item);
      return Array.from(byId.values());
    } finally {
      db.close();
    }
  } catch {
    return readFallbackOrders();
  }
}

export async function saveOrder(order: Order): Promise<Order> {
  try {
    const db = await openDb();
    try {
      const tx = db.transaction(ORDERS_STORE, 'readwrite');
      tx.objectStore(ORDERS_STORE).put(order);
      await waitTx(tx);
    } finally {
      db.close();
    }
  } catch {
    const existing = readFallbackOrders();
    const next = existing.filter((o) => o.id !== order.id);
    next.push(order);
    writeFallbackOrders(next);
  }
  return order;
}

export async function deleteOrder(id: string): Promise<void> {
  const fallback = readFallbackOrders();
  if (fallback.some((o) => o.id === id)) {
    writeFallbackOrders(fallback.filter((o) => o.id !== id));
  }

  try {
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
  } catch {
    // Fallback copy already removed above
  }
}

export async function clearAllOrders(): Promise<void> {
  writeFallbackOrders([]);
  try {
    const db = await openDb();
    try {
      const tx = db.transaction([ORDERS_STORE, AUDIO_STORE], 'readwrite');
      tx.objectStore(ORDERS_STORE).clear();
      tx.objectStore(AUDIO_STORE).clear();
      await waitTx(tx);
    } finally {
      db.close();
    }
  } catch {
    // Fallback already cleared
  }
}

export async function saveAudioBlob(record: AudioClipRecord): Promise<AudioClipRecord> {
  // Store raw ArrayBuffer instead of Blob for 100% reliability on Android System WebView
  const bytes = await blobToArrayBuffer(record.blob);
  const stored: StoredAudioRecord = {
    id: record.id,
    bytes,
    mimeType: record.mimeType || record.blob.type || 'audio/webm',
    durationSec: record.durationSec,
    createdAt: record.createdAt,
  };

  const db = await openDb();
  try {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).put(stored);
    await waitTx(tx);
    return record;
  } finally {
    db.close();
  }
}

export async function getAudioBlob(id: string): Promise<AudioClipRecord | null> {
  try {
    const db = await openDb();
    try {
      const raw = await new Promise<StoredAudioRecord | undefined>((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).get(id);
        req.onsuccess = () => resolve(req.result as StoredAudioRecord | undefined);
        req.onerror = () => reject(req.error ?? new Error('Failed to load audio clip'));
      });
      if (!raw) return null;

      const mimeType = raw.mimeType || 'audio/webm';
      let blob: Blob;
      if (raw.bytes) {
        blob = new Blob([raw.bytes], { type: mimeType });
      } else if (raw.blob instanceof Blob) {
        blob = raw.blob;
      } else {
        return null;
      }

      return {
        id: raw.id,
        blob,
        mimeType,
        durationSec: raw.durationSec,
        createdAt: raw.createdAt,
      };
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(id: string): Promise<void> {
  try {
    const db = await openDb();
    try {
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      tx.objectStore(AUDIO_STORE).delete(id);
      await waitTx(tx);
    } finally {
      db.close();
    }
  } catch {
    // Non-fatal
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

  const normalized: Order[] = validOrders.map((order) => ({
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
  }));

  try {
    const db = await openDb();
    try {
      const tx = db.transaction(ORDERS_STORE, 'readwrite');
      const store = tx.objectStore(ORDERS_STORE);
      for (const order of normalized) {
        store.put(order);
      }
      await waitTx(tx);
    } finally {
      db.close();
    }
  } catch {
    const existing = readFallbackOrders();
    const byId = new Map<string, Order>();
    for (const o of existing) byId.set(o.id, o);
    for (const o of normalized) byId.set(o.id, o);
    writeFallbackOrders(Array.from(byId.values()));
  }

  return normalized.length;
}
