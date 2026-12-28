// Drawings for the decision-making course: memory-aid letter cards (PAVE,
// IMSAFE, DECIDE, 3P, CARE, TEAM, 5 Ps), a pilot with a thought bubble for the
// hazardous attitudes, the risk assessment matrix, and small schematic scenes
// for hazards and operational pitfalls. Own drawings, made live as SVG.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const text = (x, y, s, { size = 10, fill = '#10263d', weight = 400, anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
/** Split a string into lines of at most `n` characters, on spaces. */
export function lines(s, n) {
  const out = [];
  let cur = '';
  for (const w of String(s).split(' ')) {
    if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) out.push(cur);
  return out;
}

// A small airplane seen from the side, nose to the right.
const plane = (x, y, rot = 0, fill = '#ffd84a') =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-16 -1 L10 -2 Q16 -1 17 1 Q16 3 10 3 L-14 3 Z" fill="${fill}" stroke="#111" stroke-width="0.8"/>` +
  `<path d="M-14 -1 L-18 -9 L-13 -9 L-9 -1 Z" fill="${fill}" stroke="#111" stroke-width="0.8"/><path d="M-3 -2 L3 -2 L1 -4 L-2 -4 Z" fill="#9fc3e6" stroke="#111" stroke-width="0.5"/>` +
  `<line x1="-6" y1="0" x2="8" y2="0" stroke="#111" stroke-width="1.6"/></g>`;
const cloud = (x, y, w = 60, fill = '#e9eef3') =>
  `<g fill="${fill}" stroke="#9aa7b4" stroke-width="0.8"><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w / 5}"/><ellipse cx="${x - w / 5}" cy="${y - w / 8}" rx="${w / 4}" ry="${w / 6}"/><ellipse cx="${x + w / 6}" cy="${y - w / 7}" rx="${w / 4.5}" ry="${w / 5.5}"/></g>`;
const person = (x, y, fill = '#3f5f80') =>
  `<g transform="translate(${x} ${y})"><circle cy="-22" r="7" fill="#f1c9a5" stroke="#111" stroke-width="0.7"/><path d="M-10 6 L-9 -10 Q0 -16 9 -10 L10 6 Z" fill="${fill}" stroke="#111" stroke-width="0.7"/></g>`;

/**
 * Memory-aid letter cards. tiles: [{ big, small }]. hl: index highlighted.
 * hideHl: hide the highlighted card's word (question pictures). title: small caption.
 */
export function tilesSvg(tiles, { hl = null, hideHl = false, hideAll = false, title = '' } = {}, size = 280) {
  const n = tiles.length;
  const perRow = n === 4 ? 2 : Math.min(3, n);
  const rows = Math.ceil(n / perRow);
  const w = perRow === 2 ? 96 : 70, h = rows === 1 ? 92 : 64, gap = 8;
  const top = title ? 24 : 14;
  let s = `<rect width="240" height="170" fill="#1d2733"/>`;
  if (title) s += text(120, 15, title, { size: 10, fill: '#cfe3f5', weight: 700 });
  tiles.forEach((t, i) => {
    const r = Math.floor(i / perRow), c = i % perRow;
    const inRow = Math.min(perRow, n - r * perRow);
    const x0 = (240 - (inRow * w + (inRow - 1) * gap)) / 2;
    const x = x0 + c * (w + gap), y = top + r * (h + gap);
    const on = i === hl;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${on ? '#ffd84a' : '#f4f1e6'}" stroke="${on ? '#c8102e' : '#555'}" stroke-width="${on ? 2 : 1}"/>`;
    s += text(x + w / 2, y + h / 2 + (rows === 1 ? -4 : 0), t.big, { size: rows === 1 ? 30 : 24, weight: 800 });
    const word = (on && hideHl) ? '?' : hideAll ? '' : t.small;
    lines(word, perRow === 2 ? 17 : 12).slice(0, 2).forEach((ln, k) => {
      s += text(x + w / 2, y + h / 2 + (rows === 1 ? 18 : 15) + k * 10, ln, { size: 8.5, fill: '#333' });
    });
  });
  return wrap(s, 'Memory aid letter cards', size);
}

/** A pilot thinking `quote`. With `name` and `antidote` (intro only) it also shows both. */
export function thoughtSvg({ quote, name = '', antidote = '' }, size = 280) {
  let s = `<rect width="240" height="170" fill="#e8eef4"/>`;
  s += person(46, 140, '#3f5f80') + `<path d="M36 112 Q46 104 56 112" fill="none" stroke="#111" stroke-width="2"/>`;
  s += `<circle cx="66" cy="104" r="3" fill="#fff" stroke="#555"/><circle cx="74" cy="94" r="5" fill="#fff" stroke="#555"/>`;
  s += `<rect x="80" y="${antidote ? 14 : 30}" width="152" height="${antidote ? 62 : 74}" rx="18" fill="#fff" stroke="#555"/>`;
  const ql = lines(`“${quote}”`, 20);
  const qy = (antidote ? 14 : 30) + (antidote ? 31 : 37) - (ql.length - 1) * 8;
  ql.forEach((ln, k) => { s += text(156, qy + k * 16, ln, { size: 14, weight: 700 }); });
  if (name) s += text(46, 162, name, { size: 9, weight: 700 });
  if (antidote) {
    s += `<rect x="86" y="86" width="146" height="70" rx="6" fill="#d9f2df" stroke="#2e7d4f"/>`;
    s += text(159, 100, 'Antidote', { size: 9, fill: '#2e7d4f', weight: 700 });
    lines(antidote, 24).forEach((ln, k) => { s += text(159, 116 + k * 13, ln, { size: 11, weight: 700 }); });
  }
  return wrap(s, 'A pilot with a thought bubble', size);
}

export const LIKELIHOOD = ['Probable', 'Occasional', 'Remote', 'Improbable'];
export const SEVERITY = ['Catastrophic', 'Critical', 'Marginal', 'Negligible'];
// Risk Management Handbook FAA-H-8083-2A, figure 4-1 (rows: likelihood, columns: severity).
export const MATRIX = [
  ['High', 'High', 'Serious', 'Medium'],
  ['High', 'Serious', 'Medium', 'Low'],
  ['Serious', 'Medium', 'Medium', 'Low'],
  ['Medium', 'Medium', 'Medium', 'Low']
];
const LEVEL_FILL = { High: '#d8433a', Serious: '#f2b233', Medium: '#9fd27a', Low: '#ffffff' };

/** Risk matrix. filled: show the levels (intro). cell: [row, col] marked. */
export function matrixSvg({ filled = false, cell = null } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#f3f6f2"/>`;
  const x0 = 72, y0 = 34, cw = 41, ch = 32;
  s += text(x0 + cw * 2, 12, 'Severity →', { size: 9, weight: 700 });
  s += text(36, 28, 'Likelihood ↓', { size: 9, weight: 700 });
  SEVERITY.forEach((v, c) => { s += text(x0 + c * cw + cw / 2, 28, v, { size: 7.4, weight: 700 }); });
  LIKELIHOOD.forEach((v, r) => {
    s += text(x0 - 4, y0 + r * ch + ch / 2 + 3, v, { size: 8.5, weight: 700, anchor: 'end' });
    SEVERITY.forEach((_, c) => {
      const lvl = MATRIX[r][c];
      s += `<rect x="${x0 + c * cw}" y="${y0 + r * ch}" width="${cw}" height="${ch}" fill="${filled ? LEVEL_FILL[lvl] : '#fff'}" stroke="#7a8794"/>`;
      if (filled) s += text(x0 + c * cw + cw / 2, y0 + r * ch + ch / 2 + 3, lvl, { size: 8.5, weight: 700 });
    });
  });
  if (cell) {
    const [r, c] = cell;
    s += `<rect x="${x0 + c * cw + 2}" y="${y0 + r * ch + 2}" width="${cw - 4}" height="${ch - 4}" fill="${filled ? 'none' : '#fff6c9'}" stroke="#1d5fb4" stroke-width="3"/>`;
    if (!filled) s += text(x0 + c * cw + cw / 2, y0 + r * ch + ch / 2 + 5, '?', { size: 15, weight: 800, fill: '#1d5fb4' });
  }
  return wrap(s, 'Risk assessment matrix', size);
}

/** Small schematic scenes. kind: see the switch. note: optional caption (intro only). */
export function sceneSvg(kind, note = '', size = 280) {
  let s = '';
  const sky = (c = '#9fc3e6') => `<rect width="240" height="170" fill="${c}"/>`;
  const ground = (c = '#5d7f3c') => `<path d="M0 150 L40 134 L80 146 L130 124 L180 142 L240 130 L240 170 L0 170 Z" fill="${c}"/>`;
  switch (kind) {
    case 'scud':
      s += sky('#b9c4cf') + `<rect width="240" height="70" fill="#8d99a6"/>` + cloud(40, 70, 70, '#9aa6b2') + cloud(120, 74, 80, '#9aa6b2') + cloud(200, 70, 70, '#9aa6b2');
      s += ground() + plane(110, 112, 0) + `<path d="M150 112 L200 112" stroke="#10263d" stroke-dasharray="4 3"/>`;
      break;
    case 'imc':
      s += sky() + ground() + cloud(170, 80, 130, '#d5dbe1') + cloud(200, 60, 90, '#d5dbe1') + plane(80, 88, 0) + `<path d="M100 88 L130 88" stroke="#10263d" stroke-dasharray="4 3"/>`;
      break;
    case 'getthere':
      s += `<rect width="240" height="170" fill="#eef2e6"/><path d="M24 130 Q120 40 214 120" fill="none" stroke="#1d5fb4" stroke-width="2" stroke-dasharray="6 4"/>`;
      s += `<circle cx="24" cy="130" r="6" fill="#1d5fb4"/><path d="M214 120 L214 96 L230 102 L214 108" fill="#c8102e" stroke="#111" stroke-width="0.7"/>`;
      s += cloud(140, 66, 64, '#6d7782') + `<path d="M134 78 L128 92 L136 92 L130 106" fill="none" stroke="#ffd84a" stroke-width="2.5"/>` + plane(70, 86, -28);
      break;
    case 'peer':
      s += `<rect width="240" height="170" fill="#e8eef4"/>` + person(70, 140, '#7a5c9e') + person(110, 140, '#2e7d4f') + person(170, 140, '#3f5f80');
      s += `<rect x="40" y="30" width="110" height="44" rx="14" fill="#fff" stroke="#555"/><path d="M80 74 L86 90 L92 74" fill="#fff" stroke="#555"/>`;
      s += text(95, 50, 'Everyone else', { size: 10, weight: 700 }) + text(95, 64, 'is going!', { size: 10, weight: 700 });
      break;
    case 'behind':
      s += sky() + ground() + plane(170, 60, 8) + `<path d="M120 52 Q140 44 156 54" fill="none" stroke="#10263d" stroke-dasharray="3 3"/>`;
      s += person(60, 140, '#3f5f80') + text(60, 100, '?!', { size: 18, weight: 800, fill: '#c8102e' });
      break;
    case 'nocheck':
      s += `<rect width="240" height="170" fill="#e8eef4"/><rect x="70" y="16" width="100" height="138" rx="6" fill="#fff" stroke="#555"/>`;
      s += text(120, 34, 'CHECKLIST', { size: 11, weight: 800 });
      for (let i = 0; i < 6; i++) s += `<rect x="82" y="${46 + i * 17}" width="9" height="9" fill="none" stroke="#555"/><line x1="96" y1="${51 + i * 17}" x2="${150 - (i % 3) * 10}" y2="${51 + i * 17}" stroke="#9aa7b4" stroke-width="3"/>`;
      s += `<line x1="60" y1="30" x2="180" y2="150" stroke="#c8102e" stroke-width="5" opacity="0.8"/>`;
      break;
    case 'prop':
      s += `<rect width="240" height="170" fill="#e8eef4"/><ellipse cx="120" cy="85" rx="16" ry="16" fill="#555"/>`;
      s += `<path d="M120 85 L112 12 Q120 4 128 12 Z" fill="#33373d"/><path d="M120 85 L128 158 Q120 166 112 158 Z" fill="#33373d"/>`;
      s += `<path d="M112 46 L117 49 L112 52" fill="#e8eef4"/><circle cx="114" cy="49" r="11" fill="none" stroke="#c8102e" stroke-width="2"/>`;
      break;
    case 'wind':
      s += sky() + `<rect x="20" y="104" width="200" height="22" fill="#4a4d52"/><line x1="30" y1="115" x2="210" y2="115" stroke="#fff" stroke-dasharray="8 6"/>`;
      s += `<line x1="196" y1="40" x2="196" y2="98" stroke="#555" stroke-width="2"/><path d="M196 42 L226 48 L226 58 L196 62 Z" fill="#f08a24" stroke="#111" stroke-width="0.6"/>`;
      s += plane(90, 92, 0) + `<path d="M120 40 L120 86" stroke="#10263d" stroke-width="2"/><path d="M120 90 L115 80 L125 80 Z" fill="#10263d"/>`;
      break;
    case 'waiting':
      s += `<rect width="240" height="170" fill="#e8eef4"/><circle cx="58" cy="64" r="34" fill="#fff" stroke="#555" stroke-width="2"/>`;
      s += `<line x1="58" y1="64" x2="58" y2="40" stroke="#111" stroke-width="2.5"/><line x1="58" y1="64" x2="76" y2="70" stroke="#111" stroke-width="2"/>`;
      s += person(150, 140, '#7a5c9e') + person(186, 140, '#2e7d4f') + `<rect x="128" y="62" width="80" height="26" rx="3" fill="#fff" stroke="#555"/>` + text(168, 79, 'WELCOME!', { size: 10, weight: 800 });
      break;
    case 'scale':
      s += `<rect width="240" height="170" fill="#eef2e6"/><path d="M120 40 L120 140 M90 150 L150 150 M120 140 L110 150 M120 140 L130 150" stroke="#555" stroke-width="3" fill="none"/>`;
      s += `<line x1="50" y1="48" x2="190" y2="62" stroke="#555" stroke-width="3"/><path d="M50 48 L32 92 L68 92 Z M190 62 L172 106 L208 106 Z" fill="none" stroke="#555"/>`;
      s += `<rect x="34" y="84" width="32" height="8" fill="#2e7d4f"/><rect x="174" y="98" width="32" height="8" fill="#c8102e"/>`;
      break;
    case 'dice':
      s += `<rect width="240" height="170" fill="#e8eef4"/>`;
      [[70, 85, 1], [120, 85, 3], [170, 85, 5]].forEach(([x, y, n]) => {
        s += `<rect x="${x - 20}" y="${y - 20}" width="40" height="40" rx="7" fill="#fff" stroke="#555"/>`;
        const pips = { 1: [[0, 0]], 3: [[-10, -10], [0, 0], [10, 10]], 5: [[-10, -10], [10, -10], [0, 0], [-10, 10], [10, 10]] }[n];
        pips.forEach(([dx, dy]) => { s += `<circle cx="${x + dx}" cy="${y + dy}" r="3.5" fill="#10263d"/>`; });
      });
      break;
    case 'bars':
      s += `<rect width="240" height="170" fill="#e8eef4"/>`;
      ['#9fd27a', '#f2d233', '#f08a24', '#d8433a'].forEach((c, i) => { s += `<rect x="${40 + i * 44}" y="${130 - (i + 1) * 24}" width="32" height="${(i + 1) * 24}" fill="${c}" stroke="#555"/>`; });
      break;
    default:
      s += sky();
  }
  if (note) {
    const nl = lines(note, 40);
    s += `<rect x="0" y="${170 - 8 - nl.length * 12}" width="240" height="${8 + nl.length * 12}" fill="#10263d" opacity="0.82"/>`;
    nl.forEach((ln, k) => { s += text(120, 170 - 4 - (nl.length - 1 - k) * 12 - 2, ln, { size: 10, fill: '#fff', weight: 700 }); });
  }
  return wrap(s, `Scene: ${kind}`, size);
}

/** Dispatch a scene object to its drawing. */
export function sceneHtml(scene, size = 280) {
  if (!scene) return '';
  if (scene.tiles) return tilesSvg(scene.tiles, scene, size);
  if (scene.quote) return thoughtSvg(scene, size);
  if (scene.matrix) return matrixSvg(scene, size);
  if (scene.kind) return sceneSvg(scene.kind, scene.note || '', size);
  return '';
}
