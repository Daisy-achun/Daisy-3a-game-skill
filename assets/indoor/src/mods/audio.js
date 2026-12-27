// Everything is synthesised. The player makes the music: every lamp plays the next note. While current flows a hum climbs with the filament, so the moment can be heard too.
const TUNE = [-5, 2, 0, 7, 5, 9, 7, 2, -3, 5, 4, 12];
const hz = n => 261.6 * 2 ** (n / 12);
export default {
  name: 'audio',
  init(ctx) {
    const { bus } = ctx;
    this.n = 0;
    ctx.audio = this;
    for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, () => this.unlock(), { passive: true }); // phones allow sound only from inside a touch
    bus.on('step', e => this.puff(1500, 0.045, 0.05 * e.k));
    bus.on('plug', () => this.puff(2600, 0.05, 0.16));
    bus.on('begin', () => {
      this.n = 0;
    });
    bus.on('early', () => {
      this.puff(500, 0.22, 0.12);
    });
    bus.on('trip', () => {
      this.puff(3800, 0.3, 0.3);
      this.puff(160, 0.5, 0.35);
      this.n = 0;
    });
    bus.on('take', e => {
      if (e.l.core) return [-17, -5, 2, 7, 11, 14, 19].forEach((k, i) => this.bell(k, 0.15, i * 0.28));
      const t = TUNE[this.n++ % TUNE.length];
      this.bell(t, e.perfect ? 0.17 : 0.1);
      if (e.perfect) this.bell(t + 12, 0.05, 0.07);
      if (e.chain > 3) this.bell(t - 12, 0.09);
      if (e.chain > 7) this.bell(t + 7, 0.05, 0.14);
    });
    bus.on('over', e => e.win || [2, -3, -10].forEach((k, i) => this.bell(k, 0.12, i * 0.3)));
  },
  unlock() {
    if (!this.ac) {
      const A = window.AudioContext ?? window.webkitAudioContext;
      if (!A) return;
      this.build(new A());
    }
    if (this.ac.state !== 'running') this.ac.resume?.();
  },
  build(ac) {
    this.ac = ac;
    const out = ac.createDynamicsCompressor(),
      g = (this.out = ac.createGain());
    g.gain.value = 0.7;
    g.connect(out).connect(ac.destination);
    const n = ac.sampleRate * 2,
      b = (this.noise = ac.createBuffer(1, n, ac.sampleRate)),
      d = b.getChannelData(0);
    let s = 1;
    for (let i = 0; i < n; i++) {
      s = (s * 16807) % 2147483647;
      d[i] = s / 1073741823 - 1;
    }
    const w = ac.createBufferSource(),
      f = (this.windF = ac.createBiquadFilter()),
      v = (this.windV = ac.createGain());
    w.buffer = b;
    w.loop = true;
    f.type = 'bandpass';
    f.Q.value = 0.6;
    f.frequency.value = 400;
    v.gain.value = 0.03;
    w.connect(f).connect(v).connect(g);
    w.start();
    const o = (this.hum = ac.createOscillator()),
      q = ac.createBiquadFilter(),
      z = (this.humV = ac.createGain());
    o.type = 'sawtooth';
    q.type = 'lowpass';
    q.frequency.value = 900;
    z.gain.value = 0;
    o.connect(q).connect(z).connect(g);
    o.start();
  },
  puff(freq, len, vol) {
    const a = this.ac;
    if (!a) return;
    const s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain(),
      t = a.currentTime;
    s.buffer = this.noise;
    f.type = 'lowpass';
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, (this.k = ((this.k ?? 0) + 0.37) % 1.5), len + 0.02);
  },
  bell(note, vol, wait = 0) {
    const a = this.ac;
    if (!a) return;
    const t = a.currentTime + wait;
    for (const [m, k, l] of [
      [1, 1, 1.5],
      [2.01, 0.35, 0.9],
      [3.98, 0.14, 0.4],
    ]) {
      const o = a.createOscillator(),
        g = a.createGain();
      o.frequency.value = hz(note) * m;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * k, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + l);
      o.connect(g).connect(this.out);
      o.start(t);
      o.stop(t + l + 0.05);
    }
  },
  update(ctx) {
    if (!this.ac) return;
    const R = ctx.play.round,
      c = R?.cur ? R.c : 0,
      t = this.ac.currentTime;
    this.windV.gain.setTargetAtTime(0.018, t, 0.2);
    this.windF.frequency.setTargetAtTime(170 + 50 * Math.sin(ctx.time * 0.3), t, 0.3);
    this.humV.gain.setTargetAtTime(c ? 0.02 + c * 0.05 : 0, t, 0.03);
    this.hum.frequency.setTargetAtTime(65 + c * c * 260, t, 0.02);
  },
};
