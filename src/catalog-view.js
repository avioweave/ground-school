// The Course catalog (#/catalog) and one notes page per idea (#/catalog/<id>).
// Data: data/catalog.json through src/courses/curriculum.js. The catalog may
// scroll (it is a catalog); course views still must fit the screen.
import { catalogSections, ideaById, STATUS_LABELS, STATUS_ORDER, IDEAS } from './courses/curriculum.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export const catalogHref = (id) => '#/catalog/' + encodeURIComponent(id);

/** Parse the hash: { view: 'catalog' } | { view: 'notes', id } | null. */
export function catalogRoute(hash) {
  const m = /^#\/catalog(?:\/([^/?#]+))?\/?$/.exec(hash || '');
  if (!m) return null;
  return m[1] ? { view: 'notes', id: decodeURIComponent(m[1]) } : { view: 'catalog' };
}

function badge(status) {
  return el('span', 'badge badge-' + status, STATUS_LABELS[status]);
}

function artNode(card, sizes) {
  if (!card.art) {
    const ph = el('div', 'cc-art cat-ph');
    ph.setAttribute('aria-hidden', 'true');
    return ph;
  }
  const img = document.createElement('img');
  img.src = card.art.src;
  img.srcset = card.art.srcset;
  img.sizes = sizes;
  img.width = card.art.width;
  img.height = card.art.height;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.className = 'cc-art';
  return img;
}

const CARD_SIZES = '(max-width: 580px) calc(100vw - 32px), (max-width: 920px) calc(50vw - 30px), (max-width: 1240px) calc(33vw - 30px), 360px';

function catalogCard(card) {
  const li = el('li');
  li.dataset.status = card.status;
  const art = el('article', 'course-card cat-card' + (card.status === 'released' ? '' : ' dim') + (card.status === 'bonus' ? ' is-bonus' : ''));
  art.dataset.course = card.id;
  art.dataset.status = card.status;
  art.append(artNode(card, CARD_SIZES));
  const body = el('div', 'cc-body');
  const h = el('h3');
  const a = el('a', 'cat-link', card.title);
  // Released cards open the course; every other card opens its notes page.
  a.href = card.status === 'released' ? '#' + encodeURIComponent(card.id) : catalogHref(card.id);
  h.append(a);
  const line = el('p', 'cc-line', card.summary);
  const foot = el('p', 'cat-foot');
  foot.append(badge(card.status));
  const notes = el('a', 'cat-notes', 'Notes');
  notes.href = catalogHref(card.id);
  notes.setAttribute('aria-label', `Notes: ${card.title}`);
  foot.append(notes);
  body.append(h, line, foot);
  art.append(body);
  li.append(art);
  return li;
}

/** Draw the catalog into root. filter = 'all' or a status; onFilter(status) re-renders. */
export function renderCatalog(root, courses, filter, onFilter) {
  root.innerHTML = '';
  const sections = catalogSections(courses);
  const all = sections.flatMap((s) => s.cards);
  const nav = el('nav', 'cat-top');
  const home = el('a', 'cat-back', '← Courses');
  home.href = '#';
  nav.append(home);
  root.append(nav);
  const head = el('div', 'landing-head');
  const h1 = el('h1', null, 'Course catalog');
  h1.id = 'catalog-title';
  head.append(h1, el('p', 'landing-intro', `Every course idea for Ground School, ${all.length} in all: the ones you can open today, the ones being built, and the ones we are thinking about. Each card has a notes page.`));
  root.append(head);

  const bar = el('div', 'cat-filter');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Show by status');
  bar.append(el('span', 'cat-filter-label', 'Show:'));
  for (const s of ['all', ...STATUS_ORDER]) {
    const n = s === 'all' ? all.length : all.filter((c) => c.status === s).length;
    const b = el('button', 'cat-filter-btn' + (s === 'all' ? '' : ' f-' + s), `${s === 'all' ? 'All' : STATUS_LABELS[s]} (${n})`);
    b.type = 'button';
    b.dataset.filter = s;
    b.setAttribute('aria-pressed', String(filter === s));
    b.addEventListener('click', () => onFilter(s));
    bar.append(b);
  }
  root.append(bar);

  for (const s of sections) {
    const cards = s.cards.filter((c) => filter === 'all' || c.status === filter);
    const sec = el('section', 'cat-section' + (s.fiction ? ' bonus' : ''));
    sec.dataset.section = s.id;
    sec.hidden = !cards.length;
    const h2 = el('h2', 'cat-h2', s.title);
    h2.id = 'cat-' + s.id;
    sec.setAttribute('aria-labelledby', h2.id);
    sec.append(h2);
    if (s.fiction) {
      const banner = el('p', 'bonus-banner', 'Made-up fun. Everything below is a joke, not flying advice: no saucers were harmed, and none exist.');
      banner.setAttribute('role', 'note');
      sec.append(banner);
    } else sec.append(el('p', 'cat-line', s.line));
    const ul = el('ul', 'course-cards cat-cards');
    for (const c of cards) ul.append(catalogCard(c));
    sec.append(ul);
    root.append(sec);
  }
}

function factMark(item) {
  if (typeof item === 'string') return [item, null];
  if (item.verify) {
    const m = el('span', 'mark mark-verify', 'to be verified when built');
    return [item.text, m];
  }
  const m = el('span', 'mark mark-checked', `checked: ${item.checked} (${item.on})`);
  return [item.text, m];
}

/** Draw the notes page for id into root. Returns the idea, or null when unknown. */
export function renderNotes(root, id, courses) {
  root.innerHTML = '';
  const nav = el('nav', 'cat-top');
  const back = el('a', 'cat-back', '← Course catalog');
  back.href = '#/catalog';
  back.id = 'notes-back';
  nav.append(back);
  root.append(nav);
  const idea = ideaById(id, courses);
  if (!idea) {
    const h1 = el('h1', 'notes-title', 'No such course idea');
    h1.id = 'notes-title';
    root.append(h1, el('p', 'notes-summary', `There is no course idea called “${id}”. The catalog lists them all.`));
    return null;
  }
  const art = el('article', 'notes' + (idea.fiction ? ' is-bonus' : ''));
  art.dataset.course = idea.id;
  if (idea.fiction) {
    const banner = el('p', 'bonus-banner', 'Bonus: made-up fun. None of this is real, and none of it is flying advice.');
    banner.setAttribute('role', 'note');
    art.append(banner);
  }
  const top = el('div', 'notes-top');
  const pic = el('div', 'notes-art' + (idea.status === 'released' ? '' : ' dim'));
  pic.append(artNode(idea, '(max-width: 760px) calc(100vw - 32px), 560px'));
  const intro = el('div', 'notes-intro');
  const h1 = el('h1', 'notes-title', idea.title);
  h1.id = 'notes-title';
  const meta = el('p', 'notes-meta');
  meta.append(badge(idea.status), el('span', 'notes-section', idea.sectionTitle));
  intro.append(meta, h1, el('p', 'notes-summary', idea.summary));
  if (idea.course) {
    const open = el('a', 'notes-open', 'Open the course →');
    open.href = '#' + encodeURIComponent(idea.id);
    open.id = 'notes-open';
    intro.append(open);
  }
  top.append(pic, intro);
  art.append(top);

  const cols = el('div', 'notes-cols');
  const left = el('section', 'notes-block');
  left.append(el('h2', null, idea.status === 'released' ? 'What it covers' : idea.fiction ? 'What it would cover (allegedly)' : 'What it would cover'));
  const ul = el('ul', 'notes-cover');
  let marked = false;
  for (const item of idea.cover) {
    const [text, mark] = factMark(item);
    const li = el('li', null, text);
    if (mark) { li.append(' ', mark); marked = true; }
    ul.append(li);
  }
  left.append(ul);
  if (marked) {
    left.append(el('p', 'notes-key', '“To be verified when built” marks a real-world fact nobody has checked yet. “Checked” names the current FAA source it was checked against.'));
  }
  cols.append(left);

  const right = el('div', 'notes-side');
  if (idea.related.length) {
    const rel = el('section', 'notes-block');
    rel.append(el('h2', null, 'Related courses'));
    const rl = el('ul', 'notes-related');
    for (const rid of idea.related) {
      const r = ideaById(rid, courses);
      if (!r) continue;
      const li = el('li');
      const a = el('a', null, r.title);
      a.href = catalogHref(r.id);
      li.append(a, ' ', badge(r.status));
      rl.append(li);
    }
    rel.append(rl);
    right.append(rel);
  }
  const src = el('section', 'notes-block');
  src.append(el('h2', null, idea.fiction ? 'Sources (also made up)' : idea.course ? 'Sources' : 'Sources to use'));
  const sl = el('ul', 'notes-sources');
  const sources = idea.course?.sources?.length ? idea.course.sources : idea.sources.map((t) => ({ title: t }));
  for (const s of sources) {
    const li = el('li');
    if (s.url) { const a = el('a', null, s.title); a.href = s.url; a.rel = 'noopener'; li.append(a); } else li.textContent = s.title;
    sl.append(li);
  }
  if (!sources.length) sl.append(el('li', null, 'Hands-on guides; no FAA document applies.'));
  src.append(sl);
  right.append(src);
  cols.append(right);
  art.append(cols);
  root.append(art);
  return idea;
}

export const ALL_IDEA_IDS = IDEAS.map((c) => c.id);
