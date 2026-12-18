// The rival keeper, Wren. Her intent is always on the table — the card she
// means to play next and the lane she means to take — so every turn is a
// counter-pick, never a guess. She prefers winning a lane outright, then
// blocking your strongest lane, then simply playing her heaviest card.

import { playCard, drawCards, note, LANE_NAMES } from './state.js';
import { suitEdge } from './cards.js';

function scoreMove(state, card, laneIndex) {
  const foe = state.player.lanes[laneIndex];
  let score = card.power * 2 - card.cost;
  if (foe) {
    score += suitEdge(card.suit, foe.suit) * 3;
    if (card.power + suitEdge(card.suit, foe.suit) > foe.hp + foe.bonus) score += 14;
    if (foe.hp + foe.bonus >= 6) score += 5;
  } else {
    score += 6;
  }
  const partner = state.rival.lanes.some((other) => other && other.suit === card.suit);
  if (partner) score += 4;
  return score;
}

export function planIntent(state) {
  let best = null;
  state.rival.hand.forEach((card, handIndex) => {
    if (card.cost > state.rival.energy) return;
    for (let lane = 0; lane < 3; lane++) {
      if (state.rival.lanes[lane]) continue;
      const score = scoreMove(state, card, lane);
      if (!best || score > best.score) best = { handIndex, lane, score, card };
    }
  });
  state.intent = best
    ? { card: best.card, lane: best.lane, handIndex: best.handIndex }
    : null;
  return state.intent;
}

export function describeIntent(state) {
  if (!state.intent) return 'Wren has no play — her lanterns are spent.';
  const { card, lane } = state.intent;
  return `Wren intends ${card.name} (${card.power}) into the ${LANE_NAMES[lane]}.`;
}

// Wren plays her declared intent first, then spends leftover energy on any
// further card that fits a free lane, cheapest chain first.
export function takeRivalTurn(state) {
  state.turn = 'rival';
  // Wren plays second and sees your lanes, so she burns one less energy:
  // reading her intent and countering it should be enough to win.
  state.rival.maxEnergy = Math.max(3, Math.min(6, 3 + Math.ceil(state.round / 2)) - 1);
  state.rival.energy = state.rival.maxEnergy;
  drawCards(state.rival, 1);
  const plan = planIntent(state);
  if (plan) {
    const index = state.rival.hand.indexOf(plan.card);
    if (index >= 0 && playCard(state, 'rival', index, plan.lane)) {
      note(state, `Wren plays ${plan.card.name} to the ${LANE_NAMES[plan.lane]}.`);
    }
  }
  let guard = 0;
  while (guard++ < 4) {
    const extra = planIntent(state);
    if (!extra) break;
    const index = state.rival.hand.indexOf(extra.card);
    if (index < 0 || !playCard(state, 'rival', index, extra.lane)) break;
    note(state, `Wren adds ${extra.card.name} to the ${LANE_NAMES[extra.lane]}.`);
  }
  planIntent(state);
}
