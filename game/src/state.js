// state.js — one CHAINSMITH round: the clock, the rust, the chain, and the score.
// The renderer only reads this state; input and shot staging drive it through these functions.
// v6 keeps the opening gentle — a rich first word, a longer wait before the first
// rust, and one forgiven slip — then pays for long words, gems, and combo tiers.

import { START_WORDS } from './words.js';
import {
  checkWord, scoreWord, findContinuation, continuations, maskHint,
  isDoubleLinkNext, suggestionChips, timeForWord, comboTier, longWordLabel,
  HINT_COST, TIER_UP_SECONDS, GEMS_PER_TIME_BONUS, GEM_TIME_SECONDS, GEM_LETTERS,
} from './rules.js';

export const ROUND_SECONDS = 60;
export const MAX_TIME = 80;
export const TIME_PENALTY = 2;
export const RUST_EVERY_SECONDS = 17;
export const HINTS_PER_ROUND = 3;
/** The opening is gentle: the first rust waits this long past the heat's pace,
 *  and the first rejected word inside the opening window costs nothing.
 *  v7 stretches the grace to 25s and banks up to 20 spare seconds (maxTime),
 *  so a strong opening run is rewarded instead of clipped by the clock cap. */
export const FIRST_RUST_GRACE = 25;
export const GENTLE_OPENING_SECONDS = 20;
/** Spare seconds a round can bank above its starting clock. */
export const TIME_BANK = 20;

/** Encouragement lines as the chain grows, appended to the forged-word feedback. */
export const MILESTONES = {
  3: 'Chain of 3 — the forge is warming up!',
  5: 'Chain of 5 — five links strong!',
  8: 'Chain of 8 — the links are singing!',
  10: 'Chain of 10 — a proper smithing run!',
  15: 'Chain of 15 — the anvil rings!',
  20: 'Chain of 20 — legendary forging!',
};

/** The three forge heats: round length and rust pace. Classic is the original 60-second round.
 *  v7 eases every rust pace by 1–2s: the rust still bites, but a chain now lives
 *  long enough to show off its double links and ladder climbs before letters die. */
export const DIFFICULTIES = [
  { id: 'chill', label: 'Chill', seconds: 90, rustEvery: 22, blurb: '90s · rust every 22s' },
  { id: 'classic', label: 'Classic', seconds: 60, rustEvery: 17, blurb: '60s · rust every 17s' },
  { id: 'blitz', label: 'Blitz', seconds: 30, rustEvery: 11, blurb: '30s · rust every 11s' },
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

/** Today's date as YYYY-MM-DD in the player's own timezone — the daily forge's key. */
export function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The daily forge for one date: a fixed seed, so every player who opens the game
 *  that day faces the same first word, the same rust, and the same gem letter. */
export function dailySetup(dateKey) {
  let hash = 2166136261;
  for (const ch of `chainsmith-${dateKey}`) {
    hash ^= ch.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const seed = (hash >>> 0) || 1;
  return { dateKey, seed, gemLetter: GEM_LETTERS[seed % GEM_LETTERS.length] };
}

/** The best daily score this browser remembers for one date (0 when unplayed). */
export function loadDailyBest(dateKey) {
  try {
    if (typeof localStorage === 'undefined') return 0;
    const value = Number.parseInt(localStorage.getItem(`chainsmith-daily-${dateKey}`) ?? '', 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveDailyBest(dateKey, score) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`chainsmith-daily-${dateKey}`, String(score));
    }
  } catch {
    /* storage is a courtesy, never a requirement */
  }
}

/** Rounds this browser has finished. Zero means the next round is a first-ever
 *  round: the coach banner and the longer chip window switch on for it. */
export function loadRoundsPlayed() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    const value = Number.parseInt(localStorage.getItem('chainsmith-rounds-played') ?? '', 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveRoundsPlayed(count) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('chainsmith-rounds-played', String(count));
    }
  } catch {
    /* a returning player simply gets the coach again — harmless */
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
  const daily = dailySetup(todayKey());
  return {
    phase: 'title', // 'title' | 'play' | 'end'
    rng: makeRng(seed),
    seed,
    mode: 'heat', // 'heat' | 'daily'
    daily,
    dailyGem: null, // the day's gem letter, set only in a daily round
    dailyBest: loadDailyBest(daily.dateKey),
    difficultyId: difficulty.id,
    maxTime: difficulty.seconds + TIME_BANK,
    rustEvery: difficulty.rustEvery,
    roundsPlayed: loadRoundsPlayed(),
    firstRound: loadRoundsPlayed() === 0, // a first-ever round gets the coach + longer chip window
    bestMoment: null, // { word, points, breakdown, doubled, gems, tierUp, timeGain } — the round's biggest forge
    score: 0,
    timeLeft: difficulty.seconds,
    elapsed: 0, // seconds since the round opened (the gentle-opening window reads this)
    rustClock: 0,
    rustCount: 0, // rust events so far this round (the first one waits out a grace period)
    slipForgiven: false, // the opening's one free rejection has been spent
    lastGain: null, // { points, word, doubled, tierUp, tierName, gems, timeGain, seq } for the score popup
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
    history: [], // { word, points, doubled, gems }
    input: '',
    feedback: { kind: 'info', text: '' },
    lastWasBad: false, // the last submission was rejected (brings the chips back)
    chips: [], // cached suggestion chips for the current chain position
    hintsLeft: HINTS_PER_ROUND,
    bestMultiplier: 1,
    bestTier: 'Spark',
    // Score composition, for the end-screen breakdown:
    letterPoints: 0,
    upliftPoints: 0,
    doublePoints: 0,
    gemPointsTotal: 0,
    lengthPoints: 0,
    tierPointsTotal: 0,
    gemsCollected: 0,
    doubleCount: 0, // double links forged this round
    longestChain: 0, // longest unbroken chain segment before a reforge reset it
    shake: false,
  };
}

/** Choose the forge heat on the title or end screen: round length, rust pace, remembered best. */
export function setDifficulty(state, difficultyId) {
  const difficulty = difficultyById(difficultyId);
  state.difficultyId = difficulty.id;
  state.maxTime = difficulty.seconds + TIME_BANK;
  state.rustEvery = difficulty.rustEvery;
  state.timeLeft = difficulty.seconds;
  state.bestScore = loadBestScore(difficulty.id);
}

/** Refresh the cached suggestion chips for the chain's current position. */
function refreshChips(state) {
  state.chips = suggestionChips(state);
}

/** Deal a starting word with a rich set of continuations: draw several candidates
 *  and keep the one the most words can follow, so a first-time player's opening
 *  chain never starves. In a daily round the draw is seeded by the date, so the
 *  whole day shares one first word. */
function pickStartWord(state) {
  const probe = { ...state, used: new Set(state.used), rusted: new Set(state.rusted), chainCount: 0, linkFallback: false };
  let bestWord = START_WORDS[0];
  let bestCount = -1;
  for (let i = 0; i < 8; i++) {
    const candidate = START_WORDS[Math.floor(state.rng() * START_WORDS.length)];
    probe.currentWord = candidate;
    const count = continuations(probe).length;
    if (count > bestCount) { bestCount = count; bestWord = candidate; }
  }
  return bestWord;
}

export function startRound(state, mode = 'heat') {
  const difficulty = difficultyById(state.difficultyId);
  state.mode = mode;
  if (mode === 'daily') {
    state.rng = makeRng(state.daily.seed);
    state.dailyGem = state.daily.gemLetter;
  } else {
    state.dailyGem = null;
  }
  state.phase = 'play';
  state.score = 0;
  state.timeLeft = difficulty.seconds;
  state.maxTime = difficulty.seconds + TIME_BANK;
  state.rustEvery = difficulty.rustEvery;
  state.elapsed = 0;
  state.rustClock = 0;
  state.rustCount = 0;
  state.slipForgiven = false;
  state.lastGain = null;
  state.bestMoment = null;
  state.firstRound = state.roundsPlayed === 0;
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
  state.lastWasBad = false;
  state.hintsLeft = HINTS_PER_ROUND;
  state.bestMultiplier = 1;
  state.bestTier = 'Spark';
  state.letterPoints = 0;
  state.upliftPoints = 0;
  state.doublePoints = 0;
  state.gemPointsTotal = 0;
  state.lengthPoints = 0;
  state.tierPointsTotal = 0;
  state.gemsCollected = 0;
  state.doubleCount = 0;
  state.longestChain = 0;
  state.currentWord = pickStartWord(state);
  state.used.add(state.currentWord);
  refreshChips(state);
  const dailyNote = mode === 'daily'
    ? ` Today's forge: gem letter ${state.dailyGem} pays double.`
    : '';
  state.feedback = {
    kind: 'info',
    text: `The forge opens with ${state.currentWord} (${mode === 'daily' ? 'Daily' : difficulty.label} · ${difficulty.seconds}s). Forge a word starting with ${state.currentWord.slice(-1)}.${dailyNote}`,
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
 * A reforge must itself be continuable: retry start words until one has a legal
 * continuation, and as a last resort reheat the forge (restore rusted letters) so
 * a round can never dead-end.
 */
function reforgeIfStuck(state) {
  if (findContinuation(state, state.rng) !== null) { refreshChips(state); return false; }
  if (isDoubleLinkNext(state) && !state.linkFallback) {
    state.linkFallback = true;
    if (findContinuation(state, state.rng) !== null) {
      state.feedback = {
        kind: 'info',
        text: `No word can make that double link — it fizzles to a single link. Start with ${state.currentWord.slice(-1)}.`,
      };
      refreshChips(state);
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
  refreshChips(state);
  return true;
}

/** Submit the typed word. Accepted: score, time, chain grows. Rejected: -time and
 *  the streak breaks — except the opening's first slip, which the forge forgives.
 *  An empty submit is no guess at all: it teaches, but costs no time and breaks no streak. */
export function submitCurrent(state) {
  if (state.phase !== 'play') return;
  if (!state.input) {
    state.feedback = { kind: 'info', text: `Type a word starting with ${state.currentWord.slice(-1)}, then press Enter to forge it.` };
    return;
  }
  const verdict = checkWord(state, state.input);
  if (!verdict.ok) {
    const forgiven = !state.slipForgiven && state.elapsed < GENTLE_OPENING_SECONDS;
    if (forgiven) {
      state.slipForgiven = true;
      state.feedback = { kind: 'bad', text: `${verdict.reason} (first slip forgiven — no time lost)` };
    } else {
      state.timeLeft = Math.max(0, state.timeLeft - TIME_PENALTY);
      state.cleanStreak = 0;
      state.feedback = { kind: 'bad', text: `${verdict.reason} (−${TIME_PENALTY}s)` };
    }
    state.shake = true;
    state.lastWasBad = true;
    refreshChips(state);
    if (state.timeLeft <= 0) endRound(state);
    return;
  }
  const scored = scoreWord(state, verdict.word);
  state.score += scored.points;
  state.letterPoints += scored.base;
  state.upliftPoints += scored.uplift;
  state.doublePoints += scored.doubleExtra;
  state.gemPointsTotal += scored.gemPoints;
  state.lengthPoints += scored.lengthBonus;
  state.tierPointsTotal += scored.tierPoints;
  if (scored.doubled) state.doubleCount += 1;
  const gemsBefore = state.gemsCollected;
  state.gemsCollected += scored.gems.length;
  const gemTime = Math.floor(state.gemsCollected / GEMS_PER_TIME_BONUS) > Math.floor(gemsBefore / GEMS_PER_TIME_BONUS)
    ? GEM_TIME_SECONDS : 0;
  const timeGain = timeForWord(verdict.word) + (scored.tierUp ? TIER_UP_SECONDS : 0) + gemTime;
  state.timeLeft = Math.min(state.maxTime, state.timeLeft + timeGain);
  state.used.add(verdict.word);
  state.history.push({
    word: verdict.word, points: scored.points, doubled: scored.doubled, gems: scored.gems,
    tierUp: scored.tierUp, timeGain, longLabel: longWordLabel(verdict.word),
  });
  // The round's biggest forge so far, kept whole so the end screen can replay
  // the moment — word, points, and exactly how the score broke down.
  if (!state.bestMoment || scored.points > state.bestMoment.points) {
    state.bestMoment = {
      word: verdict.word, points: scored.points, breakdown: scored.breakdown,
      doubled: scored.doubled, gems: scored.gems, tierUp: scored.tierUp,
      tierName: comboTier(state).tier.name, timeGain,
    };
  }
  state.currentWord = verdict.word;
  state.chainCount += 1;
  state.longestChain = Math.max(state.longestChain, state.chainCount);
  state.cleanStreak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.cleanStreak);
  state.linkFallback = false; // the fizzle, if any, belonged to the link just forged
  state.bestMultiplier = Math.max(state.bestMultiplier, scored.mult);
  const { tier } = comboTier(state);
  state.bestTier = tier.name;
  state.input = '';
  state.lastWasBad = false;
  state.lastGain = {
    points: scored.points, word: verdict.word, doubled: scored.doubled,
    tierUp: scored.tierUp, tierName: tier.name, gems: scored.gems, timeGain,
    gemTime: gemTime > 0, longLabel: longWordLabel(verdict.word),
    breakdown: scored.breakdown,
    seq: (state.lastGain?.seq ?? 0) + 1,
  };
  const milestone = MILESTONES[state.chainCount];
  const tierNote = scored.tierUp ? ` · COMBO UP: ${tier.name}!` : '';
  const gemNote = gemTime ? ` · gems buy +${gemTime}s` : '';
  state.feedback = {
    kind: 'good',
    text: `${verdict.word} forged! +${scored.points} pts (${scored.breakdown}) · +${timeGain}s`
      + tierNote + gemNote + (milestone ? ` · ${milestone}` : ''),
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
    state.feedback = { kind: 'bad', text: `Hints cost ${HINT_COST} pts — forge a word first to earn them, or tap a suggestion chip.` };
    return;
  }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.feedback = { kind: 'info', text: `Hint (−${HINT_COST} pts): try ${maskHint(word)} — ${word.length} letters.` };
}

/** Seconds until the next rust falls. The first rust waits out a long grace period
 *  (rustEvery + 20s) so a first-time player forges a real chain and meets the
 *  double link before the letters start dying; later rusts fall at the heat's pace. */
export function secondsToNextRust(state) {
  const threshold = state.rustCount === 0 ? state.rustEvery + FIRST_RUST_GRACE : state.rustEvery;
  return Math.max(0, threshold - state.rustClock);
}

/** Advance the clock by dt seconds: time drains, rust falls at the difficulty's pace. */
export function tick(state, dt) {
  if (state.phase !== 'play') return;
  state.timeLeft -= dt;
  state.elapsed += dt;
  state.rustClock += dt;
  while (state.rustClock >= (state.rustCount === 0 ? state.rustEvery + FIRST_RUST_GRACE : state.rustEvery)) {
    state.rustClock -= state.rustCount === 0 ? state.rustEvery + FIRST_RUST_GRACE : state.rustEvery;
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
  state.roundsPlayed += 1;
  saveRoundsPlayed(state.roundsPlayed);
  if (state.mode === 'daily') {
    if (state.score > state.dailyBest) {
      state.dailyBest = state.score;
      state.isNewBest = true;
      saveDailyBest(state.daily.dateKey, state.score);
    }
  } else if (state.score > state.bestScore) {
    state.bestScore = state.score;
    state.isNewBest = true;
    saveBestScore(state.difficultyId, state.score);
  }
}

/** The smithing rank a final score earns, shown on the end screen. */
export function rankTitle(score) {
  if (score >= 1400) return 'Legend of the Anvil';
  if (score >= 900) return 'Grand Forgemaster';
  if (score >= 550) return 'Master Chainwright';
  if (score >= 320) return 'Journeyman Forger';
  if (score >= 160) return 'Apprentice Smith';
  return 'Soot Sprite';
}

/** End-of-round statistics for the summary screen, score composition included. */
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
    bestMultiplier: `x${state.bestMultiplier.toFixed(2).replace(/0$/, '')}`,
    bestTier: state.bestTier,
    bestStreak: state.bestStreak,
    letterPoints: state.letterPoints,
    upliftPoints: state.upliftPoints,
    doublePoints: state.doublePoints,
    gemPoints: state.gemPointsTotal,
    lengthPoints: state.lengthPoints,
    tierPoints: state.tierPointsTotal,
    gemsCollected: state.gemsCollected,
    doubleLinks: state.doubleCount,
    bestMoment: state.bestMoment,
    longestChain: state.longestChain,
    rustedCount: state.rusted.size,
    difficultyLabel: state.mode === 'daily' ? 'Daily' : difficultyById(state.difficultyId).label,
    bestScore: state.mode === 'daily' ? state.dailyBest : state.bestScore,
    isNewBest: state.isNewBest,
  };
}

/** One shareable line that sums the round up: score, chain peak, longest word, rank. */
export function shareLine(state) {
  const stats = roundStats(state);
  const longest = stats.longestWord === '—' ? 'no words yet' : `longest ${stats.longestWord}`;
  const dailyTag = state.mode === 'daily' ? ` daily ${state.daily.dateKey}` : '';
  return `⛓ CHAINSMITH (${stats.difficultyLabel}${dailyTag}): ${state.score} pts · ${stats.wordsForged} words forged · chain peak ${stats.longestChain} · ${longest} · ${stats.doubleLinks} double links · ${stats.gemsCollected} gems · rank ${rankTitle(state.score)} — can you forge a longer chain?`;
}
