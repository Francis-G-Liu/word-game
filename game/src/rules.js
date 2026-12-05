// rules.js — CHAINSMITH's word rules: what counts as a valid link, and what it scores.
// Pure functions over the game state; state.js owns the clock and the score bookkeeping.

import { WORDS, letterValueSum } from './words.js';

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 11;
export const DOUBLE_LINK_EVERY = 5; // every 5th accepted word must start with two letters
export const HINT_COST = 15;

/** The letters the next word must start with: the last letter of the current word,
 *  or its last two letters when the next link is a double link. */
export function requiredPrefix(state) {
  const word = state.currentWord;
  return isDoubleLinkNext(state) ? word.slice(-2) : word.slice(-1);
}

/** True when the next accepted word will be a double link (the 5th, 10th, ... of the chain). */
export function isDoubleLinkNext(state) {
  return state.chainCount > 0 && (state.chainCount + 1) % DOUBLE_LINK_EVERY === 0;
}

/** Chain multiplier: +0.1 per consecutive clean link, capped at x3. */
export function chainMultiplier(state) {
  return Math.min(3, 1 + state.cleanStreak * 0.1);
}

/**
 * Judge one submitted word. Returns { ok, word, reason } where reason names the first
 * broken rule in plain words, so the feedback line can teach the rules as you play.
 */
export function checkWord(state, raw) {
  const word = String(raw ?? '').toUpperCase().replace(/[^A-Z]/g, '');
  if (word.length < MIN_WORD_LENGTH) {
    return { ok: false, word, reason: `Too short — forge a word of ${MIN_WORD_LENGTH}+ letters.` };
  }
  if (word.length > MAX_WORD_LENGTH) {
    return { ok: false, word, reason: `Too long — ${MAX_WORD_LENGTH} letters at most.` };
  }
  const prefix = requiredPrefix(state);
  if (!word.startsWith(prefix)) {
    return { ok: false, word, reason: `Must start with ${prefix} — the end of ${state.currentWord}.` };
  }
  for (const ch of word) {
    if (state.rusted.has(ch)) {
      return { ok: false, word, reason: `The letter ${ch} has rusted away — it cannot be used.` };
    }
  }
  if (state.used.has(word)) {
    return { ok: false, word, reason: `${word} is already in this chain — forge a fresh word.` };
  }
  if (!WORDS.has(word)) {
    return { ok: false, word, reason: `${word} is not in the forge dictionary.` };
  }
  return { ok: true, word, reason: '' };
}

/** Score one accepted word: letter values, scaled by the chain multiplier, doubled on a
 *  double link, plus a length bonus for long words. Returns points and a readable breakdown. */
export function scoreWord(state, word) {
  const base = letterValueSum(word);
  const mult = chainMultiplier(state);
  const doubled = isDoubleLinkNext(state);
  const lengthBonus = word.length >= 9 ? 25 : word.length >= 7 ? 10 : 0;
  const points = Math.round(base * mult) + (doubled ? base : 0) + lengthBonus;
  const parts = [`letters ${base}`, `chain x${mult.toFixed(1)}`];
  if (doubled) parts.push('double link +100%');
  if (lengthBonus) parts.push(`long word +${lengthBonus}`);
  return { points, base, mult, doubled, lengthBonus, breakdown: parts.join(' · ') };
}

/** Every dictionary word that could legally continue the chain right now. */
export function continuations(state) {
  const prefix = requiredPrefix(state);
  const found = [];
  for (const word of WORDS) {
    if (!word.startsWith(prefix)) continue;
    if (state.used.has(word)) continue;
    let clean = true;
    for (const ch of word) if (state.rusted.has(ch)) { clean = false; break; }
    if (clean) found.push(word);
  }
  return found;
}

/** Pick one legal continuation with the game's seeded RNG (hints, reforge checks, shot staging).
 *  Prefers longer words: samples a few and keeps the longest, so hints feel generous. */
export function findContinuation(state, rng) {
  const options = continuations(state);
  if (options.length === 0) return null;
  let best = options[Math.floor(rng() * options.length)];
  for (let i = 0; i < 5; i++) {
    const pick = options[Math.floor(rng() * options.length)];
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
