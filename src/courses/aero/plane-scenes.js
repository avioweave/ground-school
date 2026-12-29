// The aerodynamics course's airplane pictures as plane3d scenes: the real 3D Needle with 3D force arrows (never a
// drawn airplane). Arrows are in metres from the center of gravity: x to the airplane's right, y up, z toward the tail
// (the nose points to -z). Words (labels) appear only on intro cards; questions show the arrows alone.

export const AMBER = '#ffb000', BLUE = '#5fb2ff', GRAY = '#8d99a6', WHITE = '#eef3f8';
export const PLANE_DRAWINGS = ['forces', 'turn', 'ground'];

// The four forces seen from the left side (nose to the left), straight and level. Not to scale: in steady flight lift
// and weight are many times thrust and drag; equal arrows keep the picture readable (the caption says so).
const FORCE_ARROWS = {
  lift: { from: [0, 0.7, 0], to: [0, 4.4, 0] },
  weight: { from: [0, -0.7, 0], to: [0, -4.4, 0] },
  thrust: { from: [0, 0.1, -2.7], to: [0, 0.1, -6.2] },
  drag: { from: [0, 0.1, 5.6], to: [0, 0.1, 9.1] }
};
const FORCE_LABEL = { lift: [[0.0, 4.9, 0], 'Lift', 'center'], weight: [[0, -4.9, 0], 'Weight', 'center'], thrust: [[0, 1.1, -4.6], 'Thrust', 'center'], drag: [[0, 1.2, 7.6], 'Drag', 'center'] };

export function forcesPlane({ hl = null, labels = false } = {}) {
  const arrows = Object.entries(FORCE_ARROWS).map(([f, a]) => ({ ...a, color: f === hl ? AMBER : hl ? GRAY : BLUE, width: f === hl ? 0.2 : 0.14 }));
  return {
    flight: true, from: { az: 270, el: 4, dist: 40, fit: 9.8, look: [0, 0, 1.4] }, arrows,
    labels: labels ? Object.entries(FORCE_LABEL).map(([, [at, text, align]]) => ({ at, text, align })) : [],
    note: 'not to scale',
    alt: hl ? 'Airplane from the side with four force arrows, one highlighted' : 'Airplane from the side with four force arrows'
  };
}

// A banked turn seen from behind: total lift tilts with the wings (body frame); its vertical part balances weight and
// its horizontal part points into the turn (world frame). Bank + = right wing down, a turn to the right.
export function turnPlane({ bank = 30, labels = false, hl = null } = {}) {
  const W = 2.6, a = bank * Math.PI / 180, L = Math.min(W / Math.cos(a), 5.6);   // lift grows so its vertical part = weight
  const lx = L * Math.sin(a), ly = L * Math.cos(a);
  const c = (k, base) => (hl === k ? AMBER : hl ? GRAY : base);
  const arrows = [
    { from: [0, 0, 0], to: [0, L, 0], color: c('lift', BLUE), width: 0.15 },
    { from: [0, -0.4, 0], to: [0, -0.4 - W, 0], color: GRAY, width: 0.11, frame: 'world' }
  ];
  if (bank) arrows.push({ from: [0, 0, 0], to: [0, ly, 0], color: c('vertical', WHITE), width: 0.08, frame: 'world' },
    { from: [0, 0, 0], to: [lx, 0, 0], color: c('horizontal', WHITE), width: 0.08, frame: 'world' });
  const lab = [];
  if (labels) {
    lab.push({ at: [0, L + 0.5, 0], text: 'total lift', align: 'center' }, { at: [0.3, -0.6 - W, 0], text: 'weight', align: 'left', frame: 'world' });
    if (bank) lab.push({ at: [-0.2, ly + 0.45, 0], text: 'vertical part', align: 'right', frame: 'world' }, { at: [lx * 0.6, -1.1, 0], text: 'horizontal part', align: 'center', frame: 'world' });
  }
  return { flight: true, attitude: { bank }, from: { az: 180, el: 3, dist: 40, fit: 7.2, look: [0, 0.2, 0] }, arrows, labels: lab, note: `${bank}° bank`,
    alt: `Airplane from behind in a ${bank} degree bank with its lift arrow` };
}

// Ground effect: Needle just above the runway, gear up in the flare, wing about a quarter of its span up. A double
// arrow marks the height; words only on the intro.
export function groundPlane({ labels = false } = {}) {
  const y = -1.65;               // the runway surface (world height; Needle's wheels touch at 0)
  const CG_Y = 1.16, gy = y - CG_Y, wing = 0.12, mid = (gy + wing) / 2, x = -3.2, z = -0.5;   // relative to the CG
  return {
    flight: true, ground: { y }, from: { az: 270, el: 7, dist: 40, fit: 7.5, look: [0, -1.1, 0.9] },
    arrows: [{ from: [x, mid, z], to: [x, wing, z], color: WHITE, width: 0.06, frame: 'world' }, { from: [x, mid, z], to: [x, gy, z], color: WHITE, width: 0.06, frame: 'world' }],
    labels: labels ? [{ at: [x, mid, z + 0.4], text: 'less than a wingspan up', align: 'left', frame: 'world' }] : [],
    note: 'just above the runway',
    alt: 'Airplane flying just above a runway'
  };
}

export function planeScene(scene) {
  if (scene.d === 'forces') return forcesPlane(scene);
  if (scene.d === 'turn') return turnPlane(scene);
  if (scene.d === 'ground') return groundPlane(scene);
  return null;
}
