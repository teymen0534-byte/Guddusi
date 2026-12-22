import type { ImageAspectRatio } from '../types';

export type SceneWeather =
  | 'none'
  | 'snow'
  | 'rain'
  | 'stars'
  | 'fireflies'
  | 'embers'
  | 'petals'
  | 'meteors'
  | 'aurora'
  | 'bubbles';

export type ShapeKind =
  | 'circle'
  | 'ellipse'
  | 'rect'
  | 'roundRect'
  | 'polygon'
  | 'star'
  | 'wave'
  | 'ring'
  | 'rays'
  | 'cloud'
  | 'pine'
  | 'triangle';

export interface SceneShape {
  kind: ShapeKind;
  x: number; // 0..1000
  y: number; // 0..1000
  w: number; // 5..1000
  h: number; // 5..1000
  color: string;
  color2?: string;
  opacity: number;
  rotation: number; // degrees
  blur: number;
  motion: 'none' | 'float' | 'drift' | 'pulse' | 'spin' | 'sway';
  layer: 'back' | 'mid' | 'front';
}

export interface ScenePlan {
  caption: string;
  skyColors: [string, string, string];
  horizonY: number;
  orb: {
    enabled: boolean;
    x: number;
    y: number;
    r: number;
    color: string;
    glowColor: string;
  };
  water: {
    enabled: boolean;
    topColor: string;
    bottomColor: string;
    reflectionColor: string;
  };
  weather: SceneWeather;
  particleColor: string;
  shapes: SceneShape[];
  label?: string;
  seed: number;
}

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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function validHex(s: unknown, fallback: string): string {
  if (typeof s === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s.trim())) {
    return s.trim();
  }
  return fallback;
}

function sanitizeScenePlan(raw: Partial<ScenePlan>, prompt: string, seed: number): ScenePlan {
  const skyRaw = Array.isArray(raw.skyColors) ? raw.skyColors : [];
  const skyColors: [string, string, string] = [
    validHex(skyRaw[0], '#161B3B'),
    validHex(skyRaw[1], '#6C3B7E'),
    validHex(skyRaw[2], '#F4A261'),
  ];

  const shapes: SceneShape[] = Array.isArray(raw.shapes)
    ? raw.shapes.slice(0, 50).map((sh) => ({
        kind: sh.kind || 'circle',
        x: clamp(Number(sh.x) || 500, -100, 1100),
        y: clamp(Number(sh.y) || 500, -100, 1100),
        w: clamp(Number(sh.w) || 120, 4, 1400),
        h: clamp(Number(sh.h) || 120, 4, 1400),
        color: validHex(sh.color, '#FFFFFF'),
        color2: sh.color2 ? validHex(sh.color2, '#FFFFFF') : undefined,
        opacity: clamp(Number(sh.opacity) || 0.85, 0.05, 1),
        rotation: clamp(Number(sh.rotation) || 0, -360, 360),
        blur: clamp(Number(sh.blur) || 0, 0, 30),
        motion: sh.motion || 'none',
        layer: sh.layer || 'mid',
      }))
    : [];

  return {
    caption:
      typeof raw.caption === 'string' && raw.caption.trim()
        ? raw.caption.trim()
        : `“${prompt.slice(0, 50)}” için özgün sahne`,
    skyColors,
    horizonY: clamp(Number(raw.horizonY) || 0.62, 0.2, 0.92),
    orb: {
      enabled: raw.orb?.enabled !== false,
      x: clamp(Number(raw.orb?.x) || 0.5, 0.08, 0.92),
      y: clamp(Number(raw.orb?.y) || 0.34, 0.08, 0.82),
      r: clamp(Number(raw.orb?.r) || 0.1, 0.03, 0.28),
      color: validHex(raw.orb?.color, '#FFF3C4'),
      glowColor: validHex(raw.orb?.glowColor, '#FFB703'),
    },
    water: {
      enabled: Boolean(raw.water?.enabled),
      topColor: validHex(raw.water?.topColor, '#264653'),
      bottomColor: validHex(raw.water?.bottomColor, '#0B1320'),
      reflectionColor: validHex(raw.water?.reflectionColor, '#FFD166'),
    },
    weather: raw.weather || 'stars',
    particleColor: validHex(raw.particleColor, '#FFFFFF'),
    shapes,
    label: typeof raw.label === 'string' ? raw.label.trim().slice(0, 36) : '',
    seed,
  };
}

/**
 * Dynamic offline scene generator derived from the prompt string (no fixed templates).
 */
export function buildLocalScenePlan(prompt: string, nonce = Date.now()): ScenePlan {
  const lower = prompt.toLocaleLowerCase('tr-TR');
  const seed = hashPrompt(`${lower}:${nonce}`);
  const rand = mulberry32(seed);

  let skyColors: [string, string, string] = ['#1B1438', '#9D3B62', '#F7A459'];
  let orbColor = '#FFF2C6';
  let glowColor = '#FFB76B';
  let weather: SceneWeather = 'stars';
  let particleColor = '#FFFFFF';
  let hasWater = /deniz|dalga|okyanus|göl|sahil|boğaz|nehir|su\b|istanbul/.test(lower);

  if (/neon|siber|cyber|fütüristik|mor|lazer/.test(lower)) {
    skyColors = ['#090418', '#220A48', '#7A1F7D'];
    orbColor = '#FF55DC';
    glowColor = '#38F2FF';
    weather = 'fireflies';
    particleColor = '#79F8FF';
  } else if (/gece|ay\s*ışığ|yıldız|uzay|galaksi|meteor/.test(lower)) {
    skyColors = ['#050814', '#101F47', '#263B70'];
    orbColor = '#F4F6FF';
    glowColor = '#8AB4FF';
    weather = /meteor/.test(lower) ? 'meteors' : 'stars';
  } else if (/gündüz|yaz|plaj|mavi|bahar|çiçek|gökkuşağ/.test(lower)) {
    skyColors = ['#1E6FA8', '#56B4E9', '#D6F2FF'];
    orbColor = '#FFF9D1';
    glowColor = '#FFD166';
    weather = /çiçek|bahar|pembe/.test(lower) ? 'petals' : 'none';
  } else if (/pembe|çilek|tatlı|rüya|pastel|kedi/.test(lower)) {
    skyColors = ['#6D5B97', '#E88FB6', '#FFE1C8'];
    orbColor = '#FFF8EE';
    glowColor = '#F9A8D4';
    weather = 'fireflies';
    particleColor = '#FFF3C4';
  } else if (/ateş|lav|volkan|kızıl|ejderha/.test(lower)) {
    skyColors = ['#1A060A', '#621419', '#D45424'];
    orbColor = '#FFD88A';
    glowColor = '#FF7E2E';
    weather = 'embers';
    particleColor = '#FFCC70';
  } else if (/kar|kış|buz|kutup|aurora/.test(lower)) {
    skyColors = ['#0B1D33', '#1C4B63', '#7BC4D4'];
    orbColor = '#F0FAFF';
    glowColor = '#6EF2C5';
    weather = /aurora|kutup/.test(lower) ? 'aurora' : 'snow';
  } else if (/yağmur|fırtına/.test(lower)) {
    skyColors = ['#0E1726', '#2A3E57', '#536E8A'];
    orbColor = '#DDE8F5';
    glowColor = '#93B4D4';
    weather = 'rain';
  }

  const shapes: SceneShape[] = [];
  // Generate organic layered horizon shapes unique to this seed
  for (let i = 0; i < 6; i += 1) {
    shapes.push({
      kind: 'cloud',
      x: 100 + rand() * 800,
      y: 120 + rand() * 320,
      w: 180 + rand() * 240,
      h: 45 + rand() * 45,
      color: orbColor,
      opacity: 0.14 + rand() * 0.14,
      rotation: 0,
      blur: 4,
      motion: 'drift',
      layer: 'back',
    });
  }
  for (let i = 0; i < 5; i += 1) {
    shapes.push({
      kind: 'wave',
      x: 500,
      y: 540 + i * 32,
      w: 1200,
      h: 120 + rand() * 80,
      color: i < 2 ? skyColors[1] : '#0D1322',
      opacity: 0.35 + i * 0.14,
      rotation: 0,
      blur: 0,
      motion: 'sway',
      layer: i < 2 ? 'back' : 'mid',
    });
  }
  for (let i = 0; i < 10; i += 1) {
    shapes.push({
      kind: /orman|ağaç|kamp|doğa|kar/.test(lower) ? 'pine' : rand() > 0.5 ? 'circle' : 'triangle',
      x: 60 + i * 95 + (rand() - 0.5) * 40,
      y: 660 + rand() * 80,
      w: 55 + rand() * 65,
      h: 110 + rand() * 140,
      color: '#0C1220',
      opacity: 0.88,
      rotation: 0,
      blur: 0,
      motion: /orman|ağaç|rüzgar/.test(lower) ? 'sway' : 'none',
      layer: 'front',
    });
  }
  // Ambient luminous accents
  for (let i = 0; i < 6; i += 1) {
    shapes.push({
      kind: rand() > 0.5 ? 'ring' : 'star',
      x: 120 + rand() * 760,
      y: 120 + rand() * 520,
      w: 24 + rand() * 70,
      h: 24 + rand() * 70,
      color: glowColor,
      opacity: 0.28 + rand() * 0.35,
      rotation: rand() * 90,
      blur: 2,
      motion: 'pulse',
      layer: 'front',
    });
  }

  return sanitizeScenePlan(
    {
      caption: `“${prompt.slice(0, 50)}” için özgün dinamik sahne`,
      skyColors,
      horizonY: 0.62,
      orb: {
        enabled: true,
        x: 0.32 + rand() * 0.36,
        y: 0.28 + rand() * 0.24,
        r: 0.08 + rand() * 0.05,
        color: orbColor,
        glowColor,
      },
      water: {
        enabled: hasWater,
        topColor: skyColors[1],
        bottomColor: '#060A14',
        reflectionColor: orbColor,
      },
      weather,
      particleColor,
      shapes,
      label: '',
    },
    prompt,
    seed,
  );
}

export async function fetchScenePlan(prompt: string): Promise<ScenePlan> {
  const seed = hashPrompt(`${prompt}:${Date.now()}`);
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const res = await fetch('/api/media/scene-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      if (res.ok) {
        const data = (await res.json()) as { plan?: Partial<ScenePlan> };
        if (data.plan) {
          return sanitizeScenePlan(data.plan, prompt, seed);
        }
      }
    } catch {
      // fall back to local dynamic scene generation
    }
  }
  return buildLocalScenePlan(prompt, seed);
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
      img.data[i + 3] = 14;
    }
    ctx.putImageData(img, 0, 0);
  }
  return c;
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  shape: SceneShape,
  w: number,
  h: number,
  time: number,
  idx: number,
): void {
  let x = (shape.x / 1000) * w;
  let y = (shape.y / 1000) * h;
  let sw = (shape.w / 1000) * w;
  let sh = (shape.h / 1000) * h;
  let rot = (shape.rotation * Math.PI) / 180;
  let alpha = shape.opacity;

  if (shape.motion === 'float') {
    y += Math.sin(time * 1.4 + idx) * h * 0.018;
  } else if (shape.motion === 'drift') {
    x = ((x + time * (18 + (idx % 4) * 5)) % (w + sw * 1.6)) - sw * 0.8;
  } else if (shape.motion === 'pulse') {
    const p = 1 + Math.sin(time * 2.2 + idx * 0.7) * 0.08;
    sw *= p;
    sh *= p;
    alpha *= 0.8 + Math.sin(time * 2.2 + idx * 0.7) * 0.2;
  } else if (shape.motion === 'spin') {
    rot += time * 0.35;
  } else if (shape.motion === 'sway') {
    rot += Math.sin(time * 1.5 + idx) * 0.06;
    x += Math.sin(time * 0.9 + idx) * w * 0.012;
  }

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0.02, 1);
  if (shape.blur > 0) {
    ctx.filter = `blur(${Math.round((shape.blur / 1000) * Math.min(w, h) * 0.75)}px)`;
  }
  ctx.translate(x, y);
  ctx.rotate(rot);

  const fill: string | CanvasGradient = shape.color2
    ? (() => {
        const g = ctx.createLinearGradient(-sw / 2, -sh / 2, sw / 2, sh / 2);
        g.addColorStop(0, shape.color);
        g.addColorStop(1, shape.color2);
        return g;
      })()
    : shape.color;

  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;

  switch (shape.kind) {
    case 'circle':
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(sw, sh) / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(0, 0, sw / 2, sh / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'rect':
      ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      break;
    case 'roundRect':
      ctx.beginPath();
      ctx.roundRect(-sw / 2, -sh / 2, sw, sh, Math.min(sw, sh) * 0.22);
      ctx.fill();
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(0, -sh / 2);
      ctx.lineTo(sw / 2, sh / 2);
      ctx.lineTo(-sw / 2, sh / 2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'polygon': {
      const sides = 6;
      const r = Math.min(sw, sh) / 2;
      ctx.beginPath();
      for (let i = 0; i < sides; i += 1) {
        const a = (Math.PI * 2 * i) / sides - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'star': {
      const outer = Math.min(sw, sh) / 2;
      const inner = outer * 0.42;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = (Math.PI * i) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? outer : inner;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'ring':
      ctx.lineWidth = Math.max(2, Math.min(sw, sh) * 0.08);
      ctx.beginPath();
      ctx.ellipse(0, 0, sw / 2, sh / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'rays': {
      const rayCount = 12;
      const rad = Math.max(sw, sh) / 2;
      ctx.lineWidth = Math.max(2, rad * 0.035);
      for (let i = 0; i < rayCount; i += 1) {
        const a = (Math.PI * 2 * i) / rayCount + time * 0.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rad * 0.15, Math.sin(a) * rad * 0.15);
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        ctx.stroke();
      }
      break;
    }
    case 'cloud':
      for (let c = -1; c <= 1; c += 1) {
        ctx.beginPath();
        ctx.ellipse(c * sw * 0.24, Math.abs(c) * sh * 0.14, sw * (0.34 - Math.abs(c) * 0.07), sh * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'pine':
      for (let tier = 0; tier < 3; tier += 1) {
        const ty = sh * 0.22 - tier * sh * 0.26;
        const tw = sw * (0.55 - tier * 0.11);
        const th = sh * (0.48 - tier * 0.07);
        ctx.beginPath();
        ctx.moveTo(0, ty - th);
        ctx.lineTo(-tw, ty + th * 0.28);
        ctx.lineTo(tw, ty + th * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'wave': {
      ctx.beginPath();
      const segs = 28;
      for (let i = 0; i <= segs; i += 1) {
        const px = -sw / 2 + (i / segs) * sw;
        const py =
          Math.sin(i * 0.45 + idx * 1.3 + time * 0.8) * sh * 0.28 +
          Math.cos(i * 0.22 - idx) * sh * 0.14;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineTo(sw / 2, h);
      ctx.lineTo(-sw / 2, h);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function renderPlanFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  plan: ScenePlan,
  time: number,
  grainCanvas?: HTMLCanvasElement,
): void {
  const rand = mulberry32(plan.seed);
  const horizonY = h * plan.horizonY;

  // Sky / backdrop gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, plan.skyColors[0]);
  skyGrad.addColorStop(0.55, plan.skyColors[1]);
  skyGrad.addColorStop(1, plan.skyColors[2]);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Aurora ribbons
  if (plan.weather === 'aurora') {
    ctx.save();
    for (let r = 0; r < 3; r += 1) {
      const grad = ctx.createLinearGradient(0, h * 0.05, w, h * 0.45);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, r % 2 === 0 ? 'rgba(52,211,153,0.34)' : 'rgba(56,189,248,0.28)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      const baseY = h * (0.18 + r * 0.08);
      for (let x = 0; x <= w; x += w / 24) {
        const y = baseY + Math.sin(x * 0.008 + time * (0.8 + r * 0.25) + r) * h * 0.06;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + h * 0.16);
      ctx.lineTo(0, baseY + h * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Stars / background particles
  if (plan.weather === 'stars' || plan.weather === 'meteors' || plan.weather === 'aurora') {
    const count = Math.floor((w * h) / 7200);
    for (let i = 0; i < count; i += 1) {
      const sx = rand() * w;
      const sy = rand() * horizonY * 0.96;
      const sr = 0.7 + rand() * 1.9;
      ctx.fillStyle = plan.particleColor;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(time * (1 + rand() * 2) + i));
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun / Moon / Key light orb
  if (plan.orb.enabled) {
    const ox = w * plan.orb.x;
    const oy = h * plan.orb.y;
    const or = Math.min(w, h) * plan.orb.r;
    const halo = ctx.createRadialGradient(ox, oy, or * 0.15, ox, oy, or * 4.2);
    halo.addColorStop(0, plan.orb.glowColor);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ox, oy, or * 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = plan.orb.color;
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();
  }

  // Back shapes
  plan.shapes.forEach((s, idx) => {
    if (s.layer === 'back') drawShape(ctx, s, w, h, time, idx);
  });

  // Water reflection plane
  if (plan.water.enabled) {
    const wg = ctx.createLinearGradient(0, horizonY, 0, h);
    wg.addColorStop(0, plan.water.topColor);
    wg.addColorStop(1, plan.water.bottomColor);
    ctx.fillStyle = wg;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    ctx.fillStyle = plan.water.reflectionColor;
    const rows = 26;
    const ox = w * plan.orb.x;
    const or = Math.min(w, h) * plan.orb.r;
    for (let r = 0; r < rows; r += 1) {
      const t = r / rows;
      const ry = horizonY + 6 + t * (h - horizonY - 12);
      const rw = or * (1.2 + t * 2.5) * (0.85 + Math.sin(time * 2 + r) * 0.18);
      const rx = ox + Math.sin(time * 1.4 + r * 0.9) * (10 + t * 20);
      ctx.globalAlpha = (1 - t * 0.65) * 0.48;
      ctx.fillRect(rx - rw / 2, ry, rw, 2 + t * 3.5);
    }
    ctx.globalAlpha = 1;
  }

  // Mid & Front shapes
  plan.shapes.forEach((s, idx) => {
    if (s.layer === 'mid') drawShape(ctx, s, w, h, time, idx);
  });
  plan.shapes.forEach((s, idx) => {
    if (s.layer === 'front') drawShape(ctx, s, w, h, time, idx);
  });

  // Foreground animated weather
  if (plan.weather === 'snow') {
    ctx.fillStyle = plan.particleColor;
    for (let i = 0; i < 85; i += 1) {
      const sx = (rand() * w + Math.sin(time * 1.1 + i) * 28 + w) % w;
      const sy = (rand() * h + time * (32 + rand() * 48)) % h;
      const sr = 1.4 + rand() * 2.8;
      ctx.globalAlpha = 0.42 + rand() * 0.5;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (plan.weather === 'rain') {
    ctx.strokeStyle = plan.particleColor;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.36;
    for (let i = 0; i < 110; i += 1) {
      const rx = (rand() * w + time * 150) % w;
      const ry = (rand() * h + time * 720) % h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 8, ry + 26);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (plan.weather === 'meteors') {
    for (let i = 0; i < 3; i += 1) {
      const cycle = (time * 0.42 + i * 0.34) % 1;
      const mx = w * (0.15 + i * 0.28) + cycle * w * 0.3;
      const my = h * 0.06 + cycle * h * 0.34;
      const g = ctx.createLinearGradient(mx, my, mx - 95, my - 56);
      g.addColorStop(0, plan.particleColor);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx - 95, my - 56);
      ctx.stroke();
    }
  } else if (plan.weather === 'fireflies' || plan.weather === 'embers' || plan.weather === 'petals' || plan.weather === 'bubbles') {
    const count = plan.weather === 'bubbles' ? 28 : 34;
    for (let i = 0; i < count; i += 1) {
      const px = (rand() * w + Math.sin(time * 0.8 + i) * 26 + w) % w;
      const dir = plan.weather === 'petals' ? 1 : -1;
      const py = (rand() * h + dir * time * (18 + rand() * 32) + h * 10) % h;
      const pr = plan.weather === 'bubbles' ? 6 + rand() * 14 : 2 + rand() * 4.5;
      ctx.globalAlpha = plan.weather === 'bubbles' ? 0.32 : 0.35 + 0.5 * Math.abs(Math.sin(time * 2 + i));
      if (plan.weather === 'bubbles') {
        ctx.strokeStyle = plan.particleColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = plan.particleColor;
        ctx.beginPath();
        ctx.ellipse(px, py, pr, plan.weather === 'petals' ? pr * 0.6 : pr, time + i, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Optional label typography
  if (plan.label) {
    ctx.save();
    ctx.fillStyle = plan.orb.color;
    ctx.font = `700 ${Math.round(Math.min(w, h) * 0.055)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 14;
    ctx.fillText(plan.label, w / 2, h * 0.86);
    ctx.restore();
  }

  // Film grain & gentle vignette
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
    Math.min(w, h) * 0.38,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.72,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export async function generateFreeImage(
  prompt: string,
  aspectRatio: ImageAspectRatio = '1:1',
): Promise<{ url: string; mimeType: string; filename: string; text: string }> {
  const { width, height } = getImageDimensions(aspectRatio);
  const plan = await fetchScenePlan(prompt);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tarayıcı çizim alanı başlatılamadı.');

  const grain = createGrainCanvas();
  renderPlanFrame(ctx, width, height, plan, 1.2, grain);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Görsel dosyası oluşturulamadı.');

  const url = URL.createObjectURL(blob);
  return {
    url,
    mimeType: 'image/png',
    filename: `guddusi-gorsel-${Date.now()}.png`,
    text: `“${prompt}” için özgün görselini hazırladım! (${plan.caption})`,
  };
}
