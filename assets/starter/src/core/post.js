// The picture is made in light (HDR), then: bloom, exposure, tone curve, cool darks and warm lights, vignette, dither.
import * as THREE from 'three';
import { U } from './env.js';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(r) {
    this.r = r;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.sc = new THREE.Scene();
    this.sc.add(this.quad);
    this.main = null;
    this.mips = [];
    const M = (fs, u) =>
      new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = M(
      `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2,i/2)*2.-1.; vec3 s=min(texture2D(t,v+o*px*.75).rgb,vec3(40.)); if(!(s.r+s.g+s.b>=0.)) s=vec3(0.); c+=s; } c*=.25; if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l); } gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } },
    );
    this.up = M(
      `varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i%2,i/2)*2.-1.; c+=texture2D(t,v+o*px).rgb*2.; c+=texture2D(t,v+vec2(i<2?o.x*0.+(i==0?-1.:1.):0.,i<2?0.:(i==2?-1.:1.))*px*1.4).rgb; } gl_FragColor=vec4(c/16.*.8,1.); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() } },
    );
    this.up.blending = THREE.CustomBlending;
    this.up.blendEquation = THREE.AddEquation;
    this.up.blendSrc = THREE.OneFactor;
    this.up.blendDst = THREE.OneFactor;
    this.end = M(
      `varying vec2 v; uniform sampler2D t,b; uniform float expo,bloom,night,asp,fade; vec3 curve(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=texture2D(t,v).rgb; if(!(c.r+c.g+c.b>=0.)) c=vec3(0.); c+=texture2D(b,v).rgb*bloom; c*=expo*.72; c=curve(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.12); c+=mix(vec3(.004,.007,.018),vec3(.006,.01,.022),night)*(1.-l); c*=mix(vec3(1.),vec3(1.03,1.,.96),smoothstep(.3,.9,l)*(1.-night));
      vec2 q=(v-.5)*vec2(min(asp,1.4),1.); c*=1.-dot(q,q)*.42; c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.; gl_FragColor=vec4(c*fade,1.); }`,
      { t: { value: null }, b: { value: null }, expo: U.exposure, night: U.night, bloom: { value: 0.22 }, asp: { value: 1 }, fade: { value: 1 } },
    );
  }
  resize(w, h, L) {
    this.main?.dispose();
    this.mips.forEach(m => m.dispose());
    const T = (w, h, o) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = T(w, h, { depthBuffer: true, samples: L.msaa });
    this.mips = [];
    if (L.bloom) for (let i = 1; i <= 5; i++) this.mips.push(T(w >> i, h >> i));
    this.end.uniforms.asp.value = w / h;
  }
  pass(m, to) {
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.sc, this.cam);
  }
  render(scene, cam) {
    const { r, mips } = this,
      info = r.info;
    r.setRenderTarget(this.main);
    r.clear();
    r.render(scene, cam);
    this.calls = info.render.calls;
    this.tris = info.render.triangles;
    const auto = r.autoClear;
    r.autoClear = false;
    let src = this.main;
    mips.forEach((m, i) => {
      this.down.uniforms.t.value = src.texture;
      this.down.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this.down.uniforms.first.value = i ? 0 : 1;
      this.pass(this.down, m);
      src = m;
    });
    for (let i = mips.length - 1; i > 0; i--) {
      this.up.uniforms.t.value = mips[i].texture;
      this.up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height);
      this.pass(this.up, mips[i - 1]);
    }
    this.end.uniforms.t.value = this.main.texture;
    this.end.uniforms.b.value = mips[0]?.texture ?? null;
    this.end.uniforms.bloom.value = mips.length ? 0.22 : 0;
    this.pass(this.end, null);
    r.autoClear = auto;
  }
}
