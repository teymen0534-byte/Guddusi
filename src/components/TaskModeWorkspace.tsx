import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  Maximize2,
  Pause,
  Play,
  Plus,
  Presentation,
  Sparkles,
  Table2,
  Trash2,
  X,
} from 'lucide-react';

type SlideTransition = 'fade' | 'slide' | 'zoom' | 'flip' | 'blur' | 'lift';

interface SheetData {
  id: string;
  title: string;
  headers: string[];
  rows: string[][];
}

interface SlideScene {
  id: string;
  title: string;
  subtitle: string;
  bullets: string;
  note: string;
  theme: string;
}

interface DeckData {
  id: string;
  title: string;
  transition: SlideTransition;
  slides: SlideScene[];
}

const SHEETS_KEY = 'guddusi_task_sheets_v1';
const DECKS_KEY = 'guddusi_task_decks_v1';

const TRANSITION_OPTIONS: ReadonlyArray<{
  id: SlideTransition;
  label: string;
  enterClass: string;
}> = [
  { id: 'fade', label: 'Solma', enterClass: 'animate-fade-in' },
  { id: 'slide', label: 'Kaydır', enterClass: 'animate-slide-left' },
  { id: 'zoom', label: 'Yakınlaş', enterClass: 'animate-zoom-in' },
  { id: 'flip', label: 'Döndür', enterClass: 'animate-flip-in' },
  { id: 'blur', label: 'Bulanık', enterClass: 'animate-blur-in' },
  { id: 'lift', label: 'Yukarı', enterClass: 'animate-lift-in' },
];

const SLIDE_THEMES: ReadonlyArray<{
  id: string;
  label: string;
  cssBg: string;
  gradCss: string;
}> = [
  {
    id: 'indigo',
    label: 'Gece',
    cssBg: 'bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-800 text-white',
    gradCss: 'linear-gradient(135deg,#0f172a,#1e1b4b,#3730a3)',
  },
  {
    id: 'emerald',
    label: 'Orman',
    cssBg: 'bg-gradient-to-br from-emerald-950 via-teal-900 to-cyan-800 text-white',
    gradCss: 'linear-gradient(135deg,#022c22,#134e4a,#155e75)',
  },
  {
    id: 'sunset',
    label: 'Gün Batımı',
    cssBg: 'bg-gradient-to-br from-rose-900 via-orange-700 to-amber-500 text-white',
    gradCss: 'linear-gradient(135deg,#881337,#c2410c,#f59e0b)',
  },
  {
    id: 'royal',
    label: 'Mor',
    cssBg: 'bg-gradient-to-br from-purple-950 via-fuchsia-900 to-pink-700 text-white',
    gradCss: 'linear-gradient(135deg,#3b0764,#701a75,#be185d)',
  },
  {
    id: 'ocean',
    label: 'Okyanus',
    cssBg: 'bg-gradient-to-br from-sky-950 via-blue-800 to-cyan-600 text-white',
    gradCss: 'linear-gradient(135deg,#082f49,#1e40af,#0891b2)',
  },
  {
    id: 'clean',
    label: 'Açık',
    cssBg: 'bg-gradient-to-br from-white via-slate-50 to-indigo-50 text-slate-900',
    gradCss: 'linear-gradient(135deg,#ffffff,#f8fafc,#eef2ff)',
  },
];

const SHEET_TEMPLATES: ReadonlyArray<() => SheetData> = [
  () => ({
    id: `sh_${Date.now()}_budget`,
    title: 'Haftalık Bütçe',
    headers: ['Kategori', 'Planlanan (TL)', 'Harcanan (TL)', 'Not'],
    rows: [
      ['Market', '1500', '1320', 'Haftalık alışveriş'],
      ['Ulaşım', '400', '350', 'Kart dolumu'],
      ['Faturalar', '950', '950', 'İnternet ve elektrik'],
      ['Eğlence', '600', '420', 'Sinema / kafe'],
      ['Birikim', '1000', '1000', 'Hedef kenara'],
    ],
  }),
  () => ({
    id: `sh_${Date.now()}_tasks`,
    title: 'Görev Takip Listesi',
    headers: ['Görev', 'Sorumlu', 'Öncelik', 'Durum'],
    rows: [
      ['Sunum taslağını hazırla', 'Ben', 'Yüksek', 'Devam ediyor'],
      ['Rapor verilerini gir', 'Ben', 'Orta', 'Bekliyor'],
      ['Ekip toplantısı notları', 'Ekip', 'Düşük', 'Tamamlandı'],
      ['Son kontrol ve paylaşım', 'Ben', 'Yüksek', 'Bekliyor'],
    ],
  }),
  () => ({
    id: `sh_${Date.now()}_study`,
    title: 'Ders & Çalışma Planı',
    headers: ['Gün', 'Ders', 'Süre (dk)', 'Konu'],
    rows: [
      ['Pazartesi', 'Matematik', '60', 'Problemler'],
      ['Salı', 'Türkçe', '45', 'Paragraf'],
      ['Çarşamba', 'Fen', '60', 'Deneyler'],
      ['Perşembe', 'İngilizce', '45', 'Kelime tekrarı'],
      ['Cuma', 'Tarih', '50', 'Genel tekrar'],
    ],
  }),
  () => ({
    id: `sh_${Date.now()}_blank`,
    title: 'Yeni Boş Tablo',
    headers: ['Sütun A', 'Sütun B', 'Sütun C', 'Sütun D'],
    rows: [
      ['', '', '', ''],
      ['', '', '', ''],
      ['', '', '', ''],
      ['', '', '', ''],
    ],
  }),
];

function createDefaultDeck(): DeckData {
  return {
    id: `dk_${Date.now()}`,
    title: 'Proje Sunumu',
    transition: 'slide',
    slides: [
      {
        id: 'sl_1',
        title: 'Guddusi Sunum Sahnesi',
        subtitle: 'Fikirlerini modern ve akıcı geçişlerle anlat',
        bullets: 'Net başlıklar kullan\nKısa ve etkili maddeler yaz\nGeçiş efektleriyle akışı güçlendir',
        note: 'Açılışta dinleyicileri selamlayıp sunumun amacını 1 cümlede özetle.',
        theme: 'indigo',
      },
      {
        id: 'sl_2',
        title: 'Temel Hedeflerimiz',
        subtitle: 'Adım adım başarı planı',
        bullets: 'Sorunu net şekilde tanımla\nHızlı ve uygulanabilir çözüm üret\nSonuçları ölç ve geliştir',
        note: 'Bu sahnede en önemli hedefi vurgula.',
        theme: 'emerald',
      },
      {
        id: 'sl_3',
        title: 'Teşekkürler & Sorular',
        subtitle: 'Dinlediğiniz için teşekkür ederim',
        bullets: 'Geri bildirimlerinizi bekliyorum\nYeni adımlar için hazırım',
        note: 'Katılımcılardan sorularını al.',
        theme: 'sunset',
      },
    ],
  };
}

function loadSheets(): SheetData[] {
  try {
    const raw = localStorage.getItem(SHEETS_KEY);
    if (!raw) return [SHEET_TEMPLATES[0](), SHEET_TEMPLATES[1]()];
    const parsed = JSON.parse(raw) as SheetData[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // ignore storage errors
  }
  return [SHEET_TEMPLATES[0](), SHEET_TEMPLATES[1]()];
}

function loadDecks(): DeckData[] {
  try {
    const raw = localStorage.getItem(DECKS_KEY);
    if (!raw) return [createDefaultDeck()];
    const parsed = JSON.parse(raw) as DeckData[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // ignore storage errors
  }
  return [createDefaultDeck()];
}

function parseNumeric(value: string): number | null {
  const cleaned = value.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function csvEscape(cell: string): string {
  const safe = cell.replace(/"/g, '""');
  return /[;"\n,]/.test(safe) ? `"${safe}"` : safe;
}

interface TaskModeWorkspaceProps {
  onExit: () => void;
}

export function TaskModeWorkspace({ onExit }: TaskModeWorkspaceProps) {
  const [tab, setTab] = useState<'sheets' | 'slides'>('sheets');

  // Sheets state
  const [sheets, setSheets] = useState<SheetData[]>(() => loadSheets());
  const [activeSheetId, setActiveSheetId] = useState<string>(() => loadSheets()[0].id);

  // Slides state
  const [decks, setDecks] = useState<DeckData[]>(() => loadDecks());
  const [activeDeckId, setActiveDeckId] = useState<string>(() => loadDecks()[0].id);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [presenting, setPresenting] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(SHEETS_KEY, JSON.stringify(sheets));
    } catch {
      // ignore storage errors
    }
  }, [sheets]);

  useEffect(() => {
    try {
      localStorage.setItem(DECKS_KEY, JSON.stringify(decks));
    } catch {
      // ignore storage errors
    }
  }, [decks]);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) ?? sheets[0],
    [sheets, activeSheetId],
  );

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) ?? decks[0],
    [decks, activeDeckId],
  );

  const activeSlide =
    activeDeck.slides[Math.min(activeSlideIndex, activeDeck.slides.length - 1)] ??
    activeDeck.slides[0];

  const columnSums = useMemo(() => {
    return activeSheet.headers.map((_, colIdx) => {
      let count = 0;
      let sum = 0;
      for (const row of activeSheet.rows) {
        const n = parseNumeric(row[colIdx] ?? '');
        if (n !== null) {
          count += 1;
          sum += n;
        }
      }
      return count > 0 ? sum : null;
    });
  }, [activeSheet]);

  const updateSheet = (updater: (s: SheetData) => SheetData) => {
    setSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? updater(s) : s)));
  };

  const handleAddTemplateSheet = (idx: number) => {
    const fresh = SHEET_TEMPLATES[idx]();
    setSheets((prev) => [...prev, fresh]);
    setActiveSheetId(fresh.id);
  };

  const handleDeleteSheet = (id: string) => {
    if (sheets.length <= 1) return;
    const rest = sheets.filter((s) => s.id !== id);
    setSheets(rest);
    if (activeSheetId === id) setActiveSheetId(rest[0].id);
  };

  const handleDownloadCsv = () => {
    const lines = [
      activeSheet.headers.map(csvEscape).join(';'),
      ...activeSheet.rows.map((row) =>
        activeSheet.headers.map((_, idx) => csvEscape(row[idx] ?? '')).join(';'),
      ),
    ];
    if (columnSums.some((x) => x !== null)) {
      lines.push(
        columnSums
          .map((sum, idx) => (sum !== null ? csvEscape(String(sum)) : idx === 0 ? 'TOPLAM' : ''))
          .join(';'),
      );
    }
    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSheet.title.replace(/\s+/g, '-').toLowerCase()}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Slide helpers
  const updateDeck = useCallback(
    (updater: (d: DeckData) => DeckData) => {
      setDecks((prev) => prev.map((d) => (d.id === activeDeck.id ? updater(d) : d)));
    },
    [activeDeck.id],
  );

  const updateActiveSlide = (patch: Partial<SlideScene>) => {
    updateDeck((d) => ({
      ...d,
      slides: d.slides.map((sl, i) => (i === activeSlideIndex ? { ...sl, ...patch } : sl)),
    }));
  };

  const goSlide = useCallback(
    (delta: number) => {
      setActiveSlideIndex((prev) => {
        const len = activeDeck.slides.length;
        const next = (prev + delta + len) % len;
        return next;
      });
      setAnimKey((k) => k + 1);
    },
    [activeDeck.slides.length],
  );

  const handleAddSlide = () => {
    const fresh: SlideScene = {
      id: `sl_${Date.now()}`,
      title: `Yeni Sahne ${activeDeck.slides.length + 1}`,
      subtitle: 'Alt başlık ekle',
      bullets: 'İlk madde\nİkinci madde\nÜçüncü madde',
      note: '',
      theme: SLIDE_THEMES[activeDeck.slides.length % SLIDE_THEMES.length].id,
    };
    updateDeck((d) => ({ ...d, slides: [...d.slides, fresh] }));
    setActiveSlideIndex(activeDeck.slides.length);
    setAnimKey((k) => k + 1);
  };

  const handleDuplicateSlide = () => {
    const copy: SlideScene = {
      ...activeSlide,
      id: `sl_${Date.now()}`,
      title: `${activeSlide.title} (Kopya)`,
    };
    updateDeck((d) => {
      const next = [...d.slides];
      next.splice(activeSlideIndex + 1, 0, copy);
      return { ...d, slides: next };
    });
    setActiveSlideIndex(activeSlideIndex + 1);
    setAnimKey((k) => k + 1);
  };

  const handleDeleteSlide = () => {
    if (activeDeck.slides.length <= 1) return;
    updateDeck((d) => ({
      ...d,
      slides: d.slides.filter((_, i) => i !== activeSlideIndex),
    }));
    setActiveSlideIndex((prev) => Math.max(0, prev - 1));
    setAnimKey((k) => k + 1);
  };

  const handleDownloadHtmlDeck = () => {
    const escapedSlides = activeDeck.slides.map((s) => {
      const themeObj = SLIDE_THEMES.find((t) => t.id === s.theme) ?? SLIDE_THEMES[0];
      const textColor = s.theme === 'clean' ? '#0f172a' : '#ffffff';
      const bulletsHtml = s.bullets
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean)
        .map((b) => `<li>${b.replace(/</g, '&lt;')}</li>`)
        .join('');
      return {
        title: s.title.replace(/</g, '&lt;'),
        subtitle: s.subtitle.replace(/</g, '&lt;'),
        bulletsHtml,
        gradCss: themeObj.gradCss,
        textColor,
      };
    });

    const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${activeDeck.title}</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#0f172a;color:#fff;overflow:hidden}
.slide{position:fixed;inset:0;display:none;flex-direction:column;justify-content:center;padding:8vw;box-sizing:border-box;transition:all .45s ease}
.slide.active{display:flex;animation:enter .45s ease}
h1{font-size:clamp(2rem,5vw,4rem);margin:0 0 12px}h2{font-size:clamp(1.1rem,2.4vw,1.8rem);opacity:.85;margin:0 0 28px;font-weight:500}
ul{font-size:clamp(1rem,2vw,1.45rem);line-height:1.7}
.controls{position:fixed;bottom:24px;right:24px;display:flex;gap:8px;z-index:10}
button{border:none;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer;background:rgba(255,255,255,.9);color:#0f172a}
@keyframes enter{from{opacity:0;transform:${
      activeDeck.transition === 'zoom'
        ? 'scale(.88)'
        : activeDeck.transition === 'lift'
          ? 'translateY(32px)'
          : activeDeck.transition === 'slide'
            ? 'translateX(48px)'
            : 'none'
    }}to{opacity:1;transform:none}}</style></head><body>
${escapedSlides
  .map(
    (s, i) =>
      `<section class="slide ${i === 0 ? 'active' : ''}" style="background:${s.gradCss};color:${s.textColor}"><h1>${s.title}</h1><h2>${s.subtitle}</h2><ul>${s.bulletsHtml}</ul></section>`,
  )
  .join('')}
<div class="controls"><button onclick="go(-1)">← Önceki</button><button onclick="go(1)">Sonraki →</button></div>
<script>let i=0,slides=[...document.querySelectorAll('.slide')];function go(d){slides[i].classList.remove('active');i=(i+d+slides.length)%slides.length;slides[i].classList.add('active')}window.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' ')go(1);if(e.key==='ArrowLeft')go(-1)})</script></body></html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDeck.title.replace(/\s+/g, '-').toLowerCase()}-sunum.html`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  useEffect(() => {
    if (!presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goSlide(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goSlide(-1);
      } else if (e.key === 'Escape') {
        setPresenting(false);
        setAutoPlay(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenting, goSlide]);

  useEffect(() => {
    if (!presenting || !autoPlay) return;
    const id = window.setInterval(() => goSlide(1), 4200);
    return () => window.clearInterval(id);
  }, [presenting, autoPlay, goSlide]);

  const currentThemeObj = SLIDE_THEMES.find((t) => t.id === activeSlide.theme) ?? SLIDE_THEMES[0];

  const transitionStyle: React.CSSProperties =
    activeDeck.transition === 'fade'
      ? { animation: 'guddusiFade .45s ease' }
      : activeDeck.transition === 'slide'
        ? { animation: 'guddusiSlide .45s cubic-bezier(.22,1,.36,1)' }
        : activeDeck.transition === 'zoom'
          ? { animation: 'guddusiZoom .42s cubic-bezier(.22,1,.36,1)' }
          : activeDeck.transition === 'flip'
            ? { animation: 'guddusiFlip .55s ease' }
            : activeDeck.transition === 'blur'
              ? { animation: 'guddusiBlur .5s ease' }
              : { animation: 'guddusiLift .45s cubic-bezier(.22,1,.36,1)' };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#0B0F14] dark:text-slate-100">
      <style>{`
        @keyframes guddusiFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes guddusiSlide { from { opacity: 0; transform: translateX(42px) } to { opacity: 1; transform: translateX(0) } }
        @keyframes guddusiZoom { from { opacity: 0; transform: scale(0.88) } to { opacity: 1; transform: scale(1) } }
        @keyframes guddusiFlip { from { opacity: 0; transform: perspective(900px) rotateY(28deg) } to { opacity: 1; transform: perspective(900px) rotateY(0) } }
        @keyframes guddusiBlur { from { opacity: 0; filter: blur(12px) } to { opacity: 1; filter: blur(0) } }
        @keyframes guddusiLift { from { opacity: 0; transform: translateY(34px) } to { opacity: 1; transform: translateY(0) } }
      `}</style>

      {/* Top workspace bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/80 bg-emerald-50/90 px-4 py-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/35">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Sohbete Dön</span>
          </button>
          <div className="flex rounded-xl bg-white/90 p-1 shadow-xs dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setTab('sheets')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                tab === 'sheets'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>Tablolar (Excel)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('slides')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                tab === 'slides'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>Slayt Sahneleri</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {tab === 'sheets' ? (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Excel (CSV) İndir</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setPresenting(true);
                  setAnimKey((k) => k + 1);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Sunumu Başlat</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadHtmlDeck}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3 text-xs font-semibold text-indigo-800 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span>İndir</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main workspace content */}
      {tab === 'sheets' ? (
        <div className="guddusi-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {/* Ready templates & sheet tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {sheets.map((sh) => (
                <div key={sh.id} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveSheetId(sh.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-l-lg border px-3 text-xs font-semibold transition-colors ${
                      sh.id === activeSheet.id
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>{sh.title}</span>
                  </button>
                  {sheets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSheet(sh.id)}
                      aria-label={`${sh.title} sayfasını sil`}
                      className="flex h-8 w-7 items-center justify-center rounded-r-lg border border-l-0 border-slate-300 bg-white text-slate-400 hover:text-red-600 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['Bütçe', 'Görev', 'Ders Planı', 'Boş'] as const).map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleAddTemplateSheet(idx)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                >
                  <Plus className="h-3 w-3" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sheet title + row/column controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={activeSheet.title}
              onChange={(e) => updateSheet((s) => ({ ...s, title: e.target.value }))}
              aria-label="Sayfa başlığı"
              className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateSheet((s) => ({
                    ...s,
                    rows: [...s.rows, s.headers.map(() => '')],
                  }))
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Satır</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSheet((s) => ({
                    ...s,
                    headers: [...s.headers, `Sütun ${s.headers.length + 1}`],
                    rows: s.rows.map((r) => [...r, '']),
                  }))
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Sütun</span>
              </button>
            </div>
          </div>

          {/* Editable Spreadsheet Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white shadow-xs dark:border-slate-700 dark:bg-[#11161E]">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="bg-emerald-600/10 dark:bg-emerald-950/50">
                  <th className="w-10 border-b border-r border-slate-200 px-2 py-2 text-center font-mono text-xs text-slate-500 dark:border-slate-700">
                    #
                  </th>
                  {activeSheet.headers.map((header, colIdx) => (
                    <th
                      key={colIdx}
                      className="border-b border-r border-slate-200 p-0 dark:border-slate-700"
                    >
                      <div className="flex items-center">
                        <input
                          type="text"
                          value={header}
                          onChange={(e) =>
                            updateSheet((s) => ({
                              ...s,
                              headers: s.headers.map((h, i) => (i === colIdx ? e.target.value : h)),
                            }))
                          }
                          className="w-full bg-transparent px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:bg-emerald-50 dark:text-slate-100 dark:focus:bg-emerald-950/40"
                        />
                        {activeSheet.headers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSheet((s) => ({
                                ...s,
                                headers: s.headers.filter((_, i) => i !== colIdx),
                                rows: s.rows.map((r) => r.filter((_, i) => i !== colIdx)),
                              }))
                            }
                            aria-label="Sütunu sil"
                            className="pr-1.5 text-slate-400 hover:text-red-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                  <th className="w-9 border-b border-slate-200 dark:border-slate-700" />
                </tr>
              </thead>
              <tbody>
                {activeSheet.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/80 dark:hover:bg-white/5">
                    <td className="border-b border-r border-slate-200 text-center font-mono text-xs text-slate-400 dark:border-slate-700">
                      {rIdx + 1}
                    </td>
                    {activeSheet.headers.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="border-b border-r border-slate-200 p-0 dark:border-slate-700"
                      >
                        <input
                          type="text"
                          value={row[cIdx] ?? ''}
                          onChange={(e) =>
                            updateSheet((s) => ({
                              ...s,
                              rows: s.rows.map((rr, ri) =>
                                ri === rIdx
                                  ? s.headers.map((_, ci) =>
                                      ci === cIdx ? e.target.value : (rr[ci] ?? ''),
                                    )
                                  : rr,
                              ),
                            }))
                          }
                          className="w-full bg-transparent px-3 py-2 text-[13px] text-slate-900 outline-none focus:bg-emerald-50/70 dark:text-slate-100 dark:focus:bg-emerald-950/35"
                        />
                      </td>
                    ))}
                    <td className="border-b border-slate-200 text-center dark:border-slate-700">
                      {activeSheet.rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSheet((s) => ({
                              ...s,
                              rows: s.rows.filter((_, ri) => ri !== rIdx),
                            }))
                          }
                          aria-label="Satırı sil"
                          className="inline-flex h-7 w-7 items-center justify-center text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              {columnSums.some((x) => x !== null) && (
                <tfoot>
                  <tr className="bg-emerald-600/10 font-bold dark:bg-emerald-950/40">
                    <td className="border-r border-slate-200 px-2 py-2 text-center text-[10px] text-emerald-800 dark:border-slate-700 dark:text-emerald-300">
                      Σ
                    </td>
                    {columnSums.map((sum, idx) => (
                      <td
                        key={idx}
                        className="border-r border-slate-200 px-3 py-2 font-mono text-xs text-emerald-900 tabular-nums dark:border-slate-700 dark:text-emerald-200"
                      >
                        {sum !== null
                          ? sum.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
                          : idx === 0
                            ? 'Otomatik Toplam'
                            : ''}
                      </td>
                    ))}
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      ) : (
        <div className="guddusi-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
            {/* Transition Effect Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#11161E]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Geçiş Efekti:</span>
                </span>
                {TRANSITION_OPTIONS.map((tr) => {
                  const active = activeDeck.transition === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => {
                        updateDeck((d) => ({ ...d, transition: tr.id }));
                        setAnimKey((k) => k + 1);
                      }}
                      className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {tr.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goSlide(-1)}
                  aria-label="Önceki slayt"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Önceki</span>
                </button>
                <span className="font-mono text-xs font-bold tabular-nums">
                  {activeSlideIndex + 1}/{activeDeck.slides.length}
                </span>
                <button
                  type="button"
                  onClick={() => goSlide(1)}
                  aria-label="Sonraki slayt"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
                >
                  <span>Sonraki</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[200px_1fr_280px]">
              {/* Slide thumbnails rail */}
              <div className="space-y-2">
                {activeDeck.slides.map((sl, idx) => {
                  const th = SLIDE_THEMES.find((t) => t.id === sl.theme) ?? SLIDE_THEMES[0];
                  return (
                    <button
                      key={sl.id}
                      type="button"
                      onClick={() => {
                        setActiveSlideIndex(idx);
                        setAnimKey((k) => k + 1);
                      }}
                      className={`w-full overflow-hidden rounded-xl border-2 text-left transition-all ${
                        idx === activeSlideIndex
                          ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                          : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                      }`}
                    >
                      <div className={`aspect-video p-2.5 ${th.cssBg}`}>
                        <span className="font-mono text-[10px] opacity-70">Sahne {idx + 1}</span>
                        <p className="mt-1 line-clamp-2 text-[11px] font-bold leading-tight">
                          {sl.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleAddSlide}
                  className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-400 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
                >
                  <Plus className="h-4 w-4" />
                  <span>Yeni Sahne Ekle</span>
                </button>
              </div>

              {/* Live Slide Canvas Preview */}
              <div className="flex flex-col gap-3">
                <div className="overflow-hidden rounded-2xl border border-slate-300 shadow-xl dark:border-slate-700">
                  <div
                    key={`${activeSlide.id}-${animKey}`}
                    style={transitionStyle}
                    className={`flex aspect-video w-full flex-col justify-center p-6 sm:p-10 ${currentThemeObj.cssBg}`}
                  >
                    <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                      {activeSlide.title || 'Başlık'}
                    </h2>
                    {activeSlide.subtitle && (
                      <p className="mt-2 text-sm font-medium opacity-85 sm:text-lg">
                        {activeSlide.subtitle}
                      </p>
                    )}
                    {activeSlide.bullets.trim() && (
                      <ul className="mt-5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed sm:text-base">
                        {activeSlide.bullets
                          .split('\n')
                          .map((b) => b.trim())
                          .filter(Boolean)
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={activeDeck.title}
                    onChange={(e) => updateDeck((d) => ({ ...d, title: e.target.value }))}
                    aria-label="Sunum adı"
                    className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDuplicateSlide}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Çoğalt</span>
                    </button>
                    {activeDeck.slides.length > 1 && (
                      <button
                        type="button"
                        onClick={handleDeleteSlide}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Sil</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Scene Editor Inspector */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#11161E]">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Başlık
                  </label>
                  <input
                    type="text"
                    value={activeSlide.title}
                    onChange={(e) => updateActiveSlide({ title: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Alt Başlık
                  </label>
                  <input
                    type="text"
                    value={activeSlide.subtitle}
                    onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Maddeler (her satır bir madde)
                  </label>
                  <textarea
                    rows={4}
                    value={activeSlide.bullets}
                    onChange={(e) => updateActiveSlide({ bullets: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Sahne Teması
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SLIDE_THEMES.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => updateActiveSlide({ theme: th.id })}
                        className={`rounded-lg border p-1.5 text-[10.5px] font-bold transition-all ${th.cssBg} ${
                          activeSlide.theme === th.id
                            ? 'ring-2 ring-indigo-500 ring-offset-1'
                            : 'opacity-85 hover:opacity-100'
                        }`}
                      >
                        {th.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Konuşmacı Notu
                  </label>
                  <textarea
                    rows={2}
                    value={activeSlide.note}
                    onChange={(e) => updateActiveSlide({ note: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Presentation Modal */}
      {presenting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Slayt gösterisi"
          className={`fixed inset-0 z-[95] flex flex-col justify-between p-6 sm:p-14 ${currentThemeObj.cssBg}`}
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-black/25 px-3 py-1 font-mono text-xs font-bold text-white">
              {activeSlideIndex + 1} / {activeDeck.slides.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoPlay((p) => !p)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-black/25 px-3 text-xs font-bold text-white hover:bg-black/40"
              >
                {autoPlay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{autoPlay ? 'Durdur' : 'Otomatik'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPresenting(false);
                  setAutoPlay(false);
                }}
                aria-label="Sunumu kapat"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/25 text-white hover:bg-black/40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            key={`pres-${activeSlide.id}-${animKey}`}
            style={transitionStyle}
            className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center"
          >
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
              {activeSlide.title}
            </h1>
            {activeSlide.subtitle && (
              <p className="mt-4 text-lg font-medium opacity-85 sm:text-2xl">
                {activeSlide.subtitle}
              </p>
            )}
            {activeSlide.bullets.trim() && (
              <ul className="mt-8 list-disc space-y-3 pl-7 text-base leading-relaxed sm:text-2xl">
                {activeSlide.bullets
                  .split('\n')
                  .map((b) => b.trim())
                  .filter(Boolean)
                  .map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {TRANSITION_OPTIONS.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    updateDeck((d) => ({ ...d, transition: tr.id }));
                    setAnimKey((k) => k + 1);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    activeDeck.transition === tr.id
                      ? 'bg-white text-slate-950'
                      : 'bg-black/25 text-white/90 hover:bg-black/40'
                  }`}
                >
                  {tr.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goSlide(-1)}
                className="inline-flex h-10 items-center gap-1 rounded-xl bg-white/90 px-4 text-sm font-bold text-slate-950 hover:bg-white"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Önceki</span>
              </button>
              <button
                type="button"
                onClick={() => goSlide(1)}
                className="inline-flex h-10 items-center gap-1 rounded-xl bg-white px-4 text-sm font-bold text-slate-950 hover:bg-white/90"
              >
                <span>Sonraki</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
