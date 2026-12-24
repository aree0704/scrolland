// Opens Web Audio at the first touch of a button and gives every sound one place to go.

/** Returns { ready, context, out, noise, setLoudness }. Nothing sounds until wake() has been called by a click. */
export function openTheSound(loudness) {
  const sound = { context: null, out: null, noise: null, loudness };
  sound.wake = () => {
    if (sound.context) {
      sound.context.resume?.();
      return sound;
    }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return sound;
    const context = new Context();
    const out = context.createGain();
    const limit = context.createDynamicsCompressor();
    out.gain.value = sound.loudness * 0.9;
    out.connect(limit).connect(context.destination);
    const seconds = 3;
    const noise = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const data = noise.getChannelData(0);
    let brown = 0;
    for (let n = 0; n < data.length; n++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.03 * white) / 1.03;
      data[n] = white * 0.35 + brown * 6;
    }
    // the ends are drawn together, so that the loop has no click
    for (let n = 0; n < 2000; n++) data[n] = data[n] * (n / 2000) + data[data.length - 2000 + n] * (1 - n / 2000);
    Object.assign(sound, { context, out, noise });
    return sound;
  };
  // nobody wants to hear the wind of a page that lies under another one
  sound.rest = (isResting) => (isResting ? sound.context?.suspend?.() : sound.context?.resume?.());
  sound.setLoudness = (value) => {
    sound.loudness = value;
    if (sound.out) sound.out.gain.setTargetAtTime(value * 0.9, sound.context.currentTime, 0.05);
  };
  return sound;
}
