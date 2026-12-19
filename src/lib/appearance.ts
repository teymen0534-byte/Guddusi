import type {
  AppearanceSettings,
  BgPaletteId,
  BubbleShapeId,
  FontFamilyId,
  FontSizeId,
} from '../types';

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  fontFamily: 'modern',
  fontSize: 'md',
  bgPalette: 'default',
  bubbleShape: 'rounded',
};

export const FONT_FAMILY_OPTIONS: ReadonlyArray<{
  id: FontFamilyId;
  label: string;
  cssFamily: string;
}> = [
  {
    id: 'modern',
    label: 'Modern',
    cssFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'rounded',
    label: 'Yuvarlak',
    cssFamily: '"Nunito", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'serif',
    label: 'Klasik',
    cssFamily: '"Lora", Georgia, ui-serif, serif',
  },
  {
    id: 'display',
    label: 'Karakterli',
    cssFamily: '"Bricolage Grotesque", "Plus Jakarta Sans", ui-sans-serif, sans-serif',
  },
  {
    id: 'mono',
    label: 'Daktilo',
    cssFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  {
    id: 'editorial',
    label: 'Dergi',
    cssFamily: '"Playfair Display", Georgia, ui-serif, serif',
  },
  {
    id: 'friendly',
    label: 'Sıcak',
    cssFamily: '"Quicksand", "Nunito", ui-sans-serif, sans-serif',
  },
  {
    id: 'condensed',
    label: 'Dar Başlık',
    cssFamily: '"Oswald", "Plus Jakarta Sans", ui-sans-serif, sans-serif',
  },
  {
    id: 'comic',
    label: 'Eğlenceli',
    cssFamily: '"Fredoka", "Nunito", ui-sans-serif, sans-serif',
  },
  {
    id: 'hand',
    label: 'El Yazısı',
    cssFamily: '"Caveat", "Dancing Script", cursive',
  },
  {
    id: 'script',
    label: 'Kaligrafi',
    cssFamily: '"Dancing Script", "Caveat", cursive',
  },
  {
    id: 'slab',
    label: 'Gazete',
    cssFamily: '"Merriweather", Georgia, ui-serif, serif',
  },
  {
    id: 'retro',
    label: 'Retro',
    cssFamily: '"Pixelify Sans", "JetBrains Mono", ui-monospace, monospace',
  },
  {
    id: 'tech',
    label: 'Fütüristik',
    cssFamily: '"Syne", "Bricolage Grotesque", ui-sans-serif, sans-serif',
  },
  {
    id: 'soft',
    label: 'Zarif',
    cssFamily: '"Cormorant Garamond", Georgia, ui-serif, serif',
  },
];

export const FONT_SIZE_OPTIONS: ReadonlyArray<{
  id: FontSizeId;
  label: string;
  pxClass: string;
  samplePx: string;
}> = [
  { id: 'sm', label: 'Küçük', pxClass: 'text-[13.5px]', samplePx: '13.5px' },
  { id: 'md', label: 'Orta', pxClass: 'text-[15px]', samplePx: '15px' },
  { id: 'lg', label: 'Büyük', pxClass: 'text-[16.5px]', samplePx: '16.5px' },
  { id: 'xl', label: 'Çok Büyük', pxClass: 'text-[18.5px]', samplePx: '18.5px' },
];

export const BG_PALETTE_OPTIONS: ReadonlyArray<{
  id: BgPaletteId;
  label: string;
  swatch: string;
  appBg: string;
  headerBg: string;
  composerBg: string;
  metaColor: string;
}> = [
  {
    id: 'default',
    label: 'Klasik',
    swatch: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    appBg: 'bg-[#F8F9FB] dark:bg-[#0C0E12]',
    headerBg: 'border-slate-200/80 bg-white/90 dark:border-slate-800/80 dark:bg-[#0C0E12]/90',
    composerBg: 'border-slate-200/80 bg-[#F8F9FB]/95 dark:border-slate-800/80 dark:bg-[#0C0E12]/95',
    metaColor: '#0F172A',
  },
  {
    id: 'ocean',
    label: 'Okyanus',
    swatch: 'linear-gradient(135deg, #bae6fd 0%, #38bdf8 55%, #0284c7 100%)',
    appBg: 'bg-gradient-to-br from-sky-50 via-cyan-50/80 to-blue-100/70 dark:from-[#071925] dark:via-[#082436] dark:to-[#0c1f35]',
    headerBg: 'border-sky-200/80 bg-sky-50/85 dark:border-sky-900/60 dark:bg-[#071925]/88',
    composerBg: 'border-sky-200/80 bg-sky-50/88 dark:border-sky-900/60 dark:bg-[#071925]/90',
    metaColor: '#0369A1',
  },
  {
    id: 'forest',
    label: 'Orman',
    swatch: 'linear-gradient(135deg, #bbf7d0 0%, #34d399 55%, #059669 100%)',
    appBg: 'bg-gradient-to-br from-emerald-50 via-teal-50/75 to-lime-50/80 dark:from-[#071c15] dark:via-[#0a261d] dark:to-[#0c1f1a]',
    headerBg: 'border-emerald-200/80 bg-emerald-50/85 dark:border-emerald-900/60 dark:bg-[#071c15]/88',
    composerBg: 'border-emerald-200/80 bg-emerald-50/88 dark:border-emerald-900/60 dark:bg-[#071c15]/90',
    metaColor: '#047857',
  },
  {
    id: 'sunset',
    label: 'Gün Batımı',
    swatch: 'linear-gradient(135deg, #fed7aa 0%, #fb923c 55%, #f43f5e 100%)',
    appBg: 'bg-gradient-to-br from-amber-50 via-orange-50/80 to-rose-100/70 dark:from-[#22110b] dark:via-[#291512] dark:to-[#1f1019]',
    headerBg: 'border-orange-200/80 bg-orange-50/85 dark:border-orange-900/50 dark:bg-[#22110b]/88',
    composerBg: 'border-orange-200/80 bg-orange-50/88 dark:border-orange-900/50 dark:bg-[#22110b]/90',
    metaColor: '#C2410C',
  },
  {
    id: 'lavender',
    label: 'Lavanta',
    swatch: 'linear-gradient(135deg, #ddd6fe 0%, #a78bfa 55%, #7c3aed 100%)',
    appBg: 'bg-gradient-to-br from-violet-50 via-purple-50/80 to-indigo-100/70 dark:from-[#151026] dark:via-[#1c1433] dark:to-[#121329]',
    headerBg: 'border-violet-200/80 bg-violet-50/85 dark:border-violet-900/55 dark:bg-[#151026]/88',
    composerBg: 'border-violet-200/80 bg-violet-50/88 dark:border-violet-900/55 dark:bg-[#151026]/90',
    metaColor: '#6D28D9',
  },
  {
    id: 'rose',
    label: 'Gül',
    swatch: 'linear-gradient(135deg, #fbcfe8 0%, #f472b6 55%, #e11d48 100%)',
    appBg: 'bg-gradient-to-br from-pink-50 via-rose-50/80 to-fuchsia-50/75 dark:from-[#230e19] dark:via-[#2a1120] dark:to-[#1e0f21]',
    headerBg: 'border-pink-200/80 bg-pink-50/85 dark:border-pink-900/55 dark:bg-[#230e19]/88',
    composerBg: 'border-pink-200/80 bg-pink-50/88 dark:border-pink-900/55 dark:bg-[#230e19]/90',
    metaColor: '#BE185D',
  },
];

export interface BubbleShapeOption {
  id: BubbleShapeId;
  label: string;
  userRadius: string;
  botRadius: string;
  isGlass?: boolean;
  isOutline?: boolean;
  extraUserClass?: string;
  extraBotClass?: string;
}

export const BUBBLE_SHAPE_OPTIONS: ReadonlyArray<BubbleShapeOption> = [
  {
    id: 'rounded',
    label: 'Yumuşak',
    userRadius: 'rounded-2xl rounded-tr-md',
    botRadius: 'rounded-2xl rounded-tl-md',
  },
  {
    id: 'pill',
    label: 'Kapsül',
    userRadius: 'rounded-[28px]',
    botRadius: 'rounded-[28px]',
  },
  {
    id: 'sharp',
    label: 'Keskin',
    userRadius: 'rounded-none',
    botRadius: 'rounded-none',
  },
  {
    id: 'classic',
    label: 'Sohbet',
    userRadius: 'rounded-2xl rounded-br-none',
    botRadius: 'rounded-2xl rounded-bl-none',
  },
  {
    id: 'glass',
    label: 'Cam',
    userRadius: 'rounded-2xl rounded-tr-md',
    botRadius: 'rounded-2xl rounded-tl-md',
    isGlass: true,
  },
  {
    id: 'cloud',
    label: 'Bulut',
    userRadius: 'rounded-[30px_30px_8px_30px]',
    botRadius: 'rounded-[30px_30px_30px_8px]',
    extraUserClass: 'shadow-sm',
    extraBotClass: 'shadow-sm',
  },
  {
    id: 'ticket',
    label: 'Bilet',
    userRadius: 'rounded-lg',
    botRadius: 'rounded-lg',
    extraUserClass: 'border border-dashed border-white/50',
    extraBotClass: 'border-dashed',
  },
  {
    id: 'leaf',
    label: 'Yaprak',
    userRadius: 'rounded-tr-3xl rounded-bl-3xl rounded-tl-sm rounded-br-sm',
    botRadius: 'rounded-tl-3xl rounded-br-3xl rounded-tr-sm rounded-bl-sm',
  },
  {
    id: 'outline',
    label: 'Çerçeveli',
    userRadius: 'rounded-xl',
    botRadius: 'rounded-xl',
    isOutline: true,
    extraUserClass: 'border-2',
    extraBotClass: 'border-2',
  },
  {
    id: 'retro',
    label: 'Retro',
    userRadius: 'rounded-sm',
    botRadius: 'rounded-sm',
    extraUserClass: 'border-2 border-slate-950 shadow-[4px_4px_0_0_rgba(15,23,42,0.85)] dark:border-indigo-200 dark:shadow-[4px_4px_0_0_rgba(129,140,248,0.45)]',
    extraBotClass: 'border-2 border-slate-900 shadow-[4px_4px_0_0_rgba(15,23,42,0.22)] dark:border-slate-500 dark:shadow-[4px_4px_0_0_rgba(148,163,184,0.25)]',
  },
  {
    id: 'neon',
    label: 'Parlak',
    userRadius: 'rounded-2xl',
    botRadius: 'rounded-2xl',
    extraUserClass: 'shadow-[0_0_16px_rgba(99,102,241,0.45)] ring-1 ring-indigo-300/60',
    extraBotClass: 'shadow-[0_0_14px_rgba(99,102,241,0.18)] ring-1 ring-indigo-400/35',
  },
  {
    id: 'notepad',
    label: 'Not',
    userRadius: 'rounded-md',
    botRadius: 'rounded-md',
    extraUserClass: 'border-y-2 border-dotted border-white/40',
    extraBotClass: 'border-y-2 border-dotted',
  },
  {
    id: 'oval',
    label: 'Oval',
    userRadius: 'rounded-[40px] px-5',
    botRadius: 'rounded-[40px] px-5',
  },
  {
    id: 'ribbon',
    label: 'Şerit',
    userRadius: 'rounded-l-full rounded-r-md',
    botRadius: 'rounded-r-full rounded-l-md',
  },
  {
    id: 'elevated',
    label: 'Kabartmalı',
    userRadius: 'rounded-2xl rounded-tr-sm',
    botRadius: 'rounded-2xl rounded-tl-sm',
    extraUserClass: 'shadow-lg shadow-slate-900/20 dark:shadow-indigo-950/50',
    extraBotClass: 'shadow-lg shadow-slate-900/10 dark:shadow-black/50',
  },
];

export function getFontFamilyCss(id: FontFamilyId): string {
  return FONT_FAMILY_OPTIONS.find((o) => o.id === id)?.cssFamily ?? FONT_FAMILY_OPTIONS[0].cssFamily;
}

export function getFontSizeClass(id: FontSizeId): string {
  return FONT_SIZE_OPTIONS.find((o) => o.id === id)?.pxClass ?? FONT_SIZE_OPTIONS[1].pxClass;
}

export function getBgPalette(id: BgPaletteId) {
  return BG_PALETTE_OPTIONS.find((o) => o.id === id) ?? BG_PALETTE_OPTIONS[0];
}

export function getBubbleShape(id: BubbleShapeId): BubbleShapeOption {
  return BUBBLE_SHAPE_OPTIONS.find((o) => o.id === id) ?? BUBBLE_SHAPE_OPTIONS[0];
}
