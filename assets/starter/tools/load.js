// Seconds until the title stands, with the processor slowed down (4 = about a mid-range phone). The graphics card here is software: judge the processor's share, never quote frames per second from this machine.
import fs from 'node:fs';
import path from 'node:path';
import { root } from '../build.js';
import { args, open } from './lib.js';
const a = args(),
  slow = +(a.slow ?? 4),
  html = path.join(root, 'dist/index.html');
if (!fs.existsSync(html)) throw new Error('run node build.js first');
const s = await open({
    size: '844x390',
    quality: 1,
    dbg: false,
    html,
    before: async p => {
      const c = await p.context().newCDPSession(p);
      await c.send('Emulation.setCPUThrottlingRate', { rate: slow });
    },
  }),
  t = await s.p.evaluate('window.__times');
console.log(`${(fs.statSync(html).size / 1048576).toFixed(2)} MB, processor slowed x${slow}: title after ${(t.ready / 1000).toFixed(1)} s`);
console.log(
  'slowest:',
  Object.entries(t.jobs)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 8)
    .map(([k, v]) => `${k} ${Math.round(v)} ms`)
    .join(', '),
);
await s.close();
process.exit(t.ready > 10000 ? 1 : 0);
