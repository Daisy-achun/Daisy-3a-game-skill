// Title, what is on screen during play, and the end card with one button: again.
export default {
  name: 'ui',
  init(ctx) {
    const ui = document.getElementById('ui'),
      css = document.createElement('style');
    css.textContent = `
#ui .mid{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;text-align:center;padding:20px;transition:opacity .4s}@media (orientation:landscape){#ui .mid{place-content:center end;padding-right:max(9vw,env(safe-area-inset-right));background:linear-gradient(90deg,#0b162600 45%,#0b1626aa)}}@media (orientation:portrait){#ui .mid{place-content:end center;padding-bottom:max(5vh,env(safe-area-inset-bottom));gap:9px;background:linear-gradient(#0b162600 62%,#0b1626cc)}}#ui h1{font-size:clamp(34px,9vmin,64px);font-weight:600;letter-spacing:.08em}#ui .big{font-size:18px;padding:12px 34px;border-radius:30px;background:#c8642eee}#ui .off{opacity:0;pointer-events:none!important}#ui .off *{pointer-events:none!important}
#ui .hud{position:absolute;left:0;right:0;top:max(12px,env(safe-area-inset-top));text-align:center;transition:opacity .4s}#ui .life{width:min(220px,46vw);height:6px;border-radius:3px;background:#0005;margin:0 auto 4px;overflow:hidden}#ui .life i{display:block;height:100%;background:#8fe3cf;transform-origin:left}#ui .n{font-size:26px;font-variant-numeric:tabular-nums}#ui .hint{position:absolute;left:0;right:0;bottom:16%;text-align:center;font-size:18px;transition:opacity .5s}
#ui .pad{position:absolute;right:max(24px,env(safe-area-inset-right));bottom:max(28px,env(safe-area-inset-bottom));width:84px;height:84px;border-radius:50%;background:#fff3;border:2px solid #fff8!important}#ui .stick{position:fixed;width:112px;height:112px;margin:-56px;border-radius:50%;border:2px solid #fff6;display:none}#ui .stick i{position:absolute;left:31px;top:31px;width:46px;height:46px;border-radius:50%;background:#fff7}`;
    document.head.append(css);
    ui.innerHTML = `<div class="hud off"><div class="life"><i></i></div><div class="n"></div></div><div class="hint off"></div><div class="mid title"><h1>游戏名</h1><p>一台小巡检机，二十四盏灯，最后一点电</p><button class="big">开始</button></div><div class="mid over off"><p class="why"></p><h1 class="sum"></h1><p class="next"></p><button class="big">再点一次</button></div><button class="pad off">送电</button><div class="stick"><i></i></div>`;
    const $ = (this.$ = s => ui.querySelector(s));
    this.set = (s, on) => $(s).classList.toggle('off', !on);
    for (const b of ui.querySelectorAll('.big')) b.addEventListener('click', () => ctx.play.begin(ctx));
    const p = $('.pad');
    p.addEventListener('pointerdown', e => {
      ctx.input.press('act');
      p.setPointerCapture(e.pointerId);
    });
    for (const k of ['pointerup', 'pointercancel']) p.addEventListener(k, () => ctx.input.release('act'));
    this.did = {};
    ctx.bus.on('begin', () => {
      this.set('.title', false);
      this.set('.over', false);
      this.set('.hud', true);
      this.wait = 0;
      this.say = '';
    });
    const tell = (t, sec = 1.4) => {
      this.say = t;
      this.till = ctx.time + sec;
    };
    ctx.bus.on('early', () => tell('松早了，等灯丝变白'));
    ctx.bus.on('trip', () => tell('跳闸了，再早一点松手'));
    ctx.bus.on('take', e => {
      this.did.lit = (this.did.lit ?? 0) + 1;
      if (e.perfect && !this.did.white) {
        this.did.white = 1;
        tell('正好！电流窜到了下一盏', 2.2);
      }
    });
    ctx.bus.on('over', () => {
      const P = ctx.play,
        R = P.round,
        left = 24 - R.taken;
      $('.why').textContent = R.win
        ? `全站亮起，用了 ${Math.round(R.t)} 秒`
        : R.trips > R.earlies
          ? '电用完了：跳闸太多，白了就松'
          : R.earlies > 1
            ? '电用完了：松早太多，再多等一下'
            : left
              ? '电用完了：先点近的，少走回头路'
              : '电用完了：主灯就在大厅正中';
      $('.sum').textContent = R.win ? `正中 ${R.perfects} 盏` : `点亮 ${R.taken} 盏`;
      const s = P.score(R);
      $('.next').textContent =
        !R.win && left ? `还差 ${left} 盏就能唤醒主灯` : P.record ? '新的最好成绩' : `离最好成绩还差 ${P.old.score - s + 1} 分`;
      setTimeout(() => ctx.phase === 'over' && this.set('.over', true), R.win && !ctx.dbg ? 6500 : 900);
    });
  },
  hint(ctx) {
    const d = this.did,
      h = ctx.hero,
      t = ctx.input.touch,
      R = ctx.play.round;
    if (ctx.phase !== 'play') return '';
    if (this.say && ctx.time < this.till) return this.say;
    if (h.speed > 3) d.run = (d.run ?? 0) + 1;
    if (!(d.run > 40) && !R.cur) return t ? '左边拖动，走到灯下' : 'WASD 走到灯下，拖动鼠标看四周';
    if (!(d.lit > 1)) return R.cur ? '灯丝变白，松手' : R.near(h.pos) ? (t ? '按住「送电」' : '按住空格送电') : '走近一盏没亮的灯';
    if (R.coreOpen && !R.cur) return '回大厅正中，接上主灯';
    return '';
  }, // a hint stays until the hand has really done it
  late(ctx) {
    const { $ } = this,
      R = ctx.play.round,
      S = ctx.input.stick,
      s = $('.stick');
    if (R) {
      $('.life i').style.transform = `scaleX(${(R.life / ctx.play.full).toFixed(3)})`;
      const n = `${R.taken} / 24${R.chain > 1 ? '  ·  连 ' + R.chain : ''}`;
      if (n !== this.last) $('.n').textContent = this.last = n;
    }
    const h = this.hint(ctx);
    if (h && h !== this.h) $('.hint').textContent = h;
    if (h !== this.h) this.set('.hint', !!(this.h = h));
    $('.pad').style.background = R?.cur ? (R.c > 0.7 ? '#ffe9c0cc' : '#ff7a3a66') : '';
    this.set('.hud', ctx.phase === 'play');
    this.set('.pad', ctx.input.touch && ctx.phase === 'play');
    s.style.display = S.on ? 'block' : 'none';
    if (S.on) {
      s.style.left = S.x0 + 'px';
      s.style.top = S.y0 + 'px';
      s.firstChild.style.transform = `translate(${S.x * 40}px,${S.y * 40}px)`;
    }
  },
};
