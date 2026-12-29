// Scenario questions (docs/COURSE-API.md "Scenario questions"): a short
// situation that needs several facts at once, answered with one key (1-4),
// with a why line. A scenario level mixes items the learner has already met
// (single: false), so it never brings in a new item by itself.
//
//   scenarios: [{ id, items: ['glide', 'field'], q: 'Situation. Question?', right, wrong: [3 strings], why, scene? }]

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** One scenario as a prompt (kind 'scenario'). */
export function scenarioPrompt(sc, rng) {
  const opts = shuffle(rng, [sc.right, ...sc.wrong.filter((w) => w !== sc.right)].slice(0, 4));
  const ans = opts.indexOf(sc.right);
  return {
    kind: 'scenario', label: 'Scenario', topic: 'Scenario', items: sc.items.slice(), scenario: sc.id,
    question: sc.q, hint: `Press 1-${opts.length}.`, scene: sc.scene || null, why: sc.why,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: sc.right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: sc.right, detail: sc.why })
  };
}

/** A level of scenarios: the scheduler picks an item from `pool`, then a scenario that uses it. */
export function scenarioLevel(scenarios, { id = 'scenario', title = 'Scenarios', pool = 'all' } = {}) {
  return {
    id, title, pool, single: false, kind: 'scenario',
    make(ctx) {
      const it = ctx.pick(pool);
      const mine = scenarios.filter((s) => it && s.items.includes(it.id));
      const list = mine.length ? mine : scenarios;
      return scenarioPrompt(list[Math.floor(ctx.rng() * list.length)], ctx.rng);
    }
  };
}

/** Share of a course's items the learner has met (for autoLevel: scenarios once enough is known). */
export function metShare(course, cards) {
  const ids = course.items.map((i) => i.id);
  return ids.filter((id) => cards[id] && (cards[id].introducedAt || cards[id].seen)).length / Math.max(1, ids.length);
}
