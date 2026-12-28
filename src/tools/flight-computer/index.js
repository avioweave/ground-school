// On-screen manual flight computer for the course API (docs/COURSE-API.md §5).
//
// options:
//   side:   'calc' (calculator side) | 'wind' (wind side)
//   fields: [{ id, label, unit, placeholder }]  answer boxes, put beside the question (answerArea)
//   start:  calc: { rot } | wind: { az, slide, dot }
// value:  calc: { rot, ...fields }   wind: { az, slide, dot, ...fields }
//
// Calculator side: drag anywhere to turn the inner disc; arrow keys turn it
// (Shift = 10 times faster). Wind side: drag the outer ring to turn the
// azimuth disc, drag inside it to slide the card up or down; arrow keys
// Left/Right turn (1°, Shift 10°), Up/Down slide (1 knot, Shift 10). The
// pencil: tap "Pencil" then tap the disc to mark the wind dot straight above
// the grommet, or keys W/S move the pencil and M marks; X erases.
// Enter or ? in an answer box goes to the page as if pressed outside it.

import * as M from './math.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const f = (n) => Number(n.toFixed(2));
const pol = (r, a) => [f(r * Math.sin((a * Math.PI) / 180)), f(-r * Math.cos((a * Math.PI) / 180))];

// ---------------- calculator side drawing ----------------
const OUTER_LABELS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95];
function ticks() {
  const out = [];
  for (let v = 10; v < 20 - 1e-9; v += 0.2) out.push([v, Math.abs(v - Math.round(v)) < 1e-6 ? 2 : Math.abs(v * 2 - Math.round(v * 2)) < 1e-6 ? 1 : 0]);
  for (let v = 20; v < 50 - 1e-9; v += 0.5) out.push([v, Math.abs(v - Math.round(v)) < 1e-6 && Math.round(v) % 2 === 0 ? 2 : Math.abs(v - Math.round(v)) < 1e-6 ? 1 : 0]);
  for (let v = 50; v < 100 - 1e-9; v += 1) out.push([v, Math.round(v) % 5 === 0 ? 2 : 0]);
  return out;
}
const TICKS = ticks();
const HOURS = [[60, '1:00'], [90, '1:30'], [120, '2:00'], [150, '2:30'], [180, '3:00'], [240, '4:00'], [300, '5:00']];

export function calcSvgInner(rot, { answerRot = null } = {}) {
  const B = 74; // boundary between the scales
  let s = `<circle r="99" fill="#e9e6dc" stroke="#555" stroke-width="0.6"/>`;
  // Outer, fixed scale: distance, fuel, speed (the numbers outside).
  for (const [v, w] of TICKS) { const a = M.scaleAngle(v); const [x1, y1] = pol(B, a); const [x2, y2] = pol(B + [3, 5, 7][w], a); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1a1a1a" stroke-width="${w === 2 ? 0.7 : 0.4}"/>`; }
  for (const v of OUTER_LABELS) { const [x, y] = pol(B + 13, M.scaleAngle(v)); s += `<text x="${x}" y="${y}" font-size="${v === 10 ? 7.5 : 6}" font-weight="${v === 10 ? 800 : 600}" text-anchor="middle" dominant-baseline="middle" fill="#1a1a1a">${v}</text>`; }
  // Inner, turning disc: minutes, and hours:minutes on the inner ring.
  let d = `<circle r="${B}" fill="#f7f5ee" stroke="#555" stroke-width="0.5"/>`;
  for (const [v, w] of TICKS) { const a = M.scaleAngle(v); const [x1, y1] = pol(B, a); const [x2, y2] = pol(B - [3, 5, 7][w], a); d += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1a1a1a" stroke-width="${w === 2 ? 0.7 : 0.4}"/>`; }
  for (const v of OUTER_LABELS) {
    if (v === 60) continue;
    const [x, y] = pol(B - 12, M.scaleAngle(v)); d += `<text x="${x}" y="${y}" font-size="6" font-weight="600" text-anchor="middle" dominant-baseline="middle" fill="#1a1a1a" transform="rotate(${f(M.scaleAngle(v))} ${x} ${y})">${v}</text>`;
  }
  // The speed index: a big arrow at 60 (60 minutes = one hour).
  const a60 = M.scaleAngle(60); const [ix, iy] = pol(B - 2, a60); const [lx, ly] = pol(B - 15, a60);
  d += `<path transform="translate(${ix} ${iy}) rotate(${f(a60)})" d="M0 0 L-4.5 9 L4.5 9Z" fill="#c8102e"/>`;
  d += `<text x="${lx}" y="${ly}" font-size="7" font-weight="800" text-anchor="middle" dominant-baseline="middle" fill="#c8102e" transform="rotate(${f(a60)} ${lx} ${ly})">60</text>`;
  for (const [m, t] of HOURS) { const a = M.scaleAngle(m); const [x, y] = pol(B - 26, a); d += `<text x="${x}" y="${y}" font-size="4.8" text-anchor="middle" dominant-baseline="middle" fill="#1d5fb4" transform="rotate(${f(a)} ${x} ${y})">${t}</text>`; }
  d += `<circle r="38" fill="#ecebe4" stroke="#999" stroke-width="0.4"/><text y="-17" font-size="4.6" text-anchor="middle" fill="#333">outer: miles, gallons, knots</text><text y="-8" font-size="5.4" text-anchor="middle" fill="#333">inner: minutes</text><text y="1" font-size="4.6" text-anchor="middle" fill="#1d5fb4">blue: hours:minutes</text><text y="10" font-size="4.6" text-anchor="middle" fill="#c8102e">red arrow: speed index</text>`;
  d += `<text y="22" font-size="4" text-anchor="middle" fill="#777">manual flight computer</text>`;
  s += `<g class="fc-disc" transform="rotate(${f(rot)})">${d}</g>`;
  if (answerRot !== null) {
    const [x, y] = pol(B + 1, M.wrap360(a60 + answerRot));
    s += `<circle cx="${x}" cy="${y}" r="3.2" fill="none" stroke="#1f9d4c" stroke-width="1.4"/>`;
  }
  return s;
}

// ---------------- wind side drawing ----------------
const K = 1.35; // drawing units per knot
const WIN = 72; // radius of the clear window inside the azimuth ring

export function windSvgInner(st, { pencil = null, answer = null } = {}) {
  const yO = st.slide * K; // O is this far below the grommet
  let card = `<rect x="-100" y="-100" width="200" height="200" fill="#f3f1e7"/>`;
  // Speed arcs (every 2 knots, labeled every 10) around O.
  const lo = Math.max(10, Math.floor((st.slide - WIN / K) / 2) * 2), hi = st.slide + WIN / K;
  for (let v = lo; v <= hi; v += 2) {
    const r = v * K; const major = v % 10 === 0;
    card += `<circle cx="0" cy="${f(yO)}" r="${f(r)}" fill="none" stroke="${major ? '#1a1a1a' : '#8a8a8a'}" stroke-width="${major ? 0.55 : 0.25}"/>`;
    if (major) card += `<text x="-2" y="${f(yO - r - 0.8)}" font-size="5" text-anchor="end" fill="#1a1a1a" stroke="#f3f1e7" stroke-width="1.2" paint-order="stroke">${v}</text>`;
  }
  // Wind correction lines (every 2 degrees, labeled every 10) from O.
  const top = st.slide + WIN / K;
  let labels = '';
  for (let a = -40; a <= 40; a += 2) {
    const major = a % 10 === 0;
    const [x1, y1] = [Math.sin((a * Math.PI) / 180) * Math.max(0, st.slide - WIN / K) * K, yO - Math.cos((a * Math.PI) / 180) * Math.max(0, st.slide - WIN / K) * K];
    const [x2, y2] = [Math.sin((a * Math.PI) / 180) * top * K, yO - Math.cos((a * Math.PI) / 180) * top * K];
    card += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${a === 0 ? '#c8102e' : major ? '#1a1a1a' : '#9a9a9a'}" stroke-width="${a === 0 ? 0.6 : major ? 0.45 : 0.22}"/>`;
    if (major && a !== 0) {
      // label where the line crosses a height 50 units above the grommet
      const r = (yO + 50) / Math.cos((a * Math.PI) / 180);
      const lx = Math.sin((a * Math.PI) / 180) * r;
      if (Math.abs(lx) < 46) labels += `<text x="${f(lx)}" y="-48" font-size="6" font-weight="700" text-anchor="middle" fill="#1d5fb4" stroke="#f3f1e7" stroke-width="1.6" paint-order="stroke">${a < 0 ? 'L' : 'R'}${Math.abs(a)}</text>`;
    }
  }
  card += labels;
  let s = `<defs><clipPath id="fc-win"><circle r="${WIN}"/></clipPath></defs><rect x="-100" y="-100" width="200" height="200" fill="#2a3038"/>`;
  s += `<g clip-path="url(#fc-win)">${card}</g>`;
  // The azimuth disc: a ring of degrees and the pencil dot, turned by az.
  let rose = `<circle r="${WIN}" fill="#ffffff" fill-opacity="0.18" stroke="#555" stroke-width="0.5"/><circle r="97" fill="none" stroke="#555" stroke-width="0.5"/>`;
  rose += `<path d="M0 -97 A97 97 0 1 1 -0.01 -97 Z M0 -${WIN} A${WIN} ${WIN} 0 1 0 0.01 -${WIN} Z" fill="#d9dee4" fill-rule="evenodd"/>`;
  for (let a = 0; a < 360; a += 1) {
    const len = a % 10 === 0 ? 6 : a % 5 === 0 ? 4 : 2.2;
    const [x1, y1] = pol(WIN, a), [x2, y2] = pol(WIN + len, a);
    rose += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1a1a1a" stroke-width="${a % 10 === 0 ? 0.55 : 0.25}"/>`;
    if (a % 10 === 0) { const [x, y] = pol(WIN + 12.5, a); rose += `<text x="${x}" y="${y}" font-size="${a % 90 === 0 ? 6.2 : 5.2}" font-weight="${a % 90 === 0 ? 800 : 500}" text-anchor="middle" dominant-baseline="middle" fill="#1a1a1a" transform="rotate(${a} ${x} ${y})">${String(a).padStart(3, '0')}</text>`; }
  }
  if (st.dot) { const [x, y] = pol(st.dot.h * K, st.dot.angle); rose += `<circle class="fc-dot" cx="${x}" cy="${y}" r="2.1" fill="#1d5fb4" stroke="#fff" stroke-width="0.6"/>`; }
  if (answer?.dot) { const [x, y] = pol(answer.dot.h * K, answer.dot.angle); rose += `<circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="#1f9d4c" stroke-width="1.2"/>`; }
  s += `<g class="fc-rose" transform="rotate(${f(-st.az)})">${rose}</g>`;
  // Fixed: the TRUE INDEX at the top and the grommet in the middle.
  s += `<path d="M0 -${WIN + 1} L-3.4 -${WIN + 7} L3.4 -${WIN + 7}Z" fill="#c8102e"/><rect x="-14" y="-99.5" width="28" height="6.4" rx="1.5" fill="#c8102e"/><text y="-94.8" font-size="4.4" font-weight="800" text-anchor="middle" fill="#fff">TRUE INDEX</text>`;
  s += `<circle r="2.6" fill="none" stroke="#111" stroke-width="0.9"/><circle r="0.9" fill="#111"/>`;
  if (pencil !== null) s += `<g transform="translate(0 ${f(-pencil * K)})"><line x1="-4" y1="0" x2="4" y2="0" stroke="#e36209" stroke-width="0.8"/><line x1="0" y1="-4" x2="0" y2="4" stroke="#e36209" stroke-width="0.8"/></g>`;
  return s;
}

// ---------------- the tool ----------------
function clampSlide(v) { return Math.max(30, Math.min(250, Math.round(v * 2) / 2)); }

export default {
  name: 'flight-computer',
  title: 'Manual flight computer',
  pure: { ...M, calcSvgInner, windSvgInner },
  mount(container, { value = null, size = 280, options = {}, onChange, answerArea } = {}) {
    const side = options.side === 'wind' ? 'wind' : 'calc';
    const start = options.start || (value && typeof value === 'object' ? value : {});
    let st = side === 'wind'
      ? { az: M.wrap360(Math.round(start.az ?? 0)), slide: clampSlide(start.slide ?? 100), dot: start.dot ? { ...start.dot } : null }
      : { rot: M.wrap360(start.rot ?? 0) };
    let pencil = null, answer = null, locked = false;
    const W = Math.round(Math.min(size * 1.3, (globalThis.innerWidth || 1280) - 40, 400));
    const wrap = document.createElement('div');
    wrap.className = 'tool tool-flight-computer';
    wrap.dataset.side = side;
    wrap.style.cssText = `width:${W}px;display:flex;flex-direction:column;gap:6px;align-items:center`;
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '-100 -100 200 200');
    svg.setAttribute('width', String(W)); svg.setAttribute('height', String(W));
    svg.setAttribute('font-family', 'Arial, Helvetica, sans-serif');
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('role', 'slider');
    svg.setAttribute('aria-label', side === 'wind'
      ? 'Manual flight computer, wind side: drag the ring or use Left and Right to turn the disc; drag inside or use Up and Down to slide the card; W and S move the pencil, M marks the dot'
      : 'Manual flight computer, calculator side: drag or use the arrow keys to turn the inner disc');
    svg.style.cssText = 'display:block;touch-action:none;user-select:none;border-radius:50%;outline:none;cursor:grab';
    wrap.append(svg);
    // Small controls under the computer; answer boxes beside the question.
    const ctrls = document.createElement('div');
    ctrls.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13px;justify-content:center';
    const status = document.createElement('span');
    status.className = 'muted';
    const btn = (txt, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; b.style.cssText = 'padding:2px 8px'; b.addEventListener('click', fn); ctrls.append(b); return b; };
    let pencilBtn = null;
    if (side === 'wind') {
      pencilBtn = btn('Pencil', 'Mark the wind dot: tap the disc above the grommet (or W/S then M)', () => setPencil(pencil === null ? 0 : null));
      btn('Erase dot', 'Erase the wind dot (X)', () => { if (!locked) { st.dot = null; paint(true); } });
    } else {
      btn('⟲', 'Turn the inner disc left (Shift: more)', (e) => turn(e.shiftKey ? -2.5 : -0.25));
      btn('⟳', 'Turn the inner disc right (Shift: more)', (e) => turn(e.shiftKey ? 2.5 : 0.25));
    }
    ctrls.append(status);
    wrap.append(ctrls);
    const row = document.createElement('div');
    row.className = 'fc-boxes';
    row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:14px';
    for (const fd of options.fields || []) {
      row.insertAdjacentHTML('beforeend', `<label style="display:inline-flex;gap:4px;align-items:center">${fd.label}<input data-field="${fd.id}" inputmode="${fd.text ? 'text' : 'decimal'}" autocomplete="off" maxlength="7" placeholder="${fd.placeholder || ''}" style="width:64px;font-size:17px;text-align:right;padding:3px 6px;background:#212b36;border:1px solid #2e3a47;border-radius:6px;color:inherit">${fd.unit || ''}</label>`);
    }
    if (row.childElementCount) (answerArea || wrap).append(row);
    container.append(wrap);

    const fields = () => Object.fromEntries([...row.querySelectorAll('input')].map((i) => [i.dataset.field, i.value]));
    function paint(fire) {
      svg.innerHTML = side === 'wind' ? windSvgInner(st, { pencil, answer }) : calcSvgInner(st.rot, { answerRot: answer ? answer.rot : null });
      const v = side === 'wind' ? { az: st.az, slide: st.slide, dot: st.dot } : { rot: +st.rot.toFixed(2) };
      svg.dataset.value = JSON.stringify(v);
      svg.setAttribute('aria-valuenow', String(side === 'wind' ? st.az : Math.round(st.rot)));
      if (side === 'wind') status.textContent = pencil !== null ? `pencil ${pencil} kt above the grommet` : (st.dot ? 'dot marked' : '');
      if (fire) onChange?.(handle.value);
    }
    function setPencil(p) {
      if (locked) return;
      pencil = p === null ? null : Math.max(0, Math.min(50, Math.round(p)));
      pencilBtn?.setAttribute('aria-pressed', String(pencil !== null));
      paint(false);
    }
    function markDot(h) {
      if (locked) return;
      st.dot = { angle: st.az, h: Math.max(1, Math.round(h)) };
      pencil = null; pencilBtn?.setAttribute('aria-pressed', 'false');
      paint(true);
    }
    function turn(d) { if (locked) return; if (side === 'wind') st.az = M.wrap360(Math.round(st.az + d)); else st.rot = M.wrap360(st.rot + d); paint(true); }
    function slide(d) { if (locked || side !== 'wind') return; st.slide = clampSlide(st.slide + d); paint(true); }

    // Pointer: client point -> drawing units.
    const local = (e) => { const r = svg.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 200 - 100, y: ((e.clientY - r.top) / r.height) * 200 - 100 }; };
    const bearing = (p) => M.wrap360((Math.atan2(p.x, -p.y) * 180) / Math.PI);
    let grab = null;
    svg.addEventListener('pointerdown', (e) => {
      if (locked) return;
      svg.setPointerCapture?.(e.pointerId);
      const p = local(e);
      const r = Math.hypot(p.x, p.y);
      if (side === 'wind' && pencil !== null && r < WIN) { markDot(Math.max(0, -p.y) / K); e.preventDefault(); return; }
      grab = side === 'wind' && r < WIN ? { mode: 'slide', y: p.y, slide: st.slide } : { mode: 'turn', b: bearing(p), v: side === 'wind' ? st.az : st.rot };
      svg.style.cursor = 'grabbing';
      e.preventDefault();
    });
    svg.addEventListener('pointermove', (e) => {
      if (!grab) return;
      const p = local(e);
      if (grab.mode === 'slide') { st.slide = clampSlide(grab.slide + (p.y - grab.y) / K); paint(true); return; }
      const d = bearing(p) - grab.b;
      // The wind side's numbers are on the disc: dragging it clockwise brings smaller numbers to the index.
      if (side === 'wind') st.az = M.wrap360(Math.round(grab.v - d)); else st.rot = M.wrap360(grab.v + d);
      paint(true);
    });
    const end = () => { grab = null; svg.style.cursor = 'grab'; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (handle.key(e.key, e.shiftKey)) { e.preventDefault(); e.stopPropagation(); return; }
      if (side !== 'wind') return;
      if (k === 'w' || k === 's') { setPencil((pencil ?? 0) + (k === 'w' ? 1 : -1) * (e.shiftKey ? 5 : 1)); e.preventDefault(); }
      else if (k === 'm' && pencil !== null) { markDot(pencil); e.preventDefault(); }
      else if (k === 'x' && !locked) { st.dot = null; paint(true); e.preventDefault(); }
    });
    const pass = (key) => wrap.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    row.addEventListener('keydown', (e) => {
      if (e.target.tagName !== 'INPUT') return;
      if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        const empty = [...row.querySelectorAll('input')].find((i) => i.value.trim() === '');
        if (empty) { empty.focus(); return; } // never grade an unfinished answer
        pass('Enter');
      } else if (e.key === '?') { e.preventDefault(); e.stopPropagation(); pass('?'); }
    });

    const handle = {
      get value() { return side === 'wind' ? { az: st.az, slide: st.slide, dot: st.dot ? { ...st.dot } : null, ...fields() } : { rot: st.rot, ...fields() }; },
      set(v) {
        if (!v || typeof v !== 'object') return;
        if (side === 'wind') { if (v.az !== undefined) st.az = M.wrap360(Math.round(v.az)); if (v.slide !== undefined) st.slide = clampSlide(v.slide); if ('dot' in v) st.dot = v.dot ? { ...v.dot } : null; }
        else if (v.rot !== undefined) st.rot = M.wrap360(v.rot);
        for (const [k, val] of Object.entries(v)) { const i = row.querySelector(`[data-field="${k}"]`); if (i) i.value = val; }
        paint(false);
      },
      key(key, shift = false) {
        if (locked) return false;
        if (side === 'wind') {
          if (key === 'ArrowLeft') { turn(shift ? -10 : -1); return true; }
          if (key === 'ArrowRight') { turn(shift ? 10 : 1); return true; }
          if (key === 'ArrowUp') { slide(shift ? 10 : 1); return true; }
          if (key === 'ArrowDown') { slide(shift ? -10 : -1); return true; }
          return false;
        }
        if (key === 'ArrowRight' || key === 'ArrowUp') { turn(shift ? 2.5 : 0.25); return true; }
        if (key === 'ArrowLeft' || key === 'ArrowDown') { turn(shift ? -2.5 : -0.25); return true; }
        return false;
      },
      focus() { (row.querySelector('input') || svg).focus({ preventScroll: true }); },
      // After a miss: show the right setting (prompt.show) and lock the computer.
      onResult(result, prompt) {
        if (result.correct || !prompt?.show) return;
        answer = prompt.show;
        locked = true;
        if (side === 'wind') { st = { az: answer.az, slide: clampSlide(answer.slide), dot: st.dot }; }
        else st.rot = answer.rot;
        svg.dataset.answer = JSON.stringify(answer);
        paint(false);
      },
      destroy() { wrap.remove(); row.remove(); },
      get state() { return { ...st }; },
      readout() { return side === 'wind' ? M.windSideReadout(st) : { index: M.outerOver(st.rot, 60) }; },
      svg
    };
    paint(false);
    return handle;
  }
};
