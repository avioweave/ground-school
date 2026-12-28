// VOR tool: a VOR indicator (the vendored AvioWeave Cockpit gauge) whose OBS
// the learner turns. Drag around the dial, use the mouse wheel, or the arrow
// keys (Shift = 10 degrees). The needle and TO/FROM flag answer live.
// options: { radial } where the airplane is, seen from the station (degrees magnetic).
// value: the OBS course, 0-359.

import { cdi, wrap360, angleDiff } from '../../../vendor/avioweave-cockpit/src/nav.js';

/** What the VOR shows with the OBS at `course` for an airplane on `radial`. */
export function reading(course, radial, fullScale = 10) {
  return cdi(course, wrap360(radial + 180), fullScale);
}
/** The radial you are on when the needle is centered. */
export function radialFromCentered(course, toFrom) {
  return wrap360(toFrom === 'FROM' ? course : course + 180);
}
/** With the heading close to the OBS course and a TO or FROM flag: turn toward the needle. */
export function turnToward(needle) {
  return needle > 0 ? 'right' : needle < 0 ? 'left' : 'none';
}
/** Each dot on a VOR is 2 degrees; full scale (5 dots) is 10 degrees. */
export const degreesForDots = (dots) => dots * 2;
export const bearingFrom = (cx, cy, x, y) => wrap360((Math.atan2(x - cx, cy - y) * 180) / Math.PI);

export default {
  name: 'vor',
  title: 'VOR indicator with an OBS knob',
  pure: { reading, radialFromCentered, turnToward, degreesForDots, cdi, wrap360, angleDiff, bearingFrom },
  mount(container, { value = 0, size = 260, options = {}, onChange } = {}) {
    let v = wrap360(Math.round(value));
    const radial = Number(options.radial) || 0;
    const wrap = document.createElement('div');
    wrap.className = 'tool tool-vor';
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px';
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'slider');
    canvas.setAttribute('aria-label', options.label || 'VOR indicator: drag around the dial or use the arrow keys to turn the OBS');
    canvas.setAttribute('aria-valuemin', '0');
    canvas.setAttribute('aria-valuemax', '359');
    canvas.style.cssText = 'touch-action:none;cursor:grab;border-radius:50%';
    const note = document.createElement('div');
    note.style.cssText = 'font-size:13px;color:#a3b1bf';
    note.textContent = 'Drag around the dial or use ← → (Shift: 10°)';
    wrap.append(canvas, note);
    container.append(wrap);
    let paint = null;
    const draw = () => {
      if (paint) paint(canvas, { type: 'vor', state: { navCourse: v, navBearing: wrap360(radial + 180) } }, size);
      const r = reading(v, radial);
      canvas.dataset.value = String(v);
      canvas.dataset.needle = r.needle.toFixed(3);
      canvas.dataset.toFrom = r.toFrom || 'OFF';
      canvas.setAttribute('aria-valuenow', String(v));
      canvas.setAttribute('aria-valuetext', `OBS ${String(v).padStart(3, '0')}, needle ${r.needle > 0.05 ? 'right' : r.needle < -0.05 ? 'left' : 'centered'}, ${r.toFrom || 'OFF'}`);
    };
    import('../../lib/gauges.js').then((m) => { paint = m.paintGauge; draw(); });
    const set = (nv, fire = true) => { v = wrap360(Math.round(nv)); draw(); if (fire) onChange?.(v); };
    let grab = null;
    const at = (e) => { const r = canvas.getBoundingClientRect(); return bearingFrom(r.left + r.width / 2, r.top + r.height / 2, e.clientX, e.clientY); };
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture?.(e.pointerId); grab = { start: at(e), value: v }; canvas.focus({ preventScroll: true }); e.preventDefault(); });
    canvas.addEventListener('pointermove', (e) => { if (grab) set(grab.value + angleDiff(at(e), grab.start)); });
    const end = () => { grab = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); set(v + (e.deltaY > 0 ? 1 : -1) * (e.shiftKey ? 10 : 1)); }, { passive: false });
    const handle = {
      get value() { return v; },
      set: (nv) => set(nv, false),
      key(key, shift = false) {
        const step = shift ? 10 : 1;
        if (key === 'ArrowRight' || key === 'ArrowUp') { set(v + step); return true; }
        if (key === 'ArrowLeft' || key === 'ArrowDown') { set(v - step); return true; }
        return false;
      },
      focus: () => canvas.focus({ preventScroll: true }),
      destroy: () => wrap.remove(),
      // Course API hook (docs/COURSE-API.md): after a miss, turn the OBS to the right setting so the
      // learner sees the centered needle and flag, and say what they had set.
      onResult(result, prompt) {
        if (!result || result.correct || prompt?.solution === undefined) return;
        const mine = v;
        set(Number(prompt.solution), false);
        canvas.dataset.answer = String(v);
        note.textContent = `You set ${String(mine).padStart(3, '0')}; shown now: ${String(v).padStart(3, '0')}, the right setting.`;
      },
      get reading() { return reading(v, radial); }
    };
    canvas.addEventListener('keydown', (e) => { if (handle.key(e.key, e.shiftKey)) { e.preventDefault(); e.stopPropagation(); } });
    draw();
    return handle;
  }
};
