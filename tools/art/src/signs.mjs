/** Signs of the interface as small models: tools, prizes, the clock and the like. */
import * as T from 'three';
import { group, put, seeded } from './tile.mjs';
import { ball, cut, mesh, pole, roundedBox, shadeOf, stance, swarm, tube, turned } from './shapes.mjs';
import { egg, joined, limb, orb, skin } from './blob.mjs';
import { leafy } from './plants.mjs';
import { goat, hen, sheep } from './animals.mjs';
import { houses } from './houses.mjs';
import { angled, lay, v } from './goods.mjs';
import { bust } from './faces.mjs';
import { cloth, iron, plain, surface, timber } from './surfaces.mjs';

const steel = () => plain('#b9c4d1', { rough: 0.3, metal: 0.45 });
const gold = () => plain('#f5bf3a', { rough: 0.32, metal: 0.25 });
const copper = () => plain('#e08a52', { rough: 0.3, metal: 0.4 });
const HANDLE = '#b27c49';

/** A flat outline with soft edges, standing up. */
const plate = (points, thick, material, bevel = 1.4) => { const part = cut(points, thick, material, bevel); part.geometry.translate(0, 0, -thick / 2); return part; };
const starOf = (long, short, tips = 5) => Array.from({ length: tips * 2 }, (_, i) => { const a = (i * Math.PI) / tips + Math.PI / 2; const r = i % 2 ? short : long; return [Math.cos(a) * r, Math.sin(a) * r]; });

/** A star whose faces rise to its middle. */
function star(long, material) {
  const points = starOf(long, long * 0.5);
  const spots = [];
  for (const side of [1, -1]) points.forEach(([x, y], i) => {
    const [a, b] = points[(i + 1) % points.length];
    const face = [[0, 0, side * long * 0.32], [x, y, 0], [a, b, 0]];
    spots.push(...(side > 0 ? face : [face[0], face[2], face[1]]).map((p) => v(...p)));
  });
  const geometry = new T.BufferGeometry().setFromPoints(spots);
  geometry.computeVertexNormals();
  return mesh(geometry, material);
}

function heart() {
  const outline = Array.from({ length: 60 }, (_, i) => { const t = (i / 60) * 6.2832; return [16 * Math.sin(t) ** 3 * 1.25, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.25]; });
  const icing = outline.map(([x, y]) => v(x * 0.82, y * 0.82 - 0.4, 5.4));
  const dots = [[0, 4], [-9, 6], [9, 6], [0, -8]].map(([x, y]) => lay(ball(1.9, plain('#fff6e4', { rough: 0.4 })), x, y, 5));
  const petals = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.2832; return lay(ball(1.6, plain('#fff6e4', { rough: 0.4 })), Math.cos(a) * 3.6, 4 + Math.sin(a) * 3.6, 5); });
  return angled(0.2, lay(group(plate(outline, 6, surface('clay_plaster', '#b5643a', { size: 40, depth: 0.6, hue: 0.1, bump: 0.4 }), 2.4), tube(icing, 1.1, plain('#fff6e4', { rough: 0.4 }), true), dots.slice(1), lay(ball(2.2, plain('#d8433a', { rough: 0.35 })), 0, 4, 5), petals), 0, 24, 0));
}

/** A wooden cog of the mill, for the settings. */
function cog() {
  const outline = Array.from({ length: 10 }, (_, i) => [[-0.19, 16.5], [-0.13, 24], [0.13, 24], [0.19, 16.5]].map(([turn, reach]) => { const a = (i / 10) * Math.PI * 2 + turn; return [Math.sin(a) * reach, Math.cos(a) * reach]; })).flat().reverse();
  const disc = (radius, deep, z, material) => lay(mesh(new T.CylinderGeometry(radius, radius, deep, 40).rotateX(Math.PI / 2), material), 0, 0, z);
  const nails = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return lay(ball(1.5, steel()), Math.sin(a) * 12.4, Math.cos(a) * 12.4, 5); });
  return angled(0.42, lay(group(plate(outline, 8, timber('#c08a55'), 1.2), disc(8.4, 13, 0, timber('#8f6038')), disc(4, 16, 0, steel()), nails), 0, 25, 0));
}

function flame() {
  const tongue = (scale, tone, z) => {
    const body = joined([egg(0, 13, 0, 13, 13, 9), limb([0, 20, 0], [4, 33, 0], 8, 3), limb([4, 33, 0], [1, 43, 0], 3, 0.6), limb([-7, 16, 0], [-12, 28, 0], 6, 0.8), limb([8, 14, 0], [13, 24, 0], 5, 0.8)], 5);
    return lay(skin(body, [-19, -1, -11], [19, 46, 11], 0.6, plain(tone, { rough: 0.35 })), 0, 0, z, [0, 0, 0], scale);
  };
  return angled(0.15, tongue(1, '#ee7a26', 0), tongue(0.66, '#f9b233', 6), tongue(0.36, '#fff0b0', 10));
}

function pickaxe() {
  const head = Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [t * 25, 9 - t * t * 11]; });
  const outline = [...head.map(([x, y], i) => [x, y + 3.4 * (1 - (i / 6 - 1) ** 2) + 0.2]), ...head.reverse().map(([x, y], i) => [x, y - 3.4 * (1 - (i / 6 - 1) ** 2)])];
  return lay(group(plate(outline, 4.4, steel(), 0.8), lay(mesh(roundedBox(9, 10, 8, 1.2), steel()), 0, 9, 0), pole(v(0, -36, 0), v(0, 15, 0), 2.5, timber(HANDLE), 2.9, 14)), 0, 34, 0, [0, 0.35, -0.6]);
}

function hammer() {
  const parts = [pole(v(0, -34, 0), v(0, 13, 0), 2.7, timber(HANDLE), 2.4, 14), lay(mesh(roundedBox(13, 10, 10, 1.6), steel()), 3, 9, 0), lay(mesh(new T.CylinderGeometry(6.4, 6.4, 8, 24).rotateZ(Math.PI / 2), steel()), 13, 9, 0)];
  const claw = plate([[-3, 13.6], [-12, 12], [-19, 4], [-16.4, 3.4], [-10, 7.6], [-3, 5]], 6, steel(), 0.8);
  return lay(group(parts, claw), 0, 36, 0, [0, 0.45, -0.5]);
}

function scroll() {
  const paper = surface('clay_plaster', '#f6e9c8', { size: 60, depth: 0.5, hue: 0.1, bump: 0.2, both: true });
  const curve = Array.from({ length: 40 }, (_, i) => { const t = i / 39; const y = t * 38; return [y, Math.sin(t * Math.PI) * -1.4]; });
  const geometry = new T.PlaneGeometry(30, 38, 4, 39);
  const spots = geometry.attributes.position;
  for (let i = 0; i < spots.count; i++) { const row = Math.min(39, Math.max(0, Math.round(spots.getY(i) + 19))); spots.setZ(i, curve[row][1]); }
  geometry.computeVertexNormals();
  const rolls = [-19, 19].map((y) => [lay(mesh(new T.CylinderGeometry(3.6, 3.6, 31, 24).rotateZ(Math.PI / 2), paper), 0, y, 1.6), ...[-1, 1].map((side) => lay(ball(2.6, timber('#a4683a')), side * 17.4, y, 1.6)), pole(v(-16.6, y, 1.6), v(16.6, y, 1.6), 1.4, timber('#a4683a'))]);
  const lines = [[-2, 11, 20], [-2, 5.6, 20], [-5, 0.2, 14]].map(([x, y, w]) => lay(mesh(roundedBox(w, 1.7, 0.7, 0.3), plain('#6d5a48')), x, y, 0.4));
  const seal = group(lay(mesh(new T.CylinderGeometry(5, 5, 1.8, 28).rotateX(Math.PI / 2), plain('#c23b34', { rough: 0.4 })), 7, -9, 1), lay(star(3, plain('#e2685c', { rough: 0.4 })), 7, -9, 1.8));
  return angled(-0.25, lay(group(lay(mesh(geometry, paper), 0, 0, 0), rolls, lines, seal), 0, 23, 0, [-0.1, 0, 0.05]));
}

function cup() {
  const bowl = turned([[0.2, 22], [6, 23], [13.4, 30], [15.4, 42], [16.6, 43], [15, 43.4], [11, 32], [0.2, 26]], copper(), 44);
  const foot = turned([[0.2, 5], [12.4, 5], [12.4, 7], [5, 10], [2.8, 15], [4.4, 18], [3, 22], [0.2, 23]], copper(), 44, 4);
  const ears = [-1, 1].map((side) => tube([v(side * 14.6, 38, 0), v(side * 22, 39, 0), v(side * 22.4, 31, 0), v(side * 12, 27.4, 0)], 1.7, copper()));
  return angled(0.2, bowl, foot, ears, lay(mesh(roundedBox(29, 6, 24, 1.2, 3), timber('#7d5438')), 0, 2.6, 0), lay(star(6.4, gold()), 0, 35, 14.4, [0.14, 0, 0]));
}

function pennant() {
  const [wide, tall] = [34, 23];
  const geometry = new T.PlaneGeometry(wide, tall, 30, 10).translate(wide / 2, 0, 0);
  const spots = geometry.attributes.position;
  for (let i = 0; i < spots.count; i++) { const [x, y] = [spots.getX(i), spots.getY(i)]; const tail = Math.max(0, x / wide - 0.62) / 0.38; const notch = x - (1 - Math.abs(y) / (tall / 2)) * 9 * tail; spots.setXYZ(i, notch, y - Math.sin(x * 0.1) * 1.4, Math.sin(x * 0.24 + 0.4) * 2.8 * (x / wide) ** 0.6); }
  geometry.computeVertexNormals();
  const flag = lay(mesh(geometry, cloth('#c8403a')), 1.4, 34, 0);
  return angled(-0.2, pole(v(0, 0, 0), v(0, 49, 0), 1.6, timber(HANDLE), 1.4), lay(ball(2.7, gold()), 0, 50, 0), flag, lay(star(6.4, plain('#fbe7b0', { rough: 0.5 })), 13, 34, 2.4, [0, 0.12, 0]), lay(mesh(new T.CylinderGeometry(7, 9, 4, 24), surface('rock_boulder_dry', '#b9b2a4', { size: 40, depth: 1 })), 0, 1.6, 0));
}

function wateringCan() {
  const tin = plain('#5b8fc0', { rough: 0.35, metal: 0.15 });
  const body = turned([[14, 0], [15, 1], [14, 22], [13, 23], [11.6, 23]], tin, 40, 3);
  const spout = pole(v(11, 6, 0), v(31, 27, 0), 3.4, tin, 2.1, 16);
  const rose = pole(v(29.6, 25.6, 0), v(34, 30, 0), 2.6, tin, 5.6, 22);
  const handle = tube([v(-8, 22, 0), v(-9, 34, 0), v(3, 38, 0), v(11, 31, 0), v(10, 22, 0)], 1.6, tin);
  const grip = tube([v(-14, 19, 0), v(-24, 18, 0), v(-23, 7, 0), v(-14.6, 5, 0)], 1.6, tin);
  const drops = [[38, 23, 2, 1.9], [41, 17, -1, 1.7], [36, 14, 1, 2]].map(([x, y, z, r]) => skin(joined([orb(x, y, z, r), orb(x, y + r * 1.5, z, r * 0.35)], r * 1.6), [x - 4, y - 4, z - 4], [x + 4, y + 6, z + 4], 0.3, plain('#7cc6ea', { rough: 0.1 })));
  return angled(0.3, body, spout, rose, handle, grip, lay(mesh(new T.TorusGeometry(14.6, 0.9, 8, 40).rotateX(Math.PI / 2), tin), 0, 8, 0), lay(mesh(new T.CircleGeometry(11.6, 30).rotateX(-Math.PI / 2), plain('#7cc6ea', { rough: 0.1 })), 0, 20.6, 0), drops);
}

function sickle() {
  const blade = [];
  for (let i = 0; i <= 26; i++) { const a = -1.15 + (i / 26) * 3.9; blade.push([Math.cos(a) * 18, Math.sin(a) * 18]); }
  for (let i = 26; i >= 0; i--) { const t = i / 26; const a = -1.15 + t * 3.9; const r = 18 - 6.4 * Math.sin(Math.min(1, (1 - t) * 1.25 + 0.02) * 1.5708); blade.push([Math.cos(a) * r - t * 0.6, Math.sin(a) * r]); }
  return lay(group(lay(plate(blade, 1.6, steel(), 0.5), 0, 14, 0), pole(v(7, -3, 0), v(2, -26, 0), 2.6, timber(HANDLE), 3.4, 16), pole(v(7.6, -0.6, 0), v(6.6, -5, 0), 3.2, iron(), 3.2, 16)), 0, 28, 0, [0, 0.35, 0.25]);
}

function giftBox() {
  const paper = plain('#3f73ad', { rough: 0.55 });
  const silk = plain('#f2b93b', { rough: 0.4 });
  const loops = [-1, 1].map((side) => lay(mesh(new T.TorusGeometry(5.6, 1.9, 10, 26).scale(1.25, 0.86, 1.3), silk), side * 7, 38.5, 0, [0, 0.3 * side, side * 0.5]));
  return angled(0.6, lay(mesh(roundedBox(32, 24, 32, 1), paper), 0, 12, 0), lay(mesh(roundedBox(36, 8, 36, 1), plain('#5b8fc4', { rough: 0.55 })), 0, 27, 0), lay(mesh(roundedBox(7, 24.4, 32.6, 0.4), silk), 0, 12, 0), lay(mesh(roundedBox(32.6, 24.4, 7, 0.4), silk), 0, 12, 0), lay(mesh(roundedBox(7, 8.6, 36.7, 0.4), silk), 0, 27, 0), lay(mesh(roundedBox(36.7, 8.6, 7, 0.4), silk), 0, 27, 0), loops, lay(ball(3.2, silk), 0, 33.6, 0));
}

function brushAndSpark() {
  const rng = seeded(3);
  const back = mesh(roundedBox(40, 7, 14, 3.2, 5), timber('#c08a52'));
  const bristles = Array.from({ length: 480 }, () => { const [x, z] = [rng.range(-17.4, 17.4), rng.range(-5.4, 5.4)]; return { matrix: stance(v(x, -3, z), v(x * 0.012 + rng.range(-0.06, 0.06), -1, z * 0.04), [0.6, rng.range(9, 10.4), 0.6]), color: shadeOf(rng, ['#f0dfb4', '#e2cc98'], 0.08) }; });
  const sparks = [[17, 32, 6, 8], [27, 21, 6, 5], [5, 37, 5, 4.4]].map(([x, y, z, r]) => lay(plate(starOf(r, r * 0.24, 4), 0.8, plain('#fff3bf', { rough: 0.3 }), 0.5), x, y, z));
  return group(lay(group(back, swarm(new T.CylinderGeometry(1, 1, 1, 5).translate(0, 0.5, 0), leafy(), bristles)), -4, 16, 0, [0, 0.35, 0.3]), sparks);
}

function clock() {
  const marks = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832; return lay(mesh(roundedBox(i % 3 ? 1.3 : 2, i % 3 ? 2.6 : 4.4, 0.8, 0.2), plain('#4a3a34')), Math.sin(a) * 15.6, Math.cos(a) * 15.6, 3.2, [0, 0, -a]); });
  const hand = (long, wide, a) => { const part = mesh(roundedBox(wide, long, 1, 0.3).translate(0, long / 2 - 1.4, 0), plain('#2f4f80')); return lay(part, 0, 0, 4.2, [0, 0, a]); };
  return angled(-0.25, lay(group(lay(mesh(new T.CylinderGeometry(21, 21, 6, 56).rotateX(Math.PI / 2), timber('#9b6440')), 0, 0, -0.4), lay(mesh(new T.TorusGeometry(20.4, 2.8, 14, 60), timber('#a86f45')), 0, 0, 2.4), lay(mesh(new T.CylinderGeometry(18.6, 18.6, 1, 56).rotateX(Math.PI / 2), plain('#fbf4e2', { rough: 0.5 })), 0, 0, 2.7), marks, hand(10.6, 2.6, -1.05), hand(14.6, 1.8, 0.02), lay(ball(2, copper()), 0, 0, 4.6)), 0, 23, 0, [-0.12, 0, 0]));
}

function coin() {
  const face = copper();
  const hill = plate([[-10, -7], [-3, 5], [0.6, 0.4], [4.4, 7.4], [11, -7]], 1.2, plain('#f0a873', { rough: 0.3, metal: 0.35 }), 0.7);
  const one = () => group(mesh(new T.CylinderGeometry(20, 20, 4.4, 60).rotateX(Math.PI / 2), face), lay(mesh(new T.TorusGeometry(18.4, 1.6, 12, 60), face), 0, 0, 2.2));
  return group(lay(group(one(), lay(mesh(new T.TorusGeometry(14.6, 0.5, 8, 60), plain('#b8643a', { rough: 0.35, metal: 0.3 })), 0, 0, 2.3), lay(hill, 0, -0.6, 2.6)), 0, 20.6, 0, [-0.12, 0.32, 0]));
}

function blossom() {
  const petals = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.2832; return lay(mesh(new T.SphereGeometry(1, 28, 18).scale(6.6, 9.6, 3.2), plain(i % 2 ? '#f2a0bd' : '#ec84a9', { rough: 0.55 })), Math.sin(a) * 11.4, Math.cos(a) * 11.4, 0, [0, 0, -a]); });
  const rng = seeded(2);
  const pollen = Array.from({ length: 40 }, (_, i) => { const r = Math.sqrt(i / 40) * 5.4; const a = i * 2.4; return { matrix: stance(v(Math.cos(a) * r, Math.sin(a) * r, 6.4 - r * 0.32), v(0, 0, 1), 0.9), color: shadeOf(rng, ['#f3b52f', '#fbd05a'], 0.05) }; });
  return angled(0.2, lay(group(petals, lay(mesh(new T.SphereGeometry(1, 28, 18).scale(7, 7, 5), plain('#e9a62a')), 0, 0, 1.6), swarm(new T.IcosahedronGeometry(1, 1), plain('#ffffff', { rough: 0.6 }), pollen)), 0, 22, 0, [-0.2, 0, 0.16]));
}

function horseshoe() {
  const point = (t, r) => { const a = -0.98 + t * (Math.PI + 1.96); return [Math.cos(a) * r * 0.94, Math.sin(a) * r * 1.12]; };
  const outline = [...Array.from({ length: 41 }, (_, i) => point(i / 40, 21)), ...Array.from({ length: 41 }, (_, i) => point(1 - i / 40, 12.4))];
  const holes = [0.14, 0.26, 0.38, 0.62, 0.74, 0.86].map((t) => { const [x, y] = point(t, 16.9); return lay(mesh(roundedBox(1.7, 3, 1, 0.3), plain('#3b4048')), x, y, 3.2, [0, 0, -0.98 + t * 5.1 + Math.PI / 2]); });
  return angled(0.3, lay(group(plate(outline, 4.4, plain('#a7b3c2', { rough: 0.32, metal: 0.45 }), 1.2), holes), 0, 21, 0, [-0.15, 0, Math.PI]));
}

const animal = (make, turn) => () => put(make(), 0, 0, { turn });
export const signs = {
  coin, settings: cog, energy: flame, cheer: heart, charm: blossom, xp: () => angled(0.2, lay(star(23, gold()), 0, 21, 0, [-0.12, 0, 0.06])), renown: horseshoe,
  quarry: pickaxe, build: hammer, store: () => put(houses.barn1(), 0, 0, {}), orders: scroll, league: cup, quests: pennant,
  people: () => group(lay(bust('jagna'), 13, 3, -10, [0, -0.2, 0], 0.86), lay(bust('tymek'), -8, 0, 4, [0, 0.15, 0], 1)),
  water: wateringCan, harvest: sickle, gift: giftBox, polish: brushAndSpark, time: clock,
  hen: animal(hen, -0.5), goat: animal(goat, -0.5), sheep: animal(sheep, -0.5),
};
