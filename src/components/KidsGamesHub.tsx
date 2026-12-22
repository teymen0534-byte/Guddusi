import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Car,
  Grid3X3,
  Layers,
  Palette,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PERSONA_CONFIGS } from '../lib/personas';
import {
  KIDS_PRAISE_GENERAL,
  getKidsGameStartLine,
  getKidsWelcomeLine,
  playPraiseChime,
  preloadSweetVoiceSet,
  speakKidsPraise,
  stopKidsPraiseSpeech,
} from '../lib/praise';
import type { ArcadeGameId } from '../types';

interface KidsGamesHubProps {
  persona: 'cilek' | 'aslan';
  muted: boolean;
  onToggleMute: () => void;
  onOpenGame: (id: ArcadeGameId) => void;
  onSwitchPersona: (id: 'guddusi' | 'cilek' | 'aslan') => void;
}

const KIDS_GAMES: ReadonlyArray<{
  id: ArcadeGameId;
  title: string;
  description: string;
  Icon: typeof Grid3X3;
  cardBg: string;
}> = [
  {
    id: 'coloring',
    title: 'Çizim & Boyama',
    description: 'Renkli fırçalar, boya kovası ve çıkartmalarla harika resimler yap!',
    Icon: Palette,
    cardBg: 'from-pink-500 via-rose-500 to-orange-400',
  },
  {
    id: 'puzzle',
    title: 'Yapboz',
    description: 'Parçaları doğru yerlerine koy, sevimli resimleri tamamla!',
    Icon: Grid3X3,
    cardBg: 'from-indigo-500 via-violet-500 to-purple-500',
  },
  {
    id: 'race',
    title: 'Araba Yarışı',
    description: 'Engellerden kaç, altınları topla ve rekor kır!',
    Icon: Car,
    cardBg: 'from-sky-500 via-blue-600 to-indigo-600',
  },
  {
    id: 'memory',
    title: 'Kart Eşleştirme',
    description: 'Aynı kartları bul ve hafızanı güçlendir!',
    Icon: Layers,
    cardBg: 'from-emerald-500 via-teal-500 to-cyan-500',
  },
];

export function KidsGamesHub({
  persona,
  muted,
  onToggleMute,
  onOpenGame,
  onSwitchPersona,
}: KidsGamesHubProps) {
  const config = PERSONA_CONFIGS[persona];
  const isCilek = persona === 'cilek';
  const [praiseIndex, setPraiseIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPraiseIndex((prev) => (prev + 1) % KIDS_PRAISE_GENERAL.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    preloadSweetVoiceSet(persona);
    if (!muted) {
      speakKidsPraise(getKidsWelcomeLine(persona), persona, muted, { force: true, delayMs: 0 });
    }
    return () => {
      stopKidsPraiseSpeech();
    };
  }, [persona, muted]);

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-8 sm:py-8 ${
        isCilek
          ? 'bg-gradient-to-br from-rose-100 via-pink-50 to-amber-100 dark:from-[#26111C] dark:via-[#1F1222] dark:to-[#241612]'
          : 'bg-gradient-to-br from-sky-100 via-amber-50 to-indigo-100 dark:from-[#0C1B2A] dark:via-[#121C2B] dark:to-[#1E1B2E]'
      }`}
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {/* Hero welcome card (games only — no chat/mic) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-5 shadow-lg sm:p-6 ${
            isCilek
              ? 'border-rose-200/90 bg-white/85 dark:border-rose-800/50 dark:bg-[#2A1522]/85'
              : 'border-sky-200/90 bg-white/85 dark:border-sky-800/50 dark:bg-[#132234]/85'
          }`}
        >
          <div className="flex items-center gap-4">
            {config.logoUrl && (
              <img
                src={config.logoUrl}
                alt={config.name}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-md ring-4 ring-white dark:ring-white/15 sm:h-20 sm:w-20"
              />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2
                  className={`text-2xl font-bold tracking-tight sm:text-3xl ${
                    isCilek ? 'text-rose-700 dark:text-rose-300' : 'text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {config.name} Oyun Alanı
                </h2>
                <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
              </div>
              <button
                type="button"
                onClick={() => {
                  playPraiseChime(muted, false);
                  speakKidsPraise(KIDS_PRAISE_GENERAL[praiseIndex], persona, muted, {
                    force: true,
                    delayMs: 0,
                  });
                }}
                className="mt-1 flex items-center gap-1.5 rounded-lg text-left text-sm font-semibold text-slate-700 transition-opacity hover:opacity-80 dark:text-slate-200"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                <span>{KIDS_PRAISE_GENERAL[praiseIndex]} İstediğin oyunu seç ve başla!</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const willUnmute = muted;
                onToggleMute();
                if (willUnmute) {
                  playPraiseChime(false, false);
                  speakKidsPraise(getKidsWelcomeLine(persona), persona, false, {
                    force: true,
                    delayMs: 0,
                  });
                }
              }}
              aria-label={muted ? 'Sesleri aç' : 'Sesleri kapat'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => onSwitchPersona(isCilek ? 'aslan' : 'cilek')}
              className={`min-h-[40px] rounded-xl px-3.5 text-xs font-bold text-white shadow-sm transition-transform hover:scale-105 ${
                isCilek ? 'bg-sky-600 hover:bg-sky-500' : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              {isCilek ? 'Aslan Çocuk' : 'Çilek Kız'}
            </button>
            <button
              type="button"
              onClick={() => onSwitchPersona('guddusi')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Guddusi</span>
            </button>
          </div>
        </div>

        {/* 4 Games Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {KIDS_GAMES.map((game) => {
            const Icon = game.Icon;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => {
                  playPraiseChime(muted, false);
                  speakKidsPraise(getKidsGameStartLine(persona, game.title), persona, muted, {
                    force: true,
                    delayMs: 0,
                  });
                  onOpenGame(game.id);
                }}
                className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${game.cardBg} p-6 text-left text-white shadow-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl active:scale-[0.98]`}
              >
                <div className="relative z-10 flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/25 backdrop-blur-xs transition-transform group-hover:scale-110">
                    <Icon className="h-9 w-9 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl font-bold tracking-tight">{game.title}</h3>
                    <p className="mt-1 text-sm font-medium leading-relaxed text-white/90">
                      {game.description}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-sm">
                      Oyna
                    </span>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full bg-white/15"
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
