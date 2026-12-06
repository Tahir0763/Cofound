// Builds desktop/app: the bundled server (server.mjs) + the built React client (client/).
// Run from desktop/: node prepare.mjs
import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = path.join(here, 'app');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

console.log('• building client');
execSync('npm run build', { cwd: path.join(root, 'client'), stdio: 'inherit' });
fs.cpSync(path.join(root, 'client', 'dist'), path.join(out, 'client'), { recursive: true });

console.log('• bundling server');
await build({
  entryPoints: [path.join(root, 'server', 'src', 'index.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  packages: 'external', // express, pdfkit, @google/genai … are installed as desktop dependencies
  outfile: path.join(out, 'server.mjs'),
  logLevel: 'warning',
});
console.log('✓ desktop/app ready');
