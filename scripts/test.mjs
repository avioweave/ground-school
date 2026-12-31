#!/usr/bin/env node
// Ground School test runner. One Chromium, several pages in parallel, a time budget.
//
//   npm run test:course -- <id> [<id> ...]   one course: its unit tests, its own browser
//                                             suites (src/courses/<id>/*.browser.mjs) and the
//                                             generic checks for it (fit, leak, phone, export/import)
//   npm run test:framework                   unit tests + the app shell on sample courses
//                                             (drill flows on phonetic, platform on _example,
//                                             landing/catalog suites, fit+leak for phonetic/_example)
//   npm run test:all                         unit + framework + every course's quick check (the
//                                             generic checks, sampled; own suites with --own)
//   npm run test:live [-- <id>]              after a release: <id>'s own suites + the drill
//                                             smoke against the live Pages URL (no unit tests);
//                                             no id = the framework suites (drill, platform, landing)
//
// Options:
//   --base URL       test this site instead of serving the checkout (e.g. the live URL)
//   --jobs N         pages in parallel (default 4 for all, 3 otherwise)
//   --own            test:all also runs every course's own suites (slower; over budget on a busy machine)
//   --seed N         sampling seed (default: random, printed; replay a failure with it)
//   --exhaustive     fit/leak walk every item instead of sampling (slow; your own course only)
//   --shots DIR      save screenshots
//   --out DIR        logs (default $TMPDIR/gs-tests-<time>)
//   --budget S       fail when the run takes longer (default: all 300, framework 150, course 180, live 150)
//   --no-unit        skip the node unit tests
//   --no-lighttest   don't wrap the run in lighttest (it is used once, around the whole run, when present)
//
// A course needs nothing here: its id in src/courses/index.js is enough for the generic
// checks, and any src/courses/<id>/*.browser.mjs file is its own suite. A branch that still
// has the old test/<id>-browser.mjs (a standalone script) is found too and run as a child.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { REPO, loadChromium, serve, runSuite, suite } from '../test/lib/harness.mjs';

const argv = process.argv.slice(2);
const mode = argv[0];
if (!['course', 'framework', 'all', 'live'].includes(mode)) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
  process.exit(64);
}
const opt = (name, dflt) => { const i = argv.indexOf(name); return i > 0 ? argv[i + 1] : dflt; };
const flag = (name) => argv.includes(name);
const valued = new Set(['--base', '--jobs', '--seed', '--shots', '--out', '--budget']);
const ids = argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && valued.has(all[i - 1])));

async function main() {
  const started = Date.now();
  if (process.env.GS_IN_LIGHTTEST) {
    const waited = (started - Number(process.env.GS_IN_LIGHTTEST)) / 1000;
    if (waited > 2) console.log(`(waited ${waited.toFixed(0)} s for the machine-wide browser lock; not counted in the budget)`);
  }
  const seed = Number(opt('--seed', Math.floor(Math.random() * 1e6)));
  const exhaustive = flag('--exhaustive');
  const quick = mode === 'all';
  const jobs = Number(opt('--jobs', mode === 'all' ? 4 : 3));
  const budget = Number(opt('--budget', { all: 300, framework: 150, course: 180, live: 150 }[mode]));
  const out = opt('--out', join(tmpdir(), `gs-tests-${new Date().toISOString().replace(/[:.]/g, '-')}`));
  const shotsRoot = opt('--shots', '');
  mkdirSync(out, { recursive: true });

  const { COURSES, DEV_COURSES } = await import(pathToFileURL(join(REPO, 'src/courses/index.js')).href);
  const known = new Map([...COURSES, ...DEV_COURSES].map((c) => [c.id, c]));
  if (mode === 'course' && !ids.length) { console.error(`usage: npm run test:${mode} -- <course id>   (ids: ${[...known.keys()].join(' ')})`); process.exit(64); }
  for (const id of ids) if (!known.has(id)) { console.error(`unknown course id "${id}" (registered: ${[...known.keys()].join(' ')})`); process.exit(64); }

  console.log(`test:${mode}${ids.length ? ' ' + ids.join(' ') : ''} | seed ${seed}${exhaustive ? ' | exhaustive' : quick ? ' | sampled' : ''} | ${jobs} pages in parallel | budget ${budget} s | logs ${out}`);

  // ---- unit tests (node, no browser): run alongside the browser jobs
  const results = [];
  let unitDone = Promise.resolve();
  if (!flag('--no-unit') && mode !== 'live') {
    const t0 = Date.now();
    const runs = [];
    if (mode === 'course') {
      const files = ids.flatMap((id) => unitFiles(id));
      if (files.length) runs.push(['--test', ...files]);
      const pat = `^(contract|no answer before answering): (${ids.join('|')})\\b`;
      runs.push(['--test', `--test-name-pattern=${pat}`, 'test/contract.test.mjs', 'test/answer-leak.test.mjs']);
    } else {
      runs.push(['--test', ...allUnitFiles()]);
    }
    const one = (args) => new Promise((ok) => {
      const child = spawn(process.execPath, args, { cwd: REPO });
      let text = '';
      child.stdout.on('data', (d) => { text += d; });
      child.stderr.on('data', (d) => { text += d; });
      child.on('exit', (code) => ok({ code, text }));
    });
    unitDone = Promise.all(runs.map(one)).then((outs) => {
      let passed = 0, failed = 0;
      for (const { code, text } of outs) {
        passed += Number((text.match(/ℹ pass (\d+)/) || [])[1] || 0);
        const f = Number((text.match(/ℹ fail (\d+)/) || [])[1] || 0);
        failed += f || (code ? 1 : 0);
      }
      const all = outs.map((o) => o.text).join('\n');
      writeFileSync(join(out, 'unit.log'), all);
      const res = { name: 'unit', passed, failed, ms: Date.now() - t0, lines: failed ? all.split('\n').filter((l) => /^\s*✖|not ok/.test(l)).map((l) => 'FAIL ' + l.trim()).slice(0, 30) : [] };
      report(res);
      results.push(res);
    });
  }

  // ---- browser jobs
  const plan = await planJobs({ mode, ids, COURSES, known });
  let server = null;
  let base = opt('--base', '');
  if (!base) { server = await serve(REPO); base = server.base; }
  if (!base.endsWith('/')) base += '/';
  console.log(`site: ${base}${server ? ' (served from ' + REPO + ')' : ''}; ${plan.length} browser jobs`);
  const browser = await loadChromium().launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const queue = plan.slice();
    const worker = async () => {
      while (queue.length) {
        const job = queue.shift();
        const shots = shotsRoot ? join(shotsRoot, job.name.replace(/[^\w.-]+/g, '-')) : '';
        let res;
        if (job.legacy) res = await runLegacy(job, base, shots);
        else res = await runSuite(job.suite, { browser, base, shots, quick, exhaustive, seed, name: job.name, args: job.args || [], noWebgl: mode === 'all' || mode === 'framework' });
        writeFileSync(join(out, job.name.replace(/[^\w.-]+/g, '-') + '.log'), res.lines.join('\n') + `\n\n${res.passed} passed, ${res.failed} failed (${(res.ms / 1000).toFixed(1)} s)\n`);
        report(res);
        results.push(res);
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, jobs) }, worker));
  } finally {
    await browser.close();
    if (server) await server.close();
  }
  await unitDone;

  // ---- summary + budget
  saveTimes(results);
  const total = (Date.now() - started) / 1000;
  const passed = results.reduce((a, r) => a + r.passed, 0), failed = results.reduce((a, r) => a + r.failed, 0);
  const slow = results.slice().sort((a, b) => b.ms - a.ms).slice(0, 5).map((r) => `${r.name} ${(r.ms / 1000).toFixed(0)}s`).join(', ');
  console.log(`\n${passed} passed, ${failed} failed in ${results.length} parts | slowest: ${slow}`);
  const over = total > budget;
  console.log(`elapsed ${total.toFixed(1)} s (budget ${budget} s)${over ? ' — OVER BUDGET: make the slow parts sample, not sweep' : ''} | seed ${seed}`);
  process.exit(failed || over ? 1 : 0);
}

const TIMES = join(tmpdir(), 'gs-test-times.json');
function lastTimes() { try { return JSON.parse(readFileSync(TIMES, 'utf8')); } catch { return {}; } }
function saveTimes(results) {
  const t = lastTimes();
  for (const r of results) if (!r.failed) t[r.name.replace(/ \(old-style script\)$/, '')] = r.ms;
  try { writeFileSync(TIMES, JSON.stringify(t, null, 1)); } catch { /* best effort */ }
}

function report(r) {
  console.log(`${r.failed ? '✗' : '✓'} ${r.name.padEnd(28)} ${(r.ms / 1000).toFixed(1).padStart(6)} s  ${r.passed} ok${r.failed ? `, ${r.failed} FAIL` : ''}`);
  if (r.failed) for (const l of r.lines.filter((x) => /^FAIL|✖|not ok/.test(x)).slice(0, 20)) console.log('    ' + l);
}

// ---------------------------------------------------------------- discovery
function unitFiles(id) {
  const f = [];
  for (const n of readdirSync(join(REPO, 'test'))) if (n === `${id}.test.mjs` || (n.startsWith(`${id}-`) && n.endsWith('.test.mjs'))) f.push(`test/${n}`);
  const dir = join(REPO, 'src/courses', id);
  if (existsSync(dir)) for (const n of readdirSync(dir)) if (n.endsWith('.test.mjs')) f.push(`src/courses/${id}/${n}`);
  return f;
}
function allUnitFiles() {
  const f = readdirSync(join(REPO, 'test')).filter((n) => n.endsWith('.test.mjs')).map((n) => `test/${n}`);
  for (const d of readdirSync(join(REPO, 'src/courses'))) {
    const dir = join(REPO, 'src/courses', d);
    if (existsSync(dir) && !d.endsWith('.js')) for (const n of readdirSync(dir)) if (n.endsWith('.test.mjs')) f.push(`src/courses/${d}/${n}`);
  }
  return f;
}

const GENERIC = new Set(['fit-browser', 'leak-browser', 'phone-browser']);
const isModule = (file) => /standalone\(import\.meta/.test(readFileSync(file, 'utf8'));
async function load(file) { return (await import(pathToFileURL(file).href)).default; }

/** A course's own browser suites: src/courses/<id>/*.browser.mjs, else the old test/<id>-browser.mjs. */
function courseFiles(id) {
  if (id === 'phonetic') return [join(REPO, 'test/browser.mjs')]; // single-file course: its drill suite is the framework's
  const dir = join(REPO, 'src/courses', id);
  const own = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.browser.mjs')).sort().map((n) => join(dir, n)) : [];
  if (own.length) return own;
  const legacy = join(REPO, 'test', `${id}-browser.mjs`);
  return existsSync(legacy) ? [legacy] : [];
}

async function jobFor(file, name) {
  if (isModule(file)) return { name, suite: await load(file), file };
  return { name, legacy: true, file };
}

async function genericJobs(id, course) {
  // A course that wraps a pack exam (course.exam, e.g. "practice") has no drill screens of its
  // own: selectCourse() never lands on it (it redirects into src/exam.js instead), so the generic
  // fit/leak/phone checks (which open the course as a drill) don't apply. Its own course.browser.mjs
  // suite below covers the redirect; the exam UI itself is covered by test/learning-browser.mjs.
  if (course.exam) return [];
  const { fitCourse } = await import('../test/fit-browser.mjs');
  const { leakCourse } = await import('../test/leak-browser.mjs');
  const { phoneCourse } = await import('../test/phone-browser.mjs');
  const jobs = [
    { name: `${id} fit`, generic: true, suite: suite(`${id} fit`, (t) => fitCourse(t, id)) },
    { name: `${id} leak+export`, generic: true, suite: suite(`${id} leak+export`, (t) => leakCourse(t, id, { roundTrip: true })) }
  ];
  if (course.kind === 'visual') jobs.push({ name: `${id} phone`, generic: true, suite: suite(`${id} phone`, (t) => phoneCourse(t, id)) });
  return jobs;
}

async function frameworkJobs() {
  const jobs = [];
  const files = [join(REPO, 'test/browser.mjs'), ...readdirSync(join(REPO, 'test')).filter((n) => n.endsWith('-browser.mjs')).sort().map((n) => join(REPO, 'test', n))];
  const { COURSES } = await import(pathToFileURL(join(REPO, 'src/courses/index.js')).href);
  const courseIds = new Set(COURSES.map((c) => c.id));
  for (const f of files) {
    const n = basename(f, '.mjs');
    if (GENERIC.has(n)) continue;
    if (courseIds.has(n.replace(/-browser$/, ''))) continue; // an old-style course test, run with its course
    jobs.push(await jobFor(f, n === 'browser' ? 'drill (phonetic)' : n.replace(/-browser$/, '')));
  }
  return jobs;
}

async function planJobs({ mode, ids, COURSES, known }) {
  const jobs = [];
  const seen = new Set();
  const add = (j) => { const key = j.file || j.name; if (j.file && seen.has(key)) return; if (j.file) seen.add(key); jobs.push(j); };
  if (mode === 'framework' || mode === 'all') {
    for (const j of await frameworkJobs()) add(j);
    const { fitCourse } = await import('../test/fit-browser.mjs');
    const { leakCourse } = await import('../test/leak-browser.mjs');
    if (mode === 'framework') {
      add({ name: 'phonetic fit+leak', generic: true, suite: suite('phonetic fit+leak', async (t) => { await fitCourse(t, 'phonetic'); await leakCourse(t, 'phonetic'); }) });
    }
    // The dev example's dial question names its target on purpose ("Turn the dial to 040"), so fit only.
    add({ name: '_example fit', generic: true, suite: suite('_example fit', (t) => fitCourse(t, '_example')) });
  }
  const courseIds = mode === 'all' ? COURSES.map((c) => c.id) : mode === 'framework' ? [] : ids;
  for (const id of courseIds) {
    // test:all checks every course with the generic checks only; each course's own suites run in
    // test:course (or in test:all with --own). Old-style scripts count as own suites.
    if (mode !== 'all' || flag('--own')) for (const f of courseFiles(id)) {
      const n = basename(f).replace(/\.browser\.mjs$|-browser\.mjs$|\.mjs$/, '');
      add(await jobFor(f, n === 'course' || n === id ? id : n === 'browser' ? 'drill (phonetic)' : `${id} ${n}`));
    }
    if (mode !== 'live') for (const j of await genericJobs(id, known.get(id))) add(j);
  }
  // live: the released course's own suites + the drill smoke; with no course id, every framework suite.
  if (mode === 'live') for (const j of await frameworkJobs()) if (!ids.length || j.name.startsWith('drill')) add(j);
  // Longest first (times from the last runs on this machine), so the pages finish together.
  const last = lastTimes();
  const guess = (j) => last[j.name] ?? (j.legacy ? 120000 : j.generic ? 8000 : 40000);
  return jobs.sort((a, b) => guess(b) - guess(a));
}

function runLegacy(job, base, shots) {
  return new Promise((ok) => {
    const t0 = Date.now();
    // Old scripts require('playwright') themselves: point NODE_PATH at a checkout that has it.
    const env = { ...process.env };
    const sib = [join(REPO, 'node_modules'), join(REPO, '..', 'anywhere-store', 'node_modules'), join(process.env.HOME || '/', 'dev', 'anywhere-store', 'node_modules')].filter((d) => existsSync(join(d, 'playwright')));
    if (sib.length) env.NODE_PATH = [env.NODE_PATH, ...sib].filter(Boolean).join(':');
    const child = spawn(process.execPath, [job.file, base, shots], { cwd: REPO, env });
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.stderr.on('data', (d) => { text += d; });
    child.on('exit', (code) => {
      const lines = text.split('\n');
      const passed = lines.filter((l) => l.startsWith('ok ')).length;
      let failed = lines.filter((l) => l.startsWith('FAIL')).length;
      if (code && !failed) { failed = 1; lines.push(`FAIL ${job.name}: exit ${code}`); }
      ok({ name: job.name + ' (old-style script)', passed, failed, ms: Date.now() - t0, lines });
    });
  });
}

// ---- lighttest once around the whole run (one browser machine-wide, capped CPU and memory)
if (!process.env.GS_IN_LIGHTTEST && !flag('--no-lighttest') && spawnSync('sh', ['-c', 'command -v lighttest'], { stdio: 'ignore' }).status === 0) {
  const t0 = Date.now();
  const cpu = mode === 'all' ? '400%' : '300%';
  const child = spawn('lighttest', ['--browser', '--mem', '4G', '--cpu', cpu, '--', process.execPath, ...process.argv.slice(1)],
    { stdio: 'inherit', env: { ...process.env, GS_IN_LIGHTTEST: String(t0) } });
  child.on('exit', (code, sig) => process.exit(code ?? (sig ? 1 : 0)));
  // the child prints its own times; nothing else to do here
} else {
  await main();
}
