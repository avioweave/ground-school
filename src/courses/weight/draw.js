// Drawings for the weight and balance course: a side outline of a fictional
// four-seat trainer over an inch scale (datum, stations, CG and the CG
// range), a loading table, and a balance beam. Own drawings, schematic.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wrap = (inner, label, size) =>
  `<svg xmlns="${SVGNS}" viewBox="0 0 240 170" width="${size}" height="${Math.round(size * 0.7)}" role="img" aria-label="${esc(label)}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${inner}</svg>`;
const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// Inches aft of the datum -> x. The datum (station 0) is at the firewall.
const X0 = 46, PX = 1.45;
const sx = (inch) => X0 + inch * PX;

/**
 * Side outline with an inch scale.
 * opts: { datum, items: [{ arm, label, hl }], cg, range: [fwd, aft], arrow: { from, to }, tilt: 'nose' | 'tail' }
 */
export function profileSvg({ datum = true, items = [], cg = null, range = null, arrow = null, tilt = null, note = null } = {}, size = 280) {
  let s = `<rect width="240" height="170" fill="#e9f1f8"/>`;
  const rot = tilt === 'nose' ? -5 : tilt === 'tail' ? 5 : 0;
  let g = '';
  // fuselage outline (nose left), cowling ahead of the firewall
  g += `<path d="M14 78 Q16 66 30 64 L46 62 L70 50 L120 50 L150 58 L214 64 L222 58 L232 58 L230 76 L150 84 L60 92 L30 90 Q16 88 14 78 Z" fill="#f7f9fb" stroke="#24364a" stroke-width="1"/>`;
  g += `<path d="M74 54 L104 53 L104 64 L72 65 Z M108 53 L132 56 L131 64 L108 64 Z" fill="#9dbbd8" stroke="#24364a" stroke-width="0.5"/>`;
  g += `<path d="M60 47 L140 47 L140 51 L60 51 Z" fill="#dfe6ee" stroke="#24364a" stroke-width="0.8"/>`;
  g += `<path d="M10 60 L12 60 L12 96 L10 96 Z" fill="#555"/>`;
  g += `<path d="M66 92 L60 106 M106 88 L112 106" stroke="#333" stroke-width="2"/><circle cx="58" cy="109" r="5" fill="#333"/><circle cx="113" cy="109" r="6" fill="#333"/>`;
  s += `<g transform="rotate(${rot} 120 90)">${g}</g>`;
  // scale
  s += `<line x1="${sx(-30)}" y1="130" x2="${sx(130)}" y2="130" stroke="#24364a" stroke-width="1"/>`;
  for (let i = -20; i <= 120; i += 20) {
    s += `<line x1="${sx(i)}" y1="127" x2="${sx(i)}" y2="133" stroke="#24364a"/><text x="${sx(i)}" y="143" font-size="7.5" text-anchor="middle" fill="#24364a">${i}</text>`;
  }
  s += `<text x="${sx(130)}" y="153" font-size="7.5" text-anchor="end" fill="#24364a">inches from the datum (+ = aft)</text>`;
  if (range) {
    s += `<rect x="${sx(range[0])}" y="122" width="${(range[1] - range[0]) * PX}" height="16" fill="#3fb950" opacity="0.35"/>`;
    s += `<text x="${sx((range[0] + range[1]) / 2)}" y="120" font-size="7.5" text-anchor="middle" fill="#1a6b2c">CG range</text>`;
  }
  if (datum) s += `<line x1="${sx(0)}" y1="18" x2="${sx(0)}" y2="134" stroke="#c8102e" stroke-width="1.2" stroke-dasharray="4 3"/><text x="${sx(0) + 3}" y="24" font-size="8" font-weight="700" fill="#c8102e">datum</text>`;
  items.forEach((it, k) => {
    const x = sx(it.arm), y = 70 - (k % 2) * 30;
    s += `<line x1="${x}" y1="${y + 6}" x2="${x}" y2="127" stroke="${it.hl ? '#ff9f1c' : '#24364a'}" stroke-width="${it.hl ? 1.6 : 0.8}" stroke-dasharray="2 2"/>`;
    s += `<rect x="${x - 3}" y="${y}" width="6" height="6" fill="${it.hl ? '#ff9f1c' : '#24364a'}"/>`;
    if (it.label) { const half = it.label.length * 2.1; s += `<text x="${Math.max(4 + half, Math.min(236 - half, x))}" y="${y - 3}" font-size="7.5" text-anchor="middle" font-weight="700" fill="#10263d">${esc(it.label)}</text>`; }
  });
  if (cg != null) {
    const x = sx(cg);
    s += `<g transform="translate(${x} 78)"><circle r="6" fill="#fff" stroke="#111"/><path d="M0 -6 A6 6 0 0 1 6 0 L0 0Z M0 6 A6 6 0 0 1 -6 0 L0 0Z" fill="#111"/></g>`;
  }
  if (arrow) {
    const y = 160, x1 = sx(arrow.from), x2 = sx(arrow.to), dir = x2 > x1 ? 1 : -1;
    s += `<line x1="${x1}" y1="${y}" x2="${x2 - dir * 6}" y2="${y}" stroke="#ff9f1c" stroke-width="2.4"/><path transform="translate(${x2} ${y}) scale(${dir} 1)" d="M0 0 L-8 -4 L-8 4Z" fill="#ff9f1c"/>`;
  }
  if (note) s += `<text x="6" y="12" font-size="8" fill="#20354d">${esc(note)}</text>`;
  else s += `<text x="6" y="12" font-size="8" fill="#20354d">fictional trainer, schematic</text>`;
  return wrap(s, 'Side outline of a trainer over an inch scale', size);
}

/** A loading table. rows: [{ item, weight, arm, moment }] (null cells show "?"). */
export function tableSvg({ rows = [], title = 'November 123AB loading (fictional)', foot = null } = {}, size = 280) {
  const cell = (v, d) => (v == null ? '?' : typeof v === 'number' ? fmt(v, d) : esc(v));
  let s = `<rect width="240" height="170" fill="#fbf8ef"/><text x="8" y="14" font-size="8.5" font-weight="700" fill="#10263d">${esc(title)}</text>`;
  const cols = [8, 116, 162, 232];
  const head = ['Item', 'Weight (lb)', 'Arm (in)', 'Moment (in-lb)'];
  s += `<rect x="4" y="20" width="232" height="14" fill="#e4dcc6"/>`;
  head.forEach((h, i) => { s += `<text x="${cols[i]}" y="30" font-size="7.5" font-weight="700" text-anchor="${i === 0 ? 'start' : 'end'}" fill="#10263d">${h}</text>`; });
  const rh = Math.min(16, 118 / Math.max(1, rows.length));
  rows.forEach((r, k) => {
    const y = 34 + (k + 1) * rh - 4;
    if (r.total) s += `<line x1="4" y1="${y - rh + 3}" x2="236" y2="${y - rh + 3}" stroke="#10263d"/>`;
    s += `<text x="${cols[0]}" y="${y}" font-size="8" ${r.total ? 'font-weight="700"' : ''} fill="#10263d">${esc(r.item)}</text>`;
    s += `<text x="${cols[1]}" y="${y}" font-size="8" text-anchor="end" fill="#10263d">${r.weight === undefined ? '' : cell(r.weight)}</text>`;
    s += `<text x="${cols[2]}" y="${y}" font-size="8" text-anchor="end" fill="#10263d">${r.arm === undefined ? '' : cell(r.arm, 1)}</text>`;
    s += `<text x="${cols[3]}" y="${y}" font-size="8" text-anchor="end" fill="#10263d">${r.moment === undefined ? '' : cell(r.moment)}</text>`;
  });
  if (foot) s += `<text x="8" y="164" font-size="7.5" fill="#5a4a2a">${esc(foot)}</text>`;
  return wrap(s, 'Loading table', size);
}

/** Balance beam: weights at distances from a pivot (the datum at the left end or a pivot). */
export function beamSvg({ loads = [], pivot = 0, note = null } = {}, size = 280) {
  // positions in inches 0..100 along the beam, drawn from x 20 to 220
  const bx = (i) => 20 + i * 2;
  let s = `<rect width="240" height="170" fill="#eef2e6"/>`;
  s += `<rect x="16" y="96" width="208" height="7" rx="2" fill="#8a5a2b"/>`;
  s += `<path d="M${bx(pivot)} 103 L${bx(pivot) - 12} 126 L${bx(pivot) + 12} 126 Z" fill="#555"/>`;
  s += `<line x1="${bx(0)}" y1="40" x2="${bx(0)}" y2="140" stroke="#c8102e" stroke-dasharray="4 3"/><text x="${bx(0) + 3}" y="38" font-size="8" font-weight="700" fill="#c8102e">datum</text>`;
  for (const l of loads) {
    const w = 14 + Math.min(26, l.w / 4);
    s += `<rect x="${bx(l.at) - w / 2}" y="${96 - w}" width="${w}" height="${w}" fill="#1d5fb4" stroke="#0d2a4f"/>`;
    s += `<text x="${bx(l.at)}" y="${96 - w - 4}" font-size="8.5" text-anchor="middle" font-weight="700" fill="#10263d">${esc(l.label ?? `${l.w} lb`)}</text>`;
    s += `<line x1="${bx(0)}" y1="${140 + (l.row || 0) * 10}" x2="${bx(l.at)}" y2="${140 + (l.row || 0) * 10}" stroke="#10263d"/><text x="${bx(l.at)}" y="${137 + (l.row || 0) * 10}" font-size="7.5" text-anchor="end" fill="#10263d">${l.at} in</text>`;
  }
  s += `<text x="6" y="12" font-size="8" fill="#20354d">${esc(note || 'balance beam, schematic')}</text>`;
  return wrap(s, 'Balance beam with weights', size);
}

/** Wing tanks seen from behind, one fuller than the other. */
export function lateralSvg(size = 280) {
  let s = `<rect width="240" height="170" fill="#cfe3f5"/>`;
  s += `<g transform="rotate(-6 120 90)"><path d="M14 84 L226 84 L226 90 L14 90 Z" fill="#f4f6f8" stroke="#24364a"/><circle cx="120" cy="100" r="15" fill="#f4f6f8" stroke="#24364a"/>`;
  s += `<rect x="40" y="76" width="40" height="8" fill="#fff" stroke="#24364a"/><rect x="40" y="78" width="10" height="6" fill="#1d5fb4"/>`;
  s += `<rect x="160" y="76" width="40" height="8" fill="#fff" stroke="#24364a"/><rect x="160" y="76" width="40" height="8" fill="#1d5fb4"/>`;
  s += `<text x="60" y="70" font-size="8" text-anchor="middle" fill="#10263d">left tank</text><text x="180" y="70" font-size="8" text-anchor="middle" fill="#10263d">right tank</text></g>`;
  s += `<text x="6" y="12" font-size="8" fill="#20354d">seen from behind, schematic</text>`;
  return wrap(s, 'Wing fuel tanks, unevenly filled', size);
}

/** A few labeled cards (for standard weights and the weight terms). */
export function cardsSvg(cards, hl = null, size = 280) {
  let s = `<rect width="240" height="170" fill="#1d2733"/>`;
  cards.forEach((c, i) => {
    const x = 10 + (i % 3) * 76, y = 14 + Math.floor(i / 3) * 76;
    s += `<rect x="${x}" y="${y}" width="68" height="66" rx="5" fill="${i === hl ? '#ffd84a' : '#f4f1e6'}" stroke="#555"/>`;
    s += `<text x="${x + 34}" y="${y + 28}" font-size="${c.big.length > 4 ? 13 : 18}" text-anchor="middle" font-weight="800" fill="#10263d">${esc(c.big)}</text>`;
    c.small.split('\n').forEach((ln, k) => { s += `<text x="${x + 34}" y="${y + 44 + k * 10}" font-size="8" text-anchor="middle" fill="#333">${esc(ln)}</text>`; });
  });
  return wrap(s, 'Cards', size);
}

export function sceneHtml(scene, size) {
  switch (scene.view) {
    case 'profile': return profileSvg(scene, size);
    case 'table': return tableSvg(scene, size);
    case 'beam': return beamSvg(scene, size);
    case 'lateral': return lateralSvg(size);
    case 'cards': return cardsSvg(scene.cards, scene.hl ?? null, size);
    default: return '';
  }
}
