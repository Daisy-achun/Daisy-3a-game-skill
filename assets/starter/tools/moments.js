// The judge's sheet: pictures at moments drawn by lot while a scripted player plays. Nobody picks them. Use a NEW --seed every round of review, or you polish one route and call it quality.
//   node tools/moments.js --seed 3 [--n 20] [--size 960x540 | 390x844] [--secs 60] [--hold 5] [--quality 1] [--out out/m3]      -> <out>_00.jpg .. and <out>_sheet.jpg
// --secs: long enough for a whole round and its end (default: "game.secs" in package.json). --hold: the end stays on the screen this long before the next round, so the end is judged too.
import fs from 'node:fs';
import path from 'node:path';
import { root } from '../build.js';
import { args, open, save, sheet, mulberry } from './lib.js';
import { player } from './player.js';
const a = args(),
  seed = +(a.seed ?? 1),
  n = +(a.n ?? 20),
  secs = +(a.secs ?? JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).game?.secs ?? 60),
  out = a.out ?? `out/m${seed}`,
  r = mulberry(seed * 7919);
const times = Array.from({ length: n }, (_, i) => 1 + ((i + 0.1 + r() * 0.8) / n) * (secs - 1)); // one draw in every n-th part of the time: by lot, but never twice the same moment
const s = await open({ size: a.size, quality: a.quality ?? 1 });
await s.p.evaluate(
  `(${player})(${seed}); __ctx.play.begin(__ctx, 'judge ${seed}'); window.__w = { again: 0, stuck: 0, where: '', key: '', t: __ctx.time, best: 1e9, end: 0 }`,
);
const pics = [],
  names = [];
let t = 0,
  again = 0;
for (const w of times) {
  const x = await s.p.evaluate(
    ([dt, hold, name]) => {
      const g = __g,
        c = g.ctx,
        W = window.__w;
      for (let i = 0, m = Math.round(dt * 60); i < m; i++) {
        if (c.phase !== 'over') W.end = c.time;
        else if (c.time - W.end > hold) {
          c.play.begin(c, name + W.again);
          W.again++;
        }
        g.sim(1 / 60, window.__script);
        const p = c.play.progress(c),
          key = p.key + '/' + c.phase + '/' + W.again;
        if (key !== W.key || p.left < W.best - 0.5 || c.phase === 'over') {
          if (key !== W.key) W.best = 1e9;
          W.key = key;
          W.best = Math.min(W.best, p.left);
          W.t = c.time;
        } // coming nearer to the goal is progress too, standing still is not
        if (c.time - W.t > W.stuck) {
          W.stuck = c.time - W.t;
          W.where = `goal ${key}, hero at ${c.hero.pos.x.toFixed(1)}, ${c.hero.pos.z.toFixed(1)}, second ${c.time.toFixed(0)}`;
        }
      }
      return { u: g.png('image/jpeg', 0.92), a: W.again };
    },
    [w - t, +(a.hold ?? 5), 'judge again ' + seed + ' '],
  );
  t = w;
  pics.push(x.u);
  names.push(`${pics.length - 1} · ${w.toFixed(1)}s`);
  again = x.a;
  save(`${out}_${String(pics.length - 1).padStart(2, '0')}.jpg`, x.u);
}
await sheet(s.b, pics, `${out}_sheet.jpg`, { names, cols: a.size && +a.size.split('x')[0] < +a.size.split('x')[1] ? 7 : 4 });
console.log(`${out}_sheet.jpg`, n, 'pictures over', secs, 's, rounds started again', again, JSON.stringify(await s.p.evaluate('__g.info()')));
const W = await s.p.evaluate('window.__w');
console.log(`longest time without progress ${W.stuck.toFixed(1)} s (${W.where})`);
if (W.stuck > 8) console.log('STUCK: the player, the way or the rules are at fault: find out which before judging pictures');
if (s.errors.length) console.log('ERRORS', s.errors.slice(0, 5).join('\n'));
await s.close();
process.exit(s.errors.length || W.stuck > 8 ? 1 : 0);
