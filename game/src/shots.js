// BLOOMHOLLOW — staged screenshot scenes. Each ?shot= name builds one
// deterministic garden state with the seeded RNG, so the four screenshots
// are real renders of the game's own code and identical on every run.
//   ?shot=cover   — title over a lush mid-summer garden, every growth stage
//   ?shot=water   — watering in progress: droplets, wet soil, sprouts
//   ?shot=harvest — autumn, ripe pumpkins and tomatoes, full baskets
//   ?shot=day     — day-summary panel over the garden at dusk
import { newGarden } from './garden.js';
import { newPlayer } from './player.js';
import { makeRng } from './random.js';

function baseState(day) {
  return {
    mode: 'play',
    day,
    garden: newGarden(),
    player: newPlayer(),
    particles: [],
    toast: '',
    toastLife: 0,
    action: null,
    shopOpen: false,
    hoverPlot: null,
    weedsPulled: 0,
    won: false,
    lastNight: { grew: 0, stalled: 0, weedsSprouted: 0 },
    rng: makeRng(1),
  };
}

// Fill a garden from a plan: rows of [crop, growth, water] per plot.
function fillGarden(state, plan) {
  for (let b = 0; b < plan.length; b++) {
    for (let p = 0; p < plan[b].length; p++) {
      const [crop, growth, water] = plan[b][p];
      if (!crop) continue;
      const cell = state.garden.beds[b][p];
      cell.crop = crop;
      cell.growth = growth;
      cell.water = water;
    }
  }
}

export function shotState(name) {
  if (name === 'cover') {
    // Summer day 10: the title over a garden showing every growth stage,
    // the gardener mid-water, seed + harvest bars full.
    const s = baseState(10);
    s.mode = 'title';
    s.action = 'water';
    fillGarden(s, [
      [['radish', 1, 1], ['carrot', 1.2, 1], ['tomato', 2.4, 1], ['sunflower', 3, 1], ['pumpkin', 4.2, 1], ['tomato', 3, 1]],
      [['carrot', 0.2, 1], ['radish', 1, 1], ['pumpkin', 1.5, 1], ['tomato', 1.8, 1], ['carrot', 2, 1], ['sunflower', 2.2, 1]],
      [['tomato', 3, 1], ['pumpkin', 5, 1], ['carrot', 2, 0], ['radish', 1, 1], ['sunflower', 3, 1], ['tomato', 0.4, 1]],
      [['sunflower', 1, 1], ['tomato', 2.6, 1], ['pumpkin', 3.5, 1], ['carrot', 0.6, 1], ['radish', 1, 1], ['pumpkin', 5, 1]],
    ]);
    s.player.coins = 180;
    s.player.earned = 480;
    s.player.harvests = 14;
    s.player.harvested = { radish: 6, carrot: 4, tomato: 4 };
    s.player.compost = 3;
    s.player.seeds = { radish: 5, carrot: 4, tomato: 3, sunflower: 2, pumpkin: 2 };
    s.player.selected = 'tomato';
    spawnShower(s, 2, 2);
    return s;
  }
  if (name === 'water') {
    // Summer day 9: watering the tomato bed — droplets in the air, wet
    // soil glistening, sprouts and young plants in every bed.
    const s = baseState(9);
    s.action = 'water';
    fillGarden(s, [
      [['radish', 1, 1], ['carrot', 0.8, 1], ['tomato', 1.2, 1], ['sunflower', 1.5, 1], ['pumpkin', 1, 1], ['tomato', 0.5, 1]],
      [['carrot', 0.3, 1], ['radish', 0.9, 1], ['pumpkin', 0.6, 1], ['tomato', 1.8, 1], ['carrot', 1.4, 1], ['sunflower', 2, 1]],
      [['tomato', 0.2, 1], ['pumpkin', 0.8, 1], ['carrot', 1.1, 0], ['radish', 0.5, 1], ['sunflower', 1, 1], ['tomato', 2.2, 1]],
      [['sunflower', 0.4, 1], ['tomato', 0.9, 1], ['pumpkin', 0.3, 1], ['carrot', 0.7, 1], ['radish', 0.2, 1], ['pumpkin', 0.9, 1]],
    ]);
    s.garden.beds[2][2].weed = true;
    s.player.coins = 90;
    s.player.earned = 150;
    s.player.harvests = 6;
    s.player.harvested = { radish: 4, carrot: 2 };
    s.player.seeds = { radish: 6, carrot: 5, tomato: 4, sunflower: 3, pumpkin: 2 };
    s.toast = 'Watered! Wet soil grows crops overnight.';
    s.toastLife = 999;
    spawnShower(s, 1, 2);
    spawnShower(s, 2, 2);
    return s;
  }
  if (name === 'harvest') {
    // Autumn day 18: pumpkins and tomatoes ripe, baskets full, goal near.
    const s = baseState(18);
    fillGarden(s, [
      [['pumpkin', 5, 1], ['tomato', 3, 1], ['pumpkin', 5, 1], ['tomato', 3, 1], ['sunflower', 3, 1], ['pumpkin', 4.6, 1]],
      [['tomato', 3, 1], ['pumpkin', 5, 1], ['carrot', 2, 1], ['tomato', 2.8, 1], ['pumpkin', 5, 1], ['carrot', 1.6, 1]],
      [['pumpkin', 5, 1], ['tomato', 3, 1], ['sunflower', 3, 1], ['pumpkin', 4.9, 1], ['tomato', 3, 1], ['radish', 1, 1]],
      [['carrot', 2, 0], ['pumpkin', 5, 1], ['tomato', 3, 1], ['sunflower', 2.6, 1], ['pumpkin', 5, 1], ['tomato', 2.4, 1]],
    ]);
    s.player.coins = 420;
    s.player.earned = 980;
    s.player.harvests = 31;
    s.player.harvested = { pumpkin: 9, tomato: 12, carrot: 6, radish: 4 };
    s.player.compost = 6;
    s.player.seeds = { radish: 3, carrot: 2, tomato: 2, sunflower: 1, pumpkin: 1 };
    s.player.selected = 'pumpkin';
    s.toast = 'Ripe! Click a glowing crop to harvest it.';
    s.toastLife = 999;
    spawnSparkles(s);
    return s;
  }
  if (name === 'day') {
    // End of spring day 7: the day-summary panel over the garden at dusk.
    const s = baseState(8);
    s.mode = 'summary';
    s.lastNight = { grew: 9, stalled: 3, weedsSprouted: 2 };
    fillGarden(s, [
      [['radish', 1, 0], ['carrot', 1.5, 0], ['tomato', 1.2, 0], ['sunflower', 1.8, 0], ['pumpkin', 1, 0], ['tomato', 0.8, 0]],
      [['carrot', 0.5, 0], ['radish', 1, 0], ['pumpkin', 0.7, 0], ['tomato', 2, 0], ['carrot', 1.9, 0], ['sunflower', 2.4, 0]],
      [['tomato', 0.3, 0], ['pumpkin', 0.9, 0], ['carrot', 0.4, 0], ['radish', 1, 0], ['sunflower', 0.6, 0], ['tomato', 1.4, 0]],
      [['sunflower', 0.8, 0], ['tomato', 1.1, 0], ['pumpkin', 0.5, 0], ['carrot', 0.9, 0], ['radish', 0.4, 0], ['pumpkin', 1.2, 0]],
    ]);
    s.garden.beds[1][4].weed = true;
    s.garden.beds[3][1].weed = true;
    s.player.coins = 120;
    s.player.earned = 310;
    s.player.harvests = 9;
    s.player.harvested = { radish: 5, carrot: 4 };
    s.player.compost = 2;
    s.player.seeds = { radish: 4, carrot: 3, tomato: 3, sunflower: 2, pumpkin: 1 };
    return s;
  }
  return null;
}

// Water droplets arcing from the gardener's can toward a plot.
function spawnShower(state, bed, plot) {
  const x0 = 132, y0 = 360;
  const tx = 168 + plot * 165 + 80, ty = 118 + bed * 125 + 50;
  for (let i = 0; i < 14; i++) {
    const t = i / 14;
    state.particles.push({
      x: x0 + (tx - x0) * t, y: y0 + (ty - y0) * t - Math.sin(t * Math.PI) * 60,
      vx: 0, vy: 0, life: 999, max: 999, size: 3.5, color: '#4fc3f7',
    });
  }
}

// Golden sparkles over ripe crops.
function spawnSparkles(state) {
  for (let b = 0; b < 4; b++) {
    for (let p = 0; p < 6; p++) {
      const cell = state.garden.beds[b][p];
      if (cell.crop && cell.growth >= 3) {
        state.particles.push({
          x: 168 + p * 165 + 110, y: 118 + b * 125 + 20,
          vx: 0, vy: 0, life: 999, max: 999, size: 3, color: '#fff176',
        });
      }
    }
  }
}

// The four shots, in dossier order: the cover first, then the rest.
export const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=cover&seed=1' },
  { name: '2-water.jpg', query: '?shot=water&seed=1' },
  { name: '3-harvest.jpg', query: '?shot=harvest&seed=1' },
  { name: '4-day.jpg', query: '?shot=day&seed=1' },
];
