// EXAMPLE RULES, replace them. The game without a picture: no scene, no DOM, no clock. That is why tools/balance.js can play hundreds of rounds in a few seconds.
// Placeholder game: gather lights before the dark comes. A light taken soon after the last one makes the chain longer, a longer chain gives back more time.
import { rng, clamp } from '../../core/rng.js';
import { height } from '../world.js';
import { trees } from '../flora.js';
export const T = { life: 22, reach: 1.7, chainTime: 3.1, back: 1.5, backPerChain: 0.22, chainMax: 10, harder: 0.012, gap: 15 }; // every number that can be tuned stands here
export class Round {
  constructor(seed = 'day') {
    this.r = rng('round ' + seed);
    this.life = T.life;
    this.t = 0;
    this.chain = 0;
    this.best = 0;
    this.taken = 0;
    this.left = 0;
    this.over = false;
    this.events = [];
    this.lights = [];
    this.dir = this.r() * 6.28;
    this.tip = { x: 0, z: 0 };
    for (let i = 0; i < 4; i++) this.lay();
  }
  lay() {
    for (let k = 0; k < 40; k++) {
      const a = this.dir + (this.r() - 0.5) * (1.4 + k * 0.15),
        d = T.gap * (0.75 + this.r() * 0.5),
        x = this.tip.x + Math.sin(a) * d,
        z = this.tip.z - Math.cos(a) * d,
        y = height(x, z);
      if (y < 1 || Math.hypot(x, z) > 120 || trees.some(t => Math.hypot(t.x - x, t.z - z) < t.crown)) continue;
      this.dir = a;
      this.tip = { x, z };
      const up = this.r() < 0.35;
      this.lights.push({ x, y: y + (up ? 2.6 : 1), z, up, id: this.taken + this.lights.length });
      return;
    }
    this.dir += Math.PI;
  }
  step(dt, p) {
    if (this.over) return;
    this.t += dt;
    this.left -= dt;
    if (this.left <= 0 && this.chain) {
      this.chain = 0;
      this.events.push({ type: 'break' });
    }
    this.life -= dt * (1 + this.t * T.harder);
    const i = this.lights.findIndex(l => Math.hypot(l.x - p.x, l.z - p.z) < T.reach && Math.abs(l.y - p.y - 0.7) < 1.5);
    if (i >= 0) {
      const l = this.lights.splice(i, 1)[0];
      this.taken++;
      this.chain++;
      this.best = Math.max(this.best, this.chain);
      this.left = T.chainTime;
      this.life = clamp(this.life + T.back + T.backPerChain * Math.min(this.chain, T.chainMax), 0, T.life);
      this.events.push({ type: 'take', l, chain: this.chain });
      this.lay();
    }
    if (this.life <= 0) {
      this.life = 0;
      this.over = true;
      this.events.push({ type: 'over', taken: this.taken, best: this.best });
    }
  }
}
