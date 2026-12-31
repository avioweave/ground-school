// Course registry. A course is data plus a few functions:
//   { id, title, summary, items: [{id, kind, token, word, say, note}],
//     levels: [{id, title, pool, unlock, make(ctx)}], tokens, confusable,
//     spokenWord(token), spokenText(tokens), itemForToken(token), sources }
// Picture courses set kind: 'visual' and give each prompt
//   { items:[id], label, question, scene:{gauges:[{type,state}], six?, map?},
//     answer:{type:'number'|'keys'|'choose', ...}, text, check(input) -> {correct, expected, detail} }
// plus intro(itemId) -> {title, text, scene, answer}, gridLabel(item), pools and startSet.
// To add a course, write a module like ./phonetic.js or ./instruments/index.js and add it below.
import phonetic from './phonetic.js';
import example from './_example/index.js';
import instruments from './instruments/index.js';
import airport from './airport/index.js';
import plotter from './plotter/index.js';
import vor from './vor/index.js';
import airspace from './airspace/index.js';
import weather from './weather/index.js';
import radio from './radio/index.js';
import vfr from './vfr/index.js';
import aero from './aero/index.js';
import parts from './parts/index.js';
import lightgun from './lightgun/index.js';
import e6b from './e6b/index.js';
import weight from './weight/index.js';
import adm from './adm/index.js';
import flightcalc from './flightcalc/index.js';
import navlog from './navlog/index.js';
import aeromed from './aeromed/index.js';
import night from './night/index.js';
import performance from './performance/index.js';
import emergencies from './emergencies/index.js';
import compass from './compass/index.js';
import pitotstatic from './pitotstatic/index.js';
import certificates from './certificates/index.js';
import airworthy from './airworthy/index.js';
import charts from './charts/index.js';
import saucer from './saucer/index.js';
import maneuvers from './maneuvers/index.js';
import systems from './systems/index.js';
import accidents from './accidents/index.js';
import weatherhazards from './weatherhazards/index.js';
import practice from './practice/index.js';
import wxcharts from './wxcharts/index.js';
import airportops from './airportops/index.js';
import maintenance from './maintenance/index.js';
import notams from './notams/index.js';
import atc from './atc/index.js';
import chartSupplement from './chart-supplement/index.js';
import gps from './gps/index.js';

export const COURSES = [phonetic, instruments, parts, airport, plotter, e6b, flightcalc, vor, airspace, aero, performance, weight, navlog, weather, radio, lightgun, vfr, maneuvers, emergencies, aeromed, adm, night, compass, pitotstatic, certificates, airworthy, systems, charts, practice, accidents, weatherhazards, wxcharts, airportops, maintenance, chartSupplement, notams, atc, gps, saucer];

// Shown only with ?dev in the address: the example from docs/COURSE-API.md.
export const DEV_COURSES = [example];

// Planned courses, in order (docs/CURRICULUM.md has owners and status).
export const FUTURE_COURSES = [];

export function courseById(id) {
  return COURSES.find((c) => c.id === id) || DEV_COURSES.find((c) => c.id === id) || COURSES[0];
}
