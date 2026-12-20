import type {
  AppSettings,
  OrderCategory,
  ParsedOrderDraft,
  UzbekScript,
} from '../types/order';
import { toLocalDateKey } from '../utils/format';
import { parseUzbekOrderText } from './uzbekParser';
import { hasCyrillic, latinToUzbekCyrillic } from './uzbekTranslit';

export interface VoicePipelineResult {
  draft: ParsedOrderDraft;
  usedEngine: 'openai' | 'gemini' | 'offline';
  warning?: string;
}

const VALID_CATEGORIES = new Set<OrderCategory>([
  'pechka',
  'panjara',
  'darvoza',
  'naves',
  'eshik',
  'zabor',
  'boshqa',
]);

const WHISPER_UZBEK_CYRL_PROMPT =
  'Ўзбек тилида металл цехи буюртмаси (кирилл ёзувида ёзинг): печка, панжара, решётка, дарвоза, навес, эшик, забор, ўлчам, 26 га 36, обраткаси ўнг томонда, подачаси чап томонда, тент ўнг тарафда, метр, сантиметр, миллион, минг сўм, заклад, аванс, муддат, эртага, индин, жума, мижоз, ака, опа, телефон +998.';

const WHISPER_UZBEK_LATN_PROMPT =
  "O'zbek tilida metall sexi buyurtmasi (lotin yozuvida yozing): pechka, panjara, reshotka, darvoza, naves, eshik, zabor, o'lcham, 26 ga 36, obratkasi o'ng tomonda, podachasi chap tomonda, tent o'ng tarafda, metr, santimetr, million, ming so'm, zaklad, avans, muddat, ertaga, indin, juma, mijoz, aka, opa, telefon +998.";

function resolveOutputScript(settings: AppSettings): UzbekScript {
  return settings.language === 'uz_latn' ? 'latin' : 'cyrillic';
}

function getFileExtensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('mp4') || lower.includes('m4a')) return 'm4a';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('wav')) return 'wav';
  if (lower.includes('mpeg') || lower.includes('mp3')) return 'mp3';
  return 'webm';
}

function normalizeMimeForGemini(mimeType: string): string {
  const clean = mimeType.split(';')[0].trim().toLowerCase();
  if (clean === 'audio/webm' || clean === 'audio/mp4' || clean === 'audio/ogg' || clean === 'audio/wav') {
    return clean;
  }
  return 'audio/webm';
}

async function blobToBase64(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Failed to encode audio blob'));
      reader.readAsDataURL(blob);
    });
  }
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function buildExtractionPrompt(referenceDate: Date, outputScript: UzbekScript): string {
  const todayIso = toLocalDateKey(referenceDate);
  const weekday = referenceDate.toLocaleDateString('en-US', { weekday: 'long' });
  const scriptRule =
    outputScript === 'cyrillic'
      ? 'Write ALL Uzbek text fields (transcript, title, description, clientName, address, notes) strictly in Uzbek CYRILLIC script (Ўзбекча кирилл, using proper letters ў, қ, ғ, ҳ). Use "см" and "м" in dimensions.'
      : 'Write ALL Uzbek text fields (transcript, title, description, clientName, address, notes) in Uzbek LATIN script. Use "sm" and "m" in dimensions.';

  return [
    'You extract metalwork workshop orders dictated in Uzbek (Cyrillic or Latin) or mixed Uzbek/Russian.',
    scriptRule,
    `Today is ${todayIso} (${weekday}). Resolve relative deadlines (бугун/bugun, эртага/ertaga, индин/indin, жума/juma, etc.) into YYYY-MM-DD.`,
    'Return ONLY valid JSON with these keys:',
    '- transcript: string (exact Uzbek transcript if transcribing audio)',
    '- category: one of "pechka" | "panjara" | "darvoza" | "naves" | "eshik" | "zabor" | "boshqa"',
    outputScript === 'cyrillic'
      ? '- title: short order title in Uzbek Cyrillic (e.g. "Печка", "Дераза панжараси", "Дарвоза")'
      : '- title: short order title in Uzbek Latin (e.g. "Pechka", "Deraza panjarasi", "Darvoza")',
    outputScript === 'cyrillic'
      ? '- dimensions: normalized dimensions string (e.g. "26 x 36 см", "3.5 x 2.5 м") or ""'
      : '- dimensions: normalized dimensions string (e.g. "26 x 36 sm", "3.5 x 2.5 m") or ""',
    outputScript === 'cyrillic'
      ? '- obratka: return pipe side if mentioned, short word in Uzbek Cyrillic (e.g. "Ўнг", "Чап", "Тепа", "Орқа") or ""'
      : '- obratka: return pipe side if mentioned, short word in Uzbek Latin (e.g. "O\'ng", "Chap", "Tepa", "Orqa") or ""',
    outputScript === 'cyrillic'
      ? '- podacha: supply/feed pipe side if mentioned, short word in Uzbek Cyrillic (e.g. "Ўнг", "Чап", "Тепа", "Орқа") or ""'
      : '- podacha: supply/feed pipe side if mentioned, short word in Uzbek Latin (e.g. "O\'ng", "Chap", "Tepa", "Orqa") or ""',
    outputScript === 'cyrillic'
      ? '- tent: heating element (ТЭН/tent) side if mentioned, short word in Uzbek Cyrillic (e.g. "Ўнг", "Чап", "Тепа", "Орқа") or ""'
      : '- tent: heating element (tent) side if mentioned, short word in Uzbek Latin (e.g. "O\'ng", "Chap", "Tepa", "Orqa") or ""',
    outputScript === 'cyrillic'
      ? '- description: other technical details NOT already in obratka/podacha/tent (e.g. pattern, color, sheet thickness) or ""'
      : '- description: other technical details NOT already in obratka/podacha/tent (e.g. pattern, color, sheet thickness) or ""',
    '- quantity: positive integer (default 1)',
    '- clientName: string or ""',
    '- clientPhone: formatted Uzbek phone "+998 XX XXX XX XX" or ""',
    '- address: string or ""',
    '- totalPrice: integer in UZS or null',
    '- prepayment: integer zaklad/avans in UZS (default 0)',
    '- dueDate: "YYYY-MM-DD" or null',
    '- notes: extra workshop notes or ""',
  ].join('\n');
}

function mergeParsedDrafts(
  aiJson: Record<string, unknown>,
  fallback: ParsedOrderDraft,
  transcript: string,
  outputScript: UzbekScript
): ParsedOrderDraft {
  const catRaw = typeof aiJson.category === 'string' ? aiJson.category.toLowerCase() : '';
  const category = VALID_CATEGORIES.has(catRaw as OrderCategory)
    ? (catRaw as OrderCategory)
    : fallback.category;

  const totalPrice =
    typeof aiJson.totalPrice === 'number' && Number.isFinite(aiJson.totalPrice) && aiJson.totalPrice > 0
      ? Math.round(aiJson.totalPrice)
      : fallback.totalPrice;

  const prepayment =
    typeof aiJson.prepayment === 'number' && Number.isFinite(aiJson.prepayment) && aiJson.prepayment >= 0
      ? Math.round(aiJson.prepayment)
      : fallback.prepayment;

  const quantity =
    typeof aiJson.quantity === 'number' && Number.isFinite(aiJson.quantity) && aiJson.quantity >= 1
      ? Math.round(aiJson.quantity)
      : fallback.quantity;

  const dueDate =
    typeof aiJson.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(aiJson.dueDate)
      ? aiJson.dueDate
      : fallback.dueDate;

  const formatField = (val: unknown, fb: string | undefined): string | undefined => {
    const raw = typeof val === 'string' && val.trim() ? val.trim() : fb;
    if (!raw) return raw;
    if (outputScript === 'cyrillic' && !hasCyrillic(raw)) {
      return latinToUzbekCyrillic(raw);
    }
    return raw;
  };

  const formattedTranscript =
    outputScript === 'cyrillic' && transcript && !hasCyrillic(transcript)
      ? latinToUzbekCyrillic(transcript)
      : transcript;

  return {
    category,
    title: formatField(aiJson.title, fallback.title),
    description: formatField(aiJson.description, fallback.description),
    dimensions:
      typeof aiJson.dimensions === 'string' && aiJson.dimensions.trim()
        ? aiJson.dimensions.trim()
        : fallback.dimensions,
    obratka: formatField(aiJson.obratka, fallback.obratka),
    podacha: formatField(aiJson.podacha, fallback.podacha),
    tent: formatField(aiJson.tent, fallback.tent),
    quantity,
    clientName: formatField(aiJson.clientName, fallback.clientName),
    clientPhone:
      typeof aiJson.clientPhone === 'string' && aiJson.clientPhone.trim()
        ? aiJson.clientPhone.trim()
        : fallback.clientPhone,
    address: formatField(aiJson.address, fallback.address),
    totalPrice,
    prepayment,
    dueDate,
    notes: formatField(aiJson.notes, fallback.notes),
    rawTranscript: formattedTranscript,
  };
}

export async function transcribeWithWhisper(
  blob: Blob,
  apiKey: string,
  outputScript: UzbekScript = 'cyrillic'
): Promise<string> {
  const ext = getFileExtensionFromMime(blob.type || 'audio/webm');
  const formData = new FormData();
  formData.append('file', blob, `order.${ext}`);
  formData.append('model', 'whisper-1');
  formData.append('language', 'uz');
  formData.append(
    'prompt',
    outputScript === 'cyrillic' ? WHISPER_UZBEK_CYRL_PROMPT : WHISPER_UZBEK_LATN_PROMPT
  );

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Whisper HTTP ${response.status}: ${errText.slice(0, 140)}`);
  }

  const data = (await response.json()) as { text?: string };
  return (data.text ?? '').trim();
}

export async function parseTranscriptWithOpenAI(
  transcript: string,
  apiKey: string,
  referenceDate: Date = new Date(),
  outputScript: UzbekScript = 'cyrillic'
): Promise<ParsedOrderDraft> {
  const fallback = parseUzbekOrderText(transcript, referenceDate, outputScript);
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildExtractionPrompt(referenceDate, outputScript) },
        { role: 'user', content: transcript },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`OpenAI HTTP ${response.status}: ${errText.slice(0, 140)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? '{}';
  const parsed = JSON.parse(content) as Record<string, unknown>;
  return mergeParsedDrafts(parsed, fallback, transcript, outputScript);
}

export async function transcribeAndParseWithGemini(
  blob: Blob,
  apiKey: string,
  referenceDate: Date = new Date(),
  outputScript: UzbekScript = 'cyrillic'
): Promise<ParsedOrderDraft> {
  const base64Audio = await blobToBase64(blob);
  const mimeType = normalizeMimeForGemini(blob.type || 'audio/webm');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `${buildExtractionPrompt(
                referenceDate,
                outputScript
              )}\nListen to the Uzbek metalwork order audio and output JSON.`,
            },
            { inlineData: { mimeType, data: base64Audio } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini HTTP ${response.status}: ${errText.slice(0, 140)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawJsonText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
  const parsed = JSON.parse(rawJsonText) as Record<string, unknown>;
  const transcript = typeof parsed.transcript === 'string' ? parsed.transcript.trim() : '';
  const fallback = parseUzbekOrderText(transcript, referenceDate, outputScript);
  return mergeParsedDrafts(parsed, fallback, transcript, outputScript);
}

export async function transcribeAndParseAudio(
  blob: Blob,
  settings: AppSettings,
  liveTranscriptFallback: string = '',
  referenceDate: Date = new Date()
): Promise<VoicePipelineResult> {
  const outputScript = resolveOutputScript(settings);
  try {
    if (settings.provider === 'openai' && settings.openaiApiKey.trim()) {
      const transcript = await transcribeWithWhisper(blob, settings.openaiApiKey, outputScript);
      const effectiveTranscript = transcript || liveTranscriptFallback;
      if (!effectiveTranscript) {
        return {
          draft: { rawTranscript: '' },
          usedEngine: 'openai',
        };
      }
      try {
        const draft = await parseTranscriptWithOpenAI(
          effectiveTranscript,
          settings.openaiApiKey,
          referenceDate,
          outputScript
        );
        return { draft, usedEngine: 'openai' };
      } catch (parseErr) {
        return {
          draft: parseUzbekOrderText(effectiveTranscript, referenceDate, outputScript),
          usedEngine: 'openai',
          warning: parseErr instanceof Error ? parseErr.message : 'GPT parsing fallback used',
        };
      }
    }

    if (settings.provider === 'gemini' && settings.geminiApiKey.trim()) {
      const draft = await transcribeAndParseWithGemini(
        blob,
        settings.geminiApiKey,
        referenceDate,
        outputScript
      );
      return { draft, usedEngine: 'gemini' };
    }

    return {
      draft: parseUzbekOrderText(liveTranscriptFallback, referenceDate, outputScript),
      usedEngine: 'offline',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Voice transcription failed';
    return {
      draft: parseUzbekOrderText(liveTranscriptFallback, referenceDate, outputScript),
      usedEngine: 'offline',
      warning: message,
    };
  }
}

export async function parseTextSmart(
  text: string,
  settings: AppSettings,
  referenceDate: Date = new Date()
): Promise<ParsedOrderDraft> {
  const outputScript = resolveOutputScript(settings);
  if (settings.provider === 'openai' && settings.openaiApiKey.trim()) {
    try {
      return await parseTranscriptWithOpenAI(
        text,
        settings.openaiApiKey,
        referenceDate,
        outputScript
      );
    } catch {
      return parseUzbekOrderText(text, referenceDate, outputScript);
    }
  }
  return parseUzbekOrderText(text, referenceDate, outputScript);
}

export async function testProviderConnection(
  settings: AppSettings
): Promise<{ ok: boolean; message: string }> {
  if (settings.provider === 'offline') {
    return { ok: true, message: 'Offline mode ready' };
  }

  if (settings.provider === 'openai') {
    const key = settings.openaiApiKey.trim();
    if (!key) return { ok: false, message: 'Missing OpenAI API key' };
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!response.ok) {
      return { ok: false, message: `OpenAI HTTP ${response.status}` };
    }
    return { ok: true, message: 'OpenAI OK' };
  }

  const key = settings.geminiApiKey.trim();
  if (!key) return { ok: false, message: 'Missing Gemini API key' };
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
  const response = await fetch(url);
  if (!response.ok) {
    return { ok: false, message: `Gemini HTTP ${response.status}` };
  }
  return { ok: true, message: 'Gemini OK' };
}
