/**
 * Cheerful, upbeat 8-bit retro arcade background music synthesizer using Web Audio API.
 * Plays a bouncy chiptune loop (square lead, triangle bass, sparkling arp, retro percussion)
 * completely offline with zero external audio files.
 */

const TEMPO_BPM = 136;
const STEP_MS = Math.round((60 / TEMPO_BPM / 2) * 1000); // Eighth-note grid (~220ms)

const TARGET_VOLUME = 0.05;
const DUCKED_VOLUME = 0.01;

// MIDI note -> frequency helper
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 32-step catchy retro arcade melody (C major / A minor bouncy feel; 0 = rest)
const LEAD_PATTERN: ReadonlyArray<number> = [
  72, 0, 76, 79, 84, 0, 79, 76,
  74, 0, 79, 83, 81, 79, 76, 0,
  69, 0, 72, 76, 81, 0, 76, 72,
  77, 76, 74, 0, 79, 0, 76, 74,
];

// Punchy 8-bit bassline
const BASS_PATTERN: ReadonlyArray<number> = [
  48, 0, 48, 55, 48, 0, 55, 0,
  43, 0, 43, 50, 43, 0, 50, 0,
  45, 0, 45, 52, 45, 0, 52, 0,
  41, 0, 41, 48, 43, 0, 50, 55,
];

// Sparkling arpeggio chord tones
const ARP_PATTERN: ReadonlyArray<number> = [
  60, 64, 67, 72, 60, 64, 67, 72,
  55, 59, 62, 67, 55, 59, 62, 67,
  57, 60, 64, 69, 57, 60, 64, 69,
  53, 57, 60, 65, 55, 59, 62, 67,
];

class RetroMusicController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timerId: number | null = null;
  private step = 0;
  private isPlaying = false;
  private isMuted = false;
  private isDucked = false;
  private unlocked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    // Pre-build a tiny crisp white noise buffer for retro hi-hats
    const bufferLen = Math.floor(ctx.sampleRate * 0.08);
    const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferLen; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.noiseBuffer = noiseBuffer;
    return ctx;
  }

  private getTargetGain(): number {
    if (!this.isPlaying || this.isMuted) return 0.0001;
    return this.isDucked ? DUCKED_VOLUME : TARGET_VOLUME;
  }

  private rampGain(target: number, durationSec: number): void {
    const ctx = this.ctx;
    const gain = this.masterGain;
    if (!ctx || !gain) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    const current = Math.max(0.0001, gain.gain.value);
    gain.gain.setValueAtTime(current, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, target), now + durationSec);
  }

  private playTone(
    type: OscillatorType,
    freq: number,
    durationSec: number,
    volume: number,
    slideToFreq?: number,
  ): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + durationSec);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(master);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playHat(volume: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    const buffer = this.noiseBuffer;
    if (!ctx || !master || !buffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6000;

    const env = ctx.createGain();
    env.gain.setValueAtTime(volume, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    src.connect(hp);
    hp.connect(env);
    env.connect(master);
    src.start(now);
    src.stop(now + 0.05);
  }

  private tick(): void {
    const ctx = this.ctx;
    if (!ctx || !this.isPlaying || ctx.state !== 'running') return;

    const idx = this.step % LEAD_PATTERN.length;
    this.step += 1;

    const leadMidi = LEAD_PATTERN[idx];
    if (leadMidi > 0) {
      this.playTone('square', midiToFreq(leadMidi), 0.16, 0.24);
    }

    const arpMidi = ARP_PATTERN[idx];
    if (arpMidi > 0) {
      this.playTone('triangle', midiToFreq(arpMidi + 12), 0.11, 0.12);
    }

    const bassMidi = BASS_PATTERN[idx];
    if (bassMidi > 0) {
      this.playTone('triangle', midiToFreq(bassMidi), 0.18, 0.42);
    }

    // Crisp arcade kick on beats 0, 4, 8...
    if (idx % 4 === 0) {
      this.playTone('sine', 160, 0.09, 0.55, 52);
    }
    // Retro hi-hat offbeat
    if (idx % 2 === 1) {
      this.playHat(0.11);
    }
    // Light snare-ish tick on backbeat
    if (idx % 8 === 4) {
      this.playHat(0.22);
    }
  }

  private ensureLoop(): void {
    if (this.timerId !== null) return;
    this.tick();
    this.timerId = window.setInterval(() => this.tick(), STEP_MS);
  }

  public unlockAndResume(): void {
    this.unlocked = true;
    if (!this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (this.isPlaying) {
          this.ensureLoop();
          this.rampGain(this.getTargetGain(), 0.4);
        }
      });
    } else {
      this.ensureLoop();
      this.rampGain(this.getTargetGain(), 0.4);
    }
  }

  public start(): void {
    if (this.isPlaying) {
      this.rampGain(this.getTargetGain(), 0.35);
      return;
    }
    this.isPlaying = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended' && this.unlocked) {
      void ctx.resume().catch(() => {});
    }

    if (ctx.state === 'running') {
      this.ensureLoop();
      this.rampGain(this.getTargetGain(), 0.45);
    }
  }

  public stop(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.rampGain(0.0001, 0.5);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.rampGain(this.getTargetGain(), 0.25);
  }

  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    if (this.isPlaying) {
      this.rampGain(this.getTargetGain(), ducked ? 0.2 : 0.45);
    }
  }
}

export const retroMusic = new RetroMusicController();
