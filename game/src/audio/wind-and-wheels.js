// The sounds that never stop: wind, tyres, canvas and the freewheel's tick, all fading with your weight.
import { soundsOfTravel } from '../rules/wind-falls-silent-without-weight.js';

function stream(sound, type, frequency, q) {
  const source = sound.context.createBufferSource();
  source.buffer = sound.noise;
  source.loop = true;
  const filter = sound.context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = sound.context.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(sound.out);
  source.start(0, Math.random() * 2);
  return { filter, gain };
}

export class WindAndWheels {
  constructor(sound) {
    this.sound = sound;
    this.tick = 0;
  }

  open() {
    const { sound } = this;
    this.wind = stream(sound, 'bandpass', 500, 0.6);
    this.tyres = stream(sound, 'lowpass', 240, 0.4);
    this.canvas = stream(sound, 'bandpass', 1400, 1.4);
    this.leaves = stream(sound, 'bandpass', 3400, 0.8);
  }

  /** Called every frame with the rider as they are now. */
  hear(rider, weight, seconds, isQuiet) {
    const { sound } = this;
    if (!sound.context) return;
    if (!this.wind) this.open();
    const now = sound.context.currentTime;
    const level = isQuiet ? {} : soundsOfTravel(rider, weight);
    const set = (part, value) => part.gain.gain.setTargetAtTime(value || 0, now, 0.09);
    // quiet enough that a leap, a landing and the wings are heard over them (tools/hear-the-sounds.mjs measures it)
    set(this.wind, (level.wind ?? 0) * 0.27);
    this.wind.filter.frequency.setTargetAtTime(280 + rider.airSpeed * 34, now, 0.12);
    set(this.tyres, (level.tyres ?? 0) * (rider.surface === 'road' ? 0.1 : 0.14));
    set(this.leaves, (level.leaves ?? 0) * 0.2 * (0.7 + Math.sin(now * 31) * 0.3));
    set(this.canvas, (level.canvas ?? 0) * 0.09 * (1 + Math.sin(now * 17) * 0.5));
    if (!level.ticking) return;
    this.tick -= seconds * (5 + rider.speed * 1.5);
    if (this.tick > 0) return;
    this.tick = 1;
    const click = sound.context.createOscillator();
    const gain = sound.context.createGain();
    click.type = 'square';
    click.frequency.value = 2100 + rider.spring * 900;
    gain.gain.setValueAtTime(0.022 * level.ticking, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    click.connect(gain).connect(sound.out);
    click.start(now);
    click.stop(now + 0.03);
  }
}
