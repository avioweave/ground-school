// mfd.js - multi-function display: a simple moving map.
//
// Draws a tiny FICTIONAL map (MAP_DATA below, or options.map) around the airplane: no real map tiles and no
// downloaded data. Coordinates are nautical miles east (x) and north (y) of the map's origin (the home field).
// Reads posX, posY, heading, track (null = heading), mapRange (miles to the outer ring) and mapTrackUp; with
// options.engineStrip it also draws the engine strip down the left side of the screen, like real glass panels.
// Controls on the bezel: RNG + / RNG - (range), and N/T (north up / track up).

import { startPanel, roundRect, text, textAt, fine, num, circle, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';
import { drawStrip, ENGINE_ROWS } from '../draw/strip.js';

const FW = 480, FH = 340;
const SX0 = 36, SY = 8, SW0 = 408, SH = 324;
const RAD = Math.PI / 180;
const MAGENTA = '#e040e0', CYAN = '#3fd0e8';
const RANGES = [1, 2, 5, 10, 20, 40];
const wrap = (d) => ((d % 360) + 360) % 360;

// A made-up practice area. Every name is fictional; any match with a real place or fix is a coincidence.
export const MAP_DATA = {
  airports: [{ id: 'HOME', name: 'Home Field', x: 0, y: 0.25, runway: { heading: 360, length: 0.5 } }],
  navaids: [{ id: 'AVW', type: 'VOR', x: 0.4, y: 0.6 }, { id: 'WP', type: 'NDB', x: 0, y: -3.5 }],
  waypoints: [
    { id: 'TWILL', x: 0, y: 4 },
    { id: 'BRAID', x: 3.5, y: 4.5 },
    { id: 'KNOTT', x: 3.5, y: -3.5 },
    { id: 'WARPS', x: 0, y: -3.5 },
  ],
  // flight plan: ids in order (airports, navaids or waypoints); drawn as the magenta line
  route: ['HOME', 'TWILL', 'BRAID', 'KNOTT', 'WARPS', 'HOME'],
  water: [[[-4.2, 1.0], [-3.4, 0.4], [-2.3, 0.7], [-1.9, 1.7], [-2.4, 2.6], [-3.5, 2.7], [-4.3, 2.0]]],
  rivers: [[[-7, -6], [-5.5, -3.8], [-4.6, -1.5], [-3.8, 0.6]], [[-2.1, 2.5], [-1.4, 4.2], [-1.8, 6.5], [-0.9, 9]]],
  towns: [[[1.4, -1.0], [2.6, -0.8], [2.8, -2.0], [1.6, -2.3]], [[-5.6, 5.0], [-4.8, 5.2], [-4.6, 4.4], [-5.5, 4.2]]],
};

const find = (map, id) => [...map.airports, ...map.navaids, ...map.waypoints].find((p) => p.id === id);

const controls = [
  { id: 'rangeIn', label: 'RNG -: zoom in', short: '\u2212', kind: 'button', x: 462, y: 64, w: 28, h: 26,
    action: (s) => ({ mapRange: RANGES[Math.max(0, RANGES.findIndex((r) => r >= num(s.mapRange, 5)) - 1)] }) },
  { id: 'rangeOut', label: 'RNG +: zoom out', short: '+', kind: 'button', x: 462, y: 112, w: 28, h: 26,
    action: (s) => { const i = RANGES.findIndex((r) => r > num(s.mapRange, 5)); return { mapRange: RANGES[i < 0 ? RANGES.length - 1 : i] }; } },
  { id: 'orient', label: 'North up / track up', short: 'N/T', kind: 'button', x: 462, y: 160, w: 28, h: 26,
    field: 'mapTrackUp', toggle: true, lit: (s) => num(s.mapTrackUp) > 0 },
];

export default {
  type: 'mfd',
  title: 'Moving map (MFD)',
  frame: { width: FW, height: FH },
  reads: ['posX', 'posY', 'heading', 'track', 'mapRange', 'mapTrackUp', 'master', ...ENGINE_ROWS.map((r) => r.field)],
  about:
    'The multi-function display beside the flight display shows a map that moves under your airplane (the white ' +
    'symbol). NORTH UP keeps north at the top like a paper chart; TRACK UP turns the map so the way you are going ' +
    'is always up, like looking out the windshield. The circles are range rings, the magenta line is the flight ' +
    'plan. RNG zooms in and out. This map and its names are made up for the demo.',
  options: {
    needsPower: true,
    map: MAP_DATA,
    engineStrip: false,       // true: engine bars down the left side (reads the engine-strip gauge's fields)
    stripRows: ENGINE_ROWS,
  },
  controls,
  draw(ctx, w, h, state, o) {
    startPanel(ctx, w, h, FW, FH, '#191c21');
    ctx.fillStyle = '#000'; roundRect(ctx, SX0 - 2, SY - 2, SW0 + 4, SH + 4, 4); ctx.fill();
    if (o.needsPower && !num(state.master)) { fine(ctx, 'NO POWER', FW / 2, FH / 2, 10, '#333a42'); drawControls(ctx, controls, state); return; }
    const map = o.map || MAP_DATA;
    // with the engine strip, the map gets the rest of the screen
    const STRIP = o.engineStrip ? 112 : 0;
    const SX = SX0 + STRIP, SW = SW0 - STRIP;
    const trackUp = num(state.mapTrackUp) > 0;
    const track = wrap(Number.isFinite(state.track) ? state.track : num(state.heading));
    const range = Math.max(0.25, num(state.mapRange, 5));
    const ox = SX + SW / 2, oy = trackUp ? SY + SH * 0.7 : SY + SH / 2;
    const ppn = (trackUp ? SH * 0.6 : SH * 0.44) / range;          // frame units per nautical mile
    const rot = trackUp ? -track * RAD : 0;
    const px = num(state.posX), py = num(state.posY);
    // map point (miles) -> screen
    const P = (x, y) => {
      const dx = (x - px) * ppn, dy = -(y - py) * ppn;
      return [ox + dx * Math.cos(rot) - dy * Math.sin(rot), oy + dx * Math.sin(rot) + dy * Math.cos(rot)];
    };
    ctx.save();
    ctx.beginPath(); ctx.rect(SX, SY, SW, SH); ctx.clip();
    ctx.fillStyle = '#1e3b1f'; ctx.fillRect(SX, SY, SW, SH);              // land
    const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    const line = (pts, stroke, width) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); };
    for (const t of map.towns || []) poly(t, '#6b6a2c');
    for (const wtr of map.water || []) poly(wtr, '#2a5fa8');
    for (const r of map.rivers || []) line(r, '#2a5fa8', 2.5);
    // flight plan
    const route = (map.route || []).map((id) => find(map, id)).filter(Boolean);
    if (route.length > 1) line(route.map((p) => [p.x, p.y]), MAGENTA, 3);
    // range rings
    ctx.strokeStyle = 'rgba(230,233,236,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    for (const k of [0.5, 1]) { ctx.beginPath(); ctx.arc(ox, oy, range * k * ppn, 0, 2 * Math.PI); ctx.stroke(); }
    ctx.setLineDash([]);
    for (const k of [0.5, 1]) {
      const [lx, ly] = [ox - range * k * ppn * 0.71, oy - range * k * ppn * 0.71];
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(lx - 12, ly - 7, 24, 14);
      text(ctx, `${+(range * k).toFixed(1)}`, lx, ly, 10, '#e6e9ec', 700);
    }
    // symbols
    for (const a of map.airports || []) {
      const [x, y] = P(a.x, a.y);
      ctx.strokeStyle = CYAN; ctx.lineWidth = 2; circle(ctx, 8, x, y); ctx.stroke();
      if (a.runway) {
        const len = Math.max(10, a.runway.length * ppn) / 2, ang = (a.runway.heading * RAD) + rot;
        ctx.lineWidth = 3; ctx.beginPath();
        ctx.moveTo(x - Math.sin(ang) * len, y + Math.cos(ang) * len); ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len); ctx.stroke();
      }
      textAt(ctx, a.id, x + 12, y + 10, 11, CYAN, 'left', 700);
    }
    for (const n of map.navaids || []) {
      const [x, y] = P(n.x, n.y);
      if (n.type === 'NDB') {                     // radio beacon: a dotted ring
        ctx.fillStyle = '#c99be8';
        for (let i = 0; i < 12; i++) { const a = i * 30 * RAD; circle(ctx, 1.4, x + Math.cos(a) * 8, y + Math.sin(a) * 8); ctx.fill(); }
        circle(ctx, 2, x, y); ctx.fill();
        if (range <= 5) textAt(ctx, n.id, x - 10, y + 12, 10, '#c99be8', 'right', 700);
        continue;
      }
      ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i * 60) * RAD; i ? ctx.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7) : ctx.moveTo(x + 7, y); }
      ctx.closePath(); ctx.stroke(); circle(ctx, 1.5, x, y); ctx.fillStyle = '#7fd0ff'; ctx.fill();
      if (range <= 5) textAt(ctx, n.id, x - 10, y - 10, 11, '#7fd0ff', 'right', 700);   // decluttered when zoomed out
    }
    for (const wp of map.waypoints || []) {
      const [x, y] = P(wp.x, wp.y);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath(); ctx.fill();
      textAt(ctx, wp.id, x + 9, y - 9, 11, '#fff', 'left', 700);
    }
    // own ship: a white airplane at the middle, pointing along the track
    ctx.save();
    ctx.translate(ox, oy); ctx.rotate(trackUp ? 0 : track * RAD);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(2.5, -4); ctx.lineTo(12, 2); ctx.lineTo(12, 5); ctx.lineTo(2.5, 2); ctx.lineTo(2, 8);
    ctx.lineTo(5, 11); ctx.lineTo(-5, 11); ctx.lineTo(-2, 8); ctx.lineTo(-2.5, 2); ctx.lineTo(-12, 5); ctx.lineTo(-12, 2); ctx.lineTo(-2.5, -4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // north arrow in track up
    if (trackUp) {
      ctx.save(); ctx.translate(SX + SW - 24, SY + 44); ctx.rotate(rot);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(6, 6); ctx.lineTo(0, 2); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
      text(ctx, 'N', SX + SW - 24, SY + 62, 10, '#fff', 700);
    }
    // banner
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(SX, SY, SW, 20);
    textAt(ctx, 'MAP', SX + 8, SY + 10, 11, COLORS.dim, 'left', 700);
    text(ctx, trackUp ? 'TRACK UP' : 'NORTH UP', SX + SW / 2, SY + 10, 11, '#fff', 700);
    textAt(ctx, `TRK ${String(Math.round(track) || 360).padStart(3, '0')}\u00b0`, SX + SW - 8, SY + 10, 11, '#fff', 'right', 700);
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(SX, SY + SH - 18, 80, 18);
    textAt(ctx, `RNG ${range} NM`, SX + 6, SY + SH - 9, 10, '#fff', 'left', 700);
    ctx.restore();
    if (STRIP) {
      ctx.fillStyle = '#0b0d10'; ctx.fillRect(SX0, SY, STRIP, SH);
      ctx.fillStyle = '#2a2f36'; ctx.fillRect(SX0 + STRIP - 1, SY, 1, SH);
      const rows = o.stripRows || ENGINE_ROWS;
      drawStrip(ctx, SX0 + 6, SY + 6, STRIP - 14, rows, state, Math.min(29, (SH - 10) / Math.max(1, rows.length)));
    }
    text(ctx, 'RNG', 462, 88, 9, COLORS.dim, 700);
    drawControls(ctx, controls, state);
  },
};
