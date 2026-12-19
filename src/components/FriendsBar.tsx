import { PERSONA_CONFIGS, PERSONA_ORDER } from '../lib/personas';
import type { PersonaId } from '../types';
import { BrandMark } from './BrandMark';

interface FriendsBarProps {
  activePersona: PersonaId;
  isAgentMode: boolean;
  onSelectPersona: (id: PersonaId) => void;
  compact?: boolean;
}

export function FriendsBar({
  activePersona,
  isAgentMode,
  onSelectPersona,
  compact = false,
}: FriendsBarProps) {
  const currentConfig = PERSONA_CONFIGS[activePersona];

  return (
    <div
      role="group"
      aria-label="Guddusi’nin Arkadaşları"
      className={`relative z-30 shrink-0 border-b backdrop-blur-sm ${
        compact ? 'px-3 py-2' : 'px-2.5 py-1.5 sm:px-6'
      } ${
        isAgentMode
          ? 'border-zinc-800/80 bg-zinc-950/95 text-zinc-200'
          : currentConfig.friendsBarBg
      }`}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2 overflow-x-auto no-scrollbar">
        <span
          className={`shrink-0 text-[10.5px] font-bold uppercase tracking-wide sm:text-[11px] whitespace-nowrap ${
            isAgentMode
              ? 'text-zinc-400'
              : activePersona === 'cilek'
                ? 'text-rose-700 dark:text-rose-300'
                : activePersona === 'aslan'
                  ? 'text-sky-800 dark:text-sky-300'
                  : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          Guddusi’nin Arkadaşları
        </span>

        <div className="flex shrink-0 items-center gap-1.5">
          {PERSONA_ORDER.map((id) => {
            const p = PERSONA_CONFIGS[id];
            const active = activePersona === id && !isAgentMode;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectPersona(id)}
                className={`inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-xl border px-2 py-1 text-[12px] font-semibold transition-all whitespace-nowrap ${
                  active
                    ? p.activeChipClass
                    : isAgentMode
                      ? 'border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-600 hover:text-white'
                      : 'border-slate-200/80 bg-white/80 text-slate-700 hover:bg-white dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {p.logoUrl ? (
                  <img
                    src={p.logoUrl}
                    alt={`${p.name} logosu`}
                    className="h-5 w-5 shrink-0 rounded-md object-cover ring-1 ring-black/10"
                  />
                ) : (
                  <BrandMark size={18} />
                )}
                <span>{p.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
