// The brick wall ring. Geometry is stored as fractions of the ring radius R
// so the wall rescales on resize without being rebuilt.

export const RING_INNER = 0.74; // inner radius as a fraction of R
export const RING_OUTER = 1.0;
export const RING_MID = (RING_INNER + RING_OUTER) / 2;

const SEGMENT_GAP = 0.035; // radians trimmed from each end of a segment
const MORTAR = 0.012; // mortar thickness as a fraction of R
const BRICKS_PER_ROW = 3;

/** Center angle of segment i of n. Segment 0 is at the top. */
export function segmentCenter(i, n) {
  return -Math.PI / 2 + (i * 2 * Math.PI) / n;
}

/** Index of the segment covering `angle` (radians, as returned by atan2). */
export function segmentAtAngle(angle, n) {
  const step = (2 * Math.PI) / n;
  const idx = Math.round((angle + Math.PI / 2) / step);
  return ((idx % n) + n) % n;
}

function brickColor(seed) {
  // Deterministic variation so the wall doesn't flicker between frames.
  const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
  const hue = 8 + r * 14;
  const light = 40 + r * 10;
  return `hsl(${hue.toFixed(1)}, 58%, ${light.toFixed(1)}%)`;
}

function buildBricks(i, n) {
  const c = segmentCenter(i, n);
  const half = Math.PI / n - SEGMENT_GAP;
  const a0 = c - half;
  const a1 = c + half;
  const w = (a1 - a0) / BRICKS_PER_ROW;
  const rows = [
    [RING_INNER, RING_MID],
    [RING_MID, RING_OUTER],
  ];
  const bricks = [];
  rows.forEach(([f0, f1], row) => {
    // Odd rows are offset by half a brick, like a real wall.
    const edges = [a0];
    if (row % 2 === 1) edges.push(a0 + w / 2);
    let a = edges[edges.length - 1] + w;
    while (a < a1 - 1e-6) {
      edges.push(a);
      a += w;
    }
    edges.push(a1);
    for (let k = 0; k < edges.length - 1; k++) {
      bricks.push({
        a0: edges[k],
        a1: edges[k + 1],
        f0,
        f1,
        color: brickColor(i * 31 + row * 7 + k),
      });
    }
  });
  return { center: c, a0, a1, bricks };
}

export function createRing(problems) {
  const n = problems.length;
  return problems.map((p, i) => ({
    index: i,
    text: p.text,
    answer: p.answer,
    broken: false,
    shakeUntil: 0,
    flashUntil: 0,
    ...buildBricks(i, n),
  }));
}

export function shakeSegment(seg, now, duration = 0.45) {
  seg.shakeUntil = now + duration;
  seg.flashUntil = now + duration;
}

function sectorPath(ctx, r0, r1, a0, a1) {
  ctx.beginPath();
  ctx.arc(0, 0, r1, a0, a1);
  ctx.arc(0, 0, r0, a1, a0, true);
  ctx.closePath();
}

export function roundRectPath(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSegment(ctx, seg, geo, now) {
  const R = geo.R;
  const mortar = MORTAR * R;

  ctx.save();
  const shaking = now < seg.shakeUntil;
  if (shaking) {
    const left = seg.shakeUntil - now;
    const amp = 0.03 * R * Math.sin(left * 55) * Math.min(1, left / 0.3);
    ctx.translate(-Math.sin(seg.center) * amp, Math.cos(seg.center) * amp);
  }

  // Mortar backing, then bricks inset by half the mortar width.
  ctx.fillStyle = '#5a4a42';
  sectorPath(ctx, RING_INNER * R, RING_OUTER * R, seg.a0, seg.a1);
  ctx.fill();

  for (const b of seg.bricks) {
    const r0 = b.f0 * R + mortar / 2;
    const r1 = b.f1 * R - mortar / 2;
    const rm = (r0 + r1) / 2;
    const pad = mortar / 2 / rm;
    ctx.fillStyle = b.color;
    sectorPath(ctx, r0, r1, b.a0 + pad, b.a1 - pad);
    ctx.fill();
  }

  const flashing = now < seg.flashUntil;
  if (flashing) {
    const k = (seg.flashUntil - now) / 0.45;
    ctx.fillStyle = `rgba(255, 30, 30, ${0.45 * k})`;
    sectorPath(ctx, RING_INNER * R, RING_OUTER * R, seg.a0, seg.a1);
    ctx.fill();
  }

  // Problem plaque, drawn upright so it's always readable.
  const px = Math.cos(seg.center) * RING_MID * R;
  const py = Math.sin(seg.center) * RING_MID * R;
  ctx.font = `bold ${geo.font}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
  const tw = ctx.measureText(seg.text).width;
  const w = tw + geo.font * 0.8;
  const h = geo.font * 1.4;
  roundRectPath(ctx, px - w / 2, py - h / 2, w, h, h * 0.3);
  ctx.fillStyle = '#fff8e7';
  ctx.fill();
  ctx.lineWidth = Math.max(2, geo.font * 0.1);
  ctx.strokeStyle = flashing ? '#e03131' : '#8a6d3b';
  ctx.stroke();
  ctx.fillStyle = '#24324a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(seg.text, px, py + geo.font * 0.05);

  ctx.restore();
}

export function drawRing(ctx, segments, geo, now) {
  for (const seg of segments) {
    if (!seg.broken) drawSegment(ctx, seg, geo, now);
  }
}
