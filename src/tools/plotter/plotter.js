// The on-screen navigation plotter: a clear straight edge with sectional and
// WAC mileage scales and a semicircular protractor with a center hole.
// plotterSvg() is pure markup (local frame, millimeters); attachPlotter()
// wires mouse, touch and keyboard to a pose. Pose math lives in geometry.js.

import { mmPerMile, SECTIONAL_SCALE, WAC_SCALE, keyNudge, moveDrag, rotateDrag, chartToLocal, localToChart, rad, norm360 } from './geometry.js';

export const PLOTTER = {
  halfLength: 125, // body runs from -125 to 125 mm
  height: 84,      // body from y = -84 to 0; the straight edge is y = 0
  zeroX: -120,     // zero of every scale
  arcR: 56,        // protractor outer radius
  innerR: 36,      // small inner (parallel) scale radius
  handleX: 112, handleY: -40, handleR: 7
};

const f = (n) => Number(n.toFixed(2));

function scaleRow({ unit, chart, baseY, dir, label, maxLen }) {
  // dir = -1 ticks go up from baseY (bottom edge), +1 ticks go down (top edge)
  const per = mmPerMile(unit, chart);
  const n = Math.floor(maxLen / per);
  let s = '';
  const every = chart === WAC_SCALE ? 2 : 1; // WAC miles are tiny: tick every 2
  for (let i = 0; i <= n; i += every) {
    const x = PLOTTER.zeroX + i * per;
    const big = i % 10 === 0, mid = i % 5 === 0;
    const len = big ? 4 : mid ? 2.8 : 1.6;
    s += `<line x1="${f(x)}" y1="${f(baseY)}" x2="${f(x)}" y2="${f(baseY + dir * len)}"/>`;
    if (big) s += `<text x="${f(x)}" y="${f(baseY + dir * (len + (dir < 0 ? 0.8 : 3)))}" text-anchor="middle" stroke="none">${i}</text>`;
  }
  s += `<line x1="${PLOTTER.zeroX}" y1="${f(baseY)}" x2="${f(PLOTTER.zeroX + n * per)}" y2="${f(baseY)}"/>`;
  return `<g class="scale" data-scale="${chart === SECTIONAL_SCALE ? 'sectional' : 'wac'}-${unit}">${s}` +
    `<text x="${f(PLOTTER.zeroX + 2)}" y="${f(baseY + dir * (dir < 0 ? 9 : 10.5))}" class="scale-label" stroke="none">${label}</text></g>`;
}

/** Plotter markup in its local frame. */
export function plotterSvg() {
  const { halfLength: H, height: T, arcR: R, innerR: r } = PLOTTER;
  const len = 2 * PLOTTER.zeroX * -1;
  let s = `<rect class="plotter-body" x="${-H}" y="${-T}" width="${2 * H}" height="${T}" rx="2.5"/>`;
  s += `<g class="plotter-ink" stroke-width="0.25" font-size="2.3">`;
  // Bottom edge: sectional nautical miles from the edge, statute miles just inside.
  s += scaleRow({ unit: 'nm', chart: SECTIONAL_SCALE, baseY: 0, dir: -1, label: 'SECTIONAL 1:500,000  NAUTICAL MILES', maxLen: len });
  s += scaleRow({ unit: 'sm', chart: SECTIONAL_SCALE, baseY: -12, dir: -1, label: 'SECTIONAL  STATUTE MILES', maxLen: len });
  // Top edge: WAC nautical miles from the edge, statute miles just inside.
  s += scaleRow({ unit: 'nm', chart: WAC_SCALE, baseY: -T, dir: 1, label: 'WAC 1:1,000,000  NAUTICAL MILES', maxLen: len });
  s += scaleRow({ unit: 'sm', chart: WAC_SCALE, baseY: -T + 13, dir: 1, label: 'WAC  STATUTE MILES', maxLen: len });
  // Protractor arc (upper half of the local frame). Clockwise angle phi from +x:
  // outer number = -phi (0-180), inner number = 180 - phi (180-360).
  s += `<path class="arc" d="M${-R} 0 A${R} ${R} 0 0 1 ${R} 0" fill="none"/>`;
  for (let k = 1; k < 180; k++) {
    const phi = -k; // degrees
    const a = rad(phi);
    const len = k % 10 === 0 ? 4 : k % 5 === 0 ? 2.8 : 1.6;
    s += `<line x1="${f(Math.cos(a) * R)}" y1="${f(Math.sin(a) * R)}" x2="${f(Math.cos(a) * (R - len))}" y2="${f(Math.sin(a) * (R - len))}"/>`;
    if (k % 10 === 0) {
      const outer = k, inner = k + 180;
      const lr1 = R - 6.2, lr2 = R - 9.8;
      const rotT = phi + 90;
      s += `<text class="outer-num" x="${f(Math.cos(a) * lr1)}" y="${f(Math.sin(a) * lr1)}" text-anchor="middle" dominant-baseline="central" stroke="none" transform="rotate(${rotT} ${f(Math.cos(a) * lr1)} ${f(Math.sin(a) * lr1)})">${String(outer).padStart(3, '0')}</text>`;
      s += `<text class="inner-num" x="${f(Math.cos(a) * lr2)}" y="${f(Math.sin(a) * lr2)}" text-anchor="middle" dominant-baseline="central" stroke="none" transform="rotate(${rotT} ${f(Math.cos(a) * lr2)} ${f(Math.sin(a) * lr2)})">${inner}</text>`;
    }
  }
  // Small inner scale for near north-south courses read against a parallel:
  // a parallel through the hole crosses phi = -(90 + course).
  s += `<path class="arc" d="M${f(Math.cos(rad(-125)) * r)} ${f(Math.sin(rad(-125)) * r)} A${r} ${r} 0 0 1 ${f(Math.cos(rad(-55)) * r)} ${f(Math.sin(rad(-55)) * r)}" fill="none"/>`;
  for (let c = -32; c <= 32; c++) {
    const phi = -(90 + c), a = rad(phi);
    const len = c % 10 === 0 ? 2.6 : c % 5 === 0 ? 1.8 : 1.1;
    s += `<line x1="${f(Math.cos(a) * r)}" y1="${f(Math.sin(a) * r)}" x2="${f(Math.cos(a) * (r - len))}" y2="${f(Math.sin(a) * (r - len))}"/>`;
    if (c % 10 === 0) {
      const north = norm360(c), south = norm360(c + 180);
      const lr1 = r - 4.4, lr2 = r - 7.4, rotT = phi + 90;
      s += `<text class="pnum" x="${f(Math.cos(a) * lr1)}" y="${f(Math.sin(a) * lr1)}" text-anchor="middle" dominant-baseline="central" font-size="1.9" stroke="none" transform="rotate(${rotT} ${f(Math.cos(a) * lr1)} ${f(Math.sin(a) * lr1)})">${String(north === 0 ? 360 : north).padStart(3, '0')}</text>`;
      s += `<text class="pnum" x="${f(Math.cos(a) * lr2)}" y="${f(Math.sin(a) * lr2)}" text-anchor="middle" dominant-baseline="central" font-size="1.9" stroke="none" transform="rotate(${rotT} ${f(Math.cos(a) * lr2)} ${f(Math.sin(a) * lr2)})">${south}</text>`;
    }
  }
  // Center hole with a crosshair (the hole sits on the straight edge).
  s += `<line x1="-4" y1="0" x2="4" y2="0"/><line x1="0" y1="-4" x2="0" y2="1"/>`;
  s += '</g>';
  s += `<circle class="plotter-hole" r="1.6"/><circle r="2.6" fill="none" class="plotter-hole-ring"/>`;
  for (const sx of [-1, 1]) {
    s += `<g class="plotter-handle" data-handle="${sx < 0 ? 'left' : 'right'}" transform="translate(${sx * PLOTTER.handleX} ${PLOTTER.handleY})">` +
      `<circle r="${PLOTTER.handleR}"/><path d="M-3.4 -1.2 A3.6 3.6 0 1 1 -1.2 3.4" fill="none"/><path d="M-4.8 -2.6 L-3.4 -0.4 L-1.8 -2.8" fill="none"/></g>`;
  }
  return s;
}

export function poseTransform(p) {
  return `translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.rot)})`;
}

/**
 * Wire an SVG <g> (already holding plotterSvg()) to a pose.
 * opts.onChange(pose, why) fires after every change ('drag' | 'rotate' | 'key' | 'set').
 * Drag the body to move, drag a round handle to rotate about the center
 * hole, Shift+drag slides along the edge. Keyboard (group focused): arrows
 * move, A/D slide along the edge, Q/E or [ ] rotate (Shift = bigger, Alt = finer).
 */
export function attachPlotter(svg, group, opts = {}) {
  let pose = { ...(opts.pose || { x: 100, y: 100, rot: 0 }) };
  let drag = null;
  const render = () => group.setAttribute('transform', poseTransform(pose));
  const emit = (why) => { render(); opts.onChange && opts.onChange({ ...pose }, why); };
  const toChart = (ev) => {
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const m = svg.getScreenCTM().inverse();
    const q = pt.matrixTransform(m);
    return { x: q.x, y: q.y };
  };
  group.addEventListener('pointerdown', (ev) => {
    if (opts.locked && opts.locked()) return;
    const handle = ev.target.closest('.plotter-handle');
    const p = toChart(ev);
    drag = { id: ev.pointerId, start: p, startPose: { ...pose }, mode: handle ? 'rotate' : ev.shiftKey ? 'slide' : 'move' };
    group.setPointerCapture(ev.pointerId);
    group.classList.add('dragging');
    group.focus({ preventScroll: true });
    ev.preventDefault();
  });
  group.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const p = toChart(ev);
    if (drag.mode === 'rotate') pose = rotateDrag(drag.startPose, drag.start, p);
    else if (drag.mode === 'slide') {
      const l0 = chartToLocal(drag.startPose, drag.start), l1 = chartToLocal(drag.startPose, p);
      const dx = l1.x - l0.x, c = Math.cos(rad(pose.rot)), s = Math.sin(rad(pose.rot));
      pose = { ...drag.startPose, x: drag.startPose.x + dx * c, y: drag.startPose.y + dx * s };
    } else pose = moveDrag(drag.startPose, drag.start, p);
    emit(drag.mode === 'rotate' ? 'rotate' : 'drag');
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    drag = null; group.classList.remove('dragging');
    opts.onDrop && opts.onDrop({ ...pose });
  };
  group.addEventListener('pointerup', end);
  group.addEventListener('pointercancel', end);
  group.addEventListener('keydown', (ev) => {
    if (opts.locked && opts.locked()) return;
    const mods = { shift: ev.shiftKey, alt: ev.altKey };
    let next = keyNudge(pose, ev.key, mods);
    if (!next && (ev.key === 'a' || ev.key === 'A' || ev.key === 'd' || ev.key === 'D')) {
      const step = (ev.shiftKey ? 5 : ev.altKey ? 0.2 : 1) * (ev.key.toLowerCase() === 'a' ? -1 : 1);
      const p = localToChart(pose, { x: step, y: 0 });
      next = { ...pose, x: p.x, y: p.y };
    }
    if (next) { pose = next; emit('key'); ev.preventDefault(); ev.stopPropagation(); }
  });
  render();
  return {
    get pose() { return { ...pose }; },
    set(p, why = 'set') { pose = { ...pose, ...p }; emit(why); },
    /** Animate to a pose over ms (used to show the right placement). */
    animateTo(p, ms = 600) {
      return new Promise((resolve) => {
        const from = { ...pose }, t0 = performance.now();
        let dr = norm360(p.rot - from.rot); if (dr > 180) dr -= 360;
        const step = (t) => {
          const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          pose = { x: from.x + (p.x - from.x) * e, y: from.y + (p.y - from.y) * e, rot: norm360(from.rot + dr * e) };
          render();
          if (k < 1) requestAnimationFrame(step); else { emit('set'); resolve(); }
        };
        requestAnimationFrame(step);
      });
    }
  };
}
