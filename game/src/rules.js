// rules.js — CHAINSMITH's word rules: what counts as a valid link, and what it scores.
// Pure functions over the game state; state.js owns the clock and the score bookkeeping.

import { WORDS, BASE_WORDS, letterValueSum } from './words.js';

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 13; // v4: everyday long words (conversation, understanding) forge too
export const DOUBLE_LINK_EVERY = 5; // every 5th accepted word must start with two letters
export const HINT_COST = 15;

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

/** Chain multiplier: +0.1 per consecutive clean link, capped at x3. */
export function chainMultiplier(state) {
  return Math.min(3, 1 + state.cleanStreak * 0.1);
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

/** Score one accepted word: letter values, scaled by the chain multiplier, doubled on a
 *  double link, plus a length bonus for long words. Returns points and a readable breakdown. */
export function scoreWord(state, word) {
  const base = letterValueSum(word);
  const mult = chainMultiplier(state);
  const doubled = isDoubleLinkActive(state);
  const lengthBonus = word.length >= 9 ? 25 : word.length >= 7 ? 10 : 0;
  const points = Math.round(base * mult) + (doubled ? base : 0) + lengthBonus;
  const parts = [`letters ${base}`, `chain x${mult.toFixed(1)}`];
  if (doubled) parts.push('double link +100%');
  if (lengthBonus) parts.push(`long word +${lengthBonus}`);
  return { points, base, mult, doubled, lengthBonus, breakdown: parts.join(' · ') };
}

// The dictionary indexed by its one- and two-letter prefixes, built once at load:
// continuations() then scans one prefix bucket instead of all 24,000 words per keystroke.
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
