// Drawings for the airplane parts course: a generic high-wing trainer seen
// from the side, from above and from behind, a control wheel seen from the
// pilot's seat, and the rudder pedals. All drawn here as inline SVG; the
// airplane is schematic and not any real make or model.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

const SKY = '#cfe3f5';
const BODY = '#f4f6f8';
const EDGE = '#24364a';
const HL = '#ff9f1c';
const MOVE_UP = '#2f7fd8';
const MOVE_DOWN = '#d8453a';
const fill = (id, hl) => (hl.includes(id) ? HL : BODY);
const stroke = (id, hl) => (hl.includes(id) ? '#b85c00' : EDGE);
const sw = (id, hl) => (hl.includes(id) ? 1.8 : 0.9);
const P = (id, hl, d, extra = '') => `<path data-part="${id}" d="${d}" fill="${fill(id, hl)}" stroke="${stroke(id, hl)}" stroke-width="${sw(id, hl)}" ${extra}/>`;
const tag = (x, y, t, anchor = 'middle') => `<text x="${x}" y="${y}" font-size="9" font-weight="700" text-anchor="${anchor}" fill="#10263d">${esc(t)}</text>`;
const note = (t) => `<text x="6" y="12" font-size="8" fill="#20354d">${esc(t)}</text>`;
const curved = (cx, cy, r, a0, a1, c = '#10263d') => {
  const rad = (a) => (a * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  const tangent = a1 + (sweep ? 90 : -90);
  return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} ${sweep} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${c}" stroke-width="2"/>` +
    `<path transform="translate(${x1.toFixed(1)} ${y1.toFixed(1)}) rotate(${tangent})" d="M0 0 L-8 -4 L-8 4Z" fill="${c}"/>`;
};

// Which drawing shows each part best.
export const PART_VIEW = {
  fuselage: 'side', wing: 'top', empennage: 'side', hstab: 'top', vstab: 'side', gear: 'side', powerplant: 'side',
  aileron: 'top', elevator: 'top', rudder: 'side', flaps: 'top', trimtab: 'top'
};
// Parts that make up a group: highlighting the group lights them all.
const GROUPS = { empennage: ['empennage', 'hstab', 'vstab', 'rudder', 'elevator', 'trimtab'], powerplant: ['powerplant', 'prop'], wing: ['wing', 'aileron', 'flaps'] };
const expand = (hl) => [...new Set(hl.flatMap((h) => GROUPS[h] || [h]))];

/** Side view, nose to the left. opts: { hl: [part], labels: bool, pitch: degrees nose up, arrow: 'pitch' } */
export function sideSvg({ hl = [], labels = false, pitch = 0, arrow = null, elevator = 0, axisDot = false } = {}, size = 280) {
  const h = expand(hl);
  let s = `<rect width="240" height="170" fill="${SKY}"/><rect y="146" width="240" height="24" fill="#8fb36a"/>`;
  let g = '';
  // landing gear (behind the body)
  g += `<g data-part="gear"><path d="M56 104 L50 124 M112 104 L104 126 M112 104 L122 126" stroke="${stroke('gear', h)}" stroke-width="${h.includes('gear') ? 3 : 2}" fill="none"/>` +
    `<circle cx="50" cy="128" r="6" fill="${h.includes('gear') ? HL : '#333'}" stroke="${stroke('gear', h)}"/><circle cx="122" cy="129" r="7" fill="${h.includes('gear') ? HL : '#333'}" stroke="${stroke('gear', h)}"/></g>`;
  // fuselage
  g += P('fuselage', h, 'M46 78 L70 70 L150 72 L204 82 L204 90 L150 102 L70 106 L46 102 Z');
  g += `<path d="M82 76 L116 75 L116 88 L80 89 Z M120 75 L142 76 L140 88 L120 88 Z" fill="#7fa7cc" stroke="${EDGE}" stroke-width="0.6"/>`;
  // engine cowling and propeller (powerplant)
  g += P('powerplant', h, 'M24 82 Q26 76 34 74 L48 76 L48 104 L34 104 Q26 102 24 96 Z');
  g += `<path data-part="prop" d="M19 89 L21 56 L24 89 L21 124 Z" fill="${fill('prop', h)}" stroke="${stroke('prop', h)}" stroke-width="${sw('prop', h)}"/><circle cx="21" cy="89" r="4" fill="${fill('prop', h)}" stroke="${EDGE}"/>`;
  // high wing seen end-on (an airfoil) with its strut
  g += P('wing', h, 'M76 66 Q82 58 104 59 L134 62 L134 66 L104 67 Q82 68 76 66 Z');
  g += `<path d="M108 66 L90 102" stroke="${EDGE}" stroke-width="1.6"/>`;
  // horizontal stabilizer + elevator seen edge-on
  const ea = Math.max(-25, Math.min(25, elevator));
  g += P('hstab', h, 'M178 84 L210 85 L210 88 L178 87 Z');
  g += `<g transform="rotate(${-ea} 210 86.5)">${P('elevator', h, 'M210 85 L224 86 L224 87.5 L210 88 Z')}</g>`;
  // vertical stabilizer + rudder
  g += P('vstab', h, 'M172 82 L196 38 L206 38 L206 82 Z');
  g += P('rudder', h, 'M206 38 L215 40 L216 84 L206 84 Z');
  if (axisDot) g += `<circle cx="112" cy="82" r="3.5" fill="#10263d"/>`;
  s += `<g transform="rotate(${pitch} 112 86)">${g}</g>`;
  if (arrow === 'pitch-up') s += curved(112, 86, 70, 160, 200, '#0a7a3a');
  if (arrow === 'pitch-down') s += curved(112, 86, 70, 200, 160, '#0a7a3a');
  if (arrow === 'pitch') s += curved(112, 86, 58, 155, 205, '#0a7a3a');
  if (labels) {
    const L = {
      fuselage: [150, 120, 'fuselage'], wing: [104, 50, 'wing'], vstab: [176, 30, 'vertical stabilizer'], rudder: [226, 34, 'rudder'],
      hstab: [190, 104, 'horizontal stabilizer'], gear: [86, 142, 'landing gear'], powerplant: [64, 142, 'engine and propeller'],
      empennage: [196, 118, 'empennage (tail)'], elevator: [222, 100, 'elevator']
    };
    for (const p of hl) if (L[p]) s += tag(Math.min(L[p][0], 236 - L[p][2].length * 2.2), L[p][1], L[p][2]);
  }
  s += note('side view, schematic');
  return wrap(s, `Airplane seen from the side${hl.length ? ', one part highlighted' : ''}`, size);
}

/** Top view, nose up. opts: { hl, labels, flaps: bool, arrow: 'yaw', axisDot } */
export function topSvg({ hl = [], labels = false, flapsDown = false, arrow = null, axisDot = false, yaw = 0 } = {}, size = 280) {
  const h = expand(hl);
  let g = '';
  // wings: leading edge y=56, trailing edge y=78; fuselage x 112-128
  g += P('wing', h, 'M14 58 Q14 55 18 55 L112 54 L112 79 L64 79 L64 74 L16 74 L14 72 Z');
  g += P('wing', h, 'M226 58 Q226 55 222 55 L128 54 L128 79 L176 79 L176 74 L224 74 L226 72 Z');
  g += P('aileron', h, 'M16 74 L62 74 L62 80 L16 80 Z') + P('aileron', h, 'M178 74 L224 74 L224 80 L178 80 Z');
  const fd = flapsDown ? 5 : 0;
  g += P('flaps', h, `M64 79 L111 79 L111 ${84 + fd} L64 ${84 + fd} Z`) + P('flaps', h, `M129 79 L176 79 L176 ${84 + fd} L129 ${84 + fd} Z`);
  // fuselage and cowling
  g += P('fuselage', h, 'M110 36 L130 36 L131 92 L124 148 L116 148 L109 92 Z');
  g += P('powerplant', h, 'M111 18 Q120 12 129 18 L130 36 L110 36 Z');
  g += `<path data-part="prop" d="M94 14 L146 14 L146 17 L94 17 Z" fill="${fill('prop', h)}" stroke="${stroke('prop', h)}" stroke-width="${sw('prop', h)}"/>`;
  g += `<path d="M113 50 L127 50 L126 60 L114 60 Z" fill="#7fa7cc" stroke="${EDGE}" stroke-width="0.6"/>`;
  // tail: horizontal stabilizer, elevator with trim tab, the fin seen from above
  g += P('hstab', h, 'M82 134 Q82 130 88 130 L116 128 L116 141 L82 141 Z') + P('hstab', h, 'M158 134 Q158 130 152 130 L124 128 L124 141 L158 141 Z');
  g += P('elevator', h, 'M82 141 L116 141 L116 149 L84 149 Z') + P('elevator', h, 'M158 141 L124 141 L124 149 L156 149 Z');
  g += P('trimtab', h, 'M134 149 L146 149 L146 153 L134 153 Z');
  g += P('vstab', h, 'M118.5 124 L121.5 124 L121.5 150 L118.5 150 Z');
  g += P('rudder', h, 'M118.8 150 L121.2 150 L121 157 L119 157 Z');
  if (axisDot) g += `<circle cx="120" cy="80" r="3.5" fill="#10263d"/>`;
  let s = `<rect width="240" height="170" fill="${SKY}"/><g transform="rotate(${yaw} 120 85)">${g}</g>`;
  if (arrow === 'yaw') s += curved(120, 85, 74, -60, -120, '#0a7a3a');
  if (labels) {
    const L = {
      wing: [40, 48, 'wing'], aileron: [38, 92, 'aileron'], flaps: [86, 98, 'flap'], hstab: [70, 126, 'horizontal stabilizer'],
      elevator: [196, 146, 'elevator'], trimtab: [176, 160, 'trim tab'], fuselage: [158, 112, 'fuselage'], powerplant: [168, 22, 'engine and propeller']
    };
    for (const p of hl) if (L[p]) s += tag(L[p][0], L[p][1], L[p][2]);
  }
  s += `<text x="6" y="164" font-size="8" fill="#20354d">seen from above, schematic</text>`;
  return wrap(s, `Airplane seen from above${hl.length ? ', one part highlighted' : ''}`, size);
}

/**
 * Rear view (from behind the tail, so the left wing is on the left).
 * opts: { ailerons: 'left-up' | 'right-up' | null, rudder: 'left' | 'right' | null, elevator: 'up' | 'down' | null, bank: degrees right wing down, arrow }
 */
export function rearSvg({ ailerons = null, rudder = null, elevator = null, bank = 0, arrow = null, axisDot = false, hl = [] } = {}, size = 280) {
  const h = expand(hl);
  let g = '';
  const strip = (x1, x2, y, dir, color) => {
    const dy = dir === 'up' ? -9 : 9;
    return `<path d="M${x1} ${y} L${x2} ${y} L${x2} ${y + dy} L${x1} ${y + dy} Z" fill="${color}" stroke="${EDGE}" stroke-width="0.8" opacity="0.95"/>`;
  };
  g += `<path d="M14 80 L226 80 L226 85 L14 85 Z" fill="${fill('wing', h)}" stroke="${EDGE}" stroke-width="0.9"/>`;
  if (ailerons) {
    const leftUp = ailerons === 'left-up';
    g += strip(16, 62, leftUp ? 80 : 85, leftUp ? 'up' : 'down', leftUp ? MOVE_UP : MOVE_DOWN);
    g += strip(178, 224, leftUp ? 85 : 80, leftUp ? 'down' : 'up', leftUp ? MOVE_DOWN : MOVE_UP);
  }
  g += `<circle cx="120" cy="96" r="15" fill="${BODY}" stroke="${EDGE}" stroke-width="0.9"/>`;
  g += `<path d="M86 100 L154 100 L154 103 L86 103 Z" fill="${fill('hstab', h)}" stroke="${EDGE}" stroke-width="0.9"/>`;
  if (elevator) g += strip(88, 117, elevator === 'up' ? 100 : 103, elevator, elevator === 'up' ? MOVE_UP : MOVE_DOWN) + strip(123, 152, elevator === 'up' ? 100 : 103, elevator, elevator === 'up' ? MOVE_UP : MOVE_DOWN);
  g += `<path d="M118 100 L118 58 L122 58 L122 100 Z" fill="${fill('vstab', h)}" stroke="${EDGE}" stroke-width="0.9"/>`;
  if (rudder) {
    const x = rudder === 'left' ? 110 : 122;
    g += `<path d="M${x} 60 L${x + 8} 60 L${x + 8} 98 L${x} 98 Z" fill="${MOVE_UP}" stroke="${EDGE}" stroke-width="0.8"/>`;
  }
  g += `<path d="M112 111 L104 128 M128 111 L136 128" stroke="#333" stroke-width="2"/><circle cx="103" cy="131" r="4" fill="#333"/><circle cx="137" cy="131" r="4" fill="#333"/>`;
  if (axisDot) g += `<circle cx="120" cy="96" r="3.5" fill="#10263d"/>`;
  let s = `<rect width="240" height="170" fill="${SKY}"/><g transform="rotate(${bank} 120 96)">${g}</g>`;
  if (arrow === 'roll') s += curved(120, 96, 62, -150, -30, '#0a7a3a');
  s += note('seen from behind, schematic') + (ailerons || rudder || elevator ? `<text x="234" y="164" font-size="8" text-anchor="end" fill="#20354d">blue = moved up/aside · red = moved down</text>` : '');
  return wrap(s, 'Airplane seen from behind', size);
}

/** Control wheel seen from the pilot's seat. turn: 'left' | 'right' | null; push: 'back' | 'forward' | null */
export function wheelSvg({ turn = null, push = null } = {}, size = 280) {
  const rot = turn === 'left' ? -28 : turn === 'right' ? 28 : 0;
  let s = `<rect width="240" height="170" fill="#2b3440"/><rect x="0" y="112" width="240" height="58" fill="#3a4552"/>`;
  s += `<rect x="20" y="22" width="200" height="40" rx="6" fill="#1b222b" stroke="#566" />`;
  for (let i = 0; i < 5; i++) s += `<circle cx="${44 + i * 38}" cy="42" r="13" fill="#0d1117" stroke="#889"/>`;
  s += `<rect x="114" y="100" width="12" height="40" fill="#8b949e"/>`;
  s += `<g transform="rotate(${rot} 120 100)"><path d="M70 92 Q70 82 80 84 L160 84 Q170 82 170 92 L170 112 Q170 118 164 118 L158 118 L156 98 L84 98 L82 118 L76 118 Q70 118 70 112 Z" fill="#c9d1d9" stroke="#0d1117" stroke-width="1.2"/><circle cx="120" cy="92" r="6" fill="#58a6ff"/></g>`;
  if (turn) s += curved(120, 100, 64, turn === 'right' ? -125 : -55, turn === 'right' ? -55 : -125, '#3fb950');
  if (push === 'back') s += `<path d="M206 70 L206 140" stroke="#3fb950" stroke-width="3"/><path d="M206 150 L199 136 L213 136Z" fill="#3fb950"/><text x="200" y="164" font-size="9" text-anchor="end" fill="#e6edf3">toward you</text>`;
  if (push === 'forward') s += `<path d="M206 150 L206 80" stroke="#3fb950" stroke-width="3"/><path d="M206 70 L199 84 L213 84Z" fill="#3fb950"/><text x="200" y="164" font-size="9" text-anchor="end" fill="#e6edf3">toward the panel</text>`;
  s += `<text x="6" y="12" font-size="8" fill="#c9d1d9">control wheel, from the pilot's seat</text>`;
  return wrap(s, `Control wheel${turn ? ' turned ' + turn : ''}${push ? ' moved ' + push : ''}`, size);
}

/** Rudder pedals from the pilot's seat; `pushed` is 'left' | 'right' | null. */
export function pedalsSvg({ pushed = null } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#2b3440"/><rect y="120" width="240" height="50" fill="#3a4552"/>`;
  const pedal = (x, side) => {
    const on = pushed === side;
    const y = on ? 70 : 54, hgt = on ? 46 : 58;
    return `<rect x="${x}" y="${y}" width="44" height="${hgt}" rx="7" fill="${on ? HL : '#8b949e'}" stroke="#0d1117" stroke-width="1.2"/>` +
      `<rect x="${x + 4}" y="${y + 4}" width="36" height="12" rx="4" fill="${on ? '#ffd08a' : '#b1bac4'}"/>` +
      `<text x="${x + 22}" y="${y + hgt + 16}" font-size="10" text-anchor="middle" font-weight="700" fill="#e6edf3">${side}</text>` +
      (on ? `<path d="M${x + 22} 30 L${x + 22} 58" stroke="#3fb950" stroke-width="3"/><path d="M${x + 22} 66 L${x + 15} 52 L${x + 29} 52Z" fill="#3fb950"/>` : '');
  };
  s += pedal(54, 'left') + pedal(142, 'right');
  s += `<text x="6" y="12" font-size="8" fill="#c9d1d9">rudder pedals, from the pilot's seat${pushed ? '; the bright one is pushed' : ''}</text>`;
  return wrap(s, `Rudder pedals${pushed ? ', ' + pushed + ' pushed' : ''}`, size);
}

/** Simple panel of knobs, one highlighted: throttle, mixture or carburetor heat. */
export function knobsSvg({ hl = null } = {}, size = 280) {
  const KN = [
    { id: 'carb', x: 60, name: 'carb heat' },
    { id: 'throttle', x: 120, name: 'throttle' },
    { id: 'mixture', x: 180, name: 'mixture' }
  ];
  let s = `<rect width="240" height="170" fill="#2b3440"/><rect x="14" y="30" width="212" height="110" rx="8" fill="#1b222b" stroke="#566"/>`;
  for (const k of KN) {
    const on = hl === k.id;
    s += `<rect x="${k.x - 4}" y="70" width="8" height="34" fill="#8b949e"/>`;
    s += `<circle cx="${k.x}" cy="66" r="15" fill="${on ? HL : '#c9d1d9'}" stroke="${on ? '#ffd08a' : '#0d1117'}" stroke-width="${on ? 3 : 1.2}"/>`;
    s += `<text x="${k.x}" y="124" font-size="10" text-anchor="middle" fill="#e6edf3">${esc(k.name)}</text>`;
  }
  s += `<text x="6" y="12" font-size="8" fill="#c9d1d9">engine controls (a typical trainer; colors and places vary)</text>`;
  return wrap(s, 'Engine control knobs', size);
}

/** Trim wheel beside the seat, with a nose-up / nose-down scale. */
export function trimSvg({ set = null } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#2b3440"/>`;
  s += `<rect x="96" y="26" width="34" height="120" rx="12" fill="#596673" stroke="#0d1117"/>`;
  for (let i = 0; i < 9; i++) s += `<line x1="100" y1="${36 + i * 12}" x2="126" y2="${36 + i * 12}" stroke="#2b3440" stroke-width="3"/>`;
  s += `<line x1="148" y1="30" x2="148" y2="142" stroke="#c9d1d9"/><text x="154" y="36" font-size="9" fill="#e6edf3">nose down</text><text x="154" y="142" font-size="9" fill="#e6edf3">nose up</text>`;
  const y = set === 'up' ? 128 : set === 'down' ? 40 : 86;
  s += `<path d="M146 ${y} L136 ${y - 5} L136 ${y + 5}Z" fill="${HL}"/><text x="154" y="90" font-size="9" fill="#9aa">takeoff</text>`;
  s += `<text x="6" y="12" font-size="8" fill="#c9d1d9">elevator trim wheel and indicator (schematic)</text>`;
  return wrap(s, 'Elevator trim wheel', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'side': return sideSvg(scene, size);
    case 'top': return topSvg(scene, size);
    case 'rear': return rearSvg(scene, size);
    case 'wheel': return wheelSvg(scene, size);
    case 'pedals': return pedalsSvg(scene, size);
    case 'knobs': return knobsSvg(scene, size);
    case 'trim': return trimSvg(scene, size);
    default: return '';
  }
}
