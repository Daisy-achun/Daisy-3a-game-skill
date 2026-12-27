// Behind the hero, a little to the side, never in the ground or a tree. Portrait screens stand further back and look higher.
import * as THREE from 'three';
import { damp, dampAngle, clamp, lerp } from '../core/rng.js';
import { trees } from './flora.js';
import { height } from './world.js';
export default {
  name: 'camera',
  init(ctx) {
    this.d = 5;
    this.y = 0;
    this.hand = 9;
    this.at = new THREE.Vector3();
    this.fov = 50;
  },
  update(ctx, dt) {
    const { cam, hero: h, camera: c, input: n } = ctx;
    if (cam.free) return;
    const tall = c.aspect < 1;
    this.hand = n.look.dx || n.look.dy ? 0 : this.hand + dt;
    cam.yaw += n.look.dx;
    cam.pitch = clamp(cam.pitch + n.look.dy, -1.1, 0.35);
    if (ctx.phase === 'title') {
      cam.yaw += dt * 0.04;
      cam.pitch = damp(cam.pitch, -0.06, 1, dt);
    } else if (this.hand > 1.4 && h.speed > 2) {
      cam.yaw = dampAngle(cam.yaw, h.yaw, 1.1, dt);
      cam.pitch = damp(cam.pitch, h.mode === 'glide' ? -0.3 : -0.17, 1.2, dt);
    } // gives the view back only when the hand has left it for a while
    this.y = h.warped ? h.pos.y : damp(this.y, h.pos.y, h.grounded ? 10 : 6, dt);
    const want = (tall ? 7 : 5) + h.speed * 0.12,
      cp = Math.cos(cam.pitch),
      dx = Math.sin(cam.yaw) * cp,
      dy = -Math.sin(cam.pitch),
      dz = Math.cos(cam.yaw) * cp,
      side = tall ? 0 : 0.35,
      X = h.pos.x + Math.cos(cam.yaw) * side,
      Y = this.y + 1.05,
      Z = h.pos.z - Math.sin(cam.yaw) * side;
    let d = want;
    for (let s = 0.6; s <= want; s += 0.35) {
      const x = X + dx * s,
        y = Y + dy * s,
        z = Z + dz * s;
      if (height(x, z) + 0.3 > y || trees.some(t => y < t.top && Math.hypot(x - t.x, z - t.z) < (y > t.top - 4 ? t.crown * 0.9 : t.r + 0.2))) {
        d = Math.max(1.4, s - 0.35);
        break;
      }
    }
    this.d = d < this.d ? damp(this.d, d, 18, dt) : damp(this.d, d, 2.5, dt); // in fast, out slowly
    c.position.set(X + dx * this.d, Y + dy * this.d, Z + dz * this.d);
    c.position.y = Math.max(c.position.y, height(c.position.x, c.position.z) + 0.35);
    this.at.set(X, Y + (tall ? 0.5 : 0.25), Z);
    c.lookAt(this.at);
    const fov = (tall ? 62 : 50) + clamp(h.speed - 5, 0, 4) * 1.6;
    this.fov = damp(this.fov, fov, 3, dt);
    if (Math.abs(this.fov - c.fov) > 0.01) {
      c.fov = this.fov;
      c.updateProjectionMatrix();
    }
  },
};
