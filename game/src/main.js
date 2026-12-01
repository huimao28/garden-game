// main.js — game loop, screens and click routing for Four-Season Plot.
// Wires config, crops, garden, shop, calendar, input and render together.

import { CROPS, YEAR_DAYS, YEAR_GOAL } from './config.js';
import { cropById } from './config.js';
import { cropBlurb, isReady, sellPrice } from './crops.js';
import { clearPlot, createGarden, gardenStats, harvestPlot, isPlotReady, overnight, plantPlot, plotAt, waterPlot } from './garden.js';
import { bindInput } from './input.js';
import { applyStage, simulateGreedy } from './shots.js';
import { basketCount, basketValue, createShop, morningRestock, sellBasket } from './shop.js';
import { dayInSeason, daysLeftInSeason, nextSeason, seasonForDay } from './calendar.js';
import { drawGame, hitTest } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState() {
  return {
    day: 1,
    plots: createGarden(),
    shop: createShop(),
    tool: { type: 'seed', cropId: 'sunpetal' },
    mouse: { x: 640, y: 400, inside: false },
    hoverPlot: null,
    screen: 'garden',
    summary: null,
    message: 'Spring morning — pick a seed and plant your first bed!',
  };
}

const state = freshState();

// Exposed for the screenshot stager and for play-testing in the console.
window.FourSeasonPlot = {
  state,
  stage: (name) => { applyStage(state, name); drawGame(ctx, state); },
  simulate: simulateGreedy,
};

function setMessage(msg) {
  state.message = msg;
}

function selectSeed(cropId) {
  state.tool = { type: 'seed', cropId };
  setMessage(cropBlurb(cropById(cropId), seasonForDay(state.day).id));
}

function clickPlot(row, col) {
  const plot = plotAt(state.plots, row, col);
  if (plot.withered) {
    clearPlot(state.plots, row, col);
    setMessage('Cleared the withered bed — ready to plant again.');
    return;
  }
  if (state.tool.type === 'water') {
    if (!plot.cropId) { setMessage('Nothing planted here to water.'); return; }
    if (waterPlot(state.plots, row, col)) setMessage('Watered! It will grow overnight.');
    else setMessage('Already watered today.');
    return;
  }
  if (state.tool.type === 'harvest') {
    if (!plot.cropId) { setMessage('Nothing planted here to pick.'); return; }
    if (!isPlotReady(plot)) { setMessage('Not ripe yet — water it and wait for it to grow.'); return; }
    const pickedName = cropById(plot.cropId).name;
    harvestPlot(state.plots, row, col, state.shop);
    setMessage(`${pickedName} picked into the basket.`);
    return;
  }
  // Seed packet in hand.
  const crop = cropById(state.tool.cropId);
  if (plot.cropId) { setMessage('This bed is already planted.'); return; }
  const result = plantPlot(state.plots, row, col, state.shop, crop);
  if (result === 'ok') setMessage(`${crop.name} planted — press Q and water it tonight.`);
  else if (result === 'noseed') setMessage(`No ${crop.name} seeds left — the merchant brings more each morning.`);
  else setMessage('Could not plant here.');
}

function sell() {
  const value = basketValue(state.shop, seasonForDay(state.day).id);
  if (value <= 0) { setMessage('The basket is empty — pick some ripe crops first.'); return; }
  const gained = sellBasket(state.shop, seasonForDay(state.day).id);
  setMessage(`Sold the basket for ¢${gained}! Earned ¢${state.shop.earned} of ¢${YEAR_GOAL} so far.`);
}

function endDay() {
  if (state.day >= YEAR_DAYS) {
    state.screen = 'yearend';
    return;
  }
  const seasonId = seasonForDay(state.day).id;
  const result = overnight(state.plots, seasonId);
  const stats = gardenStats(state.plots);
  const nextDay = state.day + 1;
  const newSeason = seasonForDay(nextDay);
  const seasonChanged = newSeason.id !== seasonId;
  morningRestock(state.shop, newSeason.id);
  state.day = nextDay;
  const lines = [
    `${result.grew} crop${result.grew === 1 ? '' : 's'} grew overnight`,
    `${result.ripened} crop${result.ripened === 1 ? '' : 's'} ripened and ${result.ripened === 1 ? 'is' : 'are'} READY to pick`,
  ];
  if (result.withered > 0) lines.push(`${result.withered} crop${result.withered === 1 ? '' : 's'} withered from thirst — click to clear`);
  if (basketCount(state.shop) > 0) lines.push(`Basket holds ${basketCount(state.shop)} crop${basketCount(state.shop) === 1 ? '' : 's'} — sell it with S`);
  const title = seasonChanged
    ? `Day ${nextDay} — ${newSeason.name} arrives`
    : `Day ${nextDay} — ${newSeason.name}, day ${dayInSeason(nextDay)} of 6`;
  state.summary = { title, lines };
  state.screen = 'summary';
  if (seasonChanged) {
    setMessage(`${newSeason.name} arrives. ${newSeason.blurb}`);
  } else {
    setMessage(`${newSeason.name}, day ${dayInSeason(nextDay)} of 6 — ${daysLeftInSeason(nextDay)} day${daysLeftInSeason(nextDay) === 1 ? '' : 's'} left in the season.`);
  }
}

function onKey(action) {
  if (action === 'pause') {
    if (state.screen === 'garden') state.screen = 'pause';
    else if (state.screen === 'pause') state.screen = 'garden';
    return;
  }
  if (state.screen === 'summary') {
    if (action === 'endday') state.screen = 'garden';
    return;
  }
  if (state.screen === 'yearend') {
    if (action === 'endday') Object.assign(state, freshState());
    return;
  }
  if (state.screen !== 'garden') return;
  if (action.startsWith('seed-')) {
    const crop = CROPS[Number(action.slice(5))];
    if (crop) selectSeed(crop.id);
  } else if (action === 'water') {
    state.tool = { type: 'water', cropId: null };
    setMessage('Watering can in hand — click a planted plot to water it.');
  } else if (action === 'harvest') {
    state.tool = { type: 'harvest', cropId: null };
    setMessage('Harvest basket in hand — click a READY crop to pick it.');
  } else if (action === 'sell') sell();
  else if (action === 'endday') endDay();
}

function onClick(x, y) {
  if (state.screen === 'pause') { state.screen = 'garden'; return; }
  const hit = hitTest(state, x, y);
  if (!hit) return;
  if (hit.kind === 'summary-ok') { state.screen = 'garden'; return; }
  if (hit.kind === 'restart') { Object.assign(state, freshState()); return; }
  if (hit.kind === 'seed') { selectSeed(hit.cropId); return; }
  if (hit.kind === 'sell') { sell(); return; }
  if (hit.kind === 'endday') { endDay(); return; }
  if (hit.kind === 'plot') { clickPlot(hit.row, hit.col); }
}

function onMove(x, y) {
  state.mouse = { x, y, inside: true };
  const hit = hitTest(state, x, y);
  state.hoverPlot = hit && hit.kind === 'plot' ? { row: hit.row, col: hit.col } : null;
}

bindInput(canvas, {
  onKey,
  onClick,
  onMove,
  onLeave: () => { state.mouse.inside = false; state.hoverPlot = null; },
});

// One render loop: the garden is drawn fresh every frame so growth, the
// calendar and the tool in hand always answer at once.
function frame() {
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
frame();
