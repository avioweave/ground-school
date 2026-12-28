// autopilot.js - autopilot mode panel: AP, HDG, NAV, APR, ALT, VS keys, the heading and altitude knobs, and a
// small display of the active modes and the selected heading, altitude and vertical speed ("bugs").
//
// Reads apOn, apHdg, apNav, apApr, apAlt, apVs (1 = on), headingBug, altitudeBug, vsBug, verticalSpeed and the
// power (master and avionics1). The keys and knobs are controls; your simulator does the flying (the demo's
// pretend flight follows these modes).

import { startPanel, roundRect, textAt, text, num, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';

const FW = 420, FH = 120;
const GREEN = '#3fdc6a', CYAN = '#3fd0e8';
const wrap = (d) => ((d % 360) + 360) % 360;
const LATERAL = ['apHdg', 'apNav', 'apApr'];
const only = (key) => Object.fromEntries(LATERAL.map((k) => [k, k === key ? 1 : 0]));

// Pressing a mode key: lateral modes (HDG / NAV / APR) replace each other, ALT and VS replace each other, and any
// mode key engages the autopilot. Exported so a simulator can reuse the same rules.
export function pressKey(key, s = {}) {
  const on = (k) => num(s[k]) > 0;
  switch (key) {
    case 'ap':
      if (on('apOn')) return { apOn: 0, apHdg: 0, apNav: 0, apApr: 0, apAlt: 0, apVs: 0 };
      return {
        apOn: 1,
        ...(LATERAL.some(on) ? {} : { apHdg: 1, headingBug: Number.isFinite(s.headingBug) ? s.headingBug : wrap(num(s.heading)) }),
        ...(on('apAlt') || on('apVs') ? {} : { apAlt: 1, altitudeBug: Math.round(num(s.altitude) / 100) * 100 }),
      };
    case 'hdg': return { apOn: 1, ...only(on('apHdg') ? null : 'apHdg') };
    case 'nav': return { apOn: 1, ...only(on('apNav') ? null : 'apNav') };
    case 'apr': return { apOn: 1, ...only(on('apApr') ? null : 'apApr') };
    case 'alt': return { apOn: 1, apAlt: on('apAlt') ? 0 : 1, apVs: 0 };
    case 'vs': return on('apVs') ? { apVs: 0 } : { apOn: 1, apVs: 1, apAlt: 0, vsBug: Math.round(num(s.verticalSpeed) / 100) * 100 };
    case 'up': return { vsBug: Math.min(2000, num(s.vsBug) + 100) };
    case 'dn': return { vsBug: Math.max(-2000, num(s.vsBug) - 100) };
    default: return {};
  }
}

const key = (id, short, x, litField, label) => ({ id, label, short, kind: 'button', x, y: 92, w: 34, h: 26,
  action: (s) => pressKey(id, s), lit: litField ? (s) => num(s[litField]) > 0 : undefined });
const controls = [
  key('ap', 'AP', 26, 'apOn', 'AP: engage / disengage the autopilot'),
  key('hdg', 'HDG', 64, 'apHdg', 'HDG: fly the heading bug'),
  key('nav', 'NAV', 102, 'apNav', 'NAV: follow the course on the CDI / flight plan'),
  key('apr', 'APR', 140, 'apApr', 'APR: approach (course and glide path)'),
  key('alt', 'ALT', 178, 'apAlt', 'ALT: hold the selected altitude'),
  key('vs', 'VS', 216, 'apVs', 'VS: climb or descend at the selected rate'),
  { id: 'up', label: 'VS up 100 ft/min', short: 'UP', kind: 'button', x: 256, y: 78, w: 30, h: 22, action: (s) => pressKey('up', s) },
  { id: 'dn', label: 'VS down 100 ft/min', short: 'DN', kind: 'button', x: 256, y: 104, w: 30, h: 22, action: (s) => pressKey('dn', s) },
  { id: 'hdgKnob', label: 'Heading knob (moves the heading bug)', short: 'HDG', kind: 'knob', x: 312, y: 60, r: 19,
    field: 'headingBug', step: 1, bigStep: 10, wrap: 360,
    action: (s, i) => ({ headingBug: wrap(Math.round(Number.isFinite(s.headingBug) ? s.headingBug : num(s.heading)) + i.delta * (i.big ? 10 : 1)) }) },
  { id: 'altKnob', label: 'Altitude knob (selected altitude, 100 ft a click)', short: 'ALT', kind: 'knob', x: 382, y: 60, r: 19,
    field: 'altitudeBug', step: 100, bigStep: 1000, min: 0, max: 20000 },
];

export default {
  type: 'autopilot',
  title: 'Autopilot',
  frame: { width: FW, height: FH },
  reads: ['apOn', 'apHdg', 'apNav', 'apApr', 'apAlt', 'apVs', 'headingBug', 'altitudeBug', 'vsBug', 'verticalSpeed', 'master', 'avionics1'],
  about:
    'The autopilot flies for you, one job per key. AP turns it on or off. Sideways it does one thing at a time: HDG ' +
    'follows the orange heading bug (HDG knob), NAV follows the radio course or flight plan, APR flies an approach ' +
    'down to the runway (course and glide path). Up and down: ALT holds the selected altitude (ALT knob), VS climbs ' +
    'or descends at the rate set with UP/DN. Green on the display = active. The pilot still watches it: the ' +
    'flight director bars on the attitude display show what it is trying to do.',
  options: {},
  controls,
  draw(ctx, w, h, state) {
    startPanel(ctx, w, h, FW, FH, '#1b1f24');
    const power = num(state.master) > 0 && num(state.avionics1) > 0;
    // display
    ctx.fillStyle = '#05070a'; roundRect(ctx, 10, 10, 270, 52, 4); ctx.fill();
    if (power) {
      const on = (k) => num(state[k]) > 0;
      const lateral = on('apApr') ? 'APR' : on('apNav') ? 'NAV' : on('apHdg') ? 'HDG' : on('apOn') ? 'ROL' : '';
      const vertical = on('apAlt') ? 'ALT' : on('apVs') ? 'VS' : on('apOn') ? 'PIT' : '';
      textAt(ctx, lateral, 20, 25, 15, GREEN, 'left', 800);
      text(ctx, on('apOn') ? 'AP' : '', 145, 25, 15, GREEN, 800);
      textAt(ctx, vertical, 270, 25, 15, GREEN, 'right', 800);
      const bug = Number.isFinite(state.headingBug) ? String(Math.round(wrap(state.headingBug)) || 360).padStart(3, '0') : '---';
      const vs = Math.round(num(state.vsBug));
      textAt(ctx, `HDG ${bug}`, 20, 48, 13, CYAN, 'left', 700);
      text(ctx, `ALT ${Math.round(num(state.altitudeBug))}`, 145, 48, 13, CYAN, 700);
      textAt(ctx, `VS ${vs > 0 ? '+' : ''}${vs}`, 270, 48, 13, CYAN, 'right', 700);
    }
    drawControls(ctx, controls, state);
  },
};
