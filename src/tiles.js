// Answer tiles: the pile, their motion states, hit testing and drawing.
//
// Tile states:
//   pile       resting, grabbable
//   held       following the pointer
//   flying     flicked, gliding with friction
//   bouncing   just hit a wrong problem, moving back inward
//   returning  tweening to a free spot in the pile
//   exiting    flew through a gap, fading out before respawning
//   absorbing  hit the right problem, shrinking into the wall

import { roundRectPath } from './ring.js';

const FRICTION = 1.4; // per second, exponential
const BOUNCE_FRICTION = 6;
const RETURN_TIME = 0.5;
const ABSORB_TIME = 0.3;

const GRABBABLE = new Set(['pile', 'flying', 'bouncing', 'returning']);

const rand = (a, b) => a + Math.random() * (b - a);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function clampToDisk(x, y, r) {
  const d = Math.hypot(x, y);
  if (d <= r || d === 0) return { x, y };
  return { x: (x / d) * r, y: (y / d) * r };
}

function randomInDisk(r) {
  const a = Math.random() * Math.PI * 2;
  const d = Math.sqrt(Math.random()) * r;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d };
}

/** Max distance from the center a resting tile may sit. */
export function innerLimit(geo) {
  return geo.rInner - geo.tile * 0.6;
}

export function createTiles(problems, geo) {
  const tiles = shuffle(problems.map((p) => p.answer)).map((value) => ({
    value,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: rand(-0.26, 0.26),
    vr: 0,
    scale: 0,
    alpha: 1,
    state: 'pile',
  }));
  scatter(tiles, geo);
  return tiles;
}

/** Random positions in the pile, relaxed so tiles overlap only slightly. */
export function scatter(tiles, geo) {
  for (const t of tiles) Object.assign(t, randomInDisk(geo.pileR));
  const minD = geo.tile * 0.85;
  for (let iter = 0; iter < 40; iter++) {
    for (let i = 0; i < tiles.length; i++) {
      for (let j = i + 1; j < tiles.length; j++) {
        const a = tiles[i];
        const b = tiles[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= minD) continue;
        if (d === 0) {
          dx = rand(-1, 1);
          dy = rand(-1, 1);
          d = Math.hypot(dx, dy);
        }
        const push = (minD - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
    for (const t of tiles) Object.assign(t, clampToDisk(t.x, t.y, geo.pileR));
  }
}

/** The pile spot (out of a few random candidates) furthest from other tiles. */
export function findFreeSpot(tiles, geo, self) {
  const others = tiles
    .filter((t) => t !== self && !t.dead && t.state !== 'exiting' && t.state !== 'absorbing')
    .map((t) => (t.state === 'returning' ? t.to : t));
  let best = { x: 0, y: 0 };
  let bestD = -1;
  for (let k = 0; k < 24; k++) {
    const p = randomInDisk(geo.pileR);
    let minD = Infinity;
    for (const o of others) minD = Math.min(minD, Math.hypot(o.x - p.x, o.y - p.y));
    if (minD > bestD) {
      bestD = minD;
      best = p;
    }
  }
  return best;
}

/** Topmost grabbable tile under (x, y), with extra padding for fingers. */
export function tileAt(tiles, x, y, geo) {
  const pad = Math.max(8, geo.tile * 0.15);
  for (let i = tiles.length - 1; i >= 0; i--) {
    const t = tiles[i];
    if (!GRABBABLE.has(t.state)) continue;
    const dx = x - t.x;
    const dy = y - t.y;
    const c = Math.cos(-t.rot);
    const s = Math.sin(-t.rot);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const half = (geo.tile * Math.max(t.scale, 0.5)) / 2 + pad;
    if (Math.abs(lx) <= half && Math.abs(ly) <= half) return t;
  }
  return null;
}

export function bringToFront(tiles, tile) {
  const i = tiles.indexOf(tile);
  if (i >= 0) {
    tiles.splice(i, 1);
    tiles.push(tile);
  }
}

export function startReturn(t, tiles, geo) {
  t.from = { x: t.x, y: t.y };
  t.to = findFreeSpot(tiles, geo, t);
  t.tt = 0;
  t.vx = t.vy = 0;
  t.state = 'returning';
}

export function startAbsorb(t, target) {
  t.from = { x: t.x, y: t.y };
  t.to = target;
  t.tt = 0;
  t.vx = t.vy = 0;
  t.state = 'absorbing';
}

function integrate(t, dt, friction) {
  t.x += t.vx * dt;
  t.y += t.vy * dt;
  const f = Math.exp(-friction * dt);
  t.vx *= f;
  t.vy *= f;
  t.rot += t.vr * dt;
  t.vr *= f;
}

function easeScale(t, target, dt) {
  t.scale += (target - t.scale) * Math.min(1, dt * 14);
}

export function stepTile(t, dt, geo, tiles) {
  switch (t.state) {
    case 'pile':
      easeScale(t, 1, dt);
      break;
    case 'held':
      easeScale(t, 1.15, dt);
      break;
    case 'flying':
      integrate(t, dt, FRICTION);
      easeScale(t, 1, dt);
      if (Math.hypot(t.vx, t.vy) < geo.R * 0.15) {
        t.vx = t.vy = 0;
        t.state = 'pile';
      }
      break;
    case 'bouncing': {
      integrate(t, dt, BOUNCE_FRICTION);
      Object.assign(t, clampToDisk(t.x, t.y, innerLimit(geo)));
      t.timer -= dt;
      if (t.timer <= 0) startReturn(t, tiles, geo);
      break;
    }
    case 'returning': {
      t.tt = Math.min(1, t.tt + dt / RETURN_TIME);
      const e = easeOutCubic(t.tt);
      t.x = t.from.x + (t.to.x - t.from.x) * e;
      t.y = t.from.y + (t.to.y - t.from.y) * e;
      easeScale(t, 1, dt);
      if (t.tt >= 1) t.state = 'pile';
      break;
    }
    case 'exiting':
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.rot += t.vr * dt;
      t.alpha -= dt * 2.5;
      if (t.alpha <= 0) {
        Object.assign(t, findFreeSpot(tiles, geo, t));
        t.vx = t.vy = t.vr = 0;
        t.alpha = 1;
        t.scale = 0; // pops back in
        t.state = 'pile';
      }
      break;
    case 'absorbing': {
      t.tt = Math.min(1, t.tt + dt / ABSORB_TIME);
      const e = easeOutCubic(t.tt);
      t.x = t.from.x + (t.to.x - t.from.x) * e;
      t.y = t.from.y + (t.to.y - t.from.y) * e;
      t.scale = 1 - e;
      if (t.tt >= 1) t.dead = true;
      break;
    }
  }
}

/** Scale every stored position by k after a resize. */
export function rescaleTiles(tiles, k) {
  for (const t of tiles) {
    t.x *= k;
    t.y *= k;
    t.vx *= k;
    t.vy *= k;
    for (const p of [t.from, t.to]) {
      if (p) {
        p.x *= k;
        p.y *= k;
      }
    }
  }
}

export function drawTiles(ctx, tiles, geo) {
  for (const t of tiles) {
    if (t.scale <= 0.01 || t.alpha <= 0) continue;
    const s = geo.tile * t.scale;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.alpha);
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);

    const held = t.state === 'held';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = held ? 14 : 4;
    ctx.shadowOffsetY = held ? 8 : 2;

    roundRectPath(ctx, -s / 2, -s / 2, s, s, s * 0.2);
    ctx.fillStyle = '#ffd84d';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.strokeStyle = '#c99a00';
    ctx.stroke();

    ctx.fillStyle = '#3a2a00';
    ctx.font = `bold ${s * 0.5}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(t.value), 0, s * 0.03);
    ctx.restore();
  }
}
