import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  CloudSun,
  Languages,
  Plus,
  Trash2,
  UserCircle2,
  Volume2,
  X,
} from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  convertCurrency,
  fetchWeather,
  type CurrencyResult,
  type WeatherResult,
} from '../lib/dailyTools';
import type { PersonalMemory } from '../lib/memory';
import {
  formatReminderTime,
  requestReminderNotificationPermission,
  type ReminderItem,
} from '../lib/reminders';

type ToolsTab = 'reminders' | 'weather' | 'currency' | 'translate' | 'memory';

interface ToolsModalProps {
  isOpen: boolean;
  isAgentMode: boolean;
  reminders: ReminderItem[];
  memory: PersonalMemory;
  onClose: () => void;
  onAddReminder: (text: string, dueAt: number) => void;
  onDeleteReminder: (id: string) => void;
  onUpdateMemory: (next: PersonalMemory) => void;
  onSpeakText?: (text: string) => void;
}

const TARGET_LANGUAGES = [
  'İngilizce',
  'Almanca',
  'Fransızca',
  'İspanyolca',
  'İtalyanca',
  'Rusça',
  'Arapça',
  'Japonca',
  'Türkçe',
];

export function ToolsModal({
  isOpen,
  isAgentMode,
  reminders,
  memory,
  onClose,
  onAddReminder,
  onDeleteReminder,
  onUpdateMemory,
  onSpeakText,
}: ToolsModalProps) {
  const [tab, setTab] = useState<ToolsTab>('reminders');

  // Reminders state
  const [remText, setRemText] = useState('');
  const [remMinutes, setRemMinutes] = useState('10');
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  // Weather state
  const [city, setCity] = useState(memory.city || 'İstanbul');
  const [weather, setWeather] = useState<WeatherResult | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Currency state
  const [amount, setAmount] = useState('100');
  const [fromCur, setFromCur] = useState('USD');
  const [toCur, setToCur] = useState('TRY');
  const [curResult, setCurResult] = useState<CurrencyResult | null>(null);
  const [curLoading, setCurLoading] = useState(false);
  const [curError, setCurError] = useState<string | null>(null);

  // Translate state
  const [transInput, setTransInput] = useState('');
  const [targetLang, setTargetLang] = useState('İngilizce');
  const [transOutput, setTransOutput] = useState('');
  const [transLoading, setTransLoading] = useState(false);
  const [transError, setTransError] = useState<string | null>(null);

  // Memory draft state
  const [memDraft, setMemDraft] = useState<PersonalMemory>(memory);
  const [memSavedMsg, setMemSavedMsg] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMemDraft(memory);
      setMemSavedMsg(false);
      if (memory.city && !city) setCity(memory.city);
    }
  }, [isOpen, memory, city]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeReminders = reminders.filter((r) => !r.fired);

  const handleAddReminder = () => {
    const clean = remText.trim();
    const mins = Number(remMinutes);
    if (!clean || !Number.isFinite(mins) || mins <= 0) return;
    onAddReminder(clean, Date.now() + Math.min(mins, 10080) * 60_000);
    setRemText('');
  };

  const handleRequestNotif = async () => {
    const perm = await requestReminderNotificationPermission();
    setNotifStatus(
      perm === 'granted'
        ? 'Tarayıcı bildirimleri açıldı.'
        : perm === 'denied'
          ? 'Bildirim izni reddedildi; hatırlatmalar uygulama içinde çalmaya devam edecek.'
          : 'Bu tarayıcı bildirimleri desteklemiyor.',
    );
  };

  const handleFetchWeather = async () => {
    if (!city.trim()) return;
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const res = await fetchWeather(city);
      if (!res) {
        setWeatherError('Şehir bulunamadı veya bağlantı kurulamadı.');
        setWeather(null);
      } else {
        setWeather(res);
      }
    } catch {
      setWeatherError('Hava durumu alınamadı. İnternet bağlantını kontrol et.');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleConvertCurrency = async () => {
    const num = Number(amount.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) return;
    setCurLoading(true);
    setCurError(null);
    try {
      const res = await convertCurrency(num, fromCur, toCur);
      if (!res) {
        setCurError('Kur bilgisi alınamadı.');
        setCurResult(null);
      } else {
        setCurResult(res);
      }
    } catch {
      setCurError('Canlı kur alınamadı. İnternet bağlantını kontrol et.');
    } finally {
      setCurLoading(false);
    }
  };

  const handleTranslate = async () => {
    const clean = transInput.trim();
    if (!clean) return;
    setTransLoading(true);
    setTransError(null);
    setTransOutput('');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Şu metni yalnızca doğal ve doğru ${targetLang} diline çevir; ekstra açıklama ekleme:\n${clean}`,
          history: [],
        }),
      });
      if (!res.ok) {
        setTransError('Çeviri şu an yapılamadı. İnternet bağlantını kontrol et.');
      } else {
        const data = (await res.json()) as { reply?: string };
        setTransOutput(data.reply?.trim() || '');
      }
    } catch {
      setTransError('Çeviri için internet bağlantısı gerekiyor.');
    } finally {
      setTransLoading(false);
    }
  };

  const tabs: ReadonlyArray<{ id: ToolsTab; label: string; Icon: typeof Bell }> = [
    { id: 'reminders', label: 'Alarm', Icon: Bell },
    { id: 'weather', label: 'Hava', Icon: CloudSun },
    { id: 'currency', label: 'Döviz', Icon: ArrowLeftRight },
    { id: 'translate', label: 'Çeviri', Icon: Languages },
    { id: 'memory', label: 'Hafıza', Icon: UserCircle2 },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tools-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${
          isAgentMode
            ? 'border-zinc-800 bg-[#0A0B0E] text-zinc-100'
            : 'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#11141B] dark:text-slate-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4 ${
            isAgentMode ? 'border-zinc-800' : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div>
            <h2 id="tools-modal-title" className="text-base font-semibold">
              Günlük Araçlar ve Hafıza
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hatırlatıcı, canlı hava durumu, döviz, çeviri ve kişisel tercihler
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Araçları kapat"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div
          className={`shrink-0 border-b px-4 py-2.5 ${
            isAgentMode ? 'border-zinc-800' : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="grid grid-cols-5 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
            {tabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex min-h-[34px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[10.5px] font-medium transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
                  tab === id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="guddusi-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {tab === 'reminders' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={remText}
                  onChange={(e) => setRemText(e.target.value)}
                  placeholder="Ne hatırlatayım? (Örn: Su iç)"
                  className="min-h-[38px] min-w-[160px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={1}
                  max={10080}
                  value={remMinutes}
                  onChange={(e) => setRemMinutes(e.target.value)}
                  aria-label="Kaç dakika sonra"
                  className="min-h-[38px] w-20 rounded-xl border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <span className="flex items-center text-xs text-slate-500">dk</span>
                <button
                  type="button"
                  onClick={handleAddReminder}
                  disabled={!remText.trim()}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Kur</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-slate-500 dark:text-slate-400">
                  Sohbetten de “10 dakika sonra ilaç hatırlat” diyebilirsin.
                </p>
                <button
                  type="button"
                  onClick={handleRequestNotif}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Bildirim İzni Ver
                </button>
              </div>
              {notifStatus && (
                <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  {notifStatus}
                </p>
              )}

              {activeReminders.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Aktif hatırlatıcı yok.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                  {activeReminders.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{r.text}</p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          {formatReminderTime(r.dueAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteReminder(r.id)}
                        aria-label="Hatırlatıcıyı sil"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/35 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === 'weather' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleFetchWeather();
                  }}
                  placeholder="Şehir adı (Örn: İstanbul, Ankara)"
                  className="min-h-[38px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => void handleFetchWeather()}
                  disabled={weatherLoading || !city.trim()}
                  className="min-h-[38px] shrink-0 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  {weatherLoading ? 'Bakılıyor…' : 'Göster'}
                </button>
              </div>
              {weatherError && <p className="text-xs text-red-600 dark:text-red-400">{weatherError}</p>}
              {weather && (
                <div className="space-y-3 rounded-xl border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-900/60 dark:bg-sky-950/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold">{weather.city}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{weather.label}</p>
                    </div>
                    <p className="font-mono text-3xl font-bold tabular-nums">{weather.temp}°C</p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span>Hissedilen: {weather.feelsLike}°C</span>
                    <span>Nem: %{weather.humidity}</span>
                    <span>Rüzgâr: {weather.windKmh} km/s</span>
                  </div>
                  {weather.forecast.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 border-t border-sky-200/70 pt-3 dark:border-sky-900/50">
                      {weather.forecast.map((d) => (
                        <div key={d.dateLabel} className="rounded-lg bg-white/75 p-2 text-center text-[11px] dark:bg-white/5">
                          <p className="font-semibold">{d.dateLabel}</p>
                          <p className="font-mono font-bold tabular-nums">
                            {d.minTemp}° / {d.maxTemp}°
                          </p>
                          <p className="truncate text-slate-500 dark:text-slate-400">{d.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ücretsiz Open-Meteo verileri kullanılır; API anahtarı gerekmez.
              </p>
            </div>
          )}

          {tab === 'currency' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  aria-label="Tutar"
                  className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <select
                  value={fromCur}
                  onChange={(e) => setFromCur(e.target.value)}
                  aria-label="Kaynak para birimi"
                  className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <select
                  value={toCur}
                  onChange={(e) => setToCur(e.target.value)}
                  aria-label="Hedef para birimi"
                  className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void handleConvertCurrency()}
                disabled={curLoading}
                className="min-h-[38px] w-full rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                {curLoading ? 'Hesaplanıyor…' : 'Canlı Kurla Çevir'}
              </button>
              {curError && <p className="text-xs text-red-600 dark:text-red-400">{curError}</p>}
              {curResult && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <p className="font-mono text-2xl font-bold tabular-nums">
                    {new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(curResult.converted)}{' '}
                    {curResult.to}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    1 {curResult.from} ={' '}
                    {new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 4 }).format(curResult.rate)}{' '}
                    {curResult.to} · {curResult.date}
                  </p>
                </div>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ücretsiz Frankfurter canlı döviz verileri kullanılır.
              </p>
            </div>
          )}

          {tab === 'translate' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <label htmlFor="trans-lang" className="shrink-0 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Hedef dil:
                </label>
                <select
                  id="trans-lang"
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="min-h-[36px] flex-1 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {TARGET_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                value={transInput}
                onChange={(e) => setTransInput(e.target.value)}
                placeholder="Çevirmek istediğin metni yaz…"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => void handleTranslate()}
                disabled={transLoading || !transInput.trim()}
                className="min-h-[38px] w-full rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                {transLoading ? 'Çevriliyor…' : 'Çevir'}
              </button>
              {transError && <p className="text-xs text-red-600 dark:text-red-400">{transError}</p>}
              {transOutput && (
                <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-900/60">
                  <p className="whitespace-pre-wrap">{transOutput}</p>
                  {onSpeakText && (
                    <button
                      type="button"
                      onClick={() => onSpeakText(transOutput)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Sesli Oku</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'memory' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Buradaki bilgiler yalnızca cihazında saklanır; Guddusi sohbet ederken adını ve
                tercihlerini hatırlar.
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="mem-name" className="mb-1 block text-xs font-medium">
                    Adın / Hitap
                  </label>
                  <input
                    id="mem-name"
                    type="text"
                    value={memDraft.name}
                    onChange={(e) => setMemDraft({ ...memDraft, name: e.target.value })}
                    placeholder="Örn: Ahmet"
                    className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="mem-city" className="mb-1 block text-xs font-medium">
                    Şehrin
                  </label>
                  <input
                    id="mem-city"
                    type="text"
                    value={memDraft.city}
                    onChange={(e) => setMemDraft({ ...memDraft, city: e.target.value })}
                    placeholder="Örn: İstanbul"
                    className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="mem-interests" className="mb-1 block text-xs font-medium">
                  İlgi alanların
                </label>
                <input
                  id="mem-interests"
                  type="text"
                  value={memDraft.interests}
                  onChange={(e) => setMemDraft({ ...memDraft, interests: e.target.value })}
                  placeholder="Örn: futbol, yazılım, müzik, tarih"
                  className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="mem-pref" className="mb-1 block text-xs font-medium">
                  Konuşma tercihin
                </label>
                <textarea
                  id="mem-pref"
                  rows={2}
                  value={memDraft.preference}
                  onChange={(e) => setMemDraft({ ...memDraft, preference: e.target.value })}
                  placeholder="Örn: Kısa ve esprili yanıtlar ver."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateMemory(memDraft);
                  setMemSavedMsg(true);
                  window.setTimeout(() => setMemSavedMsg(false), 2000);
                }}
                className="min-h-[38px] w-full rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                {memSavedMsg ? 'Kaydedildi!' : 'Hafızayı Kaydet'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
