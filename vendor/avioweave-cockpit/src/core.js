// core.js - the library WITHOUT any gauge: layout, config, state, mount(), the registry and drawing helpers.
// Pair it with only the gauges you need so a bundler can leave the rest out:
//
//   import { mount, PRESETS } from '@lewismoten/avioweave-cockpit/core';
//   import airspeed from '@lewismoten/avioweave-cockpit/gauges/airspeed';
//   import altimeter from '@lewismoten/avioweave-cockpit/gauges/altimeter';
//   mount(el, { columns: 2, gauges: ['airspeed', 'altimeter'] }, { gauges: [airspeed, altimeter] });

export const VERSION = '0.3.0';      // keep in step with package.json

export { Cockpit, mount } from './cockpit.js';
export { normalizeConfig, swapGauges, parseAspect, ConfigError } from './config.js';
export { computeLayout, placeGauges, dashboardSize } from './layout.js';
export { DEFAULT_STATE, NULLABLE, ANGLE_FIELDS, mergeState } from './state.js';
export { GAUGES, registerGauge, drawGauge, mergeOptions, controlsOf, controlAt, applyControl, toGaugeUnits, frameOf } from './gauges/registry.js';
export { PRESETS } from './presets.js';
export * as dial from './draw/dial.js';
export * as nav from './nav.js';
export { drawKnob, drawButton, drawSwitch, drawControls } from './draw/controls.js';
