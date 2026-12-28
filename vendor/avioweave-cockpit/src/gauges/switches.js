// switches.js - a row of toggle switches: master, avionics buses, lights, fuel pump, pitot heat.
//
// Each switch is { field, label } in options.switches; every one is a control that flips its state field between
// 0 and 1, so it works with your own fields too.

import { startPanel, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';

const FH = 110, PITCH = 56;
const DEFAULT_SWITCHES = [
  { field: 'master', label: 'MASTER' },
  { field: 'avionics1', label: 'AVIONICS 1' },
  { field: 'avionics2', label: 'AVIONICS 2' },
  { field: 'beacon', label: 'BEACON' },
  { field: 'navLights', label: 'NAV' },
  { field: 'strobe', label: 'STROBE' },
  { field: 'taxiLight', label: 'TAXI' },
  { field: 'landingLight', label: 'LAND' },
  { field: 'fuelPump', label: 'FUEL PUMP' },
  { field: 'pitotHeat', label: 'PITOT HEAT' },
];

const widthFor = (o) => Math.max(1, (o.switches || []).length) * PITCH + 16;

function controlsFor(o) {
  return (o.switches || []).map((s, i) => ({
    id: s.field, label: `${s.label} switch`, short: s.label, kind: 'switch', x: 8 + PITCH * (i + 0.5), y: 62, w: 46, h: 46,
    field: s.field, toggle: true, lit: (st) => !!st[s.field],
  }));
}

const gauge = {
  type: 'switches',
  title: 'Switch row',
  frame: (o) => ({ width: widthFor(o), height: FH }),     // grows with the number of switches
  reads: DEFAULT_SWITCHES.map((s) => s.field),
  about:
    'The electrical switches. MASTER connects the battery (and alternator) to everything. The radios sit on their ' +
    'own AVIONICS buses, switched on only after the engine is running so the starter\'s voltage dip can\'t hurt ' +
    'them. BEACON (red flashing light, on whenever the engine runs), NAV (red/green/white position lights), STROBE ' +
    '(bright white flashes, on the runway and in flight), TAXI and LAND lights, the electric FUEL PUMP (backup for ' +
    'takeoff and landing on airplanes that have one), and PITOT HEAT, which keeps ice out of the airspeed tube.',
  options: { switches: DEFAULT_SWITCHES },
  controls: controlsFor,
  draw(ctx, w, h, state, o) {
    const fw = widthFor(o);
    startPanel(ctx, w, h, fw, FH, '#1b1f24');
    ctx.strokeStyle = COLORS.bezel; ctx.lineWidth = 1;
    for (let i = 1; i < (o.switches || []).length; i++) {
      const x = 8 + PITCH * i;
      ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x, FH - 14); ctx.stroke();
    }
    drawControls(ctx, controlsFor(o), state);
  },
};
export default gauge;
