import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  Lock,
  MessageCircle,
  Shield,
  ShieldCheck,
} from 'lucide-react';

interface ModeSwitcherProps {
  isAgentMode: boolean;
  securityEnabled: boolean;
  securityOpen: boolean;
  onSelectNormal: () => void;
  onSelectAgent: () => void;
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
  securityEnabled,
  securityOpen,
  onSelectNormal,
  onSelectAgent,
  onSelectSecurity,
  variant = 'header',
}: ModeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords>({});
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isSidebar = variant === 'sidebar';

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 264;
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
  }, [open, updatePosition]);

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
    : isAgentMode
      ? 'Ajan Modu'
      : 'Normal Mod';

  const shortLabel = securityOpen
    ? 'Güvenlik'
    : isAgentMode
      ? 'Ajan'
      : 'Normal';

  const CurrentIcon = securityOpen
    ? ShieldCheck
    : isAgentMode
      ? Lock
      : securityEnabled
        ? ShieldCheck
        : MessageCircle;

  const modes = [
    {
      id: 'normal' as const,
      title: 'Normal Mod',
      description: 'Günlük sohbet, sesli yanıt ve araçlar',
      active: !isAgentMode && !securityOpen,
      Icon: MessageCircle,
      iconClass: 'text-indigo-600 dark:text-indigo-400',
      onClick: () => {
        setOpen(false);
        onSelectNormal();
      },
    },
    {
      id: 'agent' as const,
      title: 'Ajan Modu',
      description: isAgentMode
        ? 'Aktif · Şifreli siyah alan ve fısıltı ses'
        : 'Şifreli siyah alan ve fısıltı ses',
      active: isAgentMode && !securityOpen,
      Icon: isAgentMode ? ShieldCheck : Lock,
      iconClass: isAgentMode ? 'text-white' : 'text-slate-700 dark:text-slate-200',
      onClick: () => {
        setOpen(false);
        onSelectAgent();
      },
    },
    {
      id: 'security' as const,
      title: 'Güvenlik Modu',
      description: securityEnabled
        ? 'Koruma açık · Cihaz, Gmail ve tarama'
        : 'Cihaz tanımlama, Gmail ve tarama',
      active: securityOpen,
      badge: securityEnabled ? 'Açık' : 'Kapalı',
      Icon: securityEnabled ? ShieldCheck : Shield,
      iconClass: securityEnabled
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-slate-600 dark:text-slate-400',
      onClick: () => {
        setOpen(false);
        onSelectSecurity();
      },
    },
  ];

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
            className={`w-[264px] max-w-[calc(100vw-16px)] rounded-2xl border p-1.5 shadow-2xl ${
              isAgentMode
                ? 'border-zinc-700 bg-[#0D0F14] text-zinc-100'
                : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-[#14171F] dark:text-slate-100'
            }`}
          >
            {modes.map((m) => {
              const Icon = m.Icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="menuitem"
                  onClick={m.onClick}
                  className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    m.active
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
                      m.id === 'agent' && isAgentMode
                        ? 'bg-black'
                        : isAgentMode
                          ? 'bg-zinc-900'
                          : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${m.iconClass}`} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold">{m.title}</span>
                      {m.badge ? (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            securityEnabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {m.badge}
                        </span>
                      ) : (
                        m.active && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        )
                      )}
                    </span>
                    <span
                      className={`mt-0.5 block text-[11.5px] leading-snug ${
                        isAgentMode ? 'text-zinc-400' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {m.description}
                    </span>
                  </span>
                </button>
              );
            })}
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
        onClick={() => setOpen((prev) => !prev)}
        className={
          isSidebar
            ? `flex min-h-[40px] w-full items-center justify-between rounded-xl border px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap ${
                isAgentMode
                  ? 'border-zinc-700 bg-white text-black hover:bg-zinc-200 focus-visible:outline-white'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800'
              }`
            : `flex min-h-[36px] items-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors sm:min-h-[38px] sm:gap-1.5 sm:px-3 sm:text-[13px] whitespace-nowrap ${
                isAgentMode
                  ? 'border-zinc-700 bg-white text-black hover:bg-zinc-200'
                  : securityEnabled
                    ? 'border-emerald-300/80 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/50'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
              }`
        }
      >
        <span className="flex items-center gap-1 sm:gap-1.5">
          <CurrentIcon
            className={`h-4 w-4 shrink-0 ${
              isAgentMode
                ? 'text-black'
                : securityEnabled && !isSidebar
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-300'
            }`}
          />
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
