// state.js — one CHAINSMITH round: the clock, the rust, the chain, and the score.
// The renderer only reads this state; input and shot staging drive it through these functions.
// v5: combo tiers, stall sparks, a daily forge, and heats that feel different to play.

import { START_WORDS } from './words.js';
import {
  checkWord, scoreWord, findContinuation, continuations, maskHint, maskSpark,
  isDoubleLinkNext, comboTierForStreak, HINT_COST,
} from './rules.js';

export const TIME_PENALTY = 2;
export const SPARK_AFTER_SECONDS = 7; // a stalled chain earns one free spark hint

/** Encouragement lines as the chain grows, appended to the forged-word feedback. */
export const MILESTONES = {
  3: 'Chain of 3 — the forge is warming up!',
  5: 'Chain of 5 — five links strong!',
  8: 'Chain of 8 — the links are singing!',
  10: 'Chain of 10 — a proper smithing run!',
  15: 'Chain of 15 — the anvil rings!',
  20: 'Chain of 20 — legendary forging!',
};

/** The three forge heats. Each heat changes more than the clock: rust pace, the first
 *  rust's grace, hint stock, and how friendly the opening word is, so the heats feel
 *  like different games, not the same game at three speeds. */
export const DIFFICULTIES = [
  { id: 'chill', label: 'Chill', seconds: 90, rustEvery: 25, grace: 25, hints: 5, friendlyStart: true, blurb: '90s · rust every 25s · 5 hints' },
  { id: 'classic', label: 'Classic', seconds: 60, rustEvery: 15, grace: 15, hints: 3, friendlyStart: false, blurb: '60s · rust every 15s · 3 hints' },
  { id: 'blitz', label: 'Blitz', seconds: 30, rustEvery: 9, grace: 8, hints: 2, friendlyStart: true, blurb: '30s · rust every 9s · 2 hints' },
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

/** The daily forge's seed: one number per calendar day, so every player who opens
 *  the game today is dealt the same opening word and the same rust. */
export function dailySeedForDate(date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let hash = 2166136261;
  for (const ch of key) { hash ^= ch.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0) || 1;
}

/** A short label for today's daily forge, shown on its button ("Daily · Dec 5"). */
export function dailyLabel(date = new Date()) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `Daily Forge · ${months[date.getMonth()]} ${date.getDate()}`;
}

export function createGame(seed = 1, difficultyId = 'classic') {
  const difficulty = difficultyById(difficultyId);
  return {
    phase: 'title', // 'title' | 'play' | 'end'
    rng: makeRng(seed),
    seed,
    difficultyId: difficulty.id,
    isDaily: false,
    maxTime: difficulty.seconds + 15,
    rustEvery: difficulty.rustEvery,
    grace: difficulty.grace,
    score: 0,
    timeLeft: difficulty.seconds,
    rustClock: 0,
    rustCount: 0, // rust events so far this round (the first one waits out a grace period)
    lastGain: null, // { points, word, doubled, timeBonus, seq } of the latest forged word
    tierUp: null, // { name, mult, seq } when the last forged word climbed a combo tier
    currentWord: '',
    chainCount: 0, // accepted words in the current chain
    cleanStreak: 0, // accepted words since the last mistake (drives the combo tier)
    bestStreak: 0, // the longest clean streak reached this round
    bestScore: loadBestScore(difficulty.id),
    isNewBest: false,
    linkFallback: false, // a due double link fizzled to a single link (no word could make it)
    copied: false, // the end-screen share line was copied
    used: new Set(),
    rusted: new Set(),
    history: [], // { word, points, doubled, rareBonus, lengthBonus, timeBonus }
    input: '',
    feedback: { kind: 'info', text: '' },
    hintsLeft: difficulty.hints,
    bestMultiplier: 1,
    bestTierName: 'WARM',
    letterPoints: 0, // raw letter-value points before multipliers and bonuses (end-screen breakdown)
    bonusPoints: 0, // rare-letter + length + double-link bonus points (end-screen breakdown)
    doubleCount: 0, // double links forged this round
    longestChain: 0, // longest unbroken chain segment before a reforge reset it
    timeSinceForge: 0, // seconds since the last forged word (drives the stall spark)
    sparkWord: null, // a free masked hint word offered once per stall
    sparksUsed: 0,
    shake: false,
  };
}

/** Choose the forge heat on the title or end screen: round length, rust pace, remembered best. */
export function setDifficulty(state, difficultyId) {
  const difficulty = difficultyById(difficultyId);
  state.difficultyId = difficulty.id;
  state.isDaily = false;
  state.maxTime = difficulty.seconds + 15;
  state.rustEvery = difficulty.rustEvery;
  state.grace = difficulty.grace;
  state.timeLeft = difficulty.seconds;
  state.bestScore = loadBestScore(difficulty.id);
}

/** Pick the opening word. Friendly heats (Chill, Blitz) deal a start word whose last
 *  letter opens many continuations, so the first chain is easy to start; Classic deals any. */
function pickStartWord(state) {
  const difficulty = difficultyById(state.difficultyId);
  if (!difficulty.friendlyStart) {
    return START_WORDS[Math.floor(state.rng() * START_WORDS.length)];
  }
  let best = null;
  let bestCount = -1;
  for (let i = 0; i < 10; i++) {
    const candidate = START_WORDS[Math.floor(state.rng() * START_WORDS.length)];
    const saved = state.currentWord;
    state.currentWord = candidate;
    const count = continuations(state).length;
    state.currentWord = saved;
    if (count > bestCount) { bestCount = count; best = candidate; }
  }
  return best;
}

export function startRound(state) {
  const difficulty = difficultyById(state.difficultyId);
  state.phase = 'play';
  state.score = 0;
  state.timeLeft = difficulty.seconds;
  state.maxTime = difficulty.seconds + 15;
  state.rustEvery = difficulty.rustEvery;
  state.grace = difficulty.grace;
  state.rustClock = 0;
  state.rustCount = 0;
  state.lastGain = null;
  state.tierUp = null;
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
  state.hintsLeft = difficulty.hints;
  state.bestMultiplier = 1;
  state.bestTierName = 'WARM';
  state.letterPoints = 0;
  state.bonusPoints = 0;
  state.doubleCount = 0;
  state.longestChain = 0;
  state.timeSinceForge = 0;
  state.sparkWord = null;
  state.sparksUsed = 0;
  state.currentWord = pickStartWord(state);
  state.used.add(state.currentWord);
  state.feedback = {
    kind: 'info',
    text: `The forge opens with ${state.currentWord} (${difficulty.label} · ${difficulty.seconds}s). Forge a word starting with ${state.currentWord.slice(-1)} — tap a starter word below, or type your own.`,
  };
}

/** Start today's daily forge: Classic rules, the date's seed, its own remembered best. */
export function startDailyRound(state) {
  state.rng = makeRng(dailySeedForDate());
  state.seed = dailySeedForDate();
  setDifficulty(state, 'classic');
  state.isDaily = true;
  state.bestScore = loadBestScore('daily');
  startRound(state);
  state.isDaily = true;
  state.feedback = {
    kind: 'info',
    text: `${dailyLabel()} — everyone today opens with ${state.currentWord}. Forge a word starting with ${state.currentWord.slice(-1)}.`,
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
    state.tierUp = null;
    state.shake = true;
    state.feedback = { kind: 'bad', text: `${verdict.reason} (−${TIME_PENALTY}s)` };
    if (state.timeLeft <= 0) endRound(state);
    return;
  }
  const tierBefore = comboTierForStreak(state.cleanStreak);
  const scored = scoreWord(state, verdict.word);
  state.score += scored.points;
  state.letterPoints += scored.base;
  state.bonusPoints += scored.rareBonus + scored.lengthBonus + (scored.doubled ? scored.base : 0);
  if (scored.doubled) state.doubleCount += 1;
  state.timeLeft = Math.min(state.maxTime, state.timeLeft + scored.timeBonus);
  state.used.add(verdict.word);
  state.history.push({
    word: verdict.word, points: scored.points, doubled: scored.doubled,
    rareBonus: scored.rareBonus, lengthBonus: scored.lengthBonus, timeBonus: scored.timeBonus,
  });
  state.currentWord = verdict.word;
  state.chainCount += 1;
  state.longestChain = Math.max(state.longestChain, state.chainCount);
  state.cleanStreak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.cleanStreak);
  state.linkFallback = false; // the fizzle, if any, belonged to the link just forged
  state.bestMultiplier = Math.max(state.bestMultiplier, scored.mult);
  state.bestTierName = comboTierForStreak(state.bestStreak).name;
  state.input = '';
  state.timeSinceForge = 0;
  state.sparkWord = null;
  state.lastGain = {
    points: scored.points, word: verdict.word, doubled: scored.doubled,
    timeBonus: scored.timeBonus, seq: (state.lastGain?.seq ?? 0) + 1,
  };
  const tierAfter = comboTierForStreak(state.cleanStreak);
  state.tierUp = tierAfter.mult > tierBefore.mult
    ? { name: tierAfter.name, mult: tierAfter.mult, seq: state.lastGain.seq }
    : null;
  const milestone = MILESTONES[state.chainCount];
  state.feedback = {
    kind: 'good',
    text: `${verdict.word} forged! +${scored.points} pts (${scored.breakdown})`
      + (state.tierUp ? ` · 🔥 ${tierAfter.name} — combo x${tierAfter.mult.toFixed(1)}!` : '')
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

/** Seconds until the next rust falls. The first rust waits out the heat's grace period
 *  so a first-time player forges several words and sees a real chain before the
 *  letters start dying; later rusts fall at the heat's pace. */
export function secondsToNextRust(state) {
  const threshold = state.rustCount === 0 ? state.grace : state.rustEvery;
  return Math.max(0, threshold - state.rustClock);
}

/** Offer a free spark: after SPARK_AFTER_SECONDS with no forged word, the forge shows
 *  one masked continuation, once per stall, so a stuck player restarts instead of quitting. */
function offerSparkIfStalled(state) {
  if (state.sparkWord || state.timeSinceForge < SPARK_AFTER_SECONDS) return;
  const word = findContinuation(state, state.rng);
  if (!word) return;
  state.sparkWord = word;
  state.sparksUsed += 1;
  state.feedback = {
    kind: 'info',
    text: `✨ Spark (free): a word like ${maskSpark(word)} — ${word.length} letters — would forge. Tap the spark to fill its first letters.`,
  };
}

/** Advance the clock by dt seconds: time drains, rust falls at the heat's pace, sparks land. */
export function tick(state, dt) {
  if (state.phase !== 'play') return;
  state.timeLeft -= dt;
  state.rustClock += dt;
  state.timeSinceForge += dt;
  while (state.rustClock >= (state.rustCount === 0 ? state.grace : state.rustEvery)) {
    state.rustClock -= state.rustCount === 0 ? state.grace : state.rustEvery;
    state.rustCount += 1;
    const letter = applyRust(state);
    if (letter) {
      state.feedback = { kind: 'bad', text: `Rust creeps in — the letter ${letter} can no longer be used!` };
      reforgeIfStuck(state);
    }
  }
  offerSparkIfStalled(state);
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
    saveBestScore(state.isDaily ? 'daily' : state.difficultyId, state.score);
  }
}

/** The smithing rank a final score earns, shown on the end screen.
 *  Thresholds match the v5 economy: combo tiers and bonuses roughly double v4 scores. */
export function rankTitle(score) {
  if (score >= 3000) return 'Legend of the Anvil';
  if (score >= 2000) return 'Grand Forgemaster';
  if (score >= 1200) return 'Master Chainwright';
  if (score >= 700) return 'Journeyman Forger';
  if (score >= 300) return 'Apprentice Smith';
  return 'Soot Sprite';
}

/** The round's best moment: the highest-scoring word, and why it shone. */
export function bestMomentOfRound(state) {
  let best = null;
  for (const h of state.history) if (!best || h.points > best.points) best = h;
  if (!best) return null;
  const whys = [];
  if (best.doubled) whys.push('a double link at double value');
  if (best.rareBonus) whys.push(`a rare-letter gem (+${best.rareBonus})`);
  if (best.lengthBonus) whys.push(`${best.word.length} letters long (+${best.lengthBonus})`);
  if (best.timeBonus >= 5) whys.push('bought back 5 seconds');
  return { word: best.word, points: best.points, why: whys.length ? whys.join(' · ') : 'your richest single forge' };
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
    bestTierName: state.bestTierName,
    bestStreak: state.bestStreak,
    letterPoints: state.letterPoints,
    bonusPoints: state.bonusPoints,
    doubleLinks: state.doubleCount,
    longestChain: state.longestChain,
    rustedCount: state.rusted.size,
    sparksUsed: state.sparksUsed,
    difficultyLabel: state.isDaily ? dailyLabel() : difficultyById(state.difficultyId).label,
    bestScore: state.bestScore,
    isNewBest: state.isNewBest,
    isDaily: state.isDaily,
    bestMoment: bestMomentOfRound(state),
  };
}

/** One shareable line that sums the round up: score, chain peak, longest word, rank. */
export function shareLine(state) {
  const stats = roundStats(state);
  const longest = stats.longestWord === '—' ? 'no words yet' : `longest ${stats.longestWord}`;
  const moment = stats.bestMoment ? ` · best moment ${stats.bestMoment.word} (+${stats.bestMoment.points})` : '';
  return `⛓ CHAINSMITH (${stats.difficultyLabel}): ${state.score} pts · ${stats.wordsForged} words forged · chain peak ${stats.longestChain} · ${longest} · ${stats.doubleLinks} double links${moment} · rank ${rankTitle(state.score)} — can you forge a longer chain?`;
}
