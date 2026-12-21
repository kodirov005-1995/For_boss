interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

export interface RecorderCallbacks {
  onLevels: (bars: number[]) => void;
  onElapsed: (seconds: number) => void;
  onLiveTranscript: (text: string) => void;
}

export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  liveTranscript: string;
}

export interface VoiceSessionLike {
  start(): Promise<void>;
  stop(): Promise<RecordingResult>;
  cancel(): void;
}

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

function selectBestMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Ignore MIME check errors on older WebViews
    }
  }
  return '';
}

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

export class VoiceRecorderSession implements VoiceSessionLike {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private timerId: number | null = null;
  private speech: SpeechRecognitionLike | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private finalTranscript = '';
  private latestTranscript = '';
  private mimeType = 'audio/webm';
  private callbacks: RecorderCallbacks;
  private speechLang: string;
  private barCount = 24;
  private stopped = false;

  constructor(callbacks: RecorderCallbacks, speechLang: string = 'uz-UZ') {
    this.callbacks = callbacks;
    this.speechLang = speechLang;
  }

  async start(): Promise<void> {
    if (!isRecordingSupported()) {
      throw new Error('UNSUPPORTED');
    }

    this.stopped = false;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.stream = stream;
    this.chunks = [];
    this.finalTranscript = '';
    this.latestTranscript = '';

    const preferredMime = selectBestMimeType();
    this.mimeType = preferredMime || 'audio/webm';
    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      recorder = new MediaRecorder(stream);
    }

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    this.recorder = recorder;
    recorder.start(250);
    this.startedAt = Date.now();

    // Live audio level visualizer via Web Audio AnalyserNode
    try {
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      this.audioContext = ctx;
      this.analyser = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!this.analyser || this.stopped) return;
        this.analyser.getByteFrequencyData(data);
        const bars: number[] = [];
        for (let i = 0; i < this.barCount; i += 1) {
          const idx = Math.min(data.length - 1, Math.floor((i / this.barCount) * data.length));
          const normalized = Math.max(0.12, data[idx] / 255);
          bars.push(normalized);
        }
        this.callbacks.onLevels(bars);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    } catch {
      this.callbacks.onLevels(Array(this.barCount).fill(0.2));
    }

    this.timerId = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - this.startedAt) / 1000);
      this.callbacks.onElapsed(elapsed);
    }, 250);

    // Parallel browser SpeechRecognition (helps instant Uzbek preview on desktop/mobile Chrome)
    const win = window as WindowWithSpeech;
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechCtor) {
      try {
        const recognition = new SpeechCtor();
        recognition.lang = this.speechLang;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const part = event.results[i][0]?.transcript ?? '';
            if (event.results[i].isFinal) {
              this.finalTranscript = `${this.finalTranscript} ${part}`.trim();
            } else {
              interim += part;
            }
          }
          this.latestTranscript = `${this.finalTranscript} ${interim}`.trim();
          this.callbacks.onLiveTranscript(this.latestTranscript);
        };
        recognition.onerror = () => {
          // Non-fatal; Whisper/Gemini still receives full audio blob.
        };
        recognition.onend = () => {
          if (!this.stopped && this.speech === recognition) {
            try {
              recognition.start();
            } catch {
              // Ignore restart failures when browser stops speech service
            }
          }
        };
        recognition.start();
        this.speech = recognition;
      } catch {
        this.speech = null;
      }
    }
  }

  async stop(): Promise<RecordingResult> {
    this.stopped = true;
    const durationSec = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
    const liveTranscript = this.latestTranscript;

    const recorder = this.recorder;
    let blob: Blob;

    if (recorder && recorder.state !== 'inactive') {
      blob = await new Promise<Blob>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(safetyTimer);
          const finalType = recorder.mimeType || this.mimeType || 'audio/webm';
          resolve(new Blob(this.chunks, { type: finalType }));
        };

        const safetyTimer = window.setTimeout(finish, 1500);
        recorder.onstop = finish;
        recorder.onerror = finish;

        try {
          if (recorder.state === 'recording') {
            try {
              recorder.requestData();
            } catch {
              // Ignore if WebView does not support requestData right before stop
            }
          }
          recorder.stop();
        } catch {
          finish();
        }
      });
    } else {
      blob = new Blob(this.chunks, { type: this.mimeType });
    }

    this.cleanup();
    return {
      blob,
      mimeType: blob.type || this.mimeType,
      durationSec,
      liveTranscript,
    };
  }

  cancel(): void {
    this.stopped = true;
    if (this.recorder && this.recorder.state !== 'inactive') {
      try {
        this.recorder.stop();
      } catch {
        // Ignore stop errors on cancel.
      }
    }
    this.cleanup();
  }

  private cleanup(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.speech) {
      try {
        this.speech.onend = null;
        this.speech.stop();
      } catch {
        // Ignore speech stop errors.
      }
      this.speech = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
      this.analyser = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.recorder = null;
  }
}
