// Short sounds for things that happen: bell, spring, wings, landing, stamp, water and the chord of a changed map.

const NOTES = { c: 261.6, d: 293.7, e: 329.6, g: 392, a: 440, C: 523.3, D: 587.3, E: 659.3, G: 784, A: 880, X: 1046.5 };

export class BellsStampsAndSprings {
  constructor(sound) {
    this.sound = sound;
  }

  tone(frequency, { at = 0, long = 0.4, loud = 0.2, type = 'sine', slide = 1 } = {}) {
    const { context, out } = this.sound;
    if (!context) return;
    const now = context.currentTime + at;
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(frequency, now);
    voice.frequency.exponentialRampToValueAtTime(frequency * slide, now + long);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(loud, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + long);
    voice.connect(gain).connect(out);
    voice.start(now);
    voice.stop(now + long + 0.05);
  }

  puff({ at = 0, long = 0.3, loud = 0.3, from = 400, to = 200, type = 'bandpass' } = {}) {
    const { context, out, noise } = this.sound;
    if (!context) return;
    const now = context.currentTime + at;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + long);
    const gain = context.createGain();
    // a narrow band of noise is a whisper: it takes this much to be heard over wind and tyres
    gain.gain.setValueAtTime(loud * 3.4, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + long);
    source.connect(filter).connect(gain).connect(out);
    source.start(now, Math.random());
    source.stop(now + long + 0.02);
  }

  tune(notes, gap = 0.11, loud = 0.13) {
    [...notes].forEach((note, n) => {
      if (!NOTES[note]) return;
      this.tone(NOTES[note], { at: n * gap, long: 0.9, loud, type: 'triangle' });
      this.tone(NOTES[note] * 2, { at: n * gap, long: 0.5, loud: loud * 0.35 });
    });
  }

  bell() {
    for (const [at, f] of [[0, 1760], [0.16, 1760]]) {
      this.tone(f, { at, long: 0.7, loud: 0.12 });
      this.tone(f * 2.76, { at, long: 0.35, loud: 0.05 });
    }
  }

  /** Plays what belongs to one happening of the game. */
  tell(event) {
    if (event.kind === 'leap') {
      this.tone(140, { long: 0.5, loud: 0.32, type: 'triangle', slide: 4.2 });
      this.puff({ long: 0.55, loud: 0.62, from: 300, to: 1600 });
    } else if (event.kind === 'hop') this.tone(220, { long: 0.16, loud: 0.3, slide: 1.7 });
    else if (event.kind === 'wings-open') this.puff({ long: 0.36, loud: 0.42, from: 900, to: 260 });
    else if (event.kind === 'wings-shut') this.puff({ long: 0.22, loud: 0.26, from: 400, to: 1200 });
    else if (event.kind === 'landed') {
      // the harder you come down, the deeper the thump and the more gravel in it
      const hard = Math.min(1, event.drop / 14);
      this.tone(120 - hard * 40, { long: 0.16 + hard * 0.2, loud: 0.16 + hard * 0.4, slide: 0.45 });
      this.puff({ long: 0.3, loud: 0.15 + hard * 0.4, from: 420, to: 80, type: 'lowpass' });
    }
    else if (event.kind === 'crossed') this.tune('GX', 0.2, 0.07);
    else if (event.kind === 'bump') {
      this.tone(110, { long: 0.18, loud: 0.5, type: 'triangle', slide: 0.5 });
      this.puff({ long: 0.1, loud: 0.3, from: 700, to: 200 });
    }
    else if (event.kind === 'delivered' || event.kind === 'answered') {
      this.puff({ long: 0.12, loud: 0.6, from: 220, to: 90, type: 'lowpass' });
      this.tune('gCEGX', 0.1);
    } else if (event.kind === 'change-done' || event.kind === 'printed') this.tune('CEGXGX', 0.14, 0.1);
    else if (event.kind === 'bell') {
      this.bell();
      if (event.thing) [392, 466, 349, 440].forEach((f, n) => this.tone(f, { at: 0.55 + n * 0.09, long: 0.1, loud: 0.07, type: 'triangle', slide: 1.12 }));
    } else if (event.kind === 'collected') this.tune('eg', 0.09);
    else if (event.kind === 'find' || event.kind === 'figure') this.tune('EGAX', 0.09);
    else if (event.kind === 'climb-noted') this.tune('ceg', 0.12);
    else if (event.kind === 'market') this.tune(event.answer === 'bought' ? 'EGXX' : 'dc', 0.08);
    else if (event.kind === 'door-shut') this.tune('dc', 0.16);
    else if (event.kind === 'flag-up' || event.kind === 'letter-picked') this.tune('cg', 0.07);
    else if (event.kind === 'flag-down') this.tune('gc', 0.07);
    else if (event.kind === 'letter-let-go') {
      // the parachute snaps open
      this.puff({ long: 0.2, loud: 0.5, from: 1500, to: 500 });
      this.tune('Ge', 0.12, 0.08);
    } else if (event.kind === 'letter-came-back') this.tune('dc', 0.12);
    else if (event.kind === 'flag-reached') this.tune('cegC', 0.09);
  }
}
