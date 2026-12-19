import type { ChatSession } from '../types';

export interface PersonalMemory {
  name: string;
  city: string;
  interests: string;
  preference: string;
}

const MEMORY_KEY = 'guddusi_personal_memory_v1';

export const EMPTY_MEMORY: PersonalMemory = {
  name: '',
  city: '',
  interests: '',
  preference: '',
};

export function loadPersonalMemory(): PersonalMemory {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    if (!raw) return EMPTY_MEMORY;
    const parsed = JSON.parse(raw) as Partial<PersonalMemory>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 60) : '',
      city: typeof parsed.city === 'string' ? parsed.city.slice(0, 60) : '',
      interests: typeof parsed.interests === 'string' ? parsed.interests.slice(0, 240) : '',
      preference: typeof parsed.preference === 'string' ? parsed.preference.slice(0, 240) : '',
    };
  } catch {
    return EMPTY_MEMORY;
  }
}

export function savePersonalMemory(mem: PersonalMemory): void {
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(mem));
  } catch {
    // ignore storage errors
  }
}

export function buildMemoryContextString(mem: PersonalMemory): string {
  const lines: string[] = [];
  if (mem.name.trim()) lines.push(`Kullanıcının adı: ${mem.name.trim()}`);
  if (mem.city.trim()) lines.push(`Yaşadığı şehir: ${mem.city.trim()}`);
  if (mem.interests.trim()) lines.push(`İlgi alanları: ${mem.interests.trim()}`);
  if (mem.preference.trim()) lines.push(`Özel tercih: ${mem.preference.trim()}`);
  return lines.join('\n');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyTitle(title: string): string {
  return (
    title
      .toLocaleLowerCase('tr-TR')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'guddusi-sohbet'
  );
}

export function exportSessionAsText(session: ChatSession): void {
  const header = `Guddusi Sohbet Dökümü: ${session.title}\nTarih: ${new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(session.updatedAt))}\n${'='.repeat(40)}\n\n`;

  const body = session.messages
    .map((m) => {
      const time = new Intl.DateTimeFormat('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(m.timestamp));
      const who = m.sender === 'user' ? 'Sen' : 'Guddusi';
      return `[${time}] ${who}:\n${m.text}\n`;
    })
    .join('\n');

  const blob = new Blob([header + body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugifyTitle(session.title)}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportSessionAsPrintableHtml(session: ChatSession): void {
  const items = session.messages
    .map((m) => {
      const time = new Intl.DateTimeFormat('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(m.timestamp));
      const who = m.sender === 'user' ? 'Sen' : 'Guddusi';
      const cls = m.sender === 'user' ? 'msg user' : 'msg bot';
      return `<div class="${cls}"><div class="meta">${who} · ${time}</div><div class="text">${escapeHtml(
        m.text,
      )}</div></div>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(session.title)} - Guddusi</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 760px; margin: 28px auto; padding: 0 20px; color: #0F172A; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    .sub { font-size: 12px; color: #64748B; margin-bottom: 24px; }
    .msg { padding: 12px 14px; border-radius: 12px; margin-bottom: 12px; page-break-inside: avoid; }
    .user { background: #E0E7FF; margin-left: 48px; }
    .bot { background: #F1F5F9; margin-right: 48px; }
    .meta { font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 4px; }
    .text { font-size: 14px; line-height: 1.55; white-space: pre-wrap; }
    .print-btn { margin-bottom: 18px; padding: 8px 14px; border: 1px solid #CBD5E1; border-radius: 8px; background: #fff; cursor: pointer; font-weight: 600; }
    @media print { .print-btn { display: none; } body { margin: 0; } }
  </style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">PDF Olarak Yazdır / Kaydet</button>
  <h1>${escapeHtml(session.title)}</h1>
  <div class="sub">Guddusi Sohbet Dökümü · ${new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(session.updatedAt))}</div>
  ${items}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugifyTitle(session.title)}-pdf-rapor.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildLocalSessionSummary(session: ChatSession): string {
  const userMsgs = session.messages.filter((m) => m.sender === 'user');
  const botMsgs = session.messages.filter((m) => m.sender === 'bot');
  if (userMsgs.length === 0) {
    return 'Bu sohbette henüz özetlenecek kullanıcı mesajı yok.';
  }
  const topics = userMsgs
    .slice(-5)
    .map((m) => `• ${m.text.length > 70 ? `${m.text.slice(0, 70).trim()}…` : m.text}`)
    .join('\n');
  return `Sohbet özeti (${userMsgs.length} mesajın, ${botMsgs.length} Guddusi yanıtı):\nSon konuşulan başlıklar:\n${topics}`;
}
