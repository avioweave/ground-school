// Drawings for the radio course: a traffic pattern diagram, a radio
// display with a weather recording, and an ATC message bubble. SVG or HTML
// strings, no DOM. Own drawings; schematic, not to scale.

const SVGNS = 'http://www.w3.org/2000/svg';
const f = (n) => Number(n.toFixed(1));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Left traffic for a runway drawn left to right (landing toward the right).
export const LEGS = {
  departure: { label: 'Departure (upwind)', at: [196, 122], rot: 90 },
  crosswind: { label: 'Crosswind', at: [222, 82], rot: 0 },
  downwind: { label: 'Downwind', at: [120, 40], rot: 270 },
  base: { label: 'Base', at: [22, 82], rot: 180 },
  final: { label: 'Final', at: [48, 122], rot: 90 },
  entry: { label: '45° entry to downwind', at: [150, 16], rot: 225 }
};

const plane = (x, y, rot, color = '#ffd84a') =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 -10 L1.8 -3.5 L10 1 L10 3.6 L1.8 1.8 L1.3 7 L4 9.4 L4 10.8 L0 9.9 L-4 10.8 L-4 9.4 L-1.3 7 L-1.8 1.8 L-10 3.6 L-10 1 L-1.8 -3.5 Z" fill="${color}" stroke="#111" stroke-width="0.8"/></g>`;

/** Pattern diagram with the airplane on `leg` (or none). runway: label text. */
export function patternSvg({ leg = null, runway = '21', size = 300, labels = false } = {}) {
  let s = `<rect width="240" height="170" fill="#5d7f3c"/>`;
  s += `<rect x="78" y="114" width="84" height="16" fill="#4a4d52"/><line x1="84" y1="122" x2="156" y2="122" stroke="#fff" stroke-width="1" stroke-dasharray="5 4"/>`;
  s += `<text x="120" y="146" font-size="10" text-anchor="middle" fill="#fff" font-weight="700">RWY ${esc(runway)} →</text>`;
  // the pattern: final, base, downwind, crosswind, departure
  s += `<path d="M78 122 L22 122 L22 40 L222 40 L222 122 L162 122" fill="none" stroke="#e8f0d8" stroke-width="1.4" stroke-dasharray="4 3"/>`;
  s += `<path d="M170 0 L132 38" fill="none" stroke="#e8f0d8" stroke-width="1.2" stroke-dasharray="2 3"/>`;
  if (labels) {
    s += `<g font-size="9" fill="#fff" font-weight="700"><text x="120" y="34" text-anchor="middle">downwind</text><text x="30" y="84">base</text><text x="40" y="112">final</text><text x="214" y="84" text-anchor="end">crosswind</text><text x="200" y="112" text-anchor="middle">departure</text><text x="176" y="14">45° entry</text></g>`;
  }
  if (leg && LEGS[leg]) s += plane(LEGS[leg].at[0], LEGS[leg].at[1], LEGS[leg].rot);
  s += `<text x="4" y="166" font-size="8" fill="#dfe8cf">left traffic, schematic, not a map</text>`;
  return `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 170 / 240)}" role="img" aria-label="Traffic pattern diagram${leg ? ', airplane on ' + LEGS[leg].label : ''}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${s}</svg>`;
}

/** A radio display showing a recording transcript (HTML). */
export function recordingHtml({ title, freq, lines, size = 320, highlight = null }) {
  const body = lines.map((l, i) => `<div style="margin:0 0 3px${highlight === i ? ';background:#3a3110;color:#ffd84a' : ''}">${esc(l)}</div>`).join('');
  return `<div role="img" aria-label="${esc(title)} transcript" style="width:${size}px;box-sizing:border-box;background:#0d1117;border:2px solid #2e3a47;border-radius:12px;padding:10px 12px;font:13px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#cfe8d0">` +
    `<div style="display:flex;justify-content:space-between;color:#56d364;font-weight:700;margin-bottom:6px"><span>${esc(title)}</span><span>${esc(freq)}</span></div>${body}` +
    `<div style="color:#6e7f8f;font-size:11px;margin-top:4px">Fictional recording, written out</div></div>`;
}

/** What ATC (or another station) said, as a bubble (HTML). */
export function messageHtml({ from, text, size = 320 }) {
  return `<div role="img" aria-label="${esc(from)} says: ${esc(text)}" style="width:${size}px;box-sizing:border-box;background:#16263a;border:2px solid #2f6bff;border-radius:14px;padding:12px 14px;font:16px/1.4 system-ui,sans-serif;color:#e6edf3">` +
    `<div style="color:#6cb6ff;font-weight:700;font-size:13px;margin-bottom:4px">📻 ${esc(from)}</div>“${esc(text)}”</div>`;
}
