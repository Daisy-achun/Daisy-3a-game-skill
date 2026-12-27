// EXAMPLE SOUND, replace the tune. Everything is synthesised. The player makes the music: every light plays the next note, a longer chain adds voices.
const TUNE = [0, 4, 7, 9, 7, 12, 9, 7, 4, 2, 4, 7];
const hz = n => 261.6 * 2 ** (n / 12);
export default {
  name: 'audio',
  init(ctx) {
    const { bus } = ctx;
    this.n = 0;
    ctx.audio = this;
    for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, () => this.unlock(), { passive: true }); // phones allow sound only from inside a touch
    bus.on('step', e => this.puff(900, 0.05, 0.035 * e.k));
    bus.on('jump', () => this.puff(500, 0.14, 0.09));
    bus.on('land', e => this.puff(220, 0.16, Math.min(0.22, 0.02 * e.k)));
    bus.on('begin', () => {
      this.n = 0;
    });
    bus.on('break', () => {
      this.n = 0;
    });
    bus.on('take', e => {
      const t = TUNE[this.n++ % TUNE.length];
      this.bell(t, 0.16);
      if (e.chain > 3) this.bell(t - 12, 0.09);
      if (e.chain > 6) this.bell(t + 7, 0.06, 0.09);
    });
    bus.on('over', () => [7, 4, 0].forEach((k, i) => this.bell(k, 0.12, i * 0.24)));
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
    const v = ctx.hero.speed,
      t = this.ac.currentTime;
    this.windV.gain.setTargetAtTime(0.02 + v * 0.007, t, 0.2);
    this.windF.frequency.setTargetAtTime(320 + v * 70, t, 0.2);
  },
};
