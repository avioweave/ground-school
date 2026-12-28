// The page: wires the course, scheduler, player and storage to the UI.
import { VERSION } from './index.js';
import { COURSES, FUTURE_COURSES, courseById } from './courses/index.js';
import { score } from './scorer.js';
import { review, newCard, settingsForDifficulty, BOXES } from './scheduler.js';
import { ClipPlayer, browserVoices, speakWithBrowser } from './audio.js';
import { openProgressStore, exportProgress, parseImport } from './storage.js';
import { makeRng, nextPrompt, makeChoices, courseMastery, tokensToText } from './drill.js';
import { open as openAnywhere } from '../vendor/anywhere-store/anywhere-store.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const rng = makeRng(params.has('seed') ? Number(params.get('seed')) : Date.now());

const DEFAULT_SETTINGS = {
  course: COURSES[0].id, mode: 'listen-type', level: 'auto', voice: 'mixed', speed: 'auto',
  staticMode: 'auto', staticLevel: 0, readDir: 'word', best: 0
};

const state = {
  course: courseById(DEFAULT_SETTINGS.course),
  settings: { ...DEFAULT_SETTINGS },
  allCards: {},
  cards: {},
  prompt: null,
  choices: null,
  answered: false,
  shownAt: 0,
  heardAt: 0,
  streak: 0,
  voiceForPrompt: null,
  store: null,
  playing: false
};

const player = new ClipPlayer({ base: './audio/' });
const SpeechRec = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

// ---------------------------------------------------------------- setup

async function init() {
  $('version').textContent = 'v' + VERSION;
  for (const c of COURSES) $('course').add(new Option(c.title, c.id));
  $('future').textContent = FUTURE_COURSES.join(', ');

  state.store = await openProgressStore({ open: openAnywhere, storage: safeLocalStorage() });
  const saved = await state.store.loadAll();
  state.allCards = saved.cards || {};
  state.settings = { ...DEFAULT_SETTINGS, ...(saved.settings || {}) };
  $('store-note').textContent = storeNote(state.store.kind);

  try {
    await player.load();
  } catch {
    $('prompt-hint').textContent = 'The recorded voices could not load. Choose a browser voice instead.';
  }
  if (!SpeechRec) {
    $('speak-mode').hidden = true;
    $('speak-unsupported').hidden = false;
    if (state.settings.mode === 'speak') state.settings.mode = 'listen-type';
  } else {
    $('speak-unsupported').remove();
  }
  fillVoices();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener?.('voiceschanged', fillVoices);
  selectCourse(state.settings.course);
  applySettingsToControls();
  wire();
  newPrompt();
}

function safeLocalStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

function storeNote(kind) {
  if (kind === 'IndexedDB') return 'Progress is saved in this browser.';
  if (kind === 'localStorage') return 'Progress is saved in this browser (local storage).';
  return 'This browser will not keep progress after you close the page. Use Export to keep a copy.';
}

function selectCourse(id) {
  state.course = courseById(id);
  state.settings.course = state.course.id;
  $('course').value = state.course.id;
  state.cards = {};
  const prefix = state.course.id + ':';
  for (const [k, c] of Object.entries(state.allCards)) if (k.startsWith(prefix)) state.cards[k.slice(prefix.length)] = c;
  const lv = $('level');
  lv.innerHTML = '';
  lv.add(new Option('Auto (adapts to you)', 'auto'));
  for (const l of state.course.levels) lv.add(new Option(l.title, l.id));
  $('sources').innerHTML = '';
  for (const s of state.course.sources) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = s.url; a.textContent = s.title; a.rel = 'noreferrer'; a.target = '_blank';
    li.append(a);
    $('sources').append(li);
  }
  renderGrid();
}

function fillVoices() {
  const sel = $('voice');
  const keep = state.settings.voice;
  sel.innerHTML = '';
  const rec = document.createElement('optgroup');
  rec.label = 'Recorded voices';
  rec.append(new Option('Mixed voices', 'mixed'));
  for (const v of player.manifest?.voices || []) rec.append(new Option(v.label, v.id));
  sel.append(rec);
  const bv = browserVoices();
  if (bv.length) {
    const g = document.createElement('optgroup');
    g.label = 'Browser voices (no static)';
    for (const v of bv) g.append(new Option(`${v.name} (${v.lang})`, 'browser:' + v.name));
    sel.append(g);
  }
  sel.value = keep;
  if (sel.value !== keep) sel.value = 'mixed';
}

function applySettingsToControls() {
  const s = state.settings;
  $('level').value = s.level;
  if ($('level').value !== s.level) $('level').value = 'auto';
  $('voice').value = s.voice;
  $('speed').value = s.speed;
  $('static-mode').value = s.staticMode;
  $('static').value = Math.round(s.staticLevel * 100);
  $('read-dir').value = s.readDir;
  $('best').textContent = s.best || 0;
  setMode(s.mode, false);
  updateStaticControls();
}

// ---------------------------------------------------------------- events

function wire() {
  $('course').addEventListener('change', (e) => { selectCourse(e.target.value); saveSettings(); newPrompt(); });
  $('modes').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mode]');
    if (b) { setMode(b.dataset.mode); newPrompt(); }
  });
  $('level').addEventListener('change', (e) => { state.settings.level = e.target.value; saveSettings(); newPrompt(); });
  $('voice').addEventListener('change', (e) => { state.settings.voice = e.target.value; state.voiceForPrompt = null; saveSettings(); });
  $('speed').addEventListener('change', (e) => { state.settings.speed = e.target.value; saveSettings(); });
  $('static-mode').addEventListener('change', (e) => { state.settings.staticMode = e.target.value; updateStaticControls(); saveSettings(); });
  $('static').addEventListener('input', (e) => { state.settings.staticLevel = Number(e.target.value) / 100; updateStaticControls(); });
  $('static').addEventListener('change', saveSettings);
  $('read-dir').addEventListener('change', (e) => { state.settings.readDir = e.target.value; saveSettings(); newPrompt(); });
  $('play').addEventListener('click', onPlayButton);
  $('answer-form').addEventListener('submit', (e) => { e.preventDefault(); onSubmit(); });
  $('listen-btn').addEventListener('click', onListen);
  $('export').addEventListener('click', onExport);
  $('import').addEventListener('change', onImport);
  $('reset').addEventListener('click', onReset);
  $('about-toggle').addEventListener('click', () => {
    const show = $('about-view').hidden;
    $('about-view').hidden = !show;
    $('drill-view').hidden = show;
    $('about-toggle').setAttribute('aria-expanded', String(show));
    $('about-toggle').textContent = show ? 'Back to the drill' : 'How it works';
  });
  document.addEventListener('keydown', onKey);
}

function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const inInput = e.target === $('answer');
  const inControl = !inInput && e.target.closest?.('select, input, textarea');
  if (inControl) return;
  if (e.key === ' ' && (!inInput || $('answer').value.trim() === '') && !e.target.closest?.('button')) {
    e.preventDefault();
    replay();
  } else if (e.key === 'Enter' && state.answered && !inInput) {
    e.preventDefault();
    newPrompt(true);
  } else if (!inInput && (e.key === 'n' || e.key === 'N') && state.answered) {
    newPrompt(true);
  } else if (!inInput && state.settings.mode === 'listen-choose' && /^[1-4]$/.test(e.key) && !state.answered) {
    const btn = $('choice-area').querySelectorAll('button')[Number(e.key) - 1];
    if (btn) btn.click();
  }
}

function setMode(mode, save = true) {
  if (mode === 'speak' && !SpeechRec) mode = 'listen-type';
  state.settings.mode = mode;
  for (const b of $('modes').querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.mode === mode));
  $('read-dir-field').hidden = mode !== 'read';
  if (save) saveSettings();
}

function updateStaticControls() {
  const manual = state.settings.staticMode === 'manual';
  $('static').disabled = !manual;
  const level = manual ? state.settings.staticLevel : autoSettings().staticLevel;
  if (!manual) $('static').value = Math.round(level * 100);
  $('static-out').textContent = level > 0 ? Math.round(level * 100) + '%' : 'off';
}

// ---------------------------------------------------------------- drill

function autoSettings() {
  return settingsForDifficulty(difficulty());
}

function difficulty() {
  return state.prompt ? state.prompt.difficulty : 0;
}

function playbackSettings() {
  const auto = settingsForDifficulty(difficulty());
  const s = state.settings;
  return {
    speed: s.speed === 'auto' ? auto.speed : s.speed,
    gapMs: auto.gapMs,
    staticLevel: s.staticMode === 'manual' ? s.staticLevel : auto.staticLevel
  };
}

function isListenMode() {
  return state.settings.mode === 'listen-type' || state.settings.mode === 'listen-choose';
}

function newPrompt(autoplay = false) {
  stopPlayback();
  const last = state.prompt && state.prompt.items.length === 1 ? state.prompt.items[0] : null;
  state.prompt = nextPrompt(state.course, state.cards, { levelId: state.settings.level, rng, last });
  state.answered = false;
  state.heardAt = 0;
  state.shownAt = performance.now();
  state.voiceForPrompt = null;
  state.choices = null;
  const mode = state.settings.mode;
  const p = state.prompt;
  $('prompt-kind').textContent = p.label;
  $('feedback').innerHTML = '';
  $('answer').value = '';
  $('heard').textContent = '';
  $('prompt-hint').textContent = '';
  $('type-area').hidden = !(mode === 'listen-type' || mode === 'read');
  $('choice-area').hidden = mode !== 'listen-choose';
  $('speak-area').hidden = mode !== 'speak';
  const text = $('prompt-text');
  text.classList.remove('small');
  if (mode === 'listen-type' || mode === 'listen-choose') {
    text.textContent = 'Listen…';
    $('answer-label').textContent = 'What did you hear?';
    $('answer').placeholder = 'N123AB or November one two tree alfa bravo';
    setPlayLabel(autoplay ? 'Replay' : 'Play');
    $('play').disabled = false;
  } else if (mode === 'read') {
    if (state.settings.readDir === 'word') {
      text.textContent = capitalize(state.course.spokenText(p.tokens));
      if (p.tokens.length > 3) text.classList.add('small');
      $('answer-label').textContent = 'Type it in letters and numbers';
      $('answer').placeholder = 'For example N123AB';
    } else {
      text.textContent = p.text;
      $('answer-label').textContent = 'Type it the way you would say it';
      $('answer').placeholder = 'For example November one two tree alfa bravo';
    }
    setPlayLabel('Hear it');
    $('play').disabled = true;
  } else if (mode === 'speak') {
    text.textContent = p.text;
    $('prompt-hint').textContent = 'Say it the radio way, then check what was heard.';
    setPlayLabel('Hear it');
    $('play').disabled = true;
  }
  if (mode === 'listen-choose') renderChoices();
  if (mode !== 'speak' && mode !== 'listen-choose') setTimeout(() => $('answer').focus(), 0);
  // Warm the clip cache for this prompt.
  const v = voiceFor();
  if (!v.startsWith('browser:') && player.manifest) player.preload(v, playbackSettings().speed, p.tokens);
  renderStats();
  if (autoplay && isListenMode()) replay();
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function setPlayLabel(label) {
  $('play-label').textContent = label;
  $('play').setAttribute('aria-label', label);
}

function voiceFor() {
  if (state.voiceForPrompt) return state.voiceForPrompt;
  const s = state.settings.voice;
  if (s === 'mixed') {
    const voices = player.manifest?.voices || [];
    state.voiceForPrompt = voices.length ? voices[Math.floor(rng() * voices.length)].id : 'mixed';
  } else {
    state.voiceForPrompt = s;
  }
  return state.voiceForPrompt;
}

async function onPlayButton() {
  await replay();
}

async function replay() {
  if (!state.prompt || state.playing) return;
  if (!isListenMode() && !state.answered) return;
  const p = state.prompt;
  return playTokens(p.tokens, true);
}

function stopPlayback() {
  state.playId = (state.playId || 0) + 1;
  player.stop();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  state.playing = false;
  $('play').classList.remove('busy');
}

async function playTokens(tokens, isPrompt) {
  const v = voiceFor();
  const ps = playbackSettings();
  const id = state.playId = (state.playId || 0) + 1;
  state.playing = true;
  $('play').classList.add('busy');
  try {
    if (v.startsWith('browser:')) {
      await speakWithBrowser(state.course.spokenText(tokens), { voiceName: v.slice(8), rate: ps.speed === 'fast' ? 1.25 : 0.95 });
    } else {
      await player.play(tokens, { voice: v, ...ps, rng });
    }
  } catch (err) {
    if (id === state.playId) $('prompt-hint').textContent = 'Could not play: ' + (err && err.message ? err.message : 'unknown problem');
  }
  if (id !== state.playId) return; // a newer prompt took over
  state.playing = false;
  $('play').classList.remove('busy');
  if (isPrompt && !state.heardAt) state.heardAt = performance.now();
  if (isPrompt && isListenMode()) setPlayLabel('Replay');
}

function renderChoices() {
  const area = $('choice-area');
  area.innerHTML = '';
  state.choices = makeChoices(state.prompt, state.course, rng);
  state.choices.options.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = opt;
    b.setAttribute('aria-label', `Choice ${i + 1}: ${opt}`);
    b.addEventListener('click', () => onChoose(opt, b));
    area.append(b);
  });
}

function elapsedMs() {
  const from = isListenMode() ? state.heardAt || state.shownAt : state.shownAt;
  return Math.max(0, Math.round(performance.now() - from));
}

function onSubmit() {
  if (state.answered) { newPrompt(true); return; }
  const value = $('answer').value;
  if (!value.trim()) {
    if (isListenMode()) replay();
    return;
  }
  const requireWords = state.settings.mode === 'read' && state.settings.readDir === 'letter';
  const result = score(state.prompt, value, { requireWords });
  finish(result, value);
}

function onChoose(opt, btn) {
  if (state.answered) return;
  const result = score(state.prompt, opt);
  for (const b of $('choice-area').querySelectorAll('button')) {
    if (b.textContent === state.choices.answer) b.classList.add('right');
  }
  if (!result.correct) btn.classList.add('wrong');
  finish(result, opt);
}

function onListen() {
  if (state.answered || !SpeechRec) return;
  const rec = new SpeechRec();
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 5;
  $('listen-btn').disabled = true;
  $('heard').textContent = 'Listening…';
  rec.onresult = (e) => {
    const alts = [...e.results[0]].map((a) => a.transcript);
    // Take the first alternative that scores as correct, else the top one.
    let best = null;
    for (const t of alts) {
      const r = score(state.prompt, t);
      if (!best || r.correct || r.accuracy > best.r.accuracy) best = { t, r };
      if (r.correct) break;
    }
    $('heard').textContent = `Heard: "${best.t}"`;
    finish(best.r, best.t);
  };
  rec.onerror = (e) => {
    $('heard').textContent = e.error === 'not-allowed'
      ? 'The microphone is blocked. Allow it in the browser to use this mode.'
      : 'Nothing was recognized. Try again.';
  };
  rec.onend = () => { $('listen-btn').disabled = false; };
  try { rec.start(); } catch { $('listen-btn').disabled = false; }
}

function finish(result, given) {
  state.answered = true;
  const ms = elapsedMs();
  const p = state.prompt;
  // Grade each item: missed tokens count against their item.
  const misses = new Map();
  for (const t of result.wrongTokens) misses.set(t, (misses.get(t) || 0) + 1);
  const now = Date.now();
  const updated = [];
  p.items.forEach((id) => {
    const tok = state.course.itemById(id).token;
    let correct = result.correct;
    if (!correct) {
      const n = misses.get(tok) || 0;
      if (n > 0) misses.set(tok, n - 1);
      correct = n === 0 && result.rows.length > 0 && !result.wordsMissing;
    }
    const card = review(state.cards[id] || newCard(id), { correct, ms, tokens: p.tokens.length, now });
    state.cards[id] = card;
    state.allCards[`${state.course.id}:${id}`] = card;
    updated.push(card);
  });
  state.streak = result.correct ? state.streak + 1 : 0;
  if (state.streak > (state.settings.best || 0)) state.settings.best = state.streak;
  renderFeedback(result, given, ms);
  renderGrid(p.items);
  renderStats();
  state.store.saveCards(state.course.id, updated).catch(() => {});
  saveSettings();
  setPlayLabel(isListenMode() ? 'Replay' : 'Hear it');
  $('play').disabled = false;
  if (isListenMode() || state.settings.mode === 'speak') {
    $('prompt-text').textContent = p.text;
    $('prompt-text').classList.remove('small');
  }
  $('prompt-hint').textContent = 'Press Enter or N for the next one.';
}

function renderFeedback(result, given, ms) {
  const fb = $('feedback');
  fb.innerHTML = '';
  const v = document.createElement('div');
  v.className = 'verdict ' + (result.correct ? 'ok' : 'bad');
  const secs = (ms / 1000).toFixed(1);
  if (result.correct) v.textContent = `Correct, ${secs} s`;
  else if (result.wordsMissing) v.textContent = 'Spell it out in words this time (for example "bravo", "niner").';
  else v.textContent = 'Not quite';
  fb.append(v);
  const said = document.createElement('div');
  said.className = 'note';
  said.textContent = `${tokensToText(state.prompt.tokens, state.course)}: ${state.course.spokenText(state.prompt.tokens)}`;
  fb.append(said);
  if (!result.correct) {
    const chips = document.createElement('div');
    chips.className = 'chips';
    chips.setAttribute('aria-label', 'Word by word');
    for (const r of result.rows) {
      const c = document.createElement('span');
      c.className = 'chip ' + r.status;
      const exp = r.expected ? state.course.spokenWord(r.expected) : '';
      const got = r.got ? state.course.spokenWord(r.got) : '';
      if (r.status === 'ok') c.textContent = exp;
      else if (r.status === 'wrong') c.innerHTML = `${escapeHtml(exp)} <small>you: ${escapeHtml(got)}</small>`;
      else if (r.status === 'missing') c.innerHTML = `${escapeHtml(exp)} <small>missing</small>`;
      else c.innerHTML = `${escapeHtml(got)} <small>extra</small>`;
      chips.append(c);
    }
    fb.append(chips);
    const notes = new Set();
    for (const r of result.rows) {
      if (r.status === 'ok' || !r.expected) continue;
      const item = state.course.itemForToken(r.expected);
      if (item && item.note) notes.add(`${item.word}: ${item.note}`);
    }
    for (const n of [...notes].slice(0, 2)) {
      const p = document.createElement('div');
      p.className = 'note';
      p.textContent = n;
      fb.append(p);
    }
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// ---------------------------------------------------------------- progress

function renderGrid(flash = []) {
  const grid = $('grid');
  grid.innerHTML = '';
  for (const item of state.course.items) {
    const card = state.cards[item.id];
    const box = card ? card.box : 0;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `cell b${box}` + (flash.includes(item.id) ? ' flash' : '');
    b.setAttribute('role', 'listitem');
    b.dataset.id = item.id;
    b.dataset.box = box;
    const stats = card ? `box ${box} of ${BOXES - 1}, ${card.right} right, ${card.wrong} missed` : 'not seen yet';
    b.title = `${item.id}, ${item.word} (${item.say}): ${stats}`;
    b.setAttribute('aria-label', `${item.id}, ${item.word}: ${stats}`);
    b.innerHTML = `<b>${item.id}</b><small>${escapeHtml(capitalize(state.course.spokenWord(item.token)))}</small>`;
    b.addEventListener('click', () => { if (!state.playing) playTokens([item.token], false); });
    grid.append(b);
  }
}

function renderStats() {
  const m = courseMastery(state.course, state.cards);
  $('streak').textContent = state.streak;
  $('best').textContent = state.settings.best || 0;
  $('mastery-pct').textContent = Math.round(m * 100) + '%';
  $('difficulty').textContent = String(1 + Math.round(difficulty() * 9));
  updateStaticControls();
}

let settingsTimer = null;
function saveSettings() {
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(() => state.store.saveSettings({ ...state.settings }).catch(() => {}), 150);
}

async function onExport() {
  const text = exportProgress({ cards: state.allCards, settings: state.settings });
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `ground-school-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function onImport(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = parseImport(await file.text());
    state.allCards = { ...state.allCards, ...data.cards };
    const byCourse = {};
    for (const [k, c] of Object.entries(data.cards)) (byCourse[k.split(':')[0]] ||= []).push(c);
    for (const [cid, list] of Object.entries(byCourse)) await state.store.saveCards(cid, list);
    state.settings = { ...state.settings, ...data.settings };
    applySettingsToControls();
    selectCourse(state.settings.course);
    saveSettings();
    $('store-note').textContent = `Imported ${Object.keys(data.cards).length} cards.`;
    newPrompt();
  } catch (err) {
    $('store-note').textContent = err.message || 'That file could not be read.';
  }
}

async function onReset() {
  if (!confirm('Forget all progress in this browser? Export first if you want a copy.')) return;
  await state.store.clear();
  state.allCards = {};
  state.cards = {};
  state.streak = 0;
  state.settings.best = 0;
  saveSettings();
  renderGrid();
  newPrompt();
}

// ---------------------------------------------------------------- test hook

window.groundSchool = {
  version: VERSION,
  state,
  player,
  get prompt() { return state.prompt; },
  ready: init().then(() => true).catch((err) => { console.error(err); throw err; })
};
