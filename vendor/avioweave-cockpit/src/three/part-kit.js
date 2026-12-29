// part-kit.js - shared helpers for the 3D cockpit parts (plungers, flap control, trim wheel, rudder pedals): pure-JS
// textures (no canvas, so node tests build the same meshes), engraved placard labels, small geometry helpers, and the
// level-of-detail switching every part uses. three.js is passed in (THREE), never imported.
//
// Conventions shared by every part (the same as the yoke): meters; x = the pilot's right, y = up, z = toward the pilot
// (aft). Each part documents where its mounting surface ("panel") is in its own model space.
import { rasterLabel } from './label-font.js';

export const PART_LEVELS = ['high', 'medium', 'low'];

// ------------------------------------------------------------------ pure-JS textures
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
/** Tileable value noise on an n x n grid of `cells` cells (values 0..1). */
export function valueNoise(n, cells, seed) {
  const r = rng(seed), g = Array.from({ length: cells * cells }, r), out = new Float32Array(n * n);
  const at = (i, j) => g[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = (x / n) * cells, fy = (y / n) * cells, i = Math.floor(fx), j = Math.floor(fy);
    let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    out[y * n + x] = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  }
  return out;
}
/** Height field (w x h, row-major) -> tangent-space normal map bytes. wrap = tileable edges. */
export function normalMapFrom(hf, w, h, strength, wrap = true) {
  const d = new Uint8Array(w * h * 4);
  const at = (x, y) => {
    if (wrap) return hf[((y + h) % h) * w + ((x + w) % w)];
    return hf[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const hx = at(x + 1, y) - at(x - 1, y), hy = at(x, y + 1) - at(x, y - 1);
    let nx = -hx * strength, ny = -hy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  return d;
}
export function dataTexture(THREE, data, w, h, { repeat = true, srgb = false } = {}) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
/** Two shared surface normal maps: a molded plastic grain and a fine noise (paint, rubber, metal). */
export function surfaceNormals(THREE) {
  // (callers dispose both; an unused one is cheap)
  const grain = dataTexture(THREE, normalMapFrom(valueNoise(128, 32, 5), 128, 128, 5), 128, 128);
  const fine = dataTexture(THREE, normalMapFrom(valueNoise(64, 32, 3), 64, 64, 2), 64, 64);
  return { grain, fine };
}

// ------------------------------------------------------------------ geometry helpers
export function roundedRect(THREE, w, h, r, cx = 0, cy = 0) {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function roundedRectPath(THREE, w, h, r, cx = 0, cy = 0) {
  const p = new THREE.Path(), x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  // clockwise (a hole)
  p.moveTo(x + r, y); p.quadraticCurveTo(x, y, x, y + r); p.lineTo(x, y + h - r); p.quadraticCurveTo(x, y + h, x + r, y + h);
  p.lineTo(x + w - r, y + h); p.quadraticCurveTo(x + w, y + h, x + w, y + h - r); p.lineTo(x + w, y + r); p.quadraticCurveTo(x + w, y, x + w - r, y); p.lineTo(x + r, y);
  return p;
}
/** Extrude a shape along +z from z0 to z0 + depth, with an optional bevel (kept inside the depth). */
export function extrude(THREE, shape, depth, { bevel = 0, curveSegments = 8, bevelSegments = 2, z0 = 0 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0002, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments });
  g.translate(0, 0, z0 + bevel);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.02, uv.getY(i) / 0.02);
  return g;
}
/** A rounded slab centered on the origin, depth along z. */
export function slab(THREE, w, h, d, r, bevel = 0, curveSegments = 6, bevelSegments = 2) {
  return extrude(THREE, roundedRect(THREE, w - 2 * bevel, h - 2 * bevel, Math.max(0.0005, r - bevel)), d, { bevel, curveSegments, bevelSegments, z0: -d / 2 });
}
/** A cylinder along z from z0 to z1. */
export function cylZ(THREE, r0, r1, z0, z1, radial, open = false) {
  const g = new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), radial, 1, open);
  g.rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2);
  return g;
}
/** A cylinder along x centered on (0, y, z). */
export function cylX(THREE, r, len, radial, y = 0, z = 0) {
  const g = new THREE.CylinderGeometry(r, r, len, radial, 1, false);
  g.rotateZ(Math.PI / 2); g.translate(0, y, z);
  return g;
}
/** A lathe around z from [radius, z] points (z toward the pilot). */
export function latheZ(THREE, pts, segments) {
  // LatheGeometry spins (x = radius, y = height) around y; rotateX(+90 deg) turns height y into +z
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(Math.max(0, r), z)), segments);
  g.rotateX(Math.PI / 2);
  return g;
}
export function mesh(THREE, g, m, parent, name) { const o = new THREE.Mesh(g, m); o.name = name; parent.add(o); return o; }
export function anchor(THREE, name, parent, x, y, z) { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); return o; }

// ------------------------------------------------------------------ engraved labels
/**
 * An engraved placard: a thin painted plate with white-filled engraved capitals on its +z face, centered on the
 * origin. capHeight = letter height in meters (placards in light airplanes typically use 3-6 mm capitals).
 * Returns { mesh, materials, textures, width, height }.
 */
export function labelPlate(THREE, text, { capHeight = 0.005, thickness = 0.0012, plate = 0x1b1c1f, fill = 0xe9e6dc, px = 48, name = 'label' } = {}) {
  const L = rasterLabel(text, { px });
  const height = capHeight / L.capFraction, width = height * L.aspect;
  const { w, h, alpha } = L;
  const color = new Uint8Array(w * h * 4), height01 = new Float32Array(w * h);
  const pc = [(plate >> 16) & 255, (plate >> 8) & 255, plate & 255], fc = [(fill >> 16) & 255, (fill >> 8) & 255, fill & 255];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const src = y * w + x, dst = (h - 1 - y) * w + x;        // flip rows: DataTexture row 0 = v 0 = the bottom
    const a = alpha[src], i = dst * 4;
    for (let c = 0; c < 3; c++) color[i + c] = pc[c] + (fc[c] - pc[c]) * a;
    color[i + 3] = 255; height01[dst] = -a;                  // engraved: the letters are cut into the plate
  }
  const map = dataTexture(THREE, color, w, h, { repeat: false, srgb: true });
  const normalMap = dataTexture(THREE, normalMapFrom(height01, w, h, 1.6, false), w, h, { repeat: false });
  const face = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.55, metalness: 0.05, name: `${name}-face` });
  const edge = new THREE.MeshStandardMaterial({ color: plate, roughness: 0.55, metalness: 0.05, name: `${name}-edge` });
  const g = new THREE.BoxGeometry(width, height, thickness);
  const o = new THREE.Mesh(g, [edge, edge, edge, edge, face, edge]); o.name = name;
  o.userData.label = text;
  return { mesh: o, materials: [face, edge], textures: [map, normalMap], width, height };
}

// ------------------------------------------------------------------ levels of detail
export function countTriangles(root) {
  let triangles = 0, drawCalls = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry; drawCalls += Array.isArray(o.material) ? Math.max(1, g.groups.length) : 1;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return { triangles: Math.round(triangles), drawCalls };
}

/**
 * Level switching shared by the parts. levels[k] = { groups: [Group, ...] } (the level's meshes, spread over the
 * part's moving pivots). center = an Object3D whose distance to the camera picks the level in 'auto'.
 */
export function lodSwitch(THREE, { group, built, levels, distances, center }) {
  let choice = built[0], current = built[0];
  function show(k) { current = k; for (const key of built) for (const g of levels[key].groups) g.visible = key === k; }
  function setLevel(k) {
    choice = k === 'auto' ? 'auto' : built.includes(k) ? k : built[0];
    if (choice !== 'auto') show(choice);
    return choice;
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  function update(camera) {
    if (choice !== 'auto' || !camera) return current;
    group.updateWorldMatrix(true, true);
    const d = camera.getWorldPosition(a).distanceTo(center.getWorldPosition(b));
    const i = built.indexOf(current), limit = (k) => distances[k] ?? 0;
    let want = built[0];
    for (const k of built) if (d >= limit(k) * (built.indexOf(k) <= i ? 0.9 : 1.1)) want = k;
    if (want !== current) show(want);
    return current;
  }
  function lodStats() {
    return Object.fromEntries(built.map((k) => {
      let t = 0, dc = 0;
      for (const g of levels[k].groups) { const s = countTriangles(g); t += s.triangles; dc += s.drawCalls; }
      return [k, { triangles: t, drawCalls: dc, distance: distances[k] ?? 0 }];
    }));
  }
  return { show, setLevel, update, lodStats, get level() { return current; }, get levelChoice() { return choice; } };
}

/** Make the per-level groups: one Group per pivot name per level, added to the given pivots. */
export function levelGroups(THREE, built, pivots, prefix) {
  const levels = {};
  for (const k of built) {
    const groups = {};
    for (const [name, pivot] of Object.entries(pivots)) { const g = new THREE.Group(); g.name = `${prefix}-${name}-${k}`; pivot.add(g); groups[name] = g; }
    levels[k] = { key: k, ...groups, groups: Object.values(groups) };
  }
  return levels;
}

/** Dispose a part: detach, free geometries, materials and textures. */
export function disposePart(group, materials, textures) {
  group.parent?.remove(group);
  group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  for (const m of materials) if (m && m.isMaterial) m.dispose();
  for (const t of textures) t?.dispose?.();
}
