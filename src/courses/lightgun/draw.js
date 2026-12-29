// Drawings for the light-gun signals course: a control tower aiming its
// signal lamp at an airplane on the ground or in the air, the lamp alone
// (for picture answers), and small scenes for the no-radio procedures.
// Own drawings, schematic, not to scale.
//
// A light signal is a color AND a pattern over time. The lamp flashes with a
// CSS animation (about once a second), and every picture also has a strip of
// dots underneath that shows the pattern over time, so a still picture (or a
// learner who sees the frame between flashes) can still read it.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Lamp colors: aviation signal green is a slightly blue green; red; and a warm white. */
export const LAMP = { G: '#27f08e', R: '#ff2d2d', W: '#fff4d6', off: '#2b313a' };

/** The six signals: color(s) and pattern. Order is the order of the FAA table. */
export const SIGNALS = {
  'green': { name: 'Steady green', colors: ['G'], pattern: 'steady' },
  'green-flash': { name: 'Flashing green', colors: ['G'], pattern: 'flash' },
  'red': { name: 'Steady red', colors: ['R'], pattern: 'steady' },
  'red-flash': { name: 'Flashing red', colors: ['R'], pattern: 'flash' },
  'white-flash': { name: 'Flashing white', colors: ['W'], pattern: 'flash' },
  'alt': { name: 'Alternating red and green', colors: ['R', 'G'], pattern: 'alternate' }
};

/** The lamp state in each of n time steps: a color letter or null (dark). Pure, unit tested. */
export function timeline(signal, n = 8) {
  const s = SIGNALS[signal];
  return Array.from({ length: n }, (_, i) => {
    if (s.pattern === 'steady') return s.colors[0];
    if (s.pattern === 'flash') return i % 2 === 0 ? s.colors[0] : null;
    return s.colors[i % 2];
  });
}

const STYLE = '<style>@keyframes lgw-blink{0%,49.9%{opacity:1}50%,100%{opacity:.06}}' +
  '.lgw-flash{animation:lgw-blink 1s infinite}.lgw-flash2{animation:lgw-blink 1s infinite;animation-delay:-.5s}</style>';

function wrap(inner, label, size, ratio = 0.7) {
  return `<svg xmlns="${SVGNS}" viewBox="0 0 240 ${Math.round(240 * ratio)}" width="${size}" height="${Math.round(size * ratio)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${STYLE}${inner}</svg>`;
}

// The light itself: one layer per color; flashing layers blink, alternating
// layers blink half a second apart (red, green, red, green ...).
function lampLayers(signal, draw) {
  const s = SIGNALS[signal];
  if (s.pattern === 'steady') return `<g>${draw(LAMP[s.colors[0]])}</g>`;
  if (s.pattern === 'flash') return `<g class="lgw-flash">${draw(LAMP[s.colors[0]])}</g>`;
  return `<g class="lgw-flash">${draw(LAMP.R)}</g><g class="lgw-flash2">${draw(LAMP.G)}</g>`;
}

// The strip of dots: the pattern over time.
function strip(signal, y, x0 = 92, gap = 18, label = true, r = 6) {
  let s = label ? `<text x="${x0 - 10}" y="${y + 4}" font-size="9" text-anchor="end" fill="#c9d6e3">over time →</text>` : '';
  timeline(signal).forEach((c, i) => {
    s += `<circle cx="${x0 + i * gap}" cy="${y}" r="${r}" fill="${c ? LAMP[c] : LAMP.off}" stroke="#0b0f16" stroke-width="1"/>`;
  });
  return s;
}

const tower = (x, base) =>
  `<g><path d="M${x - 7} ${base} L${x - 5} ${base - 70} L${x + 5} ${base - 70} L${x + 7} ${base}Z" fill="#c9cfd6" stroke="#3a4048" stroke-width="0.8"/>` +
  `<path d="M${x - 16} ${base - 70} L${x + 16} ${base - 70} L${x + 13} ${base - 88} L${x - 13} ${base - 88}Z" fill="#3e5468" stroke="#3a4048" stroke-width="0.8"/>` +
  `<rect x="${x - 18}" y="${base - 92}" width="36" height="5" fill="#9aa4ae"/>` +
  `<line x1="${x}" y1="${base - 92}" x2="${x}" y2="${base - 104}" stroke="#9aa4ae" stroke-width="1.5"/></g>`;

// The airplane is the real 3D trainer (src/lib/plane3d.js), never a drawing: a cached transparent still of it, seen
// from its left side (nose to the left, toward the tower), is laid into the SVG where `<image data-plane>` sits.
// renderScene fills it in; with no WebGL the scene still reads (the words say where the airplane is).
const SIDE = { az: 270, el: 6, dist: 30, fit: 4.6, look: [0, -0.1, 0.9] };
export const PLANES = {
  ground: { from: SIDE, transparent: true, alt: '' },
  air: { flight: true, from: SIDE, transparent: true, alt: '' },
  'night-air': { flight: true, night: 'moon', from: SIDE, transparent: true, alt: '' },
  'night-air-lights': { flight: true, night: 'moon', pose: { lights: { nav: true, beacon: true, landing: true } }, from: SIDE, transparent: true, alt: '' },
  'night-ground': { night: 'moon', from: SIDE, transparent: true, alt: '' },
  'night-ground-landing': { night: 'moon', pose: { lights: { nav: true, beacon: true, landing: true } }, from: SIDE, transparent: true, alt: '' }
};
/** Where the airplane goes: centered on (x, y), w viewBox units wide (the still is 10:7). */
const plane = (key, x, y, w = 60) => `<image data-plane="${key}" x="${(x - w / 2).toFixed(1)}" y="${(y - w * 0.35).toFixed(1)}" width="${w}" height="${(w * 0.7).toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>`;

/**
 * A tower aiming its signal lamp at an airplane.
 * where: 'ground' (airplane taxiing near the runway) | 'air' (airplane in the
 * traffic pattern). The scene is at dusk so all three colors read clearly.
 */
export function signalSceneSvg(signal, where, size = 280) {
  const lx = 44, ly = 54; // the lamp in the tower cab
  const [px, py] = where === 'air' ? [178, 52] : [176, 121];
  let s = `<defs><linearGradient id="lgw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2f48"/><stop offset="1" stop-color="#5a7896"/></linearGradient></defs>`;
  s += `<rect width="240" height="168" fill="url(#lgw-sky)"/><rect y="112" width="240" height="34" fill="#3f5a33"/>`;
  // runway (side view: a strip of pavement with a centerline) and a taxiway
  s += `<rect x="70" y="128" width="170" height="8" fill="#4a4d52"/><line x1="76" y1="132" x2="236" y2="132" stroke="#e8e8e8" stroke-dasharray="7 6" stroke-width="1"/>`;
  s += tower(lx, 142);
  if (where === 'ground') s += `<rect x="120" y="125" width="120" height="3" fill="#5b5e63"/>`;
  // the beam from the lamp toward the airplane
  const beam = (c) => `<path d="M${lx + 4} ${ly - 3} L${px - 6} ${py - 18} L${px - 6} ${py + 8} L${lx + 4} ${ly + 3}Z" fill="${c}" opacity="0.28"/>` +
    `<circle cx="${lx}" cy="${ly}" r="5" fill="${c}"/><circle cx="${lx}" cy="${ly}" r="10" fill="${c}" opacity="0.35"/>`;
  s += lampLayers(signal, beam);
  s += plane(where, px, py, where === 'air' ? 66 : 70);
  s += `<text x="236" y="12" font-size="9" text-anchor="end" fill="#dfe8f1">${where === 'air' ? 'airplane in flight' : 'airplane on the ground'}</text>`;
  s += `<rect y="146" width="240" height="22" fill="#10161d"/>` + strip(signal, 157);
  const label = `Control tower signal lamp: ${SIGNALS[signal].name.toLowerCase()}, aimed at an airplane ${where === 'air' ? 'in flight' : 'on the ground'}`;
  return wrap(s, label, size);
}

/** The lamp alone, for picture answers: a big light and the pattern strip. */
export function lampSvg(signal, size = 140) {
  let s = `<rect width="240" height="168" fill="#141b24"/>`;
  const draw = (c) => `<circle cx="120" cy="60" r="46" fill="${c}" opacity="0.25"/><circle cx="120" cy="60" r="32" fill="${c}"/>`;
  s += `<circle cx="120" cy="60" r="32" fill="${LAMP.off}"/>` + lampLayers(signal, draw);
  s += strip(signal, 140, 22, 28, false, 11);
  return wrap(s, `Signal lamp: ${SIGNALS[signal].name.toLowerCase()}`, size);
}

/**
 * Scenes for the no-radio procedures. kind: day | night | radio | classd | attention.
 * `show` draws the answer (used only on intro cards).
 */
export function procedureSvg(kind, show = false, size = 280) {
  const night = kind === 'night' || kind === 'attention';
  let s = `<rect width="240" height="168" fill="${night ? '#0c1420' : '#8fbde6'}"/>`;
  if (night) for (const [x, y] of [[20, 14], [64, 30], [110, 10], [150, 26], [200, 16], [228, 40], [90, 46]]) s += `<circle cx="${x}" cy="${y}" r="1.2" fill="#e8eef5"/>`;
  else if (kind === 'day') s += `<circle cx="210" cy="26" r="12" fill="#ffd84a"/>`;
  if (kind === 'day' || kind === 'night') {
    s += `<rect y="120" width="240" height="48" fill="${night ? '#1d2a1a' : '#5d7f3c'}"/>` + tower(40, 140);
    s += plane(night ? (show ? 'night-air-lights' : 'night-air') : 'air', 160, 66, 96);
    if (show && kind === 'day') {
      s += `<path d="M118 44 q-8 10 0 20 M202 44 q8 10 0 20" fill="none" stroke="#10263d" stroke-width="2"/><text x="160" y="104" font-size="10" text-anchor="middle" font-weight="700" fill="#10263d">rock the wings / move the controls</text>`;
    }
    if (show && kind === 'night') {
      s += `<g class="lgw-flash"><circle cx="160" cy="66" r="30" fill="#fff6c8" opacity="0.12"/></g><text x="160" y="104" font-size="10" text-anchor="middle" font-weight="700" fill="#e8eef5">blink the landing or navigation lights</text>`;
    }
  } else if (kind === 'radio') {
    s += `<rect x="40" y="30" width="160" height="80" rx="8" fill="#1d2329" stroke="#5a6470"/>`;
    s += `<rect x="56" y="46" width="128" height="30" rx="3" fill="#0b1a10"/>`;
    s += show ? `<text x="120" y="69" font-size="24" text-anchor="middle" font-weight="800" fill="#7dffa0" font-family="monospace">7600</text>` :
      `<text x="120" y="69" font-size="24" text-anchor="middle" font-weight="800" fill="#7dffa0" font-family="monospace">????</text>`;
    s += `<text x="120" y="96" font-size="10" text-anchor="middle" fill="#c9d6e3">transponder</text>`;
    s += `<g transform="translate(120 140)"><path d="M-14 -6 q14 -12 28 0 M-8 0 q8 -7 16 0" fill="none" stroke="#10263d" stroke-width="2.2"/><circle r="2.5" fill="#10263d"/><line x1="-16" y1="-16" x2="16" y2="8" stroke="#c8102e" stroke-width="3"/></g>`;
    s += `<text x="120" y="162" font-size="10" text-anchor="middle" fill="#10263d" font-weight="700">two-way radio failed</text>`;
  } else if (kind === 'classd') {
    s = `<rect width="240" height="168" fill="#eef2e6"/>`;
    s += `<circle cx="120" cy="88" r="58" fill="none" stroke="#1d5fb4" stroke-width="1.6" stroke-dasharray="6 4"/>`;
    s += `<rect x="96" y="84" width="48" height="7" fill="#4a4d52" transform="rotate(-20 120 88)"/><circle cx="132" cy="104" r="4" fill="#3e5468"/>`;
    s += `<text x="120" y="22" font-size="10" text-anchor="middle" fill="#1d5fb4" font-weight="700">Class D (tower airport)</text>`;
    s += `<g transform="translate(206 140) rotate(-60)"><path d="M0 -12 L2 -4 L12 1 L12 4 L2 2 L1.5 8 L5 11 L5 12.5 L0 11.5 L-5 12.5 L-5 11 L-1.5 8 L-2 2 L-12 4 L-12 1 L-2 -4 Z" fill="#ffd84a" stroke="#111" stroke-width="0.8"/></g>`;
    if (show) s += `<path d="M96 60 L150 60 L150 118 L96 118" fill="none" stroke="#c8102e" stroke-width="1.6" stroke-dasharray="4 3"/><text x="120" y="160" font-size="9" text-anchor="middle" fill="#10263d">learn the traffic flow outside, then join and watch the tower</text>`;
    s += `<text x="6" y="164" font-size="8" fill="#4a5563">${show ? '' : 'fictional, not for navigation'}</text>`;
  } else if (kind === 'attention') {
    s += `<rect y="96" width="240" height="72" fill="#1d2a1a"/><rect x="0" y="140" width="240" height="12" fill="#3a3d42"/>` + tower(36, 130);
    s += `<rect x="120" y="120" width="120" height="5" fill="#33363b"/>`;
    s += plane(show ? 'night-ground-landing' : 'night-ground', 178, 112, 80);
    if (show) s += `<text x="120" y="164" font-size="9" text-anchor="middle" fill="#e8eef5">landing light on, clear of the runway, facing the tower</text>`;
  }
  const names = { day: 'Daytime: an airplane near a control tower', night: 'Night: an airplane near a control tower', radio: 'A transponder and a failed radio',
    classd: 'A tower airport in Class D airspace and an airplane outside it', attention: 'Night: an airplane on the ground near a control tower' };
  return wrap(s, names[kind], size);
}
