// Interactive tools: on-screen instruments the learner drags or turns.
// A course asks for one by name in a prompt's answer:
//   answer: { type: 'interactive', tool: 'dial', options: {...} }
// To add a tool, write src/tools/<name>/index.js (see dial/) and add one line here.
import dial from './dial/index.js';
import plotter from './plotter/index.js';
import vor from './vor/index.js';
import radioMic from './radio-mic/index.js';
import flightComputer from './flight-computer/index.js';
import flightCalculator from './flight-calculator/index.js';
import navlogRow from './navlog-row/index.js';

export const TOOLS = { dial, plotter, vor, 'radio-mic': radioMic, 'flight-computer': flightComputer, 'flight-calculator': flightCalculator, 'navlog-row': navlogRow };

export function toolByName(name) {
  return TOOLS[name] || null;
}
