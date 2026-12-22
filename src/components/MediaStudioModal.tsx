import { type FormEvent, useState } from 'react';
import { Film, Image as ImageIcon, Music, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import mediaArtImage from '../assets/images/media_art_image_clean.jpg';
import mediaArtMusic from '../assets/images/media_art_music_clean.jpg';
import mediaArtVideo from '../assets/images/media_art_video_1797668038591.jpg';
import { ambientMusic } from '../lib/ambientMusic';
import type { ImageAspectRatio, MediaKind, VideoAspectRatio, VideoDuration } from '../types';

export interface MediaGenerateOptions {
  imageAspectRatio?: ImageAspectRatio;
  videoAspectRatio?: VideoAspectRatio;
  videoDuration?: VideoDuration;
  musicDuration?: number;
}

interface MediaStudioModalProps {
  isOpen: boolean;
  isAgentMode: boolean;
  isGenerating: boolean;
  ambientMuted: boolean;
  onToggleAmbientMute: () => void;
  onTabChange?: (kind: MediaKind) => void;
  onClose: () => void;
  onGenerate: (kind: MediaKind, prompt: string, options: MediaGenerateOptions) => void;
}

const ART_BACKDROPS: Record<MediaKind, { src: string; alt: string; fallback: string }> = {
  image: {
    src: mediaArtImage,
    alt: 'Yumuşak mavi ve gün batımı tonlarında sanatsal yağlıboya arka plan',
    fallback: 'from-sky-200 via-amber-100 to-rose-200 dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900',
  },
  video: {
    src: mediaArtVideo,
    alt: 'Sakin deniz ve alacakaranlık yansımalı sanatsal tablo arka planı',
    fallback: 'from-indigo-900 via-slate-800 to-amber-900/60',
  },
  music: {
    src: mediaArtMusic,
    alt: 'Ses dalgalarını çağrıştıran altın yaldızlı soyut tablo arka planı',
    fallback: 'from-slate-800 via-teal-900/60 to-amber-900/40',
  },
};

const IMAGE_RATIOS: ReadonlyArray<ImageAspectRatio> = ['1:1', '16:9', '9:16', '4:3', '3:4'];
const VIDEO_RATIOS: ReadonlyArray<VideoAspectRatio> = ['16:9', '9:16'];
const VIDEO_DURATIONS: ReadonlyArray<VideoDuration> = ['5s', '8s', '10s'];
const MUSIC_DURATIONS: ReadonlyArray<number> = [15, 24, 35];

const PLACEHOLDERS: Record<MediaKind, string> = {
  image: 'İstediğin her renk, nesne, atmosfer ve kompozisyonu tarif et...',
  video: 'Hareketli sahneyi, havayı ve eşlik etmesini istediğin müziği anlat...',
  music: 'İstediğin enstrümanı, tempoyu, duyguyu ve atmosferi özgürce tarif et...',
};

const QUICK_IDEAS: Record<MediaKind, ReadonlyArray<string>> = {
  image: [
    'Ay ışığında karlı çam ormanı',
    'Minimalist kahve fincanı logosu',
    'Gelecekçi İstanbul manzarası',
  ],
  video: [
    'Yıldızlı gecede kayan meteorlar',
    'Rüzgarda sallanan ayçiçeği tarlası',
  ],
  music: [
    'Enerjik akustik gitar ve davul ritmi',
    'Sakin gece lo-fi piyano parçası',
  ],
};

export function MediaStudioModal({
  isOpen,
  isAgentMode,
  isGenerating,
  ambientMuted,
  onToggleAmbientMute,
  onTabChange,
  onClose,
  onGenerate,
}: MediaStudioModalProps) {
  const [kind, setKind] = useState<MediaKind>('image');
  const [prompt, setPrompt] = useState('');
  const [imageRatio, setImageRatio] = useState<ImageAspectRatio>('1:1');
  const [videoRatio, setVideoRatio] = useState<VideoAspectRatio>('16:9');
  const [videoDuration, setVideoDuration] = useState<VideoDuration>('5s');
  const [musicDuration, setMusicDuration] = useState<number>(24);

  if (!isOpen) return null;

  const activeArt = ART_BACKDROPS[kind];

  const handleSelectKind = (next: MediaKind) => {
    setKind(next);
    onTabChange?.(next);
    ambientMusic.unlockAndResume();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const clean = prompt.trim();
    if (!clean || isGenerating) return;
    ambientMusic.unlockAndResume();
    onGenerate(kind, clean, {
      imageAspectRatio: imageRatio,
      videoAspectRatio: videoRatio,
      videoDuration,
      musicDuration,
    });
    setPrompt('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-studio-title"
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-black/55 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      onPointerDown={() => ambientMusic.unlockAndResume()}
    >
      {/* Full-bleed artistic background paintings with gentle crossfade */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 bg-gradient-to-br transition-colors duration-700 ${activeArt.fallback}`}
      >
        {(Object.keys(ART_BACKDROPS) as MediaKind[]).map((tabKey) => {
          const item = ART_BACKDROPS[tabKey];
          const visible = tabKey === kind;
          return (
            <img
              key={tabKey}
              src={item.src}
              alt={item.alt}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 h-full w-full scale-105 object-cover transition-opacity duration-700 ${
                visible ? 'opacity-100' : 'opacity-0'
              }`}
            />
          );
        })}
        {/* Soft scrim so modal pops cleanly and feels calm */}
        <div
          className={`absolute inset-0 ${
            isAgentMode
              ? 'bg-black/62 backdrop-blur-[2px]'
              : 'bg-slate-950/32 backdrop-blur-[2px] dark:bg-black/58'
          }`}
        />
      </div>

      <div
        className={`relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-2xl ${
          isAgentMode
            ? 'border-zinc-700/70 bg-black/82 text-zinc-100 backdrop-blur-md'
            : 'border-white/60 bg-white/86 text-slate-900 backdrop-blur-md dark:border-white/12 dark:bg-[#0F1219]/84 dark:text-slate-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex h-14 shrink-0 items-center justify-between border-b px-5 ${
            isAgentMode
              ? 'border-zinc-800/80'
              : 'border-slate-200/70 dark:border-white/10'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles
              className={`h-5 w-5 ${
                isAgentMode ? 'text-zinc-200' : 'text-indigo-700 dark:text-indigo-300'
              }`}
            />
            <h2 id="media-studio-title" className="text-base font-semibold tracking-tight">
              Görsel, Video ve Müzik
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                ambientMusic.unlockAndResume();
                onToggleAmbientMute();
              }}
              aria-label={ambientMuted ? 'Sakin ortam müziğini aç' : 'Sakin ortam müziğini kapat'}
              title={ambientMuted ? 'Sakin ortam müziğini aç' : 'Sakin ortam müziğini kapat'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isAgentMode
                  ? 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              {ambientMuted ? (
                <VolumeX className="h-[18px] w-[18px]" />
              ) : (
                <Volume2 className="h-[18px] w-[18px]" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Oluşturma panelini kapat"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isAgentMode
                  ? 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
                  : 'text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="guddusi-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {/* Modality tabs */}
          <div
            role="tablist"
            aria-label="Üretim türü"
            className={`grid grid-cols-3 gap-1 rounded-xl p-1 ${
              isAgentMode ? 'bg-zinc-900/80' : 'bg-slate-900/6 dark:bg-white/8'
            }`}
          >
            {(
              [
                { id: 'image', label: 'Görsel', icon: ImageIcon },
                { id: 'video', label: 'Video', icon: Film },
                { id: 'music', label: 'Müzik', icon: Music },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = kind === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectKind(tab.id)}
                  className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? isAgentMode
                        ? 'bg-zinc-800 text-white'
                        : 'bg-white text-slate-900 shadow-xs dark:bg-[#1E2430] dark:text-slate-100'
                      : isAgentMode
                        ? 'text-zinc-400 hover:text-zinc-200'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Prompt */}
          <div className="space-y-1.5">
            <label
              htmlFor="media-prompt"
              className={`block text-xs font-medium ${
                isAgentMode ? 'text-zinc-300' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Ne oluşturulsun?
            </label>
            <textarea
              id="media-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={PLACEHOLDERS[kind]}
              maxLength={1000}
              className={`w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none ${
                isAgentMode
                  ? 'border-zinc-700/80 bg-zinc-950/85 text-white placeholder:text-zinc-500 focus:border-zinc-400'
                  : 'border-slate-300/80 bg-white/90 text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 dark:border-white/15 dark:bg-[#141822]/85 dark:text-slate-100 dark:placeholder:text-slate-500'
              }`}
            />
          </div>

          {/* Quick ideas */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_IDEAS[kind].map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => setPrompt(idea)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isAgentMode
                    ? 'border-zinc-700/80 bg-zinc-950/80 text-zinc-200 hover:border-zinc-500 hover:text-white'
                    : 'border-slate-200/90 bg-white/80 text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-900 dark:border-white/12 dark:bg-white/8 dark:text-slate-200 dark:hover:bg-white/14'
                }`}
              >
                {idea}
              </button>
            ))}
          </div>

          {/* Controls per kind */}
          {kind === 'image' && (
            <div className="space-y-1.5">
              <span
                className={`block text-xs font-medium ${
                  isAgentMode ? 'text-zinc-300' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                En-boy oranı
              </span>
              <div className="flex flex-wrap gap-1.5">
                {IMAGE_RATIOS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setImageRatio(r)}
                    className={`min-h-[34px] rounded-lg border px-3 font-mono text-xs font-medium tabular-nums transition-colors ${
                      imageRatio === r
                        ? isAgentMode
                          ? 'border-white bg-white text-black'
                          : 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500'
                        : isAgentMode
                          ? 'border-zinc-700/80 bg-zinc-950/80 text-zinc-300 hover:text-white'
                          : 'border-slate-200/90 bg-white/85 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/6 dark:text-slate-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {kind === 'video' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span
                  className={`block text-xs font-medium ${
                    isAgentMode ? 'text-zinc-300' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Biçim
                </span>
                <div className="flex gap-1.5">
                  {VIDEO_RATIOS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setVideoRatio(r)}
                      className={`min-h-[34px] flex-1 rounded-lg border font-mono text-xs font-medium tabular-nums ${
                        videoRatio === r
                          ? isAgentMode
                            ? 'border-white bg-white text-black'
                            : 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500'
                          : isAgentMode
                            ? 'border-zinc-700/80 bg-zinc-950/80 text-zinc-300'
                            : 'border-slate-200/90 bg-white/85 text-slate-700 dark:border-white/12 dark:bg-white/6 dark:text-slate-200'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span
                  className={`block text-xs font-medium ${
                    isAgentMode ? 'text-zinc-300' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Süre
                </span>
                <div className="flex gap-1.5">
                  {VIDEO_DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setVideoDuration(d)}
                      className={`min-h-[34px] flex-1 rounded-lg border font-mono text-xs font-medium tabular-nums ${
                        videoDuration === d
                          ? isAgentMode
                            ? 'border-white bg-white text-black'
                            : 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500'
                          : isAgentMode
                            ? 'border-zinc-700/80 bg-zinc-950/80 text-zinc-300'
                            : 'border-slate-200/90 bg-white/85 text-slate-700 dark:border-white/12 dark:bg-white/6 dark:text-slate-200'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {kind === 'music' && (
            <div className="space-y-1.5">
              <span
                className={`block text-xs font-medium ${
                  isAgentMode ? 'text-zinc-300' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                Müzik süresi (hazır kalıp yok — yazdığın tarife göre sıfırdan bestelenir)
              </span>
              <div className="flex gap-1.5">
                {MUSIC_DURATIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setMusicDuration(sec)}
                    className={`min-h-[34px] flex-1 rounded-lg border font-mono text-xs font-medium tabular-nums ${
                      musicDuration === sec
                        ? isAgentMode
                          ? 'border-white bg-white text-black'
                          : 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500'
                        : isAgentMode
                          ? 'border-zinc-700/80 bg-zinc-950/80 text-zinc-300 hover:text-white'
                          : 'border-slate-200/90 bg-white/85 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/6 dark:text-slate-200'
                    }`}
                  >
                    {sec} sn
                  </button>
                ))}
              </div>
            </div>
          )}

          <p
            className={`text-[11.5px] leading-relaxed ${
              isAgentMode ? 'text-zinc-300/85' : 'text-slate-600 dark:text-slate-300/90'
            }`}
          >
            Ücretli anahtar gerekmeden, yazdığın her tarife göre sıfırdan özgün beste ve katmanlı
            sahne tasarımı üretilir. Sohbetten de doğrudan isteyebilirsin (örn: “yağmurda hüzünlü
            keman müziği yap”).
          </p>

          <button
            type="submit"
            disabled={!prompt.trim() || isGenerating}
            className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-45 ${
              isAgentMode
                ? 'bg-white text-black hover:bg-zinc-200'
                : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {kind === 'image'
                ? 'Görsel Oluştur'
                : kind === 'video'
                  ? 'Video Oluştur'
                  : 'Müzik Oluştur'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
