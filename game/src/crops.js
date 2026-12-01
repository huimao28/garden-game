// crops.js — growth stages, season affinity and market prices.

// Growth stages, 0..3. A crop is ready to pick at stage 3.
export const STAGES = ['seed', 'sprout', 'growing', 'ready'];
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ripe'];

// Stage from watered-growth progress: progress reaches growDays at ripe.
export function stageFor(progress, growDays) {
  if (progress >= growDays) return 3;
  if (progress >= growDays * 0.66) return 2;
  if (progress >= growDays * 0.33) return 1;
  return 0;
}

export function isReady(progress, growDays) {
  return progress >= growDays;
}

// True when the crop is in its favourite season right now.
export function isInSeason(crop, seasonId) {
  return crop.season === seasonId;
}

// Market price: base, +25% in the crop's own season (rounded to whole coins).
export function sellPrice(crop, seasonId) {
  return isInSeason(crop, seasonId) ? Math.round(crop.sell * 1.25) : crop.sell;
}

// Watered overnight growth: 2 in the favourite season, 1 otherwise.
// In winter every crop except Frostleaf is stalled at 0.
export function overnightGrowth(crop, seasonId) {
  if (seasonId === 'winter' && crop.id !== 'frostleaf') return 0;
  return isInSeason(crop, seasonId) ? 2 : 1;
}

// One-line description for the field-notes strip.
export function cropBlurb(crop, seasonId) {
  const price = sellPrice(crop, seasonId);
  const days = crop.growDays;
  const seasonWord = isInSeason(crop, seasonId) ? 'in season' : `loves ${crop.season}`;
  return `${crop.name} selected — ${days} watered days, sells ¢${crop.sell} (¢${price} ${seasonWord}).`;
}
