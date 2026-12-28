// Drawings for the pilot certificates course: a certificate ladder, a
// generic certificate card, a medical card, a calendar strip for currency,
// and a two-seat cockpit for the discovery flight. Own drawings; the card
// layouts are generic and not copies of real FAA forms.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

export const LADDER = [
  { id: 'student', name: 'Student' },
  { id: 'sport', name: 'Sport' },
  { id: 'recreational', name: 'Recreational' },
  { id: 'private', name: 'Private' },
  { id: 'commercial', name: 'Commercial' },
  { id: 'atp', name: 'Airline transport' }
];

/** Steps from student to airline transport; `hl` = the step to light; `names` false hides the names. */
export function ladderSvg({ hl = null, names = true, cfi = false } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#10263d"/>`;
  LADDER.forEach((st, i) => {
    const x = 12 + i * 37, h = 44 + i * 16, y = 150 - h;
    const on = st.id === hl;
    s += `<rect x="${x}" y="${y}" width="33" height="${h}" rx="3" fill="${on ? '#ffd84a' : '#2b5a82'}" stroke="${on ? '#fff' : '#4d7ea8'}"/>`;
    if (names) s += `<text transform="translate(${x + 20} ${y + h - 6}) rotate(-90)" font-size="9" font-weight="700" fill="${on ? '#10263d' : '#e6edf3'}">${esc(st.name)}</text>`;
  });
  if (cfi) s += `<rect x="12" y="14" width="84" height="22" rx="4" fill="${hl === 'cfi' ? '#ffd84a' : '#2b5a82'}" stroke="#4d7ea8"/><text x="54" y="29" font-size="9" font-weight="700" text-anchor="middle" fill="${hl === 'cfi' ? '#10263d' : '#e6edf3'}">Flight instructor</text>`;
  s += `<text x="8" y="164" font-size="8" fill="#9fb6cc">pilot certificates, schematic</text>`;
  return wrap(s, 'Pilot certificate steps', size);
}

/** A generic plastic card with a heading and up to four lines. */
export function cardSvg({ head = 'PILOT CERTIFICATE', big = '', lines = [], tone = '#e8eef4' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#1d2733"/><rect x="24" y="22" width="192" height="122" rx="10" fill="${tone}" stroke="#6b7c8f"/>`;
  s += `<rect x="24" y="22" width="192" height="24" rx="10" fill="#2b5a82"/><rect x="24" y="36" width="192" height="10" fill="#2b5a82"/>`;
  s += `<text x="120" y="39" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">${esc(head)}</text>`;
  s += `<rect x="36" y="56" width="40" height="50" rx="4" fill="#b9c6d3"/><circle cx="56" cy="72" r="9" fill="#8698aa"/><path d="M42 104 Q56 82 70 104Z" fill="#8698aa"/>`;
  if (big) s += `<text x="148" y="80" font-size="${big.length > 6 ? 16 : 24}" font-weight="800" text-anchor="middle" fill="#10263d">${esc(big)}</text>`;
  lines.slice(0, 4).forEach((ln, k) => { s += `<text x="88" y="${98 + k * 11}" font-size="8.5" fill="#24364a">${esc(ln)}</text>`; });
  s += `<text x="120" y="160" font-size="8" text-anchor="middle" fill="#9fb6cc">generic card, not a real form</text>`;
  return wrap(s, 'Certificate card', size);
}

/** A strip of months or days with marks: { unit: 'month' | 'day', count, marks: [index], label } */
export function calendarSvg({ unit = 'month', count = 24, marks = [], label = '' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#f4f1e6"/>`;
  const cols = unit === 'month' ? 12 : 15, rows = Math.ceil(count / cols);
  const w = 216 / cols, h = Math.min(22, 100 / rows);
  for (let i = 0; i < count; i++) {
    const x = 12 + (i % cols) * w, y = 34 + Math.floor(i / cols) * (h + 3);
    const on = marks.includes(i);
    s += `<rect x="${x}" y="${y}" width="${w - 2}" height="${h}" rx="2" fill="${on ? '#ff9f1c' : '#dfe6ee'}" stroke="#9aa8b6" stroke-width="0.5"/>`;
  }
  s += `<text x="12" y="24" font-size="10" font-weight="700" fill="#10263d">${esc(label)}</text>`;
  s += `<text x="12" y="${34 + rows * (h + 3) + 14}" font-size="8" fill="#5a4a2a">one box = one ${unit}; orange = what counts</text>`;
  return wrap(s, `Calendar of ${count} ${unit}s`, size);
}

/** Two seats side by side with a control wheel each (dual controls); no airplane drawing. */
export function cockpitSvg({ who = 'discovery' } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#cfe3f5"/>`;
  // Two seats and two control wheels only: no airplane outline (the real 3D model is a follow-up).
  s += `<rect x="76" y="56" width="88" height="14" rx="3" fill="#2b3440"/>`;
  for (const [x, t] of [[94, 'you'], [146, 'instructor']]) {
    s += `<rect x="${x - 18}" y="96" width="36" height="40" rx="8" fill="#5a7894"/><circle cx="${x}" cy="104" r="9" fill="#f1c9a5" stroke="#24364a"/>`;
    s += `<path d="M${x - 10} 80 L${x + 10} 80 M${x} 80 L${x} 92" stroke="#24364a" stroke-width="3"/>`;
    s += `<text x="${x}" y="148" font-size="9" font-weight="700" text-anchor="middle" fill="#10263d">${t}</text>`;
  }
  s += `<text x="6" y="12" font-size="8" fill="#20354d">${who === 'discovery' ? 'dual controls: either seat can fly' : 'seen from above'}</text>`;
  return wrap(s, 'Two seats with dual controls', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'ladder': return ladderSvg(scene, size);
    case 'card': return cardSvg(scene, size);
    case 'calendar': return calendarSvg(scene, size);
    case 'cockpit': return cockpitSvg(scene, size);
    default: return '';
  }
}
