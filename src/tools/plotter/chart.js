// A FICTIONAL sectional-style chart at 1:500,000, drawn as SVG markup.
// Every name, frequency, elevation and position here is made up for
// training. NOT FOR NAVIGATION.
//
// Projection: a simple equirectangular grid around 38 deg 30 min N, so
// meridians are vertical and parallels horizontal. A real sectional's
// Lambert meridians converge by about 1 degree across a chart this wide;
// drawing them parallel keeps every reading consistent and the geometry
// easy to check. Units are millimeters on paper (1 NM = 3.704 mm at 1:500,000).

import { mmPerMile, SECTIONAL_SCALE, rad } from './geometry.js';

export const CHART = {
  latN: 39, latS: 38,
  lonW: -(101 + 40 / 60), lonE: -100,
  lat0: 38.5,
  scale: SECTIONAL_SCALE,
  variation: { deg: 6, dir: 'W' }
};

const NM_MM = mmPerMile('nm', SECTIONAL_SCALE); // 3.704 mm per minute of latitude

export function project(lat, lon) {
  return {
    x: (lon - CHART.lonW) * 60 * Math.cos(rad(CHART.lat0)) * NM_MM,
    y: (CHART.latN - lat) * 60 * NM_MM
  };
}

export function unproject(p) {
  return {
    lat: CHART.latN - p.y / (60 * NM_MM),
    lon: CHART.lonW + p.x / (60 * Math.cos(rad(CHART.lat0)) * NM_MM)
  };
}

export const WIDTH = project(CHART.latS, CHART.lonE).x;   // ~289.9 mm
export const HEIGHT = project(CHART.latS, CHART.lonE).y;  // ~222.2 mm

// Lat/long lines every 30 minutes, like a real sectional.
export const MERIDIAN_LONS = [-101.5, -101, -100.5];
export const PARALLEL_LATS = [38.5];
export const MERIDIANS = MERIDIAN_LONS.map((lon) => project(CHART.lat0, lon).x);
export const PARALLELS = PARALLEL_LATS.map((lat) => project(lat, CHART.lonW).y);
// Edges count too when the center hole sits on them.
export const ALL_MERIDIANS = [0, ...MERIDIANS, WIDTH];
export const ALL_PARALLELS = [0, ...PARALLELS, HEIGHT];

const dm = (d, m) => d + m / 60;

// kind: 'hard' (1500-8069 ft hard runway), 'large' (over 8069 ft: runway
// pattern only), 'soft' (other than hard surfaced), 'private', 'seaplane', 'heliport'.
export const AIRPORTS = [
  { id: 'PHR', name: 'Port Halden Rgnl', short: 'Port Halden', lat: dm(38, 38.4), lon: -dm(100, 36.6), towered: true, kind: 'large', fuel: true, beacon: true,
    runways: [[-20, 9.4], [70, 6.5]], info: ['CT 119.35 ATIS 127.15', '1120 L 92 122.95'], airspace: 'C' },
  { id: 'CGP', name: 'Cedar Gap', short: 'Cedar Gap', lat: dm(38, 19.6), lon: -dm(101, 18.6), towered: true, kind: 'hard', fuel: true, beacon: true,
    runways: [[170, 0]], info: ['CT 118.45', '1240 L 55 122.95'], airspace: 'D' },
  { id: 'MLB', name: 'Millbrook', short: 'Millbrook', lat: dm(38, 46.5), lon: -dm(101, 22.5), towered: false, kind: 'hard', fuel: true, beacon: true,
    runways: [[30, 0]], info: ['CTAF 122.7', '980 L 46 122.7'], airspace: 'E' },
  { id: 'LKS', name: 'Larkspur', short: 'Larkspur', lat: dm(38, 8.7), lon: -dm(100, 58.2), towered: false, kind: 'soft', fuel: false, beacon: false,
    runways: [], info: ['CTAF 122.9', '1310 - 28'] },
  { id: 'FNW', name: 'Fenwick Muni', short: 'Fenwick', lat: dm(38, 11.4), lon: -dm(100, 15.6), towered: false, kind: 'hard', fuel: false, beacon: true,
    runways: [[120, 0]], info: ['CTAF 123.05', '1405 L 41 123.05'], airspace: 'E700' },
  { id: 'TLD', name: 'Tolland (Pvt)', short: 'Tolland', lat: dm(38, 31.6), lon: -dm(101, 4.8), towered: false, kind: 'private', fuel: false, beacon: false,
    runways: [], info: ['1180'] },
  { id: 'BTC', name: 'Bitter Creek', short: 'Bitter Creek', lat: dm(38, 51.9), lon: -dm(100, 14.2), towered: false, kind: 'hard', fuel: true, beacon: false,
    runways: [[80, 0]], info: ['CTAF 122.8', '1060 L 38 122.8'] },
  { id: 'AVL', name: 'Avery Lake SPB', short: 'Avery Lake', lat: dm(38, 22.2), lon: -dm(100, 39.4), towered: false, kind: 'seaplane', fuel: false, beacon: false,
    runways: [], info: ['CTAF 122.9', '1195 - 30'] },
  { id: 'HMH', name: 'Halden Medical (Heliport)', short: 'Halden Medical', lat: dm(38, 34.9), lon: -dm(100, 30.4), towered: false, kind: 'heliport', fuel: false, beacon: false,
    runways: [], info: [] }
].map((a) => ({ ...a, ...project(a.lat, a.lon) }));

export const airportById = (id) => AIRPORTS.find((a) => a.id === id);

// Airports a test may route between (landing places with a clear center).
export const ROUTE_AIRPORTS = ['PHR', 'CGP', 'MLB', 'LKS', 'FNW', 'TLD', 'BTC', 'AVL'];

export const VORS = [
  { id: 'KTL', name: 'KESTREL', freq: '113.65', lat: dm(38, 45.2), lon: -dm(100, 55.1), roseR: 26 },
  { id: 'GRN', name: 'GRANITE', freq: '116.25', lat: dm(38, 18.9), lon: -dm(100, 22.4), roseR: 20 }
].map((v) => ({ ...v, ...project(v.lat, v.lon) }));

export const TOWER = { lat: dm(38, 9.9), lon: -dm(101, 30.1), msl: 2449, agl: 1069, lighted: true };
Object.assign(TOWER, project(TOWER.lat, TOWER.lon));

export const TOWNS = [
  { name: 'PORT HALDEN', lat: dm(38, 36.1), lon: -dm(100, 33.2), r: 7 },
  { name: 'Cedar Gap', lat: dm(38, 21.4), lon: -dm(101, 15.0), r: 3.5 },
  { name: 'Millbrook', lat: dm(38, 44.6), lon: -dm(101, 19.0), r: 3 },
  { name: 'Fenwick', lat: dm(38, 13.0), lon: -dm(100, 12.6), r: 3 },
  { name: 'Orrin', lat: dm(38, 56.0), lon: -dm(101, 2.0), r: 1.6 },
  { name: 'Dunmore', lat: dm(38, 4.0), lon: -dm(100, 34.0), r: 1.6 },
  { name: 'Hollis', lat: dm(38, 27.0), lon: -dm(100, 8.0), r: 1.6 }
].map((t) => ({ ...t, ...project(t.lat, t.lon) }));

// The isogonic line: 6 degrees west across this whole fictional chart.
export const ISOGONIC = { label: '6°W', from: project(38.98, -101.12), to: project(38.02, -101.42) };

// Maximum elevation figures (thousands and hundreds of feet MSL) per 30-minute quadrangle.
export const MEFS = [
  { lat: 38.75, lon: -101.58, v: [3, 5] }, { lat: 38.75, lon: -101.25, v: [3, 2] },
  { lat: 38.75, lon: -100.75, v: [2, 9] }, { lat: 38.75, lon: -100.25, v: [2, 7] },
  { lat: 38.25, lon: -101.58, v: [3, 6] }, { lat: 38.25, lon: -101.25, v: [3, 4] },
  { lat: 38.25, lon: -100.75, v: [3, 1] }, { lat: 38.25, lon: -100.25, v: [3, 0] }
].map((m) => ({ ...m, ...project(m.lat, m.lon) }));

export const COLORS = {
  paper: '#f4f1e6', water: '#bcd9ee', waterLine: '#3d86c6', town: '#f2d36b', townLine: '#c9a12f',
  road: '#7a6a5a', blue: '#1d5fb4', magenta: '#a3277f', grid: '#4b4b4b', black: '#1b1b1b'
};

const f = (n) => Number(n.toFixed(2));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- symbols (shared with the symbol drill) ----------

/** Airport symbol markup centered at 0,0 (units mm). */
export function airportSymbol(a, r = 2.6) {
  const c = a.towered ? COLORS.blue : COLORS.magenta;
  let s = '';
  const ticks = () => [0, 90, 180, 270].map((d) => {
    const x1 = Math.cos(rad(d)) * r, y1 = Math.sin(rad(d)) * r;
    const x2 = Math.cos(rad(d)) * (r + 1.1), y2 = Math.sin(rad(d)) * (r + 1.1);
    return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="0.7"/>`;
  }).join('');
  if (a.kind === 'large') {
    for (const [hdg, len] of a.runways) {
      const L = len * 0.75;
      s += `<rect x="${f(-L / 2)}" y="-0.75" width="${f(L)}" height="1.5" fill="none" stroke="${c}" stroke-width="0.45" transform="rotate(${hdg - 90})"/>`;
    }
  } else if (a.kind === 'hard') {
    s += `<circle r="${r}" fill="${c}"/>`;
    for (const [hdg] of a.runways) s += `<rect x="${f(-r * 0.8)}" y="-0.35" width="${f(r * 1.6)}" height="0.7" fill="#fff" transform="rotate(${hdg - 90})"/>`;
    if (a.fuel) s += ticks();
  } else if (a.kind === 'soft') {
    s += `<circle r="${r * 0.8}" fill="none" stroke="${c}" stroke-width="0.6"/>`;
    if (a.fuel) s += ticks();
  } else if (a.kind === 'private') {
    s += `<circle r="${r * 0.9}" fill="none" stroke="${c}" stroke-width="0.5"/><text y="1.05" font-size="3" text-anchor="middle" fill="${c}" font-weight="700">R</text>`;
  } else if (a.kind === 'heliport') {
    s += `<circle r="${r * 0.9}" fill="none" stroke="${c}" stroke-width="0.5"/><text y="1.05" font-size="3" text-anchor="middle" fill="${c}" font-weight="700">H</text>`;
  } else if (a.kind === 'seaplane') {
    s += `<g stroke="${c}" stroke-width="0.5" fill="none"><circle cy="-1.8" r="0.6"/><line x1="0" y1="-1.2" x2="0" y2="1.9"/><line x1="-1.1" y1="-0.6" x2="1.1" y2="-0.6"/><path d="M-1.9 0.6 Q-1.6 2.2 0 1.9 Q1.6 2.2 1.9 0.6"/></g>`;
  }
  if (a.beacon) s += `<path d="${starPath(0, -r - 2.3, 1.2)}" fill="${c}"/>`;
  return s;
}

function starPath(cx, cy, R) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? R * 0.42 : R;
    const a = rad(-90 + i * 36);
    pts.push(`${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}`);
  }
  return 'M' + pts.join(' L') + 'Z';
}

/** Obstruction symbol (base at 0,0). tall = 1000 ft AGL or higher. */
export function obstructionSymbol({ tall = false, lighted = false } = {}) {
  const h = tall ? 6 : 3.6;
  let s = `<g stroke="${COLORS.black}" stroke-width="0.45" fill="none">`;
  if (tall) s += `<path d="M-1.8 0 L0 ${-h} L1.8 0"/><path d="M-1.1 ${f(-h * 0.45)} L0 ${f(-h * 0.85)} L1.1 ${f(-h * 0.45)}"/>`;
  else s += `<path d="M-1.4 0 L0 ${-h} L1.4 0"/>`;
  s += '</g>';
  s += `<circle r="0.45" fill="${COLORS.black}"/>`;
  if (lighted) {
    s += `<g stroke="${COLORS.black}" stroke-width="0.3">` +
      `<line x1="-0.9" y1="${-h - 0.6}" x2="-1.8" y2="${-h - 1.4}"/><line x1="0" y1="${-h - 0.8}" x2="0" y2="${-h - 2}"/><line x1="0.9" y1="${-h - 0.6}" x2="1.8" y2="${-h - 1.4}"/></g>`;
  }
  return s;
}

/** VOR symbol: a hexagon with a dot. */
export function vorSymbol(size = 2.2) {
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = rad(i * 60); pts.push(`${f(Math.cos(a) * size)},${f(Math.sin(a) * size)}`); }
  return `<polygon points="${pts.join(' ')}" fill="none" stroke="${COLORS.blue}" stroke-width="0.45"/><circle r="0.45" fill="${COLORS.blue}"/>`;
}

/** Compass rose oriented to magnetic north (true north + west variation turns it counterclockwise). */
export function compassRose(r, variationDeg, dir) {
  const v = dir === 'W' ? -Math.abs(variationDeg) : Math.abs(variationDeg);
  let s = `<g transform="rotate(${v})" stroke="${COLORS.blue}" fill="${COLORS.blue}"><circle r="${r}" fill="none" stroke-width="0.3"/>`;
  for (let d = 0; d < 360; d += 5) {
    const len = d % 30 === 0 ? 2.4 : d % 10 === 0 ? 1.5 : 0.8;
    const a = rad(d - 90);
    s += `<line x1="${f(Math.cos(a) * r)}" y1="${f(Math.sin(a) * r)}" x2="${f(Math.cos(a) * (r - len))}" y2="${f(Math.sin(a) * (r - len))}" stroke-width="0.25"/>`;
    if (d % 30 === 0) {
      const lr = r - 4;
      s += `<text x="${f(Math.cos(a) * lr)}" y="${f(Math.sin(a) * lr + 0.8)}" font-size="2.1" text-anchor="middle" stroke="none" transform="rotate(${d} ${f(Math.cos(a) * lr)} ${f(Math.sin(a) * lr)})">${d === 0 ? 'N' : String(d / 10)}</text>`;
    }
  }
  s += `<path d="M0 ${-r} L-1 ${-r + 3.2} L1 ${-r + 3.2}Z" stroke="none"/></g>`;
  return s;
}

/** Airspace boundary markup (circle of radius r mm). */
export function airspaceRing(cls, r) {
  switch (cls) {
    case 'B': return `<circle r="${r}" fill="none" stroke="${COLORS.blue}" stroke-width="0.9"/>`;
    case 'C': return `<circle r="${r}" fill="none" stroke="${COLORS.magenta}" stroke-width="0.9"/>`;
    case 'D': return `<circle r="${r}" fill="none" stroke="${COLORS.blue}" stroke-width="0.5" stroke-dasharray="2.2 1.2"/>`;
    case 'E': return `<circle r="${r}" fill="none" stroke="${COLORS.magenta}" stroke-width="0.5" stroke-dasharray="2.2 1.2"/>`;
    case 'E700': return `<circle r="${f(r - 1.6)}" fill="none" stroke="${COLORS.magenta}" stroke-opacity="0.28" stroke-width="3.2"/>`;
    case 'E1200': return `<circle r="${f(r - 1.6)}" fill="none" stroke="${COLORS.blue}" stroke-opacity="0.25" stroke-width="3.2"/>`;
    default: return '';
  }
}

// ---------- the chart ----------

function gridAndTicks() {
  let s = `<g stroke="${COLORS.grid}" fill="none">`;
  for (const x of MERIDIANS) s += `<line x1="${f(x)}" y1="0" x2="${f(x)}" y2="${f(HEIGHT)}" stroke-width="0.3"/>`;
  for (const y of PARALLELS) s += `<line x1="0" y1="${f(y)}" x2="${f(WIDTH)}" y2="${f(y)}" stroke-width="0.3"/>`;
  s += `<rect x="0" y="0" width="${f(WIDTH)}" height="${f(HEIGHT)}" stroke-width="0.5"/>`;
  // Minute ticks: along meridians for latitude, along parallels for longitude.
  for (const x of ALL_MERIDIANS) {
    for (let m = 1; m < 60; m++) {
      const y = m * NM_MM, len = m % 10 === 0 ? 2.4 : m % 5 === 0 ? 1.6 : 0.9;
      const x1 = x === 0 ? x : x - len / 2, x2 = x === WIDTH ? x : x + len / 2;
      s += `<line x1="${f(x === WIDTH ? x - len : x1)}" y1="${f(y)}" x2="${f(x === 0 ? x + len : x2)}" y2="${f(y)}" stroke-width="0.2"/>`;
    }
  }
  const lonStep = NM_MM * Math.cos(rad(CHART.lat0));
  for (const y of ALL_PARALLELS) {
    for (let m = 1; m < 100; m++) {
      const x = m * lonStep; if (x >= WIDTH - 0.1) break;
      const minute = (m + 20) % 60; // chart starts at 101 deg 40 min W
      const len = minute % 10 === 0 ? 2.4 : minute % 5 === 0 ? 1.6 : 0.9;
      const y1 = y === 0 ? 0 : y === HEIGHT ? y - len : y - len / 2;
      s += `<line x1="${f(x)}" y1="${f(y1)}" x2="${f(x)}" y2="${f(y1 + len)}" stroke-width="0.2"/>`;
    }
  }
  s += '</g>';
  // Labels
  s += `<g font-size="2.6" fill="${COLORS.grid}">`;
  const lonLabel = (lon) => { const a = Math.abs(lon); const d = Math.floor(a + 1e-9); const m = Math.round((a - d) * 60); return `${d}°${String(m).padStart(2, '0')}'W`; };
  for (let i = 0; i < MERIDIANS.length; i++) s += `<text x="${f(MERIDIANS[i] + 0.8)}" y="${f(PARALLELS[0] - 1)}">${lonLabel(MERIDIAN_LONS[i])}</text>`;
  s += `<text x="${f(MERIDIANS[1] + 0.8)}" y="${f(PARALLELS[0] + 3.4)}">38°30'N</text>`;
  s += `<text x="1" y="-1.5">39°00'N  ${lonLabel(CHART.lonW)}</text><text x="${f(WIDTH)}" y="${f(HEIGHT + 3.4)}" text-anchor="end">38°00'N  100°00'W</text>`;
  s += '</g>';
  return s;
}

function terrain() {
  const t = (lat, lon) => { const p = project(lat, lon); return `${f(p.x)} ${f(p.y)}`; };
  let s = '';
  // Avery Lake
  s += `<path d="M${t(38.392, -100.668)} C${t(38.405, -100.64)} ${t(38.395, -100.6)} ${t(38.38, -100.6)} S${t(38.352, -100.63)} ${t(38.36, -100.66)} Z" fill="${COLORS.water}" stroke="${COLORS.waterLine}" stroke-width="0.3"/>`;
  s += `<text x="${f(project(38.352, -100.66).x)}" y="${f(project(38.352, -100.66).y + 3.2)}" font-size="2.2" font-style="italic" fill="${COLORS.waterLine}">Avery Lake</text>`;
  // Wren River, flowing from the northwest to the southeast through the lake
  s += `<path d="M${t(38.99, -101.55)} C${t(38.85, -101.4)} ${t(38.7, -101.1)} ${t(38.6, -100.95)} S${t(38.42, -100.75)} ${t(38.392, -100.668)} M${t(38.36, -100.6)} C${t(38.3, -100.5)} ${t(38.2, -100.35)} ${t(38.0, -100.3)}" fill="none" stroke="${COLORS.waterLine}" stroke-width="0.45"/>`;
  s += `<text font-size="2.3" font-style="italic" fill="${COLORS.waterLine}" x="${f(project(38.72, -101.18).x)}" y="${f(project(38.72, -101.18).y)}" transform="rotate(32 ${f(project(38.72, -101.18).x)} ${f(project(38.72, -101.18).y)})">Wren River</text>`;
  // Roads between towns, and a divided highway east-west
  const road = (pts, w = 0.35) => `<path d="M${pts.map(([la, lo]) => t(la, lo)).join(' L')}" fill="none" stroke="${COLORS.road}" stroke-width="${w}"/>`;
  s += road([[38.74, -101.66], [38.745, -101.32], [38.62, -100.9], [38.602, -100.553], [38.6, -100.0]], 0.6);
  s += road([[38.357, -101.25], [38.53, -101.08], [38.7433, -101.3167]]);
  s += road([[38.357, -101.25], [38.217, -100.21], [38.0, -100.18]]);
  s += road([[38.602, -100.553], [38.45, -100.13], [38.217, -100.21]]);
  s += road([[38.933, -101.033], [38.602, -100.553]]);
  s += road([[38.067, -100.567], [38.357, -101.25]]);
  // Railroad
  s += `<path d="M${t(38.0, -101.0)} L${t(38.6, -100.553)} L${t(39.0, -100.4)}" fill="none" stroke="${COLORS.black}" stroke-width="0.3" stroke-dasharray="0.3 1.2"/>`;
  // Towns
  for (const tw of TOWNS) {
    if (tw.r > 2) s += `<ellipse cx="${f(tw.x)}" cy="${f(tw.y)}" rx="${tw.r}" ry="${f(tw.r * 0.75)}" fill="${COLORS.town}" stroke="${COLORS.townLine}" stroke-width="0.25"/>`;
    else s += `<circle cx="${f(tw.x)}" cy="${f(tw.y)}" r="0.8" fill="${COLORS.black}"/>`;
    s += `<text x="${f(tw.x + tw.r + 0.6)}" y="${f(tw.y + tw.r + 1.5)}" font-size="${tw.r > 5 ? 3 : 2.3}" fill="${COLORS.black}">${esc(tw.name)}</text>`;
  }
  return s;
}

function airspace() {
  const nm = (n) => n * NM_MM;
  let s = '';
  for (const a of AIRPORTS) {
    if (!a.airspace) continue;
    s += `<g transform="translate(${f(a.x)} ${f(a.y)})" class="airspace airspace-${a.airspace}">`;
    if (a.airspace === 'C') {
      s += airspaceRing('C', nm(5)) + airspaceRing('C', nm(10));
      s += `<g font-size="2.6" fill="${COLORS.magenta}" font-weight="700" text-anchor="middle"><text x="${f(nm(3.4))}" y="${f(-nm(2.6))}">51</text><line x1="${f(nm(3.4) - 2)}" x2="${f(nm(3.4) + 2)}" y1="${f(-nm(2.6) + 0.8)}" y2="${f(-nm(2.6) + 0.8)}" stroke="${COLORS.magenta}" stroke-width="0.3"/><text x="${f(nm(3.4))}" y="${f(-nm(2.6) + 3.4)}">SFC</text>`;
      s += `<text x="${f(-nm(7.6))}" y="${f(nm(4.2))}">51</text><line x1="${f(-nm(7.6) - 2)}" x2="${f(-nm(7.6) + 2)}" y1="${f(nm(4.2) + 0.8)}" y2="${f(nm(4.2) + 0.8)}" stroke="${COLORS.magenta}" stroke-width="0.3"/><text x="${f(-nm(7.6))}" y="${f(nm(4.2) + 3.4)}">23</text></g>`;
    } else if (a.airspace === 'D') {
      s += airspaceRing('D', nm(4.4));
      s += `<g transform="translate(${f(nm(2.8))} ${f(nm(3.2))})"><rect x="-2.4" y="-2.6" width="4.8" height="3.6" fill="none" stroke="${COLORS.blue}" stroke-width="0.3" stroke-dasharray="0.8 0.5"/><text y="0.4" font-size="2.6" text-anchor="middle" fill="${COLORS.blue}" font-weight="700">37</text></g>`;
    } else if (a.airspace === 'E') {
      s += airspaceRing('E', nm(4.2));
    } else if (a.airspace === 'E700') {
      s += airspaceRing('E700', nm(7));
    }
    s += '</g>';
  }
  return s;
}

function navaids() {
  let s = '';
  for (const v of VORS) {
    s += `<g transform="translate(${f(v.x)} ${f(v.y)})" class="vor">` + compassRose(v.roseR, CHART.variation.deg, CHART.variation.dir) + vorSymbol() + '</g>';
    s += `<g transform="translate(${f(v.x + v.roseR * 0.45)} ${f(v.y + v.roseR + 4)})"><rect x="-1" y="-3.2" width="24" height="7.4" fill="${COLORS.paper}" stroke="${COLORS.blue}" stroke-width="0.35"/>` +
      `<text font-size="2.4" fill="${COLORS.blue}" font-weight="700" x="0.6" y="-0.6">${v.name} ${v.freq}</text><text font-size="2.4" fill="${COLORS.blue}" x="0.6" y="2.6">${v.id} (fictional)</text></g>`;
  }
  return s;
}

function airports() {
  let s = '';
  for (const a of AIRPORTS) {
    const c = a.towered ? COLORS.blue : COLORS.magenta;
    s += `<g transform="translate(${f(a.x)} ${f(a.y)})" class="airport" data-id="${a.id}">${airportSymbol(a)}</g>`;
    const lines = [a.name.toUpperCase(), ...a.info];
    const lx = a.x + 4.2, ly = a.y - 1.2;
    s += `<text font-size="2.3" fill="${c}" x="${f(lx)}" y="${f(ly)}">` +
      lines.map((l, i) => `<tspan x="${f(lx)}" dy="${i ? 2.6 : 0}"${i ? '' : ' font-weight="700"'}>${esc(l)}</tspan>`).join('') + '</text>';
  }
  return s;
}

function obstructions() {
  const tw = TOWER;
  return `<g transform="translate(${f(tw.x)} ${f(tw.y)})" class="obstruction">${obstructionSymbol({ tall: tw.agl >= 1000, lighted: tw.lighted })}` +
    `<text x="2.2" y="-2.5" font-size="2.6" font-weight="700" fill="${COLORS.black}">${tw.msl}</text><text x="2.2" y="0.6" font-size="2.4" fill="${COLORS.black}">(${tw.agl})</text></g>`;
}

function marginalia() {
  let s = '';
  for (const m of MEFS) s += `<text x="${f(m.x)}" y="${f(m.y)}" font-size="7" font-weight="700" fill="${COLORS.blue}" fill-opacity="0.55" text-anchor="middle">${m.v[0]}<tspan font-size="4.5" dy="-2.4">${m.v[1]}</tspan></text>`;
  const iso = ISOGONIC;
  s += `<line x1="${f(iso.from.x)}" y1="${f(iso.from.y)}" x2="${f(iso.to.x)}" y2="${f(iso.to.y)}" stroke="${COLORS.magenta}" stroke-width="0.45" stroke-dasharray="3 1.6" class="isogonic"/>`;
  const mx = (iso.from.x + iso.to.x) / 2, my = (iso.from.y + iso.to.y) / 2;
  s += `<text x="${f(mx + 1.5)}" y="${f(my)}" font-size="3.2" font-weight="700" fill="${COLORS.magenta}">${iso.label}</text>`;
  s += `<text x="${f(WIDTH / 2)}" y="${f(HEIGHT - 6)}" font-size="6.5" font-weight="800" fill="#b01c1c" fill-opacity="0.7" text-anchor="middle" letter-spacing="1" class="nfn">NOT FOR NAVIGATION</text>`;
  s += `<text x="${f(WIDTH / 2)}" y="${f(HEIGHT - 2)}" font-size="2.4" fill="#b01c1c" text-anchor="middle">Fictional training chart, sectional scale 1:500,000. All names, frequencies and data are made up.</text>`;
  return s;
}

/** The whole chart as SVG markup (no outer <svg>). */
export function chartSvg() {
  return `<rect x="-12" y="-8" width="${f(WIDTH + 24)}" height="${f(HEIGHT + 22)}" fill="#e9e4d4"/>` +
    `<rect x="0" y="0" width="${f(WIDTH)}" height="${f(HEIGHT)}" fill="${COLORS.paper}"/>` +
    terrain() + marginalia() + airspace() + navaids() + gridAndTicks() + obstructions() + airports();
}

export const VIEWBOX = [-12, -8, f(WIDTH + 24), f(HEIGHT + 22)];
