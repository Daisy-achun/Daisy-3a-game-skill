// Opens the game in a real browser. At most two browsers at a time on one machine: software rendering is slow, five at once are slower than two after two.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { build, root } from '../build.js';
const req = createRequire(import.meta.url);
// Playwright from this project, else from the machine. GAME_BROWSER=/path/to/chrome uses a browser that is already installed.
export const playwright = () => {
  for (const get of [() => req('playwright'), () => req('playwright-core'), () => req(path.join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright'))])
    try {
      return get();
    } catch {}
  console.error('NO BROWSER TOOL. Run: node tools/setup.js');
  process.exit(3);
};
const installed = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
export async function launch() {
  const { chromium } = playwright(),
    own = chromium.executablePath(),
    exe = process.env.GAME_BROWSER ?? (fs.existsSync(own) ? null : installed.find(f => fs.existsSync(f))),
    o = { args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'], timeout: 40000 };
  if (exe) o.executablePath = exe;
  try {
    return await chromium.launch(o);
  } catch (e) {
    console.error('BROWSER DID NOT START. Two usual reasons: none is installed (run: node tools/setup.js), or the agent sandbox forbids it (run this same command again outside the sandbox, with approval).\n' + String(e.message).slice(0, 700));
    process.exit(3);
  }
}
export const args = () => {
  const a = {},
    v = process.argv.slice(2);
  v.forEach((s, i) => {
    if (s.startsWith('--')) a[s.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : '1';
  });
  return a;
};
const writable = d => {
  try {
    fs.mkdirSync(d, { recursive: true });
    fs.accessSync(d, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
};
const dir = [path.join(os.tmpdir(), 'game-browser-queue'), path.join(root, 'out/.queue')].find(writable), // none writable: no queue, never wait for ever
  alive = p => {
    try {
      process.kill(p, 0);
      return true;
    } catch (e) {
      return e.code === 'EPERM'; // it lives, but a sandbox hides it
    }
  };
async function turn(n = 2) {
  if (!dir) return () => {};
  for (;;) {
    for (let i = 0; i < n; i++) {
      const f = path.join(dir, 'b' + i);
      try {
        fs.writeFileSync(f, String(process.pid), { flag: 'wx' });
        const free = () => {
          try {
            if (fs.readFileSync(f, 'utf8') === String(process.pid)) fs.unlinkSync(f);
          } catch {}
        };
        process.on('exit', free);
        return free;
      } catch {
        try {
          if (!alive(+fs.readFileSync(f, 'utf8')) || Date.now() - fs.statSync(f).mtimeMs > 300000) fs.unlinkSync(f); // gone, or five minutes old: in a sandbox process numbers repeat
        } catch {}
      }
    }
    await new Promise(r => setTimeout(r, 300));
  }
}
// dbg: the page does not run by itself, tests step it. That makes every picture repeatable.
export async function open({ size = '960x540', dpr = 1, quality = 1, dbg = true, touch = false, html = null, min = false, before = null } = {}) {
  const free = await turn(),
    file = html ?? path.join(root, `dist/.tmp-${process.pid}.html`);
  if (!html) await build({ out: file, min });
  const body = fs.readFileSync(file, 'utf8');
  const [width, height] = size.split('x').map(Number),
    b = await launch(),
    c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: +dpr, hasTouch: touch, isMobile: touch }),
    p = await c.newPage(),
    errors = [];
  p.on('pageerror', e => errors.push(String(e.stack ?? e).slice(0, 600)));
  p.on('console', m => {
    if (m.type() === 'error' || /THREE\.WebGLProgram|Shader Error/.test(m.text())) errors.push(m.text().slice(0, 900));
  });
  const outside = [];
  p.on('request', q => {
    if (!/^(http:\/\/game\.test\/|data:|blob:)/.test(q.url())) outside.push(q.url());
  });
  await c.route('http://game.test/**', q => (new URL(q.request().url()).pathname === '/' ? q.fulfill({ contentType: 'text/html; charset=utf-8', body }) : q.fulfill({ status: 204 }))); // no server, no port: works in a sandbox without network
  await before?.(p);
  await p.goto(`http://game.test/?quality=${quality}${dbg ? '&dbg' : ''}`);
  await p.waitForFunction('window.__ready || window.__err', null, { timeout: 120000 });
  return {
    p,
    b,
    c,
    errors,
    outside,
    async close() {
      await b.close();
      free();
      if (!html) fs.rmSync(file, { force: true });
    },
  };
}
export const save = (file, url) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
};
export async function sheet(b, urls, file, { cols = 4, width = 1600, names = [] } = {}) {
  const d = await b.newPage({ viewport: { width, height: 800 } });
  await d.setContent(
    `<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;background:#222;font:13px sans-serif;color:#fff">${urls.map((u, i) => `<div style="position:relative"><img style="width:100%;display:block" src="${u}"><b style="position:absolute;left:4px;top:2px;text-shadow:0 0 3px #000">${names[i] ?? i}</b></div>`).join('')}</body>`,
  );
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await d.locator('body').screenshot({ path: file });
  await d.close();
}
export const mulberry = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
