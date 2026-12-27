// The last gate before saying "finished". It cannot see beauty, it only catches what is skipped most often: example content left in, no design, no review, checks older than the code.
//   node tools/done.js
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { root } from '../build.js';
const at = f => path.join(root, f),
  read = f => (fs.existsSync(at(f)) ? fs.readFileSync(at(f), 'utf8') : ''),
  hash = f => createHash('sha1').update(read(f)).digest('hex'),
  walk = d => fs.readdirSync(at(d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name])),
  parts = ['hero', 'world', 'play', 'play/rules', 'ui', 'audio', 'lamps', 'plan'].map(f => `src/mods/${f}.js`).filter(f => fs.existsSync(at(f)));
if (process.argv.includes('--mark')) {
  fs.writeFileSync(at('.starter.json'), JSON.stringify(Object.fromEntries(parts.map(f => [f, hash(f)])), null, 1));
  process.exit(0);
}
const bad = [],
  first = JSON.parse(read('.starter.json') || '{}'),
  src = walk('src');
for (const f of parts) if (first[f] === hash(f)) bad.push(`${f} is still the example of the starter`);
for (const f of src) if (/EXAMPLE/.test(read(f))) bad.push(`${f} still says EXAMPLE`);
if (/游戏名/.test(read('template.html') + read('src/mods/ui.js'))) bad.push('the name of the game is not filled in');
if (/^# 底座说明/.test(read('README.md'))) bad.push('README.md is still about the starter');
if (read('docs/DESIGN.md').length < 500) bad.push('docs/DESIGN.md: no design (one sentence, core action, three moments, plan, colours, why again)');
const review = read('docs/REVIEW.md'),
  rounds = new Set([...review.matchAll(/第\s*(\d+)\s*轮/g)].map(m => m[1])).size,
  scores = [...review.matchAll(/(\d+)\s*\/\s*20/g)].map(m => +m[1]);
if (rounds < 2 || scores.length < 4) bad.push(`docs/REVIEW.md: ${rounds} rounds and ${scores.length} scores "x/20" found, needed are two rounds with landscape and portrait each`);
const newest = Math.max(...src.map(f => fs.statSync(at(f)).mtimeMs), fs.statSync(at('template.html')).mtimeMs);
for (const f of ['out/check_sheet.jpg', 'out/screens.jpg', 'dist/index.html']) if (!fs.existsSync(at(f)) || fs.statSync(at(f)).mtimeMs < newest) bad.push(`${f} is missing or older than the code: run node tools/check.js again and look at it`);
if (bad.length) console.log('NOT FINISHED\n' + bad.map(b => ' - ' + b).join('\n'));
else console.log(`NOTHING SKIPPED. Last scores: ${scores.slice(-2).join('/20, ')}/20${Math.min(...scores.slice(-2)) < 18 ? '  below 18: say so to the user, do not call the pictures passed' : ''}`);
process.exit(bad.length ? 1 : 0);
