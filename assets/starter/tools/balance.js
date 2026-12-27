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
    contents: `export { Round, T } from './src/mods/play/rules.js'; export { move, start } from './src/mods/controller.js';`,
    resolveDir: root,
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'error',
});
const { Round, T, move, start } = await import(pathToFileURL(out));
fs.rmSync(out);
for (const p of (a.set ?? '').split(',').filter(Boolean)) {
  const [k, v] = p.split('=');
  if (!(k in T)) throw new Error('no such number: ' + k);
  T[k] = +v;
}
// slow: seconds until a new light is noticed. err: radians of aim that is off. jump: how well timed. A player who only mashes shows what the rules give away for nothing.
const P = {
    idle: null,
    masher: { mash: 1 },
    beginner: { slow: 0.75, err: 0.42, jump: 0.55 },
    casual: { slow: 0.4, err: 0.22, jump: 0.8 },
    expert: { slow: 0.12, err: 0.04, jump: 1 },
  },
  N = +(a.n ?? 40),
  med = l => l.sort((x, y) => x - y)[l.length >> 1],
  res = {};
for (const [name, k] of Object.entries(P)) {
  const R = [];
  for (let i = 0; i < N; i++) {
    const g = new Round('b' + i),
      r = mulberry(i * 31 + 5),
      h = { pos: {}, vel: {} };
    start(h);
    let id = -1,
      seen = 0,
      off = 0,
      dir = 0,
      go = true,
      down = false;
    for (let f = 0; f < 60 * 400 && !g.over; f++) {
      const l = g.lights[0],
        i = { x: 0, z: 0, hit: false, held: false };
      if (k?.mash) {
        if (f % 30 === 0) dir = r() * 6.28;
        i.x = Math.sin(dir);
        i.z = Math.cos(dir);
        i.held = f % 40 < 20;
        i.hit = f % 40 === 0;
      } else if (k && l) {
        if (l.id !== id) {
          id = l.id;
          seen = g.t + k.slow * (0.6 + r() * 0.8);
          go = r() < k.jump;
        }
        if (f % 24 === 0) off = (r() - 0.5) * 2 * k.err;
        if (g.t > seen) {
          const dx = l.x - h.pos.x,
            dz = l.z - h.pos.z,
            d = Math.hypot(dx, dz),
            a = Math.atan2(dx, dz) + off;
          i.x = Math.sin(a);
          i.z = Math.cos(a);
          const w = (l.up && d < 3.6 && go) || (d > 6 && !h.grounded && k.err < 0.3);
          i.held = w;
          i.hit = w && !down;
          down = w;
          if (l.up && d < 1.2 && h.grounded) go = r() < k.jump;
        }
      }
      move(h, i, 1 / 60);
      g.step(1 / 60, h.pos);
      g.events.length = 0;
    }
    R.push(g);
  }
  res[name] = med(R.map(g => g.taken));
  console.log(
    name.padEnd(9),
    'lights',
    String(res[name]).padStart(3),
    ' seconds',
    med(R.map(g => g.t))
      .toFixed(0)
      .padStart(4),
    ' best chain',
    String(med(R.map(g => g.best))).padStart(3),
    ' endless',
    R.filter(g => !g.over).length,
  );
}
const bad = [];
if (res.masher > res.beginner * 0.35) bad.push('mashing pays');
if (res.casual < res.beginner * 1.2 || res.expert < res.casual * 1.25) bad.push('practice hardly pays');
if (res.beginner < 3) bad.push('a beginner gets nowhere');
console.log(bad.length ? 'NOT YET: ' + bad.join(', ') : 'OK: mashing does not pay, practice does');
process.exit(bad.length ? 1 : 0);
