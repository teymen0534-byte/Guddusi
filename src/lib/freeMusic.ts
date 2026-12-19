export type MusicStyle =
  | 'piano'
  | 'lofi'
  | 'electronic'
  | 'cinematic'
  | 'acoustic'
  | 'turkish';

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

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function detectMusicStyle(prompt: string): MusicStyle {
  const lower = prompt.toLocaleLowerCase('tr-TR');
  if (/türk|turk|oryantal|hicaz|bağlama|baglama|saz|ud\b|ney\b|nostalji/.test(lower)) return 'turkish';
  if (/lo-?fi|chill|kahve|ders|rahat\s*beat|gece\s*beat/.test(lower)) return 'lofi';
  if (/epik|sinematik|film|dramatik|savaş|savas|ajan|gerilim|korku/.test(lower)) return 'cinematic';
  if (/gitar|akustik|neşeli|neseli|mutlu|yaz|folk|kamp/.test(lower)) return 'acoustic';
  if (/enerjik|hareketli|pop|dans|parti|elektronik|tekno|rap|beat|hip\s*hop/.test(lower)) return 'electronic';
  return 'piano';
}

const STYLE_CONFIG: Record<
  MusicStyle,
  {
    label: string;
    bpm: number;
    rootMidi: number;
    scale: number[];
    chords: number[][];
  }
> = {
  piano: {
    label: 'Sakin piyano',
    bpm: 72,
    rootMidi: 60, // C4
    scale: [0, 2, 4, 7, 9, 12, 14],
    chords: [
      [0, 4, 7, 11],
      [9, 12, 16, 19],
      [5, 9, 12, 16],
      [7, 11, 14, 17],
    ],
  },
  lofi: {
    label: 'Lo-Fi beat',
    bpm: 80,
    rootMidi: 57, // A3
    scale: [0, 3, 5, 7, 10, 12, 15],
    chords: [
      [0, 3, 7, 10],
      [5, 8, 12, 15],
      [3, 7, 10, 14],
      [7, 10, 14, 17],
    ],
  },
  electronic: {
    label: 'Enerjik elektronik',
    bpm: 122,
    rootMidi: 57, // A3
    scale: [0, 3, 5, 7, 10, 12, 15],
    chords: [
      [0, 3, 7],
      [8, 12, 15],
      [3, 7, 10],
      [10, 14, 17],
    ],
  },
  cinematic: {
    label: 'Sinematik tema',
    bpm: 76,
    rootMidi: 50, // D3
    scale: [0, 2, 3, 7, 8, 12, 15],
    chords: [
      [0, 7, 12, 15],
      [8, 12, 15, 19],
      [5, 12, 17, 20],
      [7, 11, 14, 19],
    ],
  },
  acoustic: {
    label: 'Akustik gitar',
    bpm: 102,
    rootMidi: 55, // G3
    scale: [0, 2, 4, 7, 9, 12, 14],
    chords: [
      [0, 4, 7, 12],
      [7, 11, 14, 19],
      [9, 12, 16, 21],
      [5, 9, 12, 17],
    ],
  },
  turkish: {
    label: 'Hicaz melodi',
    bpm: 94,
    rootMidi: 57, // A3 Hicaz
    scale: [0, 1, 4, 5, 7, 8, 10, 12],
    chords: [
      [0, 4, 7],
      [1, 5, 8],
      [5, 8, 12],
      [0, 4, 7],
    ],
  },
};

function createReverbImpulse(ctx: BaseAudioContext, seconds = 2.2, decay = 2.6): AudioBuffer {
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

function scheduleKick(ctx: BaseAudioContext, dest: AudioNode, time: number, gainPeak = 0.65): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
  gain.gain.setValueAtTime(gainPeak, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + 0.3);
}

function scheduleSnare(ctx: BaseAudioContext, dest: AudioNode, time: number, gainPeak = 0.22): void {
  const len = Math.floor(ctx.sampleRate * 0.16);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(time);
}

function scheduleHat(ctx: BaseAudioContext, dest: AudioNode, time: number, gainPeak = 0.08): void {
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 6500;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(time);
}

function scheduleNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  time: number,
  duration: number,
  type: OscillatorType,
  peak: number,
  cutoff = 2400,
): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(midiToFreq(midi), time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(300, cutoff * 0.45), time + duration);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(peak, time + Math.min(0.035, duration * 0.12));
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + duration + 0.05);
}

export function scheduleMusicArrangement(
  ctx: BaseAudioContext,
  dest: AudioNode,
  prompt: string,
  durationSec: number,
  startOffset = 0,
): MusicStyle {
  const style = detectMusicStyle(prompt);
  const cfg = STYLE_CONFIG[style];
  const rand = mulberry32(hashStr(`${prompt.toLocaleLowerCase('tr-TR')}:${Math.round(durationSec)}`));

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, startOffset);
  master.gain.linearRampToValueAtTime(0.75, startOffset + 0.35);
  master.gain.setValueAtTime(0.75, Math.max(startOffset + 0.4, startOffset + durationSec - 1.4));
  master.gain.linearRampToValueAtTime(0.0001, startOffset + durationSec);

  const reverb = ctx.createConvolver();
  reverb.buffer = createReverbImpulse(ctx, style === 'cinematic' ? 2.8 : 1.9, 2.5);
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = style === 'electronic' ? 0.18 : style === 'lofi' ? 0.25 : 0.34;

  master.connect(dest);
  reverb.connect(reverbGain);
  reverbGain.connect(master);

  const beatSec = 60 / cfg.bpm;
  const barSec = beatSec * 4;
  const totalBars = Math.max(2, Math.ceil(durationSec / barSec));

  for (let bar = 0; bar < totalBars; bar += 1) {
    const barStart = startOffset + bar * barSec;
    if (barStart >= startOffset + durationSec) break;
    const chord = cfg.chords[bar % cfg.chords.length];

    // Warm pad / chords
    for (const semitone of chord) {
      const midi = cfg.rootMidi + semitone;
      if (style === 'piano' || style === 'lofi') {
        scheduleNote(ctx, reverb, midi, barStart, barSec * 0.96, 'triangle', 0.11, 1400);
        scheduleNote(ctx, master, midi, barStart, barSec * 0.92, 'sine', 0.08, 1200);
      } else if (style === 'cinematic') {
        scheduleNote(ctx, reverb, midi - 12, barStart, barSec * 1.05, 'sawtooth', 0.07, 680);
      } else if (style === 'acoustic') {
        chord.forEach((cSemi, idx) => {
          scheduleNote(
            ctx,
            reverb,
            cfg.rootMidi + cSemi,
            barStart + idx * (beatSec * 0.5),
            beatSec * 1.5,
            'triangle',
            0.09,
            1900,
          );
        });
        break;
      } else if (style === 'turkish') {
        scheduleNote(ctx, reverb, cfg.rootMidi - 12, barStart, barSec, 'triangle', 0.12, 850);
        break;
      } else {
        scheduleNote(ctx, master, midi, barStart, beatSec * 1.9, 'sawtooth', 0.055, 1600);
        scheduleNote(ctx, master, midi, barStart + beatSec * 2, beatSec * 1.9, 'sawtooth', 0.055, 1600);
      }
    }

    // Bass line
    const bassMidi = cfg.rootMidi + chord[0] - 12;
    scheduleNote(ctx, master, bassMidi, barStart, barSec * 0.85, 'sine', 0.24, 420);
    if (style === 'electronic') {
      for (let b = 0; b < 4; b += 1) {
        scheduleNote(ctx, master, bassMidi, barStart + b * beatSec + beatSec * 0.5, beatSec * 0.4, 'sawtooth', 0.14, 520);
      }
    }

    // Melody
    const notesPerBar = style === 'piano' ? 4 : style === 'turkish' ? 6 : 8;
    const stepDur = barSec / notesPerBar;
    for (let s = 0; s < notesPerBar; s += 1) {
      const nt = barStart + s * stepDur;
      if (nt >= startOffset + durationSec) break;
      if (rand() < (style === 'piano' ? 0.22 : 0.32)) continue;
      const deg = cfg.scale[Math.floor(rand() * cfg.scale.length)];
      const oct = style === 'cinematic' ? 0 : 12;
      const melodyMidi = cfg.rootMidi + deg + oct;
      const oscType: OscillatorType =
        style === 'electronic' ? 'sawtooth' : style === 'turkish' ? 'triangle' : 'sine';
      scheduleNote(
        ctx,
        reverb,
        melodyMidi,
        nt,
        stepDur * (style === 'piano' ? 1.8 : 1.15),
        oscType,
        style === 'electronic' ? 0.08 : 0.13,
        style === 'electronic' ? 2800 : 1900,
      );
    }

    // Drums
    if (style === 'lofi') {
      scheduleKick(ctx, master, barStart, 0.5);
      scheduleKick(ctx, master, barStart + beatSec * 2.5, 0.38);
      scheduleSnare(ctx, master, barStart + beatSec, 0.16);
      scheduleSnare(ctx, master, barStart + beatSec * 3, 0.16);
      for (let h = 0; h < 8; h += 1) {
        const swing = h % 2 === 1 ? 0.04 : 0;
        scheduleHat(ctx, master, barStart + h * (beatSec * 0.5) + swing, 0.05);
      }
    } else if (style === 'electronic') {
      for (let b = 0; b < 4; b += 1) {
        scheduleKick(ctx, master, barStart + b * beatSec, 0.58);
        scheduleHat(ctx, master, barStart + b * beatSec + beatSec * 0.5, 0.075);
        if (b === 1 || b === 3) scheduleSnare(ctx, master, barStart + b * beatSec, 0.2);
      }
    } else if (style === 'cinematic') {
      scheduleKick(ctx, reverb, barStart, 0.62);
      if (bar % 2 === 1) scheduleKick(ctx, reverb, barStart + beatSec * 2.5, 0.52);
    } else if (style === 'turkish') {
      scheduleKick(ctx, master, barStart, 0.42);
      scheduleSnare(ctx, master, barStart + beatSec * 1.5, 0.12);
      scheduleKick(ctx, master, barStart + beatSec * 2, 0.34);
      scheduleSnare(ctx, master, barStart + beatSec * 3, 0.14);
    } else if (style === 'acoustic') {
      for (let b = 0; b < 4; b += 1) {
        scheduleHat(ctx, master, barStart + b * beatSec, 0.035);
      }
    }
  }

  return style;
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
  view.setUint16(20, 1, true); // PCM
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
  const sampleRate = 44100;
  const offline = new OfflineAudioContext(2, Math.floor(sampleRate * safeDuration), sampleRate);
  const style = scheduleMusicArrangement(offline, offline.destination, prompt, safeDuration, 0);
  const rendered = await offline.startRendering();
  const blob = encodeWav(rendered);
  const url = URL.createObjectURL(blob);

  return {
    url,
    blob,
    mimeType: 'audio/wav',
    filename: `guddusi-muzik-${Date.now()}.wav`,
    text: `“${prompt}” için ${safeDuration} saniyelik ücretsiz ${STYLE_CONFIG[style].label.toLocaleLowerCase('tr-TR')} müziğini besteledim abi!`,
  };
}
