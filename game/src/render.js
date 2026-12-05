// render.js — draws CHAINSMITH's three screens (title/how-to, play, end) as DOM.
// Letters are tiles with their point values; the link letters glow; rusted letters corrode.

import { LETTER_VALUES, WORDS } from './words.js';
import {
  requiredPrefix, isDoubleLinkNext, isDoubleLinkActive, wordsUntilDoubleLink,
  chainMultiplier, HINT_COST, inputOnTrack, inputIsForgeable, DOUBLE_LINK_EVERY,
} from './rules.js';
import { rankTitle, roundStats, shareLine, DIFFICULTIES, difficultyById, secondsToNextRust } from './state.js';

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** One letter tile. kind: '' | 'link' (glowing link letter) | 'empty' | 'rusted'. */
function tile(letter, kind = '', small = false) {
  const value = LETTER_VALUES[letter] ? `<small>${LETTER_VALUES[letter]}</small>` : '';
  return `<span class="tile ${kind}${small ? ' small' : ''}">${esc(letter)}${value}</span>`;
}

/** A word as tiles; its last `linkCount` letters glow as the link the next word must use. */
function wordTiles(word, linkCount = 0, small = false) {
  return `<span class="tiles">${word.split('').map((ch, i) =>
    tile(ch, i >= word.length - linkCount ? 'link' : '', small)).join('')}</span>`;
}

/** The difficulty selector: three heats, the chosen one lit. Keys 1/2/3 pick too. */
function renderDifficultyRow(state) {
  const buttons = DIFFICULTIES.map((d, i) =>
    `<button type="button" class="diff-btn${state.difficultyId === d.id ? ' selected' : ''}" data-difficulty="${d.id}"><b>${i + 1} · ${d.label}</b><span>${d.blurb}</span></button>`).join('');
  return `<div class="difficulty-row" role="group" aria-label="Difficulty">${buttons}</div>`;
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

function renderTitle(state) {
  const example = ['EMBER', 'RIVER', 'ROCKET', 'TEMPLE'];
  const exampleHtml = example.map((w, i) =>
    `${i ? '<span class="arrow">→</span>' : ''}${wordTiles(w, 1, true)}`).join('');
  const difficulty = difficultyById(state.difficultyId);
  const dictionarySize = `${(Math.floor(WORDS.size / 1000) * 1000).toLocaleString('en-US')}+`;
  const bestLine = state.bestScore > 0
    ? `<p class="best-line">🏆 Your best ${difficulty.label} score: <b>${state.bestScore}</b> — beat it?</p>`
    : `<p class="best-line">No best score yet on ${difficulty.label} — set one this round.</p>`;
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">Forge a <b>chain of words</b> before the rust eats your letters.</p>
  <section class="panel howto">
    <h2>HOW TO PLAY — THREE STEPS</h2>
    <div class="steps">
      <div class="step"><b>1</b><span>Read the <em>glowing letter</em> at the end of the word</span></div>
      <div class="step"><b>2</b><span>Type a word that <em>starts with it</em></span></div>
      <div class="step"><b>3</b><span>Press <em>Enter</em> to forge it: points + 2 seconds</span></div>
    </div>
    <div class="example-chain"><span class="cap">One chain, start to finish — each glowing letter ends a word and starts the next:</span>${exampleHtml}</div>
    <div class="twist-strip">
      <div class="twist-card">
        <h3>⛓ THE LINK</h3>
        <div class="twist-demo">${wordTiles('EMBER', 1, true)}<span class="arrow">→</span>${wordTilesHeadLink('RIVER', 1)}</div>
        <p>EMBER ends in glowing <b>R</b>, so the next word starts with <b>R</b>. Chain as many as you can.</p>
      </div>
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
    </div>
    <div class="score-strip"><span>⏱ <b>${difficulty.seconds} seconds</b> on ${difficulty.label}</span><span>⚒ each word <b>+2s</b></span><span>🔢 letter points × streak (up to <b>×3</b>)</span><span>📏 long words <b>+10 / +25</b></span><span>✗ rejected <b>−2s</b> + streak breaks</span></div>
    <p class="dict-line">The forge dictionary accepts <b>${dictionarySize} common English words</b> — plurals, -ing, -ed, -ly and friends included — 3 to 13 letters, never the same word twice. As you type, the forge shows live whether you are <b>on track</b> and glows when a word is ready; a rejected word always says why, and names a word that would work.</p>
    <p class="controls">Controls: type letters or tap the on-screen keyboard · <kbd>Enter</kbd> forge · <kbd>Backspace</kbd> undo · <kbd>Esc</kbd> clear · tap the glowing badge to fill the starting letters · Hint reveals a word for ${HINT_COST} pts.</p>
  </section>
  ${renderDifficultyRow(state)}
  ${bestLine}
  <div class="start-row">
    <button id="start-btn" type="button">🔥 Light the Forge — Start ${difficulty.label} (${difficulty.seconds}s)</button>
    <p class="hintline">Pick a heat (keys 1–3), then Enter. How long a chain can you smith?</p>
  </div>
  <p class="footer-note">CHAINSMITH — an original word game. No network, no install: it runs entirely from these files.</p>`;
}

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** The on-screen keyboard: needed link letters glow, rusted letters corrode and disable. */
function renderKeyboard(state) {
  const prefix = requiredPrefix(state);
  const rows = KEY_ROWS.map((row) => `<div class="krow">${row.split('').map((ch) => {
    const rusted = state.rusted.has(ch);
    const needed = !rusted && state.input.length < prefix.length && prefix[state.input.length] === ch;
    return `<button type="button" class="key${rusted ? ' rusted' : ''}${needed ? ' needed' : ''}" data-key="${ch}" ${rusted ? 'disabled' : ''}>${ch}</button>`;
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
  return `<span class="gain-chip${gain.doubled ? ' double' : ''}" data-seq="${gain.seq}">+${gain.points}${gain.doubled ? ' ×2' : ''}</span>`;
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

function renderPlay(state) {
  const prefix = requiredPrefix(state);
  const doubled = isDoubleLinkActive(state);
  const mult = chainMultiplier(state);
  const timePct = Math.max(0, Math.min(100, (state.timeLeft / state.maxTime) * 100));
  const rustedList = [...state.rusted].sort().join(' ') || 'none yet';
  const badge = doubled
    ? `DOUBLE LINK: start with ${prefix}`
    : state.linkFallback
      ? `double link fizzled — start with ${prefix}`
      : `start with ${prefix}`;
  const rustIn = Math.ceil(secondsToNextRust(state));
  const rustNote = state.rustCount === 0
    ? `first rust in ~${rustIn}s — forge in peace`
    : `next rust in ~${rustIn}s`;
  const history = state.history.length
    ? `<ol>${[...state.history].reverse().slice(0, 9).map((h) =>
      `<li><span>${esc(h.word)}${h.doubled ? ' <span class="dbl">double link</span>' : ''}</span><span class="pts">+${h.points}</span></li>`).join('')}</ol>`
    : '<p class="none">No words forged yet — your chain starts now.</p>';
  return `
  <div class="hud">
    <div class="stat score-stat"><div class="label">SCORE</div><div class="value">${state.score}${renderGainChip(state)}</div><div class="sub">${state.bestScore > 0 ? `best ${state.bestScore}` : 'no best yet'}</div></div>
    <div class="stat"><div class="label">TIME</div><div class="value" id="time-value">${Math.ceil(state.timeLeft)}s</div><div class="sub">+2s per word</div></div>
    <div class="stat"><div class="label">STREAK</div><div class="value">${state.cleanStreak >= 5 ? '🔥 ' : ''}${state.cleanStreak}</div><div class="sub">chain ×${mult.toFixed(1)} · best ${state.bestStreak}</div></div>
    <div class="stat"><div class="label">CHAIN</div><div class="value">${state.history.length}</div><div class="sub">words forged</div></div>
    <div class="stat"><div class="label">HINTS</div><div class="value">${state.hintsLeft}</div><div class="sub">${HINT_COST} pts each</div></div>
  </div>
  <div class="timebar${state.timeLeft <= 12 ? ' low' : ''}"><div class="fill" id="time-fill" style="width:${timePct}%"></div></div>
  <div class="play-grid">
    <section class="panel">
      <div class="forge-row"><span class="who">CURRENT WORD — THE NEXT WORD MUST START WITH ITS GLOWING END</span>
        <span class="prompt-word">${wordTiles(state.currentWord, prefix.length)}
        <button type="button" class="need-badge${doubled ? ' double' : ''}" id="fill-prefix-btn" title="Fill in the starting letters">${badge} ⤵</button></span>
        ${renderDoublePips(state)}
      </div>
      <div class="forge-row"><span class="who">YOUR WORD — TYPE, OR TAP THE KEYS BELOW</span>${renderInputTiles(state)}</div>
      ${renderViability(state)}
      <p class="feedback ${state.feedback.kind}">${esc(state.feedback.text)}</p>
      <p class="rustline">Rusted letters: <span class="rname">${esc(rustedList)}</span> — words using them are rejected. <span class="rust-next" id="rust-next">${rustNote}</span></p>
      ${renderKeyboard(state)}
      <div class="actions">
        <button type="button" id="forge-btn" class="${inputIsForgeable(state) ? 'ready' : ''}">⚒ Forge Word</button>
        <button type="button" class="ghost" id="hint-btn">Hint (${HINT_COST} pts)</button>
        <button type="button" class="ghost" id="giveup-btn">Bank Score &amp; End</button>
      </div>
    </section>
    <aside class="panel history"><h3>YOUR CHAIN</h3>${history}</aside>
  </div>`;
}

function renderEnd(state) {
  const stats = roundStats(state);
  const recap = state.history.length
    ? state.history.map((h, i) =>
      `${i ? '<span class="sep"> → </span>' : ''}<span class="w">${esc(h.word)} <b>+${h.points}</b></span>`).join('')
    : '<span class="sep">No words were forged this round.</span>';
  const newBest = stats.isNewBest
    ? `<div class="new-best">🏆 NEW BEST ${esc(stats.difficultyLabel).toUpperCase()} SCORE!</div>` : '';
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">The forge cools. Here is the chain you smithed.</p>
  <section class="panel">
    <div class="end-score">
      <div class="big">${state.score}</div>
      <div class="rank">${esc(rankTitle(state.score))}</div>
      ${newBest}
    </div>
    <div class="end-stats">
      <div class="stat"><div class="label">WORDS FORGED</div><div class="value">${stats.wordsForged}</div></div>
      <div class="stat"><div class="label">LETTER POINTS</div><div class="value">${stats.letterPoints}</div></div>
      <div class="stat"><div class="label">DOUBLE LINKS</div><div class="value">${stats.doubleLinks}</div></div>
      <div class="stat"><div class="label">LONGEST CHAIN</div><div class="value">${stats.longestChain}</div></div>
      <div class="stat"><div class="label">MULTIPLIER PEAK</div><div class="value">${stats.bestMultiplier}</div></div>
      <div class="stat"><div class="label">BEST WORD</div><div class="value">${esc(stats.bestWord)}</div></div>
      <div class="stat"><div class="label">LONGEST WORD</div><div class="value">${esc(stats.longestWord)}</div></div>
      <div class="stat"><div class="label">BEST ${esc(stats.difficultyLabel).toUpperCase()} SCORE</div><div class="value">${stats.bestScore}</div></div>
    </div>
    <p class="breakdown-line">How it added up: <b>${stats.letterPoints}</b> raw letter points, lifted by streak multipliers (peak <b>${stats.bestMultiplier}</b> over a best streak of ${stats.bestStreak}), <b>${stats.doubleLinks}</b> double link${stats.doubleLinks === 1 ? '' : 's'} at double value, plus long-word bonuses. ${stats.rustedCount} letter${stats.rustedCount === 1 ? '' : 's'} rusted away along the way.</p>
    <h3 class="recap-title">YOUR CHAIN</h3>
    <p class="chain-recap">${recap}</p>
    <div class="share-box">
      <p class="share-line">${esc(shareLine(state))}</p>
      <button type="button" class="ghost" id="copy-btn">${state.copied ? '✓ Copied — share your chain!' : '📋 Copy result to share'}</button>
    </div>
    ${renderDifficultyRow(state)}
    <div class="start-row">
      <button id="again-btn" type="button">🔥 Forge Again</button>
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

/** Cheap per-frame update of the time bar and clock, without re-rendering the screen. */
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
    rustNext.textContent = state.rustCount === 0
      ? `first rust in ~${rustIn}s — forge in peace`
      : `next rust in ~${rustIn}s`;
  }
}
