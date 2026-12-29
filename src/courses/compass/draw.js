// Drawings for the magnetic compass course. The compass itself is the
// vendored AvioWeave Cockpit gauge (canvas, drawn live); the teaching
// pictures (true and magnetic north, the correction chain, turning and
// acceleration errors) are inline SVG strings made here. Schematic, not to
// scale, not for navigation.

import { drawGauge } from '../../../vendor/avioweave-cockpit/src/gauges/registry.js';
import compassGauge from '../../../vendor/avioweave-cockpit/src/gauges/compass.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const W = 240, H = 170;
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 ${W} ${H}" width="${size}" height="${Math.round(size * H / W)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const BG = '#0f1b2b', INK = '#e6edf5', DIM = '#8aa0b4', TRUE_C = '#ffd84a', MAG_C = '#ff6b5e', OK = '#2bff88';
const t = (x, y, s, { size = 9, fill = INK, anchor = 'middle', weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
const rad = (d) => (d * Math.PI) / 180;
const arrowHead = (x, y, deg, c) => `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg})" d="M0 0 L-8 -4 L-8 4Z" fill="${c}"/>`;
// a line from (x,y) at a compass bearing (0 = up), with an arrowhead
const ray = (x, y, bearing, len, c, w = 2) => {
  const x2 = x + len * Math.sin(rad(bearing)), y2 = y - len * Math.cos(rad(bearing));
  return `<path d="M${x} ${y} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>` + arrowHead(x2, y2, bearing - 90, c);
};

/** True north vs magnetic north. dir: 'E' | 'W' (where magnetic north lies), deg: shown angle. */
export function northSvg({ dir = 'W', deg = 10, labels = true } = {}, size = 280) {
  const x = 120, y = 140, a = (dir === 'E' ? 1 : -1) * Math.max(deg, 12);
  let s = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
  s += ray(x, y, 0, 110, TRUE_C, 2.5) + ray(x, y, a, 104, MAG_C, 2.5);
  const r = 46, x1 = x, y1 = y - r, x2 = x + r * Math.sin(rad(a)), y2 = y - r * Math.cos(rad(a));
  s += `<path d="M${x1} ${y1} A${r} ${r} 0 0 ${a > 0 ? 1 : 0} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${DIM}" stroke-width="1.5"/>`;
  if (labels) {
    s += t(x, 22, 'true north', { fill: TRUE_C, weight: 700, anchor: a > 0 ? 'end' : 'start' });
    s += t(x + 104 * Math.sin(rad(a)), 30, 'magnetic north', { fill: MAG_C, weight: 700, anchor: a > 0 ? 'start' : 'end' });
    s += t(x + (a > 0 ? 30 : -30), y - 54, `${deg}° ${dir}`, { size: 10, weight: 700, anchor: a > 0 ? 'start' : 'end' });
    s += t(120, 162, `variation ${deg}° ${dir === 'E' ? 'east' : 'west'}`, { size: 9, fill: DIM });
  }
  return wrap(s, `True north and magnetic north, ${deg} degrees apart`, size);
}

/** A strip of map with isogonic lines (lines of equal variation) and the agonic (zero) line. */
export function isogonicSvg({ labels = true } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="#14283c"/>`;
  const lines = [[-10, 40], [-5, 90], [0, 130], [5, 170], [10, 210]];
  for (const [v, x] of lines) {
    const c = v === 0 ? OK : v < 0 ? '#7fb2ff' : MAG_C;
    s += `<path d="M${x - 18} 10 Q${x} 85 ${x + 10} 150" stroke="${c}" stroke-width="${v === 0 ? 2.5 : 1.5}" fill="none" stroke-dasharray="${v === 0 ? '' : '6 4'}"/>`;
    if (labels) s += t(x + 12, 162, v === 0 ? '0°' : `${Math.abs(v)}°${v < 0 ? 'W' : 'E'}`, { size: 8.5, fill: c, weight: 700 });
  }
  if (labels) s += t(120, 20, 'lines of equal variation', { size: 9, fill: DIM }) + t(150, 70, 'zero line', { size: 8.5, fill: OK, anchor: 'start' });
  s += t(232, 10, 'not for navigation', { size: 7, fill: DIM, anchor: 'end' });
  return wrap(s, 'A map with lines of equal variation; the zero line has none', size);
}

/** The correction chain: true course -> variation -> magnetic course -> deviation -> compass course. */
export function chainSvg({ tc = 180, v = 10, dir = 'W', dev = -2, labels = true } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
  const mc = tc + (dir === 'W' ? v : -v), cc = mc + dev;
  const box = (x, y, top, val, c) => `<rect x="${x}" y="${y}" width="62" height="40" rx="6" fill="#1c2c42" stroke="${c}"/>` + t(x + 31, y + 15, top, { size: 8, fill: DIM }) + t(x + 31, y + 32, labels ? String(val).padStart(3, '0') : '?', { size: 13, weight: 700, fill: c });
  s += box(8, 64, 'true', tc, TRUE_C) + box(89, 64, 'magnetic', mc, MAG_C) + box(170, 64, 'compass', cc, INK);
  s += `<path d="M72 84 L86 84" stroke="${DIM}" stroke-width="2"/>` + arrowHead(88, 84, 0, DIM) + `<path d="M153 84 L167 84" stroke="${DIM}" stroke-width="2"/>` + arrowHead(169, 84, 0, DIM);
  s += t(80, 52, `variation ${v}°${dir}`, { size: 8.5 }) + t(160, 52, `deviation ${dev > 0 ? '+' : ''}${dev}°`, { size: 8.5 });
  s += t(80, 130, dir === 'W' ? 'west: add' : 'east: subtract', { size: 8.5, fill: DIM }) + t(160, 130, 'from the card', { size: 8.5, fill: DIM });
  s += t(120, 24, 'true ± variation = magnetic ± deviation = compass', { size: 8.5, weight: 700 });
  return wrap(s, 'True course, plus or minus variation, gives magnetic course; plus or minus deviation gives compass course', size);
}

/** Turning error, northern hemisphere, top view. to: 'N' (stop early) | 'S' (let it pass). lead: degrees. */
export function turnSvg({ to = 'N', lead = 35, labels = true } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
  const cx = 120, cy = 88, r = 50;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#2d4560" stroke-width="2"/>`;
  for (const [d, l] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) s += t(cx + (r + 10) * Math.sin(rad(d)), cy - (r + 10) * Math.cos(rad(d)) + 3, l, { size: 10, weight: 700, fill: DIM });
  const target = to === 'N' ? 0 : 180;
  // the turn: a right turn toward the target, drawn as an arc ending at the target
  const start = target - 100, end = target;
  const p = (d, rr = r - 12) => [cx + rr * Math.sin(rad(d)), cy - rr * Math.cos(rad(d))];
  const [sx, sy] = p(start), [ex, ey] = p(end);
  s += `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)} A${r - 12} ${r - 12} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="2"/>` + arrowHead(ex, ey, end, INK);
  // where the compass should read when you roll out
  const mark = to === 'N' ? target - lead : target + lead;
  const [mx, my] = p(mark, r), [mx2, my2] = p(mark, r - 24);
  s += `<path d="M${mx.toFixed(1)} ${my.toFixed(1)} L${mx2.toFixed(1)} ${my2.toFixed(1)}" stroke="${to === 'N' ? OK : MAG_C}" stroke-width="3"/>`;
  if (labels) {
    s += t(8, 16, to === 'N' ? 'Turning to north: roll out early' : 'Turning to south: let it pass', { size: 9.5, weight: 700, anchor: 'start' });
    s += t(8, 162, to === 'N' ? `roll out when the compass reads ${lead}° before N` : `roll out when the compass reads ${lead}° past S`, { size: 8.5, fill: DIM, anchor: 'start' });
  }
  return wrap(s, to === 'N' ? 'A turn to north: stop the turn before the compass reaches north' : 'A turn to south: let the compass pass south before stopping', size);
}

/** Acceleration error: heading east or west (a broad arrow), speeding up or slowing down; the card swings toward north or south. */
export function accelSvg({ heading = 'E', change = 'up', labels = true } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
  const east = heading === 'E';
  // the heading as a broad arrow (no airplane drawn: airplane pictures come from the shared 3D model)
  s += `<g transform="translate(90 92) rotate(${east ? 0 : 180})"><path d="M-34 -9 L10 -9 L10 -20 L34 0 L10 20 L10 9 L-34 9 Z" fill="#c9d4e0"/></g>`;
  const dir = east ? 1 : -1;
  if (change === 'up') s += `<path d="M${90 + dir * 42} 92 L${90 + dir * 82} 92" stroke="${OK}" stroke-width="3"/>` + arrowHead(90 + dir * 84, 92, east ? 0 : 180, OK);
  else s += `<path d="M${90 + dir * 84} 92 L${90 + dir * 50} 92" stroke="${MAG_C}" stroke-width="3"/>` + arrowHead(90 + dir * 48, 92, east ? 180 : 0, MAG_C);
  if (labels) {
    const swing = change === 'up' ? 'north' : 'south';
    s += t(120, 18, `Heading ${east ? 'east' : 'west'}, ${change === 'up' ? 'speeding up' : 'slowing down'}`, { size: 10, weight: 700 });
    s += t(120, 154, `the compass swings toward ${swing} (ANDS)`, { size: 9, fill: DIM });
    s += t(214, 34, 'N', { size: 11, weight: 700, fill: DIM }) + `<path d="M214 40 L214 70" stroke="${DIM}"/>` + arrowHead(214, 38, -90, DIM);
  }
  return wrap(s, `Heading ${east ? 'east' : 'west'} and ${change === 'up' ? 'speeding up' : 'slowing down'}`, size);
}

/** The compass card seen from behind: the numbers run the "wrong" way. */
export function backwardSvg(_ = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
  s += `<rect x="20" y="40" width="200" height="70" rx="14" fill="#1d2126"/>`;
  // degrees -> x: bigger numbers sit further LEFT, because you see the card's back
  const marks = [[60, '6'], [45, ''], [30, '3'], [15, ''], [0, 'N'], [-15, ''], [-30, '33'], [-45, ''], [-60, '30']];
  for (const [d, l] of marks) {
    const x = 120 - d * 1.3;
    s += `<path d="M${x} 82 L${x} ${l ? 96 : 90}" stroke="#eceff1" stroke-width="2"/>` + (l ? t(x, 76, l, { size: 14, weight: 700, fill: '#f4f4f4' }) : '');
  }
  s += `<path d="M120 36 L120 114" stroke="#ff9f1c" stroke-width="3"/>`;
  s += t(120, 134, 'flying north: 3 (030) is LEFT of N, 33 (330) right', { size: 8.5, fill: DIM });
  return wrap(s, 'The compass card seen from behind: 030 sits left of north and 330 right of it', size);
}

/** Paint the vendored compass gauge into a canvas (drawn live). */
export function paintCompass(canvas, { heading = 0, showCard = false } = {}, size = 240) {
  const dpr = globalThis.devicePixelRatio || 1;
  const h = Math.round(size * compassGauge.frame.height / compassGauge.frame.width);
  canvas.width = Math.round(size * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.width = size + 'px'; canvas.style.height = h + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawGauge(ctx, size, h, compassGauge, { compassHeading: heading }, { showCard, cardNote: 'RDO ON' });
  canvas.dataset.gauge = 'compass';
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'north': return northSvg(scene, size);
    case 'isogonic': return isogonicSvg(scene, size);
    case 'chain': return chainSvg(scene, size);
    case 'turn': return turnSvg(scene, size);
    case 'accel': return accelSvg(scene, size);
    case 'backward': return backwardSvg(scene, size);
    default: return '';
  }
}
