// EXAMPLE SCREENS, replace the words. Title, what is on screen during play, and the end card with one button: again.
export default {
  name: 'ui',
  init(ctx) {
    const ui = document.getElementById('ui'),
      css = document.createElement('style');
    css.textContent = `
#ui .mid{position:absolute;inset:0;display:grid;place-content:center end;justify-items:center;gap:14px;text-align:center;padding:20px 12vw 20px 20px;transition:opacity .4s}@media(max-aspect-ratio:1/1){#ui .mid{place-content:end center;padding:20px 20px 9vh}}#ui h1{font-size:clamp(34px,9vmin,64px);font-weight:600;letter-spacing:.08em}#ui .big{font-size:18px;padding:12px 34px;border-radius:30px;background:#c4583aee}#ui .off{opacity:0;pointer-events:none!important}#ui .off *{pointer-events:none!important}
#ui .hud{position:absolute;left:0;right:0;top:max(12px,env(safe-area-inset-top));text-align:center;transition:opacity .4s}#ui .life{width:min(220px,46vw);height:6px;border-radius:3px;background:#0005;margin:0 auto 4px;overflow:hidden}#ui .life i{display:block;height:100%;background:#ffc46b;transform-origin:left}#ui .n{font-size:26px;font-variant-numeric:tabular-nums}#ui .hint{position:absolute;left:0;right:0;bottom:16%;text-align:center;font-size:18px;transition:opacity .5s}
#ui .pad{position:absolute;right:max(24px,env(safe-area-inset-right));bottom:max(28px,env(safe-area-inset-bottom));width:84px;height:84px;border-radius:50%;background:#fff3;border:2px solid #fff8!important}#ui .stick{position:fixed;width:112px;height:112px;margin:-56px;border-radius:50%;border:2px solid #fff6;display:none}#ui .stick i{position:absolute;left:31px;top:31px;width:46px;height:46px;border-radius:50%;background:#fff7}`;
    document.head.append(css);
    ui.innerHTML = `<div class="hud off"><div class="life"><i></i></div><div class="n"></div></div><div class="hint off"></div><div class="mid title"><h1>游戏名</h1><p>天黑以前，把光找回来</p><button class="big">开始</button></div><div class="mid over off"><p class="why"></p><h1 class="sum"></h1><p class="next"></p><button class="big">再来一次</button></div><button class="pad off">跳</button><div class="stick"><i></i></div>`;
    const $ = (this.$ = s => ui.querySelector(s));
    this.set = (s, on) => $(s).classList.toggle('off', !on);
    for (const b of ui.querySelectorAll('.big')) b.addEventListener('click', () => ctx.play.begin(ctx));
    const p = $('.pad');
    p.addEventListener('pointerdown', e => {
      ctx.input.press('jump');
      p.setPointerCapture(e.pointerId);
    });
    for (const k of ['pointerup', 'pointercancel']) p.addEventListener(k, () => ctx.input.release('jump'));
    this.did = {};
    ctx.bus.on('begin', () => {
      this.set('.title', false);
      this.set('.over', false);
      this.set('.hud', true);
    });
    ctx.bus.on('over', e => {
      const b = ctx.play.best;
      $('.why').textContent = e.best < 4 ? '光断得太早：先看准下一盏再跑' : '天黑追上来了';
      $('.sum').textContent = `${e.taken} 盏光`;
      $('.next').textContent = ctx.play.record ? '新的最好成绩' : `离最好成绩还差 ${b - e.taken + 1} 盏`;
      this.set('.over', true);
    });
  },
  hint(ctx) {
    const d = this.did,
      h = ctx.hero,
      t = ctx.input.touch;
    if (ctx.phase !== 'play') return '';
    if (h.speed > 4) d.run = (d.run ?? 0) + 1;
    if (h.mode === 'glide') d.glide = (d.glide ?? 0) + 1;
    if (!(d.run > 40)) return t ? '左边拖动，朝光跑' : 'WASD 跑，拖动鼠标看四周';
    if (!(d.glide > 30)) return t ? '按「跳」，在空中按住不放' : '空格起跳，在空中按住不放';
    return '';
  }, // a hint stays until the hand has really done it
  late(ctx) {
    const { $ } = this,
      R = ctx.play.round,
      S = ctx.input.stick,
      s = $('.stick');
    if (R) {
      $('.life i').style.transform = `scaleX(${(R.life / ctx.play.full).toFixed(3)})`;
      const n = `${R.taken}${R.chain > 1 ? '  ·  连 ' + R.chain : ''}`;
      if (n !== this.last) $('.n').textContent = this.last = n;
    }
    const h = this.hint(ctx);
    if (h && h !== this.h) $('.hint').textContent = h;
    if (h !== this.h) this.set('.hint', !!(this.h = h));
    this.set('.pad', ctx.input.touch && ctx.phase === 'play');
    s.style.display = S.on ? 'block' : 'none';
    if (S.on) {
      s.style.left = S.x0 + 'px';
      s.style.top = S.y0 + 'px';
      s.firstChild.style.transform = `translate(${S.x * 40}px,${S.y * 40}px)`;
    }
  },
};
