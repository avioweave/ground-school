// Flight maneuvers' airplane pictures as plane3d scenes: the real 3D trainer (Spindle), never a drawn airplane
// (Standing rule: no cartoon airplanes). Traffic-pattern legs use a world-fixed runway strip (plane3d `ground`)
// under a top view, with the airplane's heading (attitude.yaw) set relative to it; the runway strip itself stays
// fixed in world space (src/lib/plane3d.js ensureRunway), so changing yaw alone changes which leg is shown.
// Bank/attitude pictures reuse the same arrow technique as the aero course (force arrows in metres from the CG).

export const AMBER = '#ffb000', BLUE = '#5fb2ff', WHITE = '#eef3f8';
export const PLANE_DRAWINGS = ['pattern', 'bank', 'pitch'];

// Runway heading is fixed at 0/180 (world +z/-z). Standard LEFT traffic: departure/upwind along the runway
// heading (0), then a left turn to crosswind (270), left again to downwind (180, opposite the runway heading),
// left to base (90), left to final (back to 0). (AFH 3C chapter 8, Figure 8-1.)
export const LEG_HEADING = { departure: 0, upwind: 0, crosswind: 270, downwind: 180, base: 90, final: 0 };

export function patternPlane({ leg = 'downwind', labels = false } = {}) {
  const yaw = LEG_HEADING[leg] ?? 0;
  return {
    view: 'top', ground: { y: -1 }, attitude: { yaw }, from: { az: 180, el: 85, dist: 46, fit: 11 },
    labels: labels ? [{ at: [0, 1.2, -2], text: leg === 'final' ? 'lined up with the runway' : leg, align: 'center' }] : [],
    note: 'not to scale',
    alt: `Airplane seen from above, over a runway, heading ${yaw} degrees from the runway heading`
  };
}

// A level, coordinated turn seen from behind (same geometry the aero course uses): total lift tilts with the
// wings; its vertical part balances weight, its horizontal part turns the airplane. Bank + = right wing down.
export function bankPlane({ bank = 30, labels = false } = {}) {
  const W = 2.6, a = bank * Math.PI / 180, L = Math.min(W / Math.cos(a), 5.8);
  const lx = L * Math.sin(a), ly = L * Math.cos(a);
  const arrows = [
    { from: [0, 0, 0], to: [0, L, 0], color: BLUE, width: 0.15 },
    { from: [0, -0.4, 0], to: [0, -0.4 - W, 0], color: '#8d99a6', width: 0.11, frame: 'world' }
  ];
  if (bank) arrows.push({ from: [0, 0, 0], to: [0, ly, 0], color: WHITE, width: 0.08, frame: 'world' }, { from: [0, 0, 0], to: [lx, 0, 0], color: WHITE, width: 0.08, frame: 'world' });
  return {
    flight: true, attitude: { bank }, from: { az: 180, el: 3, dist: 40, fit: 7.2, look: [0, 0.2, 0] }, arrows,
    labels: labels ? [{ at: [0, L + 0.5, 0], text: 'total lift', align: 'center' }, { at: [0.3, -0.6 - W, 0], text: 'weight', align: 'left', frame: 'world' }] : [],
    note: `${bank}° bank`, alt: `Airplane from behind in a ${bank} degree bank`
  };
}

// A pitch attitude seen from the side (nose left): slow flight (nose high, low speed) or a stall break
// (an abrupt uncommanded nose-down pitch). `rate` adds a small down arrow at the nose for the stall break.
export function pitchPlane({ pitch = 0, stallBreak = false, labels = false } = {}) {
  const arrows = [];
  if (stallBreak) arrows.push({ from: [0, 1.2, -2.6], to: [0, 0.2, -2.6], color: AMBER, width: 0.13 });
  return {
    attitude: { pitch }, from: { az: 90, el: 3, dist: 34, fit: 6.4 }, arrows,
    labels: labels ? [{ at: [0, 1.6, -2.6], text: stallBreak ? 'nose drops' : `${pitch}° pitch`, align: 'center' }] : [],
    note: stallBreak ? 'an uncommanded nose-down pitch' : `${pitch}° nose ${pitch >= 0 ? 'up' : 'down'}`,
    alt: stallBreak ? 'Airplane with its nose dropping' : `Airplane pitched ${Math.abs(pitch)} degrees ${pitch >= 0 ? 'nose up' : 'nose down'}`
  };
}

export function planeScene(scene) {
  if (scene.d === 'pattern') return patternPlane(scene);
  if (scene.d === 'bank') return bankPlane(scene);
  if (scene.d === 'pitch') return pitchPlane(scene);
  return null;
}
