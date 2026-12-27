// EXAMPLE GAME, replace it. Shows what play/rules.js decided: lights, sparks, start and end of a round.
import * as THREE from 'three';
import { Round, T } from './play/rules.js';
import { start } from './controller.js';
import { rng, damp } from '../core/rng.js';
export default {
  name: 'play',
  say: '正在点灯',
  init(ctx) {
    ctx.play = this;
    this.full = T.life;
    const g = new THREE.SphereGeometry(0.2, 16, 12),
      m = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.6, 2.2) });
    m.fog = false;
    this.orbs = Array.from({ length: 5 }, () => {
      const o = new THREE.Mesh(g, m);
      o.visible = false;
      ctx.scene.add(o);
      return o;
    });
    const N = (this.N = 160),
      geo = new THREE.BufferGeometry();
    this.p = new Float32Array(N * 3);
    this.v = new Float32Array(N * 3);
    this.a = new Float32Array(N);
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    geo.setAttribute('a', new THREE.BufferAttribute(this.a, 1));
    this.pts = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'attribute float a; varying float k; void main(){ k=a; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=a*110./max(-m.z,1.); }',
        fragmentShader:
          'varying float k; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(5.,2.8,1.)*smoothstep(.5,0.,d)*k,1.); }',
      }),
    );
    this.pts.frustumCulled = false;
    ctx.scene.add(this.pts);
    this.i = 0;
    this.r = rng('sparks');
    this.glow = new THREE.PointLight(0xffb866, 0, 14, 1.6);
    ctx.scene.add(this.glow);
    this.best = 0;
    try {
      this.best = +localStorage.getItem('best') || 0;
    } catch {}
  },
  begin(ctx, seed) {
    this.seed = seed ?? new Date().toISOString().slice(0, 10);
    this.round = new Round(this.seed);
    start(ctx.hero);
    const l = this.round.lights[0];
    ctx.cam.yaw = ctx.hero.yaw = Math.atan2(-l.x, -l.z);
    ctx.phase = 'play';
    ctx.bus.emit('begin');
  }, // the same day gives everybody the same way: results can be compared
  // what the tools ask for: keep these two in every game
  progress(ctx) {
    const R = this.round,
      l = R?.lights[0],
      h = ctx.hero.pos;
    return { key: String(R?.taken), left: l ? Math.hypot(l.x - h.x, l.z - h.z) : 0 };
  }, // key changes when something is achieved, left = metres to the present goal
  forceEnd(ctx, win) {
    if (win) this.round.taken = this.best + 5;
    this.round.life = 0.001;
  }, // ends the round the way it really ends
  burst(x, y, z, n) {
    for (let k = 0; k < n; k++) {
      const i = (this.i = (this.i + 1) % this.N),
        a = this.r() * 6.28,
        e = this.r() * 2 - 0.6;
      this.p.set([x, y, z], i * 3);
      this.v.set([Math.cos(a) * (1 + this.r() * 2), e * 2 + 1, Math.sin(a) * (1 + this.r() * 2)], i * 3);
      this.a[i] = 0.6 + this.r() * 0.6;
    }
  },
  update(ctx, dt) {
    const R = this.round,
      h = ctx.hero;
    if (R && ctx.phase === 'play') {
      R.step(dt, h.pos);
      for (const e of R.events.splice(0)) {
        if (e.type === 'take') this.burst(e.l.x, e.l.y, e.l.z, 26);
        if (e.type === 'over') {
          ctx.phase = 'over';
          this.record = R.taken > this.best;
          if (this.record) {
            this.best = R.taken;
            try {
              localStorage.setItem('best', this.best);
            } catch {}
          }
        }
        ctx.bus.emit(e.type, e);
      }
      ctx.env.hour = 17.6 + 2.7 * (1 - R.life / T.life);
    } // the light in the sky is the clock
    this.orbs.forEach((o, i) => {
      const l = R?.lights[i];
      o.visible = !!l;
      if (l) {
        o.position.set(l.x, l.y + Math.sin(ctx.time * 2 + l.id) * 0.12, l.z);
        o.scale.setScalar(1 + Math.sin(ctx.time * 5 + l.id) * 0.06);
        if (!i) {
          this.glow.position.copy(o.position);
          this.glow.intensity = damp(this.glow.intensity, 10 + 30 * ctx.U.night.value, 4, dt);
        }
      }
    });
    for (let i = 0; i < this.N; i++)
      if (this.a[i] > 0) {
        this.a[i] = Math.max(0, this.a[i] - dt * 0.9);
        this.v[i * 3 + 1] -= dt * 2.5;
        for (let k = 0; k < 3; k++) this.p[i * 3 + k] += this.v[i * 3 + k] * dt;
      }
    this.pts.geometry.attributes.position.needsUpdate = this.pts.geometry.attributes.a.needsUpdate = true;
  },
};
