// compass.js - magnetic compass ("whiskey compass"): the one direction instrument that needs no power.
//
// Reads state.compassHeading (what the compass shows, degrees) or, when that is null, state.heading. A simulator
// can make it behave like the real thing with compassReading() from src/nav.js (deviation, turning and
// acceleration errors), smoothed over a second or two because the card floats in fluid.
// Below the window hangs the compass correction (deviation) card from options.deviation.

import { startPanel, roundRect, text, fine, num, wrap360, COLORS } from '../draw/dial.js';
import { DEFAULT_DEVIATION } from '../nav.js';

const FW = 240, FH = 200;
const LABELS = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };

export default {
  type: 'compass',
  title: 'Magnetic compass',
  frame: { width: FW, height: FH },
  reads: ['compassHeading', 'heading'],
  about:
    'A magnet floating in fluid: it needs no power, so it is the backup for everything. Read the number behind the ' +
    'white line. The card is seen from behind, so 3 (030) sits LEFT of N and 33 (330) right of it. Before taxi, ' +
    'with the engine running, the pilot checks it against the runway heading and then sets the heading indicator ' +
    'to match it. The airplane\'s own magnetism (engine, electric current, radios) bends it a few degrees; a ' +
    'mechanic measures that with the engine running and radios on and writes it on the card below: to fly 030, steer ' +
    'what the card says. It is only right in straight, steady flight: in turns near north it falls behind ' +
    '(stop early), near south it runs ahead (let it pass), and speeding up on east or west headings swings it ' +
    'toward north (slowing: south).',
  options: {
    deviation: DEFAULT_DEVIATION,   // { magnetic heading: degrees to add } every 30 degrees, made up
    cardNote: 'RDO ON',             // printed on the card: the condition it was made in
    showCard: true,
  },
  draw(ctx, w, h, state, o) {
    startPanel(ctx, w, h, FW, FH, '#15181c');
    const reading = wrap360(Number.isFinite(state.compassHeading) ? state.compassHeading : num(state.heading));

    // ---- the bowl and its window
    const wx = 24, wy = 14, ww = FW - 48, wh = 82, cx = FW / 2;
    ctx.fillStyle = '#05070a'; roundRect(ctx, wx - 6, wy - 6, ww + 12, wh + 12, 18); ctx.fill();
    ctx.save();
    roundRect(ctx, wx, wy, ww, wh, 14); ctx.clip();
    const g = ctx.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, '#1d2126'); g.addColorStop(0.5, '#2b3036'); g.addColorStop(1, '#1d2126');
    ctx.fillStyle = g; ctx.fillRect(wx, wy, ww, wh);
    // the card: numbers grow to the LEFT, because the pilot sees its back side
    const pxPerDeg = 2.6, base = wy + wh * 0.62;
    for (let d = -45; d <= 45; d++) {
      const v = Math.round(reading) + d;
      const x = cx - (v - reading) * pxPerDeg;
      const deg = wrap360(v);
      if (deg % 5) continue;
      const len = deg % 30 === 0 ? 16 : deg % 10 === 0 ? 11 : 6;
      ctx.strokeStyle = '#eceff1'; ctx.lineWidth = deg % 10 === 0 ? 2 : 1.2;
      ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base + len); ctx.stroke();
      if (deg % 30 === 0) text(ctx, LABELS[deg] || deg / 10, x, base - 16, LABELS[deg] ? 22 : 18, '#f4f4f4', 700);
    }
    // the curved glass: darker edges
    const shade = ctx.createLinearGradient(wx, 0, wx + ww, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.75)'); shade.addColorStop(0.2, 'rgba(0,0,0,0)');
    shade.addColorStop(0.8, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = shade; ctx.fillRect(wx, wy, ww, wh);
    ctx.restore();
    // lubber line
    ctx.strokeStyle = COLORS.airplane; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, wy - 2); ctx.lineTo(cx, wy + wh + 2); ctx.stroke();

    // ---- the correction card: FOR (magnetic heading) / STEER (what the compass shows then)
    if (!o.showCard) return;
    const cy = 108;
    ctx.fillStyle = '#e9e5d6'; roundRect(ctx, 10, cy, FW - 20, FH - cy - 6, 4); ctx.fill();
    const heads = Object.keys(o.deviation || {}).map(Number).filter(Number.isFinite).sort((a, b) => a - b).slice(0, 12);
    const rows = [heads.slice(0, 6), heads.slice(6, 12)];
    const colW = (FW - 20 - 40) / 6, x0 = 10 + 40;
    rows.forEach((row, r) => {
      const y = cy + 14 + r * 34;
      text(ctx, 'FOR', 10 + 20, y, 9, '#444', 700);
      text(ctx, 'STEER', 10 + 20, y + 15, 9, '#444', 700);
      row.forEach((hd, i) => {
        const x = x0 + colW * (i + 0.5);
        text(ctx, LABELS[hd] || hd, x, y, 11, '#111', 700);
        text(ctx, String(Math.round(wrap360(hd + num(o.deviation[hd])))).padStart(3, '0'), x, y + 15, 11, '#111', 600);
      });
    });
    if (o.cardNote) {
      const fy = FH - 13;
      fine(ctx, 'COMPASS CORRECTION', 80, fy, 9, '#444');
      fine(ctx, o.cardNote, FW - 44, fy, 9, '#444');
    }
  },
};
