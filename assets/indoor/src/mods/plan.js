// The floor plan: one truth for walls, hero, camera, lamps, rules and bots. Plain sums, no three.js.
export const HUB = 10.6,
  HALF = 2.7,
  U0 = 9,
  U1 = 28,
  ROOM = 33,
  RR = 7.6,
  WINGS = [0, 1, 2].map(i => {
    const a = (i * Math.PI * 2) / 3;
    return { a, s: Math.sin(a), c: Math.cos(a) };
  });
export const loc = (i, u, w) => {
  const { s, c } = WINGS[i];
  return { x: s * u + c * w, z: -c * u + s * w };
}; // u metres out along wing i, w to its right
export const uw = (i, x, z) => {
  const { s, c } = WINGS[i];
  return { u: x * s - z * c, w: x * c + z * s };
};
export function sdf(x, z) {
  let d = Math.hypot(x, z) - HUB;
  for (let i = 0; i < 3; i++) {
    const { u, w } = uw(i, x, z);
    d = Math.min(d, Math.max(Math.abs(w) - HALF, u - U1, U0 - u), Math.hypot(u - ROOM, w) - RR);
  }
  return d;
} // negative = inside
export const roof = (x, z) => {
  const r = Math.hypot(x, z);
  if (r < HUB) return 5 + 5.6 * Math.sqrt(Math.max(0, 1 - (r / HUB) ** 2));
  for (let i = 0; i < 3; i++) {
    const q = uw(i, x, z);
    if (Math.hypot(q.u - ROOM, q.w) < RR) return 4.7;
  }
  return 4;
};
export const zone = p => {
  for (let i = 0; i < 3; i++) if (uw(i, p.x, p.z).u > HUB - 0.9 && Math.abs(uw(i, p.x, p.z).w) < 8) return i;
  return -1;
};
export const way = (p, l) => {
  const a = zone(p),
    b = zone(l);
  if (a === b) return l;
  if (a >= 0) return loc(a, 8.6, 0);
  return uw(b, p.x, p.z).u > 7.6 && Math.abs(uw(b, p.x, p.z).w) < 1.6 ? l : loc(b, 8.6, 0);
}; // where to steer first
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const path = (p, l) => {
  const a = zone(p),
    b = zone(l);
  if (a === b) return D(p, l);
  let d = 0,
    q = p;
  if (a >= 0) {
    const m = loc(a, 8.6, 0);
    d += D(q, m);
    q = m;
  }
  if (b >= 0) {
    const m = loc(b, 8.6, 0);
    d += D(q, m);
    q = m;
  }
  return d + D(q, l);
};
export const LAMPS = [];
for (let i = 0; i < 3; i++) {
  const a = (i * Math.PI * 2) / 3 + Math.PI / 3;
  LAMPS.push({ x: Math.sin(a) * 6.6, z: -Math.cos(a) * 6.6, y: 2.75, kind: 'post' });
}
for (let i = 0; i < 3; i++) {
  [12.2, 16.4, 20.6, 24.8].forEach((u, k) => LAMPS.push({ ...loc(i, u, k % 2 ? 1.1 : -1.1), y: 2.55, kind: 'bell', wing: i }));
  [
    [-2.2, 3.7],
    [3.9, 0],
    [-2.2, -3.7],
  ].forEach(([du, w]) => LAMPS.push({ ...loc(i, ROOM + du, w), y: 2.15, kind: 'floor', wing: i, room: 1 }));
}
export const CORE = { x: 0, z: 0, y: 6.4, kind: 'core', core: true };
export const solids = LAMPS.filter(l => l.kind !== 'bell').map(l => ({ x: l.x, z: l.z, r: 0.22, top: 1 })); // furniture adds itself here; must be complete before anybody moves
const add = (i, u, w, r, top = 1) => solids.push({ ...loc(i, u, w), r, top });
add(0, ROOM, 0, 1.5, 1.2);
add(0, ROOM - 1, 6.2, 1.1);
add(0, ROOM - 1, -6.2, 1.1);
add(0, ROOM + 5.4, 3.2, 1.1);
add(0, ROOM + 5.4, -3.2, 1.1);
add(1, ROOM, 0, 1.0, 0.8);
add(1, ROOM + 5.6, 2.9, 1.2, 2);
add(1, ROOM + 5.6, -2.9, 1.2, 2);
add(1, ROOM - 0.6, 5.9, 1.3);
add(1, ROOM - 0.6, -5.9, 1.3);
add(2, ROOM, 0, 1.35, 2);
add(2, ROOM + 1.2, 6, 1.1);
add(2, ROOM + 1.2, -6, 1.1);
for (let i = 0; i < 3; i++) {
  const a = (i * Math.PI * 2) / 3 + Math.PI / 3;
  for (const s of [-0.36, 0.36]) solids.push({ x: Math.sin(a + s) * 8.7, z: -Math.cos(a + s) * 8.7, r: 0.85, top: 0.8 });
}
export function keepIn(p, r = 0.42) {
  for (const t of solids) {
    const dx = p.x - t.x,
      dz = p.z - t.z,
      d = Math.hypot(dx, dz),
      R = t.r + r * 0.7;
    if (d < R && d > 1e-4) {
      p.x = t.x + (dx / d) * R;
      p.z = t.z + (dz / d) * R;
    }
  }
  for (let k = 0; k < 3; k++) {
    const d = sdf(p.x, p.z) + r;
    if (d <= 0) break;
    const e = 0.02,
      gx = sdf(p.x + e, p.z) - sdf(p.x - e, p.z),
      gz = sdf(p.x, p.z + e) - sdf(p.x, p.z - e),
      g = Math.hypot(gx, gz) || 1;
    p.x -= (gx / g) * d;
    p.z -= (gz / g) * d;
  }
}
