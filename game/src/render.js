// render.js — draws CHAINSMITH's three screens (cover/how-to, play, end) as DOM.
// Letters are tiles with their point values; the link letters glow; gem letters
// sparkle; rusted letters corrode. The cover leads with a living demo chain so
// the game explains itself before a single word is read.

import { WORDS } from './words.js';
import {
  requiredPrefix, isDoubleLinkActive, wordsUntilDoubleLink,
  chainMultiplier, comboTier, HINT_COST, inputOnTrack, inputIsForgeable,
  DOUBLE_LINK_EVERY, chipsVisible, gemLettersOf, LETTER_VALUES,
} from './rules.js';
import { rankTitle, roundStats, shareLine, DIFFICULTIES, difficultyById, secondsToNextRust } from './state.js';

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** One letter tile. kind: '' | 'link' (glowing link letter) | 'empty' | 'rusted' | 'gem'. */
function tile(letter, kind = '', small = false) {
  const value = LETTER_VALUES[letter] ? `<small>${LETTER_VALUES[letter]}</small>` : '';
  const gemMark = kind === 'gem' ? '<i class="gem-dot">◆</i>' : '';
  return `<span class="tile ${kind}${small ? ' small' : ''}">${esc(letter)}${value}${gemMark}</span>`;
}

/** A word as tiles; its last `linkCount` letters glow as the link the next word must use.
 *  Gem letters sparkle unless they are the glowing link. */
function wordTiles(word, linkCount = 0, small = false) {
  const gems = gemLettersOf(word);
  return `<span class="tiles">${word.split('').map((ch, i) => {
    const isLink = i >= word.length - linkCount;
    return tile(ch, isLink ? 'link' : gems.includes(ch) ? 'gem' : '', small);
  }).join('')}</span>`;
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

/** A word with one letter shown rusted away, for the rust card on the cover. */
function wordTilesRusted(word, rustedLetter) {
  return `<span class="tiles">${word.split('').map((ch) =>
    tile(ch, ch === rustedLetter ? 'rusted' : '', true)).join('')}</span>`;
}

/** The cover's living demo chain: EMBER → RIVER → ROCKET → TEMPLE, each link letter
 *  pulsing in turn (CSS animation), with a score burst floating over the last link.
 *  In screenshot mode the animation freezes with every link lit and the burst shown,
 *  so the still frame still tells the whole story. */
function renderDemoChain() {
  const words = ['EMBER', 'RIVER', 'ROCKET', 'TEMPLE'];
  const chain = words.map((w, i) =>
    `${i ? '<span class="arrow demo-arrow">→</span>' : ''}<span class="demo-word" style="--i:${i}">${wordTiles(w, 1, true)}</span>`).join('');
  return `<div class="demo-chain" aria-label="Example chain: EMBER, RIVER, ROCKET, TEMPLE">
    ${chain}
    <span class="demo-burst">+86 · COMBO UP: HOT!</span>
  </div>`;
}

function renderTitle(state) {
  const difficulty = difficultyById(state.difficultyId);
  const dictionarySize = `${(Math.floor(WORDS.size / 1000) * 1000).toLocaleString('en-US')}+`;
  const bestLine = state.bestScore > 0
    ? `<p class="best-line">🏆 Your best ${difficulty.label} score: <b>${state.bestScore}</b> — beat it?</p>`
    : `<p class="best-line">No best score yet on ${difficulty.label} — set one this round.</p>`;
  const dailyLine = state.dailyBest > 0
    ? `today's best <b>${state.dailyBest}</b>`
    : 'not played yet today';
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">Chain words. Beat the rust.</p>
  <section class="panel hero">
    ${renderDemoChain()}
    <p class="hero-goal">Every word starts with the <b>glowing letter</b> the last word ended on. Forge the longest chain before time — and the rust — run out.</p>
    <div class="hero-actions">
      <button id="start-btn" type="button">🔥 Start ${difficulty.label} (${difficulty.seconds}s)</button>
      <button id="daily-btn" type="button" class="daily-btn">📅 Today's Forge<span>same first word for everyone · gem ${state.daily.gemLetter} pays double · ${dailyLine}</span></button>
    </div>
    <div class="steps">
      <div class="step"><b>1</b><span>Read the <em>glowing letter</em></span></div>
      <div class="step"><b>2</b><span>Type a word <em>starting with it</em></span></div>
      <div class="step"><b>3</b><span><em>Enter</em> forges it: points + time</span></div>
    </div>
  </section>
  <section class="panel howto">
    <h2>THE TWISTS — READ THE TILES, KNOW THE GAME</h2>
    <div class="twist-strip">
      <div class="twist-card">
        <h3>⛓ THE LINK</h3>
        <div class="twist-demo">${wordTiles('EMBER', 1, true)}<span class="arrow">→</span>${wordTilesHeadLink('RIVER', 1)}</div>
        <p>EMBER ends in glowing <b>R</b>, so the next word starts with <b>R</b>. Stuck? Tap a <b>suggestion chip</b> — real words that fit, right under your input.</p>
      </div>
      <div class="twist-card hot">
        <h3>◆ DOUBLE LINK ×2</h3>
        <div class="twist-demo">${wordTiles('TEMPLE', 2, true)}<span class="arrow">→</span>${wordTilesHeadLink('LEMON', 2)}</div>
        <p>Every <b>5th</b> word takes the last <b>TWO</b> letters for <b>double points</b>. No word fits? It fizzles to one letter.</p>
      </div>
      <div class="twist-card">
        <h3>🔥 COMBO LADDER</h3>
        <div class="twist-demo ladder-demo"><span>Spark</span>→<span>Warm</span>→<span>Hot</span>→<span class="lit">Blazing</span>→<span>Inferno</span></div>
        <p>Clean links climb the ladder: multiplier up to <b>×3.5</b>, and each <b>tier-up</b> pays bonus points + a second. A rejected word drops you back to Spark.</p>
      </div>
      <div class="twist-card">
        <h3>💎 GEM LETTERS</h3>
        <div class="twist-demo">${wordTiles('JAZZ', 0, true)}${wordTiles('QUARTZ', 0, true)}</div>
        <p>Rare letters <b>J K Q V X Z</b> are gems: <b>+8 pts</b> each in a forged word, and every <b>3 gems</b> buy +2s. Long words pay too: 7+ letters <b>+3s</b>, 9+ <b>+4s</b>.</p>
      </div>
      <div class="twist-card rust">
        <h3>☠ THE RUST</h3>
        <div class="twist-demo">${wordTilesRusted('WINDOW', 'W')}</div>
        <p>At your heat's pace one letter <b>rusts away forever</b> — words using it are rejected. The opening is gentle: first rust waits, first slip forgiven.</p>
      </div>
    </div>
    <div class="score-strip"><span>⏱ <b>${difficulty.seconds} seconds</b> on ${difficulty.label}</span><span>⚒ each word <b>+2s</b> (long: +3/+4s)</span><span>🔢 letters × combo (to <b>×3.5</b>)</span><span>💎 gems <b>+8</b></span><span>✗ rejected <b>−2s</b> + combo resets</span></div>
    <p class="dict-line">The forge dictionary accepts <b>${dictionarySize} common English words</b> — plurals, -ing, -ed, -ly and friends included — 3 to 13 letters, never the same word twice. As you type, the forge shows live whether you are <b>on track</b> and glows when a word is ready; a rejected word always says why, and names a word that would work.</p>
    <p class="controls">Controls: type letters or tap the on-screen keyboard · <kbd>Enter</kbd> forge · <kbd>Backspace</kbd> undo · <kbd>Esc</kbd> clear · tap a suggestion chip to fill it · tap the glowing badge to fill the starting letters · Hint reveals a word for ${HINT_COST} pts.</p>
  </section>
  ${renderDifficultyRow(state)}
  ${bestLine}
  <p class="footer-note">CHAINSMITH — an original word game. No network, no install: it runs entirely from these files.</p>`;
}

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** The on-screen keyboard: needed link letters glow, gem letters carry a ◆,
 *  rusted letters corrode and disable. */
function renderKeyboard(state) {
  const prefix = requiredPrefix(state);
  const rows = KEY_ROWS.map((row) => `<div class="krow">${row.split('').map((ch) => {
    const rusted = state.rusted.has(ch);
    const needed = !rusted && state.input.length < prefix.length && prefix[state.input.length] === ch;
    const gem = !rusted && gemLettersOf(ch).length > 0;
    return `<button type="button" class="key${rusted ? ' rusted' : ''}${needed ? ' needed' : ''}${gem ? ' gem-key' : ''}" data-key="${ch}" ${rusted ? 'disabled' : ''}>${ch}${gem ? '<i>◆</i>' : ''}</button>`;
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
  const gems = gemLettersOf(state.input);
  const typed = state.input.split('').map((ch, i) =>
    tile(ch, i < prefix.length ? 'link' : gems.includes(ch) ? 'gem' : '')).join('');
  const empties = Array.from({ length: Math.max(0, prefix.length - state.input.length) },
    (_, i) => `<span class="tile empty${!state.input && i === 0 ? ' caret' : ''}">${!state.input && i === 0 ? '▏' : '·'}</span>`).join('');
  const caret = state.input ? '<span class="tile empty caret">▏</span>' : '';
  return `<span class="tiles input-tiles${state.shake ? ' shake' : ''}">${typed}${empties}${caret}</span>`;
}

/** The floating score popup beside the input: points, time bought, and — when the
 *  word climbed the ladder — the tier name in a burst. Replays on every forged word. */
function renderScorePopup(state) {
  const gain = state.lastGain;
  if (!gain) return '';
  const tierBurst = gain.tierUp ? `<span class="tier-burst">COMBO UP: ${esc(gain.tierName)}!</span>` : '';
  const gemNote = gain.gems.length ? `<span class="popup-gems">💎 ${gain.gems.join(' ')}</span>` : '';
  return `<span class="score-popup${gain.doubled ? ' double' : ''}" data-seq="${gain.seq}">
    <span class="popup-points">+${gain.points}${gain.doubled ? ' ×2' : ''}</span>
    <span class="popup-time">+${gain.timeGain}s</span>${gemNote}${tierBurst}
  </span>`;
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

/** Novice suggestion chips: real legal words, one tap fills the input. Shown while
 *  the player finds their feet; once rolling, a single line says so. */
function renderChips(state) {
  if (!chipsVisible(state)) {
    return '<p class="chips-line rolling">🔥 You are rolling — no training wheels. The forge trusts you.</p>';
  }
  if (!state.chips.length) return '<p class="chips-line">&nbsp;</p>';
  const chips = state.chips.map((w) => {
    const gems = gemLettersOf(w);
    return `<button type="button" class="chip" data-chip="${esc(w)}">${esc(w)}${gems.length ? ' 💎' : ''}${w.length >= 8 ? ' <span class="chip-tag">long · +time</span>' : ''}</button>`;
  }).join('');
  return `<p class="chips-line">Stuck? Tap a word that fits: ${chips}</p>`;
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

/** The combo ladder strip: tier name, multiplier, and progress to the next tier. */
function renderLadder(state) {
  const { tier, next } = comboTier(state);
  const mult = chainMultiplier(state);
  if (!next) {
    return `<div class="ladder top"><span class="ladder-name">🔥 ${tier.name}</span><span class="ladder-mult">×${mult.toFixed(2).replace(/0$/, '')}</span><span class="ladder-next">top of the ladder — hold it!</span></div>`;
  }
  const span = next.streak - tier.streak;
  const done = state.cleanStreak - tier.streak;
  const pct = Math.round((done / span) * 100);
  return `<div class="ladder"><span class="ladder-name">${tier.name}</span><span class="ladder-mult">×${mult.toFixed(2).replace(/0$/, '')}</span><span class="ladder-bar"><span style="width:${pct}%"></span></span><span class="ladder-next">${next.streak - state.cleanStreak} clean to ${next.name} (+15, +1s)</span></div>`;
}

function renderPlay(state) {
  const prefix = requiredPrefix(state);
  const doubled = isDoubleLinkActive(state);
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
  const modeLabel = state.mode === 'daily'
    ? `📅 Daily ${state.daily.dateKey} · gem ${state.dailyGem} ×2`
    : `${difficultyById(state.difficultyId).label} heat`;
  const history = state.history.length
    ? `<ol>${[...state.history].reverse().slice(0, 9).map((h) =>
      `<li><span>${esc(h.word)}${h.doubled ? ' <span class="dbl">double link</span>' : ''}${h.gems.length ? ` <span class="gem-tag">💎${h.gems.join('')}</span>` : ''}</span><span class="pts">+${h.points}</span></li>`).join('')}</ol>`
    : '<p class="none">No words forged yet — your chain starts now.</p>';
  return `
  <div class="hud">
    <div class="stat score-stat"><div class="label">SCORE</div><div class="value">${state.score}</div><div class="sub">${state.mode === 'daily' ? (state.dailyBest > 0 ? `today's best ${state.dailyBest}` : 'first daily today') : state.bestScore > 0 ? `best ${state.bestScore}` : 'no best yet'}</div></div>
    <div class="stat"><div class="label">TIME</div><div class="value" id="time-value">${Math.ceil(state.timeLeft)}s</div><div class="sub">+2s per word · long +3/+4s</div></div>
    <div class="stat"><div class="label">CHAIN</div><div class="value">${state.history.length}</div><div class="sub">words forged</div></div>
    <div class="stat"><div class="label">GEMS 💎</div><div class="value">${state.gemsCollected}</div><div class="sub">${3 - (state.gemsCollected % 3)} to +2s</div></div>
    <div class="stat"><div class="label">HINTS</div><div class="value">${state.hintsLeft}</div><div class="sub">${HINT_COST} pts each</div></div>
  </div>
  <div class="timebar${state.timeLeft <= 12 ? ' low' : ''}"><div class="fill" id="time-fill" style="width:${timePct}%"></div></div>
  ${renderLadder(state)}
  <div class="play-grid">
    <section class="panel">
      <div class="forge-row"><span class="who">CURRENT WORD — THE NEXT WORD MUST START WITH ITS GLOWING END · ${esc(modeLabel)}</span>
        <span class="prompt-word">${wordTiles(state.currentWord, prefix.length)}
        <button type="button" class="need-badge${doubled ? ' double' : ''}" id="fill-prefix-btn" title="Fill in the starting letters">${badge} ⤵</button></span>
        ${renderDoublePips(state)}
      </div>
      <div class="forge-row input-row"><span class="who">YOUR WORD — TYPE, TAP THE KEYS, OR TAP A CHIP</span>${renderInputTiles(state)}${renderScorePopup(state)}</div>
      ${renderViability(state)}
      ${renderChips(state)}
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

/** The score-composition bar: one stacked strip showing where every point came from. */
function renderComposition(state) {
  const stats = roundStats(state);
  const parts = [
    { label: 'Letters', value: stats.letterPoints, cls: 'comp-letters' },
    { label: 'Combo uplift', value: stats.upliftPoints, cls: 'comp-combo' },
    { label: 'Double links', value: stats.doublePoints, cls: 'comp-double' },
    { label: 'Gems', value: stats.gemPoints, cls: 'comp-gems' },
    { label: 'Long words', value: stats.lengthPoints, cls: 'comp-long' },
    { label: 'Tier-ups', value: stats.tierPoints, cls: 'comp-tier' },
  ].filter((p) => p.value > 0);
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  if (!total) return '';
  const bar = parts.map((p) =>
    `<span class="comp-seg ${p.cls}" style="width:${Math.max(3, (p.value / total) * 100)}%" title="${p.label}: ${p.value}"></span>`).join('');
  const legend = parts.map((p) =>
    `<span class="comp-key"><i class="comp-swatch ${p.cls}"></i>${p.label} <b>${p.value}</b></span>`).join('');
  return `<div class="composition"><div class="comp-bar">${bar}</div><div class="comp-legend">${legend}</div></div>`;
}

function renderEnd(state) {
  const stats = roundStats(state);
  const recap = state.history.length
    ? state.history.map((h, i) =>
      `${i ? '<span class="sep"> → </span>' : ''}<span class="w">${esc(h.word)} <b>+${h.points}</b>${h.gems.length ? ' 💎' : ''}</span>`).join('')
    : '<span class="sep">No words were forged this round.</span>';
  const newBest = stats.isNewBest
    ? `<div class="new-best">🏆 NEW BEST ${esc(stats.difficultyLabel).toUpperCase()} SCORE!</div>` : '';
  return `
  <h1 class="logo">CHAINSMITH</h1>
  <p class="tagline">The forge cools. Here is the chain you smithed.</p>
  <section class="panel result-card">
    <div class="end-score">
      <div class="big">${state.score}</div>
      <div class="rank">${esc(rankTitle(state.score))}</div>
      ${newBest}
    </div>
    ${renderComposition(state)}
    <div class="end-stats">
      <div class="stat"><div class="label">WORDS FORGED</div><div class="value">${stats.wordsForged}</div></div>
      <div class="stat"><div class="label">LETTER POINTS</div><div class="value">${stats.letterPoints}</div></div>
      <div class="stat"><div class="label">COMBO PEAK</div><div class="value">${esc(stats.bestTier)} ${stats.bestMultiplier}</div></div>
      <div class="stat"><div class="label">DOUBLE LINKS</div><div class="value">${stats.doubleLinks}</div></div>
      <div class="stat"><div class="label">GEMS 💎</div><div class="value">${stats.gemsCollected}</div></div>
      <div class="stat"><div class="label">LONGEST CHAIN</div><div class="value">${stats.longestChain}</div></div>
      <div class="stat"><div class="label">BEST WORD</div><div class="value">${esc(stats.bestWord)}</div></div>
      <div class="stat"><div class="label">LONGEST WORD</div><div class="value">${esc(stats.longestWord)}</div></div>
      <div class="stat"><div class="label">BEST ${esc(stats.difficultyLabel).toUpperCase()} SCORE</div><div class="value">${stats.bestScore}</div></div>
    </div>
    <p class="breakdown-line">How it added up: <b>${stats.letterPoints}</b> raw letter points, lifted <b>+${stats.upliftPoints}</b> by the combo ladder (peak <b>${esc(stats.bestTier)} ${stats.bestMultiplier}</b>, best streak ${stats.bestStreak}), <b>+${stats.doublePoints}</b> from ${stats.doubleLinks} double link${stats.doubleLinks === 1 ? '' : 's'}, <b>+${stats.gemPoints}</b> from ${stats.gemsCollected} gem${stats.gemsCollected === 1 ? '' : 's'}, <b>+${stats.lengthPoints}</b> long-word bonuses, <b>+${stats.tierPoints}</b> tier-ups. ${stats.rustedCount} letter${stats.rustedCount === 1 ? '' : 's'} rusted away along the way.</p>
    <h3 class="recap-title">YOUR CHAIN</h3>
    <p class="chain-recap">${recap}</p>
    <div class="share-box">
      <p class="share-line">${esc(shareLine(state))}</p>
      <button type="button" class="ghost" id="copy-btn">${state.copied ? '✓ Copied — share your chain!' : '📋 Copy result to share'}</button>
    </div>
    ${renderDifficultyRow(state)}
    <div class="start-row end-actions">
      <button id="again-btn" type="button">🔥 Forge Again</button>
      <button id="daily-btn" type="button" class="daily-btn">📅 Today's Forge</button>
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
