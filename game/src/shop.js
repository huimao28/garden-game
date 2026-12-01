// shop.js — coins, the seed pouch and the harvest basket.

import { CROPS, START_COINS, START_POUCH } from './config.js';
import { sellPrice } from './crops.js';

export function createShop() {
  return {
    coins: START_COINS,
    earned: 0, // coins earned from selling, counted toward the year goal
    pouch: { ...START_POUCH },
    basket: {}, // cropId -> count
  };
}

export function basketCount(shop) {
  return Object.values(shop.basket).reduce((a, b) => a + b, 0);
}

export function basketValue(shop, seasonId) {
  let total = 0;
  for (const [id, count] of Object.entries(shop.basket)) {
    const crop = CROPS.find((c) => c.id === id);
    if (crop) total += sellPrice(crop, seasonId) * count;
  }
  return total;
}

export function addToBasket(shop, cropId) {
  shop.basket[cropId] = (shop.basket[cropId] ?? 0) + 1;
}

// Sell the whole basket at today's market prices. Returns coins gained.
export function sellBasket(shop, seasonId) {
  const value = basketValue(shop, seasonId);
  if (value <= 0) return 0;
  shop.coins += value;
  shop.earned += value;
  shop.basket = {};
  return value;
}

// Planting costs the seed's price in coins and one seed from the pouch.
export function canPlant(shop, crop) {
  return shop.coins >= crop.cost && (shop.pouch[crop.id] ?? 0) > 0;
}

export function payForSeed(shop, crop) {
  if (!canPlant(shop, crop)) return false;
  shop.coins -= crop.cost;
  shop.pouch[crop.id] -= 1;
  return true;
}

// The morning seed delivery: one of every seed, one extra in-season seed.
export function morningRestock(shop, seasonId) {
  for (const crop of CROPS) {
    shop.pouch[crop.id] = (shop.pouch[crop.id] ?? 0) + 1;
    if (crop.season === seasonId) shop.pouch[crop.id] += 1;
  }
}
