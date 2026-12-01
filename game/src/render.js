// render.js — all canvas painting: the garden, panels, calendar, overlays
// and the tool in hand. One 1280x800 canvas, no images, no network.

import { CROPS, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS, YEAR_DAYS, YEAR_GOAL } from './config.js';
import { cropById } from './config.js';
import { bestPayingCrops, dayInSeason, daysLeftInSeason, seasonForDay } from './calendar.js';
import { isReady, sellPrice, stageFor } from './crops.js';
import { gardenStats, isPlotReady, plotAt, stageOf } from './garden.js';
import { basketCount, basketValue } from './shop.js';

export const W = 1280;
export const H = 800;

// Layout: every panel's rectangle, shared with hit-testing.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  pouch: { x: 16, y: 76, w: 188, h: 564 },
  seedRows: { x: 24, y: 128, w: 172, h: 44, gap: 4 },
  sellBtn: { x: 24, y: 580, w: 172, h: 44 },
  gardenTitle: { x: 216, y: 76 },
  grid: { x: 224, y: 118, plot: 88, gap: 12 },
  notes: { x: 216, y: 518, w: 800, h: 122 },
  calendar: { x: 1036, y: 76, w: 228, h: 284 },
  goal: { x: 1036, y: 372, w: 228, h: 184 },
  endDayBtn: { x: 1036, y: 572, w: 228, h: 68 },
  strip: { x: 16, y: 656, w: 1248, h: 128 },
  summaryOk: { x: 540, y: 470, w: 200, h: 52 },
  yearEndRestart: { x: 540, y: 540, w: 200, h: 52 },
};

const CREAM = '#fff8e7';
const CREAM_DARK = '#f3e6c8';
const BROWN = '#7a4a21';
const BROWN_DARK = '#5d3717';
const SOIL = '#6b4226';
const SOIL_DARK = '#54331d';
const GRASS = '#8ecb78';
const GRASS_DARK = '#82c06c';
const GREEN_BTN = '#2e7d32';
const INK = '#3a2a18';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = CREAM;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function plotRect(row, col) {
  const g = LAYOUT.grid;
  return { x: g.x + col * (g.plot + g.gap), y: g.y + row * (g.plot + g.gap), w: g.plot, h: g.plot };
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// ---- hit testing (used by main.js click routing) ----
export function hitTest(state, x, y) {
  const L = LAYOUT;
  if (state.screen === 'summary') {
    if (inRect(x, y, L.summaryOk)) return { kind: 'summary-ok' };
    return null;
  }
  if (state.screen === 'yearend') {
    if (inRect(x, y, L.yearEndRestart)) return { kind: 'restart' };
    return null;
  }
  if (state.screen !== 'garden') return null;
  if (inRect(x, y, L.sellBtn)) return { kind: 'sell' };
  if (inRect(x, y, L.endDayBtn)) return { kind: 'endday' };
  const sr = L.seedRows;
  for (let i = 0; i < CROPS.length; i++) {
    const r = { x: sr.x, y: sr.y + i * (sr.h + sr.gap), w: sr.w, h: sr.h };
    if (inRect(x, y, r)) return { kind: 'seed', cropId: CROPS[i].id };
  }
  const g = L.grid;
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (inRect(x, y, plotRect(row, col))) return { kind: 'plot', row, col };
    }
  }
  return null;
}

// ---- crop art ----
function drawLeaves(ctx, cx, cy, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.32, cy - s * 0.1, s * 0.3, s * 0.16, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + s * 0.32, cy - s * 0.1, s * 0.3, s * 0.16, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawStem(ctx, cx, baseY, topY, color = '#3f7a2e') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, topY);
  ctx.stroke();
}

function drawCrop(ctx, crop, stage, cx, cy, s) {
  const baseY = cy + s * 0.42;
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#e8d9b0';
    for (const dx of [-0.22, 0, 0.22]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + s * 0.18, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    drawStem(ctx, cx, baseY, cy - s * 0.1);
    drawLeaves(ctx, cx, cy + s * 0.05, s * 0.55, '#57a83e');
    return;
  }
  if (stage === 2) {
    drawStem(ctx, cx, baseY, cy - s * 0.28);
    drawLeaves(ctx, cx, cy - s * 0.05, s * 0.8, '#4c9a35');
    drawLeaves(ctx, cx, cy - s * 0.22, s * 0.6, '#5cb244');
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.34, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Stage 3: ripe — a distinct plant per crop.
  if (crop.id === 'sunpetal') {
    drawStem(ctx, cx, baseY, cy - s * 0.2);
    drawLeaves(ctx, cx, cy + s * 0.05, s * 0.8, '#4c9a35');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#f7d54a';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * s * 0.22, cy - s * 0.3 + Math.sin(a) * s * 0.22, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d98a1f';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.3, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'starcarrot') {
    drawStem(ctx, cx, baseY, cy - s * 0.05);
    drawLeaves(ctx, cx, cy - s * 0.12, s * 0.9, '#3f8f2f');
    ctx.fillStyle = '#ef7d32';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.16, cy + s * 0.05);
    ctx.lineTo(cx + s * 0.16, cy + s * 0.05);
    ctx.lineTo(cx, cy + s * 0.42);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'moonberry') {
    drawStem(ctx, cx, baseY, cy - s * 0.25);
    drawLeaves(ctx, cx, cy - s * 0.05, s * 0.8, '#4c9a35');
    ctx.fillStyle = '#8b5cf6';
    for (const [dx, dy] of [[-0.16, -0.3], [0.16, -0.3], [0, -0.14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, s * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.arc(cx - s * 0.19, cy - s * 0.33, s * 0.035, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'cloudmelon') {
    drawStem(ctx, cx, baseY, cy - s * 0.05);
    drawLeaves(ctx, cx, cy + s * 0.08, s * 0.7, '#4c9a35');
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.18, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22a355';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.18, s * 0.18, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'emberoot') {
    drawStem(ctx, cx, baseY, cy - s * 0.1);
    ctx.fillStyle = '#f08a24';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.2, cy - s * 0.18, s * 0.14, s * 0.24, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + s * 0.2, cy - s * 0.18, s * 0.14, s * 0.24, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0492f';
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.16, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7b267';
    ctx.beginPath();
    ctx.arc(cx - s * 0.08, cy + s * 0.1, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'frostleaf') {
    drawStem(ctx, cx, baseY, cy - s * 0.1, '#5a8f7a');
    ctx.fillStyle = '#7fd4e8';
    for (const [dx, dy, rot] of [[-0.2, -0.2, -0.5], [0.2, -0.2, 0.5], [0, -0.34, 0]]) {
      ctx.save();
      ctx.translate(cx + dx * s, cy + dy * s);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.13, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#e8fbff';
    for (const [dx, dy] of [[-0.26, -0.36], [0.28, -0.3], [0.05, -0.42]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Mini crop icon for the stages legend.
function drawMiniCrop(ctx, stage, x, y, s) {
  drawCrop(ctx, CROPS[0], stage, x, y, s);
}

function drawWaterDrops(ctx, x, y, w) {
  ctx.fillStyle = '#5db9e8';
  for (const dx of [0.2, 0.5, 0.8]) {
    const px = x + w * dx;
    ctx.beginPath();
    ctx.arc(px, y + 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, y + 2);
    ctx.lineTo(px - 3, y + 9);
    ctx.lineTo(px + 3, y + 9);
    ctx.closePath();
    ctx.fill();
  }
}

// ---- the tool in hand, drawn at the cursor ----
function drawToolInHand(ctx, state) {
  if (!state.mouse.inside || state.screen !== 'garden') return;
  const x = state.mouse.x;
  const y = state.mouse.y;
  ctx.save();
  ctx.translate(x + 14, y - 6);
  if (state.tool.type === 'water') {
    ctx.fillStyle = '#4a90d9';
    rr(ctx, 0, 0, 26, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#2f6db0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(26, 6);
    ctx.lineTo(38, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-8, -4);
    ctx.stroke();
    ctx.fillStyle = '#7cc4f5';
    for (const [dx, dy] of [[40, 0], [44, 6], [38, 8]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.tool.type === 'harvest') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(14, 8, 12, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(28, 8);
    ctx.lineTo(24, 26);
    ctx.lineTo(4, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.arc(14, 4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const crop = cropById(state.tool.cropId);
    ctx.fillStyle = '#fdf3d0';
    rr(ctx, 0, 0, 24, 30, 3);
    ctx.fill();
    ctx.strokeStyle = '#b89b5e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(12, 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b89b5e';
    ctx.beginPath();
    ctx.moveTo(4, 20);
    ctx.lineTo(20, 20);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- main draw ----
export function drawGame(ctx, state) {
  const { day, shop, plots } = state;
  const season = seasonForDay(day);
  const stats = gardenStats(plots);
  const seasonId = season.id;

  // Grass background with mow stripes.
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = GRASS_DARK;
  for (let i = 0; i < 8; i += 2) ctx.fillRect(0, i * 100, W, 100);

  drawTopBar(ctx, state);
  drawPouchPanel(ctx, state);
  drawGardenPanel(ctx, state, stats);
  drawCalendarPanel(ctx, state);
  drawGoalPanel(ctx, state);
  drawEndDayButton(ctx, state);
  drawNotesPanel(ctx, state, stats);
  drawStrip(ctx, state);
  drawToolInHand(ctx, state);

  if (state.screen === 'summary') drawSummaryOverlay(ctx, state);
  if (state.screen === 'pause') drawPauseOverlay(ctx);
  if (state.screen === 'yearend') drawYearEndOverlay(ctx, state);
}

function drawTopBar(ctx, state) {
  const L = LAYOUT.topBar;
  ctx.fillStyle = BROWN;
  ctx.fillRect(L.x, L.y, L.w, L.h);
  // Sprout logo.
  ctx.strokeStyle = '#8ecb78';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 44);
  ctx.lineTo(34, 26);
  ctx.stroke();
  ctx.fillStyle = '#8ecb78';
  ctx.beginPath();
  ctx.ellipse(26, 26, 9, 5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(42, 26, 9, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Four-Season Plot', 52, 43, 30, '#ffe9b0', 'bold');
  const season = seasonForDay(state.day);
  text(ctx, `Day ${state.day} of ${YEAR_DAYS} · ${season.name}, day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON}`, 640, 42, 20, '#f3e6c8', 'normal', 'center');
  // Coins.
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.arc(1010, 32, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '¢', 1010, 37, 15, '#7a4a21', 'bold', 'center');
  text(ctx, String(state.shop.coins), 1032, 41, 26, '#ffffff', 'bold');
  text(ctx, `basket ${basketCount(state.shop)}`, 1150, 40, 18, '#f3e6c8', 'normal', 'center');
}

function drawPouchPanel(ctx, state) {
  const L = LAYOUT.pouch;
  panel(ctx, L.x, L.y, L.w, L.h);
  text(ctx, 'Seed Pouch', L.x + 12, L.y + 30, 20, INK, 'bold');
  text(ctx, 'click a row to plant it', L.x + 12, L.y + 50, 13, '#8a7a5e');
  const sr = LAYOUT.seedRows;
  CROPS.forEach((crop, i) => {
    const y = sr.y + i * (sr.h + sr.gap);
    const count = state.shop.pouch[crop.id] ?? 0;
    const selected = state.tool.type === 'seed' && state.tool.cropId === crop.id;
    if (selected) {
      ctx.fillStyle = '#f7e9b8';
      rr(ctx, sr.x, y, sr.w, sr.h, 8);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(sr.x + 14, y + 22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, crop.name, sr.x + 32, y + 20, 16, INK, 'bold');
    const inSeason = crop.season === seasonForDay(state.day).id;
    text(ctx, `¢${crop.cost} · ${crop.growDays}d${inSeason ? ' ★ in season' : ''}`, sr.x + 32, y + 38, 12, '#8a7a5e');
    text(ctx, `×${count}`, sr.x + sr.w - 8, y + 27, 17, count === 0 ? '#c0392b' : INK, 'bold', 'right');
  });
  // Harvest basket.
  const by = sr.y + CROPS.length * (sr.h + sr.gap) + 12;
  text(ctx, 'Harvest Basket', L.x + 12, by + 16, 18, INK, 'bold');
  const entries = Object.entries(state.shop.basket);
  if (entries.length === 0) {
    text(ctx, 'empty — pick ripe crops', L.x + 12, by + 40, 13, '#8a7a5e');
  } else {
    entries.slice(0, 3).forEach(([id, n], i) => {
      text(ctx, `${cropById(id).name} ×${n}`, L.x + 12, by + 40 + i * 20, 14, INK);
    });
    if (entries.length > 3) text(ctx, `…and ${entries.length - 3} more kind${entries.length - 3 > 1 ? 's' : ''}`, L.x + 12, by + 40 + 3 * 20, 13, '#8a7a5e');
  }
  // Sell button.
  const sb = LAYOUT.sellBtn;
  const value = basketValue(state.shop, seasonForDay(state.day).id);
  const enabled = value > 0;
  ctx.fillStyle = enabled ? GREEN_BTN : '#9a9a8a';
  rr(ctx, sb.x, sb.y, sb.w, sb.h, 8);
  ctx.fill();
  text(ctx, enabled ? `Sell basket  ¢${value}  (S)` : 'Sell basket  (S)', sb.x + sb.w / 2, sb.y + 28, 17, '#ffffff', 'bold', 'center');
}

function drawGardenPanel(ctx, state, stats) {
  text(ctx, 'Your garden', LAYOUT.gardenTitle.x, LAYOUT.gardenTitle.y + 26, 22, INK, 'bold');
  text(ctx, `${seasonForDay(state.day).name} soil · watered plots grow overnight`, LAYOUT.gardenTitle.x + 150, LAYOUT.gardenTitle.y + 24, 15, '#6a7a5e');
  for (const plot of state.plots) {
    const r = plotRect(plot.row, plot.col);
    const hovered = state.mouse.inside && state.hoverPlot &&
      state.hoverPlot.row === plot.row && state.hoverPlot.col === plot.col;
    ctx.fillStyle = plot.withered ? '#8a7a6a' : SOIL;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    // Furrow lines.
    ctx.strokeStyle = SOIL_DARK;
    ctx.lineWidth = 2;
    for (const fy of [r.y + 28, r.y + 56]) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    if (plot.withered) {
      text(ctx, 'withered', r.x + 8, r.y + 16, 11, '#e8e0d0', 'bold');
      ctx.strokeStyle = '#d8cfc0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(r.x + 32, r.y + 36);
      ctx.lineTo(r.x + 56, r.y + 66);
      ctx.moveTo(r.x + 56, r.y + 36);
      ctx.lineTo(r.x + 32, r.y + 66);
      ctx.stroke();
    } else if (plot.cropId) {
      const crop = cropById(plot.cropId);
      drawCrop(ctx, crop, stageOf(plot), r.x + r.w / 2, r.y + r.h / 2 - 4, 62);
      if (plot.watered) drawWaterDrops(ctx, r.x, r.y, r.w);
      if (isPlotReady(plot)) {
        ctx.fillStyle = '#ffe9a8';
        rr(ctx, r.x + r.w - 44, r.y + 4, 40, 16, 8);
        ctx.fill();
        text(ctx, 'READY', r.x + r.w - 24, r.y + 16, 10, '#7a4a21', 'bold', 'center');
      }
    }
    if (hovered) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 9);
      ctx.stroke();
    }
  }
}

function drawCalendarPanel(ctx, state) {
  const L = LAYOUT.calendar;
  panel(ctx, L.x, L.y, L.w, L.h);
  text(ctx, 'Season Calendar', L.x + 14, L.y + 30, 20, INK, 'bold');
  const day = state.day;
  const currentIdx = Math.floor((day - 1) / DAYS_PER_SEASON);
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  seasons.forEach((id, si) => {
    const season = { spring: { name: 'Spring', color: '#5da244' }, summer: { name: 'Summer', color: '#e0a92e' }, autumn: { name: 'Autumn', color: '#c96a2e' }, winter: { name: 'Winter', color: '#7fc4d6' } }[id];
    const y = L.y + 48 + si * 50;
    ctx.fillStyle = season.color;
    rr(ctx, L.x + 14, y - 2, 14, 14, 3);
    ctx.fill();
    text(ctx, season.name, L.x + 36, y + 11, 16, si === currentIdx ? INK : '#8a7a5e', si === currentIdx ? 'bold' : 'normal');
    if (si === currentIdx) {
      text(ctx, `d${dayInSeason(day)}/6 · ${daysLeftInSeason(day)} left`, L.x + L.w - 14, y + 11, 12, '#8a7a5e', 'normal', 'right');
    }
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const globalDay = si * DAYS_PER_SEASON + d + 1;
      const cx = L.x + 26 + d * 32;
      const cy = y + 28;
      const done = globalDay < day;
      const isToday = globalDay === day;
      ctx.fillStyle = done ? season.color : '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = season.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (isToday) {
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
  const blurbY = L.y + 48 + 4 * 50 + 4;
  wrapText(ctx, seasonForDay(day).blurb, L.x + 14, blurbY, L.w - 28, 14, '#6a6a55', 18);
}

function wrapText(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.fillStyle = color;
  ctx.font = `${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'left';
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawGoalPanel(ctx, state) {
  const L = LAYOUT.goal;
  panel(ctx, L.x, L.y, L.w, L.h);
  text(ctx, 'Year Goal', L.x + 14, L.y + 30, 20, INK, 'bold');
  text(ctx, `Earned ¢${state.shop.earned} of ¢${YEAR_GOAL}`, L.x + 14, L.y + 56, 16, INK);
  const barW = L.w - 28;
  const frac = Math.min(1, state.shop.earned / YEAR_GOAL);
  ctx.fillStyle = '#e5dcc3';
  rr(ctx, L.x + 14, L.y + 66, barW, 16, 8);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = '#2e7d32';
    rr(ctx, L.x + 14, L.y + 66, Math.max(16, barW * frac), 16, 8);
    ctx.fill();
  }
  text(ctx, 'Pays best now:', L.x + 14, L.y + 112, 15, INK, 'bold');
  const seasonId = seasonForDay(state.day).id;
  const best = bestPayingCrops(seasonId, CROPS, sellPrice).slice(0, 2);
  best.forEach((crop, i) => {
    text(ctx, `• ${crop.name}  ¢${sellPrice(crop, seasonId)} each`, L.x + 14, L.y + 136 + i * 22, 14, INK);
  });
  if (state.shop.earned >= YEAR_GOAL) {
    text(ctx, 'Goal reached — great harvest!', L.x + 14, L.y + 168, 14, GREEN_BTN, 'bold');
  }
}

function drawEndDayButton(ctx, state) {
  const L = LAYOUT.endDayBtn;
  ctx.fillStyle = BROWN;
  rr(ctx, L.x, L.y, L.w, L.h, 10);
  ctx.fill();
  ctx.strokeStyle = BROWN_DARK;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'End Day  (N)', L.x + L.w / 2, L.y + 43, 22, '#ffe9b0', 'bold', 'center');
}

function drawNotesPanel(ctx, state, stats) {
  const L = LAYOUT.notes;
  panel(ctx, L.x, L.y, L.w, L.h);
  text(ctx, 'Field Notes', L.x + 14, L.y + 28, 19, INK, 'bold');
  const seasonId = seasonForDay(state.day).id;
  let toolLine;
  if (state.tool.type === 'water') toolLine = 'Watering can in hand — click a planted plot to water it.';
  else if (state.tool.type === 'harvest') toolLine = 'Harvest basket in hand — click a READY crop to pick it.';
  else toolLine = `${cropById(state.tool.cropId).name} selected — ${cropById(state.tool.cropId).growDays} watered days, sells ¢${sellPrice(cropById(state.tool.cropId), seasonId)} in season.`;
  text(ctx, toolLine, L.x + 14, L.y + 52, 15, INK);
  const next = nextSeasonText(state.day);
  text(ctx, next, L.x + 14, L.y + 76, 15, INK);
  text(ctx, `${stats.growing} plots growing · ${stats.ready} ready to pick · ${stats.withered} withered · ${basketCount(state.shop)} crops in the basket`, L.x + 14, L.y + 100, 14, '#8a7a5e');
  // Stages legend.
  const ly = L.y + 118;
  text(ctx, 'Stages:', L.x + 14, ly, 13, '#8a7a5e', 'bold');
  const legend = [['Seed', 0], ['Sprout', 1], ['Growing', 2], ['Ripe', 3]];
  legend.forEach(([name, stage], i) => {
    const x = L.x + 90 + i * 130;
    drawMiniCrop(ctx, stage, x, ly - 6, 26);
    text(ctx, name, x + 16, ly, 13, '#8a7a5e');
  });
}

function nextSeasonText(day) {
  const idx = Math.floor((day - 1) / DAYS_PER_SEASON);
  if (idx >= 3) return 'Winter is the last season — Frostleaf pays best here.';
  const next = ['Summer', 'Autumn', 'Winter'][idx];
  const daysLeft = DAYS_PER_SEASON - dayInSeason(day) + 1;
  const best = { Summer: 'Moonberry and Cloudmelon', Autumn: 'Emberoot', Winter: 'Frostleaf' }[next];
  return `Next: ${next} in ${daysLeft} day${daysLeft === 1 ? '' : 's'} — ${best} pay${next === 'Summer' ? '' : 's'} best there.`;
}

function drawStrip(ctx, state) {
  const L = LAYOUT.strip;
  panel(ctx, L.x, L.y, L.w, L.h);
  text(ctx, state.message, L.x + 16, L.y + 34, 17, INK);
  text(ctx, '1–6 pick a seed · Q watering can · E harvest basket · N end day · S sell · P pause', L.x + 16, L.y + 62, 14, '#8a7a5e');
}

function drawSummaryOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(60, 40, 20, 0.45)';
  ctx.fillRect(0, 0, W, H);
  const w = 560;
  const h = 300;
  const x = (W - w) / 2;
  const y = 200;
  panel(ctx, x, y, w, h);
  const s = state.summary;
  text(ctx, s.title, x + w / 2, y + 56, 26, INK, 'bold', 'center');
  const lines = s.lines;
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + 110 + i * 30, 17, INK, 'normal', 'center');
  });
  const btn = LAYOUT.summaryOk;
  ctx.fillStyle = GREEN_BTN;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  text(ctx, 'Keep gardening', btn.x + btn.w / 2, btn.y + 34, 18, '#ffffff', 'bold', 'center');
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(60, 40, 20, 0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Paused', W / 2, 380, 40, '#ffffff', 'bold', 'center');
  text(ctx, 'Press P or click anywhere to keep gardening', W / 2, 420, 18, '#ffe9b0', 'normal', 'center');
}

function drawYearEndOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(60, 40, 20, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = 620;
  const h = 360;
  const x = (W - w) / 2;
  const y = 180;
  panel(ctx, x, y, w, h);
  const won = state.shop.earned >= YEAR_GOAL;
  text(ctx, won ? 'A golden year!' : 'The year is done', x + w / 2, y + 60, 30, INK, 'bold', 'center');
  text(ctx, `You earned ¢${state.shop.earned} of the ¢${YEAR_GOAL} year goal.`, x + w / 2, y + 110, 19, INK, 'normal', 'center');
  text(ctx, won ? 'The market loved your garden — the goal is beaten.' : 'So close — plant in-season crops and water every night.', x + w / 2, y + 142, 16, '#6a6a55', 'normal', 'center');
  const left = basketCount(state.shop);
  if (left > 0) text(ctx, `${left} crop${left === 1 ? '' : 's'} still in the basket were not sold.`, x + w / 2, y + 172, 15, '#8a7a5e', 'normal', 'center');
  const btn = LAYOUT.yearEndRestart;
  ctx.fillStyle = GREEN_BTN;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  text(ctx, 'Play another year', btn.x + btn.w / 2, btn.y + 34, 18, '#ffffff', 'bold', 'center');
}
