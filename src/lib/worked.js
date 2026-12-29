// Worked examples, then fading (docs/COURSE-API.md "Worked examples"): for a
// calculation, first a fully worked example step by step, then the same kind
// of problem with one step blank, then the learner solves every step alone.
// Every step is one key (choices), untimed. A course gives problem makers;
// the level keeps where each learner is in the sequence and the page draws the
// worksheet (scene.worked, see workedHtml).
//
//   problems: { [itemId]: (rng) => ({
//     title: 'Loaded CG',                         // the worksheet heading
//     given: [['Fuel', '30 gal at 63 in'], ...],   // what the problem gives
//     steps: [{ label: 'Fuel weight', work: '30 gal × 6 lb', show: '180 lb', value: 180,
//               wrong: [240, 225, 5],              // wrong values (typical mistakes); formatted with `fmt`
//               wrongWork: ['30 gal × 7.5 lb', '30 gal ÷ 6 lb', '30 + 6'],   // wrong ways for the example stage
//               why: 'Avgas weighs 6 lb per gallon.' }, ...],
//     fmt: (v) => `${v} lb`                       // optional: how a value is shown (default: step.show style)
//   }) }

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];
export const STAGES = ['example', 'faded', 'alone'];
const TOPIC = { example: 'Worked example', faded: 'One step blank', alone: 'Your turn' };

/** Four distinct option strings: the right one plus wrong ones (padded with nearby values if needed). */
export function stepOptions(rng, step, fmt) {
  const right = fmt(step.value, step);
  let wrong = uniq((step.wrong || []).map((w) => (typeof w === 'string' ? w : fmt(w, step)))).filter((w) => w !== right);
  for (let k = 1; wrong.length < 3 && k < 40; k++) {
    const v = typeof step.value === 'number' ? step.value + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (step.pad || Math.max(1, Math.round(Math.abs(step.value) * 0.1))) : null;
    if (v == null) break;
    const s = fmt(v, step);
    if (s !== right && !wrong.includes(s)) wrong.push(s);
  }
  return shuffle(rng, [right, ...wrong.slice(0, 3)]);
}

/** The worksheet scene for a problem at a step: rows before `at` fully worked; row `at` per stage. */
export function workedScene(problem, stage, at, blank = -1) {
  const rows = problem.steps.map((s, k) => {
    if (stage === 'faded') return { label: s.label, work: s.work, show: k === blank ? '?' : s.show, now: k === blank };
    if (k < at) return { label: s.label, work: s.work, show: s.show };
    if (k === at) return stage === 'example' ? { label: s.label, work: '?', show: s.show, now: true } : { label: s.label, work: '', show: '?', now: true };
    return { label: s.label, work: '', show: '', later: true };
  });
  return { worked: { title: problem.title, given: problem.given, rows, stage } };
}

/** One step as a prompt (kind 'worked'). */
export function stepPrompt(item, problem, stage, at, rng, blank = -1) {
  const k = stage === 'faded' ? blank : at;
  const step = problem.steps[k];
  const n = problem.steps.length;
  const fmt = problem.fmt || ((v, s) => s.showFor ? s.showFor(v) : String(v));
  let opts, right, question;
  if (stage === 'example') {
    right = step.work;
    opts = shuffle(rng, [right, ...uniq(step.wrongWork || []).filter((w) => w !== right).slice(0, 3)]);
    question = `${step.label} came out as ${step.show}. How was it worked out?`;
  } else {
    right = fmt(step.value, step);
    opts = stepOptions(rng, step, fmt);
    question = stage === 'faded' ? `Fill in the blank: ${step.label}?` : `Step ${at + 1} of ${n}: ${step.label}?`;
  }
  const ans = opts.indexOf(right);
  const why = step.why || `${step.label} = ${step.work} = ${step.show}.`;
  return {
    kind: 'worked', stage, step: k, steps: n, label: item.label, items: [item.id],
    topic: `${TOPIC[stage]}${stage === 'faded' ? '' : ` · step ${at + 1} of ${n}`}`,
    question, hint: `Press 1-${opts.length}.`, scene: workedScene(problem, stage, at, blank), why,
    keysLine: '1-4 answer · ? shows the answer · Enter next · a calculator is fine for the arithmetic',
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: why })
  };
}

/**
 * A level that walks each item's problems: the first problem for an item is a worked example (one prompt per
 * step), the second has one step blank, every later one is solved alone step by step. The scheduler still picks
 * the item (ctx.pick) whenever a problem starts; an item not met yet gets its intro card first.
 */
export function workedLevel(problems, { id = 'worked', title = 'Worked examples', pool = 'worked' } = {}) {
  const done = new Map();     // item id -> problems finished (this session)
  let cur = null;             // { item, problem, stage, at, blank }
  return {
    id, title, pool, single: true, kind: 'worked',
    stageFor: (itemId) => STAGES[Math.min(done.get(itemId) || 0, 2)],
    reset() { done.clear(); cur = null; },
    make(ctx) {
      // Outside the course's own drill (mixed review, test sweeps that steer pick): one self-contained question,
      // a problem with one step blank, and the learner's place in the sequence is left alone.
      if (!ctx.needsIntro) {
        const item = ctx.pick(pool);
        const problem = problems[item.id](ctx.rng);
        return stepPrompt(item, problem, 'faded', 0, ctx.rng, Math.floor(ctx.rng() * problem.steps.length));
      }
      if (!cur) {
        const item = ctx.pick(pool);
        const problem = problems[item.id](ctx.rng);
        const stage = STAGES[Math.min(done.get(item.id) || 0, 2)];
        // Not met yet: this prompt becomes the intro card, so don't start the sequence on it.
        if (ctx.needsIntro && ctx.needsIntro(item.id)) return stepPrompt(item, problem, 'example', 0, ctx.rng);
        cur = { item, problem, stage, at: 0, blank: Math.floor(ctx.rng() * problem.steps.length) };
      }
      const { item, problem, stage, at, blank } = cur;
      const p = stepPrompt(item, problem, stage, at, ctx.rng, blank);
      const last = stage === 'faded' || at + 1 >= problem.steps.length;
      if (last) { done.set(item.id, (done.get(item.id) || 0) + 1); cur = null; } else cur.at++;
      return p;
    }
  };
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The worksheet: givens, then one row per step (label, work, result); the current row is marked. */
export function workedHtml(w, { size = 280 } = {}) {
  const width = Math.max(260, Math.round(size * 1.3));
  const given = (w.given || []).map(([k, v]) => `<div class="wk-given"><span>${esc(k)}</span> <b>${esc(v)}</b></div>`).join('');
  const rows = w.rows.map((r, k) => `<tr class="${r.now ? 'now' : r.later ? 'later' : ''}"><td class="wk-n">${k + 1}</td><td>${esc(r.label)}</td><td class="wk-work">${esc(r.work)}</td><td class="wk-val">${esc(r.show)}</td></tr>`).join('');
  return `<div class="worked" style="width:${width}px" role="img" aria-label="Worksheet: ${esc(w.title)}"><div class="wk-title">${esc(w.title)}</div>${given}<table>${rows}</table></div>`;
}
