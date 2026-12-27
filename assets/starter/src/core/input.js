// Touch, mouse and keyboard boiled down to: move {x right, y forward}, look {dx, dy} this frame, buttons {down, hit, up}. script(t) drives everything in tests.
const btn = () => ({ down: false, hit: false, up: false, t: 0 }),
  NAMES = ['jump', 'act'];
export const input = {
  move: { x: 0, y: 0 },
  look: { dx: 0, dy: 0 },
  jump: btn(),
  act: btn(),
  touch: matchMedia('(pointer: coarse)').matches,
  enabled: true,
  script: null,
  stick: { on: false, x0: 0, y0: 0, x: 0, y: 0 },
  keys: new Set(),
  press(n) {
    const b = this[n];
    if (!b.down) {
      b.down = true;
      b.h = true;
    }
  },
  release(n) {
    const b = this[n];
    if (b.down) {
      b.down = false;
      b.u = true;
    }
  },
  init(el) {
    let sid = null,
      lid = null,
      lx = 0,
      ly = 0;
    const S = this.stick,
      R = 56,
      KEY = { Space: 'jump', KeyE: 'act' };
    el.addEventListener('pointerdown', e => {
      this.touch = e.pointerType === 'touch';
      if (this.touch && e.clientX < innerWidth * 0.45 && sid == null) {
        sid = e.pointerId;
        Object.assign(S, { on: true, x0: e.clientX, y0: e.clientY, x: 0, y: 0 });
      } else if (lid == null) {
        lid = e.pointerId;
        lx = e.clientX;
        ly = e.clientY;
      }
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId === sid) {
        const dx = e.clientX - S.x0,
          dy = e.clientY - S.y0,
          l = Math.max(R, Math.hypot(dx, dy));
        S.x = dx / l;
        S.y = dy / l;
      } else if (e.pointerId === lid) {
        const k = this.touch ? 0.006 : 0.004;
        this.look.dx -= (e.clientX - lx) * k;
        this.look.dy -= (e.clientY - ly) * k;
        lx = e.clientX;
        ly = e.clientY;
      }
    });
    const end = e => {
      if (e.pointerId === sid) {
        sid = null;
        S.on = false;
        S.x = S.y = 0;
      }
      if (e.pointerId === lid) lid = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    addEventListener('keydown', e => {
      this.keys.add(e.code);
      if (KEY[e.code] && !e.repeat) this.press(KEY[e.code]);
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => {
      this.keys.delete(e.code);
      if (KEY[e.code]) this.release(KEY[e.code]);
    });
    addEventListener('blur', () => {
      this.keys.clear();
      NAMES.forEach(n => this.release(n));
    });
  }, // or a key held while switching windows sticks for ever
  begin(dt, t) {
    const h = (...c) => (c.some(k => this.keys.has(k)) ? 1 : 0),
      m = this.move;
    let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + this.stick.x,
      y = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown') - this.stick.y;
    if (this.script) {
      const s = this.script(t) ?? {};
      x = s.x ?? 0;
      y = s.y ?? 0;
      this.look.dx = (s.look ?? 0) * dt;
      this.look.dy = 0;
      NAMES.forEach(n => (s[n] ? this.press(n) : this.release(n)));
    }
    const l = Math.hypot(x, y);
    if (!this.enabled || l < 0.12) x = y = 0;
    else if (l > 1) {
      x /= l;
      y /= l;
    }
    m.x = x;
    m.y = y;
    for (const n of NAMES) {
      const b = this[n];
      b.hit = !!b.h && this.enabled;
      b.up = !!b.u;
      b.h = b.u = false;
      b.t = b.down ? b.t + dt : 0;
    }
  },
  end() {
    this.look.dx = this.look.dy = 0;
  },
};
