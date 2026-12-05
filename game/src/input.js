// input.js — keyboard and mouse/touch input for CHAINSMITH.
// Typing letters builds the word, Enter forges it, Backspace undoes a letter, Esc clears.
// The on-screen keyboard, suggestion chips, and buttons do the same for mouse and touch.

import { startRound, submitCurrent, useHint, endRound, setDifficulty, shareLine, DIFFICULTIES } from './state.js';
import { MAX_WORD_LENGTH, requiredPrefix } from './rules.js';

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
    startRound(state, 'heat');
  } else {
    submitCurrent(state);
  }
  rerender();
}

/** Tap a suggestion chip: the word fills the input, ready to read and forge.
 *  The chip never submits for the player — pressing Enter is still the player's move. */
function pressChip(state, word, rerender) {
  if (state.phase !== 'play') return;
  state.input = word;
  state.shake = false;
  state.feedback = { kind: 'info', text: `${word} filled in — press Enter to forge it, or edit it first.` };
  rerender();
}

/** Copy the end-screen share line: the async clipboard first, a hidden textarea as fallback. */
function copyShareLine(state, rerender) {
  const text = shareLine(state);
  const done = () => { state.copied = true; rerender(); };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, done) {
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  } catch {
    /* the share line stays on screen for a manual copy */
  }
  done();
}

/** Attach all input listeners. `rerender` redraws the current screen after a change. */
export function attachInput(state, root, rerender) {
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    // Space never types and never re-triggers a clicked button: focus stays with the forge.
    if (key === ' ') { event.preventDefault(); return; }
    if (key === 'Enter') { event.preventDefault(); pressEnter(state, rerender); return; }
    if (state.phase !== 'play') {
      const pick = DIFFICULTIES[['1', '2', '3'].indexOf(key)];
      if (pick) { setDifficulty(state, pick.id); rerender(); }
      return;
    }
    if (key === 'Backspace') { event.preventDefault(); pressBack(state, rerender); return; }
    if (key === 'Escape') { state.input = ''; state.shake = false; rerender(); return; }
    if (/^[a-zA-Z]$/.test(key)) pressLetter(state, key.toUpperCase(), rerender);
  });

  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-key], [data-chip], button');
    if (!el) return;
    if (el.dataset.key) {
      const k = el.dataset.key;
      if (k === 'BACK') pressBack(state, rerender);
      else if (k === 'CLEAR') { state.input = ''; state.shake = false; rerender(); }
      else if (k === 'ENTER') pressEnter(state, rerender);
      else pressLetter(state, k, rerender);
    } else if (el.dataset.chip) {
      pressChip(state, el.dataset.chip, rerender);
    } else if (el.dataset.difficulty) {
      if (state.phase !== 'play') { setDifficulty(state, el.dataset.difficulty); rerender(); }
    } else if (el.id === 'start-btn' || el.id === 'again-btn') { startRound(state, 'heat'); rerender(); }
    else if (el.id === 'daily-btn') { startRound(state, 'daily'); rerender(); }
    else if (el.id === 'fill-prefix-btn') {
      // Mouse affordance: one click drops the required starting letters into the input.
      // Letters already typed past the prefix are kept — the badge never wipes progress.
      if (state.phase === 'play') {
        const prefix = requiredPrefix(state);
        if (!state.input.startsWith(prefix)) state.input = prefix;
        state.shake = false;
        rerender();
      }
    }
    else if (el.id === 'forge-btn') pressEnter(state, rerender);
    else if (el.id === 'hint-btn') { useHint(state); rerender(); }
    else if (el.id === 'giveup-btn') { endRound(state); rerender(); }
    else if (el.id === 'copy-btn') copyShareLine(state, rerender);
    // Hand focus straight back to the keyboard: a focused button would eat the next
    // Enter or Space press, and typing must never be lost mid-round.
    el.blur?.();
  });
}
