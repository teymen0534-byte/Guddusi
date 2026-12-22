import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Globe, Play, Square, Volume2 } from 'lucide-react';
import {
  DEFAULT_APPEARANCE_SETTINGS,
  getBubbleShape,
  getFontFamilyCss,
  getFontSizeClass,
} from '../lib/appearance';
import type { AppearanceSettings, ChatMessage, PersonaId, SpeechStyle } from '../types';
import { PERSONA_CONFIGS } from '../lib/personas';

interface MessageItemProps {
  message: ChatMessage;
  isAgentMode?: boolean;
  isGameMode?: boolean;
  persona?: PersonaId;
  appearance?: AppearanceSettings;
  isSpeaking?: boolean;
  ttsSupported?: boolean;
  onSpeak?: (text: string, id: string, style?: SpeechStyle) => void;
  onStopSpeaking?: () => void;
}

const GAME_LABELS: Record<NonNullable<ChatMessage['gameTag']>, string> = {
  emoji: 'Emoji Bilmece',
  resfebe: 'Resfebe',
  riddle: 'Kelime Bilmece',
  chain: 'Zincirleme Kelime',
  hangman: 'Adam Asmaca',
  math: 'Hızlı Matematik',
  story: 'Birlikte Hikâye',
};

function formatMessageTime(ts: number): string {
  return new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function MessageItem({
  message,
  isAgentMode = false,
  isGameMode = false,
  persona = 'guddusi',
  appearance = DEFAULT_APPEARANCE_SETTINGS,
  isSpeaking = false,
  ttsSupported = false,
  onSpeak,
  onStopSpeaking,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);
  const personaConfig = PERSONA_CONFIGS[persona];
  const isUser = message.sender === 'user';
  const bubbleShape = getBubbleShape(appearance.bubbleShape);
  const fontSizeClass = getFontSizeClass(appearance.fontSize);
  const fontStyle =
    message.kind === 'math' ? undefined : { fontFamily: getFontFamilyCss(appearance.fontFamily) };
  const useGlass = Boolean(isGameMode || bubbleShape.isGlass);
  const replayStyle: SpeechStyle | undefined =
    message.kind === 'boundary' ? 'kalin' : isAgentMode ? 'fisilti' : undefined;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  if (isUser) {
    return (
      <div className="animate-msg-enter flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5 px-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium">Sen</span>
          <span aria-hidden="true">·</span>
          <time className="font-mono tabular-nums" dateTime={new Date(message.timestamp).toISOString()}>
            {formatMessageTime(message.timestamp)}
          </time>
        </div>
        <div
          style={fontStyle}
          className={`max-w-[88%] ${bubbleShape.userRadius} px-4 py-3 ${fontSizeClass} leading-relaxed whitespace-pre-wrap break-words sm:max-w-[74%] ${
            isGameMode
              ? isAgentMode
                ? 'border border-fuchsia-300/35 bg-black/28 text-white shadow-sm backdrop-blur-md'
                : 'border border-white/55 bg-white/28 font-medium text-slate-950 shadow-sm backdrop-blur-md dark:border-white/25 dark:bg-black/28 dark:text-white'
              : bubbleShape.isOutline
                ? isAgentMode
                  ? `border-zinc-200 bg-transparent text-zinc-100 ${bubbleShape.extraUserClass ?? ''}`
                  : `border-slate-900 bg-transparent text-slate-900 dark:border-indigo-400 dark:text-indigo-200 ${bubbleShape.extraUserClass ?? ''}`
                : useGlass
                  ? isAgentMode
                    ? `border border-white/20 bg-zinc-800/45 text-white shadow-sm backdrop-blur-md ${bubbleShape.extraUserClass ?? ''}`
                    : `border border-slate-900/15 bg-slate-900/72 text-white shadow-sm backdrop-blur-md dark:border-indigo-300/30 dark:bg-indigo-500/45 ${bubbleShape.extraUserClass ?? ''}`
                  : isAgentMode
                    ? `bg-zinc-800 text-white ${bubbleShape.extraUserClass ?? ''}`
                    : `${personaConfig.userBubble} ${bubbleShape.extraUserClass ?? ''}`
          }`}
        >
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-msg-enter group flex flex-col items-start gap-1.5">
      <div className="flex items-center gap-1.5 px-0.5 text-xs text-slate-500 dark:text-slate-400">
        <span className={`font-semibold ${isAgentMode ? 'text-zinc-300' : persona === 'guddusi' ? 'text-slate-700 dark:text-slate-300' : personaConfig.accentText}`}>
          {message.kind === 'agent' ? 'Ajan' : personaConfig.name}
        </span>
        <span aria-hidden="true">·</span>
        <time className="font-mono tabular-nums" dateTime={new Date(message.timestamp).toISOString()}>
          {formatMessageTime(message.timestamp)}
        </time>
        {message.kind === 'wiki' && (
          <>
            <span aria-hidden="true">·</span>
            <span>Wikipedia TR</span>
          </>
        )}
        {message.kind === 'security' && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-emerald-700 dark:text-emerald-400">Güvenlik Modu</span>
          </>
        )}
        {message.gameTag && (
          <>
            <span aria-hidden="true">·</span>
            <span>{GAME_LABELS[message.gameTag]}</span>
          </>
        )}
        {isSpeaking && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-indigo-700 dark:text-indigo-400">Konuşuyor</span>
          </>
        )}

        {ttsSupported && onSpeak && onStopSpeaking && (
          <button
            type="button"
            onClick={() =>
              isSpeaking ? onStopSpeaking() : onSpeak(message.text, message.id, replayStyle)
            }
            aria-label={isSpeaking ? 'Okumayı durdur' : 'Sesli oku'}
            title={isSpeaking ? 'Okumayı durdur' : 'Sesli oku'}
            className={`ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              isSpeaking
                ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-900/70'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            {isSpeaking ? (
              <Square className="h-3 w-3 fill-current" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Kopyalandı' : 'Mesajı kopyala'}
          title={copied ? 'Kopyalandı' : 'Mesajı kopyala'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 opacity-0 transition-opacity hover:bg-slate-100 hover:text-slate-700 focus-visible:opacity-100 group-hover:opacity-100 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>

      <div
        style={fontStyle}
        className={`max-w-[92%] ${bubbleShape.botRadius} border px-4 py-3.5 ${fontSizeClass} leading-[1.65] whitespace-pre-wrap break-words sm:max-w-[80%] ${
          message.kind === 'security'
            ? 'border-red-300 bg-red-50/90 text-red-950 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-100'
            : message.kind === 'boundary'
            ? isGameMode
              ? 'border-amber-300/70 bg-amber-100/40 text-amber-950 backdrop-blur-md dark:border-amber-500/50 dark:bg-amber-950/38 dark:text-amber-100'
              : 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100'
            : isGameMode
              ? isAgentMode
                ? isSpeaking
                  ? 'border-cyan-300/60 bg-black/28 text-white shadow-sm backdrop-blur-md'
                  : 'border-white/25 bg-black/24 text-zinc-50 shadow-sm backdrop-blur-md'
                : isSpeaking
                  ? 'border-pink-400/70 bg-white/30 text-slate-950 shadow-sm backdrop-blur-md dark:border-cyan-300/55 dark:bg-black/28 dark:text-white'
                  : 'border-white/55 bg-white/25 text-slate-950 shadow-sm backdrop-blur-md dark:border-white/25 dark:bg-black/24 dark:text-white'
              : bubbleShape.isOutline
                ? isAgentMode
                  ? isSpeaking
                    ? `border-zinc-300 bg-transparent text-zinc-100 ${bubbleShape.extraBotClass ?? ''}`
                    : `border-zinc-600 bg-transparent text-zinc-100 ${bubbleShape.extraBotClass ?? ''}`
                  : isSpeaking
                    ? `border-indigo-600 bg-transparent text-slate-900 dark:border-indigo-400 dark:text-slate-100 ${bubbleShape.extraBotClass ?? ''}`
                    : `border-slate-400 bg-transparent text-slate-900 dark:border-slate-500 dark:text-slate-100 ${bubbleShape.extraBotClass ?? ''}`
                : useGlass
                  ? isAgentMode
                    ? isSpeaking
                      ? `border-zinc-500/70 bg-zinc-950/45 text-zinc-100 shadow-sm backdrop-blur-md ${bubbleShape.extraBotClass ?? ''}`
                      : `border-white/18 bg-zinc-900/40 text-zinc-100 shadow-sm backdrop-blur-md ${bubbleShape.extraBotClass ?? ''}`
                    : isSpeaking
                      ? `border-indigo-400/60 bg-white/50 text-slate-900 shadow-sm backdrop-blur-md dark:border-indigo-400/50 dark:bg-black/40 dark:text-slate-100 ${bubbleShape.extraBotClass ?? ''}`
                      : `border-white/55 bg-white/45 text-slate-900 shadow-sm backdrop-blur-md dark:border-white/18 dark:bg-white/10 dark:text-slate-100 ${bubbleShape.extraBotClass ?? ''}`
                  : isAgentMode
                    ? isSpeaking
                      ? `border-zinc-500 bg-zinc-950 text-zinc-100 ${bubbleShape.extraBotClass ?? ''}`
                      : `border-zinc-800 bg-zinc-950 text-zinc-100 ${bubbleShape.extraBotClass ?? ''}`
                    : isSpeaking
                      ? `${personaConfig.botBubble} ring-1 ring-current/15 ${bubbleShape.extraBotClass ?? ''}`
                      : `${personaConfig.botBubble} ${bubbleShape.extraBotClass ?? ''}`
        }`}
      >
        {message.emojiClue && (
          <div
            aria-label="Emoji ipucu"
            className={`mb-2.5 flex items-center justify-center rounded-xl border px-4 py-3 text-4xl tracking-widest sm:text-5xl ${
              isGameMode
                ? isAgentMode
                  ? 'border-white/25 bg-white/10 backdrop-blur-sm'
                  : 'border-white/60 bg-white/35 backdrop-blur-sm dark:border-white/20 dark:bg-white/10'
                : isAgentMode
                  ? 'border-zinc-800 bg-black'
                  : 'border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-[#0D1017]'
            }`}
          >
            {message.emojiClue}
          </div>
        )}

        {message.rebusTiles && message.rebusTiles.length > 0 && (
          <div
            aria-label="Resfebe kutuları"
            className="mb-3 flex flex-wrap items-center gap-2"
          >
            {message.rebusTiles.map((tile, idx) => (
              <div key={`${tile}-${idx}`} className="flex items-center gap-2">
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className={`text-sm font-bold ${
                      isAgentMode ? 'text-zinc-400' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    +
                  </span>
                )}
                <span
                  className={`inline-flex min-w-[52px] items-center justify-center rounded-xl border px-3.5 py-2 font-mono text-lg font-bold tracking-wide tabular-nums ${
                    isGameMode
                      ? isAgentMode
                        ? 'border-fuchsia-300/40 bg-white/12 text-white backdrop-blur-sm'
                        : 'border-white/65 bg-white/40 text-slate-950 backdrop-blur-sm dark:border-white/25 dark:bg-white/12 dark:text-white'
                      : isAgentMode
                        ? 'border-zinc-700 bg-zinc-900 text-white'
                        : 'border-indigo-200 bg-indigo-50 text-indigo-950 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-100'
                  }`}
                >
                  {tile}
                </span>
              </div>
            ))}
          </div>
        )}

        <p className={message.kind === 'math' ? 'font-mono text-[14.5px] tabular-nums' : ''}>
          {message.text}
        </p>

        {message.media && (
          <div className="mt-3 space-y-2">
            {message.media.kind === 'image' && (
              <div
                className={`overflow-hidden rounded-xl border ${
                  isAgentMode
                    ? 'border-zinc-800 bg-black'
                    : 'border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-black'
                }`}
              >
                <img
                  src={message.media.url}
                  alt={message.media.prompt}
                  className="max-h-[420px] w-full object-contain"
                />
              </div>
            )}

            {message.media.kind === 'video' && (
              <div
                className={`overflow-hidden rounded-xl border ${
                  isAgentMode
                    ? 'border-zinc-800 bg-black'
                    : 'border-slate-200/80 bg-black dark:border-slate-800'
                }`}
              >
                <video
                  src={message.media.url}
                  controls
                  playsInline
                  className="max-h-[420px] w-full"
                />
              </div>
            )}

            {message.media.kind === 'music' && (
              <div
                className={`rounded-xl border p-3 ${
                  isAgentMode
                    ? 'border-zinc-800 bg-black'
                    : 'border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-[#0D1017]'
                }`}
              >
                <audio src={message.media.url} controls className="w-full" />
              </div>
            )}

            <div className="flex justify-end">
              <a
                href={message.media.url}
                download={message.media.filename}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                  isAgentMode
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>İndir</span>
              </a>
            </div>
          </div>
        )}

        {(message.links?.length || message.linkAction) && (
          <div className="mt-3 space-y-2.5">
            {(message.links?.length ? message.links : message.linkAction ? [message.linkAction] : []).map(
              (item, idx) => (
                <div key={`${item.url}-${idx}`} className="space-y-2">
                  {item.embedUrl && idx === 0 && (
                    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-black dark:border-slate-800">
                      <iframe
                        src={item.embedUrl}
                        title={item.label}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="aspect-video w-full border-0"
                      />
                    </div>
                  )}
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      item.kind === 'video'
                        ? isAgentMode
                          ? 'border-rose-500/40 bg-rose-950/35 text-rose-100 hover:bg-rose-950/55'
                          : 'border-rose-200 bg-rose-50/90 text-rose-950 hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-100 dark:hover:bg-rose-950/60'
                        : isAgentMode
                          ? 'border-indigo-500/40 bg-indigo-950/35 text-indigo-100 hover:bg-indigo-950/55'
                          : 'border-indigo-200 bg-indigo-50/90 text-indigo-950 hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-100 dark:hover:bg-indigo-950/60'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          item.kind === 'video'
                            ? 'bg-rose-600 text-white'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        {item.kind === 'video' ? (
                          <Play className="h-4 w-4 fill-current" />
                        ) : (
                          <Globe className="h-4 w-4" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold">
                          {item.label}
                        </span>
                        {item.subtitle && (
                          <span className="block truncate text-[11px] opacity-75">
                            {item.subtitle}
                          </span>
                        )}
                      </span>
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0 opacity-75" />
                  </a>
                </div>
              ),
            )}
          </div>
        )}

        {message.source && (
          <div className="mt-3 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
            <a
              href={message.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 transition-colors hover:text-indigo-900 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <span>{message.source.label}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
