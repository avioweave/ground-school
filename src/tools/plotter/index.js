// Plotter tool for the course API (docs/COURSE-API.md section 5).
//
// Mounts a piece of the fictional chart with a draggable plotter on it.
// options:
//   { task: 'edge' | 'meridian' | 'measure', from, to, askMagnetic, label }
// value:
//   'edge' / 'meridian': the plotter pose { x, y, rot } (chart millimeters, degrees)
//   'measure': { course, distance, magnetic, pose } with the typed strings
// Mouse/touch: drag the body to move, a round handle to turn, Shift+drag to
// slide along the edge. Keyboard: the page forwards arrow keys (move; Shift =
// 5 mm); with the plotter focused Q/E turn and A/D slide; Z zooms. Enter in
// an answer box checks (it is passed on to the page as Enter).

import * as geometry from './geometry.js';
import { attachPlotter, PLOTTER } from './plotter.js';
import { chartMarkup, plotterMarkup, routeMarkup, lineMarkup, viewAround, PLOTTER_STYLE } from './scenes.js';
import { airportById, ALL_MERIDIANS, ALL_PARALLELS } from './chart.js';

const SVGNS = 'http://www.w3.org/2000/svg';

/** Where the plotter starts: lying flat along the bottom of the view. */
export function startPose(view) {
  return { x: view.x + view.w / 2, y: view.y + view.h - 3, rot: 0 };
}

/** The view for a route: both airports and the meridian (or parallel) crossing. */
export function routeView(A, B, ideal) {
  const pts = [A, B];
  if (ideal) pts.push(ideal.protractor);
  return viewAround(pts, { margin: 16, min: 172 });
}

export default {
  name: 'plotter',
  title: 'Navigation plotter',
  pure: { ...geometry, startPose, routeView },
  mount(container, { value = null, size = 280, options = {}, onChange, answerArea } = {}) {
    const A = airportById(options.from), B = airportById(options.to);
    const ideal = A && B ? geometry.idealPose(A, B, { meridians: ALL_MERIDIANS, parallels: ALL_PARALLELS, zeroX: PLOTTER.zeroX }) : null;
    const view = A && B ? routeView(A, B, ideal) : { x: 0, y: 0, w: 200, h: 200 };
    const W = Math.round(Math.min(size * 1.55, (globalThis.innerWidth || 1280) - 40));
    const wrap = document.createElement('div');
    wrap.className = 'tool tool-plotter';
    wrap.style.cssText = `width:${W}px;display:flex;flex-direction:column;gap:6px;`;
    wrap.dataset.task = options.task || 'measure';
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
    svg.setAttribute('width', String(W));
    svg.setAttribute('height', String(W));
    svg.setAttribute('font-family', 'Arial, Helvetica, sans-serif');
    svg.style.cssText = 'display:block;touch-action:none;user-select:none;border-radius:10px;background:#e9e4d4';
    svg.innerHTML = `<style>${PLOTTER_STYLE}.plotter{cursor:grab;outline:none}.plotter:focus .plotter-body{stroke:#ffb000;stroke-width:.9}</style>` +
      chartMarkup() + '<g class="ov"></g>' + (A && B ? routeMarkup(A, B, { pulse: true }) : '') +
      '<g class="plotter" tabindex="0" role="slider" aria-label="Plotter: drag to move, round handles turn it; arrow keys move, Q and E turn"></g>' +
      `<text x="${view.x + view.w - 2}" y="${view.y + view.h - 2}" text-anchor="end" font-size="${(view.w / 34).toFixed(2)}" font-weight="700" fill="#b01c1c" stroke="#fff" stroke-width="${(view.w / 200).toFixed(2)}" paint-order="stroke" pointer-events="none">NOT FOR NAVIGATION</text>`;
    wrap.append(svg);
    const g = svg.querySelector('.plotter');
    g.innerHTML = plotterMarkup();
    let locked = false;
    const report = () => {
      const p = ctl.pose;
      g.dataset.value = JSON.stringify({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), rot: +p.rot.toFixed(2) });
      g.setAttribute('aria-valuenow', String(Math.round(geometry.edgeBearing(p))));
      onChange?.(handle.value);
    };
    const ctl = attachPlotter(svg, g, { pose: value && value.rot !== undefined ? value : startPose(view), locked: () => locked, onChange: () => report() });

    // Answer boxes and small controls. With an answerArea (the page's place
    // beside the question) the boxes go there and only the controls stay
    // under the chart, so three boxes never push the chart off a short window.
    const row = document.createElement('div');
    row.className = 'plotter-boxes';
    row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:14px';
    const measuring = (options.task || 'measure') === 'measure';
    const ctrls = measuring && answerArea ? document.createElement('div') : row;
    if (ctrls !== row) ctrls.style.cssText = row.style.cssText;
    const box = (id, label, unit, max) => `<label style="display:inline-flex;gap:4px;align-items:center">${label}<input data-field="${id}" inputmode="decimal" autocomplete="off" maxlength="${max}" style="width:58px;font-size:17px;text-align:right;padding:3px 6px;background:#212b36;border:1px solid #2e3a47;border-radius:6px;color:inherit">${unit}</label>`;
    if ((options.task || 'measure') === 'measure') {
      row.innerHTML = box('course', 'TC', '°', 3) + box('distance', 'Dist', 'NM', 5) + (options.askMagnetic ? box('magnetic', 'MC', '°', 3) : '');
    }
    const btn = (txt, title) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; b.style.cssText = 'padding:2px 8px'; ctrls.append(b); return b; };
    btn('⟲', 'Turn left 1° (Shift: 10°)').addEventListener('click', (e) => ctl.set(geometry.rotateAbout(ctl.pose, e.shiftKey ? -10 : -1), 'key'));
    btn('⟳', 'Turn right 1° (Shift: 10°)').addEventListener('click', (e) => ctl.set(geometry.rotateAbout(ctl.pose, e.shiftKey ? 10 : 1), 'key'));
    let zoomed = false;
    const zoomBtn = btn('Zoom', 'Zoom in around the center hole (Z)');
    const setZoom = (on) => {
      zoomed = on;
      zoomBtn.setAttribute('aria-pressed', String(on));
      if (!on) { svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`); return; }
      const p = ctl.pose, w = view.w / 2.2;
      svg.setAttribute('viewBox', `${p.x - w / 2} ${p.y - w * 0.7} ${w} ${w}`);
    };
    zoomBtn.addEventListener('click', () => setZoom(!zoomed));
    wrap.append(ctrls);
    if (ctrls !== row) answerArea.append(row);
    container.append(wrap);

    // Enter / ? in an answer box go to the page as if pressed outside it.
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
    svg.addEventListener('keydown', (e) => { if (e.key === 'z' || e.key === 'Z') { setZoom(!zoomed); e.preventDefault(); e.stopPropagation(); } });

    const fields = () => Object.fromEntries([...row.querySelectorAll('input')].map((i) => [i.dataset.field, i.value]));
    /** Lock the plotter and animate it to the right placement (after a miss). */
    const showAnswer = () => {
      if (!ideal) return;
      locked = true;
      const ov = svg.querySelector('.ov');
      ov.innerHTML = ideal.useParallel ? lineMarkup('parallel', ideal.protractor.y) : lineMarkup('meridian', ideal.protractor.x);
      setZoom(false);
      ctl.animateTo(ideal.protractor, 600);
    };
    const handle = {
      get value() {
        const pose = ctl.pose;
        return (options.task || 'measure') === 'measure' ? { ...fields(), pose } : pose;
      },
      set(v) {
        if (v && v.rot !== undefined) ctl.set(v);
        if (v && typeof v === 'object') for (const [k, val] of Object.entries(v)) { const i = row.querySelector(`[data-field="${k}"]`); if (i) i.value = val; }
      },
      key(key, shift = false) {
        const next = geometry.keyNudge(ctl.pose, key, { shift });
        if (!next || locked) return false;
        ctl.set(next, 'key');
        return true;
      },
      focus() { (row.querySelector('input') || g).focus({ preventScroll: true }); },
      destroy() { wrap.remove(); row.remove(); },
      // The page calls this after it checks the answer (docs/COURSE-API.md): on a miss, show the right placement.
      onResult(result) { if (!result.correct) showAnswer(); },
      showAnswer,
      /** For tests: client coordinates of a chart point and of a plotter-local point. */
      toScreen(x, y) { const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const q = pt.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; },
      localToScreen(lx, ly) { const c = geometry.localToChart(ctl.pose, { x: lx, y: ly }); return this.toScreen(c.x, c.y); },
      get pose() { return ctl.pose; },
      ideal, view
    };
    report();
    return handle;
  }
};
