// EXAMPLE HERO, replace it. A small round wanderer with a big hood. Every pose is worked out from speed, slope and springs, there are no clips.
import * as THREE from 'three';
import { surface, merge, at } from '../core/look.js';
import { damp, clamp, lerp } from '../core/rng.js';
import { height, normal } from './world.js';
const spring = (k, d) => ({
  x: 0,
  v: 0,
  to(t, dt) {
    for (let i = 0; i < 2; i++) {
      const h = dt / 2;
      this.v += ((t - this.x) * k - this.v * d) * h;
      this.x += this.v * h;
    }
    return this.x;
  },
});
export default {
  name: 'hero',
  say: '正在叫醒主角',
  init(ctx) {
    const S = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h),
      cloth = surface({ vertexColors: true, uneven: 0.3, scale: 0.06, bump: 0.008, rim: 0.5, rough: 0.95 }),
      G = () => new THREE.Group(),
      mesh = (g, m = cloth) => {
        const o = new THREE.Mesh(g, m);
        o.castShadow = true;
        o.receiveShadow = true;
        return o;
      };
    const root = (this.root = G()),
      hip = (this.hip = G()),
      head = (this.head = G());
    root.add(hip);
    hip.add(head);
    head.position.y = 0.44;
    const coat = 0x3f7f86,
      dark = 0x6b4630,
      skin = 0xf0cfa8,
      lining = 0xf2dcae;
    const prof = [
      [0.02, 0.5],
      [0.13, 0.47],
      [0.19, 0.36],
      [0.24, 0.18],
      [0.31, 0.0],
      [0.33, -0.1],
      [0.3, -0.12],
    ].map(p => new THREE.Vector2(...p));
    hip.add(
      mesh(
        merge([
          { g: new THREE.LatheGeometry(prof.reverse(), 26), c: coat },
          { g: new THREE.TorusGeometry(0.325, 0.022, 8, 30), c: lining, m: at(0, -0.1, 0, Math.PI / 2) },
          { g: new THREE.TorusGeometry(0.17, 0.05, 8, 24), c: 0xd9a03c, m: at(0, 0.41, 0, Math.PI / 2) },
        ]),
      ),
    );
    const hood = S(0.26, 26, 18),
      p = hood.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        z = p.getZ(i),
        k = clamp((y - 0.08) / 0.18);
      p.setXYZ(i, p.getX(i) * (1 - k * 0.35), y + k * k * 0.16, z + k * k * 0.14);
    }
    hood.computeVertexNormals();
    head.add(
      mesh(
        merge([
          { g: hood, c: coat, m: at(0, 0.2, 0.02) },
          { g: new THREE.TorusGeometry(0.18, 0.035, 8, 26), c: lining, m: at(0, 0.185, -0.17, 0.12) },
          { g: S(0.175), c: skin, m: at(0, 0.18, -0.1, 0, 0, 0, 1, 0.95, 0.9) },
          { g: S(0.024, 10, 8), c: 0x1c1512, m: at(-0.065, 0.2, -0.252) },
          { g: S(0.024, 10, 8), c: 0x1c1512, m: at(0.065, 0.2, -0.252) },
          { g: S(0.03, 10, 8), c: 0xe79a7c, m: at(-0.105, 0.145, -0.228, 0, 0, 0, 1, 0.6, 0.5) },
          { g: S(0.03, 10, 8), c: 0xe79a7c, m: at(0.105, 0.145, -0.228, 0, 0, 0, 1, 0.6, 0.5) },
        ]),
      ),
    );
    this.legs = [-1, 1].map(s => {
      const l = G();
      l.position.set(s * 0.1, 0.3, 0);
      l.add(
        mesh(
          merge([
            { g: new THREE.CapsuleGeometry(0.052, 0.16, 4, 10), c: 0x4a3a34, m: at(0, -0.1, 0) },
            { g: S(0.085, 12, 9), c: dark, m: at(0, -0.235, -0.03, 0, 0, 0, 1, 0.7, 1.4) },
          ]),
        ),
      );
      root.add(l);
      return l;
    });
    this.arms = [-1, 1].map(s => {
      const a = G();
      a.position.set(s * 0.17, 0.34, 0);
      a.add(
        mesh(
          merge([
            { g: new THREE.CapsuleGeometry(0.055, 0.17, 4, 10), c: coat, m: at(0, -0.13, 0) },
            { g: S(0.055, 10, 8), c: skin, m: at(0, -0.27, 0) },
          ]),
        ),
      );
      hip.add(a);
      return a;
    });
    this.sail = mesh(
      new THREE.SphereGeometry(0.62, 20, 8, 0, Math.PI * 2, 0, 0.95),
      surface({ color: 0xf0d9a2, side: THREE.DoubleSide, uneven: 0.25, scale: 0.09, rim: 0.3 }),
    );
    this.sail.position.set(0, 0.62, 0);
    hip.add(this.sail);
    this.phase = 0;
    this.lean = spring(120, 15);
    this.bank = spring(90, 13);
    this.squash = spring(260, 17);
    this.nod = spring(110, 12);
    this.open = 0;
    this.air = 0;
    this.py = 0;
    ctx.scene.add(root);
    this.n = new THREE.Vector3();
  },
  update(ctx, dt) {
    const h = ctx.hero,
      f = clamp(h.speed / 6.6),
      gl = h.mode === 'glide',
      air = h.mode !== 'ground';
    if (h.warped) {
      this.py = h.yaw;
      this.lean.v = this.bank.v = this.squash.v = 0;
    }
    let w = h.yaw - this.py;
    w = Math.atan2(Math.sin(w), Math.cos(w));
    this.py = h.yaw;
    const turn = dt ? w / dt : 0;
    this.air = damp(this.air, air ? 1 : 0, 14, dt);
    this.open = damp(this.open, gl ? 1 : 0, 12, dt);
    const old = this.phase;
    this.phase += dt * h.speed * 1.75;
    if (!air && f > 0.1 && Math.floor(old / Math.PI) !== Math.floor(this.phase / Math.PI)) ctx.bus.emit('step', { k: f }); // stride grows out of the distance covered: feet do not slide
    if (h.impact > 2) this.squash.v -= Math.min(h.impact, 12) * 0.32;
    const sq = clamp(this.squash.to(h.jumped ? 0.12 : 0, dt), -0.28, 0.2),
      s = Math.sin(this.phase),
      g = 1 - this.air;
    this.root.position.copy(h.pos);
    this.root.rotation.y = h.yaw;
    this.root.scale.set(1.35 * (1 - sq * 0.5), 1.35 * (1 + sq), 1.35 * (1 - sq * 0.5));
    const breathe = Math.sin(ctx.time * 2.1) * 0.008 * (1 - f);
    this.hip.position.y = 0.36 + breathe + Math.abs(Math.cos(this.phase)) * 0.05 * f * g;
    this.hip.rotation.x = -this.lean.to(f * 0.2 * g + this.open * 0.35, dt);
    this.hip.rotation.z = this.bank.to(clamp(turn * h.speed * 0.012, -0.4, 0.4), dt);
    this.hip.rotation.y = s * 0.12 * f * g;
    this.head.rotation.x = -this.hip.rotation.x * 0.6 + this.nod.to(clamp(h.vel.y * -0.02, -0.25, 0.25) * this.air, dt);
    this.head.rotation.y = Math.sin(ctx.time * 0.5) * 0.25 * (1 - f) - this.hip.rotation.y;
    this.legs.forEach((l, i) => {
      const a = this.phase + i * Math.PI,
        c = Math.sin(a);
      l.rotation.x = lerp(c * 0.95 * f, 0.35 + i * 0.35 + Math.sin(ctx.time * 3 + i) * 0.1, this.air);
      l.position.y = 0.3 + Math.max(0, Math.cos(a)) * 0.1 * f * g;
    });
    this.arms.forEach((a, i) => {
      const sd = i ? 1 : -1;
      a.rotation.x = lerp(-Math.sin(this.phase + i * Math.PI) * 0.8 * f, 0.4, this.air * (1 - this.open));
      a.rotation.z = sd * lerp(0.22 + this.air * 0.7, 2.75, this.open);
    });
    const o = this.open;
    this.sail.visible = o > 0.02;
    this.sail.scale.set(o, o * 0.8 + 0.001, o);
  },
};
