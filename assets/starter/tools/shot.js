// Look at one thing.  node tools/shot.js --hour 18.4 --cam "x,y,z" --at "x,y,z" [--fov 45] [--sim 2] [--out out/a.png]
//   --rel 1            heights are given above the ground     --play "today"   start a round with this seed first     --script "t=>({y:1,jump:t>1})"   drive the hero while --sim runs
//   --strip 12@0.05    12 frames 0.05 s apart in one picture: the way to see feet slide or a camera jerk     --size 390x844   portrait     --quality 0|1|2
//   --views file.json  [{name, hour, cam, at, fov, sim, script, play, js}] many pictures from one page load: always use this for more than one
//   js: code that puts the game into a state first, e.g. "__ctx.play.round.taken=14"      hour is overwritten on the next step when the rules drive the time of day
import fs from 'node:fs';
import { args, open, save, sheet } from './lib.js';
const a = args(),
  s = await open({ size: a.size, dpr: a.dpr, quality: a.quality ?? 1 }),
  views = a.views ? JSON.parse(fs.readFileSync(a.views, 'utf8')) : [a];
for (const v of views) {
  const out = a.views ? `out/${v.name}.png` : (a.out ?? 'out/shot.png'),
    st = v.strip ? v.strip.split('@').map(Number) : null;
  const r = await s.p.evaluate(
    ({ v, st }) => {
      const g = __g,
        c = g.ctx,
        n = t => (typeof t === 'string' ? t.split(',').map(Number) : t),
        y = q => (v.rel ? [q[0], q[1] + c.world.height(q[0], q[2]), q[2]] : q),
        f = v.script ? (0, eval)('(' + v.script + ')') : null;
      g.cam(null);
      if (v.play) c.play.begin(c, v.play);
      if (v.js) (0, eval)(v.js);
      g.sim(+(v.sim ?? 0.5), f);
      if (v.cam) g.cam(y(n(v.cam)), y(n(v.at)), v.fov && +v.fov);
      if (v.hour != null) g.hour(+v.hour);
      g.update(0);
      const pics = [];
      if (st) {
        c.input.script = f;
        for (let i = 0; i < st[0]; i++) {
          g.sim(st[1]);
          pics.push(g.png());
        }
        c.input.script = null;
      } else pics.push(g.png());
      return { pics, info: g.info() };
    },
    { v, st },
  );
  st ? await sheet(s.b, r.pics, out) : save(out, r.pics[0]);
  console.log(out, JSON.stringify(r.info));
}
if (s.errors.length) console.log('ERRORS', s.errors.slice(0, 5).join('\n'));
await s.close();
process.exit(s.errors.length ? 1 : 0);
