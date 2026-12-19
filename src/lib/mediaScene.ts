import type { ImageAspectRatio } from '../types';

export type SceneMood =
  | 'sunset'
  | 'night'
  | 'dawn'
  | 'day'
  | 'neon'
  | 'pastel'
  | 'ember'
  | 'mono';

export type SceneSubject =
  | 'cat'
  | 'boat'
  | 'car'
  | 'space'
  | 'coffee'
  | 'heart'
  | 'camp'
  | 'flower'
  | 'city'
  | 'logo'
  | 'landscape';

export interface SceneSpec {
  prompt: string;
  seed: number;
  mood: SceneMood;
  subject: SceneSubject;
  hasWater: boolean;
  hasMountains: boolean;
  hasForest: boolean;
  hasRain: boolean;
  hasSnow: boolean;
  hasRainbow: boolean;
  hasMeteors: boolean;
  hasBirds: boolean;
  hasStars: boolean;
  isIstanbul: boolean;
  titleText: string;
}

interface Palette {
  sky: [string, string, string];
  orb: string;
  orbGlow: string;
  cloud: string;
  farHill: string;
  midHill: string;
  nearSil: string;
  waterTop: string;
  waterBot: string;
  reflection: string;
  accent: string;
  particle: string;
}

const PALETTES: Record<SceneMood, Palette> = {
  sunset: {
    sky: ['#1B1438', '#9D3B62', '#F7A459'],
    orb: '#FFF2C6',
    orbGlow: 'rgba(255, 194, 102, 0.52)',
    cloud: 'rgba(255, 188, 148, 0.22)',
    farHill: '#3B234A',
    midHill: '#251738',
    nearSil: '#100B1C',
    waterTop: '#3E2347',
    waterBot: '#0F0D20',
    reflection: 'rgba(255, 204, 128, 0.65)',
    accent: '#FF9E64',
    particle: '#FFE3B0',
  },
  night: {
    sky: ['#050814', '#0F1B3D', '#1F305E'],
    orb: '#F4F6FF',
    orbGlow: 'rgba(186, 210, 255, 0.36)',
    cloud: 'rgba(138, 165, 224, 0.12)',
    farHill: '#0D1730',
    midHill: '#080E20',
    nearSil: '#03050C',
    waterTop: '#0B1633',
    waterBot: '#030611',
    reflection: 'rgba(216, 232, 255, 0.55)',
    accent: '#9CC2FF',
    particle: '#FFFFFF',
  },
  dawn: {
    sky: ['#2D2E5E', '#A87899', '#FCD9B8'],
    orb: '#FFF7E8',
    orbGlow: 'rgba(255, 228, 196, 0.5)',
    cloud: 'rgba(255, 228, 218, 0.32)',
    farHill: '#5C547A',
    midHill: '#393357',
    nearSil: '#1B1830',
    waterTop: '#6A5B82',
    waterBot: '#1F1B38',
    reflection: 'rgba(255, 232, 200, 0.55)',
    accent: '#FFD1B0',
    particle: '#FFF5E1',
  },
  day: {
    sky: ['#1F6AA5', '#52A7E0', '#CBEAF8'],
    orb: '#FFF9D6',
    orbGlow: 'rgba(255, 245, 190, 0.52)',
    cloud: 'rgba(255, 255, 255, 0.45)',
    farHill: '#4A7C9B',
    midHill: '#2C5C78',
    nearSil: '#173647',
    waterTop: '#1E6B94',
    waterBot: '#0B2F4A',
    reflection: 'rgba(255, 252, 224, 0.5)',
    accent: '#7DD3FC',
    particle: '#FFFFFF',
  },
  neon: {
    sky: ['#090418', '#1E0A3C', '#5C1366'],
    orb: '#FF4FD8',
    orbGlow: 'rgba(255, 79, 216, 0.48)',
    cloud: 'rgba(64, 245, 255, 0.14)',
    farHill: '#1B0D3B',
    midHill: '#100726',
    nearSil: '#060312',
    waterTop: '#240E4D',
    waterBot: '#070316',
    reflection: 'rgba(56, 242, 255, 0.58)',
    accent: '#38F2FF',
    particle: '#79F8FF',
  },
  pastel: {
    sky: ['#B5B8F0', '#E8B8D8', '#FCE4C8'],
    orb: '#FFFDF5',
    orbGlow: 'rgba(255, 245, 232, 0.58)',
    cloud: 'rgba(255, 255, 255, 0.42)',
    farHill: '#8D8AB8',
    midHill: '#6A6394',
    nearSil: '#3D375E',
    waterTop: '#9A8CC0',
    waterBot: '#463D69',
    reflection: 'rgba(255, 248, 235, 0.52)',
    accent: '#F9A8D4',
    particle: '#FFFDF7',
  },
  ember: {
    sky: ['#160608', '#4F1214', '#C44522'],
    orb: '#FFD27D',
    orbGlow: 'rgba(255, 138, 61, 0.5)',
    cloud: 'rgba(255, 120, 64, 0.18)',
    farHill: '#360F12',
    midHill: '#21090C',
    nearSil: '#0C0305',
    waterTop: '#451212',
    waterBot: '#0E0405',
    reflection: 'rgba(255, 178, 92, 0.62)',
    accent: '#FF9B42',
    particle: '#FFCC70',
  },
  mono: {
    sky: ['#0A0A0C', '#242429', '#5E5E68'],
    orb: '#F4F4F5',
    orbGlow: 'rgba(255, 255, 255, 0.28)',
    cloud: 'rgba(255, 255, 255, 0.12)',
    farHill: '#28282E',
    midHill: '#17171B',
    nearSil: '#070709',
    waterTop: '#24242A',
    waterBot: '#060608',
    reflection: 'rgba(244, 244, 245, 0.46)',
    accent: '#E4E4E7',
    particle: '#F4F4F5',
  },
};

function hashPrompt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parseScenePrompt(prompt: string, nonce = Date.now()): SceneSpec {
  const lower = prompt.toLocaleLowerCase('tr-TR');
  const seed = hashPrompt(`${lower}:${nonce}`);

  let mood: SceneMood = 'sunset';
  if (/neon|siber|cyber|fütüristik|futuristik|mor|pembe\s+ışık|lazer/.test(lower)) mood = 'neon';
  else if (/siyah[\s-]*beyaz|monokrom|gri|karanlık|gölge|ajan/.test(lower)) mood = 'mono';
  else if (/ateş|volkan|lav|kızıl|ejderha|cehennem|kırmızı/.test(lower)) mood = 'ember';
  else if (/gece|ay\s*ışığ|yıldız|uzay|astronot|galaksi|meteor|roket/.test(lower)) mood = 'night';
  else if (/şafak|sabah|erken/.test(lower)) mood = 'dawn';
  else if (/pastel|rüya|tatlı|bebek|lavanta/.test(lower)) mood = 'pastel';
  else if (/gündüz|güneşli|yaz|plaj|mavi|gökkuşağ|ayçiçeğ|bahar/.test(lower)) mood = 'day';
  else if (/gün\s*batım|akşam|altın|turuncu/.test(lower)) mood = 'sunset';

  const isIstanbul = /istanbul|boğaz|bogaz|galata|kız\s*kulesi|sultanahmet|cami/.test(lower);

  let subject: SceneSubject = 'landscape';
  if (/logo|amblem|ikon|simge|monogram/.test(lower)) subject = 'logo';
  else if (/kedi|pisi|miyav/.test(lower)) subject = 'cat';
  else if (/astronot|uzay|gezegen|galaksi|roket|satürn/.test(lower)) subject = 'space';
  else if (/kahve|fincan|çay|bardak|kupa/.test(lower)) subject = 'coffee';
  else if (/kalp|aşk|sevgi|romantik/.test(lower)) subject = 'heart';
  else if (/kamp|çadır|cadir|ateş\s*baş/.test(lower)) subject = 'camp';
  else if (/araba|otomobil|spor\s*araç|motor/.test(lower)) subject = 'car';
  else if (/gemi|vapur|tekne|yelken/.test(lower)) subject = 'boat';
  else if (/çiçek|cicek|ayçiçeğ|gül|papatya|lale|bahçe/.test(lower)) subject = 'flower';
  else if (isIstanbul || /şehir|sehir|bina|gökdelen|metropol|sokak/.test(lower)) subject = 'city';

  const hasWater =
    isIstanbul ||
    subject === 'boat' ||
    /deniz|dalga|okyanus|göl|gol|sahil|plaj|nehir|boğaz|su\b/.test(lower) ||
    subject === 'landscape';
  const hasForest = /orman|ağaç|agac|çam|cam|doğa|doga|kamp/.test(lower) || subject === 'camp';
  const hasMountains =
    /dağ|dag|tepe|vadi|zirve|karlı/.test(lower) || (!isIstanbul && subject === 'landscape');
  const hasRain = /yağmur|yagmur|fırtına|firtina|ıslak/.test(lower);
  const hasSnow = /kar\b|karlı|kış|kis|buz|soğuk/.test(lower);
  const hasRainbow = /gökkuşağ|gokkusag/.test(lower);
  const hasMeteors = /meteor|kayan\s*yıldız|kuyruklu/.test(lower);
  const hasBirds = /kuş|kus|martı|marti/.test(lower) || (isIstanbul && mood !== 'night');
  const hasStars =
    mood === 'night' || mood === 'neon' || subject === 'space' || /yıldız|gece|ay/.test(lower);

  const words = prompt
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 2);
  const titleText = (words.join(' ') || 'GUDDUSI').toLocaleUpperCase('tr-TR');

  return {
    prompt,
    seed,
    mood,
    subject,
    hasWater,
    hasMountains,
    hasForest,
    hasRain,
    hasSnow,
    hasRainbow,
    hasMeteors,
    hasBirds,
    hasStars,
    isIstanbul,
    titleText,
  };
}

export function getImageDimensions(ratio: ImageAspectRatio): { width: number; height: number } {
  switch (ratio) {
    case '16:9':
      return { width: 1280, height: 720 };
    case '9:16':
      return { width: 720, height: 1280 };
    case '4:3':
      return { width: 1024, height: 768 };
    case '3:4':
      return { width: 768, height: 1024 };
    default:
      return { width: 1024, height: 1024 };
  }
}

export function createGrainCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 16;
    }
    ctx.putImageData(img, 0, 0);
  }
  return c;
}

function drawMountainLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  amp: number,
  freq: number,
  phase: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + amp * 0.4);
  const steps = 42;
  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * w;
    const n =
      Math.sin(i * freq + phase) * 0.55 +
      Math.sin(i * freq * 2.13 + phase * 1.7) * 0.3 +
      Math.cos(i * freq * 0.52 - phase) * 0.15;
    const y = horizonY - Math.abs(n) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, horizonY + amp * 0.6);
  ctx.lineTo(w, horizonY + 500);
  ctx.lineTo(0, horizonY + 500);
  ctx.closePath();
  ctx.fill();
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  color: string,
  sway: number,
): void {
  ctx.fillStyle = color;
  for (let tier = 0; tier < 3; tier += 1) {
    const ty = baseY - height * (0.28 + tier * 0.24);
    const th = height * (0.48 - tier * 0.08);
    const tw = height * (0.34 - tier * 0.07);
    const sx = sway * (tier + 1) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x + sx, ty - th);
    ctx.lineTo(x - tw, ty + th * 0.32);
    ctx.lineTo(x + tw, ty + th * 0.32);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCitySkyline(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  pal: Palette,
  rand: () => number,
  isIstanbul: boolean,
  time: number,
): void {
  const count = Math.floor(w / 46);
  ctx.fillStyle = pal.nearSil;
  for (let i = 0; i < count; i += 1) {
    const bw = 28 + rand() * 44;
    const bx = (i / count) * w - 6;
    const bh = 42 + rand() * (horizonY * 0.34);
    ctx.fillStyle = pal.midHill;
    ctx.fillRect(bx, horizonY - bh, bw, bh + 4);

    // Warm lit windows
    ctx.fillStyle = pal.accent;
    const rows = Math.floor(bh / 14);
    const cols = Math.floor(bw / 10);
    for (let r = 1; r < rows; r += 1) {
      for (let c = 1; c < cols; c += 1) {
        const flicker = Math.sin(time * 0.9 + i * 1.7 + r * 3.1 + c * 2.3);
        if (rand() > 0.62 && flicker > -0.6) {
          ctx.globalAlpha = 0.22 + (flicker + 1) * 0.16;
          ctx.fillRect(bx + c * 9, horizonY - bh + r * 12, 4, 6);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  if (isIstanbul) {
    // Classic silhouette dome + minarets + Galata-inspired tower
    const cx = w * 0.52;
    ctx.fillStyle = pal.nearSil;
    ctx.beginPath();
    ctx.arc(cx, horizonY - 22, 54, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 56, horizonY - 24, 112, 26);

    const minaretOffsets = [-76, -60, 60, 76];
    for (const dx of minaretOffsets) {
      const mx = cx + dx;
      const mh = Math.abs(dx) > 65 ? 118 : 138;
      ctx.fillRect(mx - 4, horizonY - mh, 8, mh);
      ctx.beginPath();
      ctx.moveTo(mx - 5, horizonY - mh);
      ctx.lineTo(mx, horizonY - mh - 24);
      ctx.lineTo(mx + 5, horizonY - mh);
      ctx.closePath();
      ctx.fill();
    }

    // Galata-style tower silhouette on the left
    const gx = w * 0.22;
    ctx.fillRect(gx - 15, horizonY - 122, 30, 124);
    ctx.beginPath();
    ctx.moveTo(gx - 19, horizonY - 122);
    ctx.lineTo(gx, horizonY - 166);
    ctx.lineTo(gx + 19, horizonY - 122);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLogoEmblem(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  spec: SceneSpec,
  time: number,
): void {
  const cx = w * 0.5;
  const cy = h * 0.45;
  const r = Math.min(w, h) * 0.24;
  const pulse = 1 + Math.sin(time * 1.6) * 0.025;

  // Soft back halo
  const halo = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 2.2);
  halo.addColorStop(0, pal.orbGlow);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);

  // Outer ring
  ctx.strokeStyle = pal.orb;
  ctx.lineWidth = Math.max(4, r * 0.055);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  ctx.stroke();

  // Inner geometric diamond / hexagon
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(3, r * 0.035);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = Math.cos(a) * r * 0.78;
    const py = Math.sin(a) * r * 0.78;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // Central stylized 4-point star
  ctx.fillStyle = pal.orb;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const rad = i % 2 === 0 ? r * 0.48 : r * 0.16;
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Title text
  ctx.fillStyle = pal.orb;
  ctx.font = `700 ${Math.round(Math.min(w, h) * 0.052)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.titleText, cx, cy + r * 1.65);
}

function drawSpaceSubject(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  time: number,
): void {
  const px = w * 0.64;
  const py = h * 0.36;
  const pr = Math.min(w, h) * 0.16;

  // Planet rings behind
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.28);
  ctx.strokeStyle = pal.accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = pr * 0.18;
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 2.05, pr * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Planet body
  const pg = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.1, px, py, pr);
  pg.addColorStop(0, pal.orb);
  pg.addColorStop(0.55, pal.accent);
  pg.addColorStop(1, '#1A1335');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();

  // Front ring arc
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.28);
  ctx.strokeStyle = pal.orb;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = pr * 0.14;
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 2.05, pr * 0.42, 0, 0, Math.PI);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Rising rocket silhouette
  const rx = w * 0.28 + Math.sin(time * 0.8) * 6;
  const ry = h * 0.58 - ((time * 28) % (h * 0.25));
  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(-0.42);
  const s = Math.min(w, h) * 0.055;
  // Flame
  ctx.fillStyle = '#FFAE42';
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, s * 0.9);
  ctx.lineTo(0, s * (1.8 + Math.sin(time * 22) * 0.25));
  ctx.lineTo(s * 0.28, s * 0.9);
  ctx.closePath();
  ctx.fill();
  // Body
  ctx.fillStyle = '#F4F6FF';
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.1);
  ctx.quadraticCurveTo(s * 0.55, -s * 0.1, s * 0.35, s * 0.9);
  ctx.lineTo(-s * 0.35, s * 0.9);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.1, 0, -s * 1.1);
  ctx.fill();
  ctx.restore();
}

function drawCatSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  pal: Palette,
  time: number,
): void {
  const cx = w * 0.5;
  const s = Math.min(w, horizonY) * 0.24;
  const baseY = horizonY + s * 0.65;

  // Roof ledge
  ctx.fillStyle = pal.nearSil;
  ctx.fillRect(0, baseY - 6, w, 400);

  ctx.save();
  ctx.translate(cx, baseY);

  // Curved animated tail
  ctx.strokeStyle = pal.nearSil;
  ctx.lineWidth = s * 0.13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s * 0.28, -s * 0.15);
  const tailSwing = Math.sin(time * 1.8) * s * 0.22;
  ctx.bezierCurveTo(
    s * 0.85,
    -s * 0.1,
    s * 0.95 + tailSwing,
    -s * 0.95,
    s * 0.62 + tailSwing * 1.2,
    -s * 1.15,
  );
  ctx.stroke();

  // Body
  ctx.fillStyle = pal.nearSil;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.48, s * 0.42, s * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.arc(0, -s * 1.12, s * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.beginPath();
  ctx.moveTo(-s * 0.26, -s * 1.25);
  ctx.lineTo(-s * 0.22, -s * 1.6);
  ctx.lineTo(-s * 0.04, -s * 1.36);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(s * 0.26, -s * 1.25);
  ctx.lineTo(s * 0.22, -s * 1.6);
  ctx.lineTo(s * 0.04, -s * 1.36);
  ctx.closePath();
  ctx.fill();

  // Soft glowing eyes
  const blink = Math.sin(time * 0.9) > 0.96 ? 0.15 : 1;
  ctx.fillStyle = pal.orb;
  ctx.beginPath();
  ctx.ellipse(-s * 0.1, -s * 1.12, s * 0.055, s * 0.04 * blink, 0, 0, Math.PI * 2);
  ctx.ellipse(s * 0.1, -s * 1.12, s * 0.055, s * 0.04 * blink, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBoat(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  pal: Palette,
  time: number,
): void {
  const bx = w * 0.36 + ((time * 14) % (w * 0.25)) - w * 0.08;
  const by = horizonY + 34 + Math.sin(time * 1.9) * 5;
  const s = Math.min(w, horizonY) * 0.16;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(Math.sin(time * 1.5) * 0.03);

  ctx.fillStyle = pal.nearSil;
  // Hull
  ctx.beginPath();
  ctx.moveTo(-s * 1.15, 0);
  ctx.lineTo(s * 1.15, 0);
  ctx.lineTo(s * 0.85, s * 0.36);
  ctx.lineTo(-s * 0.85, s * 0.36);
  ctx.closePath();
  ctx.fill();

  // Mast + sails
  ctx.fillRect(-3, -s * 1.45, 6, s * 1.45);
  ctx.fillStyle = pal.orb;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(4, -s * 1.38);
  ctx.lineTo(s * 0.82, -s * 0.12);
  ctx.lineTo(4, -s * 0.12);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(-4, -s * 1.15);
  ctx.lineTo(-s * 0.65, -s * 0.12);
  ctx.lineTo(-4, -s * 0.12);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawCoffeeSubject(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  time: number,
): void {
  const cx = w * 0.5;
  const cy = h * 0.64;
  const s = Math.min(w, h) * 0.16;

  // Steam ribbons
  ctx.strokeStyle = pal.orb;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i += 1) {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    const sx = cx + i * s * 0.38;
    const base = cy - s * 0.78;
    ctx.moveTo(sx, base);
    ctx.bezierCurveTo(
      sx + Math.sin(time * 2 + i) * s * 0.25,
      base - s * 0.45,
      sx - Math.cos(time * 1.8 + i) * s * 0.25,
      base - s * 0.95,
      sx + Math.sin(time * 1.4 + i) * s * 0.2,
      base - s * 1.45,
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Saucer
  ctx.fillStyle = pal.nearSil;
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.52, s * 1.25, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Handle
  ctx.strokeStyle = pal.orb;
  ctx.lineWidth = s * 0.16;
  ctx.beginPath();
  ctx.arc(cx + s * 0.72, cy - s * 0.08, s * 0.3, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Cup
  ctx.fillStyle = pal.orb;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.72, cy - s * 0.6);
  ctx.lineTo(cx + s * 0.72, cy - s * 0.6);
  ctx.quadraticCurveTo(cx + s * 0.66, cy + s * 0.45, cx, cy + s * 0.48);
  ctx.quadraticCurveTo(cx - s * 0.66, cy + s * 0.45, cx - s * 0.72, cy - s * 0.6);
  ctx.fill();
}

function drawHeartSubject(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  time: number,
): void {
  const cx = w * 0.5;
  const cy = h * 0.48;
  const s = Math.min(w, h) * 0.2 * (1 + Math.sin(time * 2.4) * 0.045);

  const glow = ctx.createRadialGradient(cx, cy, s * 0.1, cx, cy, s * 2.4);
  glow.addColorStop(0, pal.orbGlow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy - s * 0.25);
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.moveTo(0, s * 1.15);
  ctx.bezierCurveTo(-s * 1.65, s * 0.15, -s * 1.3, -s * 1.05, 0, -s * 0.22);
  ctx.bezierCurveTo(s * 1.3, -s * 1.05, s * 1.65, s * 0.15, 0, s * 1.15);
  ctx.fill();
  ctx.restore();
}

function drawCampSubject(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  pal: Palette,
  time: number,
): void {
  const groundY = horizonY + 80;
  ctx.fillStyle = pal.nearSil;
  ctx.fillRect(0, groundY, w, 400);

  // Glowing tent
  const tx = w * 0.34;
  const ts = Math.min(w, horizonY) * 0.22;
  ctx.fillStyle = pal.midHill;
  ctx.beginPath();
  ctx.moveTo(tx - ts, groundY + 8);
  ctx.lineTo(tx, groundY - ts * 1.05);
  ctx.lineTo(tx + ts, groundY + 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFBE6B';
  ctx.globalAlpha = 0.8 + Math.sin(time * 3.1) * 0.1;
  ctx.beginPath();
  ctx.moveTo(tx - ts * 0.3, groundY + 8);
  ctx.lineTo(tx, groundY - ts * 0.58);
  ctx.lineTo(tx + ts * 0.3, groundY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Campfire glow
  const fx = w * 0.62;
  const fy = groundY + 6;
  const fg = ctx.createRadialGradient(fx, fy - 18, 4, fx, fy - 18, ts * 1.5);
  fg.addColorStop(0, 'rgba(255, 196, 84, 0.72)');
  fg.addColorStop(1, 'rgba(255, 110, 40, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(fx, fy - 18, ts * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Flame tongues
  for (let i = -1; i <= 1; i += 1) {
    ctx.fillStyle = i === 0 ? '#FFF0A8' : '#FF7E2E';
    const fh = (i === 0 ? 48 : 34) + Math.sin(time * 9 + i * 2) * 8;
    ctx.beginPath();
    ctx.moveTo(fx - 14 + i * 10, fy);
    ctx.quadraticCurveTo(fx + i * 14, fy - fh, fx + i * 6, fy - fh * 1.15);
    ctx.quadraticCurveTo(fx + 14 + i * 10, fy - fh * 0.4, fx + 14 + i * 10, fy);
    ctx.fill();
  }
}

function drawSunflowerField(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  time: number,
): void {
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const x = ((i + 0.5) / count) * w;
    const scale = 0.75 + (i % 3) * 0.2;
    const sway = Math.sin(time * 1.4 + i * 0.9) * 10 * scale;
    const stemTopY = horizonY + 12 + (i % 2) * 28;
    const r = 28 * scale;

    ctx.strokeStyle = '#1E4620';
    ctx.lineWidth = 7 * scale;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.quadraticCurveTo(x + sway * 0.5, (stemTopY + h) / 2, x + sway, stemTopY);
    ctx.stroke();

    // Petals
    ctx.save();
    ctx.translate(x + sway, stemTopY);
    ctx.rotate(sway * 0.01);
    ctx.fillStyle = '#FACC15';
    for (let p = 0; p < 12; p += 1) {
      const a = (Math.PI * 2 * p) / 12;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * r * 0.95,
        Math.sin(a) * r * 0.95,
        r * 0.42,
        r * 0.18,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = '#4A2511';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCarSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  pal: Palette,
  time: number,
): void {
  const roadY = horizonY + 56;
  ctx.fillStyle = pal.nearSil;
  ctx.fillRect(0, roadY - 8, w, 400);

  // Moving dashed center line
  ctx.fillStyle = pal.accent;
  ctx.globalAlpha = 0.65;
  const dashOffset = (time * 180) % 120;
  for (let x = -120; x < w + 120; x += 120) {
    ctx.fillRect(x - dashOffset, roadY + 26, 56, 5);
  }
  ctx.globalAlpha = 1;

  const cx = w * 0.5;
  const cy = roadY + 4;
  const s = Math.min(w, horizonY) * 0.22;

  // Headlight glow beam
  const beam = ctx.createLinearGradient(cx + s * 0.9, cy, cx + s * 2.8, cy);
  beam.addColorStop(0, pal.orbGlow);
  beam.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.95, cy - s * 0.14);
  ctx.lineTo(cx + s * 2.8, cy - s * 0.42);
  ctx.lineTo(cx + s * 2.8, cy + s * 0.28);
  ctx.lineTo(cx + s * 0.95, cy);
  ctx.closePath();
  ctx.fill();

  // Body
  ctx.fillStyle = '#09090D';
  ctx.beginPath();
  ctx.moveTo(cx - s * 1.15, cy);
  ctx.lineTo(cx - s * 1.05, cy - s * 0.28);
  ctx.quadraticCurveTo(cx - s * 0.5, cy - s * 0.62, cx + s * 0.15, cy - s * 0.58);
  ctx.lineTo(cx + s * 0.62, cy - s * 0.26);
  ctx.lineTo(cx + s * 1.1, cy - s * 0.16);
  ctx.lineTo(cx + s * 1.12, cy + s * 0.08);
  ctx.lineTo(cx - s * 1.15, cy + s * 0.08);
  ctx.closePath();
  ctx.fill();

  // Wheels
  ctx.fillStyle = '#18181B';
  for (const wx of [cx - s * 0.64, cx + s * 0.64]) {
    ctx.beginPath();
    ctx.arc(wx, cy + s * 0.1, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(wx, cy + s * 0.1, s * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
  }
}

export function renderSceneFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: SceneSpec,
  time: number,
  grainCanvas?: HTMLCanvasElement,
): void {
  const pal = PALETTES[spec.mood];
  const rand = mulberry32(spec.seed);
  const horizonY = h * (spec.subject === 'logo' || spec.subject === 'space' ? 0.85 : 0.6);

  // 1. Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, pal.sky[0]);
  skyGrad.addColorStop(0.58, pal.sky[1]);
  skyGrad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Stars
  if (spec.hasStars) {
    const starCount = Math.floor((w * h) / 6800);
    for (let i = 0; i < starCount; i += 1) {
      const sx = rand() * w;
      const sy = rand() * horizonY * 0.92;
      const sr = 0.7 + rand() * 1.9;
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * (1.2 + rand() * 2) + i));
      ctx.fillStyle = pal.particle;
      ctx.globalAlpha = twinkle * 0.85;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 3. Shooting meteors
  if (spec.hasMeteors) {
    for (let i = 0; i < 3; i += 1) {
      const cycle = ((time * 0.45 + i * 0.37) % 1);
      const mx = w * (0.2 + i * 0.28) + cycle * w * 0.26;
      const my = h * 0.08 + cycle * h * 0.3;
      const grad = ctx.createLinearGradient(mx, my, mx - 90, my - 52);
      grad.addColorStop(0, 'rgba(255,255,255,0.92)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx - 90, my - 52);
      ctx.stroke();
    }
  }

  // 4. Logo or Space bypass standard landscape layers for crisp composition
  if (spec.subject === 'logo') {
    drawLogoEmblem(ctx, w, h, pal, spec, time);
  } else if (spec.subject === 'space') {
    drawSpaceSubject(ctx, w, h, pal, time);
  } else {
    // Sun / Moon orb + atmospheric glow
    const orbX = w * (spec.subject === 'cat' ? 0.5 : 0.35 + (rand() * 0.32));
    const orbY = horizonY * (spec.mood === 'sunset' ? 0.8 : 0.44);
    const orbR = Math.min(w, h) * 0.085;

    const orbGlow = ctx.createRadialGradient(orbX, orbY, orbR * 0.2, orbX, orbY, orbR * 4.4);
    orbGlow.addColorStop(0, pal.orbGlow);
    orbGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.orb;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fill();

    // Rainbow arch
    if (spec.hasRainbow) {
      const colors = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#3B82F6', '#8B5CF6'];
      ctx.globalAlpha = 0.28;
      colors.forEach((c, idx) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(w * 0.5, horizonY + 12, Math.min(w, h) * 0.46 - idx * 14, Math.PI, 0);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }

    // Soft clouds
    ctx.fillStyle = pal.cloud;
    for (let i = 0; i < 6; i += 1) {
      const cw = w * (0.22 + rand() * 0.16);
      const ch = 22 + rand() * 24;
      const cx = ((rand() * w + time * (8 + i * 2)) % (w + cw * 2)) - cw;
      const cy = horizonY * (0.16 + rand() * 0.46);
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Birds
    if (spec.hasBirds) {
      ctx.strokeStyle = pal.nearSil;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i += 1) {
        const bx = ((rand() * w + time * (18 + i * 4)) % (w + 60)) - 30;
        const by = horizonY * (0.2 + rand() * 0.36) + Math.sin(time * 2 + i) * 5;
        const flap = Math.sin(time * 6 + i * 1.4) * 6;
        ctx.beginPath();
        ctx.moveTo(bx - 12, by + flap);
        ctx.quadraticCurveTo(bx - 5, by - 5, bx, by);
        ctx.quadraticCurveTo(bx + 5, by - 5, bx + 12, by + flap);
        ctx.stroke();
      }
    }

    // Mountains / City
    if (spec.hasMountains) {
      drawMountainLayer(ctx, w, horizonY + 8, h * 0.18, 0.42, spec.seed * 0.01, pal.farHill);
      drawMountainLayer(ctx, w, horizonY + 18, h * 0.11, 0.65, spec.seed * 0.02 + 2, pal.midHill);
    }

    if (spec.subject === 'city' || spec.isIstanbul) {
      drawCitySkyline(ctx, w, horizonY + 10, pal, rand, spec.isIstanbul, time);
    }

    // Water with shimmering reflections
    if (spec.hasWater) {
      const wg = ctx.createLinearGradient(0, horizonY, 0, h);
      wg.addColorStop(0, pal.waterTop);
      wg.addColorStop(1, pal.waterBot);
      ctx.fillStyle = wg;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.fillStyle = pal.reflection;
      const rows = 26;
      for (let r = 0; r < rows; r += 1) {
        const t = r / rows;
        const ry = horizonY + 8 + t * (h - horizonY - 12);
        const rw = orbR * (1.2 + t * 2.4) * (0.85 + Math.sin(time * 2.2 + r * 0.9) * 0.18);
        const rx = orbX + Math.sin(time * 1.6 + r * 1.1) * (8 + t * 20);
        ctx.globalAlpha = (1 - t * 0.65) * 0.48;
        ctx.fillRect(rx - rw / 2, ry, rw, 2.5 + t * 3.5);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = pal.midHill;
      ctx.fillRect(0, horizonY, w, h - horizonY);
    }

    // Forest silhouettes
    if (spec.hasForest) {
      const trees = Math.floor(w / 48);
      for (let i = 0; i < trees; i += 1) {
        const tx = (i / trees) * w + (rand() - 0.5) * 28;
        const th = 72 + rand() * 88;
        const sway = Math.sin(time * 1.4 + i) * 3;
        drawPineTree(ctx, tx, horizonY + 86, th, pal.nearSil, sway);
      }
    }

    // Subject foreground overlay
    if (spec.subject === 'cat') drawCatSilhouette(ctx, w, horizonY, pal, time);
    else if (spec.subject === 'boat') drawBoat(ctx, w, horizonY, pal, time);
    else if (spec.subject === 'coffee') drawCoffeeSubject(ctx, w, h, pal, time);
    else if (spec.subject === 'heart') drawHeartSubject(ctx, w, h, pal, time);
    else if (spec.subject === 'camp') drawCampSubject(ctx, w, horizonY, pal, time);
    else if (spec.subject === 'car') drawCarSilhouette(ctx, w, horizonY, pal, time);
    else if (spec.subject === 'flower') drawSunflowerField(ctx, w, h, horizonY, time);
  }

  // 5. Weather particles (snow / rain / floating fireflies)
  if (spec.hasSnow) {
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 90; i += 1) {
      const sx = (rand() * w + Math.sin(time * 1.2 + i) * 24 + w) % w;
      const sy = (rand() * h + time * (32 + rand() * 44)) % h;
      const sr = 1.2 + rand() * 2.8;
      ctx.globalAlpha = 0.45 + rand() * 0.45;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (spec.hasRain) {
    ctx.strokeStyle = pal.particle;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.34;
    for (let i = 0; i < 110; i += 1) {
      const rx = (rand() * w + time * 140) % w;
      const ry = (rand() * h + time * 680) % h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 8, ry + 24);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (spec.subject === 'camp' || spec.mood === 'neon' || spec.mood === 'sunset') {
    // Warm floating bokeh / embers
    ctx.fillStyle = pal.particle;
    for (let i = 0; i < 24; i += 1) {
      const px = (rand() * w + Math.sin(time * 0.9 + i) * 18 + w) % w;
      const py = (rand() * h - time * (16 + rand() * 22) + h * 10) % h;
      const pr = 1.6 + rand() * 2.8;
      ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(time * 2 + i));
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 6. Subtle film grain & vignette polish
  if (grainCanvas) {
    const pattern = ctx.createPattern(grainCanvas, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
  }

  const vig = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.36,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.72,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export async function generateFreeImage(
  prompt: string,
  aspectRatio: ImageAspectRatio = '1:1',
): Promise<{ url: string; mimeType: string; filename: string; text: string }> {
  const { width, height } = getImageDimensions(aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tarayıcı çizim alanı başlatılamadı.');

  const spec = parseScenePrompt(prompt);
  const grain = createGrainCanvas();
  renderSceneFrame(ctx, width, height, spec, 1.2, grain);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Görsel dosyası oluşturulamadı.');

  const url = URL.createObjectURL(blob);
  return {
    url,
    mimeType: 'image/png',
    filename: `guddusi-gorsel-${Date.now()}.png`,
    text: `“${prompt}” için ücretsiz görselini hazırladım abi!`,
  };
}
