// Drawings for the accidents course: small labeled cards used as mnemonic
// grids (definitions, the notification trigger list, report deadlines,
// wreckage rules). Own drawings, schematic, no photos of real wreckage.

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

/** A number of days as a dotted track with the deadline marked. */
export function daysSvg({ count = 10, mark = null, label = '' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#f4f1e6"/>`;
  const cols = Math.min(count, 10), w = 216 / cols;
  for (let i = 0; i < count; i++) {
    const x = 12 + i * w, y = 70;
    s += `<rect x="${x}" y="${y}" width="${w - 3}" height="26" rx="3" fill="${i === mark ? '#ff9f1c' : '#dfe6ee'}" stroke="#9aa8b6" stroke-width="0.5"/>`;
    s += `<text x="${x + (w - 3) / 2}" y="${y + 17}" font-size="8" text-anchor="middle" fill="#10263d">${i + 1}</text>`;
  }
  s += `<text x="12" y="26" font-size="10" font-weight="700" fill="#10263d">${esc(label)}</text>`;
  s += `<text x="12" y="150" font-size="8" fill="#5a4a2a">one box = one day</text>`;
  return wrap(s, `${count}-day track`, size);
}

/** A broken airplane shape with wreckage markers and an off-limits ring. */
export function wreckSvg({ rescue = false, moved = false } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#2b3440"/>`;
  s += `<circle cx="120" cy="95" r="58" fill="none" stroke="${moved ? '#6a7684' : '#d8453a'}" stroke-width="2" stroke-dasharray="6 5"/>`;
  s += `<path d="M90 90 L150 90 L170 100 L150 95 L140 118 L130 95 L110 95 L100 118 L90 95 L70 100 Z" fill="#8b949e" stroke="#444"/>`;
  if (rescue) s += `<circle cx="120" cy="95" r="8" fill="#ffd84a"/><text x="120" y="98" font-size="6" text-anchor="middle" fill="#10263d">OK</text>`;
  s += `<text x="8" y="12" font-size="8" fill="#c9d1d9">${moved ? 'moved: photograph first' : 'do not disturb the wreckage'}</text>`;
  return wrap(s, 'Wreckage at the scene', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'cards': return cardsSvg(scene, size);
    case 'list': return listSvg(scene, size);
    case 'days': return daysSvg(scene, size);
    case 'wreck': return wreckSvg(scene, size);
    default: return '';
  }
}
