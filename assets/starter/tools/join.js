// node tools/join.js out/all.jpg out/a.png out/b.png ...    several pictures in one sheet: one look instead of many.  C=3 sets the columns
import fs from 'node:fs';
import { launch, sheet } from './lib.js';
const [out, ...n] = process.argv.slice(2),
  b = await launch();
await sheet(
  b,
  n.map(x => `data:image/${x.endsWith('.png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(x).toString('base64')),
  out,
  { cols: +(process.env.C ?? 2), width: 1500, names: n },
);
await b.close();
