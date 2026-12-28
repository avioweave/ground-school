// dial.js - small drawing helpers shared by the round gauges.
//
// Every round gauge is drawn on a pretend dial that is 200 units wide: (0, 0) is the middle and the rim is
// 100 units away. startDial() moves and scales the canvas so those units fit whatever box the gauge was given,
// so the gauge code never has to think about pixels. A 120 px gauge and a 600 px gauge run the same code.
//
// Angles in this file are in DEGREES, measured like a clock face: 0 = straight up (12 o'clock), 90 = right
// (3 o'clock), growing clockwise. That is how people describe where a needle points.

export const RIM = 100;                 // radius of the dial face, in dial units
const RAD = Math.PI / 180;

// Colors for named arcs and lines. Configs may use these names or any CSS color ('#ffcc00').
export const COLORS = {
  white: '#f2f2f2',
  green: '#2fb24a',
  yellow: '#e8c33a',
  red: '#e03030',
  blue: '#3a8ee8',
  face: '#111418',
  bezel: '#2a2f36',
  text: '#f2f2f2',
  dim: '#9aa4ae',
  needle: '#f7f7f7',
  sky: '#2f78c4',
  ground: '#8a5a2b',
  airplane: '#f5b324',
};

// CSS pixels per dial unit for the gauge being drawn right now (set by startDial). fine() uses it to leave out
// small print that would be too tiny to read on a small gauge.
let unitPx = 1;
export const MIN_FINE_PX = 6;
export const setUnitPx = (v) => { unitPx = v; };
export const getUnitPx = () => unitPx;

export const color = (name) => COLORS[name] || name;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const num = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);

// Point on a circle of radius r at a clock angle (degrees). Returns [x, y] in dial units.
export function polar(r, angle) {
  return [Math.sin(angle * RAD) * r, -Math.cos(angle * RAD) * r];
}

// Turns a value into a clock angle. A scale is { min, max, start, end }: min sits at angle `start`, max at
// angle `end`, everything in between is spread evenly. Values outside min..max stop at the ends, the way a
// real needle hits its pin.
export function angleFor(value, scale) {
  const { min, max, start, end } = scale;
  const t = (clamp(num(value, min), min, max) - min) / (max - min);
  return start + t * (end - start);
}

// Prepare the canvas for a round gauge filling the box (0, 0, w, h): dark bezel, round face, and dial units.
// Call ctx.save() before and ctx.restore() after (drawGauge in gauges/index.js does that for you).
export function startDial(ctx, w, h) {
  const r = Math.min(w, h) / 2;
  unitPx = r / (RIM + 8);
  ctx.translate(w / 2, h / 2);
  ctx.scale(r / (RIM + 8), r / (RIM + 8));   // leave 8 units for the bezel ring
  ctx.fillStyle = COLORS.bezel;
  circle(ctx, RIM + 8); ctx.fill();
  ctx.fillStyle = COLORS.face;
  circle(ctx, RIM); ctx.fill();
}

// Prepare the canvas for a RECTANGULAR gauge: a frame of fw x fh drawing units is scaled to fit the box (0, 0, w, h)
// and centered, (0, 0) = the frame's top-left corner. Fills the frame with `background` (pass null to skip).
// Gauges using it declare `frame: { width: fw, height: fh }` so knob clicks map to the same units.
export function startPanel(ctx, w, h, fw, fh, background = COLORS.face) {
  const s = Math.min(w / fw, h / fh);
  unitPx = s;
  ctx.translate(w / 2, h / 2);
  ctx.scale(s, s);
  ctx.translate(-fw / 2, -fh / 2);
  if (background) {
    ctx.fillStyle = COLORS.bezel; roundRect(ctx, 0, 0, fw, fh, 8); ctx.fill();
    ctx.fillStyle = background; roundRect(ctx, 3, 3, fw - 6, fh - 6, 6); ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r = 4) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Text with a chosen alignment ('left' | 'center' | 'right'), vertically centered at y.
export function textAt(ctx, s, x, y, size = 12, fill = COLORS.text, align = 'left', weight = 600) {
  ctx.fillStyle = fill;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(String(s), x, y);
}

// Heading-style angle wrap into 0..360.
export const wrap360 = (deg) => ((num(deg) % 360) + 360) % 360;
// Shortest signed difference a - b in degrees, -180..180.
export const angleDiff = (a, b) => ((num(a) - num(b) + 540) % 360) - 180;

export function circle(ctx, r, x = 0, y = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
}

// Text centered at (x, y).
export function text(ctx, s, x, y, size = 14, fill = COLORS.text, weight = 600) {
  ctx.fillStyle = fill;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(s), x, y);
}

// Small print (a gauge's full name, units): drawn only when it would be at least MIN_FINE_PX tall on screen, so
// small gauges stay clean instead of showing smudges. `scale` = any extra ctx.scale() the caller applied.
export function fine(ctx, s, x, y, size = 9, fill = COLORS.dim, scale = 1) {
  if (size * unitPx * scale >= MIN_FINE_PX) text(ctx, s, x, y, size, fill);
}

// A straight tick mark pointing at the middle, from radius `outer` inward by `length`.
export function tick(ctx, angle, length, width = 2, stroke = COLORS.text, outer = RIM - 3) {
  const [x1, y1] = polar(outer, angle);
  const [x2, y2] = polar(outer - length, angle);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// Tick marks and numbers along a scale.
//   every: a small tick each `every` units; major: a long tick (and number) each `major` units;
//   label(value) -> text for the number (return '' to skip one).
export function ticks(ctx, scale, { every, major, label = (v) => v, labelRadius = 68, labelSize = 15 }) {
  const steps = Math.round((scale.max - scale.min) / every);
  for (let i = 0; i <= steps; i++) {
    const v = scale.min + i * every;
    const isMajor = Math.abs(((v - scale.min) / major) - Math.round((v - scale.min) / major)) < 1e-9;
    const a = angleFor(v, scale);
    tick(ctx, a, isMajor ? 14 : 7, isMajor ? 3 : 1.5);
    if (isMajor) {
      const s = label(v);
      if (s !== '' && s !== null) text(ctx, s, ...polar(labelRadius, a), labelSize);
    }
  }
}

// A colored band along the rim from value `from` to value `to`. Used for the green/yellow/white arcs.
// `inner` draws it a bit closer to the middle (real airspeed dials put the white flap arc inside the green).
export function band(ctx, scale, from, to, fill, { inner = false, width = 7 } = {}) {
  const r = inner ? RIM - 17 : RIM - 7;
  const a1 = angleFor(from, scale), a2 = angleFor(to, scale);
  ctx.strokeStyle = color(fill);
  ctx.lineWidth = width;
  ctx.beginPath();
  // canvas arcs start at 3 o'clock, our clock angles at 12 o'clock: subtract 90 degrees
  ctx.arc(0, 0, r, (Math.min(a1, a2) - 90) * RAD, (Math.max(a1, a2) - 90) * RAD);
  ctx.stroke();
}

// Draws a config's `arcs` and `lines` lists (see README, "Color arcs").
//   arcs:  [{ from, to, color, inner }]   lines: [{ at, color }]
export function markings(ctx, scale, arcs = [], lines = []) {
  for (const a of arcs) band(ctx, scale, a.from, a.to, a.color || 'green', { inner: !!a.inner });
  for (const l of lines) tick(ctx, angleFor(l.at, scale), 20, 4, color(l.color || 'red'));
}

// A needle from the middle toward a clock angle.
export function needle(ctx, angle, length, { width = 7, fill = COLORS.needle, tail = 0.18, hub = 7 } = {}) {
  ctx.save();
  ctx.rotate(angle * RAD);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-width / 2, length * tail);
  ctx.lineTo(-width / 3, -length * 0.88);
  ctx.lineTo(0, -length);
  ctx.lineTo(width / 3, -length * 0.88);
  ctx.lineTo(width / 2, length * tail);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (hub) { ctx.fillStyle = '#444b53'; circle(ctx, hub); ctx.fill(); }
}
