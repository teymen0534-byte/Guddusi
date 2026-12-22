export type LeadInstrument =
  | 'piano'
  | 'strings'
  | 'violin'
  | 'guitar'
  | 'electric_guitar'
  | 'oud_saz'
  | 'flute'
  | 'synth_lead'
  | 'brass'
  | 'music_box'
  | 'bell'
  | 'organ'
  | 'chip8';

export type PadInstrument = 'warm_pad' | 'strings' | 'organ' | 'piano' | 'guitar' | 'none';
export type BassInstrument = 'bass_synth' | 'bass_acoustic' | 'sine_sub' | 'none';
export type AmbientTexture = 'none' | 'rain' | 'wind' | 'ocean' | 'fire' | 'vinyl';
export type ArpStyle = 'none' | 'up' | 'down' | 'updown' | 'strum';

export interface MelodyNote {
  step: number; // 0..63 (4 bars x 16 steps)
  semi: number; // semitones relative to rootMidi
  len: number; // duration in 16th steps
  vel: number; // 0..1
}

export interface DrumGrid {
  kick: number[];
  snare: number[];
  hat: number[];
  clap: number[];
  rim: number[];
  tom: number[];
}

export interface MusicPlan {
  title: string;
  styleSummary: string;
  bpm: number;
  rootMidi: number;
  swing: number;
  reverb: number;
  leadInstrument: LeadInstrument;
  padInstrument: PadInstrument;
  bassInstrument: BassInstrument;
  ambient: AmbientTexture;
  ambientLevel: number;
  scale: number[];
  chords: number[][];
  melody: MelodyNote[];
  bassSteps: number[];
  drums: DrumGrid;
  arpStyle: ArpStyle;
}

function hashStr(str: string): number {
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

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function sanitizePlan(raw: Partial<MusicPlan>, fallbackTitle: string): MusicPlan {
  const scale =
    Array.isArray(raw.scale) && raw.scale.length >= 4
      ? raw.scale.map((n) => clamp(Math.round(Number(n) || 0), -12, 24))
      : [0, 2, 3, 5, 7, 8, 10, 12];

  const chords =
    Array.isArray(raw.chords) && raw.chords.length >= 2
      ? raw.chords
          .slice(0, 8)
          .map((c) =>
            Array.isArray(c) && c.length >= 2
              ? c.slice(0, 5).map((n) => clamp(Math.round(Number(n) || 0), -12, 24))
              : [0, 4, 7],
          )
      : [
          [0, 3, 7],
          [5, 8, 12],
          [7, 10, 14],
          [0, 3, 7],
        ];

  const melody: MelodyNote[] =
    Array.isArray(raw.melody) && raw.melody.length > 0
      ? raw.melody
          .slice(0, 64)
          .map((m) => ({
            step: clamp(Math.round(Number(m.step) || 0), 0, 63),
            semi: clamp(Number(m.semi) || 0, -12, 28),
            len: clamp(Number(m.len) || 2, 0.5, 16),
            vel: clamp(Number(m.vel) || 0.7, 0.15, 1),
          }))
      : [];

  const normalizeRow = (arr: unknown): number[] => {
    const out = new Array(16).fill(0);
    if (Array.isArray(arr)) {
      for (let i = 0; i < Math.min(16, arr.length); i += 1) {
        out[i] = arr[i] ? 1 : 0;
      }
    }
    return out;
  };

  return {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : fallbackTitle,
    styleSummary:
      typeof raw.styleSummary === 'string' && raw.styleSummary.trim()
        ? raw.styleSummary.trim()
        : 'Özel beste',
    bpm: clamp(Math.round(Number(raw.bpm) || 96), 50, 175),
    rootMidi: clamp(Math.round(Number(raw.rootMidi) || 57), 45, 72),
    swing: clamp(Number(raw.swing) || 0, 0, 0.35),
    reverb: clamp(Number(raw.reverb) || 0.32, 0, 0.85),
    leadInstrument: raw.leadInstrument || 'piano',
    padInstrument: raw.padInstrument || 'warm_pad',
    bassInstrument: raw.bassInstrument || 'bass_acoustic',
    ambient: raw.ambient || 'none',
    ambientLevel: clamp(Number(raw.ambientLevel) || 0.18, 0, 0.5),
    scale,
    chords,
    melody,
    bassSteps: Array.isArray(raw.bassSteps)
      ? raw.bassSteps
          .map((s) => Math.round(Number(s)))
          .filter((s) => Number.isFinite(s) && s >= 0 && s < 16)
      : [0, 8],
    drums: {
      kick: normalizeRow(raw.drums?.kick),
      snare: normalizeRow(raw.drums?.snare),
      hat: normalizeRow(raw.drums?.hat),
      clap: normalizeRow(raw.drums?.clap),
      rim: normalizeRow(raw.drums?.rim),
      tom: normalizeRow(raw.drums?.tom),
    },
    arpStyle: raw.arpStyle || 'none',
  };
}

/**
 * Dynamically builds a bespoke offline arrangement derived from the exact prompt
 * words (used only when the server/internet is unavailable).
 */
export function buildLocalDynamicPlan(prompt: string, nonce = Date.now()): MusicPlan {
  const lower = prompt.toLocaleLowerCase('tr-TR');
  const rand = mulberry32(hashStr(`${lower}:${nonce}`));

  // Mood & tempo extracted freely from prompt words
  let bpm = Math.round(78 + rand() * 44);
  if (/çok\s*yavaş|ninni|uyku|meditasyon|dingin|uzun/.test(lower)) bpm = Math.round(58 + rand() * 14);
  else if (/yavaş|sakin|hüzün|üzgün|duygusal|ağla|gece|yağmur/.test(lower)) bpm = Math.round(66 + rand() * 18);
  else if (/hızlı|enerjik|koş|yarış|parti|dans|düğün|halay|tekno|metal/.test(lower)) bpm = Math.round(124 + rand() * 34);
  else if (/orta|yürüyüş|neşeli|mutlu/.test(lower)) bpm = Math.round(98 + rand() * 20);

  // Scale derived from mood/culture hints
  let scale: number[] = [0, 2, 4, 5, 7, 9, 11, 12];
  let chords: number[][] = [
    [0, 4, 7],
    [7, 11, 14],
    [9, 12, 16],
    [5, 9, 12],
  ];
  if (/hicaz|türk|arabesk|oryantal|doğu|osmanlı|bağlama|saz|ud/.test(lower)) {
    scale = [0, 1, 4, 5, 7, 8, 10, 12];
    chords = [
      [0, 4, 7],
      [1, 5, 8],
      [5, 8, 12],
      [0, 4, 7],
    ];
  } else if (/hüzün|üzgün|korku|gerilim|karanlık|yalnız|kırık|drama|ajan|gizem/.test(lower)) {
    scale = [0, 2, 3, 5, 7, 8, 10, 12];
    chords = [
      [0, 3, 7],
      [8, 12, 15],
      [5, 8, 12],
      [7, 10, 14],
    ];
  } else if (/blues|caz|jazz|kahve|saksafon/.test(lower)) {
    scale = [0, 3, 5, 6, 7, 10, 12];
    chords = [
      [0, 4, 7, 10],
      [5, 9, 12, 15],
      [0, 4, 7, 10],
      [7, 11, 14, 17],
    ];
  } else if (/rüya|uzay|büyü|masal|çocuk|oyuncak|gökkuşağ/.test(lower)) {
    scale = [0, 2, 4, 6, 7, 9, 11, 12]; // Lydian
    chords = [
      [0, 4, 7, 11],
      [2, 6, 9, 14],
      [9, 12, 16, 19],
      [7, 11, 14, 19],
    ];
  }

  // Instrument selection from prompt
  let leadInstrument: LeadInstrument = 'piano';
  if (/keman|yaylı|çello/.test(lower)) leadInstrument = 'violin';
  else if (/flüt|ney|kaval|düdk/.test(lower)) leadInstrument = 'flute';
  else if (/bağlama|saz|ud|kanun|türkü/.test(lower)) leadInstrument = 'oud_saz';
  else if (/elektro\s*gitar|rock|metal/.test(lower)) leadInstrument = 'electric_guitar';
  else if (/gitar|akustik|ispanyol|kamp/.test(lower)) leadInstrument = 'guitar';
  else if (/kutu|ninni|bebek|çocuk/.test(lower)) leadInstrument = 'music_box';
  else if (/çan|kilise|noel|kış|kar/.test(lower)) leadInstrument = 'bell';
  else if (/org|katedral|gotik/.test(lower)) leadInstrument = 'organ';
  else if (/8\s*bit|retro|atari|arcade|piksel/.test(lower)) leadInstrument = 'chip8';
  else if (/borazan|trompet|bando|marş|kahraman|epik|savaş/.test(lower)) leadInstrument = 'brass';
  else if (/synth|tekno|elektronik|siber|uzay|lazer/.test(lower)) leadInstrument = 'synth_lead';
  else if (/piyano/.test(lower)) leadInstrument = 'piano';
  else {
    const pool: LeadInstrument[] = ['piano', 'guitar', 'violin', 'flute', 'synth_lead', 'bell'];
    leadInstrument = pool[Math.floor(rand() * pool.length)];
  }

  let padInstrument: PadInstrument = 'warm_pad';
  if (/yaylı|orkestra|film|sinematik|hüzün/.test(lower)) padInstrument = 'strings';
  else if (/org/.test(lower)) padInstrument = 'organ';
  else if (/gitar|akustik/.test(lower)) padInstrument = 'guitar';
  else if (/8\s*bit|atari/.test(lower)) padInstrument = 'none';

  let ambient: AmbientTexture = 'none';
  if (/yağmur|fırtına|ıslak/.test(lower)) ambient = 'rain';
  else if (/deniz|dalga|okyanus|sahil/.test(lower)) ambient = 'ocean';
  else if (/rüzgar|dağ|orman|kış|kar/.test(lower)) ambient = 'wind';
  else if (/ateş|şömine|kamp/.test(lower)) ambient = 'fire';
  else if (/plak|nostalji|eski|lo-?fi/.test(lower)) ambient = 'vinyl';

  const quiet = /ninni|sakin|uyku|meditasyon|yalnız|piyano\s*solo/.test(lower);
  const heavy = /dans|parti|tekno|rock|metal|rap|beat|hip\s*hop|düğün|halay|yarış/.test(lower);

  const kick = new Array(16).fill(0);
  const snare = new Array(16).fill(0);
  const hat = new Array(16).fill(0);
  const clap = new Array(16).fill(0);
  const rim = new Array(16).fill(0);
  const tom = new Array(16).fill(0);

  if (!quiet) {
    if (heavy) {
      [0, 4, 8, 12].forEach((i) => (kick[i] = 1));
      [4, 12].forEach((i) => {
        snare[i] = 1;
        if (rand() > 0.45) clap[i] = 1;
      });
      for (let i = 0; i < 16; i += 2) hat[i] = 1;
      if (rand() > 0.4) [2, 6, 10, 14].forEach((i) => (hat[i] = 1));
    } else if (/türk|halay|düğün|saz/.test(lower)) {
      [0, 6, 8, 14].forEach((i) => (kick[i] = 1));
      [4, 12].forEach((i) => (rim[i] = 1));
      [2, 10].forEach((i) => (tom[i] = 1));
      for (let i = 0; i < 16; i += 2) hat[i] = 1;
    } else {
      kick[0] = 1;
      kick[10] = 1;
      snare[4] = 1;
      snare[12] = 1;
      [0, 4, 8, 12].forEach((i) => (hat[i] = 1));
    }
  }

  // Unique prompt-seeded melodic motif repeated & varied across 4 bars (64 steps)
  const melody: MelodyNote[] = [];
  const motif: Array<{ step: number; degIdx: number; len: number; vel: number }> = [];
  for (let s = 0; s < 16; s += rand() > 0.5 ? 2 : 3) {
    if (rand() < 0.22) continue;
    motif.push({
      step: s,
      degIdx: Math.floor(rand() * scale.length),
      len: Math.max(1, Math.min(4, Math.round(1 + rand() * 3))),
      vel: 0.58 + rand() * 0.34,
    });
  }
  for (let bar = 0; bar < 4; bar += 1) {
    motif.forEach((n, idx) => {
      const shift = bar === 2 && idx % 2 === 0 ? 1 : bar === 3 && idx === motif.length - 1 ? 0 : 0;
      const deg = (n.degIdx + shift) % scale.length;
      melody.push({
        step: bar * 16 + n.step,
        semi: scale[deg] + (rand() > 0.8 ? 12 : 0),
        len: n.len,
        vel: n.vel,
      });
    });
  }

  return sanitizePlan(
    {
      title: prompt.slice(0, 48),
      styleSummary: `${bpm} BPM · ${leadInstrument.replace('_', ' ')}`,
      bpm,
      rootMidi: 54 + Math.floor(rand() * 9),
      swing: /caz|jazz|lo-?fi|blues/.test(lower) ? 0.16 : 0,
      reverb: quiet || ambient !== 'none' ? 0.52 : 0.3,
      leadInstrument,
      padInstrument,
      bassInstrument: quiet ? 'sine_sub' : heavy ? 'bass_synth' : 'bass_acoustic',
      ambient,
      ambientLevel: ambient === 'none' ? 0 : 0.22,
      scale,
      chords,
      melody,
      bassSteps: heavy ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 8],
      drums: { kick, snare, hat, clap, rim, tom },
      arpStyle: /büyü|masal|uzay|rüya|gitar/.test(lower) ? 'updown' : 'none',
    },
    prompt.slice(0, 48),
  );
}

export async function fetchMusicPlan(prompt: string, durationSec: number): Promise<MusicPlan> {
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const res = await fetch('/api/media/music-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, durationSec }),
      });
      if (res.ok) {
        const data = (await res.json()) as { plan?: Partial<MusicPlan> };
        if (data.plan) {
          return sanitizePlan(data.plan, prompt.slice(0, 48));
        }
      }
    } catch {
      // fall back to local dynamic prompt-derived synthesis
    }
  }
  return buildLocalDynamicPlan(prompt);
}

function createReverbImpulse(ctx: BaseAudioContext, seconds = 2.4, decay = 2.4): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

function scheduleAmbientLayer(
  ctx: BaseAudioContext,
  dest: AudioNode,
  ambient: AmbientTexture,
  level: number,
  durationSec: number,
  startOffset: number,
): void {
  if (ambient === 'none' || level <= 0.01) return;
  const len = Math.floor(ctx.sampleRate * Math.min(durationSec + 0.5, 46));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      if (ambient === 'rain' || ambient === 'wind' || ambient === 'ocean') {
        last = (last + 0.03 * white) / 1.03;
        data[i] = ambient === 'rain' ? white * 0.45 + last * 1.4 : last * 3.1;
      } else if (ambient === 'fire') {
        const pop = Math.random() > 0.9992 ? (Math.random() * 2 - 1) * 2.2 : 0;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 2.2 + pop;
      } else if (ambient === 'vinyl') {
        const crackle = Math.random() > 0.9985 ? (Math.random() * 2 - 1) * 0.9 : 0;
        data[i] = white * 0.06 + crackle;
      }
    }
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  if (ambient === 'rain') {
    filter.type = 'bandpass';
    filter.frequency.value = 2100;
    filter.Q.value = 0.45;
  } else if (ambient === 'wind') {
    filter.type = 'bandpass';
    filter.frequency.value = 460;
    filter.Q.value = 1.6;
  } else if (ambient === 'ocean') {
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 340;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(startOffset);
    lfo.stop(startOffset + durationSec + 0.2);
  } else if (ambient === 'fire') {
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
  } else {
    filter.type = 'highpass';
    filter.frequency.value = 1600;
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startOffset);
  gain.gain.linearRampToValueAtTime(level * 0.35, startOffset + 0.8);
  gain.gain.setValueAtTime(level * 0.35, Math.max(startOffset + 1, startOffset + durationSec - 1));
  gain.gain.linearRampToValueAtTime(0.0001, startOffset + durationSec);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(startOffset);
  src.stop(startOffset + durationSec + 0.1);
}

function scheduleInstrumentNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  time: number,
  duration: number,
  instrument: LeadInstrument | PadInstrument | BassInstrument,
  velocity: number,
  pan = 0,
): void {
  if (instrument === 'none') return;
  const freq = midiToFreq(midi);
  const safeDur = Math.max(0.06, duration);
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';

  let outNode: AudioNode = gain;
  if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    gain.connect(panner);
    outNode = panner;
  }
  outNode.connect(dest);

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  let useOsc2 = false;
  let osc2GainLevel = 0.35;

  let attack = 0.02;
  let peak = 0.16 * velocity;
  let cutoff = 2400;

  switch (instrument) {
    case 'piano':
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, time);
      useOsc2 = true;
      osc2GainLevel = 0.28;
      attack = 0.012;
      peak = 0.2 * velocity;
      cutoff = 3000;
      break;
    case 'strings':
    case 'warm_pad':
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc2.detune.setValueAtTime(8, time);
      osc1.detune.setValueAtTime(-7, time);
      useOsc2 = true;
      osc2GainLevel = 0.5;
      attack = Math.min(0.45, safeDur * 0.38);
      peak = 0.08 * velocity;
      cutoff = instrument === 'strings' ? 1450 : 950;
      break;
    case 'violin':
      osc1.type = 'sawtooth';
      attack = Math.min(0.18, safeDur * 0.25);
      peak = 0.13 * velocity;
      cutoff = 1900;
      {
        const vib = ctx.createOscillator();
        const vibGain = ctx.createGain();
        vib.frequency.value = 5.6;
        vibGain.gain.value = 4.2;
        vib.connect(vibGain);
        vibGain.connect(osc1.frequency);
        vib.start(time);
        vib.stop(time + safeDur + 0.05);
      }
      break;
    case 'flute':
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, time);
      useOsc2 = true;
      osc2GainLevel = 0.14;
      attack = Math.min(0.11, safeDur * 0.2);
      peak = 0.17 * velocity;
      cutoff = 2400;
      {
        const vib = ctx.createOscillator();
        const vibGain = ctx.createGain();
        vib.frequency.value = 4.8;
        vibGain.gain.value = 3.0;
        vib.connect(vibGain);
        vibGain.connect(osc1.frequency);
        vib.start(time);
        vib.stop(time + safeDur + 0.05);
      }
      break;
    case 'oud_saz':
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.5, time);
      useOsc2 = true;
      osc2GainLevel = 0.22;
      attack = 0.008;
      peak = 0.19 * velocity;
      cutoff = 3400;
      break;
    case 'guitar':
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq * 2, time);
      useOsc2 = true;
      osc2GainLevel = 0.14;
      attack = 0.008;
      peak = 0.17 * velocity;
      cutoff = 2600;
      break;
    case 'electric_guitar':
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc2.detune.setValueAtTime(5, time);
      useOsc2 = true;
      osc2GainLevel = 0.25;
      attack = 0.01;
      peak = 0.11 * velocity;
      cutoff = 2400;
      break;
    case 'music_box':
    case 'bell':
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * (instrument === 'bell' ? 2.756 : 3.0), time);
      useOsc2 = true;
      osc2GainLevel = instrument === 'bell' ? 0.35 : 0.22;
      attack = 0.005;
      peak = 0.16 * velocity;
      cutoff = 5200;
      break;
    case 'organ':
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, time);
      useOsc2 = true;
      osc2GainLevel = 0.45;
      attack = 0.03;
      peak = 0.11 * velocity;
      cutoff = 2000;
      break;
    case 'brass':
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc2.detune.setValueAtTime(4, time);
      useOsc2 = true;
      osc2GainLevel = 0.45;
      attack = 0.07;
      peak = 0.12 * velocity;
      cutoff = 2600;
      break;
    case 'chip8':
      osc1.type = 'square';
      attack = 0.004;
      peak = 0.08 * velocity;
      cutoff = 4200;
      break;
    case 'synth_lead':
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc2.detune.setValueAtTime(-6, time);
      useOsc2 = true;
      osc2GainLevel = 0.3;
      attack = 0.015;
      peak = 0.11 * velocity;
      cutoff = 3000;
      break;
    case 'bass_synth':
      osc1.type = 'sawtooth';
      attack = 0.01;
      peak = 0.22 * velocity;
      cutoff = 520;
      break;
    case 'bass_acoustic':
      osc1.type = 'triangle';
      attack = 0.014;
      peak = 0.28 * velocity;
      cutoff = 420;
      break;
    case 'sine_sub':
    default:
      osc1.type = 'sine';
      attack = 0.025;
      peak = 0.28 * velocity;
      cutoff = 280;
      break;
  }

  osc1.frequency.setValueAtTime(freq, time);
  filter.frequency.setValueAtTime(cutoff, time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.42), time + safeDur);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(peak, time + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur);

  osc1.connect(filter);
  if (useOsc2) {
    const g2 = ctx.createGain();
    g2.gain.value = osc2GainLevel;
    osc2.connect(g2);
    g2.connect(filter);
    osc2.start(time);
    osc2.stop(time + safeDur + 0.08);
  }
  filter.connect(gain);
  osc1.start(time);
  osc1.stop(time + safeDur + 0.08);
}

function scheduleNoiseDrum(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  type: 'snare' | 'hat' | 'clap' | 'rim',
  peak: number,
): void {
  const dur = type === 'hat' ? 0.055 : type === 'rim' ? 0.06 : type === 'clap' ? 0.14 : 0.18;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  if (type === 'hat') {
    filter.type = 'highpass';
    filter.frequency.value = 6800;
  } else if (type === 'rim') {
    filter.type = 'bandpass';
    filter.frequency.value = 980;
    filter.Q.value = 3.2;
  } else if (type === 'clap') {
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 1.1;
  } else {
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(peak, time);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(time);
}

function scheduleKickOrTom(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  startFreq: number,
  endFreq: number,
  peak: number,
  dur = 0.28,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(startFreq, time);
  osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.5);
  gain.gain.setValueAtTime(peak, time);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + dur + 0.03);
}

export function scheduleMusicPlan(
  ctx: BaseAudioContext,
  dest: AudioNode,
  plan: MusicPlan,
  durationSec: number,
  startOffset = 0,
): void {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.ratio.value = 3.2;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, startOffset);
  master.gain.linearRampToValueAtTime(0.85, startOffset + 0.3);
  master.gain.setValueAtTime(0.85, Math.max(startOffset + 0.4, startOffset + durationSec - 1.4));
  master.gain.linearRampToValueAtTime(0.0001, startOffset + durationSec);

  const reverb = ctx.createConvolver();
  reverb.buffer = createReverbImpulse(ctx, 2.3, 2.4);
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = clamp(plan.reverb, 0, 0.85);

  master.connect(compressor);
  reverb.connect(reverbGain);
  reverbGain.connect(compressor);
  compressor.connect(dest);

  scheduleAmbientLayer(ctx, master, plan.ambient, plan.ambientLevel, durationSec, startOffset);

  const stepSec = 60 / plan.bpm / 4;
  const barSec = stepSec * 16;
  const totalBars = Math.max(1, Math.ceil(durationSec / barSec));

  const getStepTime = (absStep: number) => {
    const swingOffset = absStep % 2 === 1 ? stepSec * plan.swing : 0;
    return startOffset + absStep * stepSec + swingOffset;
  };

  for (let bar = 0; bar < totalBars; bar += 1) {
    const chord = plan.chords[bar % plan.chords.length];
    const barStartStep = bar * 16;
    const barStartTime = startOffset + bar * barSec;
    if (barStartTime >= startOffset + durationSec) break;

    // Pad / Chords
    if (plan.padInstrument !== 'none') {
      chord.forEach((semi, idx) => {
        const offset = plan.arpStyle === 'strum' ? idx * 0.045 : 0;
        const pan = (idx - (chord.length - 1) / 2) * 0.25;
        scheduleInstrumentNote(
          ctx,
          reverb,
          plan.rootMidi + semi,
          barStartTime + offset,
          barSec * 0.96,
          plan.padInstrument,
          0.62,
          pan,
        );
      });
    }

    // Optional arpeggio layer derived from plan
    if (plan.arpStyle === 'up' || plan.arpStyle === 'down' || plan.arpStyle === 'updown') {
      const seq =
        plan.arpStyle === 'down'
          ? [...chord].reverse()
          : plan.arpStyle === 'updown'
            ? [...chord, ...chord.slice(1, -1).reverse()]
            : chord;
      for (let s = 0; s < 16; s += 2) {
        const nt = getStepTime(barStartStep + s);
        if (nt >= startOffset + durationSec) break;
        const semi = seq[(s / 2) % seq.length] + 12;
        scheduleInstrumentNote(
          ctx,
          reverb,
          plan.rootMidi + semi,
          nt,
          stepSec * 2.2,
          plan.leadInstrument === 'violin' ? 'piano' : plan.leadInstrument,
          0.26,
          Math.sin(s * 0.6) * 0.45,
        );
      }
    }

    // Bass line
    if (plan.bassInstrument !== 'none') {
      for (const bs of plan.bassSteps) {
        const nt = getStepTime(barStartStep + bs);
        if (nt >= startOffset + durationSec) break;
        const bassMidi = plan.rootMidi + chord[0] - 12;
        scheduleInstrumentNote(
          ctx,
          master,
          bassMidi,
          nt,
          stepSec * Math.max(2, Math.floor(16 / Math.max(1, plan.bassSteps.length))),
          plan.bassInstrument,
          0.8,
          0,
        );
      }
    }

    // Drums
    for (let s = 0; s < 16; s += 1) {
      const nt = getStepTime(barStartStep + s);
      if (nt >= startOffset + durationSec) break;
      if (plan.drums.kick[s]) scheduleKickOrTom(ctx, master, nt, 150, 42, 0.56, 0.28);
      if (plan.drums.snare[s]) scheduleNoiseDrum(ctx, master, nt, 'snare', 0.21);
      if (plan.drums.hat[s]) scheduleNoiseDrum(ctx, master, nt, 'hat', s % 4 === 0 ? 0.085 : 0.055);
      if (plan.drums.clap[s]) scheduleNoiseDrum(ctx, reverb, nt, 'clap', 0.16);
      if (plan.drums.rim[s]) scheduleNoiseDrum(ctx, master, nt, 'rim', 0.16);
      if (plan.drums.tom[s]) scheduleKickOrTom(ctx, master, nt, 210, 95, 0.34, 0.2);
    }
  }

  // Bespoke melody loop (4 bars = 64 steps, repeating across duration)
  const melodyLoops = Math.ceil(totalBars / 4);
  for (let loop = 0; loop < melodyLoops; loop += 1) {
    const loopOffsetSteps = loop * 64;
    for (const note of plan.melody) {
      const absStep = loopOffsetSteps + note.step;
      const nt = getStepTime(absStep);
      if (nt >= startOffset + durationSec) continue;
      // Subtle octave lift on final chorus repeat for musical arc
      const lift = loop === 1 && note.step % 16 === 0 && plan.melody.length > 8 ? 12 : 0;
      const midi = plan.rootMidi + note.semi + lift;
      const pan = Math.sin(note.step * 0.3) * 0.25;
      scheduleInstrumentNote(
        ctx,
        reverb,
        midi,
        nt,
        stepSec * note.len * 1.15,
        plan.leadInstrument,
        note.vel,
        pan,
      );
      scheduleInstrumentNote(
        ctx,
        master,
        midi,
        nt,
        stepSec * note.len * 1.05,
        plan.leadInstrument,
        note.vel * 0.45,
        pan,
      );
    }
  }
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = buffer.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch += 1) channels.push(buffer.getChannelData(ch));

  let offset = 44;
  for (let i = 0; i < buffer.length; i += 1) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function generateFreeMusic(
  prompt: string,
  durationSec = 24,
): Promise<{ url: string; blob: Blob; mimeType: string; filename: string; text: string }> {
  const safeDuration = Math.max(10, Math.min(45, durationSec));
  const plan = await fetchMusicPlan(prompt, safeDuration);

  const sampleRate = 44100;
  const offline = new OfflineAudioContext(2, Math.floor(sampleRate * safeDuration), sampleRate);
  scheduleMusicPlan(offline, offline.destination, plan, safeDuration, 0);
  const rendered = await offline.startRendering();
  const blob = encodeWav(rendered);
  const url = URL.createObjectURL(blob);

  return {
    url,
    blob,
    mimeType: 'audio/wav',
    filename: `guddusi-muzik-${Date.now()}.wav`,
    text: `“${plan.title}” (${safeDuration} sn · ${plan.styleSummary}) senin tarifine özel olarak sıfırdan bestelendi!`,
  };
}
