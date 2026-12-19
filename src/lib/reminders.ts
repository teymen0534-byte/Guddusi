export interface ReminderItem {
  id: string;
  text: string;
  dueAt: number;
  createdAt: number;
  fired: boolean;
}

const REMINDERS_KEY = 'guddusi_reminders_v1';

export function loadReminders(): ReminderItem[] {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ReminderItem =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as ReminderItem).id === 'string' &&
              typeof (item as ReminderItem).text === 'string' &&
              typeof (item as ReminderItem).dueAt === 'number',
          ),
      )
      .sort((a, b) => a.dueAt - b.dueAt);
  } catch {
    return [];
  }
}

export function saveReminders(items: ReminderItem[]): void {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // ignore storage errors
  }
}

export function createReminder(text: string, dueAt: number): ReminderItem {
  return {
    id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text: text.trim().slice(0, 140),
    dueAt,
    createdAt: Date.now(),
    fired: false,
  };
}

export function formatReminderTime(ts: number): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function playReminderChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.38);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // audio unavailable
  }
}

export function tryShowNotification(title: string, body: string): void {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/pwa-192x192.png' });
    }
  } catch {
    // ignore notification errors
  }
}

export async function requestReminderNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export type ReminderCommandResult =
  | { action: 'add'; text: string; dueAt: number; reply: string }
  | { action: 'list'; reply: string }
  | { action: 'delete'; index: number; reply: string };

export function parseReminderCommand(raw: string, existing: ReminderItem[]): ReminderCommandResult | null {
  const clean = raw.trim();
  const lower = clean.toLocaleLowerCase('tr-TR');

  // List reminders
  if (/^(hatırlatıcılarım|hatırlatmalarım|alarmlarım|hatırlatıcıları\s+göster)$/.test(lower.replace(/[?!.]/g, ''))) {
    const active = existing.filter((r) => !r.fired);
    if (active.length === 0) {
      return {
        action: 'list',
        reply: 'Şu an aktif bir hatırlatıcın yok abi. İstersen "10 dakika sonra su iç hatırlat" yazabilirsin.',
      };
    }
    const listText = active
      .map((r, i) => `${i + 1}. ${r.text} (${formatReminderTime(r.dueAt)})`)
      .join('\n');
    return { action: 'list', reply: `Aktif hatırlatıcıların:\n${listText}` };
  }

  // Delete reminder by index
  const delMatch = lower.match(/^(?:hatırlatıcı|hatırlatma|alarm)\s+sil\s+(\d+)$/);
  if (delMatch) {
    const idx = Number(delMatch[1]) - 1;
    const active = existing.filter((r) => !r.fired);
    if (idx >= 0 && idx < active.length) {
      return {
        action: 'delete',
        index: idx,
        reply: `"${active[idx].text}" hatırlatıcısını sildim abi.`,
      };
    }
    return { action: 'list', reply: 'O numarada bir hatırlatıcı bulamadım.' };
  }

  if (!/(hatırlat|alarm\s+kur|uyar\s+beni)/.test(lower)) return null;

  // Pattern 1: "10 dakika sonra ... hatırlat" / "2 saat sonra ... hatırlat" / "30 saniye sonra ..."
  const relMatch = clean.match(
    /(\d+)\s*(saniye|sn|dakika|dk|saat|sa)\s*sonra\s+(.+?)(?:\s+(?:hatırlat|alarm\s+kur|uyar\s+beni).*)?$/i,
  );
  if (relMatch) {
    const amount = Number(relMatch[1]);
    const unit = relMatch[2].toLocaleLowerCase('tr-TR');
    let body = relMatch[3]
      .replace(/^(bana|beni)\s+/i, '')
      .replace(/\s+(?:diye|için)$/i, '')
      .trim();
    if (!body) body = 'Hatırlatma';
    const mult = unit.startsWith('saat') || unit === 'sa'
      ? 3600_000
      : unit.startsWith('saniye') || unit === 'sn'
        ? 1000
        : 60_000;
    const clamped = Math.min(Math.max(amount, 1), 1440);
    const dueAt = Date.now() + clamped * mult;
    return {
      action: 'add',
      text: body,
      dueAt,
      reply: `Tamam abi! "${body}" için ${formatReminderTime(dueAt)} zamanına hatırlatıcı kurdum.`,
    };
  }

  // Pattern 2: "15:30 ... hatırlat" or "saat 18:00'de ... hatırlat"
  const clockMatch = clean.match(
    /(?:saat\s*)?([01]?\d|2[0-3]):([0-5]\d)(?:'(?:da|de|ta|te))?\s+(.+?)(?:\s+(?:hatırlat|alarm\s+kur|uyar\s+beni).*)?$/i,
  );
  if (clockMatch) {
    const hours = Number(clockMatch[1]);
    const minutes = Number(clockMatch[2]);
    let body = clockMatch[3]
      .replace(/^(bana|beni)\s+/i, '')
      .replace(/\s+(?:diye|için)$/i, '')
      .trim();
    if (!body) body = 'Hatırlatma';
    const target = new Date();
    target.setHours(hours, minutes, 0, 0);
    if (target.getTime() <= Date.now()) {
      target.setDate(target.getDate() + 1);
    }
    const dueAt = target.getTime();
    return {
      action: 'add',
      text: body,
      dueAt,
      reply: `Kuruldu abi! "${body}" için ${formatReminderTime(dueAt)} zamanında seni uyaracağım.`,
    };
  }

  return null;
}
