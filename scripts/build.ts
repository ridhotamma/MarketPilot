/**
 * Production frontend build using Bun's native bundler.
 * Entry: src/web/index.html → output: dist/web (HTML, JS, CSS, fonts, favicon)
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outdir = path.join(root, 'dist', 'web');

rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });

const result = await Bun.build({
  entrypoints: [path.join(root, 'src', 'web', 'index.html')],
  outdir,
  target: 'browser',
  minify: true,
  sourcemap: 'none',
  publicPath: '/',
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// Use absolute asset URLs so deep links like /reports/<id> resolve correctly.
const indexFile = path.join(outdir, 'index.html');
if (existsSync(indexFile)) {
  const html = readFileSync(indexFile, 'utf8')
    .replace(/(href|src)="\.\//g, '$1="/')
    .replace(/(href|src)="\/\//g, '$1="/');
  writeFileSync(indexFile, html);
}

console.log(`Built ${result.outputs.length} files into dist/web`);
for (const out of result.outputs) {
  const rel = path.relative(outdir, out.path);
  const size = existsSync(out.path) ? statSync(out.path).size : 0;
  console.log(`  ${rel.padEnd(56)} ${(size / 1024).toFixed(1)} KB`);
}
