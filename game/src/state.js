// state.js — one CHAINSMITH round: the clock, the rust, the chain, and the score.
// The renderer only reads this state; input and shot staging drive it through these functions.

import { START_WORDS } from './words.js';
import { checkWord, scoreWord, findContinuation, continuations, maskHint, isDoubleLinkNext, HINT_COST } from './rules.js';

export const ROUND_SECONDS = 60;
export const MAX_TIME = 75;
export const TIME_PER_WORD = 2;
export const TIME_PENALTY = 2;
export const RUST_EVERY_SECONDS = 15;
export const HINTS_PER_ROUND = 3;

/** Encouragement lines as the chain grows, appended to the forged-word feedback. */
export const MILESTONES = {
  3: 'Chain of 3 — the forge is warming up!',
  5: 'Chain of 5 — five links strong!',
  8: 'Chain of 8 — the links are singing!',
  10: 'Chain of 10 — a proper smithing run!',
  15: 'Chain of 15 — the anvil rings!',
  20: 'Chain of 20 — legendary forging!',
};

/** The three forge heats: round length and rust pace. Classic is the original 60-second round. */
export const DIFFICULTIES = [
  { id: 'chill', label: 'Chill', seconds: 90, rustEvery: 20, blurb: '90s · rust every 20s' },
  { id: 'classic', label: 'Classic', seconds: 60, rustEvery: 15, blurb: '60s · rust every 15s' },
  { id: 'blitz', label: 'Blitz', seconds: 30, rustEvery: 10, blurb: '30s · rust every 10s' },
];

/** The difficulty record for an id, falling back to Classic for anything unknown. */
export function difficultyById(id) {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

/** The best score this browser remembers for one difficulty (0 when none is stored yet). */
export function loadBestScore(difficultyId) {
  try {
    if (typeof localStorage === 'undefined') return 0;
    const value = Number.parseInt(localStorage.getItem(`chainsmith-best-${difficultyId}`) ?? '', 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

/** Remember a best score for one difficulty; storage failures never break the game. */
export function saveBestScore(difficultyId, score) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`chainsmith-best-${difficultyId}`, String(score));
    }
  } catch {
    /* the forge keeps its scores in the player's memory instead */
  }
}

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

export function createGame(seed = 1, difficultyId = 'classic') {
  const difficulty = difficultyById(difficultyId);
  return {
    phase: 'title', // 'title' | 'play' | 'end'
    rng: makeRng(seed),
    seed,
    difficultyId: difficulty.id,
    maxTime: difficulty.seconds + 15,
    rustEvery: difficulty.rustEvery,
    score: 0,
    timeLeft: difficulty.seconds,
    rustClock: 0,
    rustCount: 0, // rust events so far this round (the first one waits out a grace period)
    lastGain: null, // { points, word, doubled, seq } of the latest forged word, for the score popup
    currentWord: '',
    chainCount: 0, // accepted words in the current chain
    cleanStreak: 0, // accepted words since the last mistake (drives the multiplier)
    bestStreak: 0, // the longest clean streak reached this round
    bestScore: loadBestScore(difficulty.id),
    isNewBest: false,
    linkFallback: false, // a due double link fizzled to a single link (no word could make it)
    copied: false, // the end-screen share line was copied
    used: new Set(),
    rusted: new Set(),
    history: [], // { word, points, doubled }
    input: '',
    feedback: { kind: 'info', text: '' },
    hintsLeft: HINTS_PER_ROUND,
    bestMultiplier: 1,
    letterPoints: 0, // raw letter-value points before multipliers and bonuses (end-screen breakdown)
    doubleCount: 0, // double links forged this round
    longestChain: 0, // longest unbroken chain segment before a reforge reset it
    shake: false,
  };
}

/** Choose the forge heat on the title or end screen: round length, rust pace, remembered best. */
export function setDifficulty(state, difficultyId) {
  const difficulty = difficultyById(difficultyId);
  state.difficultyId = difficulty.id;
  state.maxTime = difficulty.seconds + 15;
  state.rustEvery = difficulty.rustEvery;
  state.timeLeft = difficulty.seconds;
  state.bestScore = loadBestScore(difficulty.id);
}

function pickStartWord(state) {
  return START_WORDS[Math.floor(state.rng() * START_WORDS.length)];
}

export function startRound(state) {
  const difficulty = difficultyById(state.difficultyId);
  state.phase = 'play';
  state.score = 0;
  state.timeLeft = difficulty.seconds;
  state.maxTime = difficulty.seconds + 15;
  state.rustEvery = difficulty.rustEvery;
  state.rustClock = 0;
  state.rustCount = 0;
  state.lastGain = null;
  state.chainCount = 0;
  state.cleanStreak = 0;
  state.bestStreak = 0;
  state.isNewBest = false;
  state.linkFallback = false;
  state.copied = false;
  state.used = new Set();
  state.rusted = new Set();
  state.history = [];
  state.input = '';
  state.hintsLeft = HINTS_PER_ROUND;
  state.bestMultiplier = 1;
  state.letterPoints = 0;
  state.doubleCount = 0;
  state.longestChain = 0;
  state.currentWord = pickStartWord(state);
  state.used.add(state.currentWord);
  state.feedback = {
    kind: 'info',
    text: `The forge opens with ${state.currentWord} (${difficulty.label} · ${difficulty.seconds}s). Forge a word starting with ${state.currentWord.slice(-1)}.`,
  };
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

/**
 * Keep the chain forgeable. A due double link that no word can make (a chain ending in NG,
 * say) fizzles to a single link instead of killing the round; only when even the single
 * link is dead does the forge reforge: a fresh starting word, multiplier reset.
 * A reforge must itself be continuable — v3 could deal a start word whose bucket the
 * rust had already emptied, stranding the player until the clock died. v4 retries
 * start words until one has a legal continuation, and as a last resort reheats the
 * forge (one rusted letter restored) so a round can never dead-end.
 */
function reforgeIfStuck(state) {
  if (findContinuation(state, state.rng) !== null) return false;
  if (isDoubleLinkNext(state) && !state.linkFallback) {
    state.linkFallback = true;
    if (findContinuation(state, state.rng) !== null) {
      state.feedback = {
        kind: 'info',
        text: `No word can make that double link — it fizzles to a single link. Start with ${state.currentWord.slice(-1)}.`,
      };
      return false;
    }
    state.linkFallback = false;
  }
  state.longestChain = Math.max(state.longestChain, state.chainCount);
  state.chainCount = 0;
  state.cleanStreak = 0;
  state.linkFallback = false;
  let bestWord = null;
  let bestCount = -1;
  for (let attempt = 0; attempt < 60; attempt++) {
    const candidate = pickStartWord(state);
    state.currentWord = candidate;
    const count = continuations(state).length;
    if (count > bestCount) { bestCount = count; bestWord = candidate; }
    if (count > 0) break;
  }
  state.currentWord = bestWord;
  if (bestCount === 0) {
    // Extreme rust: restore letters one at a time until the chain can move again.
    for (const letter of [...state.rusted]) {
      state.rusted.delete(letter);
      if (continuations(state).length > 0) break;
    }
  }
  state.used.add(state.currentWord);
  state.feedback = {
    kind: 'info',
    text: `No word can continue that chain — the forge reforges with ${state.currentWord}. Start with ${state.currentWord.slice(-1)}.`,
  };
  return true;
}

/** Submit the typed word. Accepted: score, +time, chain grows. Rejected: -time, streak resets.
 *  An empty submit is no guess at all: it teaches, but costs no time and breaks no streak. */
export function submitCurrent(state) {
  if (state.phase !== 'play') return;
  if (!state.input) {
    state.feedback = { kind: 'info', text: `Type a word starting with ${state.currentWord.slice(-1)}, then press Enter to forge it.` };
    return;
  }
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
  state.letterPoints += scored.base;
  if (scored.doubled) state.doubleCount += 1;
  state.timeLeft = Math.min(state.maxTime, state.timeLeft + TIME_PER_WORD);
  state.used.add(verdict.word);
  state.history.push({ word: verdict.word, points: scored.points, doubled: scored.doubled });
  state.currentWord = verdict.word;
  state.chainCount += 1;
  state.longestChain = Math.max(state.longestChain, state.chainCount);
  state.cleanStreak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.cleanStreak);
  state.linkFallback = false; // the fizzle, if any, belonged to the link just forged
  state.bestMultiplier = Math.max(state.bestMultiplier, scored.mult);
  state.input = '';
  state.lastGain = {
    points: scored.points, word: verdict.word, doubled: scored.doubled,
    seq: (state.lastGain?.seq ?? 0) + 1,
  };
  const milestone = MILESTONES[state.chainCount];
  state.feedback = {
    kind: 'good',
    text: `${verdict.word} forged! +${scored.points} pts (${scored.breakdown}) · +${TIME_PER_WORD}s`
      + (milestone ? ` · ${milestone}` : ''),
  };
  reforgeIfStuck(state);
}

/** Spend a hint: reveals a masked legal word for 15 points. A hint is never free:
 *  with fewer than 15 points banked the forge refuses and keeps the hint unspent. */
export function useHint(state) {
  if (state.phase !== 'play') return;
  if (state.hintsLeft <= 0) {
    state.feedback = { kind: 'bad', text: 'No hints left this round.' };
    return;
  }
  // A dead chain is rescued before the points gate: reforge first, charge after.
  const word = findContinuation(state, state.rng);
  if (word === null) { reforgeIfStuck(state); return; }
  if (state.score < HINT_COST) {
    state.feedback = { kind: 'bad', text: `Hints cost ${HINT_COST} pts — forge a word first to earn them.` };
    return;
  }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.feedback = { kind: 'info', text: `Hint (−${HINT_COST} pts): try ${maskHint(word)} — ${word.length} letters.` };
}

/** Seconds until the next rust falls. The first rust waits out a grace period
 *  (rustEvery + 12s) so a first-time player forges several words and sees a real
 *  chain before the letters start dying; later rusts fall at the heat's pace. */
export function secondsToNextRust(state) {
  const threshold = state.rustCount === 0 ? state.rustEvery + 12 : state.rustEvery;
  return Math.max(0, threshold - state.rustClock);
}

/** Advance the clock by dt seconds: time drains, rust falls at the difficulty's pace. */
export function tick(state, dt) {
  if (state.phase !== 'play') return;
  state.timeLeft -= dt;
  state.rustClock += dt;
  while (state.rustClock >= (state.rustCount === 0 ? state.rustEvery + 12 : state.rustEvery)) {
    state.rustClock -= state.rustCount === 0 ? state.rustEvery + 12 : state.rustEvery;
    state.rustCount += 1;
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
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    state.isNewBest = true;
    saveBestScore(state.difficultyId, state.score);
  }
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
    bestStreak: state.bestStreak,
    letterPoints: state.letterPoints,
    doubleLinks: state.doubleCount,
    longestChain: state.longestChain,
    rustedCount: state.rusted.size,
    difficultyLabel: difficultyById(state.difficultyId).label,
    bestScore: state.bestScore,
    isNewBest: state.isNewBest,
  };
}

/** One shareable line that sums the round up: score, chain peak, longest word, rank. */
export function shareLine(state) {
  const stats = roundStats(state);
  const longest = stats.longestWord === '—' ? 'no words yet' : `longest ${stats.longestWord}`;
  return `⛓ CHAINSMITH (${stats.difficultyLabel}): ${state.score} pts · ${stats.wordsForged} words forged · chain peak ${stats.longestChain} · ${longest} · ${stats.doubleLinks} double links · rank ${rankTitle(state.score)} — can you forge a longer chain?`;
}
