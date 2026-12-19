export type ThreatLevel = 'safe' | 'warn' | 'danger';

export interface DeviceSnapshot {
  deviceId: string;
  os: string;
  browser: string;
  screen: string;
  language: string;
  timezone: string;
  cores: number | null;
  secureContext: boolean;
  fingerprintHash: string;
  collectedAt: number;
}

export interface TrustedDeviceRecord extends DeviceSnapshot {
  label: string;
  registeredAt: number;
  lastVerifiedAt: number;
  linkedEmail?: string;
}

export interface UrlScanResult {
  input: string;
  normalizedUrl: string;
  hostname: string;
  level: ThreatLevel;
  riskScore: number;
  summary: string;
  findings: string[];
  scannedAt: number;
}

export interface FileScanResult {
  name: string;
  size: number;
  mime: string;
  detectedType: string;
  sha256: string | null;
  level: ThreatLevel;
  riskScore: number;
  summary: string;
  findings: string[];
  scannedAt: number;
}

export interface SecurityEvent {
  id: string;
  timestamp: number;
  category: 'mode' | 'device' | 'url' | 'file' | 'chat';
  level: ThreatLevel;
  title: string;
  detail: string;
}

export interface SecurityState {
  enabled: boolean;
  autoScanChat: boolean;
  trustedDevice: TrustedDeviceRecord | null;
  events: SecurityEvent[];
}

const SECURITY_STORAGE_KEY = 'guddusi_security_v1';
const DEVICE_ID_STORAGE_KEY = 'guddusi_device_id_v1';
const MAX_EVENTS = 40;
const MAX_HASH_FILE_BYTES = 50 * 1024 * 1024; // 50 MB local limit

const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'msi', 'msp', 'bat', 'cmd', 'com', 'scr', 'pif', 'ps1', 'vbs', 'vbe',
  'js', 'jse', 'wsf', 'wsh', 'hta', 'jar', 'apk', 'dll', 'sys', 'reg', 'cpl',
  'dmg', 'pkg', 'app', 'sh', 'run', 'bin', 'deb', 'rpm', 'lnk', 'iso', 'img',
]);

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'rb.gy', 'is.gd', 'shorturl.at',
  'ow.ly', 'goo.gl', 'rebrand.ly', 'tiny.cc', 't.ly', 's.id',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'click', 'loan', 'zip', 'mov', 'icu', 'gq', 'tk', 'ml', 'cf',
  'ga', 'buzz', 'monster', 'cam', 'rest', 'work', 'support', 'quest', 'vip',
]);

const PHISHING_KEYWORDS = [
  'edevlet', 'e-devlet', 'turkiye-gov', 'ziraat', 'garanti', 'akbank', 'vakif',
  'halkbank', 'isbank', 'yapikredi', 'enpara', 'papara', 'ptt', 'kargo',
  'vergi', 'iban', 'odeme', 'sifre', 'dogrula', 'verify', 'login', 'signin',
  'account-check', 'security-alert', 'gmail-login', 'apple-id', 'paypal',
  'hediye', 'odul', 'bedava', 'bonus-kazan', 'ceza', 'icra',
];

const OFFICIAL_DOMAIN_ALLOWLIST = new Set([
  'turkiye.gov.tr', 'google.com', 'gmail.com', 'accounts.google.com',
  'youtube.com', 'wikipedia.org', 'tr.wikipedia.org', 'apple.com',
  'microsoft.com', 'github.com', 'ziraatbank.com.tr', 'garantibbva.com.tr',
  'akbank.com', 'isbank.com.tr', 'vakifbank.com.tr', 'halkbank.com.tr',
  'yapikredi.com.tr', 'ptt.gov.tr', 'papara.com',
]);

export const DEFAULT_SECURITY_STATE: SecurityState = {
  enabled: false,
  autoScanChat: true,
  trustedDevice: null,
  events: [],
};

function makeEventId(): string {
  return `sec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createSecurityEvent(
  category: SecurityEvent['category'],
  level: ThreatLevel,
  title: string,
  detail: string,
): SecurityEvent {
  return {
    id: makeEventId(),
    timestamp: Date.now(),
    category,
    level,
    title,
    detail,
  };
}

export function appendSecurityEvent(state: SecurityState, event: SecurityEvent): SecurityState {
  return {
    ...state,
    events: [event, ...state.events].slice(0, MAX_EVENTS),
  };
}

export function loadSecurityState(): SecurityState {
  try {
    const raw = localStorage.getItem(SECURITY_STORAGE_KEY);
    if (!raw) return DEFAULT_SECURITY_STATE;
    const parsed = JSON.parse(raw) as Partial<SecurityState>;
    const events = Array.isArray(parsed.events)
      ? parsed.events
          .filter((e): e is SecurityEvent => Boolean(e && typeof e === 'object' && typeof e.title === 'string'))
          .slice(0, MAX_EVENTS)
      : [];
    const trustedDevice =
      parsed.trustedDevice &&
      typeof parsed.trustedDevice === 'object' &&
      typeof parsed.trustedDevice.deviceId === 'string' &&
      typeof parsed.trustedDevice.fingerprintHash === 'string'
        ? parsed.trustedDevice
        : null;
    return {
      enabled: Boolean(parsed.enabled),
      autoScanChat: typeof parsed.autoScanChat === 'boolean' ? parsed.autoScanChat : true,
      trustedDevice,
      events,
    };
  } catch {
    return DEFAULT_SECURITY_STATE;
  }
}

export function saveSecurityState(state: SecurityState): void {
  try {
    localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^GD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(existing)) {
      return existing;
    }
  } catch {
    // ignore storage errors
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 8; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  const part1 = Array.from(bytes.slice(0, 4), (b) => alphabet[b % alphabet.length]).join('');
  const part2 = Array.from(bytes.slice(4, 8), (b) => alphabet[b % alphabet.length]).join('');
  const id = `GD-${part1}-${part2}`;
  try {
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
  return id;
}

function detectOs(ua: string): string {
  const navWithUAData = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = navWithUAData.userAgentData?.platform?.toLowerCase() ?? '';
  const source = `${platform} ${ua}`.toLowerCase();
  if (source.includes('android')) return 'Android';
  if (source.includes('iphone') || source.includes('ipad') || source.includes('ios')) return 'iOS';
  if (source.includes('windows')) return 'Windows';
  if (source.includes('mac os') || source.includes('macintosh') || source.includes('macos')) return 'macOS';
  if (source.includes('cros')) return 'ChromeOS';
  if (source.includes('linux')) return 'Linux';
  return 'Bilinmeyen Sistem';
}

function detectBrowser(ua: string): string {
  const lower = ua.toLowerCase();
  if (lower.includes('edg/')) return 'Microsoft Edge';
  if (lower.includes('opr/') || lower.includes('opera')) return 'Opera';
  if (lower.includes('samsungbrowser/')) return 'Samsung Internet';
  if (lower.includes('firefox/')) return 'Mozilla Firefox';
  if (lower.includes('chrome/') && !lower.includes('edg/')) return 'Google Chrome';
  if (lower.includes('safari/') && !lower.includes('chrome/')) return 'Safari';
  return 'Web Tarayıcı';
}

async function sha256Hex(input: string | ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buffer =
      typeof input === 'string' ? new TextEncoder().encode(input).buffer : input;
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback when SubtleCrypto is unavailable
  const text = typeof input === 'string' ? input : String(input.byteLength);
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function collectDeviceSnapshot(): Promise<DeviceSnapshot> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const os = detectOs(ua);
  const browser = detectBrowser(ua);
  const width = typeof window !== 'undefined' ? window.screen?.width ?? 0 : 0;
  const height = typeof window !== 'undefined' ? window.screen?.height ?? 0 : 0;
  const dpr = typeof window !== 'undefined' ? Math.round((window.devicePixelRatio || 1) * 100) / 100 : 1;
  const screen = `${width}×${height} (@${dpr}x)`;
  const language = typeof navigator !== 'undefined' ? navigator.language || 'tr-TR' : 'tr-TR';
  const timezone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul'
      : 'Europe/Istanbul';
  const cores =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : null;
  const secureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
  const deviceId = getOrCreateDeviceId();

  const fingerprintSeed = [
    deviceId,
    os,
    browser,
    screen,
    language,
    timezone,
    cores ?? 'n/a',
  ].join('|');

  const fingerprintHash = await sha256Hex(fingerprintSeed);

  return {
    deviceId,
    os,
    browser,
    screen,
    language,
    timezone,
    cores,
    secureContext,
    fingerprintHash,
    collectedAt: Date.now(),
  };
}

export function buildTrustedDevice(
  snapshot: DeviceSnapshot,
  label?: string,
  linkedEmail?: string,
): TrustedDeviceRecord {
  const now = Date.now();
  return {
    ...snapshot,
    label: label?.trim() || `${snapshot.os} · ${snapshot.browser}`,
    registeredAt: now,
    lastVerifiedAt: now,
    linkedEmail: linkedEmail?.trim() || undefined,
  };
}

function isOfficialDomainOrSubdomain(hostname: string): boolean {
  const host = hostname.toLowerCase();
  for (const allowed of OFFICIAL_DOMAIN_ALLOWLIST) {
    if (host === allowed || host.endsWith(`.${allowed}`)) return true;
  }
  return false;
}

function isIpv4OrIpv6Host(hostname: string): boolean {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return true;
  if (hostname.startsWith('[') && hostname.endsWith(']')) return true;
  return false;
}

function getFileExtension(filename: string): string {
  const base = filename.split('/').pop()?.split('\\').pop()?.split('?')[0]?.split('#')[0] ?? '';
  const idx = base.lastIndexOf('.');
  if (idx <= 0 || idx === base.length - 1) return '';
  return base.slice(idx + 1).toLowerCase();
}

function hasDoubleExtension(filename: string): boolean {
  const clean = filename.split('?')[0]?.split('#')[0] ?? '';
  const parts = clean.split('.').filter(Boolean);
  if (parts.length < 3) return false;
  const last = parts[parts.length - 1].toLowerCase();
  const prev = parts[parts.length - 2].toLowerCase();
  const docLike = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'txt', 'mp3', 'mp4']);
  return DANGEROUS_EXTENSIONS.has(last) && docLike.has(prev);
}

export function analyzeUrl(rawInput: string): UrlScanResult {
  const input = rawInput.trim();
  const findings: string[] = [];
  let riskScore = 0;

  const lower = input.toLowerCase();

  // Dangerous non-http schemes
  if (/^(javascript|vbscript|data|file):/i.test(lower)) {
    return {
      input,
      normalizedUrl: input,
      hostname: '-',
      level: 'danger',
      riskScore: 100,
      summary: 'Tehlikeli bağlantı şeması algılandı. Bu bağlantıyı kesinlikle açma.',
      findings: [
        'Bağlantı çalıştırılabilir veya veri enjekte eden riskli bir şema (javascript/data/vbscript/file) kullanıyor.',
      ],
      scannedAt: Date.now(),
    };
  }

  let normalizedUrl = input;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(normalizedUrl);
  } catch {
    return {
      input,
      normalizedUrl,
      hostname: '-',
      level: 'warn',
      riskScore: 45,
      summary: 'Geçerli bir bağlantı biçimi algılanamadı.',
      findings: ['Adres yapısı standart URL formatına uymuyor. Açmadan önce kontrol et.'],
      scannedAt: Date.now(),
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const tld = hostname.includes('.') ? hostname.split('.').pop() ?? '' : '';
  const pathExt = getFileExtension(parsed.pathname);
  const official = isOfficialDomainOrSubdomain(hostname);

  if (parsed.protocol === 'http:') {
    riskScore += 25;
    findings.push('Şifrelenmemiş (HTTP) bağlantı: bilgiler dışarıdan izlenebilir.');
  }

  if (parsed.username || parsed.password || input.includes('@')) {
    riskScore += 45;
    findings.push('Bağlantıda "@" veya gizli kullanıcı bilgisi var; gerçek site adresini gizlemek için kullanılabilir.');
  }

  if (isIpv4OrIpv6Host(hostname)) {
    riskScore += 40;
    findings.push('Alan adı yerine doğrudan IP adresi kullanılmış; oltalama ve zararlı sunucularda sık görülür.');
  }

  if (hostname.includes('xn--')) {
    riskScore += 45;
    findings.push('Benzer karakterli (Punycode / sahte alfabe) alan adı tespit edildi.');
  }

  if (URL_SHORTENERS.has(hostname)) {
    riskScore += 30;
    findings.push('Kısaltılmış bağlantı gerçek hedef adresi gizliyor; güvenilir kaynaktan gelmiyorsa açma.');
  }

  if (hasDoubleExtension(parsed.pathname)) {
    riskScore += 55;
    findings.push('Çift uzantılı dosya (ör. .pdf.exe) tespit edildi; yüksek zararlı yazılım riski taşır.');
  } else if (pathExt && DANGEROUS_EXTENSIONS.has(pathExt)) {
    riskScore += 45;
    findings.push(`Doğrudan çalıştırılabilir veya kurulum dosyası (.${pathExt}) bağlantısı içeriyor.`);
  }

  if (!official) {
    if (SUSPICIOUS_TLDS.has(tld)) {
      riskScore += 25;
      findings.push(`Riskli kabul edilen alan adı uzantısı (.${tld}) kullanılıyor.`);
    }

    const combined = `${hostname}${parsed.pathname}${parsed.search}`.toLowerCase();
    const matchedKeywords = PHISHING_KEYWORDS.filter((kw) => combined.includes(kw));
    if (matchedKeywords.length > 0) {
      const bump = matchedKeywords.length >= 2 ? 40 : 22;
      riskScore += bump;
      findings.push(
        `Oltalama amaçlı sitelerde sık görülen ifadeler tespit edildi (${matchedKeywords.slice(0, 3).join(', ')}).`,
      );
    }

    const dotCount = (hostname.match(/\./g) || []).length;
    if (dotCount >= 4) {
      riskScore += 20;
      findings.push('Çok fazla alt alan adı içeriyor; sahte alt sayfa yönlendirmesi olabilir.');
    }

    const hyphenCount = (hostname.match(/-/g) || []).length;
    if (hyphenCount >= 3) {
      riskScore += 15;
      findings.push('Alan adında olağan dışı sayıda tire (-) bulunuyor.');
    }
  }

  if (normalizedUrl.length > 180) {
    riskScore += 12;
    findings.push('Bağlantı adresi çok uzun; gerçek hedefi gizlemek için uzatılmış olabilir.');
  }

  riskScore = Math.min(100, riskScore);

  let level: ThreatLevel = 'safe';
  let summary = 'Yapısal kontrolde belirgin bir tehdit bulunmadı.';

  if (riskScore >= 50) {
    level = 'danger';
    summary = 'Yüksek riskli bağlantı algılandı! Bu adresi açmamanı öneririm.';
  } else if (riskScore >= 20) {
    level = 'warn';
    summary = 'Dikkatli ol: bu bağlantıda şüpheli işaretler var.';
  }

  if (findings.length === 0) {
    findings.push(
      official
        ? 'Bilinen resmi alan adı yapısıyla eşleşiyor ve güvenli HTTPS bağlantısı kullanıyor.'
        : 'HTTPS şifrelemesi ve temiz alan adı yapısı doğrulandı. Yine de tanımadığın kişilerden gelen bağlantılara dikkat et.',
    );
  }

  return {
    input,
    normalizedUrl,
    hostname,
    level,
    riskScore,
    summary,
    findings,
    scannedAt: Date.now(),
  };
}

export function scanChatMessageForThreats(text: string): UrlScanResult | null {
  const candidates = new Set<string>();

  const schemeMatches = text.match(/(?:https?|javascript|vbscript|data|file):[^\s<>"]+/gi) || [];
  schemeMatches.forEach((m) => candidates.add(m.replace(/[.,;!?)]+$/, '')));

  const wwwMatches = text.match(/\bwww\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"]*)?/gi) || [];
  wwwMatches.forEach((m) => candidates.add(m.replace(/[.,;!?)]+$/, '')));

  const bareRiskyMatches =
    text.match(
      /\b(?:bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd|shorturl\.at)\/[^\s<>"]+|\b[a-z0-9-]+\.(?:xyz|top|click|loan|zip|mov|icu|tk|ml|cf|ga|apk|exe|bat|scr)(?:\/[^\s<>"]*)?/gi,
    ) || [];
  bareRiskyMatches.forEach((m) => candidates.add(m.replace(/[.,;!?)]+$/, '')));

  let worst: UrlScanResult | null = null;
  for (const candidate of candidates) {
    const res = analyzeUrl(candidate);
    if (res.level === 'safe') continue;
    if (!worst || res.riskScore > worst.riskScore) {
      worst = res;
    }
  }
  return worst;
}

function detectMagicType(bytes: Uint8Array): { label: string; isExecutable: boolean; isScript: boolean; isArchive: boolean } {
  const hex = Array.from(bytes.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return { label: 'Windows çalıştırılabilir dosya (MZ/EXE/DLL)', isExecutable: true, isScript: false, isArchive: false };
  }
  if (hex.startsWith('7f454c46')) {
    return { label: 'Linux/Android ikili dosya (ELF)', isExecutable: true, isScript: false, isArchive: false };
  }
  if (hex.startsWith('cafebabe') || hex.startsWith('feedface') || hex.startsWith('feedfacf')) {
    return { label: 'macOS çalıştırılabilir dosya (Mach-O)', isExecutable: true, isScript: false, isArchive: false };
  }
  if (hex.startsWith('504b0304')) {
    return { label: 'ZIP tabanlı arşiv / APK / Ofis belgesi', isExecutable: false, isScript: false, isArchive: true };
  }
  if (hex.startsWith('52617221')) {
    return { label: 'RAR arşivi', isExecutable: false, isScript: false, isArchive: true };
  }
  if (hex.startsWith('25504446')) {
    return { label: 'PDF belgesi', isExecutable: false, isScript: false, isArchive: false };
  }
  if (hex.startsWith('89504e47')) {
    return { label: 'PNG görsel', isExecutable: false, isScript: false, isArchive: false };
  }
  if (hex.startsWith('ffd8ff')) {
    return { label: 'JPEG görsel', isExecutable: false, isScript: false, isArchive: false };
  }
  if (hex.startsWith('47494638')) {
    return { label: 'GIF görsel', isExecutable: false, isScript: false, isArchive: false };
  }

  const headText = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 64)).trimStart().toLowerCase();
  if (
    headText.startsWith('#!') ||
    headText.includes('<script') ||
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.includes('powershell')
  ) {
    return { label: 'Betik / HTML kaynak kodu', isExecutable: false, isScript: true, isArchive: false };
  }

  return { label: 'Standart veri / metin dosyası', isExecutable: false, isScript: false, isArchive: false };
}

export async function analyzeLocalFile(file: File): Promise<FileScanResult> {
  const findings: string[] = [];
  let riskScore = 0;
  const ext = getFileExtension(file.name);

  if (hasDoubleExtension(file.name)) {
    riskScore += 60;
    findings.push('Çift uzantı tespit edildi (ör. belge.pdf.exe). Dosya gizli bir program olabilir.');
  } else if (ext && DANGEROUS_EXTENSIONS.has(ext)) {
    riskScore += 45;
    findings.push(`Bu uzantı (.${ext}) cihazında kod çalıştırabilir veya yazılım kurabilir.`);
  }

  const headerSlice = await file.slice(0, 128).arrayBuffer();
  const magic = detectMagicType(new Uint8Array(headerSlice));

  const passiveMediaExts = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'txt', 'mp3', 'wav', 'mp4', 'csv']);
  if (magic.isExecutable && passiveMediaExts.has(ext)) {
    riskScore += 70;
    findings.push(`Kritik sahtecilik: dosya ".${ext}" görünse de gerçek içeriği çalıştırılabilir program!`);
  } else if (magic.isScript && passiveMediaExts.has(ext) && ext !== 'txt') {
    riskScore += 45;
    findings.push(`İçerik uyuşmazlığı: ".${ext}" dosyası betik veya HTML kodu içeriyor.`);
  } else if (magic.isArchive && ext === 'apk') {
    riskScore += 40;
    findings.push('Android uygulama paketi (APK): resmi mağaza dışından gelen APK dosyaları risklidir.');
  } else if (magic.isArchive && ['zip', 'rar', '7z'].includes(ext)) {
    riskScore += 15;
    findings.push('Arşiv dosyası: açmadan önce içindeki dosya uzantılarını kontrol et.');
  }

  if (file.size === 0) {
    riskScore += 10;
    findings.push('Dosya tamamen boş (0 bayt).');
  }

  let sha256: string | null = null;
  if (file.size <= MAX_HASH_FILE_BYTES) {
    try {
      const fullBuffer = await file.arrayBuffer();
      sha256 = await sha256Hex(fullBuffer);
    } catch {
      sha256 = null;
    }
  } else {
    findings.push('Dosya 50 MB üzerinde olduğu için SHA-256 özeti atlandı; başlık ve uzantı kontrolü tamamlandı.');
  }

  riskScore = Math.min(100, riskScore);

  let level: ThreatLevel = 'safe';
  let summary = 'Uzantı ve dosya başlığı kontrolünde şüpheli bir iz bulunmadı.';
  if (riskScore >= 50) {
    level = 'danger';
    summary = 'Yüksek riskli dosya! Kaynağından emin değilsen kesinlikle açma veya kurma.';
  } else if (riskScore >= 20) {
    level = 'warn';
    summary = 'Dikkat gerektiren dosya: açmadan önce kaynağını doğrula.';
  }

  if (findings.length === 0) {
    findings.push('Dosya tamamen cihazında incelendi ve dışarıya gönderilmedi.');
  }

  return {
    name: file.name,
    size: file.size,
    mime: file.type || 'Belirtilmemiş',
    detectedType: magic.label,
    sha256,
    level,
    riskScore,
    summary,
    findings,
    scannedAt: Date.now(),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatSecurityTime(ts: number): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}
