// The one way to make a surface. Every material gets the same haze, the same wind and hand-made unevenness, so all things belong to one picture.
import * as THREE from 'three';
import { U } from './env.js';
export const HAZE = `
uniform vec3 uSunDir,uSunCol,uFogCol,uZen,uHor; uniform float uFogDen,uNight;
vec3 haze(vec3 c, vec3 p, vec3 eye){ vec3 v=p-eye; float d=length(v); vec3 dir=v/max(d,.001); float s=max(dot(dir,uSunDir),0.);
  float f=1.-exp(-d*uFogDen*exp(-max(p.y,0.)*.012)); vec3 fc=mix(uFogCol,uHor*.8,.35)+uSunCol*.13*pow(s,6.)*(1.-uNight*.7); return mix(c,fc,clamp(f,0.,.97)); }`;
export const NOISE = `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const WIND = `
uniform float uTime; uniform vec3 uWind;
vec2 windAt(vec2 p){ vec2 d=normalize(uWind.xy); float a=dot(p,d); float g=.5+.5*sin(a*.11-uTime*1.7+sin(dot(p,vec2(-d.y,d.x))*.07)*2.); float t=sin(a*.9-uTime*4.3)*.25; return d*uWind.z*(.25+g*g*.9+t*.3); }`;
// Every lamp of the station, lit in one loop: position + strength, colour. No shadow maps: the robot throws an analytic shadow instead.
export const NL = 25,
  LP = { value: Array.from({ length: NL }, () => new THREE.Vector4()) },
  LC = { value: Array.from({ length: NL }, () => new THREE.Vector3(1, 0.6, 0.28)) },
  HEAD = { value: new THREE.Vector4() },
  HDIR = { value: new THREE.Vector3(0, 0, -1) };
export const LAMPGLSL =
  o => ` { vec3 N=inverseTransformDirection(normal,viewMatrix),E=normalize(cameraPosition-vW),sum=vec3(0.),spc=vec3(0.); vec3 hc=uHero+vec3(0.,.55,0.);
 for(int i=0;i<${NL};i++){ float k=uLP[i].w; if(k<.004) continue; vec3 L=uLP[i].xyz-vW; float d=length(L); float R=i==${NL - 1}?22.:9.5; if(d>R) continue; L/=d; float q=d/R; float a=k*(1.-q*q)*(1.-q*q)/(1.1+d*d*.42); if(i==${NL - 1}) a*=5.; a*=mix(.3,1.,smoothstep(-.35,.45,L.y));
 ${o.self ? '' : 'float t=dot(hc-vW,L); if(t>0.&&t<d){ float m=length(hc-vW-L*t); a*=1.-.8*smoothstep(.62,.2,m)*smoothstep(7.,1.5,t); }'}
 sum+=uLC[i]*a*max(dot(N,L)*.8+.2,0.); vec3 H=normalize(L+E); spc+=uLC[i]*a*pow(max(dot(N,H),0.),${(o.gloss ? 60 : 24).toFixed(1)}); }
 vec3 hl=uHead.xyz-vW; float hd=length(hl); hl/=hd; float cone=smoothstep(.8,.97,dot(-hl,uHDir)); sum+=vec3(1.,.72,.4)*uHead.w*cone*max(dot(N,hl)*.8+.2,0.)/(1.+hd*hd*.16)*smoothstep(.2,.7,hd);
 outgoingLight+=diffuseColor.rgb*sum+spc*${(o.gloss ?? 0.12).toFixed(3)}; }`;
export const bind = s => {
  Object.assign(s.uniforms, {
    uSunDir: U.sunDir,
    uSunCol: U.sunCol,
    uFogCol: U.fogCol,
    uZen: U.zen,
    uHor: U.hor,
    uFogDen: U.fogDen,
    uNight: U.night,
    uTime: U.time,
    uWind: U.wind,
    uHero: U.heroPos,
    uLP: LP,
    uLC: LC,
    uHead: HEAD,
    uHDir: HDIR,
  });
};
// floor: deck plates with seams, dust where nobody walks, dark along the walls and under the robot
const PLAN = `float edge(vec2 p){ float d=length(p)-10.6; for(int i=0;i<3;i++){ float a=float(i)*2.0943951; float u=p.x*sin(a)-p.y*cos(a),w=p.x*cos(a)+p.y*sin(a); d=min(d,max(abs(w)-2.7,u-28.)); d=min(d,length(vec2(u-33.,w))-7.6); } return d; }`;
const FLOOR = ` { vec2 P=vW.xz/1.35; vec2 c=floor(P),f=fract(P)-.5; float id=h31(vec3(c,3.)); vec2 e=abs(f); float s=max(e.x,e.y),aa=fwidth(P.x)+fwidth(P.y); float seam=smoothstep(.485-aa,.495,s)*smoothstep(.25,.03,aa); float bolt=smoothstep(.035,.02,length(e-.42))*smoothstep(.08,.02,aa); diffuseColor.rgb*=(.84+.3*id)*(1.-.62*seam)*(1.-.4*bolt); float d=-edge(vW.xz); float dust=n3(vec3(vW.xz*.7,1.))*smoothstep(3.4,.6,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.29,.27),dust*.55); vec2 h=vW.xz-uHero.xz; gFloor=(.42+.58*smoothstep(0.,1.5,d))*(1.-.6*exp(-dot(h,h)*7.)); }`;
/* surface({ color, rough, side, vertexColors, uneven: 0..1 blotches of colour, bump: metres of relief, scale: size of the pattern in metres, sway: 0..1 how far the top of the thing goes with the wind (needs uv.y or height), leaf: both sides of the card are lit by the same outward normal and let light through; rim: 0..1 sky-lit edge that lifts it off the background, glow: colour }) */
export function surface(o = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff,
    roughness: o.rough ?? 0.85,
    metalness: o.metal ?? 0,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
    flatShading: !!o.flat,
    emissive: o.glow ?? 0x000000,
    emissiveIntensity: o.glowK ?? 1,
  });
  m.fog = false;
  const f = (x, d = 2) => Number(x).toFixed(d + 2),
    key = JSON.stringify([o.uneven, o.bump, o.scale, o.sway, o.rim, o.leaf, o.floor, o.self, o.gloss]);
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => {
    bind(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vO;\n${WIND}`)
      .replace(
        '#include <project_vertex>',
        `vO=transformed; vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
 wp=instanceMatrix*wp;
#endif
 wp=modelMatrix*wp;${o.sway ? ` { float k=max(transformed.y,0.); wp.xz+=windAt(wp.xz)*k*k*${f(o.sway * 0.06)}; }` : ''} vW=wp.xyz; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;`,
      )
      .replace('#include <worldpos_vertex>', '#if defined(USE_SHADOWMAP)\n vec4 worldPosition=wp;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vW; varying vec3 vO; uniform vec4 uLP[${NL}],uHead; uniform vec3 uLC[${NL}],uHDir,uHero; float gFloor=1.;\n${NOISE}\n${HAZE}\n${o.floor ? PLAN : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n vec3 q=vO/${f(o.scale ?? 0.5)}; float nn=n3(q)*.6+n3(q*3.7+9.)*.4; diffuseColor.rgb*=1.+(nn-.5)*${f((o.uneven ?? 0.35) * 1.6)};${o.floor ? FLOOR : ''}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>\n${o.bump ? ` { float far=smoothstep(60.,8.,length(vW-cameraPosition)); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); float hx=dFdx(nn),hy=dFdy(nn); vec3 r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); vec3 g=sign(dt)*(hx*r1+hy*r2)*${f(o.bump * 1, 3)}; normal=normalize(abs(dt)*normal-g*far); }` : ''}`,
      )
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n${o.leaf ? ' normal*=faceDirection;' : ''}`)
      .replace(
        '#include <opaque_fragment>',
        `${o.leaf ? ' outgoingLight+=diffuseColor.rgb*uSunCol*pow(max(dot(normalize(vW-cameraPosition),uSunDir),0.),3.)*.35;' : ''}` +
          LAMPGLSL(o) +
          (o.floor ? ' outgoingLight*=gFloor;' : '') +
          `${o.rim ? ` outgoingLight+=mix(uZen,uHor,.5)*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.)*${f(o.rim)};` : ''}\n#include <opaque_fragment>\n gl_FragColor.rgb=haze(gl_FragColor.rgb,vW,cameraPosition);`,
      );
  };
  return m;
}
// shapes joined into one mesh: one draw call instead of many. parts: [{ g: geometry, c: colour, m: Matrix4 }]
export function merge(parts) {
  const P = [],
    N = [],
    C = [],
    c = new THREE.Color(),
    nm = new THREE.Matrix3(),
    v = new THREE.Vector3();
  for (const { g, c: col, m } of parts) {
    const e = g.index ? g.toNonIndexed() : g,
      p = e.attributes.position,
      n = e.attributes.normal;
    c.set(col ?? 0xffffff);
    if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (m) v.applyMatrix4(m);
      P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i);
      if (m) v.applyMatrix3(nm).normalize();
      N.push(v.x, v.y, v.z);
      C.push(c.r, c.g, c.b);
    }
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  r.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return r;
}
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
