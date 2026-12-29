import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyAction, keysLineFor, chooseHint } from '../src/keys.js';

const base = { started: true, paused: false, answered: false, mode: 'listen-type', flow: 'quick' };
const k = (key, extra = {}) => keyAction({ ...base, key, ...extra });

test('quick-fire: one letter or digit key answers, in either case', () => {
  assert.equal(k('b'), 'answer:B');
  assert.equal(k('B'), 'answer:B');
  assert.equal(k('9'), 'answer:9');
  assert.equal(k('b', { mode: 'read' }), 'answer:B');
});

test('quick-fire: keys do nothing while feedback shows, or for other keys', () => {
  assert.equal(k('b', { answered: true }), null);
  assert.equal(k('-'), null);
  assert.equal(k('Tab'), null);
  assert.equal(k('F5'), null);
});

test('typed answers are left to the text box; Enter submits natively, then skips the wait', () => {
  const typed = { flow: 'typed', inInput: true };
  assert.equal(k('b', typed), null);
  assert.equal(k('Enter', typed), null, 'first Enter: let the form submit');
  assert.equal(k('Enter', { ...typed, answered: true }), 'next', 'Enter after an answer moves on');
  assert.equal(k('n', { flow: 'typed', answered: true, inInput: true }), null, 'N types in the box');
  assert.equal(k('b', { flow: 'typed', inInput: false }), null, 'no one-key answers for long prompts');
});

test('choose: 1-4 answer once', () => {
  assert.equal(k('3', { flow: 'choose', mode: 'listen-choose' }), 'choose:3');
  assert.equal(k('5', { flow: 'choose', mode: 'listen-choose' }), null);
  assert.equal(k('3', { flow: 'choose', mode: 'listen-choose', answered: true }), null);
});

test('Space replays except inside a typed answer', () => {
  assert.equal(k(' '), 'replay');
  assert.equal(k(' ', { answered: true }), 'replay');
  assert.equal(k(' ', { inInput: true, inputEmpty: true, flow: 'typed' }), 'replay');
  assert.equal(k(' ', { inInput: true, inputEmpty: false, flow: 'typed' }), null);
  assert.equal(k(' ', { mode: 'read' }), null, 'nothing to replay before a read-only answer');
});

test('Start: Space or Enter starts; letters wait for Start', () => {
  assert.equal(k(' ', { started: false }), 'start');
  assert.equal(k('Enter', { started: false }), 'start');
  assert.equal(k('b', { started: false }), null);
  assert.equal(k('Escape', { started: false }), null);
});

test('Esc pauses and resumes; while paused, answers are ignored', () => {
  assert.equal(k('Escape'), 'pause');
  assert.equal(k('Escape', { paused: true }), 'resume');
  assert.equal(k(' ', { paused: true }), 'resume');
  assert.equal(k('b', { paused: true }), null);
});

test('focused buttons, other controls and modifier keys are left alone', () => {
  assert.equal(k('Enter', { onButton: true, answered: true }), null);
  assert.equal(k(' ', { onButton: true }), null);
  assert.equal(k('b', { onButton: true }), 'answer:B', 'letters still answer after clicking a button');
  assert.equal(k('b', { inOtherControl: true }), null);
  assert.equal(k('b', { ctrl: true }), null);
});

test('? opens and closes the cheat sheet; Esc closes it; other keys wait', () => {
  assert.equal(k('?'), 'help');
  assert.equal(k('?', { started: false }), 'help');
  assert.equal(k('?', { inInput: true, flow: 'typed' }), null, '? can be typed in an answer');
  assert.equal(k('Escape', { helpOpen: true }), 'help');
  assert.equal(k('b', { helpOpen: true }), null);
  assert.equal(k(' ', { helpOpen: true }), null);
});

test('intro cards are practice: any letter or digit goes to the intro, Space skips', () => {
  assert.equal(k('a', { flow: 'intro' }), 'intro:A');
  assert.equal(k('B', { flow: 'intro' }), 'intro:B');
  assert.equal(k('1', { flow: 'intro' }), 'intro:1');
  assert.equal(k(' ', { flow: 'intro' }), 'intro:skip');
  assert.equal(k('Escape', { flow: 'intro' }), 'pause');
  assert.equal(k('a', { flow: 'intro', started: false }), null, 'Start first');
  assert.equal(k(' ', { flow: 'intro', started: false }), 'start');
});

test('? on a waiting one-key question reveals the answer; otherwise opens the cheat sheet', () => {
  assert.equal(k('?', { canReveal: true }), 'reveal');
  assert.equal(k('?', { canReveal: true, answered: true }), 'help');
  assert.equal(k('?', { canReveal: true, paused: true }), 'help');
  assert.equal(k('?', { canReveal: true, started: false }), 'help');
  assert.equal(k('?', { canReveal: false }), 'help');
  assert.equal(k('?', { canReveal: true, helpOpen: true }), 'help');
});

test('picture courses: intro waits for Enter/Space; arrows, Enter and 1-9 answer keys prompts; 1-4 choose', () => {
  const v = { visual: true };
  assert.equal(k('Enter', { ...v, flow: 'intro' }), 'got-it');
  assert.equal(k(' ', { ...v, flow: 'intro' }), 'got-it');
  assert.equal(k('a', { ...v, flow: 'intro' }), null);
  assert.equal(k('ArrowUp', { ...v, flow: 'keys' }), 'key:ArrowUp');
  assert.equal(k('Enter', { ...v, flow: 'keys' }), 'key:Enter');
  assert.equal(k('7', { ...v, flow: 'keys' }), 'key:7');
  assert.equal(k('3', { ...v, flow: 'choose' }), 'choose:3');
  assert.equal(k('5', { ...v, flow: 'choose' }), null);
  assert.equal(k('5', { ...v, flow: 'choose', choices: 5 }), 'choose:5', 'a fifth option answers with 5');
  assert.equal(k('3', { ...v, flow: 'choose', choices: 2 }), null, 'no third option');
  assert.equal(k('5', { ...v, flow: 'number', inInput: true }), null, 'typed into the box');
  assert.equal(k('Enter', { ...v, flow: 'number', inInput: true }), null, 'the form submits');
  assert.equal(k('ArrowLeft', { ...v, flow: 'keys', answered: true }), null);
  assert.equal(k('?', { ...v, flow: 'keys', canReveal: true }), 'reveal');
  assert.equal(k(' ', { ...v, flow: 'keys' }), null);
  assert.equal(k(' ', { ...v, flow: 'keys', started: false }), 'start');
  assert.equal(k('Escape', { ...v, flow: 'keys' }), 'pause');
});

test('picture courses: one-key answers, interactive tools get arrows and Enter submits', () => {
  const v = { visual: true };
  assert.equal(k('e', { ...v, flow: 'key' }), 'key:E');
  assert.equal(k('ArrowLeft', { ...v, flow: 'key' }), null);
  assert.equal(k('ArrowLeft', { ...v, flow: 'interactive' }), 'tool:ArrowLeft');
  assert.equal(k('Enter', { ...v, flow: 'interactive' }), 'submit');
  assert.equal(k('x', { ...v, flow: 'interactive' }), null);
  assert.equal(k('?', { ...v, flow: 'interactive', canReveal: true }), 'reveal');
  assert.equal(k('Enter', { ...v, flow: 'interactive', answered: true }), 'next');
});

test('break card: Enter keeps going, Esc is done for now, nothing else does anything (and nothing scores)', () => {
  assert.equal(keyAction({ key: 'Enter', flow: 'break' }), 'round-continue');
  assert.equal(keyAction({ key: 'Escape', flow: 'break' }), 'round-done');
  assert.equal(keyAction({ key: 'Escape', flow: 'break', paused: true }), 'round-done');
  for (const key of ['a', 'B', '1', ' ', 'ArrowUp']) assert.equal(keyAction({ key, flow: 'break' }), null, key);
  for (const key of ['a', 'B', '1', ' ', 'ArrowUp']) assert.equal(keyAction({ key, flow: 'break', visual: true }), null, `picture course: ${key}`);
  assert.equal(keyAction({ key: 'Enter', flow: 'break', visual: true }), 'round-continue');
  assert.equal(keyAction({ key: 'Enter', flow: 'break', onButton: true }), null, 'a focused button handles Enter itself');
  assert.equal(keyAction({ key: '?', flow: 'break' }), 'help');
});

test('all caught up: Esc is done for now; Enter does not start extra practice by itself', () => {
  assert.equal(keyAction({ key: 'Escape', flow: 'caught-up' }), 'round-done');
  assert.equal(keyAction({ key: 'Enter', flow: 'caught-up' }), null);
  assert.equal(keyAction({ key: 'a', flow: 'caught-up', visual: true }), null);
  assert.equal(keyAction({ key: 'Enter', flow: 'caught-up', onButton: true }), null);
});

test('keys line follows the screen: intro cards have no choices; choices name their real count', () => {
  const base = 'Choices: 1-4 · ?: show the answer · Esc: pause';
  assert.equal(keysLineFor(base, { visual: true, flow: 'intro' }), 'Got it: Enter or Space · ?: help · Esc: pause');
  assert.ok(!/1-4/.test(keysLineFor(base, { visual: true, flow: 'intro' })), 'an intro card never claims 1-4 choices');
  assert.equal(keysLineFor(base, { visual: true, flow: 'choose', choices: 4 }), base);
  assert.equal(keysLineFor(base, { visual: true, flow: 'choose', choices: 3 }), 'Choices: 1-3 · ?: show the answer · Esc: pause');
  assert.equal(keysLineFor('1–4 answer · Enter next', { visual: true, flow: 'choose', choices: 5 }), '1-5 answer · Enter next');
  assert.equal(keysLineFor(base, { visual: true, flow: 'interactive' }), base);
  assert.equal(keysLineFor('Type the letter you hear', { visual: false, flow: 'intro' }), 'Type the letter you hear', 'audio intros keep their line');
  assert.equal(chooseHint(3), 'Press 1-3 or pick one.');
});
