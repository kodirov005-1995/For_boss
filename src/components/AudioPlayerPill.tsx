import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Waveform } from '@phosphor-icons/react';
import { getAudioBlob } from '../storage/db';
import { formatDuration } from '../utils/format';
import type { Language } from '../types/order';
import { TRANSLATIONS } from '../i18n/translations';

interface AudioPlayerPillProps {
  audioId: string;
  durationSec: number | null;
  lang: Language;
  compact?: boolean;
}

export function AudioPlayerPill({
  audioId,
  durationSec,
  lang,
  compact = false,
}: AudioPlayerPillProps) {
  const t = TRANSLATIONS[lang];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [missing, setMissing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [actualDuration, setActualDuration] = useState(durationSec ?? 0);

  useEffect(() => {
    setUrl(null);
    setMissing(false);
    setPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setActualDuration(durationSec ?? 0);

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [audioId, durationSec]);

  const ensureAudioLoaded = async (): Promise<HTMLAudioElement | null> => {
    if (audioRef.current && url) return audioRef.current;
    setLoading(true);
    try {
      const record = await getAudioBlob(audioId);
      if (!record) {
        setMissing(true);
        return null;
      }
      const nextUrl = URL.createObjectURL(record.blob);
      objectUrlRef.current = nextUrl;
      setUrl(nextUrl);

      const audio = new Audio(nextUrl);
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setActualDuration(audio.duration);
        }
      };
      audio.ontimeupdate = () => {
        setCurrentTime(audio.currentTime);
        const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : durationSec || 1;
        setProgress(Math.min(100, (audio.currentTime / total) * 100));
      };
      audio.onended = () => {
        setPlaying(false);
        setProgress(0);
        setCurrentTime(0);
      };
      audioRef.current = audio;
      return audio;
    } catch {
      setMissing(true);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const togglePlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (missing || loading) return;

    const audio = await ensureAudioLoaded();
    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  if (missing) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DDD4] bg-[#F5F3EE] px-2.5 py-1 text-[11px] text-[#5C5A55]">
        <Waveform size={13} />
        <span>{t.audioMissing}</span>
      </div>
    );
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-2 rounded-full border border-[#E2DDD4] bg-[#F5F3EE] ${
        compact ? 'px-2 py-1' : 'w-full px-2.5 py-2'
      }`}
    >
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause' : 'Play'}
        className={`flex shrink-0 items-center justify-center rounded-full bg-[#141413] text-[#F5F3EE] transition-transform active:scale-95 ${
          compact ? 'h-6 w-6' : 'h-8 w-8'
        }`}
      >
        {playing ? (
          <Pause size={compact ? 11 : 14} weight="fill" />
        ) : (
          <Play size={compact ? 11 : 14} weight="fill" className="translate-x-[1px]" />
        )}
      </button>

      <div className={`${compact ? 'w-16' : 'flex-1'} h-1.5 overflow-hidden rounded-full bg-[#DDD7CC]`}>
        <div
          className="h-full rounded-full bg-[#D9531E] transition-[width] duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>

      <span className="font-mono-num shrink-0 text-[11px] font-medium text-[#5C5A55]">
        {loading
          ? '...'
          : playing
            ? formatDuration(currentTime)
            : formatDuration(actualDuration || durationSec)}
      </span>
    </div>
  );
}
