// Is the hero wholly in the picture and of a sensible size? Measured on every sixth frame of real play, without drawing, so it is quick and cannot be flattered.
//   node tools/subject.js [--secs 90] [--seed 5] [--size 960x540,390x844] [--min 0.9]      hero height comes from ctx.hero.h (metres, default 1.6)
import { args, open } from './lib.js';
import { player } from './player.js';
const a = args();
let bad = 0;
for (const size of (a.size ?? '960x540,390x844').split(',')) {
  const s = await open({ size, quality: 0 }),
    r = await s.p.evaluate(
      `(${player})(${+(a.seed ?? 5)}); (${secs => {
        const g = __g,
          c = g.ctx,
          V = c.THREE.Vector3,
          v = new V(),
          R = { n: 0, ok: 0, cut: 0, big: 0, small: 0, jump: 0, worst: [] },
          p = new V(),
          q = new V(),
          l = new V();
        c.play.begin(c, 'subject');
        let end = 0,
          k = 0;
        for (let i = 0; i < secs * 60; i++) {
          if (c.phase === 'over') {
            if (++end > 120) {
              c.play.begin(c, 'subject' + i);
              end = 0;
              k = 0;
            }
          }
          g.sim(1 / 60, window.__script);
          if (c.phase !== 'play') continue;
          const h = c.hero,
            H = h.h ?? 1.6,
            cam = c.camera;
          if (++k > 30) {
            v.copy(cam.position).sub(p);
            if (v.distanceTo(l) > 0.12) R.jump++;
          }
          l.copy(cam.position).sub(p);
          if (k < 3) l.set(0, 0, 0);
          p.copy(cam.position);
          if (i % 6 || k < 30) continue;
          const top = v
              .copy(h.pos)
              .setY(h.pos.y + H)
              .project(cam)
              .clone(),
            foot = v
              .copy(h.pos)
              .setY(h.pos.y + 0.05)
              .project(cam),
            share = (top.y - foot.y) / 2,
            cut = top.y > 0.98 || foot.y < -0.98 || Math.abs(foot.x) > 0.95 || foot.z > 1;
          R.n++;
          if (cut) R.cut++;
          else if (share > 0.48) R.big++;
          else if (share < 0.07) R.small++;
          else R.ok++;
          if ((cut || share > 0.48) && R.worst.length < 400) R.worst.push([c.time.toFixed(1), h.pos.x.toFixed(0), h.pos.z.toFixed(0)].join(' '));
        }
        return R;
      }})(${+(a.secs ?? 90)})`,
    );
  const share = r.ok / r.n,
    good = share >= +(a.min ?? 0.9);
  if (!good) bad++;
  console.log(
    good ? 'ok  ' : 'FAIL',
    size,
    `hero wholly in the picture ${(share * 100).toFixed(1)} %  (cut off ${r.cut}, too big ${r.big}, too small ${r.small} of ${r.n})  camera jerks ${r.jump}`,
  );
  if (!good) console.log('     for example at (second, x, z):', r.worst.filter((_, i, l) => i % Math.ceil(l.length / 5) === 0).join(' | '));
  if (s.errors.length) {
    bad++;
    console.log('ERRORS', s.errors.slice(0, 3).join('\n'));
  }
  await s.close();
}
process.exit(bad ? 1 : 0);
