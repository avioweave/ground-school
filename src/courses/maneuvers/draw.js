// Non-airplane drawings for the maneuvers course: a ground-track diagram for ground reference maneuvers (the
// rectangle/S-turn shape over the ground, no airplane icon: charts and non-airplane diagrams are fine, the
// Standing rule only bans drawing the AIRPLANE itself) and simple rule cards, same pattern as the aero course's.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const INK = '#10263d';

export function cardsSvg(cards, size = 280) {
  let s = '<rect width="240" height="170" fill="#1d2733"/>';
  const n = cards.length, w = n > 3 ? 54 : 68, gap = (240 - n * w) / (n + 1);
  cards.forEach((c, i) => {
    const x = gap + i * (w + gap), y = 46;
    s += `<rect x="${x.toFixed(1)}" y="${y}" width="${w}" height="78" rx="5" fill="#f4f1e6" stroke="#555"/>`;
    s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 32}" font-size="${c.big.length > 3 ? 14 : 19}" text-anchor="middle" font-weight="800" fill="${INK}">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 52 + k * 10}" font-size="8" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Rule cards', size);
}

const greenField = '<rect width="240" height="170" fill="#203a24"/>';
const windArrow = (x, y) => `<line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 14}" stroke="${INK === '' ? '' : '#eef3f8'}" stroke-width="3"/><path d="M${x - 5} ${y - 9} L${x} ${y - 16} L${x + 5} ${y - 9}" fill="#eef3f8"/>`;

/** The rectangular course: a field outline, the ground track (dashed) around it, and a wind arrow. `hl` marks one leg. */
export function rectangularSvg({ hl = null } = {}, size = 280) {
  let s = greenField;
  s += '<rect x="60" y="40" width="120" height="90" fill="none" stroke="#6b8f6f" stroke-width="2"/>';
  const path = 'M40 20 L200 20 L200 150 L40 150 Z';
  s += `<path d="${path}" fill="none" stroke="#f4f1e6" stroke-width="3" stroke-dasharray="7 5"/>`;
  if (hl) {
    const SEG = { downwind: 'M200 20 L200 150', base: 'M200 150 L40 150', upwind: 'M40 150 L40 20', crosswind: 'M40 20 L200 20' };
    s += `<path d="${SEG[hl]}" fill="none" stroke="#ffb000" stroke-width="4"/>`;
  }
  s += windArrow(120, 14);
  return wrap(s, 'Rectangular ground-reference course', size);
}

/** S-turns: a straight road and two opposite half-circles, with a wind arrow. */
export function sturnSvg(size = 280) {
  let s = greenField;
  s += '<line x1="20" y1="85" x2="220" y2="85" stroke="#6b8f6f" stroke-width="3"/>';
  s += '<path d="M60 85 A30 30 0 0 1 60 25" fill="none" stroke="#f4f1e6" stroke-width="3" stroke-dasharray="6 5"/>';
  s += '<path d="M60 85 A30 30 0 0 0 60 145" fill="none" stroke="#f4f1e6" stroke-width="3" stroke-dasharray="6 5"/>';
  s += '<path d="M150 85 A30 30 0 0 1 150 25" fill="none" stroke="#f4f1e6" stroke-width="3" stroke-dasharray="6 5"/>';
  s += '<path d="M150 85 A30 30 0 0 0 150 145" fill="none" stroke="#f4f1e6" stroke-width="3" stroke-dasharray="6 5"/>';
  s += windArrow(120, 14);
  return wrap(s, 'S-turns across a road', size);
}
