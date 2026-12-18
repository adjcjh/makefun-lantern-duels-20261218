// Match state and the rules that move it: turns, energy, lanes, combos,
// lane clashes and the win/loss check. Rendering and input live elsewhere.

import { buildDeck, shuffle, effectivePower, SUITS } from './cards.js';

export const LANE_NAMES = ['West Lantern', 'Centre Lantern', 'East Lantern'];
export const START_LIFE = 24;

function freshSide(deck) {
  return {
    life: START_LIFE,
    energy: 4,
    maxEnergy: 4,
    hand: deck.splice(0, 5),
    deck,
    discard: [],
    lanes: [null, null, null],
    lit: 0,
  };
}

export function newMatch(seed = Math.random) {
  const state = {
    screen: 'title',
    round: 1,
    turn: 'player',
    player: freshSide(shuffle(buildDeck(), seed)),
    rival: freshSide(shuffle(buildDeck(), seed)),
    selected: null,
    lastSuitPlayed: null,
    chain: 0,
    swappedThisTurn: false,
    intent: null,
    log: ['Light all three lanterns. First to dim the rival wins.'],
    shake: null,
    winner: null,
  };
  return state;
}

export function note(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 4);
}

export function drawCards(side, count) {
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      side.deck = shuffle(side.discard, Math.random);
      side.discard = [];
    }
    if (side.deck.length && side.hand.length < 7) side.hand.push(side.deck.pop());
  }
}

// Playing a card: pay its cost, drop it in a free lane, and reward suit
// chains — a second card of the suit you just played burns brighter.
export function playCard(state, sideName, handIndex, laneIndex) {
  const side = state[sideName];
  const card = side.hand[handIndex];
  if (!card || side.lanes[laneIndex] || card.cost > side.energy) return false;
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  if (sideName === 'player' && state.lastSuitPlayed === card.suit) {
    state.chain += 1;
    card.bonus += 2;
    note(state, `Suit chain x${state.chain + 1}: ${card.name} gains +2 power.`);
  } else if (sideName === 'player') {
    state.chain = 0;
  }
  if (sideName === 'player') state.lastSuitPlayed = card.suit;
  side.lanes[laneIndex] = card;
  return true;
}

// A pair already on the table — two of your lane cards sharing a suit —
// each hold the other's light, +1 while both stand.
export function pairBonus(side, laneIndex) {
  const card = side.lanes[laneIndex];
  if (!card) return 0;
  const partner = side.lanes.some((other, i) => i !== laneIndex && other && other.suit === card.suit);
  return partner ? 1 : 0;
}

export function lanePower(state, sideName, laneIndex) {
  const foeName = sideName === 'player' ? 'rival' : 'player';
  const card = state[sideName].lanes[laneIndex];
  if (!card) return 0;
  return effectivePower(card, state[foeName].lanes[laneIndex]) + pairBonus(state[sideName], laneIndex);
}

// Every lane clashes at once. The stronger card deals the difference to the
// losing keeper's life; both cards take the other's power as wear.
export function resolveClashes(state) {
  const events = [];
  for (let lane = 0; lane < 3; lane++) {
    const mine = state.player.lanes[lane];
    const theirs = state.rival.lanes[lane];
    if (!mine && !theirs) continue;
    const myPower = lanePower(state, 'player', lane);
    const theirPower = lanePower(state, 'rival', lane);
    if (myPower > theirPower) {
      const hit = myPower - theirPower;
      state.rival.life -= hit;
      state.player.lit += hit;
      events.push(`${LANE_NAMES[lane]}: your ${mine.name} deals ${hit}.`);
      state.shake = 'rival';
    } else if (theirPower > myPower) {
      const hit = theirPower - myPower;
      state.player.life -= hit;
      state.rival.lit += hit;
      events.push(`${LANE_NAMES[lane]}: ${theirs.name} deals ${hit} to you.`);
      state.shake = 'player';
    } else {
      events.push(`${LANE_NAMES[lane]}: dead even, no light spills.`);
    }
    if (mine) mine.hp -= theirPower;
    if (theirs) theirs.hp -= myPower;
    for (const sideName of ['player', 'rival']) {
      const card = state[sideName].lanes[lane];
      if (card && card.hp <= 0) {
        state[sideName].discard.push(card);
        state[sideName].lanes[lane] = null;
        events.push(`${card.name} gutters out.`);
      }
    }
  }
  events.slice(0, 3).forEach((line) => note(state, line));
  checkMatchEnd(state);
  return events;
}

export function checkMatchEnd(state) {
  if (state.rival.life <= 0 && state.player.life > 0) state.winner = 'player';
  else if (state.player.life <= 0 && state.rival.life > 0) state.winner = 'rival';
  else if (state.player.life <= 0 && state.rival.life <= 0) {
    state.winner = state.player.lit >= state.rival.lit ? 'player' : 'rival';
  }
  if (state.winner) state.screen = state.winner === 'player' ? 'win' : 'loss';
  return state.winner;
}

export function startPlayerTurn(state) {
  state.round += 1;
  state.turn = 'player';
  state.lastSuitPlayed = null;
  state.chain = 0;
  state.swappedThisTurn = false;
  state.selected = null;
  state.player.maxEnergy = Math.min(6, 3 + Math.ceil(state.round / 2));
  state.player.energy = state.player.maxEnergy;
  drawCards(state.player, 1);
  note(state, `Round ${state.round}: your lanterns refill to ${state.player.energy} energy.`);
}

// Trading a card away: discard the selected card, draw a fresh one, once.
export function swapSelectedCard(state) {
  if (state.swappedThisTurn || state.selected === null) return false;
  const [gone] = state.player.hand.splice(state.selected, 1);
  if (!gone) return false;
  state.player.discard.push(gone);
  state.selected = null;
  state.swappedThisTurn = true;
  drawCards(state.player, 1);
  note(state, `You trade ${gone.name} for a fresh draw.`);
  return true;
}

export function suitLabel(suitKey) {
  const suit = SUITS[suitKey];
  return `${suit.shape} ${suit.label}`;
}
