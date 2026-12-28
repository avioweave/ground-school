// _example: the smallest picture course that uses every answer mode.
// It is NOT in the course picker; open the page with ?dev to see it.
// Copy this folder to src/courses/<id>/ to start a new course, then read
// docs/COURSE-API.md.
//
// Teaching content: which way an arrow points, as a compass direction.

const r = (rng, lo, hi) => lo + rng() * (hi - lo);
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const wrap360 = (d) => ((Math.round(d) % 360) + 360) % 360;
const diff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const NAMES = { 0: 'north', 45: 'northeast', 90: 'east', 135: 'southeast', 180: 'south', 225: 'southwest', 270: 'west', 315: 'northwest' };

// ---- items: one per skill, in teaching order --------------------------
export const ITEMS = [
  { id: 'points', short: 'NESW', label: 'Four points', mode: 'key',
    title: 'North, east, south, west', text: 'Up is north (N), right is east (E), down is south (S), left is west (W). Press the letter for the way the arrow points.',
    example: { arrow: 90 }, answer: 'E (east)' },
  { id: 'pick', short: '1-4', label: 'Pick one', mode: 'choose',
    title: 'Directions as numbers', text: 'Directions are also numbers of degrees, clockwise from north: east 090, south 180, west 270. Pick the number with 1-4.',
    example: { arrow: 180 }, answer: '180' },
  { id: 'read', short: 'TYPE', label: 'Type it', mode: 'typed',
    title: 'Reading a direction', text: 'Halfway between north and east is 045. Type the direction to the nearest 10 and press Enter.',
    example: { arrow: 45 }, answer: '045' },
  { id: 'eight', short: 'KEYS', label: 'Eight ways', mode: 'keys',
    title: 'Diagonals with the arrow keys', text: 'Press an arrow key for up, down, left or right; press two at once (up and right) for a diagonal. The keypad numbers work too.',
    example: { arrow: 315 }, answer: 'Up-left (northwest)' },
  { id: 'dial', short: 'DIAL', label: 'Dial', mode: 'interactive',
    title: 'Set a direction on a dial', text: 'Drag the dial (or use the arrow keys, Shift for bigger steps) until the number at the top matches, then press Enter.',
    example: null, answer: 'Dial at 240' }
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// Arrow keys -> directions. Chords are written with the keys sorted: 'ArrowRight+ArrowUp'.
const EIGHT = [
  { id: '315', label: 'Up-left', keys: ['ArrowLeft+ArrowUp', '7'] },
  { id: '0', label: 'Up', keys: ['ArrowUp', '8'] },
  { id: '45', label: 'Up-right', keys: ['ArrowRight+ArrowUp', '9'] },
  { id: '270', label: 'Left', keys: ['ArrowLeft', '4'] },
  null, // the middle of the 3x3 grid is empty
  { id: '90', label: 'Right', keys: ['ArrowRight', '6'] },
  { id: '225', label: 'Down-left', keys: ['ArrowDown+ArrowLeft', '1'] },
  { id: '180', label: 'Down', keys: ['ArrowDown', '2'] },
  { id: '135', label: 'Down-right', keys: ['ArrowDown+ArrowRight', '3'] }
];

// ---- prompt makers ------------------------------------------------------
// Every prompt: { items:[id], label, question, scene, answer, text, solution, check(input) }.
// solution = an input check() accepts (tests answer with it).
// check returns { correct, expected, detail }.
export const MAKERS = {
  points(item, rng) {
    const deg = pick(rng, [0, 90, 180, 270]);
    const letter = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[deg];
    return {
      label: item.label, items: [item.id], question: 'Which way does it point?', hint: 'Press N, E, S or W.',
      scene: { arrow: deg }, answer: { type: 'key' }, text: `${letter} (${NAMES[deg]})`, solution: letter,
      check: (key) => ({ correct: String(key).toUpperCase() === letter, expected: letter, detail: `It points ${NAMES[deg]}.` })
    };
  },
  pick(item, rng) {
    const deg = pick(rng, [0, 45, 90, 135, 180, 225, 270, 315]);
    const opts = [deg, (deg + 90) % 360, (deg + 180) % 360, (deg + 270) % 360].sort(() => rng() - 0.5);
    const fmt = (d) => String(d === 0 ? 360 : d).padStart(3, '0');
    return {
      label: item.label, items: [item.id], question: 'What heading is the arrow?',
      scene: { arrow: deg }, answer: { type: 'choose', options: opts.map((d) => ({ label: fmt(d) })) }, text: fmt(deg), solution: opts.indexOf(deg),
      check: (i) => ({ correct: opts[i] === deg, expected: fmt(deg), detail: `Clockwise from north: ${fmt(deg)}.` })
    };
  },
  read(item, rng) {
    const deg = wrap360(r(rng, 0, 360));
    const near = wrap360(Math.round(deg / 10) * 10);
    const fmt = (d) => String(d === 0 ? 360 : d).padStart(3, '0');
    return {
      label: item.label, items: [item.id], question: 'What heading is the arrow?', hint: 'Type it to the nearest 10, then press Enter.', placeholder: 'For example 240',
      scene: { arrow: deg }, answer: { type: 'typed' }, text: fmt(near), solution: fmt(near),
      check: (input) => {
        const n = Number(String(input).replace(/[^0-9.-]/g, ''));
        const ok = String(input).trim() !== '' && Number.isFinite(n) && diff(n, deg) <= 6;
        return { correct: ok, expected: fmt(near), detail: `It points about ${fmt(near)}.` };
      }
    };
  },
  eight(item, rng) {
    const choice = pick(rng, EIGHT.filter(Boolean));
    return {
      label: item.label, items: [item.id], question: 'Which way does it point?', hint: 'Arrow keys (two at once for a diagonal), or 1-9.',
      scene: { arrow: Number(choice.id) }, answer: { type: 'keys', layout: 'grid', choices: EIGHT.map((c) => c && { ...c, hint: c.keys.map(prettyKey).join(' or ') }) },
      text: `${choice.label} (${NAMES[choice.id]})`, solution: choice.id, solutionKeys: choice.keys,
      check: (id) => ({ correct: id === choice.id, expected: choice.label, detail: `It points ${NAMES[choice.id]}.` })
    };
  },
  dial(item, rng) {
    const target = 10 * Math.floor(r(rng, 0, 36));
    const start = wrap360(target + 90 + r(rng, 0, 180));
    const fmt = (d) => String(d === 0 ? 360 : d).padStart(3, '0');
    return {
      label: item.label, items: [item.id], question: `Turn the dial to ${fmt(target)}.`, hint: 'Drag it or use the arrow keys (Shift = 10), then press Enter.',
      scene: null, answer: { type: 'interactive', tool: 'dial', start, options: { label: `Dial: set ${fmt(target)}` } },
      text: fmt(target), target, solution: target,
      check: (value) => ({ correct: diff(value, target) <= 5, expected: fmt(target), detail: `You set ${fmt(value)}; within 5 degrees counts.` })
    };
  }
};

function prettyKey(k) {
  return k.replace(/Arrow(Up|Down|Left|Right)/g, (_, d) => ({ Up: '↑', Down: '↓', Left: '←', Right: '→' })[d]).replace('+', '');
}

// ---- drawing --------------------------------------------------------------
function drawArrow(canvas, deg, size) {
  const dpr = globalThis.devicePixelRatio || 1;
  canvas.width = size * dpr; canvas.height = size * dpr;
  canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = size / 2;
  ctx.fillStyle = '#0c1015'; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#a3b1bf'; ctx.font = `600 ${Math.round(size / 14)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', c, 14);
  ctx.translate(c, c); ctx.rotate((deg * Math.PI) / 180);
  ctx.fillStyle = '#6cb6ff';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.36); ctx.lineTo(size * 0.09, -size * 0.18); ctx.lineTo(size * 0.03, -size * 0.18);
  ctx.lineTo(size * 0.03, size * 0.3); ctx.lineTo(-size * 0.03, size * 0.3); ctx.lineTo(-size * 0.03, -size * 0.18);
  ctx.lineTo(-size * 0.09, -size * 0.18); ctx.closePath(); ctx.fill();
  canvas.dataset.arrow = String(deg);
}

export const course = {
  id: '_example',
  kind: 'visual',
  title: 'Example: compass directions',
  summary: 'The example course from docs/COURSE-API.md: every answer mode in five small skills.',
  items: ITEMS,
  pools: { all: ITEMS.map((i) => i.id) },
  startSet: { all: 2 },
  levels: [{ id: 'all', title: 'Everything', pool: 'all', single: true, make: (ctx) => makePrompt(ctx.pick('all').id, ctx.rng) }],
  autoLevel() { return this.levels[0]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const item = BY_ID.get(itemId);
    return { title: item.title, text: item.text, scene: item.example, answer: item.answer };
  },
  renderScene(container, scene, { size = 240 } = {}) {
    container.innerHTML = '';
    if (!scene || scene.arrow === undefined) return;
    const c = document.createElement('canvas');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'An arrow pointing in some direction; north is up');
    container.append(c);
    drawArrow(c, scene.arrow, size);
  },
  sources: [{ title: 'Example course: no outside facts', url: 'https://lewismoten.github.io/avioweave-ground-school/' }]
};

export function makePrompt(itemId, rng) {
  return MAKERS[itemId](BY_ID.get(itemId), rng);
}

export default course;
