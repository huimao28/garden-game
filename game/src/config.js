// config.js — every number that tunes Four-Season Plot lives here.
// The game is one 24-day year: 4 seasons of 6 days, an 8x4 field of plots,
// 6 original crops, and a year goal of earning 800 coins.

export const GRID_COLS = 8;
export const GRID_ROWS = 4;
export const YEAR_DAYS = 24;
export const DAYS_PER_SEASON = 6;
export const YEAR_GOAL = 800;
export const START_COINS = 80;

// Seasons in year order. Winter stalls every crop except Frostleaf.
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#5da244', blurb: 'Gentle rain. Sunpetals and starcarrots love it.' },
  { id: 'summer', name: 'Summer', color: '#e0a92e', blurb: 'Long hot days. Berries swell fast.' },
  { id: 'autumn', name: 'Autumn', color: '#c96a2e', blurb: 'Crisp air. Emberoot digs deep.' },
  { id: 'winter', name: 'Winter', color: '#7fc4d6', blurb: 'Frost on the beds. Only frostleaf.' },
];

// The six crops. cost: coins to plant one seed. growDays: watered days to
// ripen (halved in the favourite season, since growth is 2x there).
// sell: base market price; +25% when sold in the crop's own season.
export const CROPS = [
  { id: 'sunpetal',  name: 'Sunpetal',  color: '#f2c230', cost: 3, growDays: 4, season: 'spring', sell: 7 },
  { id: 'starcarrot', name: 'Starcarrot', color: '#ef7d32', cost: 4, growDays: 5, season: 'spring', sell: 11 },
  { id: 'moonberry', name: 'Moonberry', color: '#8b5cf6', cost: 5, growDays: 5, season: 'summer', sell: 14 },
  { id: 'cloudmelon', name: 'Cloudmelon', color: '#4ade80', cost: 9, growDays: 8, season: 'summer', sell: 26 },
  { id: 'emberoot',  name: 'Emberoot',  color: '#e0492f', cost: 6, growDays: 5, season: 'autumn', sell: 16 },
  { id: 'frostleaf', name: 'Frostleaf', color: '#7fd4e8', cost: 4, growDays: 4, season: 'winter', sell: 10 },
];

export const SEASON_BONUS = 0.25; // +25% sell price in the crop's own season
export const FAVOURITE_GROWTH = 2; // watered growth in the favourite season
export const NORMAL_GROWTH = 1;
export const DRY_DAYS_TO_WITHER = 2;

// Seeds in the pouch when the year opens.
export const START_POUCH = { sunpetal: 3, starcarrot: 2, moonberry: 1, cloudmelon: 0, emberoot: 1, frostleaf: 0 };

// Each morning the seed merchant drops by: one of every seed, plus one
// extra of each crop whose season is current.
export const MORNING_RESTOCK = 1;
export const MORNING_RESTOCK_IN_SEASON_BONUS = 1;

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}
