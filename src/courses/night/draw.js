// Drawings for the night flying course, as inline SVG strings (no DOM):
// airport beacons and runway lights, obstruction lights, the eye, illusions on
// approach and a timeline of the night rules. No airplanes are drawn here:
// airplane pictures come from the shared 3D model (src/lib/plane3d.js) once
// it is on main; the lights-direction level waits for it.

import { beaconSvg } from '../airport/draw.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const W = 240, H = 170;
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 ${W} ${H}" width="${size}" height="${Math.round(size * H / W)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

export const COLOR = { red: '#ff3b30', green: '#2bff88', white: '#ffffff', yellow: '#ffd84a', blue: '#3b7bff', strobe: '#ffffff' };
const NIGHT = '#070b14';
const INK = '#cfd8e3';
const DIM = '#8aa0b4';
const t = (x, y, s, { size = 9, fill = INK, anchor = 'middle', weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
const lamp = (x, y, c, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${COLOR[c]}" style="filter:drop-shadow(0 0 5px ${COLOR[c]})"/>`;
const STARS = [[14, 18], [40, 40], [66, 12], [98, 30], [130, 14], [170, 26], [204, 10], [226, 44], [22, 70], [190, 60], [150, 48], [84, 58]];
const sky = (horizon = 128) => `<rect width="${W}" height="${H}" fill="${NIGHT}"/>` + STARS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.9" fill="#7f8ea3"/>`).join('') +
  `<rect y="${horizon}" width="${W}" height="${H - horizon}" fill="#05070c"/>` +
  [18, 46, 52, 90, 132, 138, 176, 214].map((x, i) => `<circle cx="${x}" cy="${horizon + 10 + (i % 3) * 7}" r="1" fill="#c9a86a" opacity="0.7"/>`).join('');

// ---------------- airport lights ----------------
/** A runway at night from the approach end. hl: 'edge'|'caution'|'threshold'|'end'|'taxi'|null */
export function runwaySvg({ hl = null, labels = false } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${NIGHT}"/>`;
  // perspective runway: near end wide at the bottom, far end narrow at the top
  const L = (y) => 120 - (20 + (y - 30) * 0.42), R = (y) => 120 + (20 + (y - 30) * 0.42);
  s += `<path d="M${L(30)} 30 L${R(30)} 30 L${R(150)} 150 L${L(150)} 150 Z" fill="#141922"/>`;
  const ys = [30, 42, 56, 72, 90, 110, 132, 150];
  const dim = (k) => (hl && hl !== k ? 0.35 : 1);
  ys.forEach((y, i) => {
    const caution = i < 3; // the far part of the runway, seen from the approach end
    const c = caution ? 'yellow' : 'white';
    const g = `opacity="${dim(caution ? 'caution' : 'edge')}"`;
    s += `<g ${g}>${lamp(L(y) - 3, y, c, 2.2 + i * 0.25)}${lamp(R(y) + 3, y, c, 2.2 + i * 0.25)}</g>`;
  });
  for (let k = 0; k < 7; k++) { const x = L(150) + 6 + k * ((R(150) - L(150) - 12) / 6); s += `<g opacity="${dim('threshold')}">${lamp(x, 156, 'green', 3)}</g>`; }
  for (let k = 0; k < 5; k++) { const x = L(30) + 4 + k * ((R(30) - L(30) - 8) / 4); s += `<g opacity="${dim('end')}">${lamp(x, 24, 'red', 1.8)}</g>`; }
  // a taxiway joining from the right
  s += `<path d="M${R(100)} 96 L236 84 L236 104 L${R(120)} 116 Z" fill="#11151c"/>`;
  for (const [x, y] of [[196, 86], [214, 84], [196, 110], [214, 106], [232, 82], [232, 104]]) s += `<g opacity="${dim('taxi')}">${lamp(x, y, 'blue', 2)}</g>`;
  if (labels) s += t(6, 16, 'far end', { size: 8, fill: DIM, anchor: 'start' }) + t(6, 160, 'your end', { size: 8, fill: DIM, anchor: 'start' });
  return wrap(s, 'A lighted runway at night, seen from the approach end (illustration)', size);
}

/** Obstruction lights on a tall tower at night. kind: 'red' | 'white' */
export function towerSvg({ kind = 'red' } = {}, size = 280) {
  let s = sky(140);
  s += `<path d="M112 140 L120 34 L128 140 Z M114 120 L126 120 M116 96 L124 96 M117 72 L123 72" stroke="#2c3442" stroke-width="2" fill="none"/>`;
  const c = kind === 'red' ? 'red' : 'white';
  s += lamp(120, 32, c, 4) + lamp(120, 84, c, 3) + `<circle cx="120" cy="32" r="9" fill="none" stroke="${COLOR[c]}" opacity="0.5"><animate attributeName="r" values="5;11;5" dur="1.4s" repeatCount="indefinite"/></circle>`;
  return wrap(s, `A tall tower at night with ${kind === 'red' ? 'red' : 'flashing white'} lights`, size);
}

/** Push-to-talk clicks for the runway lights (intro only). clicks: number of dots. */
export function clicksSvg({ clicks = 7, note = '' } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="#101826"/>`;
  s += `<rect x="20" y="40" width="46" height="80" rx="18" fill="#2b3546"/><rect x="58" y="62" width="14" height="26" rx="4" fill="#5b6b82"/>`;
  s += t(43, 136, 'mic button', { size: 8, fill: DIM });
  for (let i = 0; i < clicks; i++) s += `<rect x="${88 + i * 20}" y="66" width="12" height="18" rx="3" fill="#ffd84a"/>`;
  s += `<path d="M88 100 L${88 + (clicks - 1) * 20 + 12} 100" stroke="${DIM}" stroke-width="1.5"/>`;
  s += t(88 + ((clicks - 1) * 20 + 12) / 2, 114, 'within 5 seconds', { size: 9 });
  if (note) s += t(150, 34, note, { size: 10, weight: 700 });
  return wrap(s, `A microphone button keyed ${clicks} times within 5 seconds`, size);
}

// ---------------- the eye ----------------
/** Looking at a dim light: 'center' (it fades in the blind spot) or 'off' (look 5-10 degrees to one side). */
export function eyeSvg({ look = 'off' } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${NIGHT}"/>`;
  // the eye on the left, looking right
  s += `<ellipse cx="40" cy="85" rx="22" ry="14" fill="#e8ecf1"/><circle cx="52" cy="85" r="7" fill="#24364a"/>`;
  const target = [200, 85];
  const aim = look === 'center' ? target : [200, 55];
  s += `<path d="M58 85 L${aim[0]} ${aim[1]}" stroke="${DIM}" stroke-width="1.2" stroke-dasharray="4 3"/>`;
  // the blind cone around the line of sight
  const dy = 9;
  s += `<path d="M58 85 L${aim[0]} ${aim[1] - dy * 2} L${aim[0]} ${aim[1] + dy * 2} Z" fill="#ff3b30" opacity="0.12"/>`;
  s += lamp(target[0], target[1], 'white', look === 'center' ? 1.6 : 3.6);
  s += t(120, 150, look === 'center' ? 'Straight at it: the light fades' : 'A little to one side: you see it', { size: 10, weight: 700 });
  return wrap(s, look === 'center' ? 'Looking straight at a dim light at night: it fades' : 'Looking a little to one side of a dim light: it shows', size);
}

/** Dark adaptation: a 30-minute clock face, and a bright light that resets it. */
export function adaptSvg({ minutes = 30 } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${NIGHT}"/>`;
  s += `<circle cx="80" cy="80" r="46" fill="none" stroke="${DIM}" stroke-width="2"/>`;
  const a = (minutes / 60) * 2 * Math.PI;
  const x = 80 + 46 * Math.sin(a), y = 80 - 46 * Math.cos(a);
  s += `<path d="M80 80 L80 34 A46 46 0 ${minutes > 30 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)} Z" fill="#2a5fa0" opacity="0.6"/>`;
  s += t(80, 146, `about ${minutes} minutes in the dark`, { size: 9 });
  s += `<circle cx="180" cy="70" r="20" fill="#fff8c4" style="filter:drop-shadow(0 0 10px #fff8c4)"/>` + t(180, 112, 'one bright light', { size: 9 }) + t(180, 124, 'starts it over', { size: 9 });
  return wrap(s, `Dark adaptation takes about ${minutes} minutes; a bright light starts it over`, size);
}

/** Cockpit lighting: red flashlight vs dim white for a chart. */
export function cockpitLightSvg({ which = 'red' } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="#06080d"/>`;
  s += `<rect x="40" y="70" width="160" height="80" rx="4" fill="${which === 'red' ? '#5a1010' : '#7a7f86'}"/>`;
  // chart lines: under red light, the magenta and yellow lines vanish
  const lines = which === 'red' ? [['#8a1a1a', 90], ['#5a1010', 110], ['#2a0606', 130]] : [['#c03cc0', 90], ['#e0c020', 110], ['#2050c0', 130]];
  for (const [c, y] of lines) s += `<path d="M52 ${y} Q120 ${y - 12} 188 ${y}" stroke="${c}" stroke-width="3" fill="none"/>`;
  s += `<path d="M196 14 L214 34" stroke="#888" stroke-width="8" stroke-linecap="round"/><path d="M200 30 L120 72 L214 70 Z" fill="${which === 'red' ? '#ff3b30' : '#ffffff'}" opacity="0.18"/>`;
  s += t(16, 30, which === 'red' ? 'red light on a chart' : 'dim white light on a chart', { size: 9, weight: 700, anchor: 'start' });
  return wrap(s, which === 'red' ? 'A chart under red light: colored lines disappear' : 'A chart under dim white light: the colors show', size);
}

// ---------------- illusions ----------------
/** Side view of an approach over a dark area to a lighted runway. paths: show the normal and the too-low path (intro). */
export function blackHoleSvg({ paths = false, bright = false } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${NIGHT}"/>` + STARS.slice(0, 8).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.9" fill="#7f8ea3"/>`).join('');
  s += `<rect y="130" width="${W}" height="40" fill="#020306"/>`;
  // runway on the right
  for (let i = 0; i < 6; i++) s += lamp(176 + i * 10, 130, 'white', bright ? 3.2 : 2);
  s += lamp(170, 130, 'green', bright ? 3.2 : 2);
  if (paths) {
    s += `<path d="M20 52 L170 130" stroke="#2bff88" stroke-width="2" stroke-dasharray="5 4"/>` + t(bright ? 30 : 110, bright ? 86 : 70, 'normal path', { size: 8, fill: '#2bff88', anchor: 'start' });
    s += bright ? `<path d="M20 22 Q120 50 170 130" stroke="#ffb000" stroke-width="2" fill="none"/>` + t(120, 40, 'flown too high', { size: 8, fill: '#ffb000', anchor: 'start' })
      : `<path d="M20 80 Q120 112 150 131" stroke="#ff3b30" stroke-width="2" fill="none"/>` + t(30, 112, 'flown too low', { size: 8, fill: '#ff6b60', anchor: 'start' });
  }
  s += t(80, 152, bright ? 'bright runway, dark around it' : 'dark water or land: no lights', { size: 9, fill: DIM });
  return wrap(s, paths ? (bright ? 'Bright runway lights in a dark area: the approach is flown too high' : 'An approach over a dark area: the approach is flown too low')
    : 'An approach at night over a dark area to a lighted runway', size);
}

/** Autokinesis: one light that seems to wander when stared at. */
export function wanderSvg({ trail = true } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${NIGHT}"/>`;
  s += lamp(120, 80, 'white', 3.6);
  if (trail) s += `<path d="M120 80 q10 -14 22 -6 t14 16 t-20 10 t-24 -10" stroke="${DIM}" stroke-dasharray="3 3" fill="none"/>` + t(120, 140, 'stare at it and it seems to wander', { size: 9 });
  return wrap(s, 'A single light in the dark that seems to move when you stare at it', size);
}

/** False horizon: a sloping line of ground lights against the stars. */
export function falseHorizonSvg({ labels = false } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="${NIGHT}"/>` + STARS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#9fb0c4"/>`).join('');
  for (let i = 0; i < 14; i++) s += `<circle cx="${10 + i * 17}" cy="${70 + i * 4.6}" r="1.8" fill="#e8c27a"/>`;
  if (labels) {
    s += `<path d="M0 104 L240 104" stroke="#2bff88" stroke-width="1" stroke-dasharray="5 4"/>` + t(232, 100, 'real horizon', { size: 8, fill: '#2bff88', anchor: 'end' });
    s += t(18, 62, 'shoreline lights', { size: 8, fill: '#e8c27a', anchor: 'start' });
  }
  return wrap(s, 'A sloping line of lights at night that could be taken for the horizon', size);
}

// ---------------- the night rules ----------------
/** A timeline from sunset on. hl: 'lights'|'night'|'currency' highlights one span (intro only). */
export function timelineSvg({ hl = null } = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="#0d1726"/>`;
  const x0 = 20, x1 = 228;
  s += `<path d="M${x0} 60 L${x1} 60" stroke="${DIM}" stroke-width="2"/>`;
  const marks = [[x0 + 6, 'sunset'], [x0 + 62, 'civil twilight ends'], [x0 + 108, '1 hour after sunset']];
  // labels stacked at three heights so they never overlap
  marks.forEach(([x, l], i) => { s += `<path d="M${x} ${20 + i * 11} L${x} 68" stroke="${INK}" stroke-width="${i ? 0.8 : 1.5}" stroke-dasharray="${i ? '2 2' : ''}"/>` + t(x + 3, 18 + i * 11, l, { size: 8, anchor: 'start' }); });
  s += t(x1, 82, 'later →', { size: 8, fill: DIM, anchor: 'end' });
  const span = (from, y, c, label, on) => `<rect x="${from}" y="${y}" width="${x1 - from}" height="12" rx="3" fill="${c}" opacity="${on ? 0.95 : 0.25}"/>` + t(from + 4, y + 9, label, { size: 8, fill: on ? '#06101c' : '#9fb0c4', anchor: 'start', weight: 700 });
  s += span(marks[0][0], 92, '#ffd84a', 'position lights on', hl === 'lights' || !hl);
  s += span(marks[1][0], 112, '#8fd0ff', 'night (logging, night equipment)', hl === 'night' || !hl);
  s += span(marks[2][0], 132, '#9dff9d', 'passenger currency', hl === 'currency' || !hl);
  return wrap(s, 'A timeline from sunset: when each night rule starts (the morning mirrors it)', size);
}

/** Night fuel: a fuel gauge with a 45-minute reserve band. */
export function fuelSvg(_ = {}, size = 280) {
  let s = `<rect width="${W}" height="${H}" fill="#0d1726"/>`;
  s += `<rect x="30" y="70" width="180" height="26" rx="4" fill="#1d2a3c" stroke="${DIM}"/>`;
  s += `<rect x="30" y="70" width="40" height="26" rx="4" fill="#ffb000" opacity="0.8"/>`;
  s += t(50, 112, 'reserve', { size: 9, fill: '#ffb000' }) + t(140, 112, 'to the first planned landing', { size: 9 });
  s += t(120, 46, 'Night VFR fuel', { size: 11, weight: 700 });
  return wrap(s, 'A fuel bar: enough to reach the first planned landing plus a reserve', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'beacon': return beaconSvg(scene.type, size);
    case 'runway': return runwaySvg(scene, size);
    case 'tower': return towerSvg(scene, size);
    case 'clicks': return clicksSvg(scene, size);
    case 'eye': return eyeSvg(scene, size);
    case 'adapt': return adaptSvg(scene, size);
    case 'cockpit': return cockpitLightSvg(scene, size);
    case 'blackhole': return blackHoleSvg(scene, size);
    case 'wander': return wanderSvg(scene, size);
    case 'horizon': return falseHorizonSvg(scene, size);
    case 'timeline': return timelineSvg(scene, size);
    case 'fuel': return fuelSvg(scene, size);
    default: return '';
  }
}
