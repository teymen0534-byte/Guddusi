import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  Fingerprint,
  Globe,
  Info,
  Laptop,
  Link2,
  Mail,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  analyzeLocalFile,
  analyzeUrl,
  buildTrustedDevice,
  collectDeviceSnapshot,
  createSecurityEvent,
  formatBytes,
  formatSecurityTime,
  type DeviceSnapshot,
  type FileScanResult,
  type SecurityEvent,
  type SecurityState,
  type ThreatLevel,
  type UrlScanResult,
} from '../lib/security';
import { sendGmailMessage } from '../lib/gmailAuth';
import type { PinRecord } from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';

type SecurityTab = 'overview' | 'device' | 'scanner' | 'logs';

interface SecurityModalProps {
  isOpen: boolean;
  isAgentMode: boolean;
  securityState: SecurityState;
  pinRecord: PinRecord | null;
  gmailEmail: string | null;
  gmailConnected: boolean;
  gmailBusy: boolean;
  gmailNotice: string | null;
  onConnectGmail: () => void;
  onDisconnectGmail: () => void;
  onClose: () => void;
  onToggleEnabled: () => void;
  onToggleAutoScanChat: () => void;
  onSaveTrustedDevice: (device: SecurityState['trustedDevice'], event: SecurityEvent) => void;
  onLogEvent: (event: SecurityEvent) => void;
  onClearLogs: () => void;
  onOpenAppBuilder?: () => void;
}

function levelBadge(level: ThreatLevel) {
  if (level === 'danger') {
    return {
      label: 'Yüksek Risk',
      box: 'border-red-200 bg-red-50/90 text-red-900 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200',
      pill: 'bg-red-600 text-white',
      Icon: ShieldAlert,
    };
  }
  if (level === 'warn') {
    return {
      label: 'Dikkat',
      box: 'border-amber-200 bg-amber-50/90 text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/35 dark:text-amber-200',
      pill: 'bg-amber-500 text-slate-950',
      Icon: AlertTriangle,
    };
  }
  return {
    label: 'Temiz',
    box: 'border-emerald-200 bg-emerald-50/90 text-emerald-950 dark:border-emerald-900/70 dark:bg-emerald-950/35 dark:text-emerald-200',
    pill: 'bg-emerald-600 text-white',
    Icon: ShieldCheck,
  };
}

export function SecurityModal({
  isOpen,
  isAgentMode,
  securityState,
  pinRecord,
  gmailEmail,
  gmailConnected,
  gmailBusy,
  gmailNotice,
  onConnectGmail,
  onDisconnectGmail,
  onClose,
  onToggleEnabled,
  onToggleAutoScanChat,
  onSaveTrustedDevice,
  onLogEvent,
  onClearLogs,
  onOpenAppBuilder,
}: SecurityModalProps) {
  const [tab, setTab] = useState<SecurityTab>('overview');
  const [snapshot, setSnapshot] = useState<DeviceSnapshot | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(false);
  const [deviceLabel, setDeviceLabel] = useState('');
  const [deviceFeedback, setDeviceFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [confirmSendAlert, setConfirmSendAlert] = useState(false);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [urlResult, setUrlResult] = useState<UrlScanResult | null>(null);
  const [fileResult, setFileResult] = useState<FileScanResult | null>(null);
  const [scanningFile, setScanningFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingSnapshot(true);
    setDeviceFeedback(null);
    collectDeviceSnapshot()
      .then((snap) => {
        if (!active) return;
        setSnapshot(snap);
        setDeviceLabel(
          securityState.trustedDevice?.label || `${snap.os} · ${snap.browser}`,
        );
      })
      .finally(() => {
        if (active) setLoadingSnapshot(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, securityState.trustedDevice?.label]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isHttps = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
  const trusted = securityState.trustedDevice;
  const fingerprintStatus: 'unregistered' | 'matched' | 'changed' = !trusted
    ? 'unregistered'
    : snapshot && snapshot.fingerprintHash === trusted.fingerprintHash
      ? 'matched'
      : snapshot
        ? 'changed'
        : 'matched';

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedHash(key);
      window.setTimeout(() => setCopiedHash(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleSendDeviceAlertEmail = async () => {
    if (!gmailEmail || !gmailConnected) return;
    setSendingAlert(true);
    setAlertFeedback(null);
    try {
      const snap = snapshot ?? (await collectDeviceSnapshot());
      const result = await sendGmailMessage({
        to: gmailEmail,
        subject: 'Guddusi Güvenlik Bildirimi — Cihaz Doğrulama Raporu',
        body: [
          'Merhaba,',
          '',
          'Bu e-posta Guddusi Güvenlik Modu üzerinden isteğin üzerine gönderildi.',
          `Cihaz Adı: ${deviceLabel || `${snap.os} · ${snap.browser}`}`,
          `Cihaz Kimliği: ${snap.deviceId}`,
          `İşletim Sistemi / Tarayıcı: ${snap.os} · ${snap.browser}`,
          `Ekran: ${snap.screen} · Saat Dilimi: ${snap.timezone}`,
          `SHA-256 Parmak İzi: ${snap.fingerprintHash}`,
          `Tarih: ${new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date())}`,
          '',
          'Bu cihaz sana ait değilse Ajan Modu şifreni hemen değiştirmeni öneririz.',
        ].join('\n'),
      });
      if (result.ok) {
        setConfirmSendAlert(false);
        setAlertFeedback({
          type: 'ok',
          text: `Cihaz güvenlik raporu ${gmailEmail} adresine başarıyla gönderildi.`,
        });
        onLogEvent(
          createSecurityEvent(
            'device',
            'safe',
            'Güvenlik e-postası gönderildi',
            `${gmailEmail} adresine cihaz kimliği raporu (${snap.deviceId}) gönderildi.`,
          ),
        );
      } else {
        setAlertFeedback({
          type: 'warn',
          text: result.error || 'E-posta gönderilemedi.',
        });
      }
    } finally {
      setSendingAlert(false);
    }
  };

  const handleRegisterDevice = async () => {
    const fresh = snapshot ?? (await collectDeviceSnapshot());
    setSnapshot(fresh);
    const record = buildTrustedDevice(fresh, deviceLabel, gmailEmail || pinRecord?.recoveryEmail);
    const event = createSecurityEvent(
      'device',
      'safe',
      'Cihaz tanımlandı',
      `${record.label} (${record.deviceId}) yerel güvenilir cihaz listesine kaydedildi.`,
    );
    onSaveTrustedDevice(record, event);
    setDeviceFeedback({
      type: 'ok',
      text: gmailConnected
        ? `Bu cihaz ${gmailEmail} hesabıyla eşleştirildi ve parmak izi kaydedildi.`
        : 'Bu cihaz yerel olarak tanımlandı ve parmak izi kaydedildi.',
    });
  };

  const handleVerifyDevice = async () => {
    setLoadingSnapshot(true);
    try {
      const fresh = await collectDeviceSnapshot();
      setSnapshot(fresh);
      if (!trusted) {
        setDeviceFeedback({
          type: 'warn',
          text: 'Henüz kayıtlı güvenilir cihaz yok. Önce bu cihazı tanımlayabilirsin.',
        });
        return;
      }
      if (fresh.fingerprintHash === trusted.fingerprintHash) {
        const updated = { ...trusted, lastVerifiedAt: Date.now() };
        onSaveTrustedDevice(
          updated,
          createSecurityEvent(
            'device',
            'safe',
            'Cihaz doğrulandı',
            `${updated.deviceId} parmak izi kayıtlı cihazla birebir eşleşti.`,
          ),
        );
        setDeviceFeedback({
          type: 'ok',
          text: 'Cihaz kimliği ve parmak izi kayıtlı değerle birebir eşleşti.',
        });
      } else {
        onLogEvent(
          createSecurityEvent(
            'device',
            'warn',
            'Cihaz değişikliği algılandı',
            `Tarayıcı veya ekran özellikleri önceki kayıt (${trusted.deviceId}) ile farklı görünüyor.`,
          ),
        );
        setDeviceFeedback({
          type: 'warn',
          text: 'Ortam özellikleri değişmiş görünüyor. Bu sen isen cihaz kaydını güncelleyebilirsin.',
        });
      }
    } finally {
      setLoadingSnapshot(false);
    }
  };

  const handleUrlScan = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    const res = analyzeUrl(clean);
    setUrlResult(res);
    onLogEvent(
      createSecurityEvent(
        'url',
        res.level,
        res.level === 'safe'
          ? 'Bağlantı temiz görünüyor'
          : res.level === 'warn'
            ? 'Şüpheli bağlantı uyarı verdi'
            : 'Riskli bağlantı tespit edildi',
        `${res.hostname !== '-' ? res.hostname : clean} (Risk puanı: ${res.riskScore}/100)`,
      ),
    );
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setScanningFile(true);
    try {
      const res = await analyzeLocalFile(file);
      setFileResult(res);
      onLogEvent(
        createSecurityEvent(
          'file',
          res.level,
          res.level === 'safe'
            ? 'Dosya ön kontrolü temiz'
            : res.level === 'warn'
              ? 'Dosya dikkat uyarısı verdi'
              : 'Yüksek riskli dosya tespit edildi',
          `${res.name} · ${res.detectedType} (Risk: ${res.riskScore}/100)`,
        ),
      );
    } finally {
      setScanningFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const securityChecks = [
    {
      label: 'Güvenlik Modu',
      status: securityState.enabled ? 'Aktif' : 'Kapalı',
      ok: securityState.enabled,
    },
    {
      label: 'HTTPS Güvenli Bağlantı',
      status: isHttps ? 'Etkin' : 'Doğrulanamadı',
      ok: isHttps,
    },
    {
      label: 'Cihaz Tanımlama (Yerel)',
      status:
        fingerprintStatus === 'matched'
          ? 'Eşleşti'
          : fingerprintStatus === 'changed'
            ? 'Değişti'
            : 'Bekliyor',
      ok: fingerprintStatus === 'matched',
    },
    {
      label: 'E-posta Doğrulama Bağlantısı',
      status: gmailConnected && gmailEmail ? 'Bağlı' : 'Bağlanmadı',
      ok: Boolean(gmailConnected && gmailEmail),
    },
    {
      label: 'Ajan Modu 4 Haneli Şifre',
      status: pinRecord?.enabled ? 'Korunuyor' : 'Kurulmadı',
      ok: Boolean(pinRecord?.enabled),
    },
    {
      label: 'Sohbet İçi Bağlantı Koruması',
      status: securityState.enabled && securityState.autoScanChat ? 'Açık' : 'Kapalı',
      ok: securityState.enabled && securityState.autoScanChat,
    },
  ];

  const tabs: ReadonlyArray<{ id: SecurityTab; label: string }> = [
    { id: 'overview', label: 'Genel' },
    { id: 'device', label: 'Cihazım' },
    { id: 'scanner', label: 'Tarayıcı' },
    { id: 'logs', label: `Kayıtlar (${securityState.events.length})` },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="security-modal-title"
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
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                securityState.enabled
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {securityState.enabled ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <Shield className="h-5 w-5" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="security-modal-title" className="truncate text-base font-semibold">
                  Güvenlik Modu
                </h2>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                    securityState.enabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {securityState.enabled ? 'Aktif' : 'Kapalı'}
                </span>
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Cihaz kimliği, bağlantı ve dosya ön kontrolü
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={securityState.enabled}
              onClick={onToggleEnabled}
              className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold transition-colors ${
                securityState.enabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400'
              }`}
            >
              {securityState.enabled ? 'Kapat' : 'Etkinleştir'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Güvenlik penceresini kapat"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          className={`shrink-0 border-b px-5 py-2.5 ${
            isAgentMode ? 'border-zinc-800' : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[34px] truncate rounded-lg px-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="guddusi-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {tab === 'overview' && (
            <>
              {/* Live Gmail binding card */}
              <div
                className={`space-y-3 rounded-xl border p-3.5 ${
                  gmailConnected
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/65 dark:bg-emerald-950/30'
                    : 'border-indigo-200 bg-indigo-50/75 dark:border-indigo-900/65 dark:bg-indigo-950/35'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Mail
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      gmailConnected
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-indigo-700 dark:text-indigo-300'
                    }`}
                  />
                  <div className="min-w-0 flex-1 space-y-1 text-xs leading-relaxed">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {gmailConnected && gmailEmail
                        ? `Gmail Bağlı: ${gmailEmail}`
                        : 'Gmail ile E-posta Doğrulama'}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      {gmailConnected
                        ? 'Ajan Modu PIN doğrulama kodları ve cihaz güvenlik raporları onayınızla bu hesaba gönderilir.'
                        : 'Google hesabınla bağlanarak Ajan Modu şifre doğrulama kodlarını ve cihaz güvenlik uyarılarını gerçek Gmail hesabına gönderebilirsin.'}
                    </p>
                    {gmailNotice && (
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                        {gmailNotice}
                      </p>
                    )}
                  </div>
                </div>

                {gmailConnected && gmailEmail ? (
                  <div className="space-y-2">
                    {alertFeedback && (
                      <p
                        role="status"
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          alertFeedback.type === 'ok'
                            ? 'border-emerald-300 bg-white/80 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'border-amber-300 bg-white/80 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                        }`}
                      >
                        {alertFeedback.text}
                      </p>
                    )}

                    {confirmSendAlert ? (
                      <div className="space-y-2 rounded-lg border border-indigo-200 bg-white/90 p-2.5 text-xs dark:border-indigo-900/60 dark:bg-slate-900/80">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          <strong>{gmailEmail}</strong> adresine cihaz kimliği ve SHA-256 parmak izi
                          raporu e-postası gönderilsin mi?
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={sendingAlert}
                            onClick={() => void handleSendDeviceAlertEmail()}
                            className="min-h-[32px] rounded-lg bg-indigo-700 px-3 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
                          >
                            {sendingAlert ? 'Gönderiliyor…' : 'Onayla ve Gönder'}
                          </button>
                          <button
                            type="button"
                            disabled={sendingAlert}
                            onClick={() => setConfirmSendAlert(false)}
                            className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Vazgeç
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAlertFeedback(null);
                            setConfirmSendAlert(true);
                          }}
                          className="min-h-[34px] rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                        >
                          Cihaz Raporu Gönder
                        </button>
                        <button
                          type="button"
                          onClick={onDisconnectGmail}
                          className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          Bağlantıyı Kes
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <GoogleSignInButton
                    onClick={onConnectGmail}
                    loading={gmailBusy}
                    label="Google ile Gmail Bağla"
                  />
                )}
              </div>

              {/* Auto-scan toggle */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Sohbetteki bağlantıları otomatik denetle
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Güvenlik Modu açıkken gönderilen şüpheli link ve dosya uzantılarını anında uyarır
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={securityState.autoScanChat}
                  onClick={onToggleAutoScanChat}
                  className={`min-h-[32px] shrink-0 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    securityState.autoScanChat
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {securityState.autoScanChat ? 'Açık' : 'Kapalı'}
                </button>
              </div>

              {/* Real health checks */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Gerçek Güvenlik Kontrolleri
                </h3>
                <ul className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                  {securityChecks.map((check) => (
                    <li
                      key={check.label}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {check.label}
                      </span>
                      <span
                        className={`flex shrink-0 items-center gap-1 font-semibold ${
                          check.ok
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {check.ok ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        <span>{check.status}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* App Converter shortcut */}
              {onOpenAppBuilder && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3.5 dark:border-indigo-900/60 dark:bg-indigo-950/25">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <Smartphone className="h-4 w-4 shrink-0 text-indigo-700 dark:text-indigo-300" />
                      <span>Uygulama Dönüştürücü</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      Bağlantı, uzantı veya kodu 5 güvenlik aşamasından geçirip telefon uygulamasına (PWA) çevir
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAppBuilder();
                    }}
                    className="min-h-[34px] shrink-0 rounded-lg bg-indigo-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    Aç
                  </button>
                </div>
              )}

              {/* Honest scope explanation */}
              <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                <p>
                  Web uygulamaları tarayıcı dışındaki işletim sistemi dosyalarını doğrudan tarayamaz.
                  Bu mod sohbet, bağlantı, dosya türü/imzası ve cihaz kimliği düzeyinde gerçek
                  kontroller sağlar; cihaz geneli virüs koruması için telefon/bilgisayar antivirüsünle
                  birlikte kullanmalısın.
                </p>
              </div>
            </>
          )}

          {tab === 'device' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Fingerprint className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Cihaz Kimliği ve Parmak İzi</span>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    fingerprintStatus === 'matched'
                      ? 'bg-emerald-600 text-white'
                      : fingerprintStatus === 'changed'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {fingerprintStatus === 'matched'
                    ? 'Eşleşti'
                    : fingerprintStatus === 'changed'
                      ? 'Değişti'
                      : 'Tanımlanmadı'}
                </span>
              </div>

              {deviceFeedback && (
                <p
                  role="status"
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                    deviceFeedback.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200'
                  }`}
                >
                  {deviceFeedback.text}
                </p>
              )}

              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center gap-2">
                  <Laptop className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                  <span className="font-mono text-sm font-bold tracking-wide text-slate-900 dark:text-slate-100">
                    {snapshot?.deviceId || 'Hesaplanıyor…'}
                  </span>
                </div>

                {loadingSnapshot || !snapshot ? (
                  <p className="text-slate-500 dark:text-slate-400">Cihaz bilgileri okunuyor…</p>
                ) : (
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">İşletim Sistemi</dt>
                      <dd className="font-medium">{snapshot.os}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Tarayıcı</dt>
                      <dd className="font-medium">{snapshot.browser}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Ekran</dt>
                      <dd className="font-mono font-medium tabular-nums">{snapshot.screen}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Saat Dilimi</dt>
                      <dd className="font-medium">{snapshot.timezone}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Dil</dt>
                      <dd className="font-medium">{snapshot.language}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">İşlemci Çekirdeği</dt>
                      <dd className="font-mono font-medium tabular-nums">
                        {snapshot.cores ?? 'Bilinmiyor'}
                      </dd>
                    </div>
                  </dl>
                )}

                {snapshot && (
                  <div className="space-y-1 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">SHA-256 Parmak İzi</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(snapshot.fingerprintHash, 'fp')}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:underline dark:text-indigo-400"
                      >
                        {copiedHash === 'fp' ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Kopyala</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="break-all font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {snapshot.fingerprintHash}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="trusted-device-label"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Cihaz adı
                </label>
                <input
                  id="trusted-device-label"
                  type="text"
                  value={deviceLabel}
                  onChange={(e) => setDeviceLabel(e.target.value)}
                  placeholder="Örn: Ev Bilgisayarım"
                  className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRegisterDevice}
                  className="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  {trusted ? 'Cihaz Kaydını Güncelle' : 'Bu Cihazı Tanımla'}
                </button>
                <button
                  type="button"
                  onClick={handleVerifyDevice}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingSnapshot ? 'animate-spin' : ''}`} />
                  <span>Şimdi Doğrula</span>
                </button>
              </div>

              {trusted && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kayıt: {formatSecurityTime(trusted.registeredAt)} · Son doğrulama:{' '}
                  {formatSecurityTime(trusted.lastVerifiedAt)}
                </p>
              )}
            </>
          )}

          {tab === 'scanner' && (
            <>
              {/* URL Scanner */}
              <div className="space-y-2.5 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Link2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Bağlantı (URL) Tehdit Kontrolü</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleUrlScan();
                    }}
                    placeholder="Örn: https://site-adi.com veya şüpheli link"
                    aria-label="Kontrol edilecek bağlantı"
                    className="min-h-[38px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleUrlScan}
                    disabled={!urlInput.trim()}
                    className="min-h-[38px] shrink-0 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    Kontrol Et
                  </button>
                </div>

                {urlResult && (() => {
                  const badge = levelBadge(urlResult.level);
                  const Icon = badge.Icon;
                  return (
                    <div className={`space-y-2 rounded-xl border p-3 text-xs ${badge.box}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{urlResult.summary}</span>
                        </span>
                        <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${badge.pill}`}>
                          {urlResult.riskScore}/100
                        </span>
                      </div>
                      <ul className="list-disc space-y-1 pl-4 opacity-90">
                        {urlResult.findings.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}
              </div>

              {/* Local File Scanner */}
              <div className="space-y-2.5 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <FileSearch className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Yerel Dosya Güvenlik Ön Kontrolü</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dosya tamamen cihazında incelenir, internete yüklenmez. Uzantı sahteciliği, gerçek
                  dosya başlığı (imza) ve SHA-256 özeti kontrol edilir.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={scanningFile}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <FileSearch className="h-4 w-4" />
                  <span>{scanningFile ? 'İnceleniyor…' : 'Dosya Seç ve İncele'}</span>
                </button>

                {fileResult && (() => {
                  const badge = levelBadge(fileResult.level);
                  const Icon = badge.Icon;
                  return (
                    <div className={`space-y-2 rounded-xl border p-3 text-xs ${badge.box}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{fileResult.summary}</span>
                        </span>
                        <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${badge.pill}`}>
                          {fileResult.riskScore}/100
                        </span>
                      </div>
                      <div className="space-y-0.5 text-[11px] opacity-90">
                        <p className="font-semibold break-all">{fileResult.name}</p>
                        <p>
                          Boyut: {formatBytes(fileResult.size)} · Algılanan tür:{' '}
                          {fileResult.detectedType}
                        </p>
                      </div>
                      <ul className="list-disc space-y-1 pl-4 opacity-90">
                        {fileResult.findings.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                      {fileResult.sha256 && (
                        <div className="space-y-0.5 border-t border-current/15 pt-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold">SHA-256 Özeti</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(fileResult.sha256!, 'file-hash')}
                              className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
                            >
                              {copiedHash === 'file-hash' ? 'Kopyalandı' : 'Kopyala'}
                            </button>
                          </div>
                          <p className="break-all font-mono text-[10.5px] opacity-85">
                            {fileResult.sha256}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </>
          )}

          {tab === 'logs' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Globe className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <span>Gerçek Olay Kayıtları</span>
                </span>
                {securityState.events.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearLogs}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/35"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Temizle</span>
                  </button>
                )}
              </div>

              {securityState.events.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Henüz kayıtlı bir güvenlik olayı yok. Cihaz tanımladığında veya bağlantı/dosya
                  taradığında burada görünür.
                </p>
              ) : (
                <ul className="space-y-2">
                  {securityState.events.map((ev) => {
                    const badge = levelBadge(ev.level);
                    return (
                      <li
                        key={ev.id}
                        className="rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {ev.title}
                          </span>
                          <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold ${badge.pill}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1 break-words text-slate-600 dark:text-slate-300">
                          {ev.detail}
                        </p>
                        <p className="mt-1 font-mono text-[10.5px] text-slate-400 tabular-nums dark:text-slate-500">
                          {formatSecurityTime(ev.timestamp)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
