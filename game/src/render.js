// render.js — draws CHAINSMITH's three screens (title/how-to, play, end) as DOM.
// Letters are tiles with their point values; the link letters glow; rusted letters corrode.

import { LETTER_VALUES } from './words.js';
import { requiredPrefix, isDoubleLinkNext, chainMultiplier, HINT_COST, inputOnTrack, inputIsForgeable } from './rules.js';
import { rankTitle, roundStats, MAX_TIME } from './state.js';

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

function renderTitle(state) {
  const example = ['EMBER', 'RIVER', 'ROCKET', 'TEMPLE'];
  const exampleHtml = example.map((w, i) =>
    `${i ? '<span class="arrow">→</span>' : ''}${wordTiles(w, 1, true)}`).join('');
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">Forge a <b>chain of words</b> before the rust eats your letters.</p>
  <section class="panel howto">
    <h2>HOW TO PLAY</h2>
    <ul>
      <li><b>Forge a chain:</b> each new word must <b>start with the last letter</b> of the word before it — EMBER → <b>R</b>IVER → <b>R</b>OCKET.</li>
      <li><span class="twist">Double links:</span> every 5th word must start with the last <b>TWO</b> letters (…ER → <b>ER</b>ASE) and scores <b>double</b>.</li>
      <li><span class="twist">Beware the rust:</span> every 15 seconds one letter <b>rusts away</b> and can never be used again this round.</li>
      <li>You have <b>60 seconds</b>. Each forged word adds <b>+2s</b>; a rejected word costs <b>−2s</b> and breaks your chain multiplier.</li>
      <li>Score = letter values × chain multiplier (up to ×3). Long words earn bonus points. Words must be 3+ letters, in the forge dictionary, and not already used. As you type, the forge tells you live whether your word is <b>on track</b> — and glows when it is ready to forge.</li>
    </ul>
    <div class="example-chain"><span class="cap">An example chain — the glowing letter ends one word and starts the next:</span>${exampleHtml}</div>
    <p class="controls">Controls: type letters or tap the on-screen keyboard · <kbd>Enter</kbd> forge the word · <kbd>Backspace</kbd> undo a letter · <kbd>Esc</kbd> clear · Hint button reveals a word for ${HINT_COST} pts.</p>
  </section>
  <div class="start-row">
    <button id="start-btn" type="button">🔥 Light the Forge — Start</button>
    <p class="hintline">One 60-second round. How long a chain can you smith?</p>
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

/** The typed word as tiles, padded with empty slots up to the required prefix length. */
function renderInputTiles(state) {
  const prefix = requiredPrefix(state);
  const typed = state.input.split('').map((ch, i) =>
    tile(ch, i < prefix.length ? 'link' : '')).join('');
  const empties = Array.from({ length: Math.max(0, prefix.length - state.input.length) },
    () => '<span class="tile empty">·</span>').join('');
  return `<span class="tiles input-tiles${state.shake ? ' shake' : ''}">${typed}${empties}</span>`;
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

function renderPlay(state) {
  const prefix = requiredPrefix(state);
  const doubled = isDoubleLinkNext(state);
  const mult = chainMultiplier(state);
  const timePct = Math.max(0, Math.min(100, (state.timeLeft / MAX_TIME) * 100));
  const rustedList = [...state.rusted].sort().join(' ') || 'none yet';
  const history = state.history.length
    ? `<ol>${[...state.history].reverse().slice(0, 9).map((h) =>
      `<li><span>${esc(h.word)}${h.doubled ? ' <span class="dbl">double link</span>' : ''}</span><span class="pts">+${h.points}</span></li>`).join('')}</ol>`
    : '<p class="none">No words forged yet — your chain starts now.</p>';
  return `
  <div class="hud">
    <div class="stat"><div class="label">SCORE</div><div class="value">${state.score}</div><div class="sub">chain x${mult.toFixed(1)}</div></div>
    <div class="stat"><div class="label">TIME</div><div class="value" id="time-value">${Math.ceil(state.timeLeft)}s</div><div class="sub">+2s per word</div></div>
    <div class="stat"><div class="label">CHAIN</div><div class="value">${state.history.length}</div><div class="sub">words forged</div></div>
    <div class="stat"><div class="label">HINTS</div><div class="value">${state.hintsLeft}</div><div class="sub">${HINT_COST} pts each</div></div>
  </div>
  <div class="timebar${state.timeLeft <= 12 ? ' low' : ''}"><div class="fill" id="time-fill" style="width:${timePct}%"></div></div>
  <div class="play-grid">
    <section class="panel">
      <div class="forge-row"><span class="who">CURRENT WORD — THE NEXT WORD MUST START WITH ITS GLOWING END</span>
        <span class="prompt-word">${wordTiles(state.currentWord, prefix.length)}
        <span class="need-badge${doubled ? ' double' : ''}">${doubled ? `DOUBLE LINK: start with ${prefix}` : `start with ${prefix}`}</span></span>
      </div>
      <div class="forge-row"><span class="who">YOUR WORD</span>${renderInputTiles(state)}</div>
      ${renderViability(state)}
      <p class="feedback ${state.feedback.kind}">${esc(state.feedback.text)}</p>
      <p class="rustline">Rusted letters: <span class="rname">${esc(rustedList)}</span> — words using them are rejected.</p>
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
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">The forge cools. Here is the chain you smithed.</p>
  <section class="panel">
    <div class="end-score">
      <div class="big">${state.score}</div>
      <div class="rank">${esc(rankTitle(state.score))}</div>
    </div>
    <div class="end-stats">
      <div class="stat"><div class="label">WORDS FORGED</div><div class="value">${stats.wordsForged}</div></div>
      <div class="stat"><div class="label">LONGEST WORD</div><div class="value">${esc(stats.longestWord)}</div></div>
      <div class="stat"><div class="label">BEST WORD</div><div class="value">${esc(stats.bestWord)}</div></div>
      <div class="stat"><div class="label">TOP MULTIPLIER</div><div class="value">${stats.bestMultiplier}</div></div>
      <div class="stat"><div class="label">LETTERS RUSTED</div><div class="value">${stats.rustedCount}</div></div>
    </div>
    <h3 style="color:#ffcf87;letter-spacing:2px;font-size:15px;margin-bottom:8px;">YOUR CHAIN</h3>
    <p class="chain-recap">${recap}</p>
    <div class="start-row">
      <button id="again-btn" type="button">🔥 Forge Again</button>
      <p class="hintline">Press Enter to play another round.</p>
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
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, (state.timeLeft / MAX_TIME) * 100))}%`;
  if (value) value.textContent = `${Math.ceil(state.timeLeft)}s`;
  const bar = root.querySelector('.timebar');
  if (bar) bar.classList.toggle('low', state.timeLeft <= 12);
}
