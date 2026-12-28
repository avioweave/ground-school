// layout.js - works out where every gauge goes, in pixels. Pure math, no DOM, so it is easy to test.
//
// The dashboard is a grid of equal cells, like a spreadsheet. A gauge takes one cell unless its `span` says
// more ([2, 1] = two cells wide, one tall). Gauges with a `cell` ([column, row], counting from 1) go exactly
// there; the rest fill the first free spots in reading order: left to right, then the next row.

import { ConfigError } from './config.js';

// Decide the grid position of every gauge. Takes a normalized config (see normalizeConfig).
// Returns { columns, rows, places: [{ col, row, colSpan, rowSpan }] } with col/row counted from 0.
export function placeGauges(config) {
  const { columns } = config;
  const taken = [];                                   // taken[row][col] = index of the gauge there
  const isFree = (c, r, cs, rs) => {
    if (c + cs > columns) return false;
    if (config.rows && r + rs > config.rows) return false;
    for (let y = r; y < r + rs; y++) for (let x = c; x < c + cs; x++) if (taken[y]?.[x] !== undefined) return false;
    return true;
  };
  const take = (i, c, r, cs, rs) => {
    for (let y = r; y < r + rs; y++) { taken[y] ??= []; for (let x = c; x < c + cs; x++) taken[y][x] = i; }
    return { col: c, row: r, colSpan: cs, rowSpan: rs };
  };
  const places = new Array(config.gauges.length);
  const spanOf = (g) => [Math.min(g.span[0], columns), config.rows ? Math.min(g.span[1], config.rows) : g.span[1]];

  // 1. gauges with a fixed cell
  config.gauges.forEach((g, i) => {
    if (!g.cell) return;
    const [cs, rs] = spanOf(g);
    const c = g.cell[0] - 1, r = g.cell[1] - 1;
    if (!isFree(c, r, cs, rs)) {
      throw new ConfigError(`gauges[${i}] (${g.type}) at cell [${g.cell}] is off the grid or overlaps another gauge`);
    }
    places[i] = take(i, c, r, cs, rs);
  });
  // 2. everything else, first free spot in reading order
  config.gauges.forEach((g, i) => {
    if (g.cell) return;
    const [cs, rs] = spanOf(g);
    const limit = config.rows ?? Infinity;
    for (let r = 0; r < limit && !places[i]; r++) {
      for (let c = 0; c + cs <= columns && !places[i]; c++) if (isFree(c, r, cs, rs)) places[i] = take(i, c, r, cs, rs);
      if (r > 1000) break;                            // safety net; never reached with sane configs
    }
    if (!places[i]) {
      throw new ConfigError(`no room for gauges[${i}] (${g.type}): ${columns} x ${config.rows} cells are full. Add rows or columns.`);
    }
  });
  const rows = config.rows ?? Math.max(1, taken.length);
  return { columns, rows, places };
}

// The dashboard's outer size in pixels. `available` is the room the page offers ({ width, height }); it is
// used when the config gives only an aspect ratio, or nothing at all.
export function dashboardSize(config, grid, available = {}) {
  const s = config.size;
  const room = available.width > 0 ? available.width : 800;
  let width, height;
  if (s.width && s.height) { width = s.width; height = s.height; }
  else if (s.aspect) {
    if (s.width) { width = s.width; height = width / s.aspect; }
    else if (s.height) { height = s.height; width = height * s.aspect; }
    else { width = room; height = width / s.aspect; }
  } else {
    // no size: use the room's width and make the cells square
    width = s.width || room;
    const cell = (width - 2 * config.padding - (grid.columns - 1) * config.gap) / grid.columns;
    height = s.height || 2 * config.padding + grid.rows * cell + (grid.rows - 1) * config.gap;
  }
  // shrink (keeping the shape) to fit maxWidth / maxHeight, and the room's height when it is given (mount option
  // fit: 'contain'); an exact width x height is never shrunk by the room
  const exact = s.width && s.height;
  const roomH = !exact && available.height > 0 ? available.height / height : 1;
  const k = Math.min(1, s.maxWidth ? s.maxWidth / width : 1, s.maxHeight ? s.maxHeight / height : 1, roomH);
  return { width: Math.round(width * k), height: Math.round(height * k) };
}

// Everything at once: { width, height, columns, rows, cellWidth, cellHeight, items: [{ index, type, x, y, w, h, ... }] }
export function computeLayout(config, available = {}) {
  const grid = placeGauges(config);
  const { width, height } = dashboardSize(config, grid, available);
  const { padding, gap } = config;
  const cellWidth = Math.max(1, (width - 2 * padding - (grid.columns - 1) * gap) / grid.columns);
  const cellHeight = Math.max(1, (height - 2 * padding - (grid.rows - 1) * gap) / grid.rows);
  const items = grid.places.map((p, index) => ({
    index,
    type: config.gauges[index].type,
    ...p,
    x: Math.round(padding + p.col * (cellWidth + gap)),
    y: Math.round(padding + p.row * (cellHeight + gap)),
    w: Math.round(p.colSpan * cellWidth + (p.colSpan - 1) * gap),
    h: Math.round(p.rowSpan * cellHeight + (p.rowSpan - 1) * gap),
  }));
  return { width, height, columns: grid.columns, rows: grid.rows, cellWidth, cellHeight, items };
}
