// The station: hall with a glass dome, three wings, three round rooms, and what lies outside the windows.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { surface, merge, at, HAZE, NOISE, bind } from '../core/look.js';
import { rng, damp } from '../core/rng.js';
import { WINGS, loc, uw, HUB, ROOM, RR, sdf, roof, way, path } from './plan.js';
export const height = () => 0;
const PI = Math.PI,
  TAU = PI * 2;
const HULL = 0x6b7480,
  HULL2 = 0x4c5865,
  TRIM = 0x2f3d46,
  RUST = 0x94502f,
  CREAM = 0xc9bfa6,
  BRASS = 0x9c7436,
  DARK = 0x1f2a31,
  WOOD = 0x6f4c33;
const rb = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)),
  cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
export default {
  name: 'world',
  say: '正在接入空间站',
  init(ctx) {
    ctx.world = { height, sdf, roof, way, path };
    this.grow = [0, 0, 0];
    this.wake = { value: 0 };
    const hull = [],
      prop = [],
      r = rng('station'),
      put = (list, g, c, m, base) => list.push({ g, c, m: base ? base.clone().multiply(m) : m });
    const W = WINGS.map(w => at(0, 0, 0, 0, -w.a, 0)),
      room = WINGS.map((w, i) => {
        const p = loc(i, ROOM, 0);
        return at(p.x, 0, p.z, 0, -w.a, 0);
      });
    const ring = (base, R, H, gaps, gapHalf, n, win, colour) => {
      for (let s = 0; s < n; s++) {
        const seg = TAU / n,
          a = (s + 0.5) * seg,
          off = g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))),
          door = gaps.some(g => off(g) < gapHalf),
          w = 2 * (R + 0.2) * Math.tan(seg / 2) + 0.03,
          m = (y, z = 0, rx = 0) => at(Math.sin(a) * (R + 0.2 + z), y, -Math.cos(a) * (R + 0.2 + z), rx, -a, 0);
        if (door) {
          put(hull, rb(w, H - 4.05, 0.42, 0.06), colour, m(4.05 + (H - 4.05) / 2), base);
          continue;
        }
        if (win(a)) {
          put(hull, rb(w, 0.8, 0.42, 0.06), colour, m(0.4), base);
          put(hull, rb(w, 0.12, 0.62, 0.05), TRIM, m(0.84, -0.08), base);
          put(hull, rb(w, H - 3.7, 0.42, 0.06), colour, m(3.7 + (H - 3.7) / 2), base);
          put(hull, rb(w, 0.1, 0.55, 0.04), TRIM, m(3.68, -0.05), base);
        } else {
          put(hull, rb(w, H, 0.42, 0.04), colour, m(H / 2), base);
          put(hull, rb(w * 0.74, 1.25, 0.12, 0.05), HULL2, m(1.05, -0.24), base);
          put(hull, rb(w * 0.74, 1.1, 0.12, 0.05), HULL2, m(2.55, -0.24), base);
          put(hull, rb(w * 0.5, 0.07, 0.1, 0.03), RUST, m(1.78, -0.25), base);
        }
        const b = a + seg / 2;
        if (!gaps.some(g => Math.abs(Math.atan2(Math.sin(b - g), Math.cos(b - g))) < gapHalf * 0.8)) {
          put(hull, rb(0.3, H, 0.5, 0.07), TRIM, at(Math.sin(b) * (R + 0.1), H / 2, -Math.cos(b) * (R + 0.1), 0, -b, 0), base);
          put(hull, rb(0.36, 0.42, 0.6, 0.07), HULL2, at(Math.sin(b) * (R + 0.05), 0.2, -Math.cos(b) * (R + 0.05), 0, -b, 0), base);
        }
      }
    };
    // hall: windows all round between the wings; dome of ribs
    ring(
      null,
      HUB,
      5.1,
      WINGS.map(w => w.a),
      0.25,
      24,
      () => true,
      HULL,
    );
    const RD = HUB + 0.25;
    put(hull, new THREE.TorusGeometry(RD, 0.24, 8, 72), HULL2, at(0, 5.15, 0, PI / 2));
    put(hull, new THREE.TorusGeometry(RD - 0.3, 0.06, 6, 72), BRASS, at(0, 4.92, 0, PI / 2));
    const dome = (e, a) => new THREE.Vector3(Math.sin(a) * Math.cos(e) * RD, 5.15 + Math.sin(e) * 5.9, -Math.cos(a) * Math.cos(e) * RD);
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * TAU) / 12,
        c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => dome((k / 8) * 1.36, a)));
      put(hull, new THREE.TubeGeometry(c, 18, i % 3 ? 0.075 : 0.14, 6), TRIM);
    }
    for (const [e, t] of [
      [0.42, 0.06],
      [0.85, 0.06],
      [1.36, 0.16],
    ])
      put(hull, new THREE.TorusGeometry(Math.cos(e) * RD, t, 6, 60), TRIM, at(0, 5.15 + Math.sin(e) * 5.9, 0, PI / 2));
    // wings
    WINGS.forEach((_, i) => {
      const B = W[i],
        L = 16.6,
        u0 = 10.7;
      put(hull, rb(7.2, 0.3, L + 0.6, 0.04), HULL2, at(0, 4.35, -(u0 + L / 2)), B);
      for (let k = 0; k < 4; k++) {
        const u = u0 + 0.35 + (k + 0.5) * 4.05;
        for (const s of [-1, 1]) {
          const glass = (k + (s > 0 ? 1 : 0)) % 2 === 0,
            x = s * 2.92;
          if (glass) {
            put(hull, rb(0.42, 0.85, 4.1, 0.05), HULL, at(x, 0.42, -u), B);
            put(hull, rb(0.62, 0.1, 3.4, 0.04), TRIM, at(x - s * 0.08, 0.88, -u), B);
            put(hull, rb(0.42, 1.2, 4.1, 0.05), HULL, at(x, 3.75, -u), B);
            for (const e of [-1.75, 1.75]) put(hull, rb(0.42, 2.6, 0.62, 0.08), HULL, at(x, 2, -u + e), B);
            put(hull, rb(0.12, 2.4, 0.09, 0.03), TRIM, at(x, 2, -u), B);
          } else {
            put(hull, rb(0.42, 4.2, 4.1, 0.04), HULL, at(x, 2.1, -u), B);
            const kind = Math.floor(r() * 3);
            if (kind === 0)
              for (let j = -1; j <= 1; j++) {
                put(
                  prop,
                  rb(0.34, 2.05, 0.86, 0.05),
                  [0x56646e, HULL2, 0x5d6a72][j + 1],
                  at(x - s * 0.3, 1.08, -u + j * 0.92, 0, j === 1 ? 0.03 : 0, 0),
                  B,
                );
                put(prop, rb(0.05, 0.3, 0.05, 0.02), BRASS, at(x - s * 0.49, 1.15, -u + j * 0.92 + 0.28), B);
                for (let q = 0; q < 3; q++) put(prop, rb(0.03, 0.03, 0.4, 0.01), DARK, at(x - s * 0.47, 1.75 + q * 0.08, -u + j * 0.92), B);
              }
            else if (kind === 1) {
              put(prop, rb(0.2, 1.5, 2.8, 0.06), HULL2, at(x - s * 0.26, 1.7, -u), B);
              for (let q = 0; q < 9; q++)
                put(
                  prop,
                  cyl(0.07, 0.07, 0.06, 10),
                  [BRASS, RUST, CREAM][q % 3],
                  at(x - s * 0.38, 1.35 + Math.floor(q / 3) * 0.32, -u - 0.9 + (q % 3) * 0.34, 0, 0, PI / 2),
                  B,
                );
              put(prop, rb(0.06, 0.8, 1, 0.03), DARK, at(x - s * 0.37, 1.8, -u + 0.75), B);
            } else {
              put(prop, rb(0.62, 0.42, 2.6, 0.08), 0x54402f, at(x - s * 0.42, 0.42, -u), B);
              put(prop, rb(0.14, 0.62, 2.6, 0.06), 0x6e4230, at(x - s * 0.26, 1.05, -u), B);
              for (const e of [-1, 1]) put(prop, rb(0.5, 0.3, 0.12, 0.03), TRIM, at(x - s * 0.42, 0.14, -u + e), B);
            }
          }
        }
      }
      for (let k = 0; k <= 4; k++) {
        const u = u0 + 0.35 + k * 4.05;
        for (const s of [-1, 1]) {
          put(hull, rb(0.42, 4.1, 0.36, 0.08), TRIM, at(s * 2.72, 2.05, -u), B);
          put(hull, rb(1.35, 0.3, 0.36, 0.08), TRIM, at(s * 2.2, 3.7, -u, 0, 0, -s * 0.8), B);
        }
        put(hull, rb(5.2, 0.26, 0.36, 0.08), TRIM, at(0, 4.1, -u), B);
      }
      for (const [x, y, q, c] of [
        [-2.05, 3.98, 0.09, BRASS],
        [-1.8, 4.05, 0.06, RUST],
        [2.1, 3.96, 0.11, HULL2],
        [1.8, 4.06, 0.05, CREAM],
      ])
        put(prop, cyl(q, q, L, 10), c, at(x, y, -(u0 + L / 2), PI / 2), B); // pipes
      ring(room[i], RR, 4.9, [PI], 0.36, 16, a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.4 && Math.floor(a / (TAU / 16)) % 4 !== 2, HULL);
      put(hull, cyl(RR + 1, RR + 1, 0.3, 48), HULL2, at(0, 5, 0), room[i]);
      for (let k = 0; k < 4; k++) put(hull, rb(0.3, 0.3, RR * 2, 0.06), TRIM, at(0, 4.74, 0, 0, (k * PI) / 4, 0), room[i]);
      put(hull, new THREE.TorusGeometry(1.5, 0.14, 8, 32), BRASS, at(0, 4.6, 0, PI / 2), room[i]);
    });
    // hall furniture: curved benches with planters
    for (let i = 0; i < 3; i++)
      for (const s of [-0.36, 0.36]) {
        const a = (i * TAU) / 3 + PI / 3 + s,
          B = at(Math.sin(a) * 8.7, 0, -Math.cos(a) * 8.7, 0, -a, 0);
        put(prop, rb(2.3, 0.14, 0.62, 0.06), WOOD, at(0, 0.48, 0), B);
        put(prop, rb(2.3, 0.5, 0.12, 0.05), WOOD, at(0, 0.82, -0.34, -0.15), B);
        for (const e of [-0.85, 0.85]) put(prop, rb(0.12, 0.46, 0.56, 0.04), TRIM, at(e, 0.23, 0), B);
        if (s < 0) put(prop, rb(0.4, 0.13, 0.3, 0.03), RUST, at(0.5, 0.61, 0.02, 0, 0.4, 0), B);
      }
    put(prop, cyl(0.95, 1.05, 0.05, 48), BRASS, at(0, 0.02, 0));
    put(prop, cyl(0.8, 0.8, 0.07, 48), DARK, at(0, 0.03, 0));
    for (let k = 0; k < 12; k++)
      put(
        prop,
        rb(0.09, 0.03, 0.3, 0.01),
        BRASS,
        at(Math.sin((k / 12) * TAU) * 0.62, 0.075, -Math.cos((k / 12) * TAU) * 0.62, 0, (-k / 12) * TAU, 0),
      );
    // 0 greenhouse
    {
      const B = room[0];
      put(prop, cyl(1.45, 1.6, 0.6, 32), HULL2, at(0, 0.3, 0), B);
      put(prop, new THREE.TorusGeometry(1.45, 0.09, 8, 32), BRASS, at(0, 0.62, 0, PI / 2), B);
      put(prop, cyl(1.36, 1.36, 0.1, 32), 0x33251c, at(0, 0.6, 0), B);
      const trunk = (pts, a) =>
        put(prop, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 14, a, 7), 0x5b4433, at(), B);
      trunk(
        [
          [0, 0.5, 0],
          [0.2, 1.2, 0.1],
          [-0.1, 2, 0.05],
          [0.05, 2.9, -0.1],
        ],
        0.14,
      );
      trunk(
        [
          [0.05, 1.6, 0.05],
          [0.7, 2.3, 0.3],
          [1.3, 2.7, 0.2],
        ],
        0.07,
      );
      trunk(
        [
          [-0.05, 1.8, 0.05],
          [-0.6, 2.5, -0.4],
          [-1.2, 2.8, -0.6],
        ],
        0.07,
      );
      trunk(
        [
          [0, 2.1, 0],
          [0.1, 2.8, 0.7],
          [-0.2, 3.1, 1.2],
        ],
        0.05,
      );
      this.beds = [
        [-1, 6.2, 0],
        [-1, -6.2, 0],
        [5.4, 3.2, 1.05],
        [5.4, -3.2, -1.05],
      ];
      for (const [u, w, q] of this.beds) {
        const M = at(w, 0, -u, 0, q, 0);
        put(prop, rb(1, 0.7, 2.3, 0.08), CREAM, M.clone().multiply(at(0, 0.35, 0)), B);
        put(prop, rb(0.86, 0.06, 2.14, 0.02), 0x33251c, M.clone().multiply(at(0, 0.69, 0)), B);
        put(prop, rb(1.04, 0.1, 2.34, 0.04), RUST, M.clone().multiply(at(0, 0.12, 0)), B);
      }
    }
    // 1 quarters
    {
      const B = room[1];
      put(prop, cyl(0.95, 0.95, 0.08, 32), WOOD, at(0, 0.74, 0), B);
      put(prop, cyl(0.12, 0.3, 0.72, 16), TRIM, at(0, 0.36, 0), B);
      for (const [x, z, c] of [
        [0.35, 0.2, CREAM],
        [-0.4, 0.1, RUST],
        [0.1, -0.45, CREAM],
      ])
        put(prop, cyl(0.075, 0.06, 0.13, 14), c, at(x, 0.84, z), B);
      put(prop, cyl(3.1, 3.1, 0.025, 48), 0x5a3b30, at(0, 0.012, 0), B);
      put(prop, new THREE.TorusGeometry(2.8, 0.05, 4, 48), CREAM, at(0, 0.015, 0, PI / 2, 0, 0, 1, 1, 0.2), B);
      for (const s of [-1, 1]) {
        const M = at(s * 2.9, 0, -5.6, 0, -s * 0.48, 0);
        for (const y of [0.45, 1.75]) {
          put(prop, rb(2, 0.16, 1.05, 0.05), TRIM, M.clone().multiply(at(0, y, 0)), B);
          put(prop, rb(1.9, 0.2, 0.96, 0.09), CREAM, M.clone().multiply(at(0, y + 0.16, 0)), B);
          put(prop, rb(1.15, 0.12, 1, 0.06), s > 0 ? 0x35606a : RUST, M.clone().multiply(at(-0.32, y + 0.26, 0.02)), B);
          put(prop, rb(0.42, 0.15, 0.6, 0.07), 0xd8d0bd, M.clone().multiply(at(0.68, y + 0.3, 0)), B);
        }
        for (const x of [-0.98, 0.98]) put(prop, rb(0.1, 2.5, 1.05, 0.04), HULL2, M.clone().multiply(at(x, 1.25, 0)), B);
        const S = at(s * 5.9, 0, 0.6, 0, (-s * PI) / 2, 0);
        put(prop, rb(2.4, 0.45, 0.95, 0.14), 0x35606a, S.clone().multiply(at(0, 0.36, 0)), B);
        put(prop, rb(2.4, 0.75, 0.3, 0.13), 0x35606a, S.clone().multiply(at(0, 0.75, -0.42, -0.12)), B);
        for (const e of [-1.15, 1.15]) put(prop, rb(0.28, 0.62, 0.95, 0.12), 0x2c4f58, S.clone().multiply(at(e, 0.48, 0)), B);
        put(prop, rb(0.5, 0.45, 0.16, 0.08), RUST, S.clone().multiply(at(0.6 * s, 0.78, -0.14, -0.35, 0, 0.2)), B);
      }
    }
    // 2 observatory
    {
      const B = room[2];
      put(prop, cyl(1.2, 1.35, 0.35, 32), HULL2, at(0, 0.17, 0), B);
      put(prop, cyl(0.2, 0.42, 1.3, 16), TRIM, at(0, 0.95, 0), B);
      const T = at(0, 1.95, 0, -0.62, 0.25, 0);
      for (const [z, a, b, l, c] of [
        [-1.1, 0.42, 0.42, 1.7, CREAM],
        [0.2, 0.33, 0.36, 1.1, CREAM],
        [1, 0.14, 0.2, 0.6, BRASS],
      ])
        put(prop, cyl(a, b, l, 28), c, T.clone().multiply(at(0, 0, z, -PI / 2)), B);
      for (const z of [-1.95, -0.4, 0.72])
        put(prop, new THREE.TorusGeometry(z < -1 ? 0.45 : 0.4, 0.05, 8, 32), BRASS, T.clone().multiply(at(0, 0, z)), B);
      for (const s of [-1, 1]) {
        const M = at(s * 6, 0, -1.2, 0, (-s * PI) / 2 - s * 0.1, 0);
        put(prop, rb(2.1, 0.8, 0.75, 0.06), HULL2, M.clone().multiply(at(0, 0.4, 0)), B);
        put(prop, rb(2.2, 0.08, 0.95, 0.03), WOOD, M.clone().multiply(at(0, 0.84, 0.04)), B);
        for (let k = 0; k < 4; k++)
          put(
            prop,
            rb(0.38, 0.05 + r() * 0.12, 0.3, 0.02),
            [RUST, CREAM, 0x35606a, BRASS][k],
            M.clone().multiply(at(-0.75 + k * 0.5, 0.93, r() * 0.2 - 0.1, 0, r() - 0.5)),
            B,
          );
      }
      put(prop, new THREE.SphereGeometry(0.34, 24, 16), 0x3d7a72, at(-6, 1.4, -1.9), B);
      put(prop, new THREE.TorusGeometry(0.44, 0.03, 6, 32), BRASS, at(-6, 1.4, -1.9, 0.4, 0.6), B);
    }
    for (let i = 0; i < 16; i++) {
      const k = Math.floor(r() * 3),
        u = 12 + r() * 14,
        s = r() < 0.5 ? -1 : 1,
        q = 0.2 + r() * 0.2;
      put(prop, rb(q * 1.6, q, q * 1.3, 0.04), [RUST, CREAM, HULL2][i % 3], at(s * (2.05 + r() * 0.2), q / 2, -u, 0, r() * 3, 0), W[k]);
    } // things left behind
    const add = (parts, o) => {
      const m = new THREE.Mesh(merge(parts), surface({ vertexColors: true, ...o }));
      m.castShadow = m.receiveShadow = true;
      ctx.scene.add(m);
      return m;
    };
    add(hull, { rough: 0.7, uneven: 0.42, scale: 1.7, bump: 0.004, gloss: 0.1 });
    add(prop, { rough: 0.65, uneven: 0.4, scale: 0.8, bump: 0.003, gloss: 0.12 });
    const F = [{ g: new THREE.CircleGeometry(HUB + 0.2, 64), c: 0x46525a, m: at(0, 0, 0, -PI / 2) }];
    WINGS.forEach((_, i) => {
      F.push(
        { g: new THREE.PlaneGeometry(5.7, 17.5), c: 0x46525a, m: W[i].clone().multiply(at(0, 0, -18.7, -PI / 2)) },
        { g: new THREE.CircleGeometry(RR + 0.2, 48), c: 0x46525a, m: room[i].clone().multiply(at(0, 0, 0, -PI / 2)) },
      );
    });
    const fl = add(F, { rough: 0.5, uneven: 0.4, scale: 0.7, gloss: 0.5, floor: 1 });
    fl.castShadow = false;
    this.leaves(ctx, room[0]);
    this.outside(ctx);
  },
  leaves(ctx, B) {
    // the plants sleep folded; they open when their room is lit
    const r = rng('leaves'),
      g = new THREE.PlaneGeometry(0.15, 0.36, 2, 3).translate(0, 0.18, 0),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 0.36;
      p.setX(i, p.getX(i) * Math.sin(PI * (0.12 + y * 0.86)));
      p.setZ(i, Math.abs(p.getX(i)) * 0.5 - y * y * 0.12);
    }
    g.computeVertexNormals();
    const L = [];
    for (const [x, y, z, s] of [
      [0.05, 3.1, -0.1, 0.8],
      [1.3, 2.8, 0.2, 0.62],
      [-1.2, 2.95, -0.6, 0.65],
      [-0.2, 3.2, 1.2, 0.6],
    ])
      for (let i = 0; i < 130; i++) {
        const v = new THREE.Vector3(r() - 0.5, r() - 0.4, r() - 0.5).normalize();
        L.push({ x: x + v.x * s, y: y + v.y * s * 0.7, z: z + v.z * s, v, s: 0.8 + r() * 0.7 });
      }
    for (const [u, w, q] of this.beds)
      for (let i = 0; i < 60; i++) {
        const a = (r() - 0.5) * 0.8,
          b = (r() - 0.5) * 2,
          v = new THREE.Vector3(r() - 0.5, 1.2, r() - 0.5).normalize();
        L.push({ x: w + a * Math.cos(q) + b * Math.sin(q), y: 0.7 + r() * 0.12, z: -u - a * Math.sin(q) + b * Math.cos(q), v, s: 0.9 + r() * 1.5 });
      }
    const m = (this.leaf = new THREE.InstancedMesh(g, surface({ rough: 0.6, side: THREE.DoubleSide, uneven: 0.3, leaf: 1 }), L.length)),
      c = new THREE.Color(),
      up = new THREE.Vector3(0, 1, 0);
    this.L = L.map(l => ({ p: new THREE.Vector3(l.x, l.y, l.z).applyMatrix4(B), q: new THREE.Quaternion().setFromUnitVectors(up, l.v), s: l.s }));
    L.forEach((l, i) => m.setColorAt(i, c.set(0x47683c).offsetHSL((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.12)));
    m.castShadow = true;
    m.frustumCulled = false;
    ctx.scene.add(m);
    this.fold(0.22);
  },
  fold(k) {
    const m = new THREE.Matrix4(),
      s = new THREE.Vector3();
    this.L.forEach((l, i) => {
      const q = Math.max(0.05, Math.min(1, k * 1.5 - (i % 17) / 34)) * l.s;
      m.compose(l.p, l.q, s.set(q, q, q));
      this.leaf.setMatrixAt(i, m);
    });
    this.leaf.instanceMatrix.needsUpdate = true;
    this.k = k;
  },
  outside(ctx) {
    const u = { uWake: this.wake };
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(1500, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: u,
        vertexShader:
          'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
        fragmentShader: `varying vec3 d; uniform float uTime; ${NOISE}${HAZE} float ns(vec3 p){ return n3(p)*.55+n3(p*2.1+4.)*.28+n3(p*4.3+9.)*.17; }
        void main(){ vec3 r=normalize(d); vec3 c=vec3(.004,.008,.014)+vec3(.03,.05,.075)*pow(ns(r*2.6+3.),3.)*2.; float bd=dot(r,normalize(vec3(.35,.8,.5)))+.12*ns(r*3.)-.06,gx=exp(-bd*bd*14.),cl=ns(r*4.5+7.),dk=smoothstep(.42,.7,ns(r*7.+2.)); c+=gx*(vec3(.035,.085,.12)*cl*1.2+vec3(.2,.11,.06)*pow(cl,4.)*2.2)*(1.-.75*dk); float su=max(dot(r,uSunDir),0.); c+=vec3(.55,.8,1.)*(pow(su,40.)*.35+pow(su,900.)*3.+smoothstep(.9996,.9998,su)*30.); { vec3 q2=r*330.; float k2=h31(floor(q2)); c+=vec3(.5,.65,.8)*step(.985-gx*.03,k2)*smoothstep(.45,.0,length(fract(q2)-.5))*.5; } vec3 q=r*170.; float k=h31(floor(q)); c+=vec3(.8,.92,1.1)*step(.991,k)*smoothstep(.42,.0,length(fract(q)-.5))*(.4+2.*fract(k*917.));
        vec3 C=normalize(vec3(-.42,.2,-1.)); vec3 S=normalize(vec3(.95,.45,.15)); float R=.5; float b=dot(r,C),h=b*b-1.+R*R; float limb=sqrt(max(1.-b*b,0.)); // a planet one unit away with radius R
        if(b>0.){ float g=exp(-max(limb-R,0.)*26.)*step(R,limb); if(h>0.){ float t=b-sqrt(h); vec3 n=(r*t-C)/R; float lit=smoothstep(-.18,.75,dot(n,S)); vec3 m=vec3(n.x*1.2+n.y*.4,n.y*5.5-n.x*1.4,n.z*1.2); float w=ns(m*1.3+ns(m*2.)*1.6+uTime*.004); vec3 a=mix(vec3(.05,.17,.17),vec3(.42,.6,.52),smoothstep(.3,.72,w)); a=mix(a,vec3(.75,.74,.6),smoothstep(.62,.85,w)*.7); c=a*lit*1.15+vec3(.12,.4,.42)*pow(1.-max(dot(n,-r),0.),3.)*(.15+lit)*1.3+vec3(.002,.006,.008); } else c+=vec3(.12,.42,.45)*g*(.1+smoothstep(-.3,.8,dot(normalize(r-C*b),S)))*.8; }
        gl_FragColor=vec4(c,1.); }`,
      }),
    );
    bind(sky.material);
    sky.material.uniforms.uWake = this.wake;
    sky.frustumCulled = false;
    sky.renderOrder = 9;
    ctx.scene.add(sky);
    // the outer ring: dead metal until the main lamp burns, then its windows light up one after another
    const g = new THREE.TorusGeometry(62, 2.6, 10, 180),
      m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: u,
          vertexShader:
            'varying vec2 v; varying vec3 n,p; void main(){ v=uv; vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
          fragmentShader: `varying vec2 v; varying vec3 n,p; uniform float uWake; ${NOISE}${HAZE} void main(){ vec2 q=vec2(v.x*180.,v.y*12.); vec2 f=fract(q),i=floor(q); float s=max(dot(n,uSunDir),0.); vec3 c=vec3(.1,.13,.15)*(uSunCol*s*.5+.05)*(.7+.5*h31(vec3(i,1.)))*(1.-.5*step(.93,f.x)); float w=step(.22,f.x)*step(f.x,.8)*step(.3,f.y)*step(f.y,.7)*step(.35,h31(vec3(i,7.))); float a=abs(v.x-.5)*2.; float on=smoothstep(a-.02,a+.02,uWake*1.12-.05); c+=w*mix(vec3(.01,.02,.03),vec3(3.6,2.1,.9),on); gl_FragColor=vec4(c,1.); }`,
        }),
      );
    bind(m.material);
    m.material.uniforms.uWake = this.wake;
    m.rotation.set(PI / 2 + 0.42, 0.3, 0);
    m.position.y = 26;
    m.frustumCulled = false;
    ctx.scene.add(m);
    const gl = new THREE.Mesh(
      new THREE.SphereGeometry(HUB + 0.15, 40, 14, 0, TAU, 0, PI / 2).scale(1, 5.85 / (HUB + 0.15), 1).translate(0, 5.15, 0),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {},
        vertexShader: 'varying vec3 n,p; void main(){ p=position; n=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec3 n,p; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-p))),3.); gl_FragColor=vec4(vec3(.05,.12,.15)*f,1.); }',
      }),
    );
    ctx.scene.add(gl);
  },
  update(ctx, dt) {
    const R = ctx.play?.round,
      k = R ? R.lamps.filter(l => l.on && l.wing === 0 && l.room).length / 3 : 0;
    if (Math.abs(k * 0.78 + 0.22 - this.k) > 0.003) this.fold(damp(this.k, k * 0.78 + 0.22, 1.6, dt));
    const w = R?.win ? 1 : 0;
    this.wake.value = w ? Math.min(1, this.wake.value + dt / 4.5) : 0;
  },
};
