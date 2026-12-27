// EXAMPLE WORLD, replace it. Land, water and sky. height(x, z) is the one truth about the ground: mesh, plants, hero, camera and bots all ask it.
import * as THREE from 'three';
import { fbm, noise, sstep, lerp } from '../core/rng.js';
import { surface, HAZE, NOISE, bind } from '../core/look.js';
import { U } from '../core/env.js';
export const SIZE = 420,
  WATER = 0;
export function height(x, z) {
  const r = Math.hypot(x, z),
    hills = (fbm(x * 0.011 + 3, z * 0.011) - 0.42) * 34,
    bay = Math.exp(-((x + 34) ** 2 + (z + 40) ** 2) / 1500) * 13,
    rim = sstep(120, 205, r) * (18 + 40 * noise(x * 0.013, z * 0.013)),
    flat = 1 - sstep(8, 26, r);
  return lerp(hills * 0.55 + 3.6 - bay + rim, 3.2, flat);
}
export const normal = (x, z, o = new THREE.Vector3()) =>
  o.set(height(x - 0.4, z) - height(x + 0.4, z), 0.8, height(x, z - 0.4) - height(x, z + 0.4)).normalize();
export default {
  name: 'world',
  say: '正在铺开大地',
  height,
  init(ctx) {
    ctx.world = { height, normal, SIZE, WATER };
    const n = 210,
      g = new THREE.PlaneGeometry(SIZE, SIZE, n, n).rotateX(-Math.PI / 2),
      p = g.attributes.position,
      C = new Float32Array(p.count * 3),
      N = g.attributes.normal,
      v = new THREE.Vector3(),
      c = new THREE.Color(),
      grass = new THREE.Color(0x587630),
      dry = new THREE.Color(0x857f42),
      rock = new THREE.Color(0x857a6c),
      sand = new THREE.Color(0xc9b184);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        y = height(x, z);
      p.setY(i, y);
      normal(x, z, v);
      N.setXYZ(i, v.x, v.y, v.z);
      c.copy(grass)
        .lerp(dry, sstep(0.4, 0.7, fbm(x * 0.03, z * 0.03 + 9, 3)))
        .lerp(rock, sstep(0.88, 0.74, v.y))
        .lerp(sand, sstep(1.1, 0.2, y));
      c.toArray(C, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const land = new THREE.Mesh(g, surface({ vertexColors: true, rough: 0.95, uneven: 0.5, scale: 1.3, bump: 0.12 }));
    land.receiveShadow = true;
    ctx.scene.add(land);
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(1500, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {},
        vertexShader:
          'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
        fragmentShader: `varying vec3 d; uniform float uTime; ${NOISE}${HAZE} void main(){ vec3 r=normalize(d); float y=max(r.y,0.),s=max(dot(r,uSunDir),0.); vec3 c=mix(uHor,uZen,pow(y,.5)); c+=uSunCol*(pow(s,8.)*.1+pow(s,90.)*.35)*(1.-uNight*.75); c+=uSunCol*smoothstep(.9994,.9997,s)*mix(9.,5.,uNight);
        if(uNight>.05){ vec3 q=r*190.; float k=h31(floor(q)); vec3 f=fract(q)-.5; c+=vec3(.8,.9,1.2)*step(.9965,k)*smoothstep(.32,.0,length(f))*uNight*smoothstep(.02,.3,r.y)*1.6; }
        if(r.y>.015){ vec2 q=r.xz/(r.y+.16)*1.25+uTime*.004; float n=0.,a=.5; vec3 e=vec3(q,uTime*.01); for(int i=0;i<5;i++){ n+=a*n3(e); e=e*2.03+5.; a*=.5; } float m=smoothstep(.5,.74,n)*smoothstep(.015,.16,r.y); vec3 lit=mix(uHor*.72+uSunCol*.05,uHor*.7+uSunCol*(.17+.35*pow(s,5.)),smoothstep(.8,.52,n)); c=mix(c,lit*mix(1.,.55,uNight),m*.85); } gl_FragColor=vec4(c,1.); }`,
      }),
    );
    bind(sky.material);
    sky.frustumCulled = false;
    sky.renderOrder = 9;
    ctx.scene.add(sky); // drawn last: only where nothing else is
    const w = new THREE.Mesh(
      new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {},
        vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
        fragmentShader: `varying vec3 p; uniform float uTime; ${NOISE}${HAZE} void main(){ vec3 V=normalize(cameraPosition-p); float d=length(cameraPosition-p),k=1./(1.+d*.05); vec2 q=p.xz; float e=.12; vec3 a=vec3(q*.9,uTime*.7),b=vec3(q*2.3+4.,uTime*1.1); float h0=n3(a)+n3(b)*.4; vec3 n=normalize(vec3((h0-n3(a+vec3(e,0,0))-n3(b+vec3(e*2.5,0,0))*.4)*k*.9,1.,(h0-n3(a+vec3(0,e,0))-n3(b+vec3(0,e*2.5,0))*.4)*k*.9)); vec3 r=reflect(-V,n); float f=.04+.96*pow(1.-max(dot(n,V),0.),5.); vec3 sk=mix(uHor,uZen,pow(max(r.y,0.),.5)); vec3 c=mix(uZen*.22+vec3(.0,.02,.02)*(1.-uNight),sk,f)+uSunCol*pow(max(dot(r,uSunDir),0.),260.)*3.; gl_FragColor=vec4(haze(c,p,cameraPosition),mix(.86,1.,f)); }`,
      }),
    );
    bind(w.material);
    w.position.y = WATER;
    ctx.scene.add(w);
  },
};
