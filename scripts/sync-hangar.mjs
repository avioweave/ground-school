// sync-hangar.mjs - copy the installed AvioWeave Hangar package (the 3D Needle trainer) into vendor/avioweave-hangar/
// and three.js (its peer) into vendor/three/, so Ground School, a static page with no build step, can import them
// through the import map in index.html. No CDN at runtime. Run after changing either version in package.json:
//   npm install && npm run sync-hangar
// test/hangar-sync.test.mjs fails if the copies and the pins in package.json ever differ.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hangarFrom = join(root, 'node_modules', '@lewismoten', 'avioweave-hangar');
const threeFrom = join(root, 'node_modules', 'three');
for (const d of [hangarFrom, threeFrom]) {
  if (!existsSync(join(d, 'package.json'))) { console.error(`${d} is not installed: run npm install first.`); process.exit(1); }
}

// ---- the hangar
const pkg = JSON.parse(readFileSync(join(hangarFrom, 'package.json'), 'utf8'));
const to = join(root, 'vendor', 'avioweave-hangar');
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const f of ['src', 'README.md', 'LICENSE', 'package.json']) cpSync(join(hangarFrom, f), join(to, f), { recursive: true });
let commit = '';
try {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  commit = (lock.packages?.['node_modules/@lewismoten/avioweave-hangar']?.resolved || '').split('#')[1] || '';
} catch { /* no lock file */ }
writeFileSync(join(to, 'VERSION.md'), [
  '# Vendored AvioWeave Hangar', '',
  'Copied by `npm run sync-hangar` from the installed package. Do not edit these files here: change the hangar',
  'repository, tag a release, bump the version in package.json, then `npm install && npm run sync-hangar`.', '',
  `- Package: ${pkg.name}`, `- Version: ${pkg.version}`, `- Commit: ${commit || 'unknown'}`,
  '- Source: https://github.com/lewismoten/avioweave-hangar', '- License: MIT (same author)', '',
].join('\n'));

// ---- three.js (only the one minified module file the browser needs, plus its license)
const three = JSON.parse(readFileSync(join(threeFrom, 'package.json'), 'utf8'));
const t = join(root, 'vendor', 'three');
rmSync(t, { recursive: true, force: true });
mkdirSync(t, { recursive: true });
cpSync(join(threeFrom, 'build', 'three.module.min.js'), join(t, 'three.module.min.js'));
cpSync(join(threeFrom, 'LICENSE'), join(t, 'LICENSE'));
writeFileSync(join(t, 'VERSION.md'), [
  '# Vendored three.js', '',
  'Copied by `npm run sync-hangar` (build/three.module.min.js and LICENSE only). Mapped as `three` by the import map',
  'in index.html. Do not edit: bump the version in package.json, then `npm install && npm run sync-hangar`.', '',
  `- Package: three`, `- Version: ${three.version}`, '- Source: https://github.com/mrdoob/three.js', '- License: MIT', '',
].join('\n'));
console.log(`Copied ${pkg.name} ${pkg.version}${commit ? ' (' + commit.slice(0, 7) + ')' : ''} into vendor/avioweave-hangar/ and three ${three.version} into vendor/three/`);
