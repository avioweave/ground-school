// sync-cockpit.mjs - copy the AvioWeave Cockpit gauge library (its src/ folder) into vendor/avioweave-cockpit/ so
// Ground School, a static page with no build step, can import the gauges.
//
//   npm run sync-cockpit                         # the latest tag on GitHub (or main when nothing is tagged)
//   npm run sync-cockpit -- --ref v0.2.0         # a tag, branch or commit on GitHub
//   npm run sync-cockpit -- --from ../avioweave-cockpit --ref v0.2.0   # a local clone (uses git archive)
//
// Never edit vendor/avioweave-cockpit/ by hand: change the cockpit repository, tag a release, then sync again.
// test/contract.test.mjs checks that the copy is there and says which version it is.
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const REPO = 'https://github.com/lewismoten/avioweave-cockpit.git';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const to = join(root, 'vendor', 'avioweave-cockpit');
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const git = (args, opts = {}) => execFileSync('git', args, { encoding: 'utf8', ...opts }).trim();

const work = mkdtempSync(join(tmpdir(), 'cockpit-sync-'));
let ref = arg('--ref');
let commit;
try {
  const from = arg('--from');
  if (from) {
    const dir = resolve(from);
    ref ||= git(['-C', dir, 'describe', '--tags', '--abbrev=0'], { stdio: ['ignore', 'pipe', 'ignore'] }) || 'HEAD';
    commit = git(['-C', dir, 'rev-parse', `${ref}^{commit}`]);
    execFileSync('sh', ['-c', `git -C "${dir}" archive "${commit}" | tar -x -C "${work}"`]);
  } else {
    if (!ref) {
      const tags = git(['ls-remote', '--tags', '--refs', REPO]).split('\n').filter(Boolean)
        .map((l) => l.split('refs/tags/')[1]).filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
        .sort((a, b) => a.slice(1).split('.').map(Number).reduce((d, n, i) => d || n - b.slice(1).split('.').map(Number)[i], 0));
      ref = tags.at(-1) || 'main';
    }
    git(['init', '-q', work]);
    git(['-C', work, 'fetch', '-q', '--depth', '1', REPO, ref]);
    git(['-C', work, 'checkout', '-q', 'FETCH_HEAD']);
    commit = git(['-C', work, 'rev-parse', 'HEAD']);
  }
  if (!existsSync(join(work, 'src', 'index.js'))) throw new Error(`no src/index.js at ${ref}`);
  const pkg = JSON.parse(readFileSync(join(work, 'package.json'), 'utf8'));
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  for (const f of ['src', 'README.md', 'LICENSE', 'package.json']) {
    if (existsSync(join(work, f))) cpSync(join(work, f), join(to, f), { recursive: true });
  }
  writeFileSync(join(to, 'VERSION.md'), [
    '# Vendored AvioWeave Cockpit', '',
    'Copied by `npm run sync-cockpit`. Do not edit these files here: change the cockpit repository, tag a release,',
    'then sync again (`npm run sync-cockpit -- --ref vX.Y.Z`).', '',
    `- Package: ${pkg.name}`, `- Version: ${pkg.version}`, `- Ref: ${ref}`, `- Commit: ${commit}`,
    '- Source: https://github.com/lewismoten/avioweave-cockpit', '',
  ].join('\n'));
  console.log(`Copied ${pkg.name} ${pkg.version} (${ref}, ${commit.slice(0, 7)}) into vendor/avioweave-cockpit/`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
