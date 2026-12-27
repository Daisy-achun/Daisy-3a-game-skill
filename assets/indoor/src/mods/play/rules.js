// The game without a picture. Hold to send current, let go while the filament is white. Too early: wasted. To the very end: the breaker trips.
import { rng, clamp } from '../../core/rng.js';
import { LAMPS, CORE, path } from '../plan.js';
export const T = {
  life: 20,
  reach: 2.3,
  leave: 3.4,
  slow: 0.62,
  fast: 0.98,
  ok: 0.7,
  perfect: 0.88,
  back: 2,
  backPerfect: 4,
  perChain: 0.12,
  chainMax: 8,
  early: 1.2,
  trip: 3.2,
  stun: 0.9,
  warm: 0.35,
  warmReach: 9.5,
  harder: 0.0065,
};
export class Round {
  constructor(seed = 'day') {
    const r = rng('round ' + seed);
    this.life = T.life;
    this.t = 0;
    this.taken = 0;
    this.perfects = 0;
    this.chain = 0;
    this.best = 0;
    this.earlies = 0;
    this.trips = 0;
    this.over = this.win = false;
    this.stun = 0;
    this.events = [];
    this.lamps = [...LAMPS, CORE].map((l, id) => ({ ...l, id, on: false, warm: 0, speed: l.core ? 0.42 : T.slow + r() * (T.fast - T.slow) }));
    this.cur = null;
    this.c = 0;
  }
  get coreOpen() {
    return this.taken >= LAMPS.length;
  }
  free() {
    return this.lamps.filter(l => !l.on && (!l.core || this.coreOpen));
  }
  near(p) {
    let b = null,
      m = T.reach;
    for (const l of this.free()) {
      const d = Math.hypot(l.x - p.x, l.z - p.z);
      if (d < m) {
        m = d;
        b = l;
      }
    }
    return b;
  }
  next(p) {
    let b = null,
      m = 1e9;
    for (const l of this.free()) {
      const d = path(p, l) - (l.warm ? 2 : 0);
      if (d < m) {
        m = d;
        b = l;
      }
    }
    return b;
  } // for hints and for the automatic players
  hurt(type, cost) {
    this.events.push({ type, l: this.cur });
    this.life -= cost;
    this.chain = 0;
    this.cur = null;
    this.c = 0;
  }
  // hit: button went down this frame, held: it is down
  step(dt, p, i) {
    if (this.over) return;
    this.t += dt;
    this.stun = Math.max(0, this.stun - dt);
    this.life -= dt * (1 + this.t * T.harder);
    if (!this.cur && i.hit && !this.stun) {
      const l = this.near(p);
      if (l) {
        this.cur = l;
        this.c = l.warm;
        this.events.push({ type: 'plug', l });
      }
    }
    if (this.cur) {
      const l = this.cur;
      if (Math.hypot(l.x - p.x, l.z - p.z) > T.leave) {
        this.earlies++;
        this.hurt('early', T.early);
      } else if (i.held) {
        this.c += l.speed * dt;
        if (this.c >= 1) {
          this.trips++;
          this.stun = T.stun;
          this.hurt('trip', T.trip);
        }
      } else if (this.c < T.ok) {
        this.earlies++;
        this.hurt('early', T.early);
      } else {
        const perfect = this.c >= T.perfect;
        l.on = true;
        l.warm = 0;
        this.cur = null;
        this.c = 0;
        this.chain = perfect ? this.chain + 1 : 0;
        this.best = Math.max(this.best, this.chain);
        if (perfect) this.perfects++;
        if (!l.core) this.taken++;
        this.life = clamp(this.life + (perfect ? T.backPerfect : T.back) + T.perChain * Math.min(this.chain, T.chainMax), 0, T.life);
        if (this.coreOpen && !l.core) this.life = T.life;
        let to = null;
        if (perfect && !l.core) {
          let m = T.warmReach;
          for (const q of this.free()) {
            const d = path(l, q);
            if (d < m && !q.warm) {
              m = d;
              to = q;
            }
          }
          if (to) to.warm = T.warm;
        }
        this.events.push({ type: 'take', l, perfect, chain: this.chain, to });
        if (l.core) this.end(true);
      }
    }
    if (this.life <= 0 && !this.over) {
      this.life = 0;
      this.end(false);
    }
  }
  end(win) {
    this.over = true;
    this.win = win;
    this.cur = null;
    this.events.push({ type: 'over', win, taken: this.taken, perfects: this.perfects });
  }
}
