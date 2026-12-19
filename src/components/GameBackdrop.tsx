interface GameBackdropProps {
  isAgentMode?: boolean;
  variant?: 'chat' | 'modal';
}

interface FloatingToken {
  glyph: string;
  left: string;
  top: string;
  size: string;
  delay: string;
  duration: string;
  rotate: string;
  opacity: string;
}

const FLOATING_TOKENS: ReadonlyArray<FloatingToken> = [
  { glyph: '🎲', left: '6%', top: '12%', size: 'text-3xl', delay: '0s', duration: '9s', rotate: '-12deg', opacity: 'opacity-50' },
  { glyph: '🧩', left: '88%', top: '14%', size: 'text-3xl', delay: '-2s', duration: '10.5s', rotate: '14deg', opacity: 'opacity-50' },
  { glyph: '✨', left: '16%', top: '34%', size: 'text-2xl', delay: '-1.2s', duration: '7.5s', rotate: '8deg', opacity: 'opacity-55' },
  { glyph: '🎯', left: '80%', top: '38%', size: 'text-3xl', delay: '-3.4s', duration: '11s', rotate: '-10deg', opacity: 'opacity-45' },
  { glyph: '🎈', left: '5%', top: '62%', size: 'text-4xl', delay: '-4s', duration: '12s', rotate: '6deg', opacity: 'opacity-45' },
  { glyph: '🌟', left: '91%', top: '66%', size: 'text-2xl', delay: '-0.8s', duration: '8.5s', rotate: '18deg', opacity: 'opacity-55' },
  { glyph: '🎨', left: '22%', top: '82%', size: 'text-3xl', delay: '-2.6s', duration: '9.8s', rotate: '-16deg', opacity: 'opacity-45' },
  { glyph: '🎮', left: '74%', top: '84%', size: 'text-3xl', delay: '-5s', duration: '11.4s', rotate: '10deg', opacity: 'opacity-50' },
  { glyph: '⚡', left: '48%', top: '10%', size: 'text-2xl', delay: '-1.8s', duration: '8s', rotate: '-6deg', opacity: 'opacity-45' },
  { glyph: '🌈', left: '42%', top: '88%', size: 'text-3xl', delay: '-3.1s', duration: '10.2s', rotate: '4deg', opacity: 'opacity-45' },
  { glyph: '🎵', left: '62%', top: '22%', size: 'text-2xl', delay: '-4.4s', duration: '9.2s', rotate: '12deg', opacity: 'opacity-40' },
  { glyph: '🎊', left: '30%', top: '54%', size: 'text-2xl', delay: '-2.2s', duration: '8.8s', rotate: '-14deg', opacity: 'opacity-35' },
];

interface ConfettiDot {
  left: string;
  top: string;
  color: string;
  size: string;
  delay: string;
  duration: string;
}

const CONFETTI_DOTS: ReadonlyArray<ConfettiDot> = [
  { left: '12%', top: '20%', color: 'bg-pink-400', size: 'h-3 w-3 rounded-sm', delay: '0s', duration: '6.5s' },
  { left: '28%', top: '16%', color: 'bg-amber-400', size: 'h-2.5 w-2.5 rounded-full', delay: '-1s', duration: '7.2s' },
  { left: '70%', top: '12%', color: 'bg-cyan-400', size: 'h-3.5 w-1.5 rounded-full', delay: '-2.3s', duration: '8s' },
  { left: '94%', top: '30%', color: 'bg-violet-400', size: 'h-3 w-3 rounded-sm', delay: '-0.5s', duration: '6.8s' },
  { left: '8%', top: '48%', color: 'bg-emerald-400', size: 'h-2.5 w-2.5 rounded-full', delay: '-3s', duration: '7.6s' },
  { left: '84%', top: '52%', color: 'bg-rose-400', size: 'h-3 w-3 rounded-sm', delay: '-1.7s', duration: '7.1s' },
  { left: '14%', top: '76%', color: 'bg-sky-400', size: 'h-3.5 w-1.5 rounded-full', delay: '-2.8s', duration: '8.4s' },
  { left: '60%', top: '74%', color: 'bg-yellow-400', size: 'h-3 w-3 rounded-full', delay: '-0.9s', duration: '6.9s' },
  { left: '38%', top: '30%', color: 'bg-fuchsia-400', size: 'h-2.5 w-2.5 rounded-sm', delay: '-3.5s', duration: '7.9s' },
  { left: '78%', top: '72%', color: 'bg-lime-400', size: 'h-2.5 w-2.5 rounded-full', delay: '-1.4s', duration: '7.4s' },
  { left: '52%', top: '48%', color: 'bg-orange-400', size: 'h-3 w-1.5 rounded-full', delay: '-2.1s', duration: '8.1s' },
  { left: '92%', top: '86%', color: 'bg-teal-400', size: 'h-3 w-3 rounded-sm', delay: '-0.4s', duration: '6.7s' },
];

export function GameBackdrop({ isAgentMode = false, variant = 'chat' }: GameBackdropProps) {
  const isModal = variant === 'modal';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${
        isModal ? 'rounded-[inherit]' : ''
      }`}
    >
      {/* Energetic full-spectrum rainbow mesh aura */}
      <div
        className={`absolute inset-0 ${
          isAgentMode
            ? 'bg-[radial-gradient(circle_at_15%_20%,rgba(236,72,153,0.45),transparent_48%),radial-gradient(circle_at_85%_15%,rgba(56,189,248,0.42),transparent_45%),radial-gradient(circle_at_75%_85%,rgba(250,204,21,0.38),transparent_46%),radial-gradient(circle_at_20%_82%,rgba(52,211,153,0.4),transparent_46%),linear-gradient(135deg,#2e1065_0%,#09090b_48%,#164e63_100%)]'
            : 'bg-[radial-gradient(circle_at_12%_18%,rgba(244,114,182,0.55),transparent_46%),radial-gradient(circle_at_88%_14%,rgba(56,189,248,0.55),transparent_45%),radial-gradient(circle_at_80%_84%,rgba(250,204,21,0.58),transparent_44%),radial-gradient(circle_at_18%_82%,rgba(52,211,153,0.52),transparent_46%),linear-gradient(135deg,#fde68a_0%,#fbcfe8_34%,#ddd6fe_66%,#bae6fd_100%)] dark:bg-[radial-gradient(circle_at_15%_20%,rgba(236,72,153,0.48),transparent_48%),radial-gradient(circle_at_85%_15%,rgba(56,189,248,0.45),transparent_45%),radial-gradient(circle_at_75%_85%,rgba(250,204,21,0.4),transparent_46%),radial-gradient(circle_at_20%_82%,rgba(52,211,153,0.42),transparent_46%),linear-gradient(135deg,#3b0764_0%,#111827_50%,#083344_100%)]'
        }`}
      />

      {/* Drifting vibrant color blobs */}
      <div
        className={`animate-game-blob-1 absolute -left-20 -top-20 rounded-full blur-3xl ${
          isModal ? 'h-56 w-56' : 'h-80 w-80 sm:h-96 sm:w-96'
        } ${
          isAgentMode
            ? 'bg-fuchsia-500/38'
            : 'bg-pink-400/60 dark:bg-pink-500/40'
        }`}
      />
      <div
        className={`animate-game-blob-2 absolute -right-16 top-1/4 rounded-full blur-3xl ${
          isModal ? 'h-52 w-52' : 'h-72 w-72 sm:h-96 sm:w-96'
        } ${
          isAgentMode
            ? 'bg-cyan-400/35'
            : 'bg-sky-400/60 dark:bg-cyan-500/38'
        }`}
      />
      <div
        className={`animate-game-blob-3 absolute -bottom-24 left-1/4 rounded-full blur-3xl ${
          isModal ? 'h-52 w-52' : 'h-72 w-72 sm:h-88 sm:w-88'
        } ${
          isAgentMode
            ? 'bg-amber-400/32'
            : 'bg-yellow-300/65 dark:bg-amber-500/34'
        }`}
      />
      <div
        className={`animate-game-blob-1 absolute bottom-8 right-1/5 rounded-full blur-3xl ${
          isModal ? 'h-44 w-44' : 'h-64 w-64 sm:h-80 sm:w-80'
        } ${
          isAgentMode
            ? 'bg-emerald-400/30'
            : 'bg-emerald-300/58 dark:bg-emerald-500/32'
        }`}
      />
      <div
        className={`animate-game-blob-2 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl ${
          isModal ? 'h-48 w-48' : 'h-72 w-72 sm:h-96 sm:w-96'
        } ${
          isAgentMode
            ? 'bg-violet-500/28'
            : 'bg-violet-400/45 dark:bg-violet-500/30'
        }`}
      />

      {/* Playful subtle diagonal polka pattern */}
      <div
        className={`absolute inset-0 ${
          isAgentMode ? 'opacity-[0.14]' : 'opacity-[0.28] dark:opacity-[0.16]'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(circle, #ec4899 1.8px, transparent 1.8px), radial-gradient(circle, #06b6d4 1.6px, transparent 1.6px)',
          backgroundSize: '44px 44px',
          backgroundPosition: '0 0, 22px 22px',
        }}
      />

      {/* Confetti specks */}
      {CONFETTI_DOTS.map((dot, idx) => (
        <span
          key={idx}
          className={`animate-game-float absolute ${dot.size} ${dot.color} ${
            isAgentMode ? 'opacity-45' : 'opacity-65 dark:opacity-45'
          }`}
          style={{
            left: dot.left,
            top: dot.top,
            animationDelay: dot.delay,
            animationDuration: dot.duration,
          }}
        />
      ))}

      {/* Floating playful emojis */}
      {FLOATING_TOKENS.map((item, idx) => (
        <span
          key={idx}
          className={`animate-game-float absolute leading-none ${item.size} ${item.opacity} ${
            isModal ? 'scale-75' : ''
          }`}
          style={{
            left: item.left,
            top: item.top,
            animationDelay: item.delay,
            animationDuration: item.duration,
            ['--base-rotate' as string]: item.rotate,
          }}
        >
          {item.glyph}
        </span>
      ))}
    </div>
  );
}
