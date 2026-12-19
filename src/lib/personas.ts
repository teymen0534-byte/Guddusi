import aslanLogo from '../assets/images/aslan_cocuk_logo_1797670721694.jpg';
import cilekLogo from '../assets/images/cilek_kiz_logo_1797670720683.jpg';
import type { PersonaId, VoiceName, VoiceStyle } from '../types';

export interface PersonaConfig {
  id: PersonaId;
  name: string;
  shortName: string;
  subtitle: string;
  isKids: boolean;
  logoUrl?: string;
  defaultVoice: VoiceName;
  defaultStyle: VoiceStyle;
  greeting: string;
  quickPrompts: ReadonlyArray<string>;
  listenHint: string;
  appBg: string;
  friendsBarBg: string;
  headerBg: string;
  composerBg: string;
  userBubble: string;
  botBubble: string;
  activeChipClass: string;
  accentText: string;
}

export const PERSONA_CONFIGS: Readonly<Record<PersonaId, PersonaConfig>> = {
  guddusi: {
    id: 'guddusi',
    name: 'Guddusi',
    shortName: 'Guddusi',
    subtitle: 'Ana Asistan',
    isKids: false,
    defaultVoice: 'Puck',
    defaultStyle: 'samimi',
    greeting:
      'Selamün aleyküm abi! Ben Guddusi. Sohbet edebilir, not alabilir, hesap yapabilir, oyun oynayabilir ya da görsel/video/müzik oluşturabiliriz. Nasıl yardımcı olayım?',
    quickPrompts: [
      'Nasılsın?',
      "İstanbul'da saat kaç?",
      'Not al: süt al',
      'Oyun oynayalım',
      'Resfebe oyna',
    ],
    listenHint: 'Dinliyorum... konuşabilirsin',
    appBg: 'bg-[#F8F9FB] dark:bg-[#0C0E12]',
    friendsBarBg:
      'border-slate-200/80 bg-slate-50/95 dark:border-slate-800/80 dark:bg-[#0E1117]/95',
    headerBg:
      'border-slate-200/80 bg-white/90 dark:border-slate-800/80 dark:bg-[#0C0E12]/90',
    composerBg:
      'border-slate-200/80 bg-[#F8F9FB]/95 dark:border-slate-800/80 dark:bg-[#0C0E12]/95',
    userBubble: 'bg-slate-900 text-white dark:bg-indigo-600',
    botBubble:
      'border-slate-200/80 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-100',
    activeChipClass:
      'border-indigo-300 bg-indigo-50 text-indigo-900 shadow-xs dark:border-indigo-500/50 dark:bg-indigo-950/60 dark:text-indigo-100',
    accentText: 'text-indigo-700 dark:text-indigo-400',
  },
  cilek: {
    id: 'cilek',
    name: 'Çilek Kız',
    shortName: 'Çilek Kız',
    subtitle: 'Minikler İçin (Kızlar)',
    isKids: true,
    logoUrl: cilekLogo,
    defaultVoice: 'Leda',
    defaultStyle: 'neseli',
    greeting:
      'Merhaba tatlı arkadaşım! Ben Çilek Kız. Seninle çok güzel oyunlar oynayabilir, bilmeceler sorabilir, rengârenk resimler çizebilir ve masallar anlatabilirim. Ayrıca Guddusi’nin bildiği her şeyi ben de biliyorum! Ne yapalım?',
    quickPrompts: [
      'Oyun oynayalım',
      'Kelime bilmece sor',
      'Birlikte hikâye yazalım',
      'Görsel oluştur: gökkuşağı kedisi',
      '5 + 3 kaç eder?',
    ],
    listenHint: 'Seni dikkatle dinliyorum tatlım, rahatça konuşabilirsin...',
    appBg:
      'bg-gradient-to-br from-rose-50 via-pink-50 to-fuchsia-50 dark:from-[#1B0F17] dark:via-[#22101C] dark:to-[#190D1A]',
    friendsBarBg:
      'border-rose-200/80 bg-rose-100/75 dark:border-rose-900/50 dark:bg-[#24121D]/90',
    headerBg:
      'border-rose-200/80 bg-white/85 dark:border-rose-900/60 dark:bg-[#1D0F18]/90',
    composerBg:
      'border-rose-200/80 bg-rose-50/90 dark:border-rose-900/60 dark:bg-[#1C0E17]/90',
    userBubble: 'bg-rose-500 text-white shadow-sm dark:bg-rose-600',
    botBubble:
      'border-rose-200/90 bg-white/95 text-rose-950 shadow-xs dark:border-rose-900/60 dark:bg-[#261420] dark:text-rose-50',
    activeChipClass:
      'border-rose-400 bg-rose-100 text-rose-950 shadow-xs dark:border-rose-500/70 dark:bg-rose-950/70 dark:text-rose-100',
    accentText: 'text-rose-600 dark:text-rose-400',
  },
  aslan: {
    id: 'aslan',
    name: 'Aslan Çocuk',
    shortName: 'Aslan Çocuk',
    subtitle: 'Minikler İçin (Erkekler)',
    isKids: true,
    logoUrl: aslanLogo,
    defaultVoice: 'Puck',
    defaultStyle: 'enerjik',
    greeting:
      'Hey şampiyon, hoş geldin! Ben Aslan Çocuk. Yarış arabamla geldim! Birlikte süper oyunlar oynayabilir, bilmece çözebilir, matematik yarışı yapabilir ve harika resimler çizebiliriz. Guddusi’nin tüm özelliklerini de kullanabilirsin! Hazır mısın?',
    quickPrompts: [
      'Oyun oynayalım',
      'Hızlı matematik oyna',
      'Adam asmaca oynayalım',
      'Görsel oluştur: hızlı yarış arabası',
      'Birlikte hikâye yazalım',
    ],
    listenHint: 'Seni süper dikkatle dinliyorum şampiyon, konuşabilirsin...',
    appBg:
      'bg-gradient-to-br from-sky-50 via-cyan-50 to-amber-50 dark:from-[#0C1722] dark:via-[#0F1E2B] dark:to-[#1C1A0E]',
    friendsBarBg:
      'border-sky-200/80 bg-sky-100/75 dark:border-sky-900/50 dark:bg-[#0D1A26]/90',
    headerBg:
      'border-sky-200/80 bg-white/85 dark:border-sky-900/60 dark:bg-[#0D1824]/90',
    composerBg:
      'border-sky-200/80 bg-sky-50/90 dark:border-sky-900/60 dark:bg-[#0D1824]/90',
    userBubble: 'bg-sky-600 text-white shadow-sm dark:bg-sky-500',
    botBubble:
      'border-sky-200/90 bg-white/95 text-slate-900 shadow-xs dark:border-sky-900/60 dark:bg-[#112232] dark:text-sky-50',
    activeChipClass:
      'border-amber-400 bg-amber-100 text-slate-950 shadow-xs dark:border-amber-500/70 dark:bg-amber-950/60 dark:text-amber-100',
    accentText: 'text-sky-700 dark:text-sky-400',
  },
};

export const PERSONA_ORDER: ReadonlyArray<PersonaId> = ['guddusi', 'cilek', 'aslan'];

const PERSONA_STORAGE_KEY = 'guddusi_active_persona_v1';

export function loadActivePersona(): PersonaId {
  try {
    const raw = localStorage.getItem(PERSONA_STORAGE_KEY);
    if (raw === 'cilek' || raw === 'aslan' || raw === 'guddusi') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'guddusi';
}

export function saveActivePersona(id: PersonaId): void {
  try {
    localStorage.setItem(PERSONA_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

/**
 * Forgiving Turkish speech cleanup tailored for young children's pronunciation
 * and common browser speech-recognition slips.
 */
export function normalizeChildTranscript(raw: string): string {
  let text = raw.trim();
  const replacements: ReadonlyArray<[RegExp, string]> = [
    [/\bbilmeca\b|\bbilmeça\b/gi, 'bilmece'],
    [/\besfebe\b|\bresvebe\b|\bresfebe\b/gi, 'resfebe'],
    [/\bmatamatik\b|\bmatematık\b/gi, 'matematik'],
    [/\bhıkaye\b|\bhikayə\b|\bhikaye\b/gi, 'hikâye'],
    [/\badamas\s*maca\b|\badam\s*açmaca\b|\badam\s*aşmaca\b/gi, 'adam asmaca'],
    [/\bzıncırleme\b|\bzincir\s*leme\b/gi, 'zincirleme'],
    [/\boyun\s*oynayak\b|\boyun\s*oynıyalım\b|\boyun\s*oynalım\b/gi, 'oyun oynayalım'],
    [/\breşım\b|\bresim\s*ciz\b/gi, 'resim çiz'],
    [/\bhava\s*durum\b/gi, 'hava durumu'],
    [/\bemojı\b|\bemoci\b/gi, 'emoji'],
    [/\bçilek\s*kiz\b/gi, 'çilek kız'],
    [/\baslan\s*cocuk\b/gi, 'aslan çocuk'],
    [/\bguttusi\b|\bgutusi\b|\bgudusi\b/gi, 'guddusi'],
    [/\bipuc[uü]\b|\bip\s*ucu\b/gi, 'ipucu'],
  ];
  for (const [rx, target] of replacements) {
    text = text.replace(rx, target);
  }
  return text.replace(/\s+/g, ' ').trim();
}
