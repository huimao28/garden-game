// garden.js — the 8x4 field: plant, water, harvest, wither, overnight.

import { GRID_COLS, GRID_ROWS, DRY_DAYS_TO_WITHER } from './config.js';
import { cropById } from './config.js';
import { isReady, overnightGrowth, stageFor } from './crops.js';
import { addToBasket, payForSeed } from './shop.js';

export function createGarden() {
  const plots = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      plots.push({ row, col, cropId: null, progress: 0, watered: false, dryDays: 0, withered: false });
    }
  }
  return plots;
}

export function plotAt(plots, row, col) {
  return plots[row * GRID_COLS + col];
}

export function stageOf(plot) {
  if (!plot.cropId) return -1;
  const crop = cropById(plot.cropId);
  return stageFor(plot.progress, crop.growDays);
}

export function isPlotReady(plot) {
  if (!plot.cropId) return false;
  const crop = cropById(plot.cropId);
  return isReady(plot.progress, crop.growDays);
}

// Plant the selected seed in an empty plot. Returns 'ok' or a reason.
export function plantPlot(plots, row, col, shop, crop) {
  const plot = plotAt(plots, row, col);
  if (plot.withered) return 'withered';
  if (plot.cropId) return 'occupied';
  if (!payForSeed(shop, crop)) return 'noseed';
  plot.cropId = crop.id;
  plot.progress = 0;
  plot.watered = false;
  plot.dryDays = 0;
  return 'ok';
}

export function waterPlot(plots, row, col) {
  const plot = plotAt(plots, row, col);
  if (!plot.cropId || plot.withered) return false;
  if (plot.watered) return false;
  plot.watered = true;
  plot.dryDays = 0;
  return true;
}

export function harvestPlot(plots, row, col, shop) {
  const plot = plotAt(plots, row, col);
  if (!plot.cropId || plot.withered || !isPlotReady(plot)) return false;
  addToBasket(shop, plot.cropId);
  plot.cropId = null;
  plot.progress = 0;
  plot.watered = false;
  plot.dryDays = 0;
  return true;
}

// Clear a withered plot so it can be planted again.
export function clearPlot(plots, row, col) {
  const plot = plotAt(plots, row, col);
  if (!plot.withered) return false;
  plot.withered = false;
  plot.cropId = null;
  plot.progress = 0;
  plot.watered = false;
  plot.dryDays = 0;
  return true;
}

// One night passes: watered crops grow, dry crops edge toward withering.
// Returns the day-summary counts.
export function overnight(plots, seasonId) {
  let grew = 0;
  let ripened = 0;
  let withered = 0;
  for (const plot of plots) {
    if (!plot.cropId || plot.withered) continue;
    const crop = cropById(plot.cropId);
    const wasReady = isPlotReady(plot);
    if (plot.watered) {
      const gain = overnightGrowth(crop, seasonId);
      if (gain > 0) {
        plot.progress += gain;
        grew++;
        if (!wasReady && isPlotReady(plot)) ripened++;
      }
      plot.watered = false;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= DRY_DAYS_TO_WITHER) {
        plot.withered = true;
        withered++;
      }
    }
  }
  return { grew, ripened, withered };
}

export function gardenStats(plots) {
  let growing = 0;
  let ready = 0;
  let withered = 0;
  for (const plot of plots) {
    if (plot.withered) { withered++; continue; }
    if (!plot.cropId) continue;
    if (isPlotReady(plot)) ready++;
    else growing++;
  }
  return { growing, ready, withered };
}
