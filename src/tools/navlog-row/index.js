// Nav log row: one leg of a VFR navigation log as a small form. Cells the
// question gives are printed; cells to work out are boxes. Enter in a box
// checks (passed to the page); after a miss each box shows the right value.
//
// options: { leg: 'Port Halden → Cedar Gap', given: { tc: '240', ... }, ask: ['th', 'mh', ...] }
// value:   { th: '236', mh: '242', ... } (the typed strings)

export const COLUMNS = [
  // course to compass heading
  [{ id: 'tc', label: 'TC', unit: '°' }, { id: 'wind', label: 'Wind', unit: '' }, { id: 'tas', label: 'TAS', unit: 'kt' }, { id: 'wca', label: 'WCA', unit: '°', text: true },
    { id: 'th', label: 'TH', unit: '°' }, { id: 'var', label: 'Var', unit: '' }, { id: 'mh', label: 'MH', unit: '°' }, { id: 'dev', label: 'Dev', unit: '', text: true }, { id: 'ch', label: 'CH', unit: '°' }],
  // time and fuel
  [{ id: 'dist', label: 'Dist', unit: 'NM' }, { id: 'gs', label: 'GS', unit: 'kt' }, { id: 'ete', label: 'ETE', unit: 'min' }, { id: 'burn', label: 'Burn', unit: 'gal/h' }, { id: 'fuel', label: 'Fuel', unit: 'gal' }]
];

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

export default {
  name: 'navlog-row',
  title: 'Nav log row',
  pure: { COLUMNS },
  mount(container, { size = 280, options = {}, onChange } = {}) {
    const given = options.given || {}, ask = options.ask || [];
    const wrap = document.createElement('div');
    wrap.className = 'tool tool-navlog';
    const W = Math.round(Math.min((globalThis.innerWidth || 1280) - 40, Math.max(size * 1.3, 360), 420));
    wrap.style.cssText = `width:${W}px;display:flex;flex-direction:column;gap:6px;font-size:13px`;
    const table = (cols) => `<table style="border-collapse:collapse;width:100%;table-layout:fixed;background:#f4f1e6;color:#14202c;border-radius:6px">` +
      `<tr>${cols.map((c) => `<th style="border:1px solid #b9b3a0;padding:2px 1px;font-size:11px">${c.label}${c.unit && c.unit !== '°' ? `<br><span style="font-weight:400;font-size:9px">${c.unit}</span>` : ''}</th>`).join('')}</tr>` +
      `<tr>${cols.map((c) => `<td style="border:1px solid #b9b3a0;padding:2px 1px;text-align:center;height:30px" data-cell="${c.id}">` +
        (ask.includes(c.id) ? `<input data-field="${c.id}" inputmode="${c.text ? 'text' : 'decimal'}" autocomplete="off" maxlength="6" aria-label="${c.label}" style="width:90%;font-size:14px;text-align:center;padding:2px 0;background:#fffbe6;border:1px solid #c79a00;border-radius:4px;color:#14202c">` :
          `<span style="font-weight:600">${esc(given[c.id] ?? '').replace('/', '/<br>')}</span>`) + `<div class="nl-right" style="color:#1f7a3a;font-weight:700;font-size:12px"></div></td>`).join('')}</tr></table>`;
    wrap.innerHTML = `<div style="font-weight:700">${esc(options.leg || 'Leg')}</div>` + table(COLUMNS[0]) + table(COLUMNS[1]) +
      (options.note ? `<div style="color:#9fb0c0;font-size:12px">${esc(options.note)}</div>` : '');
    container.append(wrap);
    const inputs = () => [...wrap.querySelectorAll('input')];
    const pass = (key) => wrap.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    wrap.addEventListener('keydown', (e) => {
      if (e.target.tagName !== 'INPUT') return;
      if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        const empty = inputs().find((i) => i.value.trim() === '');
        if (empty) { empty.focus(); return; } // never grade an unfinished row
        pass('Enter');
      } else if (e.key === '?') { e.preventDefault(); e.stopPropagation(); pass('?'); }
    });
    wrap.addEventListener('input', () => onChange?.(handle.value));
    const handle = {
      get value() { return Object.fromEntries(inputs().map((i) => [i.dataset.field, i.value])); },
      set(v) { if (v && typeof v === 'object') for (const [k, val] of Object.entries(v)) { const i = wrap.querySelector(`input[data-field="${k}"]`); if (i) i.value = val; } },
      key() { return false; },
      focus() { (inputs()[0] || wrap).focus({ preventScroll: true }); },
      // After a miss: each asked cell shows the right value under the box.
      onResult(result, prompt) {
        if (result.correct || !prompt?.solution) return;
        for (const id of ask) { const d = wrap.querySelector(`[data-cell="${id}"] .nl-right`); if (d) d.textContent = prompt.solution[id]; }
        for (const i of inputs()) i.readOnly = true;
        wrap.dataset.answer = JSON.stringify(prompt.solution);
      },
      destroy() { wrap.remove(); }
    };
    return handle;
  }
};
