// Time of day. One table drives sun, sky, fog and exposure, so everything on screen always agrees about the light. Colours are linear.
import * as THREE from 'three';
import { lerp } from './rng.js';
// az: compass angle of the light from north (-z) toward east, el: elevation. At night the light is the moon.
// Here the "hour" is not a clock: 0 = dead station, 12 = every lamp burns. play.js sets it from the lamps that are lit.
const KEYS = [
  {
    h: 0,
    az: 0.62,
    el: 0.62,
    sun: [2.3, 3.7, 4.9],
    zen: [0.022, 0.05, 0.085],
    hor: [0.075, 0.15, 0.205],
    amb: 1.5,
    fog: [0.018, 0.045, 0.068],
    den: 0.01,
    exp: 1.5,
    night: 1,
  },
  {
    h: 12,
    az: 0.95,
    el: 0.52,
    sun: [1.7, 2.3, 2.8],
    zen: [0.05, 0.07, 0.09],
    hor: [0.12, 0.12, 0.12],
    amb: 1.1,
    fog: [0.05, 0.055, 0.06],
    den: 0.009,
    exp: 1.12,
    night: 0.4,
  },
  {
    h: 23.9,
    az: 0.62,
    el: 0.62,
    sun: [2.3, 3.7, 4.9],
    zen: [0.022, 0.05, 0.085],
    hor: [0.075, 0.15, 0.205],
    amb: 1.5,
    fog: [0.018, 0.045, 0.068],
    den: 0.01,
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
  hour: 0,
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
