// BLOOMHOLLOW — the gardener: coins, seed pouch, harvest basket, compost
// and the running score. The shop sells seeds; the basket sells itself.
import { CROPS, CROP_ORDER, START_COINS, START_SEEDS, GOAL_COINS } from './config.js';

// Fresh player state for a new game.
export function newPlayer() {
  return {
    coins: START_COINS,
    earned: 0,          // coins earned from harvests so far (the score base)
    harvests: 0,        // total crop units harvested
    compost: 0,
    seeds: { ...START_SEEDS },
    harvested: {},      // cropId -> units harvested (the harvest inventory)
    selected: 'tomato', // seed packet currently in hand
    tool: 'can',        // 'can' waters, 'shovel' pulls weeds, 'feed' composts
  };
}

// Buy one seed packet. Returns 'ok' or a reason string.
export function buySeed(player, cropId) {
  const def = CROPS[cropId];
  if (player.coins < def.cost) return 'poor';
  player.coins -= def.cost;
  player.seeds[cropId] = (player.seeds[cropId] || 0) + 1;
  return 'ok';
}

// Total seeds owned, across all five crops.
export function seedTotal(player) {
  return CROP_ORDER.reduce((n, id) => n + (player.seeds[id] || 0), 0);
}

// Total harvested units, across all crops.
export function harvestTotal(player) {
  return CROP_ORDER.reduce((n, id) => n + (player.harvested[id] || 0), 0);
}

// The score the end screen shows: coins earned plus 5 per harvested unit.
export function scoreOf(player) {
  return player.earned + player.harvests * 5;
}

// How close the gardener is to the season goal, 0..1.
export function goalProgress(player) {
  return Math.min(1, player.earned / GOAL_COINS);
}

// Has the gardener banked enough to win the season?
export function goalReached(player) {
  return player.earned >= GOAL_COINS;
}
