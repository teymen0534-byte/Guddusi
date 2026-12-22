import type { ReplyResult } from '../types';
import { evaluateTurkishMath } from './mathParser';
import { loadNotes, saveNotes } from './storage';

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export const WORLD_ZONES: Readonly<Record<string, string>> = {
  'türkiye': 'Europe/Istanbul',
  turkiye: 'Europe/Istanbul',
  istanbul: 'Europe/Istanbul',
  ankara: 'Europe/Istanbul',
  konya: 'Europe/Istanbul',
  izmir: 'Europe/Istanbul',
  turkey: 'Europe/Istanbul',
  almanya: 'Europe/Berlin',
  berlin: 'Europe/Berlin',
  germany: 'Europe/Berlin',
  ingiltere: 'Europe/London',
  londra: 'Europe/London',
  uk: 'Europe/London',
  england: 'Europe/London',
  fransa: 'Europe/Paris',
  paris: 'Europe/Paris',
  france: 'Europe/Paris',
  abd: 'America/New_York',
  amerika: 'America/New_York',
  'new york': 'America/New_York',
  usa: 'America/New_York',
  'los angeles': 'America/Los_Angeles',
  kaliforniya: 'America/Los_Angeles',
  japonya: 'Asia/Tokyo',
  tokyo: 'Asia/Tokyo',
  japan: 'Asia/Tokyo',
  'çin': 'Asia/Shanghai',
  cin: 'Asia/Shanghai',
  pekin: 'Asia/Shanghai',
  china: 'Asia/Shanghai',
  rusya: 'Europe/Moscow',
  moskova: 'Europe/Moscow',
  russia: 'Europe/Moscow',
  'suudi arabistan': 'Asia/Riyadh',
  mekke: 'Asia/Riyadh',
  medine: 'Asia/Riyadh',
  riyad: 'Asia/Riyadh',
  azerbaycan: 'Asia/Baku',
  'bakü': 'Asia/Baku',
  baku: 'Asia/Baku',
  brezilya: 'America/Sao_Paulo',
  brazil: 'America/Sao_Paulo',
  avustralya: 'Australia/Sydney',
  sidney: 'Australia/Sydney',
  australia: 'Australia/Sydney',
  hindistan: 'Asia/Kolkata',
  india: 'Asia/Kolkata',
  kanada: 'America/Toronto',
  toronto: 'America/Toronto',
  canada: 'America/Toronto',
  italya: 'Europe/Rome',
  roma: 'Europe/Rome',
  italy: 'Europe/Rome',
  ispanya: 'Europe/Madrid',
  madrid: 'Europe/Madrid',
  spain: 'Europe/Madrid',
  'güney kore': 'Asia/Seoul',
  kore: 'Asia/Seoul',
  seul: 'Asia/Seoul',
  'mısır': 'Africa/Cairo',
  misir: 'Africa/Cairo',
  kahire: 'Africa/Cairo',
  dubai: 'Asia/Dubai',
  bae: 'Asia/Dubai',
  hollanda: 'Europe/Amsterdam',
  amsterdam: 'Europe/Amsterdam',
  'isviçre': 'Europe/Zurich',
  'zürih': 'Europe/Zurich',
  arjantin: 'America/Argentina/Buenos_Aires',
  endonezya: 'Asia/Jakarta',
  meksika: 'America/Mexico_City',
};

const KNOWLEDGE: ReadonlyArray<{ keys: readonly string[]; answer: string }> = [
  {
    keys: ['yer çekimi', 'yercekimi', 'yerçekimi', 'newton'],
    answer:
      'Yerçekimini Isaac Newton buldu abi; kütle çekim yasasıyla gezegenlerin ve düşen cisimlerin hesabını bağladı.',
  },
  {
    keys: ['fatih sultan mehmet', '1453', "istanbul'un fethi", 'istanbulun fethi'],
    answer: "Fatih Sultan Mehmet 1453'te İstanbul'u fethedip çağ kapayıp açan padişah kardeşim.",
  },
  {
    keys: ['atatürk', 'mustafa kemal'],
    answer: 'Mustafa Kemal Atatürk Cumhuriyetimizin kurucusu abi, yeri ayrı.',
  },
  {
    keys: ['mimar sinan'],
    answer: "Mimar Sinan Osmanlı'nın başmimarı; Süleymaniye ve Selimiye efsanedir.",
  },
];

const FEATURED_CLOCKS: ReadonlyArray<{ label: string; timeZone: string }> = [
  { label: 'İstanbul', timeZone: 'Europe/Istanbul' },
  { label: 'Berlin', timeZone: 'Europe/Berlin' },
  { label: 'Londra', timeZone: 'Europe/London' },
  { label: 'New York', timeZone: 'America/New_York' },
  { label: 'Tokyo', timeZone: 'Asia/Tokyo' },
];

export function getFeaturedClocks(): Array<{ label: string; time: string }> {
  const now = new Date();
  return FEATURED_CLOCKS.map((city) => ({
    label: city.label,
    time: new Intl.DateTimeFormat('tr-TR', {
      timeZone: city.timeZone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(now),
  }));
}

const INSULT_QUESTION_SUFFIX =
  '(?:\\s*m[ıiuü](?:s[ıiuü]n(?:[ıiuü]z)?|y[ıiuü]m|y[ıiuü]z|d[ıiuü]r|ym[ıiuü][şs](?:s[ıiuü]n(?:[ıiuü]z)?)?|yd[ıiuü](?:n(?:[ıiuü]z)?|m|k)?)?)?';

const TR_LETTERS = '[a-zçğıöşü]*';

const INSULT_RE = new RegExp(
  `(?:^|\\s)(?:` +
    `a\\s+q${TR_LETTERS}|a\\s+m\\s+k${TR_LETTERS}|o\\s+ç${TR_LETTERS}|s\\s+g|` +
    `orospu\\s*[çc]ocu[ğg]u${TR_LETTERS}|am[ıi]na\\s*koy${TR_LETTERS}|anan[ıi]\\s*sik${TR_LETTERS}|` +
    `kafan[ıi]\\s*sik${TR_LETTERS}|a[ğg]z[ıi]na\\s*s[ıi][çc]${TR_LETTERS}|` +
    `(?:aq|amk|oç)${TR_LETTERS}|` +
    `(?:mk|sg)(?:l[ae]r|s[ıiuü]n)?|` +
    `oc(?:s[ıiuü]n(?:[ıiuü]z)?|l[ae]r|un|tur|ym[ıiuü][şs])?|` +
    `(?:geri\\s*zekal[ıi]|gerzek|embesil|ahmak|angut|beyinsiz|aptal|salak|dangalak|h[ıi]yar|[şs]erefsiz|karaktersiz|haysiyetsiz|dalyarak|dall?ama|lavuk|yav[şs]ak|gavat|kaltak|s[üu]rt[üu]k|amc[ıi]k|piç|pezevenk|ibne|pu[şs]t|kahpe|orospu|enayi)${TR_LETTERS}` +
    `${INSULT_QUESTION_SUFFIX}|` +
    `pic(?:s[ıi]n(?:[ıi]z)?|l[ıi][kğg]${TR_LETTERS}|l[ae]r${TR_LETTERS}|[çc]e|i|in|e|a)?${INSULT_QUESTION_SUFFIX}|` +
    `mal(?:s[ıi]n(?:[ıi]z)?|m[ıi][şs](?:s[ıi]n(?:[ıi]z)?)?|d[ıi](?:n(?:[ıi]z)?|m|k)?|l[ıi][kğg]${TR_LETTERS}|ca${TR_LETTERS}|c[ıi]k${TR_LETTERS}|la[şs]${TR_LETTERS}|l[ae]r${TR_LETTERS}|d[ıi]r|kafa${TR_LETTERS}|o[ğg]lu${TR_LETTERS}|[ıi]n(?=\\s+(?:teki|biri|önde|dibi|kendisi)\\b))?${INSULT_QUESTION_SUFFIX}|` +
    `siktir${TR_LETTERS}|sik(?:im|in|er|ti|eyim|em|e[a-zçğıöşü]+|i[şs]|ic|iy|i[ğg]|il|ik|me|mi[şs]|sin|ey)${TR_LETTERS}|` +
    `yarr?ak${TR_LETTERS}|` +
    `g[öo]t(?:[üu]n(?:[üu]|e|den|de)?|ler${TR_LETTERS}|s[üu]n(?:[üu]z)?|[üu]m|[üu]|e|a|ver${TR_LETTERS}|l[üu][kğg]${TR_LETTERS})?${INSULT_QUESTION_SUFFIX}` +
    `)(?=\\s|$)`,
  'i',
);

export function detectInsult(raw: string): boolean {
  const norm = raw
    .toLocaleLowerCase('tr-TR')
    .replace(/['’`]+/g, '')
    .replace(/[!?.·,_\-"]+/g, ' ')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/@/g, 'a')
    .replace(/\s+/g, ' ')
    .trim();

  if (!norm) return false;
  if (INSULT_RE.test(norm)) return true;

  const collapsed = norm.replace(/(.)\1+/g, '$1');
  if (collapsed !== norm && INSULT_RE.test(collapsed)) return true;

  return false;
}

export function getInsultReply(raw: string): ReplyResult | null {
  if (!detectInsult(raw)) return null;
  return {
    kind: 'boundary',
    text: pick([
      'Sus lan.',
      'Sensin o.',
      'Konuşma lan.',
      'Kes sesini.',
      'Haddini bil abi, bana sökmez öyle laflar.',
      'Sert yapma kardeşim, o üslubu kendine sakla.',
      'Ağzını topla, öyle sor ne soracaksan.',
    ]),
  };
}

function handleFarewell(raw: string): ReplyResult | null {
  const q = raw.toLocaleLowerCase('tr-TR').trim();
  if (
    /görüşürüz|hoşça kal|hoscakal|baybay|bay bay|bye|allaha ısmarladık|kendine iyi bak|çıkıyorum|gidiyorum|selametle/.test(
      q,
    )
  ) {
    return {
      kind: 'chat',
      text: pick([
        "Görüşürüz abi, kendine iyi bak. Allah'a emanet.",
        'Hoşça kal kardeşim, ne zaman istersen buradayım.',
        'Eyvallah abi, hayırlı akşamlar. Yine beklerim.',
      ]),
    };
  }
  return null;
}

function handleMemory(raw: string): ReplyResult | null {
  const q = raw.trim();
  const lower = q.toLocaleLowerCase('tr-TR');

  if (/kayıtları sil|notları sil|hepsini sil|hafızayı sil|unut/.test(lower)) {
    saveNotes([]);
    return {
      kind: 'memory',
      text: 'Tamam abi, bütün notları sildim.',
      notesChanged: true,
    };
  }

  if (
    /kaydettiklerim|notlarım|ne kaydettim|neler kaydettim|dediklerimi söyle|dediklerimi say|hatırlat|ne demiştin/.test(
      lower,
    )
  ) {
    const notes = loadNotes();
    if (!notes.length) {
      return { kind: 'memory', text: "Henüz kayıtlı bi' şey yok abi." };
    }
    return {
      kind: 'memory',
      text: `Aklımda şunlar var:\n${notes.map((n, i) => `${i + 1}. ${n}`).join('\n')}`,
    };
  }

  const saveMatch = q.match(
    /(?:^|\s)(?:şunu\s+)?(?:kaydet|yaz|aklımda tut|not al)(?:\s*[:\-]\s*|\s+)(.+)$/i,
  );
  if (saveMatch && saveMatch[1]) {
    const item = saveMatch[1].trim();
    if (item.length > 0) {
      const notes = loadNotes();
      notes.push(item);
      saveNotes(notes);
      return {
        kind: 'memory',
        notesChanged: true,
        text: pick([
          `Tamamdır abi, "${item}" diye kaydettim.`,
          `Yazdım kardeşim aklıma: "${item}".`,
          `Eyvallah, "${item}" kayıtta.`,
        ]),
      };
    }
  }

  const notes = loadNotes();
  if (notes.length) {
    const found = notes.filter((note) => {
      const nLower = note.toLocaleLowerCase('tr-TR');
      return nLower.length >= 2 && lower.includes(nLower);
    });
    if (found.length) {
      return {
        kind: 'memory',
        text: `Evet abi, onu kaydetmişim: ${found.join(' | ')}`,
      };
    }
  }

  return null;
}

function handleChat(raw: string): ReplyResult | null {
  const q = raw.toLocaleLowerCase('tr-TR').trim();

  if (/seni ben yaptım|seni ben yapdim|ellerine sağlık|eline sağlık|sen yaptın/.test(q)) {
    return {
      kind: 'chat',
      text: pick([
        'Eline koluna sağlık abi, ustam sensin.',
        'Valla kral adamsın kardeşim, gururla söylüyorum beni sen kurdun.',
      ]),
    };
  }

  if (/çok iyisin|harikasın|süpersin|kralsın|adamsın|cansın|severim seni|iyisin/.test(q)) {
    return {
      kind: 'chat',
      text: pick(['Sağ olasın abi, sen de öyle.', 'Eyvallah kardeşim, eksik olma.']),
    };
  }

  if (/nasılsın|napıyorsun|ne haber|nbr|naber|nasıl gidiyor/.test(q)) {
    return {
      kind: 'chat',
      text: pick([
        'İyidir şükür abi, sen nasılsın?',
        'Eyvallah kardeşim, yerimdeyim. Sende ne var ne yok?',
      ]),
    };
  }

  if (/selam|merhaba|selamün|aleyküm/.test(q)) {
    return {
      kind: 'chat',
      text: pick(['Aleyküm selam abi, hoş geldin.', 'Selam kardeşim, nasılsın?']),
    };
  }

  if (/sağ ol|eyvallah|teşekkür|tşk/.test(q)) {
    return {
      kind: 'chat',
      text: pick(['Ne demek abi, her zaman.', 'Eyvallah kardeşim, başım üstüne.']),
    };
  }

  return null;
}

function solveMath(raw: string): ReplyResult | null {
  const result = evaluateTurkishMath(raw);
  if (result === null) return null;
  return {
    kind: 'math',
    text: `Sonuç ${result} abi.`,
  };
}

function getWorldTime(raw: string): ReplyResult | null {
  const q = raw.toLocaleLowerCase('tr-TR');
  const sortedEntries = Object.entries(WORLD_ZONES).sort((a, b) => b[0].length - a[0].length);
  for (const [place, tz] of sortedEntries) {
    if (q.includes(place)) {
      const time = new Intl.DateTimeFormat('tr-TR', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date());
      const name = place.charAt(0).toLocaleUpperCase('tr-TR') + place.slice(1);
      return {
        kind: 'time',
        text: `${name} tarafında saat ${time} kardeşim.`,
      };
    }
  }

  // Generic "saat kaç" fallback defaults to Istanbul
  if (/\bsaat kaç\b/.test(q)) {
    const time = new Intl.DateTimeFormat('tr-TR', {
      timeZone: 'Europe/Istanbul',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date());
    return {
      kind: 'time',
      text: `Türkiye tarafında saat ${time} kardeşim.`,
    };
  }

  return null;
}

function getKnowledgeReply(raw: string): ReplyResult | null {
  const q = raw.toLocaleLowerCase('tr-TR');
  for (const item of KNOWLEDGE) {
    if (item.keys.some((key) => q.includes(key))) {
      return {
        kind: 'knowledge',
        text: item.answer,
      };
    }
  }
  return null;
}

function cleanWikiQuery(raw: string): string {
  return raw
    .trim()
    .replace(/[?!.]+$/g, '')
    .replace(/\b(kimdir|nedir|nerededir|ne\s+demek|hakkında\s+bilgi|anlat|bana)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWikiSummaryByTitle(title: string): Promise<ReplyResult | null> {
  const encoded = encodeURIComponent(title.trim());
  const res = await fetch(`https://tr.wikipedia.org/api/rest_v1/page/summary/${encoded}`);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    title?: string;
    extract?: string;
    type?: string;
    content_urls?: { desktop?: { page?: string } };
  };
  if (!data.extract || data.type === 'disambiguation') return null;

  const snippet =
    data.extract.length > 400 ? `${data.extract.slice(0, 400).trimEnd()}…` : data.extract;
  const pageUrl =
    data.content_urls?.desktop?.page ||
    `https://tr.wikipedia.org/wiki/${encodeURIComponent(data.title || title)}`;

  return {
    kind: 'wiki',
    text: snippet,
    source: {
      label: `Wikipedia TR · ${data.title || title}`,
      url: pageUrl,
    },
  };
}

async function fetchWikipediaTR(raw: string): Promise<ReplyResult | null> {
  const candidate = cleanWikiQuery(raw) || raw.trim();
  if (candidate.length < 2) return null;

  try {
    const direct = await fetchWikiSummaryByTitle(candidate);
    if (direct) return direct;

    // Resolve natural Turkish search phrases via Wikipedia TR search API
    const searchUrl = `https://tr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      candidate,
    )}&srlimit=1&format=json&origin=*`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) return null;
    const searchData = (await searchRes.json()) as {
      query?: { search?: Array<{ title?: string }> };
    };
    const firstTitle = searchData.query?.search?.[0]?.title;
    if (!firstTitle) return null;
    return await fetchWikiSummaryByTitle(firstTitle);
  } catch {
    return null;
  }
}

export function tryLocalUtilityReply(raw: string): ReplyResult | null {
  const clean = raw.trim();

  const memory = handleMemory(clean);
  if (memory) return memory;

  const math = solveMath(clean);
  if (math) return math;

  const time = getWorldTime(clean);
  if (time) return time;

  // Instant 0ms reply for short greetings, farewells, thanks, and simple compliments
  if (clean.length <= 36) {
    const farewell = handleFarewell(clean);
    if (farewell) return farewell;
    const chat = handleChat(clean);
    if (chat) return chat;
  }

  return null;
}

export async function generateGuddusiReply(raw: string): Promise<ReplyResult> {
  const clean = raw.trim();

  const boundary = getInsultReply(clean);
  if (boundary) return boundary;

  const farewell = handleFarewell(clean);
  if (farewell) return farewell;

  const memory = handleMemory(clean);
  if (memory) return memory;

  const chat = handleChat(clean);
  if (chat) return chat;

  const math = solveMath(clean);
  if (math) return math;

  const time = getWorldTime(clean);
  if (time) return time;

  const knowledge = getKnowledgeReply(clean);
  if (knowledge) return knowledge;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      kind: 'fallback',
      text: 'Çevrimdışıyım abi; not, hesap, saat ve sohbet konularında buradayım.',
    };
  }

  const wiki = await fetchWikipediaTR(clean);
  if (wiki) return wiki;

  return {
    kind: 'fallback',
    text: pick(['Valla tam yakalayamadım abi.', "Kafam bi' an karıştı kardeşim."]),
  };
}
