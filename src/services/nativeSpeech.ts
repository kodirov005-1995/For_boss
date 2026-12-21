import { Capacitor, registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import type { RecorderCallbacks, RecordingResult, VoiceSessionLike } from './audioRecorder';

interface UzbekSpeechPluginInterface {
  isAvailable(): Promise<{ available: boolean }>;
  start(options: { language?: string }): Promise<void>;
  stop(): Promise<{ transcript: string }>;
  cancel(): Promise<void>;
  addListener(
    eventName: 'partialResult',
    listenerFunc: (data: { text: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'finalResult',
    listenerFunc: (data: { text: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'rmsChanged',
    listenerFunc: (data: { rms: number }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'speechError',
    listenerFunc: (data: { code: number; message: string }) => void
  ): Promise<PluginListenerHandle>;
}

const UzbekSpeech = registerPlugin<UzbekSpeechPluginInterface>('UzbekSpeech');

export async function isNativeAndroidSpeechAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return false;
  }
  try {
    const res = await UzbekSpeech.isAvailable();
    return Boolean(res?.available);
  } catch {
    return false;
  }
}

export interface NativeSpeechOptions {
  language?: string;
  onError?: (message: string) => void;
}

export class NativeAndroidSpeechSession implements VoiceSessionLike {
  private callbacks: RecorderCallbacks;
  private options: NativeSpeechOptions;
  private listeners: PluginListenerHandle[] = [];
  private timerId: number | null = null;
  private startedAt = 0;
  private latestTranscript = '';
  private barCount = 24;
  private phaseSeed = 0;

  constructor(callbacks: RecorderCallbacks, options: NativeSpeechOptions = {}) {
    this.callbacks = callbacks;
    this.options = options;
  }

  async start(): Promise<void> {
    this.latestTranscript = '';
    this.startedAt = Date.now();

    const partialHandle = await UzbekSpeech.addListener('partialResult', (data) => {
      if (data?.text) {
        this.latestTranscript = data.text.trim();
        this.callbacks.onLiveTranscript(this.latestTranscript);
      }
    });

    const finalHandle = await UzbekSpeech.addListener('finalResult', (data) => {
      if (data?.text) {
        this.latestTranscript = data.text.trim();
        this.callbacks.onLiveTranscript(this.latestTranscript);
      }
    });

    const rmsHandle = await UzbekSpeech.addListener('rmsChanged', (data) => {
      const rms = typeof data?.rms === 'number' ? data.rms : 0;
      const intensity = Math.max(0.14, Math.min(1, (rms + 2) / 11));
      this.phaseSeed += 0.45;
      const bars: number[] = [];
      for (let i = 0; i < this.barCount; i += 1) {
        const wave = 0.65 + 0.35 * Math.sin(this.phaseSeed + i * 0.55);
        const edgeFade = 1 - Math.abs((i - (this.barCount - 1) / 2) / (this.barCount / 1.7)) * 0.35;
        bars.push(Math.max(0.12, Math.min(1, intensity * wave * edgeFade)));
      }
      this.callbacks.onLevels(bars);
    });

    const errHandle = await UzbekSpeech.addListener('speechError', (data) => {
      if (this.options.onError && data?.message) {
        this.options.onError(data.message);
      }
    });

    this.listeners = [partialHandle, finalHandle, rmsHandle, errHandle];

    try {
      await UzbekSpeech.start({ language: this.options.language || 'uz-UZ' });
    } catch (err) {
      await this.cleanup();
      throw err;
    }

    this.timerId = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - this.startedAt) / 1000);
      this.callbacks.onElapsed(elapsed);
    }, 250);
  }

  async stop(): Promise<RecordingResult> {
    const durationSec = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
    let transcript = this.latestTranscript;
    try {
      const res = await UzbekSpeech.stop();
      if (res?.transcript && res.transcript.trim()) {
        transcript = res.transcript.trim();
      }
    } catch {
      // Keep latestTranscript collected so far
    } finally {
      await this.cleanup();
    }

    return {
      blob: new Blob([], { type: 'audio/webm' }),
      mimeType: 'audio/webm',
      durationSec,
      liveTranscript: transcript,
    };
  }

  cancel(): void {
    void UzbekSpeech.cancel().catch(() => {});
    void this.cleanup();
  }

  private async cleanup(): Promise<void> {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    const handles = this.listeners;
    this.listeners = [];
    for (const handle of handles) {
      try {
        await handle.remove();
      } catch {
        // Ignore listener cleanup errors
      }
    }
  }
}
