import {
  Award,
  BookOpen,
  Calculator,
  Car,
  Gamepad2,
  Grid3X3,
  Layers,
  Link2,
  Palette,
  Puzzle,
  Smile,
  Sparkles,
  Timer,
  Trophy,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { GAME_LIST, getUnlockedBadges, type GameStats } from '../lib/games';
import { retroMusic } from '../lib/retroMusic';
import type { ArcadeGameId, GameId } from '../types';
import { GameBackdrop } from './GameBackdrop';

interface GamesModalProps {
  isOpen: boolean;
  isAgentMode: boolean;
  activeGameId: GameId | null;
  gameStats: GameStats;
  retroMuted: boolean;
  onToggleRetroMute: () => void;
  onClose: () => void;
  onStartGame: (id: GameId, timedMode: boolean) => void;
  onOpenArcadeGame: (id: ArcadeGameId) => void;
  onEndGame: () => void;
}

const GAME_ICONS: Record<GameId, typeof Smile> = {
  emoji: Smile,
  resfebe: Puzzle,
  riddle: Sparkles,
  chain: Link2,
  hangman: Type,
  math: Calculator,
  story: BookOpen,
};

const GAME_ACCENTS: Record<GameId, string> = {
  emoji: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
  resfebe: 'bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300',
  riddle: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
  chain: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300',
  hangman: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
  math: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
  story: 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300',
};

const ARCADE_GAMES: ReadonlyArray<{
  id: ArcadeGameId;
  title: string;
  description: string;
  commandHint: string;
  Icon: typeof Grid3X3;
  accent: string;
}> = [
  {
    id: 'puzzle',
    title: 'Yapboz',
    description: 'İstanbul, Uzay, Bahçe ve Yarış görsellerini 3×3 veya 4×4 olarak tamamla.',
    commandHint: '“yapboz oyna”',
    Icon: Grid3X3,
    accent: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300',
  },
  {
    id: 'race',
    title: 'Araba Yarışı',
    description: 'Şerit değiştir, trafikten sıyrıl, altın ve kalkanları toplayıp rekor kır.',
    commandHint: '“araba yarışı”',
    Icon: Car,
    accent: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
  },
  {
    id: 'memory',
    title: 'Kart Eşleştirme',
    description: 'Kartları çevir, eşlerini en az hamlede bularak hafızanı yarıştır.',
    commandHint: '“kart eşleştirme”',
    Icon: Layers,
    accent: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/50 dark:text-fuchsia-300',
  },
  {
    id: 'coloring',
    title: 'Çizim & Boyama',
    description: '8 hazır boyama sayfası veya serbest tuvalde boya kovası, fırça ve çıkartmalarla çiz.',
    commandHint: '“boyama oyunu”',
    Icon: Palette,
    accent: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
  },
];

export function GamesModal({
  isOpen,
  isAgentMode,
  activeGameId,
  gameStats,
  retroMuted,
  onToggleRetroMute,
  onClose,
  onStartGame,
  onOpenArcadeGame,
  onEndGame,
}: GamesModalProps) {
  const [timedMode, setTimedMode] = useState(false);
  const [tab, setTab] = useState<'arcade' | 'voice'>('arcade');

  if (!isOpen) return null;

  const badges = getUnlockedBadges(gameStats);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="games-title"
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      onPointerDown={() => retroMusic.unlockAndResume()}
    >
      <GameBackdrop isAgentMode={isAgentMode} variant="chat" />
      <div
        className={`relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-2xl ${
          isAgentMode
            ? 'border-fuchsia-500/30 bg-black/88 text-zinc-100 backdrop-blur-md'
            : 'border-white/70 bg-white/88 text-slate-900 backdrop-blur-md dark:border-fuchsia-500/25 dark:bg-[#11141B]/88 dark:text-slate-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex h-14 shrink-0 items-center justify-between border-b px-5 ${
            isAgentMode
              ? 'border-zinc-800/80'
              : 'border-pink-200/70 dark:border-slate-800/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <Gamepad2
              className={`h-5 w-5 ${
                isAgentMode ? 'text-fuchsia-300' : 'text-pink-600 dark:text-pink-400'
              }`}
            />
            <h2 id="games-title" className="text-base font-semibold tracking-tight">
              Oyunlar ({ARCADE_GAMES.length + GAME_LIST.length})
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                retroMusic.unlockAndResume();
                onToggleRetroMute();
              }}
              aria-label={retroMuted ? 'Retro oyun müziğini aç' : 'Retro oyun müziğini kapat'}
              title={retroMuted ? 'Retro oyun müziğini aç' : 'Retro oyun müziğini kapat'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isAgentMode
                  ? 'text-fuchsia-200 hover:bg-zinc-900 hover:text-white'
                  : 'text-pink-600 hover:bg-pink-50 hover:text-pink-800 dark:text-pink-300 dark:hover:bg-white/10'
              }`}
            >
              {retroMuted ? (
                <VolumeX className="h-[18px] w-[18px]" />
              ) : (
                <Volume2 className="h-[18px] w-[18px]" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Oyunları kapat"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isAgentMode
                  ? 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
                  : 'text-slate-500 hover:bg-pink-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="guddusi-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
          {/* Category switcher: Ekran Oyunları vs Sesli Oyunlar */}
          <div
            role="tablist"
            aria-label="Oyun kategorileri"
            className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${
              isAgentMode ? 'bg-zinc-900/90' : 'bg-slate-100/90 dark:bg-slate-900'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'arcade'}
              onClick={() => setTab('arcade')}
              className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                tab === 'arcade'
                  ? isAgentMode
                    ? 'bg-fuchsia-600 text-white'
                    : 'bg-white text-slate-900 shadow-xs dark:bg-[#1E2430] dark:text-white'
                  : isAgentMode
                    ? 'text-zinc-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Ekran Oyunları ({ARCADE_GAMES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'voice'}
              onClick={() => setTab('voice')}
              className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                tab === 'voice'
                  ? isAgentMode
                    ? 'bg-fuchsia-600 text-white'
                    : 'bg-white text-slate-900 shadow-xs dark:bg-[#1E2430] dark:text-white'
                  : isAgentMode
                    ? 'text-zinc-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Sesli Oyunlar ({GAME_LIST.length})
            </button>
          </div>

          {tab === 'arcade' ? (
            <div className="space-y-3">
              <p
                className={`text-xs leading-relaxed ${
                  isAgentMode ? 'text-zinc-400' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Bu oyunlar ayrı tam oyun ekranında açılır; dokunarak veya klavyeyle oynayabilirsin.
              </p>
              {ARCADE_GAMES.map((game) => {
                const Icon = game.Icon;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      retroMusic.unlockAndResume();
                      onOpenArcadeGame(game.id);
                      onClose();
                    }}
                    className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left transition-colors ${
                      isAgentMode
                        ? 'border-zinc-800/90 bg-zinc-950/90 hover:border-fuchsia-500/50 hover:bg-zinc-900'
                        : 'border-slate-200/90 bg-white/95 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-[#14171F]/95 dark:hover:border-indigo-500/50 dark:hover:bg-[#1A1E28]'
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        isAgentMode ? 'bg-zinc-900 text-fuchsia-300' : game.accent
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold">{game.title}</span>
                        <span className="rounded-md bg-indigo-600/10 px-2 py-0.5 text-[10.5px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          Ayrı Ekran
                        </span>
                      </span>
                      <span
                        className={`mt-0.5 block text-xs leading-relaxed ${
                          isAgentMode ? 'text-zinc-400' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {game.description}
                      </span>
                      <span
                        className={`mt-1 block text-[11px] ${
                          isAgentMode ? 'text-zinc-500' : 'text-slate-500 dark:text-slate-500'
                        }`}
                      >
                        Komut: {game.commandHint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              {/* Score & streak summary */}
              <div
                className={`space-y-2 rounded-xl border p-3 text-xs ${
                  isAgentMode
                    ? 'border-fuchsia-500/30 bg-zinc-950/80'
                    : 'border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-pink-50/90 to-sky-50/90 dark:border-fuchsia-500/25 dark:from-fuchsia-950/40 dark:via-violet-950/40 dark:to-cyan-950/40'
                }`}
              >
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="flex items-center justify-center gap-1 text-[11px] opacity-75">
                      <Trophy className="h-3 w-3" />
                      <span>Toplam</span>
                    </p>
                    <p className="font-mono text-base font-bold tabular-nums">{gameStats.totalScore}</p>
                  </div>
                  <div>
                    <p className="text-[11px] opacity-75">En İyi Seri</p>
                    <p className="font-mono text-base font-bold tabular-nums">{gameStats.bestStreak}</p>
                  </div>
                  <div>
                    <p className="text-[11px] opacity-75">Oyun Sayısı</p>
                    <p className="font-mono text-base font-bold tabular-nums">{gameStats.gamesPlayed}</p>
                  </div>
                </div>
                {badges.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 border-t border-current/10 pt-2">
                    <Award className="mr-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    {badges.map((b) => (
                      <span
                        key={b}
                        className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-800 dark:bg-white/15 dark:text-white"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 60s timed race toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={timedMode}
                onClick={() => setTimedMode((p) => !p)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                  timedMode
                    ? 'border-rose-400 bg-rose-500 text-white'
                    : isAgentMode
                      ? 'border-zinc-800 bg-zinc-950/90 text-zinc-200 hover:bg-zinc-900'
                      : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#14171F]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Timer className="h-4 w-4 shrink-0" />
                  <span>60 Saniyelik Süreli Yarış Modu</span>
                </span>
                <span>{timedMode ? 'Açık' : 'Kapalı'}</span>
              </button>

              {GAME_LIST.map((game) => {
                const Icon = GAME_ICONS[game.id];
                const isCurrent = activeGameId === game.id;
                const best = gameStats.bestByGame[game.id] ?? 0;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      onStartGame(game.id, timedMode && game.id !== 'story');
                      onClose();
                    }}
                    className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left transition-colors ${
                      isCurrent
                        ? isAgentMode
                          ? 'border-fuchsia-400/70 bg-fuchsia-950/40 text-white'
                          : 'border-pink-400 bg-pink-50/90 dark:border-pink-500/70 dark:bg-pink-950/35'
                        : isAgentMode
                          ? 'border-zinc-800/90 bg-zinc-950/90 hover:border-fuchsia-500/50 hover:bg-zinc-900'
                          : 'border-slate-200/90 bg-white/95 hover:border-pink-300 hover:bg-amber-50/60 dark:border-slate-800 dark:bg-[#14171F]/95 dark:hover:border-pink-500/50 dark:hover:bg-[#1A1E28]'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isAgentMode ? 'bg-zinc-900 text-fuchsia-300' : GAME_ACCENTS[game.id]
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold">{game.title}</span>
                        <span className="flex items-center gap-1.5">
                          {best > 0 && (
                            <span className="font-mono text-[11px] opacity-70 tabular-nums">
                              Rekor: {best}
                            </span>
                          )}
                          {isCurrent && (
                            <span
                              className={`text-[11px] font-semibold ${
                                isAgentMode ? 'text-fuchsia-300' : 'text-pink-700 dark:text-pink-400'
                              }`}
                            >
                              Aktif
                            </span>
                          )}
                        </span>
                      </span>
                      <span
                        className={`mt-0.5 block text-xs leading-relaxed ${
                          isAgentMode ? 'text-zinc-400' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {game.description}
                      </span>
                      <span
                        className={`mt-1 block text-[11px] ${
                          isAgentMode ? 'text-zinc-500' : 'text-slate-500 dark:text-slate-500'
                        }`}
                      >
                        Sesli komut: {game.voiceHint}
                      </span>
                    </span>
                  </button>
                );
              })}

              {activeGameId && (
                <button
                  type="button"
                  onClick={() => {
                    onEndGame();
                    onClose();
                  }}
                  className={`mt-2 min-h-[40px] w-full rounded-xl border text-xs font-semibold transition-colors ${
                    isAgentMode
                      ? 'border-zinc-700 bg-zinc-950/90 text-zinc-200 hover:bg-zinc-900 hover:text-white'
                      : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  Aktif Oyunu Bitir
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

