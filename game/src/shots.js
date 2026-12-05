// shots.js — the screenshot scenes behind ?shot=cover|combo|double|end.
// Each scene drives the real game rules (startRound, submitCurrent, tick) with a seeded
// autopilot, so a screenshot shows a state a player could truly reach, and the same seed
// always stages the same frame. The clock is frozen in shot mode: no timers run.

import { createGame, startRound, submitCurrent, tick, dailySetup } from './state.js';
import { findContinuation, requiredPrefix, continuations, gemLettersOf } from './rules.js';

/** Forge one autopilot word: ask the rules for a legal continuation and submit it for real. */
function forgeOne(state) {
  const word = findContinuation(state, state.rng);
  if (word === null) return false;
  state.input = word;
  submitCurrent(state);
  return state.phase === 'play';
}

/** Forge one autopilot word that carries a gem letter, when the chain allows one. */
function forgeGemWord(state) {
  const options = continuations(state).filter((w) => gemLettersOf(w).length > 0);
  if (!options.length) return forgeOne(state);
  state.input = options[Math.floor(state.rng() * options.length)];
  submitCurrent(state);
  return state.phase === 'play';
}

/** Forge one autopilot word that keeps the chain rich: among the legal continuations,
 *  keep the one whose own ending offers the most continuations for the link after it —
 *  so a staged double link really lands instead of fizzling. */
function forgeBest(state) {
  const options = continuations(state);
  if (!options.length) return false;
  let bestWord = options[0];
  let bestCount = -1;
  for (const word of options) {
    const probe = {
      ...state,
      currentWord: word,
      chainCount: state.chainCount + 1,
      linkFallback: false,
      used: new Set([...state.used, word]),
    };
    const count = continuations(probe).length;
    if (count > bestCount) { bestCount = count; bestWord = word; }
  }
  state.input = bestWord;
  submitCurrent(state);
  return state.phase === 'play';
}

/** Stage the named scene and return its frozen state. Unknown names stage the cover. */
export function stageShot(name, seed) {
  const state = createGame(seed);
  // Pin the daily forge to a fixed date so the cover photographs identically forever.
  state.daily = dailySetup('2026-12-07');
  state.dailyBest = 0;
  if (name !== 'combo' && name !== 'double' && name !== 'end') {
    // Cover: the hero demo chain, the two start buttons, and a returning player's best.
    state.bestScore = 615;
    return state;
  }

  startRound(state);
  state.bestScore = name === 'end' ? 200 : 615; // the end scene then earns its NEW BEST badge
  if (name === 'combo') {
    // The combo climax: eleven clean links climb to BLAZING, the last of them a gem
    // word, so the ladder strip, the score popup with its tier burst, the gem tiles
    // and a full chain history all show in one frame.
    for (let i = 0; i < 10 && forgeOne(state); i++) { /* climb the ladder */ }
    forgeGemWord(state);
    tick(state, 36); // the first rust falls after its grace period
    forgeOne(state);
    const next = findContinuation(state, state.rng);
    state.input = next ? next.slice(0, Math.min(next.length - 1, 3)) : '';
    state.timeLeft = 41;
    return state;
  }

  if (name === 'double') {
    // The teaching moment: four words forged, one rejected word on screen with its
    // plain-words reason and two live examples, the suggestion chips back in view,
    // and the fifth word — the DOUBLE LINK — half-typed under its glowing badge.
    for (let i = 0; i < 4 && forgeBest(state); i++) { /* four links, double link due next */ }
    const prefix = requiredPrefix(state);
    state.input = `${prefix}ZZ`;
    submitCurrent(state); // a real rejection: teaches, brings the chips back
    const next = findContinuation(state, state.rng);
    state.input = next ? next.slice(0, Math.min(next.length - 1, prefix.length + 1)) : prefix;
    state.timeLeft = 38;
    return state;
  }

  // end: forge words and let the clock run out through the real tick path.
  for (let i = 0; i < 18 && forgeOne(state); i++) {
    tick(state, 5);
    if (state.phase !== 'play') break;
  }
  while (state.phase === 'play') tick(state, 5);
  return state;
}
