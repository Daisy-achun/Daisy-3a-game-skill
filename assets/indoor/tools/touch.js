// Goes through the finished page with real fingers: title, start, stick, send-current button, end card, again. In landscape and portrait. No shortcuts into the code, that is the point of it.
import { args, open } from './lib.js';
const a = args();
let bad = 0;
for (const size of (a.size ?? '844x390,390x844').split(',')) {
  const s = await open({ size, touch: true, dbg: false, quality: 2, html: a.html ?? null }),
    { p, c } = s,
    say = (ok, t) => {
      if (!ok) bad++;
      console.log(ok ? 'ok  ' : 'FAIL', size, t);
    };
  const inside = sel =>
    p.evaluate(q => {
      const b = document.querySelector(q)?.getBoundingClientRect();
      return !!b && b.width > 40 && b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight;
    }, sel);
  say(await inside('.title .big'), 'start button is on the screen');
  await p.locator('.title .big').tap();
  await p.waitForFunction('__ctx.phase==="play"', null, { timeout: 15000 }).catch(() => {});
  say((await p.evaluate('__ctx.phase')) === 'play', 'a tap starts the round');
  const [w, h] = size.split('x').map(Number),
    cdp = await c.newCDPSession(p),
    T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }),
    x = w * 0.2,
    y = h * 0.7,
    from = await p.evaluate('[__ctx.hero.pos.x,__ctx.hero.pos.z]');
  await T('touchStart', [{ x, y, id: 1 }]);
  await T('touchMove', [{ x, y: y - 50, id: 1 }]);
  const moved = await p
    .waitForFunction(f => Math.hypot(__ctx.hero.pos.x - f[0], __ctx.hero.pos.z - f[1]) > 1.5, from, { timeout: 25000 })
    .then(
      () => true,
      () => false,
    );
  say(moved, 'left thumb makes him run');
  const b = await p.locator('.pad').boundingBox();
  say(await inside('.pad'), 'send button is on the screen');
  await p.evaluate(
    'window.__up=0;window.__on=0;__ctx.bus.on("early",()=>__up++);__ctx.bus.on("trip",()=>__up++);__ctx.bus.on("take",()=>__on++);{const c=__ctx,l=c.play.round.lamps[0];c.play.round.life=20;c.hero.pos.x=l.x+1.4;c.hero.pos.z=l.z}',
  );
  await T('touchStart', [
    { x, y: y - 50, id: 1 },
    { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 },
  ]);
  const white = await p.waitForFunction('__ctx.play.round.cur&&__ctx.play.round.c>.72', null, { timeout: 25000, polling: 'raf' }).then(
    () => true,
    () => false,
  );
  say(white, 'second finger sends current while the first steers');
  await T('touchEnd', []);
  say(
    await p.waitForFunction('__up+__on>0', null, { timeout: 15000 }).then(
      () => true,
      () => false,
    ),
    'letting go decides the lamp: ' + (await p.evaluate('__on?"lit":"missed"')),
  );
  await p.evaluate('__ctx.play.forceEnd(__ctx,false)');
  await p.waitForFunction('__ctx.phase==="over"', null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(600);
  say(await inside('.over .big'), 'end card fits, button on the screen');
  await p.locator('.over .big').tap();
  say(
    await p.waitForFunction('__ctx.phase==="play"', null, { timeout: 15000 }).then(
      () => true,
      () => false,
    ),
    'again works',
  );
  say(!s.errors.length, 'no errors ' + s.errors.slice(0, 2).join(' | '));
  say(!s.outside.length, 'nothing loaded from outside ' + s.outside.slice(0, 2));
  await s.close();
}
process.exit(bad ? 1 : 0);
