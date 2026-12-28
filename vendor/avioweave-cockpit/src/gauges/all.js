// all.js - every built-in gauge, in one opt-in list. Importing this pulls in all of them (about 29 files); import
// single gauges instead (e.g. '@lewismoten/avioweave-cockpit/gauges/airspeed') when you need only a few.
//
//   import { registerAllGauges } from '@lewismoten/avioweave-cockpit/gauges/all';
//   registerAllGauges();          // now every built-in type name works in configs
//
// (The full entry point, src/index.js, does this for you.)

import { registerGauge } from './registry.js';
import airspeed from './airspeed.js';
import attitude from './attitude.js';
import altimeter from './altimeter.js';
import turnCoordinator from './turn-coordinator.js';
import heading from './heading.js';
import verticalSpeed from './vertical-speed.js';
import tachometer from './tachometer.js';
import fuel from './fuel.js';
import oil from './oil.js';
import flaps from './flaps.js';
import clock from './clock.js';
import compass from './compass.js';
import hsi from './hsi.js';
import vor from './vor.js';
import adf from './adf.js';
import ammeter from './ammeter.js';
import suction from './suction.js';
import egtCht from './egt-cht.js';
import manifoldPressure from './manifold-pressure.js';
import fuelFlow from './fuel-flow.js';
import trim from './trim.js';
import annunciator from './annunciator.js';
import gearLights from './gear-lights.js';
import autopilot from './autopilot.js';
import switches from './switches.js';
import magnetos from './magnetos.js';
import pfd from './pfd.js';
import mfd from './mfd.js';
import engineStrip from './engine-strip.js';

export const ALL_GAUGES = [
  airspeed, attitude, altimeter, turnCoordinator, heading, verticalSpeed, tachometer, fuel, oil, flaps, clock, compass, hsi, vor, adf, ammeter, suction, egtCht, manifoldPressure, fuelFlow, trim, annunciator, gearLights, autopilot, switches, magnetos, pfd, mfd, engineStrip,
];

// Register every built-in gauge (safe to call more than once). Returns the list.
export function registerAllGauges() {
  for (const g of ALL_GAUGES) registerGauge(g);
  return ALL_GAUGES;
}
