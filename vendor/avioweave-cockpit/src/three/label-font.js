// label-font.js - a small single-stroke capital font and a rasterizer for engraved placard labels (THROTTLE, MIXTURE,
// FLAPS, TRIM, 0 10 20 30, NOSE DN ...). Pure JS, no canvas and no three.js: node tests build the same textures the
// browser shows, and no font file has to be licensed. The letters are drawn as strokes on a 4 x 6 grid (x right,
// y up), the way engraving cutters follow a single line; the rasterizer turns the distance to the nearest stroke into
// smooth coverage, so the letters stay crisp at any texture size.
//
//   const L = rasterLabel('MIXTURE', { px: 48 });   // { w, h, alpha: Float32Array (0..1), text }

const O = [[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]];
const P = [[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]];

/** Glyph strokes: each glyph is a list of polylines in a 4 x 6 cell; `w` overrides the advance (cell units). */
export const GLYPHS = Object.freeze({
  A: [[[0, 0], [2, 6], [4, 0]], [[0.7, 2], [3.3, 2]]],
  B: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]],
  C: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]],
  D: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]],
  E: [[[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3], [3, 3]]],
  F: [[[4, 6], [0, 6], [0, 0]], [[0, 3], [3, 3]]],
  G: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 3], [2.2, 3]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[1, 6], [3, 6]], [[2, 6], [2, 0]], [[1, 0], [3, 0]]],
  J: [[[4, 6], [4, 1], [3, 0], [1, 0], [0, 1]]],
  K: [[[0, 0], [0, 6]], [[4, 6], [0, 2]], [[1.3, 3.3], [4, 0]]],
  L: [[[0, 6], [0, 0], [4, 0]]],
  M: [[[0, 0], [0, 6], [2, 3], [4, 6], [4, 0]]],
  N: [[[0, 0], [0, 6], [4, 0], [4, 6]]],
  O: [O],
  P: [P],
  Q: [O, [[2.5, 1.5], [4, 0]]],
  R: [P, [[2, 3], [4, 0]]],
  S: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]],
  T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  U: [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]],
  V: [[[0, 6], [2, 0], [4, 6]]],
  W: [[[0, 6], [1, 0], [2, 4], [3, 0], [4, 6]]],
  X: [[[0, 0], [4, 6]], [[0, 6], [4, 0]]],
  Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
  Z: [[[0, 6], [4, 6], [0, 0], [4, 0]]],
  0: [O],
  1: [[[1, 5], [2, 6], [2, 0]], [[1, 0], [3, 0]]],
  2: [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]],
  3: [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [1.5, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]],
  4: [[[3, 0], [3, 6], [0, 2], [4, 2]]],
  5: [[[4, 6], [0, 6], [0, 3.5], [3, 3.5], [4, 2.5], [4, 1], [3, 0], [1, 0], [0, 1]]],
  6: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.5], [3, 3.5], [0, 3.5]]],
  7: [[[0, 6], [4, 6], [1.5, 0]]],
  8: [[[1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3]]],
  9: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 3.5], [1, 2.5], [4, 2.5]]],
  '-': [[[0.8, 3], [3.2, 3]]],
  '.': [[[1.8, 0], [2.2, 0]]],
  '/': [[[0.5, 0], [3.5, 6]]],
  '\u00b0': { w: 2, strokes: [[[1, 6], [0.4, 5.4], [1, 4.8], [1.6, 5.4], [1, 6]]] },
  ' ': { w: 2.6, strokes: [] },
});

const CELL_W = 4, CELL_H = 6, GAP = 1.6;
const glyph = (ch) => {
  const g = GLYPHS[ch];
  if (!g) throw new Error(`label-font: no glyph for ${JSON.stringify(ch)}`);
  return Array.isArray(g) ? { w: CELL_W, strokes: g } : g;
};

/** Width of a text line in cell units (6 units = the capital height). */
export function textUnits(text) {
  let w = 0; const s = String(text);
  for (let i = 0; i < s.length; i++) w += glyph(s[i]).w + (i < s.length - 1 ? GAP : 0);
  return w;
}

/** The strokes of a text line as segments [x0, y0, x1, y1] in cell units, baseline at y = 0. */
export function textSegments(text) {
  const segs = []; let x = 0; const s = String(text);
  for (let i = 0; i < s.length; i++) {
    const g = glyph(s[i]);
    for (const line of g.strokes) for (let k = 1; k < line.length; k++) segs.push([x + line[k - 1][0], line[k - 1][1], x + line[k][0], line[k][1]]);
    x += g.w + GAP;
  }
  return segs;
}

/**
 * Rasterize a label. Options: px = capital height in pixels (default 40), stroke = stroke width as a fraction of the
 * capital height (default 0.13, a typical engraving cutter for its letter size), pad = margin in capital heights.
 * Returns { w, h, alpha, text, aspect } with alpha row 0 at the TOP (DataTexture flipY is off: callers flip v).
 */
export function rasterLabel(text, { px = 40, stroke = 0.13, pad = 0.35 } = {}) {
  const unit = px / CELL_H, half = (stroke * px) / 2, m = Math.round(pad * px);
  const segs = textSegments(text);
  const w = Math.max(4, Math.ceil((textUnits(text) * unit + 2 * m) / 4) * 4), h = Math.max(4, Math.ceil((px + 2 * m) / 4) * 4);
  const alpha = new Float32Array(w * h);
  const ox = (w - textUnits(text) * unit) / 2, oy = (h - px) / 2;
  // pixel-space segments with bounding boxes
  const S = segs.map(([a, b, c, d]) => {
    const x0 = ox + a * unit, y0 = oy + b * unit, x1 = ox + c * unit, y1 = oy + d * unit;
    return { x0, y0, x1, y1, bx0: Math.min(x0, x1) - half - 1, bx1: Math.max(x0, x1) + half + 1, by0: Math.min(y0, y1) - half - 1, by1: Math.max(y0, y1) + half + 1 };
  });
  for (let py = 0; py < h; py++) {
    const yy = h - 1 - py + 0.5;       // y up in the font, row 0 at the top of the image
    for (let pxl = 0; pxl < w; pxl++) {
      const xx = pxl + 0.5; let d = Infinity;
      for (const s of S) {
        if (xx < s.bx0 || xx > s.bx1 || yy < s.by0 || yy > s.by1) continue;
        const vx = s.x1 - s.x0, vy = s.y1 - s.y0, L2 = vx * vx + vy * vy;
        const t = L2 > 0 ? Math.max(0, Math.min(1, ((xx - s.x0) * vx + (yy - s.y0) * vy) / L2)) : 0;
        d = Math.min(d, Math.hypot(xx - s.x0 - vx * t, yy - s.y0 - vy * t));
      }
      alpha[py * w + pxl] = Math.max(0, Math.min(1, half - d + 0.5));
    }
  }
  return { w, h, alpha, text: String(text), aspect: w / h, capFraction: px / h };
}
