// Drawings for the aerodynamics course: the four forces on a side view, an
// airfoil with its chord line and the relative wind, the two drag curves,
// a banked turn seen from behind, the load-factor curve, a wing near the
// ground and a spin. All drawn here from simple shapes and math; schematic,
// not to scale. Question scenes never carry the answer's name: labels show
// only on intro cards (`labels: true`).

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const SKY = '<rect width="240" height="170" fill="#cfe3f5"/>';
const HL = '#e8a400';
const INK = '#10263d';
const txt = (x, y, s, { size = 10, anchor = 'middle', weight = 700, fill = INK } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}">${esc(s)}</text>`;
const note = (s) => txt(6, 12, s, { size: 8, anchor: 'start', weight: 400, fill: '#20354d' });

/** A thick arrow from (x1,y1) to (x2,y2). */
function arrow(x1, y1, x2, y2, color, width = 4) {
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const head = width * 3;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const bx = x1 + (x2 - x1) * (len - head) / len, by = y1 + (y2 - y1) * (len - head) / len;
  return `<line x1="${x1}" y1="${y1}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>` +
    `<path transform="translate(${x2} ${y2}) rotate(${a.toFixed(1)})" d="M0 0 L${-head} ${-head * 0.55} L${-head} ${head * 0.55}Z" fill="${color}"/>`;
}

/** A trainer airplane seen from the left side, nose to the right, centered on (0,0). */
const sideAirplane = (fill = '#f4f6f8') =>
  `<path d="M-58 -2 L-50 -16 L-44 -16 L-38 -4 L30 -6 Q46 -6 52 0 Q46 6 30 6 L-40 6 Z" fill="${fill}" stroke="#222" stroke-width="1"/>` +
  `<path d="M-6 -6 L4 -16 L22 -16 L28 -6 Z" fill="#8fb4d6" stroke="#222" stroke-width="0.8"/>` +
  `<rect x="-20" y="-9" width="40" height="5" rx="2" fill="#dfe5ea" stroke="#222" stroke-width="0.8"/>` +
  `<rect x="52" y="-12" width="2.5" height="24" fill="#555"/>` +
  `<path d="M8 6 L10 16 M-10 6 L-12 16" stroke="#222" stroke-width="1.4"/><circle cx="10" cy="17" r="3" fill="#222"/><circle cx="-12" cy="17" r="3" fill="#222"/>`;

export const FORCES = ['lift', 'weight', 'thrust', 'drag'];
const FORCE_NAMES = { lift: 'Lift', weight: 'Weight', thrust: 'Thrust', drag: 'Drag' };

/** The four forces on a side view. `hl` = the force highlighted; `labels` names them (intro only). */
export function forcesSvg({ hl = null, labels = false } = {}, size = 280) {
  const cx = 120, cy = 92;
  const vec = { lift: [cx, cy - 8, cx, cy - 74], weight: [cx, cy + 10, cx, cy + 72], thrust: [cx + 58, cy, cx + 112, cy], drag: [cx - 60, cy, cx - 112, cy] };
  let s = SKY + `<g transform="translate(${cx} ${cy})">${sideAirplane()}</g>`;
  for (const f of FORCES) {
    const on = f === hl;
    const [x1, y1, x2, y2] = vec[f];
    s += arrow(x1, y1, x2, y2, on ? HL : (hl ? '#7d8a96' : '#1d5fb4'), on ? 6 : 4);
    if (labels) {
      const pos = { lift: [cx + 8, 26, 'start'], weight: [cx + 8, 160, 'start'], thrust: [232, cy - 10, 'end'], drag: [8, cy - 10, 'start'] }[f];
      s += txt(pos[0], pos[1], FORCE_NAMES[f], { anchor: pos[2], size: 11 });
    }
  }
  s += note('side view, straight and level, schematic');
  return wrap(s, hl ? 'Airplane from the side with four force arrows, one highlighted' : 'Airplane from the side with four force arrows', size);
}

/** An airfoil section (own shape: a rounded nose, a cambered top, a slim tail), chord along +x from (0,0) to (c,0). */
const airfoilPath = (c) => {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, x = c * t;
    const th = 0.2 * c * (1.4 * Math.sqrt(t) - 1.0 * t - 0.5 * t * t + 0.1 * t * t * t);
    const cam = 0.04 * c * Math.sin(Math.PI * t);
    pts.push([x, -(cam + th), -(cam - th * 0.6)]);
  }
  const top = pts.map(([x, u]) => `${x.toFixed(1)} ${u.toFixed(1)}`).join(' L');
  const bot = pts.slice().reverse().map(([x, , l]) => `${x.toFixed(1)} ${l.toFixed(1)}`).join(' L');
  return `M${top} L${bot} Z`;
};

/**
 * Airfoil at an angle of attack. show: which parts to draw ('chord', 'wind', 'aoa', 'path').
 * hl: the part highlighted. labels: name the parts (intro only).
 */
export function airfoilSvg({ aoa = 8, hl = null, labels = false, show = ['chord', 'wind', 'aoa'] } = {}, size = 280) {
  const c = 150, x0 = 50, y0 = 92;
  let s = SKY;
  const has = (k) => show.includes(k);
  // relative wind: arrows from the left, parallel to the flight path (horizontal here)
  if (has('wind')) {
    const col = hl === 'wind' ? HL : '#1d5fb4';
    for (const dy of [-46, -26, 26, 46]) s += arrow(6, y0 + dy, 44, y0 + dy, col, hl === 'wind' ? 3 : 2);
    s += arrow(6, y0, 40, y0, col, hl === 'wind' ? 3.5 : 2.5);
    if (labels) s += txt(6, y0 - 54, 'relative wind', { anchor: 'start', size: 10 });
  }
  if (has('path')) {
    s += arrow(214, 150, 150, 150, hl === 'path' ? HL : '#555', 2.5);
    if (labels) s += txt(232, 164, 'flight path', { anchor: 'end', size: 9 });
  }
  s += `<g transform="translate(${x0} ${y0}) rotate(${aoa})">`; // nose up: the trailing edge sits lower
  s += `<path d="${airfoilPath(c)}" fill="#e9edf1" stroke="#222" stroke-width="1.2"/>`;
  if (has('chord')) s += `<line x1="-14" y1="0" x2="${c + 22}" y2="0" stroke="${hl === 'chord' ? HL : '#c8102e'}" stroke-width="${hl === 'chord' ? 3 : 1.6}" stroke-dasharray="7 4"/>`;
  if (labels && has('chord')) s += txt(c * 0.5, 22, 'chord line', { size: 10 });
  s += '</g>';
  if (has('aoa')) {
    // horizontal reference through the leading edge, then the angle arc
    const col = hl === 'aoa' ? HL : INK;
    s += `<line x1="${x0}" y1="${y0}" x2="${x0 + c + 22}" y2="${y0}" stroke="${col}" stroke-width="1" stroke-dasharray="2 3"/>`;
    const r = c + 10, a = aoa * Math.PI / 180;
    s += `<path d="M${x0 + r} ${y0} A${r} ${r} 0 0 1 ${(x0 + r * Math.cos(a)).toFixed(1)} ${(y0 + r * Math.sin(a)).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${hl === 'aoa' ? 3 : 1.6}"/>`;
    if (labels) s += txt(x0 + r + 4, y0 + r * Math.sin(a / 2) + 4, 'AOA', { anchor: 'start', size: 10 });
  }
  s += note('wing section, schematic');
  return wrap(s, 'A wing section meeting the air at an angle', size);
}

/** Faster air over the top, lower pressure (Bernoulli) or air pushed down (Newton). kind: 'pressure' | 'downwash' */
export function liftSvg(kind, { labels = false } = {}, size = 280) {
  const x0 = 45, y0 = 95, c = 150;
  let s = SKY + `<g transform="translate(${x0} ${y0}) rotate(6)"><path d="${airfoilPath(c)}" fill="#e9edf1" stroke="#222" stroke-width="1.2"/></g>`;
  if (kind === 'pressure') {
    for (let i = 0; i < 4; i++) s += `<path d="M10 ${62 - i * 9} Q120 ${44 - i * 12} 230 ${70 - i * 6}" fill="none" stroke="#1d5fb4" stroke-width="1.2"/>`;
    for (let i = 0; i < 3; i++) s += `<path d="M10 ${112 + i * 12} Q120 ${118 + i * 12} 230 ${104 + i * 12}" fill="none" stroke="#1d5fb4" stroke-width="1.2" stroke-dasharray="6 5"/>`;
    s += labels ? txt(120, 24, 'faster air, lower pressure', { size: 10 }) + txt(120, 162, 'slower air, higher pressure', { size: 10 }) :
      txt(120, 24, 'air over the top', { size: 10, weight: 400 }) + txt(120, 162, 'air under the wing', { size: 10, weight: 400 });
  } else {
    for (let i = 0; i < 4; i++) s += arrow(170 + i * 9, 96 + i * 3, 188 + i * 9, 128 + i * 3, '#1d5fb4', 2);
    s += arrow(110, 80, 110, 28, labels ? HL : '#7d8a96', 4);
    s += txt(234, 160, labels ? 'air pushed down' : 'air leaving the wing', { size: 10, anchor: 'end', weight: labels ? 700 : 400 });
    if (labels) s += txt(118, 30, 'equal and opposite: up', { anchor: 'start', size: 10 });
  }
  s += note('wing section, schematic');
  return wrap(s, kind === 'pressure' ? 'Airflow over and under a wing' : 'A wing turning the air downward', size);
}

// The two drag curves (shapes from the textbook relations: parasite ~ V², induced ~ 1/V²).
const DRAG = { x0: 30, x1: 228, y0: 146, y1: 22 };
const dragAt = (v) => ({ parasite: 0.55 * v * v, induced: 0.55 / (v * v) });
function dragPts(kind) {
  const out = [];
  for (let i = 0; i <= 40; i++) {
    const v = 0.45 + i * (2.2 - 0.45) / 40;
    const d = dragAt(v);
    const y = kind === 'total' ? d.parasite + d.induced : d[kind];
    out.push([DRAG.x0 + (v - 0.45) / (2.2 - 0.45) * (DRAG.x1 - DRAG.x0), DRAG.y0 - Math.min(y, 2.9) / 2.9 * (DRAG.y0 - DRAG.y1)]);
  }
  return out.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
}
/** Drag versus airspeed. hl: 'parasite' | 'induced' | 'total' | 'min'. */
export function dragSvg({ hl = null, labels = false } = {}, size = 280) {
  let s = '<rect width="240" height="170" fill="#f6f4ec"/>';
  s += `<line x1="${DRAG.x0}" y1="${DRAG.y0}" x2="${DRAG.x1}" y2="${DRAG.y0}" stroke="#333"/><line x1="${DRAG.x0}" y1="${DRAG.y0}" x2="${DRAG.x0}" y2="${DRAG.y1 - 6}" stroke="#333"/>`;
  s += txt(129, 162, 'airspeed →', { size: 9, weight: 400 }) + `<text x="12" y="90" font-size="9" text-anchor="middle" fill="${INK}" transform="rotate(-90 12 90)">drag →</text>`;
  const col = { parasite: '#a3277f', induced: '#2a7a3a', total: '#1d5fb4' };
  for (const k of ['parasite', 'induced', 'total']) {
    const on = hl === k;
    s += `<path d="${dragPts(k)}" fill="none" stroke="${on ? HL : (hl && hl !== 'min' ? '#9aa4ad' : col[k])}" stroke-width="${on ? 4 : 2}" ${k === 'total' ? '' : 'stroke-dasharray="6 4"'}/>`;
  }
  // minimum of total drag at v = 1 (parasite = induced)
  const xm = DRAG.x0 + (1 - 0.45) / (2.2 - 0.45) * (DRAG.x1 - DRAG.x0), ym = DRAG.y0 - 1.1 / 2.9 * (DRAG.y0 - DRAG.y1);
  if (hl === 'min') s += `<circle cx="${xm.toFixed(1)}" cy="${ym.toFixed(1)}" r="6" fill="none" stroke="${HL}" stroke-width="3"/>`;
  if (labels) {
    s += txt(200, 40, 'parasite', { size: 9, fill: col.parasite }) + txt(64, 40, 'induced', { size: 9, fill: col.induced }) + txt(150, 98, 'total', { size: 9, fill: col.total });
    if (hl === 'min') s += txt(xm, ym + 18, 'least drag (L/D max)', { size: 9 });
  }
  return wrap(s, 'Drag curves against airspeed', size);
}

/** Airplane seen from behind in a bank of `bank` degrees, with the lift arrow and its parts. */
export function turnSvg({ bank = 30, labels = false, hl = null } = {}, size = 280) {
  const cx = 120, cy = 96;
  let s = SKY + `<line x1="0" y1="160" x2="240" y2="160" stroke="#6b8f4e" stroke-width="20"/>`;
  s += `<g transform="translate(${cx} ${cy}) rotate(${-bank})">` +
    `<rect x="-72" y="-3" width="144" height="6" rx="3" fill="#e9edf1" stroke="#222"/><circle r="11" fill="#f4f6f8" stroke="#222"/>` +
    `<path d="M-2 -11 L0 -30 L2 -11 Z" fill="#e9edf1" stroke="#222"/><rect x="-26" y="-14" width="52" height="3" fill="#e9edf1" stroke="#222" stroke-width="0.6"/>` +
    `</g>`;
  const L = bank ? 62 / Math.cos(bank * Math.PI / 180) : 62;
  const a = bank * Math.PI / 180;
  const lx = cx - Math.sin(a) * Math.min(L, 80), ly = cy - Math.cos(a) * Math.min(L, 80);
  s += arrow(cx, cy, lx, ly, hl === 'lift' ? HL : '#1d5fb4', 4);
  if (bank) {
    s += arrow(cx, cy, cx, ly, hl === 'vertical' ? HL : '#7d8a96', 2.5) + arrow(cx, cy, lx, cy, hl === 'horizontal' ? HL : '#7d8a96', 2.5);
    s += `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${cx}" y2="${ly.toFixed(1)}" stroke="#7d8a96" stroke-dasharray="3 3"/><line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${cy}" stroke="#7d8a96" stroke-dasharray="3 3"/>`;
  }
  s += arrow(cx, cy + 12, cx, cy + 52, '#555', 3);
  if (labels) {
    s += txt(lx - 4, ly - 6, 'total lift', { size: 9, anchor: 'end' });
    if (bank) s += txt(lx - 2, cy + 14, 'horizontal part', { size: 9, anchor: 'middle' }) + txt(cx + 6, ly + 8, 'vertical part', { size: 9, anchor: 'start' });
    s += txt(cx + 6, cy + 54, 'weight', { size: 9, anchor: 'start' });
  }
  s += txt(232, 24, `${bank}° bank`, { size: 11, anchor: 'end' });
  s += note('seen from behind, schematic');
  return wrap(s, `Airplane from behind in a ${bank} degree bank with its lift arrow`, size);
}

/** Load factor in a level, coordinated turn: n = 1 / cos(bank). The curve, drawn from that formula. */
export function loadFactor(bankDeg) { return 1 / Math.cos(bankDeg * Math.PI / 180); }
export function loadCurveSvg({ mark = null } = {}, size = 280) {
  const X = (b) => 34 + b / 90 * 190, Y = (n) => 150 - Math.min(n, 7) / 7 * 128;
  let s = '<rect width="240" height="170" fill="#f6f4ec"/>';
  for (let n = 0; n <= 7; n++) s += `<line x1="34" y1="${Y(n)}" x2="224" y2="${Y(n)}" stroke="#d8d3c4"/>` + txt(28, Y(n) + 3, String(n), { size: 8, anchor: 'end', weight: 400 });
  for (let b = 0; b <= 90; b += 10) s += `<line x1="${X(b)}" y1="22" x2="${X(b)}" y2="150" stroke="#e4dfd0"/>` + txt(X(b), 161, String(b), { size: 8, weight: 400 });
  let d = '';
  for (let b = 0; b <= 82; b += 1) d += `${b ? 'L' : 'M'}${X(b).toFixed(1)} ${Y(loadFactor(b)).toFixed(1)} `;
  s += `<path d="${d}" fill="none" stroke="#1d5fb4" stroke-width="2.4"/>`;
  if (mark != null) {
    const n = loadFactor(mark);
    s += `<circle cx="${X(mark).toFixed(1)}" cy="${Y(n).toFixed(1)}" r="4.5" fill="${HL}" stroke="#222"/>` + txt(X(mark) - 6, Y(n) - 6, `${mark}° → ${n.toFixed(2)} G`, { size: 9, anchor: 'end' });
  }
  s += txt(129, 12, 'load factor (G) by bank angle, level turn', { size: 9 }) + txt(232, 150, 'bank°', { size: 8, anchor: 'end', weight: 400 });
  return wrap(s, 'Load factor rising with bank angle', size);
}

/** Wing close to the ground (ground effect) or climbing away from it. */
export function groundSvg({ labels = false } = {}, size = 280) {
  let s = SKY + '<rect y="140" width="240" height="30" fill="#5d6166"/><line x1="0" y1="155" x2="240" y2="155" stroke="#fff" stroke-dasharray="14 10"/>';
  s += `<g transform="translate(120 118) scale(0.9)">${sideAirplane()}</g>`;
  s += `<line x1="200" y1="62" x2="200" y2="140" stroke="${INK}" stroke-width="1"/><path d="M196 66 L200 58 L204 66 Z M196 136 L200 144 L204 136Z" fill="${INK}"/>`;
  s += txt(194, 60, labels ? 'less than' : 'height', { size: 9, anchor: 'end', weight: labels ? 700 : 400 });
  if (labels) s += txt(194, 71, 'a wingspan up', { size: 9, anchor: 'end' });
  for (const x of [40, 70]) s += `<path d="M${x} 136 q8 -8 16 0" fill="none" stroke="#1d5fb4" stroke-width="1.4"/>`;
  s += note('side view, just above the runway, schematic');
  return wrap(s, 'Airplane flying just above a runway', size);
}

/** A spin: a downward corkscrew around a vertical axis. */
export function spinSvg({ labels = false } = {}, size = 280) {
  let s = SKY;
  let d = '';
  for (let i = 0; i <= 60; i++) { const t = i / 60; d += `${i ? 'L' : 'M'}${(120 + 46 * Math.sin(t * Math.PI * 6)).toFixed(1)} ${(22 + t * 120 + 8 * Math.cos(t * Math.PI * 6)).toFixed(1)} `; }
  s += `<line x1="120" y1="14" x2="120" y2="160" stroke="#7d8a96" stroke-dasharray="4 4"/><path d="${d}" fill="none" stroke="#1d5fb4" stroke-width="2"/>`;
  s += `<g transform="translate(146 132) rotate(30)"><rect x="-24" y="-2.5" width="48" height="5" rx="2" fill="#e9edf1" stroke="#222"/><circle r="5" fill="#f4f6f8" stroke="#222"/></g>`;
  if (labels) s += txt(8, 150, 'stalled and yawing:', { size: 9, anchor: 'start' }) + txt(8, 162, 'a downward corkscrew', { size: 9, anchor: 'start' });
  s += note('schematic');
  return wrap(s, 'An airplane descending in a corkscrew path', size);
}

/** Stall: smooth flow at a low angle, separated flow above the critical angle. */
export function stallSvg({ aoa = 20, labels = false } = {}, size = 280) {
  const x0 = 50, y0 = 100, c = 150;
  let s = SKY;
  s += `<g transform="translate(${x0} ${y0}) rotate(${aoa})"><path d="${airfoilPath(c)}" fill="#e9edf1" stroke="#222" stroke-width="1.2"/></g>`;
  for (const dy of [-50, -30, 40, 60]) s += arrow(4, y0 + dy, 40, y0 + dy, '#1d5fb4', 2);
  const ta = Math.tan(aoa * Math.PI / 180), tx = x0 + c * Math.cos(aoa * Math.PI / 180), ty = y0 + c * Math.sin(aoa * Math.PI / 180);
  if (aoa > 16) {
    for (let i = 0; i < 4; i++) s += `<circle cx="${(x0 + 50 + i * 30).toFixed(1)}" cy="${(y0 + (50 + i * 30) * ta - 22 - i * 4).toFixed(1)}" r="${7 + i * 2}" fill="none" stroke="#c8102e" stroke-width="1.4" stroke-dasharray="5 3"/>`;
  } else {
    s += `<path d="M${x0 - 4} ${y0 - 12} Q${x0 + 70} ${y0 + 70 * ta - 26} ${tx + 30} ${ty + 6}" fill="none" stroke="#1d5fb4" stroke-width="1.4"/>`;
  }
  if (labels) s += txt(232, 160, aoa > 16 ? 'airflow separates: stall' : 'smooth airflow', { size: 10, anchor: 'end' });
  s += note('wing section, schematic');
  return wrap(s, 'A wing section at a steep angle with the airflow breaking away', size);
}

/** Simple text cards (like the VFR course) for rules with no picture of their own. */
export function cardsSvg(cards, size = 280) {
  let s = '<rect width="240" height="170" fill="#1d2733"/>';
  const n = cards.length, w = n > 3 ? 54 : 68, gap = (240 - n * w) / (n + 1);
  cards.forEach((c, i) => {
    const x = gap + i * (w + gap), y = 46;
    s += `<rect x="${x.toFixed(1)}" y="${y}" width="${w}" height="78" rx="5" fill="#f4f1e6" stroke="#555"/>`;
    s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 32}" font-size="${c.big.length > 3 ? 14 : 19}" text-anchor="middle" font-weight="800" fill="${INK}">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 52 + k * 10}" font-size="8" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Rule cards', size);
}
