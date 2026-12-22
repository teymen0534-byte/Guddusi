import { type FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  Lock,
  Mail,
  Mic,
  Moon,
  Play,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BG_PALETTE_OPTIONS,
  BUBBLE_SHAPE_OPTIONS,
  FONT_FAMILY_OPTIONS,
  FONT_SIZE_OPTIONS,
  getBgPalette,
  getBubbleShape,
  getFontFamilyCss,
  getFontSizeClass,
} from '../lib/appearance';
import { generateVerificationCode, sendGmailMessage } from '../lib/gmailAuth';
import { generateSalt, hashPin, savePinRecord } from '../lib/storage';
import {
  VOICE_CATEGORY_OPTIONS,
  VOICE_OPTIONS,
  VOICE_STYLE_OPTIONS,
  type AppearanceSettings,
  type PinRecord,
  type ThemeMode,
  type VoiceCategory,
  type VoiceName,
  type VoiceSettings,
} from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  appearance: AppearanceSettings;
  onUpdateAppearance: (patch: Partial<AppearanceSettings>) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  voiceSettings: VoiceSettings;
  onUpdateVoiceSettings: (patch: Partial<VoiceSettings>) => void;
  speakingId: string | null;
  isLoadingSpeech: boolean;
  onPreviewVoice: (voiceId: VoiceName) => void;
  pinRecord: PinRecord | null;
  onUpdatePinRecord: (record: PinRecord | null) => void;
  isAgentMode: boolean;
  onEnterOrExitAgent: () => void;
  notesCount: number;
  onClearNotes: () => void;
  onClearChats: () => void;
  gmailEmail: string | null;
  gmailConnected: boolean;
  gmailBusy: boolean;
  gmailNotice: string | null;
  onConnectGmail: () => void;
  wakeWordEnabled?: boolean;
  wakeWordSupported?: boolean;
  onToggleWakeWord?: () => void;
}

function sanitizeDigits(val: string): string {
  return val.replace(/\D/g, '').slice(0, 4);
}

export function SettingsModal({
  isOpen,
  onClose,
  theme,
  onSetTheme,
  appearance,
  onUpdateAppearance,
  voiceEnabled,
  onToggleVoice,
  voiceSettings,
  onUpdateVoiceSettings,
  speakingId,
  isLoadingSpeech,
  onPreviewVoice,
  pinRecord,
  onUpdatePinRecord,
  isAgentMode,
  onEnterOrExitAgent,
  notesCount,
  onClearNotes,
  onClearChats,
  gmailEmail,
  gmailConnected,
  gmailBusy,
  gmailNotice,
  onConnectGmail,
  wakeWordEnabled = false,
  wakeWordSupported = true,
  onToggleWakeWord,
}: SettingsModalProps) {
  const [pinSection, setPinSection] = useState<
    'idle' | 'mandatory-email' | 'enter-new' | 'disable'
  >('idle');
  const [pinIntent, setPinIntent] = useState<'change' | 'disable'>('change');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState(pinRecord?.recoveryEmail ?? '');
  const [emailVerified, setEmailVerified] = useState(false);
  const [confirmCodeSend, setConfirmCodeSend] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [sentCodeInfo, setSentCodeInfo] = useState<{ code: string; expiresAt: number } | null>(null);
  const [enteredCode, setEnteredCode] = useState('');
  const [pinFeedback, setPinFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null,
  );
  const [confirmClearNotes, setConfirmClearNotes] = useState(false);
  const [confirmClearChats, setConfirmClearChats] = useState(false);
  const [loadingVoiceId] = useState<VoiceName | null>(null);
  const [voiceCategory, setVoiceCategory] = useState<VoiceCategory>('all');

  useEffect(() => {
    if (pinRecord?.recoveryEmail) {
      setRecoveryEmail(pinRecord.recoveryEmail);
    }
  }, [pinRecord?.recoveryEmail]);

  if (!isOpen) return null;

  const filteredVoices =
    voiceCategory === 'all'
      ? VOICE_OPTIONS
      : VOICE_OPTIONS.filter((v) => v.category === voiceCategory);

  const previewPalette = getBgPalette(appearance.bgPalette);
  const previewShape = getBubbleShape(appearance.bubbleShape);
  const previewFontCss = getFontFamilyCss(appearance.fontFamily);
  const previewSizeClass = getFontSizeClass(appearance.fontSize);

  const resetPinForm = () => {
    setPinSection('idle');
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setEmailVerified(false);
    setConfirmCodeSend(false);
    setSentCodeInfo(null);
    setEnteredCode('');
    setPinFeedback(null);
  };

  const handleSendVerificationCode = async () => {
    const targetEmail = (gmailEmail || recoveryEmail).trim();
    if (!gmailConnected || !targetEmail) {
      setPinFeedback({ type: 'error', text: 'Önce Google ile Gmail hesabını bağlamalısın.' });
      return;
    }
    setSendingCode(true);
    setPinFeedback(null);
    try {
      const code = generateVerificationCode();
      const result = await sendGmailMessage({
        to: targetEmail,
        subject: 'Guddusi Ajan Modu Doğrulama Kodu',
        body: [
          'Merhaba,',
          '',
          `Guddusi Ajan Modu şifresini ${pinIntent === 'disable' ? 'kapatmak' : 'değiştirmek'} için doğrulama kodun:`,
          '',
          `    ${code}`,
          '',
          'Bu kod 10 dakika boyunca geçerlidir. Bu işlemi sen yapmadıysan bu e-postayı yok sayabilirsin.',
        ].join('\n'),
      });
      if (result.ok) {
        setSentCodeInfo({ code, expiresAt: Date.now() + 10 * 60_000 });
        setEnteredCode('');
        setConfirmCodeSend(false);
        setRecoveryEmail(targetEmail);
        setPinFeedback({
          type: 'success',
          text: `6 haneli doğrulama kodu ${targetEmail} adresine gönderildi.`,
        });
      } else {
        setPinFeedback({ type: 'error', text: result.error || 'Kod gönderilemedi.' });
      }
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyCode = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPinFeedback(null);
    if (!sentCodeInfo || Date.now() > sentCodeInfo.expiresAt) {
      setSentCodeInfo(null);
      setPinFeedback({ type: 'error', text: 'Kodun süresi doldu. Yeni kod gönderebilirsin.' });
      return;
    }
    if (enteredCode.trim() !== sentCodeInfo.code) {
      setPinFeedback({ type: 'error', text: 'Girilen doğrulama kodu hatalı.' });
      return;
    }
    setEmailVerified(true);
    setSentCodeInfo(null);
    setEnteredCode('');
    setPinFeedback({ type: 'success', text: 'E-posta doğrulandı! İşlemine devam edebilirsin.' });
    setPinSection(pinIntent === 'disable' ? 'disable' : 'enter-new');
  };

  const handleSaveNewPin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPinFeedback(null);

    if (pinRecord?.enabled && !emailVerified) {
      setPinFeedback({
        type: 'error',
        text: 'Mevcut şifreyi değiştirmek için zorunlu e-posta doğrulaması gerekiyor.',
      });
      setPinIntent('change');
      setPinSection('mandatory-email');
      return;
    }

    const cleanEmail = (gmailEmail || recoveryEmail).trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setPinFeedback({
        type: 'error',
        text: 'Lütfen geçerli bir doğrulama e-posta adresi gir.',
      });
      return;
    }

    if (newPin.length !== 4) {
      setPinFeedback({ type: 'error', text: 'Yeni şifre 4 haneli sayı olmalı.' });
      return;
    }

    if (newPin !== confirmPin) {
      setPinFeedback({ type: 'error', text: 'Yeni şifreler eşleşmiyor.' });
      return;
    }

    const salt = generateSalt();
    const hash = await hashPin(newPin, salt);
    const updated: PinRecord = {
      enabled: true,
      salt,
      hash,
      recoveryEmail: cleanEmail,
    };
    savePinRecord(updated);
    onUpdatePinRecord(updated);
    resetPinForm();
    setPinFeedback({ type: 'success', text: '4 haneli şifre ve doğrulama e-postası kaydedildi.' });
  };

  const handleDisablePin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPinFeedback(null);
    if (!pinRecord) return;
    if (!emailVerified) {
      setPinFeedback({
        type: 'error',
        text: 'Ajan Modu kilidini kapatmak için de zorunlu e-posta doğrulaması gerekiyor.',
      });
      setPinIntent('disable');
      setPinSection('mandatory-email');
      return;
    }
    const disabled: PinRecord = { ...pinRecord, enabled: false };
    savePinRecord(disabled);
    onUpdatePinRecord(disabled);
    resetPinForm();
    setPinFeedback({ type: 'success', text: 'Ajan Modu şifre kilidi kapatıldı.' });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white text-slate-900 sm:rounded-2xl dark:border-slate-800 dark:bg-[#11141B] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 px-5 dark:border-slate-800">
          <h2 id="settings-title" className="text-base font-semibold tracking-tight">
            Ayarlar
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları kapat"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="guddusi-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Voice section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Sesli Yanıt
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Guddusi cevaplarını sesli olarak okur
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleVoice}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  voiceEnabled
                    ? 'border-indigo-700/15 bg-indigo-700 text-white hover:bg-indigo-800 dark:border-indigo-400/20 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>{voiceEnabled ? 'Açık' : 'Kapalı'}</span>
              </button>
            </div>

            {/* Hey Guddusi wake word */}
            {onToggleWakeWord && (
              <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    &ldquo;Hey Guddusi&rdquo; Sesli Uyandırma
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {wakeWordSupported
                      ? 'Uygulama açıkken "Hey Guddusi" dediğinde mikrofon otomatik açılır ve ekran kapanmasın diye açık tutulur. Tarayıcı güvenlik kuralları gereği ekran tamamen kapalıyken mikrofon çalışmaz.'
                      : 'Bu tarayıcı sesli uyandırmayı desteklemiyor.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!wakeWordSupported}
                  onClick={onToggleWakeWord}
                  className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
                    wakeWordEnabled
                      ? 'border-emerald-700/15 bg-emerald-700 text-white hover:bg-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>{wakeWordEnabled ? 'Açık' : 'Kapalı'}</span>
                </button>
              </div>
            )}

            {/* Voice speed engine */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Ses motoru hızı
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onUpdateVoiceSettings({ engine: 'instant' })}
                  className={`min-h-[34px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    (voiceSettings.engine ?? 'instant') === 'instant'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-[#1C202B] dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Hızlı Ses (Anında)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateVoiceSettings({ engine: 'studio' })}
                  className={`min-h-[34px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    voiceSettings.engine === 'studio'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-[#1C202B] dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Stüdyo Ses (Doğal)
                </button>
              </div>
              {voiceSettings.engine === 'studio' && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Ücretsiz stüdyo ses günlük kotası dolduğu için şu an cihazınızın anında Türkçe sesi kullanılıyor.
                </p>
              )}
            </div>

            {/* Voice selection */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Guddusi’nin sesi ({VOICE_OPTIONS.length})
                </span>
                <span className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
                  Seçili: {voiceSettings.voice}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Ses kategorileri"
                className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900"
              >
                {VOICE_CATEGORY_OPTIONS.map((cat) => {
                  const active = voiceCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setVoiceCategory(cat.id)}
                      className={`min-h-[32px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="guddusi-scroll max-h-64 divide-y divide-slate-200/80 overflow-y-auto rounded-xl border border-slate-200/90 dark:divide-slate-800 dark:border-slate-800">
                {filteredVoices.map((option) => {
                  const selected = voiceSettings.voice === option.id;
                  const previewId = `preview_${option.id}`;
                  const isPreviewPlaying = speakingId === previewId;
                  const isPreviewLoading = isLoadingSpeech && loadingVoiceId === option.id;

                  return (
                    <div
                      key={option.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors ${
                        selected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                          : 'bg-white dark:bg-[#14171F]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onUpdateVoiceSettings({ voice: option.id })}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                            {option.name}
                          </span>
                          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                            {option.label}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPreviewVoice(option.id)}
                        aria-label={`${option.name} sesini dinle`}
                        className="flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        {isPreviewPlaying ? (
                          <>
                            <Square className="h-3 w-3 fill-current text-indigo-700 dark:text-indigo-400" />
                            <span>Durdur</span>
                          </>
                        ) : isPreviewLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <>
                            <Play className="h-3 w-3 fill-current" />
                            <span>Dinle</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Speaking style */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Konuşma tarzı
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                {VOICE_STYLE_OPTIONS.map((style) => {
                  const active = voiceSettings.style === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => onUpdateVoiceSettings({ style: style.id })}
                      className={`min-h-[34px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {style.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Playback speed */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="speech-rate" className="font-medium text-slate-600 dark:text-slate-400">
                  Konuşma hızı
                </label>
                <span className="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-100">
                  {voiceSettings.rate.toFixed(2)}x
                </span>
              </div>
              <input
                id="speech-rate"
                type="range"
                min={0.85}
                max={1.85}
                step={0.05}
                value={voiceSettings.rate}
                onChange={(e) => onUpdateVoiceSettings({ rate: Number(e.target.value) })}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-700 dark:bg-slate-700 dark:accent-indigo-400"
              />
              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {[
                  { label: 'Normal', value: 1.0 },
                  { label: 'Hızlı', value: 1.28 },
                  { label: 'Çok Hızlı', value: 1.55 },
                  { label: 'Süper', value: 1.8 },
                ].map((preset) => {
                  const active = Math.abs(voiceSettings.rate - preset.value) < 0.04;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onUpdateVoiceSettings({ rate: preset.value })}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <hr className="border-slate-200/80 dark:border-slate-800" />

          {/* Appearance & Personalization */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Görünüm ve Kişiselleştirme
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Tema, yazı stili, büyüklük, arka plan rengi ve baloncuk şekli
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onSetTheme('light')}
                  className={`flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    theme === 'light'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Açık</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetTheme('dark')}
                  className={`flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    theme === 'dark'
                      ? 'bg-[#1C202B] text-slate-100 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Koyu</span>
                </button>
              </div>
            </div>

            {/* Live mini preview */}
            <div
              className={`space-y-2.5 rounded-2xl border border-slate-200/80 p-3.5 dark:border-slate-800 ${previewPalette.appBg}`}
            >
              <div className="flex justify-end">
                <div
                  style={{ fontFamily: previewFontCss }}
                  className={`${previewShape.userRadius} px-3.5 py-2 ${previewSizeClass} ${
                    previewShape.isOutline
                      ? `border-slate-900 bg-transparent text-slate-900 dark:border-indigo-400 dark:text-indigo-200 ${previewShape.extraUserClass ?? ''}`
                      : previewShape.isGlass
                        ? `border border-slate-900/15 bg-slate-900/72 text-white backdrop-blur-md dark:border-indigo-300/30 dark:bg-indigo-500/45 ${previewShape.extraUserClass ?? ''}`
                        : `bg-slate-900 text-white dark:bg-indigo-600 ${previewShape.extraUserClass ?? ''}`
                  }`}
                >
                  Selam Guddusi!
                </div>
              </div>
              <div className="flex justify-start">
                <div
                  style={{ fontFamily: previewFontCss }}
                  className={`${previewShape.botRadius} border px-3.5 py-2 ${previewSizeClass} ${
                    previewShape.isOutline
                      ? `border-slate-400 bg-transparent text-slate-900 dark:border-slate-500 dark:text-slate-100 ${previewShape.extraBotClass ?? ''}`
                      : previewShape.isGlass
                        ? `border-white/55 bg-white/45 text-slate-900 backdrop-blur-md dark:border-white/18 dark:bg-white/10 dark:text-slate-100 ${previewShape.extraBotClass ?? ''}`
                        : `border-slate-200/80 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-100 ${previewShape.extraBotClass ?? ''}`
                  }`}
                >
                  Eyvallah abi, görünüm nasıl?
                </div>
              </div>
            </div>

            {/* Font style */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Yazı stili (15)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {FONT_FAMILY_OPTIONS.map((font) => {
                  const active = appearance.fontFamily === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onUpdateAppearance({ fontFamily: font.id })}
                      style={{ fontFamily: font.cssFamily }}
                      className={`min-h-[38px] truncate rounded-xl border px-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {font.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font size */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Yazı büyüklüğü
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                {FONT_SIZE_OPTIONS.map((size) => {
                  const active = appearance.fontSize === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => onUpdateAppearance({ fontSize: size.id })}
                      className={`min-h-[34px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {size.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background color mode */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Arka plan rengi (Normal mod)
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {BG_PALETTE_OPTIONS.map((palette) => {
                  const active = appearance.bgPalette === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => onUpdateAppearance({ bgPalette: palette.id })}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#14171F] dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-6 w-full rounded-lg border border-black/10"
                        style={{ background: palette.swatch }}
                      />
                      <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {palette.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Speech bubble shape */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Konuşma baloncuğu şekli (15)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {BUBBLE_SHAPE_OPTIONS.map((shape) => {
                  const active = appearance.bubbleShape === shape.id;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => onUpdateAppearance({ bubbleShape: shape.id })}
                      className={`min-h-[38px] truncate border px-2 text-xs font-medium transition-colors ${
                        shape.botRadius
                      } ${
                        shape.id === 'ticket'
                          ? 'border-dashed'
                          : shape.id === 'notepad'
                            ? 'border-y-2 border-dotted'
                            : shape.isOutline
                              ? 'border-2'
                              : ''
                      } ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500'
                          : shape.isGlass
                            ? 'border-slate-300/80 bg-white/55 text-slate-800 backdrop-blur-sm hover:bg-white/75 dark:border-white/20 dark:bg-white/10 dark:text-slate-200'
                            : shape.id === 'retro'
                              ? 'border-2 border-slate-800 bg-white text-slate-800 shadow-[2px_2px_0_0_rgba(15,23,42,0.3)] hover:bg-slate-50 dark:border-slate-500 dark:bg-[#14171F] dark:text-slate-200 dark:shadow-[2px_2px_0_0_rgba(148,163,184,0.28)]'
                              : shape.id === 'neon'
                                ? 'border-indigo-400/70 bg-white text-slate-800 shadow-[0_0_8px_rgba(99,102,241,0.3)] hover:bg-slate-50 dark:border-indigo-400/60 dark:bg-[#14171F] dark:text-slate-200'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {shape.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <hr className="border-slate-200/80 dark:border-slate-800" />

          {/* Security / Agent Mode 4-digit PIN */}
          <section className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Lock className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <span>Ajan Modu Şifresi</span>
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Normal Guddusi şifresiz açılır; 4 haneli şifre yalnızca Ajan Modu içindir
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterOrExitAgent();
                }}
                className="min-h-[36px] shrink-0 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {isAgentMode ? 'Moddan Çık' : 'Ajan Modu'}
              </button>
            </div>

            {pinFeedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  pinFeedback.type === 'error'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {pinFeedback.text}
              </p>
            )}

            {pinSection === 'idle' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPinFeedback(null);
                    setCurrentPin('');
                    setNewPin('');
                    setConfirmPin('');
                    setEmailVerified(false);
                    setSentCodeInfo(null);
                    setConfirmCodeSend(false);
                    setPinIntent('change');
                    setPinSection(pinRecord?.enabled ? 'mandatory-email' : 'enter-new');
                  }}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {pinRecord?.enabled ? 'Şifreyi Değiştir (E-posta Zorunlu)' : '4 Haneli Şifre Oluştur'}
                </button>
                {pinRecord?.enabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setPinFeedback(null);
                      setEmailVerified(false);
                      setSentCodeInfo(null);
                      setConfirmCodeSend(false);
                      setPinIntent('disable');
                      setPinSection('mandatory-email');
                    }}
                    className="min-h-[38px] rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-800 dark:text-slate-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300 whitespace-nowrap"
                  >
                    Kilidi Kapat
                  </button>
                )}
              </div>
            )}

            {pinSection === 'mandatory-email' && (
              <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-900/70 dark:bg-indigo-950/35">
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700 dark:text-indigo-300" />
                  <div className="space-y-1 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    <p className="font-semibold">
                      Zorunlu Gmail Doğrulaması
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Ajan Modu şifresi yalnızca bağlı Gmail hesabına gönderilen 6 haneli doğrulama
                      kodu onaylandığında {pinIntent === 'disable' ? 'kapatılabilir' : 'değiştirilebilir'}.
                    </p>
                    {gmailNotice && (
                      <p className="font-medium text-amber-700 dark:text-amber-300">{gmailNotice}</p>
                    )}
                  </div>
                </div>

                {!gmailConnected ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <GoogleSignInButton
                      onClick={onConnectGmail}
                      loading={gmailBusy}
                      label="Google ile Gmail Bağla"
                    />
                    <button
                      type="button"
                      onClick={resetPinForm}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : sentCodeInfo ? (
                  <form onSubmit={handleVerifyCode} className="space-y-2.5">
                    <label
                      htmlFor="pin-email-otp"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      <strong>{gmailEmail}</strong> adresine gönderilen 6 haneli kod
                    </label>
                    <input
                      id="pin-email-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={enteredCode}
                      onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-base tracking-[0.35em] text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        className="min-h-[36px] rounded-xl bg-indigo-700 px-3.5 text-xs font-semibold text-white hover:bg-indigo-800"
                      >
                        Kodu Doğrula
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSentCodeInfo(null);
                          setConfirmCodeSend(true);
                        }}
                        className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Tekrar Gönder
                      </button>
                      <button
                        type="button"
                        onClick={resetPinForm}
                        className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Kapat
                      </button>
                    </div>
                  </form>
                ) : confirmCodeSend ? (
                  <div className="space-y-2 rounded-xl border border-indigo-200 bg-white/90 p-3 text-xs dark:border-indigo-900/60 dark:bg-slate-900/80">
                    <p className="text-slate-800 dark:text-slate-200">
                      <strong>{gmailEmail}</strong> adresine 6 haneli tek kullanımlık doğrulama kodu
                      gönderilsin mi?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={sendingCode}
                        onClick={() => void handleSendVerificationCode()}
                        className="min-h-[36px] rounded-xl bg-indigo-700 px-3.5 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
                      >
                        {sendingCode ? 'Gönderiliyor…' : 'Onayla ve Gönder'}
                      </button>
                      <button
                        type="button"
                        disabled={sendingCode}
                        onClick={() => setConfirmCodeSend(false)}
                        className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmCodeSend(true)}
                      className="min-h-[36px] rounded-xl bg-indigo-700 px-3.5 text-xs font-semibold text-white hover:bg-indigo-800"
                    >
                      Doğrulama Kodu Gönder
                    </button>
                    <button
                      type="button"
                      onClick={resetPinForm}
                      className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Kapat
                    </button>
                  </div>
                )}
              </div>
            )}

            {pinSection === 'enter-new' && (!pinRecord?.enabled || emailVerified) && (
              <form
                onSubmit={handleSaveNewPin}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#14171F]"
              >
                <div>
                  <label
                    htmlFor="pin-setup-email"
                    className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Zorunlu doğrulama e-posta adresi
                  </label>
                  <input
                    id="pin-setup-email"
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="ornek@gmail.com"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                      Yeni şifre (4 rakam)
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(sanitizeDigits(e.target.value))}
                      placeholder="••••"
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-base tracking-[0.4em] text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                      Tekrar
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={4}
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(sanitizeDigits(e.target.value))}
                      placeholder="••••"
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-base tracking-[0.4em] text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    Şifreyi Kaydet
                  </button>
                  <button
                    type="button"
                    onClick={resetPinForm}
                    className="min-h-[38px] rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-600 hover:bg-white dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}

            {pinSection === 'disable' && emailVerified && (
              <form
                onSubmit={handleDisablePin}
                className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30"
              >
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  E-posta doğrulandı. Ajan Modu 4 haneli şifre kilidini kapatmak için onayla.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[38px] rounded-xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Şifre Kilidini Kapat
                  </button>
                  <button
                    type="button"
                    onClick={resetPinForm}
                    className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}
          </section>

          <hr className="border-slate-200/80 dark:border-slate-800" />

          {/* Data management & install */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Veriler ve Uygulama
            </h3>
            <PWAInstallButton />
            <div className="flex flex-wrap gap-2">
              {confirmClearNotes ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearNotes();
                      setConfirmClearNotes(false);
                    }}
                    className="min-h-[38px] rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Notları sil ({notesCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearNotes(false)}
                    className="min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={notesCount === 0}
                  onClick={() => setConfirmClearNotes(true)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 dark:border-slate-800 dark:text-slate-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Notları Temizle ({notesCount})</span>
                </button>
              )}

              {confirmClearChats ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearChats();
                      setConfirmClearChats(false);
                    }}
                    className="min-h-[38px] rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Sohbetleri sil
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearChats(false)}
                    className="min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearChats(true)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-800 dark:text-slate-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Sohbetleri Temizle</span>
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
