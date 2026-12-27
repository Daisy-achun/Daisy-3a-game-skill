// How the hero moves. move() is plain sums, so the bots in Node run exactly the code the player feels.
import { clamp, damp, dampAngle } from '../core/rng.js';
import { height, SIZE, WATER } from './world.js';
import { trees } from './flora.js';
export const M = { run: 6.6, acc: 11, air: 3.2, turn: 11, jump: 6.4, gravity: 17, fall: 24, coyote: 0.1, buffer: 0.13, glideFall: 1.7, glide: 8.4 };
export const start = h => {
  h.pos.x = h.pos.z = 0;
  h.pos.y = height(0, 0);
  h.vel.x = h.vel.y = h.vel.z = 0;
  Object.assign(h, { yaw: 0, speed: 0, grounded: true, mode: 'ground', since: 0, want: 9, impact: 0, warped: true });
};
// i: { x, z: wished direction in the world, length 0..1; hit: jump pressed this frame; held: jump is down }
export function move(h, i, dt) {
  const k = Math.hypot(i.x, i.z),
    glide = !h.grounded && i.held && h.vel.y < 0.5 && h.since > 0.22,
    top = (glide ? M.glide : M.run) * k,
    a = h.grounded ? M.acc : M.air;
  h.vel.x = damp(h.vel.x, (i.x / (k || 1)) * top, a, dt);
  h.vel.z = damp(h.vel.z, (i.z / (k || 1)) * top, a, dt);
  if (k > 0.05) h.yaw = dampAngle(h.yaw, Math.atan2(-i.x, -i.z), M.turn * (h.grounded ? 1 : 0.5), dt);
  h.want = i.hit ? 0 : h.want + dt;
  h.since = h.grounded ? 0 : h.since + dt;
  h.impact = 0;
  if (h.want < M.buffer && h.since < M.coyote) {
    h.vel.y = M.jump;
    h.grounded = false;
    h.want = 9;
    h.since = M.coyote;
    h.jumped = true;
  } // a jump asked for a moment too early or too late still counts
  if (!h.grounded) h.vel.y -= (h.vel.y < 0 || !i.held ? M.fall : M.gravity) * dt;
  if (glide) h.vel.y = Math.max(h.vel.y, -M.glideFall);
  h.pos.x += h.vel.x * dt;
  h.pos.z += h.vel.z * dt;
  h.pos.y += h.vel.y * dt;
  for (const t of trees) {
    const dx = h.pos.x - t.x,
      dz = h.pos.z - t.z,
      d = Math.hypot(dx, dz),
      r = t.r + 0.3;
    if (d < r && d > 1e-4) {
      h.pos.x = t.x + (dx / d) * r;
      h.pos.z = t.z + (dz / d) * r;
    }
  }
  const R = SIZE * 0.44;
  h.pos.x = clamp(h.pos.x, -R, R);
  h.pos.z = clamp(h.pos.z, -R, R);
  const g = Math.max(height(h.pos.x, h.pos.z), WATER - 0.35);
  if (h.grounded) {
    if (h.pos.y - g > 0.45) h.grounded = false;
    else {
      h.pos.y = g;
      h.vel.y = 0;
    }
  } else if (h.pos.y <= g && h.vel.y <= 0.01) {
    h.impact = -h.vel.y;
    h.pos.y = g;
    h.vel.y = 0;
    h.grounded = true;
  } else if (h.pos.y < g) h.pos.y = g;
  h.speed = Math.hypot(h.vel.x, h.vel.z);
  h.mode = h.grounded ? 'ground' : glide ? 'glide' : 'air';
}
export default {
  name: 'controller',
  say: '正在学走路',
  init(ctx) {
    start(ctx.hero);
  },
  update(ctx, dt) {
    const { input: n, cam, hero: h } = ctx;
    h.jumped = false;
    const s = Math.sin(cam.yaw),
      c = Math.cos(cam.yaw),
      m = n.move;
    move(h, { x: m.x * c - m.y * s, z: -m.x * s - m.y * c, hit: n.jump.hit, held: n.jump.down }, dt);
    if (h.jumped) ctx.bus.emit('jump');
    if (h.impact > 2) ctx.bus.emit('land', { k: h.impact });
  },
  late(ctx) {
    ctx.hero.warped = false;
  },
};
