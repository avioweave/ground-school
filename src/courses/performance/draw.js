// Drawings for the performance course. Every chart is drawn here from the
// numbers in ./model.js: the density altitude chart from the standard
// atmosphere, the takeoff/landing tables and the climb chart from a made-up
// training airplane, and the wind component chart from plain trigonometry.
// Each chart carries a "not for flight planning" banner.

import { projectPoint } from '../../lib/plane3d.js';
import { PA_ROWS, TEMP_COLS, takeoffRoll, takeoffTotal, landingRoll, landingTotal, densityAltitude, stdTemp, climbRate, CLIMB_TEMPS, WIND_NOTE } from './model.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const INK = '#10263d';
const HL = '#e8a400';
const txt = (x, y, s, { size = 8, anchor = 'middle', weight = 400, fill = INK, extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const BANNER_FICTIONAL = 'FICTIONAL AIRPLANE · NOT FOR FLIGHT PLANNING';
export const BANNER_STUDY = 'STUDY CHART · NOT FOR FLIGHT PLANNING';
const banner = (s) => `<rect x="0" y="160" width="240" height="10" fill="#c8102e"/>` + txt(120, 167.5, s, { size: 6.5, weight: 700, fill: '#fff' });

const TABLES = {
  'to-roll': { title: 'Takeoff: ground roll (ft)', f: takeoffRoll },
  'to-total': { title: 'Takeoff: total to clear 50 ft (ft)', f: takeoffTotal },
  'ldg-roll': { title: 'Landing: ground roll (ft)', f: landingRoll },
  'ldg-total': { title: 'Landing: total from 50 ft (ft)', f: landingTotal }
};
/** A performance table for the fictional trainer: pressure altitude rows × temperature columns. */
export function tableSvg(kind, size = 280) {
  const t = TABLES[kind];
  let s = '<rect width="240" height="170" fill="#fbfaf4"/>';
  s += txt(120, 11, `November 123AB · ${t.title}`, { size: 8, weight: 700 });
  const x0 = 6, cw = 38, rh = 17, y0 = 18;
  s += `<rect x="${x0}" y="${y0}" width="228" height="${rh}" fill="#dfe7ef"/>`;
  s += txt(x0 + cw / 2, y0 + 7, 'press. alt', { size: 6.5, weight: 700 }) + txt(x0 + cw / 2, y0 + 14, '(ft)', { size: 6.5, weight: 700 });
  TEMP_COLS.forEach((c, i) => { s += txt(x0 + cw * (i + 1) + cw / 2, y0 + 12, `${c} °C`, { size: 8, weight: 700 }); });
  PA_ROWS.forEach((pa, r) => {
    const y = y0 + rh * (r + 1);
    if (r % 2) s += `<rect x="${x0}" y="${y}" width="228" height="${rh}" fill="#eef2f5"/>`;
    s += txt(x0 + cw / 2, y + 12, pa ? fmt(pa) : 'sea level', { size: 8, weight: 700 });
    TEMP_COLS.forEach((c, i) => { s += txt(x0 + cw * (i + 1) + cw / 2, y + 12, fmt(t.f(pa, c)), { size: 8.5 }); });
  });
  const yb = y0 + rh * (PA_ROWS.length + 1);
  for (let i = 0; i <= PA_ROWS.length + 1; i++) s += `<line x1="${x0}" y1="${y0 + rh * i}" x2="${x0 + 228}" y2="${y0 + rh * i}" stroke="#9aa4ad" stroke-width="0.5"/>`;
  s += `<line x1="${x0 + cw}" y1="${y0}" x2="${x0 + cw}" y2="${yb}" stroke="#9aa4ad" stroke-width="0.8"/>`;
  s += txt(8, yb + 11, 'Max weight. Paved, level, dry runway.', { size: 7, anchor: 'start' });
  s += txt(8, yb + 22, `Headwind: −${WIND_NOTE.headPct}% per ${WIND_NOTE.headPer} kt. Tailwind: +${WIND_NOTE.tailPct}% per ${WIND_NOTE.tailPer} kt.`, { size: 7, anchor: 'start', weight: 700 });
  s += banner(BANNER_FICTIONAL);
  return wrap(s, `Fictional performance table: ${t.title}`, size);
}

/** Density altitude chart: OAT across, density altitude up, one line per pressure altitude. Drawn from the standard atmosphere. */
export function daChartSvg({ mark = null } = {}, size = 280) {
  const X = (t) => 30 + (t + 20) / 60 * 200, Y = (da) => 150 - (da + 1000) / 17000 * 130;
  let s = '<rect width="240" height="170" fill="#fbfaf4"/>';
  for (let da = 0; da <= 16000; da += 2000) s += `<line x1="30" y1="${Y(da).toFixed(1)}" x2="230" y2="${Y(da).toFixed(1)}" stroke="#ddd8c8" stroke-width="0.6"/>` + txt(27, Y(da) + 2.5, da ? `${da / 1000}k` : 'SL', { size: 6.5, anchor: 'end' });
  for (let t = -20; t <= 40; t += 10) s += `<line x1="${X(t)}" y1="16" x2="${X(t)}" y2="150" stroke="#e6e1d2" stroke-width="0.6"/>` + txt(X(t), 157, `${t}°`, { size: 6.5 });
  for (let pa = 0; pa <= 10000; pa += 2000) {
    let d = '';
    for (let t = -20; t <= 40; t += 2) d += `${t === -20 ? 'M' : 'L'}${X(t).toFixed(1)} ${Y(densityAltitude(pa, t)).toFixed(1)} `;
    s += `<path d="${d}" fill="none" stroke="#1d5fb4" stroke-width="1.1"/>`;
    s += txt(X(40) - 2, Y(densityAltitude(pa, 40)) - 2, pa ? `${pa / 1000}k` : 'SL', { size: 6, anchor: 'end', fill: '#1d5fb4', weight: 700 });
  }
  let sd = '';
  for (let pa = -1000; pa <= 14000; pa += 500) { const t = stdTemp(pa); if (t >= -20 && t <= 40) sd += `${sd ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(pa).toFixed(1)} `; }
  s += `<path d="${sd}" fill="none" stroke="#a3277f" stroke-width="1" stroke-dasharray="4 3"/>`;
  s += txt(X(-18), Y(11500), 'standard temp.', { size: 6, anchor: 'start', fill: '#a3277f' });
  s += txt(120, 10, 'Density altitude (ft) · lines: pressure altitude · across: OAT °C', { size: 6.8, weight: 700 });
  if (mark) {
    const da = densityAltitude(mark.pa, mark.t);
    s += `<circle cx="${X(mark.t).toFixed(1)}" cy="${Y(da).toFixed(1)}" r="3.5" fill="${HL}" stroke="#222"/>`;
    s += `<line x1="30" y1="${Y(da).toFixed(1)}" x2="${X(mark.t).toFixed(1)}" y2="${Y(da).toFixed(1)}" stroke="${HL}" stroke-dasharray="3 2"/>`;
  }
  s += banner(BANNER_STUDY);
  return wrap(s, 'Density altitude chart', size);
}

/** Rate-of-climb chart for the fictional trainer: pressure altitude across, rate of climb up, a line per temperature. */
export function climbChartSvg(size = 280) {
  const X = (pa) => 32 + pa / 10000 * 196, Y = (r) => 148 - r / 1000 * 128;
  let s = '<rect width="240" height="170" fill="#fbfaf4"/>';
  for (let r = 0; r <= 1000; r += 100) s += `<line x1="32" y1="${Y(r)}" x2="228" y2="${Y(r)}" stroke="${r % 200 ? '#eeeadf' : '#ddd8c8'}" stroke-width="0.6"/>` + (r % 200 ? '' : txt(29, Y(r) + 2.5, String(r), { size: 6.5, anchor: 'end' }));
  for (let pa = 0; pa <= 10000; pa += 1000) s += `<line x1="${X(pa)}" y1="20" x2="${X(pa)}" y2="148" stroke="#e6e1d2" stroke-width="0.6"/>` + (pa % 2000 ? '' : txt(X(pa), 155, pa ? `${pa / 1000}k` : 'SL', { size: 6.5 }));
  const col = { [-20]: '#2a7a3a', 0: '#1d5fb4', 20: '#a3277f', 40: '#c8102e' };
  for (const t of CLIMB_TEMPS) {
    let d = '';
    for (let pa = 0; pa <= 10000; pa += 250) d += `${pa ? 'L' : 'M'}${X(pa).toFixed(1)} ${Y(climbRate(pa, t)).toFixed(1)} `;
    s += `<path d="${d}" fill="none" stroke="${col[t]}" stroke-width="1.3"/>`;
    const lx = 2000, ly = Y(climbRate(lx, t)) - 3;
    s += txt(X(lx) + (t + 20) * 0.9, ly, `${t} °C`, { size: 6.5, anchor: 'start', fill: col[t], weight: 700 });
  }
  s += txt(120, 11, 'November 123AB · rate of climb (ft/min) by pressure altitude', { size: 7, weight: 700 });
  s += banner(BANNER_FICTIONAL);
  return wrap(s, 'Fictional rate of climb chart', size);
}

/** Wind component chart: a quarter circle, wind angle radials, speed arcs; headwind up, crosswind across. */
export function windChartSvg({ mark = null } = {}, size = 280) {
  const ox = 34, oy = 146, k = 2.9; // px per knot
  let s = '<rect width="240" height="170" fill="#fbfaf4"/>';
  for (let v = 10; v <= 40; v += 10) s += `<path d="M${ox} ${oy - v * k} A${v * k} ${v * k} 0 0 1 ${ox + v * k} ${oy}" fill="none" stroke="#9aa4ad" stroke-width="0.7"/>` + txt(ox + v * k * Math.cos(Math.PI / 4) + 3, oy - v * k * Math.sin(Math.PI / 4) - 2, `${v} kt`, { size: 6, anchor: 'start', fill: '#6b7682' });
  for (let a = 0; a <= 90; a += 10) {
    const r = a * Math.PI / 180;
    s += `<line x1="${ox}" y1="${oy}" x2="${(ox + 40 * k * Math.sin(r)).toFixed(1)}" y2="${(oy - 40 * k * Math.cos(r)).toFixed(1)}" stroke="#d3cebd" stroke-width="0.6"/>`;
    s += txt(ox + 42.5 * k * Math.sin(r), oy - 42.5 * k * Math.cos(r) + 2, `${a}°`, { size: 6 });
  }
  for (let v = 0; v <= 40; v += 10) s += txt(ox - 3, oy - v * k + 2, String(v), { size: 6.5, anchor: 'end' }) + txt(ox + v * k, oy + 8, String(v), { size: 6.5 });
  s += `<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - 41 * k}" stroke="#333"/><line x1="${ox}" y1="${oy}" x2="${ox + 41 * k}" y2="${oy}" stroke="#333"/>`;
  s += txt(6, 12, 'headwind (kt) ↑', { size: 7, anchor: 'start', weight: 700 }) + txt(234, 140, 'crosswind (kt) →', { size: 7, anchor: 'end', weight: 700 });
  s += txt(234, 12, 'angle between wind', { size: 6.5, anchor: 'end' }) + txt(234, 20, 'and runway', { size: 6.5, anchor: 'end' });
  if (mark) {
    const r = mark.angle * Math.PI / 180, px = ox + mark.speed * k * Math.sin(r), py = oy - mark.speed * k * Math.cos(r);
    s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.5" fill="${HL}" stroke="#222"/>`;
  }
  s += banner(BANNER_STUDY);
  return wrap(s, 'Wind component chart', size);
}

/** Runway slope in the drawing (viewBox units over the 220-unit runway): up rises toward the takeoff direction. */
const slopeOf = (kind) => (kind === 'up' ? -22 : kind === 'down' ? 22 : 0);
const runwayY = (kind, x) => 120 - slopeOf(kind) / 2 + ((x - 10) / 220) * slopeOf(kind);

/** A runway seen from the side, sloping up or down; or a grass strip. The airplane is the 3D model (runwayLayers). */
export function runwaySvg(kind, size = 280) {
  let s = '<rect width="240" height="170" fill="#cfe3f5"/>';
  const slope = slopeOf(kind);
  s += `<path d="M10 ${120 - slope / 2} L230 ${120 + slope / 2} L230 160 L10 160 Z" fill="${kind === 'grass' ? '#5d8f3c' : '#6b8f4e'}"/>`;
  s += `<line x1="10" y1="${120 - slope / 2}" x2="230" y2="${120 + slope / 2}" stroke="${kind === 'grass' ? '#3f6e26' : '#4a4d52'}" stroke-width="7"/>`;
  if (kind !== 'grass') s += `<line x1="14" y1="${120 - slope / 2}" x2="226" y2="${120 + slope / 2}" stroke="#fff" stroke-width="1" stroke-dasharray="10 8"/>`;
  else for (let x = 16; x < 228; x += 9) s += `<path d="M${x} 117 l2 -5 l2 5" stroke="#2e5a1a" fill="none"/>`;
  s += `<path d="M70 40 L120 40" stroke="${INK}" stroke-width="1.4"/><path d="M120 40 l-7 -3.5 l0 7Z" fill="${INK}"/>` + txt(95, 34, 'takeoff direction', { size: 8 });
  s += txt(6, 12, 'side view, schematic', { size: 8, anchor: 'start' });
  return wrap(s, kind === 'grass' ? 'A grass runway' : `A runway that slopes ${kind === 'up' ? 'up' : 'down'} in the takeoff direction`, size);
}

// The 3D trainer on its takeoff roll: seen from its right side (nose toward the takeoff arrow), gear down, propeller
// turning, pitched with the runway, its main wheels on the runway line.
const MAIN_WHEEL = [0, 0.0, -1.15];   // where Spindle's main tires touch (model metres)
export function runwayPlane(kind) {
  const deg = (Math.atan2(-slopeOf(kind), 220) * 180) / Math.PI;   // + = nose up (uphill toward the right)
  return { view: 'left', attitude: { yaw: 180, pitch: +deg.toFixed(2) }, pose: { rpm: 2400 }, transparent: true, alt: 'The trainer on its takeoff roll' };
}
/** planeComposite layers for a runway scene at `size` px wide (null for other scenes). */
export function runwayLayers(kind, size) {
  const W = Math.round(size), H = Math.round(size * 0.7), u = W / 240;
  const spec = runwayPlane(kind), bw = Math.round(140 * u), bh = Math.round(bw * 0.7);
  const wheel = projectPoint(spec, bw, bh, MAIN_WHEEL), at = 100;   // main wheels at x 100 of the drawing
  const x = at * u - wheel.x, y = runwayY(kind, at) * (H / 170) - 3.5 * (H / 170) - wheel.y;   // on top of the 7-unit runway line
  return { width: W, height: H, bg: runwaySvg(kind, W), planes: [{ spec, rect: [Math.round(x), Math.round(y), bw, bh] }], label: runwaySvg(kind, 10).match(/aria-label="([^"]*)"/)[1] + ', with the trainer on its takeoff roll' };
}

/** Standard atmosphere column: a few levels with standard temperature and pressure. */
export function atmosphereSvg({ hide = false } = {}, size = 280) {
  let s = '<rect width="240" height="170" fill="#cfe3f5"/><rect y="150" width="240" height="20" fill="#6b8f4e"/>';
  const rows = [[0, '15 °C', '29.92 inHg'], [2000, '11 °C', 'about 27.8'], [4000, '7 °C', 'about 25.8'], [6000, '3 °C', 'about 24.0']];
  rows.forEach(([ft, t, p], i) => {
    const y = 146 - i * 34;
    s += `<line x1="20" y1="${y}" x2="220" y2="${y}" stroke="#7d8a96" stroke-dasharray="3 3"/>`;
    s += txt(24, y - 4, ft ? `${fmt(ft)} ft` : 'sea level', { size: 8.5, anchor: 'start', weight: 700 });
    if (!hide || ft) s += txt(150, y - 4, t, { size: 8.5, anchor: 'end' }) + txt(216, y - 4, p, { size: 8.5, anchor: 'end' });
    else s += txt(150, y - 4, '?', { size: 9, anchor: 'end', weight: 700 }) + txt(216, y - 4, '?', { size: 9, anchor: 'end', weight: 700 });
  });
  s += txt(120, 12, 'the standard atmosphere (approximate)', { size: 8.5, weight: 700 });
  return wrap(s, 'The standard atmosphere at a few altitudes', size);
}

/** Simple text cards for rules without a chart. */
export function cardsSvg(cards, size = 280) {
  let s = '<rect width="240" height="170" fill="#1d2733"/>';
  const n = cards.length, w = n > 3 ? 54 : 68, gap = (240 - n * w) / (n + 1);
  cards.forEach((c, i) => {
    const x = gap + i * (w + gap), y = 46;
    s += `<rect x="${x.toFixed(1)}" y="${y}" width="${w}" height="78" rx="5" fill="#f4f1e6" stroke="#555"/>`;
    s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 32}" font-size="${c.big.length > 4 ? 13 : 18}" text-anchor="middle" font-weight="800" fill="${INK}">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 52 + k * 10}" font-size="8" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Rule cards', size);
}
