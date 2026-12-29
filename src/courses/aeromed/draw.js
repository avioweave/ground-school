// Drawings for the aeromedical course: the oxygen chain (air, lungs, blood,
// cells) for the four kinds of hypoxia, an altitude ladder, felt-versus-real
// attitude pictures for the vestibular and visual illusions, side views of
// approaches for the landing illusions, and small schematic scenes for carbon
// monoxide, water, sleep, ears, sinuses, diving, alcohol and medicine.
// Own drawings, made live as SVG. Schematic only.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const text = (x, y, s, { size = 10, fill = '#10263d', weight = 400, anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
export function lines(s, n) {
  const out = [];
  let cur = '';
  for (const w of String(s).split(' ')) {
    if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) out.push(cur);
  return out;
}
const banner = (note) => {
  if (!note) return '';
  const nl = lines(note, 40);
  let s = `<rect x="0" y="${170 - 8 - nl.length * 12}" width="240" height="${8 + nl.length * 12}" fill="#10263d" opacity="0.85"/>`;
  nl.forEach((ln, k) => { s += text(120, 170 - 6 - (nl.length - 1 - k) * 12, ln, { size: 10, fill: '#fff', weight: 700 }); });
  return s;
};
// Airplane seen from behind, banked `bank` degrees (positive = right wing down).
const rear = (x, y, bank, { dashed = false, color = '#ffd84a' } = {}) =>
  `<g transform="translate(${x} ${y}) rotate(${bank})" ${dashed ? 'opacity="0.9"' : ''}><path d="M-46 0 L46 0 L46 4 L-46 4 Z M-6 -6 L6 -6 L7 8 L-7 8 Z M0 -6 L0 -20" fill="${dashed ? 'none' : color}" stroke="${dashed ? '#c8102e' : '#111'}" stroke-width="${dashed ? 1.6 : 0.9}" ${dashed ? 'stroke-dasharray="4 3"' : ''}/></g>`;
// Airplane from the side, nose right, pitched `pitch` degrees (positive = nose up).
const side = (x, y, pitch, { dashed = false, color = '#ffd84a' } = {}) =>
  `<g transform="translate(${x} ${y}) rotate(${-pitch})"><path d="M-30 -2 L18 -3 Q28 -1 29 2 Q28 5 18 5 L-26 5 Z M-26 -2 L-33 -14 L-25 -14 L-18 -2 Z M-6 1 L10 1" fill="${dashed ? 'none' : color}" stroke="${dashed ? '#c8102e' : '#111'}" stroke-width="${dashed ? 1.6 : 0.9}" ${dashed ? 'stroke-dasharray="4 3"' : ''}/></g>`;
const key = () => `<line x1="8" y1="12" x2="22" y2="12" stroke="#111" stroke-width="3"/>${text(26, 15, 'real', { size: 8, anchor: 'start' })}<line x1="58" y1="12" x2="72" y2="12" stroke="#c8102e" stroke-width="1.6" stroke-dasharray="4 3"/>${text(76, 15, 'what it feels like', { size: 8, anchor: 'start' })}`;

/** The oxygen chain. broken: 'air' | 'blood' | 'flow' | 'cells' | null. labels: name the links. */
export function chainSvg({ broken = null, labels = true } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#eef3f7"/>`;
  const nodes = [['air', 30, 'Air in'], ['blood', 90, 'Blood carries'], ['flow', 150, 'Blood flows'], ['cells', 210, 'Cells use']];
  nodes.forEach(([id, x, lab], i) => {
    const bad = id === broken;
    if (i < 3) s += `<line x1="${x + 16}" y1="70" x2="${x + 44}" y2="70" stroke="#1d5fb4" stroke-width="3"/><path d="M${x + 44} 70 l-7 -4 v8 z" fill="#1d5fb4"/>`;
    s += `<circle cx="${x}" cy="70" r="16" fill="${bad ? '#f6d2cf' : '#fff'}" stroke="${bad ? '#c8102e' : '#555'}" stroke-width="${bad ? 3 : 1.2}"/>`;
    if (id === 'air') s += `<circle cx="${x - 5}" cy="66" r="3" fill="#1d5fb4"/><circle cx="${x + 4}" cy="72" r="3" fill="#1d5fb4"/><circle cx="${x + 3}" cy="62" r="2" fill="#1d5fb4"/>`;
    if (id === 'blood') s += `<ellipse cx="${x}" cy="70" rx="9" ry="6" fill="#c8102e"/><ellipse cx="${x}" cy="70" rx="4" ry="2.5" fill="#e88"/>`;
    if (id === 'flow') s += `<path d="M${x - 10} 74 Q${x} 60 ${x + 10} 74" fill="none" stroke="#c8102e" stroke-width="3"/><path d="M${x + 10} 74 l-6 -1 l3 -5 z" fill="#c8102e"/>`;
    if (id === 'cells') s += `<rect x="${x - 9}" y="61" width="8" height="8" fill="#7fb069"/><rect x="${x + 1}" y="61" width="8" height="8" fill="#7fb069"/><rect x="${x - 4}" y="71" width="8" height="8" fill="#7fb069"/>`;
    if (bad) s += `<path d="M${x - 12} 52 L${x + 12} 88 M${x + 12} 52 L${x - 12} 88" stroke="#c8102e" stroke-width="3"/>`;
    if (labels) lines(lab, 8).forEach((ln, k) => { s += text(x, 102 + k * 11, ln, { size: 9, weight: 700 }); });
  });
  s += text(120, 26, 'Oxygen has to get all the way through', { size: 10, weight: 700 });
  return wrap(s, 'The oxygen chain from air to cells', size);
}

export const LADDER = [
  { ft: 5000, label: 'Night vision starts to fade' },
  { ft: 10000, label: 'Oxygen advised by day (AIM)' },
  { ft: 12500, label: 'Crew: after 30 minutes' },
  { ft: 14000, label: 'Crew: the whole time' },
  { ft: 15000, label: 'Everyone is provided oxygen' }
];
/** Altitude ladder. show: which rungs are labeled (array of ft) ; hl: one rung marked. */
export function ladderSvg({ show = LADDER.map((r) => r.ft), hl = null, hideHl = false } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#dbe9f6"/><rect y="150" width="240" height="20" fill="#5d7f3c"/>`;
  // Evenly spaced rungs (not to scale), so the labels never crowd.
  const y = (ft) => 150 - (LADDER.findIndex((r) => r.ft === ft) + 1) * 26;
  s += `<line x1="40" y1="150" x2="40" y2="8" stroke="#333" stroke-width="2"/>`;
  for (const r of LADDER) {
    const on = r.ft === hl;
    s += `<line x1="34" y1="${y(r.ft)}" x2="${on ? 232 : 46}" y2="${y(r.ft)}" stroke="${on ? '#c8102e' : '#333'}" stroke-width="${on ? 2.5 : 1.5}" ${on ? '' : ''}/>`;
    s += text(30, y(r.ft) + 3, (r.ft / 1000).toLocaleString('en-US') + 'k', { size: 8.5, weight: 700, anchor: 'end' });
    if (show.includes(r.ft) && !(on && hideHl)) s += text(52, y(r.ft) + 3.5, r.label, { size: 9, weight: on ? 800 : 600, anchor: 'start' });
    if (on && hideHl) s += text(60, y(r.ft) - 4, '?', { size: 14, weight: 800, fill: '#c8102e', anchor: 'start' });
  }
  s += text(46, 164, 'cabin altitude, ft MSL (not to scale)', { size: 8, fill: '#fff', anchor: 'start' });
  return wrap(s, 'Altitude ladder', size);
}

/** Illusion pictures. kind: leans | coriolis | spiral | somatogravic | elevator | autokinesis | falsehorizon | instruments */
export function illusionSvg(kind, note = '', size = 280) {
  let s = `<rect width="240" height="170" fill="#9fc3e6"/>`;
  switch (kind) {
    case 'leans':
      s += `<rect y="110" width="240" height="60" fill="#8aa86a"/>` + rear(120, 80, 0) + rear(120, 80, -18, { dashed: true }) + key();
      s += `<path d="M60 40 A70 70 0 0 1 180 40" fill="none" stroke="#10263d" stroke-dasharray="3 3"/>`;
      break;
    case 'coriolis':
      s += `<rect width="240" height="170" fill="#1d2733"/>` + `<circle cx="120" cy="80" r="20" fill="#f1c9a5" stroke="#111"/><path d="M104 74 Q120 56 136 74" fill="#3f5f80"/>`;
      s += `<path d="M80 80 A40 40 0 1 1 120 120" fill="none" stroke="#ffd84a" stroke-width="2.5"/><path d="M120 120 l8 -6 l0 10 z" fill="#ffd84a"/>`;
      s += `<path d="M150 50 A40 22 0 1 1 90 50" fill="none" stroke="#e0533d" stroke-width="2.5" stroke-dasharray="5 3"/><path d="M90 50 l8 6 l2 -9 z" fill="#e0533d"/>`;
      s += `<path d="M120 100 L150 112" stroke="#fff" stroke-width="2"/><path d="M150 112 l-8 0 l4 -7 z" fill="#fff"/>`;
      break;
    case 'spiral':
      s += `<rect y="130" width="240" height="40" fill="#8aa86a"/>` + key();
      s += `<path d="M60 40 Q160 30 170 60 Q175 90 110 92 Q70 92 80 110 Q90 125 140 126" fill="none" stroke="#10263d" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += rear(140, 112, 30) + rear(140, 112, 0, { dashed: true });
      break;
    case 'somatogravic':
      s += `<rect y="120" width="240" height="50" fill="#4a4d52"/>` + side(110, 110, 0) + side(110, 104, 16, { dashed: true }) + key();
      s += `<path d="M150 112 L200 112" stroke="#10263d" stroke-width="2"/><path d="M200 112 l-8 -4 v8 z" fill="#10263d"/><path d="M160 104 L196 104" stroke="#10263d" stroke-width="2"/><path d="M196 104 l-8 -4 v8 z" fill="#10263d"/>`;
      break;
    case 'elevator':
      s += `<rect y="140" width="240" height="30" fill="#8aa86a"/>` + side(120, 90, 0) + side(120, 86, 14, { dashed: true }) + key();
      for (const x of [80, 120, 160]) s += `<path d="M${x} 150 L${x} 116" stroke="#f08a24" stroke-width="2.5"/><path d="M${x} 110 l-5 9 h10 z" fill="#f08a24"/>`;
      break;
    case 'autokinesis':
      s += `<rect width="240" height="170" fill="#0b1626"/>`;
      for (let i = 0; i < 14; i++) s += `<circle cx="${(i * 53) % 230 + 5}" cy="${(i * 37) % 70 + 6}" r="0.9" fill="#cfe3f5"/>`;
      s += `<circle cx="120" cy="80" r="5" fill="#fff6c9"/><circle cx="120" cy="80" r="11" fill="#fff6c9" opacity="0.25"/>`;
      s += `<path d="M120 80 Q140 60 150 90 Q160 120 130 110 Q100 100 105 70" fill="none" stroke="#fff6c9" stroke-width="1.2" stroke-dasharray="3 3"/>`;
      break;
    case 'falsehorizon':
      s += `<rect width="240" height="170" fill="#1d2b40"/><path d="M0 92 L240 60 L240 170 L0 170 Z" fill="#4a5d72"/>`;
      s += `<line x1="0" y1="100" x2="240" y2="100" stroke="#9fc3e6" stroke-width="1.5" stroke-dasharray="6 4"/>`;
      s += rear(120, 120, -8, { dashed: true }) + rear(120, 120, 0) + key().replace(/#111/g, '#fff').replace(/fill="#10263d"/g, 'fill="#fff"');
      break;
    case 'instruments':
      s += `<rect width="240" height="170" fill="#2a2f36"/>`;
      [[60, 'att'], [120, 'alt'], [180, 'turn']].forEach(([x, k]) => {
        s += `<circle cx="${x}" cy="75" r="26" fill="#111" stroke="#777" stroke-width="2"/>`;
        if (k === 'att') s += `<path d="M${x - 24} 75 A24 24 0 0 1 ${x + 24} 75 Z" fill="#3f7fc4"/><path d="M${x - 24} 75 A24 24 0 0 0 ${x + 24} 75 Z" fill="#8a5a2b"/><path d="M${x - 14} 75 H${x - 4} M${x + 4} 75 H${x + 14}" stroke="#ffd84a" stroke-width="2.5"/>`;
        if (k === 'alt') s += `<line x1="${x}" y1="75" x2="${x}" y2="55" stroke="#fff" stroke-width="2"/><line x1="${x}" y1="75" x2="${x + 12}" y2="70" stroke="#fff" stroke-width="3"/>`;
        if (k === 'turn') s += `<path d="M${x - 18} 75 H${x + 18}" stroke="#fff" stroke-width="3"/><circle cx="${x}" cy="90" r="4" fill="#fff"/>`;
      });
      s += text(120, 125, 'Trust the instruments', { size: 12, fill: '#fff', weight: 700 });
      break;
  }
  return wrap(s + banner(note), `Illusion: ${kind}`, size);
}

/**
 * Approach side view. kind: narrow | wide | upslope | downslope | featureless | rain | haze | fog | lights.
 * path: draw the normal (solid) and the illusion (dashed) glide paths (intro only).
 */
export function approachSvg(kind, { path = false, note = '' } = {}, size = 280) {
  const dark = ['featureless', 'lights'].includes(kind);
  let s = `<rect width="240" height="170" fill="${dark ? '#0b1626' : kind === 'haze' ? '#c9d3db' : kind === 'fog' ? '#d7dde2' : '#9fc3e6'}"/>`;
  // Runway seen from the approach (perspective), upper right.
  const rw = { narrow: 6, wide: 46 }[kind] || 20;
  const slope = { upslope: -16, downslope: 12 }[kind] || 0;
  const gy = 120;
  s += `<rect y="${gy}" width="240" height="${170 - gy}" fill="${dark ? '#06101c' : '#7a9a5a'}"/>`;
  if (kind === 'featureless') s += `<rect y="${gy}" width="240" height="${170 - gy}" fill="#0a1a2e"/>`;
  s += `<path d="M150 ${gy} L230 ${gy + slope} L230 ${gy + slope + rw * 0.35} L150 ${gy + rw * 0.6} Z" fill="#4a4d52" stroke="#222"/>`;
  if (kind === 'lights') for (let i = 0; i < 9; i++) s += `<circle cx="${150 + i * 10}" cy="${gy - 1 + i * slope / 8}" r="2.4" fill="#fff6c9"/><circle cx="${150 + i * 10}" cy="${gy + rw * 0.6 - i * (rw * 0.25) / 8}" r="2.4" fill="#fff6c9"/>`;
  if (kind === 'featureless') for (let i = 0; i < 9; i++) s += `<circle cx="${150 + i * 10}" cy="${gy - 1}" r="1.6" fill="#fff6c9"/>`;
  if (kind === 'rain') for (let i = 0; i < 26; i++) s += `<line x1="${(i * 41) % 240}" y1="${(i * 29) % 110}" x2="${(i * 41) % 240 - 4}" y2="${(i * 29) % 110 + 10}" stroke="#3b6ea0" stroke-width="1.2"/>`;
  if (kind === 'fog') s += `<rect x="60" y="40" width="180" height="90" fill="#eef1f4" opacity="0.8"/>`;
  if (kind === 'haze') s += `<rect width="240" height="170" fill="#eef1f4" opacity="0.35"/>`;
  s += `<g transform="translate(50 52) scale(0.7) translate(-50 -52)">${side(50, 52, -4)}</g>`;
  if (path) {
    s += `<path d="M78 56 L150 ${gy}" stroke="${dark ? '#fff' : '#111'}" stroke-width="1.6"/>`;
    const low = !['wide', 'downslope', 'lights'].includes(kind);
    s += low ? `<path d="M78 56 Q110 112 150 ${gy}" fill="none" stroke="#c8102e" stroke-width="1.8" stroke-dasharray="5 3"/>` :
      `<path d="M78 56 Q140 60 150 ${gy}" fill="none" stroke="#c8102e" stroke-width="1.8" stroke-dasharray="5 3"/>`;
  }
  return wrap(s + banner(note), `Approach: ${kind}`, size);
}

/** Small scenes for the body topics. kind: co | water | sleep | ear | sinus | dive | dcs | alcohol | meds | breath */
export function bodySvg(kind, note = '', size = 280) {
  let s = `<rect width="240" height="170" fill="#e8eef4"/>`;
  const head = (x, y) => `<circle cx="${x}" cy="${y}" r="34" fill="#f1c9a5" stroke="#111"/><path d="M${x - 34} ${y - 6} Q${x} ${y - 52} ${x + 34} ${y - 6} Q${x + 20} ${y - 28} ${x - 34} ${y - 6}" fill="#5a3d2b"/><circle cx="${x - 11}" cy="${y - 2}" r="3" fill="#111"/><circle cx="${x + 11}" cy="${y - 2}" r="3" fill="#111"/><ellipse cx="${x}" cy="${y + 16}" rx="7" ry="4" fill="#8a3a2b"/>`;
  switch (kind) {
    case 'co':
      s += `<rect x="20" y="70" width="90" height="40" rx="6" fill="#9aa7b4" stroke="#555"/>` + text(65, 95, 'engine', { size: 10, weight: 700 });
      s += `<path d="M110 90 Q140 90 150 70 Q160 50 190 50" fill="none" stroke="#555" stroke-width="6"/><path d="M150 70 Q145 60 152 54" fill="none" stroke="#777" stroke-width="3" stroke-dasharray="2 3"/>`;
      s += `<rect x="176" y="40" width="44" height="60" rx="5" fill="#fff" stroke="#555"/>` + text(198, 58, 'cabin', { size: 9, weight: 700 }) + text(198, 72, 'heat', { size: 9, weight: 700 });
      for (let i = 0; i < 6; i++) s += `<circle cx="${186 + (i % 3) * 10}" cy="${82 + Math.floor(i / 3) * 8}" r="2.5" fill="#888" opacity="0.6"/>`;
      break;
    case 'water':
      s += `<rect x="96" y="40" width="48" height="100" rx="10" fill="#cfe9f7" stroke="#3b6ea0" stroke-width="2"/><rect x="108" y="26" width="24" height="16" rx="3" fill="#3b6ea0"/>`;
      s += `<rect x="98" y="90" width="44" height="48" rx="8" fill="#6fb3e0"/>` + `<path d="M180 60 Q190 80 180 90 Q170 80 180 60" fill="#6fb3e0"/>`;
      s += `<circle cx="60" cy="70" r="22" fill="#ffd84a" stroke="#f08a24" stroke-width="2"/>`;
      break;
    case 'sleep':
      s += `<rect width="240" height="170" fill="#1d2b40"/><path d="M80 40 A30 30 0 1 0 110 80 A24 24 0 1 1 80 40" fill="#fff6c9"/>`;
      s += text(160, 60, 'z', { size: 18, fill: '#cfe3f5', weight: 700 }) + text(178, 44, 'z', { size: 22, fill: '#cfe3f5', weight: 700 }) + text(198, 26, 'z', { size: 26, fill: '#cfe3f5', weight: 700 });
      break;
    case 'ear':
      s += `<path d="M30 60 Q20 85 40 110 L70 100 L70 70 Z" fill="#f1c9a5" stroke="#111"/><rect x="70" y="78" width="50" height="14" fill="#f6e1cf" stroke="#111"/>`;
      s += `<path d="M120 70 Q132 85 120 100" fill="none" stroke="#c8102e" stroke-width="3"/>`;
      s += `<ellipse cx="150" cy="85" rx="26" ry="22" fill="#fbe9dc" stroke="#111"/><path d="M168 98 Q190 120 210 140" fill="none" stroke="#111" stroke-width="7"/><path d="M168 98 Q190 120 210 140" fill="none" stroke="#f6e1cf" stroke-width="4"/>`;
      break;
    case 'sinus':
      s += head(120, 90) + `<ellipse cx="108" cy="78" rx="8" ry="4" fill="#c8102e" opacity="0.6"/><ellipse cx="132" cy="78" rx="8" ry="4" fill="#c8102e" opacity="0.6"/>`;
      s += `<ellipse cx="102" cy="98" rx="8" ry="6" fill="#c8102e" opacity="0.6"/><ellipse cx="138" cy="98" rx="8" ry="6" fill="#c8102e" opacity="0.6"/>`;
      break;
    case 'dive':
      s += `<rect width="240" height="56" fill="#9fc3e6"/><rect y="56" width="240" height="70" fill="#3d86c6"/><rect y="126" width="240" height="44" fill="#e8eef4"/>`;
      s += `<ellipse cx="80" cy="96" rx="26" ry="10" fill="#222"/><circle cx="56" cy="92" r="8" fill="#ffd84a" stroke="#111"/><rect x="74" y="80" width="22" height="8" rx="3" fill="#ccc" stroke="#111"/>`;
      for (let i = 0; i < 3; i++) s += `<circle cx="${50 - i * 3}" cy="${78 - i * 8}" r="${2 + i * 0.6}" fill="none" stroke="#fff"/>`;
      s += `<circle cx="200" cy="92" r="26" fill="#fff" stroke="#555" stroke-width="2"/><line x1="200" y1="92" x2="200" y2="72" stroke="#111" stroke-width="2.5"/><line x1="200" y1="92" x2="214" y2="98" stroke="#111" stroke-width="2"/>`;
      s += side(150, 28, 10);
      break;
    case 'dcs':
      s += `<path d="M90 40 L110 40 L112 90 L130 130 L112 136 L96 96 Z" fill="#f1c9a5" stroke="#111"/>`;
      for (const [x, y, r] of [[108, 88, 6], [116, 104, 4], [100, 70, 3], [122, 120, 3.5]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#1d5fb4" stroke-width="1.5"/>`;
      s += `<circle cx="110" cy="92" r="20" fill="none" stroke="#c8102e" stroke-width="2"/>`;
      break;
    case 'alcohol':
      s += `<path d="M60 40 L100 40 L92 90 L68 90 Z" fill="#f2c94c" stroke="#555"/><rect x="76" y="90" width="8" height="30" fill="#ccc"/><rect x="62" y="120" width="36" height="5" fill="#ccc"/>`;
      s += `<circle cx="170" cy="80" r="40" fill="#fff" stroke="#555" stroke-width="2"/>`;
      for (let h = 0; h < 12; h++) { const a = h / 12 * Math.PI * 2; s += `<line x1="${170 + Math.sin(a) * 34}" y1="${80 - Math.cos(a) * 34}" x2="${170 + Math.sin(a) * 38}" y2="${80 - Math.cos(a) * 38}" stroke="#555" stroke-width="2"/>`; }
      s += `<path d="M170 80 L170 42 A38 38 0 1 1 137 99 Z" fill="#9fd27a" opacity="0.5"/><line x1="170" y1="80" x2="170" y2="50" stroke="#111" stroke-width="2.5"/>`;
      break;
    case 'meds':
      s += `<rect x="80" y="50" width="56" height="80" rx="8" fill="#f08a24" opacity="0.85" stroke="#555"/><rect x="76" y="38" width="64" height="16" rx="4" fill="#fff" stroke="#555"/>`;
      s += `<rect x="86" y="70" width="44" height="34" fill="#fff"/>` + text(108, 84, 'Rx', { size: 12, weight: 800 }) + `<line x1="92" y1="94" x2="124" y2="94" stroke="#999" stroke-width="2"/>`;
      s += `<ellipse cx="176" cy="110" rx="14" ry="7" fill="#fff" stroke="#555"/><ellipse cx="196" cy="98" rx="14" ry="7" fill="#9fc3e6" stroke="#555"/>`;
      break;
    case 'breath':
      s += head(80, 90);
      for (let i = 0; i < 4; i++) s += `<path d="M${120 + i * 18} ${96 - i * 4} q8 -6 16 0" fill="none" stroke="#3b6ea0" stroke-width="2.5"/>`;
      s += text(190, 60, 'CO₂ out', { size: 10, weight: 700, fill: '#3b6ea0' });
      break;
  }
  return wrap(s + banner(note), `Scene: ${kind}`, size);
}

export function sceneHtml(scene, size = 280) {
  if (!scene) return '';
  if (scene.chain !== undefined) return chainSvg(scene, size);
  if (scene.ladder) return ladderSvg(scene, size);
  if (scene.illusion) return illusionSvg(scene.illusion, scene.note || '', size);
  if (scene.approach) return approachSvg(scene.approach, scene, size);
  if (scene.body) return bodySvg(scene.body, scene.note || '', size);
  return '';
}
