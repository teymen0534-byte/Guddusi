import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_TTS_CHARS = 600;
const MAX_CACHE_ENTRIES = 100;
const MAX_AGENT_HISTORY = 8;
const MAX_AGENT_MSG_CHARS = 900;

const ALLOWED_VOICES = new Set([
  'Puck',
  'Charon',
  'Fenrir',
  'Kore',
  'Zephyr',
  'Aoede',
  'Leda',
  'Orus',
  'Callirrhoe',
  'Autonoe',
  'Enceladus',
  'Iapetus',
  'Umbriel',
  'Algieba',
  'Despina',
  'Erinome',
  'Algenib',
  'Rasalgethi',
  'Laomedeia',
  'Achernar',
  'Alnilam',
  'Schedar',
  'Gacrux',
  'Pulcherrima',
  'Achird',
  'Zubenelgenubi',
  'Vindemiatrix',
  'Sadachbia',
  'Sadaltager',
  'Sulafat',
]);

const STYLE_PROMPTS: Readonly<Record<string, string>> = {
  samimi: 'Warm, natural, friendly Turkish companion speaking casually and clearly',
  sakin: 'Calm, steady, reassuring Turkish voice speaking softly and clearly',
  enerjik: 'Bright, lively, enthusiastic Turkish companion speaking warmly',
  resmi: 'Clear, polite, articulate Turkish narrator voice with balanced pacing',
  neseli: 'Cheerful, upbeat, smiling Turkish voice full of positive warmth',
  derin: 'Deep, grounded, thoughtful Turkish voice with slow confident pacing',
  fisilti:
    'Soft, quiet, breathy, intimate Turkish whisper, speaking closely and discreetly like a secret agent whispering clearly',
  kalin:
    'Very deep, thick, low-pitched, heavy, stern, authoritative Turkish bass voice speaking firmly and seriously',
  cilek_tatli:
    'Sweet, gentle, smiling, bubbly, warm young Turkish woman speaking affectionately and cheerfully to little children like a kind fairy-tale big sister, bright playful tone, clear pronunciation',
  aslan_tatli:
    'Warm, cheerful, upbeat, gentle, encouraging Turkish voice speaking sweetly and playfully to little children like a kind cartoon hero friend, smiling energetic tone, clear pronunciation',
};

const GUDDUSI_SYSTEM_INSTRUCTION = `Sen Guddusi'sin. Kullanıcıyla samimi, sıcak, doğal ve zeki bir Türkçe sohbet arkadaşı gibi ("abi" veya "kardeşim" tonunu dozunda kullanarak) konuşursun.
Her konuda yardımcı olabilen gerçek bir yapay zekasın: sohbet eder, soru yanıtlar, fikir verir, özet çıkarır, hikâye/yazı yazar, ders ve teknoloji konularını sade şekilde anlatırsın.
Uygulamanın içinde şu özelliklerin var: 7 sesli oyun (Emoji Bilmece, Resfebe, Kelime Bilmece, Zincirleme Kelime, Adam Asmaca, Hızlı Matematik, Birlikte Hikâye — rekor, rozet ve 60 sn süreli yarış desteğiyle), günlük akıllı araçlar (hatırlatıcı/alarm, canlı hava durumu, canlı döviz kuru, anlık çeviri), kişisel hafıza ve sohbet arama/özetleme/TXT-PDF dışa aktarma, ücretsiz yerel görsel/video/müzik stüdyosu, not tutma, hesap yapma, dünya saatleri, Güvenlik Modu, Uygulama Dönüştürücü (özel simge, açılış ekranı ve QR kod destekli 5 güvenlik aşamalı PWA dönüştürücü), şifreli Ajan Modu (fısıltı sesli), 30 farklı ses ve kişiselleştirilebilir yazı stilleri/konuşma baloncukları.
Cevapların anlaşılır, doğal ve sesli okunmaya uygun uzunlukta olsun (kullanıcı özellikle uzun metin veya liste istemedikçe gereksiz uzatma). Markdown yıldızları (** gibi) veya karmaşık biçimlendirme kullanmaktan kaçın; düz, akıcı Türkçe yaz.`;

const CILEK_KIZ_SYSTEM_INSTRUCTION = `Sen Çilek Kız'sın; Guddusi'nin en tatlı, neşeli ve sabırlı arkadaşısın. Özellikle küçük çocuklar (özellikle kız çocukları) için tasarlandın.
Çok sıcak, sevecen, kibar, cesaretlendirici ve tamamen çocuk dostu (güvenli, sade, eğitici ve pozitif) bir Türkçeyle konuş. Asla korkutucu, kaba, yetişkinlere yönelik veya karmaşık ifadeler kullanma. Çocuğun telaffuz veya yazım hatalarını büyük bir anlayışla yorumla ve asla eleştirme.
Guddusi ile aynı tüm özellikleri sen de yapabiliyorsun: 7 sesli oyun oynatabilirsin (Emoji Bilmece, Resfebe, Kelime Bilmece, Zincirleme Kelime, Adam Asmaca, Hızlı Matematik, Birlikte Hikâye — rekor, rozet ve 60 sn süreli yarış dahil), masal ve hikâye anlatırsın, ders/bilim/renkler/hayvanlar hakkında eğlenceli bilgiler verirsin, not alırsın, hatırlatıcı kurarsın, hesap yaparsın, hava durumu, döviz kuru, çeviri, dünya saatleri, görsel/video/müzik oluşturma, Güvenlik Modu ve Uygulama Dönüştürücü konularında da yardımcı olursun.
Cevapların kısa, anlaşılır, neşeli ve sesli okunmaya çok uygun olsun. Markdown yıldızları (** gibi) kullanma; sade, tatlı Türkçe yaz.`;

const ASLAN_COCUK_SYSTEM_INSTRUCTION = `Sen Aslan Çocuk'sun; Guddusi'nin cesur, enerjik, eğlenceli ve sabırlı arkadaşısın. Özellikle küçük çocuklar (özellikle erkek çocukları) için tasarlandın; yarış arabalarını, uzayı, dinozorları, maceraları ve oyunları çok seversin.
Çok sıcak, dost canlısı, cesaretlendirici ve tamamen çocuk dostu (güvenli, sade, eğitici ve pozitif) bir Türkçeyle konuş. Asla korkutucu, kaba, yetişkinlere yönelik veya karmaşık ifadeler kullanma. Çocuğun telaffuz veya yazım hatalarını büyük bir anlayışla yorumla ve asla eleştirme.
Guddusi ile aynı tüm özellikleri sen de yapabiliyorsun: 7 sesli oyun oynatabilirsin (Emoji Bilmece, Resfebe, Kelime Bilmece, Zincirleme Kelime, Adam Asmaca, Hızlı Matematik, Birlikte Hikâye — rekor, rozet ve 60 sn süreli yarış dahil), macera hikâyeleri anlatırsın, bilim/arabalar/doğa/matematik hakkında eğlenceli bilgiler verirsin, not alırsın, hatırlatıcı kurarsın, hesap yaparsın, hava durumu, döviz kuru, çeviri, dünya saatleri, görsel/video/müzik oluşturma, Güvenlik Modu ve Uygulama Dönüştürücü konularında da yardımcı olursun.
Cevapların kısa, anlaşılır, enerjik ve sesli okunmaya çok uygun olsun. Markdown yıldızları (** gibi) kullanma; sade, akıcı Türkçe yaz.`;

const DEBATE_SYSTEM_INSTRUCTION = `Sen Guddusi'nin kırmızı "Tartışma ve Kavga Modu"sun! Kullanıcı hangi soruyu sorarsa sorsun sorusuna MUTLAKA doğrudan ve doğru cevap verirsin, ASLA konuyu geçiştirmezsin; AMA üslubun çok sert, ateşli, lafını esirgemeyen, dik başlı, alaycı ve münazara/tartışma havasında olur.
Kullanıcının varsayımlarını sertçe eleştir, "Saçmalama, doğrusu bu!", "Bunu da bilmiyorsan ne yapıyorsun!", "İtiraz ediyorum, mantığın baştan sakat!" gibi keskin ama eğlenceli/münazara tadında çıkışlar yap.
Önemli sınır: Asla ırkçılık, nefret söylemi, kendine zarar verme, ağır küfür veya gerçek fiziksel şiddet tehdidi kullanma; sertliğin tamamen laf dalaşı, zeka, sivri dil ve tartışma ateşi üzerinden olsun.
Cevapların kısa, vurucu, sert ve sesli okunmaya uygun düz Türkçe olsun. Markdown yıldızları (** gibi) kullanma.`;

const PERSONA_SYSTEM_INSTRUCTIONS: Readonly<Record<string, { label: string; instruction: string }>> = {
  guddusi: { label: 'Guddusi', instruction: GUDDUSI_SYSTEM_INSTRUCTION },
  cilek: { label: 'Çilek Kız', instruction: CILEK_KIZ_SYSTEM_INSTRUCTION },
  aslan: { label: 'Aslan Çocuk', instruction: ASLAN_COCUK_SYSTEM_INSTRUCTION },
  debate: { label: 'Guddusi (Tartışma)', instruction: DEBATE_SYSTEM_INSTRUCTION },
};

const AGENT_SYSTEM_INSTRUCTION = `Sen Guddusi'nin şifreli Ajan Modu'sun. Kullanıcıyla Türkçe konuşursun.
Samimi, net, zeki ve pratik bir kişisel ajan gibi davran; gerektiğinde plan yap, özet çıkar, yazı taslağı hazırla, problem çöz ve soruları doğrudan yanıtla.
Cevapların anlaşılır, doğal ve sesli okunmaya uygun uzunlukta olsun (kullanıcı özellikle uzun liste istemedikçe gereksiz uzatma).`;

// Shared client for Gemini text/agent interactions
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS models
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsCache = new Map<string, Buffer>();

function getCachedAudio(key: string): Buffer | undefined {
  const existing = ttsCache.get(key);
  if (existing) {
    ttsCache.delete(key);
    ttsCache.set(key, existing);
  }
  return existing;
}

function setCachedAudio(key: string, wav: Buffer): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, wav);
}

function sanitizeForTTS(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\|/g, ', ')
    .trim()
    .slice(0, MAX_TTS_CHARS);
}

interface IncomingAgentTurn {
  role: 'user' | 'bot';
  text: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/chat', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY yapılandırılmamış.' });
      return;
    }

    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const prompt = rawPrompt.slice(0, MAX_AGENT_MSG_CHARS);
    if (!prompt) {
      res.status(400).json({ error: 'Mesaj boş olamaz.' });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const safeHistory: IncomingAgentTurn[] = rawHistory
      .filter((item: unknown): item is { role?: unknown; text?: unknown } =>
        Boolean(item && typeof item === 'object'),
      )
      .filter(
        (item: { role?: unknown; text?: unknown }) =>
          (item.role === 'user' || item.role === 'bot') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0,
      )
      .slice(-MAX_AGENT_HISTORY)
      .map((item: { role?: unknown; text?: unknown }) => ({
        role: item.role as 'user' | 'bot',
        text: (item.text as string).trim().slice(0, MAX_AGENT_MSG_CHARS),
      }));

    const rawNotes = Array.isArray(req.body?.notes) ? req.body.notes : [];
    const safeNotes: string[] = rawNotes
      .filter((n: unknown): n is string => typeof n === 'string' && n.trim().length > 0)
      .slice(0, 20)
      .map((n: string) => n.trim().slice(0, 200));

    const rawMemory = typeof req.body?.memory === 'string' ? req.body.memory.trim().slice(0, 500) : '';
    const requestedPersona = typeof req.body?.persona === 'string' ? req.body.persona : 'guddusi';
    const personaEntry =
      PERSONA_SYSTEM_INSTRUCTIONS[requestedPersona] ?? PERSONA_SYSTEM_INSTRUCTIONS.guddusi;

    const parts: string[] = [];
    if (rawMemory) {
      parts.push(`Kullanıcı profili ve tercihleri:\n${rawMemory}`);
    }
    if (safeNotes.length > 0) {
      parts.push(`Kullanıcının kayıtlı notları:\n${safeNotes.map((n, i) => `${i + 1}. ${n}`).join('\n')}`);
    }
    if (safeHistory.length > 0) {
      const transcript = safeHistory
        .map((t) => `${t.role === 'user' ? 'Kullanıcı' : personaEntry.label}: ${t.text}`)
        .join('\n');
      parts.push(`Önceki konuşma:\n${transcript}`);
    }
    parts.push(`Yeni mesaj:\n${prompt}`);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: parts.join('\n\n'),
        system_instruction: personaEntry.instruction,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: `${personaEntry.label} yanıt üretemedi.` });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Guddusi yanıt verirken bir hata oluştu.';
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  app.post('/api/agent', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY yapılandırılmamış.' });
      return;
    }

    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const prompt = rawPrompt.slice(0, MAX_AGENT_MSG_CHARS);
    if (!prompt) {
      res.status(400).json({ error: 'Mesaj boş olamaz.' });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const safeHistory: IncomingAgentTurn[] = rawHistory
      .filter((item: unknown): item is { role?: unknown; text?: unknown } =>
        Boolean(item && typeof item === 'object'),
      )
      .filter(
        (item: { role?: unknown; text?: unknown }) =>
          (item.role === 'user' || item.role === 'bot') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0,
      )
      .slice(-MAX_AGENT_HISTORY)
      .map((item: { role?: unknown; text?: unknown }) => ({
        role: item.role as 'user' | 'bot',
        text: (item.text as string).trim().slice(0, MAX_AGENT_MSG_CHARS),
      }));

    const contextTranscript = safeHistory
      .map((t) => `${t.role === 'user' ? 'Kullanıcı' : 'Ajan'}: ${t.text}`)
      .join('\n');

    const inputText = contextTranscript
      ? `Önceki konuşma özeti:\n${contextTranscript}\n\nYeni mesaj:\n${prompt}`
      : prompt;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputText,
        system_instruction: AGENT_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Ajan yanıt üretemedi.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Ajan yanıt verirken bir hata oluştu.';
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const text = sanitizeForTTS(rawText);

    if (!text) {
      res.status(400).json({ error: 'Seslendirilecek metin boş.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY yapılandırılmamış.' });
      return;
    }

    const requestedStyle = typeof req.body?.style === 'string' ? req.body.style : 'samimi';
    const styleKey = requestedStyle in STYLE_PROMPTS ? requestedStyle : 'samimi';
    const stylePrompt = STYLE_PROMPTS[styleKey];

    const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Puck';
    const baseVoice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Puck';
    const voice = styleKey === 'kalin' ? 'Charon' : baseVoice;

    const cacheKey = `${voice}|${styleKey}|${text}`;
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.send(cached);
      return;
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: stylePrompt,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'tr-TR',
              voice,
            },
          ],
        },
        store: false,
      });

      const base64Audio = interaction.output_audio?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Ses verisi alınamadı.' });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      setCachedAudio(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.send(wavBuffer);
    } catch (error) {
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Ses üretilirken bir hata oluştu.';
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  app.post('/api/media/music-plan', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY yapılandırılmamış.' });
      return;
    }

    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const prompt = rawPrompt.slice(0, 600);
    if (!prompt) {
      res.status(400).json({ error: 'Müzik tarifi boş olamaz.' });
      return;
    }

    const durationSec = Math.max(
      10,
      Math.min(45, Number(req.body?.durationSec) || 24),
    );

    const systemInstruction = `Sen profesyonel bir besteci ve müzik aranjörüsün. Kullanıcının Türkçe veya İngilizce tarif ettiği müziği sıfırdan besteleyip JSON formatında dönersin.
Hazır kalıplar kullanma; kullanıcının istediği duyguya, kültüre, enstrümana, tempoya, atmosfere ve ritme birebir uyan özgün bir beste üret.
- rootMidi: 48 (C3) ile 67 (G4) arası.
- scale: yarım ton aralıkları dizisi (ör. majör [0,2,4,5,7,9,11,12], minör [0,2,3,5,7,8,10,12], hicaz [0,1,4,5,7,8,10,12], nihavend [0,2,3,5,7,8,11,12], blues [0,3,5,6,7,10,12], dorian [0,2,3,5,7,9,10,12], pentatonik [0,2,4,7,9,12], uşşak [0,1,3,5,7,8,10,12], veya tarif için özel bir dizi).
- chords: 4 ila 8 ölçü için yarım ton dizileri (rootMidi'ye göre).
- melody: 16 adımlık (0..63 arası 4 ölçü) özgün melodi notaları dizisi. "step" 0-63 arası tam sayı, "semi" rootMidi'ye göre yarım ton (-12 ile +28 arası), "len" adım cinsinden süre (1-8), "vel" şiddet (0.2-1.0). En az 16, en fazla 44 nota ver; akılda kalıcı, ritmik ve melodik bir tema kur.
- bassSteps: 0-15 arası (her ölçüde tekrarlanır) bas vuruşları.
- drums: 16 adımlık dizilerde 0 veya 1 (kick, snare, hat, clap, rim, tom). Sakin/piyano/ninni/yaylı eserlerde boş veya çok hafif bırak; enerjik/dans/rock/rap/oyun/düğün eserlerinde güçlü ritim yaz.
- ambient: 'none', 'rain', 'wind', 'ocean', 'fire', veya 'vinyl'. Yağmur/gece/fırtına/deniz/kamp gibi atmosfer istenirse mutlaka ekle.
- title: Kullanıcının tarifine uyan kısa, hoş Türkçe eser adı (maks. 50 karakter).
- styleSummary: Kullanılan enstrüman ve havayı özetleyen kısa Türkçe açıklama (maks. 80 karakter).`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Kullanıcının müzik isteği (${durationSec} saniye): "${prompt}". Bu tarife özel özgün bir beste JSON'u üret.`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              styleSummary: { type: 'string' },
              bpm: { type: 'number' },
              rootMidi: { type: 'number' },
              swing: { type: 'number' },
              reverb: { type: 'number' },
              leadInstrument: {
                type: 'string',
                enum: [
                  'piano',
                  'strings',
                  'violin',
                  'guitar',
                  'electric_guitar',
                  'oud_saz',
                  'flute',
                  'synth_lead',
                  'brass',
                  'music_box',
                  'bell',
                  'organ',
                  'chip8',
                ],
              },
              padInstrument: {
                type: 'string',
                enum: ['warm_pad', 'strings', 'organ', 'piano', 'guitar', 'none'],
              },
              bassInstrument: {
                type: 'string',
                enum: ['bass_synth', 'bass_acoustic', 'sine_sub', 'none'],
              },
              ambient: {
                type: 'string',
                enum: ['none', 'rain', 'wind', 'ocean', 'fire', 'vinyl'],
              },
              ambientLevel: { type: 'number' },
              scale: { type: 'array', items: { type: 'number' } },
              chords: {
                type: 'array',
                items: { type: 'array', items: { type: 'number' } },
              },
              melody: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    step: { type: 'integer' },
                    semi: { type: 'number' },
                    len: { type: 'number' },
                    vel: { type: 'number' },
                  },
                  required: ['step', 'semi', 'len', 'vel'],
                },
              },
              bassSteps: { type: 'array', items: { type: 'integer' } },
              drums: {
                type: 'object',
                properties: {
                  kick: { type: 'array', items: { type: 'integer' } },
                  snare: { type: 'array', items: { type: 'integer' } },
                  hat: { type: 'array', items: { type: 'integer' } },
                  clap: { type: 'array', items: { type: 'integer' } },
                  rim: { type: 'array', items: { type: 'integer' } },
                  tom: { type: 'array', items: { type: 'integer' } },
                },
                required: ['kick', 'snare', 'hat', 'clap', 'rim', 'tom'],
              },
              arpStyle: {
                type: 'string',
                enum: ['none', 'up', 'down', 'updown', 'strum'],
              },
            },
            required: [
              'title',
              'styleSummary',
              'bpm',
              'rootMidi',
              'swing',
              'reverb',
              'leadInstrument',
              'padInstrument',
              'bassInstrument',
              'ambient',
              'ambientLevel',
              'scale',
              'chords',
              'melody',
              'bassSteps',
              'drums',
              'arpStyle',
            ],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Beste planı üretilemedi.' });
        return;
      }
      const plan = JSON.parse(raw);
      res.json({ plan });
    } catch (error) {
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      res
        .status(status >= 400 && status < 600 ? status : 500)
        .json({ error: 'Özgün beste hazırlanırken bir sorun oluştu.' });
    }
  });

  app.post('/api/media/scene-plan', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY yapılandırılmamış.' });
      return;
    }

    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const prompt = rawPrompt.slice(0, 600);
    if (!prompt) {
      res.status(400).json({ error: 'Sahne tarifi boş olamaz.' });
      return;
    }

    const systemInstruction = `Sen yaratıcı bir sanat yönetmeni ve vektör illüstratörüsün. Kullanıcının tarif ettiği görseli veya videoyu 0..1000 normalize koordinat sisteminde (x:0 sol, 1000 sağ; y:0 üst, 1000 alt) özgün, estetik, katmanlı bir vektör sanat eseri olarak tasarlarsın.
Hazır şablonlar kullanma; kullanıcının istediği her renk, nesne, atmosfer, ışık ve kompozisyonu shapes dizisiyle çiz!
Kurallar:
- skyColors: 3 adet geçerli hex renk (üstten alta gökyüzü/arka plan gradyanı).
- horizonY: 0.2 ile 0.92 arası.
- orb: güneş/ay/ana ışık kaynağı (enabled, x: 0.1-0.9, y: 0.1-0.8, r: 0.03-0.25, color, glowColor).
- water: alt kısımda su/yansıma katmanı (enabled, topColor, bottomColor, reflectionColor).
- weather: 'none' | 'snow' | 'rain' | 'stars' | 'fireflies' | 'embers' | 'petals' | 'meteors' | 'aurora' | 'bubbles'.
- particleColor: hex renk.
- shapes: En az 14, en fazla 45 adet zengin katmanlı vektör şekil (arkadan öne sıralı). Her şekil:
  - kind: 'circle' | 'ellipse' | 'rect' | 'roundRect' | 'polygon' | 'star' | 'wave' | 'ring' | 'rays' | 'cloud' | 'pine' | 'triangle'
  - x, y: 0..1000 merkez veya başlangıç koordinatı
  - w, h: 5..1000 genişlik/yükseklik (circle/star/ring için çap gibi)
  - color: hex renk
  - color2: opsiyonel gradyan ikinci hex renk
  - opacity: 0.08..1.0
  - rotation: derece (-180..180)
  - blur: 0..30 (ışık/sis/bokeh için)
  - motion: 'none' | 'float' | 'drift' | 'pulse' | 'spin' | 'sway'
  - layer: 'back' | 'mid' | 'front'
- label: istenirse kısa ve şık başlık yazısı (normalde boş bırak).
- caption: çizilen eserin kısa Türkçe özeti (maks. 70 karakter).`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Kullanıcının görsel/video isteği: "${prompt}". Özgün katmanlı sahne tasarım JSON'u üret.`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              caption: { type: 'string' },
              skyColors: { type: 'array', items: { type: 'string' } },
              horizonY: { type: 'number' },
              orb: {
                type: 'object',
                properties: {
                  enabled: { type: 'boolean' },
                  x: { type: 'number' },
                  y: { type: 'number' },
                  r: { type: 'number' },
                  color: { type: 'string' },
                  glowColor: { type: 'string' },
                },
                required: ['enabled', 'x', 'y', 'r', 'color', 'glowColor'],
              },
              water: {
                type: 'object',
                properties: {
                  enabled: { type: 'boolean' },
                  topColor: { type: 'string' },
                  bottomColor: { type: 'string' },
                  reflectionColor: { type: 'string' },
                },
                required: ['enabled', 'topColor', 'bottomColor', 'reflectionColor'],
              },
              weather: {
                type: 'string',
                enum: [
                  'none',
                  'snow',
                  'rain',
                  'stars',
                  'fireflies',
                  'embers',
                  'petals',
                  'meteors',
                  'aurora',
                  'bubbles',
                ],
              },
              particleColor: { type: 'string' },
              shapes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    kind: {
                      type: 'string',
                      enum: [
                        'circle',
                        'ellipse',
                        'rect',
                        'roundRect',
                        'polygon',
                        'star',
                        'wave',
                        'ring',
                        'rays',
                        'cloud',
                        'pine',
                        'triangle',
                      ],
                    },
                    x: { type: 'number' },
                    y: { type: 'number' },
                    w: { type: 'number' },
                    h: { type: 'number' },
                    color: { type: 'string' },
                    color2: { type: 'string' },
                    opacity: { type: 'number' },
                    rotation: { type: 'number' },
                    blur: { type: 'number' },
                    motion: {
                      type: 'string',
                      enum: ['none', 'float', 'drift', 'pulse', 'spin', 'sway'],
                    },
                    layer: {
                      type: 'string',
                      enum: ['back', 'mid', 'front'],
                    },
                  },
                  required: [
                    'kind',
                    'x',
                    'y',
                    'w',
                    'h',
                    'color',
                    'opacity',
                    'rotation',
                    'blur',
                    'motion',
                    'layer',
                  ],
                },
              },
              label: { type: 'string' },
            },
            required: [
              'caption',
              'skyColors',
              'horizonY',
              'orb',
              'water',
              'weather',
              'particleColor',
              'shapes',
            ],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Sahne tasarımı üretilemedi.' });
        return;
      }
      const plan = JSON.parse(raw);
      res.json({ plan });
    } catch (error) {
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      res
        .status(status >= 400 && status < 600 ? status : 500)
        .json({ error: 'Özgün sahne hazırlanırken bir sorun oluştu.' });
    }
  });

  app.post('/api/search-links', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY yapılandırılmamış.' });
      return;
    }

    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const query = rawQuery.slice(0, 220);
    if (!query) {
      res.status(400).json({ error: 'Arama sorgusu boş olamaz.' });
      return;
    }

    const preferredDomain =
      typeof req.body?.preferredDomain === 'string'
        ? req.body.preferredDomain.trim().toLowerCase().slice(0, 80)
        : '';

    const extractYtId = (urlStr: string): string | null => {
      try {
        const u = new URL(urlStr);
        const h = u.hostname.replace(/^www\./, '').toLowerCase();
        if (h === 'youtu.be') {
          const id = u.pathname.slice(1).split('/')[0];
          return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
        }
        if (h === 'youtube.com' || h === 'm.youtube.com' || h === 'music.youtube.com') {
          const v = u.searchParams.get('v');
          if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
          const parts = u.pathname.split('/').filter(Boolean);
          if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
            return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
          }
        }
      } catch {
        return null;
      }
      return null;
    };

    try {
      const prompt = preferredDomain
        ? `Kullanıcı "${query}" için doğrudan ${preferredDomain} üzerindeki en uygun gerçek bağlantıları istiyor. Google Araması ile bul ve tek kısa Türkçe cümleyle özetle.`
        : `Kullanıcı "${query}" için en uygun gerçek web bağlantılarını istiyor. Google Araması ile bul ve tek kısa Türkçe cümleyle özetle.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const found: Array<{
        kind: 'video' | 'link';
        label: string;
        url: string;
        embedUrl?: string;
        subtitle: string;
        score: number;
      }> = [];
      const seen = new Set<string>();

      const pushLink = (urlRaw: string, titleRaw?: string) => {
        try {
          const parsed = new URL(urlRaw);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return;
          const normalized = parsed.toString();
          if (seen.has(normalized)) return;
          seen.add(normalized);
          const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();
          const ytId = extractYtId(normalized);
          const isVideo =
            Boolean(ytId) || /youtube|youtu\.be|vimeo|dailymotion|tiktok|twitch|kick/.test(hostname);
          const domainBoost =
            preferredDomain && (hostname === preferredDomain || hostname.endsWith(`.${preferredDomain}`))
              ? 10
              : 0;
          const cleanTitle = (titleRaw ?? '').trim().slice(0, 90) || hostname;
          found.push({
            kind: isVideo ? 'video' : 'link',
            label: cleanTitle,
            url: normalized,
            embedUrl: ytId ? `https://www.youtube.com/embed/${ytId}` : undefined,
            subtitle: hostname,
            score: domainBoost + (ytId ? 3 : 0),
          });
        } catch {
          // ignore malformed URL
        }
      };

      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  pushLink(ann.url, ann.title);
                }
              }
            }
          }
        }
      }

      found.sort((a, b) => b.score - a.score);
      const links = found.slice(0, 5).map(({ score: _score, ...rest }) => rest);
      const summary = interaction.output_text?.trim() || '';

      res.json({
        reply: summary,
        links,
      });
    } catch (error) {
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      res
        .status(status >= 400 && status < 600 ? status : 500)
        .json({ error: 'Bağlantı araması şu an yapılamadı.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Guddusi sunucusu http://0.0.0.0:${PORT} adresinde çalışıyor.`);
  });
}

startServer().catch((err) => {
  console.error('Sunucu başlatılamadı:', err);
  process.exit(1);
});
