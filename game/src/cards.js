// The four lantern suits and the deck built from them. A suit is told apart
// by colour and by shape, so a card reads at thumbnail size without its text.

export const SUITS = {
  ember: { key: 'ember', label: 'Ember', shape: '▲', colour: '#ff7a45', deep: '#7a2c12', beats: 'leaf' },
  tide: { key: 'tide', label: 'Tide', shape: '●', colour: '#3ec6e0', deep: '#0d4a63', beats: 'ember' },
  leaf: { key: 'leaf', label: 'Leaf', shape: '◆', colour: '#7ed957', deep: '#245c1a', beats: 'tide' },
  star: { key: 'star', label: 'Star', shape: '★', colour: '#ffd94d', deep: '#6e5410', beats: null },
};

const NAMES = {
  ember: ['Cinder Imp', 'Forge Sprite', 'Coal Hound', 'Ash Dancer', 'Kiln Giant', 'Spark Fox'],
  tide: ['Pond Sprite', 'Reed Singer', 'Mist Eel', 'Harbour Seal', 'Deep Lantern', 'Rain Herald'],
  leaf: ['Moss Cub', 'Fern Archer', 'Bramble Boar', 'Willow Sage', 'Thorn Stag', 'Grove Keeper'],
  star: ['Dawn Moth', 'Comet Cat', 'Moon Baker', 'Orbit Owl', 'Nova Child', 'Eclipse Warden'],
};

// Power climbs with cost, with one cheap trick and one heavy finisher per suit.
const LADDER = [
  { cost: 1, power: 2 },
  { cost: 1, power: 3 },
  { cost: 2, power: 4 },
  { cost: 2, power: 5 },
  { cost: 3, power: 7 },
  { cost: 4, power: 9 },
];

let nextId = 1;

export function makeCard(suitKey, rung) {
  const step = LADDER[rung % LADDER.length];
  return {
    id: nextId++,
    suit: suitKey,
    name: NAMES[suitKey][rung % NAMES[suitKey].length],
    cost: step.cost,
    power: step.power,
    hp: step.power,
    bonus: 0,
  };
}

export function buildDeck() {
  const deck = [];
  for (const suitKey of Object.keys(SUITS)) {
    for (let rung = 0; rung < LADDER.length; rung++) deck.push(makeCard(suitKey, rung));
    deck.push(makeCard(suitKey, 1));
    deck.push(makeCard(suitKey, 3));
  }
  return deck;
}

export function shuffle(deck, random) {
  const cards = deck.slice();
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// Star is wild: it edges every suit by one. The other three form a cycle.
export function suitEdge(attackerSuit, defenderSuit) {
  if (attackerSuit === defenderSuit) return 0;
  if (attackerSuit === 'star') return 1;
  if (defenderSuit === 'star') return -1;
  return SUITS[attackerSuit].beats === defenderSuit ? 2 : -2;
}

export function effectivePower(card, foeCard) {
  if (!card) return 0;
  const edge = foeCard ? suitEdge(card.suit, foeCard.suit) : 0;
  return Math.max(0, card.hp + card.bonus + edge);
}

export function cardTitle(card) {
  const suit = SUITS[card.suit];
  return `${suit.shape} ${card.name} — ${suit.label}, cost ${card.cost}, power ${card.power}`;
}
