// Shows what play/rules.js decided: sparks, how awake the station is, start and end of a round.
import * as THREE from 'three';
import { Round, T } from './play/rules.js';
import { start } from './controller.js';
import { rng, damp } from '../core/rng.js';
export default {
  name: 'play',
  say: '正在合上电闸',
  init(ctx) {
    ctx.play = this;
    this.full = T.life;
    const N = (this.N = 220),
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
        uniforms: { px: { value: 1 } },
        vertexShader:
          'attribute float a; varying float k; uniform float px; void main(){ k=a; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=a*.09*px/max(-m.z,.5); }',
        fragmentShader:
          'varying float k; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(4.,2.,.7)*smoothstep(.5,0.,d)*k,1.); }',
      }),
    );
    this.pts.frustumCulled = false;
    ctx.scene.add(this.pts);
    this.i = 0;
    this.r = rng('sparks');
    this.wake = 0;
    this.best = { taken: 0, score: 0 };
    try {
      this.best = JSON.parse(localStorage.getItem('best')) ?? this.best;
    } catch {}
  },
  begin(ctx, seed) {
    this.seed = seed ?? new Date().toISOString().slice(0, 10);
    this.round = new Round(this.seed);
    start(ctx.hero);
    const l = this.round.next(ctx.hero.pos);
    ctx.cam.yaw = ctx.hero.yaw = Math.atan2(-(l.x - ctx.hero.pos.x), -(l.z - ctx.hero.pos.z));
    ctx.cam.pitch = -0.12;
    this.wake = 0;
    this.a.fill(0);
    ctx.phase = 'play';
    ctx.bus.emit('begin');
  }, // the same day gives everybody the same lamps: results can be compared
  // what the tools ask for: keep these two in every game
  progress(ctx) {
    const R = this.round,
      q = R?.next(ctx.hero.pos);
    return { key: `${R?.taken}${R?.cur ? ' sending' : ''} ${q?.id}`, left: q ? ctx.world.path(ctx.hero.pos, q) : 0 };
  }, // key changes when something is achieved, left = metres to the present goal
  forceEnd(ctx, win) {
    const R = this.round;
    if (win) {
      R.lamps.forEach(l => (l.on = true));
      R.taken = 24;
      R.perfects = 19;
      R.end(true);
    } else R.life = 0.001;
  }, // ends the round the way it really ends
  score: R => R.taken * 10 + R.perfects * 5 + (R.win ? 100 + Math.round(R.life * 5) : 0),
  burst(l, n, k = 1) {
    const y = l.core ? 6.2 : l.y - 0.1;
    for (let q = 0; q < n; q++) {
      const i = (this.i = (this.i + 1) % this.N),
        a = this.r() * 6.28,
        s = k * (0.5 + this.r() * 1.8);
      this.p.set([l.x, y, l.z], i * 3);
      this.v.set([Math.cos(a) * s, this.r() * 2.2 * k, Math.sin(a) * s], i * 3);
      this.a[i] = 0.5 + this.r() * 0.6;
    }
  },
  update(ctx, dt) {
    const R = this.round,
      h = ctx.hero,
      b = ctx.input.act;
    if (R && ctx.phase === 'play') {
      R.step(dt, h.pos, { hit: b.hit, held: b.down });
      for (const e of R.events.splice(0)) {
        if (e.type === 'take') this.burst(e.l, e.perfect ? 40 : 14, e.l.core ? 2.4 : 1);
        if (e.type === 'trip') this.burst(e.l, 60, 1.6);
        if (e.type === 'over') {
          ctx.phase = 'over';
          ctx.cam.end = 0;
          const s = this.score(R);
          this.old = this.best;
          this.record = s > this.best.score;
          if (this.record) {
            this.best = { taken: R.taken, score: s };
            try {
              localStorage.setItem('best', JSON.stringify(this.best));
            } catch {}
          }
        }
        ctx.bus.emit(e.type, e);
      }
    }
    if (R) this.wake = damp(this.wake, R.win ? 1 : (R.taken / 24) * 0.85, 1.2, dt);
    ctx.env.hour = this.wake * 12;
    this.pts.material.uniforms.px.value = ctx.renderer.domElement.height;
    for (let i = 0; i < this.N; i++)
      if (this.a[i] > 0) {
        this.a[i] = Math.max(0, this.a[i] - dt * 0.8);
        this.v[i * 3 + 1] -= dt * 6;
        for (let k = 0; k < 3; k++) this.p[i * 3 + k] += this.v[i * 3 + k] * dt;
        if (this.p[i * 3 + 1] < 0.03) {
          this.p[i * 3 + 1] = 0.03;
          this.v[i * 3 + 1] *= -0.45;
        }
      }
    this.pts.geometry.attributes.position.needsUpdate = this.pts.geometry.attributes.a.needsUpdate = true;
  },
};
