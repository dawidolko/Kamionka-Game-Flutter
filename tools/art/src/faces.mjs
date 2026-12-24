/**
 * The neighbours as painted wooden toys: a head, a hat or a scarf that tells
 * their trade, hair, and a coat. Everyone is put together from the table below.
 */
import * as T from 'three';
import { group, seeded } from './tile.mjs';
import { ball, mesh, pole, shadeOf, stance, swarm, tube, turned } from './shapes.mjs';
import { common, egg, joined, limb, noise3, orb, rough3, skin } from './blob.mjs';
import { leafy } from './plants.mjs';
import { cloth, plain, surface } from './surfaces.mjs';

const v = (x, y, z) => new T.Vector3(x, y, z);
const lay = (part, x, y, z, turn = [0, 0, 0]) => { part.position.set(x, y, z); part.rotation.set(...turn); return part; };

const SKIN = { pale: '#f6d3b4', fair: '#eebf98', warm: '#dda67c', tan: '#c58a60', brown: '#97613f' };
const HAIR = { dark: '#4a342b', brown: '#7c5236', fair: '#dcb064', red: '#b4552f', black: '#362c30', grey: '#c3beb6' };
/** Trade: coat, collar, and the ground behind the bust. */
const TRADES = {
  gardener: ['#7a9a45', '#f3e6c6', '#cfdca6'], miller: ['#c9b083', '#fbf4e2', '#e9dcb4'], weaver: ['#a8607f', '#f3e6c6', '#e8cdd6'],
  quarrier: ['#6d7f99', '#d9c9a0', '#cdd7e2'], beekeeper: ['#d9a23e', '#fbf4e2', '#f0dfa8'], woodman: ['#b04c3c', '#e9d9b0', '#c6d6b2'],
  baker: ['#f0e6d2', '#c8584a', '#efd4b4'], shepherd: ['#4f8f80', '#efe0c0', '#c6ddd2'], smith: ['#5a6373', '#c23b34', '#dcc8b4'],
};
/** Name: trade, skin, hair, how the hair or the beard is worn. */
export const PEOPLE = {
  hania: ['gardener', 'fair', 'brown', 'braids'], tymek: ['miller', 'pale', 'fair', 'moustache'], jagna: ['weaver', 'pale', 'red', 'fringe'], borys: ['quarrier', 'tan', 'dark', 'beard'],
  lena: ['beekeeper', 'fair', 'fair', 'braids'], kacper: ['woodman', 'warm', 'red', 'beard'], olga: ['gardener', 'pale', 'grey', 'bun'], wit: ['quarrier', 'fair', 'grey', 'moustache'],
  mira: ['baker', 'brown', 'black', 'bun'], stach: ['shepherd', 'warm', 'grey', 'beard'], zuza: ['baker', 'pale', 'fair', 'long'], igor: ['smith', 'tan', 'black', 'beard'],
  nela: ['shepherd', 'fair', 'red', 'braids'], roch: ['quarrier', 'pale', 'red', 'clean'], ada: ['beekeeper', 'warm', 'dark', 'long'], filip: ['miller', 'brown', 'black', 'clean'],
  basia: ['weaver', 'warm', 'dark', 'fringe'], cezar: ['quarrier', 'brown', 'black', 'moustache'], daria: ['gardener', 'tan', 'black', 'long'], emil: ['smith', 'fair', 'brown', 'moustache'],
  gaja: ['woodman', 'pale', 'brown', 'long'], hubert: ['smith', 'pale', 'grey', 'beard'], iga: ['baker', 'fair', 'red', 'braids'], jacek: ['shepherd', 'tan', 'brown', 'clean'],
};
const WOMEN = new Set(['braids', 'fringe', 'bun', 'long']);
export const groundOf = (name) => TRADES[PEOPLE[name][0]][2];

const straw = (tone = '#e6c36c') => surface('hessian_230', tone, { size: 11, depth: 0.7, hue: 0.3, bump: 1.4, both: true });
const HEAD = [0, 24, 0, 10.8, 12, 10.6];

const hats = {
  gardener: () => [turned([[21, 31], [20.6, 32], [12, 33.4], [11.2, 34], [10.6, 40], [7, 43.4], [0.1, 44]], straw(), 48, 4), lay(mesh(new T.CylinderGeometry(11.3, 11.7, 3, 40, 1, true), cloth('#c23b34')), 0, 35.4, 0)],
  miller: () => [skin(joined([egg(0, 37, -1, 14.4, 5.4, 14), egg(0, 34, 0, 12, 4, 12)], 3), [-17, 28, -18], [17, 45, 16], 0.6, cloth('#f1e7d2')), lay(mesh(new T.CylinderGeometry(11.9, 11.9, 3.4, 40), cloth('#d8c8a4')), 0, 32.6, 0)],
  weaver: () => {
    const scarf = (x, y, z) => Math.max(egg(0, 24.6, -0.6, 13, 13.4, 12.8)(x, y, z), -egg(0, 21.5, 9, 9.7, 11.4, 12)(x, y, z), 11 - y - z * 0.1);
    const dots = Array.from({ length: 60 }, (_, i) => { const up = 1 - (i + 0.5) / 45; const a = i * 2.39996; const f = Math.sqrt(Math.max(0, 1 - up * up)); return v(Math.cos(a) * f, up, Math.sin(a) * f); }).filter((p) => p.y > -0.3 && !(p.z > 0.25 && p.y < 0.72)).map((p) => ({ matrix: stance(v(p.x * 13, 24.6 + p.y * 13.4, p.z * 12.8 - 0.6), p, [1.1, 0.3, 1.1]), color: new T.Color('#fbf0d2') }));
    return [skin(scarf, [-15, 9, -15], [15, 40, 15], 0.5, cloth('#cb4439')), swarm(new T.SphereGeometry(1, 12, 8), plain('#ffffff'), dots), lay(ball(2.6, cloth('#cb4439')), 0, 10.4, 7.6), ...[-1, 1].map((s) => pole(v(s, 10.4, 8), v(s * 6, 4.6, 10.4), 1.2, cloth('#cb4439'), 2.4))];
  },
  quarrier: () => [skin((x, y, z) => Math.max(egg(0, 30, -0.4, 13, 12.4, 13.4)(x, y, z), 31.4 - y) - (Math.abs(x) < 1.8 ? 0.6 : 0), [-15, 30, -16], [15, 44.6, 15], 0.5, plain('#efb735', { rough: 0.35 })), lay(mesh(new T.CylinderGeometry(14.6, 15.2, 1.3, 44).scale(1, 1, 1.12), plain('#e2a728', { rough: 0.4 })), 0, 31.6, 1), lay(mesh(new T.CylinderGeometry(3.6, 3.6, 3, 24).rotateX(Math.PI / 2), plain('#7b8592', { rough: 0.35, metal: 0.4 })), 0, 36.6, 12.4), lay(ball(2.7, plain('#fff3c0', { rough: 0.15 })), 0, 36.6, 13.4)],
  beekeeper: () => [turned([[23, 31.4], [22.6, 32.2], [12, 33.6], [11.4, 34], [11, 41], [8, 43], [0.1, 43.4]], straw('#f0dfb0'), 48, 4), lay(mesh(new T.CylinderGeometry(11.7, 12, 2.6, 40, 1, true), cloth('#3f659f')), 0, 35.2, 0), lay(ball(2.2, plain('#f0b52f')), 8.6, 37, 8.8), lay(ball(1.5, plain('#463327')), 10.4, 37.4, 8)],
  woodman: () => { const knit = (x, y, z) => Math.max(egg(0, 30, -0.6, 12.6, 12.6, 12.6)(x, y, z), 31 - y) + Math.abs(Math.sin(Math.atan2(z, x) * 17)) * 0.5; return [skin(knit, [-14, 30, -14], [14, 44, 14], 0.45, cloth('#b8473a')), lay(mesh(new T.TorusGeometry(11.9, 2.2, 12, 44).rotateX(Math.PI / 2).scale(1, 1.15, 1), cloth('#f1e4c6')), 0, 32, -0.5), pompon(0, 44.6, -0.6, 3.6)]; },
  baker: () => { const puff = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.2832; return orb(Math.cos(a) * 8, 39.6, Math.sin(a) * 8, 5.6); }); return [skin(joined([...puff, orb(0, 40.4, 0, 6.6)], 3), [-16, 32, -16], [16, 50, 16], 0.6, plain('#ffffff', { rough: 0.9 })), turned([[11.2, 31], [11.6, 31.4], [11.2, 37], [9, 38]], plain('#fbf8f0', { rough: 0.9 }), 44, 3)]; },
  shepherd: () => [turned([[18.6, 33], [18, 32.4], [12, 33], [11.4, 34], [9.6, 42], [6, 43.6], [0.1, 42.4]], surface('curly_teddy_natural', '#76895a', { size: 26, depth: 0.4, hue: 0, bump: 0.3, both: true }), 48, 4), lay(mesh(new T.CylinderGeometry(11.1, 11.6, 2.6, 40, 1, true), cloth('#8a4a35')), 0, 35.4, 0), ...[0, 1, 2, 3, 4].map((i) => pole(v(10.6, 35 + i * 0.4, 4), v(14 + i, 45.6 - i * 1.6, 1 + i * 0.4), 0.7, plain(i % 2 ? '#e6d9bd' : '#fbf6ea'), 0.3))],
  smith: () => [skin((x, y, z) => Math.max(egg(0, 25.4, -0.4, 12.4, 13.4, 12.4)(x, y, z), 30.6 - y - z * 0.1), [-14, 28, -14], [14, 40, 14], 0.45, cloth('#c8453a')), lay(ball(2.3, cloth('#c8453a')), 9, 30, -9), ...[0, 1].map((i) => pole(v(9.4, 30, -9.4), v(16 + i * 2, 25 - i * 5, -9), 1, cloth('#c8453a'), 2.6))],
};

function pompon(x, y, z, r) {
  const list = Array.from({ length: 160 }, (_, i) => { const up = 1 - (2 * (i + 0.5)) / 160; const a = i * 2.4; const f = Math.sqrt(1 - up * up); return { matrix: stance(v(x, y, z), v(Math.cos(a) * f, up, Math.sin(a) * f), [0.6, r, 0.6]), color: new T.Color(i % 3 ? '#fbf3df' : '#efe2c4') }; });
  return swarm(new T.CylinderGeometry(0.8, 0.5, 1, 5).translate(0, 0.5, 0), leafy(), list);
}

/** Hair as a cap that is cut open around the face; it follows fine strands. */
function hairOf(tone, style) {
  const strands = (x, y, z) => Math.sin(Math.atan2(x, z + 14) * 34 + y * 0.12) * 0.22;
  const low = { long: 7, braids: 17, bun: 17, fringe: 18 }[style] ?? 20.5;
  const cap = (x, y, z) => {
    const shell = joined([egg(0, 25, -0.8, 12, 12.7, 12), ...(style === 'long' ? [limb([-9.4, 22, -2], [-10.4, 9, 0], 4, 3.2), limb([9.4, 22, -2], [10.4, 9, 0], 4, 3.2), egg(0, 17, -7, 11, 11, 6)] : [])], 4)(x, y, z);
    const line = 29.6 - (WOMEN.has(style) ? Math.cos((x - 2.4) * 0.26) * 2.4 : 0) + noise3(x / 2, 2, 1, 3) * 0.6;
    const face = Math.max(5.4 - z - Math.max(0, 25 - y) * 0.05, y - line, Math.abs(x) - (style === 'long' ? 8.8 : 9.8));
    return Math.max(shell, -face, low - y) + strands(x, y, z);
  };
  const tint = (x, y, z) => new T.Color(tone).multiplyScalar(1 + Math.sin(Math.atan2(x, z + 14) * 34 + y * 0.12) * -0.1 + rough3(x / 3, y / 9, z / 3, 4, 2) * 0.16);
  const paint = plain('#ffffff', { rough: 0.55, colors: true });
  const parts = [skin(cap, [-16, 4, -16], [16, 39, 14], 0.45, paint, tint)];
  if (style === 'bun') parts.push(skin(egg(0, 27, -13, 6, 6, 5), [-7, 20, -19], [7, 34, -7], 0.5, paint, tint));
  if (style === 'braids') for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) parts.push(lay(mesh(new T.SphereGeometry(1, 16, 12).scale(3 - i * 0.18, 2.5, 2.7), plain(tone, { rough: 0.55 })), side * (11.6 + (i % 2) * 0.7), 16.6 - i * 3, 1.8 + i * 0.7, [0, 0, side * (i % 2 ? 0.4 : -0.4)]));
    parts.push(lay(mesh(new T.TorusGeometry(1.7, 0.9, 8, 16).rotateX(Math.PI / 2), plain('#c8403a')), side * 11.9, -0.4, 5.8), pole(v(side * 11.9, -0.4, 5.8), v(side * 12, -4, 6.4), 1.4, plain(tone), 2));
  }
  return parts;
}

function beardOf(tone, style) {
  const paint = plain('#ffffff', { rough: 0.6, colors: true });
  const tint = (x, y, z) => new T.Color(tone).multiplyScalar(1 + Math.sin(x * 3.2 + Math.sin(y * 0.6)) * 0.08 + rough3(x / 2, y / 5, z / 2, 5, 2) * 0.2);
  const lip = joined([limb([0.4, 19.3, 11], [4, 18.6, 10.4], 1.5, 1.2), limb([-0.4, 19.3, 11], [-4, 18.6, 10.4], 1.5, 1.2), limb([4, 18.6, 10.4], [7, 19.6, 8.4], 1.2, 0.4), limb([-4, 18.6, 10.4], [-7, 19.6, 8.4], 1.2, 0.4)], 0.8);
  const parts = [skin((x, y, z) => lip(x, y, z) + Math.sin(x * 5) * 0.08, [-9, 15, 5], [9, 23, 14], 0.3, paint, tint)];
  if (style === 'beard') {
    const body = (x, y, z) => Math.max(joined([egg(0, 20, 0.6, 11.8, 11.4, 11.6), egg(0, 11.6, 6.4, 7, 7, 5)], 4)(x, y, z), y - 19 - Math.max(0, Math.abs(x) - 6) * 1.6, -z - 1 + (y - 16) * 0.1, -egg(0, 17, 12, 3.4, 1.7, 5)(x, y, z)) + Math.sin(x * 2.4 + Math.sin(y * 0.4)) * 0.18;
    parts.push(skin(body, [-13, 2, -3], [13, 27, 14], 0.45, paint, tint));
  }
  return parts;
}

export function bust(name) {
  const [trade, tan, tone, style] = PEOPLE[name];
  const [coat, collar] = TRADES[trade];
  const rng = seeded(name.length * 31 + name.charCodeAt(0) * 7 + name.charCodeAt(1));
  const woman = WOMEN.has(style);
  const flesh = new T.Color(SKIN[tan]);
  const blush = new T.Color(SKIN[tan]).lerp(new T.Color('#e0584a'), 0.42);
  const head = joined([egg(...HEAD), egg(0, 17.4, 2.4, 7.4, 6.2, 7), egg(-11, 22.6, -0.6, 2, 3.2, 2.2), egg(11, 22.6, -0.6, 2, 3.2, 2.2), orb(0, 21.6, 11.2, 1.9), limb([0, 14, 0], [0, 6, -0.6], 5, 5.4)], 2.2);
  const tint = (x, y, z) => flesh.clone().lerp(blush, Math.max(0, 1 - Math.hypot(Math.abs(x) - 6.4, y - 19.6, (z - 8.4) * 0.6) / 4) * 0.9 + (Math.hypot(x, y - 21.4, z - 12.4) < 1.9 ? 0.4 : 0));
  const shoulders = joined([egg(0, -1, -0.6, 17, 9.4, 9.6), limb([0, 4, 0], [0, 8, 0], 8, 5.6), egg(0, -9, 0, 17, 10, 10)], 4);
  const eyes = [-1, 1].flatMap((side) => {
    const [x, y, z] = [side * 4.2, 24.4, 10.1];
    return [
      lay(mesh(new T.SphereGeometry(1, 24, 18).scale(1.75, 2.15, 1.1), plain('#2b211f', { rough: 0.12 })), x, y, z), lay(ball(0.62, plain('#ffffff', { rough: 0.2 })), x - 0.55, y + 0.85, z + 0.95),
      tube([v(x - side * 1.9, 28, 10.2), v(x, 28.7 + rng() * 0.4, 9.9), v(x + side * 2.2, 27.7, 8.6)], woman ? 0.42 : 0.72, plain(`#${new T.Color(HAIR[tone]).multiplyScalar(0.72).getHexString()}`)),
      ...(woman ? [tube([v(x + side * 1.2, 25.9, 10.2), v(x + side * 2.3, 26.4, 9.4)], 0.3, plain('#2b211f'))] : []),
    ];
  });
  const smile = tube([v(-3.1, 17.7, 10.1), v(-1.5, 16.6, 10.7), v(0, 16.3, 10.9), v(1.5, 16.6, 10.7), v(3.1, 17.7, 10.1)], woman ? 0.6 : 0.45, plain(woman ? '#b8433c' : '#7d3f33', { rough: 0.4 }));
  const lapel = [-1, 1].map((side) => skin(common([egg(side * 4.6, 6.4, 6.6, 5.4, 2.6, 4), (x, y, z) => -y + 3.4 + z * 0.1], 1), [side * 4.6 - 7, 2, 1], [side * 4.6 + 7, 10, 12], 0.45, cloth(collar)));
  const buttons = [-0.4, -5].map((y, i) => lay(ball(1.1, plain('#f3e6c6', { rough: 0.4 })), 0, y, 9.6 + i * 0.6));
  return group(
    skin(head, [-14, 3, -12], [14, 37, 14.4], 0.45, plain('#ffffff', { rough: 0.62, colors: true }), tint),
    skin((x, y, z) => Math.max(shoulders(x, y, z), -y - 12), [-19, -13, -12], [19, 15, 12], 0.6, cloth(coat)),
    lapel, buttons, eyes, smile,
    trade !== 'weaver' && hairOf(HAIR[tone], style),
    trade === 'weaver' && skin((x, y, z) => Math.max(egg(0, 25, 0, 11.7, 12.6, 11.6)(x, y, z), 29.4 + Math.abs(x) * 0.12 - y - (x > -2 ? 0.6 : 0), 4 - z) + Math.sin(x * 4 + y) * 0.12, [-13, 27, 3], [13, 39, 13], 0.4, plain(HAIR[tone], { rough: 0.55 })),
    ['beard', 'moustache'].includes(style) && beardOf(HAIR[tone], style),
    hats[trade](),
  );
}
export const faces = Object.fromEntries(Object.keys(PEOPLE).map((name) => [name, () => bust(name)]));
