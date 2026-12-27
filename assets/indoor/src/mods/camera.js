// Behind the robot, never through a wall or a roof. While a lamp is being charged it leans back so that robot and lamp share the picture. The end of a full round has its own shot.
import * as THREE from 'three';
import { damp, dampAngle, clamp, sstep } from '../core/rng.js';
import { sdf, roof, solids } from './plan.js';
export default {
  name: 'camera',
  init() {
    this.d = 5;
    this.hand = 9;
    this.at = new THREE.Vector3(0, 1, 0);
    this.fov = 50;
    this.f = 0;
    this.lift = 0;
    this.p = new THREE.Vector3();
  },
  update(ctx, dt) {
    const { cam, hero: h, camera: c, input: n } = ctx;
    if (cam.free) return;
    const tall = c.aspect < 1,
      R = ctx.play?.round,
      cur = R?.cur,
      title = ctx.phase === 'title';
    this.hand = n.look.dx || n.look.dy ? 0 : this.hand + dt;
    cam.yaw += n.look.dx;
    cam.pitch = clamp(cam.pitch + n.look.dy, -1.1, 0.5);
    if (title) {
      cam.yaw = 0.5 + Math.sin(ctx.time * 0.12) * 0.12;
      cam.pitch = 0.02;
    } else if (R?.win) return this.finale(ctx, dt, tall);
    else if (ctx.phase === 'over') {
      cam.yaw += dt * 0.09;
      cam.pitch = damp(cam.pitch, -0.2, 0.8, dt);
      this.away(ctx, dt, tall, 2.4);
    } else if (this.hand > 1.2) {
      this.away(ctx, dt, tall, 3.2);
      if (cur) {
        const a = Math.atan2(-(cur.x - h.pos.x), -(cur.z - h.pos.z)),
          e = Math.atan2(Math.sin(cam.yaw - a), Math.cos(cam.yaw - a));
        if (Math.abs(e) > 0.55) cam.yaw = dampAngle(cam.yaw, a + Math.sign(e) * 0.55, 1.6, dt);
        cam.pitch = damp(cam.pitch, cur.kind === 'floor' ? -0.05 : 0.04, 1.6, dt);
      } else if (h.speed > 1.5) {
        cam.yaw = dampAngle(cam.yaw, h.yaw, 1.5, dt);
        cam.pitch = damp(cam.pitch, -0.12, 1.2, dt);
      }
    }
    this.f = damp(this.f, cur ? 1 : 0, 3, dt);
    const want = (tall ? 6.2 : 4.7) + h.speed * 0.1 - this.f * 0.3,
      cp = Math.cos(cam.pitch),
      dx = Math.sin(cam.yaw) * cp,
      dy = -Math.sin(cam.pitch),
      dz = Math.cos(cam.yaw) * cp,
      side = tall ? 0 : 0.55,
      X = h.pos.x + Math.cos(cam.yaw) * side,
      Y = 1.15,
      Z = h.pos.z - Math.sin(cam.yaw) * side;
    let d = want;
    for (let s = 0.5; s <= want; s += 0.25) {
      const x = X + dx * s,
        y = Y + dy * s,
        z = Z + dz * s;
      if (sdf(x, z) > -0.5 || y > roof(x, z) - 0.35 || solids.some(t => t.r > 0.5 && y < t.top + 0.25 && Math.hypot(x - t.x, z - t.z) < t.r)) {
        d = Math.max(1.3, s - 0.25);
        break;
      }
    }
    this.d = h.warped ? d : d < this.d ? damp(this.d, d, 18, dt) : damp(this.d, d, 2.5, dt); // in fast, out slowly
    c.position.set(X + dx * this.d, Math.max(0.4, Y + dy * this.d + (want - this.d) * 0.1), Z + dz * this.d);
    const near = clamp((3.4 - this.d) / 2, 0, 1),
      up = ((tall ? 0.55 : 0.3) + this.f * (tall ? 0.7 : 0.55)) * (1 - near) - near * 0.5; // too close to show everything: look at him, not over him
    this.at.set(X, Y + up, Z);
    if (cur && !cur.core) {
      this.at.x += (cur.x - h.pos.x) * 0.3 * this.f;
      this.at.z += (cur.z - h.pos.z) * 0.3 * this.f;
    }
    c.lookAt(this.at);
    this.zoom(c, (tall ? 64 : 50) + clamp(h.speed - 4, 0, 2) * 2 + this.f * 3 + clamp(want - this.d - 0.6, 0, 3) * 9, dt);
    this.p.copy(c.position);
  },
  // how far one can stand back in this direction; when that is too little, turn towards the side with more room (a corridor is seen along, not across)
  room(h, yaw, want) {
    let s = 0.5;
    for (; s < want; s += 0.4) if (sdf(h.pos.x + Math.sin(yaw) * s, h.pos.z + Math.cos(yaw) * s) > -0.5) break;
    return s;
  },
  away(ctx, dt, tall, k) {
    const { cam, hero: h } = ctx,
      want = tall ? 6 : 4.6,
      now = this.room(h, cam.yaw, want);
    if (now > want - 0.9) return;
    let best = now,
      turn = 0;
    for (const e of [-0.3, 0.3, -0.7, 0.7, -1.1, 1.1, -1.6, 1.6]) {
      const r = this.room(h, cam.yaw + e, want);
      if (r > best + 0.35 && (!turn || r > best + 0.9)) {
        best = r;
        turn = e;
      }
    }
    cam.yaw += clamp(turn * 3, -1, 1) * k * dt * (1 - now / want + 0.25);
  },
  finale(ctx, dt, tall) {
    const c = ctx.camera,
      t = (ctx.cam.end = (ctx.cam.end ?? 0) + dt),
      k = sstep(0, 3.2, t),
      h = ctx.hero.pos,
      a = 0.5 + Math.min(t, 9) * 0.03;
    const P = new THREE.Vector3(Math.sin(a) * 7.4, 0.9, Math.cos(a) * 7.4);
    /* fixed to the hall, clear of lamp post and benches */ c.position.lerpVectors(this.p, P, k);
    this.at.lerp(new THREE.Vector3(h.x * 0.6, 1.3 + sstep(0.8, 3.6, t) * (tall ? 0.3 : 1.7), h.z * 0.6), 1 - Math.exp(-4 * dt));
    c.lookAt(this.at);
    this.zoom(c, tall ? 84 : 72, dt);
  },
  zoom(c, f, dt) {
    this.fov = damp(this.fov, f, 2.5, dt);
    if (Math.abs(this.fov - c.fov) > 0.01) {
      c.fov = this.fov;
      c.updateProjectionMatrix();
    }
  },
};
