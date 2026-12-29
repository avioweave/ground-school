import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localStore, memoryStore, openProgressStore, exportProgress, parseImport, keyToId } from '../src/storage.js';
import { staticPlan, pickFormat } from '../src/audio.js';
import { makeRng } from '../src/drill.js';
import { VERSION } from '../src/index.js';
import { readFileSync } from 'node:fs';

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _m: m
  };
}

test('package version matches VERSION', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.version, VERSION);
  assert.equal(pkg.name, '@lewismoten/avioweave-ground-school');
});

test('localStorage store saves cards per course and settings', async () => {
  const ls = fakeLocalStorage();
  const s = localStore(ls);
  await s.saveCards('phonetic', [{ id: 'B', box: 2 }, { id: '9', box: 1 }]);
  await s.saveSettings({ mode: 'read' });
  const again = await localStore(ls).loadAll();
  assert.equal(again.cards['phonetic:B'].box, 2);
  assert.equal(again.cards['phonetic:9'].box, 1);
  assert.equal(again.settings.mode, 'read');
  await s.clear();
  assert.deepEqual((await s.loadAll()).cards, {});
});

test('openProgressStore falls back from IndexedDB to localStorage to memory', async () => {
  const failingOpen = async () => { throw new Error('no IndexedDB'); };
  const a = await openProgressStore({ open: failingOpen, storage: fakeLocalStorage() });
  assert.equal(a.kind, 'localStorage');
  const blocked = { setItem() { throw new Error('blocked'); }, getItem() { return null; }, removeItem() {} };
  const b = await openProgressStore({ open: failingOpen, storage: blocked });
  assert.equal(b.kind, 'memory');
  await b.saveCards('phonetic', [{ id: 'A', box: 3 }]);
  assert.equal((await b.loadAll()).cards['phonetic:A'].box, 3);
  assert.equal(memoryStore().kind, 'memory');
});

test('anywhere-store backend writes ULID record IDs that stay stable', async () => {
  const { open } = await import('../vendor/anywhere-store/anywhere-store.js');
  const s = await openProgressStore({ open: (cfg) => open({ ...cfg, backend: 'memory' }) });
  assert.equal(s.kind, 'IndexedDB');
  await s.saveCards('phonetic', [{ id: 'B', box: 2 }]);
  await s.saveCards('phonetic', [{ id: 'B', box: 3 }]);
  await s.saveSettings({ mode: 'speak' });
  const all = await s.loadAll();
  assert.deepEqual(Object.keys(all.cards), ['phonetic:B']);
  assert.equal(all.cards['phonetic:B'].box, 3);
  assert.equal(all.settings.mode, 'speak');
  assert.match(keyToId('phonetic:B'), /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
  assert.notEqual(keyToId('phonetic:B'), keyToId('phonetic:D'));
  const ids36 = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].map((c) => keyToId('phonetic:' + c));
  assert.equal(new Set(ids36).size, 36, 'every card has its own record (v0.1.0 collided)');
  const many = Array.from({ length: 5000 }, (_, i) => keyToId('course' + (i % 50) + ':' + i));
  assert.equal(new Set(many).size, many.length);
});

test('export and import round trip; bad files are refused', () => {
  const text = exportProgress({ cards: { 'phonetic:B': { id: 'B', box: 4 } }, settings: { mode: 'read' } }, new Date('2026-12-28T12:00:00Z'));
  const back = parseImport(text);
  assert.equal(back.cards['phonetic:B'].box, 4);
  assert.equal(back.settings.mode, 'read');
  assert.throws(() => parseImport('{"format":"other"}'), /not a progress file/);
  // Each pack names its own format (pack.json "storage"); the aviation pack keeps its original one.
  const AV = 'avioweave-ground-school-progress';
  const odd = parseImport(JSON.stringify({ format: AV, version: 1, cards: { 'phonetic:B': { box: 99 }, 'bad key': { box: 1 } } }), AV);
  assert.throws(() => parseImport(JSON.stringify({ format: AV, version: 1, cards: {} })), /not a progress file/, 'another pack\'s file is refused');
  assert.equal(JSON.parse(exportProgress({ cards: {}, settings: {} }, new Date(), AV)).format, AV);
  assert.deepEqual(Object.keys(odd.cards), ['phonetic:B']);
  assert.equal(odd.cards['phonetic:B'].box, 7, 'clamped to the top keep-it-fresh box');
});

test('static plan: none at level 0, more crackle and dropouts as the level rises', () => {
  const off = staticPlan(0, 2, makeRng(1));
  assert.equal(off.crackles.length + off.dropouts.length, 0);
  assert.equal(off.noise, 0);
  const low = staticPlan(0.2, 2, makeRng(1));
  const high = staticPlan(0.9, 2, makeRng(1));
  assert.ok(high.crackles.length > low.crackles.length);
  assert.equal(low.dropouts.length, 0);
  assert.ok(high.dropouts.length > 0);
  assert.ok(high.noise > low.noise && high.squelch > low.squelch);
  for (const d of high.dropouts) assert.ok(d.t >= 0 && d.t < 2 && d.len < 0.2);
});

test('format choice prefers Opus and falls back to MP3', () => {
  assert.equal(pickFormat((t) => (t.includes('opus') ? 'probably' : '')), 'ogg');
  assert.equal(pickFormat(() => ''), 'mp3');
  assert.equal(pickFormat(null), 'mp3');
});

test('all 36 cards survive a save and load through anywhere-store', async () => {
  const { open } = await import('../vendor/anywhere-store/anywhere-store.js');
  const s = await openProgressStore({ open: (cfg) => open({ ...cfg, backend: 'memory' }) });
  const ids = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
  await s.saveCards('phonetic', ids.map((id, i) => ({ id, box: i % 6, last: i })));
  const all = await s.loadAll();
  assert.equal(Object.keys(all.cards).length, 36);
  for (const [i, id] of ids.entries()) assert.equal(all.cards['phonetic:' + id].box, i % 6, id);
});

test('overlapping saves keep the newest copy of a card', async () => {
  const { open } = await import('../vendor/anywhere-store/anywhere-store.js');
  const s = await openProgressStore({ open: (cfg) => open({ ...cfg, backend: 'memory' }) });
  const ids = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
  const big = s.saveCards('phonetic', ids.map((id) => ({ id, box: 2, last: 1 })));
  const small = s.saveCards('phonetic', [{ id: 'X', box: 3, last: 2 }]);
  await Promise.all([big, small]);
  assert.equal((await s.loadAll()).cards['phonetic:X'].box, 3);
});
