// rules.js — CHAINSMITH's word rules: what counts as a valid link, and what it scores.
// Pure functions over the game state; state.js owns the clock and the score bookkeeping.
// v6 adds three scoring twists on top of the chain rule: a combo ladder that pays
// tier-up bonuses, gem letters worth bonus points, and long words that buy extra time.

import { WORDS, BASE_WORDS, LETTER_VALUES, letterValueSum } from './words.js';

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 13; // everyday long words (conversation, understanding) forge too
export const DOUBLE_LINK_EVERY = 5; // every 5th accepted word must start with two letters
export const HINT_COST = 15;

/** The combo ladder: clean-streak thresholds and their names. The multiplier grows
 *  0.15 per clean link and caps at x3.5; crossing a tier threshold pays a one-off
 *  tier-up bonus (points and a second of time). */
export const COMBO_TIERS = [
  { streak: 0, name: 'Spark' },
  { streak: 3, name: 'Warm' },
  { streak: 6, name: 'Hot' },
  { streak: 10, name: 'Blazing' },
  { streak: 15, name: 'Inferno' },
];
export const TIER_UP_POINTS = 15;
export const TIER_UP_SECONDS = 1;

/** Gem letters: the rare, high-value letters. A forged word containing one earns a
 *  gem bonus per distinct gem letter, and every third gem collected buys time. */
export const GEM_LETTERS = ['J', 'K', 'Q', 'V', 'X', 'Z'];
export const GEM_POINTS = 8;
export const GEMS_PER_TIME_BONUS = 3;
export const GEM_TIME_SECONDS = 2;

/** The letters the next word must start with: the last letter of the current word,
 *  or its last two letters when the next link is a double link. A double link that no
 *  dictionary word can make (a chain ending in NG, say) fizzles to a single link. */
export function requiredPrefix(state) {
  const word = state.currentWord;
  return isDoubleLinkActive(state) ? word.slice(-2) : word.slice(-1);
}

/** True when the next accepted word will be a double link (the 5th, 10th, ... of the chain). */
export function isDoubleLinkNext(state) {
  return state.chainCount > 0 && (state.chainCount + 1) % DOUBLE_LINK_EVERY === 0;
}

/** True when the double link is really in force: due next, and not fizzled to a single link. */
export function isDoubleLinkActive(state) {
  return isDoubleLinkNext(state) && !state.linkFallback;
}

/** How many more forged words until the next double link lands (1 means the next word). */
export function wordsUntilDoubleLink(state) {
  return DOUBLE_LINK_EVERY - (state.chainCount % DOUBLE_LINK_EVERY);
}

/** Chain multiplier: +0.15 per consecutive clean link, capped at x3.5. */
export function chainMultiplier(state) {
  return Math.min(3.5, 1 + state.cleanStreak * 0.15);
}

/** The combo tier a clean streak sits in, and the next tier up (null at the top). */
export function comboTier(state) {
  let tier = COMBO_TIERS[0];
  let next = null;
  for (let i = 0; i < COMBO_TIERS.length; i++) {
    if (state.cleanStreak >= COMBO_TIERS[i].streak) tier = COMBO_TIERS[i];
    else { next = COMBO_TIERS[i]; break; }
  }
  return { tier, next };
}

/** True when forging one more clean word would cross into the next combo tier. */
export function tierUpOnNextWord(state) {
  return COMBO_TIERS.some((t) => t.streak === state.cleanStreak + 1);
}

/** The distinct gem letters inside a word, in word order. */
export function gemLettersOf(word) {
  const found = [];
  for (const ch of word) {
    if (GEM_LETTERS.includes(ch) && !found.includes(ch)) found.push(ch);
  }
  return found;
}

/** Seconds a forged word buys: 2 base, +1 from 6 letters, +2 from 8, +3 from 10.
 *  v7 pays the long-word bonus one letter earlier at every step: under a ticking
 *  clock a six-letter find is already a small triumph, and paying for it keeps
 *  chains alive long enough to reach the double links and the top of the ladder. */
export function timeForWord(word) {
  return 2 + (word.length >= 10 ? 3 : word.length >= 8 ? 2 : word.length >= 6 ? 1 : 0);
}

/** The long-word label a forged word earns, or '' for an ordinary word. The popup
 *  and the end-screen recap use it to name the moment, not just count the seconds. */
export function longWordLabel(word) {
  if (word.length >= 10) return 'EPIC WORD';
  if (word.length >= 8) return 'LONG WORD';
  if (word.length >= 6) return 'STRETCH WORD';
  return '';
}

/** Progress toward the next combo tier as filled/empty pips, for the ladder strip:
 *  how many clean links this tier has banked, and how many the tier spans. */
export function tierProgress(state) {
  const { tier, next } = comboTier(state);
  if (!next) return { filled: 1, span: 1, atTop: true };
  return { filled: state.cleanStreak - tier.streak, span: next.streak - tier.streak, atTop: false };
}

/** Gem-meter progress: gems banked toward the next +2s, out of GEMS_PER_TIME_BONUS. */
export function gemProgress(state) {
  return { banked: state.gemsCollected % GEMS_PER_TIME_BONUS, need: GEMS_PER_TIME_BONUS };
}

/** Two real words that could legally continue the chain right now, for teaching
 *  feedback: a rejected player is shown a way forward, not just a wall.
 *  Prefers authored base words of friendly length, shortest first. */
export function exampleContinuations(state, count = 2) {
  const options = continuations(state)
    .filter((w) => w.length >= 4 && w.length <= 8)
    .sort((a, b) => {
      const baseA = BASE_WORDS.has(a.toLowerCase()) ? 0 : 1;
      const baseB = BASE_WORDS.has(b.toLowerCase()) ? 0 : 1;
      return baseA - baseB || a.length - b.length || a.localeCompare(b);
    });
  const picked = [];
  for (const w of options) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.slice(0, 3) === w.slice(0, 3))) picked.push(w);
  }
  return picked;
}

/** A teaching tail for rejection messages: the needed start plus two live examples. */
function tryHint(state) {
  const prefix = requiredPrefix(state);
  const examples = exampleContinuations(state);
  const tail = examples.length ? ` — like ${examples.join(' or ')}` : '';
  return `Try a word starting with ${prefix}${tail}.`;
}

/**
 * Judge one submitted word. Returns { ok, word, reason } where reason names the first
 * broken rule in plain words AND points at a word that would work, so every rejection
 * teaches the chain rule instead of just punishing a guess. A word that is the start
 * of a real forge word gets near-miss encouragement rather than a flat refusal.
 */
export function checkWord(state, raw) {
  const word = String(raw ?? '').toUpperCase().replace(/[^A-Z]/g, '');
  const prefix = requiredPrefix(state);
  if (word.length < MIN_WORD_LENGTH) {
    return { ok: false, word, reason: `Too short — forge a word of ${MIN_WORD_LENGTH}+ letters. ${tryHint(state)}` };
  }
  if (word.length > MAX_WORD_LENGTH) {
    return { ok: false, word, reason: `Too long — ${MAX_WORD_LENGTH} letters at most. ${tryHint(state)}` };
  }
  if (!word.startsWith(prefix)) {
    const need = prefix.length === 2
      ? `this is a DOUBLE LINK: it must start with ${prefix}, the last two letters of ${state.currentWord}`
      : `the chain needs a word starting with ${prefix}, the last letter of ${state.currentWord}`;
    return { ok: false, word, reason: `${word} starts with ${word.slice(0, prefix.length)} — but ${need}. ${tryHint(state)}` };
  }
  for (const ch of word) {
    if (state.rusted.has(ch)) {
      return { ok: false, word, reason: `The letter ${ch} has rusted away, so ${word} cannot be forged. ${tryHint(state)}` };
    }
  }
  if (state.used.has(word)) {
    return { ok: false, word, reason: `${word} is already in this chain — each word can be forged only once. ${tryHint(state)}` };
  }
  if (!WORDS.has(word)) {
    const nearMiss = continuations(state).find((w) => w.startsWith(word));
    if (nearMiss) {
      return { ok: false, word, reason: `So close — ${word} is nearly there: keep typing toward ${nearMiss}, then press Enter.` };
    }
    return { ok: false, word, reason: `${word} is not in the forge dictionary. ${tryHint(state)}` };
  }
  return { ok: true, word, reason: '' };
}

/**
 * Score one accepted word and split the total into its parts, so the end screen can
 * show exactly how the score added up: raw letter points, the combo multiplier's
 * uplift, the double-link doubling, gem bonuses, the long-word bonus, and the
 * tier-up bonus when this word climbs the combo ladder. In a daily round the day's
 * gem letter pays double.
 */
export function scoreWord(state, word) {
  const base = letterValueSum(word);
  const mult = chainMultiplier(state);
  const multiplied = Math.round(base * mult);
  const uplift = multiplied - base;
  const doubled = isDoubleLinkActive(state);
  const doubleExtra = doubled ? base : 0;
  const gems = gemLettersOf(word);
  let gemPoints = gems.length * GEM_POINTS;
  if (state.dailyGem && gems.includes(state.dailyGem)) gemPoints += GEM_POINTS;
  const lengthBonus = word.length >= 9 ? 25 : word.length >= 7 ? 10 : 0;
  const tierUp = tierUpOnNextWord(state);
  const tierPoints = tierUp ? TIER_UP_POINTS : 0;
  const points = multiplied + doubleExtra + gemPoints + lengthBonus + tierPoints;
  const parts = [`letters ${base}`, `combo x${mult.toFixed(2).replace(/0$/, '')}`];
  if (doubled) parts.push('double link +100%');
  if (gems.length) parts.push(`gem ${gems.join('')} +${gemPoints}`);
  if (lengthBonus) parts.push(`long word +${lengthBonus}`);
  if (tierUp) parts.push(`tier up +${tierPoints}`);
  return {
    points, base, mult, uplift, doubled, doubleExtra,
    gems, gemPoints, lengthBonus, tierUp, tierPoints,
    breakdown: parts.join(' · '),
  };
}

// The dictionary indexed by its one- and two-letter prefixes, built once at load:
// continuations() then scans one prefix bucket instead of all 22,000 words per keystroke.
const PREFIX_INDEX = new Map();
for (const word of WORDS) {
  for (const length of [1, 2]) {
    const key = word.slice(0, length);
    if (!PREFIX_INDEX.has(key)) PREFIX_INDEX.set(key, []);
    PREFIX_INDEX.get(key).push(word);
  }
}

/** Every dictionary word that could legally continue the chain right now. */
export function continuations(state) {
  const pool = PREFIX_INDEX.get(requiredPrefix(state)) ?? [];
  const found = [];
  for (const word of pool) {
    if (state.used.has(word)) continue;
    let clean = true;
    for (const ch of word) if (state.rusted.has(ch)) { clean = false; break; }
    if (clean) found.push(word);
  }
  return found;
}

/** Pick one legal continuation with the game's seeded RNG (hints, reforge checks, shot staging).
 *  Prefers authored base words over derived forms, then longer words, so hints and the
 *  screenshot autopilot deal in real vocabulary (TEACHER, not RERETURNING). */
export function findContinuation(state, rng) {
  const options = continuations(state);
  if (options.length === 0) return null;
  const baseOptions = options.filter((word) => BASE_WORDS.has(word.toLowerCase()));
  const pool = baseOptions.length > 0 ? baseOptions : options;
  let best = pool[Math.floor(rng() * pool.length)];
  for (let i = 0; i < 5; i++) {
    const pick = pool[Math.floor(rng() * pool.length)];
    if (pick.length > best.length) best = pick;
  }
  return best;
}

/**
 * Novice suggestion chips: up to three real, legal words a stuck player can tap to
 * fill the input. Chosen for variety — friendly base words first, each ending in a
 * different letter so the player sees three different ways the chain can go, with
 * one longer "stretch" word when the chain allows it. The caller caches the result
 * on the state so the chips never reshuffle under the player's finger.
 */
export function suggestionChips(state) {
  const options = continuations(state);
  if (options.length === 0) return [];
  const friendly = options
    .filter((w) => BASE_WORDS.has(w.toLowerCase()) && w.length >= 4 && w.length <= 7)
    .sort((a, b) => a.length - b.length || a.localeCompare(b));
  const pool = friendly.length >= 3 ? friendly : [...options].sort((a, b) => a.length - b.length || a.localeCompare(b));
  const chips = [];
  const endings = new Set();
  for (const w of pool) {
    if (chips.length >= 2) break;
    const end = w.slice(-1);
    if (endings.has(end)) continue;
    endings.add(end);
    chips.push(w);
  }
  const stretch = options
    .filter((w) => w.length >= 8 && !chips.includes(w))
    .sort((a, b) => (BASE_WORDS.has(b.toLowerCase()) ? 1 : 0) - (BASE_WORDS.has(a.toLowerCase()) ? 1 : 0) || a.length - b.length)[0];
  if (stretch) chips.push(stretch);
  for (const w of pool) {
    if (chips.length >= 3) break;
    if (!chips.includes(w)) chips.push(w);
  }
  return chips.slice(0, 3);
}

/** Should the suggestion chips show? While the player is finding their feet (the
 *  first eight links), whenever the clean streak is short, and right after a
 *  rejection. In a first-ever round the training wheels stay on for the first
 *  twelve links, so a newcomer meets a double link with help still in reach.
 *  Once the player is rolling, the training wheels come off. */
export function chipsVisible(state) {
  if (state.phase !== 'play') return false;
  if (state.firstRound && state.chainCount < 12) return true;
  return state.chainCount < 8 || state.cleanStreak < 3 || state.lastWasBad;
}

/**
 * The first-round coach: one short instruction for the player's next move, shown
 * only while a first-ever round is still teaching the loop (the first four links).
 * Each line names the exact thing to look at or tap, so the first ten seconds of
 * play never require guessing. Returns '' once the coach steps aside.
 */
export function coachLine(state) {
  if (state.phase !== 'play' || !state.firstRound || state.chainCount >= 4) return '';
  const prefix = requiredPrefix(state);
  if (state.chainCount === 0) {
    return `Coach: the glowing ${prefix} is your starting letter. Tap a suggestion chip below, or type any word starting with ${prefix} — then press Enter.`;
  }
  if (isDoubleLinkActive(state)) {
    return `Coach: this is a DOUBLE LINK — your word must start with ${prefix}, the last two letters, and it pays double. The chips below already fit.`;
  }
  if (state.chainCount === 1) {
    return `Coach: one forged! The chain now needs a word starting with ${prefix}. Longer words buy more time — 6+ letters pay extra seconds.`;
  }
  return `Coach: keep the chain unbroken — clean links climb the combo ladder above. A rejected word costs 2s and resets the ladder, but always tells you why.`;
}

/** Mask a hint word: first three letters shown, the rest hidden behind dots. */
export function maskHint(word) {
  return word.slice(0, 3) + '•'.repeat(Math.max(0, word.length - 3));
}

/** Live typing feedback: could the letters typed so far still grow into a legal word?
 *  True when the input is empty or some legal continuation starts with it. */
export function inputOnTrack(state) {
  if (!state.input) return true;
  return continuations(state).some((word) => word.startsWith(state.input));
}

/** Live typing feedback: is the typed word already a complete legal word, ready to forge? */
export function inputIsForgeable(state) {
  return state.input.length >= MIN_WORD_LENGTH && checkWord(state, state.input).ok;
}

/** Letter tile values, re-exported for the renderer. */
export { LETTER_VALUES };
