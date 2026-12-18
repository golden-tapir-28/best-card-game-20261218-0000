// THORNBOUND presentation: every screen drawn with Canvas 2D shapes only —
// the dusk garden table, warden portraits, card faces and backs, intent and
// status badges, damage floaters and particles. No image assets at all.

import { CARDS, SUITS, RARITY_COLORS, WARDENS, intentLabel } from './cards.js';
import { finalScore } from './state.js';
import { makeRng } from './rng.js';

export const VIEW_W = 1280;
export const VIEW_H = 480;
export const CARD_W = 150;
export const CARD_H = 208;

const INK = '#241a12';
const PARCHMENT = '#f6e7c8';
const GOLD = '#ffd166';

export function handCardRect(index, count) {
  const gap = 158;
  const total = gap * (count - 1) + CARD_W;
  const x0 = (VIEW_W - total) / 2 + 40;
  const lift = Math.abs(index - (count - 1) / 2) * 7;
  return { x: x0 + index * gap, y: 246 + lift, w: CARD_W, h: CARD_H };
}

export function endTurnRect() {
  return { x: 1128, y: 356, w: 132, h: 52 };
}

export function rewardCardRect(index) {
  return { x: 300 + index * 250, y: 166, w: 190, h: 264 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth, size, font = 'Verdana, sans-serif') {
  ctx.font = `400 ${size}px ${font}`;
  const words = str.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else current = trial;
  }
  if (current) lines.push(current);
  return lines;
}

// ---------- icons (suit glyphs, card art, intent and status marks) ----------

export function drawIcon(ctx, kind, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  const u = s / 40;
  if (kind === 'flame' || kind === 'rain' || kind === 'storm') {
    poly(ctx, [[0, -20 * u], [11 * u, 2 * u], [7 * u, 16 * u], [-7 * u, 16 * u], [-11 * u, 2 * u]], color);
    circle(ctx, 0, 8 * u, 6 * u, '#ffe9b0');
    if (kind !== 'flame') {
      line(ctx, -18 * u, -14 * u, -12 * u, -2 * u, color, 3 * u);
      line(ctx, 18 * u, -14 * u, 12 * u, -2 * u, color, 3 * u);
    }
  } else if (kind === 'leaf' || kind === 'veil' || kind === 'trap') {
    poly(ctx, [[0, -20 * u], [14 * u, -4 * u], [8 * u, 16 * u], [-8 * u, 16 * u], [-14 * u, -4 * u]], color);
    line(ctx, 0, -16 * u, 0, 18 * u, '#173d10', 3 * u);
    line(ctx, 0, -4 * u, 9 * u, -10 * u, '#173d10', 2.5 * u);
    line(ctx, 0, 4 * u, -9 * u, -2 * u, '#173d10', 2.5 * u);
  } else if (kind === 'shield' || kind === 'wall') {
    poly(ctx, [[0, -20 * u], [16 * u, -13 * u], [16 * u, 4 * u], [0, 20 * u], [-16 * u, 4 * u], [-16 * u, -13 * u]], color);
    poly(ctx, [[0, -13 * u], [10 * u, -8 * u], [10 * u, 3 * u], [0, 13 * u], [-10 * u, 3 * u], [-10 * u, -8 * u]], '#eaf7ff');
  } else if (kind === 'flower' || kind === 'leech' || kind === 'focus') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      circle(ctx, Math.cos(a) * 11 * u, Math.sin(a) * 11 * u, 9 * u, color);
    }
    circle(ctx, 0, 0, 7 * u, GOLD);
  } else if (kind === 'sword' || kind === 'attack') {
    poly(ctx, [[14 * u, -20 * u], [18 * u, -16 * u], [-6 * u, 10 * u], [-12 * u, 6 * u]], '#e8eef7');
    line(ctx, -14 * u, 2 * u, -2 * u, 14 * u, GOLD, 5 * u);
    line(ctx, -8 * u, 8 * u, -16 * u, 16 * u, '#7a4a21', 6 * u);
  } else if (kind === 'fangs' || kind === 'multi') {
    poly(ctx, [[-16 * u, -16 * u], [-4 * u, -16 * u], [-10 * u, 18 * u]], '#ffffff');
    poly(ctx, [[4 * u, -16 * u], [16 * u, -16 * u], [10 * u, 18 * u]], '#ffffff');
    rr(ctx, -18 * u, -20 * u, 36 * u, 7 * u, 3 * u);
    ctx.fillStyle = color; ctx.fill();
  } else if (kind === 'maul') {
    rr(ctx, -18 * u, -20 * u, 36 * u, 18 * u, 4 * u);
    ctx.fillStyle = color; ctx.fill();
    line(ctx, 0, -2 * u, 0, 20 * u, '#7a4a21', 7 * u);
  } else if (kind === 'dart' || kind === 'poison') {
    poly(ctx, [[0, -20 * u], [12 * u, 8 * u], [5 * u, 18 * u], [-5 * u, 18 * u], [-12 * u, 8 * u]], color);
    circle(ctx, -3 * u, 6 * u, 3.5 * u, '#eaffea');
  } else if (kind === 'bell' || kind === 'stun') {
    poly(ctx, [[0, -18 * u], [13 * u, -6 * u], [16 * u, 12 * u], [-16 * u, 12 * u], [-13 * u, -6 * u]], color);
    circle(ctx, 0, 17 * u, 5 * u, '#7a4a21');
    circle(ctx, 0, -20 * u, 4 * u, GOLD);
  } else if (kind === 'surge' || kind === 'energy') {
    poly(ctx, [[4 * u, -22 * u], [-12 * u, 4 * u], [-1 * u, 4 * u], [-5 * u, 22 * u], [13 * u, -6 * u], [2 * u, -6 * u]], color);
  } else if (kind === 'crown' || kind === 'buff') {
    poly(ctx, [[-18 * u, 14 * u], [-18 * u, -8 * u], [-7 * u, 2 * u], [0, -18 * u], [7 * u, 2 * u], [18 * u, -8 * u], [18 * u, 14 * u]], color);
    circle(ctx, 0, 6 * u, 4 * u, '#c0392b');
  } else if (kind === 'heal') {
    rr(ctx, -6 * u, -18 * u, 12 * u, 36 * u, 3 * u); ctx.fillStyle = color; ctx.fill();
    rr(ctx, -18 * u, -6 * u, 36 * u, 12 * u, 3 * u); ctx.fillStyle = color; ctx.fill();
  } else if (kind === 'weak') {
    poly(ctx, [[-6 * u, -18 * u], [6 * u, -18 * u], [6 * u, 4 * u], [16 * u, 4 * u], [0, 20 * u], [-16 * u, 4 * u], [-6 * u, 4 * u]], color);
  } else if (kind === 'block') {
    drawIcon(ctx, 'shield', 0, 0, s, color);
  }
  ctx.restore();
}

// ---------- scenery ----------

const STARS = (() => {
  const rng = makeRng(20261218);
  return Array.from({ length: 90 }, () => [rng() * VIEW_W, rng() * 190, 0.8 + rng() * 1.8]);
})();
const PETALS = (() => {
  const rng = makeRng(777);
  return Array.from({ length: 26 }, () => [rng() * VIEW_W, 300 + rng() * 170, rng() * 6.28]);
})();

function drawGarden(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#3a1c4d');
  sky.addColorStop(0.75, '#173d33');
  sky.addColorStop(1, '#0d241c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const [x, y, r] of STARS) circle(ctx, x, y, r, 'rgba(255,244,214,0.8)');
  circle(ctx, 1172, 62, 34, '#f7e8bd');
  circle(ctx, 1158, 52, 30, '#2a1747');
  // distant hedge silhouettes
  ctx.fillStyle = '#12291f';
  for (let i = 0; i < 14; i++) {
    const x = i * 98 - 30;
    const h = 120 + ((i * 53) % 70);
    ellipse(ctx, x, 300 - h / 2, 74, h / 2, '#12291f');
  }
  ctx.fillRect(0, 268, VIEW_W, 60);
  // the duelling table
  ellipse(ctx, 680, 356, 520, 128, '#4a2c17');
  ellipse(ctx, 680, 346, 520, 128, '#6b4226');
  ellipse(ctx, 680, 346, 462, 106, '#7d4f2c');
  ellipse(ctx, 680, 346, 400, 86, '#5d3a20');
  // gold inlay ring + thorn motif
  ctx.beginPath();
  ctx.ellipse(680, 346, 400, 86, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const [x, y, a] of PETALS) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time / 900 + a) * 3);
    ellipse(ctx, 0, 0, 7, 3.4, 'rgba(255,143,199,0.5)');
    ctx.restore();
  }
  drawLantern(ctx, 66, 150, time);
  drawLantern(ctx, 1214, 150, time + 700);
  drawVine(ctx, 0, 0, 1);
  drawVine(ctx, VIEW_W, 0, -1);
}

function drawLantern(ctx, x, y, time) {
  const flicker = 0.85 + Math.sin(time / 130) * 0.15;
  circle(ctx, x, y, 58 * flicker, 'rgba(255,190,90,0.16)');
  circle(ctx, x, y, 34 * flicker, 'rgba(255,205,110,0.22)');
  line(ctx, x, y - 92, x, y - 30, '#0c1a14', 5);
  rr(ctx, x - 20, y - 30, 40, 58, 10);
  ctx.fillStyle = '#2c1a3e'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  circle(ctx, x, y - 2, 13 * flicker, '#ffd98a');
  circle(ctx, x, y - 2, 7, '#fff3cf');
}

function drawVine(ctx, x, y, dir) {
  ctx.strokeStyle = '#1e4020';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dir * 130, y + 26, x + dir * 196, y + 96);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const px = x + dir * (30 + t * 160);
    const py = y + 12 + t * 78;
    poly(ctx, [[px, py], [px + dir * 20, py - 12], [px + dir * 8, py + 10]], '#2c5c1e');
    if (i % 2 === 0) circle(ctx, px + dir * 12, py - 8, 6, '#ff8fc7');
  }
}

// ---------- portraits ----------

function drawWardenPortrait(ctx, def, cx, cy, s, hurtFlash) {
  ctx.save();
  ctx.translate(cx, cy);
  const u = s / 100;
  ellipse(ctx, 0, 58 * u, 62 * u, 14 * u, 'rgba(0,0,0,0.35)');
  if (def.shape === 'imp') {
    poly(ctx, [[-38 * u, -34 * u], [-72 * u, -62 * u], [-52 * u, -6 * u]], def.dark);
    poly(ctx, [[38 * u, -34 * u], [72 * u, -62 * u], [52 * u, -6 * u]], def.dark);
    ellipse(ctx, 0, 26 * u, 44 * u, 40 * u, def.dark);
    circle(ctx, 0, -26 * u, 40 * u, '#3f7a34');
    for (let i = -2; i <= 2; i++) {
      poly(ctx, [[i * 15 * u - 7 * u, -58 * u], [i * 15 * u, -86 * u], [i * 15 * u + 7 * u, -58 * u]], '#7ee06a');
    }
    circle(ctx, -15 * u, -30 * u, 8 * u, '#fff7d6');
    circle(ctx, 15 * u, -30 * u, 8 * u, '#fff7d6');
    circle(ctx, -15 * u, -30 * u, 4 * u, INK);
    circle(ctx, 15 * u, -30 * u, 4 * u, INK);
    ctx.beginPath();
    ctx.arc(0, -12 * u, 20 * u, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = INK; ctx.lineWidth = 4 * u; ctx.stroke();
    for (const dx of [-14, -5, 5, 14]) {
      poly(ctx, [[dx * u - 4 * u, 2 * u], [dx * u + 4 * u, 2 * u], [dx * u, 14 * u]], '#ffffff');
    }
    line(ctx, -42 * u, 18 * u, -70 * u, 44 * u, '#3f7a34', 13 * u);
    line(ctx, 42 * u, 18 * u, 70 * u, 44 * u, '#3f7a34', 13 * u);
  } else if (def.shape === 'knight') {
    poly(ctx, [[-46 * u, 62 * u], [-38 * u, -6 * u], [38 * u, -6 * u], [46 * u, 62 * u]], '#4a3a20');
    poly(ctx, [[-38 * u, -6 * u], [38 * u, -6 * u], [30 * u, 62 * u], [-30 * u, 62 * u]], '#6b5322');
    circle(ctx, 0, -38 * u, 34 * u, '#c9a44a');
    rr(ctx, -34 * u, -52 * u, 68 * u, 44 * u, 14 * u);
    ctx.fillStyle = '#e3bc5e'; ctx.fill();
    poly(ctx, [[0, -72 * u], [12 * u, -104 * u], [26 * u, -70 * u], [8 * u, -60 * u]], '#ff7a3c');
    rr(ctx, -24 * u, -42 * u, 48 * u, 9 * u, 4 * u);
    ctx.fillStyle = INK; ctx.fill();
    circle(ctx, -12 * u, -37 * u, 3.4 * u, '#ffe9b0');
    circle(ctx, 12 * u, -37 * u, 3.4 * u, '#ffe9b0');
    for (let i = -1; i <= 1; i++) line(ctx, i * 14 * u, -26 * u, i * 14 * u, -12 * u, '#8a6a2a', 4 * u);
    drawIcon(ctx, 'shield', 46 * u, 10 * u, 42 * u, '#4fc3e8');
    line(ctx, -44 * u, 6 * u, -70 * u, -32 * u, '#e8eef7', 5 * u);
    poly(ctx, [[-70 * u, -32 * u], [-79 * u, -48 * u], [-61 * u, -40 * u]], '#e8eef7');
    circle(ctx, 0, 26 * u, 11 * u, '#ff8fc7');
  } else {
    poly(ctx, [[-52 * u, 64 * u], [-24 * u, -22 * u], [24 * u, -22 * u], [52 * u, 64 * u]], '#571f3d');
    poly(ctx, [[-38 * u, 64 * u], [-16 * u, -16 * u], [16 * u, -16 * u], [38 * u, 64 * u]], '#7a2c54');
    for (let i = -3; i <= 3; i++) {
      circle(ctx, i * 14 * u, 56 * u - Math.abs(i) * 3 * u, 9 * u, '#ff8fc7');
    }
    line(ctx, -24 * u, -8 * u, -68 * u, 26 * u, '#3f7a34', 10 * u);
    line(ctx, 24 * u, -8 * u, 68 * u, 26 * u, '#3f7a34', 10 * u);
    for (const sx of [-1, 1]) {
      poly(ctx, [[sx * 58 * u, 16 * u], [sx * 76 * u, 2 * u], [sx * 64 * u, 28 * u]], '#7ee06a');
    }
    circle(ctx, 0, -44 * u, 27 * u, '#f2c9a8');
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      circle(ctx, Math.cos(a) * 30 * u, -50 * u + Math.sin(a) * 22 * u, 11 * u, i % 2 ? '#ff8fc7' : '#e85d9e');
    }
    circle(ctx, 0, -76 * u, 12 * u, '#e85d9e');
    circle(ctx, 0, -76 * u, 6 * u, GOLD);
    circle(ctx, -10 * u, -46 * u, 3.6 * u, INK);
    circle(ctx, 10 * u, -46 * u, 3.6 * u, INK);
    ctx.beginPath();
    ctx.arc(0, -34 * u, 9 * u, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#a63d6e'; ctx.lineWidth = 3.4 * u; ctx.stroke();
    circle(ctx, 0, -14 * u, 8 * u, GOLD);
  }
  if (hurtFlash > 0) {
    ctx.globalAlpha = Math.min(0.55, hurtFlash);
    circle(ctx, 0, -10 * u, 66 * u, '#ff4444');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawDuelistPortrait(ctx, cx, cy, r) {
  circle(ctx, cx, cy, r + 4, GOLD);
  circle(ctx, cx, cy, r, '#2c1a3e');
  poly(ctx, [[cx - r * 0.72, cy + r * 0.85], [cx - r * 0.4, cy - r * 0.55], [cx, cy - r * 0.92], [cx + r * 0.4, cy - r * 0.55], [cx + r * 0.72, cy + r * 0.85]], '#3a5a8c');
  circle(ctx, cx, cy - r * 0.18, r * 0.42, '#f2c9a8');
  poly(ctx, [[cx - r * 0.48, cy - r * 0.3], [cx, cy - r * 0.95], [cx + r * 0.48, cy - r * 0.3], [cx + r * 0.3, cy - r * 0.52], [cx - r * 0.3, cy - r * 0.52]], '#2c4470');
  circle(ctx, cx - r * 0.16, cy - r * 0.16, r * 0.06, INK);
  circle(ctx, cx + r * 0.16, cy - r * 0.16, r * 0.06, INK);
  drawIcon(ctx, 'flame', cx, cy + r * 0.48, r * 0.72, '#ff7a3c');
}

// ---------- cards ----------

function mainValue(card) {
  const fx = card.fx;
  if (fx.dmg) return fx.hits ? `${fx.dmg}x${fx.hits}` : `${fx.dmg}`;
  if (fx.block) return `${fx.block}`;
  if (fx.poison) return `${fx.poison}`;
  if (fx.heal) return `${fx.heal}`;
  if (fx.energy) return `+${fx.energy}`;
  if (fx.strength) return `+${fx.strength}`;
  return '';
}

export function drawCardFace(ctx, id, x, y, w, h, opts = {}) {
  const card = CARDS[id];
  const suit = SUITS[card.suit];
  const u = w / CARD_W;
  ctx.save();
  if (opts.shadow !== false) {
    rr(ctx, x + 4, y + 7, w, h, 14 * u);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();
  }
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fdf3d8');
  grad.addColorStop(1, PARCHMENT);
  rr(ctx, x, y, w, h, 14 * u);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = opts.selected ? GOLD : suit.dark;
  ctx.lineWidth = opts.selected ? 5 : 3.5;
  ctx.stroke();
  // suit banner
  rr(ctx, x + 6 * u, y + 6 * u, w - 12 * u, 34 * u, 9 * u);
  ctx.fillStyle = suit.dark;
  ctx.fill();
  text(ctx, card.name, x + w / 2 + 18 * u, y + 24 * u, Math.min(15.5 * u, (w - 66 * u) / (card.name.length * 0.58)), '#fff7e0', 'center', 700);
  // cost gem
  circle(ctx, x + 21 * u, y + 23 * u, 17 * u, suit.color);
  ctx.beginPath(); ctx.arc(x + 21 * u, y + 23 * u, 17 * u, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 2.6; ctx.stroke();
  text(ctx, `${card.cost}`, x + 21 * u, y + 24 * u, 24 * u, INK);
  // art window
  const ax = x + 12 * u, ay = y + 48 * u, aw = w - 24 * u, ah = 74 * u;
  const art = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  art.addColorStop(0, suit.dark);
  art.addColorStop(1, '#1b1035');
  rr(ctx, ax, ay, aw, ah, 9 * u);
  ctx.fillStyle = art;
  ctx.fill();
  ctx.strokeStyle = suit.color; ctx.lineWidth = 2; ctx.stroke();
  circle(ctx, ax + aw / 2, ay + ah / 2, 30 * u, 'rgba(255,247,224,0.14)');
  drawIcon(ctx, card.kind, ax + aw / 2, ay + ah / 2, 62 * u, suit.color);
  drawIcon(ctx, suit.glyph, ax + aw - 15 * u, ay + 15 * u, 22 * u, '#fff7e0');
  // suit + rarity line
  text(ctx, `${suit.name}  ·  ${card.rarity.toUpperCase()}`, x + w / 2, y + 136 * u, 12.5 * u, suit.dark, 'center', 700, 'Verdana, sans-serif');
  // rules text
  const lines = wrapText(ctx, card.text, w - 44 * u, 14.5 * u);
  lines.slice(0, 3).forEach((ln, i) => {
    text(ctx, ln, x + 18 * u, y + (152 + i * 17) * u, 14.5 * u, INK, 'left', 400, 'Verdana, sans-serif');
  });
  // big value badge + rarity gem
  const value = mainValue(card);
  if (value) {
    rr(ctx, x + w - 52 * u, y + h - 40 * u, 42 * u, 30 * u, 8 * u);
    ctx.fillStyle = suit.color; ctx.fill();
    text(ctx, value, x + w - 31 * u, y + h - 24 * u, value.length > 2 ? 17 * u : 21 * u, INK);
  }
  poly(ctx, [[x + 20 * u, y + h - 20 * u], [x + 27 * u, y + h - 11 * u], [x + 20 * u, y + h - 3 * u], [x + 13 * u, y + h - 11 * u]], RARITY_COLORS[card.rarity]);
  if (opts.dim) {
    rr(ctx, x, y, w, h, 14 * u);
    ctx.fillStyle = 'rgba(20,12,30,0.55)';
    ctx.fill();
  }
  if (opts.keyHint) {
    circle(ctx, x + w / 2, y - 13 * u, 12 * u, '#1b1035');
    ctx.beginPath(); ctx.arc(x + w / 2, y - 13 * u, 12 * u, 0, Math.PI * 2);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, opts.keyHint, x + w / 2, y - 12 * u, 14 * u, GOLD, 'center', 700, 'Verdana, sans-serif');
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h) {
  const u = w / CARD_W;
  rr(ctx, x + 3, y + 5, w, h, 12 * u);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#3a1c4d');
  grad.addColorStop(1, '#173d33');
  rr(ctx, x, y, w, h, 12 * u);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  rr(ctx, x + 9 * u, y + 9 * u, w - 18 * u, h - 18 * u, 9 * u);
  ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  drawIcon(ctx, 'flower', x + w / 2, y + h / 2, 64 * u, '#ff8fc7');
  for (const [dx, dy] of [[24, 26], [w / u - 24, 26], [24, h / u - 26], [w / u - 24, h / u - 26]]) {
    drawIcon(ctx, 'leaf', x + dx * u, y + dy * u, 24 * u, '#7ee06a');
  }
}

// ---------- HUD pieces ----------

function drawHpBar(ctx, x, y, w, h, hp, maxHp, color) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(10,6,18,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,247,224,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, x + 3, y + 3, (w - 6) * frac, h - 6, (h - 6) / 2);
    ctx.fillStyle = color; ctx.fill();
  }
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 1, h * 0.72, '#ffffff', 'center', 800, 'Verdana, sans-serif');
}

function statusChips(fighter) {
  const chips = [];
  if (fighter.block > 0) chips.push({ icon: 'shield', label: `${fighter.block}`, color: '#4fc3e8' });
  if (fighter.poison > 0) chips.push({ icon: 'poison', label: `${fighter.poison}`, color: '#7ee06a' });
  if (fighter.strength > 0) chips.push({ icon: 'sword', label: `+${fighter.strength}`, color: '#ff7a3c' });
  if (fighter.weak > 0) chips.push({ icon: 'weak', label: `${fighter.weak}`, color: '#c792ff' });
  if (fighter.stun > 0) chips.push({ icon: 'stun', label: `${fighter.stun}`, color: GOLD });
  if (fighter.reflect > 0) chips.push({ icon: 'leaf', label: `${fighter.reflect}`, color: '#a5e88a' });
  return chips;
}

function drawStatusChips(ctx, fighter, cx, y) {
  const chips = statusChips(fighter);
  const w = 58;
  let x = cx - (chips.length * w) / 2;
  for (const chip of chips) {
    rr(ctx, x, y, w - 6, 30, 15);
    ctx.fillStyle = 'rgba(10,6,18,0.85)'; ctx.fill();
    ctx.strokeStyle = chip.color; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, chip.icon, x + 16, y + 15, 24, chip.color);
    text(ctx, chip.label, x + 38, y + 16, 17, '#ffffff', 'center', 800, 'Verdana, sans-serif');
    x += w;
  }
  return chips.length;
}

function drawIntentBadge(ctx, run, x, y) {
  const intent = run.intent;
  const danger = intent.kind === 'attack' || intent.kind === 'multi';
  rr(ctx, x, y, 252, 68, 16);
  ctx.fillStyle = danger ? 'rgba(122,20,20,0.92)' : 'rgba(28,44,80,0.92)';
  ctx.fill();
  ctx.strokeStyle = danger ? '#ff8a7a' : '#8fc7ff';
  ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'NEXT MOVE', x + 126, y + 15, 12, '#ffd9d2', 'center', 800, 'Verdana, sans-serif');
  drawIcon(ctx, intent.kind, x + 36, y + 44, 40, '#ffffff');
  text(ctx, intentLabel(intent), x + 148, y + 44, 25, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  if (run.warden.stun > 0) {
    rr(ctx, x + 47, y + 72, 158, 26, 13);
    ctx.fillStyle = GOLD; ctx.fill();
    text(ctx, 'STUNNED — SKIPS!', x + 126, y + 86, 13, INK, 'center', 800, 'Verdana, sans-serif');
  }
}

function drawEnergyOrbs(ctx, energy, x, y) {
  for (let i = 0; i < Math.max(3, energy); i++) {
    const on = i < energy;
    circle(ctx, x + i * 38, y, 16, on ? '#ffb03c' : 'rgba(20,12,30,0.8)');
    ctx.beginPath(); ctx.arc(x + i * 38, y, 16, 0, Math.PI * 2);
    ctx.strokeStyle = on ? '#fff3cf' : 'rgba(255,247,224,0.4)';
    ctx.lineWidth = 2.4; ctx.stroke();
    if (on) drawIcon(ctx, 'energy', x + i * 38, y, 22, '#7a3a10');
  }
  text(ctx, `${energy}`, x + Math.max(3, energy) * 38 + 2, y + 1, 22, '#ffd98a', 'left', 800, 'Verdana, sans-serif');
}

function drawPile(ctx, x, y, count, label) {
  drawCardBack(ctx, x, y, 58, 80);
  circle(ctx, x + 58, y + 6, 15, '#1b1035');
  ctx.beginPath(); ctx.arc(x + 58, y + 6, 15, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, `${count}`, x + 58, y + 7, 16, GOLD, 'center', 800, 'Verdana, sans-serif');
  text(ctx, label, x + 29, y + 96, 12, '#e8dcc0', 'center', 700, 'Verdana, sans-serif');
}

// ---------- battle screen ----------

function drawBattle(ctx, view) {
  const run = view.run;
  const warden = run.warden;
  drawGarden(ctx, view.time);
  // warden portrait + name plate
  const bob = Math.sin(view.time / 620) * 4;
  drawWardenPortrait(ctx, warden.def, 640, 182 + bob, 148, view.wardenFlash);
  rr(ctx, 415, 12, 450, 40, 14);
  ctx.fillStyle = 'rgba(10,6,18,0.82)'; ctx.fill();
  ctx.strokeStyle = warden.def.hue; ctx.lineWidth = 2.6; ctx.stroke();
  text(ctx, `${warden.def.name}`, 640, 24, 23, '#fff7e0');
  text(ctx, warden.def.title, 640, 44, 12.5, warden.def.hue, 'center', 700, 'Verdana, sans-serif');
  drawHpBar(ctx, 440, 56, 400, 26, warden.hp, warden.maxHp, '#e8452c');
  drawStatusChips(ctx, warden, 356, 56);
  drawIntentBadge(ctx, run, 22, 112);
  // warden's hand (card backs, top right)
  text(ctx, "WARDEN'S HAND", 1085, 22, 13, '#e8dcc0', 'center', 800, 'Verdana, sans-serif');
  for (let i = 0; i < 5; i++) {
    drawCardBack(ctx, 958 + i * 56, 32 + Math.abs(i - 2) * 5, 62, 86);
  }
  // round + turn plate (top left)
  rr(ctx, 22, 14, 252, 66, 14);
  ctx.fillStyle = 'rgba(10,6,18,0.82)'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, `WARDEN ${['I', 'II', 'III'][run.wardenIndex]} OF III`, 148, 34, 19, GOLD);
  text(ctx, `Turn ${run.turn}   ·   Deck ${run.deck.length} cards`, 148, 60, 14, '#e8dcc0', 'center', 700, 'Verdana, sans-serif');
  for (let i = 0; i < 3; i++) {
    circle(ctx, 112 + i * 36, 96, 11, i < run.wardenIndex ? '#7ee06a' : i === run.wardenIndex ? GOLD : '#3a2c50');
    text(ctx, `${i + 1}`, 112 + i * 36, 97, 13, i <= run.wardenIndex ? INK : '#e8dcc0', 'center', 800, 'Verdana, sans-serif');
  }
  // player panel (bottom left)
  rr(ctx, 18, 300, 252, 162, 18);
  ctx.fillStyle = 'rgba(10,6,18,0.85)'; ctx.fill();
  ctx.strokeStyle = '#4fc3e8'; ctx.lineWidth = 2.6; ctx.stroke();
  drawDuelistPortrait(ctx, 70, 350, 38);
  text(ctx, 'YOU — THE DUELIST', 186, 320, 14.5, '#fff7e0', 'center', 800, 'Verdana, sans-serif');
  drawHpBar(ctx, 120, 334, 138, 26, run.player.hp, run.player.maxHp, '#3fae5a');
  drawEnergyOrbs(ctx, run.energy, 136, 386);
  drawStatusChips(ctx, run.player, 144, 418);
  // piles + end turn (right)
  drawPile(ctx, 1150, 138, run.drawPile.length, 'DRAW');
  drawPile(ctx, 1150, 242, run.discard.length, 'DISCARD');
  const btn = endTurnRect();
  const hover = view.hover && view.hover.type === 'endTurn';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 16);
  ctx.fillStyle = hover ? '#ffb03c' : '#e07b2c'; ctx.fill();
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'END TURN', btn.x + btn.w / 2, btn.y + 20, 20, '#2c1408', 'center', 800, 'Verdana, sans-serif');
  text(ctx, 'SPACE', btn.x + btn.w / 2, btn.y + 40, 11, '#5c3410', 'center', 800, 'Verdana, sans-serif');
  // battle log line
  if (view.message) {
    rr(ctx, 22, 190, 252, 92, 14);
    ctx.fillStyle = 'rgba(10,6,18,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    wrapText(ctx, view.message, 224, 15).slice(0, 4).forEach((ln, i) => {
      text(ctx, ln, 148, 212 + i * 20, 15, '#ffe9b0', 'center', 700, 'Verdana, sans-serif');
    });
  }
  // player hand
  run.hand.forEach((id, i) => {
    const rect = handCardRect(i, run.hand.length);
    const raised = (view.hover && view.hover.type === 'card' && view.hover.index === i) || run.selected === i;
    const scale = raised ? 1.07 : 1;
    const w = rect.w * scale;
    const h = rect.h * scale;
    const x = rect.x - (w - rect.w) / 2;
    const y = rect.y - (raised ? 26 : 0) - (h - rect.h);
    drawCardFace(ctx, id, x, y, w, h, {
      selected: run.selected === i,
      dim: CARDS[id].cost > run.energy,
      keyHint: `${i + 1}`,
    });
  });
  if (run.hand.length === 0) {
    text(ctx, 'Hand empty — end your turn', 680, 360, 22, '#e8dcc0');
  }
  text(ctx, '1-5 select · ENTER play · SPACE end turn · H help · M mute', 680, 472, 12.5, 'rgba(232,220,192,0.85)', 'center', 700, 'Verdana, sans-serif');
  drawFloaters(ctx, view);
  drawParticles(ctx, view);
}

function drawFloaters(ctx, view) {
  for (const f of view.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.text, f.x, f.y - f.age * 0.055, f.size, f.color, 'center', 800, 'Verdana, sans-serif');
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx, view) {
  for (const p of view.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    circle(ctx, p.x + p.vx * p.age / 16, p.y + p.vy * p.age / 16 + p.age * p.age * 0.004, p.r, p.color);
    ctx.globalAlpha = 1;
  }
}

// ---------- title, reward, win, lose, help ----------

function drawTitle(ctx, view) {
  drawGarden(ctx, view.time);
  drawWardenPortrait(ctx, WARDENS[0], 226, 268, 160, 0);
  drawWardenPortrait(ctx, WARDENS[2], 1054, 268, 176, 0);
  text(ctx, 'THORNBOUND', 640, 80, 92, GOLD);
  text(ctx, 'A duelist, a deck, and three wardens of the thorn garden', 640, 140, 22, '#fff7e0');
  const sample = ['kings_thorn', 'stun_bell', 'petal_storm'];
  sample.forEach((id, i) => {
    drawCardFace(ctx, id, 442 + i * 142, 168 + Math.abs(i - 1) * 12, 128, 178, { shadow: true });
  });
  const pulse = 0.75 + Math.sin(view.time / 380) * 0.25;
  ctx.globalAlpha = pulse;
  rr(ctx, 490, 392, 300, 52, 18);
  ctx.fillStyle = '#e07b2c'; ctx.fill();
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'ENTER THE GARDEN', 640, 419, 24, '#2c1408', 'center', 800, 'Verdana, sans-serif');
  ctx.globalAlpha = 1;
  text(ctx, 'Click or press ENTER · H for how to play · 3 wardens, 1 deck, no mercy', 640, 464, 15, '#e8dcc0', 'center', 700, 'Verdana, sans-serif');
}

function drawReward(ctx, view) {
  const run = view.run;
  drawGarden(ctx, view.time);
  const beaten = WARDENS[run.wardenIndex];
  const next = WARDENS[run.wardenIndex + 1];
  text(ctx, `${beaten.name} FALLS!`, 640, 48, 50, GOLD);
  text(ctx, `You heal 12 HP (now ${run.player.hp}/${run.player.maxHp}). Choose 1 card for your deck — ${next.name} waits.`, 640, 90, 18.5, '#fff7e0', 'center', 700, 'Verdana, sans-serif');
  run.rewardChoices.forEach((id, i) => {
    const rect = rewardCardRect(i);
    const raised = (view.hover && view.hover.type === 'reward' && view.hover.index === i) || run.selected === i;
    const scale = raised ? 1.06 : 1;
    const w = rect.w * scale;
    const h = rect.h * scale;
    drawCardFace(ctx, id, rect.x - (w - rect.w) / 2, rect.y - (raised ? 16 : 0) - (h - rect.h), w, h, {
      selected: raised, keyHint: `${i + 1}`,
    });
  });
  drawWardenPortrait(ctx, next, 1120, 312, 146, 0);
  text(ctx, 'NEXT WARDEN', 1120, 172, 15, GOLD, 'center', 800, 'Verdana, sans-serif');
  text(ctx, next.name, 1120, 420, 18, '#fff7e0');
  text(ctx, `${next.hp} HP`, 1120, 444, 16, '#ff8a7a', 'center', 800, 'Verdana, sans-serif');
  drawDuelistPortrait(ctx, 140, 300, 52);
  text(ctx, `Your HP ${run.player.hp}/${run.player.maxHp}`, 140, 380, 17, '#a5e88a', 'center', 800, 'Verdana, sans-serif');
  text(ctx, `Deck: ${run.deck.length} cards`, 140, 406, 15, '#e8dcc0', 'center', 700, 'Verdana, sans-serif');
  text(ctx, 'Press 1-3 or click a card to take it and face the next warden', 640, 462, 15, '#e8dcc0', 'center', 700, 'Verdana, sans-serif');
  drawParticles(ctx, view);
}

function drawWin(ctx, view) {
  const run = view.run;
  drawGarden(ctx, view.time);
  drawWardenPortrait(ctx, WARDENS[2], 1058, 286, 170, 0);
  drawDuelistPortrait(ctx, 222, 252, 84);
  text(ctx, 'THE GARDEN BOWS', 640, 66, 64, GOLD);
  text(ctx, 'All three wardens defeated — the thorn rite is yours.', 640, 116, 21, '#fff7e0');
  const result = finalScore(run);
  circle(ctx, 640, 232, 74, 'rgba(10,6,18,0.88)');
  ctx.beginPath(); ctx.arc(640, 232, 74, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, result.grade, 640, 226, 92, GOLD);
  text(ctx, 'GRADE', 640, 282, 14, '#e8dcc0', 'center', 800, 'Verdana, sans-serif');
  const rows = [
    [`Final score`, `${result.score}`],
    [`HP remaining`, `${run.player.hp}/${run.player.maxHp}  (+${result.hpBonus})`],
    [`Turns taken`, `${run.stats.turns}  (speed +${result.speedBonus})`],
    [`Damage dealt`, `${run.stats.damageDealt}`],
    [`Cards played`, `${run.stats.cardsPlayed}`],
  ];
  rr(ctx, 372, 312, 360, 140, 16);
  ctx.fillStyle = 'rgba(10,6,18,0.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  rows.forEach(([label, value], i) => {
    text(ctx, label, 520, 334 + i * 26, 17, '#e8dcc0', 'right', 700, 'Verdana, sans-serif');
    text(ctx, value, 548, 334 + i * 26, 17, '#ffffff', 'left', 800, 'Verdana, sans-serif');
  });
  text(ctx, 'Press ENTER or click to duel again', 640, 468, 15, '#ffd98a', 'center', 800, 'Verdana, sans-serif');
  drawParticles(ctx, view);
  drawFloaters(ctx, view);
}

function drawLose(ctx, view) {
  const run = view.run;
  drawGarden(ctx, view.time);
  ctx.fillStyle = 'rgba(8,4,14,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawWardenPortrait(ctx, WARDENS[run.wardenIndex], 640, 256, 154, 0);
  text(ctx, 'THE THORNS CLAIM YOU', 640, 70, 56, '#ff8a7a');
  text(ctx, `${WARDENS[run.wardenIndex].name} still stands. The garden keeps its secret — this time.`, 640, 118, 20, '#fff7e0');
  const rows = [
    [`Wardens defeated`, `${run.wardenIndex} of 3`],
    [`Turns survived`, `${run.stats.turns}`],
    [`Damage dealt`, `${run.stats.damageDealt}`],
    [`Cards played`, `${run.stats.cardsPlayed}`],
  ];
  rr(ctx, 440, 360, 400, 104, 16);
  ctx.fillStyle = 'rgba(10,6,18,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,138,122,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  rows.forEach(([label, value], i) => {
    text(ctx, label, 620, 380 + i * 24, 16, '#e8dcc0', 'right', 700, 'Verdana, sans-serif');
    text(ctx, value, 644, 380 + i * 24, 16, '#ffffff', 'left', 800, 'Verdana, sans-serif');
  });
  text(ctx, 'Press ENTER or click to try the rite again', 640, 468, 15, '#ffd98a', 'center', 800, 'Verdana, sans-serif');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,4,14,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, 290, 44, 700, 392, 22);
  ctx.fillStyle = '#241536'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 82, 38, GOLD);
  const lines = [
    'Defeat the 3 wardens of the thorn garden with your deck.',
    'Each turn: 3 Energy, draw 5 cards. Card cost is the big gem.',
    'The red NEXT MOVE badge telegraphs the warden — plan around it:',
    'block big attacks, stun the worst turns, poison what you cannot burst.',
    'Poison ticks every turn. Block absorbs damage, then fades.',
    'Strength adds to every hit. Weak halves damage. Stun skips a move.',
    'Between wardens: heal 12 and draft 1 of 3 new cards into your deck.',
    '',
    'Keys: 1-5 select · ENTER play · SPACE end turn · H help · M mute',
    'Mouse: hover to lift a card, click to play it.',
  ];
  lines.forEach((ln, i) => {
    text(ctx, ln, 640, 128 + i * 29, 17.5, '#fff7e0', 'center', 400, 'Verdana, sans-serif');
  });
  text(ctx, 'Press H or click to close', 640, 416, 14, '#ffd98a', 'center', 800, 'Verdana, sans-serif');
}

export function drawScene(ctx, view) {
  ctx.save();
  if (view.shake > 0.2) {
    const dx = Math.sin(view.time / 17) * view.shake;
    const dy = Math.cos(view.time / 13) * view.shake * 0.7;
    ctx.translate(dx, dy);
  }
  const screen = view.run.screen;
  if (screen === 'title') drawTitle(ctx, view);
  else if (screen === 'battle') drawBattle(ctx, view);
  else if (screen === 'reward') drawReward(ctx, view);
  else if (screen === 'win') drawWin(ctx, view);
  else if (screen === 'lose') drawLose(ctx, view);
  ctx.restore();
  if (view.help) drawHelp(ctx);
  if (view.muted) {
    rr(ctx, 1150, 440, 112, 30, 15);
    ctx.fillStyle = 'rgba(10,6,18,0.85)'; ctx.fill();
    text(ctx, 'MUTED (M)', 1206, 456, 13, '#e8dcc0', 'center', 800, 'Verdana, sans-serif');
  }
}
