// Drawings for the weather course: a report strip with one part
// highlighted, clouds, front symbols on a small map, and the VFR cloud
// clearance picture. Own drawings, schematic. HTML/SVG strings, no DOM.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const svg = (vb, inner, label, size, ratio = 0.7) =>
  `<svg xmlns="${SVGNS}" viewBox="${vb}" width="${size}" height="${Math.round(size * ratio)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;

/** A report (METAR or TAF lines) with token indexes `hl` highlighted on line `line`. */
export function reportHtml({ lines, hl = [], line = 0, size = 320, title = 'METAR' }) {
  const body = lines.map((ln, li) => ln.split(' ').map((t, ti) => li === line && hl.includes(ti)
    ? `<mark style="background:#ffd84a;color:#111;border-radius:3px;padding:0 3px">${esc(t)}</mark>` : esc(t)).join(' ')).map((l) => `<div style="margin-bottom:4px">${l}</div>`).join('');
  return `<div role="img" aria-label="${esc(title)}: ${esc(lines.join(' '))}" style="width:${size}px;box-sizing:border-box;background:#0d1117;border:2px solid #2e3a47;border-radius:12px;padding:10px 12px;font:15px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#cfe8d0;word-break:break-word">` +
    `<div style="color:#56d364;font-weight:700;font-size:12px;margin-bottom:6px">${esc(title)} · fictional station</div>${body}</div>`;
}

const puff = (cx, cy, r, fill = '#f4f6f8', stroke = '#b8c2cc') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="0.8"/>`;
/** Cloud types: cumulus | cumulonimbus | stratus | cirrus | lenticular | altocumulus | nimbostratus */
export function cloudSvg(type, size = 280) {
  let s = `<rect width="240" height="170" fill="#8fb8de"/><rect y="150" width="240" height="20" fill="#5d7f3c"/>`;
  const scale = '<g font-size="8" fill="#20354d"><text x="4" y="12">high</text><text x="4" y="62">middle</text><text x="4" y="122">low</text></g><line x1="30" y1="40" x2="236" y2="40" stroke="#c8daea" stroke-dasharray="2 3"/><line x1="30" y1="100" x2="236" y2="100" stroke="#c8daea" stroke-dasharray="2 3"/>';
  s += scale;
  switch (type) {
    case 'cumulus':
      for (const [x, y] of [[80, 120], [100, 110], [120, 116], [140, 122], [170, 125], [188, 118], [205, 126]]) s += puff(x, y, 13);
      s += `<rect x="66" y="124" width="150" height="12" fill="#f4f6f8"/>`; break;
    case 'cumulonimbus':
      s += `<path d="M70 140 L90 70 L60 30 L200 22 L170 70 L190 140 Z" fill="#dfe5ec" stroke="#8a97a6"/><path d="M75 140 L190 140 L180 110 L85 110 Z" fill="#6c7784"/>`;
      for (let x = 90; x < 185; x += 10) s += `<line x1="${x}" y1="142" x2="${x - 4}" y2="150" stroke="#5a7fa8" stroke-width="1.5"/>`;
      s += `<path d="M140 112 L132 128 L140 128 L130 146" stroke="#ffd84a" stroke-width="2.4" fill="none"/>`; break;
    case 'stratus':
      s += `<rect x="30" y="108" width="206" height="22" fill="#c9d0d8" stroke="#a5afba"/><rect x="30" y="130" width="206" height="20" fill="#c9d0d8" opacity="0.55"/>`; break;
    case 'nimbostratus':
      s += `<rect x="30" y="70" width="206" height="62" fill="#8c96a2"/>`;
      for (let x = 36; x < 236; x += 9) s += `<line x1="${x}" y1="134" x2="${x - 3}" y2="150" stroke="#5a7fa8" stroke-width="1.2"/>`; break;
    case 'cirrus':
      for (const [x, y] of [[60, 22], [120, 16], [170, 28]]) s += `<path d="M${x} ${y} q25 -8 50 4 q-20 2 -40 10" fill="none" stroke="#fff" stroke-width="2"/>`; break;
    case 'altocumulus':
      for (let i = 0; i < 9; i++) s += puff(50 + i * 20, 62 + (i % 2) * 6, 7);
      break;
    case 'lenticular':
      s += `<path d="M20 150 L80 95 L120 125 L160 85 L230 150 Z" fill="#6f6a5d"/>`;
      s += `<ellipse cx="150" cy="58" rx="54" ry="9" fill="#f4f6f8" stroke="#b8c2cc"/><ellipse cx="150" cy="47" rx="38" ry="6" fill="#f4f6f8" stroke="#b8c2cc"/>`; break;
  }
  return svg('0 0 240 170', s, `Cloud picture (schematic): ${type}`, size);
}

/** Front symbol on a little weather map. kind: cold | warm | stationary | occluded */
export function frontSvg(kind, size = 280) {
  let s = `<rect width="240" height="170" fill="#eef2e6"/><path d="M10 150 C 60 120, 90 60, 230 30" fill="none" stroke="${{ cold: '#1d5fb4', warm: '#c8102e', stationary: '#888', occluded: '#7a2a8a' }[kind]}" stroke-width="3"/>`;
  // symbols along the line, on the side the front moves toward
  const pts = [[45, 128], [85, 95], [125, 66], [170, 46], [210, 35]];
  pts.forEach(([x, y], i) => {
    const ang = Math.atan2(-25, 40) * 180 / Math.PI;
    const tri = (c, flip = false) => `<path transform="translate(${x} ${y}) rotate(${ang}) ${flip ? 'scale(1,-1)' : ''}" d="M-7 0 L0 -11 L7 0 Z" fill="${c}"/>`;
    const semi = (c, flip = false) => `<path transform="translate(${x} ${y}) rotate(${ang}) ${flip ? 'scale(1,-1)' : ''}" d="M-7 0 A7 7 0 0 1 7 0 Z" fill="${c}"/>`;
    if (kind === 'cold') s += tri('#1d5fb4');
    else if (kind === 'warm') s += semi('#c8102e');
    else if (kind === 'occluded') s += i % 2 ? semi('#7a2a8a') : tri('#7a2a8a');
    else s += i % 2 ? semi('#c8102e', true) : tri('#1d5fb4');
  });
  s += `<text x="8" y="14" font-size="9" fill="#555">weather map symbol (schematic)</text>`;
  return svg('0 0 240 170', s, `Front symbol: ${kind}`, size);
}

/** VFR cloud clearance picture. c = {vis, below, above, horiz, clear} as text. */
export function clearanceSvg(c, size = 280) {
  let s = `<rect width="240" height="170" fill="#8fb8de"/>`;
  s += `<path d="M120 50 q10 -22 32 -14 q14 -16 32 -2 q22 -4 22 16 q14 10 0 22 l-86 0 q-14 -10 0 -22z" fill="#f4f6f8" stroke="#b8c2cc"/>`;
  if (c.clear) {
    s += `<text x="120" y="120" font-size="13" text-anchor="middle" font-weight="700" fill="#10263d">Clear of clouds</text>`;
  } else {
    s += `<g stroke="#10263d" stroke-width="1.2" fill="#10263d" font-size="11" font-weight="700">`;
    s += `<line x1="160" y1="72" x2="160" y2="108"/><text x="166" y="96" stroke="none">${esc(c.below)} below</text>`;
    s += `<line x1="160" y1="30" x2="160" y2="8"/><text x="166" y="18" stroke="none">${esc(c.above)} above</text>`;
    s += `<line x1="112" y1="56" x2="40" y2="56"/><text x="40" y="50" stroke="none">${esc(c.horiz)}</text><text x="40" y="70" stroke="none" font-weight="400" font-size="9">horizontal</text></g>`;
  }
  s += `<text x="10" y="160" font-size="12" font-weight="700" fill="#10263d">Visibility ${esc(c.vis)}</text>`;
  s += `<g transform="translate(70 124)"><path d="M0 -6 L22 -2 L30 -2 L32 0 L30 2 L22 2 L0 6 Z" fill="#ffd84a" stroke="#111" stroke-width="0.8"/></g>`;
  return svg('0 0 240 170', s, 'Visibility and distance from clouds (schematic)', size);
}
