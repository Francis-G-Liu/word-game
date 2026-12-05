// shots.js — the screenshot scenes behind ?shot=cover|combo|double|end.
// Each scene drives the real game rules (startRound, submitCurrent, tick) with a seeded
// autopilot, so a screenshot shows a state a player could truly reach, and the same seed
// always stages the same frame. The clock is frozen in shot mode: no timers run.

import { createGame, startRound, submitCurrent, tick, dailySetup } from './state.js';
import { findContinuation, requiredPrefix, continuations, gemLettersOf } from './rules.js';
import { BASE_WORDS } from './words.js';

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

/** Forge the climax word: a long authored base word carrying a gem letter, so
 *  one forge fires the tier-up, long-word and gem bursts together — and the
 *  word on screen is real vocabulary (QUARTZ, JUNGLE), never a morphology
 *  accident. Falls back through base words to any legal continuation. */
function forgeClimaxWord(state) {
  const options = continuations(state);
  if (!options.length) return false;
  const base = options.filter((w) => BASE_WORDS.has(w.toLowerCase()));
  const gemLong = base.filter((w) => w.length >= 6 && gemLettersOf(w).length > 0);
  const long = base.filter((w) => w.length >= 7);
  const pool = gemLong.length ? gemLong : long.length ? long : base.length ? base : options;
  pool.sort((a, b) => b.length - a.length || a.localeCompare(b));
  state.input = pool[0];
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
    // The combo climax: nine clean links, the first rust falls, then one long
    // gem word as the tenth link — tier-up to BLAZING, long-word seconds and a
    // gem payday burst together over the staircase ladder, the gem meter and a
    // full chain history, all in one frame.
    for (let i = 0; i < 4 && forgeOne(state); i++) { /* climb toward Blazing */ }
    forgeGemWord(state); // bank a gem early so the meter shows progress
    for (let i = 0; i < 4 && forgeOne(state); i++) { /* nine clean links */ }
    tick(state, 44); // the first rust falls after its grace period
    forgeClimaxWord(state);
    const next = findContinuation(state, state.rng);
    state.input = next ? next.slice(0, Math.min(next.length - 1, 3)) : '';
    state.timeLeft = 41;
    return state;
  }

  if (name === 'double') {
    // The teaching moment: a first-ever round, four words forged, one rejected
    // word on screen with its plain-words reason and two live examples, the
    // suggestion chips in view, and the fifth word — the DOUBLE LINK — announced
    // by its full-width banner and half-typed under its glowing badge.
    state.firstRound = true;
    for (let i = 0; i < 4 && forgeBest(state); i++) { /* four links, double link due next */ }
    const prefix = requiredPrefix(state);
    state.input = `${prefix}ZZ`;
    submitCurrent(state); // a real rejection: teaches, brings the chips back
    const next = findContinuation(state, state.rng);
    state.input = next ? next.slice(0, Math.min(next.length - 1, prefix.length + 1)) : prefix;
    state.timeLeft = 38;
    return state;
  }

  // end: forge a rich chain — a climax word mid-round so the moment card has a
  // story — then let the clock run out through the real tick path.
  for (let i = 0; i < 9 && forgeOne(state); i++) { tick(state, 3); }
  forgeClimaxWord(state);
  for (let i = 0; i < 12 && forgeOne(state); i++) {
    tick(state, 5);
    if (state.phase !== 'play') break;
  }
  while (state.phase === 'play') tick(state, 5);
  return state;
}
