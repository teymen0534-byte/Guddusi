/**
 * Ultra-quiet, soothing ambient background soundscape for Guddusi Media Studio.
 * Uses pure Web Audio synthesis (warm low-pass filtered pad chords + faint harmonics)
 * at a barely audible volume (~0.024 peak gain) so it calms without distracting.
 */

const CHORD_PROGRESSION: ReadonlyArray<ReadonlyArray<number>> = [
  // Fmaj7 (calm, expansive)
  [174.61, 220.0, 261.63, 329.63],
  // Cmaj7 (warm, grounded)
  [130.81, 196.0, 246.94, 329.63],
  // Am7 (gentle, reflective)
  [110.0, 164.81, 196.0, 261.63],
  // Dm7 (soft, floating)
  [146.83, 174.61, 220.0, 261.63],
];

const TARGET_VOLUME = 0.022;
const DUCKED_VOLUME = 0.004;
const CHORD_INTERVAL_MS = 6800;

class AmbientMusicController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private timerId: number | null = null;
  private chordIndex = 0;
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
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 440;
    filter.Q.value = 0.5;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.filter = filter;
    this.masterGain = masterGain;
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

  private playNextChord(): void {
    const ctx = this.ctx;
    const filter = this.filter;
    if (!ctx || !filter || !this.isPlaying || ctx.state !== 'running') return;

    const chord = CHORD_PROGRESSION[this.chordIndex % CHORD_PROGRESSION.length];
    this.chordIndex += 1;

    const now = ctx.currentTime;
    const attack = 2.6;
    const hold = 3.6;
    const release = 4.2;
    const total = attack + hold + release;

    // Gentle filter breathing
    const cutoff = 380 + (this.chordIndex % 2) * 85;
    filter.frequency.cancelScheduledValues(now);
    filter.frequency.setValueAtTime(filter.frequency.value, now);
    filter.frequency.linearRampToValueAtTime(cutoff, now + attack + hold * 0.5);

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      // Subtle stereo spread when available
      const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      // Tiny warmth detune
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, now);

      const peak = idx === 0 ? 0.36 : 0.2 / (idx * 0.35 + 1);
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(peak, now + attack);
      noteGain.gain.setValueAtTime(peak * 0.9, now + attack + hold);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + total);

      osc.connect(noteGain);
      if (panner) {
        panner.pan.setValueAtTime((idx - 1.5) * 0.28, now);
        noteGain.connect(panner);
        panner.connect(filter);
      } else {
        noteGain.connect(filter);
      }

      osc.start(now);
      osc.stop(now + total + 0.15);
    });

    // Very faint high shimmer bell note occasionally
    if (this.chordIndex % 2 === 0) {
      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      const bellFreq = chord[chord.length - 1] * 2;
      const bellStart = now + 1.8;
      bell.frequency.setValueAtTime(bellFreq, bellStart);
      bellGain.gain.setValueAtTime(0.0001, bellStart);
      bellGain.gain.linearRampToValueAtTime(0.09, bellStart + 0.9);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, bellStart + 5.2);
      bell.connect(bellGain);
      bellGain.connect(filter);
      bell.start(bellStart);
      bell.stop(bellStart + 5.4);
    }
  }

  public unlockAndResume(): void {
    this.unlocked = true;
    if (!this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (this.isPlaying && this.timerId === null) {
          this.playNextChord();
          this.timerId = window.setInterval(() => this.playNextChord(), CHORD_INTERVAL_MS);
        }
        this.rampGain(this.getTargetGain(), 1.8);
      });
    } else if (this.timerId === null) {
      this.playNextChord();
      this.timerId = window.setInterval(() => this.playNextChord(), CHORD_INTERVAL_MS);
      this.rampGain(this.getTargetGain(), 1.8);
    }
  }

  public start(): void {
    if (this.isPlaying) {
      this.rampGain(this.getTargetGain(), 1.2);
      return;
    }
    this.isPlaying = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      if (this.unlocked) {
        void ctx.resume().catch(() => {});
      }
    }

    if (ctx.state === 'running') {
      this.playNextChord();
      if (this.timerId === null) {
        this.timerId = window.setInterval(() => this.playNextChord(), CHORD_INTERVAL_MS);
      }
      this.rampGain(this.getTargetGain(), 2.2);
    }
  }

  public stop(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.rampGain(0.0001, 1.6);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.rampGain(this.getTargetGain(), 0.7);
  }

  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    if (this.isPlaying) {
      this.rampGain(this.getTargetGain(), ducked ? 0.45 : 1.4);
    }
  }
}

export const ambientMusic = new AmbientMusicController();
