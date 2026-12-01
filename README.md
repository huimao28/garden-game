# Four-Season Plot

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/huimao28/garden-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/huimao28/garden-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A gardening game built for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Plant, water and harvest across a
24-day year — four seasons of six days — and earn 800 coins before the
year ends.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No build step, no network requests.

- **1–6** pick a seed from the pouch, **Q** watering can, **E** harvest
  basket, **N** end the day, **S** sell the basket, **P** pause.
- Mouse: click a seed row to plant it, click plots to plant, water and
  harvest.

## The garden

- An 8×4 field of soil beds. Watered crops grow overnight — twice as
  fast in their favourite season. Two dry days withers a crop.
- Six original crops: Sunpetal, Starcarrot, Moonberry, Cloudmelon,
  Emberoot and Frostleaf. Winter stalls everything but Frostleaf.
- Harvest ripe crops into the basket and sell at the seasonal market:
  +25% in a crop's own season.
- The seed merchant drops by every morning with fresh seeds.

## Layout

- `game/index.html` — the page, one 1280×800 canvas.
- `game/src/config.js` — all tuning numbers, crops and seasons.
- `game/src/crops.js` — growth stages, season affinity, market prices.
- `game/src/garden.js` — plots: plant, water, harvest, wither, overnight.
- `game/src/shop.js` — coins, seed pouch, harvest basket.
- `game/src/calendar.js` — the 24-day year.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — all canvas painting.
- `game/src/shots.js` — deterministic staging for the screenshots, plus
  a greedy auto-play used to check the game is winnable.
- `game/src/main.js` — game loop, screens and click routing.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`.

## License

MIT — see `LICENSE`.
