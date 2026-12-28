// Drawings for the airport course: signs, pavement markings, light
// patterns and runway diagrams, as SVG strings (no DOM). Everything is a
// generic illustration of the standard look described in the AIM, drawn
// from scratch; sizes and spacing are simplified and not to scale.

const SVGNS = 'http://www.w3.org/2000/svg';
const f = (n) => Number(n.toFixed(2));
export const C = {
  red: '#c8102e', yellow: '#f6c700', black: '#111', white: '#fff', asphalt: '#4a4d52', grass: '#5d7f3c',
  night: '#0b0f16', blue: '#2f6bff', green: '#22d36b', amber: '#ffb000'
};

function svg(vb, inner, label, size) {
  const wh = size ? ` width="${size}" height="${Math.round(size * vb[3] / vb[2])}"` : '';
  return `<svg xmlns="${SVGNS}" viewBox="${vb.join(' ')}"${wh} role="img" aria-label="${label}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
}

// ---------------- signs ----------------

const arrowPath = (dir, x, y, s = 1) => {
  // a bold arrow centered at x,y pointing dir: 'left' | 'right' | 'up' | 'upleft' | 'upright'
  const rot = { right: 0, left: 180, up: -90, upleft: -135, upright: -45 }[dir] ?? 0;
  return `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M-9 -3 L2 -3 L2 -8 L10 0 L2 8 L2 3 L-9 3 Z"/>`;
};

/**
 * One sign panel. kind: mandatory | location | direction | destination |
 * boundary | ils-boundary | distance | noentry | ils. Returns { w, markup }.
 */
function panel(kind, text = '', arrow = null, arrowSide = 'left') {
  const charW = 15;
  const textW = Math.max(text.length * charW, 18);
  const aw = arrow ? 26 : 0;
  let w = textW + aw + 16;
  let bg, fg, border = null, inner = '';
  switch (kind) {
    case 'mandatory': case 'ils': bg = C.red; fg = C.white; border = C.black; break;
    case 'location': bg = C.black; fg = C.yellow; border = C.yellow; break;
    case 'distance': bg = C.black; fg = C.white; break;
    case 'noentry': bg = C.red; fg = C.white; border = C.black; w = 60; break;
    case 'boundary': case 'ils-boundary': bg = C.yellow; fg = C.black; w = 70; break;
    default: bg = C.yellow; fg = C.black; // direction, destination, information
  }
  if (kind === 'ils') text = 'ILS';
  let tx = 8 + (arrow && arrowSide === 'left' ? aw : 0) + textW / 2;
  if (kind === 'noentry') {
    inner = `<circle cx="30" cy="25" r="15" fill="none" stroke="${fg}" stroke-width="4"/><rect x="18" y="22" width="24" height="6" fill="${fg}"/>`;
  } else if (kind === 'boundary') {
    // the runway holding position marking, seen from the runway side
    inner = [10, 18].map((x) => `<rect x="${x}" y="7" width="4" height="36" fill="${fg}"/>`).join('') +
      [26, 34].map((x) => [7, 17, 27, 37].map((y) => `<rect x="${x}" y="${y}" width="4" height="6" fill="${fg}"/>`).join('')).join('');
    inner = `<g transform="translate(13 0)">${inner}</g>`;
  } else if (kind === 'ils-boundary') {
    inner = [12, 46].map((x) => `<rect x="${x}" y="7" width="4" height="36" fill="${fg}"/>`).join('') +
      [11, 19, 27, 35].map((y) => `<rect x="12" y="${y}" width="38" height="3" fill="${fg}"/>`).join('');
  } else {
    inner = `<text x="${f(tx)}" y="34" font-size="24" font-weight="700" text-anchor="middle" fill="${fg}">${text}</text>`;
    if (arrow) inner += `<g fill="${fg}">${arrowPath(arrow, arrowSide === 'left' ? 8 + aw / 2 : 8 + textW + aw / 2, 25)}</g>`;
  }
  let m = `<rect x="0" y="0" width="${w}" height="50" fill="${bg}"/>`;
  if (border && kind === 'location') m += `<rect x="4" y="4" width="${w - 8}" height="42" fill="none" stroke="${border}" stroke-width="2.5"/>`;
  else if (border) m += `<rect x="1" y="1" width="${w - 2}" height="48" fill="none" stroke="${border}" stroke-width="2"/>`;
  return { w, markup: m + inner };
}

/** A sign array: panels side by side on a frame. panels: [{kind, text, arrow, arrowSide}] */
export function signSvg(panels, size, label = 'An airport sign') {
  let x = 0, s = '';
  for (const p of panels) {
    const pn = panel(p.kind, p.text, p.arrow, p.arrowSide);
    s += `<g transform="translate(${x} 0)">${pn.markup}</g>`;
    x += pn.w + 2;
  }
  const inW = x - 2;
  const W = Math.max(inW + 24, 150), H = 92, ox = (W - inW) / 2;
  const inner = `<rect x="0" y="0" width="${W}" height="${H}" fill="#8fb8de"/><rect x="0" y="66" width="${W}" height="26" fill="${C.grass}"/>` +
    `<rect x="${ox - 2}" y="8" width="${inW + 4}" height="60" rx="3" fill="#333"/><g transform="translate(${ox} 13)">${s}</g>` +
    `<rect x="${f(ox + inW * 0.2)}" y="68" width="4" height="14" fill="#333"/><rect x="${f(ox + inW * 0.8 - 4)}" y="68" width="4" height="14" fill="#333"/>`;
  // Size by height so narrow and wide signs look alike; wide ones are capped.
  const h = size ? Math.round(size * 0.52) : null;
  const w = size ? Math.min(Math.round((h * W) / H), Math.round(size * 1.3)) : null;
  const wh = size ? ` width="${w}" height="${Math.round((w * H) / W)}"` : '';
  return `<svg xmlns="${SVGNS}" viewBox="0 0 ${W} ${H}"${wh} role="img" aria-label="${label}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
}

// ---------------- pavement markings (top-down) ----------------

/**
 * Top-down pavement scene. kind: hold | threshold | aiming | tdz | displaced |
 * closed | twy-center | twy-edge | number.
 */
export function markingSvg(kind, size, opts = {}) {
  const W = 200, H = 150;
  let s = `<rect width="${W}" height="${H}" fill="${C.grass}"/>`;
  const runwayV = (x0 = 60, w = 80) => `<rect x="${x0}" y="0" width="${w}" height="${H}" fill="${C.asphalt}"/>`;
  switch (kind) {
    case 'hold': {
      // taxiway (vertical) meeting a runway (horizontal band at top)
      s += `<rect x="0" y="0" width="${W}" height="48" fill="${C.asphalt}"/><rect x="80" y="48" width="40" height="${H - 48}" fill="${C.asphalt}"/>`;
      s += `<line x1="100" y1="150" x2="100" y2="72" stroke="${C.yellow}" stroke-width="2"/>`;
      // holding position marking: solid lines on the taxiway (holding) side, dashed toward the runway
      s += [76, 72].map((y) => `<rect x="80" y="${y}" width="40" height="2" fill="${C.yellow}"/>`).join('');
      s += [66, 62].map((y) => [80, 90, 100, 110].map((x) => `<rect x="${x + 1}" y="${y}" width="6" height="2" fill="${C.yellow}"/>`).join('')).join('');
      // Teaching notes stay off answer thumbnails (too small to read, and words are clues).
      if (!opts.thumb) {
        s += `<text x="135" y="74" font-size="9" fill="#fff">runway</text><text x="135" y="84" font-size="9" fill="#fff">this way ↑</text>`;
        s += `<path d="M100 132 l-5 8 h10z" fill="#fff"/><text x="106" y="142" font-size="8" fill="#fff">you</text>`;
      }
      break;
    }
    case 'threshold': case 'aiming': case 'tdz': case 'number': case 'displaced': {
      s += runwayV();
      const stripes = (y) => [64, 72, 80, 88, 104, 112, 120, 128].map((x) => `<rect x="${x}" y="${y}" width="5" height="22" fill="#fff"/>`).join('');
      if (kind === 'displaced') {
        s += `<rect x="60" y="88" width="80" height="4" fill="#fff"/>`;
        for (const y of [104, 126]) for (const x of [76, 100, 124]) s += `<path d="M${x} ${y} l0 12" stroke="#fff" stroke-width="3"/><path d="M${x - 5} ${y - 2} l5 -7 l5 7z" fill="#fff"/>`;
        s += stripes(62) + `<text x="85" y="46" font-size="20" font-weight="700" fill="#fff">27</text>`;
        if (!opts.thumb) s += `<text x="4" y="120" font-size="8" fill="#fff">arrows lead</text><text x="4" y="130" font-size="8" fill="#fff">to the bar</text>`;
      } else {
        s += stripes(118) + `<text x="85" y="106" font-size="20" font-weight="700" fill="#fff">27</text>`;
        if (kind !== 'number') s += `<rect x="98" y="0" width="4" height="12" fill="#fff"/><rect x="98" y="24" width="4" height="12" fill="#fff"/>`;
        if (kind === 'aiming') s += `<rect x="72" y="20" width="12" height="44" fill="#fff"/><rect x="116" y="20" width="12" height="44" fill="#fff"/>`;
        if (kind === 'tdz') s += [[0, 3], [40, 2]].map(([y, n]) => [0, 1, 2].slice(0, n).map((i) => `<rect x="${76 - i * 7}" y="${y + 4}" width="4" height="24" fill="#fff"/><rect x="${120 + i * 7}" y="${y + 4}" width="4" height="24" fill="#fff"/>`).join('')).join('');
        if (kind === 'number') s = s.replace('>27<', `>${opts.number || '27'}<`);
      }
      break;
    }
    case 'closed': {
      s += runwayV();
      s += `<g stroke="${C.yellow}" stroke-width="9"><line x1="74" y1="40" x2="126" y2="110"/><line x1="126" y1="40" x2="74" y2="110"/></g>`;
      break;
    }
    case 'twy-center': case 'twy-edge': {
      s += `<rect x="60" y="0" width="80" height="${H}" fill="${C.asphalt}"/>`;
      s += `<line x1="100" y1="0" x2="100" y2="${H}" stroke="${C.yellow}" stroke-width="2.5"/>`;
      if (kind === 'twy-edge') s += [62, 67, 133, 138].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="${C.yellow}" stroke-width="2"/>`).join('') + `<rect x="0" y="0" width="58" height="${H}" fill="#6b6e73"/><rect x="142" y="0" width="58" height="${H}" fill="#6b6e73"/><text x="6" y="80" font-size="8" fill="#fff">shoulder</text>`;
      break;
    }
  }
  return svg([0, 0, W, H], s, 'Runway or taxiway markings seen from above (illustration, not to scale)', size);
}

// ---------------- lights ----------------

/** Rotating beacon flash sequence. type: civil | water | heliport | military */
export const BEACON_SEQ = {
  civil: ['white', 'green', 'white', 'green'],
  water: ['white', 'yellow', 'white', 'yellow'],
  heliport: ['white', 'yellow', 'green', 'white', 'yellow', 'green'],
  military: ['white', 'white', 'green', 'white', 'white', 'green']
};
const LIGHT = { white: '#ffffff', green: C.green, yellow: '#ffd84a', red: '#ff3b30', blue: C.blue };

export function beaconSvg(type, size) {
  const seq = BEACON_SEQ[type];
  let s = `<rect width="220" height="150" fill="${C.night}"/>`;
  s += `<path d="M30 140 L40 60 L50 140 Z" fill="#555"/><rect x="34" y="50" width="12" height="12" fill="#888"/>`;
  s += `<text x="70" y="40" font-size="10" fill="#cfd8e3">flashes, in order →</text>`;
  let x = 70;
  seq.forEach((c, i) => {
    // military: the two white flashes come close together, between green flashes
    x += type === 'military' && c === 'white' && seq[i - 1] === 'white' ? 12 : 22;
    s += `<circle cx="${x}" cy="80" r="8" fill="${LIGHT[c]}" style="filter:drop-shadow(0 0 4px ${LIGHT[c]})"/>`;
  });
  s += `<text x="70" y="120" font-size="9" fill="#8aa">repeats while it turns</text>`;
  return svg([0, 0, 220, 150], s, `A rotating beacon flashing ${seq.join(', ')}`, size);
}

/** Two-bar VASI as the pilot sees it. state: high | on | low */
export function vasiSvg(state, size) {
  const farC = state === 'high' ? 'white' : 'red';  // red over white: on the glide path
  const nearC = state === 'low' ? 'red' : 'white';
  let s = `<rect width="220" height="150" fill="${C.night}"/>`;
  s += `<path d="M90 150 L106 60 L114 60 L130 150 Z" fill="#2a2d33"/>`;
  s += `<text x="8" y="16" font-size="9" fill="#cfd8e3">far bar</text><text x="8" y="112" font-size="9" fill="#cfd8e3">near bar</text>`;
  for (const x of [56, 66]) s += `<circle cx="${x}" cy="74" r="5" fill="${LIGHT[farC]}"/>`;
  for (const x of [46, 58]) s += `<circle cx="${x}" cy="104" r="6" fill="${LIGHT[nearC]}"/>`;
  for (const x of [154, 164]) s += `<circle cx="${x}" cy="74" r="5" fill="${LIGHT[farC]}"/>`;
  for (const x of [162, 174]) s += `<circle cx="${x}" cy="104" r="6" fill="${LIGHT[nearC]}"/>`;
  return svg([0, 0, 220, 150], s, `A two-bar VASI: far bar ${farC}, near bar ${nearC}`, size);
}

/** PAPI: four lights in a row on the left of the runway; `white` = how many show white (from the left). */
export function papiSvg(white, size) {
  let s = `<rect width="220" height="150" fill="${C.night}"/>`;
  s += `<path d="M110 150 L132 50 L142 50 L170 150 Z" fill="#2a2d33"/>`;
  for (let i = 0; i < 4; i++) s += `<circle cx="${36 + i * 18}" cy="100" r="7" fill="${LIGHT[i < white ? 'white' : 'red']}"/>`;
  s += `<text x="20" y="128" font-size="9" fill="#cfd8e3">PAPI, left of the runway</text>`;
  return svg([0, 0, 220, 150], s, `A PAPI showing ${white} white and ${4 - white} red`, size);
}

/** Runway and taxiway lights at night, top-down. which: runway-edge | taxi-edge | taxi-center | threshold */
export function lightsSvg(which, size) {
  let s = `<rect width="220" height="150" fill="${C.night}"/>`;
  const dot = (x, y, c, r = 3.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${LIGHT[c]}" style="filter:drop-shadow(0 0 3px ${LIGHT[c]})"/>`;
  if (which === 'runway-edge' || which === 'threshold') {
    s += `<rect x="70" y="0" width="80" height="150" fill="#1d2027"/>`;
    for (let y = 8; y < 140; y += 22) s += dot(64, y, which === 'threshold' ? 'white' : 'white') + dot(156, y, 'white');
    if (which === 'threshold') {
      for (let x = 70; x <= 150; x += 10) s += dot(x, 140, 'green');
      s += `<text x="160" y="146" font-size="8" fill="#cfd8e3">↑ landing</text>`;
    }
  } else {
    s += `<rect x="85" y="0" width="50" height="150" fill="#1d2027"/>`;
    if (which === 'taxi-edge') for (let y = 8; y < 150; y += 20) s += dot(80, y, 'blue') + dot(140, y, 'blue');
    if (which === 'taxi-center') for (let y = 6; y < 150; y += 12) s += dot(110, y, 'green', 2.6);
  }
  return svg([0, 0, 220, 150], s, 'Airport lights at night, seen from above (illustration)', size);
}

/** A runway on a compass card, for runway numbering. heading: magnetic, 0-359. */
export function runwayCompassSvg(heading, size, { showNumbers = false, numbers = ['?', '?'] } = {}) {
  let s = `<rect width="200" height="200" fill="${C.grass}"/><circle cx="100" cy="100" r="92" fill="none" stroke="#e8f0d8" stroke-width="1"/>`;
  for (let d = 0; d < 360; d += 30) {
    const a = (d - 90) * Math.PI / 180;
    s += `<text x="${f(100 + Math.cos(a) * 84)}" y="${f(100 + Math.sin(a) * 84 + 3)}" font-size="9" text-anchor="middle" fill="#f2f6ea">${d === 0 ? 'N' : String(d).padStart(3, '0')}</text>`;
  }
  s += `<text x="100" y="196" font-size="7" text-anchor="middle" fill="#e8f0d8">magnetic</text>`;
  // Unrotated, the runway runs south to north and you land northbound (the arrow);
  // the rotation turns it to the heading. Numbers face the pilot who lands over them.
  s += `<g transform="rotate(${heading} 100 100)"><rect x="90" y="30" width="20" height="140" fill="${C.asphalt}"/>` +
    `<line x1="100" y1="50" x2="100" y2="150" stroke="#fff" stroke-width="1" stroke-dasharray="5 4"/>` +
    `<text x="100" y="164" font-size="12" font-weight="700" text-anchor="middle" fill="${showNumbers ? '#fff' : '#ffd84a'}">${showNumbers ? numbers[0] : '?'}</text>` +
    (showNumbers ? `<text x="100" y="44" font-size="12" font-weight="700" text-anchor="middle" fill="#fff" transform="rotate(180 100 40)">${numbers[1]}</text>` : '') +
    `<line x1="124" y1="160" x2="124" y2="58" stroke="#ffd84a" stroke-width="3"/><path d="M124 46 l-7 13 h14z" fill="#ffd84a"/></g>`;
  return svg([0, 0, 200, 200], s, `A runway pointing ${heading} degrees magnetic, with the landing direction arrow`, size);
}

/** Three parallel runways seen from the approach end. */
export function parallelSvg(base, size, highlight = null) {
  let s = `<rect width="200" height="150" fill="${C.grass}"/>`;
  const xs = [40, 100, 160];
  xs.forEach((x, i) => {
    s += `<rect x="${x - 16}" y="10" width="32" height="130" fill="${C.asphalt}" ${highlight === i ? `stroke="#ffd84a" stroke-width="3"` : ''}/>`;
    s += `<text x="${x}" y="120" font-size="13" font-weight="700" text-anchor="middle" fill="#fff">${base}</text><text x="${x}" y="134" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">?</text>`;
  });
  s += `<path d="M100 148 l-6 -9 h12z" fill="#ffd84a"/><text x="112" y="148" font-size="8" fill="#fff">you, landing</text>`;
  return svg([0, 0, 200, 150], s, 'Three parallel runways seen by a pilot on approach', size);
}
