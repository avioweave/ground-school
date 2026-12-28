// Radio microphone tool: say a radio call (speech recognition) or type it.
// The value is { alternatives: [what the recognizer heard, best first] }
// or { alternatives: [typed text] }. The course grades it.
//
// Keyboard: the Say-it button is focused, so Enter or Space starts
// listening; when words come back they are checked at once (speaking is the
// key press). In the text box, Enter checks. "?" shows the answer.
// options: { placeholder, label, beside }: with beside (and the page's
// answerArea) the whole tool sits next to the question, not under the picture.

const SpeechRec = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition || null;

export default {
  name: 'radio-mic',
  title: 'Say it on the radio',
  pure: {},
  mount(container, { size = 280, options = {}, onChange, answerArea } = {}) {
    const Rec = SpeechRec();
    const wrap = document.createElement('div');
    wrap.className = 'tool tool-radio-mic';
    const beside = !!(options.beside && answerArea);
    wrap.style.cssText = `display:flex;flex-direction:column;gap:8px;width:${beside ? '100%' : Math.round(size * 1.15) + 'px'};max-width:100%`;
    wrap.innerHTML = `
      ${Rec ? '<button type="button" class="primary mic-btn" style="font-size:18px;padding:10px 16px">🎤 Say it (Enter)</button>' : ''}
      <div class="mic-heard" aria-live="polite" style="font-size:14px;color:#a3b1bf"></div>
      <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;color:#a3b1bf">${Rec ? 'Or type the call:' : 'Type the call the way you would say it:'}
        <input class="mic-typed" type="text" autocomplete="off" spellcheck="false" placeholder="${options.placeholder || 'Millbrook traffic, November one two three alfa bravo, ...'}"
          style="font-size:16px;padding:7px 10px;background:#212b36;border:1px solid #2e3a47;border-radius:8px;color:inherit">
      </label>
      ${Rec ? '<div style="font-size:12px;color:#6e7f8f">Some browsers send your voice to an online service to turn it into text. Nothing is saved by this page.</div>' : ''}`;
    (beside ? answerArea : container).append(wrap);
    const btn = wrap.querySelector('.mic-btn');
    const heard = wrap.querySelector('.mic-heard');
    const typed = wrap.querySelector('.mic-typed');
    let alternatives = [];
    let listening = false;
    const submit = () => wrap.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const listen = () => {
      if (!Rec || listening) return;
      const rec = new Rec();
      rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 10;
      listening = true; btn.disabled = true; heard.textContent = 'Listening…';
      rec.onresult = (e) => {
        alternatives = [...e.results[0]].map((a) => a.transcript);
        heard.textContent = 'Heard: “' + (alternatives[0] || '') + '”';
        wrap.dataset.heard = alternatives[0] || '';
        onChange?.(handle.value);
        btn.blur();
        if (alternatives.length) submit();
      };
      rec.onerror = (e) => { heard.textContent = e.error === 'not-allowed' ? 'The microphone is blocked. Allow it, or type the call below.' : 'Nothing was recognized. Try again, or type it.'; };
      rec.onend = () => { listening = false; btn.disabled = false; };
      try { rec.start(); } catch { listening = false; btn.disabled = false; }
    };
    btn?.addEventListener('click', listen);
    typed.addEventListener('input', () => { alternatives = []; onChange?.(handle.value); });
    typed.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (typed.value.trim()) submit(); }
      else if (e.key === '?') { e.preventDefault(); e.stopPropagation(); wrap.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true })); }
    });
    // Never grade an empty call: Enter anywhere on the page with nothing said or
    // typed starts listening (or focuses the box), and the page's Check button
    // waits for words too.
    const empty = () => !alternatives.length && !typed.value.trim();
    const onDocKey = (e) => {
      if (e.key !== 'Enter' || wrap.contains(e.target) || !wrap.isConnected) return;
      if (e.target.closest?.('button, select, a') && !e.target.closest('#tool-check')) return;
      if (!empty()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (Rec) listen(); else typed.focus();
    };
    const onDocClick = (e) => {
      if (!e.target.closest?.('#tool-check') || !empty()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (Rec) listen(); else typed.focus();
    };
    document.addEventListener('keydown', onDocKey, true);
    document.addEventListener('click', onDocClick, true);
    const handle = {
      get value() { return { alternatives: alternatives.length ? alternatives.slice() : [typed.value] }; },
      set(v) { if (v && v.alternatives) { typed.value = v.alternatives[0] || ''; alternatives = []; } },
      key() { return false; },
      focus() { (btn || typed).focus({ preventScroll: true }); },
      destroy() { document.removeEventListener('keydown', onDocKey, true); document.removeEventListener('click', onDocClick, true); wrap.remove(); },
      get speech() { return !!Rec; }
    };
    setTimeout(() => handle.focus(), 0);
    return handle;
  }
};
