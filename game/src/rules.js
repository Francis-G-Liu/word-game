// rules.js — CHAINSMITH's word rules: what counts as a valid link, and what it scores.
// Pure functions over the game state; state.js owns the clock and the score bookkeeping.
// v5 scoring: combo tiers with names, rare-letter bonuses, long-word time bonuses —
// every point a word earns is named in its breakdown, so the player always sees why.

import { WORDS, BASE_WORDS, letterValueSum } from './words.js';

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 13;
export const DOUBLE_LINK_EVERY = 5; // every 5th accepted word must start with two letters
export const HINT_COST = 15;
export const OPENING_CHIPS = 3; // the first three links offer tappable starter words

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

/** Combo tiers: clean streaks climb named heat levels, each with its own multiplier.
 *  Chunky steps a player can feel and see, instead of a creeping +0.1 per word. */
export const COMBO_TIERS = [
  { minStreak: 15, name: 'SUPERNOVA', mult: 3.0 },
  { minStreak: 10, name: 'INFERNO', mult: 2.5 },
  { minStreak: 6, name: 'BLAZING', mult: 2.0 },
  { minStreak: 3, name: 'KINDLED', mult: 1.5 },
  { minStreak: 0, name: 'WARM', mult: 1.0 },
];

/** The combo tier a clean streak has reached, plus the next tier up (null at the top). */
export function comboTierForStreak(streak) {
  const tier = COMBO_TIERS.find((t) => streak >= t.minStreak) ?? COMBO_TIERS[COMBO_TIERS.length - 1];
  const idx = COMBO_TIERS.indexOf(tier);
  const next = idx > 0 ? COMBO_TIERS[idx - 1] : null;
  return { ...tier, next, toNext: next ? next.minStreak - streak : 0 };
}

/** Chain multiplier: the current combo tier's multiplier. */
export function chainMultiplier(state) {
  return comboTierForStreak(state.cleanStreak).mult;
}

/** Rare letters pay a gem bonus wherever they appear: J, Q, X, Z are worth +10 each. */
export const RARE_LETTERS = new Set(['J', 'Q', 'X', 'Z']);
export function rareLetterBonus(word) {
  let bonus = 0;
  for (const ch of word) if (RARE_LETTERS.has(ch)) bonus += 10;
  return Math.min(bonus, 30);
}

/** Seconds a forged word adds back: long words buy real time, so hunting length pays twice. */
export function timeBonusForWord(word) {
  if (word.length >= 9) return 5;
  if (word.length >= 7) return 3;
  return 2;
}

/** Length bonus points: 7+ letters +10, 9+ letters +25, 11+ letters +40. */
export function lengthBonusForWord(word) {
  if (word.length >= 11) return 40;
  if (word.length >= 9) return 25;
  if (word.length >= 7) return 10;
  return 0;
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

/** Opening suggestion chips: for the first three links the forge offers three tappable
 *  starter words, so a first-time player's opening chain never stalls. From the fourth
 *  link on the chips are gone and the player smiths alone. */
export function suggestionChips(state) {
  if (state.phase !== 'play' || state.history.length >= OPENING_CHIPS) return [];
  const options = continuations(state)
    .filter((w) => w.length >= 4 && w.length <= 7 && BASE_WORDS.has(w.toLowerCase()))
    .sort((a, b) => a.length - b.length || a.localeCompare(b));
  const picked = [];
  for (const w of options) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.slice(-1) === w.slice(-1))) picked.push(w);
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

/** Score one accepted word: letter values at the combo tier's multiplier, doubled on a
 *  double link, plus rare-letter and length bonuses. Returns points, the seconds the
 *  word buys back, and a readable breakdown naming every part of the score. */
export function scoreWord(state, word) {
  const base = letterValueSum(word);
  const tier = comboTierForStreak(state.cleanStreak);
  const mult = tier.mult;
  const doubled = isDoubleLinkActive(state);
  const lengthBonus = lengthBonusForWord(word);
  const rareBonus = rareLetterBonus(word);
  const timeBonus = timeBonusForWord(word);
  const points = Math.round(base * mult) + (doubled ? base : 0) + lengthBonus + rareBonus;
  const parts = [`letters ${base}`, `${tier.name} x${mult.toFixed(1)}`];
  if (doubled) parts.push('double link +100%');
  if (rareBonus) parts.push(`rare letter +${rareBonus}`);
  if (lengthBonus) parts.push(`long word +${lengthBonus}`);
  parts.push(`+${timeBonus}s`);
  return { points, base, mult, tier, doubled, lengthBonus, rareBonus, timeBonus, breakdown: parts.join(' · ') };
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

/** Pick one legal continuation with the game's seeded RNG (hints, sparks, reforge checks,
 *  shot staging). Prefers authored base words over derived forms, then longer words, so
 *  hints and the screenshot autopilot deal in real vocabulary (TEACHER, not RERETURNING). */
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

/** Mask a hint word: first three letters shown, the rest hidden behind dots. */
export function maskHint(word) {
  return word.slice(0, 3) + '•'.repeat(Math.max(0, word.length - 3));
}

/** Mask a spark word: first two letters shown — enough to restart a stalled chain. */
export function maskSpark(word) {
  return word.slice(0, 2) + '•'.repeat(Math.max(0, word.length - 2));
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
