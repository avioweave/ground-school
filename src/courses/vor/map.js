// Top-down map for the VOR course: the station, its compass rose (magnetic
// north up), the course line set on the OBS, and the airplane. SVG strings,
// no DOM. Distances are not to scale.

const SVGNS = 'http://www.w3.org/2000/svg';
const f = (n) => Number(n.toFixed(2));
const rad = (d) => (d * Math.PI) / 180;
const pt = (deg, r) => ({ x: Math.sin(rad(deg)) * r, y: -Math.cos(rad(deg)) * r });

/**
 * mapSvg({ radial, heading, course, dist, size, showCourse, label })
 * radial: where the airplane is, as seen from the station (degrees magnetic)
 * heading: which way the airplane points; course: the OBS course line (or null)
 */
export function mapSvg({ radial, heading = null, course = null, dist = 62, size = 240, showRadialLabel = false, thumb = false } = {}) {
  let s = `<rect x="-100" y="-100" width="200" height="200" fill="#e9efe2"/>`;
  // compass rose around the station
  s += `<circle r="80" fill="none" stroke="#1d5fb4" stroke-width="0.8"/>`;
  for (let d = 0; d < 360; d += 10) {
    const a = pt(d, 80), b = pt(d, d % 30 === 0 ? 72 : 76);
    s += `<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}" stroke="#1d5fb4" stroke-width="0.8"/>`;
    if (d % 90 === 0 && !thumb) { const c = pt(d, 89); s += `<text x="${f(c.x)}" y="${f(c.y + 3.5)}" font-size="10" text-anchor="middle" fill="#1d5fb4" font-weight="700">${String(d).padStart(3, '0')}</text>`; }
  }
  if (!thumb) s += `<text x="-96" y="-88" font-size="8" fill="#456">magnetic north up</text>`;
  // OBS course line through the station, with an arrow showing its direction
  if (course !== null && course !== undefined) {
    const a = pt(course + 180, 95), b = pt(course, 95), m = pt(course, 50);
    s += `<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}" stroke="#a3277f" stroke-width="2" stroke-dasharray="6 4"/>`;
    s += `<path transform="translate(${f(m.x)} ${f(m.y)}) rotate(${course})" d="M0 -8 L-6 4 L6 4Z" fill="#a3277f"/>`;
    if (!thumb) { const l = pt(course, 34); s += `<text x="${f(l.x + 8)}" y="${f(l.y)}" font-size="10" fill="#a3277f" font-weight="700">OBS ${String(course).padStart(3, '0')}</text>`; }
  }
  // the station
  s += `<polygon points="${[0, 60, 120, 180, 240, 300].map((d) => { const p = pt(d + 30, 7); return `${f(p.x)},${f(p.y)}`; }).join(' ')}" fill="#fff" stroke="#1d5fb4" stroke-width="1.6"/><circle r="1.8" fill="#1d5fb4"/>`;
  // the airplane
  const ap = pt(radial, dist);
  if (showRadialLabel && !thumb) s += `<line x1="0" y1="0" x2="${f(ap.x)}" y2="${f(ap.y)}" stroke="#555" stroke-width="0.8" stroke-dasharray="2 2"/>`;
  const h = heading === null || heading === undefined ? radial + 180 : heading;
  s += `<g transform="translate(${f(ap.x)} ${f(ap.y)}) rotate(${h})"><path d="M0 -11 L2 -4 L11 1 L11 4 L2 2 L1.5 8 L4.5 10.5 L4.5 12 L0 11 L-4.5 12 L-4.5 10.5 L-1.5 8 L-2 2 L-11 4 L-11 1 L-2 -4 Z" fill="#111" stroke="#fff" stroke-width="0.8"/></g>`;
  const wh = ` width="${size}" height="${size}"`;
  return `<svg xmlns="${SVGNS}" viewBox="-100 -100 200 200"${wh} role="img" aria-label="Map seen from above: the VOR station in the middle and the airplane on the ${String(Math.round(((radial % 360) + 360) % 360)).padStart(3, '0')} radial" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:10px">${s}</svg>`;
}
