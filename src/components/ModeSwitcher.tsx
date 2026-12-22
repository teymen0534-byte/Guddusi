import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Baby,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  Lock,
  MessageCircle,
  Shield,
  ShieldCheck,
  Table2,
} from 'lucide-react';
import { PERSONA_CONFIGS } from '../lib/personas';
import type { PersonaId } from '../types';

interface ModeSwitcherProps {
  isAgentMode: boolean;
  isDebateMode?: boolean;
  isTaskMode?: boolean;
  activePersona: PersonaId;
  securityEnabled: boolean;
  securityOpen: boolean;
  onSelectNormal: () => void;
  onSelectPersona: (id: PersonaId) => void;
  onSelectAgent: () => void;
  onSelectDebate?: () => void;
  onSelectTask?: () => void;
  onSelectSecurity: () => void;
  variant?: 'header' | 'sidebar';
}

interface MenuCoords {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export function ModeSwitcher({
  isAgentMode,
  isDebateMode = false,
  isTaskMode = false,
  activePersona,
  securityEnabled,
  securityOpen,
  onSelectNormal,
  onSelectPersona,
  onSelectAgent,
  onSelectDebate,
  onSelectTask,
  onSelectSecurity,
  variant = 'header',
}: ModeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [kidsExpanded, setKidsExpanded] = useState(
    activePersona === 'cilek' || activePersona === 'aslan',
  );
  const [coords, setCoords] = useState<MenuCoords>({});
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isSidebar = variant === 'sidebar';

  const isKidsMode =
    !isAgentMode &&
    !isDebateMode &&
    !isTaskMode &&
    (activePersona === 'cilek' || activePersona === 'aslan');

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 280;
    const margin = 8;

    if (isSidebar) {
      const left = Math.min(
        Math.max(margin, rect.left),
        window.innerWidth - menuWidth - margin,
      );
      setCoords({
        bottom: Math.max(margin, window.innerHeight - rect.top + 8),
        left,
      });
    } else {
      const right = Math.max(margin, window.innerWidth - rect.right);
      const clampedRight =
        window.innerWidth - right - menuWidth < margin
          ? Math.max(margin, window.innerWidth - menuWidth - margin)
          : right;
      setCoords({
        top: rect.bottom + 8,
        right: clampedRight,
      });
    }
  }, [isSidebar]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, kidsExpanded, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleResize = () => updatePosition();

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize, true);
    };
  }, [open, updatePosition]);

  const currentLabel = securityOpen
    ? 'Güvenlik Modu'
    : isDebateMode
      ? 'Tartışma Modu'
      : isTaskMode
        ? 'Görev Modu'
        : isAgentMode
          ? 'Ajan Modu'
          : isKidsMode
            ? `Çocuk Modu · ${PERSONA_CONFIGS[activePersona].shortName}`
            : 'Normal Mod';

  const shortLabel = securityOpen
    ? 'Güvenlik'
    : isDebateMode
      ? 'Tartışma'
      : isTaskMode
        ? 'Görev'
        : isAgentMode
          ? 'Ajan'
          : isKidsMode
            ? PERSONA_CONFIGS[activePersona].shortName
            : 'Normal';

  const CurrentIcon = securityOpen
    ? ShieldCheck
    : isDebateMode
      ? Flame
      : isTaskMode
        ? Table2
        : isAgentMode
          ? Lock
          : isKidsMode
            ? Baby
            : securityEnabled
              ? ShieldCheck
              : MessageCircle;

  const kidsCharacters: ReadonlyArray<'cilek' | 'aslan'> = ['cilek', 'aslan'];

  const menuPortal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Uygulama modları"
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              right: coords.right,
              zIndex: 9999,
            }}
            className={`w-[280px] max-w-[calc(100vw-16px)] rounded-2xl border p-1.5 shadow-2xl ${
              isAgentMode
                ? 'border-zinc-700 bg-[#0D0F14] text-zinc-100'
                : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-[#14171F] dark:text-slate-100'
            }`}
          >
            {/* Normal Mod */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelectNormal();
              }}
              className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                !isAgentMode && !isDebateMode && !isTaskMode && !securityOpen && !isKidsMode
                  ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-950/45 dark:text-indigo-100'
                  : isAgentMode
                    ? 'hover:bg-zinc-900'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  isAgentMode ? 'bg-zinc-900' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                <MessageCircle className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold">Normal Mod (Guddusi)</span>
                  {!isAgentMode && !isDebateMode && !isTaskMode && !securityOpen && !isKidsMode && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  )}
                </span>
                <span
                  className={`mt-0.5 block text-[11.5px] leading-snug ${
                    isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Günlük sohbet, sesli yanıt ve araçlar
                </span>
              </span>
            </button>

            {/* Çocuk Modu (expandable with Çilek Kız & Aslan Çocuk) */}
            <div className="my-0.5">
              <button
                type="button"
                role="menuitem"
                aria-expanded={kidsExpanded}
                onClick={() => setKidsExpanded((prev) => !prev)}
                className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isKidsMode && !securityOpen
                    ? activePersona === 'cilek'
                      ? 'bg-rose-50 text-rose-950 dark:bg-rose-950/40 dark:text-rose-100'
                      : 'bg-sky-50 text-sky-950 dark:bg-sky-950/40 dark:text-sky-100'
                    : isAgentMode
                      ? 'hover:bg-zinc-900'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    isAgentMode
                      ? 'bg-zinc-900'
                      : 'bg-gradient-to-br from-rose-100 to-sky-100 dark:from-rose-950/70 dark:to-sky-950/70'
                  }`}
                >
                  <Baby
                    className={`h-4 w-4 ${
                      isKidsMode
                        ? activePersona === 'cilek'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-sky-600 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-300'
                    }`}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold">Çocuk Modu</span>
                    <ChevronRight
                      className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                        kidsExpanded ? 'rotate-90' : ''
                      } ${isAgentMode ? 'text-zinc-400' : 'text-slate-500'}`}
                    />
                  </span>
                  <span
                    className={`mt-0.5 block text-[11.5px] leading-snug ${
                      isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Çilek Kız veya Aslan Çocuk seç
                  </span>
                </span>
              </button>

              {kidsExpanded && (
                <div
                  className={`mt-1 ml-3 space-y-1 border-l-2 pl-2.5 ${
                    isAgentMode
                      ? 'border-zinc-700'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {kidsCharacters.map((kidId) => {
                    const cfg = PERSONA_CONFIGS[kidId];
                    const selected = !isAgentMode && !securityOpen && activePersona === kidId;
                    return (
                      <button
                        key={kidId}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpen(false);
                          onSelectPersona(kidId);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                          selected
                            ? kidId === 'cilek'
                              ? 'bg-rose-100 text-rose-950 dark:bg-rose-950/60 dark:text-rose-100'
                              : 'bg-sky-100 text-sky-950 dark:bg-sky-950/60 dark:text-sky-100'
                            : isAgentMode
                              ? 'hover:bg-zinc-900'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        {cfg.logoUrl && (
                          <img
                            src={cfg.logoUrl}
                            alt={`${cfg.name} logosu`}
                            className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-black/10"
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-semibold">{cfg.name}</span>
                            {selected && (
                              <Check
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  kidId === 'cilek'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-sky-600 dark:text-sky-400'
                                }`}
                              />
                            )}
                          </span>
                          <span
                            className={`block text-[11px] leading-tight ${
                              isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {cfg.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tartışma & Kavga Modu (Red) */}
            {onSelectDebate && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSelectDebate();
                }}
                className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isDebateMode && !securityOpen
                    ? 'bg-red-100 text-red-950 dark:bg-red-950/70 dark:text-red-100'
                    : isAgentMode
                      ? 'hover:bg-zinc-900'
                      : 'hover:bg-red-50/70 dark:hover:bg-red-950/35'
                }`}
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white">
                  <Flame className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-red-700 dark:text-red-300">
                      Tartışma / Kavga Modu
                    </span>
                    {isDebateMode && !securityOpen && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" />
                    )}
                  </span>
                  <span
                    className={`mt-0.5 block text-[11.5px] leading-snug ${
                      isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Kırmızı alan · Soruları sert ve ateşli yanıtlar
                  </span>
                </span>
              </button>
            )}

            {/* Görev Modu (Excel + Slayt) */}
            {onSelectTask && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSelectTask();
                }}
                className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isTaskMode && !securityOpen
                    ? 'bg-emerald-100 text-emerald-950 dark:bg-emerald-950/70 dark:text-emerald-100'
                    : isAgentMode
                      ? 'hover:bg-zinc-900'
                      : 'hover:bg-emerald-50/70 dark:hover:bg-emerald-950/35'
                }`}
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Table2 className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-emerald-800 dark:text-emerald-300">
                      Görev Modu (Excel & Slayt)
                    </span>
                    {isTaskMode && !securityOpen && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </span>
                  <span
                    className={`mt-0.5 block text-[11.5px] leading-snug ${
                      isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Düzenlenebilir tablolar, slaytlar ve geçiş efektleri
                  </span>
                </span>
              </button>
            )}

            {/* Ajan Modu */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelectAgent();
              }}
              className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                isAgentMode && !securityOpen
                  ? 'bg-zinc-800/90 text-white'
                  : isAgentMode
                    ? 'hover:bg-zinc-900'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  isAgentMode ? 'bg-black' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {isAgentMode ? (
                  <ShieldCheck className="h-4 w-4 text-white" />
                ) : (
                  <Lock className="h-4 w-4 text-slate-700 dark:text-slate-200" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold">Ajan Modu</span>
                  {isAgentMode && !securityOpen && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-white" />
                  )}
                </span>
                <span
                  className={`mt-0.5 block text-[11.5px] leading-snug ${
                    isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isAgentMode
                    ? 'Aktif · Şifreli siyah alan ve fısıltı ses'
                    : 'Şifreli siyah alan ve fısıltı ses'}
                </span>
              </span>
            </button>

            {/* Güvenlik Modu */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelectSecurity();
              }}
              className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                securityOpen
                  ? isAgentMode
                    ? 'bg-zinc-800/90 text-white'
                    : 'bg-indigo-50 text-indigo-950 dark:bg-indigo-950/45 dark:text-indigo-100'
                  : isAgentMode
                    ? 'hover:bg-zinc-900'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  isAgentMode ? 'bg-zinc-900' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {securityEnabled ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Shield className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold">Güvenlik Modu</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      securityEnabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {securityEnabled ? 'Açık' : 'Kapalı'}
                  </span>
                </span>
                <span
                  className={`mt-0.5 block text-[11.5px] leading-snug ${
                    isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {securityEnabled
                    ? 'Koruma açık · Cihaz, Gmail ve tarama'
                    : 'Cihaz tanımlama, Gmail ve tarama'}
                </span>
              </span>
            </button>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`relative ${isSidebar ? 'w-full' : ''}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Mod seçici: ${currentLabel}`}
        onClick={() => {
          setOpen((prev) => {
            if (!prev && isKidsMode) setKidsExpanded(true);
            return !prev;
          });
        }}
        className={
          isSidebar
            ? `flex min-h-[40px] w-full items-center justify-between rounded-xl border px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap ${
                isAgentMode
                  ? 'border-zinc-700 bg-white text-black hover:bg-zinc-200 focus-visible:outline-white'
                  : isDebateMode
                    ? 'border-red-500 bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-500'
                    : isTaskMode
                      ? 'border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-emerald-500'
                      : isKidsMode
                        ? activePersona === 'cilek'
                          ? 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 focus-visible:outline-rose-500 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100'
                          : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 focus-visible:outline-sky-500 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-100'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800'
              }`
            : `flex min-h-[36px] items-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors sm:min-h-[38px] sm:gap-1.5 sm:px-3 sm:text-[13px] whitespace-nowrap ${
                isAgentMode
                  ? 'border-zinc-700 bg-white text-black hover:bg-zinc-200'
                  : isDebateMode
                    ? 'border-red-500 bg-red-600 text-white hover:bg-red-700'
                    : isTaskMode
                      ? 'border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700'
                      : isKidsMode
                        ? activePersona === 'cilek'
                          ? 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100'
                          : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-100'
                        : securityEnabled
                          ? 'border-emerald-300/80 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/50'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
              }`
        }
      >
        <span className="flex items-center gap-1 sm:gap-1.5">
          {isKidsMode && PERSONA_CONFIGS[activePersona].logoUrl ? (
            <img
              src={PERSONA_CONFIGS[activePersona].logoUrl}
              alt=""
              className="h-4 w-4 shrink-0 rounded object-cover"
            />
          ) : (
            <CurrentIcon
              className={`h-4 w-4 shrink-0 ${
                isAgentMode
                  ? 'text-black'
                  : isDebateMode || isTaskMode
                    ? 'text-white'
                    : securityEnabled && !isSidebar
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-300'
              }`}
            />
          )}
          {isSidebar ? (
            <span>Mod: {shortLabel}</span>
          ) : (
            <span className="hidden sm:inline">{currentLabel}</span>
          )}
          {!isSidebar && <span className="hidden min-[390px]:inline sm:hidden">{shortLabel}</span>}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {menuPortal}
    </div>
  );
}

