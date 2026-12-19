import QRCode from 'qrcode';
import { analyzeLocalFile, analyzeUrl, type ThreatLevel } from './security';

export type InputKind = 'url' | 'code' | 'extension' | 'file';
export type SplashStyle = 'dark' | 'gradient' | 'light' | 'none';

export interface SecurityStageResult {
  stage: number;
  title: string;
  status: 'passed' | 'warn' | 'blocked';
  detail: string;
  findings: string[];
}

export interface GeneratedPwaFile {
  path: string;
  mimeType: string;
  size: number;
  content: string | Uint8Array;
}

export interface ConversionResult {
  inputKind: InputKind;
  appName: string;
  shortName: string;
  themeColor: string;
  sourceLabel: string;
  overallLevel: ThreatLevel;
  riskScore: number;
  blocked: boolean;
  summary: string;
  stages: SecurityStageResult[];
  files: GeneratedPwaFile[];
  previewSrcDoc: string | null;
  iconDataUrl: string | null;
  qrCodeDataUrl: string | null;
  zipBytes: Uint8Array | null;
  zipFilename: string;
  htmlFilename: string;
  standaloneHtml: string | null;
}

interface CodePatternRule {
  id: string;
  regex: RegExp;
  score: number;
  label: string;
}

const HIGH_RISK_CODE_RULES: ReadonlyArray<CodePatternRule> = [
  {
    id: 'eval',
    regex: /\b(?:eval|setTimeout\s*\(\s*['"`]|setInterval\s*\(\s*['"`]|new\s+Function)\s*\(/i,
    score: 38,
    label: 'Dinamik kod çalıştırma (eval / new Function) tespit edildi.',
  },
  {
    id: 'shell',
    regex: /\b(?:child_process|execSync|spawnSync|os\.system|subprocess\.Popen|powershell|cmd\.exe|wscript\.shell)\b/i,
    score: 55,
    label: 'Sistem komutu çalıştırma girişimi tespit edildi.',
  },
  {
    id: 'destructive',
    regex: /\b(?:rm\s+-rf|del\s+\/f|format\s+c:|cipher\s+\/w|reg\s+delete)\b/i,
    score: 65,
    label: 'Yıkıcı dosya veya sistem silme komutu tespit edildi.',
  },
  {
    id: 'exfil_cookie',
    regex: /(?:document\.cookie[\s\S]{0,160}(?:fetch|XMLHttpRequest|sendBeacon|Image\s*\())|(?:(?:fetch|XMLHttpRequest|sendBeacon|Image\s*\()[\s\S]{0,160}document\.cookie)/i,
    score: 65,
    label: 'Çerez (cookie) bilgilerini dış sunucuya gönderme riski tespit edildi.',
  },
  {
    id: 'exfil_storage',
    regex: /(?:localStorage[\s\S]{0,160}(?:fetch|XMLHttpRequest|sendBeacon))|(?:(?:fetch|XMLHttpRequest|sendBeacon)[\s\S]{0,160}localStorage)/i,
    score: 52,
    label: 'Yerel depolama verilerini dışarı aktarma şüphesi tespit edildi.',
  },
  {
    id: 'keylogger',
    regex: /addEventListener\s*\(\s*['"]key(?:down|press|up)['"][\s\S]{0,180}(?:fetch|XMLHttpRequest|sendBeacon)/i,
    score: 60,
    label: 'Klavye girişlerini dinleyip dışarı gönderen (keylogger benzeri) yapı tespit edildi.',
  },
  {
    id: 'cryptominer',
    regex: /\b(?:coinhive|cryptonight|stratum\+tcp|monero\s*miner|webminer)\b/i,
    score: 70,
    label: 'Gizli kripto para madenciliği kalıbı tespit edildi.',
  },
  {
    id: 'obfuscated_exec',
    regex: /(?:atob|fromCharCode)\s*\([\s\S]{0,160}(?:eval|Function|innerHTML|document\.write)/i,
    score: 55,
    label: 'Şifrelenmiş/gizlenmiş (obfuscated) kod çalıştırma kalıbı tespit edildi.',
  },
];

const WARN_CODE_RULES: ReadonlyArray<CodePatternRule> = [
  {
    id: 'dom_html',
    regex: /\b(?:innerHTML|outerHTML|document\.write)\b/i,
    score: 18,
    label: 'Doğrudan HTML enjeksiyonu yapabilen komut (innerHTML / document.write) içeriyor.',
  },
  {
    id: 'cookie_access',
    regex: /\bdocument\.cookie\b/i,
    score: 18,
    label: 'Tarayıcı çerezlerine erişim kodu içeriyor.',
  },
  {
    id: 'external_script',
    regex: /<script[^>]+src\s*=\s*['"]https?:\/\//i,
    score: 16,
    label: 'Dış kaynaktan JavaScript dosyası yüklüyor.',
  },
  {
    id: 'http_insecure',
    regex: /['"]http:\/\/(?!localhost|127\.0\.0\.1)[^'"]+/i,
    score: 15,
    label: 'Şifrelenmemiş (HTTP) dış bağlantı içeriyor.',
  },
  {
    id: 'sensitive_api',
    regex: /navigator\.(?:geolocation|mediaDevices|clipboard)/i,
    score: 10,
    label: 'Konum, kamera/mikrofon veya pano izni isteyen kod içeriyor.',
  },
  {
    id: 'iframe_embed',
    regex: /<iframe\b/i,
    score: 12,
    label: 'Harici çerçeve (iframe) gömme etiketi içeriyor.',
  },
  {
    id: 'danger_href',
    regex: /(?:href|src)\s*=\s*['"]\s*(?:javascript|vbscript|data:text\/html):/i,
    score: 35,
    label: 'Riskli javascript:/data: bağlantısı içeriyor.',
  },
];

const RISKY_EXTENSION_PERMISSIONS = new Map<string, { score: number; note: string }>([
  ['<all_urls>', { score: 35, note: 'Tüm web sitelerini okuma ve değiştirme izni (<all_urls>).' }],
  ['http://*/*', { score: 30, note: 'Tüm HTTP sitelere tam erişim izni.' }],
  ['https://*/*', { score: 30, note: 'Tüm HTTPS sitelere tam erişim izni.' }],
  ['*://*/*', { score: 35, note: 'Tüm web sitelerine tam erişim izni.' }],
  ['cookies', { score: 30, note: 'Tarayıcı çerezlerini ve oturum bilgilerini okuma izni (cookies).' }],
  ['webrequestblocking', { score: 28, note: 'Ağ isteklerini değiştirme/engelleme izni (webRequestBlocking).' }],
  ['debugger', { score: 45, note: 'Tarayıcı hata ayıklayıcı izni (debugger) — yüksek yetki.' }],
  ['history', { score: 22, note: 'Tarama geçmişini okuma izni (history).' }],
  ['clipboardread', { score: 22, note: 'Kopyalanan pano içeriklerini okuma izni (clipboardRead).' }],
  ['management', { score: 25, note: 'Diğer uzantıları yönetme izni (management).' }],
  ['nativeMessaging', { score: 40, note: 'Bilgisayardaki yerel programlarla konuşma izni (nativeMessaging).' }],
  ['tabs', { score: 10, note: 'Açık sekmelerin adreslerini okuma izni (tabs).' }],
]);

export function detectInputKind(raw: string): InputKind {
  const trimmed = raw.trim();
  if (/^(?:https?|javascript|vbscript|data|file):\/\//i.test(trimmed) || /^(?:javascript|vbscript|data):/i.test(trimmed)) {
    return 'url';
  }
  if (/^www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+/i.test(trimmed) && !/\s/.test(trimmed)) {
    return 'url';
  }
  if (
    /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s]*)?$/i.test(trimmed) &&
    !trimmed.includes('\n') &&
    !/[;{}<>]/.test(trimmed)
  ) {
    return 'url';
  }
  if (trimmed.startsWith('{') && /"manifest_version"\s*:/.test(trimmed)) {
    return 'extension';
  }
  return 'code';
}

export function detectAppBuilderIntent(raw: string): string | null {
  const lower = raw.toLocaleLowerCase('tr-TR');
  const asksConvert =
    /(?:uygulamaya\s*çevir|uygulama\s*yap|telefon\s*uygulaması|apk\s*yap|pwa\s*yap|uzantıyı\s*çevir|kodu\s*uygulama|uygulama\s*dönüştür|dönüştürücü)/.test(
      lower,
    );
  const looksLikeCode =
    /<!doctype\s+html|<html[\s>]|<script[\s>]|"manifest_version"\s*:/.test(lower);
  if (asksConvert || looksLikeCode) {
    return raw.trim();
  }
  return null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFileSlug(name: string): string {
  const cleaned = name
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned.slice(0, 32) || 'guddusi-uygulama';
}

function deriveAppName(raw: string, kind: InputKind, fallbackFileName?: string): string {
  if (kind === 'url') {
    try {
      const normalized = /^[a-z]+:/i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
      const host = new URL(normalized).hostname.replace(/^www\./, '');
      const main = host.split('.')[0] || 'Uygulama';
      return main.charAt(0).toLocaleUpperCase('tr-TR') + main.slice(1);
    } catch {
      return 'Web Uygulaması';
    }
  }
  if (kind === 'extension') {
    try {
      const parsed = JSON.parse(raw) as { name?: unknown };
      if (typeof parsed.name === 'string' && parsed.name.trim()) {
        return parsed.name.trim().slice(0, 32);
      }
    } catch {
      // ignore
    }
    return 'Uzantı Uygulaması';
  }
  if (kind === 'file' && fallbackFileName) {
    const base = fallbackFileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    return base ? base.slice(0, 32) : 'Mobil Uygulama';
  }
  const titleMatch = raw.match(/<title[^>]*>([^<]{1,40})<\/title>/i);
  if (titleMatch?.[1]?.trim()) {
    return titleMatch[1].trim();
  }
  return 'Benim Uygulamam';
}

function scanCodeContent(code: string): { score: number; high: string[]; warns: string[] } {
  let score = 0;
  const high: string[] = [];
  const warns: string[] = [];

  for (const rule of HIGH_RISK_CODE_RULES) {
    if (rule.regex.test(code)) {
      score += rule.score;
      high.push(rule.label);
    }
  }
  for (const rule of WARN_CODE_RULES) {
    if (rule.regex.test(code)) {
      score += rule.score;
      warns.push(rule.label);
    }
  }

  return { score: Math.min(100, score), high, warns };
}

function auditExtensionManifest(raw: string): {
  score: number;
  name?: string;
  version?: string;
  description?: string;
  permissions: string[];
  findings: string[];
} {
  const findings: string[] = [];
  let score = 0;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {
      score: 30,
      permissions: [],
      findings: ['manifest.json geçerli bir JSON biçiminde değil.'],
    };
  }

  const permList: string[] = [];
  if (Array.isArray(parsed.permissions)) {
    parsed.permissions.forEach((p) => {
      if (typeof p === 'string') permList.push(p);
    });
  }
  if (Array.isArray(parsed.host_permissions)) {
    parsed.host_permissions.forEach((p) => {
      if (typeof p === 'string') permList.push(p);
    });
  }

  for (const perm of permList) {
    const key = perm.toLowerCase();
    const match = RISKY_EXTENSION_PERMISSIONS.get(perm) ?? RISKY_EXTENSION_PERMISSIONS.get(key);
    if (match) {
      score += match.score;
      findings.push(match.note);
    }
  }

  if (parsed.content_security_policy === undefined) {
    score += 5;
    findings.push('Açık bir Content-Security-Policy (CSP) tanımı yok; sıkı koruma otomatik eklenecek.');
  }

  return {
    score: Math.min(100, score),
    name: typeof parsed.name === 'string' ? parsed.name : undefined,
    version: typeof parsed.version === 'string' ? parsed.version : undefined,
    description: typeof parsed.description === 'string' ? parsed.description : undefined,
    permissions: permList,
    findings,
  };
}

function createRoundedCanvasBytes(canvas: HTMLCanvasElement): {
  dataUrl: string;
  bytes: Uint8Array;
} {
  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { dataUrl, bytes };
}

function drawRoundedRectClip(ctx: CanvasRenderingContext2D, size: number) {
  const r = Math.round(size * 0.22);
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(size - r, 0);
  ctx.quadraticCurveTo(size, 0, size, r);
  ctx.lineTo(size, size - r);
  ctx.quadraticCurveTo(size, size, size - r, size);
  ctx.lineTo(r, size);
  ctx.quadraticCurveTo(0, size, 0, size - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.clip();
}

async function createAppIconPng(
  appName: string,
  themeColor: string,
  size: number,
  customIconDataUrl?: string,
): Promise<{ dataUrl: string; bytes: Uint8Array } | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  drawRoundedRectClip(ctx, size);

  if (customIconDataUrl && /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(customIconDataUrl)) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('icon load failed'));
        el.src = customIconDataUrl;
      });
      const scale = Math.max(size / img.width, size / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
      return createRoundedCanvasBytes(canvas);
    } catch {
      // Fall back to generated monogram icon below
    }
  }

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, themeColor);
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const initial = (appName.trim().charAt(0) || 'G').toLocaleUpperCase('tr-TR');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(size * 0.48)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initial, size / 2, size / 2 + size * 0.03);

  return createRoundedCanvasBytes(canvas);
}

function injectSplashOverlay(html: string, appName: string, themeColor: string, style: SplashStyle): string {
  if (style === 'none') return html;
  const escName = escapeHtml(appName);
  const escColor = escapeHtml(themeColor);
  const bg =
    style === 'dark'
      ? '#09090B'
      : style === 'light'
        ? '#F8FAFC'
        : `linear-gradient(135deg, ${escColor} 0%, #0F172A 100%)`;
  const fg = style === 'light' ? '#0F172A' : '#FFFFFF';
  const snippet = `\n<div id="g-splash" style="position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:${bg};color:${fg};font-family:system-ui,sans-serif;transition:opacity 0.45s ease;"><div style="width:68px;height:68px;border-radius:18px;background:${escColor};color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700;box-shadow:0 12px 30px rgba(0,0,0,0.28);">${escapeHtml((appName.charAt(0) || 'U').toLocaleUpperCase('tr-TR'))}</div><strong style="font-size:18px;letter-spacing:-0.01em;">${escName}</strong></div><script>setTimeout(function(){var s=document.getElementById('g-splash');if(s){s.style.opacity='0';setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s);},480);}},900);</script>\n`;
  if (/<body[^>]*>/i.test(html)) {
    return html.replace(/<body[^>]*>/i, (m) => `${m}${snippet}`);
  }
  return html;
}

function buildUrlLauncherHtml(appName: string, safeUrl: string, themeColor: string): string {
  const escName = escapeHtml(appName);
  const escUrl = escapeHtml(safeUrl);
  const escColor = escapeHtml(themeColor);
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />
  <meta name="theme-color" content="${escColor}" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="${escName}" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self' https:; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; frame-src https:;" />
  <link rel="manifest" href="./manifest.json" />
  <link rel="icon" type="image/png" href="./icon-192.png" />
  <link rel="apple-touch-icon" href="./icon-192.png" />
  <title>${escName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #0F172A;
      color: #F8FAFC;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      text-align: center;
    }
    .card {
      width: 100%;
      max-width: 380px;
      background: #1E293B;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 24px;
      padding: 28px 22px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.35);
    }
    .badge {
      width: 72px; height: 72px; border-radius: 18px;
      background: linear-gradient(135deg, ${escColor}, #0F172A);
      margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;
      font-size: 32px; font-weight: 700; color: #fff;
    }
    h1 { font-size: 20px; margin-bottom: 8px; }
    p { font-size: 13px; color: #CBD5E1; line-height: 1.5; margin-bottom: 18px; word-break: break-word; }
    a.btn {
      display: block; width: 100%; padding: 13px 18px; border-radius: 14px;
      background: ${escColor}; color: #fff; text-decoration: none; font-weight: 600; font-size: 15px;
    }
    .note { margin-top: 14px; font-size: 11px; color: #94A3B8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${escapeHtml((appName.charAt(0) || 'U').toLocaleUpperCase('tr-TR'))}</div>
    <h1>${escName}</h1>
    <p>Bu uygulama güvenli bağlantı kontrolünden geçirildi.<br /><strong>${escUrl}</strong></p>
    <a class="btn" href="${escUrl}" rel="noopener noreferrer">Uygulamayı Aç</a>
    <p class="note">Ana ekrana eklemek için tarayıcı menüsünden "Ana Ekrana Ekle" seçeneğini kullan.</p>
  </div>
  <script>if ('serviceWorker' in navigator) { navigator.serviceWorker.register('./sw.js').catch(function(){}); }</script>
</body>
</html>`;
}

function buildWrappedCodeHtml(appName: string, rawCode: string, themeColor: string, isPreview: boolean): string {
  const escName = escapeHtml(appName);
  const escColor = escapeHtml(themeColor);
  const hasFullHtml = /<!doctype\s+html|<html[\s>]/i.test(rawCode);
  const looksLikeJsOnly =
    !hasFullHtml && !/<[a-z][a-z0-9]*[\s>]/i.test(rawCode) && /(?:function|const|let|var|=>|console\.)/.test(rawCode);
  const bodySnippet = looksLikeJsOnly
    ? `<main style="padding:20px;font-family:system-ui,sans-serif"><h1>${escName}</h1><div id="app"></div></main><script>${rawCode.replace(/<\/script/gi, '<\\/script')}</script>`
    : rawCode;

  const csp = isPreview
    ? "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: https:; font-src data: https:;"
    : "default-src 'self' https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline'; img-src 'self' data: https:;";

  const pwaHead = isPreview
    ? ''
    : `
  <meta name="theme-color" content="${escColor}" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="${escName}" />
  <link rel="manifest" href="./manifest.json" />
  <link rel="icon" type="image/png" href="./icon-192.png" />
  <link rel="apple-touch-icon" href="./icon-192.png" />`;

  const swScript = isPreview
    ? ''
    : `<script>if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(function(){});}</script>`;

  if (hasFullHtml) {
    // Inject mobile viewport & CSP cleanly inside <head> if present
    let wrapped = bodySnippet;
    const injection = `\n  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />\n  <meta http-equiv="Content-Security-Policy" content="${csp}" />${pwaHead}\n`;
    if (/<head[^>]*>/i.test(wrapped)) {
      wrapped = wrapped.replace(/<head[^>]*>/i, (m) => `${m}${injection}`);
    } else {
      wrapped = `<head>${injection}</head>${wrapped}`;
    }
    if (swScript && /<\/body>/i.test(wrapped)) {
      wrapped = wrapped.replace(/<\/body>/i, `${swScript}\n</body>`);
    }
    return wrapped;
  }

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />${pwaHead}
  <title>${escName}</title>
  <style>
    html, body { margin: 0; padding: 0; min-height: 100dvh; font-family: system-ui, -apple-system, sans-serif; background: #F8FAFC; color: #0F172A; }
    .g-bar { position: sticky; top: 0; z-index: 10; padding: 12px 16px; background: ${escColor}; color: #fff; font-weight: 700; font-size: 15px; }
    .g-content { padding: 16px; }
  </style>
</head>
<body>
  <header class="g-bar">${escName}</header>
  <div class="g-content">
    ${bodySnippet}
  </div>
  ${swScript}
</body>
</html>`;
}

function buildExtensionCardHtml(
  appName: string,
  description: string,
  permissions: string[],
  themeColor: string,
): string {
  const escName = escapeHtml(appName);
  const escDesc = escapeHtml(description || 'Güvenlik taramasından geçirilmiş mobil uzantı paketi.');
  const escColor = escapeHtml(themeColor);
  const permsHtml =
    permissions.length > 0
      ? permissions.map((p) => `<li>${escapeHtml(p)}</li>`).join('')
      : '<li>Ek özel izin talep edilmiyor.</li>';
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />
  <meta name="theme-color" content="${escColor}" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:;" />
  <link rel="manifest" href="./manifest.json" />
  <link rel="icon" type="image/png" href="./icon-192.png" />
  <title>${escName}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, sans-serif; background: #F8FAFC; color: #0F172A; min-height: 100dvh; }
    header { background: ${escColor}; color: #fff; padding: 20px 18px; }
    main { padding: 18px; max-width: 520px; margin: 0 auto; }
    .card { background: #fff; border: 1px solid #E2E8F0; border-radius: 16px; padding: 16px; margin-bottom: 14px; }
    h1 { margin: 0; font-size: 20px; }
    h2 { margin: 0 0 8px; font-size: 14px; color: #334155; }
    p { margin: 0; font-size: 13px; line-height: 1.5; color: #475569; }
    ul { margin: 0; padding-left: 18px; font-size: 13px; color: #334155; line-height: 1.6; }
  </style>
</head>
<body>
  <header><h1>${escName}</h1></header>
  <main>
    <div class="card"><h2>Özet</h2><p>${escDesc}</p></div>
    <div class="card"><h2>Denetlenen İzinler</h2><ul>${permsHtml}</ul></div>
    <div class="card"><p>Bu paket Guddusi güvenlik aşamalarından geçirilerek telefon web uygulaması (PWA) biçimine dönüştürüldü.</p></div>
  </main>
</body>
</html>`;
}

function buildManifestJson(appName: string, shortName: string, themeColor: string, description: string): string {
  return JSON.stringify(
    {
      name: appName,
      short_name: shortName,
      description,
      start_url: './index.html',
      display: 'standalone',
      display_override: ['standalone', 'minimal-ui'],
      prefer_related_applications: false,
      orientation: 'portrait',
      background_color: '#0F172A',
      theme_color: themeColor,
      lang: 'tr',
      icons: [
        { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
    null,
    2,
  );
}

function buildServiceWorkerJs(slug: string): string {
  return `const CACHE_NAME = '${slug}-v1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request)),
  );
});
`;
}

// Pure-TypeScript zero-dependency ZIP archive creator (STORE method 0, CRC32)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(files: GeneratedPwaFile[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path);
    const dataBytes =
      typeof file.content === 'string' ? encoder.encode(file.content) : file.content;
    const crc = crc32(dataBytes);

    const local = new Uint8Array(30 + nameBytes.length + dataBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    local.set(dataBytes, 30 + nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + end.length;
  const output = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(end, cursor);
  return output;
}

export async function runAppConversionPipeline(options: {
  rawInput?: string;
  file?: File;
  customName?: string;
  themeColor?: string;
  customIconDataUrl?: string;
  splashStyle?: SplashStyle;
}): Promise<ConversionResult> {
  const themeColor = options.themeColor || '#4F46E5';
  const splashStyle: SplashStyle = options.splashStyle ?? 'gradient';
  const rawInput = (options.rawInput ?? '').trim();
  const file = options.file;

  let inputKind: InputKind = file ? 'file' : detectInputKind(rawInput);
  let sourceLabel = file ? file.name : rawInput.slice(0, 64);
  let contentForScan = rawInput;
  let totalRisk = 0;
  const stages: SecurityStageResult[] = [];
  let extMeta: ReturnType<typeof auditExtensionManifest> | null = null;
  let normalizedUrl: string | null = null;

  // Stage 1: Type & Structure Detection
  if (file) {
    const isText = /\.(html?|js|mjs|css|json|txt|svg)$/i.test(file.name);
    if (isText && file.size <= 512 * 1024) {
      contentForScan = await file.text();
      if (/manifest\.json$/i.test(file.name) || /"manifest_version"\s*:/.test(contentForScan)) {
        inputKind = 'extension';
      }
    }
    stages.push({
      stage: 1,
      title: 'Tür ve Yapı Tespiti',
      status: 'passed',
      detail:
        inputKind === 'extension'
          ? `Tarayıcı uzantı manifesti algılandı (${file.name}).`
          : `Dosya yüklendi: ${file.name} (${file.size} bayt).`,
      findings: ['Dosya tamamen cihazında incelenir; hiçbir sunucuya yüklenmez.'],
    });
  } else {
    const kindLabels: Record<InputKind, string> = {
      url: 'Web bağlantısı (URL)',
      code: 'Yazılım / web kodu (HTML/CSS/JS)',
      extension: 'Tarayıcı uzantısı (manifest.json)',
      file: 'Dosya',
    };
    stages.push({
      stage: 1,
      title: 'Tür ve Yapı Tespiti',
      status: 'passed',
      detail: `Girdi türü: ${kindLabels[inputKind]}.`,
      findings: [`Boyut: ${rawInput.length} karakter.`],
    });
  }

  const appName = (options.customName?.trim() || deriveAppName(contentForScan, inputKind, file?.name)).slice(0, 36);
  const shortName = appName.slice(0, 12);
  const slug = sanitizeFileSlug(appName);

  // Stage 2: Malicious Pattern & Threat Scan
  const stage2Findings: string[] = [];
  let stage2Score = 0;

  if (file) {
    const fileScan = await analyzeLocalFile(file);
    stage2Score += fileScan.riskScore;
    stage2Findings.push(...fileScan.findings);
  }

  if (inputKind === 'url') {
    const urlScan = analyzeUrl(rawInput);
    normalizedUrl = urlScan.normalizedUrl;
    sourceLabel = urlScan.hostname !== '-' ? urlScan.hostname : rawInput;
    stage2Score = Math.max(stage2Score, urlScan.riskScore);
    stage2Findings.push(...urlScan.findings);
  } else if (contentForScan) {
    const codeScan = scanCodeContent(contentForScan);
    stage2Score = Math.max(stage2Score, codeScan.score);
    stage2Findings.push(...codeScan.high, ...codeScan.warns);
  }

  totalRisk = Math.max(totalRisk, stage2Score);
  stages.push({
    stage: 2,
    title: 'Zararlı Kalıp ve Kod Taraması',
    status: stage2Score >= 50 ? 'blocked' : stage2Score >= 20 ? 'warn' : 'passed',
    detail:
      stage2Score >= 50
        ? `Yüksek risk tespit edildi (${stage2Score}/100).`
        : stage2Score >= 20
          ? `Orta düzey uyarılar bulundu (${stage2Score}/100).`
          : 'Kritik zararlı yazılım veya enjeksiyon kalıbı bulunmadı.',
    findings: stage2Findings.length > 0 ? stage2Findings : ['Tehlikeli komut, sahte uzantı veya oltalama izine rastlanmadı.'],
  });

  // Stage 3: Privacy & Permissions Audit
  const stage3Findings: string[] = [];
  let stage3Score = 0;
  if (inputKind === 'extension' && contentForScan) {
    extMeta = auditExtensionManifest(contentForScan);
    stage3Score = extMeta.score;
    stage3Findings.push(...extMeta.findings);
  } else if (inputKind === 'url' && normalizedUrl?.startsWith('http://')) {
    stage3Score = 25;
    stage3Findings.push('Şifrelenmemiş HTTP bağlantısı; hassas veri girişi önerilmez.');
  } else if (/navigator\.geolocation|mediaDevices|clipboard/.test(contentForScan)) {
    stage3Score = 15;
    stage3Findings.push('Cihaz izinleri (konum, kamera, mikrofon veya pano) istenebilir.');
  } else {
    stage3Findings.push('Aşırı gizlilik veya izleme izni tespit edilmedi.');
  }

  totalRisk = Math.min(100, Math.max(totalRisk, stage3Score));
  stages.push({
    stage: 3,
    title: 'Gizlilik ve İzin Denetimi',
    status: stage3Score >= 50 ? 'blocked' : stage3Score >= 20 ? 'warn' : 'passed',
    detail:
      stage3Score >= 50
        ? 'Aşırı tehlikeli izin kombinasyonu tespit edildi.'
        : stage3Score >= 20
          ? 'İzinler dikkatle gözden geçirilmeli.'
          : 'Gizlilik ve izin kapsamı makul görünüyor.',
    findings: stage3Findings,
  });

  const blocked = totalRisk >= 50;

  if (blocked) {
    stages.push({
      stage: 4,
      title: 'Mobil Güvenli Sarmalama (CSP)',
      status: 'blocked',
      detail: 'Güvenlik eşiği aşıldığı için sarmalama durduruldu.',
      findings: ['Yüksek riskli bağlantılar, dosyalar veya kodlar telefon uygulamasına dönüştürülmez.'],
    });
    stages.push({
      stage: 5,
      title: 'Telefon Uygulaması (PWA) Paketleme',
      status: 'blocked',
      detail: 'Paket oluşturma güvenlik nedeniyle engellendi.',
      findings: ['İçeriği temizleyip veya güvenli bir kaynak seçip yeniden deneyebilirsin.'],
    });

    return {
      inputKind,
      appName,
      shortName,
      themeColor,
      sourceLabel,
      overallLevel: 'danger',
      riskScore: totalRisk,
      blocked: true,
      summary: 'Güvenlik aşamalarından geçemedi! Yüksek risk nedeniyle uygulama paketi oluşturulmadı.',
      stages,
      files: [],
      previewSrcDoc: null,
      iconDataUrl: null,
      qrCodeDataUrl: null,
      zipBytes: null,
      zipFilename: `${slug}-pwa.zip`,
      htmlFilename: `${slug}.html`,
      standaloneHtml: null,
    };
  }

  // Stage 4: Mobile Viewport & Sandboxed CSP Wrapper
  let finalHtml = '';
  let previewSrcDoc: string | null = null;
  if (inputKind === 'url' && normalizedUrl) {
    finalHtml = buildUrlLauncherHtml(appName, normalizedUrl, themeColor);
    previewSrcDoc = finalHtml;
  } else if (inputKind === 'extension') {
    finalHtml = buildExtensionCardHtml(
      extMeta?.name || appName,
      extMeta?.description || '',
      extMeta?.permissions || [],
      themeColor,
    );
    previewSrcDoc = finalHtml;
  } else {
    finalHtml = buildWrappedCodeHtml(appName, contentForScan || `<p>${escapeHtml(sourceLabel)}</p>`, themeColor, false);
    previewSrcDoc = buildWrappedCodeHtml(appName, contentForScan || `<p>${escapeHtml(sourceLabel)}</p>`, themeColor, true);
  }

  finalHtml = injectSplashOverlay(finalHtml, appName, themeColor, splashStyle);
  if (previewSrcDoc) {
    previewSrcDoc = injectSplashOverlay(previewSrcDoc, appName, themeColor, splashStyle);
  }

  stages.push({
    stage: 4,
    title: 'Mobil Güvenli Sarmalama (CSP)',
    status: totalRisk >= 20 ? 'warn' : 'passed',
    detail: 'Mobil ekran uyumu ve katı güvenlik politikası (CSP) eklendi.',
    findings: [
      'viewport-fit=cover ve ana ekran meta etiketleri tanımlandı.',
      'Önizleme izole (sandbox) alanda güvenli biçimde çalışır.',
    ],
  });

  // Stage 5: Real PWA Package Generation (manifest.json + sw.js + PNG icons + ZIP)
  const manifestJson = buildManifestJson(
    appName,
    shortName,
    themeColor,
    `Guddusi güvenlik taramasından geçirilerek oluşturulan ${appName} mobil web uygulaması.`,
  );
  const swJs = buildServiceWorkerJs(slug);
  const readmeText = `${appName} - Telefon Uygulaması (PWA) Paketi\n\nKurulum:\n1. Bu klasördeki dosyaları herhangi bir HTTPS web alanına veya yerel sunucuya yükle.\n2. Telefon tarayıcısından (Chrome / Safari) index.html adresini aç.\n3. Menüden "Ana Ekrana Ekle" (Add to Home Screen) seçeneğine dokun.\n\nNot: Bu paket güvenlik aşamalarından geçirilmiş kurulabilir PWA uygulamasıdır; imzalı mağaza (.apk/.ipa) ikilisi değildir.\n`;

  const files: GeneratedPwaFile[] = [
    { path: 'index.html', mimeType: 'text/html', size: finalHtml.length, content: finalHtml },
    { path: 'manifest.json', mimeType: 'application/json', size: manifestJson.length, content: manifestJson },
    { path: 'sw.js', mimeType: 'text/javascript', size: swJs.length, content: swJs },
    { path: 'KURULUM.txt', mimeType: 'text/plain', size: readmeText.length, content: readmeText },
  ];

  const icon192 = await createAppIconPng(appName, themeColor, 192, options.customIconDataUrl);
  const icon512 = await createAppIconPng(appName, themeColor, 512, options.customIconDataUrl);
  if (icon192) {
    files.push({ path: 'icon-192.png', mimeType: 'image/png', size: icon192.bytes.length, content: icon192.bytes });
  }
  if (icon512) {
    files.push({ path: 'icon-512.png', mimeType: 'image/png', size: icon512.bytes.length, content: icon512.bytes });
  }

  let qrCodeDataUrl: string | null = null;
  try {
    const qrPayload = normalizedUrl || `https://guddusi.app/${slug}`;
    qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 220,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });
  } catch {
    qrCodeDataUrl = null;
  }

  const zipBytes = buildZipArchive(files);
  const overallLevel: ThreatLevel = totalRisk >= 20 ? 'warn' : 'safe';

  stages.push({
    stage: 5,
    title: 'Telefon Uygulaması (PWA) Paketleme',
    status: 'passed',
    detail: `${files.length} dosyalı kurulabilir PWA paketi hazırlandı.`,
    findings: [
      'index.html, manifest.json, sw.js ve özel uygulama simgeleri oluşturuldu.',
      'Android ve iPhone ana ekranına eklenebilir ZIP paketi ve QR kodu indirmeye hazır.',
    ],
  });

  return {
    inputKind,
    appName,
    shortName,
    themeColor,
    sourceLabel,
    overallLevel,
    riskScore: totalRisk,
    blocked: false,
    summary:
      overallLevel === 'warn'
        ? 'Uyarılarla birlikte 5 güvenlik aşamasını geçti; telefon uygulaması (PWA) paketin hazır.'
        : '5 güvenlik aşamasını başarıyla geçti! Telefon uygulaması (PWA) paketin hazır.',
    stages,
    files,
    previewSrcDoc,
    iconDataUrl: icon192?.dataUrl ?? null,
    qrCodeDataUrl,
    zipBytes,
    zipFilename: `${slug}-pwa.zip`,
    htmlFilename: `${slug}.html`,
    standaloneHtml: finalHtml,
  };
}
