import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeChildTranscript } from '../lib/personas';
import {
  STORAGE_KEYS,
  loadVoiceSettings,
  saveVoiceSettings,
} from '../lib/storage';
import { VOICE_OPTIONS, type SpeechStyle, type VoiceName, type VoiceSettings } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

function pickBestAlternative(result: SpeechRecognitionResultLike, preferMulti: boolean): string {
  if (!preferMulti || result.length <= 1) {
    return result[0]?.transcript ?? '';
  }
  let bestText = result[0]?.transcript ?? '';
  let bestScore = -1;
  for (let j = 0; j < result.length; j += 1) {
    const alt = result[j];
    const text = (alt?.transcript ?? '').trim();
    if (!text) continue;
    const confidence = typeof alt.confidence === 'number' ? alt.confidence : 0.5;
    // Slightly prefer non-trivial, higher-confidence Turkish transcriptions for children
    const score = confidence + (j === 0 ? 0.05 : 0) + Math.min(text.length, 40) * 0.002;
    if (score > bestScore) {
      bestScore = score;
      bestText = text;
    }
  }
  return bestText;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  results: SpeechRecognitionResultListLike;
  resultIndex: number;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function loadVoiceEnabled(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.voice);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveVoiceEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.voice, String(enabled));
  } catch {
    // ignore storage errors
  }
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\|/g, ', ')
    .trim();
}

function splitSpeechChunks(text: string): string[] {
  const MAX_CHUNK = 140;
  const sentences = text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= MAX_CHUNK) {
      chunks.push(sentence);
      continue;
    }
    const subParts = sentence.split(/(?<=[,;:])\s+/);
    let current = '';
    for (const part of subParts) {
      if (!part) continue;
      if (current && current.length + 1 + part.length > MAX_CHUNK) {
        chunks.push(current);
        current = part;
      } else {
        current = current ? `${current} ${part}` : part;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks.length ? chunks : [text];
}

function pickTurkishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const trExact = voices.filter((v) => v.lang.toLowerCase() === 'tr-tr');
  const trAny = voices.filter((v) => v.lang.toLowerCase().startsWith('tr'));
  const pool = trExact.length ? trExact : trAny;
  if (!pool.length) return null;
  // Strictly prefer localService voices for near-zero synthesis latency
  const localPool = pool.filter((v) => v.localService);
  if (localPool.length) {
    return (
      localPool.find((v) => /yelda|emre|tolga|filiz|natural/i.test(v.name)) ??
      localPool[0]
    );
  }
  return (
    pool.find((v) => /natural|google|yelda|emre|tolga/i.test(v.name)) ??
    pool[0]
  );
}

function getVoicePitchOffset(voice: VoiceName): number {
  const deep = new Set<VoiceName>(['Charon', 'Algenib', 'Orus', 'Gacrux', 'Alnilam', 'Enceladus']);
  const bright = new Set<VoiceName>(['Zephyr', 'Leda', 'Autonoe', 'Laomedeia', 'Pulcherrima', 'Sadachbia']);
  const soft = new Set<VoiceName>(['Kore', 'Aoede', 'Despina', 'Vindemiatrix', 'Achernar', 'Callirrhoe']);
  if (deep.has(voice)) return -0.18;
  if (bright.has(voice)) return 0.16;
  if (soft.has(voice)) return 0.08;
  return 0;
}

interface UseSpeechOptions {
  onFinalTranscript: (
    transcript: string,
    meta?: { isConversation: boolean; draftId?: number },
  ) => void;
  onLiveTranscript?: (
    transcript: string,
    meta: { sessionId: number; isFinal: boolean; isConversation: boolean },
  ) => void;
  isAgentMode?: boolean;
  enhancedKidsListening?: boolean;
  personaName?: string;
}

type PitchAwareAudio = HTMLAudioElement & {
  preservesPitch?: boolean;
  mozPreservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
};

function setAudioPreservesPitch(audio: HTMLAudioElement, value: boolean): void {
  const el = audio as PitchAwareAudio;
  el.preservesPitch = value;
  el.mozPreservesPitch = value;
  el.webkitPreservesPitch = value;
}

export function useSpeech({
  onFinalTranscript,
  onLiveTranscript,
  isAgentMode = false,
  enhancedKidsListening = false,
  personaName = 'Guddusi',
}: UseSpeechOptions) {
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => loadVoiceEnabled());
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [isListening, setIsListening] = useState(false);
  const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [conversationMode, setConversationMode] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const trVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const finalCallbackRef = useRef(onFinalTranscript);
  const liveCallbackRef = useRef(onLiveTranscript);
  const finalTranscriptRef = useRef('');
  const latestCombinedTranscriptRef = useRef('');
  const didSubmitFinalRef = useRef(false);
  const conversationModeRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  const voiceSettingsRef = useRef<VoiceSettings>(voiceSettings);
  const isAgentModeRef = useRef<boolean>(isAgentMode);
  const enhancedKidsRef = useRef<boolean>(enhancedKidsListening);
  const personaNameRef = useRef<string>(personaName);
  const activeStyleRef = useRef<SpeechStyle>('samimi');
  const startListeningRef = useRef<() => void>(() => {});
  const autoListenTimerRef = useRef<number | null>(null);
  const silenceFinalizeTimerRef = useRef<number | null>(null);
  const flushingRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const flushTimerRef = useRef<number | null>(null);
  const speakSessionRef = useRef(0);
  const listenSessionRef = useRef(0);
  const isListeningRef = useRef(false);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const pendingAutoplayRef = useRef<{ text: string; messageId?: string } | null>(null);

  const micSupported = typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
  const ttsSupported = typeof window !== 'undefined';

  useEffect(() => {
    finalCallbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    liveCallbackRef.current = onLiveTranscript;
  }, [onLiveTranscript]);

  useEffect(() => {
    conversationModeRef.current = conversationMode;
  }, [conversationMode]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    voiceSettingsRef.current = voiceSettings;
  }, [voiceSettings]);

  useEffect(() => {
    isAgentModeRef.current = isAgentMode;
  }, [isAgentMode]);

  useEffect(() => {
    enhancedKidsRef.current = enhancedKidsListening;
  }, [enhancedKidsListening]);

  useEffect(() => {
    personaNameRef.current = personaName;
  }, [personaName]);

  // Preload Turkish browser voice and always refresh when voices finish loading
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      trVoiceRef.current = pickTurkishVoice(window.speechSynthesis.getVoices());
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const clearAutoListenTimer = useCallback(() => {
    if (autoListenTimerRef.current !== null) {
      window.clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
  }, []);

  const clearSilenceFinalizeTimer = useCallback(() => {
    if (silenceFinalizeTimerRef.current !== null) {
      window.clearTimeout(silenceFinalizeTimerRef.current);
      silenceFinalizeTimerRef.current = null;
    }
  }, []);

  const clearFlushingRecognition = useCallback((abort = true) => {
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    const flushing = flushingRecognitionRef.current;
    flushingRecognitionRef.current = null;
    if (flushing) {
      try {
        flushing.onstart = null;
        flushing.onresult = null;
        flushing.onerror = null;
        flushing.onend = null;
        if (abort) flushing.abort();
      } catch {
        // ignore cleanup errors
      }
    }
  }, []);

  const stopSpeaking = useCallback((): boolean => {
    speakSessionRef.current += 1;
    pendingAutoplayRef.current = null;
    clearAutoListenTimer();

    if (speechWatchdogRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }
    activeUtteranceRef.current = null;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore audio stop errors
      }
      audioRef.current = null;
    }

    let didCancelSynth = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending) {
          synth.cancel();
          didCancelSynth = true;
        }
      } catch {
        // ignore cancel errors
      }
    }

    setIsLoadingSpeech(false);
    setSpeakingId(null);
    return didCancelSynth;
  }, [clearAutoListenTimer]);

  // Cleanup on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      clearAutoListenTimer();
      clearSilenceFinalizeTimer();
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      abortControllerRef.current?.abort();
      audioRef.current?.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [clearAutoListenTimer, clearSilenceFinalizeTimer]);

  const scheduleNextListen = useCallback(
    (delayMs = 360) => {
      clearAutoListenTimer();
      if (!conversationModeRef.current) return;
      autoListenTimerRef.current = window.setTimeout(() => {
        if (conversationModeRef.current) {
          startListeningRef.current();
        }
      }, delayMs);
    },
    [clearAutoListenTimer],
  );

  const speakWithBrowserFallback = useCallback(
    (
      cleaned: string,
      activeId: string,
      mySession: number,
      rate: number,
      style: SpeechStyle,
      voice: VoiceName,
      onFinished?: () => void,
      queueIfBlocked = false,
      rawTextForRetry?: string,
      didJustCancel = false,
    ) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (speakSessionRef.current === mySession) {
          setSpeakingId(null);
          setIsLoadingSpeech(false);
          onFinished?.();
        }
        return;
      }

      try {
        const synth = window.speechSynthesis;
        if (synth.paused) {
          synth.resume();
        }
        trVoiceRef.current = pickTurkishVoice(synth.getVoices());

        const pitchOffset = getVoicePitchOffset(voice);
        let computedRate: number;
        let computedPitch: number;
        let computedVolume = 1.0;

        if (style === 'kalin') {
          computedRate = Math.min(1.3, Math.max(0.84, rate * 0.92));
          computedPitch = 0.52;
        } else if (style === 'fisilti') {
          computedRate = Math.min(1.4, Math.max(0.88, rate * 0.96));
          computedPitch = Math.max(0.65, 0.92 + pitchOffset * 0.5);
          computedVolume = 0.72;
        } else if (style === 'enerjik' || style === 'neseli') {
          computedRate = Math.min(1.85, Math.max(0.95, rate * 1.08));
          computedPitch = Math.min(1.35, 1.08 + pitchOffset * 0.6);
        } else if (style === 'sakin' || style === 'derin') {
          computedRate = Math.min(1.7, Math.max(0.88, rate * 0.96));
          computedPitch = Math.max(0.62, 0.9 + pitchOffset * 0.7);
        } else {
          computedRate = Math.min(1.85, Math.max(0.92, rate * 1.02));
          computedPitch = Math.max(0.65, Math.min(1.32, 1.0 + pitchOffset));
        }

        const chunks = splitSpeechChunks(cleaned);
        setIsLoadingSpeech(false);

        let index = 0;
        let retriedWithoutVoice = false;

        const clearWatchdog = () => {
          if (speechWatchdogRef.current !== null) {
            window.clearTimeout(speechWatchdogRef.current);
            speechWatchdogRef.current = null;
          }
        };

        const speakChunk = (chunkText: string, forceDefaultVoice = false) => {
          if (speakSessionRef.current !== mySession) return;
          clearWatchdog();

          const utterance = new SpeechSynthesisUtterance(chunkText);
          // Strong ref prevents Chromium GC from silencing speech mid-utterance
          activeUtteranceRef.current = utterance;
          utterance.lang = 'tr-TR';
          utterance.rate = computedRate;
          utterance.pitch = computedPitch;
          utterance.volume = computedVolume;
          if (!forceDefaultVoice && trVoiceRef.current) {
            utterance.voice = trVoiceRef.current;
          }

          let started = false;
          utterance.onstart = () => {
            started = true;
            clearWatchdog();
            if (speakSessionRef.current === mySession) {
              setIsLoadingSpeech(false);
              setSpeakingId(activeId);
            }
          };
          utterance.onend = () => {
            clearWatchdog();
            if (activeUtteranceRef.current === utterance) {
              activeUtteranceRef.current = null;
            }
            if (speakSessionRef.current === mySession) {
              speakNextChunk();
            }
          };
          utterance.onerror = (event) => {
            clearWatchdog();
            if (activeUtteranceRef.current === utterance) {
              activeUtteranceRef.current = null;
            }
            if (speakSessionRef.current !== mySession) return;
            const errCode = (event as SpeechSynthesisErrorEvent).error;
            if (errCode === 'not-allowed' && queueIfBlocked) {
              pendingAutoplayRef.current = {
                text: rawTextForRetry ?? cleaned,
                messageId: activeId,
              };
              setIsLoadingSpeech(false);
              setSpeakingId(null);
              return;
            }
            if (
              !forceDefaultVoice &&
              !retriedWithoutVoice &&
              errCode !== 'canceled' &&
              errCode !== 'interrupted'
            ) {
              retriedWithoutVoice = true;
              if (synth.paused) synth.resume();
              speakChunk(chunkText, true);
              return;
            }
            if (errCode === 'not-allowed') {
              setMicError('Tarayıcı otomatik sesi engelledi. Sesli oku tuşuna tekrar dokunun.');
            } else if (errCode === 'synthesis-unavailable' || errCode === 'voice-unavailable') {
              setMicError('Cihazınızda Türkçe konuşma sesi bulunamadı veya kapalı.');
            }
            setIsLoadingSpeech(false);
            setSpeakingId(null);
            onFinished?.();
          };

          if (synth.paused) {
            synth.resume();
          }
          synth.speak(utterance);

          // If the voice never actually fires onstart, retry once with default OS voice, then clear speaking state honestly
          speechWatchdogRef.current = window.setTimeout(() => {
            if (started || synth.speaking || speakSessionRef.current !== mySession) return;
            if (!forceDefaultVoice && !retriedWithoutVoice) {
              retriedWithoutVoice = true;
              try {
                synth.cancel();
                synth.resume();
              } catch {
                // ignore
              }
              window.setTimeout(() => {
                if (speakSessionRef.current === mySession) {
                  speakChunk(chunkText, true);
                }
              }, 25);
            } else {
              // Browser did not emit audio (e.g. blocked autoplay or missing speech engine)
              if (queueIfBlocked) {
                pendingAutoplayRef.current = {
                  text: rawTextForRetry ?? cleaned,
                  messageId: activeId,
                };
              }
              activeUtteranceRef.current = null;
              setIsLoadingSpeech(false);
              setSpeakingId(null);
            }
          }, 1200);
        };

        const speakNextChunk = () => {
          if (speakSessionRef.current !== mySession) return;
          if (index >= chunks.length) {
            clearWatchdog();
            activeUtteranceRef.current = null;
            setIsLoadingSpeech(false);
            setSpeakingId(null);
            onFinished?.();
            return;
          }
          const next = chunks[index];
          index += 1;
          speakChunk(next, false);
        };

        // Wait 25ms ONLY when we just called synth.cancel() to avoid Chromium's silent-drop bug
        if (didJustCancel) {
          speechWatchdogRef.current = window.setTimeout(() => {
            if (speakSessionRef.current === mySession) {
              speakNextChunk();
            }
          }, 25);
        } else {
          speakNextChunk();
        }
      } catch {
        if (speakSessionRef.current === mySession) {
          setIsLoadingSpeech(false);
          setSpeakingId(null);
          onFinished?.();
        }
      }
    },
    [],
  );

  const speak = useCallback(
    async (
      rawText: string,
      messageId?: string,
      options?: {
        listenAfter?: boolean;
        queueIfBlocked?: boolean;
        overrideVoice?: VoiceName;
        overrideStyle?: SpeechStyle;
      },
    ) => {
      const cleaned = cleanTextForSpeech(rawText);
      if (!cleaned) return;

      const didCancel = stopSpeaking();
      const mySession = speakSessionRef.current;
      const activeId = messageId ?? 'active';
      const settings = voiceSettingsRef.current;
      const selectedStyle: SpeechStyle =
        options?.overrideStyle ?? (isAgentModeRef.current ? 'fisilti' : settings.style);
      const selectedVoice: VoiceName =
        options?.overrideVoice ?? (selectedStyle === 'kalin' ? 'Charon' : settings.voice);
      const selectedRate = settings.rate;
      const shouldListenAfter = options?.listenAfter ?? conversationModeRef.current;
      const cacheKey = `${selectedVoice}|${selectedStyle}|${cleaned}`;
      activeStyleRef.current = selectedStyle;

      const finish = () => {
        if (shouldListenAfter && conversationModeRef.current) {
          scheduleNextListen(120);
        }
      };

      const playAudioUrl = async (objectUrl: string) => {
        if (speakSessionRef.current !== mySession) return;
        const audio = new Audio(objectUrl);
        if (selectedStyle === 'kalin') {
          setAudioPreservesPitch(audio, false);
          audio.playbackRate = Math.max(0.76, Math.min(0.88, selectedRate * 0.85));
          audio.volume = 1.0;
        } else if (selectedStyle === 'fisilti') {
          setAudioPreservesPitch(audio, true);
          audio.playbackRate = Math.max(0.82, selectedRate * 0.96);
          audio.volume = 0.78;
        } else {
          setAudioPreservesPitch(audio, true);
          audio.playbackRate = selectedRate;
          audio.volume = 1.0;
        }
        audioRef.current = audio;

        audio.onended = () => {
          if (speakSessionRef.current === mySession) {
            audioRef.current = null;
            setSpeakingId(null);
            setIsLoadingSpeech(false);
            finish();
          }
        };
        audio.onerror = () => {
          if (speakSessionRef.current === mySession) {
            audioRef.current = null;
            speakWithBrowserFallback(
              cleaned,
              activeId,
              mySession,
              selectedRate,
              selectedStyle,
              selectedVoice,
              finish,
            );
          }
        };

        try {
          setIsLoadingSpeech(false);
          setSpeakingId(activeId);
          await audio.play();
          pendingAutoplayRef.current = null;
        } catch (err) {
          if (speakSessionRef.current !== mySession) return;
          const isAutoplayBlocked =
            err instanceof DOMException && err.name === 'NotAllowedError';
          if (isAutoplayBlocked && options?.queueIfBlocked) {
            pendingAutoplayRef.current = { text: rawText, messageId };
            setSpeakingId(null);
            setIsLoadingSpeech(false);
            audioRef.current = null;
          } else {
            audioRef.current = null;
            speakWithBrowserFallback(
              cleaned,
              activeId,
              mySession,
              selectedRate,
              selectedStyle,
              selectedVoice,
              finish,
            );
          }
        }
      };

      const cachedUrl = audioCacheRef.current.get(cacheKey);
      if (cachedUrl) {
        await playAudioUrl(cachedUrl);
        return;
      }

      // Instant local playback — never wait on rate-limited remote TTS (/api/tts currently hits 429)
      speakWithBrowserFallback(
        cleaned,
        activeId,
        mySession,
        selectedRate,
        selectedStyle,
        selectedVoice,
        finish,
        Boolean(options?.queueIfBlocked),
        rawText,
        didCancel,
      );
    },
    [scheduleNextListen, speakWithBrowserFallback, stopSpeaking],
  );

  const previewVoice = useCallback(
    (voiceId: VoiceName) => {
      const option = VOICE_OPTIONS.find((v) => v.id === voiceId) ?? VOICE_OPTIONS[0];
      const previewId = `preview_${voiceId}`;
      if (speakingId === previewId) {
        stopSpeaking();
        return;
      }
      setMicError(null);
      void speak(option.sample, previewId, {
        listenAfter: false,
        overrideVoice: voiceId,
        overrideStyle: voiceSettingsRef.current.style,
      });
    },
    [speak, speakingId, stopSpeaking],
  );

  const updateVoiceSettings = useCallback((patch: Partial<VoiceSettings>) => {
    setVoiceSettings((prev) => {
      const next: VoiceSettings = {
        ...prev,
        ...patch,
      };
      saveVoiceSettings(next);
      voiceSettingsRef.current = next;
      if (
        audioRef.current &&
        typeof patch.rate === 'number' &&
        activeStyleRef.current !== 'kalin'
      ) {
        audioRef.current.playbackRate =
          activeStyleRef.current === 'fisilti'
            ? Math.max(0.82, patch.rate * 0.96)
            : patch.rate;
      }
      return next;
    });
  }, []);

  // Unlock speechSynthesis & pending greeting speech on first non-button gesture (never hijack voice buttons)
  useEffect(() => {
    const unlock = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          trVoiceRef.current = pickTurkishVoice(window.speechSynthesis.getVoices());
        } catch {
          // ignore
        }
      }
      const pending = pendingAutoplayRef.current;
      if (pending && voiceEnabledRef.current) {
        pendingAutoplayRef.current = null;
        void speak(pending.text, pending.messageId, { queueIfBlocked: false });
      }
    };
    window.addEventListener('click', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [speak]);

  const toggleVoice = useCallback(() => {
    const next = !voiceEnabledRef.current;
    voiceEnabledRef.current = next;
    setVoiceEnabled(next);
    saveVoiceEnabled(next);
    if (!next) {
      conversationModeRef.current = false;
      setConversationMode(false);
      stopSpeaking();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        trVoiceRef.current = pickTurkishVoice(window.speechSynthesis.getVoices());
      } catch {
        // ignore
      }
      void speak('Ses açıldı.', 'voice_toggle_confirm', { listenAfter: false });
    }
  }, [speak, stopSpeaking]);

  const stopListening = useCallback(
    (opts?: { submitCaptured?: boolean; exitConversation?: boolean }) => {
      const draftId = listenSessionRef.current;
      listenSessionRef.current += 1;
      clearAutoListenTimer();
      clearSilenceFinalizeTimer();

      if (opts?.exitConversation) {
        conversationModeRef.current = false;
        setConversationMode(false);
      }

      const rawCaptured = opts?.submitCaptured
        ? (latestCombinedTranscriptRef.current || finalTranscriptRef.current).trim()
        : '';
      const alreadySubmitted = didSubmitFinalRef.current;
      finalTranscriptRef.current = '';
      latestCombinedTranscriptRef.current = '';
      didSubmitFinalRef.current = true;

      const isKidsMode = enhancedKidsRef.current && !isAgentModeRef.current;
      let lastEmitted = '';

      if (rawCaptured && !alreadySubmitted) {
        lastEmitted = rawCaptured;
        const processed = isKidsMode ? normalizeChildTranscript(rawCaptured) : rawCaptured;
        liveCallbackRef.current?.(processed, {
          sessionId: draftId,
          isFinal: true,
          isConversation: false,
        });
        // Stopping manually via toggle button always routes captured text to the editable input box
        finalCallbackRef.current(processed, { isConversation: false, draftId });
      }

      const active = recognitionRef.current;
      recognitionRef.current = null;
      if (active) {
        if (opts?.submitCaptured && !alreadySubmitted) {
          clearFlushingRecognition(true);
          flushingRecognitionRef.current = active;
          let flushCaptured = rawCaptured;
          let finalized = false;

          const finishFlush = () => {
            if (finalized) return;
            finalized = true;
            if (flushingRecognitionRef.current === active) {
              clearFlushingRecognition(false);
            }
            const finalClean = flushCaptured.trim();
            if (finalClean && finalClean !== lastEmitted) {
              lastEmitted = finalClean;
              const processed = isKidsMode ? normalizeChildTranscript(finalClean) : finalClean;
              liveCallbackRef.current?.(processed, {
                sessionId: draftId,
                isFinal: true,
                isConversation: false,
              });
              finalCallbackRef.current(processed, { isConversation: false, draftId });
            }
          };

          active.onstart = null;
          active.onresult = (event) => {
            let interim = '';
            let finalText = '';
            for (let i = 0; i < event.results.length; i += 1) {
              const result = event.results[i];
              const text = pickBestAlternative(result, isKidsMode);
              if (result.isFinal) {
                finalText += (finalText ? ' ' : '') + text.trim();
              } else {
                interim += (interim ? ' ' : '') + text.trim();
              }
            }
            const combined = `${finalText} ${interim}`.replace(/\s+/g, ' ').trim();
            if (combined) {
              flushCaptured = combined;
            }
          };
          active.onerror = () => {
            finishFlush();
          };
          active.onend = () => {
            finishFlush();
          };

          flushTimerRef.current = window.setTimeout(() => {
            if (flushingRecognitionRef.current === active) {
              try {
                active.abort();
              } catch {
                // ignore abort errors
              }
            }
            finishFlush();
          }, 1500);

          try {
            active.stop();
          } catch {
            finishFlush();
          }
        } else {
          try {
            active.onstart = null;
            active.onresult = null;
            active.onerror = null;
            active.onend = null;
            active.abort();
          } catch {
            try {
              active.stop();
            } catch {
              // ignore stop errors
            }
          }
        }
      }

      isListeningRef.current = false;
      setIsListening(false);
      setInterimTranscript('');
    },
    [clearAutoListenTimer, clearFlushingRecognition, clearSilenceFinalizeTimer],
  );

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      conversationModeRef.current = false;
      setConversationMode(false);
      setMicError('Bu tarayıcı sesli girişi desteklemiyor. Chrome veya Safari deneyebilirsin.');
      return;
    }

    clearAutoListenTimer();
    clearSilenceFinalizeTimer();
    clearFlushingRecognition(true);
    setMicError(null);
    stopSpeaking();
    finalTranscriptRef.current = '';
    latestCombinedTranscriptRef.current = '';
    didSubmitFinalRef.current = false;
    setInterimTranscript('');

    if (recognitionRef.current) {
      const old = recognitionRef.current;
      recognitionRef.current = null;
      try {
        old.onstart = null;
        old.onresult = null;
        old.onerror = null;
        old.onend = null;
        old.abort();
      } catch {
        // ignore abort errors
      }
    }

    const myListenSession = listenSessionRef.current + 1;
    listenSessionRef.current = myListenSession;
    const isKidsMode = enhancedKidsRef.current && !isAgentModeRef.current;

    try {
      const recognition = new Ctor();
      recognition.lang = 'tr-TR';
      // Give young children extra time to pause, think, and pronounce clearly
      recognition.continuous = isKidsMode;
      recognition.interimResults = true;
      recognition.maxAlternatives = isKidsMode ? 3 : 1;

      recognition.onstart = () => {
        if (listenSessionRef.current !== myListenSession) return;
        isListeningRef.current = true;
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        if (listenSessionRef.current !== myListenSession) return;
        let interim = '';
        let finalText = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = pickBestAlternative(result, isKidsMode);
          if (result.isFinal) {
            finalText += (finalText ? ' ' : '') + text.trim();
          } else {
            interim += (interim ? ' ' : '') + text.trim();
          }
        }
        const combined = `${finalText} ${interim}`.replace(/\s+/g, ' ').trim();
        if (finalText.trim()) {
          finalTranscriptRef.current = finalText.trim();
        }
        if (combined) {
          latestCombinedTranscriptRef.current = combined;
          const processedLive = isKidsMode ? normalizeChildTranscript(combined) : combined;
          liveCallbackRef.current?.(processedLive, {
            sessionId: myListenSession,
            isFinal: false,
            isConversation: conversationModeRef.current,
          });
        }
        setInterimTranscript(combined || (finalText || interim).trim());

        if (isKidsMode && combined) {
          clearSilenceFinalizeTimer();
          silenceFinalizeTimerRef.current = window.setTimeout(() => {
            if (listenSessionRef.current !== myListenSession) return;
            try {
              recognition.stop();
            } catch {
              // ignore stop errors
            }
          }, 2600);
        }
      };

      recognition.onerror = (event) => {
        if (listenSessionRef.current !== myListenSession) return;
        clearSilenceFinalizeTimer();
        recognitionRef.current = null;
        isListeningRef.current = false;
        setIsListening(false);
        setInterimTranscript('');
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          conversationModeRef.current = false;
          setConversationMode(false);
          setMicError('Mikrofon izni kapalı. Tarayıcı ayarlarından mikrofona izin ver.');
        } else if (event.error === 'no-speech') {
          if (conversationModeRef.current) {
            scheduleNextListen(500);
          } else {
            setMicError(
              isKidsMode
                ? 'Seni duyamadım canım, biraz daha yüksek sesle tekrar söyler misin?'
                : 'Ses duyamadım abi, tekrar dener misin?',
            );
          }
        } else if (event.error === 'audio-capture') {
          conversationModeRef.current = false;
          setConversationMode(false);
          setMicError('Mikrofon bulunamadı veya başka bir uygulama kullanıyor.');
        } else if (event.error === 'network') {
          conversationModeRef.current = false;
          setConversationMode(false);
          setMicError('Ses tanıma için internet bağlantısı gerekiyor.');
        } else if (event.error !== 'aborted') {
          conversationModeRef.current = false;
          setConversationMode(false);
          setMicError('Mikrofon başlatılamadı, tekrar dene.');
        }
      };

      recognition.onend = () => {
        if (listenSessionRef.current !== myListenSession) return;
        clearSilenceFinalizeTimer();
        recognitionRef.current = null;
        isListeningRef.current = false;
        setIsListening(false);
        const rawCaptured = (
          latestCombinedTranscriptRef.current || finalTranscriptRef.current
        ).trim();
        finalTranscriptRef.current = '';
        latestCombinedTranscriptRef.current = '';
        setInterimTranscript('');
        if (rawCaptured && !didSubmitFinalRef.current) {
          didSubmitFinalRef.current = true;
          const processed = isKidsMode ? normalizeChildTranscript(rawCaptured) : rawCaptured;
          liveCallbackRef.current?.(processed, {
            sessionId: myListenSession,
            isFinal: true,
            isConversation: conversationModeRef.current,
          });
          finalCallbackRef.current(processed, {
            isConversation: conversationModeRef.current,
            draftId: myListenSession,
          });
        }
      };

      recognitionRef.current = recognition;
      // Reflect active mic state immediately so rapid second tap closes it reliably
      isListeningRef.current = true;
      setIsListening(true);
      recognition.start();
    } catch {
      clearSilenceFinalizeTimer();
      recognitionRef.current = null;
      isListeningRef.current = false;
      setIsListening(false);
      conversationModeRef.current = false;
      setConversationMode(false);
      setMicError('Mikrofon başlatılamadı, tekrar dene.');
    }
  }, [
    clearAutoListenTimer,
    clearFlushingRecognition,
    clearSilenceFinalizeTimer,
    scheduleNextListen,
    stopSpeaking,
  ]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const toggleListening = useCallback(() => {
    if (isListeningRef.current || recognitionRef.current !== null) {
      stopListening({ submitCaptured: true, exitConversation: true });
    } else {
      startListening();
    }
  }, [startListening, stopListening]);

  const toggleConversationMode = useCallback(() => {
    if (conversationModeRef.current || isListeningRef.current || recognitionRef.current !== null) {
      conversationModeRef.current = false;
      setConversationMode(false);
      stopListening({ submitCaptured: true, exitConversation: true });
      stopSpeaking();
      return;
    }

    if (!micSupported) {
      setMicError('Bu tarayıcı sesli sohbet modunu desteklemiyor. Chrome veya Safari deneyebilirsin.');
      return;
    }

    setVoiceEnabled(true);
    saveVoiceEnabled(true);
    setConversationMode(true);
    conversationModeRef.current = true;
    setMicError(null);

    const intro =
      enhancedKidsRef.current && !isAgentModeRef.current
        ? `Merhaba! Ben ${personaNameRef.current}. Seni dikkatle dinliyorum, rahatça konuşabilirsin.`
        : 'Buyur abi, dinliyorum. Konuşabilirsin.';

    void speak(intro, 'conv_intro', {
      listenAfter: true,
    });
  }, [micSupported, speak, stopListening, stopSpeaking]);

  const clearMicError = useCallback(() => setMicError(null), []);

  return {
    voiceEnabled,
    voiceSettings,
    ttsSupported,
    micSupported,
    isListening,
    isLoadingSpeech,
    isSpeaking: speakingId !== null,
    interimTranscript,
    speakingId,
    conversationMode,
    micError,
    toggleVoice,
    updateVoiceSettings,
    previewVoice,
    speak,
    stopSpeaking,
    toggleListening,
    startListening,
    stopListening,
    toggleConversationMode,
    clearMicError,
  };
}
