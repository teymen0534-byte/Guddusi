import type { LinkAction } from '../types';

export interface DetectedLinkRequest {
  replyText: string;
  action: LinkAction;
}

const KNOWN_SITES: ReadonlyArray<{
  aliases: readonly string[];
  label: string;
  url: string;
  kind?: 'video' | 'link';
  subtitle: string;
}> = [
  {
    aliases: ['youtube', 'yutup', 'you tube'],
    label: 'YouTube',
    url: 'https://www.youtube.com',
    kind: 'video',
    subtitle: 'Video izle ve keşfet',
  },
  {
    aliases: ['youtube music', 'yt music'],
    label: 'YouTube Music',
    url: 'https://music.youtube.com',
    kind: 'video',
    subtitle: 'Müzik dinle',
  },
  {
    aliases: ['google', 'gugıl'],
    label: 'Google',
    url: 'https://www.google.com',
    subtitle: 'Webde arama yap',
  },
  {
    aliases: ['wikipedia', 'vikipedi', 'vikipedya'],
    label: 'Wikipedia TR',
    url: 'https://tr.wikipedia.org',
    subtitle: 'Türkçe ansiklopedi',
  },
  {
    aliases: ['instagram', 'insta'],
    label: 'Instagram',
    url: 'https://www.instagram.com',
    subtitle: 'Fotoğraf ve Reels',
  },
  {
    aliases: ['twitter', 'x.com'],
    label: 'X (Twitter)',
    url: 'https://x.com',
    subtitle: 'Gündem ve paylaşımlar',
  },
  {
    aliases: ['spotify'],
    label: 'Spotify',
    url: 'https://open.spotify.com',
    subtitle: 'Müzik ve podcast',
  },
  {
    aliases: ['netflix'],
    label: 'Netflix',
    url: 'https://www.netflix.com',
    kind: 'video',
    subtitle: 'Film ve diziler',
  },
  {
    aliases: ['twitch'],
    label: 'Twitch',
    url: 'https://www.twitch.tv',
    kind: 'video',
    subtitle: 'Canlı yayınlar',
  },
  {
    aliases: ['kick'],
    label: 'Kick',
    url: 'https://kick.com',
    kind: 'video',
    subtitle: 'Canlı yayınlar',
  },
  {
    aliases: ['haritalar', 'harita', 'google maps', 'maps'],
    label: 'Google Haritalar',
    url: 'https://maps.google.com',
    subtitle: 'Konum ve yol tarifi',
  },
  {
    aliases: ['çeviri', 'google çeviri', 'translate'],
    label: 'Google Çeviri',
    url: 'https://translate.google.com',
    subtitle: 'Anında çeviri',
  },
  {
    aliases: ['e-devlet', 'edevlet', 'turkiye.gov.tr'],
    label: 'e-Devlet Kapısı',
    url: 'https://www.turkiye.gov.tr',
    subtitle: 'Resmi işlemler',
  },
  {
    aliases: ['trt haber', 'haber', 'haberler'],
    label: 'TRT Haber',
    url: 'https://www.trthaber.com',
    subtitle: 'Güncel haberler',
  },
  {
    aliases: ['github'],
    label: 'GitHub',
    url: 'https://github.com',
    subtitle: 'Kod depoları',
  },
  {
    aliases: ['gmail', 'eposta', 'e-posta', 'mail'],
    label: 'Gmail',
    url: 'https://mail.google.com',
    subtitle: 'E-posta kutusu',
  },
  {
    aliases: ['whatsapp', 'watsap'],
    label: 'WhatsApp Web',
    url: 'https://web.whatsapp.com',
    subtitle: 'Mesajlaşma',
  },
  {
    aliases: ['trendyol'],
    label: 'Trendyol',
    url: 'https://www.trendyol.com',
    subtitle: 'Alışveriş',
  },
  {
    aliases: ['hepsiburada'],
    label: 'Hepsiburada',
    url: 'https://www.hepsiburada.com',
    subtitle: 'Alışveriş',
  },
  {
    aliases: ['yemeksepeti', 'yemek sepeti'],
    label: 'Yemeksepeti',
    url: 'https://www.yemeksepeti.com',
    subtitle: 'Yemek siparişi',
  },
];

function extractYouTubeId(urlStr: string): string | null {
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

  // 2. Explicit video / clip / YouTube search request
  const isVideoVerb =
    /\b(aç|ac|izlet|izle|göster|goster|bul|oynat|çal|cal|getir|ara)\b/.test(lower);
  const videoQueryMatch = clean.match(
    /(?:youtube(?:'da|da|dan|'dan|'ta|ta)?\s+)(.+?)(?:\s+(?:videosunu|videosu|videolarını|videoları|klibini|klibi|şarkısını|şarkısı|aç|ac|ara|izlet|izle|göster|oynat|çal|bul))?$/i,
  );
  if (videoQueryMatch && videoQueryMatch[1]) {
    const query = videoQueryMatch[1]
      .replace(/\b(aç|ac|ara|izlet|izle|göster|oynat|çal|bul|bana|lütfen|abi)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (query.length >= 2) {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      return {
        replyText: `YouTube'da "${query}" videolarını hazırladım abi! Aşağıdaki butondan hemen açıp izleyebilirsin.`,
        action: {
          kind: 'video',
          label: `YouTube'da İzle: ${query}`,
          url: searchUrl,
          subtitle: 'YouTube video araması',
        },
      };
    }
  }

  const genericVideoMatch = clean.match(
    /^(.+?)\s+(?:videosunu|videosu|videolarını|videoları|klibini|klibi|belgeselini|belgeseli|fragmanını|fragmanı)\s*(?:aç|ac|izlet|izle|göster|oynat|bul|getir)?[!?.]*$/i,
  );
  if (genericVideoMatch && genericVideoMatch[1]) {
    const query = genericVideoMatch[1]
      .replace(/\b(bana|lütfen|bir|bi|abi|kardeşim)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (query.length >= 2) {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      return {
        replyText: `"${query}" videosu için YouTube bağlantısını açtım abi! Tek tıkla izleyebilirsin.`,
        action: {
          kind: 'video',
          label: `Video Aç: ${query}`,
          url: searchUrl,
          subtitle: 'YouTube',
        },
      };
    }
  }

  // 3. Explicit known site open command ("youtube aç", "google'ı aç", "instagramı aç", etc.)
  if (isVideoVerb || /\b(sitesi|site|sayfası|link|bağlantı|uygulama)\b/.test(lower)) {
    for (const site of KNOWN_SITES) {
      const matched = site.aliases.some((alias) => lower.includes(alias));
      if (matched) {
        return {
          replyText: `${site.label} bağlantısını hemen hazırladım abi! Aşağıdaki butona dokunup açabilirsin.`,
          action: {
            kind: site.kind ?? 'link',
            label: `${site.label} Aç`,
            url: site.url,
            subtitle: site.subtitle,
          },
        };
      }
    }
  }

  // 4. Generic "<konu> sitesini aç" / "<konu> bağlantısını aç" -> safe Google search link
  const siteSearchMatch = clean.match(
    /^(.+?)\s+(?:sitesini|siteyi|sayfasını|bağlantısını|linkini)\s*(?:aç|ac|göster|bul|getir)[!?.]*$/i,
  );
  if (siteSearchMatch && siteSearchMatch[1]) {
    const q = siteSearchMatch[1].trim();
    if (q.length >= 2) {
      const url = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
      return {
        replyText: `"${q}" için bağlantıyı hazırladım abi! Aşağıdan hemen açabilirsin.`,
        action: {
          kind: 'link',
          label: `${q} — Ara ve Aç`,
          url,
          subtitle: 'Google Arama',
        },
      };
    }
  }

  return null;
}
