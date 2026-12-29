// Drawings for the airworthiness course: document cards, a simple panel of
// labeled gauges, a calendar strip for inspection intervals and an
// "INOPERATIVE" placard on a switch. Own drawings, schematic.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

/** Up to six cards: [{ big, small }]; `hl` index lights one. */
export function cardsSvg({ cards = [], hl = null } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#1d2733"/>`;
  cards.forEach((c, i) => {
    const x = 10 + (i % 3) * 76, y = 14 + Math.floor(i / 3) * 76;
    s += `<rect x="${x}" y="${y}" width="68" height="66" rx="5" fill="${i === hl ? '#ffd84a' : '#f4f1e6'}" stroke="#555"/>`;
    s += `<text x="${x + 34}" y="${y + 28}" font-size="${c.big.length > 4 ? 12 : 18}" text-anchor="middle" font-weight="800" fill="#10263d">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${x + 34}" y="${y + 44 + k * 10}" font-size="8" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Document cards', size);
}

/** A panel of round gauges with names; `hl` = names to light, `x` = names crossed out (inoperative). */
export function panelSvg({ gauges = [], hl = [], x = [], note = '' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#2b3440"/><rect x="8" y="18" width="224" height="132" rx="8" fill="#1b222b" stroke="#566"/>`;
  gauges.slice(0, 8).forEach((g, i) => {
    const cx = 36 + (i % 4) * 56, cy = 54 + Math.floor(i / 4) * 62;
    const on = hl.includes(g), off = x.includes(g);
    s += `<circle cx="${cx}" cy="${cy}" r="20" fill="#0d1117" stroke="${on ? '#ffd84a' : '#889'}" stroke-width="${on ? 3 : 1.2}"/>`;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + 12}" y2="${cy - 9}" stroke="#e6edf3" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="2" fill="#e6edf3"/>`;
    if (off) s += `<path d="M${cx - 16} ${cy - 16} L${cx + 16} ${cy + 16} M${cx + 16} ${cy - 16} L${cx - 16} ${cy + 16}" stroke="#d8453a" stroke-width="3"/>`;
    g.split('\n').forEach((ln, k) => { s += `<text x="${cx}" y="${cy + 31 + k * 8}" font-size="7.5" text-anchor="middle" fill="#c9d1d9">${esc(ln)}</text>`; });
  });
  s += `<text x="8" y="12" font-size="8" fill="#c9d1d9">${esc(note || 'instrument panel, schematic')}</text>`;
  return wrap(s, 'Instrument panel', size);
}

/** A strip of calendar months; `marks` lights some. */
export function monthsSvg({ count = 24, marks = [], label = '' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#f4f1e6"/>`;
  const cols = 12, w = 216 / cols, h = 22;
  for (let i = 0; i < count; i++) {
    const x = 12 + (i % cols) * w, y = 40 + Math.floor(i / cols) * (h + 4);
    s += `<rect x="${x}" y="${y}" width="${w - 2}" height="${h}" rx="2" fill="${marks.includes(i) ? '#ff9f1c' : '#dfe6ee'}" stroke="#9aa8b6" stroke-width="0.5"/>`;
  }
  s += `<text x="12" y="26" font-size="10" font-weight="700" fill="#10263d">${esc(label)}</text>`;
  s += `<text x="12" y="150" font-size="8" fill="#5a4a2a">one box = one calendar month</text>`;
  return wrap(s, `Calendar of ${count} months`, size);
}

/** A switch with an "INOPERATIVE" placard. */
export function placardSvg({ what = 'LANDING LIGHT' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#2b3440"/><rect x="60" y="30" width="120" height="100" rx="8" fill="#1b222b" stroke="#566"/>`;
  s += `<rect x="112" y="48" width="16" height="34" rx="4" fill="#8b949e"/><rect x="114" y="50" width="12" height="14" rx="3" fill="#c9d1d9"/>`;
  s += `<text x="120" y="96" font-size="8" text-anchor="middle" fill="#c9d1d9">${esc(what)}</text>`;
  s += `<g transform="rotate(-6 120 112)"><rect x="70" y="100" width="100" height="24" rx="3" fill="#ffd84a" stroke="#8a6d00"/><text x="120" y="117" font-size="12" font-weight="800" text-anchor="middle" fill="#10263d">INOPERATIVE</text></g>`;
  s += `<text x="8" y="12" font-size="8" fill="#c9d1d9">switch with a placard, schematic</text>`;
  return wrap(s, 'Switch with an inoperative placard', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'cards': return cardsSvg(scene, size);
    case 'panel': return panelSvg(scene, size);
    case 'months': return monthsSvg(scene, size);
    case 'placard': return placardSvg(scene, size);
    default: return '';
  }
}
