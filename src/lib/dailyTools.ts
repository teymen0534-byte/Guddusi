export interface WeatherForecastDay {
  dateLabel: string;
  minTemp: number;
  maxTemp: number;
  label: string;
  code: number;
}

export interface WeatherResult {
  city: string;
  country: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  windKmh: number;
  code: number;
  label: string;
  forecast: WeatherForecastDay[];
}

export interface CurrencyResult {
  amount: number;
  from: string;
  to: string;
  rate: number;
  converted: number;
  date: string;
}

const WEATHER_LABELS: Record<number, string> = {
  0: 'Açık ve güneşli',
  1: 'Çoğunlukla açık',
  2: 'Parçalı bulutlu',
  3: 'Kapalı bulutlu',
  45: 'Sisli',
  48: 'Kırağılı sis',
  51: 'Hafif çiseleme',
  53: 'Orta çiseleme',
  55: 'Yoğun çiseleme',
  61: 'Hafif yağmurlu',
  63: 'Yağmurlu',
  65: 'Kuvvetli yağmurlu',
  71: 'Hafif karlı',
  73: 'Karlı',
  75: 'Yoğun karlı',
  80: 'Hafif sağanak',
  81: 'Sağanak yağışlı',
  82: 'Şiddetli sağanak',
  95: 'Gök gürültülü fırtına',
  96: 'Dolu ihtimalli fırtına',
  99: 'Şiddetli dolu fırtınası',
};

export function describeWeatherCode(code: number): string {
  return WEATHER_LABELS[code] ?? 'Değişken hava';
}

export async function fetchWeather(cityQuery: string): Promise<WeatherResult | null> {
  const clean = cityQuery.trim();
  if (clean.length < 2) return null;

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    clean,
  )}&count=1&language=tr&format=json`;
  const geoRes = await fetch(geoUrl);
  if (!geoRes.ok) return null;
  const geoData = (await geoRes.json()) as {
    results?: Array<{ name?: string; country?: string; latitude?: number; longitude?: number }>;
  };
  const place = geoData.results?.[0];
  if (!place || typeof place.latitude !== 'number' || typeof place.longitude !== 'number') {
    return null;
  }

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`;
  const wRes = await fetch(weatherUrl);
  if (!wRes.ok) return null;
  const wData = (await wRes.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      apparent_temperature?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
    };
  };

  if (!wData.current) return null;

  const forecast: WeatherForecastDay[] = [];
  const times = wData.daily?.time ?? [];
  for (let i = 1; i < Math.min(4, times.length); i += 1) {
    const code = wData.daily?.weather_code?.[i] ?? 0;
    const d = new Date(`${times[i]}T12:00:00`);
    const dateLabel = new Intl.DateTimeFormat('tr-TR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(d);
    forecast.push({
      dateLabel,
      minTemp: Math.round(wData.daily?.temperature_2m_min?.[i] ?? 0),
      maxTemp: Math.round(wData.daily?.temperature_2m_max?.[i] ?? 0),
      label: describeWeatherCode(code),
      code,
    });
  }

  const code = wData.current.weather_code ?? 0;
  return {
    city: place.name || clean,
    country: place.country || '',
    temp: Math.round(wData.current.temperature_2m ?? 0),
    feelsLike: Math.round(wData.current.apparent_temperature ?? 0),
    humidity: Math.round(wData.current.relative_humidity_2m ?? 0),
    windKmh: Math.round(wData.current.wind_speed_10m ?? 0),
    code,
    label: describeWeatherCode(code),
    forecast,
  };
}

export function formatWeatherReply(w: WeatherResult): string {
  const days = w.forecast
    .map((d) => `${d.dateLabel}: ${d.minTemp}°/${d.maxTemp}° (${d.label})`)
    .join(' · ');
  return `${w.city}${w.country ? `, ${w.country}` : ''} hava durumu: ${w.temp}°C, ${w.label}. Hissedilen ${w.feelsLike}°C, nem %${w.humidity}, rüzgâr ${w.windKmh} km/s.${
    days ? `\nSonraki günler: ${days}` : ''
  }`;
}

export const SUPPORTED_CURRENCIES: ReadonlyArray<{ code: string; label: string }> = [
  { code: 'TRY', label: 'Türk Lirası (₺)' },
  { code: 'USD', label: 'ABD Doları ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'Sterlin (£)' },
  { code: 'CHF', label: 'İsviçre Frangı' },
  { code: 'JPY', label: 'Japon Yeni (¥)' },
  { code: 'CAD', label: 'Kanada Doları' },
  { code: 'AUD', label: 'Avustralya Doları' },
];

export async function convertCurrency(
  amount: number,
  from: string,
  to: string,
): Promise<CurrencyResult | null> {
  const src = from.toUpperCase();
  const dst = to.toUpperCase();
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (src === dst) {
    return {
      amount,
      from: src,
      to: dst,
      rate: 1,
      converted: amount,
      date: new Date().toISOString().slice(0, 10),
    };
  }
  const url = `https://api.frankfurter.app/latest?amount=${encodeURIComponent(
    String(amount),
  )}&from=${encodeURIComponent(src)}&to=${encodeURIComponent(dst)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { date?: string; rates?: Record<string, number> };
  const converted = data.rates?.[dst];
  if (typeof converted !== 'number') return null;
  return {
    amount,
    from: src,
    to: dst,
    rate: converted / amount,
    converted,
    date: data.date || new Date().toISOString().slice(0, 10),
  };
}

export function formatCurrencyReply(c: CurrencyResult): string {
  const fmt = (n: number) =>
    new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(n);
  return `${fmt(c.amount)} ${c.from} ≈ ${fmt(c.converted)} ${c.to} (1 ${c.from} = ${fmt(c.rate)} ${c.to} · ${c.date}).`;
}

export function detectWeatherQuery(raw: string): string | null {
  const clean = raw.trim().replace(/[?!.]+$/g, '');
  const lower = clean.toLocaleLowerCase('tr-TR');
  if (!/(hava\s*durumu|hava\s*nasıl|yağmur\s*yağ|kaç\s*derece)/.test(lower)) return null;

  const stripped = clean
    .replace(/\b(bugün|yarın|şimdi|acaba|hava|durumu|nasıl|kaç|derece|söyle|göster)\b/gi, ' ')
    .replace(/'(?:da|de|ta|te|nda|nde)$/i, '')
    .replace(/\s+(?:da|de|ta|te)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const cityClean = stripped.replace(/(?:'[a-zçğıöşü]+)$/i, '').trim();
  return cityClean.length >= 2 ? cityClean : 'İstanbul';
}

const CURRENCY_ALIASES: Array<[RegExp, string]> = [
  [/(?:dolar|usd|\$)/i, 'USD'],
  [/(?:euro|avro|eur|€)/i, 'EUR'],
  [/(?:sterlin|pound|gbp|£)/i, 'GBP'],
  [/(?:tl|lira|try|₺)/i, 'TRY'],
  [/(?:frank|chf)/i, 'CHF'],
  [/(?:yen|jpy|¥)/i, 'JPY'],
];

function resolveCurrencyCode(text: string): string | null {
  for (const [rx, code] of CURRENCY_ALIASES) {
    if (rx.test(text)) return code;
  }
  return null;
}

export function detectCurrencyQuery(raw: string): { amount: number; from: string; to: string } | null {
  const lower = raw.toLocaleLowerCase('tr-TR');
  if (!/(dolar|euro|avro|sterlin|pound|frank|yen|usd|eur|gbp|chf|jpy|kuru|döviz)/.test(lower)) {
    return null;
  }
  if (!/(kaç|kuru|çevir|eder|ne\s+kadar|tl|lira|dolar|euro|sterlin)/.test(lower)) {
    return null;
  }

  const amtMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  const amount = amtMatch ? Number(amtMatch[1].replace(',', '.')) : 1;

  const found: Array<{ idx: number; code: string }> = [];
  for (const [rx, code] of CURRENCY_ALIASES) {
    const m = lower.match(rx);
    if (m && typeof m.index === 'number') {
      found.push({ idx: m.index, code });
    }
  }
  found.sort((a, b) => a.idx - b.idx);
  const unique = Array.from(new Set(found.map((f) => f.code)));

  if (unique.length >= 2) {
    return { amount: Number.isFinite(amount) && amount > 0 ? amount : 1, from: unique[0], to: unique[1] };
  }
  if (unique.length === 1 && unique[0] !== 'TRY') {
    return { amount: Number.isFinite(amount) && amount > 0 ? amount : 1, from: unique[0], to: 'TRY' };
  }
  const single = resolveCurrencyCode(lower);
  if (single && single !== 'TRY') {
    return { amount: 1, from: single, to: 'TRY' };
  }
  return null;
}

export function detectTranslateQuery(raw: string): { targetLang: string; text: string } | null {
  const clean = raw.trim();
  const lower = clean.toLocaleLowerCase('tr-TR');
  const m = lower.match(
    /(ingilizce|almanca|fransızca|ispanyolca|arapça|rusça|italyanca|japonca)(?:'?(?:ye|ya|e|a))?\s+çevir[:\s]+(.+)$/,
  );
  if (!m || typeof m.index !== 'number') return null;
  const colonOrSpace = clean.slice(m.index).search(/\s+çevir[:\s]+/i);
  const afterMatch = colonOrSpace >= 0
    ? clean.slice(m.index + colonOrSpace).replace(/^\s+çevir[:\s]+/i, '').trim()
    : m[2].trim();
  if (!afterMatch) return null;
  return {
    targetLang: m[1].trim(),
    text: afterMatch,
  };
}
