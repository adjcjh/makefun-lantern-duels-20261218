// Mouse and keyboard play. Click a card, click a lane; or 1-7 then Q/W/E.
// Enter ends the turn: Wren plays her intent, lanes clash, a new round dawns.

import { playCard, resolveClashes, startPlayerTurn, swapSelectedCard, note } from './state.js';
import { takeRivalTurn, planIntent } from './opponent.js';
import { playSelectSound, playCardSound, playChainSound, playClashSound, playWinSound, playLossSound, toggleMuted } from './audio.js';

export function createController(state, redraw, restart) {
  function selectCard(index) {
    if (state.screen !== 'table') return;
    const card = state.player.hand[index];
    if (!card) return;
    if (card.cost > state.player.energy) {
      note(state, `${card.name} costs ${card.cost} — only ${state.player.energy} energy left.`);
    } else {
      state.selected = state.selected === index ? null : index;
      playSelectSound();
    }
    redraw();
  }

  function playSelectedToLane(laneIndex) {
    if (state.screen !== 'table' || state.selected === null) return;
    const card = state.player.hand[state.selected];
    const chaining = card && state.lastSuitPlayed === card.suit;
    if (playCard(state, 'player', state.selected, laneIndex)) {
      note(state, `You play ${card.name} to lane ${laneIndex + 1}.`);
      state.selected = null;
      if (chaining) playChainSound(); else playCardSound();
      planIntent(state);
    } else {
      note(state, 'That lane is taken, or the card costs too much.');
    }
    redraw();
  }

  function endTurn() {
    if (state.screen !== 'table') return;
    state.selected = null;
    takeRivalTurn(state);
    resolveClashes(state);
    playClashSound();
    if (state.winner === 'player') playWinSound();
    else if (state.winner === 'rival') playLossSound();
    else {
      startPlayerTurn(state);
      planIntent(state);
    }
    redraw();
    window.setTimeout(() => { state.shake = null; }, 700);
  }

  function startDuel() {
    state.screen = 'table';
    planIntent(state);
    playCardSound();
    redraw();
  }

  function onClick(event) {
    const target = event.target;
    if (target.id === 'start-duel') return startDuel();
    if (target.id === 'end-turn') return endTurn();
    if (target.id === 'new-duel') return restart();
    if (target.id === 'mute') { toggleMuted(); return redraw(); }
    if (target.id === 'swap-card') {
      if (swapSelectedCard(state)) playSelectSound();
      return redraw();
    }
    const cardNode = target.closest('[data-hand-index]');
    if (cardNode) return selectCard(Number(cardNode.dataset.handIndex));
    const laneNode = target.closest('[data-lane]');
    if (laneNode) return playSelectedToLane(Number(laneNode.dataset.lane));
  }

  function onKey(event) {
    const key = event.key.toLowerCase();
    if (key === 'n') return restart();
    if (state.screen !== 'table') {
      if (key === 'enter' || key === ' ') startDuel();
      return;
    }
    if (/^[1-7]$/.test(key)) return selectCard(Number(key) - 1);
    const laneKeys = { q: 0, w: 1, e: 2 };
    if (key in laneKeys) return playSelectedToLane(laneKeys[key]);
    if (key === 'enter') return endTurn();
    if (key === 'd') {
      if (swapSelectedCard(state)) playSelectSound();
      return redraw();
    }
    if (key === 'escape') { state.selected = null; return redraw(); }
  }

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  return { selectCard, playSelectedToLane, endTurn, startDuel };
}
