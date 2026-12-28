import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bearing, distanceNm, mmPerMile, milesToMm, mmToMiles, nmToSm, smToNm, trueToMagnetic, magneticToTrue,
  classifyCourse, classifyDistance, localToChart, chartToLocal, edgeBearing, rotForBearing, rotateAbout,
  rotateDrag, moveDrag, keyNudge, meridianReadings, parallelReadings, pickByDirection, edgeAlignment,
  scaleReading, idealPose, angleDiff, lineAngleDiff, fmtCourse, courseRound, SECTIONAL_SCALE, WAC_SCALE
} from '../src/tools/plotter/geometry.js';

const near = (a, b, eps = 1e-6, msg) => assert.ok(Math.abs(a - b) <= eps, msg || `${a} != ${b}`);

test('course angle: cardinal and diagonal bearings in chart (y down) coordinates', () => {
  const o = { x: 0, y: 0 };
  near(bearing(o, { x: 0, y: -10 }), 0);
  near(bearing(o, { x: 10, y: 0 }), 90);
  near(bearing(o, { x: 0, y: 10 }), 180);
  near(bearing(o, { x: -10, y: 0 }), 270);
  near(bearing(o, { x: 10, y: -10 }), 45);
  near(bearing(o, { x: -10, y: 10 }), 225);
});

test('angle differences wrap at 360 and lines ignore direction', () => {
  near(angleDiff(359, 1), 2);
  near(angleDiff(10, 190), 180);
  near(lineAngleDiff(10, 190), 0);
  near(lineAngleDiff(10, 100), 90);
  assert.equal(fmtCourse(5.4), '005');
  assert.equal(courseRound(0.2), 360);
});

test('scale conversion: 1:500,000 and 1:1,000,000', () => {
  near(mmPerMile('nm', SECTIONAL_SCALE), 3.704);
  near(mmPerMile('sm', SECTIONAL_SCALE), 3.218688);
  near(mmPerMile('nm', WAC_SCALE), 1.852);
  near(milesToMm(10, 'nm'), 37.04);
  near(mmToMiles(37.04, 'nm'), 10);
  near(nmToSm(100), 115.0779, 1e-3);
  near(smToNm(nmToSm(42)), 42);
});

test('distance in NM between chart points', () => {
  near(distanceNm({ x: 0, y: 0 }, { x: 37.04, y: 0 }), 10);
  near(distanceNm({ x: 0, y: 0 }, { x: 3 * 3.704, y: 4 * 3.704 }), 5);
  near(distanceNm({ x: 0, y: 0 }, { x: 18.52, y: 0 }, WAC_SCALE), 10);
});

test('variation: east is least, west is best', () => {
  assert.equal(trueToMagnetic(77, 6, 'W'), 83);
  assert.equal(trueToMagnetic(250, 8, 'E'), 242);
  assert.equal(trueToMagnetic(356, 6, 'W'), 2);
  assert.equal(trueToMagnetic(3, 5, 'E'), 358);
  assert.equal(trueToMagnetic(100, -6), 106); // signed: west negative
  assert.equal(magneticToTrue(83, 6, 'W'), 77);
});

test('reciprocal detection and course tolerance', () => {
  assert.equal(classifyCourse(65, 65).result, 'ok');
  assert.equal(classifyCourse(67, 65).result, 'ok');
  assert.equal(classifyCourse(68, 65).result, 'wrong');
  assert.equal(classifyCourse(245, 65).result, 'reciprocal');
  assert.equal(classifyCourse(247, 65).result, 'reciprocal');
  assert.equal(classifyCourse(1, 359).result, 'ok');
  assert.equal(classifyCourse(179, 359).result, 'reciprocal');
  assert.equal(classifyCourse('', 10).result, 'wrong');
});

test('distance tolerance and wrong-scale detection', () => {
  assert.equal(classifyDistance(37, 36.8).result, 'ok');
  assert.equal(classifyDistance(35.9, 36.8).result, 'ok');
  assert.equal(classifyDistance(42, 36.8).result, 'statute');   // 42.35 SM
  assert.equal(classifyDistance(74, 36.8).result, 'wac');       // read the WAC NM scale on a sectional
  assert.equal(classifyDistance(85, 36.8).result, 'wac-statute');
  assert.equal(classifyDistance(50, 36.8).result, 'wrong');
  // Very short distances: SM and NM are within tolerance, so it is just ok/wrong.
  assert.equal(classifyDistance(5, 4.5).result, 'ok');
});

test('local/chart transforms round-trip and rotate correctly', () => {
  const pose = { x: 10, y: 20, rot: 90 };
  const p = localToChart(pose, { x: 5, y: 0 });
  near(p.x, 10); near(p.y, 25); // +x local points south (down) when rot = 90
  const back = chartToLocal(pose, p);
  near(back.x, 5); near(back.y, 0);
  near(edgeBearing({ x: 0, y: 0, rot: 0 }), 90);
  near(edgeBearing({ x: 0, y: 0, rot: rotForBearing(33) }), 33);
});

test('drag math: move follows the pointer, rotate turns about the hole', () => {
  const s = { x: 50, y: 50, rot: 0 };
  assert.deepEqual(moveDrag(s, { x: 1, y: 1 }, { x: 4, y: -3 }), { x: 53, y: 46, rot: 0 });
  // Grab a handle at +20 mm east of the hole, swing it to 20 mm south: +90 degrees.
  const r = rotateDrag(s, { x: 70, y: 50 }, { x: 50, y: 70 });
  near(r.rot, 90); near(r.x, 50); near(r.y, 50);
  // Across the -180/180 seam the change stays small.
  const r2 = rotateDrag({ x: 0, y: 0, rot: 10 }, { x: -10, y: -0.1 }, { x: -10, y: 0.1 });
  near(r2.rot, 10 - 1.1458, 1e-3);
  // Rotating about another pivot moves the hole too.
  const r3 = rotateAbout({ x: 10, y: 0, rot: 0 }, 90, { x: 0, y: 0 });
  near(r3.x, 0); near(r3.y, 10); near(r3.rot, 90);
});

test('keyboard nudges move and rotate in steps', () => {
  const s = { x: 0, y: 0, rot: 0 };
  assert.deepEqual(keyNudge(s, 'ArrowRight'), { x: 1, y: 0, rot: 0 });
  assert.deepEqual(keyNudge(s, 'ArrowUp', { shift: true }), { x: 0, y: -5, rot: 0 });
  near(keyNudge(s, 'e').rot, 1);
  near(keyNudge(s, 'q', { shift: true }).rot, 350);
  near(keyNudge(s, ']', { alt: true }).rot, 0.2);
  assert.equal(keyNudge(s, 'x'), null);
});

test('protractor readings: outer 0-180, inner 180-360, one is the course', () => {
  for (const tc of [65, 102.7, 245, 279.4, 10, 350]) {
    const r = meridianReadings({ x: 0, y: 0, rot: rotForBearing(tc) });
    assert.ok(r.outer >= 0 && r.outer < 180);
    near(r.inner, r.outer + 180);
    assert.ok(angleDiff(r.outer, tc) < 1e-6 || angleDiff(r.inner, tc) < 1e-6);
    // Flipping the plotter end for end gives the same two numbers.
    const f = meridianReadings({ x: 0, y: 0, rot: rotForBearing(tc + 180) });
    near(f.outer, r.outer);
  }
  const a = { x: 0, y: 0 }, b = { x: 10, y: -10 };
  assert.equal(pickByDirection([45, 225], a, b), 45);
  assert.equal(pickByDirection([45, 225], b, a), 225);
});

test('inner (parallel) scale readings for near north-south courses', () => {
  const r = parallelReadings({ x: 0, y: 0, rot: rotForBearing(347) });
  near(r.north, 347); near(r.south, 167); assert.equal(r.usable, true);
  assert.equal(parallelReadings({ x: 0, y: 0, rot: rotForBearing(60) }).usable, false);
});

test('edge alignment detects the edge lying on the course line', () => {
  const a = { x: 0, y: 0 }, b = { x: 30, y: -30 };
  const pose = { x: 15, y: -15, rot: rotForBearing(45) };
  assert.equal(edgeAlignment(pose, a, b).aligned, true);
  assert.equal(edgeAlignment({ ...pose, rot: pose.rot + 180 }, a, b).aligned, true);
  assert.equal(edgeAlignment({ ...pose, rot: pose.rot + 4 }, a, b).aligned, false);
  assert.equal(edgeAlignment({ ...pose, x: pose.x + 3 }, a, b).aligned, false);
});

test('scale reading and the ideal placement', () => {
  const a = { x: 0, y: 100 }, b = { x: 37.04 * 3, y: 100 }; // 30 NM due east
  const ideal = idealPose(a, b, { meridians: [50], parallels: [], zeroX: -120 });
  near(ideal.tc, 90);
  near(scaleReading(ideal.measure, a, 'sectional-nm', -120), 0);
  near(scaleReading(ideal.measure, b, 'sectional-nm', -120), 30);
  near(scaleReading(ideal.measure, b, 'sectional-sm', -120), nmToSm(30));
  near(ideal.protractor.x, 50); near(ideal.protractor.y, 100);
  near(meridianReadings(ideal.protractor).outer, 90);
  const ns = idealPose({ x: 0, y: 0 }, { x: -5, y: 60 }, { meridians: [10], parallels: [30] });
  assert.equal(ns.useParallel, true);
  near(ns.protractor.y, 30);
});
