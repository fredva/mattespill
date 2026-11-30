import { PROBLEM_SETS } from './problems.js';
import { S } from './strings.js';
import {
  createRing,
  drawRing,
  segmentAtAngle,
  shakeSegment,
  RING_INNER,
  RING_MID,
} from './ring.js';
import {
  createTiles,
  stepTile,
  drawTiles,
  tileAt,
  bringToFront,
  clampToDisk,
  innerLimit,
  rescaleTiles,
  startAbsorb,
  findFreeSpot,
} from './tiles.js';
import { attachInput } from './input.js';
import * as fx from './effects.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hintEl = document.getElementById('hint');
const winEl = document.getElementById('win');
const muteBtn = document.getElementById('mute');
const againBtn = document.getElementById('again');
const operationPicker = document.getElementById('operation-picker');

const game = {
  w: 0,
  h: 0,
  cx: 0,
  cy: 0,
  dpr: 1,
  geo: null,
  segments: [],
  tiles: [],
  won: false,
  operation: 'mix',
};

// ---------- layout ----------

function computeGeo(w, h) {
  const R = 0.45 * Math.min(w, h);
  return {
    R,
    rInner: RING_INNER * R,
    pileR: 0.4 * R,
    tile: 0.22 * R,
    font: 0.12 * R,
  };
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const landscape = window.matchMedia('(orientation: landscape)').matches;
  // In landscape, reserve a column on the left for the operation buttons.
  const sideSpace = Math.min(132, w * 0.24);
  const picker = operationPicker.getBoundingClientRect();
  const bottomSpace = Math.max(0, h - picker.top) + 26;
  hintEl.style.setProperty('--operation-picker-height', `${picker.height}px`);
  const cx = landscape ? (w + sideSpace) / 2 : w / 2;
  const cy = landscape ? h / 2 : (h - bottomSpace) / 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const geo = landscape ? computeGeo(w - sideSpace, h) : computeGeo(w, h - bottomSpace);
  if (game.geo) {
    rescaleTiles(game.tiles, geo.R / game.geo.R);
    fx.clear();
  }
  Object.assign(game, { w, h, cx, cy, dpr, geo });
}

// ---------- game flow ----------

function reset() {
  const problems = PROBLEM_SETS[game.operation];
  game.segments = createRing(problems);
  game.tiles = createTiles(problems, game.geo);
  game.won = false;
  winEl.hidden = true;
  fx.clear();
}

function hideHint() {
  hintEl.classList.add('hidden');
}

function onContact(tile, now) {
  const { geo, segments } = game;
  const d = Math.hypot(tile.x, tile.y);
  const angle = Math.atan2(tile.y, tile.x);
  const seg = segments[segmentAtAngle(angle, segments.length)];

  if (seg.broken) {
    // Through the gap: fly off and respawn in the pile.
    tile.state = 'exiting';
    return;
  }

  if (seg.answer === tile.value) {
    seg.broken = true;
    fx.debris(seg, geo.R);
    fx.addShake(geo.R * 0.03);
    audio.crumble();
    startAbsorb(tile, {
      x: Math.cos(seg.center) * RING_MID * geo.R,
      y: Math.sin(seg.center) * RING_MID * geo.R,
    });
    return;
  }

  // Wrong answer: shake the problem, bounce the tile back inward.
  shakeSegment(seg, now);
  audio.thud();
  navigator.vibrate?.(60);
  const nx = tile.x / d;
  const ny = tile.y / d;
  const vn = tile.vx * nx + tile.vy * ny;
  tile.vx = (tile.vx - 2 * vn * nx) * 0.45;
  tile.vy = (tile.vy - 2 * vn * ny) * 0.45;
  tile.vr = (Math.random() - 0.5) * 6;
  Object.assign(tile, clampToDisk(tile.x, tile.y, innerLimit(geo)));
  tile.timer = 0.25;
  tile.state = 'bouncing';
}

function checkWin() {
  if (game.won || !game.segments.every((s) => s.broken)) return;
  game.won = true;
  setTimeout(() => {
    audio.fanfare();
    fx.confetti(game.w, game.h);
    winEl.hidden = false;
  }, 500);
}

// ---------- loop ----------

function update(dt, now) {
  const { geo, tiles } = game;
  const half = geo.tile / 2;
  for (const t of tiles) {
    stepTile(t, dt, geo, tiles);
    if (t.state === 'flying' && Math.hypot(t.x, t.y) + half >= geo.rInner) onContact(t, now);
  }
  game.tiles = tiles.filter((t) => !t.dead);
  fx.update(dt);
  checkWin();
}

function draw(now) {
  const { w, h, cx, cy, dpr, geo } = game;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
  bg.addColorStop(0, '#cfeaff');
  bg.addColorStop(1, '#7fb8e6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const s = fx.shakeOffset();
  ctx.translate(cx + s.x, cy + s.y);

  // Sandy floor inside the wall.
  ctx.beginPath();
  ctx.arc(0, 0, geo.rInner, 0, Math.PI * 2);
  ctx.fillStyle = '#f1e4c6';
  ctx.fill();

  drawRing(ctx, game.segments, geo, now);
  drawTiles(ctx, game.tiles, geo);
  fx.draw(ctx);
}

let last = performance.now() / 1000;
function frame() {
  const now = performance.now() / 1000;
  const dt = Math.min(1 / 30, now - last);
  last = now;
  update(dt, now);
  draw(now);
  requestAnimationFrame(frame);
}

// ---------- input & UI ----------

attachInput(canvas, {
  toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left - game.cx, y: e.clientY - r.top - game.cy };
  },
  onAnyDown() {
    audio.unlock();
  },
  pick(x, y) {
    if (game.won) return null;
    const t = tileAt(game.tiles, x, y, game.geo);
    if (!t) return null;
    bringToFront(game.tiles, t);
    t.state = 'held';
    t.vx = t.vy = t.vr = 0;
    hideHint();
    return t;
  },
  drag(t, x, y) {
    if (t.state !== 'held') return;
    Object.assign(t, clampToDisk(x, y, innerLimit(game.geo)));
  },
  release(t, vx, vy) {
    if (t.state !== 'held') return;
    const { R } = game.geo;
    const speed = Math.hypot(vx, vy);
    if (speed < R * 1.5) {
      t.state = 'pile';
      return;
    }
    const max = R * 9;
    const k = speed > max ? max / speed : 1;
    t.vx = vx * k;
    t.vy = vy * k;
    t.vr = (Math.random() - 0.5) * 4;
    t.state = 'flying';
    audio.whoosh();
  },
  cancel(t) {
    if (t.state === 'held') t.state = 'pile';
  },
});

function renderMute() {
  const m = audio.isMuted();
  muteBtn.textContent = m ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-label', m ? S.muteOff : S.muteOn);
  muteBtn.title = muteBtn.getAttribute('aria-label');
}

muteBtn.addEventListener('click', () => {
  audio.unlock();
  audio.setMuted(!audio.isMuted());
  renderMute();
});

againBtn.addEventListener('click', () => {
  audio.unlock();
  reset();
});

operationPicker.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-operation]');
  if (!button) return;
  game.operation = button.dataset.operation;
  for (const option of operationPicker.querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  reset();
});

// ---------- boot ----------

document.title = S.title;
hintEl.textContent = S.hint;
document.getElementById('win-title').textContent = S.win;
document.getElementById('win-sub').textContent = S.winSub;
againBtn.textContent = S.playAgain;
renderMute();

window.addEventListener('resize', resize);
resize();
reset();
requestAnimationFrame(frame);

// Exposed for poking around in the devtools console.
window.agnesmatte = { game, findFreeSpot };
