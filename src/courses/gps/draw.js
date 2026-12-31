// Drawings for the GPS navigation course: small labeled cards, lists and
// a satellite-count gauge used as mnemonic grids (RAIM, WAAS, direct-to,
// nearest airport, TSO/handheld, database/NOTAM currency). Own drawings,
// schematic, no photos of real avionics units.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

/** Up to six cards: [{ big, small }]; `hl` index lights one (or an array of indices). */
export function cardsSvg({ cards = [], hl = null } = {}, size = 280) {
  const lit = Array.isArray(hl) ? hl : [hl];
  let s = `<rect width="240" height="170" fill="#1d2733"/>`;
  cards.forEach((c, i) => {
    const x = 10 + (i % 3) * 76, y = 14 + Math.floor(i / 3) * 76;
    const on = lit.includes(i);
    s += `<rect x="${x}" y="${y}" width="68" height="66" rx="5" fill="${on ? '#ffd84a' : '#f4f1e6'}" stroke="#555"/>`;
    s += `<text x="${x + 34}" y="${y + 28}" font-size="${c.big.length > 5 ? 11 : 16}" text-anchor="middle" font-weight="800" fill="#10263d">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${x + 34}" y="${y + 44 + k * 10}" font-size="7.5" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Cards', size);
}

/** A short list of lines; `hl` index highlights one line. */
export function listSvg({ lines = [], hl = null, title = '' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#1b222b"/>`;
  s += `<text x="10" y="16" font-size="9" font-weight="700" fill="#c9d1d9">${esc(title)}</text>`;
  lines.slice(0, 9).forEach((ln, i) => {
    const y = 30 + i * 15;
    const on = i === hl;
    if (on) s += `<rect x="4" y="${y - 10}" width="232" height="14" rx="3" fill="#ffd84a22" stroke="#ffd84a"/>`;
    s += `<text x="10" y="${y}" font-size="8" fill="${on ? '#ffd84a' : '#c9d1d9'}">${esc(ln)}</text>`;
  });
  return wrap(s, title || 'List', size);
}

/** Satellite dots around a receiver: `lit` of them highlighted, a caption line below. */
export function satsSvg({ total = 8, lit = 5, caption = '' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#0e1620"/>`;
  s += `<circle cx="120" cy="78" r="10" fill="#20def2"/>`;
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2 - Math.PI / 2;
    const r = 55;
    const x = 120 + Math.cos(a) * r, y = 78 + Math.sin(a) * r;
    const on = i < lit;
    s += `<line x1="120" y1="78" x2="${x}" y2="${y}" stroke="${on ? '#ffd84a66' : '#333'}" stroke-width="1"/>`;
    s += `<circle cx="${x}" cy="${y}" r="7" fill="${on ? '#ffd84a' : '#3a4452'}" stroke="#111"/>`;
  }
  caption.split('\n').forEach((ln, k) => { s += `<text x="120" y="${145 + k * 13}" font-size="10" text-anchor="middle" fill="#c9d1d9">${esc(ln)}</text>`; });
  return wrap(s, `${lit} of ${total} satellites`, size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'cards': return cardsSvg(scene, size);
    case 'list': return listSvg(scene, size);
    case 'sats': return satsSvg(scene, size);
    default: return '';
  }
}
