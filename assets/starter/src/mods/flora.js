// EXAMPLE PLANTS, replace them. One mesh per kind, thousands of copies: grass near the hero wraps around him, trees are fixed.
import * as THREE from 'three';
import { rng, fbm, sstep } from '../core/rng.js';
import { surface, merge, at, HAZE, WIND, NOISE, bind } from '../core/look.js';
import { height, normal, SIZE } from './world.js';
export const trees = []; // {x, z, r}: the controller and the camera keep out of them
export default {
  name: 'flora',
  say: '正在长草',
  init(ctx) {
    this.grass(ctx);
    ctx.jobs.add('trees', () => this.wood(ctx), 1);
  },
  grass(ctx) {
    // a field of blades that follows the hero; the ground height comes from a small texture made of height()
    const N = 256,
      H = new Float32Array(N * N * 4),
      v = new THREE.Vector3();
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = (i / (N - 1) - 0.5) * SIZE,
          z = (j / (N - 1) - 0.5) * SIZE,
          y = height(x, z);
        normal(x, z, v);
        H.set([y, sstep(0.78, 0.93, v.y) * sstep(0.7, 1.6, y), fbm(x * 0.05, z * 0.05, 3), 0], (j * N + i) * 4);
      }
    const tex = new THREE.DataTexture(H, N, N, THREE.RGBAFormat, THREE.FloatType);
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    const R = 25,
      MAX = 110000,
      r = rng('grass'),
      g = new THREE.InstancedBufferGeometry(),
      b = new THREE.PlaneGeometry(1, 1, 1, 2).translate(0, 0.5, 0);
    g.index = b.index;
    g.setAttribute('position', b.attributes.position);
    const off = new Float32Array(MAX * 4);
    for (let i = 0; i < MAX; i++) off.set([r() * 2 * R, r() * 2 * R, r(), r()], i * 4);
    g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4));
    g.instanceCount = MAX;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { tH: { value: tex } },
      vertexShader: `attribute vec4 off; uniform sampler2D tH; uniform vec3 uHero; varying vec3 vW,vN; varying float vY,vT; ${WIND}
      vec4 hAt(vec2 p){ vec2 q=(p/${SIZE}.+.5)*${N - 1}.; vec2 i=floor(q),f=q-i; ivec2 k=ivec2(clamp(i,vec2(0.),vec2(${N - 2}.))); return mix(mix(texelFetch(tH,k,0),texelFetch(tH,k+ivec2(1,0),0),f.x),mix(texelFetch(tH,k+ivec2(0,1),0),texelFetch(tH,k+ivec2(1,1),0),f.x),f.y); }
      void main(){ vec2 c=uHero.xz; vec2 p=mod(off.xy-c,${2 * R}.)-${R}.+c; vec4 h=hAt(p); float d=length(p-c),near=smoothstep(${R}.,${(R * 0.6).toFixed(1)},d); float t=position.y; float H=(.3+.42*off.z)*(.6+.8*h.z)*h.y*near; float a=off.w*6.283; vec2 s=vec2(cos(a),sin(a)); float w=.075*(1.-t*t*.96)*(1.+d*.03); vec2 bend=windAt(p)*.35+vec2(-s.y,s.x)*.25; vec2 away=p-c; float push=smoothstep(1.1,.2,length(away)); bend+=normalize(away+.001)*push*1.6; H*=1.-push*.45; vec3 q=vec3(p.x,h.x-.05,p.y); q.xz+=s*position.x*w+bend*t*t*H; q.y+=t*H*(1.-.2*dot(bend,bend)*t); vW=q; vY=t; vT=h.z; vN=normalize(vec3(-s.y*.5+bend.x*.3,1.,s.x*.5+bend.y*.3)); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); if(H<.03) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `varying vec3 vW,vN; varying float vY,vT; ${HAZE} void main(){ vec3 V=normalize(cameraPosition-vW); vec3 al=mix(vec3(.045,.085,.012),mix(vec3(.2,.29,.045),vec3(.38,.33,.1),vT),vY); float sun=.35+.65*max(dot(vN,uSunDir),0.); vec3 c=al*(uSunCol*sun*(.25+.75*vY)*.42+(uHor*.45+uZen*.55)*(.45+.55*vY)); c+=al*uSunCol*pow(max(dot(-V,uSunDir),0.),4.)*vY*.9; gl_FragColor=vec4(haze(c,vW,cameraPosition),1.); }`,
    });
    bind(m);
    m.uniforms.tH = { value: tex };
    const mesh = (this.mesh = new THREE.Mesh(g, m));
    mesh.frustumCulled = false;
    this.max = MAX;
    ctx.scene.add(mesh);
  },
  quality(ctx, L) {
    this.mesh.geometry.instanceCount = Math.round(this.max * L.grass * ctx.quality.thin);
  },
  wood(ctx) {
    // crowns are leaves, not balls: small cards that all take their light from the crown's round shape
    const r = rng('trees'),
      v = new THREE.Vector3(),
      P = [],
      N = [],
      C = [],
      c = new THREE.Color(),
      q = new THREE.Vector3(),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      L = [
        [0, 4.7, 0, 1.75],
        [1.35, 3.7, 0.3, 1.25],
        [-1.25, 3.95, -0.5, 1.3],
        [0.2, 3.5, 1.35, 1.15],
        [-0.2, 5.9, 0.1, 1.15],
        [0.3, 3.9, -1.4, 1.1],
      ];
    for (const [x, y, z, s] of L)
      for (let i = 0; i < 95; i++) {
        v.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
        q.copy(v).multiplyScalar(s * (0.72 + r() * 0.36));
        q.y *= 0.8;
        q.add(new THREE.Vector3(x, y, z));
        a.set(r() - 0.5, r() - 0.5, r() - 0.5)
          .cross(v)
          .normalize()
          .multiplyScalar(0.16 + r() * 0.12);
        b.crossVectors(v, a)
          .normalize()
          .multiplyScalar(0.3 + r() * 0.16)
          .addScaledVector(v, 0.1);
        c.set(0x5d8433).offsetHSL((r() - 0.5) * 0.05, (r() - 0.5) * 0.1, (q.y - 4.4) * 0.022 + (r() - 0.5) * 0.06);
        const n = q
            .clone()
            .sub(new THREE.Vector3(0, 3.6, 0))
            .normalize()
            .lerp(v, 0.5)
            .normalize(),
          t = [q.clone().sub(b), q.clone().add(a), q.clone().add(b), q.clone().sub(b), q.clone().add(b), q.clone().sub(a)];
        for (const w of t) {
          P.push(...w.toArray());
          N.push(...n.toArray());
          C.push(c.r, c.g, c.b);
        }
      }
    const leaves = new THREE.BufferGeometry();
    leaves.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    leaves.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    leaves.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const core = new THREE.SphereGeometry(1, 12, 9),
      wood = [
        { g: new THREE.CylinderGeometry(0.13, 0.32, 3.8, 9, 4).translate(0, 1.8, 0), c: 0x6b4e38 },
        ...L.map(([x, y, z, s]) => ({ g: core, c: 0x2c451c, m: at(x, y, z, 0, 0, 0, s * 0.74, s * 0.58, s * 0.74) })),
      ];
    const list = [];
    for (let i = 0; i < 1500 && list.length < 170; i++) {
      const x = (r() - 0.5) * SIZE * 0.85,
        z = (r() - 0.5) * SIZE * 0.85,
        y = height(x, z);
      if (y < 1.6 || Math.hypot(x, z) < 15 || fbm(x * 0.02 + 40, z * 0.02) < 0.5 || normal(x, z, v).y < 0.85) continue;
      const s = 0.8 + r() * 0.9;
      list.push(at(x, y - 0.15, z, 0, r() * 6.3, 0, s));
      trees.push({ x, z, r: 0.4 * s, top: y + 6.5 * s, crown: 2.6 * s });
    }
    for (const [g, o] of [
      [leaves, { side: THREE.DoubleSide, sway: 0.14, uneven: 0.3, leaf: 1, rim: 0.12 }],
      [merge(wood), { sway: 0.12, uneven: 0.6, scale: 0.2, bump: 0.05 }],
    ]) {
      const m = new THREE.InstancedMesh(g, surface({ vertexColors: true, rough: 0.9, ...o }), list.length);
      list.forEach((t, i) => m.setMatrixAt(i, t));
      m.castShadow = m.receiveShadow = true;
      m.computeBoundingSphere();
      ctx.scene.add(m);
    }
  },
};
