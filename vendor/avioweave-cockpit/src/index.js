// index.js - everything the library offers, from one place, with every built-in gauge registered:
//   import { mount, PRESETS } from './src/index.js';
// Want a smaller bundle? Use './core.js' plus single gauges (see README, "Import only what you use").

import * as core from './core.js';
import { ALL_GAUGES, registerAllGauges } from './gauges/all.js';

registerAllGauges();

// Local bindings (not re-exports), so using any of them keeps this file, and the registration above, in a
// tree-shaken bundle even with "sideEffects": false.
export const VERSION = core.VERSION;
export const GAUGES = core.GAUGES;
export const mount = core.mount;
export const Cockpit = core.Cockpit;
export const drawGauge = core.drawGauge;
export const normalizeConfig = core.normalizeConfig;
export const PRESETS = core.PRESETS;
export { ALL_GAUGES, registerAllGauges };

export {
  swapGauges, parseAspect, ConfigError, computeLayout, placeGauges, dashboardSize, DEFAULT_STATE, NULLABLE, ANGLE_FIELDS,
  mergeState, registerGauge, mergeOptions, controlsOf, controlAt, applyControl, toGaugeUnits, frameOf, dial, nav,
  drawKnob, drawButton, drawSwitch, drawControls,
} from './core.js';
