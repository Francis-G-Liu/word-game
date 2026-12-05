// state.js — one CHAINSMITH round: the clock, the rust, the chain, and the score.
// The renderer only reads this state; input and shot staging drive it through these functions.

import { START_WORDS } from './words.js';
import { checkWord, scoreWord, findContinuation, maskHint, HINT_COST } from './rules.js';

export const ROUND_SECONDS = 60;
export const MAX_TIME = 75;
export const TIME_PER_WORD = 2;
export const TIME_PENALTY = 2;
export const RUST_EVERY_SECONDS = 15;
export const HINTS_PER_ROUND = 3;

/** Deterministic RNG (mulberry32) so ?seed= and the screenshot scenes are reproducible. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = 1) {
  return {
    phase: 'title', // 'title' | 'play' | 'end'
    rng: makeRng(seed),
    seed,
    score: 0,
    timeLeft: ROUND_SECONDS,
    rustClock: 0,
    currentWord: '',
    chainCount: 0, // accepted words in the current chain
    cleanStreak: 0, // accepted words since the last mistake (drives the multiplier)
    used: new Set(),
    rusted: new Set(),
    history: [], // { word, points, doubled }
    input: '',
    feedback: { kind: 'info', text: '' },
    hintsLeft: HINTS_PER_ROUND,
    bestMultiplier: 1,
    shake: false,
  };
}

function pickStartWord(state) {
  return START_WORDS[Math.floor(state.rng() * START_WORDS.length)];
}

export function startRound(state) {
  state.phase = 'play';
  state.score = 0;
  state.timeLeft = ROUND_SECONDS;
  state.rustClock = 0;
  state.chainCount = 0;
  state.cleanStreak = 0;
  state.used = new Set();
  state.rusted = new Set();
  state.history = [];
  state.input = '';
  state.hintsLeft = HINTS_PER_ROUND;
  state.bestMultiplier = 1;
  state.currentWord = pickStartWord(state);
  state.used.add(state.currentWord);
  state.feedback = { kind: 'info', text: `The forge opens with ${state.currentWord}. Forge a word starting with ${state.currentWord.slice(-1)}.` };
}

/** Rust one letter away: a random letter that is not already rusted and not part of the
 *  prefix the player must start with right now (so the chain can never be rust-locked). */
export function applyRust(state) {
  const prefix = state.currentWord.slice(-2);
  const candidates = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
    .filter((ch) => !state.rusted.has(ch) && !prefix.includes(ch));
  if (candidates.length === 0) return null;
  const letter = candidates[Math.floor(state.rng() * candidates.length)];
  state.rusted.add(letter);
  return letter;
}

/** If no legal word can continue the chain, reforge: a fresh starting word, multiplier reset. */
function reforgeIfStuck(state) {
  if (findContinuation(state, state.rng) !== null) return false;
  state.currentWord = pickStartWord(state);
  state.used.add(state.currentWord);
  state.chainCount = 0;
  state.cleanStreak = 0;
  state.feedback = {
    kind: 'info',
    text: `No word can continue that chain — the forge reforges with ${state.currentWord}. Start with ${state.currentWord.slice(-1)}.`,
  };
  return true;
}

/** Submit the typed word. Accepted: score, +time, chain grows. Rejected: -time, streak resets. */
export function submitCurrent(state) {
  if (state.phase !== 'play') return;
  const verdict = checkWord(state, state.input);
  if (!verdict.ok) {
    state.timeLeft = Math.max(0, state.timeLeft - TIME_PENALTY);
    state.cleanStreak = 0;
    state.shake = true;
    state.feedback = { kind: 'bad', text: `${verdict.reason} (−${TIME_PENALTY}s)` };
    if (state.timeLeft <= 0) endRound(state);
    return;
  }
  const scored = scoreWord(state, verdict.word);
  state.score += scored.points;
  state.timeLeft = Math.min(MAX_TIME, state.timeLeft + TIME_PER_WORD);
  state.used.add(verdict.word);
  state.history.push({ word: verdict.word, points: scored.points, doubled: scored.doubled });
  state.currentWord = verdict.word;
  state.chainCount += 1;
  state.cleanStreak += 1;
  state.bestMultiplier = Math.max(state.bestMultiplier, scored.mult);
  state.input = '';
  state.feedback = {
    kind: 'good',
    text: `${verdict.word} forged! +${scored.points} pts (${scored.breakdown}) · +${TIME_PER_WORD}s`,
  };
  reforgeIfStuck(state);
}

/** Spend a hint: reveals a masked legal word for 15 points. */
export function useHint(state) {
  if (state.phase !== 'play') return;
  if (state.hintsLeft <= 0) {
    state.feedback = { kind: 'bad', text: 'No hints left this round.' };
    return;
  }
  const word = findContinuation(state, state.rng);
  if (word === null) { reforgeIfStuck(state); return; }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.feedback = { kind: 'info', text: `Hint (−${HINT_COST} pts): try ${maskHint(word)} — ${word.length} letters.` };
}

/** Advance the clock by dt seconds: time drains, rust falls every RUST_EVERY_SECONDS. */
export function tick(state, dt) {
  if (state.phase !== 'play') return;
  state.timeLeft -= dt;
  state.rustClock += dt;
  while (state.rustClock >= RUST_EVERY_SECONDS) {
    state.rustClock -= RUST_EVERY_SECONDS;
    const letter = applyRust(state);
    if (letter) {
      state.feedback = { kind: 'bad', text: `Rust creeps in — the letter ${letter} can no longer be used!` };
      reforgeIfStuck(state);
    }
  }
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound(state);
  }
}

export function endRound(state) {
  state.phase = 'end';
}

/** The smithing rank a final score earns, shown on the end screen. */
export function rankTitle(score) {
  if (score >= 1200) return 'Legend of the Anvil';
  if (score >= 800) return 'Grand Forgemaster';
  if (score >= 500) return 'Master Chainwright';
  if (score >= 300) return 'Journeyman Forger';
  if (score >= 150) return 'Apprentice Smith';
  return 'Soot Sprite';
}

/** End-of-round statistics for the summary screen. */
export function roundStats(state) {
  let longest = '';
  let bestWord = '';
  let bestPoints = 0;
  for (const h of state.history) {
    if (h.word.length > longest.length) longest = h.word;
    if (h.points > bestPoints) { bestPoints = h.points; bestWord = h.word; }
  }
  return {
    wordsForged: state.history.length,
    longestWord: longest || '—',
    bestWord: bestWord ? `${bestWord} (+${bestPoints})` : '—',
    bestMultiplier: `x${state.bestMultiplier.toFixed(1)}`,
    rustedCount: state.rusted.size,
  };
}
