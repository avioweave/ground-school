// Radio navigation needles: the VOR indicator (CDI). Course selector (OBS),
// needle deflection, the TO/FROM flag, which way to turn, which radial you
// are on, and a top-down map that matches the gauge. The gauge is the
// vendored AvioWeave Cockpit VOR (src/lib/gauges.js). Fictional station.

import { mapSvg } from './map.js';
import { reading, radialFromCentered, turnToward, degreesForDots } from '../../tools/vor/index.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const w360 = (d) => ((Math.round(d) % 360) + 360) % 360;
const fmt = (d) => { const v = w360(d); return String(v === 0 ? 360 : v).padStart(3, '0'); };
const rnd10 = (rng) => 10 * (1 + Math.floor(rng() * 36));
const gauge = (course, radial) => ({ type: 'vor', state: { navCourse: w360(course), navBearing: w360(radial + 180) }, label: `VOR indicator, OBS ${fmt(course)}` });

export const ITEMS = [
  { id: 'radial', short: 'RAD', label: 'What a radial is', title: 'Radials: courses FROM the station',
    text: 'A VOR station sends out 360 radials, like spokes of a wheel. A radial is named by its magnetic direction FROM the station: on the 090 radial you are east of the station.',
    scene: { map: { radial: 90, showRadialLabel: true } }, answer: 'East of the station = the 090 radial' },
  { id: 'obs', short: 'OBS', label: 'Course selector', title: 'The OBS: choose a course',
    text: 'The OBS (omni bearing selector) knob turns the card; the course you choose shows at the top. Turn it until the needle centers with a TO flag, and the number at the top is the course straight to the station.',
    scene: { gauge: { course: 0, radial: 180 } }, answer: 'Needle centered, TO: the course to the station' },
  { id: 'tofrom', short: 'TO/FR', label: 'TO / FROM flag', title: 'The TO/FROM flag',
    text: 'The flag says whether the course on the OBS would take you TO the station or FROM it. It depends only on where you are, not on which way the nose points: draw the OBS course line through the station; if you have not reached the station along it yet, TO; if you are past it, FROM.',
    scene: { map: { radial: 180, course: 0 }, gauge: { course: 0, radial: 180 } }, answer: 'South of the station, OBS 360: TO' },
  { id: 'dots', short: '2°', label: 'Needle dots', title: 'How far off: each dot is 2°',
    text: 'The needle swings across five dots each side. On a VOR each dot is 2 degrees off the course; all the way over (full scale) is 10 degrees or more.',
    scene: { gauge: { course: 0, radial: 176 } }, answer: 'Two dots = 4 degrees off course' },
  { id: 'turn', short: '↔', label: 'Which way to turn', title: 'Center the needle: fly toward it',
    text: 'With your heading close to the course on the OBS, the needle points at the course line: needle right, the course is to your right, so turn right. "Fly toward the needle."',
    scene: { gauge: { course: 0, radial: 185 } }, answer: 'Needle right: turn right' },
  { id: 'which-radial', short: 'ON?', label: 'Which radial am I on', title: 'Which radial am I on?',
    text: 'Center the needle. With a FROM flag, the OBS shows your radial. With a TO flag, you are on the opposite one: add or subtract 180.',
    scene: { gauge: { course: 270, radial: 90 } }, answer: 'OBS 270 with TO: on the 090 radial' },
  { id: 'match-map', short: 'MAP', label: 'Gauge to map', title: 'Match the gauge to the map',
    text: 'Put it together: the flag tells you which side of the station you are on along the OBS course, and the needle tells you which side of the course line. Picture the course line through the station and place yourself.',
    scene: { map: { radial: 140, course: 300 }, gauge: { course: 300, radial: 140 } }, answer: 'OBS 300, TO, needle right: south-east of the station, with the course line to your right' },
  { id: 'reverse', short: 'REV', label: 'Reverse sensing', title: 'Reverse sensing: set the course you fly',
    text: 'If you fly toward the station with the OBS set to the radial you are on, the flag says FROM and the needle works backwards. Set the OBS to the course you are actually flying (the reciprocal) so the flag says TO, and "fly toward the needle" works again.',
    scene: { map: { radial: 90, heading: 270, course: 90 } }, answer: 'Set the OBS to 270 so the flag says TO' }
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

export const MAKERS = {
  radial(item, rng) {
    const r = rnd10(rng);
    const opts = shuffle(rng, [r, r + 180, r + 90, r + 270].map(fmt));
    const ans = opts.indexOf(fmt(r));
    return {
      label: item.label, items: [item.id], question: 'Which radial is the airplane on?', hint: 'Radials are named FROM the station. Press 1-4.',
      scene: { map: { radial: r, showRadialLabel: true } }, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
      text: fmt(r), solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: fmt(r), detail: `From the station the airplane lies ${fmt(r)}°: the ${fmt(r)} radial.` })
    };
  },
  obs(item, rng) {
    const r = rnd10(rng) + Math.floor(rng() * 9) - 4;
    const target = w360(r + 180);
    const start = w360(target + 60 + Math.floor(rng() * 240));
    return {
      label: item.label, items: [item.id], question: 'Turn the OBS until the needle centers with a TO flag.', hint: 'Drag around the dial or use ← → (Shift: 10°), then press Enter.',
      scene: { map: { radial: r, small: true } }, answer: { type: 'interactive', tool: 'vor', start, options: { radial: r, label: 'VOR indicator: turn the OBS' } },
      text: `${fmt(target)} TO`, solution: target, target,
      check(v) {
        const rd = reading(v, r);
        const ok = rd.toFrom === 'TO' && Math.abs(rd.degrees) <= 2;
        let detail = `The course to the station is ${fmt(target)}.`;
        if (rd.toFrom === 'FROM' && Math.abs(rd.degrees) <= 2) detail = `Centered, but with FROM: that is ${fmt(v)}, the radial you are on. Turn 180° for TO: ${fmt(target)}.`;
        return { correct: ok, expected: `${fmt(target)} TO`, detail };
      }
    };
  },
  tofrom(item, rng) {
    const course = rnd10(rng);
    const off = pick(rng, [0, 20, -20, 40, -40, 60, -60]);
    const to = rng() < 0.5;
    const r = w360(to ? course + 180 + off : course + off);
    const rd = reading(course, r);
    const right = rd.toFrom;
    const opts = ['TO', 'FROM'];
    return {
      label: item.label, items: [item.id], question: `The OBS is set to ${fmt(course)}. What will the flag show?`, hint: 'Press 1 for TO, 2 for FROM.',
      scene: { map: { radial: r, course, heading: pick(rng, [0, 90, 180, 270]) } }, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
      text: right, solution: opts.indexOf(right),
      check: (i) => ({ correct: opts[Number(i)] === right, expected: right, detail: right === 'TO' ? `Flying ${fmt(course)} from where you are would bring you to the station: TO. (The nose direction does not matter.)` : `You are already past the station along ${fmt(course)}: FROM. (The nose direction does not matter.)` })
    };
  },
  dots(item, rng) {
    const course = rnd10(rng);
    const dots = 1 + Math.floor(rng() * 4);
    const side = rng() < 0.5 ? 1 : -1;
    const deg = degreesForDots(dots);
    // TO side: needle right when the station is right of the course, i.e. bearing = course + deg.
    const r = w360(course + 180 + side * deg);
    const opts = shuffle(rng, [deg, dots, deg * 2, deg + 5].map((x) => `${x}°`).filter((x, k, a) => a.indexOf(x) === k));
    while (opts.length < 4) opts.push(`${deg + 10 + opts.length}°`);
    const ans = opts.indexOf(`${deg}°`);
    return {
      label: item.label, items: [item.id], question: `The needle is ${dots} dot${dots > 1 ? 's' : ''} ${side > 0 ? 'right' : 'left'}. How far off course are you?`, hint: 'Each dot is 2°. Press 1-4.',
      scene: { gauge: { course, radial: r } }, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
      text: `${deg}°`, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: `${deg}°`, detail: `${dots} × 2° = ${deg}°.` })
    };
  },
  turn(item, rng) {
    const course = rnd10(rng);
    const side = rng() < 0.5 ? 1 : -1;
    const deg = 3 + Math.floor(rng() * 6);
    const fromFlag = rng() < 0.35;
    const r = fromFlag ? w360(course - side * deg) : w360(course + 180 + side * deg);
    const rd = reading(course, r);
    const right = turnToward(rd.needle) === 'right' ? 'Turn right' : 'Turn left';
    const opts = ['Turn left', 'Turn right'];
    return {
      label: item.label, items: [item.id], question: `You are heading about ${fmt(course)}, the course on the OBS. Which way do you turn to center the needle?`, hint: 'Press 1 for left, 2 for right.',
      scene: { gauge: { course, radial: r } }, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
      text: right, solution: opts.indexOf(right),
      check: (i) => ({ correct: opts[Number(i)] === right, expected: right, detail: `The needle is ${rd.needle > 0 ? 'right' : 'left'}: fly toward the needle.` })
    };
  },
  'which-radial'(item, rng) {
    const course = rnd10(rng);
    const flag = rng() < 0.5 ? 'FROM' : 'TO';
    const r = flag === 'FROM' ? course : w360(course + 180);
    const on = radialFromCentered(course, flag);
    const opts = shuffle(rng, [on, on + 180, on + 90, on + 270].map(fmt));
    const ans = opts.indexOf(fmt(on));
    return {
      label: item.label, items: [item.id], question: `Needle centered, OBS ${fmt(course)}, flag ${flag}. Which radial are you on?`, hint: 'FROM: the OBS number. TO: the opposite. Press 1-4.',
      scene: { gauge: { course, radial: r } }, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
      text: fmt(on), solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: fmt(on), detail: flag === 'FROM' ? `FROM: you are on the ${fmt(course)} radial.` : `TO: ${fmt(course)} goes to the station, so you are on the opposite radial, ${fmt(on)}.` })
    };
  },
  'match-map'(item, rng) {
    const course = rnd10(rng);
    const to = rng() < 0.5;
    const side = rng() < 0.5 ? 1 : -1;
    // the true position, and three that each get one thing wrong
    const r = w360(to ? course + 180 + side * 30 : course + side * 30);
    const cands = [r, w360(to ? course + 180 - side * 30 : course - side * 30), w360(to ? course - side * 30 : course + 180 + side * 30), w360(to ? course + side * 30 : course + 180 - side * 30)];
    const all = shuffle(rng, cands.map((x, k) => ({ x, k })));
    const ans = all.findIndex((c) => c.k === 0);
    const rd = reading(course, r);
    return {
      label: item.label, items: [item.id], question: `OBS ${fmt(course)}, flag ${rd.toFrom}, needle ${rd.needle > 0 ? 'right' : 'left'}. Which map matches?`, hint: 'Press 1-4.',
      scene: { gauge: { course, radial: r } },
      answer: { type: 'choose', options: all.map((c, k) => ({ label: `Map ${k + 1}`, scene: { map: { radial: c.x, course, thumb: true } }, size: 96 })) },
      text: `Map ${ans + 1}`, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: `Map ${ans + 1}`, detail: `${rd.toFrom}: you are ${rd.toFrom === 'TO' ? 'before' : 'past'} the station along ${fmt(course)}; needle ${rd.needle > 0 ? 'right' : 'left'}: the course line is to your ${rd.needle > 0 ? 'right' : 'left'}.` })
    };
  },
  reverse(item, rng) {
    const r = rnd10(rng);
    const inbound = w360(r + 180);
    const right = `Set the OBS to ${fmt(inbound)} so the flag says TO`;
    const opts = shuffle(rng, [right, 'Turn toward the needle as usual', `Keep the OBS on ${fmt(r)} and turn away from the station`, 'Nothing: the flag does not matter']);
    const ans = opts.indexOf(right);
    return {
      label: item.label, items: [item.id], question: `You fly toward the station on the ${fmt(r)} radial (heading ${fmt(inbound)}) with the OBS on ${fmt(r)}. The flag says FROM. What should you do?`, hint: 'Press 1-4.',
      scene: { map: { radial: r, heading: inbound, course: r } }, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
      text: right, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: right, detail: 'With FROM while flying inbound the needle works backwards (reverse sensing). Set the course you are flying.' })
    };
  }
};

export function makePrompt(itemId, rng) { return MAKERS[itemId](BY_ID.get(itemId), rng); }

export const course = {
  id: 'vor',
  kind: 'visual',
  title: 'VOR needles (CDI)',
  summary: 'The VOR indicator: the course selector, needle deflection, the TO/FROM flag, which way to turn to center the needle, which radial you are on, and a map that matches the gauge. Fictional station; not for navigation.',
  items: ITEMS,
  pools: { all: ITEMS.map((i) => i.id) },
  startSet: { all: 2 },
  levels: [{ id: 'all', title: 'Everything', pool: 'all', single: true, make: (ctx) => makePrompt(ctx.pick('all').id, ctx.rng) }],
  autoLevel() { return this.levels[0]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const item = BY_ID.get(itemId);
    return { title: item.title, text: item.text, scene: item.scene, answer: item.answer };
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    const both = scene.map && scene.gauge;
    // small: the map sits above the OBS tool, so keep both on screen.
    const s = thumb ? Math.min(size, 120) : scene.map?.small ? Math.round(size * 0.5) : both ? Math.round(size * 0.78) : size;
    if (scene.gauge) {
      const g = gauge(scene.gauge.course, scene.gauge.radial);
      const c = document.createElement('canvas');
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', g.label);
      c.style.borderRadius = '50%';
      container.append(c);
      import('../../lib/gauges.js').then((m) => m.paintGauge(c, g, s));
    }
    if (scene.map) {
      const d = document.createElement('div');
      d.innerHTML = mapSvg({ ...scene.map, size: s, thumb: thumb || scene.map.thumb });
      container.append(d.firstChild);
    }
  },
  keysLine: 'Choices: 1-4 · OBS: drag around the dial or ← → (Shift 10°), Enter checks · ?: show the answer · Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B, Chapter 16 Navigation: VOR (current revision: FAA-H-8083-25C)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aeronautical Information Manual (FAA), Chapter 1 Air Navigation: VHF omni-directional range (VOR)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' }
  ]
};

export default course;
