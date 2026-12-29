// sync-people.mjs - copy the installed AvioWeave People package (the Saucer Academy alien, who flies the saucer in the
// bonus saucer course) into vendor/avioweave-people/, plus the two three.js add-ons its loader needs (GLTFLoader and
// BufferGeometryUtils) into vendor/three-addons/, mapped as `three/addons/` by the import map in index.html.
// Only the LOW detail GLB ships: in a course picture the pilot is a few dozen pixels tall. No CDN at runtime.
// Run after changing the people pin (or three) in package.json:
//   npm install && npm run sync-people
// test/people-sync.test.mjs fails if the copies and the pins in package.json ever differ.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules', '@lewismoten', 'avioweave-people');
const threeFrom = join(root, 'node_modules', 'three');
for (const d of [from, threeFrom]) {
  if (!existsSync(join(d, 'package.json'))) { console.error(`${d} is not installed: run npm install first.`); process.exit(1); }
}

// ---- the people package: the loader, the low GLB, its license and asset notes
export const PEOPLE_FILES = ['src/index.js', 'dist/academy-alien-low.glb', 'characters/academy-alien/character.json', 'LICENSE', 'ASSETS.md', 'package.json'];
const pkg = JSON.parse(readFileSync(join(from, 'package.json'), 'utf8'));
const to = join(root, 'vendor', 'avioweave-people');
rmSync(to, { recursive: true, force: true });
for (const f of PEOPLE_FILES) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(from, f), join(to, f)); }
let commit = '';
try {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  commit = (lock.packages?.['node_modules/@lewismoten/avioweave-people']?.resolved || '').split('#')[1] || '';
} catch { /* no lock file */ }
writeFileSync(join(to, 'VERSION.md'), [
  '# Vendored AvioWeave People', '',
  'Copied by `npm run sync-people` from the installed package. Do not edit these files here: change the people',
  'repository, tag a release, bump the version in package.json, then `npm install && npm run sync-people`.',
  'Only the low detail model (dist/academy-alien-low.glb) is shipped; asking for another detail level fails.', '',
  `- Package: ${pkg.name}`, `- Version: ${pkg.version}`, `- Commit: ${commit || 'unknown'}`,
  '- Source: https://github.com/lewismoten/avioweave-people', '- License: MIT (same author); where the model came from: ASSETS.md', '',
].join('\n'));

// ---- the three.js add-ons the loader imports (same three version as vendor/three/)
export const ADDONS = ['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js'];
const three = JSON.parse(readFileSync(join(threeFrom, 'package.json'), 'utf8'));
const at = join(root, 'vendor', 'three-addons');
rmSync(at, { recursive: true, force: true });
for (const f of ADDONS) { mkdirSync(dirname(join(at, f)), { recursive: true }); cpSync(join(threeFrom, 'examples', 'jsm', f), join(at, f)); }
cpSync(join(threeFrom, 'LICENSE'), join(at, 'LICENSE'));
writeFileSync(join(at, 'VERSION.md'), [
  '# Vendored three.js add-ons', '',
  'Copied by `npm run sync-people` (examples/jsm: ' + ADDONS.join(', ') + '). Mapped as `three/addons/` by the import map in',
  'index.html; the AvioWeave People loader needs them. Do not edit: bump three in package.json, then `npm install && npm run sync-people`.', '',
  `- Package: three`, `- Version: ${three.version}`, '- Source: https://github.com/mrdoob/three.js', '- License: MIT', '',
].join('\n'));
console.log(`Copied ${pkg.name} ${pkg.version}${commit ? ' (' + commit.slice(0, 7) + ')' : ''} into vendor/avioweave-people/ and three ${three.version} add-ons into vendor/three-addons/`);
