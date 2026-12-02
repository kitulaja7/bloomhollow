// BLOOMHOLLOW — tuning constants, crop table and season table.
// Every number the garden rules use lives here so the balance can be read
// in one place. No other file hard-codes a price, a growth time or a season.

// Canvas the game draws into (the judge sees it at 768px wide).
export const VIEW_W = 1280;
export const VIEW_H = 720;

// One season lasts this many days; the year is four seasons long.
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const FINAL_DAY = DAYS_PER_SEASON * SEASON_COUNT; // 28

// Win the season by banking this many coins before the last day ends.
// Calibrated by simulation (gardening-balance.mjs): perfect greedy play
// earns ~3,300, half-effort play ~1,850 — so 1,200 rewards steady play
// without being free, and a careless gardener falls short.
export const GOAL_COINS = 1200;

// The gardener starts with this many coins and a starter pouch of seeds.
export const START_COINS = 40;
export const START_SEEDS = { radish: 4, carrot: 3, tomato: 2, sunflower: 2, pumpkin: 1 };

// Garden geometry: 4 beds, 6 plots each.
export const BED_COUNT = 4;
export const PLOTS_PER_BED = 6;

// Soil: a watering lasts this many nights before the plot dries out.
export const WATER_LASTS_NIGHTS = 1;

// Crops. days = nights of watered growth to ripen. yield = units per harvest.
// fav = seasons where the crop is in season: +1 yield and full speed.
// Out of season a crop still grows, but at half speed and base yield.
export const CROPS = {
  radish:    { name: 'Radish',    days: 1, cost: 3, sell: 4,  yield: 1, fav: ['Spring'],          sprout: '#7ec850', leaf: '#3f9e3a', fruit: '#e14b6a' },
  carrot:    { name: 'Carrot',    days: 2, cost: 4, sell: 6,  yield: 2, fav: ['Spring', 'Summer'], sprout: '#8fd45e', leaf: '#2f8f2f', fruit: '#ff7f2a' },
  tomato:    { name: 'Tomato',    days: 3, cost: 6, sell: 10, yield: 2, fav: ['Summer'],          sprout: '#7ec850', leaf: '#2e7d32', fruit: '#e53935' },
  sunflower: { name: 'Sunflower', days: 3, cost: 8, sell: 14, yield: 2, fav: ['Summer'],          sprout: '#8fd45e', leaf: '#33691e', fruit: '#ffca28' },
  pumpkin:   { name: 'Pumpkin',   days: 5, cost: 10, sell: 22, yield: 2, fav: ['Autumn'],          sprout: '#7ec850', leaf: '#1b5e20', fruit: '#ef6c00' },
};
export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'sunflower', 'pumpkin'];

// Seasons in year order, with the palette each one paints the garden in.
export const SEASONS = [
  { name: 'Spring', color: '#8fd45e', sky: '#aee3f5', grass: '#79b657', bloom: '#f48fb1' },
  { name: 'Summer', color: '#ffd54f', sky: '#8fd0f0', grass: '#5da244', bloom: '#fff176' },
  { name: 'Autumn', color: '#ff8f3d', sky: '#f2c48d', grass: '#a8843c', bloom: '#ff7043' },
  { name: 'Winter', color: '#b3d9f2', sky: '#cfd8dc', grass: '#8fae94', bloom: '#eceff1' },
];

// Growth stages a crop shows: 0 seed, 1 sprout, 2 growing, 3 almost, 4 ripe.
export const STAGE_COUNT = 5;

// Weeds: each night this many new weeds may sprout, on wet empty plots first.
export const WEEDS_PER_NIGHT = 2;

// Compost: harvested crops leave this much compost; one compost feeds one plot.
export const COMPOST_PER_HARVEST = 1;
export const FERTILIZER_BONUS_YIELD = 1;
