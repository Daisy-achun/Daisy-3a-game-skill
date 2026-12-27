// src/ -> one offline HTML file.   node build.js [--out dist/index.html] [--min 0]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
export const root = path.dirname(fileURLToPath(import.meta.url));
export async function build({ out = path.join(root, 'dist/index.html'), min = true } = {}) {
  const r = await esbuild
    .build({
      entryPoints: [path.join(root, 'src/main.js')],
      bundle: true,
      format: 'iife',
      write: false,
      minify: min,
      charset: 'ascii',
      legalComments: 'none',
      target: 'es2022',
      logLevel: 'silent',
    })
    .catch(e => {
      throw new Error(e.errors.map(x => `${x.location?.file}:${x.location?.line} ${x.text}`).join('\n'));
    });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); // a literal end tag inside the code would cut the page in two
  const html = fs.readFileSync(path.join(root, 'template.html'), 'utf8').replace('/*__JS__*/', () => js); // a function: "$&" in the code must stay as it is
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return { out, mb: +(html.length / 1048576).toFixed(2) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = {};
  process.argv.slice(2).forEach((s, i, v) => {
    if (s.startsWith('--')) a[s.slice(2)] = v[i + 1];
  });
  build({ out: a.out && path.resolve(a.out), min: a.min !== '0' }).then(
    r => console.log('built', r.out, r.mb + ' MB'),
    e => {
      console.error(e.message);
      process.exit(1);
    },
  );
}
