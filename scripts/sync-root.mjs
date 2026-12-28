import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');

const files = ['index.html', 'favicon.svg', 'manifest.webmanifest', '_redirects'];
for (const file of files) {
  const src = path.join(dist, file);
  const dst = path.join(root, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
  }
}

const distAssets = path.join(dist, 'assets');
const rootAssets = path.join(root, 'assets');
fs.rmSync(rootAssets, { recursive: true, force: true });
fs.cpSync(distAssets, rootAssets, { recursive: true });

console.log('Synced compiled dist/ bundle to repository root for zero-config Cloudflare Pages.');
