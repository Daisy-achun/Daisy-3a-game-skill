// What hangs in the air: dust that wraps around the camera and slanting light under the windows of the wings.
import * as THREE from 'three';
import { WINGS, loc } from './plan.js';
import { bind, LP, NL, NOISE } from '../core/look.js';
import { rng } from '../core/rng.js';
export default {
  name: 'air',
  init(ctx) {
    const n = 700,
      r = rng('dust'),
      g = new THREE.BufferGeometry(),
      p = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) p[i] = r() * 12;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { px: { value: 1 } },
      vertexShader: `uniform float uTime,px; uniform vec4 uLP[${NL}]; varying vec3 c; void main(){ vec3 o=cameraPosition-vec3(6.); vec3 q=position+vec3(sin(uTime*.13+position.y),sin(uTime*.1+position.x)*.5,cos(uTime*.11+position.z))*.5; vec3 w=mod(q-o,12.)+o; c=vec3(.03,.055,.07); for(int i=0;i<${NL};i++){ vec3 d=uLP[i].xyz-w; c+=vec3(1.,.55,.22)*uLP[i].w*.12/(1.+dot(d,d)*1.2); } vec4 v=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*v; float z=-v.z; c*=smoothstep(.6,1.6,z)*smoothstep(6.,3.5,z)*(w.y>.05?1.:0.); gl_PointSize=max(1.,.017*px/max(z,.3)); }`,
      fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*smoothstep(.5,.1,d),1.); }',
    });
    bind(m);
    this.px = m.uniforms.px = { value: 1 };
    const o = new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 13;
    ctx.scene.add(o);
    this.shafts(ctx);
  },
  shafts(ctx) {
    // light with a body: each window throws a few thin sheets along the sun; those the sun does not enter stay invisible
    const P = [],
      A = [],
      N = [],
      win = (x, y0, y1, z, nx, nz, w) => {
        for (let k = 0; k < 16; k++) {
          const o = ((k + 0.5) / 16 - 0.5) * w,
            X = x - nz * o,
            Z = z + nx * o;
          for (const [y, t] of [
            [y0, 0],
            [y1, 0],
            [y1, 1],
            [y0, 0],
            [y1, 1],
            [y0, 1],
          ]) {
            P.push(X, y, Z);
            A.push(t, (y - y0) / (y1 - y0), k);
            N.push(nx, 0, nz);
          }
        }
      };
    WINGS.forEach((g, i) => {
      for (let k = 0; k < 4; k++)
        for (const s of [-1, 1])
          if ((k + (s > 0 ? 1 : 0)) % 2 === 0) {
            const p = loc(i, 11.05 + (k + 0.5) * 4.05, s * 2.75);
            win(p.x, 0.95, 3.15, p.z, -s * g.c, -s * g.s, 2.8);
          }
    });
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) * Math.PI) / 12;
      if (WINGS.some(g => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) < 0.27)) continue;
      win(Math.sin(a) * 10.6, 0.95, 3.6, -Math.cos(a) * 10.6, -Math.sin(a), Math.cos(a), 2.1);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.3;
      for (const y of [7.4]) win(Math.sin(a) * 7.5, y, y + 1.9, -Math.cos(a) * 7.5, -Math.sin(a), Math.cos(a), 2.6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('a', new THREE.Float32BufferAttribute(A, 3));
    g.setAttribute('n', new THREE.Float32BufferAttribute(N, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {},
      vertexShader:
        'attribute vec3 a,n; uniform vec3 uSunDir; varying vec3 v; varying float k; varying vec3 p; void main(){ float into=dot(n,-uSunDir); float L=min(position.y/uSunDir.y,11.); p=position-uSunDir*L*a.x; v=a; k=smoothstep(.12,.5,into); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec3 v,p; varying float k; uniform vec3 uSunCol; uniform float uTime; ${NOISE} void main(){ float e=smoothstep(0.,.25,v.y)*smoothstep(1.,.75,v.y); float d=length(p-cameraPosition); float s=.6+.6*n3(p*1.1+vec3(uTime*.1,0.,0.)); gl_FragColor=vec4(uSunCol*k*e*s*(1.-v.x*.75)*smoothstep(.8,3.,d)*smoothstep(0.02,.4,v.x)*1.25*(.35+.65*sin(3.1416*(v.z+.5)/16.))*.0046,1.); }`,
    });
    bind(m);
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 11;
    ctx.scene.add(o);
  },
  update(ctx) {
    this.px.value = ctx.renderer.domElement.height;
  },
};
