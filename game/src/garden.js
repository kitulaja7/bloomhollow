// BLOOMHOLLOW — the garden itself: beds, plots, soil moisture, growth,
// weeds and harvest. Pure state + rules; drawing lives in render.js.
import {
  BED_COUNT, PLOTS_PER_BED, CROPS, WATER_LASTS_NIGHTS,
  WEEDS_PER_NIGHT, COMPOST_PER_HARVEST, FERTILIZER_BONUS_YIELD,
} from './config.js';
import { growthSpeed, cropInSeason } from './seasons.js';
import { pickInt, shuffle } from './random.js';

// A plot: crop null when empty, growth in nights of progress (float),
// water nights left, weed true when a weed is choking it, fed when composted.
export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, weed: false, fed: false };
}

export function newGarden() {
  const beds = [];
  for (let b = 0; b < BED_COUNT; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(emptyPlot());
    beds.push(plots);
  }
  return { beds };
}

// Growth stage 0..4 for a plot: 0 seed, 1 sprout, 2 growing, 3 almost, 4 ripe.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const def = CROPS[plot.crop];
  const frac = Math.min(1, plot.growth / def.days);
  if (frac >= 1) return 4;
  if (frac >= 0.75) return 3;
  if (frac >= 0.45) return 2;
  if (frac >= 0.15) return 1;
  return 0;
}

export function isRipe(plot) {
  return plot.crop !== null && stageOf(plot) === 4;
}

// Plant a seed. Returns 'ok' or a reason string when it cannot be planted.
export function plantSeed(garden, bed, plot, cropId, inventory) {
  const cell = garden.beds[bed][plot];
  if (cell.crop) return 'taken';
  if (cell.weed) return 'weedy';
  if ((inventory.seeds[cropId] || 0) <= 0) return 'noseed';
  inventory.seeds[cropId] -= 1;
  cell.crop = cropId;
  cell.growth = 0;
  cell.water = 0;
  cell.fed = false;
  return 'ok';
}

// Water a plot: wets the soil for WATER_LASTS_NIGHTS nights.
export function waterPlot(garden, bed, plot) {
  const cell = garden.beds[bed][plot];
  if (!cell.crop) return 'empty';
  if (cell.water > 0) return 'wet';
  cell.water = WATER_LASTS_NIGHTS;
  return 'ok';
}

// Pull a weed out of a plot.
export function pullWeed(garden, bed, plot) {
  const cell = garden.beds[bed][plot];
  if (!cell.weed) return 'noweed';
  cell.weed = false;
  return 'ok';
}

// Spread one compost on a planted plot: +1 yield at harvest.
export function feedPlot(garden, bed, plot, player) {
  const cell = garden.beds[bed][plot];
  if (!cell.crop) return 'empty';
  if (cell.fed) return 'fed';
  if (player.compost <= 0) return 'nocompost';
  player.compost -= 1;
  cell.fed = true;
  return 'ok';
}

// Harvest a ripe crop. Returns the units gained, or 0 when not ripe.
export function harvestPlot(garden, bed, plot, day, player) {
  const cell = garden.beds[bed][plot];
  if (!isRipe(cell)) return 0;
  const def = CROPS[cell.crop];
  let units = def.yield;
  if (cropInSeason(cell.crop, def, day)) units += 1;
  if (cell.fed) units += FERTILIZER_BONUS_YIELD;
  const earned = units * def.sell;
  player.coins += earned;
  player.earned += earned;
  player.harvests += units;
  player.harvested[cell.crop] = (player.harvested[cell.crop] || 0) + units;
  player.compost += COMPOST_PER_HARVEST;
  const cropId = cell.crop;
  garden.beds[bed][plot] = emptyPlot();
  return { crop: cropId, units, earned };
}

// Count plots in each state, for the HUD and the day summary.
export function gardenCounts(garden) {
  let planted = 0, ripe = 0, thirsty = 0, weeds = 0;
  for (const bed of garden.beds) {
    for (const cell of bed) {
      if (cell.crop) {
        planted++;
        if (isRipe(cell)) ripe++;
        else if (cell.water <= 0) thirsty++;
      }
      if (cell.weed) weeds++;
    }
  }
  return { planted, ripe, thirsty, weeds };
}

// One night passes: watered crops grow (weeds halve the gain, dry soil
// stalls them), water runs down, and fresh weeds sprout. Returns a summary.
export function endDay(garden, day, rng) {
  let grew = 0, stalled = 0, weedsSprouted = 0;
  for (const bed of garden.beds) {
    for (const cell of bed) {
      if (!cell.crop) continue;
      if (cell.water > 0) {
        let gain = growthSpeed(cell.crop, CROPS[cell.crop], day);
        if (cell.weed) gain *= 0.5;
        cell.growth += gain;
        cell.water -= 1;
        grew++;
      } else {
        stalled++;
      }
    }
  }
  // Weeds favour wet empty plots, then any empty plot.
  const empties = [];
  for (let b = 0; b < BED_COUNT; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const cell = garden.beds[b][p];
      if (!cell.crop && !cell.weed) empties.push({ b, p, wet: cell.water > 0 });
    }
  }
  shuffle(rng, empties);
  empties.sort((a, b) => (b.wet ? 1 : 0) - (a.wet ? 1 : 0));
  const n = Math.min(WEEDS_PER_NIGHT, empties.length, pickInt(rng, 1, WEEDS_PER_NIGHT + 1));
  for (let i = 0; i < n; i++) {
    garden.beds[empties[i].b][empties[i].p].weed = true;
    weedsSprouted++;
  }
  return { grew, stalled, weedsSprouted };
}
