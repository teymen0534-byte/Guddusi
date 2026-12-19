import type { MediaKind } from '../types';

export interface DetectedMediaIntent {
  kind: MediaKind;
  prompt: string;
}

const WB_START = '(?:^|[\\s,.!?:;\'"’`-])';
const WB_END = '(?=$|[\\s,.!?:;\'"’`-])';

const ACTION_VERB =
  '(?:oluştur[a-zçğıöşü]*|olustur[a-zçğıöşü]*|yap[a-zçğıöşü]*|üret[a-zçğıöşü]*|uret[a-zçğıöşü]*|hazırla[a-zçğıöşü]*|hazirla[a-zçğıöşü]*|tasarla[a-zçğıöşü]*|çiz[a-zçğıöşü]*|ciz[a-zçğıöşü]*|bestele[a-zçğıöşü]*|yarat[a-zçğıöşü]*|ver[a-zçğıöşü]*)';

const VIDEO_NOUN = '(?:video(?:su|yu|lar)?|klip|klibi|animasyon(?:u)?)';
const MUSIC_NOUN =
  '(?:müzik|muzik|müziği|muzigi|şarkı|sarki|şarkısı|sarkisi|melodi(?:si)?|beste(?:si)?|beat|fon\\s+müziği|fon\\s+muzigi|enstrümantal)';
const IMAGE_NOUN =
  '(?:görsel(?:i|ler)?|gorsel(?:i|ler)?|resim|resmi|fotoğraf(?:ı|i)?|fotograf(?:ı|i)?|illüstrasyon(?:u)?|illustrasyon(?:u)?|çizim(?:i)?|cizim(?:i)?|logo(?:su)?|poster(?:i)?|afiş(?:i)?|afis(?:i)?|duvar\\s+kağıdı|duvar\\s+kagidi|wallpaper|kapak\\s+görseli)';

const VIDEO_RE = new RegExp(
  `${WB_START}${VIDEO_NOUN}${WB_END}[\\s\\S]*${WB_START}${ACTION_VERB}${WB_END}|${WB_START}${ACTION_VERB}${WB_END}[\\s\\S]*${WB_START}${VIDEO_NOUN}${WB_END}`,
  'i',
);
const MUSIC_RE = new RegExp(
  `${WB_START}${MUSIC_NOUN}${WB_END}[\\s\\S]*${WB_START}${ACTION_VERB}${WB_END}|${WB_START}${ACTION_VERB}${WB_END}[\\s\\S]*${WB_START}${MUSIC_NOUN}${WB_END}`,
  'i',
);
const IMAGE_RE = new RegExp(
  `${WB_START}${IMAGE_NOUN}${WB_END}[\\s\\S]*${WB_START}${ACTION_VERB}${WB_END}|${WB_START}${ACTION_VERB}${WB_END}[\\s\\S]*${WB_START}${IMAGE_NOUN}${WB_END}`,
  'i',
);
const DIRECT_DRAW_RE = /^(?:bana\s+)?(?:bir\s+)?(.{3,}?)\s+(?:çiz|ciz)(?:\s+lütfen|\s+abi)?[.!]*$/i;

function isQuestionAboutConcept(norm: string): boolean {
  return new RegExp(
    `${WB_START}(?:nedir|ne\\s+demek|kimdir|nasıl\\s+yapılır|nasil\\s+yapilir|tarihi|hakkında)${WB_END}`,
    'i',
  ).test(norm);
}

function cleanMediaPrompt(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:bana|lütfen|abi|kardeşim|hey|guddusi)[,\s]+/gi, '')
    .replace(/^(?:şunu|bunu)[:\s]+/gi, '')
    .replace(
      /\s+(?:oluştur(?:ur\s*musun)?|olustur(?:ur\s*musun)?|yap(?:ar\s*mısın|ar\s*misin)?|üret(?:ir\s*misin)?|uret(?:ir\s*misin)?|hazırla(?:r\s*mısın)?|hazirla|tasarla(?:r\s*mısın)?|çiz(?:er\s*misin)?|ciz(?:er\s*misin)?|bestele(?:r\s*misin)?|lütfen|lutfen|abi|kardeşim)[.!?]*$/gi,
      '',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectMediaIntent(raw: string): DetectedMediaIntent | null {
  const trimmed = raw.trim();
  if (trimmed.length < 4) return null;

  const lower = trimmed.toLocaleLowerCase('tr-TR');
  if (isQuestionAboutConcept(lower)) return null;

  // Exclude short non-media notes like "müzik dinle not al"
  if (/\b(?:not al|kaydet|aklımda tut|hatırlat)\b/i.test(lower)) return null;

  if (VIDEO_RE.test(lower)) {
    return {
      kind: 'video',
      prompt: cleanMediaPrompt(trimmed) || trimmed,
    };
  }

  if (MUSIC_RE.test(lower)) {
    return {
      kind: 'music',
      prompt: cleanMediaPrompt(trimmed) || trimmed,
    };
  }

  if (IMAGE_RE.test(lower)) {
    return {
      kind: 'image',
      prompt: cleanMediaPrompt(trimmed) || trimmed,
    };
  }

  const directDraw = trimmed.match(DIRECT_DRAW_RE);
  if (directDraw && directDraw[1]) {
    return {
      kind: 'image',
      prompt: directDraw[1].trim(),
    };
  }

  return null;
}
