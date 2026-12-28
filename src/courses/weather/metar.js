// METAR and TAF: build fictional reports and decode their parts. Pure.
// Formats follow AC 00-45 (Aviation Weather Services). The station id XMLB
// and every report here are made up.

export const STATION = 'XMLB';
const pad = (n, w = 2) => String(n).padStart(w, '0');
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

export const WX = {
  '-RA': 'Light rain', RA: 'Moderate rain', '+RA': 'Heavy rain', '-SN': 'Light snow', SN: 'Moderate snow',
  BR: 'Mist', FG: 'Fog', HZ: 'Haze', '+TSRA': 'Thunderstorm with heavy rain', TSRA: 'Thunderstorm with moderate rain',
  '-DZ': 'Light drizzle', VCSH: 'Showers in the vicinity', FZRA: 'Freezing rain'
};
export const COVER = { SKC: 'Sky clear', CLR: 'Clear (automated, nothing below 12,000 ft)', FEW: 'Few', SCT: 'Scattered', BKN: 'Broken', OVC: 'Overcast', VV: 'Vertical visibility (sky hidden)' };
export const OKTAS = { FEW: '1/8 to 2/8 of the sky', SCT: '3/8 to 4/8', BKN: '5/8 to 7/8', OVC: '8/8 (all of it)' };

/** "BKN035" -> {cover:'BKN', feet:3500}; "CLR" -> {cover:'CLR', feet:null} */
export function parseLayer(tok) {
  const m = /^(FEW|SCT|BKN|OVC|VV)(\d{3})(CB|TCU)?$/.exec(tok);
  if (m) return { cover: m[1], feet: Number(m[2]) * 100, cb: m[3] || null };
  if (tok === 'CLR' || tok === 'SKC') return { cover: tok, feet: null };
  return null;
}
/** Ceiling: the lowest broken or overcast layer, or vertical visibility; null if none. */
export function ceiling(layers) {
  const c = layers.filter((l) => ['BKN', 'OVC', 'VV'].includes(l.cover)).map((l) => l.feet);
  return c.length ? Math.min(...c) : null;
}
/** Visibility token -> statute miles. "1/2SM" -> 0.5, "1 1/2SM" handled as two tokens joined, "P6SM" -> 6+ (returns 7). */
export function parseVis(tok) {
  const t = tok.replace(/SM$/, '');
  if (t.startsWith('P')) return Number(t.slice(1)) + 1;
  if (t.includes(' ')) { const [w, fr] = t.split(' '); return Number(w) + parseVis(fr + 'SM'); }
  if (t.includes('/')) { const [a, b] = t.split('/').map(Number); return a / b; }
  return Number(t);
}
/** "M05" -> -5 */
export const parseTemp = (t) => (t.startsWith('M') ? -Number(t.slice(1)) : Number(t));
/** "27015G25KT" -> {dir:270, speed:15, gust:25}; "VRB04KT" -> {dir:'VRB'}; "00000KT" -> calm */
export function parseWind(tok) {
  const m = /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT$/.exec(tok);
  if (!m) return null;
  return { dir: m[1] === 'VRB' ? 'VRB' : Number(m[1]), speed: Number(m[2]), gust: m[3] ? Number(m[3]) : null, calm: m[1] === '000' && Number(m[2]) === 0 };
}
/** Flight category from ceiling (ft) and visibility (SM), as in AC 00-45. */
export function flightCategory(ceil, vis) {
  const c = ceil === null ? Infinity : ceil;
  if (c < 500 || vis < 1) return 'LIFR';
  if (c < 1000 || vis < 3) return 'IFR';
  if (c <= 3000 || vis <= 5) return 'MVFR';
  return 'VFR';
}

export function windText(w) {
  if (w.calm) return 'Calm';
  if (w.dir === 'VRB') return `Variable at ${w.speed} knots`;
  return `From ${pad(w.dir, 3)}° at ${w.speed} knots${w.gust ? `, gusts ${w.gust}` : ''}`;
}
export function visText(v) {
  if (v > 6) return 'More than 6 statute miles';
  const whole = Math.floor(v), frac = v - whole;
  const f = frac === 0.5 ? '1/2' : frac === 0.25 ? '1/4' : frac === 0.75 ? '3/4' : '';
  return `${whole ? whole : ''}${whole && f ? ' ' : ''}${f || (whole ? '' : '0')} statute mile${v === 1 ? '' : 's'}`.trim();
}
export function layerText(l) {
  if (l.feet === null) return COVER[l.cover];
  return `${COVER[l.cover]} at ${l.feet.toLocaleString('en-US')} ft above the ground${l.cb ? ', cumulonimbus' : ''}`;
}
export const altText = (a) => `${a.slice(0, 2)}.${a.slice(2)} inches of mercury`;

/** A random fictional METAR as tokens with meaning. kind: 'good' | 'mixed' | 'bad' | undefined (random). */
export function makeMetar(rng, kind = pick(rng, ['good', 'mixed', 'bad'])) {
  const day = 1 + Math.floor(rng() * 28), hh = Math.floor(rng() * 24);
  const time = `${pad(day)}${pad(hh)}53Z`;
  let wind;
  const r = rng();
  if (r < 0.1) wind = '00000KT';
  else if (r < 0.2) wind = `VRB0${2 + Math.floor(rng() * 4)}KT`;
  else { const s = 4 + Math.floor(rng() * 16); wind = `${pad(10 * (1 + Math.floor(rng() * 36)), 3)}${pad(s)}${rng() < 0.3 ? 'G' + pad(s + 8 + Math.floor(rng() * 8)) : ''}KT`; }
  let vis, wx = [], layers;
  if (kind === 'good') { vis = '10SM'; layers = rng() < 0.4 ? ['CLR'] : [`FEW0${3 + Math.floor(rng() * 6)}0`, `SCT${pad(10 + Math.floor(rng() * 15), 3)}`]; }
  else if (kind === 'mixed') { vis = pick(rng, ['5SM', '4SM', '3SM']); wx = [pick(rng, ['-RA', 'BR', 'HZ', 'VCSH'])]; layers = [`SCT0${10 + Math.floor(rng() * 10)}`.slice(0, 6), `BKN0${20 + Math.floor(rng() * 9)}`.slice(0, 6)]; }
  else { vis = pick(rng, ['2SM', '1SM', '1/2SM']); wx = [pick(rng, ['+RA', 'FG', 'BR', '+TSRA', '-SN'])]; layers = wx[0] === 'FG' ? ['VV002'] : [`OVC00${4 + Math.floor(rng() * 6)}`]; if (wx[0] === '+TSRA') layers = ['BKN015CB', 'OVC030']; }
  const t = 2 + Math.floor(rng() * 26) - (kind === 'bad' && wx[0] === '-SN' ? 10 : 0);
  const spread = kind === 'bad' ? Math.floor(rng() * 2) : 3 + Math.floor(rng() * 10);
  const fmtT = (x) => (x < 0 ? 'M' + pad(-x) : pad(x));
  const temp = `${fmtT(t)}/${fmtT(t - spread)}`;
  const alt = `A${2960 + Math.floor(rng() * 70)}`;
  const tokens = ['METAR', STATION, time, wind, vis, ...wx, ...layers, temp, alt, 'RMK', 'AO2'];
  const parsedLayers = layers.map(parseLayer);
  return {
    text: tokens.join(' '), tokens, day, hh, time, wind, windP: parseWind(wind), vis, visSM: parseVis(vis), wx, layers, parsedLayers,
    ceiling: ceiling(parsedLayers), temp, tempC: t, dewC: t - spread, alt: alt.slice(1), kind,
    category: flightCategory(ceiling(parsedLayers), parseVis(vis))
  };
}

/** A small fictional TAF; every change group falls on the first day. */
export function makeTaf(rng) {
  const day = 1 + Math.floor(rng() * 27), from = pick(rng, [0, 6]);
  const valid = `${pad(day)}${pad(from)}/${pad(day + 1)}${pad(from)}`;
  const issue = `${pad(from === 0 ? day - 1 || 28 : day)}${pad((from + 23) % 24)}40Z`;
  const fmH = from + 3 + Math.floor(rng() * 6);
  const fm = `FM${pad(day)}${pad(fmH)}00`;
  const tA = from + 10, tB = from + 14, pB = from + 17;
  const tempo = `TEMPO ${pad(day)}${pad(tA)}/${pad(day)}${pad(tB)}`;
  const prob = pick(rng, [30, 40]);
  const lines = [
    `TAF ${STATION} ${issue} ${valid} 18010KT P6SM SCT040`,
    `${fm} 22015G22KT P6SM BKN030`,
    `${tempo} 3SM -SHRA BKN015`,
    `PROB${prob} ${pad(day)}${pad(tB)}/${pad(day)}${pad(pB)} 1SM TSRA OVC008CB`
  ];
  return { lines, day, from, valid, fm, fmH, tempo, tA, tB, pB, prob, issue };
}
