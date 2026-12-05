// shots.js — the screenshot scenes behind ?shot=play|start|opening|end.
// Each scene drives the real game rules (startRound, submitCurrent, tick) with a seeded
// autopilot, so a screenshot shows a state a player could truly reach, and the same seed
// always stages the same frame. The clock is frozen in shot mode: no timers run.
// v5 order: the cover is the game at its climax — double link, combo tier, rust and
// score popup in one frame — then how-to, the friendly opening, and the final chain.

import { createGame, startRound, submitCurrent, tick } from './state.js';
import { findContinuation, continuations, requiredPrefix, rareLetterBonus } from './rules.js';
import { BASE_WORDS } from './words.js';

/** Forge one autopilot word: ask the rules for a legal continuation and submit it for real. */
function forgeOne(state) {
  const word = findContinuation(state, state.rng);
  if (word === null) return false;
  state.input = word;
  submitCurrent(state);
  return state.phase === 'play';
}

/** Forge a word chosen for the camera: prefer long words and rare-letter gems among
 *  authored base words, so the staged chain shows the game's bonuses honestly. */
function forgeShowy(state) {
  const options = continuations(state).filter((w) => BASE_WORDS.has(w.toLowerCase()));
  if (!options.length) return forgeOne(state);
  let best = null;
  let bestScore = -1;
  for (let i = 0; i < 8; i++) {
    const pick = options[Math.floor(state.rng() * options.length)];
    const score = pick.length + (rareLetterBonus(pick) > 0 ? 6 : 0);
    if (score > bestScore) { bestScore = score; best = pick; }
  }
  state.input = best;
  submitCurrent(state);
  return state.phase === 'play';
}

/** Stage the named scene and return its frozen state. Unknown names stage the title. */
export function stageShot(name, seed) {
  const state = createGame(seed);
  if (name !== 'play' && name !== 'end' && name !== 'opening') {
    // Title / how-to screen, with a remembered best score a returning player would carry.
    state.bestScore = 615;
    return state;
  }

  startRound(state);
  state.bestScore = name === 'end' ? 200 : 615; // the end scene then earns its NEW BEST badge

  if (name === 'opening') {
    // A first chain forming: two words forged, starter chips still on offer, the
    // third word half-typed — the friendly on-ramp a new player actually sees.
    forgeOne(state);
    forgeOne(state);
    const next = findContinuation(state, state.rng);
    state.input = next ? next.slice(0, requiredPrefix(state).length + 1) : '';
    state.timeLeft = 52;
    return state;
  }

  if (name === 'play') {
    // The cover: a round at its climax. Fourteen words forged clean (the 5th and 10th
    // were double links, badged in the chain), two rust events down, the combo at
    // INFERNO, and the 15th word — another DOUBLE LINK — typed in full and glowing
    // ready, so the badge, the two link letters, the tier, the rust tiles, the score
    // popup and the rules ribbon all tell the game's story in one frame.
    for (let i = 0; i < 5 && forgeShowy(state); i++) { /* forge through the first double link */ }
    tick(state, 16); // first rust falls (after its grace period)
    for (let i = 0; i < 5 && forgeShowy(state); i++) { /* forge through the second double link */ }
    tick(state, 16); // second rust falls
    for (let i = 0; i < 4 && forgeShowy(state); i++) { /* build to the third double link */ }
    const next = findContinuation(state, state.rng);
    state.input = next ?? '';
    state.timeLeft = 24;
    return state;
  }

  // end: forge words and let the clock run out through the real tick path.
  for (let i = 0; i < 16 && forgeShowy(state); i++) {
    tick(state, 5);
    if (state.phase !== 'play') break;
  }
  while (state.phase === 'play') tick(state, 5);
  return state;
}
