// The round-robot: an enamel lantern on two boots, one round lens, a carrying handle, and a copper cable for a tail. The five cells on the back are the clock.
import * as THREE from 'three';
import { surface, merge, at, HEAD, HDIR } from '../core/look.js';
import { damp, clamp, lerp } from '../core/rng.js';
import { T } from './play/rules.js';
const PI = Math.PI,
  spring = (k, d) => ({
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
  }),
  lathe = (p, n = 36) =>
    new THREE.LatheGeometry(
      p.map(q => new THREE.Vector2(...q)),
      n,
    ),
  cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n),
  tor = (r, t, n = 32) => new THREE.TorusGeometry(r, t, 8, n),
  sph = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
export default {
  name: 'hero',
  say: '正在叫醒巡检机',
  init(ctx) {
    ctx.hero.h = 1.25;
    /* metres, for tools/subject.js */ const G = () => new THREE.Group(),
      enamel = surface({ vertexColors: true, uneven: 0.2, scale: 0.16, rim: 3.2, rough: 0.42, self: 1, gloss: 0.25 }),
      mesh = (p, m = enamel) => {
        const o = new THREE.Mesh(merge(p), m);
        o.castShadow = o.receiveShadow = true;
        return o;
      },
      CR = 0xe9dfc8,
      OR = 0xc8642e,
      BR = 0xa87c3a,
      DK = 0x23292c;
    const root = (this.root = G()),
      hip = (this.hip = G());
    root.add(hip);
    hip.add(
      mesh([
        {
          g: lathe([
            [0.02, -0.02],
            [0.2, 0],
            [0.27, 0.05],
            [0.31, 0.16],
            [0.315, 0.3],
            [0.29, 0.42],
            [0.25, 0.47],
          ]),
          c: CR,
        },
        {
          g: lathe([
            [0.312, 0.1],
            [0.325, 0.12],
            [0.33, 0.19],
            [0.318, 0.21],
          ]),
          c: OR,
        },
        { g: tor(0.255, 0.028), c: BR, m: at(0, 0.475, 0, PI / 2) },
        { g: tor(0.25, 0.03), c: BR, m: at(0, 0.02, 0, PI / 2) },
        { g: new THREE.CapsuleGeometry(0.07, 0.24, 4, 12), c: DK, m: at(0, 0.32, 0.275, 0.12, 0, 0, 1, 1, 0.45) },
        { g: cyl(0.05, 0.06, 0.08), c: BR, m: at(0, 0.09, 0.32, PI / 2) },
      ]),
    );
    const lid = (this.lid = G());
    lid.position.y = 0.48;
    hip.add(lid);
    lid.add(
      mesh([
        {
          g: lathe([
            [0.26, 0],
            [0.33, 0.015],
            [0.335, 0.045],
            [0.27, 0.1],
            [0.17, 0.17],
            [0.1, 0.2],
            [0.09, 0.24],
            [0.02, 0.255],
          ]),
          c: OR,
        },
        { g: cyl(0.03, 0.03, 0.06), c: BR, m: at(-0.24, 0.1, 0, 0, 0, PI / 2) },
        { g: cyl(0.03, 0.03, 0.06), c: BR, m: at(0.24, 0.1, 0, 0, 0, PI / 2) },
      ]),
    );
    this.handle = G();
    this.handle.position.y = 0.1;
    lid.add(this.handle);
    this.handle.add(
      mesh([
        { g: new THREE.TorusGeometry(0.265, 0.02, 8, 28, PI), c: BR },
        { g: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), c: 0x6f4c33, m: at(0, 0.262, 0, 0, 0, PI / 2) },
      ]),
    );
    const eye = (this.eye = G());
    eye.position.set(-0.03, 0.3, -0.27);
    hip.add(eye);
    eye.add(
      mesh([
        { g: cyl(0.165, 0.175, 0.1, 32), c: BR, m: at(0, 0, 0, PI / 2) },
        { g: cyl(0.14, 0.14, 0.03, 32), c: 0x0c1113, m: at(0, 0, -0.045, PI / 2) },
        { g: cyl(0.028, 0.03, 0.05), c: BR, m: at(0.225, 0.09, 0.05, PI / 2) },
        { g: sph(0.02), c: 0x7fd0c8, m: at(0.225, 0.09, 0.02) },
      ]),
    );
    this.iris = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.1, 32).rotateY(PI), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.iris.position.z = -0.064;
    this.pupil = new THREE.Mesh(
      new THREE.CircleGeometry(0.022, 16).rotateY(PI),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.9) }),
    );
    this.pupil.position.set(0.035, 0.035, -0.067);
    eye.add(this.iris, this.pupil);
    this.shut = mesh([{ g: new THREE.SphereGeometry(0.143, 24, 8, 0, PI * 2, 0, PI / 2), c: OR }]);
    this.shut.position.z = -0.02;
    eye.add(this.shut);
    this.cells = Array.from({ length: 5 }, (_, i) => {
      const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.05, 3, 8).rotateZ(PI / 2), new THREE.MeshBasicMaterial());
      o.position.set(0, 0.2 + i * 0.055, 0.312 - i * 0.006);
      hip.add(o);
      return o;
    });
    this.legs = [-1, 1].map(s => {
      const l = G();
      l.position.set(s * 0.13, 0.24, 0);
      l.add(
        mesh([
          { g: cyl(0.045, 0.045, 0.14, 10), c: DK, m: at(0, -0.05, 0) },
          { g: tor(0.05, 0.014, 14), c: BR, m: at(0, -0.07, 0, PI / 2) },
          { g: sph(0.105, 16, 10), c: 0x37474d, m: at(0, -0.17, -0.03, 0, 0, 0, 0.9, 0.65, 1.3) },
          { g: cyl(0.1, 0.105, 0.03, 16), c: DK, m: at(0, -0.222, -0.03, 0, 0, 0, 0.9, 1, 1.3) },
        ]),
      );
      root.add(l);
      return l;
    });
    this.N = 22;
    this.S = 7;
    const n = (this.N + 1) * this.S,
      idx = [];
    for (let i = 0; i < this.N; i++)
      for (let j = 0; j < this.S; j++) {
        const a = i * this.S + j,
          b = i * this.S + ((j + 1) % this.S),
          c = a + this.S,
          d = b + this.S;
        idx.push(a, b, c, b, d, c);
      }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    tg.setIndex(idx);
    this.tail = new THREE.Mesh(tg, surface({ color: 0xb06a38, side: THREE.DoubleSide, rough: 0.4, self: 1, gloss: 0.3, rim: 0.8 }));
    this.tail.castShadow = true;
    this.tail.frustumCulled = false;
    ctx.scene.add(this.tail);
    this.plug = mesh([
      { g: cyl(0.05, 0.035, 0.11, 14), c: CR },
      { g: cyl(0.056, 0.056, 0.025, 14), c: OR, m: at(0, 0.05, 0) },
      { g: cyl(0.01, 0.01, 0.07, 6), c: BR, m: at(-0.022, 0.09, 0) },
      { g: cyl(0.01, 0.01, 0.07, 6), c: BR, m: at(0.022, 0.09, 0) },
    ]);
    ctx.scene.add(this.plug);
    this.tip = new THREE.Vector3();
    this.tv = new THREE.Vector3();
    this.phase = 0;
    this.py = 0;
    this.lean = spring(120, 15);
    this.bank = spring(90, 13);
    this.sq = spring(240, 13);
    this.nod = spring(100, 11);
    this.sw = spring(60, 4);
    this.blink = 2;
    this.bl = 0;
    ctx.scene.add(root);
    ctx.bus.on('take', () => {
      this.sq.v += 3.4;
      this.sw.v += 5;
    });
    ctx.bus.on('trip', () => {
      this.sq.v -= 4;
      this.nod.v -= 6;
    });
    ctx.bus.on('early', () => {
      this.nod.v -= 3;
    });
  },
  update(ctx, dt) {
    const h = ctx.hero,
      R = ctx.play?.round,
      f = clamp(h.speed / 5.6),
      cur = R?.cur,
      life = R ? R.life / T.life : 1,
      t = ctx.time;
    if (h.warped) {
      this.py = h.yaw;
      for (const s of [this.lean, this.bank, this.sq, this.nod]) s.x = s.v = 0;
    }
    let w = Math.atan2(Math.sin(h.yaw - this.py), Math.cos(h.yaw - this.py));
    this.py = h.yaw;
    const turn = dt ? w / dt : 0,
      old = this.phase;
    this.phase += dt * h.speed * 2.3;
    if (f > 0.1 && Math.floor(old / PI) !== Math.floor(this.phase / PI)) ctx.bus.emit('step', { k: f });
    const K = 1.3,
      sq = clamp(this.sq.to(0, dt), -0.25, 0.22),
      s = Math.sin(this.phase),
      shake = cur ? R.c ** 3 * 0.022 : R?.stun ? 0.02 : 0;
    this.root.position.copy(h.pos);
    this.root.position.x += Math.sin(t * 71) * shake;
    this.root.rotation.y = h.yaw;
    this.root.scale.set(K * (1 - sq * 0.5), K * (1 + sq), K * (1 - sq * 0.5));
    const slump = R?.over && !R.win ? 1 : 0;
    this.hip.position.y = 0.24 + Math.sin(t * 2.2) * 0.006 + Math.abs(Math.cos(this.phase)) * 0.045 * f - slump * 0.06;
    this.hip.rotation.x = -this.lean.to(f * 0.2 - (cur ? 0.2 : 0) + slump * 0.22 - (R?.win ? 0.28 : 0), dt);
    this.hip.rotation.z = this.bank.to(clamp(turn * h.speed * 0.012, -0.3, 0.3), dt) + s * 0.07 * f;
    this.hip.rotation.y = s * 0.1 * f + Math.sin(t * 0.6) * 0.16 * (1 - f) * (cur ? 0 : 1);
    this.lid.rotation.x = this.nod.to(0, dt) * 0.5;
    this.lid.position.y = 0.48 + Math.max(0, sq) * 0.25 + (cur ? R.c * 0.03 : 0);
    this.handle.rotation.x = this.sw.to(-f * 0.5, dt) + 0.25;
    this.legs.forEach((l, i) => {
      const a = this.phase + i * PI;
      l.rotation.x = Math.sin(a) * 0.85 * f;
      l.position.y = 0.24 + Math.max(0, Math.cos(a)) * 0.09 * f;
    });
    this.blink -= dt;
    if (this.blink < 0) {
      this.bl = 1;
      this.blink = 2.2 + (Math.sin(t * 91.7) + 1) * 1.6;
    }
    this.bl = Math.max(0, this.bl - dt * 6);
    const lid = Math.max(Math.sin(this.bl * PI), slump * 0.5, cur && R.c > T.ok ? 0.35 : 0, R?.stun ? 0.7 : 0, 0);
    this.shut.rotation.x = 0.75 - lid * 2.2;
    const e = slump ? 0.3 : 0.45 + 0.55 * life;
    this.iris.material.color.setRGB(3.4 * e, 1.75 * e, 0.6 * e);
    this.pupil.visible = !slump;
    this.cells.forEach((o, i) => {
      const q = clamp(life * 5 - i),
        low = life < 0.25 ? 0.55 + 0.45 * Math.sin(t * 11) : 1;
      life < 0.25
        ? o.material.color.setRGB(0.05 + 3.6 * q * low, 0.03 + 0.5 * q * low, 0.03 + 0.2 * q)
        : o.material.color.setRGB(0.05 + 1.0 * q, 0.06 + 2.5 * q, 0.06 + 1.9 * q);
    });
    const F = new THREE.Vector3(-Math.sin(h.yaw), 0, -Math.cos(h.yaw));
    HDIR.value.set(F.x, cur ? 0.25 : -0.3, F.z).normalize();
    HEAD.value.set(h.pos.x + F.x * 0.42, 0.72, h.pos.z + F.z * 0.42, (0.7 + life) * 2.3 * (slump ? 0.35 : 1));
    this.cable(ctx, dt, F, cur);
  },
  cable(ctx, dt, F, cur) {
    const h = ctx.hero,
      A = this.hip.localToWorld(new THREE.Vector3(0, 0.09, 0.36)),
      side = new THREE.Vector3(F.z, 0, -F.x),
      want = cur
        ? new THREE.Vector3(cur.x, cur.core ? 0.12 : cur.kind === 'bell' ? cur.y + 0.35 : 0.55, cur.z)
        : A.clone()
            .addScaledVector(F, -0.75 - h.speed * 0.05)
            .addScaledVector(side, 0.32 + Math.sin(ctx.time * 1.7 + this.phase * 0.5) * 0.14)
            .setY(0.5 + Math.sin(ctx.time * 2.3) * 0.05);
    if (cur && cur.kind !== 'bell' && !cur.core) want.addScaledVector(new THREE.Vector3(h.pos.x - cur.x, 0, h.pos.z - cur.z).normalize(), 0.12);
    if (h.warped) this.tip.copy(want);
    this.tip.lerp(want, 1 - Math.exp(-(cur ? 16 : 9) * dt));
    const T1 = this.tip,
      d = A.distanceTo(T1),
      p1 = A.clone()
        .addScaledVector(F, -0.35 - d * 0.12)
        .setY(cur ? 0.12 : 0.1),
      p2 = T1.clone()
        .setY(cur?.kind === 'bell' ? T1.y + 0.3 : T1.y - (cur ? 0.1 : 0.42))
        .addScaledVector(side, cur ? 0.25 : 0),
      c = new THREE.CubicBezierCurve3(A, p1, p2, T1),
      P = this.tail.geometry.attributes.position,
      N = this.tail.geometry.attributes.normal,
      q = new THREE.Vector3(),
      t = new THREE.Vector3(),
      u = new THREE.Vector3(),
      v = new THREE.Vector3(),
      up = new THREE.Vector3(0.13, 0.98, 0.11);
    for (let i = 0; i <= this.N; i++) {
      const k = i / this.N;
      c.getPoint(k, q);
      c.getTangent(k, t);
      u.crossVectors(t, up).normalize();
      v.crossVectors(u, t);
      const pulse = cur ? Math.max(0, Math.sin(k * 14 - ctx.time * 22)) * 0.012 : 0;
      for (let j = 0; j < this.S; j++) {
        const a = (j / this.S) * PI * 2,
          x = Math.cos(a),
          y = Math.sin(a),
          n = i * this.S + j,
          r = 0.024 + pulse;
        N.setXYZ(n, u.x * x + v.x * y, u.y * x + v.y * y, u.z * x + v.z * y);
        P.setXYZ(n, q.x + N.getX(n) * r, q.y + N.getY(n) * r, q.z + N.getZ(n) * r);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
    this.plug.position.copy(T1);
    c.getTangent(1, t);
    this.plug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t);
  },
};
