// Drawings for the pitot-static course: a schematic of the pitot tube, the
// static port, the alternate static source and the lines to the three
// instruments, as an inline SVG string. The instruments themselves are the
// vendored AvioWeave Cockpit gauges (renderGauges), drawn live.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const W = 240, H = 170;
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 ${W} ${H}" width="${size}" height="${Math.round(size * H / W)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const BG = '#0f1b2b', INK = '#e6edf5', DIM = '#7d93a8';
export const LINE = { pitot: '#ff9f1c', static: '#4fb3ff', alt: '#b48cff' };
const HL = '#ffe14a';
const t = (x, y, s, { size = 8.5, fill = INK, anchor = 'middle', weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
const X = (x, y) => `<path d="M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x + 7} ${y - 7} L${x - 7} ${y + 7}" stroke="#ff3b30" stroke-width="3.5" stroke-linecap="round"/>`;

/**
 * The system. hl: part to highlight ('pitot'|'drain'|'static'|'alt'|'asi'|'altimeter'|'vsi'|null).
 * block: list of 'pitot'|'drain'|'static' shown blocked with a red X. altOpen: alternate static open.
 * labels: names on the parts (intro only).
 */
export function systemSvg({ hl = null, block = [], altOpen = false, labels = true } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
  const w = (k) => (hl === k ? 3.5 : 2.2);
  const c = (k, base) => (hl === k ? HL : base);
  // pitot tube on the left: a tube facing into the wind, with a drain hole underneath
  s += `<path d="M14 40 L54 40 L54 50 L14 50 Z" fill="none" stroke="${c('pitot', LINE.pitot)}" stroke-width="${w('pitot')}"/>`;
  s += `<path d="M4 45 L12 45" stroke="${DIM}" stroke-width="1.5"/><path transform="translate(14 45)" d="M0 0 L-6 -3 L-6 3Z" fill="${DIM}"/>`;
  s += `<circle cx="40" cy="52" r="2.4" fill="${c('drain', '#c9d4e0')}" stroke="${hl === 'drain' ? HL : 'none'}" stroke-width="2"/>`;
  // static port on the fuselage side
  s += `<rect x="18" y="108" width="34" height="22" rx="4" fill="#1d2c40" stroke="${c('static', LINE.static)}" stroke-width="${w('static')}"/>` + `<circle cx="35" cy="119" r="3" fill="${c('static', LINE.static)}"/>`;
  // alternate static inside the cabin
  s += `<rect x="18" y="142" width="34" height="18" rx="4" fill="${altOpen ? '#3a2a55' : '#1d2c40'}" stroke="${c('alt', LINE.alt)}" stroke-width="${w('alt')}" stroke-dasharray="${altOpen ? '' : '3 2'}"/>`;
  // instruments on the right
  const inst = [['asi', 40, 'ASI'], ['altimeter', 92, 'ALT'], ['vsi', 144, 'VSI']];
  for (const [k, y, tag] of inst) s += `<circle cx="206" cy="${y}" r="18" fill="#0b0f14" stroke="${hl === k ? HL : '#5a6b7f'}" stroke-width="${hl === k ? 3.5 : 2}"/>` + (labels ? t(206, y + 3, tag, { size: 9, weight: 700 }) : '');
  // pitot line: only to the airspeed indicator
  s += `<path d="M54 45 L184 45" stroke="${LINE.pitot}" stroke-width="${hl === 'pitot' ? 3 : 2}" fill="none"/>`;
  // static line: to all three
  s += `<path d="M52 119 L150 119 M150 50 L150 144 M150 52 L188 52 M150 98 L188 98 M150 144 L188 144" stroke="${LINE.static}" stroke-width="${hl === 'static' ? 3 : 2}" fill="none"/>`;
  s += `<path d="M52 151 L130 151 L130 119" stroke="${LINE.alt}" stroke-width="1.8" fill="none" stroke-dasharray="${altOpen ? '' : '3 3'}"/>`;
  for (const b of block) s += b === 'pitot' ? X(14, 45) : b === 'drain' ? X(40, 54) : X(35, 119);
  if (labels) {
    s += t(34, 34, 'pitot tube', { fill: LINE.pitot, anchor: 'middle' }) + t(58, 70, 'drain hole', { size: 7.5, fill: DIM });
    s += t(35, 103, 'static port', { fill: LINE.static }) + t(92, 162, altOpen ? 'alternate static: OPEN' : 'alternate static (cabin)', { size: 7.5, fill: LINE.alt, anchor: 'start' });
    s += t(108, 40, 'pitot: airspeed only', { size: 7.5, fill: LINE.pitot }) + t(100, 114, 'static: all three', { size: 7.5, fill: LINE.static });
  }
  return wrap(s, 'Pitot-static system: the pitot tube feeds the airspeed indicator; the static port feeds the airspeed indicator, altimeter and vertical speed indicator', size);
}

export function sceneHtml(scene, size) {
  return scene.view === 'system' ? systemSvg(scene, size) : '';
}
