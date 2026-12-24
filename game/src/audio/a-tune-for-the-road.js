// A small walking tune on plucked strings; near the middle of the tube the bass drops out and only the high notes stay.

const SCALE = [0, 2, 4, 7, 9];
const ROOTS = [0, -3, 5, -5, 0, 2, 5, -5];
const pitch = (step) => 196 * Math.pow(2, step / 12);

export class TuneForTheRoad {
  constructor(sound) {
    this.sound = sound;
    /** 0 to 1, the player's own wish; 0.8 is as it was written. */
    this.loudness = 0.8;
    this.next = 0;
    this.beat = 0;
  }

  pluck(frequency, at, long, loud, type = 'triangle') {
    const { context, out } = this.sound;
    const voice = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    voice.type = type;
    voice.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(frequency * 5, at);
    filter.frequency.exponentialRampToValueAtTime(frequency * 1.2, at + long);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud * this.loudness * 1.25), at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    voice.connect(filter).connect(gain).connect(out);
    voice.start(at);
    voice.stop(at + long + 0.05);
  }

  /** Keeps a second of music ready. weight: 1 on the ground, 0 in the middle. */
  play(weight, isQuiet) {
    const { context } = this.sound;
    if (!context || isQuiet || this.loudness < 0.01) return;
    if (this.next < context.currentTime) this.next = context.currentTime + 0.1;
    while (this.next < context.currentTime + 0.6) {
      const step = this.beat % 8;
      const bar = Math.floor(this.beat / 8);
      const root = ROOTS[bar % ROOTS.length];
      const chance = Math.abs(Math.sin(this.beat * 12.9898 + bar * 4.1) * 43758.5453) % 1;
      const rest = bar % 16 > 11;
      if (step === 0 && weight > 0.35) this.pluck(pitch(root - 12), this.next, 1.4, 0.075 * weight);
      if (step === 4 && weight > 0.35) this.pluck(pitch(root - 5), this.next, 0.9, 0.05 * weight);
      if (!rest && (step % 2 === 0 || chance > 0.62)) {
        const note = SCALE[Math.floor(chance * SCALE.length)] + (step > 4 && chance > 0.4 ? 12 : 0) + root * 0 + (weight < 0.3 ? 12 : 0);
        this.pluck(pitch(note + 12), this.next, 0.55 + (1 - weight) * 1.6, 0.045);
      }
      this.next += step % 2 ? 0.17 : 0.23;
      this.beat++;
    }
  }
}
