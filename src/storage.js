// Progress storage. IndexedDB through the vendored anywhere-store library,
// with a localStorage fallback and a plain in-memory store as a last resort.
// Export/import uses one small JSON format no matter which store is active.

export const APP_ID = 'avioweave-ground-school';
export const EXPORT_FORMAT = 'avioweave-ground-school-progress';

// anywhere-store record IDs are ULIDs. Derive a stable ULID-shaped ID from a
// key ("phonetic:B") so each card always maps to the same record.
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function keyToId(key) {
  let out = '0';
  let h = 2166136261;
  for (let i = 0; i < 25; i++) {
    for (const ch of key + '#' + i) {
      h ^= ch.charCodeAt(0);
      h = Math.imul(h, 16777619) >>> 0;
    }
    out += CROCKFORD[h % 32];
  }
  return out;
}

export function localStore(storage, prefix = APP_ID + ':') {
  return {
    kind: 'localStorage',
    async loadAll() {
      const raw = storage.getItem(prefix + 'state');
      return raw ? JSON.parse(raw) : { cards: {}, settings: {} };
    },
    async saveCards(courseId, cards) {
      const state = await this.loadAll();
      state.cards = state.cards || {};
      for (const c of cards) state.cards[`${courseId}:${c.id}`] = c;
      storage.setItem(prefix + 'state', JSON.stringify(state));
    },
    async saveSettings(settings) {
      const state = await this.loadAll();
      state.settings = settings;
      storage.setItem(prefix + 'state', JSON.stringify(state));
    },
    async clear() { storage.removeItem(prefix + 'state'); }
  };
}

export function memoryStore() {
  let state = { cards: {}, settings: {} };
  return {
    kind: 'memory',
    async loadAll() { return structuredClone(state); },
    async saveCards(courseId, cards) { for (const c of cards) state.cards[`${courseId}:${c.id}`] = { ...c }; },
    async saveSettings(settings) { state.settings = { ...settings }; },
    async clear() { state = { cards: {}, settings: {} }; }
  };
}

export async function anywhereStore(open) {
  const store = await open({ appId: APP_ID, backend: 'indexeddb' });
  const cardsCol = store.collection('cards');
  const settingsCol = store.collection('settings');
  const safeId = keyToId;
  return {
    kind: 'IndexedDB',
    async loadAll() {
      const cards = {};
      let cursor = null;
      do {
        const page = await cardsCol.list({ limit: 500, cursor });
        for (const r of page.items) if (!r.deleted && r.data && r.data.key) cards[r.data.key] = r.data.card;
        cursor = page.cursor;
      } while (cursor);
      const s = await settingsCol.get(keyToId('settings'));
      return { cards, settings: (s && s.data) || {} };
    },
    async saveCards(courseId, cards) {
      for (const c of cards) {
        const key = `${courseId}:${c.id}`;
        await cardsCol.put({ id: safeId(key), type: 'Card', data: { key, card: c } });
      }
    },
    async saveSettings(settings) {
      await settingsCol.put({ id: keyToId('settings'), type: 'Settings', data: settings });
    },
    async clear() {
      const all = await this.loadAll();
      for (const key of Object.keys(all.cards)) await cardsCol.delete(safeId(key));
    }
  };
}

/** Try IndexedDB, then localStorage, then memory. */
export async function openProgressStore({ open, storage } = {}) {
  if (open) {
    try {
      const s = await anywhereStore(open);
      await s.loadAll();
      return s;
    } catch { /* fall through */ }
  }
  if (storage) {
    try {
      const probe = APP_ID + ':probe';
      storage.setItem(probe, '1');
      storage.removeItem(probe);
      return localStore(storage);
    } catch { /* fall through */ }
  }
  return memoryStore();
}

export function exportProgress(state, now = new Date()) {
  return JSON.stringify({
    format: EXPORT_FORMAT,
    version: 1,
    exportedAt: now.toISOString(),
    cards: state.cards,
    settings: state.settings
  }, null, 2) + '\n';
}

export function parseImport(text) {
  const data = JSON.parse(text);
  if (data.format !== EXPORT_FORMAT || data.version !== 1 || typeof data.cards !== 'object') {
    throw new Error('This file is not a Ground School progress file.');
  }
  const cards = {};
  for (const [key, c] of Object.entries(data.cards)) {
    if (!c || typeof c !== 'object' || typeof c.box !== 'number' || !/^[a-z0-9-]+:[A-Z0-9]$/.test(key)) continue;
    cards[key] = { ...c, box: Math.max(0, Math.min(5, Math.round(c.box))) };
  }
  return { cards, settings: data.settings && typeof data.settings === 'object' ? data.settings : {} };
}
