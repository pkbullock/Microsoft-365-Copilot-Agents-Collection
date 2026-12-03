import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';

const result = await build({
  entryPoints: ['preview-src/main.tsx'],
  bundle: true,
  minify: true,
  write: false,
  platform: 'browser',
  target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"' }
});
const shell = await readFile('preview-src/shell.html', 'utf8');
await mkdir('preview', { recursive: true });
await writeFile('preview/index.html', shell.replace('<!-- BUNDLE -->', () => `<script>${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`));
console.log('Self-contained offline preview: preview/index.html');
