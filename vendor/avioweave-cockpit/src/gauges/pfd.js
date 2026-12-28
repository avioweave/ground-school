// pfd.js - primary flight display: the whole six pack on one glass screen.
//
// Attitude with sky and ground in the middle, airspeed tape on the left and altitude tape on the right (each with a
// trend vector), vertical speed tape at the far right, and a heading arc with the course needle at the bottom.
// When the autopilot is on, magenta flight-director command bars show the attitude it asks for.
// Reads: pitch, bank, slip, airspeed, airspeedTrend, altitude, altitudeBug, baro, verticalSpeed, vsBug, heading,
// headingBug, navCourse, navBearing, glideslope, apOn + modes, fdPitch, fdBank, and the power (master, avionics1
// is NOT needed: the display runs on the main bus, so master alone).
// Controls (knobs on the bezel): HDG, CRS (left), ALT, BARO (right).

import { startPanel, roundRect, text, textAt, fine, clamp, num, color, circle, COLORS } from '../draw/dial.js';
import { compassRose, cdiDots } from '../draw/rose.js';
import { drawControls } from '../draw/controls.js';
import { cdi } from '../nav.js';

const FW = 480, FH = 340;
const SX = 36, SY = 8, SW = 408, SH = 324;          // the screen inside the bezel
const CX = 240, CY = 128;                            // middle of the attitude display
const PPD = 4.4;                                     // pixels (frame units) per degree of pitch
const RAD = Math.PI / 180;
const MAGENTA = '#e040e0', CYAN = '#3fd0e8', GREEN = '#3fdc6a';
const wrap = (d) => ((d % 360) + 360) % 360;
const bugKnob = (s, i) => ({ headingBug: wrap(Math.round(Number.isFinite(s.headingBug) ? s.headingBug : num(s.heading)) + i.delta * (i.big ? 10 : 1)) });

const controls = [
  { id: 'hdg', label: 'HDG knob (heading bug)', short: 'HDG', kind: 'knob', x: 18, y: 80, r: 13, field: 'headingBug', step: 1, bigStep: 10, wrap: 360, action: bugKnob },
  { id: 'crs', label: 'CRS knob (course)', short: 'CRS', kind: 'knob', x: 18, y: 160, r: 13, field: 'navCourse', step: 1, bigStep: 10, wrap: 360 },
  { id: 'alt', label: 'ALT knob (selected altitude)', short: 'ALT', kind: 'knob', x: 462, y: 80, r: 13, field: 'altitudeBug', step: 100, bigStep: 1000, min: 0, max: 20000 },
  { id: 'baro', label: 'BARO knob (altimeter setting)', short: 'BARO', kind: 'knob', x: 462, y: 270, r: 13, field: 'baro', step: 0.01, bigStep: 0.1, min: 28.1, max: 31 },
];

function attitude(ctx, s, o) {
  const pitch = clamp(num(s.pitch), -90, 90), bank = num(s.bank);
  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(-bank * RAD);
  const y0 = pitch * PPD;
  ctx.fillStyle = '#2f6fc0'; ctx.fillRect(-600, y0 - 1200, 1200, 1200);
  ctx.fillStyle = '#7a5428'; ctx.fillRect(-600, y0, 1200, 1200);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-600, y0); ctx.lineTo(600, y0); ctx.stroke();
  // pitch ladder, only near the middle
  ctx.save();
  ctx.beginPath(); ctx.rect(-80, -76, 160, 134); ctx.clip();
  for (let p = -50; p <= 50; p += 2.5) {
    if (p === 0) continue;
    const y = y0 - p * PPD, major = p % 10 === 0, mid = p % 5 === 0;
    const half = major ? 30 : mid ? 16 : 8;
    ctx.lineWidth = major ? 1.6 : 1.1;
    ctx.beginPath(); ctx.moveTo(-half, y); ctx.lineTo(half, y); ctx.stroke();
    if (major) { text(ctx, Math.abs(p), -half - 11, y, 10, '#fff'); text(ctx, Math.abs(p), half + 11, y, 10, '#fff'); }
  }
  ctx.restore();
  // roll pointer rides with the sky; slip/skid bar under it
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(0, -88); ctx.lineTo(-7, -77); ctx.lineTo(7, -77); ctx.closePath(); ctx.fill();
  const sx = clamp(num(s.slip), -1, 1) * 12;
  ctx.fillRect(-8 + sx, -74, 16, 4);
  ctx.restore();
  // fixed roll scale
  ctx.save(); ctx.translate(CX, CY);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 90, (-90 - 60) * RAD, (-90 + 60) * RAD); ctx.stroke();
  for (const a of [10, 20, 30, 45, 60]) for (const sgn of [-1, 1]) {
    const ang = (sgn * a - 90) * RAD, len = a % 30 === 0 ? 10 : 6;
    ctx.beginPath(); ctx.moveTo(Math.cos(ang) * 90, Math.sin(ang) * 90); ctx.lineTo(Math.cos(ang) * (90 + len), Math.sin(ang) * (90 + len)); ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(-6, -101); ctx.lineTo(6, -101); ctx.closePath(); ctx.fill();
  // flight director command bars (magenta), only with the autopilot / flight director on
  if (num(s.apOn) > 0 && o.flightDirector) {
    ctx.save();
    ctx.rotate((num(s.fdBank) - bank) * RAD);
    ctx.translate(0, -clamp(num(s.fdPitch) - pitch, -15, 15) * PPD);
    ctx.fillStyle = MAGENTA; ctx.strokeStyle = '#30103a'; ctx.lineWidth = 1;
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sgn * 52, 18); ctx.lineTo(sgn * 52, 10); ctx.lineTo(sgn * 6, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // the airplane symbol (fixed)
  ctx.fillStyle = '#f5c400'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sgn * 44, 16); ctx.lineTo(sgn * 30, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(sgn > 0 ? 60 : -76, -2, 16, 4); ctx.strokeRect(sgn > 0 ? 60 : -76, -2, 16, 4);
  }
  ctx.restore();
}

function tapeBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(40,44,52,0.55)'; ctx.fillRect(x, y, w, h);
}

function readout(ctx, x, y, w, value, size, align = 'center', fill = '#fff') {
  ctx.fillStyle = '#000'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
  ctx.fillRect(x, y - 12, w, 24); ctx.strokeRect(x, y - 12, w, 24);
  if (align === 'center') text(ctx, value, x + w / 2, y, size, fill, 700);
  else textAt(ctx, value, align === 'right' ? x + w - 5 : x + 5, y, size, fill, align, 700);
}

function airspeedTape(ctx, s, o) {
  const x = 48, w = 62, top = 44, bot = 212, ppk = 2.8;
  tapeBox(ctx, x, top, w, bot - top);
  const v = Math.max(0, num(s.airspeed));
  ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, bot - top); ctx.clip();
  for (const b of o.speedBands) {                                   // color bands on the right edge
    const y1 = CY - (b.from - v) * ppk, y2 = CY - (b.to - v) * ppk;
    ctx.fillStyle = color(b.color); ctx.fillRect(x + w - (b.inner ? 9 : 5), y2, 4, y1 - y2);
  }
  for (let k = Math.floor((v - 40) / 5) * 5; k <= v + 40; k += 5) {
    if (k < 0) continue;
    const y = CY - (k - v) * ppk;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + w - 10 - (k % 10 ? 0 : 6), y); ctx.lineTo(x + w - 10, y); ctx.stroke();
    if (k % 10 === 0 && k >= 20) textAt(ctx, k, x + w - 20, y, 12, '#fff', 'right', 700);
  }
  // trend vector: where the speed will be in 6 seconds
  const t = clamp(num(s.airspeedTrend), -30, 30);
  if (Math.abs(t) > 1) {
    ctx.strokeStyle = MAGENTA; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + w - 3, CY); ctx.lineTo(x + w - 3, CY - t * ppk); ctx.stroke();
  }
  ctx.restore();
  readout(ctx, x - 2, CY, 46, Math.round(v), 16, 'right');
  fine(ctx, 'KT', x + w / 2, bot + 8, 8, COLORS.dim);
}

function altitudeTape(ctx, s) {
  const x = 330, w = 64, top = 46, bot = 210, ppf = 0.26;
  tapeBox(ctx, x, top, w, bot - top);
  const a = num(s.altitude);
  ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, bot - top); ctx.clip();
  for (let f = Math.floor((a - 400) / 20) * 20; f <= a + 400; f += 20) {
    const y = CY - (f - a) * ppf;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (f % 100 ? 5 : 10), y); ctx.stroke();
    if (f % 100 === 0) textAt(ctx, f, x + 14, y, 12, '#fff', 'left', 700);
  }
  const bug = num(s.altitudeBug, NaN);
  if (Number.isFinite(bug)) {                                        // selected altitude bug (cyan notch)
    const y = clamp(CY - (bug - a) * ppf, top + 4, bot - 4);
    ctx.fillStyle = CYAN; ctx.fillRect(x, y - 7, 6, 14); ctx.clearRect(x + 1.5, y - 2, 4.5, 4);
  }
  const trend = clamp(num(s.verticalSpeed) / 10, -600, 600);         // feet in the next 6 seconds
  if (Math.abs(trend) > 10) {
    ctx.strokeStyle = MAGENTA; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 2, CY); ctx.lineTo(x + 2, CY - trend * ppf); ctx.stroke();
  }
  ctx.restore();
  readout(ctx, x + 12, CY, 56, Math.round(a / 10) * 10, 15, 'left');
  // selected altitude above, altimeter setting below (cyan = things the pilot set)
  ctx.fillStyle = '#000'; ctx.fillRect(x, top - 18, w, 17);
  text(ctx, Number.isFinite(bug) ? Math.round(bug) : '----', x + w / 2, top - 9.5, 12, CYAN, 700);
  ctx.fillStyle = '#000'; ctx.fillRect(x, bot + 1, w, 17);
  text(ctx, `${num(s.baro, 29.92).toFixed(2)}IN`, x + w / 2, bot + 9.5, 11, CYAN, 700);
}

function vsiTape(ctx, s) {
  const x = 398, w = 40, top = 48, bot = 208, max = 2000, ppf = (bot - top) / 2 / max;
  tapeBox(ctx, x, top, w, bot - top);
  for (const v of [-2000, -1000, -500, 0, 500, 1000, 2000]) {
    const y = CY - v * ppf;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (v % 1000 ? 4 : 8), y); ctx.stroke();
    if (v && v % 1000 === 0) text(ctx, Math.abs(v) / 1000, x + 14, y, 10, '#fff');
  }
  const vb = num(s.vsBug);
  if (num(s.apVs) > 0) { const y = CY - clamp(vb, -max, max) * ppf; ctx.fillStyle = CYAN; ctx.fillRect(x, y - 5, 5, 10); }
  const vs = num(s.verticalSpeed), y = CY - clamp(vs, -max, max) * ppf;
  ctx.fillStyle = '#000'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 2, y); ctx.lineTo(x + 10, y - 9); ctx.lineTo(x + w - 1, y - 9); ctx.lineTo(x + w - 1, y + 9); ctx.lineTo(x + 10, y + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (Math.abs(vs) >= 100) text(ctx, Math.round(vs / 50) * 50, x + 24, y, 8, '#fff', 700);
}

function headingArc(ctx, s, o) {
  const hx = CX, hy = 312, r = 86, k = r / 100;
  const hdg = wrap(num(s.heading));
  ctx.save();
  ctx.translate(hx, hy); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(8,10,14,0.78)'; circle(ctx, 104); ctx.fill();
  compassRose(ctx, hdg, { outer: 100, labelRadius: 78, size: 14, letterSize: 16 });
  if (Number.isFinite(s.headingBug)) {
    ctx.save(); ctx.rotate((s.headingBug - hdg) * RAD);
    ctx.fillStyle = CYAN; ctx.fillRect(-9, -104, 6, 10); ctx.fillRect(3, -104, 6, 10);
    ctx.restore();
  }
  const nav = cdi(num(s.navCourse), s.navBearing, 10);
  ctx.save(); ctx.rotate((num(s.navCourse) - hdg) * RAD);
  cdiDots(ctx, 44, { r: 3 });
  ctx.strokeStyle = MAGENTA; ctx.fillStyle = MAGENTA; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, -34); ctx.moveTo(0, 34); ctx.lineTo(0, 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(-7, -54); ctx.lineTo(7, -54); ctx.closePath(); ctx.fill();
  if (nav.toFrom) ctx.fillRect(nav.needle * 44 - 2.5, -32, 5, 64);
  ctx.restore();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.moveTo(-12, -2); ctx.lineTo(12, -2); ctx.moveTo(-5, 10); ctx.lineTo(5, 10); ctx.stroke();
  ctx.restore();
  // heading readout above the lubber line
  ctx.fillStyle = '#000'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
  ctx.fillRect(hx - 22, hy - r - 26, 44, 18); ctx.strokeRect(hx - 22, hy - r - 26, 44, 18);
  text(ctx, `${String(Math.round(hdg) || 360).padStart(3, '0')}\u00b0`, hx, hy - r - 17, 12, '#fff', 700);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(hx, hy - r + 2); ctx.lineTo(hx - 5, hy - r - 7); ctx.lineTo(hx + 5, hy - r - 7); ctx.closePath(); ctx.fill();
  // selected heading and course in the corners
  const bug = Number.isFinite(s.headingBug) ? String(Math.round(wrap(s.headingBug)) || 360).padStart(3, '0') : '---';
  textAt(ctx, `HDG ${bug}\u00b0`, SX + 10, 296, 12, CYAN, 'left', 700);
  textAt(ctx, `CRS ${String(Math.round(wrap(num(s.navCourse))) || 360).padStart(3, '0')}\u00b0`, SX + SW - 10, 296, 12, MAGENTA, 'right', 700);
  if (!nav.toFrom) textAt(ctx, 'NO NAV', SX + SW - 10, 314, 10, '#ffcc33', 'right', 700);
  // glide slope at the right edge of the attitude area
  if (Number.isFinite(s.glideslope)) {
    const gx = 318;
    for (const d of [-2, -1, 1, 2]) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; circle(ctx, 2.5, gx, CY + d * 16); ctx.stroke(); }
    const gy = CY - clamp(s.glideslope, -1, 1) * 32;
    ctx.fillStyle = GREEN; ctx.beginPath(); ctx.moveTo(gx - 6, gy); ctx.lineTo(gx + 3, gy - 6); ctx.lineTo(gx + 3, gy + 6); ctx.closePath(); ctx.fill();
  }
}

function modes(ctx, s) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(SX, SY, SW, 18);
  const on = (k) => num(s[k]) > 0;
  if (!on('apOn')) { text(ctx, 'AP OFF', CX, SY + 9.5, 10, COLORS.dim, 700); return; }
  const lateral = on('apApr') ? 'APR' : on('apNav') ? 'NAV' : on('apHdg') ? 'HDG' : 'ROL';
  const vertical = on('apAlt') ? 'ALT' : on('apVs') ? `VS ${Math.round(num(s.vsBug))}FPM` : 'PIT';
  text(ctx, lateral, CX - 80, SY + 9.5, 12, GREEN, 800);
  text(ctx, 'AP', CX, SY + 9.5, 12, GREEN, 800);
  text(ctx, vertical, CX + 80, SY + 9.5, 12, GREEN, 800);
}

export default {
  type: 'pfd',
  title: 'Primary flight display',
  frame: { width: FW, height: FH },
  reads: ['pitch', 'bank', 'slip', 'airspeed', 'airspeedTrend', 'altitude', 'altitudeBug', 'baro', 'verticalSpeed', 'vsBug',
    'heading', 'headingBug', 'navCourse', 'navBearing', 'glideslope', 'apOn', 'apHdg', 'apNav', 'apApr', 'apAlt', 'apVs',
    'fdPitch', 'fdBank', 'master'],
  about:
    'The glass version of the six pack. The attitude picture fills the middle; speed is the tape on the left and ' +
    'altitude the tape on the right, with the exact number in the black box. The magenta lines growing out of the ' +
    'boxes are trend vectors: where speed and altitude will be in 6 seconds. Vertical speed is the narrow scale at ' +
    'the far right; the heading arc at the bottom works like an HSI. Cyan marks what the pilot set (heading bug, ' +
    'selected altitude, altimeter setting). With the autopilot on, the green modes show at the top and magenta ' +
    'command bars ask for an attitude: keep the yellow airplane tucked into them. Knobs on the bezel: HDG, CRS, ' +
    'ALT, BARO.',
  options: {
    needsPower: true,                                  // dark screen while state.master is 0
    flightDirector: true,
    speedBands: [                                      // made-up trainer speeds, like the round airspeed gauge
      { from: 40, to: 85, color: 'white', inner: true },
      { from: 48, to: 128, color: 'green' },
      { from: 128, to: 160, color: 'yellow' },
      { from: 160, to: 250, color: 'red' },
    ],
  },
  controls,
  draw(ctx, w, h, state, o) {
    startPanel(ctx, w, h, FW, FH, '#191c21');
    ctx.fillStyle = '#000'; roundRect(ctx, SX - 2, SY - 2, SW + 4, SH + 4, 4); ctx.fill();
    if (o.needsPower && !num(state.master)) {          // no power: a dark screen
      fine(ctx, 'NO POWER', CX, CY + 40, 10, '#333a42');
      drawControls(ctx, controls, state);
      return;
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(SX, SY, SW, SH); ctx.clip();
    attitude(ctx, state, o);
    airspeedTape(ctx, state, o);
    altitudeTape(ctx, state);
    vsiTape(ctx, state);
    headingArc(ctx, state, o);
    modes(ctx, state);
    ctx.restore();
    drawControls(ctx, controls, state);
  },
};
