// BLOOMHOLLOW — every pixel the game draws: sky, beds, crops at five
// growth stages, the gardener with her watering can, the season calendar,
// the seed + harvest inventory, and the title / summary / end screens.
// All drawing is plain canvas 2D, no images, so the game loads offline.
import { VIEW_W, VIEW_H, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON,
  FINAL_DAY, GOAL_COINS } from './config.js';
import { seasonOf, yearProgress } from './seasons.js';
import { stageOf, isRipe, gardenCounts } from './garden.js';
import { seedTotal, harvestTotal, goalProgress, scoreOf } from './player.js';

// ---- layout (shared with main.js hit-testing) ----
export const TOP_H = 64;
export const BOTTOM_Y = 600;
export const BED_X = 168;
export const BED_W = 984;
export const BED_Y = [118, 243, 368, 493];
export const BED_H = 92;
export const PLOT_GAP = 10;
export const PLOT_W = (BED_W - (6 - 1) * PLOT_GAP) / 6;

export function plotRect(bed, plot) {
  return {
    x: BED_X + plot * (PLOT_W + PLOT_GAP),
    y: BED_Y[bed],
    w: PLOT_W,
    h: BED_H,
  };
}

export function seedPacketRect(i) {
  return { x: 16 + i * 146, y: BOTTOM_Y + 8, w: 138, h: 104 };
}

export const END_DAY_BTN = { x: 1118, y: BOTTOM_Y + 64, w: 146, h: 44 };
export const TOOL_BTNS = [
  { tool: 'can', x: 962, y: BOTTOM_Y + 12, w: 146, h: 44, label: 'Water' },
  { tool: 'shovel', x: 1118, y: BOTTOM_Y + 12, w: 146, h: 44, label: 'Weed' },
  { tool: 'feed', x: 962, y: BOTTOM_Y + 64, w: 146, h: 44, label: 'Compost' },
];

// ---- small drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || 'bold') + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#ffca28';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '¢', x, y + 1, r + 6, '#8d6e00', 'center');
}

// ---- the garden world ----
function drawSky(ctx, state) {
  const s = seasonOf(state.day);
  ctx.fillStyle = s.def.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun (or pale winter sun) + a few clouds.
  ctx.fillStyle = state.day > 21 ? '#fff9c4' : '#ffeb3b';
  ctx.beginPath(); ctx.arc(1190, 96, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, cw] of [[300, 92, 90], [640, 80, 110], [980, 100, 80]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, cw / 2, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawGrass(ctx, state) {
  const s = seasonOf(state.day);
  ctx.fillStyle = s.def.grass;
  ctx.fillRect(0, TOP_H, VIEW_W, BOTTOM_Y - TOP_H);
  // Mown stripes across the lawn.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 6; i++) {
    if (i % 2 === 0) ctx.fillRect(0, TOP_H + i * 90, VIEW_W, 90);
  }
  // Decorative flowers and tufts that change colour with the season.
  const rngPos = [[40, 150], [60, 560], [1230, 170], [1215, 560], [640, 580], [90, 90]];
  for (const [x, y] of rngPos) {
    ctx.fillStyle = s.def.bloom;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff59d';
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBed(ctx, state, bed) {
  const y = BED_Y[bed];
  // Wooden bed frame.
  ctx.fillStyle = '#8d5a2b';
  rr(ctx, BED_X - 10, y - 8, BED_W + 20, BED_H + 16, 10); ctx.fill();
  ctx.fillStyle = '#a9743f';
  rr(ctx, BED_X - 6, y - 4, BED_W + 12, BED_H + 8, 8); ctx.fill();
  for (let p = 0; p < 6; p++) {
    const r = plotRect(bed, p);
    const cell = state.garden.beds[bed][p];
    // Soil: wet plots are dark and glisten, dry plots are pale and dusty.
    ctx.fillStyle = cell.water > 0 ? '#4a2f1d' : '#7a5230';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.fillStyle = cell.water > 0 ? '#5d3d24' : '#8a5f38';
    rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 6); ctx.fill();
    if (cell.water > 0) {
      ctx.fillStyle = 'rgba(120,180,255,0.35)';
      ctx.beginPath(); ctx.ellipse(r.x + r.w * 0.3, r.y + r.h * 0.75, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r.x + r.w * 0.7, r.y + r.h * 0.6, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawCrop(ctx, cell, r);
    if (cell.weed) drawWeed(ctx, r);
    if (cell.fed) {
      text(ctx, '✦', r.x + r.w - 12, r.y + 14, 16, '#ffd54f', 'center');
    }
  }
  // Bed label: A B C D down the left edge.
  text(ctx, 'BED ' + 'ABCD'[bed], BED_X - 22, y + BED_H / 2, 15, '#5d4037', 'right');
}

function drawCrop(ctx, cell, r) {
  if (!cell.crop) return;
  const def = CROPS[cell.crop];
  const stage = stageOf(cell);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 10;
  if (stage === 0) {
    // Seeds: three little dots in a row.
    ctx.fillStyle = '#d7ccc8';
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.arc(cx + dx, base - 4, 3.5, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  const h = [0, 22, 34, 46, 54][stage];
  const sway = stage >= 2 ? Math.sin(Date.now() / 900 + cx) * 1.5 : 0;
  // Stem.
  ctx.strokeStyle = def.leaf; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, base); ctx.quadraticCurveTo(cx + sway, base - h / 2, cx + sway * 2, base - h); ctx.stroke();
  // Leaves.
  ctx.fillStyle = def.leaf;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * 13, base - h * 0.55, 15, 7, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 1) {
    ctx.beginPath(); ctx.ellipse(cx - 8, base - 14, 9, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 8, base - 14, 9, 4, 0.5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (stage >= 3) {
    // Buds, then fruit in the crop's own colour.
    const fruits = stage === 4 ? 3 : 1;
    for (let i = 0; i < fruits; i++) {
      const fx = cx + [-16, 2, 16][i] + sway;
      const fy = base - h * 0.55 - (i === 1 ? 12 : 0);
      const fr = stage === 4 ? (cell.crop === 'pumpkin' ? 13 : 10) : 5;
      ctx.fillStyle = stage === 4 ? def.fruit : '#c8e6c9';
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();
      if (cell.crop === 'sunflower' && stage === 4) {
        ctx.fillStyle = '#5d4037';
        ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
      }
      if (cell.crop === 'carrot' && stage === 4) {
        ctx.fillStyle = '#2f8f2f';
        ctx.beginPath(); ctx.ellipse(fx, fy - fr - 3, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (stage === 4) {
    // Ripe sparkle so a ready crop reads at a glance.
    ctx.fillStyle = '#fff176';
    const sx = cx + 24, sy = base - h - 6;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 2, sy - 2); ctx.lineTo(sx + 7, sy); ctx.lineTo(sx + 2, sy + 2);
    ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 2, sy + 2); ctx.lineTo(sx - 7, sy); ctx.lineTo(sx - 2, sy - 2);
    ctx.closePath(); ctx.fill();
  }
}

function drawWeed(ctx, r) {
  const cx = r.x + 18, base = r.y + r.h - 8;
  ctx.strokeStyle = '#33691e'; ctx.lineWidth = 3;
  for (const dx of [-6, 0, 6]) {
    ctx.beginPath(); ctx.moveTo(cx + dx, base); ctx.quadraticCurveTo(cx + dx * 1.6, base - 16, cx + dx * 2, base - 26); ctx.stroke();
  }
  ctx.fillStyle = '#7b1fa2';
  ctx.beginPath(); ctx.arc(cx + 12, base - 26, 4, 0, Math.PI * 2); ctx.fill();
  text(ctx, '!', cx + 12, base - 40, 13, '#c62828', 'center');
}

// The gardener stands left of the beds, watering can in hand. When she
// waters, the can tilts and droplets fall (main.js spawns the particles).
function drawGardener(ctx, state) {
  const x = 96, y = 330;
  const watering = state.action === 'water';
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 78, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
  // Dress + apron.
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath(); ctx.moveTo(x - 20, y + 78); ctx.lineTo(x - 12, y + 8); ctx.lineTo(x + 12, y + 8); ctx.lineTo(x + 20, y + 78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath(); ctx.moveTo(x - 12, y + 22); ctx.lineTo(x + 12, y + 22); ctx.lineTo(x + 9, y + 70); ctx.lineTo(x - 9, y + 70); ctx.closePath(); ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath(); ctx.arc(x, y - 6, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdd835';
  ctx.beginPath(); ctx.ellipse(x, y - 16, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 12, y - 30, 24, 14);
  // Arm + watering can, tilted while watering.
  const canX = x + 34, canY = y + 34;
  ctx.strokeStyle = '#ffcc9e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 10, y + 18); ctx.lineTo(canX - 6, canY - 4); ctx.stroke();
  ctx.save();
  ctx.translate(canX, canY);
  ctx.rotate(watering ? -0.5 : -0.12);
  ctx.fillStyle = '#78909c';
  rr(ctx, -16, -12, 32, 24, 6); ctx.fill();
  ctx.fillStyle = '#607d8b';
  ctx.fillRect(-20, -16, 8, 6);
  ctx.strokeStyle = '#78909c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(30, 2); ctx.stroke();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath(); ctx.arc(31, 3, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text(ctx, 'MIRA', x, y - 66, 14, '#37474f', 'center');
}

// ---- HUD: coins, season calendar, goal ----
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(27, 47, 24, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  // Coins + score, left.
  coinIcon(ctx, 30, 22, 13);
  text(ctx, String(state.player.coins), 50, 23, 26, '#ffecb3', 'left');
  text(ctx, 'SCORE ' + scoreOf(state.player), 50, 48, 14, '#c8e6c9', 'left');
  text(ctx, 'GOAL ' + state.player.earned + ' / ' + GOAL_COINS + ' coins', 210, 23, 18, '#ffffff', 'left');
  const gw = 220;
  ctx.fillStyle = '#37474f'; rr(ctx, 210, 38, gw, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffd54f'; rr(ctx, 210, 38, gw * goalProgress(state.player), 12, 6); ctx.fill();
  // Season calendar, centre: four seasons, seven day-dots each.
  const calX = 560, calY = 10;
  text(ctx, 'SEASON CALENDAR', calX + 130, calY + 4, 12, '#b0bec5', 'center');
  const s = seasonOf(state.day);
  for (let i = 0; i < 4; i++) {
    const sx = calX + i * 66;
    const active = i === s.index;
    ctx.fillStyle = active ? SEASONS[i].color : 'rgba(255,255,255,0.16)';
    rr(ctx, sx, calY + 12, 60, 38, 6); ctx.fill();
    text(ctx, SEASONS[i].name.toUpperCase(), sx + 30, calY + 24, 12, active ? '#1b2f18' : '#eceff1', 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dx = sx + 8 + d * 7;
      const done = i < s.index || (i === s.index && d < s.dayIn);
      const today = i === s.index && d === s.dayIn - 1;
      ctx.fillStyle = today ? '#ffffff' : done ? '#1b2f18' : 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(dx, calY + 42, today ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Day + date, right.
  text(ctx, 'DAY ' + state.day + ' / ' + FINAL_DAY, 1252, 23, 24, '#ffffff', 'right');
  text(ctx, s.def.name + ' · day ' + s.dayIn + ' of ' + DAYS_PER_SEASON, 1252, 48, 14, '#ffe082', 'right');
}

// ---- bottom bar: seed packets, harvest basket, tools ----
function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(27, 47, 24, 0.92)';
  ctx.fillRect(0, BOTTOM_Y, VIEW_W, VIEW_H - BOTTOM_Y);
  // Seed packets.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const def = CROPS[id];
    const r = seedPacketRect(i);
    const sel = state.player.selected === id;
    ctx.fillStyle = sel ? '#fff8e1' : '#546e7a';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3; rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
    ctx.fillStyle = def.fruit;
    ctx.beginPath(); ctx.arc(r.x + 22, r.y + 24, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.leaf;
    ctx.beginPath(); ctx.ellipse(r.x + 22, r.y + 10, 7, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, def.name.toUpperCase(), r.x + 40, r.y + 16, 15, sel ? '#1b2f18' : '#ffffff', 'left');
    text(ctx, (i + 1) + ' · ' + def.days + 'd · ' + def.sell + '¢', r.x + 40, r.y + 36, 12, sel ? '#5d4037' : '#cfd8dc', 'left');
    text(ctx, 'OWN ' + (state.player.seeds[id] || 0), r.x + 14, r.y + 62, 14, sel ? '#1b2f18' : '#eceff1', 'left');
    const inSeason = def.fav.includes(seasonOf(state.day).def.name);
    text(ctx, 'BUY ' + def.cost + '¢' + (inSeason ? '  ★' : ''), r.x + 14, r.y + 86, 14, '#ffca28', 'left');
  }
  // Harvest basket: what the season has yielded so far.
  const bx = 752, by = BOTTOM_Y + 8;
  text(ctx, 'HARVEST BASKET', bx, by + 8, 12, '#b0bec5', 'left');
  let hx = bx;
  for (const id of CROP_ORDER) {
    const n = state.player.harvested[id] || 0;
    if (!n) continue;
    ctx.fillStyle = CROPS[id].fruit;
    ctx.beginPath(); ctx.arc(hx + 8, by + 32, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, '×' + n, hx + 20, by + 32, 13, '#ffffff', 'left');
    hx += 40;
  }
  if (harvestTotal(state.player) === 0) text(ctx, 'nothing yet — plant & water!', bx, by + 32, 13, '#90a4ae', 'left');
  text(ctx, 'COMPOST ✦ ' + state.player.compost + ' · SEEDS ' + seedTotal(state.player), bx, by + 58, 13, '#c8e6c9', 'left');
  text(ctx, 'Click a plot to plant · water · harvest', bx, by + 82, 12, '#90a4ae', 'left');
  // Tool buttons.
  for (const b of TOOL_BTNS) {
    const active = state.player.tool === b.tool;
    ctx.fillStyle = active ? '#ffd54f' : '#455a64';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    text(ctx, b.label.toUpperCase(), b.x + b.w / 2, b.y + b.h / 2, 14, active ? '#1b2f18' : '#ffffff', 'center');
  }
  // End day button.
  ctx.fillStyle = '#ef6c00';
  rr(ctx, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 8); ctx.fill();
  text(ctx, 'END DAY (N)', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 22, 15, '#ffffff', 'center');
}

// ---- particles: water drops, sparkles, floating coins ----
export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- overlays ----
function dim(ctx, alpha) {
  ctx.fillStyle = 'rgba(10, 25, 12, ' + alpha + ')';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255, 248, 225, 0.97)';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 14); ctx.stroke();
}

// Title screen: a banner across the top and a start strip at the bottom,
// so the garden itself — beds, crops, gardener, calendar, inventory —
// stays visible behind the title. The cover screenshot is this screen.
export function drawTitle(ctx, state) {
  dim(ctx, 0.32);
  // Top banner: title + subtitle + how to play, over bed A only.
  ctx.fillStyle = 'rgba(27, 47, 24, 0.88)';
  rr(ctx, 240, 72, 800, 158, 14); ctx.fill();
  ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2; rr(ctx, 240, 72, 800, 158, 14); ctx.stroke();
  text(ctx, 'BLOOMHOLLOW', 640, 122, 62, '#ffd54f', 'center');
  text(ctx, 'Grow a garden. Beat the seasons.', 640, 168, 24, '#ffffff', 'center');
  text(ctx, 'Plant seeds, water them, pull weeds, harvest before the season turns.', 640, 200, 17, '#c8e6c9', 'center');
  text(ctx, 'In-season crops grow fast and yield +1. Bank 1,200 coins by Day 28 to win.', 640, 222, 15, '#ffe082', 'center');
  // Bottom strip: the one-line rules + the start button.
  ctx.fillStyle = 'rgba(27, 47, 24, 0.88)';
  rr(ctx, 330, 494, 620, 96, 14); ctx.fill();
  ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2; rr(ctx, 330, 494, 620, 96, 14); ctx.stroke();
  text(ctx, 'CLICK A PLOT TO PLANT · WATER · HARVEST', 640, 518, 17, '#ffffff', 'center');
  ctx.fillStyle = '#2e7d32';
  rr(ctx, 490, 532, 300, 48, 12); ctx.fill();
  text(ctx, '▶  START GARDENING', 640, 557, 22, '#ffffff', 'center');
  text(ctx, 'Keys 1–5 seeds · C can / shovel · F compost · B shop · N end day', 640, 578, 13, '#b0bec5', 'center');
}

export function drawSummary(ctx, state) {
  dim(ctx, 0.55);
  panel(ctx, 390, 170, 500, 330);
  text(ctx, 'DAY ' + (state.day - 1) + ' COMPLETE', 640, 218, 34, '#2e7d32', 'center');
  const s = state.lastNight;
  const lines = [
    'Crops grew: ' + s.grew + '  ·  thirsty & stalled: ' + s.stalled,
    'New weeds sprouted: ' + s.weedsSprouted,
    'Coins earned so far: ' + state.player.earned + ' / ' + GOAL_COINS,
    'Harvests so far: ' + state.player.harvests,
  ];
  lines.forEach((ln, i) => text(ctx, ln, 640, 272 + i * 34, 20, '#37474f', 'center'));
  text(ctx, 'Day ' + state.day + ' — ' + seasonOf(state.day).def.name + ' dawns. Keep watering!', 640, 440, 18, '#ef6c00', 'center');
  text(ctx, 'Click anywhere to keep gardening', 640, 472, 16, '#78909c', 'center');
}

export function drawEnd(ctx, state) {
  dim(ctx, 0.6);
  const won = state.won;
  panel(ctx, 340, 130, 600, 440);
  text(ctx, won ? 'HARVEST CHAMPION!' : 'SEASON OVER', 640, 196, 44, won ? '#2e7d32' : '#c62828', 'center');
  text(ctx, won ? 'You banked ' + state.player.earned + ' coins — the garden thrives!'
    : 'You banked ' + state.player.earned + ' of ' + GOAL_COINS + ' coins.', 640, 252, 22, '#37474f', 'center');
  text(ctx, 'FINAL SCORE  ' + scoreOf(state.player), 640, 306, 30, '#1b2f18', 'center');
  text(ctx, 'Harvests: ' + state.player.harvests + '  ·  Days: ' + FINAL_DAY + '  ·  Weeds pulled: ' + state.weedsPulled, 640, 352, 19, '#37474f', 'center');
  const best = harvestTotal(state.player) > 0
    ? CROP_ORDER.reduce((a, b) => (state.player.harvested[a] || 0) >= (state.player.harvested[b] || 0) ? a : b)
    : null;
  text(ctx, best ? 'Best crop: ' + CROPS[best].name + ' ×' + state.player.harvested[best] : 'No harvest yet — plant earlier next time!', 640, 388, 19, '#5d4037', 'center');
  ctx.fillStyle = '#2e7d32';
  rr(ctx, 490, 430, 300, 56, 12); ctx.fill();
  text(ctx, '↻  PLAY AGAIN  (R)', 640, 459, 22, '#ffffff', 'center');
  text(ctx, 'Your garden, your seasons — every run grows differently.', 640, 522, 15, '#78909c', 'center');
}

// Seed shop overlay: buy packets with coins, right over the garden.
export function drawShop(ctx, state) {
  dim(ctx, 0.5);
  panel(ctx, 330, 120, 620, 440);
  text(ctx, 'SEED SHOP', 640, 168, 36, '#6a1b9a', 'center');
  text(ctx, 'Your coins: ' + state.player.coins + '¢ — in-season crops yield +1', 640, 204, 18, '#37474f', 'center');
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const def = CROPS[id];
    const y = 232 + i * 56;
    ctx.fillStyle = i % 2 ? '#f1e6c8' : '#fff8e1';
    rr(ctx, 360, y, 560, 48, 8); ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath(); ctx.arc(388, y + 24, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, def.name, 412, y + 24, 20, '#1b2f18', 'left');
    text(ctx, def.days + ' day' + (def.days > 1 ? 's' : '') + ' · sells ' + def.sell + '¢ · ' + def.fav.join(' / '), 560, y + 24, 15, '#5d4037', 'left');
    ctx.fillStyle = '#6a1b9a';
    rr(ctx, 830, y + 8, 70, 32, 8); ctx.fill();
    text(ctx, def.cost + '¢', 865, y + 25, 16, '#ffffff', 'center');
  }
  text(ctx, 'Click a price to buy · B or click outside to close', 640, 524, 16, '#78909c', 'center');
}

// ---- the whole frame ----
export function drawGame(ctx, state) {
  drawSky(ctx, state);
  drawGrass(ctx, state);
  for (let b = 0; b < 4; b++) drawBed(ctx, state, b);
  drawGardener(ctx, state);
  drawParticles(ctx, state);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state);
  // Watering-can cursor over plots while playing.
  if (state.mode === 'play' && !state.shopOpen) {
    const hover = state.hoverPlot;
    if (hover) {
      const r = plotRect(hover.bed, hover.plot);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.stroke();
    }
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'summary') drawSummary(ctx, state);
  if (state.mode === 'end') drawEnd(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  // Toast message line, bottom centre above the bar.
  if (state.toast && state.toastLife > 0) {
    ctx.fillStyle = 'rgba(27,47,24,0.9)';
    const w = ctx.measureText(state.toast).width + 36;
    rr(ctx, 640 - w / 2, 556, w, 34, 17); ctx.fill();
    text(ctx, state.toast, 640, 574, 17, '#ffecb3', 'center');
  }
}
