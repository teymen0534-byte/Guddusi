import { useCallback, useEffect, useRef, useState } from 'react';

const WAKE_WORD_STORAGE_KEY = 'guddusi_wake_word_enabled';

interface SpeechRecognitionResultItemLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultItemLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function loadWakeWordEnabled(): boolean {
  try {
    return localStorage.getItem(WAKE_WORD_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveWakeWordEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(WAKE_WORD_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

function foldTurkish(text: string): string {
  return text
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u');
}

const WAKE_WORD_REGEX =
  /(?:^|\s)(?:(?:hey|ey|hay|he|hi|alo|selam|merhaba)\s+)?(?:g[uo]dd?[uo]s[iy]|k[uo]dd?[uo]s[iy]|gudduzi|guddus|kudusi|gudusi|guddusi|kutusi|gudisi|kudisi|gutusi|goddusi|guduz[iy]|guddos[iy])(?=$|\s|[,.!?])/i;

function matchWakeWord(rawTranscript: string): { matched: boolean; trailingCommand: string } {
  const folded = foldTurkish(rawTranscript);
  const match = WAKE_WORD_REGEX.exec(folded);
  if (!match) {
    return { matched: false, trailingCommand: '' };
  }

  // Only trigger on standalone name if preceded by hey/ey/etc. OR uttered cleanly with short context
  const matchedChunk = match[0].trim();
  const hasGreeting = /^(hey|ey|hay|he|hi|alo|selam|merhaba)\s+/i.test(matchedChunk);
  if (!hasGreeting && rawTranscript.trim().split(/\s+/).length > 8) {
    return { matched: false, trailingCommand: '' };
  }

  // Extract trailing command from original (accent-preserved) string using index end
  const endIdx = match.index + match[0].length;
  const trailingRaw = rawTranscript.slice(endIdx).replace(/^[\s,.:;!?-]+/, '').trim();
  return { matched: true, trailingCommand: trailingRaw };
}

function playWakeChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(660, now);
    osc1.frequency.exponentialRampToValueAtTime(990, now + 0.14);
    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.25);

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 350);
  } catch {
    // ignore audio chime errors
  }
}

interface UseWakeWordOptions {
  paused: boolean;
  onWake: (trailingCommand: string) => void;
}

export function useWakeWord({ paused, onWake }: UseWakeWordOptions) {
  const [enabled, setEnabledState] = useState<boolean>(() => loadWakeWordEnabled());
  const [isActive, setIsActive] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supported = typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
  const onWakeRef = useRef(onWake);
  const enabledRef = useRef(enabled);
  const pausedRef = useRef(paused);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const lastTriggerRef = useRef(0);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const sessionRef = useRef(0);

  useEffect(() => {
    onWakeRef.current = onWake;
  }, [onWake]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const stopRecognizer = useCallback(() => {
    sessionRef.current += 1;
    clearRestartTimer();
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      try {
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch {
        // ignore abort errors
      }
    }
    setIsActive(false);
  }, [clearRestartTimer]);

  const releaseWakeLock = useCallback(() => {
    const sentinel = wakeLockRef.current;
    wakeLockRef.current = null;
    setWakeLockActive(false);
    if (sentinel) {
      void sentinel.release().catch(() => {});
    }
  }, []);

  const acquireWakeLock = useCallback(async () => {
    if (typeof navigator === 'undefined' || typeof document === 'undefined' || document.hidden) {
      return;
    }
    if (!('wakeLock' in navigator) || !navigator.wakeLock || wakeLockRef.current) return;
    try {
      const sentinel = (await navigator.wakeLock.request('screen')) as unknown as WakeLockSentinelLike;
      if (!enabledRef.current || document.hidden) {
        void sentinel.release().catch(() => {});
        return;
      }
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener?.('release', () => {
        if (wakeLockRef.current === sentinel) {
          wakeLockRef.current = null;
          setWakeLockActive(false);
        }
      });
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  const startRecognizer = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    if (!enabledRef.current || pausedRef.current) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (recognitionRef.current) return;

    const mySession = sessionRef.current + 1;
    sessionRef.current = mySession;

    try {
      const rec = new Ctor();
      rec.lang = 'tr-TR';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 2;

      rec.onstart = () => {
        if (sessionRef.current !== mySession) return;
        setIsActive(true);
      };

      rec.onresult = (event) => {
        if (sessionRef.current !== mySession) return;
        if (!enabledRef.current || pausedRef.current) return;

        const now = Date.now();
        if (now - lastTriggerRef.current < 2500) return;

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (!result || result.length === 0) continue;
          const candidate = result[0]?.transcript?.trim() ?? '';
          if (!candidate) continue;
          const { matched, trailingCommand } = matchWakeWord(candidate);
          if (matched) {
            lastTriggerRef.current = now;
            playWakeChime();
            stopRecognizer();
            onWakeRef.current(trailingCommand);
            return;
          }
        }
      };

      rec.onerror = (event) => {
        if (sessionRef.current !== mySession) return;
        recognitionRef.current = null;
        setIsActive(false);

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          enabledRef.current = false;
          setEnabledState(false);
          saveWakeWordEnabled(false);
          releaseWakeLock();
          setError('Mikrofon izni kapalı. "Hey Guddusi" için tarayıcıdan mikrofona izin ver.');
          return;
        }
        if (event.error === 'audio-capture') {
          enabledRef.current = false;
          setEnabledState(false);
          saveWakeWordEnabled(false);
          releaseWakeLock();
          setError('Mikrofon bulunamadı veya başka bir uygulama kullanıyor.');
          return;
        }
        if (event.error === 'no-speech' || event.error === 'aborted') {
          // Benign timeouts — restart cleanly via onend
          return;
        }
        if (event.error === 'network') {
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            if (enabledRef.current && !pausedRef.current && !document.hidden) {
              startRecognizer();
            }
          }, 2500);
        }
      };

      rec.onend = () => {
        if (sessionRef.current !== mySession) return;
        recognitionRef.current = null;
        setIsActive(false);
        if (enabledRef.current && !pausedRef.current && !document.hidden) {
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            if (enabledRef.current && !pausedRef.current && !document.hidden) {
              startRecognizer();
            }
          }, 350);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      recognitionRef.current = null;
      setIsActive(false);
    }
  }, [clearRestartTimer, releaseWakeLock, stopRecognizer]);

  const setEnabled = useCallback(
    (next: boolean) => {
      if (next && !supported) {
        setError('Bu tarayıcı "Hey Guddusi" sesli uyandırmayı desteklemiyor.');
        return;
      }
      setError(null);
      enabledRef.current = next;
      setEnabledState(next);
      saveWakeWordEnabled(next);
      if (next) {
        void acquireWakeLock();
        if (!pausedRef.current) {
          startRecognizer();
        }
      } else {
        stopRecognizer();
        releaseWakeLock();
      }
    },
    [acquireWakeLock, releaseWakeLock, startRecognizer, stopRecognizer, supported],
  );

  const toggle = useCallback(() => {
    setEnabled(!enabledRef.current);
  }, [setEnabled]);

  // Coordinate with main mic / TTS playback
  useEffect(() => {
    if (!enabled || !supported) {
      stopRecognizer();
      releaseWakeLock();
      return;
    }

    if (paused) {
      stopRecognizer();
      return;
    }

    void acquireWakeLock();
    const timer = window.setTimeout(() => {
      if (enabledRef.current && !pausedRef.current && !document.hidden) {
        startRecognizer();
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
    };
  }, [acquireWakeLock, enabled, paused, releaseWakeLock, startRecognizer, stopRecognizer, supported]);

  // Pause when tab goes hidden; resume + re-acquire screen wake lock when visible again
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      if (document.hidden) {
        stopRecognizer();
        releaseWakeLock();
      } else if (enabledRef.current && supported) {
        void acquireWakeLock();
        if (!pausedRef.current) {
          startRecognizer();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [acquireWakeLock, releaseWakeLock, startRecognizer, stopRecognizer, supported]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopRecognizer();
      releaseWakeLock();
    };
  }, [releaseWakeLock, stopRecognizer]);

  const clearError = useCallback(() => setError(null), []);

  return {
    enabled,
    supported,
    isActive,
    wakeLockActive,
    error,
    setEnabled,
    toggle,
    clearError,
  };
}
