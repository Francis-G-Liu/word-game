// render.js — draws CHAINSMITH's three screens (title/how-to, play, end) as DOM.
// Letters are tiles with their point values; the link letters glow; rusted letters corrode.
// v5: the play screen itself teaches the game — a chain ribbon shows every link, a rules
// ribbon never leaves the screen, combo tiers and bonuses are big enough to read shrunk.

import { LETTER_VALUES, WORDS } from './words.js';
import {
  requiredPrefix, isDoubleLinkActive, wordsUntilDoubleLink, comboTierForStreak,
  HINT_COST, inputOnTrack, inputIsForgeable, DOUBLE_LINK_EVERY, suggestionChips, maskSpark,
} from './rules.js';
import { rankTitle, roundStats, shareLine, DIFFICULTIES, difficultyById, secondsToNextRust, dailyLabel } from './state.js';

function esc(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, (c) => entities[c]);
}

/** One letter tile. kind: '' | 'link' (glowing link letter) | 'empty' | 'rusted' | 'rare'. */
function tile(letter, kind = '', small = false) {
  const value = LETTER_VALUES[letter] ? `<small>${LETTER_VALUES[letter]}</small>` : '';
  return `<span class="tile ${kind}${small ? ' small' : ''}">${esc(letter)}${value}</span>`;
}

/** A word as tiles; its last `linkCount` letters glow as the link the next word must use. */
function wordTiles(word, linkCount = 0, small = false) {
  return `<span class="tiles">${word.split('').map((ch, i) =>
    tile(ch, i >= word.length - linkCount ? 'link' : '', small)).join('')}</span>`;
}

/** A word whose first letters glow: the receiving end of a link (RIVER after EMBER). */
function wordTilesHeadLink(word, count = 2) {
  return `<span class="tiles">${word.split('').map((ch, i) =>
    tile(ch, i < count ? 'link' : '', true)).join('')}</span>`;
}

/** A word with one letter shown rusted away, for the rust card on the title screen. */
function wordTilesRusted(word, rustedLetter) {
  return `<span class="tiles">${word.split('').map((ch) =>
    tile(ch, ch === rustedLetter ? 'rusted' : '', true)).join('')}</span>`;
}

/** The difficulty selector: three heats, the chosen one lit. Keys 1/2/3 pick too. */
function renderDifficultyRow(state) {
  const buttons = DIFFICULTIES.map((d, i) =>
    `<button type="button" class="diff-btn${state.difficultyId === d.id && !state.isDaily ? ' selected' : ''}" data-difficulty="${d.id}"><b>${i + 1} · ${d.label}</b><span>${d.blurb}</span></button>`).join('');
  return `<div class="difficulty-row" role="group" aria-label="Difficulty">${buttons}</div>`;
}

/** The title screen's living demo: one chain forging itself link by link, so the twist
 *  is visible before a single rule is read. The last hop is a double link (two letters). */
function renderDemoChain() {
  const hops = [
    { word: 'EMBER', link: 1, note: 'the forge deals EMBER' },
    { word: 'RIVER', link: 1, note: 'R ends EMBER → starts RIVER' },
    { word: 'ROCKET', link: 1, note: 'R ends RIVER → starts ROCKET' },
    { word: 'TEMPLE', link: 2, note: 'T ends ROCKET → starts TEMPLE' },
    { word: 'LEMON', link: 1, note: 'DOUBLE LINK: LE ends TEMPLE → starts LEMON, ×2 points' },
  ];
  const chain = hops.map((h, i) => {
    const tiles = i === 0 ? wordTiles(h.word, h.link, true)
      : `<span class="tiles">${h.word.split('').map((ch, j) =>
        tile(ch, j < hops[i - 1].link ? 'link' : j >= h.word.length - h.link ? 'link' : '', true)).join('')}</span>`;
    return `${i ? `<span class="demo-arrow${hops[i - 1].link === 2 ? ' double' : ''}">${hops[i - 1].link === 2 ? '◆→' : '→'}</span>` : ''}<span class="demo-hop" style="animation-delay:${i * 0.7}s">${tiles}</span>`;
  }).join('');
  return `<div class="demo-chain"><div class="demo-words">${chain}</div>
    <p class="demo-note">Every word starts with the <b>glowing end</b> of the word before it. Every 5th word is a <b>◆ DOUBLE LINK</b>: two letters, double points.</p></div>`;
}

function renderTitle(state) {
  const difficulty = difficultyById(state.difficultyId);
  const dictionarySize = `${(Math.floor(WORDS.size / 1000) * 1000).toLocaleString('en-US')}+`;
  const bestLine = state.bestScore > 0
    ? `<p class="best-line">🏆 Your best ${difficulty.label} score: <b>${state.bestScore}</b> — beat it?</p>`
    : `<p class="best-line">No best score yet on ${difficulty.label} — set one this round.</p>`;
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">Forge a <b>chain of words</b> before the rust eats your letters.</p>
  <section class="panel howto">
    <h2>HOW TO PLAY — WATCH THE CHAIN</h2>
    ${renderDemoChain()}
    <div class="steps">
      <div class="step"><b>1</b><span>Read the <em>glowing letters</em> at the end of the word</span></div>
      <div class="step"><b>2</b><span>Type a word that <em>starts with them</em> — or tap a starter word</span></div>
      <div class="step"><b>3</b><span>Press <em>Enter</em> to forge: points + seconds back</span></div>
    </div>
    <div class="twist-strip">
      <div class="twist-card hot">
        <h3>◆ DOUBLE LINK ×2</h3>
        <div class="twist-demo">${wordTiles('TEMPLE', 2, true)}<span class="arrow">→</span>${wordTilesHeadLink('LEMON', 2)}</div>
        <p>Every <b>5th</b> word takes the last <b>TWO</b> letters for <b>double points</b>. No word fits? It fizzles to one letter.</p>
      </div>
      <div class="twist-card rust">
        <h3>☠ THE RUST</h3>
        <div class="twist-demo">${wordTilesRusted('WINDOW', 'W')}</div>
        <p>At your heat's pace one letter <b>rusts away forever</b> — words using it are rejected. The first rust waits: open in peace.</p>
      </div>
      <div class="twist-card">
        <h3>🔥 COMBO &amp; GEMS</h3>
        <div class="twist-demo"><span class="tier-demo">WARM ×1.0 → KINDLED ×1.5 → BLAZING ×2.0 → INFERNO ×2.5 → SUPERNOVA ×3.0</span></div>
        <p>Clean streaks climb <b>combo tiers</b>. Rare letters <b>J Q X Z</b> pay <b>+10 gems</b>; long words buy back up to <b>+5s</b>. A rejected word costs −2s and breaks the streak.</p>
      </div>
    </div>
    <p class="dict-line">The forge dictionary accepts <b>${dictionarySize} common English words</b> (3–13 letters, never the same word twice). As you type, the forge shows live whether you are <b>on track</b>; a rejected word always says why and names a word that would work. Stuck for 7 seconds? A free <b>✨ spark</b> restarts your chain.</p>
    <p class="controls">Controls: type letters or tap the on-screen keyboard · <kbd>Enter</kbd> forge · <kbd>Backspace</kbd> undo · <kbd>Esc</kbd> clear · tap the glowing badge to fill the starting letters · Hint reveals a word for ${HINT_COST} pts.</p>
  </section>
  ${renderDifficultyRow(state)}
  ${bestLine}
  <div class="start-row">
    <button id="start-btn" type="button">🔥 Light the Forge — Start ${difficulty.label} (${difficulty.seconds}s)</button>
    <button id="daily-btn" type="button" class="daily">📅 ${dailyLabel()} — same opening word for everyone</button>
    <p class="hintline">Pick a heat (keys 1–3), then Enter. How long a chain can you smith?</p>
  </div>
  <p class="footer-note">CHAINSMITH — an original word game. No network, no install: it runs entirely from these files.</p>`;
}

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** The on-screen keyboard: needed link letters glow, rusted letters corrode and disable,
 *  rare gem letters carry their +10 mark so players hunt them on purpose. */
function renderKeyboard(state) {
  const prefix = requiredPrefix(state);
  const rows = KEY_ROWS.map((row) => `<div class="krow">${row.split('').map((ch) => {
    const rusted = state.rusted.has(ch);
    const needed = !rusted && state.input.length < prefix.length && prefix[state.input.length] === ch;
    const rare = 'JQXZ'.includes(ch);
    return `<button type="button" class="key${rusted ? ' rusted' : ''}${needed ? ' needed' : ''}${rare ? ' rare' : ''}" data-key="${ch}" ${rusted ? 'disabled' : ''}>${ch}${rare ? '<small>+10</small>' : ''}</button>`;
  }).join('')}</div>`).join('');
  return `<div class="keyboard">${rows}
    <div class="krow">
      <button type="button" class="key wide" data-key="BACK">⌫ Undo</button>
      <button type="button" class="key wide" data-key="CLEAR">Clear</button>
      <button type="button" class="key wide" data-key="ENTER">⚒ Forge</button>
    </div></div>`;
}

/** The typed word as tiles, padded with empty slots up to the required prefix length.
 *  An empty input shows a pulsing caret tile so the typing spot is obvious at a glance. */
function renderInputTiles(state) {
  const prefix = requiredPrefix(state);
  const typed = state.input.split('').map((ch, i) =>
    tile(ch, i < prefix.length ? 'link' : '')).join('');
  const empties = Array.from({ length: Math.max(0, prefix.length - state.input.length) },
    (_, i) => `<span class="tile empty${!state.input && i === 0 ? ' caret' : ''}">${!state.input && i === 0 ? '▏' : '·'}</span>`).join('');
  const caret = state.input ? '<span class="tile empty caret">▏</span>' : '';
  return `<span class="tiles input-tiles${state.shake ? ' shake' : ''}">${typed}${empties}${caret}</span>`;
}

/** The floating +points chip beside the score, replaying its pop on every forged word. */
function renderGainChip(state) {
  const gain = state.lastGain;
  if (!gain) return '';
  return `<span class="gain-chip${gain.doubled ? ' double' : ''}" data-seq="${gain.seq}">+${gain.points}${gain.doubled ? ' ×2' : ''} · +${gain.timeBonus}s</span>`;
}

/** Live typing feedback line: on-track / ready-to-forge / dead-end, updated every keystroke. */
function renderViability(state) {
  if (!state.input) return '<p class="viability">&nbsp;</p>';
  if (inputIsForgeable(state)) {
    return `<p class="viability ready">✓ ${esc(state.input)} is a forge word — press Enter to forge it!</p>`;
  }
  if (inputOnTrack(state)) {
    return '<p class="viability ontrack">On track — a forge word starts like that. Keep going…</p>';
  }
  return `<p class="viability offtrack">✗ No forge word starts with ${esc(state.input)} — undo a letter and try another path.</p>`;
}

/** Five pips tracking the double-link cycle: filled links done, the fifth pip is the double. */
function renderDoublePips(state) {
  const until = wordsUntilDoubleLink(state);
  const filled = DOUBLE_LINK_EVERY - until;
  const pips = Array.from({ length: DOUBLE_LINK_EVERY }, (_, i) => {
    const isDoublePip = i === DOUBLE_LINK_EVERY - 1;
    const cls = isDoublePip ? (until === 1 ? 'pip double-next' : 'pip double-wait')
      : i < filled ? 'pip done' : 'pip';
    return `<span class="${cls}">${isDoublePip ? '◆' : '●'}</span>`;
  }).join('');
  const label = isDoubleLinkActive(state)
    ? 'this word is the DOUBLE LINK (×2 points)'
    : state.linkFallback
      ? 'double link fizzled — single link this time'
      : until === 1 ? 'next word is the double link' : `double link in ${until} words`;
  return `<span class="pips" title="Double-link cycle">${pips}<span class="pips-label">${label}</span></span>`;
}

/** The chain ribbon: the last links as word chips joined by arrows, each chip's link
 *  letters glowing, ending at the current word in tiles — the whole game (each word
 *  starting where the last one ended) reads in one glance, in one row. */
function renderChainRibbon(state) {
  const prefix = requiredPrefix(state);
  const recent = state.history.slice(-3);
  const chips = recent.map((h, i) => {
    const isLast = i === recent.length - 1;
    const linkOut = isLast ? prefix.length : 1;
    const head = h.word.slice(0, h.word.length - linkOut);
    const tail = h.word.slice(h.word.length - linkOut);
    return `<span class="ribbon-chip${h.doubled ? ' was-double' : ''}">${esc(head)}<b>${esc(tail)}</b><span class="ribbon-pts">+${h.points}</span></span>`;
  });
  const current = recent.length === 0
    ? `<span class="ribbon-chip current">${esc(state.currentWord.slice(0, state.currentWord.length - prefix.length))}<b>${esc(state.currentWord.slice(state.currentWord.length - prefix.length))}</b></span>`
    : '';
  const joined = [...chips, current].filter(Boolean).join('<span class="ribbon-arrow">→</span>');
  return `<div class="chain-ribbon"><span class="ribbon-label">⛓ YOUR CHAIN — each word starts with the glowing end of the last</span><div class="ribbon-words">${joined}<span class="ribbon-arrow next">→ ?</span></div></div>`;
}

/** Opening starter-word chips and the stall spark: the two ways the forge lends a hand. */
function renderHelpRow(state) {
  const chips = suggestionChips(state);
  if (chips.length) {
    return `<div class="help-row"><span class="help-label">Starter words — tap one to begin:</span>${chips.map((w) =>
      `<button type="button" class="chip" data-chip="${w}">${w}</button>`).join('')}</div>`;
  }
  if (state.sparkWord) {
    return `<div class="help-row spark"><span class="help-label">✨ Spark (free):</span><button type="button" class="chip spark-chip" data-spark="1">${maskSpark(state.sparkWord)} — ${state.sparkWord.length} letters · tap to fill</button></div>`;
  }
  return '';
}

/** The rules ribbon: three lines that never leave the play screen. */
function renderRulesRibbon() {
  return `<div class="rules-ribbon"><span>⛓ Start with the <b>glowing end</b></span><span>◆ 5th word: <b>DOUBLE LINK ×2</b></span><span>☠ <b>Rust</b> eats a letter</span><span>🔥 Streaks climb <b>combo tiers</b> · J Q X Z <b>+10</b></span></div>`;
}

/** One history entry's badges: double link, rare gem, long word — the story of its points. */
function historyBadges(h) {
  const badges = [];
  if (h.doubled) badges.push('<span class="badge dbl">◆ double ×2</span>');
  if (h.rareBonus) badges.push(`<span class="badge rare">💎 +${h.rareBonus}</span>`);
  if (h.lengthBonus) badges.push(`<span class="badge len">📏 +${h.lengthBonus}</span>`);
  badges.push(`<span class="badge time">+${h.timeBonus}s</span>`);
  return badges.join(' ');
}

function renderPlay(state) {
  const prefix = requiredPrefix(state);
  const doubled = isDoubleLinkActive(state);
  const tier = comboTierForStreak(state.cleanStreak);
  const timePct = Math.max(0, Math.min(100, (state.timeLeft / state.maxTime) * 100));
  const badge = doubled
    ? `DOUBLE LINK: start with ${prefix}`
    : state.linkFallback
      ? `double link fizzled — start with ${prefix}`
      : `start with ${prefix}`;
  const rustIn = Math.ceil(secondsToNextRust(state));
  const rustPct = Math.max(0, Math.min(100, (1 - secondsToNextRust(state) / (state.rustCount === 0 ? state.grace : state.rustEvery)) * 100));
  const tierSub = tier.next ? `${tier.toNext} clean word${tier.toNext === 1 ? '' : 's'} to ${tier.next.name} ×${tier.next.mult.toFixed(1)}` : 'top tier — keep it burning!';
  const history = state.history.length
    ? `<ol>${[...state.history].reverse().slice(0, 9).map((h) =>
      `<li><span class="hword">${esc(h.word)} ${historyBadges(h)}</span><span class="pts">+${h.points}</span></li>`).join('')}</ol>`
    : '<p class="none">No words forged yet — your chain starts now.</p>';
  const rustedTiles = state.rusted.size
    ? [...state.rusted].sort().map((ch) => tile(ch, 'rusted', true)).join('')
    : '<span class="none">none yet — forge in peace</span>';
  return `
  <div class="hud">
    <div class="stat score-stat"><div class="label">SCORE</div><div class="value">${state.score}${renderGainChip(state)}</div><div class="sub">${state.bestScore > 0 ? `best ${state.bestScore}` : 'no best yet'}</div></div>
    <div class="stat"><div class="label">TIME</div><div class="value" id="time-value">${Math.ceil(state.timeLeft)}s</div><div class="sub">words buy back +2–5s</div></div>
    <div class="stat tier-stat tier-${tier.name.toLowerCase()}"><div class="label">🔥 COMBO</div><div class="value">${tier.name} ×${tier.mult.toFixed(1)}</div><div class="sub">${tierSub}</div></div>
    <div class="stat"><div class="label">CHAIN</div><div class="value">${state.history.length} links</div><div class="sub">streak ${state.cleanStreak} · best ${state.bestStreak}</div></div>
  </div>
  <div class="timebar${state.timeLeft <= 12 ? ' low' : ''}"><div class="fill" id="time-fill" style="width:${timePct}%"></div></div>
  <div class="play-grid">
    <section class="panel">
      ${renderChainRibbon(state)}
      <div class="forge-row"><span class="who">CURRENT WORD — YOUR NEXT WORD STARTS WITH ITS GLOWING END</span>
        <span class="prompt-word">${wordTiles(state.currentWord, prefix.length)}
        <button type="button" class="need-badge${doubled ? ' double' : ''}" id="fill-prefix-btn" title="Fill in the starting letters">${badge} ⤵</button></span>
        ${renderDoublePips(state)}
      </div>
      <div class="forge-row"><span class="who">YOUR WORD — TYPE, OR TAP THE KEYS BELOW</span>${renderInputTiles(state)}</div>
      ${renderHelpRow(state)}
      ${renderViability(state)}
      <p class="feedback ${state.feedback.kind}">${esc(state.feedback.text)}</p>
      ${renderKeyboard(state)}
      <div class="actions">
        <button type="button" id="forge-btn" class="${inputIsForgeable(state) ? 'ready' : ''}">⚒ Forge Word</button>
        <button type="button" class="ghost" id="hint-btn">Hint (${HINT_COST} pts · ${state.hintsLeft} left)</button>
        <button type="button" class="ghost" id="giveup-btn">Bank Score &amp; End</button>
      </div>
      ${renderRulesRibbon()}
    </section>
    <aside class="panel history">
      <h3>⛓ YOUR CHAIN</h3>${history}
      <h3 class="rust-title">☠ RUSTED LETTERS</h3>
      <div class="rusted-tiles">${rustedTiles}</div>
      <p class="rustline">Words using a rusted letter are rejected.</p>
      <div class="rustbar"><div class="rust-fill" id="rust-fill" style="width:${rustPct}%"></div></div>
      <p class="rustline"><span class="rust-next" id="rust-next">${state.rustCount === 0 ? `first rust in ~${rustIn}s` : `next rust in ~${rustIn}s`}</span></p>
    </aside>
  </div>`;
}

function renderEnd(state) {
  const stats = roundStats(state);
  const moment = stats.bestMoment;
  const recap = state.history.length
    ? state.history.map((h, i) => {
      const isBest = moment && h.word === moment.word && h.points === moment.points;
      const badges = `${h.doubled ? ' ◆' : ''}${h.rareBonus ? ' 💎' : ''}${h.lengthBonus ? ' 📏' : ''}`;
      return `${i ? '<span class="sep"> → </span>' : ''}<span class="w${isBest ? ' best' : ''}">${esc(h.word)}${badges} <b>+${h.points}</b></span>`;
    }).join('')
    : '<span class="sep">No words were forged this round.</span>';
  const newBest = stats.isNewBest
    ? `<div class="new-best">🏆 NEW BEST ${esc(stats.difficultyLabel).toUpperCase()} SCORE!</div>` : '';
  const momentCard = moment ? `<div class="moment-card"><span class="moment-label">⭐ BEST MOMENT</span>${wordTiles(moment.word, 0, true)}<span class="moment-pts">+${moment.points} pts</span><span class="moment-why">${esc(moment.why)}</span></div>` : '';
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">The forge cools. Here is the chain you smithed.</p>
  <section class="panel">
    <div class="end-score">
      <div class="big">${state.score}</div>
      <div class="rank">${esc(rankTitle(state.score))}</div>
      ${newBest}
    </div>
    ${momentCard}
    <div class="end-stats">
      <div class="stat"><div class="label">WORDS FORGED</div><div class="value">${stats.wordsForged}</div></div>
      <div class="stat"><div class="label">LETTER POINTS</div><div class="value">${stats.letterPoints}</div></div>
      <div class="stat"><div class="label">BONUS POINTS</div><div class="value">${stats.bonusPoints}</div></div>
      <div class="stat"><div class="label">DOUBLE LINKS ◆</div><div class="value">${stats.doubleLinks}</div></div>
      <div class="stat"><div class="label">LONGEST CHAIN</div><div class="value">${stats.longestChain}</div></div>
      <div class="stat"><div class="label">COMBO PEAK</div><div class="value">${esc(stats.bestTierName)} ${stats.bestMultiplier}</div></div>
      <div class="stat"><div class="label">LONGEST WORD</div><div class="value">${esc(stats.longestWord)}</div></div>
      <div class="stat"><div class="label">BEST ${esc(stats.difficultyLabel).toUpperCase()} SCORE</div><div class="value">${stats.bestScore}</div></div>
    </div>
    <p class="breakdown-line">How it added up: <b>${stats.letterPoints}</b> raw letter points lifted by combo tiers (peak <b>${esc(stats.bestTierName)} ${stats.bestMultiplier}</b> over a best streak of ${stats.bestStreak}), plus <b>${stats.bonusPoints}</b> bonus points from <b>${stats.doubleLinks}</b> double link${stats.doubleLinks === 1 ? '' : 's'}, rare-letter gems and long words. ${stats.rustedCount} letter${stats.rustedCount === 1 ? '' : 's'} rusted away${stats.sparksUsed ? `; ${stats.sparksUsed} spark${stats.sparksUsed === 1 ? '' : 's'} restarted your chain` : ''}.</p>
    <h3 class="recap-title">YOUR CHAIN — ◆ double link · 💎 rare gem · 📏 long word · ⭐ best moment</h3>
    <p class="chain-recap">${recap}</p>
    <div class="share-box">
      <p class="share-line">${esc(shareLine(state))}</p>
      <button type="button" class="ghost" id="copy-btn">${state.copied ? '✓ Copied — share your chain!' : '📋 Copy result to share'}</button>
    </div>
    ${renderDifficultyRow(state)}
    <div class="start-row">
      <button id="again-btn" type="button">🔥 Forge Again</button>
      <button id="daily-btn" type="button" class="daily">📅 ${dailyLabel()}</button>
      <p class="hintline">Press Enter to play another round · keys 1–3 change the heat.</p>
    </div>
  </section>
  <p class="footer-note">CHAINSMITH — every word starts where the last one ended. Beware the rust.</p>`;
}

/** Render the screen for the state's phase into the root element. */
export function render(state, root) {
  root.innerHTML = state.phase === 'play' ? renderPlay(state)
    : state.phase === 'end' ? renderEnd(state)
    : renderTitle(state);
}

/** Cheap per-frame update of the time bar, clock and rust bar, without re-rendering. */
export function renderClock(state, root) {
  const fill = root.querySelector('#time-fill');
  const value = root.querySelector('#time-value');
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, (state.timeLeft / state.maxTime) * 100))}%`;
  if (value) value.textContent = `${Math.ceil(state.timeLeft)}s`;
  const bar = root.querySelector('.timebar');
  if (bar) bar.classList.toggle('low', state.timeLeft <= 12);
  const rustNext = root.querySelector('#rust-next');
  if (rustNext) {
    const rustIn = Math.ceil(secondsToNextRust(state));
    rustNext.textContent = state.rustCount === 0 ? `first rust in ~${rustIn}s` : `next rust in ~${rustIn}s`;
  }
  const rustFill = root.querySelector('#rust-fill');
  if (rustFill) {
    const span = state.rustCount === 0 ? state.grace : state.rustEvery;
    rustFill.style.width = `${Math.max(0, Math.min(100, (1 - secondsToNextRust(state) / span) * 100))}%`;
  }
}
