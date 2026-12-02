// BLOOMHOLLOW — boot + frame loop + state machine. Owns the game state,
// turns clicks and keys into garden actions, and hands each frame to render.
// Staged shots (?shot=cover|water|harvest|day) render a fixed scene and stop
// the loop after one frame so screenshots are pixel-stable.
import { VIEW_W, VIEW_H, CROPS, CROP_ORDER, FINAL_DAY, GOAL_COINS } from './config.js';
import { newGarden, plantSeed, waterPlot, pullWeed, feedPlot, harvestPlot,
  endDay, gardenCounts, isRipe, stageOf } from './garden.js';
import { newPlayer, buySeed, goalReached, scoreOf } from './player.js';
import { seasonOf } from './seasons.js';
import { newInput, bindInput, wasPressed, endFrame } from './input.js';
import { sfx } from './audio.js';
import { drawGame, plotRect, seedPacketRect, END_DAY_BTN,
  TOOL_BTNS, BED_Y, BED_H, BED_X, BED_W } from './render.js';
import { shotState } from './shots.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = parseInt(params.get('seed') || '0', 10);

// ---- state ----
function freshState() {
  return {
    mode: 'title',           // title | play | summary | end
    day: 1,
    garden: newGarden(),
    player: newPlayer(),
    particles: [],
    toast: '',
    toastLife: 0,
    action: null,            // 'water' while the can is pouring
    actionLife: 0,
    shopOpen: false,
    hoverPlot: null,
    weedsPulled: 0,
    won: false,
    lastNight: { grew: 0, stalled: 0, weedsSprouted: 0 },
    rng: makeRng(seedParam || (Date.now() % 2147483647)),
  };
}

let state = shotName ? shotState(shotName) : freshState();
if (!state) state = freshState();
const input = bindInput(newInput(), canvas);

// ---- helpers ----
function toast(msg, secs) {
  state.toast = msg;
  state.toastLife = (secs || 2.4) * 60;
}

function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 90) * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 40, max: 40, size: 2 + Math.random() * 3, color,
    });
  }
}

function plotAt(mx, my) {
  for (let b = 0; b < 4; b++) {
    if (my < BED_Y[b] || my > BED_Y[b] + BED_H) continue;
    for (let p = 0; p < 6; p++) {
      const r = plotRect(b, p);
      if (mx >= r.x && mx <= r.x + r.w) return { bed: b, plot: p };
    }
  }
  return null;
}

function inRect(mx, my, r) {
  return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
}

// ---- actions ----
function clickPlot(bed, plot) {
  const cell = state.garden.beds[bed][plot];
  const r = plotRect(bed, plot);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (cell.weed && state.player.tool === 'shovel') {
    pullWeed(state.garden, bed, plot);
    state.weedsPulled++;
    burst(cx, cy, '#33691e', 10, 70);
    sfx.weed();
    toast('Weed pulled — the bed breathes again.');
    return;
  }
  if (cell.weed) { toast('A weed chokes this plot — pick the shovel (C).'); sfx.error(); return; }
  if (isRipe(cell)) {
    const got = harvestPlot(state.garden, bed, plot, state.day, state.player);
    burst(cx, cy, '#ffd54f', 16, 110);
    burst(cx, cy, CROPS[got.crop].fruit, 10, 80);
    sfx.harvest(); sfx.coin();
    toast('Harvested ' + got.units + '× ' + CROPS[got.crop].name + '  +' + got.earned + '¢!');
    return;
  }
  if (!cell.crop) {
    const res = plantSeed(state.garden, bed, plot, state.player.selected, state.player);
    if (res === 'ok') {
      burst(cx, cy + 20, '#8d6e63', 8, 50);
      sfx.plant();
      toast('Planted ' + CROPS[state.player.selected].name + ' — water it tonight!');
    } else if (res === 'noseed') {
      toast('Out of ' + CROPS[state.player.selected].name + ' seeds — visit the Seed Shop (B).');
      sfx.error();
    }
    return;
  }
  // Planted but not ripe: water it (or feed it with compost).
  if (state.player.tool === 'feed') {
    const res = feedPlot(state.garden, bed, plot, state.player);
    if (res === 'ok') { burst(cx, cy, '#ffb74d', 12, 70); sfx.plant(); toast('Compost fed — +1 yield at harvest.'); }
    else if (res === 'nocompost') { toast('No compost yet — harvest crops to make some.'); sfx.error(); }
    else if (res === 'fed') { toast('Already fed — water it instead.'); sfx.error(); }
    return;
  }
  const res = waterPlot(state.garden, bed, plot);
  if (res === 'ok') {
    state.action = 'water';
    state.actionLife = 30;
    for (let i = 0; i < 12; i++) {
      state.particles.push({
        x: cx - 30 + Math.random() * 60, y: cy - 40,
        vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 60,
        life: 26, max: 26, size: 3, color: '#4fc3f7',
      });
    }
    sfx.water();
    toast('Watered! It will grow overnight.');
  } else if (res === 'wet') {
    toast('Already wet — it will grow tonight.');
  }
}

function endTheDay() {
  if (state.day >= FINAL_DAY) { finishSeason(); return; }
  const night = endDay(state.garden, state.day, state.rng);
  state.lastNight = night;
  state.day += 1;
  state.mode = 'summary';
  sfx.night();
}

function finishSeason() {
  state.won = goalReached(state.player);
  state.mode = 'end';
  if (state.won) sfx.win();
}

function restart() {
  state = freshState();
  state.mode = 'play';
}

// ---- click handling ----
function handleClick() {
  const mx = input.mouseX, my = input.mouseY;
  if (state.mode === 'title') { state.mode = 'play'; sfx.plant(); return; }
  if (state.mode === 'summary') { state.mode = 'play'; return; }
  if (state.mode === 'end') { restart(); return; }
  if (state.shopOpen) {
    // Buy buttons: one per crop row.
    for (let i = 0; i < CROP_ORDER.length; i++) {
      const y = 232 + i * 56;
      if (inRect(mx, my, { x: 830, y: y + 8, w: 70, h: 32 })) {
        const res = buySeed(state.player, CROP_ORDER[i]);
        if (res === 'ok') { sfx.coin(); toast('Bought 1× ' + CROPS[CROP_ORDER[i]].name + ' seed.'); }
        else { sfx.error(); toast('Not enough coins for ' + CROPS[CROP_ORDER[i]].name + '.'); }
        return;
      }
    }
    state.shopOpen = false;
    return;
  }
  // Seed packets: click the packet to select it, click its BUY line to buy one.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const r = seedPacketRect(i);
    if (inRect(mx, my, r)) {
      if (my > r.y + 70) {
        const res = buySeed(state.player, CROP_ORDER[i]);
        if (res === 'ok') { sfx.coin(); toast('Bought 1× ' + CROPS[CROP_ORDER[i]].name + ' seed.'); }
        else { sfx.error(); toast('Not enough coins for ' + CROPS[CROP_ORDER[i]].name + ' — harvest first.'); }
      } else {
        state.player.selected = CROP_ORDER[i];
        sfx.plant();
      }
      return;
    }
  }
  // Tool buttons.
  for (const b of TOOL_BTNS) {
    if (inRect(mx, my, b)) {
      state.player.tool = b.tool;
      sfx.plant();
      return;
    }
  }
  if (inRect(mx, my, END_DAY_BTN)) { endTheDay(); return; }
  // Garden plots.
  const hit = plotAt(mx, my);
  if (hit) clickPlot(hit.bed, hit.plot);
}

// ---- keys ----
function handleKeys() {
  if (wasPressed(input, 'r') && state.mode === 'end') restart();
  if (state.mode !== 'play') return;
  for (let i = 0; i < 5; i++) {
    if (wasPressed(input, String(i + 1))) state.player.selected = CROP_ORDER[i];
  }
  if (wasPressed(input, 'c')) {
    state.player.tool = state.player.tool === 'can' ? 'shovel' : state.player.tool === 'shovel' ? 'feed' : 'can';
    toast(state.player.tool === 'can' ? 'Watering can in hand.' : state.player.tool === 'shovel' ? 'Shovel in hand — click weeds.' : 'Compost in hand — click a crop to feed it.');
  }
  if (wasPressed(input, 'f')) state.player.tool = 'feed';
  if (wasPressed(input, 'b')) state.shopOpen = !state.shopOpen;
  if (wasPressed(input, 'n')) endTheDay();
  if (wasPressed(input, ' ')) endTheDay();
}

// ---- frame loop ----
function frame() {
  // Hover tracking for the plot highlight.
  state.hoverPlot = state.mode === 'play' && !state.shopOpen ? plotAt(input.mouseX, input.mouseY) : null;
  if (input.clicked) handleClick();
  handleKeys();
  // Particles.
  for (const p of state.particles) {
    p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 160 / 60; p.life -= 1;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < VIEW_H);
  if (state.actionLife > 0) { state.actionLife -= 1; if (state.actionLife === 0) state.action = null; }
  if (state.toastLife > 0) state.toastLife -= 1;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGame(ctx, state);
  endFrame(input);
  if (!shotName) requestAnimationFrame(frame);
}

// Staged shots render once and stop (deterministic pixels, no animation).
if (shotName) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGame(ctx, state);
  document.title = 'BLOOMHOLLOW shot:' + shotName;
} else {
  requestAnimationFrame(frame);
}

// Expose the live state for the playtest driver (debugging only).
window.__bloomhollow = { get state() { return state; }, gardenCounts, stageOf, scoreOf };
