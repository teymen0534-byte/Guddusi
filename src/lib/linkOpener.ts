import type { LinkAction } from '../types';

export interface DetectedLinkRequest {
  replyText: string;
  action: LinkAction;
  /** When present, App.tsx also queries Google Search grounding (/api/search-links) for real exact links. */
  liveSearchQuery?: string;
  preferredDomain?: string;
  siteLabel?: string;
}

interface SiteDef {
  aliases: readonly string[];
  label: string;
  url: string;
  domain: string;
  kind?: 'video' | 'link';
  subtitle: string;
  searchUrl?: (query: string) => string;
}

const KNOWN_SITES: ReadonlyArray<SiteDef> = [
  {
    aliases: ['youtube music', 'yt music'],
    label: 'YouTube Music',
    url: 'https://music.youtube.com',
    domain: 'music.youtube.com',
    kind: 'video',
    subtitle: 'Müzik dinle',
    searchUrl: (q) => `https://music.youtube.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['youtube', 'yutup', 'you tube'],
    label: 'YouTube',
    url: 'https://www.youtube.com',
    domain: 'youtube.com',
    kind: 'video',
    subtitle: 'Video izle ve keşfet',
    searchUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['trendyol'],
    label: 'Trendyol',
    url: 'https://www.trendyol.com',
    domain: 'trendyol.com',
    subtitle: 'Alışveriş ve ürünler',
    searchUrl: (q) => `https://www.trendyol.com/sr?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['hepsiburada', 'hepsi burada'],
    label: 'Hepsiburada',
    url: 'https://www.hepsiburada.com',
    domain: 'hepsiburada.com',
    subtitle: 'Alışveriş ve ürünler',
    searchUrl: (q) => `https://www.hepsiburada.com/ara?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['amazon', 'amazon tr'],
    label: 'Amazon Türkiye',
    url: 'https://www.amazon.com.tr',
    domain: 'amazon.com.tr',
    subtitle: 'Alışveriş ve ürünler',
    searchUrl: (q) => `https://www.amazon.com.tr/s?k=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['n11'],
    label: 'n11',
    url: 'https://www.n11.com',
    domain: 'n11.com',
    subtitle: 'Alışveriş',
    searchUrl: (q) => `https://www.n11.com/arama?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['sahibinden'],
    label: 'Sahibinden',
    url: 'https://www.sahibinden.com',
    domain: 'sahibinden.com',
    subtitle: 'İlanlar ve ikinci el',
    searchUrl: (q) =>
      `https://www.sahibinden.com/kelime-ile-arama?query_text=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['çiçeksepeti', 'ciceksepeti', 'çiçek sepeti'],
    label: 'Çiçeksepeti',
    url: 'https://www.ciceksepeti.com',
    domain: 'ciceksepeti.com',
    subtitle: 'Hediye ve çiçek',
    searchUrl: (q) => `https://www.ciceksepeti.com/arama?query=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['akakçe', 'akakce'],
    label: 'Akakçe',
    url: 'https://www.akakce.com',
    domain: 'akakce.com',
    subtitle: 'Fiyat karşılaştırma',
    searchUrl: (q) => `https://www.akakce.com/arama/?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['cimri'],
    label: 'Cimri',
    url: 'https://www.cimri.com',
    domain: 'cimri.com',
    subtitle: 'Fiyat karşılaştırma',
    searchUrl: (q) => `https://www.cimri.com/arama?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['google haritalar', 'google maps', 'haritalar', 'maps'],
    label: 'Google Haritalar',
    url: 'https://maps.google.com',
    domain: 'google.com/maps',
    subtitle: 'Konum ve yol tarifi',
    searchUrl: (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['google çeviri', 'translate'],
    label: 'Google Çeviri',
    url: 'https://translate.google.com',
    domain: 'translate.google.com',
    subtitle: 'Anında çeviri',
  },
  {
    aliases: ['google', 'gugıl'],
    label: 'Google',
    url: 'https://www.google.com',
    domain: 'google.com',
    subtitle: 'Webde arama yap',
    searchUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['wikipedia', 'vikipedi', 'vikipedya'],
    label: 'Wikipedia TR',
    url: 'https://tr.wikipedia.org',
    domain: 'tr.wikipedia.org',
    subtitle: 'Türkçe ansiklopedi',
    searchUrl: (q) =>
      `https://tr.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['spotify'],
    label: 'Spotify',
    url: 'https://open.spotify.com',
    domain: 'open.spotify.com',
    subtitle: 'Müzik ve podcast',
    searchUrl: (q) => `https://open.spotify.com/search/${encodeURIComponent(q)}`,
  },
  {
    aliases: ['github'],
    label: 'GitHub',
    url: 'https://github.com',
    domain: 'github.com',
    subtitle: 'Kod depoları',
    searchUrl: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['reddit'],
    label: 'Reddit',
    url: 'https://www.reddit.com',
    domain: 'reddit.com',
    subtitle: 'Tartışmalar ve topluluklar',
    searchUrl: (q) => `https://www.reddit.com/search/?q=${encodeURIComponent(q)}`,
  },
  {
    aliases: ['instagram', 'insta'],
    label: 'Instagram',
    url: 'https://www.instagram.com',
    domain: 'instagram.com',
    subtitle: 'Fotoğraf ve Reels',
  },
  {
    aliases: ['twitter', 'x.com'],
    label: 'X (Twitter)',
    url: 'https://x.com',
    domain: 'x.com',
    subtitle: 'Gündem ve paylaşımlar',
  },
  {
    aliases: ['netflix'],
    label: 'Netflix',
    url: 'https://www.netflix.com',
    domain: 'netflix.com',
    kind: 'video',
    subtitle: 'Film ve diziler',
  },
  {
    aliases: ['twitch'],
    label: 'Twitch',
    url: 'https://www.twitch.tv',
    domain: 'twitch.tv',
    kind: 'video',
    subtitle: 'Canlı yayınlar',
  },
  {
    aliases: ['kick'],
    label: 'Kick',
    url: 'https://kick.com',
    domain: 'kick.com',
    kind: 'video',
    subtitle: 'Canlı yayınlar',
  },
  {
    aliases: ['e-devlet', 'edevlet', 'turkiye.gov.tr'],
    label: 'e-Devlet Kapısı',
    url: 'https://www.turkiye.gov.tr',
    domain: 'turkiye.gov.tr',
    subtitle: 'Resmi işlemler',
  },
  {
    aliases: ['trt haber', 'haber', 'haberler'],
    label: 'TRT Haber',
    url: 'https://www.trthaber.com',
    domain: 'trthaber.com',
    subtitle: 'Güncel haberler',
  },
  {
    aliases: ['gmail', 'eposta', 'e-posta', 'mail'],
    label: 'Gmail',
    url: 'https://mail.google.com',
    domain: 'mail.google.com',
    subtitle: 'E-posta kutusu',
  },
  {
    aliases: ['whatsapp', 'watsap'],
    label: 'WhatsApp Web',
    url: 'https://web.whatsapp.com',
    domain: 'web.whatsapp.com',
    subtitle: 'Mesajlaşma',
  },
  {
    aliases: ['yemeksepeti', 'yemek sepeti'],
    label: 'Yemeksepeti',
    url: 'https://www.yemeksepeti.com',
    domain: 'yemeksepeti.com',
    subtitle: 'Yemek siparişi',
  },
  {
    aliases: ['getir'],
    label: 'Getir',
    url: 'https://getir.com',
    domain: 'getir.com',
    subtitle: 'Market ve yemek siparişi',
  },
];

export function extractYouTubeId(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeUrl(candidate: string): string | null {
  const cleaned = candidate.trim().replace(/[),.;!?"']+$/g, '');
  if (!cleaned) return null;
  const withProto = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const u = new URL(withProto);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname.includes('.')) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanQueryText(raw: string): string {
  return raw
    .replace(
      /(?:^|\s)(bana|lütfen|bi|bir|abi|kardeşim|acaba|hemen|şu|bu|için|ile|hakkında|sitesinden|sayfasından|üzerinden|linkini|linki|bağlantısını|bağlantısı|adresini|adresi|url(?:'sini|sini)?|videosunu|videosu|videolarını|videoları|klibini|klibi|şarkısını|şarkısı|ürününü|ürünü|fiyatını|fiyatı|sayfasını|sayfası|sitesini|siteyi|at|atsana|ver|versene|gönder|göndersene|yolla|paylaş|getir|bul|ara|arat|aç|ac|izlet|izle|göster|goster|oynat|çal|cal)(?=$|\s|[!?,.;:])/giu,
      ' ',
    )
    .replace(/^['’"“”\s]+|['’"“”\s!?.:,;]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripSiteMentions(text: string, site: SiteDef): string {
  let out = text;
  for (const alias of site.aliases) {
    const re = new RegExp(
      `(?:^|\\s)${escapeRegex(alias)}(?:['’]?(?:dan|den|tan|ten|da|de|ta|te|daki|deki|taki|teki|ı|i|u|ü|yı|yi|yu|yü|nın|nin|nun|nün|ın|in|un|ün|a|e|ya|ye))?(?=$|\\s|[!?,.;:])`,
      'giu',
    );
    out = out.replace(re, ' ');
  }
  return cleanQueryText(out);
}

function findMentionedSite(lower: string): SiteDef | null {
  for (const site of KNOWN_SITES) {
    const matched = site.aliases.some((alias) => {
      const re = new RegExp(
        `(?:^|[^\\p{L}\\p{N}])${escapeRegex(alias)}(?:['’]?(?:dan|den|tan|ten|da|de|ta|te|daki|deki|taki|teki|ı|i|u|ü|yı|yi|yu|yü|nın|nin|nun|nün|ın|in|un|ün|a|e|ya|ye))?(?=$|[^\\p{L}\\p{N}])`,
        'iu',
      );
      return re.test(lower);
    });
    if (matched) return site;
  }
  return null;
}

const LINK_INTENT_RE =
  /(?:link|bağlantı|url|adres|sitesi|sayfası|aç\b|ac\b|at\b|atsana|gönder|yolla|paylaş|izlet|izle\b|oynat|ara\b|arat|bul\b|göster|getir\b)/iu;

export function detectLinkOrVideoRequest(raw: string): DetectedLinkRequest | null {
  const clean = raw.trim();
  if (!clean) return null;
  const lower = clean.toLocaleLowerCase('tr-TR');

  // Skip requests meant to generate media with AI (e.g. "video oluştur", "görsel üret")
  if (/(oluştur|üret|hazırla|yap)\s*$/i.test(lower) && /(video|görsel|resim|müzik|şarkı)/.test(lower)) {
    return null;
  }

  // 1. Explicit URL or domain inside message
  const urlMatch = clean.match(
    /(https?:\/\/[^\s]+|(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.(?:com|net|org|io|tv|tr|edu|gov|ai|app|co|me|de|uk|xyz|gg)(?:\/[^\s]*)?)/i,
  );
  if (urlMatch && urlMatch[1]) {
    const normalized = normalizeUrl(urlMatch[1]);
    if (normalized) {
      const ytId = extractYouTubeId(normalized);
      let hostname = normalized;
      try {
        hostname = new URL(normalized).hostname.replace(/^www\./, '');
      } catch {
        // keep full url
      }
      if (ytId) {
        return {
          replyText: `İstediğin YouTube videosunu açtım abi! Aşağıdan hemen izleyebilir veya yeni sekmede açabilirsin.`,
          action: {
            kind: 'video',
            label: 'YouTube Videosu',
            url: normalized,
            embedUrl: `https://www.youtube.com/embed/${ytId}`,
            subtitle: hostname,
          },
        };
      }
      return {
        replyText: `İstediğin bağlantıyı hazırladım abi! Aşağıdaki butona dokunarak ${hostname} adresini hemen açabilirsin.`,
        action: {
          kind: /youtube|vimeo|dailymotion|tiktok|twitch|kick/.test(hostname) ? 'video' : 'link',
          label: `${hostname} Bağlantısını Aç`,
          url: normalized,
          subtitle: normalized,
        },
      };
    }
  }

  const hasLinkIntent = LINK_INTENT_RE.test(lower);
  const mentionedSite = findMentionedSite(lower);

  // 2. Site-specific search / link request (YouTube, Trendyol, Hepsiburada, Google, Amazon, n11, etc.)
  if (mentionedSite && hasLinkIntent) {
    const query = stripSiteMentions(clean, mentionedSite);
    if (query.length >= 2) {
      const fallbackUrl = mentionedSite.searchUrl
        ? mentionedSite.searchUrl(query)
        : `https://www.google.com/search?q=${encodeURIComponent(`site:${mentionedSite.domain} ${query}`)}`;
      return {
        replyText: `${mentionedSite.label} üzerinde "${query}" bağlantıları aranıyor... Aşağıdaki butondan da hemen açabilirsin.`,
        action: {
          kind: mentionedSite.kind ?? 'link',
          label:
            mentionedSite.kind === 'video'
              ? `${mentionedSite.label}'da İzle: ${query}`
              : `${mentionedSite.label}'da Ara: ${query}`,
          url: fallbackUrl,
          subtitle: `${mentionedSite.label} arama sonuçları`,
        },
        liveSearchQuery: `${query} site:${mentionedSite.domain}`,
        preferredDomain: mentionedSite.domain,
        siteLabel: mentionedSite.label,
      };
    }

    // Just opening the site homepage (e.g. "Trendyol'u aç", "Hepsiburada'yı aç", "YouTube aç")
    return {
      replyText: `${mentionedSite.label} bağlantısını hemen hazırladım abi! Aşağıdaki butona dokunup açabilirsin.`,
      action: {
        kind: mentionedSite.kind ?? 'link',
        label: `${mentionedSite.label} Aç`,
        url: mentionedSite.url,
        subtitle: mentionedSite.subtitle,
      },
    };
  }

  // 3. Generic video / clip request without naming YouTube ("... videosunu at", "... klibini aç")
  const genericVideoMatch = clean.match(
    /^(.+?)\s+(?:videosunu|videosu|videolarını|videoları|klibini|klibi|belgeselini|belgeseli|fragmanını|fragmanı)(?:\s+(?:linkini|linki|bağlantısını))?(?:\s+(?:aç|ac|at|atsana|ver|gönder|izlet|izle|göster|oynat|bul|getir))?[!?.]*$/iu,
  );
  if (genericVideoMatch && genericVideoMatch[1]) {
    const query = cleanQueryText(genericVideoMatch[1]);
    if (query.length >= 2) {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      return {
        replyText: `YouTube'da "${query}" videosu aranıyor... Aşağıdaki bağlantıdan hemen izleyebilirsin.`,
        action: {
          kind: 'video',
          label: `YouTube'da İzle: ${query}`,
          url: searchUrl,
          subtitle: 'YouTube video araması',
        },
        liveSearchQuery: `${query} site:youtube.com`,
        preferredDomain: 'youtube.com',
        siteLabel: 'YouTube',
      };
    }
  }

  // 4. Generic link / site / search request ("bana ... linkini at", "... bağlantısını gönder", "... sitesini aç")
  const genericLinkMatch = clean.match(
    /(?:bana\s+)?(.+?)\s+(?:linkini|linki|bağlantısını|bağlantısı|adresini|sitesini|siteyi|sayfasını)(?:\s+(?:aç|ac|at|atsana|ver|versene|gönder|göndersene|yolla|paylaş|göster|bul|getir))?[!?.]*$/iu,
  );
  if (genericLinkMatch && genericLinkMatch[1]) {
    const q = cleanQueryText(genericLinkMatch[1]);
    if (q.length >= 2) {
      const url = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
      return {
        replyText: `Google'da "${q}" için gerçek bağlantılar aranıyor...`,
        action: {
          kind: 'link',
          label: `${q} — Google'da Ara ve Aç`,
          url,
          subtitle: 'Google Arama',
        },
        liveSearchQuery: q,
        siteLabel: 'Google',
      };
    }
  }

  // 5. Generic "<konu> ara/arat"
  const genericSearchMatch = clean.match(/^(.+?)\s+(?:ara|arat)[!?.]*$/iu);
  if (genericSearchMatch && genericSearchMatch[1]) {
    const q = cleanQueryText(genericSearchMatch[1]);
    if (q.length >= 2) {
      const url = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
      return {
        replyText: `Google'da "${q}" bağlantıları aranıyor...`,
        action: {
          kind: 'link',
          label: `${q} — Google'da Aç`,
          url,
          subtitle: 'Google Arama',
        },
        liveSearchQuery: q,
        siteLabel: 'Google',
      };
    }
  }

  return null;
}
