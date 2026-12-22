export type Sender = 'bot' | 'user';

export type ThemeMode = 'light' | 'dark';

export type VoiceName =
  | 'Puck'
  | 'Charon'
  | 'Fenrir'
  | 'Kore'
  | 'Zephyr'
  | 'Aoede'
  | 'Leda'
  | 'Orus'
  | 'Callirrhoe'
  | 'Autonoe'
  | 'Enceladus'
  | 'Iapetus'
  | 'Umbriel'
  | 'Algieba'
  | 'Despina'
  | 'Erinome'
  | 'Algenib'
  | 'Rasalgethi'
  | 'Laomedeia'
  | 'Achernar'
  | 'Alnilam'
  | 'Schedar'
  | 'Gacrux'
  | 'Pulcherrima'
  | 'Achird'
  | 'Zubenelgenubi'
  | 'Vindemiatrix'
  | 'Sadachbia'
  | 'Sadaltager'
  | 'Sulafat';

export type VoiceStyle = 'samimi' | 'sakin' | 'enerjik' | 'resmi' | 'neseli' | 'derin';

export type SpeechStyle = VoiceStyle | 'fisilti' | 'kalin';

export type VoiceCategory = 'all' | 'warm' | 'calm' | 'lively';

export type VoiceEngine = 'instant' | 'studio';

export interface VoiceSettings {
  voice: VoiceName;
  style: VoiceStyle;
  rate: number;
  engine?: VoiceEngine;
}

export interface VoiceOption {
  id: VoiceName;
  name: string;
  label: string;
  category: Exclude<VoiceCategory, 'all'>;
  sample: string;
}

export const VOICE_OPTIONS: ReadonlyArray<VoiceOption> = [
  { id: 'Puck', name: 'Puck', label: 'Neşeli ve samimi', category: 'lively', sample: 'Selamün aleyküm abi, ben Guddusi. Neşeli ve samimi sesimle buradayım.' },
  { id: 'Charon', name: 'Charon', label: 'Bilgilendirici ve tok', category: 'calm', sample: 'Merhaba kardeşim, ben Guddusi. Daha tok ve sakin bir sesle konuşuyorum.' },
  { id: 'Fenrir', name: 'Fenrir', label: 'Heyecanlı ve güçlü', category: 'lively', sample: 'Haydi bakalım abi, hazırım! Bugün ne yapıyoruz?' },
  { id: 'Kore', name: 'Kore', label: 'Net ve kararlı', category: 'calm', sample: 'Merhaba, ben Guddusi. Net ve kararlı sesimle sana yardımcı olacağım.' },
  { id: 'Zephyr', name: 'Zephyr', label: 'Parlak ve canlı', category: 'lively', sample: 'Selam! Ben Guddusi, istediğin her konuda konuşabiliriz.' },
  { id: 'Aoede', name: 'Aoede', label: 'Ferah ve doğal', category: 'warm', sample: 'Merhaba, ben Guddusi. Rahat ve doğal bir tonla konuşuyorum.' },
  { id: 'Sulafat', name: 'Sulafat', label: 'Sıcak ve içten', category: 'warm', sample: 'Selam, hoş geldin. Sıcak ve içten sesimle buradayım.' },
  { id: 'Achird', name: 'Achird', label: 'Dostça ve yakın', category: 'warm', sample: 'Eyvallah abi, ne zaman istersen buradayım.' },
  { id: 'Orus', name: 'Orus', label: 'Dengeli ve kararlı', category: 'calm', sample: 'Hazırım. Hangi konuyu konuşmak istersin?' },
  { id: 'Leda', name: 'Leda', label: 'Genç ve enerjik', category: 'lively', sample: 'Hey selam! Bugün neler yapıyoruz, anlat bakalım.' },
  { id: 'Callirrhoe', name: 'Callirrhoe', label: 'Rahat ve akıcı', category: 'warm', sample: 'Selam, rahatça konuşabiliriz. Dinliyorum seni.' },
  { id: 'Autonoe', name: 'Autonoe', label: 'Aydınlık ve net', category: 'lively', sample: 'Merhaba! Her şeyi senin için sade ve net anlatayım.' },
  { id: 'Enceladus', name: 'Enceladus', label: 'Yumuşak ve sakin', category: 'calm', sample: 'Sakin bir sesle buradayım, istediğin zaman sorabilirsin.' },
  { id: 'Iapetus', name: 'Iapetus', label: 'Berrak ve anlaşılır', category: 'calm', sample: 'Merhaba, berrak ve anlaşılır bir tonla yardımcı olacağım.' },
  { id: 'Umbriel', name: 'Umbriel', label: 'Sakin ve rahat', category: 'warm', sample: 'Acele yok abi, rahatça konuşalım.' },
  { id: 'Algieba', name: 'Algieba', label: 'Pürüzsüz ve akıcı', category: 'calm', sample: 'Merhaba, akıcı ve yumuşak sesimle seni dinliyorum.' },
  { id: 'Despina', name: 'Despina', label: 'Yumuşak ve pürüzsüz', category: 'warm', sample: 'Selam, hoş geldin. Nasıl yardımcı olabilirim?' },
  { id: 'Erinome', name: 'Erinome', label: 'Temiz ve net', category: 'calm', sample: 'Merhaba, net bir ifadeyle yanıt vermeye hazırım.' },
  { id: 'Algenib', name: 'Algenib', label: 'Derin ve karakteristik', category: 'calm', sample: 'Selam abi, derin ve güçlü bir ses tonuyla buradayım.' },
  { id: 'Rasalgethi', name: 'Rasalgethi', label: 'Bilgilendirici ve düzenli', category: 'calm', sample: 'Merhaba, sorularını açık ve düzenli şekilde yanıtlayayım.' },
  { id: 'Laomedeia', name: 'Laomedeia', label: 'Pozitif ve hareketli', category: 'lively', sample: 'Selam! Harika bir sohbet bizi bekliyor.' },
  { id: 'Achernar', name: 'Achernar', label: 'Hafif ve yumuşak', category: 'warm', sample: 'Merhaba, sakin ve yumuşak bir tonda konuşuyorum.' },
  { id: 'Alnilam', name: 'Alnilam', label: 'Güçlü ve güven veren', category: 'calm', sample: 'Buradayım, adım adım birlikte çözelim.' },
  { id: 'Schedar', name: 'Schedar', label: 'Dengeli ve düz', category: 'calm', sample: 'Merhaba, dengeli ve sade bir sesle dinliyorum.' },
  { id: 'Gacrux', name: 'Gacrux', label: 'Olgun ve ağırbaşlı', category: 'calm', sample: 'Hoş geldin, olgun ve sakin bir sesle yardımcı olayım.' },
  { id: 'Pulcherrima', name: 'Pulcherrima', label: 'İfade gücü yüksek', category: 'lively', sample: 'Selam! İstersen hemen başlayalım.' },
  { id: 'Zubenelgenubi', name: 'Zubenelgenubi', label: 'Günlük ve doğal', category: 'warm', sample: 'Selam abi, günlük sohbet eder gibi konuşalım.' },
  { id: 'Vindemiatrix', name: 'Vindemiatrix', label: 'Nazik ve kibar', category: 'warm', sample: 'Merhaba, nazik ve sakin bir sesle buradayım.' },
  { id: 'Sadachbia', name: 'Sadachbia', label: 'Canlı ve dinamik', category: 'lively', sample: 'Selam! Enerjik ve canlı bir başlangıç yapalım.' },
  { id: 'Sadaltager', name: 'Sadaltager', label: 'Bilgili ve sakin', category: 'calm', sample: 'Merhaba, aklındaki soruları birlikte inceleyelim.' },
];

export const VOICE_STYLE_OPTIONS: ReadonlyArray<{
  id: VoiceStyle;
  label: string;
}> = [
  { id: 'samimi', label: 'Samimi' },
  { id: 'sakin', label: 'Sakin' },
  { id: 'enerjik', label: 'Enerjik' },
  { id: 'neseli', label: 'Neşeli' },
  { id: 'derin', label: 'Derin' },
  { id: 'resmi', label: 'Resmi' },
];

export const VOICE_CATEGORY_OPTIONS: ReadonlyArray<{
  id: VoiceCategory;
  label: string;
}> = [
  { id: 'all', label: 'Tümü' },
  { id: 'warm', label: 'Sıcak' },
  { id: 'calm', label: 'Sakin' },
  { id: 'lively', label: 'Canlı' },
];

export type FontFamilyId =
  | 'modern'
  | 'rounded'
  | 'serif'
  | 'display'
  | 'mono'
  | 'editorial'
  | 'friendly'
  | 'condensed'
  | 'comic'
  | 'hand'
  | 'script'
  | 'slab'
  | 'retro'
  | 'tech'
  | 'soft';
export type FontSizeId = 'sm' | 'md' | 'lg' | 'xl';
export type BgPaletteId = 'default' | 'ocean' | 'forest' | 'sunset' | 'lavender' | 'rose';
export type BubbleShapeId =
  | 'rounded'
  | 'pill'
  | 'sharp'
  | 'classic'
  | 'glass'
  | 'cloud'
  | 'ticket'
  | 'leaf'
  | 'outline'
  | 'retro'
  | 'neon'
  | 'notepad'
  | 'oval'
  | 'ribbon'
  | 'elevated';

export interface AppearanceSettings {
  fontFamily: FontFamilyId;
  fontSize: FontSizeId;
  bgPalette: BgPaletteId;
  bubbleShape: BubbleShapeId;
}

export interface PinRecord {
  enabled: boolean;
  salt: string;
  hash: string;
  recoveryEmail?: string;
}

export interface ReplySource {
  label: string;
  url: string;
}

export type AppMode = 'normal' | 'agent' | 'debate' | 'task';

export type PersonaId = 'guddusi' | 'cilek' | 'aslan';

export type GameId = 'emoji' | 'resfebe' | 'riddle' | 'chain' | 'hangman' | 'math' | 'story';

export type ArcadeGameId = 'puzzle' | 'race' | 'memory' | 'coloring';

export type MediaKind = 'image' | 'video' | 'music';

export type ImageAspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';

export type VideoAspectRatio = '16:9' | '9:16';

export type VideoDuration = '5s' | '8s' | '10s';

export interface MediaAttachment {
  kind: MediaKind;
  url: string;
  mimeType: string;
  prompt: string;
  filename: string;
}

export interface LinkAction {
  kind: 'video' | 'link';
  label: string;
  url: string;
  embedUrl?: string;
  subtitle?: string;
}

export interface ChatMessage {
  id: string;
  sender: Sender;
  text: string;
  timestamp: number;
  kind?:
    | 'greeting'
    | 'chat'
    | 'memory'
    | 'math'
    | 'time'
    | 'knowledge'
    | 'wiki'
    | 'boundary'
    | 'fallback'
    | 'agent'
    | 'game'
    | 'media'
    | 'security'
    | 'link';
  source?: ReplySource;
  gameTag?: GameId;
  rebusTiles?: string[];
  emojiClue?: string;
  media?: MediaAttachment;
  linkAction?: LinkAction;
  links?: LinkAction[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface ReplyResult {
  text: string;
  kind: NonNullable<ChatMessage['kind']>;
  source?: ReplySource;
  notesChanged?: boolean;
}
