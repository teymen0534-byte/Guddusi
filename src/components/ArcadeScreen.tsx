import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Car,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Grid3X3,
  Heart,
  Layers,
  Moon,
  Music,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
  Anchor,
  Compass,
  Crown,
  Diamond,
  Flower2,
  Gift,
  Palette,
  Rocket,
} from 'lucide-react';
import {
  pickPraise,
  preloadSweetVoiceSet,
  speakKidsPraise,
  stopKidsPraiseSpeech,
} from '../lib/praise';
import { PERSONA_CONFIGS } from '../lib/personas';
import type { ArcadeGameId } from '../types';
import { ColoringGame } from './ColoringGame';

export interface ArcadeBestScores {
  puzzleMoves: number | null;
  raceScore: number;
  memoryMoves: number | null;
}

const ARCADE_STORAGE_KEY = 'guddusi_arcade_scores_v1';

export function loadArcadeScores(): ArcadeBestScores {
  try {
    const raw = localStorage.getItem(ARCADE_STORAGE_KEY);
    if (!raw) return { puzzleMoves: null, raceScore: 0, memoryMoves: null };
    const p = JSON.parse(raw) as Partial<ArcadeBestScores>;
    return {
      puzzleMoves: typeof p.puzzleMoves === 'number' ? p.puzzleMoves : null,
      raceScore: typeof p.raceScore === 'number' ? p.raceScore : 0,
      memoryMoves: typeof p.memoryMoves === 'number' ? p.memoryMoves : null,
    };
  } catch {
    return { puzzleMoves: null, raceScore: 0, memoryMoves: null };
  }
}

function saveArcadeScores(scores: ArcadeBestScores): void {
  try {
    localStorage.setItem(ARCADE_STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // ignore storage errors
  }
}

export function detectArcadeGameCommand(text: string): ArcadeGameId | null {
  const lower = text.toLocaleLowerCase('tr-TR').trim();
  if (/yapboz|puzzle|pazıl|yap\s*boz/.test(lower)) return 'puzzle';
  if (/araba\s*yarış|yarış\s*oyun|araba\s*oyun|racing|yarışa\s*başla/.test(lower)) return 'race';
  if (/kart\s*eşleştir|hafıza\s*oyun|eşleştirme\s*oyun|memory\s*game|kart\s*oyun/.test(lower)) {
    return 'memory';
  }
  if (/boyama|çizim\s*oyun|resim\s*çiz|boya\s*oyun|boyama\s*yap|çizim\s*yap/.test(lower)) {
    return 'coloring';
  }
  return null;
}

function playSfx(kind: 'click' | 'match' | 'win' | 'coin' | 'crash' | 'shield', muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const playTone = (freq: number, delay: number, dur: number, type: OscillatorType = 'triangle', vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };
    if (kind === 'click') playTone(520, 0, 0.06, 'sine', 0.06);
    else if (kind === 'coin') {
      playTone(880, 0, 0.08, 'sine', 0.08);
      playTone(1320, 0.06, 0.14, 'sine', 0.07);
    } else if (kind === 'shield') {
      playTone(440, 0, 0.1, 'triangle', 0.08);
      playTone(660, 0.07, 0.15, 'triangle', 0.08);
    } else if (kind === 'match') {
      playTone(587, 0, 0.1, 'triangle', 0.09);
      playTone(880, 0.08, 0.18, 'triangle', 0.09);
    } else if (kind === 'win') {
      [523, 659, 784, 1046].forEach((f, i) => playTone(f, i * 0.09, 0.24, 'triangle', 0.09));
    } else if (kind === 'crash') {
      playTone(160, 0, 0.24, 'sawtooth', 0.1);
      playTone(90, 0.08, 0.28, 'sawtooth', 0.09);
    }
    window.setTimeout(() => void ctx.close().catch(() => {}), 900);
  } catch {
    // ignore audio errors
  }
}

/* =========================== 1. YAPBOZ (PUZZLE) =========================== */

type PuzzleArtId = 'istanbul' | 'space' | 'garden' | 'track';

const PUZZLE_ARTS: ReadonlyArray<{ id: PuzzleArtId; label: string }> = [
  { id: 'istanbul', label: 'İstanbul' },
  { id: 'space', label: 'Uzay' },
  { id: 'garden', label: 'Bahçe' },
  { id: 'track', label: 'Yarış' },
];

function drawPuzzleArtwork(artId: PuzzleArtId, size = 480): string {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  if (artId === 'istanbul') {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#1D2258');
    g.addColorStop(0.5, '#C14C70');
    g.addColorStop(0.68, '#F9A65C');
    g.addColorStop(1, '#10213E');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Sun
    ctx.fillStyle = '#FFF2C0';
    ctx.beginPath();
    ctx.arc(size * 0.52, size * 0.48, size * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Sea
    const wg = ctx.createLinearGradient(0, size * 0.64, 0, size);
    wg.addColorStop(0, '#362B5C');
    wg.addColorStop(1, '#0D1730');
    ctx.fillStyle = wg;
    ctx.fillRect(0, size * 0.64, size, size * 0.36);

    // Reflections
    ctx.fillStyle = 'rgba(255, 224, 150, 0.6)';
    for (let i = 0; i < 14; i += 1) {
      const rw = size * (0.28 - i * 0.012);
      ctx.fillRect(size * 0.52 - rw / 2 + Math.sin(i) * 10, size * 0.66 + i * 11, rw, 5);
    }

    // Mosque dome & minarets silhouette
    ctx.fillStyle = '#120C22';
    ctx.beginPath();
    ctx.arc(size * 0.52, size * 0.64, size * 0.15, Math.PI, 0);
    ctx.fill();
    [0.33, 0.71].forEach((mx) => {
      ctx.fillRect(size * mx - 6, size * 0.32, 12, size * 0.33);
      ctx.beginPath();
      ctx.moveTo(size * mx - 8, size * 0.32);
      ctx.lineTo(size * mx, size * 0.24);
      ctx.lineTo(size * mx + 8, size * 0.32);
      ctx.fill();
    });
    // Galata tower
    ctx.fillRect(size * 0.12, size * 0.38, size * 0.09, size * 0.27);
    ctx.beginPath();
    ctx.moveTo(size * 0.105, size * 0.38);
    ctx.lineTo(size * 0.165, size * 0.27);
    ctx.lineTo(size * 0.225, size * 0.38);
    ctx.fill();
    // Birds
    ctx.strokeStyle = '#120C22';
    ctx.lineWidth = 4;
    [
      [0.28, 0.22],
      [0.62, 0.18],
      [0.78, 0.26],
    ].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(size * bx - 9, size * by, 9, Math.PI, 0);
      ctx.arc(size * bx + 9, size * by, 9, Math.PI, 0);
      ctx.stroke();
    });
  } else if (artId === 'space') {
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#090A2A');
    g.addColorStop(0.55, '#25155A');
    g.addColorStop(1, '#0F3460');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 65; i += 1) {
      const sx = ((i * 97) % 100) * (size / 100);
      const sy = ((i * 53) % 100) * (size / 100);
      ctx.fillStyle = i % 3 === 0 ? '#7DD3FC' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 4) + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Ringed planet
    ctx.save();
    ctx.translate(size * 0.56, size * 0.45);
    ctx.rotate(-0.35);
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.34, size * 0.08, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const pg = ctx.createRadialGradient(size * 0.48, size * 0.38, 10, size * 0.56, size * 0.45, size * 0.22);
    pg.addColorStop(0, '#FDE68A');
    pg.addColorStop(0.5, '#FB7185');
    pg.addColorStop(1, '#581C87');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(size * 0.56, size * 0.45, size * 0.21, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(size * 0.56, size * 0.45);
    ctx.rotate(-0.35);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.34, size * 0.08, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // Rocket
    ctx.save();
    ctx.translate(size * 0.24, size * 0.72);
    ctx.rotate(-0.6);
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.moveTo(-16, 40);
    ctx.lineTo(0, 88);
    ctx.lineTo(16, 40);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(32, -8, 22, 42);
    ctx.lineTo(-22, 42);
    ctx.quadraticCurveTo(-32, -8, 0, -56);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (artId === 'garden') {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#38BDF8');
    g.addColorStop(0.58, '#BAE6FD');
    g.addColorStop(0.58, '#22C55E');
    g.addColorStop(1, '#15803D');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Rainbow
    const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
    cols.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.62, size * 0.44 - i * 14, Math.PI, 0);
      ctx.stroke();
    });
    // Flowers
    [
      [0.2, 0.78, '#F43F5E'],
      [0.42, 0.84, '#FACC15'],
      [0.64, 0.76, '#EC4899'],
      [0.82, 0.86, '#A855F7'],
    ].forEach(([fx, fy, col]) => {
      const x = size * (fx as number);
      const y = size * (fy as number);
      ctx.fillStyle = col as string;
      for (let p = 0; p < 6; p += 1) {
        const a = (Math.PI * 2 * p) / 6;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, size, size);
    // Track curve
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(size * 0.14, size);
    ctx.lineTo(size * 0.36, 0);
    ctx.lineTo(size * 0.64, 0);
    ctx.lineTo(size * 0.86, size);
    ctx.closePath();
    ctx.fill();
    // Red/white kerbs
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#EF4444' : '#FFFFFF';
      const y = i * (size / 10);
      const lx = size * 0.36 - (y / size) * size * 0.22;
      const rx = size * 0.64 + (y / size) * size * 0.22;
      ctx.fillRect(lx - 10, y, 14, size / 10);
      ctx.fillRect(rx - 4, y, 14, size / 10);
    }
    // Center dashes
    ctx.fillStyle = '#FACC15';
    for (let i = 0; i < 8; i += 1) {
      ctx.fillRect(size * 0.5 - 6, i * 62 + 12, 12, 34);
    }
    // Hero red sports car
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(size * 0.38, size * 0.42, size * 0.24, size * 0.38, 28);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(size * 0.42, size * 0.49, size * 0.16, size * 0.11, 10);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(size * 0.4, size * 0.44, 18, 8);
    ctx.fillRect(size * 0.56, size * 0.44, 18, 8);
  }
  return c.toDataURL('image/png');
}

function PuzzleGame({
  muted,
  bestMoves,
  onWin,
  onPraise,
}: {
  muted: boolean;
  bestMoves: number | null;
  onWin: (moves: number) => void;
  onPraise?: (text: string, big?: boolean) => void;
}) {
  const [artId, setArtId] = useState<PuzzleArtId>('istanbul');
  const [gridSize, setGridSize] = useState<3 | 4>(3);
  const [tiles, setTiles] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const imageUrl = useMemo(() => drawPuzzleArtwork(artId, 480), [artId]);

  const shuffle = useCallback((size: 3 | 4) => {
    const total = size * size;
    const arr = Array.from({ length: total }, (_, i) => i);
    for (let i = total - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    // Ensure not already solved
    if (arr.every((val, idx) => val === idx)) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    setTiles(arr);
    setSelected(null);
    setMoves(0);
    setWon(false);
  }, []);

  useEffect(() => {
    shuffle(gridSize);
  }, [gridSize, artId, shuffle]);

  const handleTileClick = (idx: number) => {
    if (won) return;
    playSfx('click', muted);
    if (selected === null) {
      setSelected(idx);
      return;
    }
    if (selected === idx) {
      setSelected(null);
      return;
    }
    const next = [...tiles];
    [next[selected], next[idx]] = [next[idx], next[selected]];
    const nextMoves = moves + 1;
    setTiles(next);
    setSelected(null);
    setMoves(nextMoves);

    if (next.every((val, i) => val === i)) {
      setWon(true);
      playSfx('win', muted);
      onPraise?.(pickPraise('win'), true);
      onWin(nextMoves);
    } else if (next[idx] === idx || next[selected] === selected) {
      onPraise?.(pickPraise('general'), false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[440px] flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {PUZZLE_ARTS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setArtId(a.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                artId === a.id
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-white/15 bg-white/10 text-white/85 hover:bg-white/20'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {([3, 4] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setGridSize(sz)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold ${
                gridSize === sz
                  ? 'border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-white/15 bg-white/10 text-white/85 hover:bg-white/20'
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>
      </div>

      <div className="flex w-full max-w-[440px] items-center justify-between rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs text-white">
        <span className="font-mono tabular-nums">Hamle: {moves}</span>
        <span className="font-mono tabular-nums">
          Rekor: {bestMoves !== null ? `${bestMoves} hamle` : '—'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 font-semibold hover:bg-white/25"
          >
            {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showPreview ? 'Gizle' : 'Örnek'}</span>
          </button>
          <button
            type="button"
            onClick={() => shuffle(gridSize)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 font-semibold hover:bg-white/25"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Karıştır</span>
          </button>
        </div>
      </div>

      <div className="relative aspect-square w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/20 bg-slate-950/60 p-2 shadow-2xl">
        {showPreview ? (
          <img
            src={imageUrl}
            alt="Yapboz tam görünümü"
            className="h-full w-full rounded-xl object-cover"
          />
        ) : (
          <div
            className="grid h-full w-full gap-1"
            style={{
              gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
            }}
          >
            {tiles.map((pieceIndex, slotIndex) => {
              const row = Math.floor(pieceIndex / gridSize);
              const col = pieceIndex % gridSize;
              const isSelected = selected === slotIndex;
              const isCorrect = pieceIndex === slotIndex;
              const posX = (col / (gridSize - 1)) * 100;
              const posY = (row / (gridSize - 1)) * 100;
              return (
                <button
                  key={`${slotIndex}-${pieceIndex}`}
                  type="button"
                  onClick={() => handleTileClick(slotIndex)}
                  aria-label={`Parça ${slotIndex + 1}`}
                  style={{
                    backgroundImage: `url(${imageUrl})`,
                    backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                    backgroundPosition: `${posX}% ${posY}%`,
                  }}
                  className={`relative rounded-lg transition-transform ${
                    isSelected
                      ? 'z-10 scale-[0.95] ring-3 ring-amber-300'
                      : isCorrect && !won
                        ? 'ring-1 ring-emerald-400/70'
                        : 'hover:brightness-110'
                  }`}
                >
                  {!won && (
                    <span className="absolute right-1 bottom-1 rounded bg-black/55 px-1 text-[10px] font-bold text-white/90">
                      {pieceIndex + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {won && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/75 p-6 text-center backdrop-blur-xs">
            <Trophy className="h-12 w-12 text-amber-300" />
            <p className="text-xl font-bold text-white">Harika! Yapboz Tamamlandı</p>
            <p className="text-sm text-white/85">{moves} hamlede çözdün!</p>
            <button
              type="button"
              onClick={() => shuffle(gridSize)}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Tekrar Oyna</span>
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-white/75">
        İki parçaya sırayla dokunarak yerlerini değiştir ve resmi tamamla.
      </p>
    </div>
  );
}

/* =========================== 2. ARABA YARIŞI =========================== */

interface RoadEntity {
  id: number;
  lane: number; // 0, 1, 2
  y: number;
  kind: 'car' | 'coin' | 'shield';
  color: string;
}

function CarRaceGame({
  muted,
  bestScore,
  onGameOver,
  onPraise,
}: {
  muted: boolean;
  bestScore: number;
  onGameOver: (score: number) => void;
  onPraise?: (text: string, big?: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);

  const stateRef = useRef({
    lane: 1,
    carX: 1,
    speed: 320,
    turbo: false,
    score: 0,
    distance: 0,
    spawnTimer: 0,
    shieldTimer: 0,
    roadOffset: 0,
    entities: [] as RoadEntity[],
    nextId: 1,
    status: 'ready' as 'ready' | 'playing' | 'over',
  });

  const startRace = useCallback(() => {
    stateRef.current = {
      lane: 1,
      carX: 1,
      speed: 320,
      turbo: false,
      score: 0,
      distance: 0,
      spawnTimer: 0.4,
      shieldTimer: 0,
      roadOffset: 0,
      entities: [],
      nextId: 1,
      status: 'playing',
    };
    setScore(0);
    setShieldActive(false);
    setStatus('playing');
  }, []);

  const steer = useCallback(
    (dir: -1 | 1) => {
      if (stateRef.current.status !== 'playing') return;
      stateRef.current.lane = Math.max(0, Math.min(2, stateRef.current.lane + dir));
      playSfx('click', muted);
    },
    [muted],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        steer(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        steer(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        if (stateRef.current.status === 'playing') {
          e.preventDefault();
          stateRef.current.turbo = true;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        stateRef.current.turbo = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [steer]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const W = 360;
    const H = 520;
    const laneCenters = [W * 0.23, W * 0.5, W * 0.77];

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const st = stateRef.current;

      if (ctx) {
        if (st.status === 'playing') {
          const effSpeed = st.speed * (st.turbo ? 1.55 : 1);
          st.roadOffset = (st.roadOffset + effSpeed * dt) % 64;
          st.distance += effSpeed * dt;
          st.speed = Math.min(680, 320 + st.distance * 0.015);
          st.carX += (st.lane - st.carX) * Math.min(1, dt * 14);
          if (st.shieldTimer > 0) {
            st.shieldTimer = Math.max(0, st.shieldTimer - dt);
            setShieldActive(st.shieldTimer > 0);
          }

          st.spawnTimer -= dt;
          if (st.spawnTimer <= 0) {
            const lane = Math.floor(Math.random() * 3);
            const roll = Math.random();
            if (roll < 0.22) {
              st.entities.push({ id: st.nextId++, lane, y: -40, kind: 'coin', color: '#FACC15' });
            } else if (roll < 0.28 && st.shieldTimer <= 0) {
              st.entities.push({ id: st.nextId++, lane, y: -40, kind: 'shield', color: '#38BDF8' });
            } else {
              const carColors = ['#3B82F6', '#10B981', '#A855F7', '#F97316', '#EC4899'];
              st.entities.push({
                id: st.nextId++,
                lane,
                y: -80,
                kind: 'car',
                color: carColors[Math.floor(Math.random() * carColors.length)],
              });
            }
            st.spawnTimer = Math.max(0.38, 1.05 - st.speed / 1100);
          }

          const playerX = laneCenters[0] + (laneCenters[2] - laneCenters[0]) * (st.carX / 2);
          const playerY = H - 96;

          const alive: RoadEntity[] = [];
          for (const ent of st.entities) {
            ent.y += effSpeed * dt * (ent.kind === 'car' ? 0.72 : 0.95);
            const ex = laneCenters[ent.lane];
            const dx = Math.abs(ex - playerX);
            const dy = Math.abs(ent.y - playerY);

            if (ent.kind === 'coin' && dx < 36 && dy < 44) {
              st.score += 25;
              setScore(Math.floor(st.score));
              playSfx('coin', muted);
              onPraise?.(pickPraise('general'), false);
              continue;
            }
            if (ent.kind === 'shield' && dx < 38 && dy < 44) {
              st.shieldTimer = 6;
              setShieldActive(true);
              playSfx('shield', muted);
              onPraise?.('Süpersin! Kalkan aldın!', true);
              continue;
            }
            if (ent.kind === 'car' && dx < 42 && dy < 66) {
              if (st.shieldTimer > 0) {
                st.shieldTimer = 0;
                setShieldActive(false);
                playSfx('shield', muted);
                continue;
              }
              st.status = 'over';
              setStatus('over');
              const finalScore = Math.floor(st.score);
              setScore(finalScore);
              playSfx('crash', muted);
              onGameOver(finalScore);
              alive.push(ent);
              continue;
            }
            if (ent.y < H + 90) alive.push(ent);
          }
          st.entities = alive;

          st.score += dt * (st.turbo ? 24 : 12);
          setScore(Math.floor(st.score));
        }

        // Draw background grass/shoulders
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(28, 0, W - 56, H);

        // Kerbs
        for (let y = -64; y < H + 64; y += 32) {
          const offsetY = y + (st.roadOffset % 64);
          ctx.fillStyle = Math.floor((y + 64) / 32) % 2 === 0 ? '#EF4444' : '#F8FAFC';
          ctx.fillRect(18, offsetY, 12, 32);
          ctx.fillRect(W - 30, offsetY, 12, 32);
        }

        // Lane dividers
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        [W * 0.365, W * 0.635].forEach((lx) => {
          for (let y = -64; y < H + 64; y += 64) {
            ctx.fillRect(lx - 3, y + st.roadOffset, 6, 36);
          }
        });

        // Draw entities
        for (const ent of st.entities) {
          const ex = laneCenters[ent.lane];
          if (ent.kind === 'coin') {
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.arc(ex, ent.y, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(ex - 4, ent.y - 4, 5, 0, Math.PI * 2);
            ctx.fill();
          } else if (ent.kind === 'shield') {
            ctx.fillStyle = '#38BDF8';
            ctx.beginPath();
            ctx.arc(ex, ent.y, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#E0F2FE';
            ctx.lineWidth = 3;
            ctx.stroke();
          } else {
            ctx.fillStyle = '#0B0F19';
            ctx.fillRect(ex - 26, ent.y - 26, 6, 16);
            ctx.fillRect(ex + 20, ent.y - 26, 6, 16);
            ctx.fillRect(ex - 26, ent.y + 12, 6, 16);
            ctx.fillRect(ex + 20, ent.y + 12, 6, 16);
            ctx.fillStyle = ent.color;
            ctx.beginPath();
            ctx.roundRect(ex - 22, ent.y - 36, 44, 72, 12);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.roundRect(ex - 16, ent.y - 10, 32, 22, 6);
            ctx.fill();
            ctx.fillStyle = '#FCA5A5';
            ctx.fillRect(ex - 16, ent.y + 29, 10, 5);
            ctx.fillRect(ex + 6, ent.y + 29, 10, 5);
          }
        }

        // Draw player car
        const playerX = laneCenters[0] + (laneCenters[2] - laneCenters[0]) * (st.carX / 2);
        const playerY = H - 96;

        if (st.shieldTimer > 0) {
          ctx.strokeStyle = 'rgba(56,189,248,0.85)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(playerX, playerY, 48, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (st.turbo && st.status === 'playing') {
          ctx.fillStyle = '#FB923C';
          ctx.beginPath();
          ctx.moveTo(playerX - 10, playerY + 38);
          ctx.lineTo(playerX, playerY + 64 + Math.random() * 14);
          ctx.lineTo(playerX + 10, playerY + 38);
          ctx.fill();
        }
        // Wheels
        ctx.fillStyle = '#09090B';
        ctx.fillRect(playerX - 27, playerY - 26, 6, 17);
        ctx.fillRect(playerX + 21, playerY - 26, 6, 17);
        ctx.fillRect(playerX - 27, playerY + 11, 6, 17);
        ctx.fillRect(playerX + 21, playerY + 11, 6, 17);
        // Body
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(playerX - 23, playerY - 38, 46, 76, 13);
        ctx.fill();
        // Racing stripe
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(playerX - 4, playerY - 36, 8, 72);
        // Windshield
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.roundRect(playerX - 16, playerY - 18, 32, 18, 6);
        ctx.fill();
        // Headlights
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(playerX - 17, playerY - 36, 10, 5);
        ctx.fillRect(playerX + 7, playerY - 36, 10, 5);
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [muted, onGameOver]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[360px] items-center justify-between rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs text-white">
        <span className="font-mono font-bold tabular-nums">Skor: {score}</span>
        {shieldActive && (
          <span className="inline-flex items-center gap-1 rounded bg-sky-500/30 px-2 py-0.5 font-semibold text-sky-200">
            <Shield className="h-3 w-3" /> Kalkan
          </span>
        )}
        <span className="font-mono tabular-nums">Rekor: {bestScore}</span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-slate-950 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={360}
          height={520}
          className="block h-[420px] w-auto max-w-full sm:h-[480px]"
        />

        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/70 p-6 text-center backdrop-blur-xs">
            <Car className="h-12 w-12 text-rose-400" />
            <p className="text-xl font-bold text-white">
              {status === 'ready' ? 'Araba Yarışı' : 'Kaza Yaptın!'}
            </p>
            <p className="text-sm text-white/80">
              {status === 'ready'
                ? 'Trafikten sıyrıl, altınları ve kalkanları topla!'
                : `Skorun: ${score} · Rekor: ${Math.max(score, bestScore)}`}
            </p>
            <button
              type="button"
              onClick={startRace}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-rose-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{status === 'ready' ? 'Yarışı Başlat' : 'Tekrar Yarış'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Big touch & desktop steering controls */}
      <div className="grid w-full max-w-[360px] grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => steer(-1)}
          aria-label="Sola geç"
          className="flex h-12 items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 text-sm font-bold text-white active:scale-95 active:bg-white/25"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Sol</span>
        </button>
        <button
          type="button"
          onPointerDown={() => {
            stateRef.current.turbo = true;
          }}
          onPointerUp={() => {
            stateRef.current.turbo = false;
          }}
          onPointerLeave={() => {
            stateRef.current.turbo = false;
          }}
          className="flex h-12 items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/25 text-sm font-bold text-amber-200 active:scale-95 active:bg-amber-500/45"
        >
          <Zap className="h-4 w-4" />
          <span>Turbo</span>
        </button>
        <button
          type="button"
          onClick={() => steer(1)}
          aria-label="Sağa geç"
          className="flex h-12 items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 text-sm font-bold text-white active:scale-95 active:bg-white/25"
        >
          <span>Sağ</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

/* =========================== 3. KART EŞLEŞTİRME =========================== */

const MEMORY_SYMBOLS = [
  { id: 'star', Icon: Star, bg: 'from-amber-400 to-orange-500' },
  { id: 'heart', Icon: Heart, bg: 'from-rose-400 to-pink-600' },
  { id: 'rocket', Icon: Rocket, bg: 'from-sky-400 to-blue-600' },
  { id: 'crown', Icon: Crown, bg: 'from-yellow-400 to-amber-600' },
  { id: 'moon', Icon: Moon, bg: 'from-indigo-400 to-violet-600' },
  { id: 'sun', Icon: Sun, bg: 'from-orange-300 to-amber-500' },
  { id: 'flower', Icon: Flower2, bg: 'from-fuchsia-400 to-rose-500' },
  { id: 'diamond', Icon: Diamond, bg: 'from-cyan-300 to-teal-500' },
  { id: 'flame', Icon: Flame, bg: 'from-orange-500 to-red-600' },
  { id: 'music', Icon: Music, bg: 'from-emerald-400 to-teal-600' },
  { id: 'gift', Icon: Gift, bg: 'from-pink-400 to-purple-600' },
  { id: 'anchor', Icon: Anchor, bg: 'from-slate-400 to-indigo-600' },
  { id: 'compass', Icon: Compass, bg: 'from-lime-400 to-emerald-600' },
] as const;

interface MemoryCard {
  uid: string;
  symbolId: string;
  flipped: boolean;
  matched: boolean;
}

function MemoryMatchGame({
  muted,
  bestMoves,
  onWin,
  onPraise,
}: {
  muted: boolean;
  bestMoves: number | null;
  onWin: (moves: number) => void;
  onPraise?: (text: string, big?: boolean) => void;
}) {
  const [pairsCount, setPairsCount] = useState<6 | 8 | 10>(8);
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  const setupBoard = useCallback((pairs: 6 | 8 | 10) => {
    const chosen = MEMORY_SYMBOLS.slice(0, pairs);
    const deck: MemoryCard[] = [...chosen, ...chosen]
      .map((item, idx) => ({
        uid: `${item.id}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        symbolId: item.id,
        flipped: false,
        matched: false,
      }))
      .sort(() => Math.random() - 0.5);
    setCards(deck);
    setOpenIndices([]);
    setMoves(0);
    setLocked(false);
    setWon(false);
  }, []);

  useEffect(() => {
    setupBoard(pairsCount);
  }, [pairsCount, setupBoard]);

  const handleFlip = (idx: number) => {
    if (locked || won || cards[idx].flipped || cards[idx].matched) return;
    playSfx('click', muted);
    const nextCards = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextOpen = [...openIndices, idx];
    setCards(nextCards);
    setOpenIndices(nextOpen);

    if (nextOpen.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextOpen;
      if (nextCards[a].symbolId === nextCards[b].symbolId) {
        playSfx('match', muted);
        const matchedDeck = nextCards.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c,
        );
        setCards(matchedDeck);
        setOpenIndices([]);
        if (matchedDeck.every((c) => c.matched)) {
          setWon(true);
          playSfx('win', muted);
          onPraise?.(pickPraise('win'), true);
          onWin(nextMoves);
        } else {
          onPraise?.(pickPraise('general'), false);
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)),
          );
          setOpenIndices([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  const matchedPairs = cards.filter((c) => c.matched).length / 2;
  const colsClass = pairsCount === 10 ? 'grid-cols-5' : 'grid-cols-4';

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[460px] flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(
            [
              { count: 6, label: 'Kolay (12)' },
              { count: 8, label: 'Orta (16)' },
              { count: 10, label: 'Zor (20)' },
            ] as const
          ).map((lv) => (
            <button
              key={lv.count}
              type="button"
              onClick={() => setPairsCount(lv.count)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                pairsCount === lv.count
                  ? 'border-fuchsia-400 bg-fuchsia-600 text-white'
                  : 'border-white/15 bg-white/10 text-white/85 hover:bg-white/20'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setupBoard(pairsCount)}
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Yeni Oyun</span>
        </button>
      </div>

      <div className="flex w-full max-w-[460px] items-center justify-between rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs text-white">
        <span className="font-mono tabular-nums">
          Eşleşen: {matchedPairs}/{pairsCount}
        </span>
        <span className="font-mono tabular-nums">Hamle: {moves}</span>
        <span className="font-mono tabular-nums">
          Rekor: {bestMoves !== null ? `${bestMoves} hamle` : '—'}
        </span>
      </div>

      <div className="relative w-full max-w-[460px] rounded-2xl border border-white/20 bg-slate-950/55 p-3 shadow-2xl">
        <div className={`grid ${colsClass} gap-2`}>
          {cards.map((card, idx) => {
            const meta = MEMORY_SYMBOLS.find((s) => s.id === card.symbolId) ?? MEMORY_SYMBOLS[0];
            const Icon = meta.Icon;
            const revealed = card.flipped || card.matched;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(idx)}
                aria-label={revealed ? meta.id : `Kapalı kart ${idx + 1}`}
                className={`flex aspect-square items-center justify-center rounded-xl border transition-all duration-200 ${
                  revealed
                    ? `border-white/50 bg-gradient-to-br ${meta.bg} text-white shadow-lg ${
                        card.matched ? 'opacity-85 ring-2 ring-emerald-300' : ''
                      }`
                    : 'border-white/20 bg-white/12 text-white/45 hover:scale-[1.03] hover:bg-white/20'
                }`}
              >
                {revealed ? (
                  <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
                ) : (
                  <Sparkles className="h-5 w-5" />
                )}
              </button>
            );
          })}
        </div>

        {won && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-slate-950/75 p-6 text-center backdrop-blur-xs">
            <Trophy className="h-12 w-12 text-amber-300" />
            <p className="text-xl font-bold text-white">Tebrikler! Hepsini Eşleştirdin</p>
            <p className="text-sm text-white/85">{moves} hamlede bitirdin!</p>
            <button
              type="button"
              onClick={() => setupBoard(pairsCount)}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-fuchsia-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-fuchsia-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Tekrar Oyna</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================== DEDICATED ARCADE SCREEN =========================== */

interface ArcadeScreenProps {
  gameId: ArcadeGameId;
  retroMuted: boolean;
  isKidsMode?: boolean;
  kidsPersona?: 'cilek' | 'aslan';
  onToggleRetroMute: () => void;
  onSelectGame: (id: ArcadeGameId) => void;
  onBackToGames: () => void;
  onClose: () => void;
}

const ARCADE_META: ReadonlyArray<{
  id: ArcadeGameId;
  title: string;
  Icon: typeof Grid3X3;
}> = [
  { id: 'puzzle', title: 'Yapboz', Icon: Grid3X3 },
  { id: 'race', title: 'Araba Yarışı', Icon: Car },
  { id: 'memory', title: 'Kart Eşleştirme', Icon: Layers },
  { id: 'coloring', title: 'Çizim & Boyama', Icon: Palette },
];

export function ArcadeScreen({
  gameId,
  retroMuted,
  isKidsMode = false,
  kidsPersona,
  onToggleRetroMute,
  onSelectGame,
  onBackToGames,
  onClose,
}: ArcadeScreenProps) {
  const [scores, setScores] = useState<ArcadeBestScores>(() => loadArcadeScores());
  const [praise, setPraise] = useState<{ text: string; big: boolean; id: number } | null>(null);
  const praiseTimerRef = useRef<number | null>(null);

  const showPraise = useCallback(
    (text: string, big = false) => {
      if (praiseTimerRef.current !== null) {
        window.clearTimeout(praiseTimerRef.current);
      }
      setPraise({ text, big, id: Date.now() });
      if (kidsPersona) {
        speakKidsPraise(text, kidsPersona, retroMuted, { big, delayMs: 0 });
      }
      praiseTimerRef.current = window.setTimeout(() => {
        setPraise(null);
        praiseTimerRef.current = null;
      }, big ? 2300 : 1650);
    },
    [kidsPersona, retroMuted],
  );

  useEffect(() => {
    if (kidsPersona) {
      preloadSweetVoiceSet(kidsPersona);
    }
  }, [kidsPersona]);

  useEffect(() => {
    if (retroMuted) {
      stopKidsPraiseSpeech();
    }
  }, [retroMuted]);

  useEffect(() => {
    return () => {
      if (praiseTimerRef.current !== null) {
        window.clearTimeout(praiseTimerRef.current);
      }
      stopKidsPraiseSpeech();
    };
  }, []);

  const handlePuzzleWin = useCallback((moves: number) => {
    setScores((prev) => {
      const next = {
        ...prev,
        puzzleMoves: prev.puzzleMoves === null ? moves : Math.min(prev.puzzleMoves, moves),
      };
      saveArcadeScores(next);
      return next;
    });
  }, []);

  const handleRaceOver = useCallback((score: number) => {
    setScores((prev) => {
      if (score <= prev.raceScore) return prev;
      const next = { ...prev, raceScore: score };
      saveArcadeScores(next);
      return next;
    });
  }, []);

  const handleMemoryWin = useCallback((moves: number) => {
    setScores((prev) => {
      const next = {
        ...prev,
        memoryMoves: prev.memoryMoves === null ? moves : Math.min(prev.memoryMoves, moves),
      };
      saveArcadeScores(next);
      return next;
    });
  }, []);

  const bgGradient =
    kidsPersona === 'cilek'
      ? 'from-rose-700 via-pink-700 to-fuchsia-900'
      : kidsPersona === 'aslan'
        ? 'from-sky-800 via-indigo-800 to-slate-900'
        : 'from-[#0F172A] via-[#1E1B4B] to-[#312E81]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ekran Oyunları"
      className={`fixed inset-0 z-50 flex flex-col bg-gradient-to-br ${bgGradient} text-white`}
    >
      {/* Top arcade bar */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/15 bg-black/25 px-4 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBackToGames}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold hover:bg-white/20"
          >
            <Gamepad2 className="h-4 w-4" />
            <span className="hidden sm:inline">Oyunlar</span>
          </button>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {ARCADE_META.map((item) => {
              const Icon = item.Icon;
              const active = item.id === gameId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectGame(item.id)}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-950'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const willUnmute = retroMuted;
              onToggleRetroMute();
              if (willUnmute) {
                playSfx('coin', false);
              }
            }}
            aria-label={retroMuted ? 'Oyun sesini aç' : 'Oyun sesini kapat'}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white"
          >
            {retroMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Oyun ekranını kapat"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Cheerful floating praise banner */}
      {praise && (
        <div
          key={praise.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-16 left-1/2 z-[60] -translate-x-1/2 animate-bounce"
        >
          <div
            className={`inline-flex items-center gap-2 rounded-2xl border-2 px-5 py-2 shadow-2xl ${
              praise.big
                ? 'border-amber-200 bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 text-base font-extrabold text-slate-950 sm:text-lg'
                : 'border-white/60 bg-emerald-500/95 text-sm font-bold text-white sm:text-base'
            }`}
          >
            <Sparkles className="h-5 w-5 shrink-0" />
            <span>
              {kidsPersona ? `${PERSONA_CONFIGS[kidsPersona].shortName}: ` : ''}
              {praise.text}
            </span>
          </div>
        </div>
      )}

      {/* Playfield */}
      <div className="guddusi-scroll min-h-0 flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center">
          {gameId === 'puzzle' && (
            <PuzzleGame
              muted={retroMuted}
              bestMoves={scores.puzzleMoves}
              onWin={handlePuzzleWin}
              onPraise={showPraise}
            />
          )}
          {gameId === 'race' && (
            <CarRaceGame
              muted={retroMuted}
              bestScore={scores.raceScore}
              onGameOver={handleRaceOver}
              onPraise={showPraise}
            />
          )}
          {gameId === 'memory' && (
            <MemoryMatchGame
              muted={retroMuted}
              bestMoves={scores.memoryMoves}
              onWin={handleMemoryWin}
              onPraise={showPraise}
            />
          )}
          {gameId === 'coloring' && (
            <ColoringGame
              muted={retroMuted}
              defaultPage={kidsPersona === 'aslan' ? 'lion' : 'strawberry'}
              onPraise={showPraise}
            />
          )}
        </div>
      </div>
    </div>
  );
}
