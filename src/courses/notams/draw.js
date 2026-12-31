// Drawings for the maintenance course: small labeled cards and lists used
// as mnemonic grids (who may do preventive maintenance, the Appendix A
// task list, logbook entry fields, inspection record fields, AD status
// fields). Own drawings, schematic, no photos of real aircraft parts.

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

/** Two bars comparing an interval in two units (e.g. 12 months vs 100 hours). */
export function compareBarsSvg({ a = { label: '', value: 1, max: 1 }, b = { label: '', value: 1, max: 1 }, hl = null } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#f4f1e6"/>`;
  const bars = [a, b];
  bars.forEach((bar, i) => {
    const x = 20 + i * 110, w = 80, maxH = 110, h = Math.max(8, Math.round((bar.value / bar.max) * maxH));
    const on = hl === i;
    s += `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}" rx="4" fill="${on ? '#ff9f1c' : '#20def2'}" stroke="#10263d"/>`;
    s += `<text x="${x + w / 2}" y="${150 - h - 6}" font-size="11" font-weight="800" text-anchor="middle" fill="#10263d">${esc(bar.value)}</text>`;
    bar.label.split('\n').forEach((ln, k) => { s += `<text x="${x + w / 2}" y="${160 + k * 9}" font-size="8" text-anchor="middle" fill="#10263d">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Comparison', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'cards': return cardsSvg(scene, size);
    case 'list': return listSvg(scene, size);
    case 'bars': return compareBarsSvg(scene, size);
    default: return '';
  }
}
