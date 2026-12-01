// shots.js — deterministic staging for the four screenshots. Each stage
// sets the whole game state (day, plots, pouch, basket, tool, cursor) and
// redraws, so a screenshot is a real render of the game's own code.

import { CROPS } from './config.js';
import { createGarden, plotAt } from './garden.js';
import { createShop } from './shop.js';

function setPlot(state, row, col, cropId, progress, watered = false, withered = false) {
  const plot = plotAt(state.plots, row, col);
  plot.cropId = cropId;
  plot.progress = progress;
  plot.watered = watered;
  plot.withered = withered;
  plot.dryDays = withered ? 2 : 0;
}

function baseState(day, coins, earned) {
  const shop = createShop();
  shop.coins = coins;
  shop.earned = earned;
  return {
    day,
    plots: createGarden(),
    shop,
    tool: { type: 'seed', cropId: 'sunpetal' },
    mouse: { x: 640, y: 400, inside: true },
    hoverPlot: null,
    screen: 'garden',
    summary: null,
    message: '',
  };
}

// Cover: spring garden with all four growth stages, READY tags, a withered
// plot, the watering can in hand, and every HUD panel visible.
export function stageGarden(state) {
  const s = baseState(4, 86, 54);
  s.shop.pouch = { sunpetal: 3, starcarrot: 2, moonberry: 1, cloudmelon: 0, emberoot: 1, frostleaf: 0 };
  s.shop.basket = { sunpetal: 2, starcarrot: 1 };
  setPlot(s, 0, 0, 'sunpetal', 0, true);
  setPlot(s, 0, 1, 'sunpetal', 1, true);
  setPlot(s, 0, 2, 'sunpetal', 3, true);
  setPlot(s, 0, 3, 'sunpetal', 4, true);
  setPlot(s, 1, 0, 'starcarrot', 1, true);
  setPlot(s, 1, 1, 'starcarrot', 2, true);
  setPlot(s, 1, 2, 'starcarrot', 3, true);
  setPlot(s, 1, 3, 'sunpetal', 0, true);
  setPlot(s, 2, 0, null, 0, false, true);
  setPlot(s, 2, 1, 'sunpetal', 4, true);
  setPlot(s, 2, 2, 'starcarrot', 0, true);
  s.tool = { type: 'water', cropId: null };
  s.mouse = { x: 640, y: 330, inside: true };
  s.hoverPlot = { row: 2, col: 3 };
  s.message = 'Two sunpetals are READY — click them to pick, then sell the basket!';
  return s;
}

// Summer harvest: a full bed of ripe moonberries and cloudmelons.
export function stageSummer(state) {
  const s = baseState(11, 142, 238);
  s.shop.pouch = { sunpetal: 0, starcarrot: 1, moonberry: 2, cloudmelon: 1, emberoot: 0, frostleaf: 0 };
  s.shop.basket = { sunpetal: 3, starcarrot: 2, moonberry: 4, cloudmelon: 1 };
  setPlot(s, 0, 0, 'moonberry', 5, true);
  setPlot(s, 0, 1, 'moonberry', 5, true);
  setPlot(s, 0, 2, 'cloudmelon', 8, true);
  setPlot(s, 0, 3, 'moonberry', 4, true);
  setPlot(s, 1, 0, 'starcarrot', 2, false);
  setPlot(s, 1, 1, 'moonberry', 5, true);
  setPlot(s, 1, 2, 'moonberry', 5, true);
  setPlot(s, 1, 3, 'starcarrot', 3, false);
  setPlot(s, 2, 0, 'cloudmelon', 8, true);
  setPlot(s, 2, 1, 'moonberry', 5, true);
  s.tool = { type: 'harvest', cropId: null };
  s.mouse = { x: 560, y: 300, inside: true };
  s.hoverPlot = { row: 0, col: 1 };
  s.message = 'Moonberries are READY! Click them to fill the basket, then sell.';
  return s;
}

// The day-summary overlay on an autumn morning.
export function stageSummary(state) {
  const s = stageGarden(state);
  s.day = 13;
  s.shop.coins = 86;
  s.shop.earned = 54;
  s.tool = { type: 'seed', cropId: 'emberoot' };
  s.mouse = { x: 640, y: 400, inside: false };
  s.hoverPlot = null;
  s.screen = 'summary';
  s.summary = {
    title: 'Day 13 — Autumn arrives',
    lines: [
      '5 crops grew overnight',
      '2 crops ripened and are READY to pick',
      '1 crop withered from thirst — click to clear',
      'Basket holds 3 crops — worth ¢25 at market',
    ],
  };
  s.message = 'Autumn arrives. Emberoot pays best now.';
  return s;
}

// Winter: only frostleaf grows; the rest of the field is asleep.
export function stageWinter(state) {
  const s = baseState(20, 210, 386);
  s.shop.pouch = { sunpetal: 0, starcarrot: 0, moonberry: 0, cloudmelon: 0, emberoot: 2, frostleaf: 4 };
  s.shop.basket = { moonberry: 1, emberoot: 3, frostleaf: 2 };
  setPlot(s, 0, 0, 'frostleaf', 4, true);
  setPlot(s, 0, 1, 'starcarrot', 1, true);
  setPlot(s, 0, 2, 'starcarrot', 0, true);
  setPlot(s, 0, 3, 'frostleaf', 4, true);
  setPlot(s, 1, 0, 'starcarrot', 1, true);
  setPlot(s, 1, 1, null, 0, false, true);
  setPlot(s, 2, 0, 'frostleaf', 4, true);
  s.tool = { type: 'seed', cropId: 'frostleaf' };
  s.mouse = { x: 700, y: 480, inside: true };
  s.hoverPlot = { row: 3, col: 2 };
  s.message = 'Winter stalls every crop but frostleaf. Four days left in the year!';
  return s;
}

export const STAGES = { garden: stageGarden, summer: stageSummer, summary: stageSummary, winter: stageWinter };

// Apply a stage to the live state object (mutates it in place) and return it.
export function applyStage(state, name) {
  const staged = STAGES[name](state);
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, staged);
  return state;
}

// Greedy auto-play: plant and water everything, harvest and sell whenever
// possible. Used to check the game is winnable; returns coins earned.
export function simulateGreedy() {
  const s = baseState(1, 80, 0);
  const shop = s.shop;
  // Day 1 starts with the opening pouch, no restock yet.
  for (let day = 1; day <= 24; day++) {
    s.day = day;
    // Plant in every empty plot, preferring in-season crops.
    const seasonId = ['spring', 'summer', 'autumn', 'winter'][Math.floor((day - 1) / 6)];
    const order = [...CROPS].sort((a, b) => (b.season === seasonId) - (a.season === seasonId) || b.sell - a.sell);
    for (const plot of s.plots) {
      if (plot.withered) { plot.withered = false; plot.cropId = null; plot.progress = 0; plot.dryDays = 0; continue; }
      if (plot.cropId) continue;
      for (const crop of order) {
        if ((shop.pouch[crop.id] ?? 0) > 0 && shop.coins >= crop.cost) {
          shop.coins -= crop.cost;
          shop.pouch[crop.id] -= 1;
          plot.cropId = crop.id;
          plot.progress = 0;
          plot.watered = false;
          plot.dryDays = 0;
          break;
        }
      }
    }
    // Water everything planted, harvest everything ripe.
    for (const plot of s.plots) {
      if (plot.cropId && !plot.withered) plot.watered = true;
    }
    for (const plot of s.plots) {
      if (!plot.cropId || plot.withered) continue;
      const crop = CROPS.find((c) => c.id === plot.cropId);
      if (plot.progress >= crop.growDays) {
        shop.basket[crop.id] = (shop.basket[crop.id] ?? 0) + 1;
        plot.cropId = null; plot.progress = 0; plot.watered = false; plot.dryDays = 0;
      }
    }
    // Sell at the end of each day.
    let value = 0;
    for (const [id, n] of Object.entries(shop.basket)) {
      const crop = CROPS.find((c) => c.id === id);
      value += (crop.season === seasonId ? Math.round(crop.sell * 1.25) : crop.sell) * n;
    }
    shop.coins += value;
    shop.earned += value;
    shop.basket = {};
    if (day === 24) break;
    // Overnight.
    for (const plot of s.plots) {
      if (!plot.cropId || plot.withered) continue;
      const crop = CROPS.find((c) => c.id === plot.cropId);
      if (plot.watered) {
        const gain = seasonId === 'winter' && crop.id !== 'frostleaf' ? 0 : (crop.season === seasonId ? 2 : 1);
        plot.progress += gain;
        plot.watered = false;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) plot.withered = true;
      }
    }
    // Morning restock.
    for (const crop of CROPS) {
      shop.pouch[crop.id] = (shop.pouch[crop.id] ?? 0) + 1 + (crop.season === seasonId ? 1 : 0);
    }
  }
  return { earned: shop.earned, coins: shop.coins };
}
