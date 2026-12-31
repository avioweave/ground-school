// Drawings for the Weather charts & advisories course: PIREP element strip,
// AIRMET/SIGMET/Convective SIGMET coverage sketches, a winds-aloft decode
// strip, surface-chart front symbols, a prog-chart timeline, and the GFA
// layer stack. Own schematic drawings, HTML/SVG strings, no DOM. Style
// matches the weather/weatherhazards courses' draw.js.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const svg = (vb, inner, label, size, ratio = 0.7) =>
  `<svg xmlns="${SVGNS}" viewBox="${vb}" width="${size}" height="${Math.round(size * ratio)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px;background:#0d1b2a">${inner}</svg>`;
const txt = (x, y, s, size2 = 10, color = '#eef2f6', anchor = 'start', weight = '400') =>
  `<text x="${x}" y="${y}" font-size="${size2}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${esc(s)}</text>`;
const mono = (x, y, s, size2 = 12, color = '#ffd84a') =>
  `<text x="${x}" y="${y}" font-size="${size2}" fill="${color}" font-family="Consolas, 'Courier New', monospace">${esc(s)}</text>`;

/** PIREP: a strip of the coded elements. kind: format | read | solicit */
export function pirepSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#0d1b2a"/>`;
  if (kind === 'format') {
    s += txt(10, 16, 'PIREP code elements', 10, '#8fb8de', 'start', '700');
    const rows = [['UA/UUA', 'routine / urgent'], ['/OV', 'location'], ['/TM', 'time (UTC)'], ['/FL', 'altitude'], ['/TP', 'aircraft type'], ['/SK', 'sky cover'], ['/WX', 'weather/vis'], ['/TA', 'temperature'], ['/WV', 'wind'], ['/TB', 'turbulence'], ['/IC', 'icing'], ['/RM', 'remarks']];
    let y = 34;
    for (let i = 0; i < rows.length; i++) {
      const col = Math.floor(i / 6), row = i % 6;
      const x = 10 + col * 120;
      s += mono(x, y + row * 22, rows[i][0], 11, '#ffd84a');
      s += txt(x + 56, y + row * 22, rows[i][1], 8, '#cdd6df');
    }
  } else if (kind === 'read') {
    s += txt(10, 16, 'One PIREP, decoded', 10, '#8fb8de', 'start', '700');
    s += mono(10, 36, 'KCMH UA /OV APE230010', 10, '#ffd84a');
    s += mono(10, 52, '/TM1516 /FL085 /TP BE20', 10, '#ffd84a');
    s += mono(10, 68, '/SK BKN065 /WX FV03SM HZ', 10, '#ffd84a');
    s += mono(10, 84, '/TA 20 /TB LGT', 10, '#ffd84a');
    s += txt(10, 106, '10 NM SW of Appleton VOR, 1516Z,', 9, '#eef2f6');
    s += txt(10, 120, '8,500 ft, broken at 6,500, 3 SM haze,', 9, '#eef2f6');
    s += txt(10, 134, '20\u00b0C, light turbulence.', 9, '#eef2f6');
  } else {
    s += txt(10, 16, 'When ATC must ask for a PIREP', 10, '#8fb8de', 'start', '700');
    const rows = ['Ceiling at/below 5,000 ft', 'Visibility at/below 5 SM', 'Thunderstorms reported', 'Icing light or greater', 'Turbulence moderate+', 'Wind shear or volcanic ash'];
    rows.forEach((r2, i) => { s += txt(14, 40 + i * 20, '\u2022 ' + r2, 10, '#eef2f6'); });
  }
  return svg('0 0 240 170', s, `PIREP: ${kind}`, size);
}

/** Advisory coverage sketch. kind: sigmet | sierra | tango | zulu | schedule | convective */
export function advisorySvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#0d1b2a"/>`;
  const us = `<path d="M15 60 L225 55 L220 120 L20 130 Z" fill="#1c3a52" stroke="#3a5d7a"/>`;
  if (kind === 'sigmet') {
    s += us;
    s += `<ellipse cx="120" cy="90" rx="55" ry="30" fill="none" stroke="#c8102e" stroke-width="2.5" stroke-dasharray="5 3"/>`;
    s += txt(120, 90, 'SIGMET', 12, '#c8102e', 'middle', '700');
    s += txt(120, 20, 'All aircraft \u00b7 non-convective \u00b7 valid 4 h', 10, '#eef2f6', 'middle', '700');
    s += txt(120, 150, 'severe icing/turb/CAT, dust/sand <3 SM, volcanic ash', 8, '#cdd6df', 'middle');
  } else if (kind === 'convective') {
    s += us;
    s += `<rect x="120" y="55" width="100" height="75" fill="#c8102e" fill-opacity="0.35" stroke="#c8102e" stroke-width="2"/>`;
    s += txt(170, 95, 'CONV\nSIGMET', 11, '#ffd84a', 'middle', '700');
    s += txt(120, 20, 'Severe/embedded/line TS \u00b7 hourly at H+55', 9, '#eef2f6', 'middle', '700');
    s += txt(120, 150, 'W/C/E regions \u00b7 valid 1 h \u00b7 implies severe turb/icing/shear', 8, '#cdd6df', 'middle');
  } else if (kind === 'schedule') {
    s += txt(120, 20, 'AIRMET vs SIGMET', 11, '#8fb8de', 'middle', '700');
    s += `<rect x="20" y="40" width="90" height="100" fill="#15304a" stroke="#3a5d7a"/><rect x="130" y="40" width="90" height="100" fill="#15304a" stroke="#3a5d7a"/>`;
    s += txt(65, 58, 'AIRMET', 11, '#20def2', 'middle', '700');
    s += txt(65, 78, 'every 6 h', 9, '#eef2f6', 'middle');
    s += txt(65, 94, 'lesser hazard', 9, '#eef2f6', 'middle');
    s += txt(65, 110, 'all pilots, esp.', 9, '#eef2f6', 'middle');
    s += txt(65, 124, 'VFR/light aircraft', 9, '#eef2f6', 'middle');
    s += txt(175, 58, 'SIGMET', 11, '#c8102e', 'middle', '700');
    s += txt(175, 78, 'unscheduled', 9, '#eef2f6', 'middle');
    s += txt(175, 94, 'severe hazard', 9, '#eef2f6', 'middle');
    s += txt(175, 110, 'ALL aircraft', 9, '#eef2f6', 'middle');
    s += txt(175, 124, 'valid 4 h (6 h)', 9, '#eef2f6', 'middle');
  } else {
    // sierra, tango, zulu
    const info = {
      sierra: ['AIRMET SIERRA', 'IFR / mountain obscuration', '#20def2'],
      tango: ['AIRMET TANGO', 'turbulence, sfc wind \u226530 kt, LLWS', '#ffd84a'],
      zulu: ['AIRMET ZULU', 'moderate icing, freezing level', '#9aa5b0']
    }[kind];
    s += us;
    s += `<path d="M60 70 L180 65 L190 115 L55 120 Z" fill="${info[2]}" fill-opacity="0.3" stroke="${info[2]}" stroke-width="2"/>`;
    s += txt(120, 20, info[0], 12, info[2], 'middle', '700');
    s += txt(120, 150, info[1], 9, '#eef2f6', 'middle');
  }
  return svg('0 0 240 170', s, `Advisory: ${kind}`, size);
}

/** Winds aloft FB coding strip. kind: format | calm | highspeed | 200plus | temp | noforecast */
export function windsAloftSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#0d1b2a"/>`;
  s += txt(120, 16, 'Winds aloft (FB): DDff+TT', 10, '#8fb8de', 'middle', '700');
  if (kind === 'format') {
    s += mono(50, 60, '2018+00', 22, '#ffd84a');
    s += txt(50, 80, 'DD = 20 (200\u00b0 true)', 9, '#eef2f6');
    s += txt(50, 96, 'ff = 18 (18 kt)', 9, '#eef2f6');
    s += txt(50, 112, '+TT = +00 (0\u00b0C)', 9, '#eef2f6');
    s += txt(50, 134, 'FD1US1 at 9,000 ft', 9, '#8fb8de');
  } else if (kind === 'calm') {
    s += mono(70, 70, '9900', 30, '#ffd84a');
    s += txt(120, 100, 'light and variable', 11, '#eef2f6', 'middle', '700');
    s += txt(120, 118, '(or speed under 5 kt)', 9, '#cdd6df', 'middle');
  } else if (kind === 'highspeed') {
    s += mono(50, 55, '7545', 24, '#ffd84a');
    s += txt(50, 78, 'direction code \u2212 50 \u2192 \u00d710 = 250\u00b0', 9, '#eef2f6');
    s += txt(50, 94, 'speed code + 100 = 145 kt', 9, '#eef2f6');
    s += txt(50, 116, 'coded by adding 50 to direction,', 8, '#8fb8de');
    s += txt(50, 128, 'subtracting 100 from speed', 8, '#8fb8de');
  } else if (kind === '200plus') {
    s += mono(50, 55, '7799', 24, '#ffd84a');
    s += txt(50, 78, '270\u00b0 at 199 kt or greater', 10, '#eef2f6');
    s += txt(50, 96, '(200 kt+ is always coded 99)', 9, '#8fb8de');
  } else if (kind === 'temp') {
    s += mono(40, 60, '2242\u221218', 20, '#ffd84a');
    s += txt(40, 82, '\u221218\u00b0C at 18,000 ft (sign shown)', 9, '#eef2f6');
    s += mono(40, 112, '247242', 20, '#ffd84a');
    s += txt(40, 134, '\u221242\u00b0C at 30,000 ft (no sign above 24,000)', 9, '#eef2f6');
  } else {
    s += txt(120, 60, 'No wind forecast within', 10, '#eef2f6', 'middle');
    s += txt(120, 78, '1,500 ft of field elevation', 10, '#eef2f6', 'middle');
    s += txt(120, 104, 'No temperature within', 10, '#eef2f6', 'middle');
    s += txt(120, 122, '2,500 ft of field elevation', 10, '#eef2f6', 'middle');
  }
  return svg('0 0 240 170', s, `Winds aloft coding: ${kind}`, size);
}

/** Surface analysis chart symbols. kind: fronts | pressure */
export function surfaceSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#0d1b2a"/>`;
  if (kind === 'fronts') {
    s += txt(120, 16, 'Front symbols', 10, '#8fb8de', 'middle', '700');
    s += `<line x1="20" y1="40" x2="100" y2="40" stroke="#1d5fb4" stroke-width="2.5"/>`;
    for (const x of [30, 50, 70, 90]) s += `<path d="M${x} 40 L${x + 8} 34 L${x + 8} 46 Z" fill="#1d5fb4"/>`;
    s += txt(110, 44, 'Cold', 10, '#eef2f6');
    s += `<line x1="20" y1="70" x2="100" y2="70" stroke="#c8102e" stroke-width="2.5"/>`;
    for (const x of [30, 50, 70, 90]) s += `<circle cx="${x + 5}" cy="66" r="5" fill="#c8102e"/>`;
    s += txt(110, 74, 'Warm', 10, '#eef2f6');
    s += `<line x1="20" y1="100" x2="100" y2="100" stroke="#7a2a8a" stroke-width="2.5"/>`;
    for (const x of [30, 70]) { s += `<path d="M${x} 100 L${x + 8} 94 L${x + 8} 106 Z" fill="#7a2a8a"/>`; s += `<circle cx="${x + 20}" cy="96" r="5" fill="#7a2a8a"/>`; }
    s += txt(110, 104, 'Occluded', 10, '#eef2f6');
    s += `<line x1="20" y1="130" x2="100" y2="130" stroke="#888" stroke-width="2.5"/>`;
    s += `<path d="M30 130 L38 124 L38 136 Z" fill="#1d5fb4"/><circle cx="55" cy="126" r="5" fill="#c8102e"/><path d="M70 130 L78 124 L78 136 Z" fill="#1d5fb4"/><circle cx="95" cy="126" r="5" fill="#c8102e"/>`;
    s += txt(140, 134, 'Stationary', 10, '#eef2f6');
  } else {
    s += txt(120, 16, 'Pressure centers & isobars', 10, '#8fb8de', 'middle', '700');
    s += `<circle cx="80" cy="80" r="40" fill="none" stroke="#9aa5b0" stroke-width="1"/><circle cx="80" cy="80" r="25" fill="none" stroke="#9aa5b0" stroke-width="1"/>`;
    s += txt(80, 84, 'H', 18, '#20def2', 'middle', '700');
    s += `<circle cx="170" cy="105" r="38" fill="none" stroke="#9aa5b0" stroke-width="1"/><circle cx="170" cy="105" r="22" fill="none" stroke="#9aa5b0" stroke-width="1"/><circle cx="170" cy="105" r="10" fill="none" stroke="#9aa5b0" stroke-width="1"/>`;
    s += txt(170, 109, 'L', 18, '#c8102e', 'middle', '700');
    s += txt(120, 150, 'Tighter isobars = stronger wind', 9, '#cdd6df', 'middle');
  }
  return svg('0 0 240 170', s, `Surface chart: ${kind}`, size);
}

/** Prog chart basics. kind: purpose | panels | ifr */
export function progSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#0d1b2a"/>`;
  if (kind === 'purpose') {
    s += txt(120, 16, 'Prog chart: the future, snapshot by snapshot', 9, '#8fb8de', 'middle', '700');
    const ys = [50, 90, 130];
    const labels = ['NOW (analysis)', '+12/24 h', '+36/48 h'];
    ys.forEach((y, i) => {
      s += `<rect x="20" y="${y - 14}" width="200" height="28" fill="#15304a" stroke="#3a5d7a"/>`;
      s += txt(30, y + 4, labels[i], 10, '#eef2f6');
      s += `<path d="M150 ${y} L190 ${y - 24 + i * 8}" stroke="#ffd84a" stroke-width="2"/>`;
    });
  } else if (kind === 'panels') {
    s += `<rect x="10" y="30" width="105" height="120" fill="#15304a" stroke="#3a5d7a"/><rect x="125" y="30" width="105" height="120" fill="#15304a" stroke="#3a5d7a"/>`;
    s += txt(62, 46, 'Sig. weather', 10, '#20def2', 'middle', '700');
    s += txt(62, 64, 'precip, IFR', 9, '#eef2f6', 'middle');
    s += txt(62, 78, 'turbulence', 9, '#eef2f6', 'middle');
    s += `<rect x="30" y="90" width="20" height="40" fill="#1d5fb4" fill-opacity="0.4"/>`;
    s += txt(177, 46, 'Pressure/fronts', 10, '#ffd84a', 'middle', '700');
    s += txt(177, 64, 'H / L, isobars', 9, '#eef2f6', 'middle');
    s += `<circle cx="160" cy="100" r="18" fill="none" stroke="#9aa5b0"/><text x="160" y="104" font-size="14" fill="#20def2" text-anchor="middle">H</text>`;
    s += `<circle cx="200" cy="120" r="16" fill="none" stroke="#9aa5b0"/><text x="200" y="124" font-size="14" fill="#c8102e" text-anchor="middle">L</text>`;
  } else {
    s += txt(120, 16, 'Low-level sig wx prog: IFR hatching', 9, '#8fb8de', 'middle', '700');
    s += `<rect x="20" y="40" width="200" height="100" fill="#15304a" stroke="#3a5d7a"/>`;
    for (let x = 30; x < 110; x += 10) for (let y = 55; y < 115; y += 10) s += `<line x1="${x}" y1="${y}" x2="${x + 6}" y2="${y + 6}" stroke="#c8102e" stroke-width="1"/>`;
    s += txt(68, 130, 'IFR area', 9, '#c8102e', 'middle', '700');
    s += `<rect x="140" y="55" width="60" height="50" fill="#1d5fb4" fill-opacity="0.3" stroke="#1d5fb4"/>`;
    s += txt(170, 130, 'MVFR area', 9, '#1d5fb4', 'middle', '700');
  }
  return svg('0 0 240 170', s, `Prog chart: ${kind}`, size);
}

/** GFA tool. kind: overview | layers */
export function gfaSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#0d1b2a"/>`;
  if (kind === 'overview') {
    s += txt(120, 18, 'aviationweather.gov/gfa', 11, '#20def2', 'middle', '700');
    s += `<rect x="20" y="32" width="200" height="110" fill="#15304a" stroke="#3a5d7a"/>`;
    s += txt(120, 60, 'Surface \u2192 FL480', 10, '#eef2f6', 'middle');
    s += txt(120, 78, '1-hour resolution', 10, '#eef2f6', 'middle');
    s += txt(120, 96, 'replaced the text Area Forecast (FA)', 9, '#cdd6df', 'middle');
    s += `<rect x="30" y="112" width="180" height="18" fill="#0d1b2a" stroke="#3a5d7a"/>`;
    for (let i = 0; i < 9; i++) s += `<line x1="${35 + i * 20}" y1="112" x2="${35 + i * 20}" y2="130" stroke="#3a5d7a"/>`;
    s += txt(120, 150, 'time slider (hours ahead/behind)', 8, '#8fb8de', 'middle');
  } else {
    const layers = ['Ceiling & Vis', 'Clouds', 'Precip/WX', 'T-storms', 'Winds', 'Turbulence', 'Icing'];
    layers.forEach((l, i) => {
      s += `<rect x="20" y="${18 + i * 20}" width="200" height="16" fill="#15304a" stroke="#3a5d7a"/>`;
      s += txt(30, 30 + i * 20, l, 9, '#eef2f6');
    });
    s += txt(120, 163, 'Winds/Turb/Icing need an altitude; rest are flat', 8, '#8fb8de', 'middle');
  }
  return svg('0 0 240 170', s, `GFA: ${kind}`, size);
}

export function sceneHtml(scene, size) {
  if (scene.pirep) return pirepSvg(scene.pirep, size);
  if (scene.advisory) return advisorySvg(scene.advisory, size);
  if (scene.winds) return windsAloftSvg(scene.winds, size);
  if (scene.surface) return surfaceSvg(scene.surface, size);
  if (scene.prog) return progSvg(scene.prog, size);
  if (scene.gfa) return gfaSvg(scene.gfa, size);
  return '';
}
