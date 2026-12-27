// Is it a game? Automatic players of different skill play the real rules and the real movement without a picture, some seconds for hundreds of rounds.
//   node tools/balance.js [--n 40] [--set life=20,back=1.8]
// Read it like this: masher near beginner = the rules have a hole. beginner near expert = nothing to learn. expert never ends = no tension. Medians, not best runs.
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';
import { root } from '../build.js';
import { args, mulberry } from './lib.js';
const a = args(),
  out = path.join(root, `dist/.tmp-rules-${process.pid}.mjs`);
await esbuild.build({
  stdin: {
    contents: `export { Round, T } from './src/mods/play/rules.js'; export { way } from './src/mods/plan.js'; export { move, start } from './src/mods/controller.js';`,
    resolveDir: root,
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'error',
});
const { Round, T, move, start, way } = await import(pathToFileURL(out));
fs.rmSync(out);
for (const p of (a.set ?? '').split(',').filter(Boolean)) {
  const [k, v] = p.split('=');
  if (!(k in T)) throw new Error('no such number: ' + k);
  T[k] = +v;
}
// slow: seconds lost before each lamp. err: radians of steering that is off. t: spread of the moment of letting go, in seconds. aim: how close to the limit he dares to go.
// masher: runs at random and holds for random lengths. camper: knows the way perfectly but holds at random: shows what the button alone gives away.
const P = {
    idle: null,
    masher: { mash: 1 },
    camper: { slow: 0.1, err: 0.05, rnd: 1 },
    beginner: { slow: 0.8, err: 0.5, t: 0.17, aim: 0.84 },
    casual: { slow: 0.45, err: 0.25, t: 0.085, aim: 0.88 },
    expert: { slow: 0.12, err: 0.05, t: 0.025, aim: 0.94 },
  },
  N = +(a.n ?? 40),
  med = l => l.sort((x, y) => x - y)[l.length >> 1],
  res = {};
for (const [name, k] of Object.entries(P)) {
  const R = [];
  for (let i = 0; i < N; i++) {
    const g = new Round('b' + i),
      r = mulberry(i * 31 + 5),
      h = { pos: {}, vel: {} },
      gauss = () => r() + r() + r() - 1.5;
    start(h);
    let id = -1,
      seen = 0,
      off = 0,
      dir = 0,
      rel = 0,
      down = false;
    for (let f = 0; f < 60 * 400 && !g.over; f++) {
      const i = { x: 0, z: 0 };
      let held = false;
      if (k?.mash) {
        if (f % 30 === 0) dir = r() * 6.28;
        i.x = Math.sin(dir);
        i.z = Math.cos(dir);
        if (g.t > rel) {
          rel = g.t + 0.1 + r() * 1.1;
          down = !down;
        }
        held = down;
        g.step(1 / 60, h.pos, { hit: held && !k.was, held });
        k.was = held;
      } else if (k) {
        const l = g.cur ?? g.next(h.pos);
        if (l && l.id !== id) {
          id = l.id;
          seen = g.t + k.slow * (0.6 + r() * 0.8);
        }
        if (f % 24 === 0) off = (r() - 0.5) * 2 * k.err;
        if (g.cur) held = g.t < rel;
        else if (l && g.t > seen) {
          const w = way(h.pos, l),
            dx = w.x - h.pos.x,
            dz = w.z - h.pos.z,
            a = Math.atan2(dx, dz) + off;
          if (Math.hypot(l.x - h.pos.x, l.z - h.pos.z) > 1.6) {
            i.x = Math.sin(a);
            i.z = Math.cos(a);
          } else if (!g.stun && !down) {
            held = true;
            rel = g.t + (k.rnd ? 0.1 + r() * 1.4 : (k.aim - l.warm) / l.speed + gauss() * k.t * 1.2);
          }
        }
        g.step(1 / 60, h.pos, { hit: held && !down, held });
        down = held;
      } else g.step(1 / 60, h.pos, {});
      i.busy = !!g.cur || g.stun > 0;
      i.face = g.cur;
      move(h, i, 1 / 60);
      g.events.length = 0;
    }
    R.push(g);
  }
  res[name] = med(R.map(g => g.taken));
  console.log(
    name.padEnd(9),
    'lamps',
    String(res[name]).padStart(3),
    ' seconds',
    med(R.map(g => g.t))
      .toFixed(0)
      .padStart(4),
    ' perfect',
    String(med(R.map(g => g.perfects))).padStart(3),
    ' early',
    String(med(R.map(g => g.earlies))).padStart(2),
    ' tripped',
    String(med(R.map(g => g.trips))).padStart(2),
    ' whole station',
    (R.filter(g => g.win).length + '/' + N).padStart(5),
    ' endless',
    R.filter(g => !g.over).length,
  );
}
const bad = [];
if (Math.max(res.masher, res.camper) > res.beginner * 0.6) bad.push('mashing pays');
if (res.casual < res.beginner * 1.2 || res.expert < res.casual * 1.25) bad.push('practice hardly pays');
if (res.beginner < 3) bad.push('a beginner gets nowhere');
console.log(bad.length ? 'NOT YET: ' + bad.join(', ') : 'OK: mashing does not pay, practice does');
process.exit(bad.length ? 1 : 0);
