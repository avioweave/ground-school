// Keyboard shortcuts as a pure function, so they can be tested without a page.
//
// keyAction({key, ctrl, inInput, inOtherControl, onButton, answered, mode,
//            flow, started, paused, inputEmpty})
//   -> 'help' | 'round-continue' | 'round-done' | 'reveal' | 'got-it' | 'key:<key>' | 'submit' | 'tool:<key>' | 'start' | 'pause' | 'intro:<char>' | 'intro:skip' | 'resume' | 'replay' | 'next' | 'answer:<char>'
//      | 'choose:1'..'choose:9' (up to `choices`, the number of options shown; default 4) | null
// null means "let the browser do its normal thing" (type the key, submit the
// form, press the focused button).
//
// helpOpen: the cheat sheet is showing ('?' or Esc closes it).
// visual: a picture course. Flows there: intro, key (one key answers), keys
// (choices with keys or arrow chords), choose (1-4), typed, interactive (a tool).
// canReveal: a one-key question is waiting ('?' shows its answer instead of the cheat sheet).
// flow: 'intro' (an intro card: practice; its key moves on, Space skips), 'quick' (one keystroke answers a single letter or digit), 'choose',
// 'typed' (longer answers, Enter submits) or 'speak'.
// 'break' (the card at the end of a round: Enter keeps going, Esc is done for now) and
// 'caught-up' (nothing is due: Esc is done for now; the Extra practice button is the only way on).
// 'pretest' (picture courses: a guess before an intro; 1-N or Enter/Space, never scored).
// Neither ever scores.
export function keyAction({ key, ctrl = false, inInput = false, inOtherControl = false, onButton = false,
  answered = false, mode = 'listen-type', flow = 'quick', started = true, paused = false, helpOpen = false,
  canReveal = false, visual = false, inputEmpty = true, choices = 4 }) {
  const chooseKey = (k) => /^[1-9]$/.test(k) && Number(k) <= choices;
  if (ctrl || inOtherControl) return null;
  // ? on a waiting one-key question shows its answer; otherwise the cheat sheet.
  if (key === '?' && !inInput) return canReveal && started && !paused && !answered && !helpOpen ? 'reveal' : 'help';
  if (helpOpen) return key === 'Escape' ? 'help' : null;
  if (flow === 'break' || flow === 'caught-up') {
    if (key === 'Escape') return 'round-done';
    if (onButton && (key === 'Enter' || key === ' ')) return null;
    return flow === 'break' && key === 'Enter' && !inInput ? 'round-continue' : null;
  }
  if (key === 'Escape') {
    if (!started) return null;
    return paused ? 'resume' : 'pause';
  }
  // A focused button (Start, Replay, a choice, Next) handles Enter and Space itself.
  if (onButton && (key === 'Enter' || key === ' ')) return null;
  if (!started || paused) {
    if (key === ' ' || (key === 'Enter' && !inInput)) return started ? 'resume' : 'start';
    return null;
  }
  if (visual) {
    // Picture courses: the intro card waits for Enter/Space ("Got it");
    // keys-flow answers take arrows, Enter and 1-9; choices take 1-4.
    if (flow === 'intro') return key === 'Enter' || key === ' ' ? 'got-it' : null;
    // A guess before the lesson: 1-N guesses, Enter or Space is "no idea"; either way the lesson shows next.
    if (flow === 'pretest') return chooseKey(key) ? 'choose:' + key : key === 'Enter' || key === ' ' ? 'pretest-skip' : null;
    if (key === ' ') return null;
    if (answered) return key === 'Enter' && !inInput ? 'next' : null;
    if (inInput) return null;
    if (flow === 'key' && /^[a-z0-9]$/i.test(key)) return 'key:' + key.toUpperCase();
    if (flow === 'keys' && (/^Arrow(Up|Down|Left|Right)$/.test(key) || key === 'Enter' || /^[1-9]$/.test(key) || /^[a-z]$/i.test(key))) return 'key:' + key;
    if (flow === 'interactive') {
      if (key === 'Enter') return 'submit';
      if (/^Arrow(Up|Down|Left|Right)$/.test(key)) return 'tool:' + key;
      return null;
    }
    if (flow === 'choose' && chooseKey(key)) return 'choose:' + key;
    return null;
  }
  if (flow === 'intro') {
    // Intro = practice: its key (or any letter/digit, which gets a nudge)
    // goes to the intro; Space skips it.
    if (key === ' ') return 'intro:skip';
    if (/^[a-z0-9]$/i.test(key) && !inInput) return 'intro:' + key.toUpperCase();
    return null;
  }
  if (key === ' ') {
    // Space replays, unless it is part of a typed answer.
    if (inInput && !inputEmpty) return null;
    if (!answered && mode !== 'listen-type' && mode !== 'listen-choose') return null;
    return 'replay';
  }
  if (key === 'Enter') {
    // Typed answers: the first Enter submits (the form does that). After an
    // answer, Enter skips the wait.
    return answered ? 'next' : null;
  }
  if (answered || inInput) return null;
  if (flow === 'quick' && /^[a-z0-9]$/i.test(key)) return 'answer:' + key.toUpperCase();
  if (flow === 'choose' && chooseKey(key)) return 'choose:' + key;
  return null;
}

/**
 * The keys line under the drill for what is on screen now: an intro card has no choices (its picture may show any
 * number of tiles), so it says how to go on; a choice question names the real number of options ("1-3", "1-5")
 * wherever the course's own line says "1-4". `base` is the course's keysLine (or the page default).
 */
export function keysLineFor(base, { visual = false, flow = null, choices = 4 } = {}) {
  if (visual && flow === 'intro') return 'Got it: Enter or Space · ?: help · Esc: pause';
  if (visual && flow === 'pretest') return `Guess: 1-${choices} · No idea: Enter · Not scored · Esc: pause`;
  if (flow === 'choose') return base.replace(/\b1\s*[-–]\s*4\b/g, `1-${choices}`);
  return base;
}
/** The default hint under a choice question. */
export const chooseHint = (choices = 4) => `Press 1-${choices} or pick one.`;
