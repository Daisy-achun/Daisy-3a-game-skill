// Time of day. One table drives sun, sky, fog and exposure, so everything on screen always agrees about the light. Colours are linear.
import * as THREE from 'three';
import { lerp } from './rng.js';
// az: compass angle of the light from north (-z) toward east, el: elevation. At night the light is the moon.
const KEYS = [
  {
    h: 0,
    az: -0.6,
    el: 0.55,
    sun: [0.42, 0.66, 1.15],
    zen: [0.012, 0.03, 0.1],
    hor: [0.07, 0.14, 0.3],
    amb: 0.55,
    fog: [0.035, 0.08, 0.19],
    den: 0.0032,
    exp: 1.5,
    night: 1,
  },
  {
    h: 4.8,
    az: -0.6,
    el: 0.4,
    sun: [0.2, 0.3, 0.55],
    zen: [0.03, 0.08, 0.22],
    hor: [0.28, 0.25, 0.35],
    amb: 0.7,
    fog: [0.17, 0.18, 0.28],
    den: 0.0044,
    exp: 1.4,
    night: 0.7,
  },
  {
    h: 6,
    az: 0.55,
    el: 0.13,
    sun: [4.2, 2.3, 1.1],
    zen: [0.12, 0.31, 0.7],
    hor: [0.95, 0.66, 0.55],
    amb: 0.9,
    fog: [0.62, 0.56, 0.62],
    den: 0.0044,
    exp: 0.95,
    night: 0,
  },
  {
    h: 9,
    az: 1.1,
    el: 0.6,
    sun: [4.2, 3.5, 2.5],
    zen: [0.07, 0.24, 0.68],
    hor: [0.5, 0.7, 0.88],
    amb: 0.9,
    fog: [0.36, 0.52, 0.74],
    den: 0.0024,
    exp: 0.88,
    night: 0,
  },
  {
    h: 14,
    az: 3.4,
    el: 0.95,
    sun: [4.3, 3.9, 3.1],
    zen: [0.06, 0.22, 0.66],
    hor: [0.42, 0.66, 0.9],
    amb: 0.9,
    fog: [0.33, 0.5, 0.74],
    den: 0.0022,
    exp: 0.85,
    night: 0,
  },
  {
    h: 18.4,
    az: 5.6,
    el: 0.14,
    sun: [4.6, 2.1, 0.75],
    zen: [0.07, 0.2, 0.52],
    hor: [0.95, 0.52, 0.34],
    amb: 0.85,
    fog: [0.5, 0.38, 0.42],
    den: 0.003,
    exp: 0.98,
    night: 0,
  },
  {
    h: 19.6,
    az: 5.75,
    el: 0.06,
    sun: [0.5, 0.35, 0.4],
    zen: [0.025, 0.08, 0.26],
    hor: [0.3, 0.24, 0.34],
    amb: 0.8,
    fog: [0.12, 0.13, 0.24],
    den: 0.0032,
    exp: 1.35,
    night: 0.6,
  },
  {
    h: 21,
    az: 5.7,
    el: 0.5,
    sun: [0.42, 0.66, 1.15],
    zen: [0.012, 0.03, 0.1],
    hor: [0.07, 0.14, 0.3],
    amb: 0.55,
    fog: [0.035, 0.08, 0.19],
    den: 0.0032,
    exp: 1.5,
    night: 1,
  },
];
export const U = {
  time: { value: 0 },
  sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color() },
  zen: { value: new THREE.Color() },
  hor: { value: new THREE.Color() },
  fogCol: { value: new THREE.Color() },
  fogDen: { value: 0.003 },
  night: { value: 0 },
  exposure: { value: 1 },
  amb: { value: 1 },
  wind: { value: new THREE.Vector3(0.8, 0.6, 1) },
  heroPos: { value: new THREE.Vector3() },
};
const mix3 = (c, a, b, t) => c.setRGB(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), THREE.LinearSRGBColorSpace);
export const env = {
  hour: 6.1,
  rate: 0, // hours per second
  update(dt) {
    this.hour = (this.hour + this.rate * dt + 24) % 24;
    const h = this.hour;
    let i = KEYS.length - 1;
    while (KEYS[i].h > h) i--;
    const a = KEYS[i],
      b = KEYS[(i + 1) % KEYS.length],
      span = (b.h - a.h + 24) % 24,
      k = ((h - a.h + 24) % 24) / span,
      t = k * k * (3 - 2 * k);
    let d = b.az - a.az;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const az = a.az + d * t,
      el = lerp(a.el, b.el, t);
    U.sunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    mix3(U.sunCol.value, a.sun, b.sun, t);
    mix3(U.zen.value, a.zen, b.zen, t);
    mix3(U.hor.value, a.hor, b.hor, t);
    mix3(U.fogCol.value, a.fog, b.fog, t);
    for (const [u, n] of [
      ['fogDen', 'den'],
      ['night', 'night'],
      ['exposure', 'exp'],
      ['amb', 'amb'],
    ])
      U[u].value = lerp(a[n], b[n], t);
  },
};
