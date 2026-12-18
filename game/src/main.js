// Bootstrap: deal a match, wire input to rendering, and support the
// ?shot=title|table|win|loss demo states the screenshots are taken from.
// Each demo state is a real match position rendered by the same code path
// as live play — nothing is drawn specially for the camera.

import { makeCard } from './cards.js';
import { newMatch, note } from './state.js';
import { planIntent } from './opponent.js';
import { renderTable } from './render.js';
import { createController } from './input.js';

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const root = document.getElementById('app');
let state = newMatch();
let controller = null;

function redraw() {
  renderTable(root, state);
}

function restart() {
  state = newMatch();
  state.screen = 'table';
  planIntent(state);
  controller = createController(state, redraw, restart);
  redraw();
}

// A rich mid-duel position: both keepers wounded, two lanes contested,
// a suit chain already burning, and Wren's intent declared on the east.
function demoTable() {
  const demo = newMatch(seededRandom(20261218));
  demo.screen = 'table';
  demo.round = 4;
  demo.player.life = 17;
  demo.rival.life = 13;
  demo.player.lit = 11;
  demo.rival.lit = 7;
  demo.player.energy = 3;
  demo.player.maxEnergy = 5;
  demo.rival.energy = 5;
  demo.rival.maxEnergy = 5;
  demo.chain = 1;
  demo.lastSuitPlayed = 'ember';

  const kiln = makeCard('ember', 4);
  kiln.bonus = 2;
  demo.player.lanes = [kiln, makeCard('tide', 3), null];
  demo.rival.lanes = [makeCard('leaf', 4), makeCard('star', 2), null];

  demo.player.hand = [
    makeCard('ember', 3), makeCard('leaf', 5), makeCard('star', 1),
    makeCard('tide', 4), makeCard('leaf', 2),
  ];
  demo.rival.hand = [
    makeCard('tide', 5), makeCard('ember', 2), makeCard('star', 3),
    makeCard('leaf', 1), makeCard('ember', 4),
  ];
  demo.selected = 0;
  note(demo, 'Suit chain x2: Kiln Giant gains +2 power.');
  note(demo, 'Centre Lantern: Harbour Seal trails Moon Baker by one.');
  planIntent(demo);
  return demo;
}

function demoEnd(screen) {
  const demo = demoTable();
  demo.screen = screen;
  demo.selected = null;
  demo.round = 7;
  if (screen === 'win') {
    demo.rival.life = 0;
    demo.player.life = 9;
    demo.player.lit = 24;
    demo.rival.lit = 15;
    demo.winner = 'player';
  } else {
    demo.player.life = 0;
    demo.rival.life = 11;
    demo.player.lit = 13;
    demo.rival.lit = 24;
    demo.winner = 'rival';
  }
  return demo;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) document.documentElement.classList.add('still');
if (shot === 'table') state = demoTable();
else if (shot === 'win') state = demoEnd('win');
else if (shot === 'loss') state = demoEnd('loss');
else if (shot === 'title') {
  state = demoTable();
  state.screen = 'title';
  state.selected = null;
} else {
  state = newMatch();
}

controller = createController(state, redraw, restart);
redraw();
