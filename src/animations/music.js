import { createGuitar } from "./guitar";
// Sixteen bars in drop A. Each voice shares the audio clock.
export const bpm = 64;
const tick = 60 / bpm / 4;
const hz = (n) => 55 * 2 ** (n / 12);
const noise = () => Math.random() * 2 - 1;
const tau = Math.PI * 2;

function sample(ctx, seconds, generate) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] =
      generate(i / rate, i, rate) *
      Math.min(1, (data.length - i) / (0.014 * rate));
  return buffer;
}

function string(ctx, f, length, muted, bass) {
  // A short noise burst excites a lossy delay line. Fractional delay tunes each string.
  const period = ctx.sampleRate / f - 0.5;
  const size = Math.floor(period),
    mix = period - size;
  const ring = Float32Array.from({ length: size }, () => noise() * 0.41);
  let previous = 0,
    filtered = 0;
  return sample(ctx, length, (t, i) => {
    const j = i % size;
    const raw = ring[j];
    const smooth = (raw + previous) * 0.5;
    previous = raw;
    ring[j] = (smooth * (1 - mix) + filtered * mix) * 0.996;
    filtered = smooth;
    const phase = tau * f * t + (muted ? 1.2 : 0.39) * (1 - Math.exp(-64 * t));
    const body =
      Math.sin(phase) +
      0.42 * Math.sin(2.001 * phase) +
      0.26 * Math.sin(3.006 * phase);
    const decay = Math.exp(-t * (muted ? 15 : bass ? 0.94 : 0.78));
    return (
      (body * 0.47 +
        raw * (bass ? 0.23 : 1.08) +
        noise() * 0.23 * Math.exp(-230 * t)) *
      decay *
      Math.min(1, t * 900)
    );
  });
}

function drum(ctx, name) {
  let low = 0,
    mid = 0;
  return sample(ctx, name === "crash" ? 4 : 1.12, (t, i, sr) => {
    const raw = noise();
    low += 0.13 * (raw - low);
    mid += 0.56 * (raw - mid);
    const hiss = raw - mid;
    if (name === "kick") {
      const thump = Math.sin(tau * (52 * t + 2.65 * (1 - Math.exp(-65 * t))));
      return (
        Math.tanh(
          2.65 * thump * Math.exp(-12 * t) +
            (raw * 1.05 + 1.4 * Math.sin(tau * 3100 * t)) * Math.exp(-187 * t),
        ) * 1.06
      );
    }
    if (name === "snare") {
      const shell =
        Math.sin(tau * (151 * t + 0.75 * (1 - Math.exp(-52 * t)))) +
        0.45 * Math.sin(tau * 323 * t);
      return (
        0.84 * shell * Math.exp(-24 * t) +
        1.28 * (mid - low + 0.46 * hiss) * Math.exp(-8 * t)
      );
    }
    const crash = name === "crash";
    const decay = crash ? 1.38 : name === "open" ? 4 : 19;
    return (
      (hiss + 0.23 * (raw - low)) * (crash ? 0.52 : 0.35) * Math.exp(-decay * t)
    );
  });
}

function filter(ctx, type, frequency, gain = 0) {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.gain.value = gain;
  return node;
}
function amp(ctx, bass) {
  const input = ctx.createGain();
  const drive = ctx.createWaveShaper();
  drive.curve = Float32Array.from({ length: 4096 }, (_, i) =>
    Math.tanh((i / 2048 - 1) * (bass ? 3.8 : 15)),
  );
  drive.oversample = "2x";
  const out = input
    .connect(filter(ctx, "highpass", bass ? 22 : 75))
    .connect(drive)
    .connect(filter(ctx, "peaking", bass ? 84 : 154, bass ? 2 : 3))
    .connect(filter(ctx, "peaking", bass ? 780 : 1640, bass ? 1 : 4))
    .connect(filter(ctx, "lowpass", bass ? 1380 : 4150))
    .connect(filter(ctx, "lowpass", bass ? 1400 : 4350));
  return { input, out };
}

// [sixteenth, fret, length in sixteenths]. Short notes choke before the next pick.
// The bass follows the percussive rests and accents.
const riffs = [
  [
    [0, 0, 2.6],
    [3, 0, 0.57],
    [4, 0, 0.65],
    [5, 0, 0.56],
    [6, 1, 1.64],
    [8, 0, 1.4],
    [10, 0, 0.64],
    [11, 0, 0.56],
    [12, 6, 1.38],
    [14, 1, 0.62],
  ],
  [
    [0, 0, 1.45],
    [2, 0, 0.54],
    [3, 0, 0.58],
    [4, 0, 1.41],
    [6, 3, 0.61],
    [7, 1, 0.61],
    [8, 0, 3.42],
    [12, 0, 0.55],
    [13, 0, 0.55],
    [14, 0, 0.55],
    [15, 1, 0.53],
  ],
  [
    [0, 0, 1.75],
    [2, 1, 1.8],
    [4, 0, 0.62],
    [5, 0, 0.62],
    [6, 0, 0.62],
    [7, 0, 0.62],
    [8, 6, 1.88],
    [10, 5, 1.8],
    [12, 3, 1.8],
    [14, 1, 1.6],
  ],
  [
    [0, 0, 2.7],
    [4, 0, 0.63],
    [5, 0, 0.63],
    [6, 1, 0.68],
    [8, 0, 4.5],
    [14, 0, 0.51],
    [15, 0, 0.51],
  ],
  [
    [0, 0, 1.38],
    [3, 0, 1.22],
    [6, 0, 1.2],
    [8, 1, 1.4],
    [11, 0, 0.61],
    [12, 0, 0.61],
    [13, 0, 0.61],
    [14, 6, 1.19],
  ],
  [
    [0, 0, 4.7],
    [6, 1, 1.55],
    [8, 0, 2.64],
    [12, 0, 0.61],
    [13, 0, 0.61],
  ],
  [
    [0, 5, 3.82],
    [4, 3, 1.8],
    [6, 1, 1.77],
    [8, 0, 1.8],
    [10, 0, 0.64],
    [11, 0, 0.64],
    [12, 1, 1.9],
    [14, 0, 1.5],
  ],
  [
    [0, 0, 2.85],
    [4, 0, 0.52],
    [5, 0, 0.52],
    [6, 0, 0.52],
    [7, 0, 0.52],
    [8, 0, 2.6],
    [12, 1, 1.3],
  ],
];
// Riff, suspended upper harmony and upper keyboard tones.
const score = [
  [0, 1, 19, 20, 19, 18],
  [1, 3, 15, 13, 12, 13],
  [2, 6, 12, 13, 18, 17],
  [3, 1, 15, 13, 12, 7],
  [4, 1, 24, 25, 24, 19],
  [0, 3, 19, 20, 18, 13],
  [6, 5, 20, 19, 17, 13],
  [7, 1, 15, 13, 12, 12],
  [2, 6, 24, 25, 27, 25],
  [1, 3, 22, 19, 20, 18],
  [6, 5, 20, 19, 17, 13],
  [3, 1, 18, 13, 12, 7],
  [5, 1, 12, 13, 12, 6],
  [4, 6, 18, 17, 13, 12],
  [5, 3, 15, 13, 12, 7],
  [7, 1, 13, 12, 6, 1],
];

function frost(ctx, n) {
  const f = hz(n);
  return sample(ctx, 6.4, (t) => {
    const phase = tau * f * t;
    const swell =
      (1 - Math.exp(-4 * t)) * Math.exp(-Math.max(0, t - 3.3) * 1.55);
    const drift = 0.18 * Math.sin(tau * 0.32 * t);
    return (
      swell *
      (0.43 * Math.sin(phase + drift) +
        0.34 * Math.sin(phase * 1.004 - drift) +
        0.15 * Math.sin(phase * 2.001) +
        0.08 * Math.sin(phase * 3.006))
    );
  });
}

// The two sides of the hall have independent diffuse reflections.
function hall(ctx) {
  const buffer = ctx.createBuffer(
    2,
    Math.floor(ctx.sampleRate * 5.8),
    ctx.sampleRate,
  );
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let filtered = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      filtered += 0.29 * (noise() - filtered);
      data[i] =
        filtered *
        Math.exp(-1.04 * t) *
        Math.min(1, Math.max(0, t - 0.034) * 23);
    }
  }
  return buffer;
}

// Harsh, wordless vowel. Two slightly unstable excitation rates and turbulent
// breath feed three parallel vocal-tract resonances.
function growl(ctx, variant) {
  const duration = tick * 8 + 0.035;
  let phase = 0,
    breath = 0;
  const partials = [
    [368, 95, 1],
    [828, 132, 0.83],
    [2250, 320, 0.49],
  ].map(([f, width, gain]) => {
    const r = Math.exp((-Math.PI * width) / ctx.sampleRate);
    const pole =
      2 * r * Math.cos((tau * f * (1 + 0.053 * variant)) / ctx.sampleRate);
    let y = 0,
      z = 0;
    return (input) => {
      const next = input * (1 - r) + pole * y - r * r * z;
      z = y;
      y = next;
      return y * gain;
    };
  });
  return sample(ctx, duration, (t, i, sr) => {
    const u = t / duration;
    phase +=
      (tau *
        (57 + variant * 3.1 - 9 * u + 2.7 * Math.sin(31 * t) + noise() * 6)) /
      sr;
    const rush = noise();
    breath += 0.49 * (rush - breath);
    const pulse = Math.pow(0.5 + 0.5 * Math.cos(phase), 9);
    const grit = 0.54 + 0.46 * Math.sin(0.505 * phase + Math.sin(14 * t));
    const excitation =
      pulse * (0.55 + grit) + breath * (0.46 + grit * 0.83) + rush * 0.09;
    const throat =
      partials[0](excitation) * 0.23 +
      partials[1](excitation) * 0.51 +
      partials[2](excitation);
    const envelope =
      Math.min(1, t * 11) *
      Math.min(1, (1 - u) * 5) *
      (0.83 + 0.17 * Math.cos(12 * t));
    return (
      envelope *
      Math.tanh(
        throat * 2.3 + 0.38 * Math.sin(phase) + 0.19 * Math.sin(phase * 0.5),
      )
    );
  });
}

export function createBand() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.15;
  // Round only transient peaks where both kicks and the bass land together.
  const ceiling = ctx.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1;
    const peak = Math.abs(x);
    return peak <= 0.68
      ? x
      : Math.sign(x) * (0.68 + 0.22 * Math.tanh((peak - 0.68) / 0.22));
  });
  limiter.connect(master).connect(ceiling).connect(ctx.destination);
  const room = ctx.createConvolver();
  room.buffer = hall(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.44;
  room
    .connect(filter(ctx, "highpass", 160))
    .connect(filter(ctx, "lowpass", 4400))
    .connect(wet)
    .connect(limiter);
  const tracks = [0.32, 0.68, 0.38, 0.146, 0.31].map((level, channel) => {
    const gate = ctx.createGain(),
      volume = ctx.createGain();
    volume.gain.value = level;
    gate.gain.value = 0;
    gate.connect(volume);
    const send = ctx.createGain();
    send.gain.value = [0.98, 0.4, 0.07, 1.7, 0.92][channel];
    volume.connect(send).connect(room);
    volume.connect(limiter);
    return gate;
  });
  const guitar = createGuitar(ctx, tracks[0], tick);
  const bass = amp(ctx, true);
  bass.out.connect(tracks[2]);
  // Keep low fundamentals clean below the distorted bass.
  const sub = ctx.createGain();
  sub.gain.value = 0.79;
  bass.input
    .connect(filter(ctx, "lowpass", 108))
    .connect(sub)
    .connect(tracks[2]);
  const cache = new Map();
  function hit(key, make, destination, when, level = 1) {
    if (!cache.has(key)) cache.set(key, make());
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    gain.gain.value = level;
    src.buffer = cache.get(key);
    src.connect(gain).connect(destination);
    src.start(when);
  }
  function play(step, at) {
    const bar = Math.floor(step / 16) % score.length,
      j = step % 16;
    const [pattern, tension, ...melody] = score[bar];
    const note = melody[Math.floor(j / 4)];
    const strike = riffs[pattern].find(([step]) => step === j);
    const barrage = pattern === 2 || (bar >= 8 && bar < 12);
    const breakdown = bar >= 12 || pattern === 3;
    if (strike) {
      const [, fret, span] = strike;
      const length = span * tick;
      hit(
        "b" + [fret, span],
        () => string(ctx, hz(fret) / 2, length, false, true),
        bass.input,
        at,
        1.12,
      );
    }
    guitar(bar, j, at);
    const drumHit = (name, level, offset = 0) =>
      hit(name, () => drum(ctx, name), tracks[1], at + offset, level);
    if (strike || barrage) drumHit("kick", strike ? 1 : 0.7);
    if (barrage || (!breakdown && [4, 5, 10, 11, 14].includes(j)))
      drumHit("kick", 0.71, tick * 0.5);
    if (j === 8 || (barrage && j % 4 === 0)) drumHit("snare", 1);
    if (j === 0 && bar % 2 === 0) drumHit("crash", 0.87);
    else if (j % 4 === 0 && !(breakdown && j === 12)) drumHit("open", 0.55);
    else if (barrage || (!breakdown && j % 2 === 0)) drumHit("hat", 0.31);
    if (j % 8 === 0) {
      const vowel = [0, 1, 3, 2, 1, 0, 2, 0][(bar % 4) * 2 + j / 8];
      hit("voice" + vowel, () => growl(ctx, vowel), tracks[4], at);
    }
    if (j === 0) {
      for (const n of [12, 12 + tension, 19]) {
        hit("pad" + n, () => frost(ctx, n), tracks[3], at, 0.58);
      }
    }
    if (!breakdown && j % 8 === 0) {
      const f = hz(note + 12);
      hit(
        "bell" + note,
        () =>
          sample(ctx, 3.6, (t) => {
            const phase = tau * f * t;
            return (
              (Math.sin(phase) +
                0.24 * Math.sin(phase * 2.01) +
                0.1 * Math.sin(phase * 3.98)) *
              Math.min(1, t * 32) *
              Math.exp(-1.54 * t)
            );
          }),
        tracks[3],
        at,
        0.48,
      );
    }
  }
  let index = 0,
    start = ctx.currentTime + 0.045;
  function schedule() {
    if (ctx.state !== "running") return;
    if (index === 0) start = ctx.currentTime + 0.06;
    index = Math.max(index, Math.ceil((ctx.currentTime - start) / tick));
    while (start + index * tick < ctx.currentTime + 0.34) {
      play(index, start + index * tick);
      index++;
    }
  }
  setInterval(schedule, 35);
  return {
    get beat() {
      return Math.max(0, (ctx.currentTime - start) / (4 * tick));
    },
    volume(v) {
      master.gain.setTargetAtTime(v * 0.63, ctx.currentTime, 0.019);
    },
    set(active) {
      if (active.some(Boolean)) ctx.resume().then(schedule);
      tracks.forEach((node, i) =>
        node.gain.setTargetAtTime(active[i] ? 1 : 0, ctx.currentTime, 0.009),
      );
      clearTimeout(this.stop);
      if (!active.some(Boolean))
        this.stop = setTimeout(() => ctx.suspend(), 650);
    },
  };
}
