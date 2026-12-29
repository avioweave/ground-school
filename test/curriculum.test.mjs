// The course catalog (data/catalog.json via src/courses/curriculum.js) stays in
// step with docs/CURRICULUM.md, the course registry and the artwork folders,
// and its public text follows the house rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { CURRICULUM, FUTURE_IDEAS, IDEAS, SECTIONS, GROUPS, STATUS_LABELS, catalog, catalogSections, catalogGroups, groupOf, ideaById, artFor, statusOf } from '../src/courses/curriculum.js';
import { catalogRoute, catalogHref, groupHref } from '../src/catalog-view.js';
import { COURSES } from '../src/courses/index.js';
import { render } from '../scripts/catalog-md.mjs';

const root = new URL('../', import.meta.url);
const ART = new URL('assets/courses/', root);
const MD = readFileSync(new URL('docs/CURRICULUM.md', root), 'utf8');

function curriculumTable() {
  const rows = [];
  for (const line of MD.split('\n')) {
    const m = /^\|\s*(\d+)\s*\|[^|]*\|\s*`([^`]+)`\s*\|/.exec(line);
    if (m) rows.push({ n: Number(m[1]), id: m[2] });
  }
  return rows;
}

// Width and height of a WebP (lossy VP8, lossless VP8L or extended VP8X).
function webpSize(buf) {
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
  }
  if (kind === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
  throw new Error('unknown WebP chunk ' + kind);
}

test('every catalog id is unique and URL-safe', () => {
  const ids = IDEAS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate ids: ' + ids.filter((x, i) => ids.indexOf(x) !== i).join());
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, id);
  assert.ok(ids.length >= 150, `${ids.length} ideas`);
});

test('curriculum rows match the docs/CURRICULUM.md table (ids and order)', () => {
  const table = curriculumTable();
  assert.ok(table.length >= 20);
  assert.deepEqual(CURRICULUM.map((r) => r.id), table.map((r) => r.id));
  for (const row of CURRICULUM) {
    assert.ok(row.title && row.title.length <= 60, row.id);
    assert.ok(row.line && row.line.length <= 90, `${row.id}: one short line`);
  }
});

test('the "Future ideas" block of docs/CURRICULUM.md is generated from the catalog (node scripts/catalog-md.mjs)', () => {
  assert.equal(render(MD), MD, 'run: node scripts/catalog-md.mjs');
  for (const r of FUTURE_IDEAS) assert.ok(MD.includes(`| ${r.title} | \`${r.id}\` |`), r.id);
});

test('every registered course has a curriculum row (so its card sits in order)', () => {
  const ids = new Set(CURRICULUM.map((r) => r.id));
  for (const c of COURSES) {
    if (c.fiction) assert.equal(IDEAS.find((i) => i.id === c.id)?.section, 'bonus', `${c.id}: a made-up course lives in the bonus section`);
    else assert.ok(ids.has(c.id), `${c.id} missing from the curriculum section of data/catalog.json and docs/CURRICULUM.md`);
  }
  // fiction: true exactly for the registered courses of the made-up bonus section
  for (const c of COURSES) assert.equal(!!c.fiction, IDEAS.find((i) => i.id === c.id)?.section === 'bonus', c.id);
});

test('statuses and sections: released is derived, never typed; bonus lives only in the bonus section', () => {
  const sections = new Set(SECTIONS.map((s) => s.id));
  assert.deepEqual(Object.keys(STATUS_LABELS), ['released', 'building', 'planned', 'considering', 'bonus']);
  assert.deepEqual(Object.values(STATUS_LABELS), ['Released', 'Building', 'Coming soon', 'Considering', 'Bonus']);
  for (const c of IDEAS) {
    assert.ok(sections.has(c.section), `${c.id}: section ${c.section}`);
    assert.ok(['building', 'planned', 'considering', 'bonus'].includes(c.status), `${c.id}: status "${c.status}" (released comes from the registry)`);
    assert.equal(c.status === 'bonus', c.section === 'bonus', `${c.id}: bonus status <=> bonus section`);
    if (c.section !== 'curriculum') assert.ok(['considering', 'bonus'].includes(c.status), `${c.id}: only curriculum rows are building or coming soon`);
  }
  assert.equal(SECTIONS.at(-1).id, 'bonus');
  assert.ok(SECTIONS.at(-1).fiction);
  for (const c of COURSES) assert.equal(statusOf(IDEAS.find((i) => i.id === c.id), COURSES), 'released');
});

test('art: true exactly when both 2:1 images exist; every art file maps to an id', () => {
  for (const row of IDEAS) {
    const small = new URL(`640/${row.id}.webp`, ART);
    const big = new URL(`1280/${row.id}.webp`, ART);
    assert.equal(existsSync(small) && existsSync(big), row.art, `${row.id}: art flag vs files`);
    if (!row.art) continue;
    assert.deepEqual(webpSize(readFileSync(small)), { w: 640, h: 320 }, `${row.id} 640`);
    assert.deepEqual(webpSize(readFileSync(big)), { w: 1280, h: 640 }, `${row.id} 1280`);
  }
  const ids = new Set([...IDEAS.map((r) => r.id), ...GROUPS.map((g) => 'group-' + g.slug)]);
  for (const g of GROUPS) {
    const files = existsSync(new URL(`640/group-${g.slug}.webp`, ART)) && existsSync(new URL(`1280/group-${g.slug}.webp`, ART));
    assert.equal(g.art === 'group-' + g.slug, files, `group ${g.slug}: art id vs files`);
    if (g.art) assert.equal(g.art, 'group-' + g.slug);
  }
  let bytes = 0;
  for (const size of ['640', '1280']) {
    for (const f of readdirSync(new URL(size + '/', ART))) {
      assert.match(f, /^[a-z0-9-]+\.webp$/, f);
      assert.ok(ids.has(f.replace(/\.webp$/, '')), `${size}/${f} belongs to no catalog id or group`);
      bytes += readFileSync(new URL(`${size}/${f}`, ART)).length;
    }
  }
  // Lewis's cap is 20 MB: every 1280 is already at WebP q80 (scripts/compress-art.py, once per file) and the
  // 167 ideas + 17 group covers were 28.6 MB; with the four knowledge-test covers (v0.40.4, shipped as delivered)
  // the course art is 30.2 MB. Lewis parked the size question, so this guard only catches growth past that.
  assert.ok(bytes < 32e6, `course art is ${(bytes / 1e6).toFixed(2)} MB`);
  assert.deepEqual(artFor('vor'), {
    src: 'assets/courses/640/vor.webp',
    srcset: 'assets/courses/640/vor.webp 640w, assets/courses/1280/vor.webp 1280w',
    width: 1280, height: 640
  });
});

test('landing cards: released from the registry, planned otherwise, unknown released courses appended', () => {
  const cards = catalog(COURSES);
  const bonus = COURSES.filter((c) => c.fiction);
  assert.equal(cards.length, CURRICULUM.length + bonus.length);
  for (const card of cards) {
    const course = COURSES.find((c) => c.id === card.id);
    assert.equal(card.released, !!course, card.id);
    if (course) assert.equal(card.title, course.title);
  }
  // a released made-up course keeps its own bonus group, art and one-line summary, marked as fiction
  for (const b of bonus) {
    const card = cards.find((c) => c.id === b.id), idea = IDEAS.find((i) => i.id === b.id);
    assert.equal(card.groupSlug, idea.group, b.id);
    assert.equal(card.fiction, true, b.id);
    assert.equal(card.line, idea.summary, b.id);
    assert.equal(!!card.art, !!idea.art, b.id);
  }
  const extra = { id: 'renamed', title: 'Renamed course', summary: 'First sentence. Second one.', items: [] };
  const more = catalog([...COURSES, extra]);
  assert.equal(more.length, cards.length + 1);
  assert.deepEqual({ ...more.at(-1), course: null }, { id: 'renamed', number: cards.length + 1, released: true,
    title: 'Renamed course', line: 'First sentence.', art: null, group: '', groupSlug: '', fiction: false, course: null });
  assert.ok(catalog([]).every((c) => !c.released));
});

test('catalog sections: seed order, curriculum split by derived status, every idea once', () => {
  const secs = catalogSections(COURSES);
  assert.deepEqual(secs.map((s) => s.id), ['released', 'building', 'planned', ...SECTIONS.slice(1).map((s) => s.id)]);
  const cards = secs.flatMap((s) => s.cards);
  assert.equal(cards.length, IDEAS.length);
  assert.deepEqual(new Set(cards.map((c) => c.id)), new Set(IDEAS.map((c) => c.id)));
  assert.deepEqual(secs[0].cards.map((c) => c.id).sort(), COURSES.filter((c) => !c.fiction).map((c) => c.id).sort());
  // a released made-up course stays in the bonus section, shown as released
  for (const c of COURSES.filter((x) => x.fiction)) assert.equal(secs.find((s) => s.id === 'bonus').cards.find((k) => k.id === c.id)?.status, 'released', c.id);
  for (const c of cards) assert.equal(c.label, STATUS_LABELS[c.status]);
  // A building course moves to Released by itself once it is registered.
  const fake = { id: 'parts', title: 'Parts (test)', summary: 'x.', items: [] };
  const after = catalogSections([...COURSES, fake]);
  assert.ok(after[0].cards.some((c) => c.id === 'parts' && c.status === 'released' && c.title === 'Parts (test)'));
  assert.ok(!after[1].cards.some((c) => c.id === 'parts'));
  // An unregistered id stays in its section with its JSON status.
  const none = catalogSections([]);
  assert.equal(none[0].cards.length, 0);
  assert.equal(ideaById('phonetic', []).status, 'building');
  assert.equal(ideaById('nope', COURSES), null);
});

test('notes: 4-8 plain bullets, real related ids, sources, and a marker on every fact', () => {
  for (const c of IDEAS) {
    assert.ok(c.title.length <= 60, c.id);
    assert.ok(c.summary && c.summary.length <= 90, `${c.id}: summary`);
    assert.equal(typeof c.notes, 'string', c.id);
    assert.ok(c.cover.length >= 4 && c.cover.length <= 8, `${c.id}: ${c.cover.length} bullets`);
    for (const item of c.cover) {
      if (typeof item === 'string') {
        assert.ok(item.length <= 120, `${c.id}: ${item}`);
        // A bullet with a number in it states a fact: it must say whether it was checked.
        if (c.section !== 'bonus') assert.doesNotMatch(item, /\d/, `${c.id}: "${item}" needs verify or checked`);
      } else {
        assert.ok(item.text && item.text.length <= 140, c.id);
        assert.ok(item.verify === true || (item.checked && /^(14 CFR|49 CFR|AIM) /.test(item.checked) && /^\d{4}-\d{2}-\d{2}$/.test(item.on)),
          `${c.id}: "${item.text}" is marked verify or names its checked source and date`);
      }
    }
    assert.ok(c.related.length >= 1, `${c.id}: related`);
    for (const r of c.related) {
      assert.notEqual(r, c.id);
      assert.ok(IDEAS.some((i) => i.id === r), `${c.id}: related ${r} unknown`);
      if (c.section !== 'bonus') assert.ok(IDEAS.find((i) => i.id === r).section !== 'bonus', `${c.id} links to the bonus section`);
    }
    assert.ok(Array.isArray(c.sources), c.id);
  }
});

test('public text: no brand names or trademarks, US spelling, the bonus stays gentle', () => {
  const text = JSON.stringify(IDEAS) + JSON.stringify(SECTIONS);
  const brands = /\b(Cessna|Piper|Skyhawk|Cherokee|Cirrus|Beechcraft|Bonanza|Mooney|Boeing|Airbus|Lockheed|Embraer|Bombardier|Gulfstream|Learjet|Garmin|Jeppesen|ForeFlight|Honeywell|Bose|Microsoft|MSFS|X-Plane|Prepar3D|FlightGear|Saitek|Logitech|Thrustmaster|Honeycomb|Arduino|Raspberry|Concorde|Goodyear|Red Bull|USPA|NASA|NOAA|Star Trek|X-Files|Ancient Aliens|Roswell|Area 51|resistance is futile)\b/i;
  assert.doesNotMatch(text, brands);
  const british = /\b(colour|aeroplane|centre|metre|licence|favour|organis|realis|grey|programme|tyre|manoeuvr|travell|cancell)/i;
  assert.doesNotMatch(text, british);
  const bonus = IDEAS.filter((c) => c.section === 'bonus');
  assert.ok(bonus.length >= 2);
  assert.doesNotMatch(JSON.stringify(bonus), /\b(FAA|CFR|AIM|president|senator|army|navy|air force|police|government|stupid|idiot|crazy|dumb)\b/i);
});

test('routes: #/catalog and #/catalog/<id>', () => {
  assert.deepEqual(catalogRoute('#/catalog'), { view: 'catalog' });
  assert.deepEqual(catalogRoute('#/catalog/'), { view: 'catalog' });
  assert.deepEqual(catalogRoute('#/catalog/mic-clicks'), { view: 'notes', id: 'mic-clicks' });
  assert.equal(catalogRoute('#vor'), null);
  assert.equal(catalogRoute(''), null);
  assert.equal(catalogHref('g-force'), '#/catalog/g-force');
});

const GROUP_ORDER = ['start', 'cockpit', 'how-planes-fly', 'navigation', 'weather', 'radio', 'airports', 'fly-it', 'safety', 'test-prep',
  'advanced', 'aircraft', 'jobs', 'pilot-life', 'home-sim', 'build-sim', 'saucer'];

test('groups: every id is in exactly one group', () => {
  const slugs = new Set(GROUPS.map((g) => g.slug));
  for (const c of IDEAS) assert.ok(typeof c.group === 'string' && slugs.has(c.group), `${c.id}: group "${c.group}"`);
  const seen = catalogGroups(COURSES).flatMap((g) => g.cards.map((c) => c.id));
  assert.equal(seen.length, IDEAS.length);
  assert.equal(new Set(seen).size, IDEAS.length, 'an id appears in two groups');
  assert.equal(groupOf('vor').slug, 'navigation');
  assert.equal(groupOf('nope'), null);
});

test('groups: every group has at least one course; counts and status mix add up', () => {
  for (const g of catalogGroups(COURSES)) {
    assert.ok(g.total >= 1, `${g.slug} is empty`);
    assert.equal(Object.values(g.mix).reduce((a, b) => a + b, 0), g.total, g.slug);
    assert.equal(g.released, g.cards.filter((c) => c.status === 'released').length, g.slug);
    assert.ok(g.title && g.line, g.slug);
    assert.ok(g.art || g.collage.length || g.cards.every((c) => !c.art), `${g.slug}: art, a collage, or a placeholder when no course has art`);
  }
  assert.equal(catalogGroups(COURSES).reduce((n, g) => n + g.released, 0), COURSES.length);
  const saucer = GROUPS.find((g) => g.slug === 'saucer');
  assert.ok(saucer.fiction);
  for (const c of IDEAS) assert.equal(c.group === 'saucer', c.status === 'bonus', `${c.id}: bonus <=> saucer group`);
});

test('groups: the order is stable (17 groups, order 1..17, as Lewis listed them)', () => {
  assert.deepEqual(GROUPS.map((g) => g.slug), GROUP_ORDER);
  assert.deepEqual(GROUPS.map((g) => g.order), GROUP_ORDER.map((_, i) => i + 1));
  assert.deepEqual(catalogGroups([]).map((g) => g.slug), GROUP_ORDER);
});

test('landing cards carry their group name', () => {
  for (const c of catalog(COURSES)) assert.equal(c.group, GROUPS.find((g) => g.slug === IDEAS.find((i) => i.id === c.id).group).title, c.id);
  assert.deepEqual(catalogRoute('#/catalog/group/radio'), { view: 'group', slug: 'radio' });
  assert.equal(groupHref('fly-it'), '#/catalog/group/fly-it');
});

test('home page: big cards by category (released first), considering ideas by category with the bonus last', async () => {
  const { landingSections } = await import('../src/courses/curriculum.js');
  const home = landingSections(COURSES);
  const big = home.groups.flatMap((g) => g.cards.map((c) => c.id));
  assert.deepEqual([...big].sort(), [...CURRICULUM.map((r) => r.id), ...COURSES.filter((c) => c.fiction).map((c) => c.id)].sort());
  for (const g of home.groups) assert.equal(g.fiction, !!GROUPS.find((x) => x.slug === g.slug).fiction, g.slug);
  assert.ok(home.groups.every((g) => g.cards.length));
  const order = GROUPS.map((g) => g.slug);
  assert.ok(home.groups.every((g, i) => !i || order.indexOf(g.slug) > order.indexOf(home.groups[i - 1].slug)));
  for (const g of home.groups) assert.ok(g.cards.every((c, i) => !i || g.cards[i - 1].released || !c.released), g.slug);
  const ideas = home.considering.flatMap((g) => g.ideas.map((i) => i.id));
  assert.deepEqual([...ideas].sort(), IDEAS.filter((i) => ['considering', 'bonus'].includes(i.status) && !COURSES.some((c) => c.id === i.id)).map((i) => i.id).sort());
  assert.equal(home.considering.at(-1).slug, 'saucer');
  assert.equal(home.considering.at(-1).title, 'Made-up fun');
});
