import { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall, type MobilePlatform } from '../hooks/usePWAInstall';

type GuideTab = Exclude<MobilePlatform, 'desktop'>;

const PLATFORM_GUIDES: Readonly<
  Record<
    GuideTab,
    { label: string; title: string; steps: string[]; tip: string }
  >
> = {
  android: {
    label: 'Android',
    title: 'Android’e Yükle',
    steps: [
      'Chrome veya tarayıcı sağ üstündeki ⋮ menüsüne dokun.',
      '“Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğine bas.',
      'Onayla; Guddusi tam ekran uygulama gibi ana ekrana eklenir.',
    ],
    tip: 'Sesli bildirim ve hatırlatıcılar için tarayıcı bildirim iznini açık tut.',
  },
  ios: {
    label: 'iOS',
    title: 'iPhone / iPad’e Yükle',
    steps: [
      'Safari alt çubuğundaki Paylaş simgesine dokun.',
      'Aşağı kaydırıp “Ana Ekrana Ekle” seçeneğini seç.',
      'Sağ üstten “Ekle” de; Guddusi tam ekran hazır.',
    ],
    tip: 'Mikrofon ve bildirimlerin sorunsuz çalışması için Safari ile ana ekrana eklemen önerilir.',
  },
  miui: {
    label: 'MIUI',
    title: 'Xiaomi MIUI’a Yükle',
    steps: [
      'Mi Browser veya Chrome menüsünü (≡ / ⋮) aç.',
      '“Ana ekrana ekle” veya “Uygulamayı yükle” seçeneğini seç.',
      'Gerekirse Ayarlar → Uygulamalar → İzinler bölümünden “Ana ekran kısayolu” iznini ver.',
    ],
    tip: 'Hatırlatıcı alarmlarının susmaması için Pil Tasarrufu ayarını “Kısıtlama yok” yapabilirsin.',
  },
  hyperos: {
    label: 'HyperOS',
    title: 'Xiaomi HyperOS’a Yükle',
    steps: [
      'Chrome veya Mi Browser menüsünden (⋮ / ≡) “Ana ekrana ekle” veya “Uygulamayı yükle”ye dokun.',
      'Otomatik kurulum penceresi açılmazsa “Kısayol oluştur” seçeneğini kullan.',
      'Uygulama yöneticisinde “Ana ekran kısayolları” ve “Bildirimler” izinlerinin açık olduğunu kontrol et.',
    ],
    tip: 'HyperOS arka plan uyku modunun hatırlatıcıları durdurmaması için tarayıcıya pil kısıtlaması kaldırmanı öneririz.',
  },
  harmonyos: {
    label: 'HarmonyOS',
    title: 'Huawei HarmonyOS’a Yükle',
    steps: [
      'Huawei Tarayıcı veya Petal/Chrome menüsünden (⋮ / ≡) “Ana ekrana ekle” seçeneğine dokun.',
      'Açılan onay kutusunda “Ekle” diyerek ana ekrana yerleştir.',
      'Tam ekran açılış için eklenen Guddusi simgesinden başlat.',
    ],
    tip: 'HarmonyOS’ta bildirim ve sesli hatırlatıcıların aksamaması için Ayarlar → Pil → Uygulama Başlatma bölümünden manuel yönetime izin verebilirsin.',
  },
};

const GUIDE_ORDER: GuideTab[] = ['android', 'ios', 'miui', 'hyperos', 'harmonyos'];

export function PWAInstallButton() {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [selectedTab, setSelectedTab] = useState<GuideTab>('android');

  useEffect(() => {
    if (platform !== 'desktop') {
      setSelectedTab(platform);
    }
  }, [platform]);

  if (isInstalled) return null;

  const activeGuide = PLATFORM_GUIDES[selectedTab];

  return (
    <>
      {isInstallable ? (
        <button
          type="button"
          onClick={() => void install()}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-700/15 bg-indigo-700 px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-indigo-400/20 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400 whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>Uygulamayı Yükle</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>Telefona Yükle</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="platform-install-title"
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-xs sm:items-center"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#14171F] dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="platform-install-title" className="text-base font-semibold">
                  {activeGuide.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Android · iOS · MIUI · HyperOS · HarmonyOS uyumlu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Kapat"
                className="-m-2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              {GUIDE_ORDER.map((id) => {
                const active = selectedTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedTab(id)}
                    className={`min-h-[32px] truncate rounded-lg px-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1C202B] dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {PLATFORM_GUIDES[id].label}
                  </button>
                );
              })}
            </div>

            <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeGuide.steps.map((step, i) => (
                <li key={i}>
                  <span className="mr-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    {i + 1}.
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            <p className="mt-3.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-2 text-xs leading-relaxed text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/35 dark:text-indigo-200">
              <strong>İpucu:</strong> {activeGuide.tip}
            </p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 min-h-[42px] w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </>
  );
}
