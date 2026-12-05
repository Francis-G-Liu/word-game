// shots.js — the screenshot scenes behind ?shot=start|play|end.
// Each scene drives the real game rules (startRound, submitCurrent, tick) with a seeded
// autopilot, so a screenshot shows a state a player could truly reach, and the same seed
// always stages the same frame. The clock is frozen in shot mode: no timers run.

import { createGame, startRound, submitCurrent, tick } from './state.js';
import { findContinuation, requiredPrefix } from './rules.js';

/** Forge one autopilot word: ask the rules for a legal continuation and submit it for real. */
function forgeOne(state) {
  const word = findContinuation(state, state.rng);
  if (word === null) return false;
  state.input = word;
  submitCurrent(state);
  return state.phase === 'play';
}

/** Stage the named scene and return its frozen state. Unknown names stage the title. */
export function stageShot(name, seed) {
  const state = createGame(seed);
  if (name !== 'play' && name !== 'end') {
    // Title / how-to screen, with a remembered best score a returning player would carry.
    state.bestScore = 615;
    return state;
  }

  startRound(state);
  state.bestScore = name === 'end' ? 200 : 615; // the end scene then earns its NEW BEST badge
  if (name === 'play') {
    // A round at its most readable moment: nine words forged (the 5th was a double
    // link, visible in the chain), two rust events down, and the 10th word — another
    // DOUBLE LINK — half-typed, so the badge, the two glowing link letters, the live
    // typing feedback and the score popup all show in one frame.
    for (let i = 0; i < 5 && forgeOne(state); i++) { /* forge through the first double link */ }
    tick(state, 28); // first rust falls (after its grace period)
    for (let i = 0; i < 3 && forgeOne(state); i++) { /* keep forging through the rust */ }
    tick(state, 16); // second rust falls
    forgeOne(state); // ninth word: the next link is the double link again
    const next = findContinuation(state, state.rng);
    state.input = next ? next.slice(0, Math.min(next.length - 1, requiredPrefix(state).length + 1)) : '';
    state.timeLeft = 34;
    return state;
  }

  // end: forge words and let the clock run out through the real tick path.
  for (let i = 0; i < 16 && forgeOne(state); i++) {
    tick(state, 5);
    if (state.phase !== 'play') break;
  }
  while (state.phase === 'play') tick(state, 5);
  return state;
}
