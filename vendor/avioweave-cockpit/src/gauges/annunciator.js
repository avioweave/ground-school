// annunciator.js - annunciator panel: warning and caution lights that come on by themselves.
//
// Each light is defined in options.lights: { label, field, below | above | equals, color }. A light is lit when the
// state field crosses its threshold, but only with the master switch on (no power, no lights), or for all of them
// while the TEST button is pressed. Control: TEST (state.annunciatorTest, a toggle in this library).

import { startPanel, roundRect, text, num, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';

const FW = 360, FH = 110;
const COLORS_ON = { red: ['#ff3b30', '#3a0d0b'], yellow: ['#ffcc33', '#3a300b'], green: ['#3fdc6a', '#0c3317'], white: ['#f2f2f2', '#2a2a2a'] };

// Is one light on? Exported for tests and for apps that want the same rule.
export function lightOn(light, state = {}) {
  if (!num(state.master) && !num(state.annunciatorTest)) return false;
  if (num(state.annunciatorTest)) return true;
  const v = num(state[light.field]);
  if (light.below !== undefined) return v < light.below;
  if (light.above !== undefined) return v > light.above;
  if (light.equals !== undefined) return v === light.equals;
  return false;
}

const controls = [
  { id: 'test', label: 'Annunciator TEST (all lights on)', short: 'TEST', kind: 'button', x: FW - 30, y: FH / 2, w: 40, h: 30,
    field: 'annunciatorTest', toggle: true, lit: (s) => !!s.annunciatorTest },
];

export default {
  type: 'annunciator',
  title: 'Annunciator panel',
  frame: { width: FW, height: FH },
  reads: ['master', 'annunciatorTest', 'volts', 'oilPressure', 'suction', 'fuelLeft', 'fuelRight', 'pitotHeat', 'apOn', 'magnetos'],
  about:
    'A row of labeled lights that switch on by themselves when something needs attention: red = warning (act now), ' +
    'yellow = caution. With the master switch on and the engine stopped several are normally lit (low voltage, no ' +
    'oil pressure, no vacuum) and go out after the engine starts. Before flight the pilot presses TEST to see ' +
    'that every bulb works.',
  options: {
    columns: 4,
    lights: [
      { label: 'OIL PRESS', field: 'oilPressure', below: 20, color: 'red' },
      { label: 'LOW VOLTS', field: 'volts', below: 25, color: 'red' },
      { label: 'LOW VAC', field: 'suction', below: 3.5, color: 'yellow' },
      { label: 'PITOT HT', field: 'pitotHeat', equals: 0, color: 'yellow' },
      { label: 'L FUEL', field: 'fuelLeft', below: 3, color: 'yellow' },
      { label: 'R FUEL', field: 'fuelRight', below: 3, color: 'yellow' },
      { label: 'AP', field: 'apOn', above: 0.5, color: 'green' },
      { label: 'STARTER', field: 'magnetos', equals: 4, color: 'yellow' },
    ],
  },
  controls,
  draw(ctx, w, h, state, o) {
    startPanel(ctx, w, h, FW, FH, '#101215');
    const cols = Math.max(1, o.columns), lights = o.lights || [];
    const rows = Math.max(1, Math.ceil(lights.length / cols));
    const areaW = FW - 70, cw = (areaW - 10) / cols, ch = (FH - 16) / rows;
    // one text size for every light (the longest label decides), so the panel looks even
    const size = Math.min(12, (cw - 12) / (Math.max(4, ...lights.map((l) => String(l.label).length)) * 0.64));
    lights.forEach((l, i) => {
      const x = 8 + (i % cols) * cw, y = 8 + Math.floor(i / cols) * ch;
      const [on, off] = COLORS_ON[l.color] || COLORS_ON.yellow;
      const lit = lightOn(l, state);
      ctx.fillStyle = '#000'; roundRect(ctx, x + 2, y + 2, cw - 4, ch - 4, 3); ctx.fill();
      ctx.fillStyle = lit ? on : off; roundRect(ctx, x + 4, y + 4, cw - 8, ch - 8, 2); ctx.fill();
      text(ctx, l.label, x + cw / 2, y + ch / 2, size, lit ? '#111' : '#6b625a', 800);
    });
    drawControls(ctx, controls, state);
  },
};
