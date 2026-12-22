import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Moon,
  Plus,
  Printer,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { getFeaturedClocks } from '../lib/guddusiEngine';
import { exportSessionAsPrintableHtml, exportSessionAsText } from '../lib/memory';
import { PERSONA_CONFIGS } from '../lib/personas';
import type { ChatSession, PersonaId, ThemeMode } from '../types';
import { AgentMark, BrandMark } from './BrandMark';
import { ModeSwitcher } from './ModeSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  sessions: ChatSession[];
  activeSession: ChatSession;
  activeSessionId: string;
  notes: string[];
  theme: ThemeMode;
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onAddNote: (note: string) => void;
  onDeleteNote: (index: number) => void;
  onClearNotes: () => void;
  onToggleTheme: () => void;
  voiceEnabled: boolean;
  ttsSupported: boolean;
  onToggleVoice: () => void;
  onOpenSettings: () => void;
  onOpenTools: () => void;
  onOpenAppBuilder: () => void;
  onSummarizeChat: () => void;
  remindersCount?: number;
  isAgentMode: boolean;
  isDebateMode?: boolean;
  isTaskMode?: boolean;
  activePersona: PersonaId;
  onSelectPersona: (id: PersonaId) => void;
  securityEnabled: boolean;
  securityOpen: boolean;
  onSelectNormalMode: () => void;
  onSelectAgentMode: () => void;
  onSelectDebateMode?: () => void;
  onSelectTaskMode?: () => void;
  onOpenSecurity: () => void;
  onQuickPrompt: (prompt: string) => void;
}

function formatSessionDate(ts: number): string {
  const date = new Date(ts);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) {
    return new Intl.DateTimeFormat('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function Sidebar({
  sessions,
  activeSession,
  activeSessionId,
  notes,
  theme,
  isOpen,
  onClose,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onAddNote,
  onDeleteNote,
  onClearNotes,
  onToggleTheme,
  voiceEnabled,
  ttsSupported,
  onToggleVoice,
  onOpenSettings,
  onOpenTools,
  onOpenAppBuilder,
  onSummarizeChat,
  remindersCount = 0,
  isAgentMode,
  isDebateMode = false,
  isTaskMode = false,
  activePersona,
  onSelectPersona,
  securityEnabled,
  securityOpen,
  onSelectNormalMode,
  onSelectAgentMode,
  onSelectDebateMode,
  onSelectTaskMode,
  onOpenSecurity,
  onQuickPrompt,
}: SidebarProps) {
  const [tab, setTab] = useState<'sessions' | 'notes'>('sessions');
  const [noteInput, setNoteInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [clocks, setClocks] = useState(() => getFeaturedClocks());

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.title.toLocaleLowerCase('tr-TR').includes(q) ||
        s.messages.some((m) => m.text.toLocaleLowerCase('tr-TR').includes(q)),
    );
  }, [sessions, searchQuery]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClocks(getFeaturedClocks());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleNoteSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const clean = noteInput.trim();
    if (!clean) return;
    onAddNote(clean);
    setNoteInput('');
  };

  const panelContent = (
    <aside
      aria-label="Sohbetler ve Notlar"
      className={`flex h-full w-[296px] max-w-[85vw] flex-col border-r ${
        isAgentMode
          ? 'border-zinc-800/90 bg-[#050506] text-zinc-100'
          : 'border-slate-200/90 bg-white dark:border-slate-800/90 dark:bg-[#11141B]'
      }`}
    >
      {/* Brand row */}
      <div
        className={`flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 ${
          isAgentMode
            ? 'border-zinc-800/80'
            : 'border-slate-200/80 dark:border-slate-800/80'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isAgentMode ? (
            <AgentMark size={26} />
          ) : PERSONA_CONFIGS[activePersona].logoUrl ? (
            <img
              src={PERSONA_CONFIGS[activePersona].logoUrl}
              alt={`${PERSONA_CONFIGS[activePersona].name} logosu`}
              className="h-7 w-7 shrink-0 rounded-lg object-cover ring-1 ring-black/10"
            />
          ) : (
            <BrandMark size={26} />
          )}
          <span className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {isAgentMode ? 'Ajan Modu' : PERSONA_CONFIGS[activePersona].name}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Menüyü kapat"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary New Chat action */}
      <div className="shrink-0 p-4 pb-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Yeni Sohbet</span>
        </button>
      </div>

      {/* Segmented switcher */}
      <div className="shrink-0 px-4 pb-3">
        <div
          role="tablist"
          aria-label="Panel görünümü"
          className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'sessions'}
            onClick={() => setTab('sessions')}
            className={`min-h-[36px] rounded-lg px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
              tab === 'sessions'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Sohbetler
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'notes'}
            onClick={() => setTab('notes')}
            className={`min-h-[36px] rounded-lg px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
              tab === 'notes'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Notlarım ({notes.length})
          </button>
        </div>
      </div>

      {/* Scrollable panel body */}
      <div className="guddusi-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {tab === 'sessions' ? (
          <div className="space-y-2">
            {/* Search input */}
            <div className="relative px-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Sohbetlerde ara..."
                aria-label="Sohbetlerde ara"
                className="min-h-[34px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
              />
            </div>

            {/* Active chat quick actions: Summarize, TXT, PDF */}
            <div className="grid grid-cols-3 gap-1 px-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSummarizeChat();
                }}
                title="Aktif sohbeti özetle"
                className="flex min-h-[30px] items-center justify-center gap-1 rounded-lg border border-slate-200/90 bg-slate-50 px-2 text-[11.5px] font-medium text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300"
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>Özetle</span>
              </button>
              <button
                type="button"
                onClick={() => exportSessionAsText(activeSession)}
                title="Sohbeti .txt olarak indir"
                className="flex min-h-[30px] items-center justify-center gap-1 rounded-lg border border-slate-200/90 bg-slate-50 px-2 text-[11.5px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <FileText className="h-3 w-3 shrink-0" />
                <span>TXT</span>
              </button>
              <button
                type="button"
                onClick={() => exportSessionAsPrintableHtml(activeSession)}
                title="Yazdırılabilir PDF raporu indir"
                className="flex min-h-[30px] items-center justify-center gap-1 rounded-lg border border-slate-200/90 bg-slate-50 px-2 text-[11.5px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Printer className="h-3 w-3 shrink-0" />
                <span>PDF</span>
              </button>
            </div>

            {filteredSessions.length === 0 ? (
              <p className="px-2 py-5 text-center text-[12.5px] text-slate-500 dark:text-slate-400">
                “{searchQuery}” ile eşleşen sohbet bulunamadı.
              </p>
            ) : (
              <ul className="space-y-1">
                {filteredSessions.map((session) => {
                  const active = session.id === activeSessionId;
                  const userCount = session.messages.filter((m) => m.sender === 'user').length;
                  return (
                    <li key={session.id} className="group relative flex items-center">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSession(session.id);
                          onClose();
                        }}
                        className={`flex min-h-[48px] w-full flex-col items-start justify-center rounded-xl px-3 py-2 pr-10 text-left transition-colors ${
                          active
                            ? 'bg-slate-100 text-slate-900 dark:bg-[#1B202C] dark:text-slate-100'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900/70'
                        }`}
                      >
                        <span className="w-full truncate text-[13.5px] font-medium">
                          {session.title}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums">
                            {formatSessionDate(session.updatedAt)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{userCount === 0 ? 'Boş' : `${userCount} mesaj`}</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        aria-label={`${session.title} sohbetini sil`}
                        className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 opacity-0 transition-opacity hover:bg-slate-200/80 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
          <div className="space-y-3 px-1">
            <form onSubmit={handleNoteSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Yeni not ekle..."
                aria-label="Yeni not"
                className="min-h-[38px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-[#14171F]"
              />
              <button
                type="submit"
                disabled={!noteInput.trim()}
                aria-label="Not ekle"
                className="flex min-h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-slate-800 disabled:opacity-35 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            {notes.length === 0 ? (
              <p className="py-6 text-center text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                Henüz kayıtlı not yok. Sohbette “not al …” yazarak da kaydedebilirsin.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                  {notes.map((note, idx) => (
                    <li
                      key={`${idx}-${note.slice(0, 12)}`}
                      className="group flex items-start justify-between gap-2 py-2.5"
                    >
                      <span className="min-w-0 flex-1 text-[13.5px] leading-snug text-slate-800 break-words dark:text-slate-200">
                        <span className="mr-1.5 font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                          {idx + 1}.
                        </span>
                        {note}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(idx)}
                        aria-label="Notu sil"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onClearNotes}
                  className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-800 dark:text-slate-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                >
                  Tüm Notları Sil
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Live world clocks strip */}
      <div className="shrink-0 border-t border-slate-200/80 px-4 py-3 dark:border-slate-800/80">
        <div className="mb-1.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
          Dünya Saatleri
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          {clocks.slice(0, 4).map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => {
                onQuickPrompt(`${c.label}'da saat kaç?`);
                onClose();
              }}
              className="flex items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/70"
            >
              <span className="truncate text-slate-600 dark:text-slate-400">{c.label}</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-200">
                {c.time}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Footer controls */}
      <div className="shrink-0 space-y-2 border-t border-slate-200/80 p-3 dark:border-slate-800/80">
        <PWAInstallButton />
        {ttsSupported && (
          <button
            type="button"
            onClick={onToggleVoice}
            className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <span>{voiceEnabled ? 'Sesli Yanıt: Açık' : 'Sesli Yanıt: Kapalı'}</span>
            {voiceEnabled ? (
              <Volume2 className="h-4 w-4 text-indigo-700 dark:text-indigo-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            )}
          </button>
        )}
        <ModeSwitcher
          variant="sidebar"
          isAgentMode={isAgentMode}
          isDebateMode={isDebateMode}
          isTaskMode={isTaskMode}
          activePersona={activePersona}
          securityEnabled={securityEnabled}
          securityOpen={securityOpen}
          onSelectNormal={() => {
            onClose();
            onSelectNormalMode();
          }}
          onSelectPersona={(id) => {
            onClose();
            onSelectPersona(id);
          }}
          onSelectAgent={() => {
            onClose();
            onSelectAgentMode();
          }}
          onSelectDebate={
            onSelectDebateMode
              ? () => {
                  onClose();
                  onSelectDebateMode();
                }
              : undefined
          }
          onSelectTask={
            onSelectTaskMode
              ? () => {
                  onClose();
                  onSelectTaskMode();
                }
              : undefined
          }
          onSelectSecurity={() => {
            onClose();
            onOpenSecurity();
          }}
        />
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenTools();
          }}
          className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            <span>Araçlar ve Hafıza</span>
            {remindersCount > 0 && (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {remindersCount}
              </span>
            )}
          </span>
          <Wrench className="h-4 w-4 text-slate-600 dark:text-slate-400" />
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenAppBuilder();
          }}
          className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <span>Uygulama Dönüştürücü</span>
          <Smartphone className="h-4 w-4 text-slate-600 dark:text-slate-400" />
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSettings();
          }}
          className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <span>Ayarlar</span>
          <Settings className="h-4 w-4 text-slate-600 dark:text-slate-400" />
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <span>{theme === 'dark' ? 'Açık Mod' : 'Koyu Mod'}</span>
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-600" />
          )}
        </button>
      </div>
    </aside>
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex"
      role="dialog"
      aria-modal="true"
      aria-label="Sohbetler ve notlar menüsü"
    >
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 h-full shadow-2xl">{panelContent}</div>
    </div>
  );
}
