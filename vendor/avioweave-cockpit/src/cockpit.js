// cockpit.js - puts a dashboard on a web page: one <canvas> per gauge, laid out from a config.
//
//   const cockpit = mount(document.querySelector('#panel'), PRESETS['six-pack']);
//   cockpit.update({ airspeed: 95, altitude: 3500 });    // call as often as you like; it draws once per frame
//   cockpit.on('control', (e) => console.log(e.control, e.changes));   // someone turned a knob (0.2.0)
//   cockpit.resize();                                    // after you change the container's size yourself
//   cockpit.setConfig(otherConfig);                      // switch layouts
//   cockpit.destroy();                                   // remove it again
//
// This file imports no gauge: it draws whatever is registered (gauges/registry.js). The full entry point
// (src/index.js) registers every built-in gauge; with the core entry, pass the ones you use in `options.gauges`.

import { normalizeConfig } from './config.js';
import { computeLayout } from './layout.js';
import { DEFAULT_STATE, mergeState } from './state.js';
import { drawGauge, GAUGES, registerGauge, controlAt, applyControl } from './gauges/registry.js';

const nextFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));

export class Cockpit {
  // options: { state: starting values, autoResize: follow the container's size (default true),
  //            pixelRatio: canvas pixels per CSS pixel (default: the screen's, for sharp gauges),
  //            fit: 'width' (default: use the container's width) | 'contain' (also stay inside its height),
  //            controls: false to ignore clicks and the mouse wheel on knobs (default true),
  //            gauges: [gauge objects] to register before the config is checked (for the core entry point),
  //            onControl: (event) => {} shortcut for cockpit.on('control', ...) }
  constructor(element, config, options = {}) {
    if (!element || typeof element.appendChild !== 'function') throw new TypeError('mount() needs a page element to draw into');
    for (const g of options.gauges || []) registerGauge(g);
    this.element = element;
    this.options = options;
    this.state = mergeState(DEFAULT_STATE, options.state);
    this._listeners = {};
    if (typeof options.onControl === 'function') this.on('control', options.onControl);
    this.root = element.ownerDocument.createElement('div');
    this.root.className = 'avw-cockpit';
    this.root.style.position = 'relative';
    this.root.style.overflow = 'hidden';
    element.appendChild(this.root);
    this.canvases = [];
    this._pending = false;
    this.setConfig(config);
    if (options.controls !== false) this._listenForControls();
    if (options.autoResize !== false && typeof ResizeObserver === 'function') {
      // only the width matters (see dashboardSize) unless fit is 'contain'; ignoring the rest avoids feedback loops
      let lastW = element.clientWidth, lastH = element.clientHeight;
      this._observer = new ResizeObserver(() => {
        const h = options.fit === 'contain' ? element.clientHeight : lastH;
        if (element.clientWidth !== lastW || h !== lastH) { lastW = element.clientWidth; lastH = h; this.resize(); }
      });
      this._observer.observe(element);
    }
  }

  // Switch to another config. Throws a ConfigError (and keeps the old dashboard) if the new one is wrong.
  setConfig(config) {
    const normalized = normalizeConfig(config);
    const layout = computeLayout(normalized, this._room());   // may throw too; nothing has changed yet
    this.config = normalized;
    this._build(layout);
    return this;
  }

  // Merge new values into the state and draw on the next animation frame.
  update(changes) {
    this.state = mergeState(this.state, changes);
    if (!this._pending) {
      this._pending = true;
      nextFrame(() => { this._pending = false; if (this.root) this.render(); });
    }
    return this;
  }

  // Lay out again for the container's current size (also happens by itself when the container's width changes).
  resize() {
    if (!this.root) return this;
    this._build(computeLayout(this.config, this._room()));
    return this;
  }

  // Draw every gauge right now.
  render() {
    const ratio = this._ratio();
    for (const canvas of this.canvases) {
      const ctx = canvas.getContext('2d');
      const item = this.layout.items[Number(canvas.dataset.index)];
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, item.w, item.h);
      drawGauge(ctx, item.w, item.h, item.type, this.state, this.config.gauges[item.index].options);
    }
    return this;
  }

  // Which gauge (index into config.gauges) is under a page point, or -1. Handy for clicks and drags.
  indexAt(clientX, clientY) {
    for (const canvas of this.canvases) {
      const r = canvas.getBoundingClientRect();
      if (clientX >= r.left && clientX < r.right && clientY >= r.top && clientY < r.bottom) return Number(canvas.dataset.index);
    }
    return -1;
  }

  // The knob/button/switch under a page point: { index, type, control, delta } or null.
  controlAt(clientX, clientY) {
    const index = this.indexAt(clientX, clientY);
    if (index < 0) return null;
    const canvas = this.canvases.find((c) => Number(c.dataset.index) === index);
    const r = canvas.getBoundingClientRect();
    const item = this.layout.items[index];
    // the canvas may be shown at another size than its layout box (CSS); scale the point into the box
    const px = ((clientX - r.left) / (r.width || 1)) * item.w, py = ((clientY - r.top) / (r.height || 1)) * item.h;
    const hit = controlAt(item.type, item.w, item.h, px, py, this.config.gauges[index].options);
    return hit ? { index, type: item.type, ...hit } : null;
  }

  // Operate a control as if clicked: control = id (e.g. 'baro'); input = { delta: -1 | 1, big }. Applies the
  // change, redraws, emits 'control', and returns the changes. index = which gauge (config.gauges index).
  operate(index, control, input = {}) {
    const type = this.config.gauges[index]?.type;
    if (!type) return {};
    const options = this.config.gauges[index].options;
    const changes = applyControl(type, control, this.state, input, options);
    this.update(changes);
    this._emit('control', {
      index, type, control: typeof control === 'string' ? control : control.id, input: { delta: input.delta ?? 1, big: !!input.big, kind: input.kind || 'call' },
      changes, state: this.state,
    });
    return changes;
  }

  // Events: 'control' -> { index, type, control (id), input: { delta, big, kind: 'click' | 'wheel' | 'call' },
  // changes, state }. Returns a function that removes the listener.
  on(name, fn) {
    (this._listeners[name] ||= new Set()).add(fn);
    return () => this.off(name, fn);
  }

  off(name, fn) { this._listeners[name]?.delete(fn); return this; }

  destroy() {
    this._observer?.disconnect();
    this._unlisten?.();
    this.root?.remove();
    this.root = null;
    this.canvases = [];
    this._listeners = {};
  }

  // ---- inside parts

  _emit(name, detail) {
    for (const fn of this._listeners[name] || []) {
      try { fn(detail); } catch (e) { setTimeout(() => { throw e; }); }   // one bad listener can't stop the rest
    }
    this.root?.dispatchEvent(new (this.element.ownerDocument.defaultView?.CustomEvent || CustomEvent)(`avw-${name}`, { detail, bubbles: true }));
  }

  // Clicks and the mouse wheel on knobs and buttons. A click on the left half of a knob turns it left (down), on
  // the right half right (up); the wheel turns it too. Shift = the coarse step (e.g. 0.10 inHg instead of 0.01).
  _listenForControls() {
    const root = this.root;
    const fire = (e, kind, delta) => {
      const hit = this.controlAt(e.clientX, e.clientY);
      if (!hit) return false;
      this.operate(hit.index, hit.control, { delta: delta ?? hit.delta, big: e.shiftKey, kind });
      return true;
    };
    const onClick = (e) => { if (fire(e, 'click')) e.stopPropagation(); };
    const onWheel = (e) => {
      const hit = this.controlAt(e.clientX, e.clientY);
      if (!hit || hit.control.kind !== 'knob') return;
      e.preventDefault();
      fire(e, 'wheel', e.deltaY < 0 ? 1 : -1);
    };
    const onMove = (e) => {
      const over = this.controlAt(e.clientX, e.clientY);
      const canvas = e.target;
      if (canvas?.classList?.contains('avw-gauge')) canvas.style.cursor = over ? 'pointer' : '';
      if (canvas && over) canvas.title = over.control.label || over.control.id;
      else if (canvas?.dataset?.type) canvas.title = GAUGES[canvas.dataset.type]?.title || canvas.dataset.type;
    };
    root.addEventListener('click', onClick);
    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('pointermove', onMove);
    this._unlisten = () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('pointermove', onMove);
    };
  }

  _room() {
    return this.options.fit === 'contain'
      ? { width: this.element.clientWidth, height: this.element.clientHeight }
      : { width: this.element.clientWidth };
  }

  _ratio() {
    return this.options.pixelRatio || (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) || 1;
  }

  // (Re)create the canvases for a layout, then draw.
  _build(layout) {
    this.layout = layout;
    const doc = this.element.ownerDocument;
    const ratio = this._ratio();
    Object.assign(this.root.style, {
      width: `${layout.width}px`,
      height: `${layout.height}px`,
      background: this.config.background,
      borderRadius: `${Math.max(4, this.config.padding)}px`,
    });
    this.root.replaceChildren();
    this.canvases = layout.items.map((item) => {
      const canvas = doc.createElement('canvas');
      canvas.className = 'avw-gauge';
      canvas.dataset.index = String(item.index);
      canvas.dataset.type = item.type;
      canvas.title = GAUGES[item.type]?.title || item.type;
      canvas.width = Math.max(1, Math.round(item.w * ratio));     // real pixels: sharp on high-DPI screens
      canvas.height = Math.max(1, Math.round(item.h * ratio));
      Object.assign(canvas.style, {
        position: 'absolute', left: `${item.x}px`, top: `${item.y}px`, width: `${item.w}px`, height: `${item.h}px`,
      });
      this.root.appendChild(canvas);
      return canvas;
    });
    this.render();
  }
}

// The short way: mount(element, config, options) -> Cockpit
export function mount(element, config, options) {
  return new Cockpit(element, config, options);
}
