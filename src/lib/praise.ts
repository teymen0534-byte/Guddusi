export type KidsVoicePersona = 'cilek' | 'aslan';

export const KIDS_PRAISE_GENERAL: readonly string[] = [
  'Harika!',
  'Çok iyisin!',
  'Mükemmel!',
  'Süpersin!',
  'Aferin sana!',
  'Muhteşem!',
  'Şahanesin!',
  'Böyle devam!',
  'Yıldız gibisin!',
  'Harika gidiyorsun!',
  'Bravo!',
  'Müthişsin!',
];

export const KIDS_PRAISE_COLORING: readonly string[] = [
  'Harika renkler!',
  'Çok güzel boyadın!',
  'Mükemmel bir resim!',
  'Gerçek bir sanatçısın!',
  'Süper yaratıcısın!',
  'Çok iyisin, devam et!',
  'Rengarenk oldu, şahane!',
  'Ellerine sağlık, muhteşem!',
];

export const KIDS_PRAISE_WIN: readonly string[] = [
  'Mükemmel başardın! Şampiyonsun!',
  'Harikasın! Çok iyi oynadın!',
  'Süpersin! Tebrikler yıldız çocuk!',
  'Muhteşem bir başarı! Aferin sana!',
];

export function getKidsWelcomeLine(persona: KidsVoicePersona): string {
  return persona === 'cilek'
    ? 'Merhaba tatlım! Hadi birlikte çok güzel oyunlar oynayalım!'
    : 'Merhaba şampiyon! Hadi birlikte harika bir maceraya başlayalım!';
}

export function getKidsGameStartLine(persona: KidsVoicePersona, gameTitle: string): string {
  return persona === 'cilek'
    ? `Harika seçim tatlım! ${gameTitle} başlıyor, sana güveniyorum!`
    : `Süper seçim şampiyon! ${gameTitle} başlıyor, başarabilirsin!`;
}

export function pickPraise(kind: 'general' | 'coloring' | 'win' = 'general'): string {
  const pool =
    kind === 'coloring'
      ? KIDS_PRAISE_COLORING
      : kind === 'win'
        ? KIDS_PRAISE_WIN
        : KIDS_PRAISE_GENERAL;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function playPraiseChime(muted: boolean, big = false): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * (big ? 0.08 : 0.055);
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(big ? 0.07 : 0.045, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.22 : 0.14));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (big ? 0.24 : 0.16));
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 800);
  } catch {
    // ignore audio errors
  }
}

const PERSONA_VOICE_PROFILE: Record<
  KidsVoicePersona,
  {
    pitch: number;
    rate: number;
  }
> = {
  cilek: {
    pitch: 1.32,
    rate: 1.06,
  },
  aslan: {
    pitch: 1.14,
    rate: 1.08,
  },
};

let activeUtterance: SpeechSynthesisUtterance | null = null;
let watchdogTimer: number | null = null;
let lastSpokenAt = 0;
let lastSpokenText = '';
let cachedVoices: SpeechSynthesisVoice[] = [];
let listenersBound = false;

function refreshVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    cachedVoices = window.speechSynthesis.getVoices();
  } catch {
    // ignore
  }
}

function ensureVoicesReady(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  refreshVoices();
  if (!listenersBound) {
    listenersBound = true;
    try {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    } catch {
      // ignore
    }
  }
}

function pickSweetTurkishVoice(persona: KidsVoicePersona): SpeechSynthesisVoice | null {
  ensureVoicesReady();
  const voices = cachedVoices;
  const trExact = voices.filter((v) => v.lang.toLowerCase() === 'tr-tr');
  const trAny = voices.filter((v) => v.lang.toLowerCase().startsWith('tr'));
  const pool = trExact.length ? trExact : trAny;
  if (!pool.length) return null;

  // Strictly prefer localService voices so speech starts instantaneously with zero network wait
  const localPool = pool.filter((v) => v.localService);
  const targetPool = localPool.length ? localPool : pool;

  if (persona === 'cilek') {
    return (
      targetPool.find((v) => /yelda|filiz|eda|seda|emel|ayla/i.test(v.name)) ??
      targetPool.find((v) => /natural|google/i.test(v.name)) ??
      targetPool[0]
    );
  }

  return (
    targetPool.find((v) => /emre|tolga|ahmet|yelda|natural/i.test(v.name)) ??
    targetPool.find((v) => /google/i.test(v.name)) ??
    targetPool[0]
  );
}

export function preloadSweetVoiceSet(_persona: KidsVoicePersona): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  ensureVoicesReady();
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore
  }
}

function clearWatchdog(): void {
  if (watchdogTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
}

export function stopKidsPraiseSpeech(): boolean {
  clearWatchdog();
  activeUtterance = null;
  let didCancel = false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
        didCancel = true;
      }
    } catch {
      // ignore
    }
  }
  return didCancel;
}

function dispatchSweetSpeech(
  text: string,
  persona: KidsVoicePersona,
  forceDefaultVoice = false,
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    clearWatchdog();

    const profile = PERSONA_VOICE_PROFILE[persona];
    const utter = new SpeechSynthesisUtterance(text);
    // Strong module-scope reference prevents Chromium GC from hanging the speech queue
    activeUtterance = utter;
    utter.lang = 'tr-TR';
    utter.pitch = profile.pitch;
    utter.rate = profile.rate;
    utter.volume = 1;

    if (!forceDefaultVoice) {
      const chosen = pickSweetTurkishVoice(persona);
      if (chosen) utter.voice = chosen;
    }

    let started = false;
    utter.onstart = () => {
      started = true;
      clearWatchdog();
    };
    utter.onend = () => {
      clearWatchdog();
      if (activeUtterance === utter) activeUtterance = null;
    };
    utter.onerror = (event) => {
      clearWatchdog();
      if (activeUtterance === utter) activeUtterance = null;
      const errCode = (event as SpeechSynthesisErrorEvent).error;
      if (!forceDefaultVoice && errCode !== 'canceled' && errCode !== 'interrupted' && errCode !== 'not-allowed') {
        if (synth.paused) synth.resume();
        dispatchSweetSpeech(text, persona, true);
      }
    };

    if (synth.paused) {
      synth.resume();
    }
    synth.speak(utter);

    // Safe fallback only if the selected voice fails to start after 1.2s
    if (!forceDefaultVoice) {
      watchdogTimer = window.setTimeout(() => {
        if (started || synth.speaking || activeUtterance !== utter) return;
        try {
          synth.cancel();
          synth.resume();
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          dispatchSweetSpeech(text, persona, true);
        }, 25);
      }, 1200);
    }
  } catch {
    // ignore speech errors
  }
}

export function speakKidsPraise(
  text: string,
  persona: KidsVoicePersona | undefined,
  muted: boolean,
  options?: { big?: boolean; force?: boolean; delayMs?: number },
): void {
  if (muted || !persona || typeof window === 'undefined') return;
  const clean = text.trim();
  if (!clean) return;

  const big = Boolean(options?.big);
  const force = Boolean(options?.force);
  const now = Date.now();

  if (!big && !force && now - lastSpokenAt < 900) return;
  if (!force && !big && clean === lastSpokenText && now - lastSpokenAt < 2500) return;

  lastSpokenAt = now;
  lastSpokenText = clean;

  const didCancel = stopKidsPraiseSpeech();
  if (didCancel) {
    watchdogTimer = window.setTimeout(() => {
      dispatchSweetSpeech(clean, persona, false);
    }, 25);
  } else {
    dispatchSweetSpeech(clean, persona, false);
  }
}
