// How the robot moves. move() is plain sums, so the bots in Node run exactly the code the player feels. No jump: the one button belongs to the lamps.
import { damp, dampAngle } from '../core/rng.js';
import { keepIn } from './plan.js';
export const M = { run: 5.6, acc: 10, turn: 11, charging: 0.12 };
export const start = h => {
  h.pos.x = 1.2;
  h.pos.y = 0;
  h.pos.z = 2.6;
  h.vel.x = h.vel.y = h.vel.z = 0;
  Object.assign(h, { yaw: 0, speed: 0, grounded: true, mode: 'ground', impact: 0, warped: true });
};
// i: { x, z: wished direction in the world, length 0..1; busy: plugged in or stunned; face: point to look at }
export function move(h, i, dt) {
  const k = Math.hypot(i.x, i.z),
    top = M.run * k * (i.busy ? M.charging : 1);
  h.vel.x = damp(h.vel.x, (i.x / (k || 1)) * top, M.acc, dt);
  h.vel.z = damp(h.vel.z, (i.z / (k || 1)) * top, M.acc, dt);
  if (i.face) h.yaw = dampAngle(h.yaw, Math.atan2(-(i.face.x - h.pos.x), -(i.face.z - h.pos.z)), 7, dt);
  else if (k > 0.05) h.yaw = dampAngle(h.yaw, Math.atan2(-i.x, -i.z), M.turn, dt);
  const x = h.pos.x,
    z = h.pos.z;
  h.pos.x += h.vel.x * dt;
  h.pos.z += h.vel.z * dt;
  keepIn(h.pos);
  if (dt) {
    h.vel.x = (h.pos.x - x) / dt;
    h.vel.z = (h.pos.z - z) / dt;
  }
  h.speed = Math.hypot(h.vel.x, h.vel.z);
}
export default {
  name: 'controller',
  say: '正在检查关节',
  init(ctx) {
    start(ctx.hero);
  },
  update(ctx, dt) {
    const { input: n, cam, hero: h } = ctx,
      R = ctx.play?.round,
      s = Math.sin(cam.yaw),
      c = Math.cos(cam.yaw),
      m = ctx.phase === 'play' ? n.move : { x: 0, y: 0 };
    move(
      h,
      {
        x: m.x * c - m.y * s,
        z: -m.x * s - m.y * c,
        busy: !!R?.cur || R?.stun > 0,
        face: R?.cur ?? (ctx.phase === 'title' || (ctx.phase === 'over' && !R.win) ? ctx.camera.position : null),
      },
      dt,
    );
  },
  late(ctx) {
    ctx.hero.warped = false;
  },
};
