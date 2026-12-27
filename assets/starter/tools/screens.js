// The words on top of the picture: title, playing, lost, won, in both directions. shot.js and moments.js save only the canvas and never show these.   node tools/screens.js -> out/screens.jpg
import { args, open, sheet } from './lib.js';
const a = args(),
  pics = [],
  names = [];
let bad = 0;
for (const size of ['844x390', '390x844']) {
  const s = await open({ size, touch: true, quality: 1 }),
    snap = async n => {
      await s.p.waitForTimeout(/won|lost/.test(n) ? 1700 : 700);
      pics.push('data:image/png;base64,' + (await s.p.screenshot()).toString('base64'));
      names.push(size + ' ' + n);
    },
    go = js => s.p.evaluate(js);
  await s.p.waitForTimeout(1000);
  await go('__g.sim(2);__g.draw()');
  await snap('title');
  await go("__ctx.play.begin(__ctx,'a');__g.sim(1);__g.draw()");
  await snap('play');
  for (const win of [false, true]) {
    await go(`__ctx.play.begin(__ctx,'a');__g.sim(.5);__ctx.play.forceEnd(__ctx,${win});__g.sim(4);__g.draw()`);
    await snap(win ? 'won' : 'lost');
  }
  if (size === '390x844') await sheet(s.b, pics, a.out ?? 'out/screens.jpg', { names, cols: 4, width: 1800 });
  if (s.errors.length) {
    bad++;
    console.log('ERRORS', s.errors.slice(0, 3).join('\n'));
  }
  await s.close();
}
console.log('out/screens.jpg: read it. Do words cover the hero? Does the end say why?');
process.exit(bad ? 1 : 0);
