// Drawings for the VFR rules course: right-of-way encounters seen from
// above, minimum altitudes over a town and open country, cruising
// altitudes by direction, and document cards. Own drawings, schematic.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const wrap = (vb, inner, label, size, ratio = 0.7) =>
  `<svg xmlns="${SVGNS}" viewBox="${vb}" width="${size}" height="${Math.round(size * ratio)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

const plane = (x, y, rot, fill, label) =>
  `<g transform="translate(${x} ${y})"><g transform="rotate(${rot})"><path d="M0 -12 L2 -4 L12 1 L12 4 L2 2 L1.5 8 L5 11 L5 12.5 L0 11.5 L-5 12.5 L-5 11 L-1.5 8 L-2 2 L-12 4 L-12 1 L-2 -4 Z" fill="${fill}" stroke="#111" stroke-width="0.8"/></g>` +
  (label ? `<text y="26" font-size="10" text-anchor="middle" font-weight="700" fill="#10263d">${esc(label)}</text>` : '') + '</g>';
const arrow = (x1, y1, x2, y2, c = '#10263d') => {
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.4" stroke-dasharray="4 3"/><path transform="translate(${x2} ${y2}) rotate(${a})" d="M0 0 L-7 -3.5 L-7 3.5Z" fill="${c}"/>`;
};
const balloon = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cy="-6" rx="10" ry="12" fill="#e0533d" stroke="#111" stroke-width="0.8"/><path d="M-4 6 L4 6 L3 12 L-3 12Z" fill="#8a5a2b"/><text y="26" font-size="10" text-anchor="middle" font-weight="700" fill="#10263d">balloon</text></g>`;
const glider = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 -9 L1 6 L-1 6Z M-18 0 L18 0 L18 2 L-18 2Z M-5 6 L5 6 L5 7.5 L-5 7.5Z" fill="#f4f6f8" stroke="#111" stroke-width="0.8"/></g><text x="${x}" y="${y + 26}" font-size="10" text-anchor="middle" font-weight="700" fill="#10263d">glider</text>`;

/** Encounter seen from above. kind: right | left | headon | overtake | balloon | glider | landing */
export function encounterSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#9fc3e6"/>`;
  const you = (x, y, r = 0) => plane(x, y, r, '#ffd84a', 'you');
  switch (kind) {
    case 'right': s += you(80, 130) + arrow(80, 112, 80, 60) + plane(190, 60, 270, '#e6edf3', 'other') + arrow(172, 60, 120, 60); break;
    case 'left': s += you(160, 130) + arrow(160, 112, 160, 60) + plane(50, 60, 90, '#e6edf3', 'other') + arrow(68, 60, 120, 60); break;
    case 'headon': s += you(120, 135) + arrow(120, 117, 120, 90) + plane(120, 30, 180, '#e6edf3', 'other') + arrow(120, 48, 120, 75); break;
    case 'overtake': s += you(120, 140) + arrow(120, 122, 120, 100) + plane(120, 60, 0, '#e6edf3', 'slower') + arrow(120, 42, 120, 22); break;
    case 'balloon': s += you(70, 130, 45) + arrow(82, 118, 115, 85) + balloon(165, 55); break;
    case 'glider': s += you(190, 130, -45) + arrow(178, 118, 145, 85) + glider(75, 55, 120); break;
    case 'landing': {
      s += `<rect x="20" y="146" width="200" height="12" fill="#4a4d52"/><line x1="30" y1="152" x2="210" y2="152" stroke="#fff" stroke-dasharray="6 5"/>`;
      s += `<text x="120" y="140" font-size="9" text-anchor="middle" fill="#10263d">side view: runway ahead →</text>`;
      s += plane(60, 70, 98, '#ffd84a', 'you (higher)') + plane(110, 108, 98, '#e6edf3', 'other (lower)');
      break;
    }
  }
  s += `<text x="6" y="12" font-size="8" fill="#20354d">${kind === 'landing' ? '' : 'seen from above, '}schematic</text>`;
  return wrap('0 0 240 170', s, `Right-of-way encounter: ${kind}`, size);
}

/** Minimum altitude picture. kind: congested | other | sparse */
export function altitudeSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#9fc3e6"/><rect y="140" width="240" height="30" fill="${kind === 'sparse' ? '#3d86c6' : '#5d7f3c'}"/>`;
  if (kind === 'congested') {
    for (let i = 0; i < 9; i++) s += `<rect x="${70 + i * 11}" y="${140 - 10 - (i % 3) * 8}" width="9" height="${10 + (i % 3) * 8}" fill="#c9b58a" stroke="#7a6a5a" stroke-width="0.6"/>`;
    s += `<path d="M118 140 L121 98 L124 140Z" fill="#555"/>`;
    s += `<rect x="40" y="40" width="160" height="58" fill="none" stroke="#c8102e" stroke-width="1.2" stroke-dasharray="4 3"/>`;
    s += `<text x="120" y="35" font-size="10" text-anchor="middle" font-weight="700" fill="#10263d">1,000 ft above the highest obstacle</text><text x="120" y="164" font-size="9" text-anchor="middle" fill="#fff">within 2,000 ft horizontally (town)</text>`;
    s += plane(120, 52, 90, '#ffd84a');
  } else if (kind === 'other') {
    s += `<line x1="0" y1="105" x2="240" y2="105" stroke="#c8102e" stroke-width="1.2" stroke-dasharray="4 3"/><text x="8" y="100" font-size="10" font-weight="700" fill="#10263d">500 ft above the surface</text>`;
    s += `<path d="M0 140 L60 128 L120 136 L180 124 L240 138 L240 140Z" fill="#4e6d32"/>` + plane(150, 88, 90, '#ffd84a');
    s += `<text x="120" y="160" font-size="9" text-anchor="middle" fill="#fff">open country (not a town)</text>`;
  } else {
    s += `<path d="M150 136 L190 136 L184 142 L156 142Z" fill="#f4f6f8" stroke="#111" stroke-width="0.6"/><line x1="170" y1="136" x2="170" y2="120" stroke="#111"/>`;
    s += `<circle cx="170" cy="136" r="46" fill="none" stroke="#c8102e" stroke-width="1.2" stroke-dasharray="4 3"/><text x="8" y="40" font-size="10" font-weight="700" fill="#10263d">500 ft from any person, boat,</text><text x="8" y="52" font-size="10" font-weight="700" fill="#10263d">vehicle or structure</text>`;
    s += plane(70, 110, 90, '#ffd84a') + `<text x="60" y="160" font-size="9" fill="#fff">open water or sparsely populated</text>`;
  }
  return wrap('0 0 240 170', s, `Minimum safe altitude: ${kind}`, size);
}

/** Cruising altitude rose: magnetic course `course` shown as an arrow. */
export function cruiseSvg(course, size = 280) {
  const r = (d) => (d - 90) * Math.PI / 180;
  let s = `<rect width="240" height="170" fill="#eef2e6"/><circle cx="120" cy="88" r="62" fill="none" stroke="#1d5fb4" stroke-width="1.2"/>`;
  s += `<path d="M120 26 A62 62 0 0 1 120 150 Z" fill="#d6e6f7" opacity="0.8"/><path d="M120 150 A62 62 0 0 1 120 26 Z" fill="#f7e2d6" opacity="0.8"/>`;
  s += `<text x="162" y="92" font-size="9" text-anchor="middle" fill="#1d5fb4">000-179</text><text x="78" y="92" font-size="9" text-anchor="middle" fill="#a3277f">180-359</text>`;
  for (const d of [0, 90, 180, 270]) s += `<text x="${120 + Math.cos(r(d)) * 72}" y="${88 + Math.sin(r(d)) * 72 + 3}" font-size="9" text-anchor="middle" fill="#333">${String(d).padStart(3, '0')}</text>`;
  if (course !== null && course !== undefined) {
    s += `<line x1="120" y1="88" x2="${120 + Math.cos(r(course)) * 56}" y2="${88 + Math.sin(r(course)) * 56}" stroke="#111" stroke-width="2.4"/>`;
    s += `<path transform="translate(${120 + Math.cos(r(course)) * 58} ${88 + Math.sin(r(course)) * 58}) rotate(${course})" d="M0 -6 L-5 4 L5 4Z" fill="#111"/>`;
    s += `<text x="6" y="14" font-size="10" font-weight="700">magnetic course</text><text x="6" y="27" font-size="12" font-weight="800">${String(course).padStart(3, '0')}°</text>`;
  }
  return wrap('0 0 240 170', s, `Cruising altitude by magnetic course${course != null ? ' ' + course : ''}`, size);
}

/** A row of document cards; `hl` index highlighted. */
export function docsSvg(cards, hl = null, size = 280) {
  let s = `<rect width="240" height="170" fill="#1d2733"/>`;
  cards.forEach((c, i) => {
    const x = 10 + (i % 3) * 76, y = 14 + Math.floor(i / 3) * 76;
    s += `<rect x="${x}" y="${y}" width="68" height="66" rx="5" fill="${i === hl ? '#ffd84a' : '#f4f1e6'}" stroke="#555"/>`;
    s += `<text x="${x + 34}" y="${y + 28}" font-size="${c.big.length > 3 ? 15 : 20}" text-anchor="middle" font-weight="800" fill="#10263d">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${x + 34}" y="${y + 46 + k * 10}" font-size="8" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap('0 0 240 170', s, 'Document cards', size);
}
