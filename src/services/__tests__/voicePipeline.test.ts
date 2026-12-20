import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  parseTranscriptWithOpenAI,
  transcribeAndParseAudio,
  transcribeAndParseWithGemini,
  transcribeWithWhisper,
} from '../voicePipeline';
import type { AppSettings } from '../../types/order';

const REF_DATE = new Date(2026, 11, 16, 12, 0, 0);

describe('voicePipeline', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends Uzbek Cyrillic metalwork prompt to Whisper when script is cyrillic', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ text: 'Печка 26 га 36, обраткаси ўнг томонда' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const blob = new Blob(['fake-audio'], { type: 'audio/webm' });
    const text = await transcribeWithWhisper(blob, 'sk-test', 'cyrillic');

    expect(text).toBe('Печка 26 га 36, обраткаси ўнг томонда');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/audio/transcriptions');
    const body = init?.body as FormData;
    expect(body.get('model')).toBe('whisper-1');
    expect(body.get('language')).toBe('uz');
    expect(String(body.get('prompt'))).toContain('обраткаси');
  });

  it('sends Uzbek Latin prompt when script is latin', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ text: "Pechka 26 ga 36, obratkasi o'ng tomonda" }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const blob = new Blob(['fake-audio'], { type: 'audio/webm' });
    await transcribeWithWhisper(blob, 'sk-test', 'latin');
    const body = fetchMock.mock.calls[0][1]?.body as FormData;
    expect(String(body.get('prompt'))).toContain('obratkasi');
  });

  it('extracts structured obratka/podacha/tent via GPT-4o-mini JSON response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  category: 'pechka',
                  title: 'Печка',
                  dimensions: '26 x 36 см',
                  obratka: 'Ўнг',
                  podacha: 'Чап',
                  tent: 'Ўнг',
                  quantity: 1,
                  prepayment: 500000,
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const draft = await parseTranscriptWithOpenAI(
      'Печка 26 га 36, обраткаси ўнг томонда',
      'sk-test',
      REF_DATE,
      'cyrillic'
    );
    expect(draft.title).toBe('Печка');
    expect(draft.obratka).toBe('Ўнг');
    expect(draft.podacha).toBe('Чап');
    expect(draft.tent).toBe('Ўнг');
    expect(draft.prepayment).toBe(500_000);
  });

  it('sends multimodal audio request to Gemini 2.5 Flash', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      transcript: 'Дарвоза 3.5 га 2.5 метр, 2 миллион заклад',
                      category: 'darvoza',
                      title: 'Дарвоза',
                      dimensions: '3.5 x 2.5 м',
                      prepayment: 2000000,
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const blob = new Blob(['audio-bytes'], { type: 'audio/webm' });
    const draft = await transcribeAndParseWithGemini(blob, 'gem-test', REF_DATE, 'cyrillic');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('gemini-2.5-flash');
    expect(draft.title).toBe('Дарвоза');
    expect(draft.prepayment).toBe(2_000_000);
  });

  it('falls back to offline Cyrillic parser when language is uz_cyrl', async () => {
    const settings: AppSettings = {
      language: 'uz_cyrl',
      provider: 'offline',
      openaiApiKey: '',
      geminiApiKey: '',
    };
    const blob = new Blob(['audio'], { type: 'audio/webm' });
    const res = await transcribeAndParseAudio(
      blob,
      settings,
      "Pechka 26 ga 36, obratkasi o'ng tomonda, 500 ming zaklad",
      REF_DATE
    );
    expect(res.usedEngine).toBe('offline');
    expect(res.draft.title).toBe('Печка');
    expect(res.draft.dimensions).toBe('26 x 36 см');
    expect(res.draft.obratka).toBe('Ўнг');
    expect(res.draft.prepayment).toBe(500_000);
  });

  it('returns warning and offline draft when OpenAI request fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));
    const settings: AppSettings = {
      language: 'ru',
      provider: 'openai',
      openaiApiKey: 'sk-test',
      geminiApiKey: '',
    };
    const blob = new Blob(['audio'], { type: 'audio/webm' });
    const res = await transcribeAndParseAudio(blob, settings, 'Печка 26 га 36', REF_DATE);
    expect(res.usedEngine).toBe('offline');
    expect(res.warning).toContain('Network down');
    expect(res.draft.dimensions).toBe('26 x 36 см');
  });
});
