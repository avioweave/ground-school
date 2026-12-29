// The made-up saucer course: data rules (intros, one-key choices, short miss lines, gentle wording, no leaks), the
// saucer's numbers checked against the vendored Doily model, the scene specs, and the people/three add-on copies.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import course, { ITEMS, MISS, SCENES, PRACTICE, SAUCER, makePrompt, practicePrompt } from '../src/courses/saucer/index.js';
import { SAUCER_VIEWS, SAUCER_PARTS, LOOPS, loopAt } from '../src/lib/saucer3d.js';
import { makeRng } from '../src/drill.js';

const THREE_URL = new URL('../vendor/three/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (spec, ctx, next) => (spec === 'three' ? { url: THREE_URL, shortCircuit: true } : next(spec, ctx)) });
const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : noop), apply: () => noop });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => noop, toDataURL: () => '' }) };
const ROOT = new URL('..', import.meta.url);

const allScenes = () => [...ITEMS.map((i) => i.scene), ...Object.values(SCENES), ...Object.values(PRACTICE).map((p) => p.scene)].filter(Boolean);

test('saucer: every item has an intro, a miss line of at most 110 characters and questions', () => {
  assert.equal(course.id, 'saucer');
  assert.equal(course.title, 'Flying a standard saucer');
  assert.equal(course.fiction, true);
  assert.ok(ITEMS.length >= 14);
  for (const it of ITEMS) {
    const intro = course.intro(it.id);
    assert.ok(intro.title && intro.text.length > 40, it.id);
    assert.ok(MISS[it.id] && MISS[it.id].length <= 110, `${it.id}: miss line`);
    assert.ok(Array.isArray(it.qs) && it.qs.length >= 1, it.id);
  }
  for (const id of Object.keys(PRACTICE)) assert.ok(ITEMS.some((i) => i.id === id), `practice ${id} is a taught item`);
});

test('saucer: one key per answer, four distinct choices, the solution checks right, the question never holds the answer', () => {
  for (let seed = 1; seed <= 40; seed++) {
    for (const it of ITEMS) {
      for (const p of [makePrompt(it.id, makeRng(seed)), ...(PRACTICE[it.id] ? [practicePrompt(it.id, makeRng(seed))] : [])]) {
        assert.equal(p.answer.type, 'choose');
        const labels = p.answer.options.map((o) => o.label);
        assert.equal(labels.length, 4, it.id);
        assert.equal(new Set(labels).size, 4, `${it.id}: duplicate choices`);
        assert.ok(p.check(p.solution).correct);
        assert.ok(!p.check((p.solution + 1) % 4).correct);
        assert.ok(p.check((p.solution + 1) % 4).detail.length <= 110);
        const words = new RegExp(`\\b${p.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        assert.doesNotMatch(p.question, words, `${it.id}: "${p.question}" gives away "${p.text}"`);
        assert.doesNotMatch(p.topic, new RegExp(`\\b${it.label}\\b`, 'i'), `${it.id}: topic names the item`);
        for (const o of labels) assert.ok(o.length <= 60, `${it.id}: option too long "${o}"`);
        if (p.scene) assert.doesNotMatch(p.scene.saucer.alt, words, `${it.id}: alt gives away the answer`);
      }
    }
  }
});

test('saucer: friendly, made up, no brands, real people or places', () => {
  const text = JSON.stringify({ ITEMS: ITEMS.map(({ qs, ...rest }) => rest), MISS, summary: course.summary, qs: ITEMS.flatMap((i) => i.qs.map((f) => f(makeRng(3)))) });
  assert.doesNotMatch(text, /\b(FAA|CFR|AIM|president|senator|army|navy|air force|police|government|stupid|idiot|crazy|dumb|kill|hurt|abduct|probe|weapon)\b/i);
  assert.match(course.summary, /made-up/i);
  assert.match(course.sources[0].title, /\(made up\)/);
});

test('saucer: questions on a question picture use still poses or loops (never the highlighted intro picture)', () => {
  for (let seed = 1; seed <= 20; seed++) for (const it of ITEMS) {
    const p = makePrompt(it.id, makeRng(seed));
    if (p.scene) assert.ok(!p.scene.saucer.hl, `${it.id}: question picture highlights a part`);
  }
});

test('saucer: scene specs use known views, parts and loops', () => {
  for (const s of allScenes()) {
    const sp = s.saucer;
    assert.ok(sp, 'a saucer scene');
    assert.ok(SAUCER_VIEWS[sp.view], `view ${sp.view}`);
    for (const h of sp.hl || []) assert.ok(SAUCER_PARTS[h], `part ${h}`);
    if (sp.loop) assert.ok(LOOPS.includes(sp.loop), `loop ${sp.loop}`);
    assert.ok(sp.alt && sp.alt.length > 8);
    JSON.stringify(s);
  }
  // loops: a lift rises, a land settles, the still moments show what each loop teaches
  assert.equal(loopAt({ loop: 'lift' }, 0).state.hover, 0);
  assert.equal(loopAt({ loop: 'lift' }, 5).state.hover, 1);
  assert.ok(loopAt({ loop: 'lift' }, 0, true).state.hover > 0.5);
  assert.ok(loopAt({ loop: 'legs' }, 0, true).state.legs < 0.9);
  assert.ok(loopAt({ loop: 'slide' }, 0, true).state.move.z < -0.5);
  assert.ok(loopAt({ loop: 'tilt-right' }, 0, true).state.move.x > 0.5);
  const c = loopAt({ loop: 'corner' }, 5);
  assert.deepEqual(c.at, [0, -4]);   // stopped square on the corner
});

test('saucer: the numbers and part names match the vendored Doily model', async () => {
  const { buildDoily } = await import('../vendor/avioweave-hangar/src/models/doily/doily.js');
  const { RIM, LEGS, HULL } = await import('../vendor/avioweave-hangar/src/models/doily/shape.js');
  const { HOVER, TILT } = await import('../vendor/avioweave-hangar/src/models/doily/state.js');
  const { LIGHT_PATTERNS } = await import('../vendor/avioweave-hangar/src/models/doily/lights.js');
  assert.equal(SAUCER.rimLights, RIM.pods);
  assert.equal(SAUCER.legs, LEGS.angles.length);
  assert.equal(SAUCER.hoverM, HOVER.height);
  assert.equal(SAUCER.trimM, HOVER.trim);
  assert.equal(SAUCER.tiltMax, TILT.max);
  assert.equal(SAUCER.across, HULL.radius * 2);
  assert.match(LIGHT_PATTERNS.find((p) => p.id === 'all-on').meaning, /Landing\. Every light steady warm white/);
  const s = buildDoily({ level: 'high', levels: ['high'], mode: 'sim', guests: 4 });
  const names = [];
  s.levels.high.group.traverse((m) => { if (m.isMesh) { const n = []; for (let o = m; o && o !== s.levels.high.group; o = o.parent) if (o.name) n.push(o.name); names.push(n); } });
  for (const [id, res] of Object.entries(SAUCER_PARTS)) assert.ok(names.some((n) => res.some((re) => n.some((x) => re.test(x)))), `${id} resolves to no Doily mesh`);
  assert.ok(s.seatMount && s.seatMounts.g4, 'pilot and guest seats');
});

test('saucer: the vendored people package and three add-ons are the pinned versions', () => {
  const pkg = JSON.parse(readFileSync(new URL('package.json', ROOT), 'utf8'));
  const want = /#v(\d+\.\d+\.\d+)$/.exec(pkg.devDependencies['@lewismoten/avioweave-people'])[1];
  const have = JSON.parse(readFileSync(new URL('vendor/avioweave-people/package.json', ROOT), 'utf8')).version;
  assert.equal(have, want, 'run npm install && npm run sync-people');
  assert.match(readFileSync(new URL('vendor/avioweave-people/src/index.js', ROOT), 'utf8'), new RegExp(`VERSION = '${want.replace(/\./g, '\\.')}'`));
  const glb = new URL('vendor/avioweave-people/dist/academy-alien-low.glb', ROOT);
  assert.ok(existsSync(glb) && statSync(glb).size > 1e6 && statSync(glb).size < 3e6, 'the low GLB only (~2.5 MB)');
  assert.ok(!existsSync(new URL('vendor/avioweave-people/dist/academy-alien-medium.glb', ROOT)));
  const three = readFileSync(new URL('vendor/three-addons/VERSION.md', ROOT), 'utf8');
  assert.match(three, new RegExp(`Version: ${pkg.devDependencies.three.replace(/\./g, '\\.')}`));
  for (const f of ['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js']) assert.ok(existsSync(new URL('vendor/three-addons/' + f, ROOT)), f);
  const html = readFileSync(new URL('index.html', ROOT), 'utf8');
  const map = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.equal(map.imports['three/addons/'], './vendor/three-addons/');
});
