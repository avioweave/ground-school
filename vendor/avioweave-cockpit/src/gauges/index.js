// gauges/index.js - kept for code written against 0.1.0: the registry functions plus every built-in gauge
// registered. New code: import './registry.js' (no gauges) and the gauges you use, or './all.js'.

import { registerAllGauges } from './all.js';
import { GAUGES as REGISTRY, registerGauge as register, drawGauge as draw, mergeOptions as merge } from './registry.js';

registerAllGauges();

export const GAUGES = REGISTRY;
export const registerGauge = register;
export const drawGauge = draw;
export const mergeOptions = merge;
