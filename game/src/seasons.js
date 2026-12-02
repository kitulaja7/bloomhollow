// BLOOMHOLLOW — the season calendar: which season a day falls in, how far
// through the year the garden is, and whether a crop is in season.
import { DAYS_PER_SEASON, SEASON_COUNT, SEASONS } from './config.js';

// Season (0..3) and day-within-season (1..DAYS_PER_SEASON) for an absolute day.
export function seasonOf(day) {
  const idx = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASON_COUNT;
  const dayIn = ((day - 1) % DAYS_PER_SEASON) + 1;
  return { index: idx, def: SEASONS[idx], dayIn };
}

// Name of the season a day falls in.
export function seasonName(day) {
  return seasonOf(day).def.name;
}

// Is this crop in season on this day? In-season crops grow full speed and
// yield one extra unit; out-of-season crops grow at half speed.
export function cropInSeason(cropId, cropDef, day) {
  return cropDef.fav.includes(seasonName(day));
}

// Fraction of the year completed, 0..1, for the calendar progress bar.
export function yearProgress(day, finalDay) {
  return Math.min(1, Math.max(0, (day - 1) / finalDay));
}

// Growth speed multiplier for a crop on a day: 1 in season, 0.5 out of it,
// and 0.5 again in Winter for everything except the hardy radish.
export function growthSpeed(cropId, cropDef, day) {
  let speed = cropInSeason(cropId, cropDef, day) ? 1 : 0.5;
  if (seasonName(day) === 'Winter' && cropId !== 'radish') speed *= 0.5;
  return speed;
}
