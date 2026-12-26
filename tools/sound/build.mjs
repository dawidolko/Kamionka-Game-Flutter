/**
 * Cuts every sound and tune of the game out of real recordings: `npm run sound` in tools/.
 * Needs ffmpeg. The recordings, their authors and licences are in sources.json; they are fetched once
 * into originals/, which is not kept in the repository. A recipe names what is taken from where:
 * layers are brought to the same level, moved in pitch or time, laid over each other and saved as loud as
 * `loud` says, measured over the loudest twentieth of a second. Sharp points are rounded off below -3 dB.
 * fetchOriginals: One at a time and unhurried: the archives are free and slow down anyone in a hurry.
 * loudest: How loud the loudest twentieth of a second is, which is closer to what an ear says than one high
 * point.
 * take: A piece of a recording from `at`, `long` seconds of it, as samples with the loudest one at 1.
 * saveRound: What a place sounds like: layers of `long` seconds joined to their own beginning, so that it
 * goes round without a seam.
 * EFFECTS: Name, layers, loudness in decibels. A number after the name marks takes that are played in turn.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RATE = 44100;
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const out = here('../../app/assets/audio/');
const sources = JSON.parse(readFileSync(here('sources.json'), 'utf8'));
const original = (id) => here(`originals/${id}.${sources[id].url.split('.').pop()}`);

async function fetchOriginals() {
  mkdirSync(here('originals/'), { recursive: true });
  for (const [id, source] of Object.entries(sources)) {
    while (!existsSync(original(id))) {
      const answer = await fetch(source.url, { headers: { 'User-Agent': 'KamionkaAssets/1.0 (open source game; asset lookup)' } });
      if (answer.ok) writeFileSync(original(id), Buffer.from(await answer.arrayBuffer()));
      else if (answer.status !== 429) throw new Error(`${id}: ${answer.status}`);
      const pause = answer.ok ? 10 : Number(answer.headers.get('retry-after') ?? 600);
      console.log(answer.ok ? 'fetched' : `waiting ${pause} s for`, id);
      await new Promise((done) => setTimeout(done, pause * 1000));
    }
  }
}

function ffmpeg(args, input) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { input, maxBuffer: 1 << 28 });
  if (run.status !== 0) throw new Error(String(run.stderr));
  return run.stdout;
}

const level = (samples) => samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
function loudest(samples) {
  const span = 2 * Math.round(RATE / 40);
  let most = 0;
  for (let from = 0; from < samples.length; from += span / 2) {
    let sum = 0;
    for (let i = from; i < Math.min(from + span, samples.length); i += 1) sum += samples[i] ** 2;
    most = Math.max(most, Math.sqrt(sum / span));
  }
  return most;
}
const db = (value) => 10 ** (value / 20);

function take({ from, at, long, pitch = 1, low, high, rise = 0.003, fall = long * 0.5 }) {
  const heard = long / pitch;
  const filters = [
    pitch !== 1 && `asetrate=${Math.round(RATE * pitch)},aresample=${RATE}`,
    high && `highpass=f=${high}`,
    low && `lowpass=f=${low}`,
    `afade=t=in:d=${rise}`,
    `afade=t=out:st=${Math.max(0, heard - fall / pitch)}:d=${fall / pitch}`,
  ].filter(Boolean);
  const raw = ffmpeg(['-ss', String(at), '-t', String(long), '-i', original(from), '-ac', '1', '-ar', String(RATE), '-af', filters.join(','), '-f', 'f32le', '-']);
  const samples = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - (raw.length % 4)));
  const most = level(samples);
  return samples.map((value) => value / most);
}

const CEILING = 10 ** (-3.4 / 20);
function save(name, layers, loud) {
  const cut = layers.map((layer) => ({ samples: take(layer), start: Math.round((layer.after ?? 0) * RATE), gain: db(layer.gain ?? 0) }));
  const mix = new Float32Array(Math.max(...cut.map(({ samples, start }) => start + samples.length)));
  for (const { samples, start, gain } of cut) samples.forEach((value, i) => (mix[start + i] += value * gain));
  const scale = db(loud) / loudest(mix);
  ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', `${out}${name}.mp3`], Buffer.from(mix.map((value) => CEILING * Math.tanh((value * scale) / CEILING)).buffer));
}

function saveRound(name, layers, long, loud, seam = 3) {
  const inputs = layers.flatMap(({ from, at }) => ['-ss', String(at), '-t', String(long + seam), '-i', original(from)]);
  const each = layers.map(({ gain = 0 }, i) => `[${i}:a]aresample=${RATE},aformat=channel_layouts=mono,highpass=f=90,loudnorm=I=-23:TP=-4:LRA=11,volume=${gain}dB[p${i}]`);
  const join = `${layers.map((_, i) => `[p${i}]`).join('')}amix=inputs=${layers.length}:normalize=0,aresample=${RATE},asplit[a][b];[a]atrim=${seam},asetpts=PTS-STARTPTS[rest];[b]atrim=0:${seam},asetpts=PTS-STARTPTS[head];[rest][head]acrossfade=d=${seam}:c1=qsin:c2=qsin,volume=${loud + 23}dB[o]`;
  ffmpeg([...inputs, '-filter_complex', [...each, join].join(';'), '-map', '[o]', '-ar', String(RATE), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', `${out}${name}.mp3`]);
}

const ring = (at) => ({ from: 'anvil', at, long: 0.45, gain: -9, high: 900, fall: 0.4 });
const stone = (at, more) => ({ from: 'rocks', at, long: 0.26, high: 120, ...more });
const chime = (pitch, after, gain = 0) => ({ from: 'bell', at: 0.57, long: 2.2 * pitch, pitch, after, gain, high: 300, fall: 1.9 * pitch });

const EFFECTS = {
  strike1: [[stone(2.79), ring(9.89)], -14],
  strike2: [[stone(3.01), ring(10.61)], -14],
  strike3: [[stone(4.09), ring(11.29)], -14],
  strike4: [[stone(6.65), ring(12.65)], -14],
  crumble1: [[{ from: 'rocks', at: 4.08, long: 0.75 }], -15],
  crumble2: [[{ from: 'rocks', at: 5.14, long: 0.75 }], -15],
  slide: [[{ from: 'gravel', at: 16.74, long: 1.7, fall: 0.8 }, { from: 'rocks', at: 2.46, long: 1.2, after: 0.15, gain: -4 }], -14],
  keg: [[{ from: 'boom', at: 0.72, long: 1.25, pitch: 0.72, low: 2600 }, { from: 'rocks', at: 2.46, long: 1.9, after: 0.22, gain: -7 }, { from: 'gravel', at: 14.36, long: 1.1, after: 0.5, gain: -11 }], -10],
  coin1: [[{ from: 'coins1', at: 0.06, long: 0.55 }], -19],
  coin2: [[{ from: 'coins2', at: 0.06, long: 0.34 }], -19],
  coin3: [[{ from: 'coins3', at: 0.04, long: 0.28 }], -19],
  bonus: [[{ from: 'coins1', at: 0.06, long: 0.55 }, { from: 'coins2', at: 0.06, long: 0.34, after: 0.3 }, { from: 'coins3', at: 0.04, long: 0.28, after: 0.52, gain: 1 }, chime(1.5, 0.5, -10)], -17],
  hammer1: [[{ from: 'hammer', at: 5.28, long: 0.3 }], -15],
  hammer2: [[{ from: 'hammer', at: 6.68, long: 0.3 }], -15],
  hammer3: [[{ from: 'hammer', at: 9.1, long: 0.3 }], -15],
  built: [[{ from: 'hammer', at: 4.9, long: 1.15, fall: 0.3 }, chime(1.26, 0.95, -6)], -14],
  harvest1: [[{ from: 'grass', at: 6.6, long: 0.5 }], -19],
  harvest2: [[{ from: 'grass', at: 13.3, long: 0.5 }], -19],
  harvest3: [[{ from: 'grass', at: 20.6, long: 0.5 }], -19],
  plant1: [[{ from: 'shovel', at: 9.98, long: 0.42 }, { from: 'leaves', at: 9.64, long: 0.3, after: 0.2, gain: -8 }], -18],
  plant2: [[{ from: 'shovel', at: 7.1, long: 0.42 }, { from: 'leaves', at: 7.72, long: 0.3, after: 0.2, gain: -8 }], -18],
  collect1: [[{ from: 'leaves', at: 15, long: 0.3 }, { from: 'coins3', at: 0.04, long: 0.28, after: 0.12, gain: -8 }], -19],
  collect2: [[{ from: 'leaves', at: 17.52, long: 0.3 }, { from: 'coins2', at: 0.06, long: 0.3, after: 0.12, gain: -8 }], -19],
  water1: [[{ from: 'water', at: 47.3, long: 1.1, rise: 0.05 }], -20],
  water2: [[{ from: 'water', at: 38.2, long: 1.1, rise: 0.05 }], -20],
  order: [[chime(1.5, 0), { from: 'coins1', at: 0.06, long: 0.55, after: 0.18, gain: -5 }], -18],
  quest: [[chime(1.26, 0), chime(1.68, 0.24)], -18],
  level: [[chime(1, 0), chime(1.26, 0.26), chime(1.5, 0.52), chime(2, 0.78)], -15],
  error: [[{ from: 'drawer', at: 1.06, long: 0.24, low: 1100 }], -19],
  tap: [[{ from: 'hammer', at: 2.7, long: 0.09, pitch: 1.35 }], -24],
  open: [[{ from: 'leaves', at: 1.64, long: 0.2, high: 700, rise: 0.02 }], -26],
};

await fetchOriginals();
for (const file of readdirSync(out)) if (file.endsWith('.mp3')) rmSync(out + file);
for (const [name, [layers, loud]] of Object.entries(EFFECTS)) save(name, layers, loud);
saveRound('place_day', [{ from: 'hens', at: 4 }, { from: 'forest', at: 2, gain: -14 }], 27, -33);
saveRound('place_night', [{ from: 'fire', at: 4 }, { from: 'forest', at: 2, gain: -8 }], 27, -32);
for (const tune of ['day', 'night']) {
  ffmpeg(['-i', original(tune), '-af', 'loudnorm=I=-20:TP=-3:LRA=11', '-ar', String(RATE), '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', `${out}music_${tune}.mp3`]);
}
console.log(readdirSync(out).filter((file) => file.endsWith('.mp3')).length, 'sounds');
