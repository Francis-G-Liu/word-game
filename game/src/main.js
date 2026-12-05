// main.js — CHAINSMITH's boot: read ?shot=/?seed=, stage or start the game, run the clock.
// Normal play: title screen, then a requestAnimationFrame loop ticks the round timer.
// Shot mode (?shot=play|start|opening|end): a frozen staged state is rendered once.

import { createGame, tick } from './state.js';
import { render, renderClock } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') ?? '', 10) || 1;
const shot = params.get('shot');

if (shot) {
  // Shot mode freezes every animation (score popup mid-pop, caret pulse, demo chain)
  // so the same seed always photographs byte-for-byte identically.
  document.body.classList.add('shot-mode');
  render(stageShot(shot, seed), root);
} else {
  const state = createGame(seed);
  const rerender = () => render(state, root);
  attachInput(state, root, rerender);
  rerender();

  let last = performance.now();
  let lastPhase = state.phase;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (state.phase === 'play') {
      const rustedBefore = state.rusted.size;
      const sparkBefore = state.sparkWord;
      tick(state, dt);
      if (state.phase !== 'play' || state.rusted.size !== rustedBefore || state.sparkWord !== sparkBefore) rerender();
      else renderClock(state, root);
    }
    if (state.phase !== lastPhase) { lastPhase = state.phase; rerender(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
