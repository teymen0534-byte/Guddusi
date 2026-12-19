import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  ImagePlus,
  Info,
  Package,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  runAppConversionPipeline,
  type ConversionResult,
  type SecurityStageResult,
  type SplashStyle,
} from '../lib/appConverter';
import { formatBytes } from '../lib/security';

const THEME_COLORS = [
  { hex: '#4F46E5', label: 'İndigo' },
  { hex: '#0284C7', label: 'Mavi' },
  { hex: '#059669', label: 'Zümrüt' },
  { hex: '#D97706', label: 'Kehribar' },
  { hex: '#E11D48', label: 'Gül' },
  { hex: '#18181B', label: 'Siyah' },
];

interface AppBuilderModalProps {
  isOpen: boolean;
  isAgentMode: boolean;
  initialInput?: string;
  onClose: () => void;
  onConversionComplete?: (result: ConversionResult) => void;
}

function stageIcon(status: SecurityStageResult['status']) {
  if (status === 'passed') {
    return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />;
  }
  if (status === 'warn') {
    return <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />;
  }
  return <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />;
}

export function AppBuilderModal({
  isOpen,
  isAgentMode,
  initialInput = '',
  onClose,
  onConversionComplete,
}: AppBuilderModalProps) {
  const [rawInput, setRawInput] = useState(initialInput);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState('');
  const [themeColor, setThemeColor] = useState('#4F46E5');
  const [splashStyle, setSplashStyle] = useState<SplashStyle>('gradient');
  const [customIconDataUrl, setCustomIconDataUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const iconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && initialInput.trim()) {
      setRawInput(initialInput);
      setSelectedFile(null);
      setResult(null);
      setShowPreview(false);
    }
  }, [isOpen, initialInput]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const canRun = Boolean(rawInput.trim() || selectedFile);

  const handleConvert = async () => {
    if (!canRun) return;
    setIsProcessing(true);
    setShowPreview(false);
    setShowQr(false);
    try {
      const output = await runAppConversionPipeline({
        rawInput: selectedFile ? '' : rawInput,
        file: selectedFile ?? undefined,
        customName: customName.trim() || undefined,
        themeColor,
        customIconDataUrl: customIconDataUrl ?? undefined,
        splashStyle,
      });
      setResult(output);
      onConversionComplete?.(output);
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadZip = () => {
    if (!result?.zipBytes) return;
    const copy = new Uint8Array(result.zipBytes.length);
    copy.set(result.zipBytes);
    triggerDownload(new Blob([copy], { type: 'application/zip' }), result.zipFilename);
  };

  const handleDownloadHtml = () => {
    if (!result?.standaloneHtml) return;
    triggerDownload(
      new Blob([result.standaloneHtml], { type: 'text/html;charset=utf-8' }),
      result.htmlFilename,
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-builder-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${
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
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Smartphone className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 id="app-builder-title" className="truncate text-base font-semibold">
                Uygulama Dönüştürücü
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Bağlantı, uzantı veya kodu 5 güvenlik aşamasından geçirip telefon uygulamasına (PWA) çevir
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Uygulama dönüştürücüyü kapat"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="guddusi-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Input box */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="app-builder-input"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Bağlantı, HTML/JS Kodu veya Uzantı (manifest.json)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".html,.htm,.js,.mjs,.css,.json,.txt,.zip,.apk,.exe"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setSelectedFile(f);
                      setResult(null);
                    }
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Dosya / Uzantı Seç</span>
                </button>
              </div>
            </div>

            {selectedFile ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/35">
                <div className="flex min-w-0 items-center gap-2">
                  <FileCode2 className="h-4 w-4 shrink-0 text-indigo-700 dark:text-indigo-300" />
                  <span className="truncate font-semibold">{selectedFile.name}</span>
                  <span className="shrink-0 text-slate-500 dark:text-slate-400">
                    ({formatBytes(selectedFile.size)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setResult(null);
                  }}
                  className="shrink-0 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                >
                  Kaldır
                </button>
              </div>
            ) : (
              <textarea
                id="app-builder-input"
                rows={4}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder={'Örnekler:\n• https://www.wikipedia.org\n• <h1>Merhaba</h1><p>Basit uygulama</p>\n• {"manifest_version": 3, "name": "Uzantım", "permissions": ["activeTab"]}'}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            )}
          </div>

          {/* App name & Theme color */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="app-builder-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Uygulama adı (isteğe bağlı)
              </label>
              <input
                id="app-builder-name"
                type="text"
                maxLength={36}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Otomatik algılanır"
                className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Uygulama tema rengi
              </span>
              <div className="flex h-[38px] items-center gap-2">
                {THEME_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    title={c.label}
                    onClick={() => setThemeColor(c.hex)}
                    style={{ backgroundColor: c.hex }}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      themeColor === c.hex
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-[#11141B]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Custom icon & Splash screen selection */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Özel uygulama simgesi
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const imgFile = e.target.files?.[0];
                    if (imgFile && imgFile.size <= 4 * 1024 * 1024) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setCustomIconDataUrl(reader.result);
                        }
                      };
                      reader.readAsDataURL(imgFile);
                    }
                    if (iconInputRef.current) iconInputRef.current.value = '';
                  }}
                />
                {customIconDataUrl && (
                  <img
                    src={customIconDataUrl}
                    alt="Özel simge önizlemesi"
                    className="h-9 w-9 shrink-0 rounded-lg border border-slate-300 object-cover dark:border-slate-700"
                  />
                )}
                <button
                  type="button"
                  onClick={() => iconInputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{customIconDataUrl ? 'Değiştir' : 'Fotoğraf Yükle'}</span>
                </button>
                {customIconDataUrl && (
                  <button
                    type="button"
                    onClick={() => setCustomIconDataUrl(null)}
                    className="text-xs text-red-600 hover:underline dark:text-red-400"
                  >
                    Sil
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Açılış ekranı (Splash)
              </span>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                {(
                  [
                    { id: 'gradient', label: 'Gradyan' },
                    { id: 'dark', label: 'Koyu' },
                    { id: 'light', label: 'Açık' },
                    { id: 'none', label: 'Yok' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSplashStyle(opt.id)}
                    className={`min-h-[30px] rounded-lg text-[11px] font-medium transition-colors ${
                      splashStyle === opt.id
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Primary convert button */}
          <button
            type="button"
            disabled={!canRun || isProcessing}
            onClick={handleConvert}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {isProcessing
                ? 'Güvenlik aşamaları çalışıyor…'
                : 'Güvenlikten Geçir ve Uygulamaya Çevir'}
            </span>
          </button>

          {/* 5-Stage Security Results */}
          {result && (
            <div className="space-y-4">
              {/* Summary banner */}
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                  result.blocked
                    ? 'border-red-300 bg-red-50 text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-100'
                    : result.overallLevel === 'warn'
                      ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/35 dark:text-amber-100'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900/70 dark:bg-emerald-950/35 dark:text-emerald-100'
                }`}
              >
                {result.blocked ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                ) : result.overallLevel === 'warn' ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                ) : (
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{result.summary}</p>
                    <span className="rounded-md bg-black/10 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums dark:bg-white/10">
                      Risk: {result.riskScore}/100
                    </span>
                  </div>
                </div>
              </div>

              {/* Stage list */}
              <ol className="space-y-2">
                {result.stages.map((st) => (
                  <li
                    key={st.stage}
                    className={`rounded-xl border p-3 text-xs ${
                      st.status === 'blocked'
                        ? 'border-red-200 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/20'
                        : st.status === 'warn'
                          ? 'border-amber-200 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20'
                          : 'border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {stageIcon(st.status)}
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          Aşama {st.stage}: {st.title}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">{st.detail}</p>
                        {st.findings.length > 0 && (
                          <ul className="list-disc space-y-0.5 pl-4 text-[11.5px] text-slate-500 dark:text-slate-400">
                            {st.findings.map((f, idx) => (
                              <li key={idx}>{f}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>

              {/* Packaged Phone App Output */}
              {!result.blocked && (
                <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
                  <div className="flex items-center gap-3">
                    {result.iconDataUrl && (
                      <img
                        src={result.iconDataUrl}
                        alt={`${result.appName} simgesi`}
                        className="h-12 w-12 shrink-0 rounded-xl shadow-sm"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {result.appName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {result.files.length} dosya · Kurulabilir Telefon Uygulaması (PWA)
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadZip}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      <Package className="h-4 w-4" />
                      <span>ZIP Paketi İndir</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadHtml}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <Download className="h-4 w-4" />
                      <span>Tek HTML İndir</span>
                    </button>
                    {result.previewSrcDoc && (
                      <button
                        type="button"
                        onClick={() => setShowPreview((p) => !p)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Smartphone className="h-4 w-4" />
                        <span>{showPreview ? 'Önizlemeyi Gizle' : 'Telefon Önizleme'}</span>
                      </button>
                    )}
                    {result.qrCodeDataUrl && (
                      <button
                        type="button"
                        onClick={() => setShowQr((q) => !q)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <QrCode className="h-4 w-4" />
                        <span>{showQr ? 'QR Gizle' : 'QR Kod'}</span>
                      </button>
                    )}
                  </div>

                  {showQr && result.qrCodeDataUrl && (
                    <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-4 text-center dark:border-slate-800 dark:bg-slate-900/70">
                      <img
                        src={result.qrCodeDataUrl}
                        alt={`${result.appName} QR kodu`}
                        className="h-44 w-44 rounded-lg border border-slate-200 bg-white p-1"
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {result.inputKind === 'url'
                          ? 'Telefon kameranla okutup uygulamayı doğrudan açabilirsin.'
                          : 'Uygulama kısa bağlantısı QR kodu. Paketi yükledikten sonra kendi adresinle de paylaşabilirsin.'}
                      </p>
                    </div>
                  )}

                  {showPreview && result.previewSrcDoc && (
                    <div className="flex justify-center pt-2">
                      <div className="w-[290px] overflow-hidden rounded-[28px] border-4 border-slate-900 bg-white shadow-xl dark:border-slate-700">
                        <div className="flex h-6 items-center justify-center bg-slate-900 dark:bg-slate-800">
                          <span className="h-1.5 w-14 rounded-full bg-slate-600" />
                        </div>
                        <iframe
                          title={`${result.appName} güvenli önizleme`}
                          sandbox="allow-scripts allow-forms"
                          srcDoc={result.previewSrcDoc}
                          className="h-[420px] w-full bg-white"
                        />
                      </div>
                    </div>
                  )}

                  <ul className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 bg-white/80 text-[11.5px] dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
                    {result.files.map((f) => (
                      <li key={f.path} className="flex items-center justify-between px-3 py-1.5">
                        <span className="font-mono font-medium">{f.path}</span>
                        <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                          {formatBytes(f.size)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Honest scope note */}
          <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <p>
              Bu araç içerikleri güvenlik taramasından geçirip Android ve iPhone ana ekranına
              eklenebilen gerçek bir <strong>PWA telefon uygulaması paketi</strong>ne (HTML,
              manifest, çevrimdışı çalışan ve simgeler) dönüştürür. İmzalı mağaza ikilisi (.apk /
              .ipa) üretmez; yüksek riskli içerikler paketlenmeden engellenir.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
