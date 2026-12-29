// On-screen electronic flight computer (generic) for the course API
// (docs/COURSE-API.md §5). A function key picks what to work out; the
// display lists that function's inputs; type each one on the keypad (or the
// keyboard) and the answer appears on the display as soon as the inputs are in.
//
// options: { fields: [{ id, label, unit, text }], fn: start function or null }
// value:   { fn, entries: { id: string }, last, ...answer boxes }
// Keys with the computer focused: digits, '.', '-', Backspace; Up/Down move
// between inputs (the page forwards arrows too); Left/Right change function;
// Delete clears the function. Enter or ? in an answer box goes to the page.

import { FUNCTIONS, FUNCTION_ORDER, compute } from './math.js';
import * as M from './math.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export default {
  name: 'flight-calculator',
  title: 'Electronic flight computer',
  pure: M,
  mount(container, { value = null, size = 280, options = {}, onChange, answerArea } = {}) {
    let fn = options.fn || null, entries = {}, cur = 0, last = null, locked = false, shown = false;
    const W = Math.round(Math.min(size * 1.3, (globalThis.innerWidth || 1280) - 40, 380));
    const wrap = document.createElement('div');
    wrap.className = 'tool tool-flight-calculator';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'application');
    wrap.setAttribute('aria-label', 'Electronic flight computer: pick a function, type the inputs; Up and Down move between inputs, Left and Right change function');
    wrap.style.cssText = `width:${W}px;background:#1e2329;border:2px solid #3a434d;border-radius:14px;padding:8px;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;outline:none;font-family:Arial,Helvetica,sans-serif;touch-action:manipulation`;
    const fkeys = document.createElement('div');
    fkeys.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:4px';
    const lcd = document.createElement('div');
    lcd.className = 'fcalc-lcd';
    lcd.style.cssText = 'background:#c9d6b3;color:#14200d;border-radius:6px;padding:5px 8px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.35;min-height:118px';
    const pad = document.createElement('div');
    pad.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:4px';
    wrap.append(fkeys, lcd, pad);
    const btnCss = 'padding:4px 0;font-size:12px;font-weight:700;border-radius:5px;border:1px solid #4a5561;background:#2d353e;color:#e6edf3;cursor:pointer;min-height:26px';
    for (const id of FUNCTION_ORDER) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = FUNCTIONS[id].key; b.dataset.fn = id; b.title = FUNCTIONS[id].title;
      b.style.cssText = btnCss + ';background:#24425f'; b.addEventListener('click', () => { pick(id); wrap.focus({ preventScroll: true }); });
      fkeys.append(b);
    }
    const PAD = ['7', '8', '9', '▲', 'CLR', '4', '5', '6', '▼', '⌫', '1', '2', '3', '−', '.', '0'];
    for (const k of PAD) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.dataset.key = k;
      b.style.cssText = btnCss + (k === '0' ? ';grid-column:span 5' : '');
      b.addEventListener('click', () => { press({ '▲': 'ArrowUp', '▼': 'ArrowDown', CLR: 'Delete', '⌫': 'Backspace', '−': '-' }[k] || k); wrap.focus({ preventScroll: true }); });
      pad.append(b);
    }
    // Answer boxes beside the question.
    const row = document.createElement('div');
    row.className = 'fcalc-boxes';
    row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:14px';
    for (const fd of options.fields || []) {
      row.insertAdjacentHTML('beforeend', `<label style="display:inline-flex;gap:4px;align-items:center">${fd.label}<input data-field="${fd.id}" inputmode="${fd.text ? 'text' : 'decimal'}" autocomplete="off" maxlength="8" placeholder="${fd.placeholder || ''}" style="width:68px;font-size:17px;text-align:right;padding:3px 6px;background:#212b36;border:1px solid #2e3a47;border-radius:6px;color:inherit">${fd.unit || ''}</label>`);
    }
    if (row.childElementCount) (answerArea || wrap).append(row);
    container.append(wrap);

    function paint(fire = true) {
      for (const b of fkeys.children) b.style.outline = b.dataset.fn === fn ? '2px solid #ffb000' : 'none';
      if (!fn) {
        lcd.innerHTML = '<div><b>ELECTRONIC FLIGHT COMPUTER</b></div><div>Pick a function key.</div><div style="opacity:.7">(Left and Right also change it)</div>';
      } else {
        const f = FUNCTIONS[fn];
        const r = compute(fn, entries, last);
        let h = `<div><b>${esc(f.key)}</b> ${esc(f.title)}</div>`;
        f.inputs.forEach((inp, i) => {
          const isOut = f.two && r.computed === inp.id;
          const val = isOut ? (r.outputs[0]?.text || '') : (entries[inp.id] ?? '');
          h += `<div data-input="${inp.id}" style="display:flex;justify-content:space-between;${i === cur ? 'background:#14200d;color:#c9d6b3;border-radius:3px;padding:0 3px' : 'padding:0 3px'}"><span>${i === cur ? '▸' : ' '}${esc(inp.label)}</span><span>${esc(isOut ? '= ' + val : (val || '___') + ' ' + inp.unit)}</span></div>`;
        });
        if (!f.two) {
          if (r.outputs.length) for (const o of r.outputs) h += `<div data-output="${o.id}" style="display:flex;justify-content:space-between;font-weight:700;padding:0 3px"><span>${esc(o.label)}</span><span>= ${esc(o.text)}</span></div>`;
          else h += '<div style="opacity:.7;padding:0 3px">answer shows when every input is in</div>';
        }
        lcd.innerHTML = h;
      }
      wrap.dataset.value = JSON.stringify({ fn, entries });
      if (fire) onChange?.(handle.value);
    }
    function pick(id) { if (locked) return; if (id !== fn) { fn = id; entries = {}; cur = 0; last = null; } paint(); }
    function press(k) {
      if (locked) return false;
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        const i = fn ? FUNCTION_ORDER.indexOf(fn) : -1;
        pick(FUNCTION_ORDER[(i + (k === 'ArrowRight' ? 1 : FUNCTION_ORDER.length - 1) + (i < 0 && k === 'ArrowLeft' ? 1 : 0)) % FUNCTION_ORDER.length]);
        return true;
      }
      if (!fn) return false;
      const inputs = FUNCTIONS[fn].inputs;
      if (k === 'ArrowUp' || k === 'ArrowDown') { cur = (cur + (k === 'ArrowDown' ? 1 : inputs.length - 1)) % inputs.length; paint(false); return true; }
      if (k === 'Delete') { entries = {}; cur = 0; last = null; paint(); return true; }
      const id = inputs[cur].id;
      let s = entries[id] ?? '';
      if (k === 'Backspace') s = s.slice(0, -1);
      else if (/^[0-9]$/.test(k)) s = s.length < 7 ? s + k : s;
      else if (k === '.') s = s.includes('.') ? s : s + '.';
      else if (k === '-') s = s.startsWith('-') ? s.slice(1) : '-' + s;
      else return false;
      entries = { ...entries, [id]: s };
      if (FUNCTIONS[fn].two) { for (const o of inputs) if (o.id !== id) delete entries[o.id]; }
      last = id;
      paint();
      return true;
    }
    wrap.addEventListener('keydown', (e) => {
      if (e.target !== wrap) return;
      if (e.key === 'Tab') return;
      const k = e.key === 'Enter' ? null : e.key;
      if (k && press(k)) { e.preventDefault(); e.stopPropagation(); }
    });
    const pass = (key) => wrap.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    row.addEventListener('keydown', (e) => {
      if (e.target.tagName !== 'INPUT') return;
      if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        const empty = [...row.querySelectorAll('input')].find((i) => i.value.trim() === '');
        if (empty) { empty.focus(); return; }
        pass('Enter');
      } else if (e.key === '?') { e.preventDefault(); e.stopPropagation(); pass('?'); }
    });
    const fields = () => Object.fromEntries([...row.querySelectorAll('input')].map((i) => [i.dataset.field, i.value]));
    const handle = {
      get value() { return { fn, entries: { ...entries }, last, ...fields() }; },
      set(v) {
        if (!v || typeof v !== 'object') return;
        if (v.fn !== undefined) { fn = v.fn; cur = 0; }
        if (v.entries) entries = { ...v.entries };
        if (v.last !== undefined) last = v.last;
        for (const [k, val] of Object.entries(v)) { const i = row.querySelector(`[data-field="${k}"]`); if (i) i.value = val; }
        paint(false);
      },
      key(key) { return press(key); },
      focus() { (row.querySelector('input') || wrap).focus({ preventScroll: true }); },
      // After a miss: put the right function and inputs on the computer and lock it.
      onResult(result, prompt) {
        if (result.correct || !prompt?.show) return;
        fn = prompt.show.fn; entries = { ...prompt.show.entries }; last = prompt.show.last ?? null; cur = 0; locked = true; shown = true;
        wrap.dataset.answer = JSON.stringify(prompt.show);
        paint(false);
      },
      readout() { return fn ? compute(fn, entries, last) : null; },
      get state() { return { fn, entries: { ...entries }, cur, shown }; },
      destroy() { wrap.remove(); row.remove(); }
    };
    if (value && typeof value === 'object' && value.fn) { fn = value.fn; entries = { ...(value.entries || {}) }; }
    paint(false);
    return handle;
  }
};
