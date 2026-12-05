// input.js — keyboard and mouse/touch input for CHAINSMITH.
// Typing letters builds the word, Enter forges it, Backspace undoes a letter, Esc clears.
// The on-screen keyboard and buttons do the same for mouse and touch players.

import { startRound, submitCurrent, useHint, endRound } from './state.js';
import { MAX_WORD_LENGTH } from './rules.js';

function pressLetter(state, letter, rerender) {
  if (state.phase !== 'play') return;
  if (state.rusted.has(letter)) {
    state.feedback = { kind: 'bad', text: `The letter ${letter} has rusted away — it cannot be used.` };
    rerender();
    return;
  }
  if (state.input.length >= MAX_WORD_LENGTH) return;
  state.input += letter;
  state.shake = false;
  rerender();
}

function pressBack(state, rerender) {
  if (state.phase !== 'play') return;
  state.input = state.input.slice(0, -1);
  state.shake = false;
  rerender();
}

function pressEnter(state, rerender) {
  if (state.phase === 'title' || state.phase === 'end') {
    startRound(state);
  } else {
    submitCurrent(state);
  }
  rerender();
}

/** Attach all input listeners. `rerender` redraws the current screen after a change. */
export function attachInput(state, root, rerender) {
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter') { event.preventDefault(); pressEnter(state, rerender); return; }
    if (state.phase !== 'play') return;
    if (key === 'Backspace') { event.preventDefault(); pressBack(state, rerender); return; }
    if (key === 'Escape') { state.input = ''; state.shake = false; rerender(); return; }
    if (/^[a-zA-Z]$/.test(key)) pressLetter(state, key.toUpperCase(), rerender);
  });

  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-key], button');
    if (!el) return;
    if (el.dataset.key) {
      const k = el.dataset.key;
      if (k === 'BACK') pressBack(state, rerender);
      else if (k === 'CLEAR') { state.input = ''; state.shake = false; rerender(); }
      else if (k === 'ENTER') pressEnter(state, rerender);
      else pressLetter(state, k, rerender);
      return;
    }
    if (el.id === 'start-btn' || el.id === 'again-btn') { startRound(state); rerender(); }
    else if (el.id === 'forge-btn') pressEnter(state, rerender);
    else if (el.id === 'hint-btn') { useHint(state); rerender(); }
    else if (el.id === 'giveup-btn') { endRound(state); rerender(); }
  });
}
