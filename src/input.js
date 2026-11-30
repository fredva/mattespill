// Pointer handling for mouse, touch and pen. Tracks one active pointer,
// keeps a short history of positions and turns the release into a flick.

const VELOCITY_WINDOW = 0.08; // seconds of history used for the flick
const HISTORY = 0.15;

const nowSec = () => performance.now() / 1000;

/**
 * Velocity in px/s from pointer samples ({x, y, t} with t in seconds),
 * using only samples from the last `window` seconds before `now`.
 * Returns zero if the pointer was effectively still.
 */
export function velocityFromSamples(samples, now, window = VELOCITY_WINDOW) {
  const recent = samples.filter((s) => now - s.t <= window);
  if (recent.length < 2) return { vx: 0, vy: 0 };
  const a = recent[0];
  const b = recent[recent.length - 1];
  const dt = b.t - a.t;
  if (dt < 0.005) return { vx: 0, vy: 0 };
  return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
}

/**
 * api:
 *   toLocal(event) -> {x, y}
 *   onAnyDown()                called on every pointerdown (audio unlock)
 *   pick(x, y) -> tile | null  grab a tile, or null to ignore
 *   drag(tile, x, y)           move held tile to (x, y)
 *   release(tile, vx, vy)      pointer released with this velocity
 *   cancel(tile)               gesture aborted
 */
export function attachInput(canvas, api) {
  let active = null; // { id, tile, offX, offY, samples }

  function sample(p, t) {
    active.samples.push({ x: p.x, y: p.y, t });
    while (active.samples.length && t - active.samples[0].t > HISTORY) active.samples.shift();
  }

  canvas.addEventListener('pointerdown', (e) => {
    api.onAnyDown();
    if (active || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = api.toLocal(e);
    const tile = api.pick(p.x, p.y);
    if (!tile) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    active = { id: e.pointerId, tile, offX: tile.x - p.x, offY: tile.y - p.y, samples: [] };
    sample(p, nowSec());
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.id) return;
    const p = api.toLocal(e);
    sample(p, nowSec());
    api.drag(active.tile, p.x + active.offX, p.y + active.offY);
  });

  function end(e, cancelled) {
    if (!active || e.pointerId !== active.id) return;
    const { tile } = active;
    if (cancelled) {
      api.cancel(tile);
    } else {
      const p = api.toLocal(e);
      const t = nowSec();
      sample(p, t);
      const { vx, vy } = velocityFromSamples(active.samples, t);
      api.release(tile, vx, vy);
    }
    active = null;
  }

  canvas.addEventListener('pointerup', (e) => end(e, false));
  canvas.addEventListener('pointercancel', (e) => end(e, true));
  canvas.addEventListener('lostpointercapture', (e) => end(e, true));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
