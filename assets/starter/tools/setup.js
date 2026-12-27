// Gets the machine ready: is there a browser the tools can drive? If not, installs Playwright and Chromium for this project. Needs the network once.   node tools/setup.js [--check]
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { root } from '../build.js';
const req = createRequire(import.meta.url),
  only = process.argv.includes('--check'),
  sh = c => execSync(c, { cwd: root, stdio: 'inherit' });
let has = false;
for (const f of [() => req.resolve('playwright'), () => req.resolve(path.join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright'))])
  try {
    f();
    has = true;
    break;
  } catch {}
if (!has && !only) sh('npm i -D playwright@1 --no-audit --no-fund --loglevel=error');
const test = () => {
  try {
    execSync('node tools/shot.js --sim 0.2 --out out/setup.png', { cwd: root, stdio: 'pipe', timeout: 110000 });
    return '';
  } catch (e) {
    return String(e.stdout ?? '') + String(e.stderr ?? e.message);
  }
};
let why = test();
if (why && !only && /Executable doesn't exist/.test(why)) {
  sh('npx playwright install chromium');
  why = test();
}
console.log(why ? 'NOT READY\n' + why.slice(0, 900) : 'READY: the tools can take pictures. Open out/setup.png to be sure that you can see pictures too.');
process.exit(why ? 3 : 0);
