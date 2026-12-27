// The lamps: shades, bulbs, glow, the charging ring. Their light itself is summed up in core/look.js.
import * as THREE from 'three';
import { surface, merge, at, LP, LC, NL } from '../core/look.js';
import { damp, clamp } from '../core/rng.js';
import { LAMPS, CORE } from './plan.js';
import { T } from './play/rules.js';
const PI = Math.PI,
  lathe = p =>
    new THREE.LatheGeometry(
      p.map(q => new THREE.Vector2(...q)),
      28,
    ),
  cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
export default {
  name: 'lamps',
  say: '正在检查灯丝',
  init(ctx) {
    ctx.lamps = this;
    const P = [],
      all = (this.all = [...LAMPS, CORE]),
      G = 0x2f4d4a,
      B = 0x9c7436,
      bell = [
        [0.05, 0.3],
        [0.1, 0.29],
        [0.14, 0.2],
        [0.3, 0.06],
        [0.42, -0.02],
        [0.43, -0.05],
        [0.41, -0.04],
        [0.28, 0.03],
        [0.12, 0.17],
        [0.02, 0.2],
      ];
    for (const l of LAMPS) {
      const M = (y, rx = 0) => at(l.x, y, l.z, rx);
      if (l.kind === 'bell') {
        P.push(
          { g: lathe(bell), c: G, m: at(l.x, l.y + 0.02, l.z, 0, 0, 0, 1.25) },
          { g: cyl(0.018, 0.018, 4.2 - l.y - 0.3, 6), c: 0x15191c, m: M((4.2 + l.y + 0.3) / 2) },
          { g: cyl(0.07, 0.07, 0.14), c: B, m: M(l.y + 0.42) },
        );
      } else if (l.kind === 'post') {
        P.push(
          { g: cyl(0.05, 0.08, l.y - 0.2, 12), c: G, m: M(l.y / 2 - 0.1) },
          {
            g: lathe(
              [
                [0.02, 0],
                [0.34, 0],
                [0.34, 0.06],
                [0.18, 0.12],
                [0.1, 0.3],
                [0.08, 0.32],
              ].reverse(),
            ),
            c: G,
            m: M(0),
          },
          {
            g: lathe([
              [0.04, 0.42],
              [0.12, 0.4],
              [0.36, 0.24],
              [0.4, 0.2],
              [0.36, 0.2],
              [0.05, 0.3],
            ]),
            c: G,
            m: M(l.y),
          },
          { g: new THREE.TorusGeometry(0.17, 0.03, 8, 24), c: B, m: M(l.y - 0.2, PI / 2) },
          { g: cyl(0.12, 0.05, 0.12), c: B, m: M(l.y - 0.26) },
        );
        for (let k = 0; k < 4; k++)
          P.push({
            g: cyl(0.012, 0.012, 0.42, 6),
            c: B,
            m: at(l.x + Math.cos((k * PI) / 2) * 0.23, l.y + 0.01, l.z + Math.sin((k * PI) / 2) * 0.23),
          });
      } else
        P.push(
          { g: cyl(0.03, 0.03, l.y - 0.1, 10), c: B, m: M(l.y / 2) },
          {
            g: lathe(
              [
                [0.02, 0],
                [0.26, 0],
                [0.26, 0.05],
                [0.05, 0.1],
              ].reverse(),
            ),
            c: 0x26343b,
            m: M(0),
          },
          {
            g: lathe([
              [0.2, 0.3],
              [0.36, -0.16],
              [0.345, -0.16],
              [0.19, 0.29],
            ]),
            c: 0xb9a57e,
            m: M(l.y + 0.02),
          },
        );
    }
    P.push(
      { g: new THREE.TorusGeometry(1.7, 0.09, 8, 60), c: B, m: at(0, 6.4, 0, PI / 2) },
      { g: new THREE.TorusGeometry(1.2, 0.05, 8, 60), c: B, m: at(0, 6.9, 0, PI / 2) },
      { g: cyl(0.05, 0.05, 3.6, 8), c: 0x2f3d46, m: at(0, 9.2, 0) },
      {
        g: lathe([
          [0.05, 0.6],
          [0.3, 0.55],
          [0.55, 0.2],
          [0.5, 0.2],
          [0.1, 0.45],
        ]),
        c: G,
        m: at(0, 6.75, 0),
      },
    );
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3;
      P.push({ g: cyl(0.02, 0.02, 1.85, 6), c: B, m: at(Math.sin(a) * 0.85, 7.05, Math.cos(a) * 0.85, 0, a, 0).multiply(at(0, 0, 0, 1.17)) });
    }
    const s = new THREE.Mesh(merge(P), surface({ vertexColors: true, side: THREE.DoubleSide, rough: 0.45, uneven: 0.4, scale: 0.2, gloss: 0.3 }));
    s.castShadow = s.receiveShadow = true;
    ctx.scene.add(s);
    this.k = new Float32Array(NL);
    this.c = new THREE.Color();
    const bulb = (this.bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), NL));
    all.forEach((l, i) => {
      const r = l.core ? 0.5 : l.kind === 'post' ? 0.155 : 0.11;
      bulb.setMatrixAt(i, at(l.x, l.y - (l.core ? 0.1 : 0), l.z, 0, 0, 0, r, r * 1.2, r));
      bulb.setColorAt(i, this.c.set(0));
      LP.value[i].set(l.x, l.y - (l.kind === 'bell' ? 0.12 : 0), l.z, 0);
      LC.value[i].set(...(l.core ? [1, 0.68, 0.36] : l.room && l.wing === 0 ? [0.95, 0.74, 0.36] : [1, 0.57, 0.27]));
    });
    bulb.frustumCulled = false;
    ctx.scene.add(bulb);
    this.fl = LAMPS.map((l, i) => i).filter(i => LAMPS[i].kind === 'floor');
    this.shade = new THREE.InstancedMesh(
      lathe([
        [0.206, 0.3],
        [0.367, -0.16],
      ]),
      new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      this.fl.length,
    );
    this.fl.forEach((i, j) => {
      this.shade.setMatrixAt(j, at(LAMPS[i].x, LAMPS[i].y + 0.02, LAMPS[i].z));
      this.shade.setColorAt(j, this.c.set(0));
    });
    this.shade.frustumCulled = false;
    ctx.scene.add(this.shade); // cloth shades let the light through
    const q = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    q.instanceCount = NL;
    this.g = new Float32Array(NL);
    q.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(l => [l.x, l.y, l.z, l.core ? 7 : 2.6])), 4));
    q.setAttribute('k', new THREE.InstancedBufferAttribute(this.g, 1));
    this.halo = new THREE.Mesh(
      q,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'attribute vec4 o; attribute float k; varying vec2 v; varying float a; void main(){ v=uv-.5; vec4 m=viewMatrix*vec4(o.xyz,1.); a=k*smoothstep(.6,2.6,-m.z); m.xy+=position.xy*o.w; m.z+=.25; gl_Position=projectionMatrix*m; }',
        fragmentShader:
          'varying vec2 v; varying float a; void main(){ float d=length(v)*2.; float f=pow(max(1.-d,0.),2.6); gl_FragColor=vec4(vec3(1.,.56,.24)*f*a*.42,1.); }',
      }),
    );
    this.halo.frustumCulled = false;
    this.halo.renderOrder = 12;
    ctx.scene.add(this.halo);
    this.ring = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        uniforms: { c: { value: 0 }, a: { value: 0 }, w: { value: new THREE.Vector2(T.ok, T.perfect) } },
        vertexShader:
          'varying vec2 v; void main(){ v=uv-.5; vec4 m=viewMatrix*vec4(modelMatrix[3].xyz,1.); m.xy+=position.xy*clamp(-m.z*.19,.3,1.); gl_Position=projectionMatrix*m; }',
        fragmentShader: `varying vec2 v; uniform float c,a; uniform vec2 w; void main(){ float r=length(v)*2.,t=atan(v.x,v.y)/6.2831853; t=fract(t+.5); float e=fwidth(r)*1.3; float track=smoothstep(.032+e,.032,abs(r-.86)); float on=step(t,c); vec3 k=vec3(.25,.33,.38)*.6; k=mix(k,vec3(1.,.66,.3)*.75,step(w.x,t)); k=mix(k,vec3(1.,.97,.86)*1.2,step(w.y,t)); vec3 h=c<w.x?vec3(1.,.28,.1)*1.3:c<w.y?vec3(1.6,.95,.4):vec3(2.6,2.3,1.8); float al=track*(on>.5?1.:.55); float hand=smoothstep(.022,.008,abs(t-c))*smoothstep(.1+e,.1,abs(r-.86)); gl_FragColor=vec4(mix(on>.5?h:k,h*1.3,hand),max(al,hand)*a); }`,
      }),
    );
    this.ring.renderOrder = 20;
    this.ring.frustumCulled = false;
    ctx.scene.add(this.ring);
    this.a = 0;
  },
  update(ctx, dt) {
    const R = ctx.play?.round,
      t = ctx.time,
      all = this.all;
    for (let i = 0; i < NL; i++) {
      const l = R?.lamps[i],
        on = l?.on,
        cur = R && R.cur === l && l;
      let want = on ? 1 : cur ? R.c * R.c * 0.35 : l?.warm ? 0.07 + 0.02 * Math.sin(t * 7) : 0;
      if (on && l.since == null) l.since = t;
      const age = on ? t - l.since : 9;
      if (on) want = age < 0.12 ? 1.7 : age < 0.2 ? 0.45 : 1 + 0.5 * Math.exp(-(age - 0.2) * 4);
      this.k[i] = damp(this.k[i], want, on ? 26 : 14, dt);
      const k = this.k[i];
      LP.value[i].w = k * (all[i].kind === 'post' ? 11 : 6);
      this.g[i] = k;
      const c = this.c;
      if (cur) {
        const q = R.c;
        c.setRGB(0.3 + q * 5, 0.04 + q * q * 3.4, 0.02 + q ** 4 * 2.6);
      } else if (on || k > 0.02) c.setRGB(0.1 + 4.6 * k, 0.05 + 2.7 * k, 0.03 + 1.15 * k);
      else c.setRGB(0.05, 0.075, 0.085);
      this.bulb.setColorAt(i, c);
    }
    this.bulb.instanceColor.needsUpdate = true;
    this.fl.forEach((i, j) => this.shade.setColorAt(j, this.c.setRGB(1.25 * this.k[i], 0.62 * this.k[i], 0.2 * this.k[i])));
    this.shade.instanceColor.needsUpdate = true;
    this.halo.geometry.attributes.k.needsUpdate = true;
    const u = this.ring.material.uniforms,
      l = R?.cur;
    this.a = u.a.value = damp(u.a.value, l ? 1 : 0, 16, dt);
    this.ring.visible = this.a > 0.01;
    if (l) {
      u.c.value = R.c;
      this.ring.position.set(l.x, l.core ? 2.3 : l.y, l.z);
    }
  },
};
