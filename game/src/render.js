// Drawing the table. Every screen — title, duel, win, loss — is real DOM
// built from match state, so a screenshot is the game itself, never a mock.

import { SUITS, cardTitle } from './cards.js';
import { LANE_NAMES, lanePower, pairBonus } from './state.js';
import { describeIntent } from './opponent.js';
import { isMuted } from './audio.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function energyPips(side) {
  const wrap = el('span', 'pips');
  wrap.title = `${side.energy} of ${side.maxEnergy} energy`;
  for (let i = 0; i < side.maxEnergy; i++) {
    wrap.append(el('span', i < side.energy ? 'pip lit' : 'pip'));
  }
  return wrap;
}

function keeperBar(state, sideName, displayName) {
  const side = state[sideName];
  const bar = el('div', `keeper ${sideName}${state.shake === sideName ? ' shaken' : ''}`);
  const face = el('div', 'keeper-face', sideName === 'player' ? '☾' : '☀');
  const names = el('div', 'keeper-names');
  names.append(el('strong', '', displayName));
  names.append(el('span', 'keeper-sub', `Lanterns lit ${side.lit} · Deck ${side.deck.length} · Discard ${side.discard.length}`));
  const life = el('div', 'life');
  life.append(el('span', 'life-heart', '♥'));
  life.append(el('span', 'life-num', String(Math.max(0, side.life))));
  life.append(el('span', 'life-label', 'LIFE'));
  const meter = el('div', 'life-meter');
  const fill = el('div', 'life-fill');
  fill.style.width = `${Math.max(0, Math.min(100, (side.life / 24) * 100))}%`;
  meter.append(fill);
  bar.append(face, names, energyPips(side), meter, life);
  return bar;
}

// One card face. Cost top-left in a coin, power bottom-right in a shield,
// the suit shape huge in the middle: readable before any word is.
export function cardFace(card, options = {}) {
  const suit = SUITS[card.suit];
  const node = el('div', `card suit-${card.suit}${options.mini ? ' mini' : ''}${options.selected ? ' selected' : ''}${options.affordable === false ? ' dimmed' : ''}${options.intent ? ' intent-card' : ''}`);
  node.style.setProperty('--suit', suit.colour);
  node.style.setProperty('--suit-deep', suit.deep);
  node.title = cardTitle(card);
  if (options.handIndex !== undefined) node.dataset.handIndex = String(options.handIndex);
  const top = el('div', 'card-top');
  top.append(el('span', 'cost-coin', String(card.cost)));
  top.append(el('span', 'card-suit-name', `${suit.shape} ${suit.label}`));
  const art = el('div', 'card-art');
  art.append(el('span', 'card-shape', suit.shape));
  art.append(el('span', 'card-glow', suit.shape));
  const name = el('div', 'card-name', card.name);
  const bottom = el('div', 'card-bottom');
  const shown = options.shownPower ?? card.hp + card.bonus;
  bottom.append(el('span', 'card-note', card.bonus ? `chain +${card.bonus}` : options.note || ''));
  const power = el('span', 'power-shield', String(shown));
  power.title = `Power ${shown}`;
  bottom.append(power);
  node.append(top, art, name, bottom);
  return node;
}

function emptySlot(label, laneIndex, clickable) {
  const slot = el('div', `slot empty${clickable ? ' playable' : ''}`);
  slot.dataset.lane = String(laneIndex);
  slot.append(el('span', 'slot-lantern', '◇'));
  slot.append(el('span', 'slot-label', label));
  return slot;
}

function laneColumn(state, laneIndex) {
  const column = el('div', 'lane');
  const rivalCard = state.rival.lanes[laneIndex];
  const playerCard = state.player.lanes[laneIndex];
  const intentHere = state.intent && state.intent.lane === laneIndex && !rivalCard;

  const rivalSlot = rivalCard
    ? cardFace(rivalCard, { shownPower: lanePower(state, 'rival', laneIndex), note: pairBonus(state.rival, laneIndex) ? 'pair +1' : '' })
    : emptySlot(intentHere ? `Wren aims here` : 'Wren', laneIndex, false);
  if (intentHere) rivalSlot.classList.add('aimed');

  const myPower = lanePower(state, 'player', laneIndex);
  const theirPower = lanePower(state, 'rival', laneIndex);
  const verdict = el('div', 'lane-verdict');
  verdict.append(el('span', theirPower > myPower ? 'verdict-num ahead-rival' : 'verdict-num', String(theirPower)));
  verdict.append(el('span', 'verdict-vs', LANE_NAMES[laneIndex].replace(' Lantern', '')));
  verdict.append(el('span', myPower > theirPower ? 'verdict-num ahead-player' : 'verdict-num', String(myPower)));

  const playerSlot = playerCard
    ? cardFace(playerCard, { shownPower: myPower, note: pairBonus(state.player, laneIndex) ? 'pair +1' : '' })
    : emptySlot(state.selected !== null ? 'Play here ↓' : 'Your lane', laneIndex, state.selected !== null);
  playerSlot.dataset.lane = String(laneIndex);
  column.append(rivalSlot, verdict, playerSlot);
  return column;
}

function rivalHandRow(state) {
  const row = el('div', 'rival-hand');
  row.append(el('span', 'hand-label', `Wren's hand (${state.rival.hand.length})`));
  state.rival.hand.slice(0, 7).forEach((card) => {
    const isIntent = state.intent && state.intent.card === card;
    row.append(cardFace(card, { mini: true, intent: isIntent }));
  });
  return row;
}

function playerHandRow(state) {
  const row = el('div', 'player-hand');
  state.player.hand.forEach((card, index) => {
    const node = cardFace(card, {
      handIndex: index,
      selected: state.selected === index,
      affordable: card.cost <= state.player.energy,
      note: `${index + 1}`,
    });
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', cardTitle(card));
    row.append(node);
  });
  if (!state.player.hand.length) row.append(el('p', 'empty-hand', 'Hand empty — end the turn to draw.'));
  return row;
}

function sidePanel(state) {
  const panel = el('aside', 'panel');
  panel.append(el('h2', '', 'How lanterns clash'));
  const rules = el('ul', 'rules');
  [
    '▲ Ember > ◆ Leaf > ● Tide > ▲ · ★ Star +1 vs all.',
    'Lane winner deals the power difference as damage.',
    'Chain two of a suit in a turn: +2. Pair in lanes: +1 each.',
    'Keys 1–7 pick · Q W E lane · D trade · Enter clash.',
  ].forEach((line) => rules.append(el('li', '', line)));
  panel.append(rules);
  const intent = el('div', 'intent-box');
  intent.append(el('strong', '', 'Rival intent'));
  intent.append(el('p', '', describeIntent(state)));
  panel.append(intent);
  const log = el('div', 'log');
  state.log.slice(0, 2).forEach((line) => log.append(el('p', '', line)));
  panel.append(log);
  return panel;
}

function actionBar(state) {
  const bar = el('div', 'actions');
  const end = el('button', 'btn primary', 'End turn & clash ⏎');
  end.id = 'end-turn';
  const swap = el('button', 'btn', state.swappedThisTurn ? 'Traded ✓' : 'Trade selected (D)');
  swap.id = 'swap-card';
  swap.disabled = state.swappedThisTurn || state.selected === null;
  const fresh = el('button', 'btn', 'New duel (N)');
  fresh.id = 'new-duel';
  const mute = el('button', 'btn quiet', isMuted() ? 'Sound off' : 'Sound on');
  mute.id = 'mute';
  const status = el('span', 'turn-status',
    state.screen === 'table'
      ? `Round ${state.round} · Energy ${state.player.energy}/${state.player.maxEnergy}${state.chain ? ` · Chain x${state.chain + 1}` : ''}`
      : '');
  bar.append(end, swap, fresh, mute, status);
  return bar;
}

function confettiLayer() {
  const layer = el('div', 'confetti');
  const colours = ['#ff7a45', '#3ec6e0', '#7ed957', '#ffd94d', '#ff8fb2'];
  for (let i = 0; i < 70; i++) {
    const piece = el('span', 'confetti-piece');
    piece.style.left = `${(i * 37) % 100}%`;
    piece.style.top = `${(i * 53) % 92}%`;
    piece.style.background = colours[i % colours.length];
    piece.style.animationDelay = `${(i % 14) * 0.16}s`;
    piece.style.animationDuration = `${2.4 + (i % 5) * 0.35}s`;
    layer.append(piece);
  }
  return layer;
}

function overlayScreen(state) {
  if (state.screen === 'table') return null;
  const veil = el('div', `veil ${state.screen}`);
  const card = el('div', 'veil-card');
  if (state.screen === 'title') {
    card.append(el('div', 'veil-suits', '▲ ● ◆ ★'));
    card.append(el('h1', '', 'Lantern Duels'));
    card.append(el('p', 'veil-lede', 'A card duel by lantern light. Out-play Wren across three lanes: chain suits, read her declared intent, and dim her 24 life before she dims yours.'));
    const suits = el('div', 'veil-legend');
    Object.values(SUITS).forEach((suit) => {
      const chip = el('span', 'legend-chip', `${suit.shape} ${suit.label}`);
      chip.style.setProperty('--suit', suit.colour);
      suits.append(chip);
    });
    card.append(suits);
    const start = el('button', 'btn primary big', 'Light the lanterns — start duel');
    start.id = 'start-duel';
    card.append(start);
    card.append(el('p', 'veil-keys', 'Mouse or keys: 1–7 pick · Q W E lane · D trade · Enter end turn'));
  } else if (state.screen === 'win') {
    veil.append(confettiLayer());
    card.append(el('div', 'veil-suits', '★ ▲ ● ◆ ★'));
    card.append(el('h1', '', 'You win — every lantern lit'));
    card.append(el('p', 'veil-lede', `Wren's light gutters out in round ${state.round}. You finish on ${Math.max(0, state.player.life)} life, ${state.player.lit} lanterns lit to her ${state.rival.lit}.`));
    const again = el('button', 'btn primary big', 'Duel again (N)');
    again.id = 'start-duel';
    card.append(again);
  } else {
    card.append(el('div', 'veil-suits dim', '◇ ◇ ◇'));
    card.append(el('h1', '', 'You lose — the dark wins'));
    card.append(el('p', 'veil-lede', `Your last lantern goes out in round ${state.round}. Wren keeps ${Math.max(0, state.rival.life)} life and lit ${state.rival.lit} lanterns to your ${state.player.lit}. Chain suits earlier, and counter her intent lane.`));
    const again = el('button', 'btn primary big', 'Relight and retry (N)');
    again.id = 'start-duel';
    card.append(again);
  }
  veil.append(card);
  return veil;
}

export function renderTable(root, state) {
  root.replaceChildren();
  const table = el('main', 'table');
  const head = el('header', 'masthead');
  head.append(el('h1', 'game-title', '▲ Lantern Duels ★'));
  head.append(el('span', 'round-badge', `Round ${state.round}`));
  table.append(head);
  table.append(keeperBar(state, 'rival', 'Wren, rival keeper'));
  table.append(rivalHandRow(state));
  const middle = el('div', 'middle');
  const lanes = el('div', 'lanes');
  for (let lane = 0; lane < 3; lane++) lanes.append(laneColumn(state, lane));
  middle.append(lanes, sidePanel(state));
  table.append(middle);
  table.append(keeperBar(state, 'player', 'You, lantern keeper'));
  table.append(playerHandRow(state));
  table.append(actionBar(state));
  root.append(table);
  const veil = overlayScreen(state);
  if (veil) root.append(veil);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `Round ${state.round}. Your life ${state.player.life}, Wren's life ${state.rival.life}. ${describeIntent(state)}`;
  }
}
