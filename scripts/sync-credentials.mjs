// sync-credentials.mjs - copy the installed @avioweave/credentials package (the cross-school
// course-credit helper: recordCompletion/getCompletion/isCompletedAnywhere) into
// vendor/avioweave-credentials/, so Ground School (a static page with no build step) can import
// it directly. No CDN at runtime. Run after changing the version in package.json:
//   npm install && npm run sync-credentials
// test/credentials-sync.test.mjs fails if the copy and the pin in package.json ever differ.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules', '@avioweave', 'credentials');
if (!existsSync(join(from, 'package.json'))) {
  console.error(`${from} is not installed: run npm install first.`);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(from, 'package.json'), 'utf8'));
const to = join(root, 'vendor', 'avioweave-credentials');
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const f of ['src', 'README.md', 'LICENSE', 'package.json']) {
  if (existsSync(join(from, f))) cpSync(join(from, f), join(to, f), { recursive: true });
}

let commit = '';
try {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  commit = (lock.packages?.['node_modules/@avioweave/credentials']?.resolved || '').split('#')[1] || '';
} catch { /* no lock file */ }

writeFileSync(join(to, 'VERSION.md'), [
  '# Vendored AvioWeave Credentials', '',
  'Copied by `npm run sync-credentials` from the installed package. Do not edit these files',
  'here: change the credentials repository, tag a release, bump the version in package.json,',
  'then `npm install && npm run sync-credentials`.', '',
  `- Package: ${pkg.name}`, `- Version: ${pkg.version}`, `- Commit: ${commit || 'unknown'}`,
  '- Source: https://github.com/avioweave/credentials', '- License: MIT (same author)', '',
].join('\n'));

console.log(`Copied ${pkg.name} ${pkg.version}${commit ? ' (' + commit.slice(0, 7) + ')' : ''} into vendor/avioweave-credentials/`);
