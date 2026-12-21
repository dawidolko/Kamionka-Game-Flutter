/**
 * Synthesises every sound and tune of the game: `npm run sound` in tools/.
 * Needs ffmpeg for the MP3 files. Nothing is sampled; all of it is computed
 * here from plucked strings, noise and sine waves.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const RATE = 44100;
const out = fileURLToPath(new URL('../../app/assets/audio/', import.meta.url));

let noiseState = 1;
const noise = () => {
  noiseState = (Math.imul(noiseState, 1664525) + 1013904223) >>> 0;
  return noiseState / 2147483648 - 1;
};
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const buffer = (seconds) => new Float32Array(Math.ceil(seconds * RATE));

/** Adds `voice(t)` to `target` from `at` for `length` seconds. */
function add(target, at, length, voice) {
  const start = Math.floor(at * RATE);
  const count = Math.min(Math.floor(length * RATE), target.length - start);
  for (let i = 0; i < count; i++) target[start + i] += voice(i / RATE);
}

/** A plucked string (Karplus-Strong). `wrap` lets the tail run into the loop start. */
function pluck(target, at, midi, gain, { decay = 0.996, bright = 0.5, length = 2.2, wrap = false } = {}) {
  const period = Math.round(RATE / hz(midi));
  const string = new Float32Array(period);
  let last = 0;
  for (let i = 0; i < period; i++) {
    last = bright * noise() + (1 - bright) * last;
    string[i] = last;
  }
  const start = Math.floor(at * RATE);
  const count = Math.floor(length * RATE);
  for (let i = 0; i < count; i++) {
    const k = i % period;
    const value = string[k];
    string[k] = decay * 0.5 * (value + string[(k + 1) % period]);
    const fade = Math.min(1, (count - i) / (0.1 * RATE));
    const index = start + i;
    if (index < target.length) target[index] += value * gain * fade;
    else if (wrap) target[index % target.length] += value * gain * fade;
  }
}

const bell = (freq, decay) => (t) =>
  (Math.sin(2 * Math.PI * freq * t) + 0.4 * Math.sin(2 * Math.PI * freq * 2.76 * t) * Math.exp(-t * 9) + 0.2 * Math.sin(2 * Math.PI * freq * 5.4 * t) * Math.exp(-t * 18)) * Math.exp(-t * decay);

/** Noise through a one-pole low-pass whose cutoff may move. */
function rumble(cutoff, envelope) {
  let low = 0;
  return (t) => {
    const a = 1 - Math.exp((-2 * Math.PI * cutoff(t)) / RATE);
    low += a * (noise() - low);
    return low * envelope(t);
  };
}
const hit = (decay) => (t) => Math.exp(-t * decay) * Math.min(1, t * 900);
const thump = (from, to, decay) => {
  let phase = 0;
  return (t) => {
    phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t * 26))) / RATE;
    return Math.sin(phase) * Math.exp(-t * decay);
  };
};
/** Makes a sound: its length, its loudest level and what is in it. */
const sound = (seconds, peak, fill) => () => {
  const b = buffer(seconds);
  fill(b);
  return [b, peak];
};
const arpeggio = (b, notes, step, options, at = 0) => notes.forEach((note, i) => pluck(b, at + i * step, note, 0.7, options));

const effects = {
  tap: sound(0.09, 0.35, (b) => add(b, 0, 0.09, thump(520, 300, 60))),
  open: sound(0.22, 0.28, (b) => add(b, 0, 0.2, rumble((t) => 900 + t * 9000, (t) => Math.sin(Math.PI * Math.min(1, t / 0.2))))),
  strike: sound(0.3, 0.6, (b) => {
    const ring = bell(1870, 26);
    add(b, 0, 0.3, (t) => 0.35 * ring(t));
    add(b, 0, 0.2, rumble(() => 3800, hit(34)));
    add(b, 0, 0.2, thump(210, 90, 24));
  }),
  crumble: sound(0.5, 0.6, (b) => {
    for (let i = 0; i < 9; i++) {
      const cutoff = 900 + 1800 * Math.abs(noise());
      add(b, 0.02 + i * 0.035 + Math.abs(noise()) * 0.02, 0.14, rumble(() => cutoff, hit(38)));
    }
    add(b, 0, 0.3, thump(130, 60, 12));
  }),
  slide: sound(1, 0.75, (b) => {
    add(b, 0, 1, rumble((t) => 1400 * Math.exp(-t * 2) + 160, (t) => Math.min(1, t * 9) * Math.exp(-t * 3.2) * 2.4));
    for (let i = 0; i < 12; i++) add(b, 0.05 + i * 0.05, 0.12, rumble(() => 2000, hit(36)));
    add(b, 0, 0.8, thump(95, 42, 5));
  }),
  keg: sound(1.2, 0.85, (b) => {
    add(b, 0, 1.2, thump(170, 36, 5));
    add(b, 0, 1.1, rumble((t) => 5200 * Math.exp(-t * 7) + 170, (t) => Math.exp(-t * 4.5) * 2.6));
  }),
  coin: sound(0.45, 0.34, (b) => {
    add(b, 0, 0.45, bell(1568, 11));
    add(b, 0.07, 0.38, bell(2093, 10));
  }),
  plant: sound(0.3, 0.5, (b) => {
    add(b, 0, 0.2, rumble(() => 1100, hit(24)));
    add(b, 0.06, 0.2, thump(260, 150, 26));
  }),
  water: sound(0.75, 0.5, (b) => {
    for (let i = 0; i < 26; i++) {
      const f = 700 + 1500 * Math.abs(noise());
      add(b, 0.02 + i * 0.022, 0.09, (t) => 0.35 * Math.sin(2 * Math.PI * (f + 2600 * t) * t) * Math.exp(-t * 46));
    }
    add(b, 0, 0.7, rumble(() => 4200, (t) => 0.22 * Math.sin(Math.PI * Math.min(1, t / 0.7))));
  }),
  harvest: sound(0.55, 0.55, (b) => {
    add(b, 0, 0.16, rumble((t) => 1500 + t * 26000, (t) => Math.sin(Math.PI * Math.min(1, t / 0.16))));
    arpeggio(b, [67, 71, 74], 0.055, { length: 0.4, decay: 0.985 }, 0.1);
  }),
  hammer: sound(0.34, 0.6, (b) => {
    for (const at of [0, 0.16]) {
      add(b, at, 0.14, thump(320, 160, 34));
      add(b, at, 0.1, rumble(() => 2500, hit(50)));
    }
  }),
  collect: sound(0.5, 0.5, (b) => arpeggio(b, [62, 69, 74], 0.05, { length: 0.42, decay: 0.988 })),
  built: sound(1.3, 0.6, (b) => {
    arpeggio(b, [55, 62, 67, 71, 74], 0.08, { length: 1 });
    const ring = bell(1175, 5);
    add(b, 0.34, 0.9, (t) => 0.3 * ring(t));
  }),
  order: sound(1, 0.55, (b) => {
    arpeggio(b, [67, 72, 76], 0.07, { length: 0.8 });
    const ring = bell(2093, 9);
    add(b, 0.24, 0.5, (t) => 0.4 * ring(t));
  }),
  quest: sound(1.6, 0.6, (b) => {
    arpeggio(b, [60, 64, 67, 72, 76], 0.1, { length: 1.1 });
    const ring = bell(1047, 4);
    add(b, 0.5, 1, (t) => 0.32 * ring(t));
  }),
  level: sound(2.6, 0.7, (b) => {
    arpeggio(b, [55, 62, 67, 71, 74, 79], 0.14, { length: 1.7 });
    arpeggio(b, [67, 74, 79, 83], 0.01, { length: 1.6 }, 0.95);
    const ring = bell(1568, 3);
    add(b, 0.95, 1.6, (t) => 0.3 * ring(t));
  }),
  bonus: sound(1.4, 0.42, (b) => [79, 83, 86, 91].forEach((note, i) => add(b, i * 0.09, 1, bell(hz(note), 5)))),
  error: sound(0.32, 0.5, (b) => {
    add(b, 0, 0.14, thump(190, 160, 18));
    add(b, 0.12, 0.2, thump(150, 120, 16));
  }),
};

/** Chords as MIDI notes, one per bar, and the tunes in beats: [note, length]. */
const CHORDS = {
  G: [43, 50, 55, 59],
  D: [38, 50, 54, 57],
  Em: [40, 52, 55, 59],
  C: [36, 48, 55, 60],
  Am: [45, 52, 57, 60],
  Bm: [47, 54, 59, 62],
};
const phraseA = [[74, 1], [71, 0.5], [74, 0.5], [79, 1], [78, 1], [76, 0.5], [74, 0.5], [71, 1], [72, 1], [76, 1], [79, 1], [81, 2], [0, 1]];
const phraseB = [[79, 1], [78, 0.5], [76, 0.5], [74, 1], [76, 1], [71, 1], [67, 1], [72, 1], [71, 0.5], [69, 0.5], [67, 1], [69, 2], [0, 1]];
const phraseC = [[83, 1], [79, 1], [76, 1], [79, 0.5], [76, 0.5], [72, 1], [76, 1], [74, 1], [72, 0.5], [71, 0.5], [69, 1], [67, 3]];
const phraseD = [[76, 1], [79, 1], [83, 1], [81, 1], [78, 1], [74, 1], [79, 1.5], [76, 0.5], [72, 1], [74, 2], [71, 1]];
const phraseE = [[76, 1], [79, 0.5], [78, 0.5], [76, 1], [72, 1], [76, 1], [81, 1], [78, 1], [76, 0.5], [74, 0.5], [69, 1], [74, 3]];
const barsA = ['G', 'G', 'C', 'D'];
const barsB = ['G', 'Em', 'C', 'D'];
const barsC = ['Em', 'C', 'D', 'G'];

const DAY = {
  bars: [barsA, barsB, barsA, barsC, ['Em', 'Bm', 'C', 'G'], ['Em', 'Am', 'D', 'D'], barsA, barsC].flat(),
  tune: [phraseA, phraseB, phraseA, phraseC, phraseD, phraseE, phraseA, phraseC].flat(),
};
const NIGHT = {
  bars: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'D', 'Em', 'Bm', 'C', 'G', 'Am', 'C', 'D', 'Em'],
  tune: [
    [[71, 2], [76, 1]], [[79, 3]], [[74, 2], [71, 1]], [[69, 3]], [[71, 1], [74, 1], [76, 1]], [[72, 3]], [[69, 2], [72, 1]], [[74, 3]],
    [[79, 2], [76, 1]], [[74, 2], [71, 1]], [[72, 1], [71, 1], [67, 1]], [[71, 3]], [[69, 2], [72, 1]], [[76, 2], [72, 1]], [[69, 1], [74, 1], [78, 1]], [[76, 3]],
  ].flat(),
};

function perform({ bars, tune }, beat, { lead, chord, bass, flute }) {
  const beats = tune.reduce((sum, [, length]) => sum + length, 0);
  if (Math.abs(beats - bars.length * 3) > 1e-6) throw new Error(`The tune has ${beats} beats for ${bars.length * 3}`);
  const b = buffer(bars.length * 3 * beat);
  bars.forEach((name, bar) => {
    const at = bar * 3 * beat;
    const [root, ...rest] = CHORDS[name];
    pluck(b, at, root, bass, { decay: 0.998, bright: 0.25, length: 3 * beat + 0.6, wrap: true });
    for (const step of [1, 2]) rest.forEach((note, i) => pluck(b, at + step * beat + i * 0.018, note, chord, { decay: 0.994, bright: 0.35, length: 1.3, wrap: true }));
    if (bar % 2) pluck(b, at + 2.5 * beat, rest[1] + 12, chord * 0.8, { length: 1, wrap: true });
  });
  let at = 0;
  for (const [note, length] of tune) {
    if (note) {
      pluck(b, at * beat, note, lead, { decay: 0.9965, bright: 0.55, length: 2, wrap: true });
      pluck(b, at * beat + 0.012, note + 12, lead * 0.28, { decay: 0.994, bright: 0.6, length: 1.2, wrap: true });
      const seconds = length * beat * 0.96;
      let phase = 0;
      add(b, at * beat, seconds, (t) => {
        phase += (2 * Math.PI * hz(note) * (1 + 0.004 * Math.sin(2 * Math.PI * 5 * t) * Math.min(1, t * 2))) / RATE;
        const shape = Math.min(1, t / 0.07) * Math.min(1, (seconds - t) / 0.12);
        return (Math.sin(phase) + 0.18 * Math.sin(2 * phase) + 0.02 * noise()) * shape * flute;
      });
    }
    at += length;
  }
  return b;
}

/** A little room: a few echoes that wrap round, so loops stay seamless. */
function room(b, wet) {
  const dry = b.slice();
  for (const [delay, gain] of [[0.031, 0.5], [0.047, 0.42], [0.073, 0.34], [0.109, 0.26], [0.171, 0.18], [0.263, 0.1]]) {
    const shift = Math.floor(delay * RATE);
    for (let i = 0; i < b.length; i++) b[i] += dry[(i - shift + b.length) % b.length] * gain * wet;
  }
  return b;
}

const music = {
  music_day: () => [room(perform(DAY, 60 / 116, { lead: 0.62, chord: 0.17, bass: 0.7, flute: 0.075 }), 0.22), 0.6],
  music_night: () => [room(perform(NIGHT, 60 / 76, { lead: 0.5, chord: 0.14, bass: 0.6, flute: 0.12 }), 0.4), 0.5],
};

function wav(samples, peak) {
  const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
  const top = samples.reduce((max, v) => Math.max(max, Math.abs(v - mean)), 1e-6);
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(((v - mean) / top) * peak * 32767), 44 + i * 2));
  return data;
}

await mkdir(out, { recursive: true });
for (const [name, make] of Object.entries({ ...effects, ...music })) {
  noiseState = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const [samples, peak] = make();
  const temp = `${tmpdir()}/kamionka-${name}.wav`;
  await writeFile(temp, wav(samples, peak));
  const rate = name.startsWith('music') ? '96k' : '80k';
  const run = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', temp, '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', rate, `${out}${name}.mp3`], { encoding: 'utf8' });
  await rm(temp);
  if (run.status !== 0) throw new Error(run.stderr);
  console.log(`${name}: ${(samples.length / RATE).toFixed(2)} s`);
}
