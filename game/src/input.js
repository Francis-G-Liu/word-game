// input.js — keyboard and mouse/touch input for CHAINSMITH.
// Typing letters builds the word, Enter forges it, Backspace undoes a letter, Esc clears.
// The on-screen keyboard, starter-word chips, spark and buttons do the same for touch.

import { startRound, startDailyRound, submitCurrent, useHint, endRound, setDifficulty, shareLine, DIFFICULTIES } from './state.js';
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
    startRound(state);
  } else {
    submitCurrent(state);
  }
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
      if (key === 'd' || key === 'D') { startDailyRound(state); rerender(); }
      return;
    }
    if (key === 'Backspace') { event.preventDefault(); pressBack(state, rerender); return; }
    if (key === 'Escape') { state.input = ''; state.shake = false; rerender(); return; }
    if (/^[a-zA-Z]$/.test(key)) pressLetter(state, key.toUpperCase(), rerender);
  });

  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-key], [data-chip], [data-spark], button');
    if (!el) return;
    if (el.dataset.chip) {
      // A starter-word chip drops the whole word into the input, ready to forge.
      if (state.phase === 'play') { state.input = el.dataset.chip; state.shake = false; rerender(); }
    } else if (el.dataset.spark) {
      // The spark fills its first two letters; the player finishes the word.
      if (state.phase === 'play' && state.sparkWord) {
        state.input = state.sparkWord.slice(0, 2); state.shake = false; rerender();
      }
    } else if (el.dataset.key) {
      const k = el.dataset.key;
      if (k === 'BACK') pressBack(state, rerender);
      else if (k === 'CLEAR') { state.input = ''; state.shake = false; rerender(); }
      else if (k === 'ENTER') pressEnter(state, rerender);
      else pressLetter(state, k, rerender);
    } else if (el.dataset.difficulty) {
      if (state.phase !== 'play') { setDifficulty(state, el.dataset.difficulty); rerender(); }
    } else if (el.id === 'start-btn' || el.id === 'again-btn') { startRound(state); rerender(); }
    else if (el.id === 'daily-btn') { startDailyRound(state); rerender(); }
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
