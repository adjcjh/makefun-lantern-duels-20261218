# Lantern Duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/adjcjh/makefun-lantern-duels-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/adjcjh/makefun-lantern-duels-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A card duel by lantern light. Across three lanes you trade blows with Wren,
the rival keeper: four suits told apart by colour and shape (▲ Ember,
● Tide, ◆ Leaf, ★ Star), a suit cycle to counter with, chain and pair
bonuses for playing suits together, and a rival whose next move is always
declared on the table so every turn is a counter-pick. First to dim the
other keeper's 24 life wins.

Play it by serving the static files, no build step and no network:

```sh
python3 -m http.server --directory game
# then open http://localhost:8000
```

Mouse or keyboard: click a card then a lane, or keys 1–7 to pick, Q/W/E
for a lane, D to trade a card, Enter to end the turn and clash.

Hand in / verify the entry bundle with Node 22:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=bxk688rw&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
