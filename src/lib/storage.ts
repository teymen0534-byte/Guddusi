import {
  VOICE_OPTIONS,
  VOICE_STYLE_OPTIONS,
  type AppearanceSettings,
  type BgPaletteId,
  type BubbleShapeId,
  type ChatMessage,
  type ChatSession,
  type FontFamilyId,
  type FontSizeId,
  type PinRecord,
  type ThemeMode,
  type VoiceName,
  type VoiceSettings,
  type VoiceStyle,
} from '../types';
import {
  BG_PALETTE_OPTIONS,
  BUBBLE_SHAPE_OPTIONS,
  DEFAULT_APPEARANCE_SETTINGS,
  FONT_FAMILY_OPTIONS,
  FONT_SIZE_OPTIONS,
} from './appearance';

export const STORAGE_KEYS = {
  notes: 'guddusi_notes_v1',
  history: 'guddusi_history_v1',
  theme: 'guddusi_theme_v1',
  appearance: 'guddusi_appearance_v1',
  sessions: 'guddusi_sessions_v1',
  voice: 'guddusi_voice_v1',
  voiceSettings: 'guddusi_voice_settings_v1',
  pin: 'guddusi_pin_v1',
  agentSessions: 'guddusi_agent_sessions_v1',
  debateSessions: 'guddusi_debate_sessions_v1',
  cilekSessions: 'guddusi_cilek_sessions_v1',
  aslanSessions: 'guddusi_aslan_sessions_v1',
} as const;

const VALID_FONT_FAMILIES: ReadonlySet<string> = new Set(FONT_FAMILY_OPTIONS.map((f) => f.id));
const VALID_FONT_SIZES: ReadonlySet<string> = new Set(FONT_SIZE_OPTIONS.map((f) => f.id));
const VALID_BG_PALETTES: ReadonlySet<string> = new Set(BG_PALETTE_OPTIONS.map((b) => b.id));
const VALID_BUBBLE_SHAPES: ReadonlySet<string> = new Set(BUBBLE_SHAPE_OPTIONS.map((b) => b.id));

const VALID_VOICES: ReadonlySet<string> = new Set(VOICE_OPTIONS.map((v) => v.id));
const VALID_STYLES: ReadonlySet<string> = new Set(VOICE_STYLE_OPTIONS.map((s) => s.id));

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  voice: 'Puck',
  style: 'samimi',
  rate: 1.05,
  engine: 'instant',
};

const MAX_SESSIONS = 50;
const MAX_HISTORY = 120;

export const DEFAULT_GREETING = 'Selamün aleyküm ben Guddusi';

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createGreetingMessage(): ChatMessage {
  return {
    id: createId('m'),
    sender: 'bot',
    text: DEFAULT_GREETING,
    timestamp: Date.now(),
    kind: 'greeting',
  };
}

export function createEmptySession(): ChatSession {
  const now = Date.now();
  return {
    id: createId('s'),
    title: 'Yeni Sohbet',
    createdAt: now,
    updatedAt: now,
    messages: [createGreetingMessage()],
  };
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access errors
  }
  return 'light';
}

export function saveTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, mode);
  } catch {
    // ignore storage access errors
  }
}

export function loadAppearanceSettings(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.appearance);
    if (!raw) return DEFAULT_APPEARANCE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    return {
      fontFamily:
        typeof parsed.fontFamily === 'string' && VALID_FONT_FAMILIES.has(parsed.fontFamily)
          ? (parsed.fontFamily as FontFamilyId)
          : DEFAULT_APPEARANCE_SETTINGS.fontFamily,
      fontSize:
        typeof parsed.fontSize === 'string' && VALID_FONT_SIZES.has(parsed.fontSize)
          ? (parsed.fontSize as FontSizeId)
          : DEFAULT_APPEARANCE_SETTINGS.fontSize,
      bgPalette:
        typeof parsed.bgPalette === 'string' && VALID_BG_PALETTES.has(parsed.bgPalette)
          ? (parsed.bgPalette as BgPaletteId)
          : DEFAULT_APPEARANCE_SETTINGS.bgPalette,
      bubbleShape:
        typeof parsed.bubbleShape === 'string' && VALID_BUBBLE_SHAPES.has(parsed.bubbleShape)
          ? (parsed.bubbleShape as BubbleShapeId)
          : DEFAULT_APPEARANCE_SETTINGS.bubbleShape,
    };
  } catch {
    return DEFAULT_APPEARANCE_SETTINGS;
  }
}

export function saveAppearanceSettings(settings: AppearanceSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.appearance, JSON.stringify(settings));
  } catch {
    // ignore storage access errors
  }
}

export function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.voiceSettings);
    if (!raw) return DEFAULT_VOICE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<VoiceSettings>;
    const voice =
      typeof parsed.voice === 'string' && VALID_VOICES.has(parsed.voice)
        ? (parsed.voice as VoiceName)
        : DEFAULT_VOICE_SETTINGS.voice;
    const style =
      typeof parsed.style === 'string' && VALID_STYLES.has(parsed.style)
        ? (parsed.style as VoiceStyle)
        : DEFAULT_VOICE_SETTINGS.style;
    const rate =
      typeof parsed.rate === 'number' && Number.isFinite(parsed.rate)
        ? Math.min(1.85, Math.max(0.85, parsed.rate))
        : DEFAULT_VOICE_SETTINGS.rate;
    const engine = parsed.engine === 'studio' ? 'studio' : 'instant';
    return { voice, style, rate, engine };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

export function saveVoiceSettings(settings: VoiceSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.voiceSettings, JSON.stringify(settings));
  } catch {
    // ignore storage access errors
  }
}

export function loadPinRecord(): PinRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pin);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PinRecord>;
    if (
      typeof parsed.enabled === 'boolean' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      parsed.hash.length > 0
    ) {
      return {
        enabled: parsed.enabled,
        salt: parsed.salt,
        hash: parsed.hash,
        recoveryEmail:
          typeof parsed.recoveryEmail === 'string' && parsed.recoveryEmail.trim()
            ? parsed.recoveryEmail.trim()
            : undefined,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return null;
}

export function savePinRecord(record: PinRecord | null): void {
  try {
    if (!record) {
      localStorage.removeItem(STORAGE_KEYS.pin);
    } else {
      localStorage.setItem(STORAGE_KEYS.pin, JSON.stringify(record));
    }
  } catch {
    // ignore storage errors
  }
}

function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const combined = `${salt}:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(combined);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return fallbackHash(combined);
}

export function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

export function loadNotes(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.notes);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return [];
  }
}

export function saveNotes(notes: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
  } catch {
    // ignore storage access errors
  }
}

export function deriveSessionTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.sender === 'user');
  if (!firstUser) return 'Yeni Sohbet';
  const compact = firstUser.text.replace(/\s+/g, ' ').trim();
  return compact.length > 36 ? `${compact.slice(0, 36)}…` : compact;
}

export function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.sessions);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid: ChatSession[] = parsed
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item) => {
            const rawMessages = Array.isArray(item.messages) ? item.messages : [];
            const messages: ChatMessage[] = rawMessages
              .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
              .filter((m) => (m.sender === 'bot' || m.sender === 'user') && typeof m.text === 'string')
              .map((m) => ({
                id: typeof m.id === 'string' ? m.id : createId('m'),
                sender: m.sender as 'bot' | 'user',
                text: m.text as string,
                timestamp: typeof m.timestamp === 'number' ? m.timestamp : typeof m.t === 'number' ? m.t : Date.now(),
                kind: typeof m.kind === 'string' ? (m.kind as ChatMessage['kind']) : undefined,
                source:
                  m.source &&
                  typeof m.source === 'object' &&
                  typeof (m.source as Record<string, unknown>).url === 'string' &&
                  typeof (m.source as Record<string, unknown>).label === 'string'
                    ? {
                        label: (m.source as Record<string, unknown>).label as string,
                        url: (m.source as Record<string, unknown>).url as string,
                      }
                    : undefined,
                linkAction:
                  m.linkAction &&
                  typeof m.linkAction === 'object' &&
                  typeof (m.linkAction as Record<string, unknown>).url === 'string' &&
                  typeof (m.linkAction as Record<string, unknown>).label === 'string'
                    ? {
                        kind:
                          (m.linkAction as Record<string, unknown>).kind === 'video'
                            ? 'video'
                            : 'link',
                        label: (m.linkAction as Record<string, unknown>).label as string,
                        url: (m.linkAction as Record<string, unknown>).url as string,
                        embedUrl:
                          typeof (m.linkAction as Record<string, unknown>).embedUrl === 'string'
                            ? ((m.linkAction as Record<string, unknown>).embedUrl as string)
                            : undefined,
                        subtitle:
                          typeof (m.linkAction as Record<string, unknown>).subtitle === 'string'
                            ? ((m.linkAction as Record<string, unknown>).subtitle as string)
                            : undefined,
                      }
                    : undefined,
                links: Array.isArray(m.links)
                  ? m.links
                      .filter(
                        (item): item is Record<string, unknown> =>
                          Boolean(item && typeof item === 'object') &&
                          typeof (item as Record<string, unknown>).url === 'string' &&
                          typeof (item as Record<string, unknown>).label === 'string',
                      )
                      .slice(0, 6)
                      .map((item) => ({
                        kind: item.kind === 'video' ? ('video' as const) : ('link' as const),
                        label: item.label as string,
                        url: item.url as string,
                        embedUrl: typeof item.embedUrl === 'string' ? item.embedUrl : undefined,
                        subtitle: typeof item.subtitle === 'string' ? item.subtitle : undefined,
                      }))
                  : undefined,
              }));

            const createdAt = typeof item.createdAt === 'number' ? item.createdAt : Date.now();
            const updatedAt = typeof item.updatedAt === 'number' ? item.updatedAt : createdAt;
            const title =
              typeof item.title === 'string' && item.title.trim()
                ? item.title.trim()
                : deriveSessionTitle(messages);

            return {
              id: typeof item.id === 'string' ? item.id : createId('s'),
              title,
              createdAt,
              updatedAt,
              messages: messages.length ? messages : [createGreetingMessage()],
            };
          });

        if (valid.length > 0) return valid;
      }
    }

    // Migrate legacy flat message history if available
    const legacyRaw = localStorage.getItem(STORAGE_KEYS.history);
    if (legacyRaw) {
      const legacyParsed: unknown = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        const migratedMessages: ChatMessage[] = legacyParsed
          .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
          .filter((m) => (m.sender === 'bot' || m.sender === 'user') && typeof m.text === 'string')
          .slice(-MAX_HISTORY)
          .map((m) => ({
            id: createId('m'),
            sender: m.sender as 'bot' | 'user',
            text: m.text as string,
            timestamp: typeof m.t === 'number' ? m.t : Date.now(),
          }));

        if (migratedMessages.length > 0) {
          const now = Date.now();
          return [
            {
              id: createId('s'),
              title: deriveSessionTitle(migratedMessages),
              createdAt: migratedMessages[0].timestamp,
              updatedAt: now,
              messages: migratedMessages,
            },
          ];
        }
      }
    }
  } catch {
    // ignore corrupted storage and start fresh
  }

  return [createEmptySession()];
}

export function saveSessions(sessions: ChatSession[]): void {
  try {
    const trimmed = sessions.slice(0, MAX_SESSIONS).map((session) => ({
      ...session,
      messages: session.messages.map(({ media: _media, ...rest }) => rest),
    }));
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(trimmed));

    // Keep legacy history key synced for latest session
    const latest = trimmed[0];
    if (latest) {
      const flat = latest.messages.slice(-MAX_HISTORY).map((m) => ({
        sender: m.sender,
        text: m.text,
        t: m.timestamp,
      }));
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(flat));
    }
  } catch {
    // ignore storage access errors
  }
}

export const AGENT_GREETING = 'Ajan Modu açıldı. Planlama, analiz, yazı veya özel soruların için hazırım.';

export function createEmptyAgentSession(): ChatSession {
  const now = Date.now();
  return {
    id: createId('a'),
    title: 'Yeni Ajan Sohbeti',
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: createId('m'),
        sender: 'bot',
        text: AGENT_GREETING,
        timestamp: now,
        kind: 'agent',
      },
    ],
  };
}

export function loadAgentSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.agentSessions);
    if (!raw) return [createEmptyAgentSession()];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [createEmptyAgentSession()];
    const valid: ChatSession[] = parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const rawMessages = Array.isArray(item.messages) ? item.messages : [];
        const messages: ChatMessage[] = rawMessages
          .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
          .filter((m) => (m.sender === 'bot' || m.sender === 'user') && typeof m.text === 'string')
          .map((m) => ({
            id: typeof m.id === 'string' ? m.id : createId('m'),
            sender: m.sender as 'bot' | 'user',
            text: m.text as string,
            timestamp: typeof m.timestamp === 'number' ? m.timestamp : Date.now(),
            kind: 'agent',
          }));
        const createdAt = typeof item.createdAt === 'number' ? item.createdAt : Date.now();
        const updatedAt = typeof item.updatedAt === 'number' ? item.updatedAt : createdAt;
        const title =
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : deriveSessionTitle(messages);
        return {
          id: typeof item.id === 'string' ? item.id : createId('a'),
          title: title === 'Yeni Sohbet' ? 'Yeni Ajan Sohbeti' : title,
          createdAt,
          updatedAt,
          messages: messages.length ? messages : createEmptyAgentSession().messages,
        };
      });
    return valid.length ? valid : [createEmptyAgentSession()];
  } catch {
    return [createEmptyAgentSession()];
  }
}

export function saveAgentSessions(sessions: ChatSession[]): void {
  try {
    const trimmed = sessions.slice(0, MAX_SESSIONS).map((session) => ({
      ...session,
      messages: session.messages.map(({ media: _media, ...rest }) => rest),
    }));
    localStorage.setItem(STORAGE_KEYS.agentSessions, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

export function clearAgentData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.agentSessions);
    localStorage.removeItem(STORAGE_KEYS.pin);
  } catch {
    // ignore storage errors
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.notes);
    localStorage.removeItem(STORAGE_KEYS.history);
    localStorage.removeItem(STORAGE_KEYS.sessions);
    localStorage.removeItem(STORAGE_KEYS.agentSessions);
    localStorage.removeItem(STORAGE_KEYS.debateSessions);
    localStorage.removeItem(STORAGE_KEYS.cilekSessions);
    localStorage.removeItem(STORAGE_KEYS.aslanSessions);
    localStorage.removeItem(STORAGE_KEYS.pin);
  } catch {
    // ignore storage errors
  }
}

export const DEBATE_GREETING =
  'Tartışma ve Kavga Modu açıldı! Madem karşıma çıktın, sor bakalım ne soracaksan. Lafımı sakınmam, hazır ol!';

export function createEmptyDebateSession(): ChatSession {
  const now = Date.now();
  return {
    id: createId('db'),
    title: 'Yeni Tartışma',
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: createId('m'),
        sender: 'bot',
        text: DEBATE_GREETING,
        timestamp: now,
        kind: 'boundary',
      },
    ],
  };
}

export function loadDebateSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.debateSessions);
    if (!raw) return [createEmptyDebateSession()];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [createEmptyDebateSession()];
    const valid: ChatSession[] = parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const rawMessages = Array.isArray(item.messages) ? item.messages : [];
        const messages: ChatMessage[] = rawMessages
          .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
          .filter((m) => (m.sender === 'bot' || m.sender === 'user') && typeof m.text === 'string')
          .map((m) => ({
            id: typeof m.id === 'string' ? m.id : createId('m'),
            sender: m.sender as 'bot' | 'user',
            text: m.text as string,
            timestamp: typeof m.timestamp === 'number' ? m.timestamp : Date.now(),
            kind: typeof m.kind === 'string' ? (m.kind as ChatMessage['kind']) : undefined,
          }));
        const createdAt = typeof item.createdAt === 'number' ? item.createdAt : Date.now();
        const updatedAt = typeof item.updatedAt === 'number' ? item.updatedAt : createdAt;
        const title =
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : deriveSessionTitle(messages);
        return {
          id: typeof item.id === 'string' ? item.id : createId('db'),
          title: title === 'Yeni Sohbet' ? 'Yeni Tartışma' : title,
          createdAt,
          updatedAt,
          messages: messages.length ? messages : createEmptyDebateSession().messages,
        };
      });
    return valid.length ? valid : [createEmptyDebateSession()];
  } catch {
    return [createEmptyDebateSession()];
  }
}

export function saveDebateSessions(sessions: ChatSession[]): void {
  try {
    const trimmed = sessions.slice(0, MAX_SESSIONS).map((session) => ({
      ...session,
      messages: session.messages.map(({ media: _media, ...rest }) => rest),
    }));
    localStorage.setItem(STORAGE_KEYS.debateSessions, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

export function createEmptyPersonaSession(
  persona: 'cilek' | 'aslan',
  greetingText: string,
): ChatSession {
  const now = Date.now();
  return {
    id: createId(persona === 'cilek' ? 'ck' : 'as'),
    title: 'Yeni Sohbet',
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: createId('m'),
        sender: 'bot',
        text: greetingText,
        timestamp: now,
        kind: 'greeting',
      },
    ],
  };
}

export function loadPersonaSessions(
  persona: 'cilek' | 'aslan',
  greetingText: string,
): ChatSession[] {
  const key = persona === 'cilek' ? STORAGE_KEYS.cilekSessions : STORAGE_KEYS.aslanSessions;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [createEmptyPersonaSession(persona, greetingText)];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createEmptyPersonaSession(persona, greetingText)];
    }
    const valid: ChatSession[] = parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const rawMessages = Array.isArray(item.messages) ? item.messages : [];
        const messages: ChatMessage[] = rawMessages
          .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
          .filter((m) => (m.sender === 'bot' || m.sender === 'user') && typeof m.text === 'string')
          .map((m) => ({
            id: typeof m.id === 'string' ? m.id : createId('m'),
            sender: m.sender as 'bot' | 'user',
            text: m.text as string,
            timestamp: typeof m.timestamp === 'number' ? m.timestamp : Date.now(),
            kind: typeof m.kind === 'string' ? (m.kind as ChatMessage['kind']) : undefined,
          }));
        const createdAt = typeof item.createdAt === 'number' ? item.createdAt : Date.now();
        const updatedAt = typeof item.updatedAt === 'number' ? item.updatedAt : createdAt;
        const title =
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : deriveSessionTitle(messages);
        return {
          id: typeof item.id === 'string' ? item.id : createId(persona === 'cilek' ? 'ck' : 'as'),
          title,
          createdAt,
          updatedAt,
          messages: messages.length ? messages : createEmptyPersonaSession(persona, greetingText).messages,
        };
      });
    return valid.length ? valid : [createEmptyPersonaSession(persona, greetingText)];
  } catch {
    return [createEmptyPersonaSession(persona, greetingText)];
  }
}

export function savePersonaSessions(persona: 'cilek' | 'aslan', sessions: ChatSession[]): void {
  const key = persona === 'cilek' ? STORAGE_KEYS.cilekSessions : STORAGE_KEYS.aslanSessions;
  try {
    const trimmed = sessions.slice(0, MAX_SESSIONS).map((session) => ({
      ...session,
      messages: session.messages.map(({ media: _media, ...rest }) => rest),
    }));
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

/**
 * Ensures Guddusi always opens with a fresh new empty chat session,
 * while preserving all previously saved sessions untouched in history.
 */
export function ensureFreshTopSession(
  existing: ChatSession[],
  factory: () => ChatSession,
): ChatSession[] {
  const first = existing[0];
  if (first && !first.messages.some((m) => m.sender === 'user')) {
    return existing;
  }
  return [factory(), ...existing].slice(0, MAX_SESSIONS);
}

