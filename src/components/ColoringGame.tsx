import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  PaintBucket,
  Paintbrush,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { pickPraise, playPraiseChime } from '../lib/praise';

type ColoringPageId =
  | 'blank'
  | 'butterfly'
  | 'strawberry'
  | 'lion'
  | 'car'
  | 'flower'
  | 'house'
  | 'rocket'
  | 'rainbow';

type DrawTool = 'brush' | 'bucket' | 'stamp' | 'eraser';
type StampKind = 'star' | 'heart' | 'flower' | 'sun' | 'crown';

const PAGES: ReadonlyArray<{ id: ColoringPageId; label: string }> = [
  { id: 'strawberry', label: 'Çilek' },
  { id: 'lion', label: 'Aslan' },
  { id: 'butterfly', label: 'Kelebek' },
  { id: 'car', label: 'Araba' },
  { id: 'flower', label: 'Çiçek' },
  { id: 'house', label: 'Ev' },
  { id: 'rocket', label: 'Roket' },
  { id: 'rainbow', label: 'Gökkuşağı' },
  { id: 'blank', label: 'Serbest' },
];

const COLORS: readonly string[] = [
  '#EF4444', // red
  '#F97316', // orange
  '#FACC15', // yellow
  '#22C55E', // green
  '#10B981', // emerald
  '#06B6D4', // cyan
  '#3B82F6', // blue
  '#6366F1', // indigo
  '#A855F7', // purple
  '#EC4899', // pink
  '#FB7185', // rose
  '#92400E', // brown
  '#1F2937', // charcoal
  '#FFFFFF', // white
];

const STAMPS: ReadonlyArray<{ id: StampKind; label: string }> = [
  { id: 'star', label: 'Yıldız' },
  { id: 'heart', label: 'Kalp' },
  { id: 'flower', label: 'Çiçek' },
  { id: 'sun', label: 'Güneş' },
  { id: 'crown', label: 'Taç' },
];

const CANVAS_W = 640;
const CANVAS_H = 480;

function drawPageOutline(ctx: CanvasRenderingContext2D, page: ColoringPageId): void {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (page === 'blank') return;

  ctx.save();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = CANVAS_W / 2;
  const cy = CANVAS_H / 2;

  if (page === 'butterfly') {
    // Upper wings
    ctx.beginPath();
    ctx.ellipse(cx - 108, cy - 56, 118, 86, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 108, cy - 56, 118, 86, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    // Lower wings
    ctx.beginPath();
    ctx.ellipse(cx - 88, cy + 78, 86, 68, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 88, cy + 78, 86, 68, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    // Wing dots
    [
      [cx - 125, cy - 68, 28],
      [cx + 125, cy - 68, 28],
      [cx - 92, cy + 84, 22],
      [cx + 92, cy + 84, 22],
    ].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Body & head
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16, 26, 110, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 112, 30, 0, Math.PI * 2);
    ctx.stroke();
    // Antennae
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 140);
    ctx.quadraticCurveTo(cx - 48, cy - 205, cx - 72, cy - 188);
    ctx.moveTo(cx + 12, cy - 140);
    ctx.quadraticCurveTo(cx + 48, cy - 205, cx + 72, cy - 188);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 72, cy - 188, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 72, cy - 188, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (page === 'strawberry') {
    // Berry body
    ctx.beginPath();
    ctx.moveTo(cx, cy - 115);
    ctx.bezierCurveTo(cx + 150, cy - 115, cx + 170, cy + 50, cx, cy + 185);
    ctx.bezierCurveTo(cx - 170, cy + 50, cx - 150, cy - 115, cx, cy - 115);
    ctx.stroke();
    // Crown leaves
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + i * 42, cy - 120 + Math.abs(i) * 8, 30, 48, i * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Stem
    ctx.beginPath();
    ctx.rect(cx - 14, cy - 196, 28, 48);
    ctx.stroke();
    // Cute eyes & smile
    ctx.beginPath();
    ctx.arc(cx - 42, cy - 10, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 42, cy - 10, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 28, 34, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Seeds
    [
      [-76, -34],
      [76, -34],
      [-78, 56],
      [78, 56],
      [-36, 102],
      [36, 102],
      [0, 134],
    ].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, 9, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
  } else if (page === 'lion') {
    // Fluffy mane petals
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 126, cy + Math.sin(a) * 126, 48, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Ears
    ctx.beginPath();
    ctx.arc(cx - 72, cy - 92, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 72, cy - 92, 30, 0, Math.PI * 2);
    ctx.stroke();
    // Face
    ctx.beginPath();
    ctx.arc(cx, cy, 104, 0, Math.PI * 2);
    ctx.stroke();
    // Eyes
    ctx.beginPath();
    ctx.arc(cx - 38, cy - 22, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 38, cy - 22, 16, 0, Math.PI * 2);
    ctx.stroke();
    // Nose
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 12);
    ctx.lineTo(cx + 22, cy + 12);
    ctx.lineTo(cx, cy + 36);
    ctx.closePath();
    ctx.stroke();
    // Cheeks & smile
    ctx.beginPath();
    ctx.arc(cx - 20, cy + 44, 20, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 20, cy + 44, 20, 0, Math.PI);
    ctx.stroke();
  } else if (page === 'car') {
    // Road line
    ctx.beginPath();
    ctx.moveTo(40, cy + 115);
    ctx.lineTo(CANVAS_W - 40, cy + 115);
    ctx.stroke();
    // Car lower body
    ctx.beginPath();
    ctx.roundRect(cx - 210, cy - 10, 420, 96, 32);
    ctx.stroke();
    // Car cabin roof
    ctx.beginPath();
    ctx.moveTo(cx - 135, cy - 10);
    ctx.quadraticCurveTo(cx - 100, cy - 115, cx - 20, cy - 115);
    ctx.lineTo(cx + 68, cy - 115);
    ctx.quadraticCurveTo(cx + 125, cy - 115, cx + 150, cy - 10);
    ctx.closePath();
    ctx.stroke();
    // Windows
    ctx.beginPath();
    ctx.moveTo(cx - 100, cy - 24);
    ctx.lineTo(cx - 70, cy - 95);
    ctx.lineTo(cx - 6, cy - 95);
    ctx.lineTo(cx - 6, cy - 24);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 24);
    ctx.lineTo(cx + 12, cy - 95);
    ctx.lineTo(cx + 76, cy - 95);
    ctx.lineTo(cx + 115, cy - 24);
    ctx.closePath();
    ctx.stroke();
    // Headlight & tail
    ctx.beginPath();
    ctx.arc(cx + 190, cy + 32, 16, 0, Math.PI * 2);
    ctx.stroke();
    // Wheels
    [cx - 122, cx + 122].forEach((wx) => {
      ctx.beginPath();
      ctx.arc(wx, cy + 80, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx, cy + 80, 20, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Sun
    ctx.beginPath();
    ctx.arc(110, 88, 36, 0, Math.PI * 2);
    ctx.stroke();
  } else if (page === 'flower') {
    // Stem & leaves
    ctx.beginPath();
    ctx.rect(cx - 10, cy + 35, 20, 175);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - 64, cy + 132, 54, 26, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 64, cy + 116, 54, 26, 0.4, 0, Math.PI * 2);
    ctx.stroke();
    // Petals
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI * 2) / 8;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 86, cy - 42 + Math.sin(a) * 86, 46, 32, a, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Center
    ctx.beginPath();
    ctx.arc(cx, cy - 42, 48, 0, Math.PI * 2);
    ctx.stroke();
    // Smile
    ctx.beginPath();
    ctx.arc(cx - 16, cy - 52, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 16, cy - 52, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 36, 20, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (page === 'house') {
    // Ground
    ctx.beginPath();
    ctx.moveTo(40, cy + 150);
    ctx.lineTo(CANVAS_W - 40, cy + 150);
    ctx.stroke();
    // Base
    ctx.beginPath();
    ctx.rect(cx - 140, cy - 10, 280, 160);
    ctx.stroke();
    // Roof
    ctx.beginPath();
    ctx.moveTo(cx - 175, cy - 10);
    ctx.lineTo(cx, cy - 150);
    ctx.lineTo(cx + 175, cy - 10);
    ctx.closePath();
    ctx.stroke();
    // Chimney
    ctx.beginPath();
    ctx.rect(cx + 68, cy - 132, 38, 66);
    ctx.stroke();
    // Door
    ctx.beginPath();
    ctx.roundRect(cx - 32, cy + 52, 64, 98, [26, 26, 0, 0]);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 102, 6, 0, Math.PI * 2);
    ctx.stroke();
    // Windows
    [cx - 112, cx + 52].forEach((wx) => {
      ctx.beginPath();
      ctx.rect(wx, cy + 28, 56, 56);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + 28, cy + 28);
      ctx.lineTo(wx + 28, cy + 84);
      ctx.moveTo(wx, cy + 56);
      ctx.lineTo(wx + 56, cy + 56);
      ctx.stroke();
    });
    // Sun & cloud
    ctx.beginPath();
    ctx.arc(100, 86, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(520, 96, 54, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (page === 'rocket') {
    // Rocket body
    ctx.beginPath();
    ctx.ellipse(cx, cy - 10, 68, 152, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Nose cone line
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 95);
    ctx.lineTo(cx + 56, cy - 95);
    ctx.stroke();
    // Windows
    ctx.beginPath();
    ctx.arc(cx, cy - 30, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 44, 22, 0, Math.PI * 2);
    ctx.stroke();
    // Fins
    ctx.beginPath();
    ctx.moveTo(cx - 64, cy + 52);
    ctx.lineTo(cx - 132, cy + 148);
    ctx.lineTo(cx - 48, cy + 122);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 64, cy + 52);
    ctx.lineTo(cx + 132, cy + 148);
    ctx.lineTo(cx + 48, cy + 122);
    ctx.closePath();
    ctx.stroke();
    // Flame
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 138);
    ctx.quadraticCurveTo(cx, cy + 235, cx + 38, cy + 138);
    ctx.closePath();
    ctx.stroke();
    // Stars & planet
    ctx.beginPath();
    ctx.arc(118, 118, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(118, 118, 68, 14, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    [
      [510, 96],
      [540, 220],
      [110, 330],
    ].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 22, 0, Math.PI * 2);
      ctx.stroke();
    });
  } else if (page === 'rainbow') {
    // 6 rainbow bands
    for (let i = 0; i < 6; i += 1) {
      const r = 240 - i * 32;
      ctx.beginPath();
      ctx.arc(cx, cy + 115, r, Math.PI, 0);
      ctx.stroke();
    }
    // Base line
    ctx.beginPath();
    ctx.moveTo(cx - 240, cy + 115);
    ctx.lineTo(cx + 240, cy + 115);
    ctx.stroke();
    // Fluffy clouds at both ends
    [
      [cx - 210, cy + 120],
      [cx + 210, cy + 120],
    ].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.ellipse(bx, by, 72, 40, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx - 36, by - 16, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx + 26, by - 18, 30, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Sun
    ctx.beginPath();
    ctx.arc(cx, cy + 100, 34, Math.PI, 0);
    ctx.stroke();
  }

  ctx.restore();
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  kind: StampKind,
  x: number,
  y: number,
  color: string,
  size: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;

  if (kind === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? size : size * 0.45;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'heart') {
    const s = size * 0.06;
    ctx.beginPath();
    ctx.moveTo(0, 6 * s);
    ctx.bezierCurveTo(-18 * s, -8 * s, -18 * s, -22 * s, 0, -10 * s);
    ctx.bezierCurveTo(18 * s, -22 * s, 18 * s, -8 * s, 0, 6 * s);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'flower') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * size * 0.48, Math.sin(a) * size * 0.48, size * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'sun') {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.65, Math.sin(a) * size * 0.65);
      ctx.lineTo(Math.cos(a) * size * 0.98, Math.sin(a) * size * 0.98);
      ctx.stroke();
    }
  } else if (kind === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-size * 0.78, size * 0.5);
    ctx.lineTo(-size * 0.9, -size * 0.42);
    ctx.lineTo(-size * 0.3, size * 0.08);
    ctx.lineTo(0, -size * 0.65);
    ctx.lineTo(size * 0.3, size * 0.08);
    ctx.lineTo(size * 0.9, -size * 0.42);
    ctx.lineTo(size * 0.78, size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function floodFillCanvas(
  paintCanvas: HTMLCanvasElement,
  outlineCanvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  hexColor: string,
): boolean {
  const w = paintCanvas.width;
  const h = paintCanvas.height;
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(startX)));
  const y0 = Math.max(0, Math.min(h - 1, Math.floor(startY)));

  const pCtx = paintCanvas.getContext('2d');
  const oCtx = outlineCanvas.getContext('2d');
  if (!pCtx || !oCtx) return false;

  const paintImg = pCtx.getImageData(0, 0, w, h);
  const outImg = oCtx.getImageData(0, 0, w, h);
  const pData = paintImg.data;
  const oData = outImg.data;

  const startIdx = (y0 * w + x0) * 4;
  // Don't fill directly on top of a black outline pixel
  if (oData[startIdx + 3] > 90) return false;

  const [fillR, fillG, fillB] = hexToRgb(hexColor);
  const targetR = pData[startIdx];
  const targetG = pData[startIdx + 1];
  const targetB = pData[startIdx + 2];

  if (
    Math.abs(targetR - fillR) < 6 &&
    Math.abs(targetG - fillG) < 6 &&
    Math.abs(targetB - fillB) < 6
  ) {
    return false;
  }

  const visited = new Uint8Array(w * h);
  const stack: number[] = [x0, y0];
  const tol = 46;

  while (stack.length > 0) {
    const cy = stack.pop()!;
    const cx = stack.pop()!;
    if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
    const pos = cy * w + cx;
    if (visited[pos]) continue;
    visited[pos] = 1;

    const i = pos * 4;
    // Stop cleanly at black outline boundary
    if (oData[i + 3] > 80) continue;

    if (
      Math.abs(pData[i] - targetR) > tol ||
      Math.abs(pData[i + 1] - targetG) > tol ||
      Math.abs(pData[i + 2] - targetB) > tol
    ) {
      continue;
    }

    pData[i] = fillR;
    pData[i + 1] = fillG;
    pData[i + 2] = fillB;
    pData[i + 3] = 255;

    stack.push(cx + 1, cy, cx - 1, cy, cx, cy + 1, cx, cy - 1);
  }

  pCtx.putImageData(paintImg, 0, 0);
  return true;
}

interface ColoringGameProps {
  muted: boolean;
  defaultPage?: ColoringPageId;
  onPraise?: (text: string, big?: boolean) => void;
}

export function ColoringGame({
  muted,
  defaultPage = 'strawberry',
  onPraise,
}: ColoringGameProps) {
  const [page, setPage] = useState<ColoringPageId>(defaultPage);
  const [tool, setTool] = useState<DrawTool>('bucket');
  const [color, setColor] = useState<string>('#EF4444');
  const [brushSize, setBrushSize] = useState<number>(16);
  const [stampKind, setStampKind] = useState<StampKind>('star');
  const [canUndo, setCanUndo] = useState(false);

  const paintRef = useRef<HTMLCanvasElement>(null);
  const outlineRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const actionCountRef = useRef(0);

  const triggerPraise = useCallback(
    (big = false) => {
      playPraiseChime(muted, big);
      onPraise?.(pickPraise(big ? 'win' : 'coloring'), big);
    },
    [muted, onPraise],
  );

  const resetWhiteCanvas = useCallback(() => {
    const pCanvas = paintRef.current;
    if (!pCanvas) return;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    undoStackRef.current = [];
    setCanUndo(false);
  }, []);

  useEffect(() => {
    resetWhiteCanvas();
    const oCanvas = outlineRef.current;
    if (!oCanvas) return;
    const oCtx = oCanvas.getContext('2d');
    if (!oCtx) return;
    drawPageOutline(oCtx, page);
    if (page === 'blank') {
      setTool('brush');
    }
  }, [page, resetWhiteCanvas]);

  const pushUndo = useCallback(() => {
    const pCanvas = paintRef.current;
    if (!pCanvas) return;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    undoStackRef.current.push(snap);
    if (undoStackRef.current.length > 20) {
      undoStackRef.current.shift();
    }
    setCanUndo(true);
  }, []);

  const handleUndo = () => {
    const pCanvas = paintRef.current;
    if (!pCanvas || undoStackRef.current.length === 0) return;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;
    const prev = undoStackRef.current.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
    setCanUndo(undoStackRef.current.length > 0);
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = paintRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pCanvas = paintRef.current;
    const oCanvas = outlineRef.current;
    if (!pCanvas || !oCanvas) return;
    const pt = getCanvasPoint(e);

    if (tool === 'bucket') {
      pushUndo();
      const filled = floodFillCanvas(pCanvas, oCanvas, pt.x, pt.y, color);
      if (filled) {
        actionCountRef.current += 1;
        triggerPraise(actionCountRef.current % 4 === 0);
      }
      return;
    }

    if (tool === 'stamp') {
      pushUndo();
      const ctx = pCanvas.getContext('2d');
      if (ctx) {
        drawStamp(ctx, stampKind, pt.x, pt.y, color, Math.max(20, brushSize * 1.6));
        actionCountRef.current += 1;
        triggerPraise(false);
      }
      return;
    }

    pushUndo();
    drawingRef.current = true;
    lastPtRef.current = pt;
    e.currentTarget.setPointerCapture(e.pointerId);

    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = tool === 'eraser' ? '#FFFFFF' : color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pCanvas = paintRef.current;
    if (!pCanvas) return;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;

    const pt = getCanvasPoint(e);
    const prev = lastPtRef.current ?? pt;
    ctx.save();
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    actionCountRef.current += 1;
    if (actionCountRef.current % 2 === 0) {
      triggerPraise(actionCountRef.current % 6 === 0);
    }
  };

  const handleDownload = () => {
    const pCanvas = paintRef.current;
    const oCanvas = outlineRef.current;
    if (!pCanvas || !oCanvas) return;
    const merged = document.createElement('canvas');
    merged.width = CANVAS_W;
    merged.height = CANVAS_H;
    const mCtx = merged.getContext('2d');
    if (!mCtx) return;
    mCtx.drawImage(pCanvas, 0, 0);
    mCtx.drawImage(oCanvas, 0, 0);
    const link = document.createElement('a');
    link.download = `guddusi-boyama-${page}.png`;
    link.href = merged.toDataURL('image/png');
    link.click();
    triggerPraise(true);
  };

  return (
    <div className="flex w-full max-w-[680px] flex-col items-center gap-3">
      {/* Page selector */}
      <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
        {PAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPage(p.id)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
              page === p.id
                ? 'scale-105 border-amber-300 bg-amber-400 text-slate-950 shadow-md'
                : 'border-white/20 bg-white/10 text-white/90 hover:bg-white/20'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Dual-layer Canvas */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-4 border-white/80 bg-white shadow-2xl">
        <canvas
          ref={paintRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="h-full w-full touch-none cursor-crosshair"
        />
        <canvas
          ref={outlineRef}
          width={CANVAS_W}
          height={CANVAS_H}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>

      {/* Color Palette */}
      <div className="flex w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-black/25 p-2.5 backdrop-blur-sm">
        {COLORS.map((hex) => {
          const active = color === hex && tool !== 'eraser';
          return (
            <button
              key={hex}
              type="button"
              aria-label={`Renk ${hex}`}
              onClick={() => {
                setColor(hex);
                if (tool === 'eraser') setTool('brush');
              }}
              style={{ backgroundColor: hex }}
              className={`h-8 w-8 rounded-full border-2 transition-transform sm:h-9 sm:w-9 ${
                active
                  ? 'scale-125 border-white shadow-lg ring-2 ring-amber-300'
                  : 'border-white/40 hover:scale-110'
              }`}
            />
          );
        })}
      </div>

      {/* Tools bar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/25 p-2.5 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTool('bucket')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
              tool === 'bucket'
                ? 'bg-pink-500 text-white'
                : 'bg-white/10 text-white/90 hover:bg-white/20'
            }`}
          >
            <PaintBucket className="h-4 w-4" />
            <span>Boya Kovası</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('brush')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
              tool === 'brush'
                ? 'bg-sky-500 text-white'
                : 'bg-white/10 text-white/90 hover:bg-white/20'
            }`}
          >
            <Paintbrush className="h-4 w-4" />
            <span>Fırça</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('stamp')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
              tool === 'stamp'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/10 text-white/90 hover:bg-white/20'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Çıkartma</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
              tool === 'eraser'
                ? 'bg-slate-200 text-slate-950'
                : 'bg-white/10 text-white/90 hover:bg-white/20'
            }`}
          >
            <Eraser className="h-4 w-4" />
            <span>Silgi</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Geri al"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetWhiteCanvas}
            aria-label="Temizle"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-rose-500/80"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-white transition-colors hover:bg-emerald-400"
          >
            <Download className="h-4 w-4" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      {/* Contextual sub-bar for brush size or stamp selector */}
      {(tool === 'brush' || tool === 'eraser') && (
        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/20 px-3 py-1.5 text-xs text-white">
          <span className="font-semibold opacity-80">Kalınlık:</span>
          {[8, 16, 26, 38].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setBrushSize(sz)}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                brushSize === sz
                  ? 'border-amber-300 bg-white/25'
                  : 'border-white/20 bg-white/10 hover:bg-white/20'
              }`}
            >
              <span
                style={{ width: Math.min(20, sz / 1.8), height: Math.min(20, sz / 1.8) }}
                className="rounded-full bg-white"
              />
            </button>
          ))}
        </div>
      )}

      {tool === 'stamp' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black/20 px-3 py-1.5 text-xs text-white">
          {STAMPS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStampKind(st.id)}
              className={`rounded-lg px-2.5 py-1 font-bold transition-colors ${
                stampKind === st.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
