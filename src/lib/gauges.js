// Shared helper for courses that show flight instruments: draws gauges from the vendored
// AvioWeave Cockpit library (v0.3.0) into canvases. Browser only. Courses call renderGauges from their renderScene.
import { drawGauge } from '../../vendor/avioweave-cockpit/src/gauges/registry.js';
import airspeed from '../../vendor/avioweave-cockpit/src/gauges/airspeed.js';
import attitude from '../../vendor/avioweave-cockpit/src/gauges/attitude.js';
import altimeter from '../../vendor/avioweave-cockpit/src/gauges/altimeter.js';
import turnCoordinator from '../../vendor/avioweave-cockpit/src/gauges/turn-coordinator.js';
import heading from '../../vendor/avioweave-cockpit/src/gauges/heading.js';
import verticalSpeed from '../../vendor/avioweave-cockpit/src/gauges/vertical-speed.js';
import vor from '../../vendor/avioweave-cockpit/src/gauges/vor.js';

export const GAUGE_TYPES = {
  airspeed, attitude, altimeter, 'turn-coordinator': turnCoordinator, heading, 'vertical-speed': verticalSpeed, vor
};

/** Draw one gauge into a canvas of the given CSS size (no knobs drawn). */
export function paintGauge(canvas, g, size) {
  const dpr = globalThis.devicePixelRatio || 1;
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  const gauge = GAUGE_TYPES[g.type];
  drawGauge(ctx, size, size, gauge ? { ...gauge, controls: undefined } : g.type, g.state, { ...(gauge?.options || {}), ...(g.options || {}), controls: false });
  canvas.dataset.gauge = g.type;
}

/**
 * renderGauges(container, scene, {size}) - scene = {gauges:[{type,state}], six?, map?}
 * Six gauges go in two rows of three; otherwise gauges sit side by side.
 */
export function renderGauges(container, scene, { size = 240, drawMap } = {}) {
  container.innerHTML = '';
  if (!scene) return;
  container.classList.toggle('six', !!scene.six);
  const list = scene.gauges || [];
  const each = scene.six ? Math.min(size, 176) : list.length > 1 ? Math.min(size, 220) : size;
  for (const g of list) {
    const c = document.createElement('canvas');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', g.label || g.type);
    container.append(c);
    paintGauge(c, g, each);
  }
  if (scene.map && drawMap) {
    const c = document.createElement('canvas');
    c.className = 'map';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'Map: airplane and station, seen from above');
    container.append(c);
    drawMap(c, scene.map, scene.mapSize || size);
  }
}
