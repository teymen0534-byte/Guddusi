import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowUp, AudioLines, Mic, PhoneOff, Square, Volume2, X } from 'lucide-react';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  inputFocusTrigger?: number;
  onSend: (text: string) => void;
  disabled?: boolean;
  isAgentMode?: boolean;
  isGameMode?: boolean;
  composerBgClass?: string;
  personaName?: string;
  listenHint?: string;
  enhancedKidsListening?: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isLoadingSpeech: boolean;
  conversationMode: boolean;
  interimTranscript: string;
  micSupported: boolean;
  micError: string | null;
  onToggleListening: () => void;
  onToggleConversationMode: () => void;
  onStopSpeaking: () => void;
  onClearMicError: () => void;
  wakeWordEnabled?: boolean;
  wakeWordActive?: boolean;
  wakeWordError?: string | null;
  onToggleWakeWord?: () => void;
  onClearWakeWordError?: () => void;
}

export function ChatComposer({
  value,
  onChange,
  inputFocusTrigger = 0,
  onSend,
  disabled = false,
  isAgentMode = false,
  isGameMode = false,
  composerBgClass,
  personaName = 'Guddusi',
  listenHint,
  enhancedKidsListening = false,
  isListening,
  isSpeaking,
  isLoadingSpeech,
  conversationMode,
  interimTranscript,
  micSupported,
  micError,
  onToggleListening,
  onToggleConversationMode,
  onStopSpeaking,
  onClearMicError,
  wakeWordEnabled = false,
  wakeWordActive = false,
  wakeWordError = null,
  onToggleWakeWord,
  onClearWakeWordError,
}: ChatComposerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputFocusTrigger <= 0) return;
    const id = window.requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      try {
        el.setSelectionRange(len, len);
      } catch {
        // ignore selection errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [inputFocusTrigger]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = value.trim();
    if (!clean || disabled) return;
    onSend(clean);
    onChange('');
    inputRef.current?.focus();
  };

  const canSend = value.trim().length > 0 && !disabled;

  return (
    <div
      className={`shrink-0 border-t px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-6 ${
        isGameMode
          ? isAgentMode
            ? 'border-fuchsia-400/35 bg-gradient-to-r from-fuchsia-950/75 via-violet-950/70 to-cyan-950/75'
            : 'border-white/55 bg-gradient-to-r from-pink-300/60 via-amber-200/60 to-sky-300/60 dark:border-fuchsia-400/30 dark:from-fuchsia-950/70 dark:via-violet-950/65 dark:to-cyan-950/70'
          : isAgentMode
            ? 'border-zinc-800/80 bg-black/95'
            : composerBgClass ||
              'border-slate-200/80 bg-[#F8F9FB]/95 dark:border-slate-800/80 dark:bg-[#0C0E12]/95'
      }`}
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
        {wakeWordError && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[13px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <span>{wakeWordError}</span>
            <button
              type="button"
              onClick={onClearWakeWordError}
              aria-label="Uyarıyı kapat"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-amber-700 transition-colors hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {wakeWordEnabled && !isListening && !isSpeaking && !isLoadingSpeech && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/85 px-3.5 py-1.5 text-[12px] text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Mic className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span className="truncate font-medium">
                {wakeWordActive
                  ? '"Hey Guddusi" dinleniyor (ekran açık tutuluyor)'
                  : '"Hey Guddusi" hazır'}
              </span>
            </div>
            {onToggleWakeWord && (
              <button
                type="button"
                onClick={onToggleWakeWord}
                className="shrink-0 rounded-lg bg-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
              >
                Kapat
              </button>
            )}
          </div>
        )}

        {micError && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[13px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <span>{micError}</span>
            <button
              type="button"
              onClick={onClearMicError}
              aria-label="Uyarıyı kapat"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-amber-700 transition-colors hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {(isSpeaking || isLoadingSpeech) && !isListening && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] text-slate-800 dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-200"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Volume2 className="h-4 w-4 shrink-0 text-indigo-700 dark:text-indigo-400" />
              <span className="truncate font-medium">
                {isLoadingSpeech
                  ? `${personaName} sesini hazırlıyor...`
                  : `${personaName} konuşuyor...`}
              </span>
            </div>
            <button
              type="button"
              onClick={onStopSpeaking}
              className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white whitespace-nowrap"
            >
              Sus
            </button>
          </div>
        )}

        {isListening && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-[13px] ${
              enhancedKidsListening
                ? 'border-pink-300 bg-pink-50/90 text-pink-950 dark:border-pink-700/60 dark:bg-pink-950/40 dark:text-pink-100'
                : 'border-indigo-200 bg-indigo-50/80 text-indigo-950 dark:border-indigo-900/70 dark:bg-indigo-950/40 dark:text-indigo-100'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Mic
                className={`h-4 w-4 shrink-0 ${
                  enhancedKidsListening
                    ? 'text-pink-600 dark:text-pink-400'
                    : 'text-indigo-700 dark:text-indigo-400'
                }`}
              />
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {interimTranscript || listenHint || 'Dinliyorum... konuşabilirsin'}
                </p>
                {enhancedKidsListening && !interimTranscript && (
                  <p className="text-[11px] opacity-75">Gelişmiş çocuk dinleme açık — rahatça konuş</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleListening}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-white transition-colors whitespace-nowrap ${
                enhancedKidsListening
                  ? 'bg-pink-600 hover:bg-pink-700 dark:bg-pink-500 dark:hover:bg-pink-400'
                  : 'bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400'
              }`}
            >
              Durdur
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className={`flex w-full items-center gap-1.5 rounded-2xl border py-1.5 pl-4 pr-1.5 transition-colors focus-within:ring-2 ${
            isGameMode
              ? isAgentMode
                ? 'border-white/30 bg-black/38 backdrop-blur-md focus-within:border-fuchsia-300 focus-within:ring-fuchsia-400/25'
                : 'border-white/70 bg-white/55 backdrop-blur-md focus-within:border-pink-400 focus-within:ring-pink-400/25 dark:border-white/25 dark:bg-black/38 dark:focus-within:border-cyan-300 dark:focus-within:ring-cyan-400/25'
              : isAgentMode
                ? 'border-zinc-800 bg-zinc-950 focus-within:border-zinc-500 focus-within:ring-white/10'
                : 'border-slate-300/90 bg-white focus-within:border-indigo-600 focus-within:ring-indigo-600/15 dark:border-slate-700 dark:bg-[#14171F] dark:focus-within:border-indigo-400 dark:focus-within:ring-indigo-400/20'
          }`}
        >
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => {
              if (!isListening) {
                onChange(e.target.value);
              }
            }}
            readOnly={isListening}
            placeholder={
              conversationMode
                ? 'Sesli sohbet açık — istediğin zaman konuş'
                : 'Bir şeyler yaz veya mikrofona konuş...'
            }
            autoComplete="off"
            aria-label="Mesajınız"
            className="min-h-[40px] min-w-0 flex-1 bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          <button
            type="button"
            onClick={onToggleConversationMode}
            aria-label={conversationMode ? 'Sesli sohbeti bitir' : 'Karşılıklı sesli sohbet'}
            title={
              conversationMode
                ? 'Sesli sohbeti bitir'
                : 'Karşılıklı sesli sohbet başlat (eller serbest)'
            }
            className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              conversationMode
                ? 'bg-indigo-700 px-3 text-white hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {conversationMode ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                <PhoneOff className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Bitir</span>
              </span>
            ) : (
              <AudioLines className="h-[18px] w-[18px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleListening}
            disabled={disabled && !isListening}
            aria-label={isListening ? 'Dinlemeyi durdur' : 'Mikrofonla konuş'}
            title={
              !micSupported
                ? 'Tarayıcı sesli girişi desteklemiyor'
                : isListening
                  ? 'Dinlemeyi durdur'
                  : 'Mikrofonla konuş'
            }
            className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 ${
              isListening
                ? 'bg-red-600 text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {isListening ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-[18px] w-[18px]" />}
          </button>

          <button
            type="submit"
            disabled={!canSend || isListening}
            aria-label="Gönder"
            className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 whitespace-nowrap ${
              isGameMode
                ? 'bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-500 text-white shadow-sm hover:opacity-95 focus-visible:outline-pink-500'
                : isAgentMode
                  ? 'bg-white text-black hover:bg-zinc-200 focus-visible:outline-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400'
            }`}
          >
            <span className="hidden sm:inline">Gönder</span>
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
