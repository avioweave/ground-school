// Drawings for the weather hazards course: atmospheric stability, front
// cross-sections, thunderstorm stages, structural icing on a wing leading
// edge, fog scenes and mountain-wave/rotor diagrams. Own schematic drawings,
// HTML/SVG strings, no DOM. Style matches the weather course's draw.js.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const svg = (vb, inner, label, size, ratio = 0.7) =>
  `<svg xmlns="${SVGNS}" viewBox="${vb}" width="${size}" height="${Math.round(size * ratio)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

const sky = `<rect width="240" height="170" fill="#8fb8de"/>`;
const ground = (y = 150) => `<rect y="${y}" width="240" height="${170 - y}" fill="#5d7f3c"/>`;

/** Stability: how a rising parcel compares with the air around it. kind: stable | unstable | inversion */
export function stabilitySvg(kind, size = 280) {
  let s = sky + ground();
  for (let i = 0; i < 6; i++) s += `<line x1="0" y1="${20 + i * 22}" x2="240" y2="${20 + i * 22}" stroke="#ffffff" stroke-opacity="0.35" stroke-dasharray="3 4"/>`;
  const parcel = (cy, filled) => `<circle cx="120" cy="${cy}" r="14" fill="${filled ? '#ffd84a' : '#f4f6f8'}" stroke="#444" stroke-width="1"/>`;
  if (kind === 'stable') {
    s += parcel(130, true);
    s += `<path d="M120 116 L120 90" stroke="#c8102e" stroke-width="2.5" marker-end="url(#dn)"/>`;
    s += `<text x="120" y="60" text-anchor="middle" font-size="11" fill="#10263d" font-weight="700">sinks back</text>`;
    s += `<rect x="20" y="105" width="200" height="16" fill="#dfe5ec" opacity="0.8"/>`;
  } else if (kind === 'unstable') {
    s += parcel(60, true);
    s += `<path d="M120 116 L120 72" stroke="#1d5fb4" stroke-width="2.5"/>`;
    s += `<text x="120" y="40" text-anchor="middle" font-size="11" fill="#10263d" font-weight="700">keeps rising</text>`;
    for (const [x, y] of [[90, 48], [120, 40], [150, 46]]) s += `<circle cx="${x}" cy="${y}" r="11" fill="#f4f6f8" stroke="#b8c2cc"/>`;
  } else {
    s += `<rect x="20" y="55" width="200" height="18" fill="#dfe5ec" opacity="0.9"/>`;
    s += `<text x="120" y="50" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">warmer air above (inversion)</text>`;
    s += parcel(120, true);
    s += `<path d="M120 106 L120 85" stroke="#c8102e" stroke-width="2.5"/>`;
    s += `<text x="120" y="150" text-anchor="middle" font-size="10" fill="#f4f6f8">cooler air trapped below</text>`;
  }
  return svg('0 0 240 170', s, `Atmospheric stability (schematic): ${kind}`, size);
}

/** Front cross-section: cloud wedge, precipitation and a one-line hazard note. kind: cold | warm | stationary | occluded */
export function frontHazSvg(kind, size = 280) {
  const color = { cold: '#1d5fb4', warm: '#c8102e', stationary: '#888', occluded: '#7a2a8a' }[kind];
  let s = sky + ground();
  if (kind === 'warm') {
    s += `<path d="M10 150 L230 40 L230 150 Z" fill="#aab4bd" opacity="0.85"/>`;
    for (let x = 60; x < 220; x += 16) s += `<line x1="${x}" y1="152" x2="${x - 4}" y2="162" stroke="#5a7fa8" stroke-width="1.3"/>`;
    s += `<path d="M10 150 L230 40" stroke="${color}" stroke-width="3"/>`;
  } else if (kind === 'cold') {
    s += `<path d="M60 150 L95 55 L140 30 L190 150 Z" fill="#6c7784" opacity="0.9"/>`;
    for (let x = 65; x < 175; x += 12) s += `<line x1="${x}" y1="152" x2="${x - 5}" y2="164" stroke="#5a7fa8" stroke-width="1.5"/>`;
    s += `<path d="M60 150 L95 55 L140 30" stroke="${color}" stroke-width="3"/>`;
  } else if (kind === 'stationary') {
    s += `<rect x="30" y="100" width="190" height="30" fill="#c9d0d8" opacity="0.8"/>`;
    s += `<path d="M30 110 Q120 70 220 110" stroke="${color}" stroke-width="3" fill="none"/>`;
  } else {
    s += `<path d="M40 150 L100 60 L160 25 L200 150 Z" fill="#8c96a2" opacity="0.9"/>`;
    s += `<path d="M40 150 L100 60 L160 25" stroke="${color}" stroke-width="3"/>`;
  }
  s += `<text x="8" y="14" font-size="9" fill="#10263d">front cross-section (schematic)</text>`;
  return svg('0 0 240 170', s, `Front weather cross-section: ${kind}`, size);
}

/** Thunderstorm life-cycle stage. stage: cumulus | mature | dissipating */
export function tsStageSvg(stage, size = 280) {
  let s = sky + ground();
  if (stage === 'cumulus') {
    s += `<path d="M70 150 L85 90 L105 70 L150 68 L170 95 L175 150 Z" fill="#dfe5ec" stroke="#8a97a6"/>`;
    s += `<path d="M120 60 L120 30" stroke="#1d5fb4" stroke-width="2.5"/><path d="M112 40 L120 30 L128 40" stroke="#1d5fb4" stroke-width="2.5" fill="none"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">updraft building</text>`;
  } else if (stage === 'mature') {
    s += `<path d="M55 145 L75 60 L55 20 L190 12 L160 60 L185 145 Z" fill="#9aa5b0" stroke="#6c7784"/>`;
    s += `<path d="M60 145 L185 145 L172 115 L72 115 Z" fill="#4e5862"/>`;
    for (let x = 75; x < 175; x += 10) s += `<line x1="${x}" y1="148" x2="${x - 4}" y2="160" stroke="#5a7fa8" stroke-width="1.5"/>`;
    s += `<path d="M130 118 L122 134 L130 134 L120 152" stroke="#ffd84a" stroke-width="2.4" fill="none"/>`;
    s += `<text x="120" y="18" text-anchor="middle" font-size="9" fill="#f4f6f8" font-weight="700">updrafts and downdrafts together</text>`;
  } else {
    s += `<path d="M40 70 L220 60 L200 90 L60 95 Z" fill="#aab4bd" opacity="0.8"/>`;
    s += `<path d="M90 95 L130 150 L150 95" fill="#c9d0d8" opacity="0.7"/>`;
    s += `<text x="120" y="30" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">downdrafts spread out; storm weakens</text>`;
  }
  return svg('0 0 240 170', s, `Thunderstorm life-cycle stage: ${stage}`, size);
}

/** A single thunderstorm hazard. kind: microburst | hail | lightning */
export function tsHazardSvg(kind, size = 280) {
  let s = sky + ground();
  if (kind === 'microburst') {
    s += `<path d="M60 70 L120 30 L180 70 L160 90 L80 90 Z" fill="#9aa5b0"/>`;
    s += `<path d="M120 90 L120 150" stroke="#1d5fb4" stroke-width="3"/>`;
    s += `<path d="M90 150 L60 170" stroke="#1d5fb4" stroke-width="3"/><path d="M150 150 L180 170" stroke="#1d5fb4" stroke-width="3"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">strong downdraft, spreads outward</text>`;
  } else if (kind === 'hail') {
    s += `<path d="M60 90 L120 40 L180 90 L170 110 L70 110 Z" fill="#6c7784"/>`;
    for (const [x, y] of [[90, 130], [115, 145], [140, 128], [160, 150]]) s += `<circle cx="${x}" cy="${y}" r="5" fill="#f4f6f8" stroke="#8a97a6"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">frozen drops, carried up and down</text>`;
  } else {
    s += `<path d="M60 90 L120 40 L180 90 L170 110 L70 110 Z" fill="#4e5862"/>`;
    s += `<path d="M130 100 L118 128 L130 128 L112 158" stroke="#ffd84a" stroke-width="3" fill="none"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">a strike anywhere in or near the cloud</text>`;
  }
  return svg('0 0 240 170', s, `Thunderstorm hazard: ${kind}`, size);
}

/** Structural icing on a wing leading edge. kind: rime | clear | mixed */
export function icingSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#c8d6e5"/>`;
  s += `<path d="M20 110 Q110 70 230 95 L230 120 Q110 100 20 135 Z" fill="#2e3a47"/>`;
  if (kind === 'rime') {
    for (let x = 20; x < 110; x += 7) s += `<path d="M${x} ${112 - (x - 20) * 0.25} l4 -8 l4 8 z" fill="#eef2f6" stroke="#b8c2cc" stroke-width="0.6"/>`;
    s += `<text x="120" y="150" font-size="10" fill="#10263d" font-weight="700">rough, milky, opaque</text>`;
  } else if (kind === 'clear') {
    s += `<path d="M18 112 Q60 90 112 98 L112 118 Q60 108 18 134 Z" fill="#d8e6f2" opacity="0.85" stroke="#9fb7cc"/>`;
    s += `<path d="M26 118 Q60 102 100 108" stroke="#fff" stroke-width="1" opacity="0.6" fill="none"/>`;
    s += `<text x="120" y="150" font-size="10" fill="#10263d" font-weight="700">glossy, clear, smooth or lumpy</text>`;
  } else {
    for (let x = 20; x < 70; x += 7) s += `<path d="M${x} ${112 - (x - 20) * 0.3} l4 -7 l4 7 z" fill="#eef2f6" stroke="#b8c2cc" stroke-width="0.6"/>`;
    s += `<path d="M66 108 Q90 94 118 100 L118 118 Q90 110 66 128 Z" fill="#d8e6f2" opacity="0.85" stroke="#9fb7cc"/>`;
    s += `<text x="120" y="150" font-size="10" fill="#10263d" font-weight="700">layers of rime and clear together</text>`;
  }
  return svg('0 0 240 170', s, `Structural icing on a wing leading edge: ${kind}`, size);
}

/** Fog scenes. kind: radiation | advection | upslope | steam */
export function fogSvg(kind, size = 280) {
  let s = sky + ground(140);
  const haze = (y, h, op = 0.85) => `<rect x="0" y="${y}" width="240" height="${h}" fill="#e8ecef" opacity="${op}"/>`;
  if (kind === 'radiation') {
    s += haze(100, 45);
    s += `<path d="M30 150 L50 110 L70 150 Z" fill="#5d7f3c"/><path d="M160 150 L185 100 L210 150 Z" fill="#5d7f3c"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">clear, calm night; low ground cools</text>`;
  } else if (kind === 'advection') {
    s += `<rect x="0" y="130" width="240" height="10" fill="#4a7fb0"/>` + haze(90, 55);
    s += `<path d="M30 70 L60 70" stroke="#10263d" stroke-width="2"/><path d="M52 64 L60 70 L52 76" fill="none" stroke="#10263d" stroke-width="2"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">warm moist wind over a cold surface</text>`;
  } else if (kind === 'upslope') {
    s += `<path d="M0 150 L120 40 L240 150 Z" fill="#5d7f3c"/>` + haze(60, 60);
    s += `<path d="M60 130 L90 100" stroke="#10263d" stroke-width="2"/><path d="M82 98 L90 100 L85 108" fill="none" stroke="#10263d" stroke-width="2"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">moist air forced up a slope, cools</text>`;
  } else {
    s += `<rect x="0" y="130" width="240" height="10" fill="#2b4a63"/>` + haze(80, 55, 0.7);
    for (let x = 30; x < 220; x += 24) s += `<path d="M${x} 128 q6 -14 0 -26" stroke="#eef2f6" stroke-width="2" fill="none" opacity="0.8"/>`;
    s += `<text x="120" y="20" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">cold, dry air over much warmer water</text>`;
  }
  return svg('0 0 240 170', s, `Fog formation (schematic): ${kind}`, size);
}

/** Mountain wave features. kind: wave | rotor | lenticular */
export function mountainSvg(kind, size = 280) {
  let s = sky + `<path d="M0 150 L70 50 L120 150 Z" fill="#6b5a46"/><path d="M90 150 L150 70 L210 150 Z" fill="#5d4c3a"/>`;
  s += `<rect y="150" width="240" height="20" fill="#5d7f3c"/>`;
  if (kind === 'wave') {
    s += `<path d="M20 80 Q70 20 130 60 Q180 90 230 40" stroke="#10263d" stroke-width="2" fill="none"/>`;
    s += `<text x="120" y="16" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">a standing wave downwind of the ridge</text>`;
  } else if (kind === 'rotor') {
    s += `<circle cx="175" cy="110" r="18" fill="none" stroke="#10263d" stroke-width="2"/>`;
    s += `<path d="M163 104 a14 14 0 1 1 0 12" stroke="#10263d" stroke-width="2" fill="none" marker-end="url(#a)"/>`;
    s += `<text x="120" y="16" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">a turbulent rotor near or below ridge level</text>`;
  } else {
    s += `<ellipse cx="175" cy="55" rx="42" ry="8" fill="#f4f6f8" stroke="#b8c2cc"/><ellipse cx="175" cy="42" rx="30" ry="6" fill="#f4f6f8" stroke="#b8c2cc"/>`;
    s += `<text x="120" y="16" text-anchor="middle" font-size="10" fill="#10263d" font-weight="700">lens-shaped clouds mark the wave crest</text>`;
  }
  return svg('0 0 240 170', s, `Mountain wave feature (schematic): ${kind}`, size);
}

export function sceneHtml(scene, size) {
  if (scene.stability) return stabilitySvg(scene.stability, size);
  if (scene.front) return frontHazSvg(scene.front, size);
  if (scene.tsStage) return tsStageSvg(scene.tsStage, size);
  if (scene.tsHazard) return tsHazardSvg(scene.tsHazard, size);
  if (scene.icing) return icingSvg(scene.icing, size);
  if (scene.fog) return fogSvg(scene.fog, size);
  if (scene.mountain) return mountainSvg(scene.mountain, size);
  return '';
}
