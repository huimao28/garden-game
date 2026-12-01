// calendar.js — the 24-day year: 4 seasons of 6 days each.

import { DAYS_PER_SEASON, SEASONS, YEAR_DAYS } from './config.js';

export function seasonIndexForDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonForDay(day) {
  return SEASONS[seasonIndexForDay(day)];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function daysLeftInSeason(day) {
  return DAYS_PER_SEASON - dayInSeason(day) + 1;
}

export function daysLeftInYear(day) {
  return YEAR_DAYS - day + 1;
}

// "Day 11 of 24 · Summer, day 5 of 6"
export function dayLabel(day) {
  const season = seasonForDay(day);
  return `Day ${day} of ${YEAR_DAYS} · ${season.name}, day ${dayInSeason(day)} of ${DAYS_PER_SEASON}`;
}

// The season after the current one, or null in winter.
export function nextSeason(day) {
  const idx = seasonIndexForDay(day);
  return idx + 1 < SEASONS.length ? SEASONS[idx + 1] : null;
}

// Which crops pay best in a given season (for the "Pays best now" list).
export function bestPayingCrops(seasonId, crops, sellPriceFn) {
  return [...crops]
    .filter((c) => c.season === seasonId)
    .sort((a, b) => sellPriceFn(b, seasonId) - sellPriceFn(a, seasonId));
}
