// Everything that can be checked without a person, side by side.  node tools/check.js     Prints a table; "not tested" is part of the answer.
import { spawn } from 'node:child_process';
import { build, root } from '../build.js';
import path from 'node:path';
await build();
const html = path.join(root, 'dist/index.html'),
  run = (name, ...c) =>
    new Promise(r => {
      let o = '';
      const p = spawn('node', c, { cwd: root });
      p.stdout.on('data', d => (o += d));
      p.stderr.on('data', d => (o += d));
      p.on('close', k => r({ name, ok: k === 0, o }));
    });
const R = await Promise.all([
  run('rules and difficulty', 'tools/balance.js'),
  run('touch, both ways round', 'tools/touch.js', '--html', html),
  run('loading, slow processor', 'tools/load.js'),
  run('20 pictures by lot', 'tools/moments.js', '--seed', String(Date.now() % 100000), '--out', 'out/check'),
  run('hero in the picture', 'tools/subject.js'),
  run('words on the screen', 'tools/screens.js'),
]);
for (const r of R)
  console.log(
    `\n${r.ok ? 'PASSED' : 'FAILED'}  ${r.name}\n${r.o
      .trim()
      .split('\n')
      .map(l => '    ' + l)
      .join('\n')}`,
  );
console.log(
  '\nNOT TESTED here: real phone, real graphics card and its frame rate, how it sounds, whether people enjoy it. Pictures: judge out/check_sheet.jpg and out/screens.jpg by eye.',
);
process.exit(R.every(r => r.ok) ? 0 : 1);
