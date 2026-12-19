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

function pickTurkishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const trExact = voices.filter((v) => v.lang.toLowerCase() === 'tr-tr');
  const trAny = voices.filter((v) => v.lang.toLowerCase().startsWith('tr'));
  const pool = trExact.length ? trExact : trAny;
  if (!pool.length) return null;
  return (
    pool.find((v) => /natural|google|yelda|emre|tolga/i.test(v.name)) ??
    pool.find((v) => v.localService) ??
    pool[0]
  );
}

interface UseSpeechOptions {
  onFinalTranscript: (transcript: string) => void;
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
  const speakSessionRef = useRef(0);
  const pendingAutoplayRef = useRef<{ text: string; messageId?: string } | null>(null);

  const micSupported = typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
  const ttsSupported = typeof window !== 'undefined';

  useEffect(() => {
    finalCallbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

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

  // Preload fallback Turkish browser voice
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      trVoiceRef.current = pickTurkishVoice(window.speechSynthesis.getVoices());
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
      window.speechSynthesis.cancel();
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

  const stopSpeaking = useCallback(() => {
    speakSessionRef.current += 1;
    pendingAutoplayRef.current = null;
    clearAutoListenTimer();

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

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cancel errors
      }
    }

    setIsLoadingSpeech(false);
    setSpeakingId(null);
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
      onFinished?: () => void,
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
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleaned);
        utterance.lang = 'tr-TR';

        if (style === 'kalin') {
          utterance.rate = Math.max(0.75, Math.min(1.0, rate * 0.88));
          utterance.pitch = 0.52;
          utterance.volume = 1.0;
        } else if (style === 'fisilti') {
          utterance.rate = Math.max(0.82, Math.min(1.05, rate * 0.92));
          utterance.pitch = 0.9;
          utterance.volume = 0.35;
        } else {
          utterance.rate = Math.min(1.25, Math.max(0.85, rate));
          utterance.pitch = 1.0;
          utterance.volume = 1.0;
        }

        if (!trVoiceRef.current) {
          trVoiceRef.current = pickTurkishVoice(window.speechSynthesis.getVoices());
        }
        if (trVoiceRef.current) {
          utterance.voice = trVoiceRef.current;
        }

        utterance.onstart = () => {
          if (speakSessionRef.current === mySession) {
            setIsLoadingSpeech(false);
            setSpeakingId(activeId);
          }
        };
        utterance.onend = () => {
          if (speakSessionRef.current === mySession) {
            setIsLoadingSpeech(false);
            setSpeakingId(null);
            onFinished?.();
          }
        };
        utterance.onerror = () => {
          if (speakSessionRef.current === mySession) {
            setIsLoadingSpeech(false);
            setSpeakingId(null);
            onFinished?.();
          }
        };

        window.speechSynthesis.speak(utterance);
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

      stopSpeaking();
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
          scheduleNextListen(320);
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

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        speakWithBrowserFallback(
          cleaned,
          activeId,
          mySession,
          selectedRate,
          selectedStyle,
          finish,
        );
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsLoadingSpeech(true);

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            voice: selectedVoice,
            style: selectedStyle,
          }),
          signal: controller.signal,
        });

        if (speakSessionRef.current !== mySession) return;

        if (!res.ok) {
          speakWithBrowserFallback(
            cleaned,
            activeId,
            mySession,
            selectedRate,
            selectedStyle,
            finish,
          );
          return;
        }

        const blob = await res.blob();
        if (speakSessionRef.current !== mySession) return;

        const objectUrl = URL.createObjectURL(blob);
        if (audioCacheRef.current.size >= 50) {
          const firstKey = audioCacheRef.current.keys().next().value;
          if (firstKey !== undefined) {
            const oldUrl = audioCacheRef.current.get(firstKey);
            if (oldUrl) URL.revokeObjectURL(oldUrl);
            audioCacheRef.current.delete(firstKey);
          }
        }
        audioCacheRef.current.set(cacheKey, objectUrl);

        await playAudioUrl(objectUrl);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (speakSessionRef.current !== mySession) return;
        speakWithBrowserFallback(
          cleaned,
          activeId,
          mySession,
          selectedRate,
          selectedStyle,
          finish,
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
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

  // Unlock pending greeting speech on the very first user gesture if autoplay was blocked
  useEffect(() => {
    const unlock = () => {
      const pending = pendingAutoplayRef.current;
      if (pending && voiceEnabledRef.current) {
        pendingAutoplayRef.current = null;
        void speak(pending.text, pending.messageId, { queueIfBlocked: false });
      }
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [speak]);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      saveVoiceEnabled(next);
      if (!next) {
        setConversationMode(false);
        stopSpeaking();
      }
      return next;
    });
  }, [stopSpeaking]);

  const stopListening = useCallback(() => {
    clearAutoListenTimer();
    clearSilenceFinalizeTimer();
    try {
      recognitionRef.current?.stop();
    } catch {
      setIsListening(false);
    }
  }, [clearAutoListenTimer, clearSilenceFinalizeTimer]);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setConversationMode(false);
      setMicError('Bu tarayıcı sesli girişi desteklemiyor. Chrome veya Safari deneyebilirsin.');
      return;
    }

    clearAutoListenTimer();
    clearSilenceFinalizeTimer();
    setMicError(null);
    stopSpeaking();
    finalTranscriptRef.current = '';
    latestCombinedTranscriptRef.current = '';
    didSubmitFinalRef.current = false;
    setInterimTranscript('');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore abort errors
      }
    }

    const isKidsMode = enhancedKidsRef.current && !isAgentModeRef.current;

    try {
      const recognition = new Ctor();
      recognition.lang = 'tr-TR';
      // Give young children extra time to pause, think, and pronounce clearly
      recognition.continuous = isKidsMode;
      recognition.interimResults = true;
      recognition.maxAlternatives = isKidsMode ? 3 : 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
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
        }
        setInterimTranscript(combined || (finalText || interim).trim());

        if (isKidsMode && combined) {
          clearSilenceFinalizeTimer();
          silenceFinalizeTimerRef.current = window.setTimeout(() => {
            try {
              recognition.stop();
            } catch {
              // ignore stop errors
            }
          }, 2600);
        }
      };

      recognition.onerror = (event) => {
        clearSilenceFinalizeTimer();
        setIsListening(false);
        setInterimTranscript('');
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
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
          setConversationMode(false);
          setMicError('Mikrofon bulunamadı veya başka bir uygulama kullanıyor.');
        } else if (event.error === 'network') {
          setConversationMode(false);
          setMicError('Ses tanıma için internet bağlantısı gerekiyor.');
        } else if (event.error !== 'aborted') {
          setConversationMode(false);
          setMicError('Mikrofon başlatılamadı, tekrar dene.');
        }
      };

      recognition.onend = () => {
        clearSilenceFinalizeTimer();
        setIsListening(false);
        const rawCaptured = (
          finalTranscriptRef.current || latestCombinedTranscriptRef.current
        ).trim();
        finalTranscriptRef.current = '';
        latestCombinedTranscriptRef.current = '';
        setInterimTranscript('');
        if (rawCaptured && !didSubmitFinalRef.current) {
          didSubmitFinalRef.current = true;
          const processed = isKidsMode ? normalizeChildTranscript(rawCaptured) : rawCaptured;
          finalCallbackRef.current(processed);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      clearSilenceFinalizeTimer();
      setIsListening(false);
      setConversationMode(false);
      setMicError('Mikrofon başlatılamadı, tekrar dene.');
    }
  }, [clearAutoListenTimer, clearSilenceFinalizeTimer, scheduleNextListen, stopSpeaking]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const toggleConversationMode = useCallback(() => {
    if (conversationModeRef.current) {
      setConversationMode(false);
      clearAutoListenTimer();
      clearSilenceFinalizeTimer();
      stopListening();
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
  }, [clearAutoListenTimer, clearSilenceFinalizeTimer, micSupported, speak, stopListening, stopSpeaking]);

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
    stopListening,
    toggleConversationMode,
    clearMicError,
  };
}
