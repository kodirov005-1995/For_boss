export type OrderCategory =
  | 'pechka'
  | 'panjara'
  | 'darvoza'
  | 'naves'
  | 'eshik'
  | 'zabor'
  | 'boshqa';

export type OrderStatus = 'new' | 'in_progress' | 'ready' | 'delivered';

export type TranscriptionStatus = 'done' | 'pending' | 'failed' | 'none';

export type VoiceProvider = 'openai' | 'gemini' | 'offline';

export type Language = 'uz_cyrl' | 'uz_latn' | 'ru';

export type UzbekScript = 'cyrillic' | 'latin';

export interface Order {
  id: string;
  orderNumber: string;
  category: OrderCategory;
  title: string;
  description: string;
  dimensions: string;
  quantity: number;
  obratka?: string;
  podacha?: string;
  tent?: string;
  clientName: string;
  clientPhone: string;
  address: string;
  totalPrice: number | null;
  prepayment: number;
  dueDate: string | null;
  status: OrderStatus;
  notes: string;
  rawTranscript: string;
  audioId: string | null;
  audioDurationSec: number | null;
  transcriptionStatus: TranscriptionStatus;
  transcriptionError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ParsedOrderDraft {
  category?: OrderCategory;
  title?: string;
  description?: string;
  dimensions?: string;
  quantity?: number;
  obratka?: string;
  podacha?: string;
  tent?: string;
  clientName?: string;
  clientPhone?: string;
  address?: string;
  totalPrice?: number | null;
  prepayment?: number;
  dueDate?: string | null;
  notes?: string;
  rawTranscript: string;
}

export interface AppSettings {
  language: Language;
  provider: VoiceProvider;
  openaiApiKey: string;
  geminiApiKey: string;
}

export interface AudioClipRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  durationSec: number;
  createdAt: string;
}

export type DueUrgency = 'overdue' | 'today' | 'tomorrow' | 'upcoming' | 'none';

export type OrderFilter = 'all' | 'overdue' | 'today_created' | OrderStatus;
