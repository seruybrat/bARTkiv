// FreePats FSBS Distorted #2, CC0. Two independent five-second takes per pitch.
// Offsets are semitones above A1, the low string in this arrangement.
const pitches = [3, 7, 12, 19];
const takes = fetch(`${import.meta.env.BASE_URL}guitar.wav`).then((response) => response.arrayBuffer());

// Each bar has a sustained fifth, an optional second strike and a high swell.
const chords = [
  [0, 0, 19],
  [0, 3, 15],
  [0, 6, 18],
  [0, null, 13],
  [0, 1, 24],
  [0, null, 20],
  [5, 0, 17],
  [0, null, 13],
  [0, 6, 25],
  [0, 3, 22],
  [5, 0, 20],
  [0, null, 18],
  [0, 0, 12],
  [0, 1, 18],
  [0, null, 15],
  [0, null, 13],
];

export function createGuitar(ctx, destination, tick) {
  const bank = takes.then((bytes) => ctx.decodeAudioData(bytes.slice(0)));
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 4300;
  tone.Q.value = -3;
  tone.connect(destination);

  const echo = ctx.createDelay(2);
  echo.delayTime.value = tick * 3;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.34;
  const air = ctx.createBiquadFilter();
  air.frequency.value = 2050;
  tone.connect(echo).connect(air).connect(feedback);
  feedback.connect(echo);
  feedback.connect(destination);

  const sides = [-0.8, 0.8].map((pan) => {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    stereo.connect(tone);
    return stereo;
  });

  function note(buffer, pitch, start, length, level, attack) {
    const slot = pitches.reduce(
      (best, p, i) =>
        Math.abs(p - pitch) < Math.abs(pitches[best] - pitch) ? i : best,
      0,
    );
    sides.forEach((side, take) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const rate = 2 ** ((pitch - pitches[slot]) / 12);
      src.playbackRate.value = rate;
      const when = Math.max(ctx.currentTime, start) + take * 0.017;
      const end = when + Math.min(length, 4.95 / rate);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(level, when + attack);
      env.gain.setValueAtTime(level, end - 0.52);
      env.gain.linearRampToValueAtTime(0, end);
      src.connect(env).connect(side);
      src.start(when, (slot * 2 + take) * 5);
      src.stop(end);
    });
  }
  return (bar, step, at) => {
    const [root, second, high] = chords[bar];
    if (step !== 0 && step !== 8) return;
    bank.then((buffer) => {
      const fret = step === 0 ? root : second;
      if (fret !== null) {
        const length = tick * (step === 0 && second === null ? 16 : 8) + 0.23;
        note(buffer, fret, at, length, 1.21, 0.008);
        note(buffer, fret + 7, at + 0.026, length, 0.88, 0.016);
        note(buffer, fret + 12, at + 0.052, length, 0.5, 0.028);
      }
      if (step === 8) note(buffer, high, at, tick * 9, 0.63, 0.47);
    });
  };
}
