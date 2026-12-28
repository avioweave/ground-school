// Training packs (src/pack.js) and the starter pack in templates/starter-pack/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { packIdFrom, validatePack, resolvePack, paletteEntries, loadPack, siteName, pageTitle } from '../src/pack.js';
import { makeRng, nextPrompt } from '../src/drill.js';
import { newCard, review, introduce, needsIntro } from '../src/scheduler.js';
import { promptInfo, promptView, leaksInView } from './leak-rule.mjs';

const ROOT = new URL('../', import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, ROOT), 'utf8'));
const REGISTRY = json('packs/index.json');

test('packs/index.json lists the default pack and the starter pack; every manifest is valid and matches its id', () => {
  assert.equal(REGISTRY.default, 'aviation');
  assert.ok(REGISTRY.packs.starter, 'starter pack listed');
  for (const [id, path] of Object.entries(REGISTRY.packs)) {
    const m = json(path);
    assert.deepEqual(validatePack(m), [], `${id}: ${validatePack(m).join('; ')}`);
    assert.equal(m.id, id);
    const r = resolvePack(m, new URL(path, ROOT));
    for (const k of ['catalog', 'courses']) assert.ok(existsSync(new URL(r.urls[k])), `${id}: ${k} exists (${r.urls[k]})`);
    if (r.urls.art) assert.ok(existsSync(new URL(r.urls.art)), `${id}: art folder exists`);
    if (r.urls.voices) assert.ok(existsSync(new URL('manifest.json', r.urls.voices)), `${id}: voices manifest exists`);
  }
  const storage = Object.values(REGISTRY.packs).map((p) => json(p).storage.id);
  assert.equal(new Set(storage).size, storage.length, 'every pack keeps its progress apart');
});

test('the aviation pack keeps the storage id and export format learners already have', () => {
  const m = json(REGISTRY.packs.aviation);
  assert.equal(m.storage.id, 'avioweave-ground-school');
  assert.equal(m.storage.format, 'avioweave-ground-school-progress');
});

test('packIdFrom: ?pack=<id> picks a listed pack; anything else gets the default', () => {
  const reg = { default: 'aviation', packs: { aviation: 'a', starter: 's' } };
  assert.equal(packIdFrom('', reg), 'aviation');
  assert.equal(packIdFrom('?pack=starter', reg), 'starter');
  assert.equal(packIdFrom('?seed=3&pack=starter', reg), 'starter');
  for (const bad of ['?pack=nope', '?pack=../x', '?pack=STARTER', '?pack=constructor', '?pack=']) assert.equal(packIdFrom(bad, reg), 'aviation', bad);
});

test('validatePack catches missing fields, absolute paths and unsafe palette values', () => {
  assert.deepEqual(validatePack(null), ['pack.json is not an object']);
  const good = json(REGISTRY.packs.starter);
  assert.deepEqual(validatePack(good), []);
  assert.ok(validatePack({ ...good, id: 'Bad Id' }).length);
  assert.ok(validatePack({ ...good, catalog: 'https://example.com/c.json' }).length);
  assert.ok(validatePack({ ...good, brand: {} }).length);
  assert.ok(validatePack({ ...good, palette: { '--bg': 'red;}body{display:none' } }).length);
  assert.ok(validatePack({ ...good, palette: { color: '#fff' } }).length);
  assert.ok(validatePack({ ...good, storage: { id: 'x' } }).length);
  assert.ok(validatePack({ ...good, about: 'one string' }).length);
  const { tagline, ...noTag } = good;
  assert.match(validatePack(noTag).join(), /tagline/);
  assert.deepEqual(paletteEntries({ '--a': '#fff', '--b': 'x;y', c: '#000' }), [['--a', '#fff']]);
});

test('siteName and pageTitle come from the manifest', () => {
  assert.equal(siteName({ title: 'T', brand: { name: 'A', product: 'B' } }), 'T');
  assert.equal(siteName({ brand: { name: 'A', product: 'B' } }), 'A B');
  assert.equal(pageTitle({ title: 'T' }, 'Progress'), 'Progress · T');
  assert.equal(pageTitle({ title: 'T' }), 'T');
});

test('loadPack reads the registry, then the manifest, and resolves its paths', async () => {
  const base = 'https://example.test/site/';
  const files = { [base + 'packs/index.json']: REGISTRY };
  for (const [id, p] of Object.entries(REGISTRY.packs)) files[new URL(p, base).href] = json(p);
  const fetchJson = async (u) => { if (!files[u]) throw new Error('404 ' + u); return structuredClone(files[u]); };
  const av = await loadPack({ search: '', base, fetchJson });
  assert.equal(av.id, 'aviation');
  assert.ok(av.isDefault);
  const st = await loadPack({ search: '?pack=starter', base, fetchJson });
  assert.equal(st.id, 'starter');
  assert.ok(!st.isDefault);
  assert.equal(st.urls.courses, base + 'templates/starter-pack/courses/index.js');
  assert.equal(st.urls.catalog, base + 'templates/starter-pack/catalog.json');
  files[new URL(REGISTRY.packs.starter, base).href] = { ...json(REGISTRY.packs.starter), id: 'other' };
  await assert.rejects(loadPack({ search: '?pack=starter', base, fetchJson }), /says its id/);
});

// ---- the starter pack -------------------------------------------------------

const starterManifest = json(REGISTRY.packs.starter);
const starterBase = new URL(REGISTRY.packs.starter, ROOT);
const { COURSES: STARTER } = await import(new URL(starterManifest.courses, starterBase));
const starterCatalog = JSON.parse(readFileSync(new URL(starterManifest.catalog, starterBase), 'utf8'));

test('starter pack: one course, a two-entry catalog, one group, one path, art in 640 and 1280', () => {
  assert.equal(STARTER.length, 1);
  assert.equal(starterCatalog.courses.length, 2);
  assert.equal(starterCatalog.groups.length, 1);
  assert.equal(starterCatalog.paths.length, 1);
  const ids = new Set(starterCatalog.courses.map((c) => c.id));
  for (const c of STARTER) assert.ok(ids.has(c.id), `${c.id} has a catalog entry`);
  for (const id of starterCatalog.paths[0].courses) assert.ok(ids.has(id), `path course ${id} is in the catalog`);
  for (const c of starterCatalog.courses) {
    assert.notEqual(c.status, 'released', 'released is derived, never typed');
    assert.ok(starterCatalog.groups.some((g) => g.slug === c.group));
    for (const w of [640, 1280]) assert.equal(existsSync(new URL(`${starterManifest.art}${w}/${c.id}.webp`, starterBase)), !!c.art, `${c.id} ${w} art`);
  }
});

test('starter pack: the course imports nothing (copy it as-is) and uses only the key and choose flows', () => {
  const src = readFileSync(new URL('courses/colors/index.js', starterBase), 'utf8');
  assert.doesNotMatch(src, /^\s*import\s/m);
  const course = STARTER[0];
  const rng = makeRng(5);
  const cards = {};
  let now = 1_800_000_000_000;
  const modes = new Set();
  for (let i = 0; i < 400; i++) {
    now += 2000;
    const p = nextPrompt(course, cards, { rng, now });
    const id = p.items[0];
    if (p.intro) { cards[id] = introduce(cards[id] || newCard(id), now); continue; }
    assert.ok(!needsIntro(cards[id]), 'teach before test');
    modes.add(p.answer.type);
    assert.equal(p.check(p.solution).correct, true, 'accepts its own solution');
    const wrong = p.answer.type === 'key' ? (p.solution === 'R' ? 'B' : 'R') : (p.solution + 1) % p.answer.options.length;
    assert.equal(p.check(wrong).correct, false, 'rejects a wrong answer');
    const info = promptInfo(course, p);
    assert.deepEqual(leaksInView(info, promptView(p, info)), [], 'no question answers itself');
    cards[id] = review(cards[id], { correct: true, ms: 1500, now });
  }
  assert.deepEqual([...modes].sort(), ['choose', 'key']);
  assert.ok(course.items.every((it) => cards[it.id]), 'every item comes up');
});

test('starter pack facts: the three secondary colors and their primary pairs', () => {
  const by = (id) => STARTER[0].itemById(id);
  assert.deepEqual(STARTER[0].items.filter((i) => i.group === 'primary').map((i) => i.id), ['red', 'yellow', 'blue']);
  assert.deepEqual(by('orange').mix.slice().sort(), ['red', 'yellow']);
  assert.deepEqual(by('green').mix.slice().sort(), ['blue', 'yellow']);
  assert.deepEqual(by('purple').mix.slice().sort(), ['blue', 'red']);
});

// ---- the engine knows no topic -------------------------------------------
// Engine files: the page, the landing page, the catalog, the Progress view,
// sessions, packs, storage, keys and the scheduler. Topic words live in packs.
// (src/scorer.js and src/drill.js still carry the spoken radio-call formats
// the phonetic and radio courses import; moving them into those courses waits
// until the in-flight course branches have landed.)
const ENGINE = ['src/app.js', 'src/catalog-view.js', 'src/catalog-data.js', 'src/progress-view.js', 'src/progress.js',
  'src/session.js', 'src/pack.js', 'src/storage.js', 'src/keys.js', 'src/scheduler.js', 'style.css', 'index.html'];
const PACK_WORDS = /\b(pilots?|flight|flying|FAA|aviation|avio ?weave|ground school|airplanes?|aircraft|cockpit|niner|fower|airport|runway)\b/i;

test('no engine file contains pack-specific words (index.html outside its generated meta block)', () => {
  for (const f of ENGINE) {
    let src = readFileSync(new URL(f, ROOT), 'utf8');
    if (f === 'index.html') src = src.replace(/<!-- pack-meta:start[\s\S]*?<!-- pack-meta:end -->/, '');
    const lines = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => PACK_WORDS.test(l));
    assert.deepEqual(lines.map(([n, l]) => `${f}:${n}: ${l.trim().slice(0, 100)}`), [], f);
  }
});

test('engine files never import a pack\'s courses, catalog or art directly', () => {
  for (const f of ENGINE.filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(new URL(f, ROOT), 'utf8');
    assert.doesNotMatch(src, /from ['"]\.\/courses\/|from ['"]\.\/index\.js['"]|data\/catalog\.json|assets\/courses/, f);
  }
});

test('engine modules import and work with only the starter pack loaded', async () => {
  const data = await import('../src/catalog-data.js');
  data.setCatalog(starterCatalog, { art: 'templates/starter-pack/art/' });
  const cards = data.catalog(STARTER);
  assert.deepEqual(cards.map((c) => [c.id, c.released]), [['colors', true], ['tints', false]]);
  assert.equal(cards[0].art.src, 'templates/starter-pack/art/640/colors.webp');
  assert.equal(data.PATHS.length, 1);
  assert.deepEqual(data.requiresOf('tints'), ['colors']);
  assert.match(data.text('catalogIntro', { count: 2, groups: 1 }), /2 in 1 groups/);
  for (const m of ['../src/catalog-view.js', '../src/progress-view.js', '../src/session.js', '../src/progress.js', '../src/keys.js', '../src/scheduler.js', '../src/storage.js', '../src/pack.js']) {
    const mod = await import(m);
    assert.ok(Object.keys(mod).length, m);
  }
  const { progressRoute } = await import('../src/progress-view.js');
  assert.ok(progressRoute('#/progress'));
  assert.ok(!progressRoute('#progress'));
});

test('index.html meta block is written from the default pack (node scripts/pack-meta.mjs)', async () => {
  const { render, defaultPack } = await import('../scripts/pack-meta.mjs');
  const html = readFileSync(new URL('index.html', ROOT), 'utf8');
  assert.equal(render(html, defaultPack()), html);
});
