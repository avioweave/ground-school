// Static pictures for the plotter course: a cropped piece of the fictional
// chart with the plotter lying on it, and single chart symbols. Pure string
// builders (no DOM), shared by the standalone page, the course scenes and
// the interactive tool.

import { chartSvg, airportSymbol, obstructionSymbol, vorSymbol, compassRose, airspaceRing, COLORS, WIDTH, HEIGHT, VIEWBOX } from './chart.js';
import { plotterSvg, poseTransform } from './plotter.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const f = (n) => Number(n.toFixed(2));
let CHART_CACHE = null;
let PLOTTER_CACHE = null;
export const chartMarkup = () => (CHART_CACHE ||= chartSvg());
export const plotterMarkup = () => (PLOTTER_CACHE ||= plotterSvg());

/**
 * A square view (chart mm) that shows all the given points with a margin,
 * at least `min` mm across.
 */
export function viewAround(points, { margin = 14, min = 90 } = {}) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const size = Math.max(min, x1 - x0 + 2 * margin, y1 - y0 + 2 * margin);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return { x: cx - size / 2, y: cy - size / 2, w: size, h: size };
}

/** Course line with FROM/TO rings. */
export function routeMarkup(A, B, { pulse = false } = {}) {
  let s = `<line class="course-line" x1="${f(A.x)}" y1="${f(A.y)}" x2="${f(B.x)}" y2="${f(B.y)}" stroke="#444" stroke-width="0.5" stroke-dasharray="2.5 0.8"/>`;
  for (const [p, label] of [[A, 'FROM'], [B, 'TO']]) {
    s += `<g transform="translate(${f(p.x)} ${f(p.y)})" pointer-events="none"><circle r="4.2" fill="none" stroke="#ff6a00" stroke-width="0.6"/>` +
      (pulse ? '<circle r="5" class="pulse" fill="none" stroke="#ff6a00" stroke-width="0.8"/>' : '') +
      `<text x="-5" y="-5.5" text-anchor="end" font-size="3.6" font-weight="800" fill="#ff6a00" stroke="#fff" stroke-width="0.8" paint-order="stroke">${label}</text></g>`;
  }
  return s;
}

/** A highlighted meridian (x = value) or parallel (y = value). */
export function lineMarkup(kind, v) {
  return kind === 'parallel'
    ? `<line x1="0" y1="${f(v)}" x2="${f(WIDTH)}" y2="${f(v)}" stroke="#00a86b" stroke-width="0.9"/>`
    : `<line x1="${f(v)}" y1="0" x2="${f(v)}" y2="${f(HEIGHT)}" stroke="#00a86b" stroke-width="0.9"/>`;
}

/** Inline styles for the plotter so a scene looks right without the page's stylesheet. */
export const PLOTTER_STYLE = `
.plotter-body{fill:rgba(225,240,255,.34);stroke:#47719c;stroke-width:.5}
.plotter-ink{stroke:#0d2a4a;fill:#0d2a4a}.plotter-ink text{font-weight:600}
.plotter-ink .scale-label{font-size:2.2px}.plotter-ink .inner-num{font-size:2.3px;fill:#7a1f1f}.plotter-ink .outer-num{font-size:2.7px}
.plotter-ink .pnum{fill:#1f5a1f}.plotter-hole{fill:#fff;stroke:#0d2a4a;stroke-width:.4}.plotter-hole-ring{stroke:#c0392b;stroke-width:.35}
.plotter-handle circle{fill:rgba(108,182,255,.55);stroke:#1d5fb4;stroke-width:.5}.plotter-handle path{stroke:#0b1722;stroke-width:.6}
.pulse{animation:awpulse 1.2s ease-out 3;transform-box:fill-box;transform-origin:center}
@keyframes awpulse{0%{opacity:1;transform:scale(.6)}100%{opacity:0;transform:scale(1.8)}}`;

/**
 * A whole <svg> of a chart crop. opts: { view, route: [A, B], pose, line: {kind, v}, size, label }.
 */
export function chartSceneSvg({ view, route, pose, line, extra = '', size = 300, label = 'A piece of the fictional chart' } = {}) {
  const v = view || { x: VIEWBOX[0], y: VIEWBOX[1], w: VIEWBOX[2], h: VIEWBOX[3] };
  let s = `<svg xmlns="${SVGNS}" role="img" aria-label="${label}" width="${size}" height="${size}" viewBox="${f(v.x)} ${f(v.y)} ${f(v.w)} ${f(v.h)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px;background:#e9e4d4">`;
  s += `<style>${PLOTTER_STYLE}</style>`;
  s += chartMarkup();
  if (line) s += lineMarkup(line.kind, line.v);
  if (route) s += routeMarkup(route[0], route[1]);
  if (pose) s += `<g class="plotter" transform="${poseTransform(pose)}">${plotterMarkup()}</g>`;
  if (extra) s += extra;
  s += `<text x="${f(v.x + v.w - 2)}" y="${f(v.y + v.h - 2)}" text-anchor="end" font-size="${f(v.w / 34)}" font-weight="700" fill="#b01c1c" stroke="#fff" stroke-width="${f(v.w / 200)}" paint-order="stroke">NOT FOR NAVIGATION</text>`;
  return s + '</svg>';
}

/** A single chart symbol (for the symbol drill), as a whole <svg>. */
export function symbolSvg(item, size = null) {
  const s = item.sym;
  let vb = '-14 -14 28 28', inner = '';
  if (s.airport) inner = `<g transform="scale(2.4)">${airportSymbol({ runways: [], ...s.airport })}</g>`;
  else if (s.obstruction) { vb = '-10 -13 20 20'; inner = `<g transform="scale(1.6)">${obstructionSymbol(s.obstruction)}</g><text x="4" y="-6" font-size="3" font-weight="700">1549</text><text x="4" y="-2" font-size="2.8">(${s.obstruction.tall ? 1049 : 449})</text>`; }
  else if (s.vor) inner = `<g>${compassRose(12, 6, 'W')}${vorSymbol(2.4)}</g>`;
  else if (s.iso) inner = `<line x1="-6" y1="-13" x2="4" y2="13" stroke="${COLORS.magenta}" stroke-width="0.7" stroke-dasharray="3 1.6"/><text x="1" y="0" font-size="4" font-weight="700" fill="${COLORS.magenta}">6°W</text>`;
  else if (s.ring) {
    inner = airspaceRing(s.ring, 11);
    if (s.ring === 'D') inner += `<g transform="translate(5 6)"><rect x="-2.6" y="-2.8" width="5.2" height="3.8" fill="none" stroke="${COLORS.blue}" stroke-width="0.3" stroke-dasharray="0.8 0.5"/><text y="0.3" font-size="2.8" text-anchor="middle" fill="${COLORS.blue}" font-weight="700">25</text></g>`;
    if (s.ring === 'C') inner += airspaceRing('C', 6);
  }
  const wh = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="${SVGNS}" viewBox="${vb}"${wh} role="img" aria-label="A chart symbol" font-family="Arial, sans-serif" style="background:${COLORS.paper};border-radius:8px">${inner}</svg>`;
}

/** True north and magnetic north arrows for a variation question. */
export function variationSvg({ deg, dir, size = 300 }) {
  const v = dir === 'W' ? -Math.abs(deg) : Math.abs(deg);
  return `<svg xmlns="${SVGNS}" viewBox="-30 -30 60 60" width="${size}" height="${size}" role="img" aria-label="True north and magnetic north, ${Math.abs(deg)} degrees ${dir === 'W' ? 'west' : 'east'}" font-family="Arial, sans-serif" style="background:${COLORS.paper};border-radius:10px">` +
    `<line x1="0" y1="20" x2="0" y2="-22" stroke="#1b1b1b" stroke-width="0.8"/><path d="M0 -25 L-2 -20 L2 -20Z" fill="#1b1b1b"/><text x="0" y="-26.5" font-size="3.6" text-anchor="middle" font-weight="700">TRUE N</text>` +
    `<g transform="rotate(${v * 1.6})"><line x1="0" y1="20" x2="0" y2="-20" stroke="${COLORS.magenta}" stroke-width="0.8" stroke-dasharray="2 1"/><path d="M0 -23 L-2 -18 L2 -18Z" fill="${COLORS.magenta}"/></g>` +
    `<text x="${v < 0 ? -12 : 12}" y="-8" font-size="3.4" text-anchor="middle" fill="${COLORS.magenta}" font-weight="700">MAG N</text>` +
    `<text x="0" y="27" font-size="4.6" text-anchor="middle" fill="${COLORS.magenta}" font-weight="700">${Math.abs(deg)}°${dir}</text>` +
    `<text x="-28" y="27" font-size="2.6" fill="#555">angle not to scale</text></svg>`;
}

/** An orange pointer arrow whose tip is at (x, y), coming from direction `from` (degrees, 0 = from above). */
export function pointerMarkup(x, y, from = 315, len = 14) {
  const a = (from - 90) * Math.PI / 180;
  const tx = x + Math.cos(a) * len, ty = y + Math.sin(a) * len;
  const ang = Math.atan2(y - ty, x - tx) * 180 / Math.PI;
  return `<g pointer-events="none"><line x1="${f(tx)}" y1="${f(ty)}" x2="${f(x)}" y2="${f(y)}" stroke="#fff" stroke-width="2.2"/><line x1="${f(tx)}" y1="${f(ty)}" x2="${f(x)}" y2="${f(y)}" stroke="#ff6a00" stroke-width="1.2"/>` +
    `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})" d="M0 0 L-4.2 -2.4 L-4.2 2.4Z" fill="#ff6a00" stroke="#fff" stroke-width="0.4"/></g>`;
}
