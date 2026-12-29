// Drawings for the weight and balance course: the 3D trainer seen from the
// left with its stations over an inch scale (datum, stations, CG and the CG
// range), a loading table, and a balance beam. Own drawings, schematic.

import { projectPoint } from '../../lib/plane3d.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// The side view is the real 3D trainer (src/lib/plane3d.js, Spindle, 'left' camera: nose on the left) with this
// course's labels drawn on top of it at the projected positions of the seats, bench, baggage and fuel. Without WebGL
// the same labels sit over a plain floor strip. The arms are EXAMPLE numbers for this trainer, not real figures.
export const PROFILE_VIEW = { view: 'left', zoom: 0.82, alt: 'Side view of the trainer, nose on the left, with stations marked' };
/** The datum of the example numbers: a line through Spindle's engine cowling, 10 in (0.254 m) ahead of its firewall
 * (z -2.62 m), so the example arms land on its seats (front 66 in at z -1.20, rear bench 98-99 in at z -0.36). */
export const DATUM_Z = -2.62 - 10 * 0.0254;
const IN = 0.0254;
/** Model point for an arm (inches aft of the datum) at a height y (metres above the model's origin). */
export const pointAt = (arm, y = 1.35) => [0, y, DATUM_Z + arm * IN];
const SCALE = [-40, 260];

let animSerial = 0;
/**
 * Side view labels (and, unless overlay, the plain background) for a W x H picture.
 * opts: { datum, items: [{ arm, label, hl, y }], cg, cgTo, range: [fwd, aft], arrow: { from, to }, note }
 */
export function profileSvg({ datum = true, items = [], cg = null, cgTo = null, range = null, arrow = null, note = null } = {}, size = 280, { overlay = false } = {}) {
  const W = Math.round(size), H = Math.round(size * 0.7), k = W / 322, fs = (n) => (n * k).toFixed(1);
  const P = (arm, y) => projectPoint(PROFILE_VIEW, W, H, pointAt(arm, y));
  const x = (arm) => P(arm, 1.2).x;
  const halo = 'paint-order="stroke" stroke="#051525" stroke-width="' + fs(3) + '" stroke-linejoin="round"';
  const T = (tx, ty, str, { size: z = 10.5, anchor = 'middle', fill = '#f2f8fc', weight = 700 } = {}) =>
    `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${fs(z)}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}" ${halo}>${esc(str)}</text>`;
  let s = '';
  if (!overlay) {
    s += `<rect width="${W}" height="${H}" fill="#1b3a52"/>`;
    const n = P(-38, 1.2), t = P(270, 1.6);
    s += `<rect x="${n.x.toFixed(1)}" y="${(0.5 * H).toFixed(1)}" width="${(t.x - n.x).toFixed(1)}" height="${fs(8)}" rx="${fs(4)}" fill="#c9d6e3" opacity="0.8"/>`;
    s += T(n.x, 0.5 * H - 6 * k, 'nose', { size: 9, anchor: 'start', weight: 400 }) + T(t.x, 0.5 * H - 6 * k, 'tail', { size: 9, anchor: 'end', weight: 400 });
  }
  // the inch scale along the bottom
  const ry = 0.85 * H, x0 = Math.max(4 * k, x(SCALE[0])), x1 = Math.min(W - 4 * k, x(SCALE[1]));
  s += `<line x1="${x0.toFixed(1)}" y1="${ry.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#f2f8fc" stroke-width="${fs(1.2)}"/>`;
  if (range) {
    s += `<rect x="${x(range[0]).toFixed(1)}" y="${(ry - 5 * k).toFixed(1)}" width="${(x(range[1]) - x(range[0])).toFixed(1)}" height="${fs(10)}" fill="#3fb950" opacity="0.6"/>`;
    s += T(x(range[1]) + 4 * k, ry - 5 * k, 'CG range', { size: 9.5, anchor: 'start', fill: '#8ff0a4' });
  }
  for (let i = -40; i <= 240; i += 40) {
    const xi = x(i);
    if (xi < x0 - 1 || xi > x1 + 1) continue;
    s += `<line x1="${xi.toFixed(1)}" y1="${(ry - 3 * k).toFixed(1)}" x2="${xi.toFixed(1)}" y2="${(ry + 3 * k).toFixed(1)}" stroke="#f2f8fc" stroke-width="${fs(1)}"/>`;
    s += T(xi, ry + 13 * k, String(i), { size: 9, weight: 400 });
  }
  s += T(W - 6 * k, H - 4 * k, 'inches aft of the datum (example arms)', { size: 9, anchor: 'end', weight: 400 });
  // labels in up to three lanes above the airplane, each in the first lane where it does not overlap another
  const LANES = [0.15, 0.23, 0.31].map((f) => f * H), used = LANES.map(() => []);
  const place = (x1, x2) => { for (let l = 0; l < LANES.length; l++) if (used[l].every(([a, b]) => x2 + 4 * k < a || x1 - 4 * k > b)) { used[l].push([x1, x2]); return LANES[l]; } used[LANES.length - 1].push([x1, x2]); return LANES[LANES.length - 1]; };
  const width = (str) => str.length * 6 * k;
  if (datum) {
    const xd = x(0), ly = place(xd, xd + 4 * k + width('datum'));
    s += `<line x1="${xd.toFixed(1)}" y1="${(ly - 10 * k).toFixed(1)}" x2="${xd.toFixed(1)}" y2="${(ry + 3 * k).toFixed(1)}" stroke="#ff6b6b" stroke-width="${fs(1.6)}" stroke-dasharray="${fs(5)} ${fs(4)}"/>`;
    s += T(xd + 4 * k, ly, 'datum', { size: 10.5, anchor: 'start', fill: '#ff8f8f' });
  }
  const order = items.map((it, i) => i).sort((a, b) => items[a].arm - items[b].arm);
  const laneOf = {};
  for (const i of order) {
    const it = items[i]; if (!it.label) continue;
    const pt = P(it.arm, it.y ?? 1.35), half = width(it.label) / 2, cx = Math.max(4 * k + half, Math.min(W - 4 * k - half, pt.x));
    laneOf[i] = { y: place(cx - half, cx + half), cx };
  }
  items.forEach((it, i) => {
    const pt = P(it.arm, it.y ?? 1.35), ly = laneOf[i]?.y ?? LANES[0], col = it.hl ? '#ffb347' : '#f2f8fc';
    s += `<line x1="${pt.x.toFixed(1)}" y1="${(ly + 3 * k).toFixed(1)}" x2="${pt.x.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="${col}" stroke-width="${fs(it.hl ? 1.8 : 1)}" stroke-dasharray="${fs(3)} ${fs(3)}" opacity="0.9"/>`;
    s += `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${fs(4.5)}" fill="${col}" stroke="#051525" stroke-width="${fs(1.2)}"/>`;
    if (it.hl && datum && !arrow) {   // the arm: an arrow from the datum to the station
      const ay = 0.765 * H, xd = x(0), dir = pt.x > xd ? 1 : -1;
      s += `<line x1="${xd.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${(pt.x - dir * 6 * k).toFixed(1)}" y2="${ay.toFixed(1)}" stroke="#ffb347" stroke-width="${fs(2)}"/>`;
      s += `<path transform="translate(${pt.x.toFixed(1)} ${ay.toFixed(1)}) scale(${dir * k} ${k})" d="M0 0 L-8 -4.5 L-8 4.5Z" fill="#ffb347"/>`;
    }
    if (it.label) s += T(laneOf[i].cx, ly, it.label, { size: 10.5, fill: it.hl ? '#ffc56b' : '#f2f8fc' });
  });
  if (arrow) {
    const ay = 0.765 * H, xa = x(arrow.from), xb = x(arrow.to), dir = xb > xa ? 1 : -1;
    s += `<line x1="${xa.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${(xb - dir * 7 * k).toFixed(1)}" y2="${ay.toFixed(1)}" stroke="#ffb347" stroke-width="${fs(3)}"/>`;
    s += `<path transform="translate(${xb.toFixed(1)} ${ay.toFixed(1)}) scale(${dir * k} ${k})" d="M0 0 L-10 -5.5 L-10 5.5Z" fill="#ffb347"/>`;
  }
  if (cg != null) {
    const a = P(cg, 1.2), r = 7 * k;
    const mark = `<circle r="${r.toFixed(1)}" fill="#fff" stroke="#111" stroke-width="${fs(1.2)}"/><path d="M0 ${-r} A${r} ${r} 0 0 1 ${r} 0 L0 0Z M0 ${r} A${r} ${r} 0 0 1 ${-r} 0 L0 0Z" fill="#111"/>`;
    if (cgTo != null) {   // the CG marker slides from cg to cgTo and back (still at cgTo with reduced motion)
      const b = P(cgTo, 1.2), id = 'wcg' + (++animSerial);
      s += `<style>@keyframes ${id}{from{transform:translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)}to{transform:translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)}}.${id}{animation:${id} 1.6s ease-in-out .8s infinite alternate}@media (prefers-reduced-motion: reduce){.${id}{animation:none}}</style>`;
      s += `<g class="${id}" style="transform:translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)">${mark}</g>`;
    } else s += `<g transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})">${mark}</g>`;
  }
  s += T(6 * k, 14 * k, note || 'Example arms for this trainer, not real figures', { size: 9.5, anchor: 'start', weight: 400, fill: '#cfe3f5' });
  return `<svg xmlns="${SVGNS}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(overlay ? '' : 'Side view of the trainer over an inch scale')}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:12px">${s}</svg>`;
}

/** A loading table. rows: [{ item, weight, arm, moment }] (null cells show "?"). */
export function tableSvg({ rows = [], title = 'November 123AB loading (fictional)', foot = null } = {}, size = 280) {
  const cell = (v, d) => (v == null ? '?' : typeof v === 'number' ? fmt(v, d) : esc(v));
  let s = `<rect width="240" height="170" fill="#fbf8ef"/><text x="8" y="14" font-size="8.5" font-weight="700" fill="#10263d">${esc(title)}</text>`;
  const cols = [8, 116, 162, 232];
  const head = ['Item', 'Weight (lb)', 'Arm (in)', 'Moment (in-lb)'];
  s += `<rect x="4" y="20" width="232" height="14" fill="#e4dcc6"/>`;
  head.forEach((h, i) => { s += `<text x="${cols[i]}" y="30" font-size="7.5" font-weight="700" text-anchor="${i === 0 ? 'start' : 'end'}" fill="#10263d">${h}</text>`; });
  const rh = Math.min(16, 118 / Math.max(1, rows.length));
  rows.forEach((r, k) => {
    const y = 34 + (k + 1) * rh - 4;
    if (r.total) s += `<line x1="4" y1="${y - rh + 3}" x2="236" y2="${y - rh + 3}" stroke="#10263d"/>`;
    s += `<text x="${cols[0]}" y="${y}" font-size="8" ${r.total ? 'font-weight="700"' : ''} fill="#10263d">${esc(r.item)}</text>`;
    s += `<text x="${cols[1]}" y="${y}" font-size="8" text-anchor="end" fill="#10263d">${r.weight === undefined ? '' : cell(r.weight)}</text>`;
    s += `<text x="${cols[2]}" y="${y}" font-size="8" text-anchor="end" fill="#10263d">${r.arm === undefined ? '' : cell(r.arm, 1)}</text>`;
    s += `<text x="${cols[3]}" y="${y}" font-size="8" text-anchor="end" fill="#10263d">${r.moment === undefined ? '' : cell(r.moment)}</text>`;
  });
  if (foot) s += `<text x="8" y="164" font-size="7.5" fill="#5a4a2a">${esc(foot)}</text>`;
  return wrap(s, 'Loading table', size);
}

/** Balance beam: weights at distances from a pivot (the datum at the left end or a pivot). */
export function beamSvg({ loads = [], pivot = 0, note = null } = {}, size = 280) {
  // positions in inches 0..100 along the beam, drawn from x 20 to 220
  const bx = (i) => 20 + i * 2;
  let s = `<rect width="240" height="170" fill="#eef2e6"/>`;
  s += `<rect x="16" y="96" width="208" height="7" rx="2" fill="#8a5a2b"/>`;
  s += `<path d="M${bx(pivot)} 103 L${bx(pivot) - 12} 126 L${bx(pivot) + 12} 126 Z" fill="#555"/>`;
  s += `<line x1="${bx(0)}" y1="40" x2="${bx(0)}" y2="140" stroke="#c8102e" stroke-dasharray="4 3"/><text x="${bx(0) + 3}" y="38" font-size="8" font-weight="700" fill="#c8102e">datum</text>`;
  for (const l of loads) {
    const w = 14 + Math.min(26, l.w / 4);
    s += `<rect x="${bx(l.at) - w / 2}" y="${96 - w}" width="${w}" height="${w}" fill="#1d5fb4" stroke="#0d2a4f"/>`;
    s += `<text x="${bx(l.at)}" y="${96 - w - 4}" font-size="8.5" text-anchor="middle" font-weight="700" fill="#10263d">${esc(l.label ?? `${l.w} lb`)}</text>`;
    s += `<line x1="${bx(0)}" y1="${140 + (l.row || 0) * 10}" x2="${bx(l.at)}" y2="${140 + (l.row || 0) * 10}" stroke="#10263d"/><text x="${bx(l.at)}" y="${137 + (l.row || 0) * 10}" font-size="7.5" text-anchor="end" fill="#10263d">${l.at} in</text>`;
  }
  s += `<text x="6" y="12" font-size="8" fill="#20354d">${esc(note || 'balance beam, schematic')}</text>`;
  return wrap(s, 'Balance beam with weights', size);
}

/** Left and right fuel tanks as two gauges, one fuller (no airplane drawing). */
export function lateralSvg(size = 280) {
  let s = `<rect width="240" height="170" fill="#eef2e6"/>`;
  for (const [x, lvl, t] of [[50, 0.25, 'left tank'], [150, 0.95, 'right tank']]) {
    s += `<rect x="${x}" y="30" width="40" height="100" rx="5" fill="#fff" stroke="#24364a"/>`;
    s += `<rect x="${x}" y="${30 + 100 * (1 - lvl)}" width="40" height="${100 * lvl}" rx="5" fill="#1d5fb4"/>`;
    s += `<text x="${x + 20}" y="146" font-size="9" text-anchor="middle" fill="#10263d">${t}</text>`;
  }
  s += `<text x="6" y="12" font-size="8" fill="#20354d">fuel in each wing tank, schematic</text>`;
  return wrap(s, 'Left and right fuel tanks, unevenly filled', size);
}

/** A few labeled cards (for standard weights and the weight terms). */
export function cardsSvg(cards, hl = null, size = 280) {
  let s = `<rect width="240" height="170" fill="#1d2733"/>`;
  cards.forEach((c, i) => {
    const x = 10 + (i % 3) * 76, y = 14 + Math.floor(i / 3) * 76;
    s += `<rect x="${x}" y="${y}" width="68" height="66" rx="5" fill="${i === hl ? '#ffd84a' : '#f4f1e6'}" stroke="#555"/>`;
    s += `<text x="${x + 34}" y="${y + 28}" font-size="${c.big.length > 4 ? 13 : 18}" text-anchor="middle" font-weight="800" fill="#10263d">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${x + 34}" y="${y + 44 + k * 10}" font-size="8" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Cards', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'profile': return profileSvg(scene, size);
    case 'table': return tableSvg(scene, size);
    case 'beam': return beamSvg(scene, size);
    case 'lateral': return lateralSvg(size);
    case 'cards': return cardsSvg(scene.cards, scene.hl ?? null, size);
    default: return '';
  }
}
