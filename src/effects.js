// Visual effects: brick debris, confetti and screen shake.
// Coordinates are local, with the origin at the canvas center.

const particles = [];
let shake = 0;

const rand = (a, b) => a + Math.random() * (b - a);
const CONFETTI_COLORS = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#da77f2', '#ffa94d'];

/** Burst a segment's bricks into chunks flying outward. */
export function debris(segment, R) {
  for (const b of segment.bricks) {
    const am = (b.a0 + b.a1) / 2;
    const rm = ((b.f0 + b.f1) / 2) * R;
    const bw = (b.a1 - b.a0) * rm;
    const bh = (b.f1 - b.f0) * R;
    for (let k = 0; k < 3; k++) {
      const spread = rand(-0.5, 0.5);
      const speed = R * rand(0.8, 2.4);
      particles.push({
        kind: 'chunk',
        x: Math.cos(am) * rm + rand(-bw, bw) * 0.3,
        y: Math.sin(am) * rm + rand(-bh, bh) * 0.3,
        vx: Math.cos(am + spread) * speed,
        vy: Math.sin(am + spread) * speed,
        rot: am + Math.PI / 2,
        vr: rand(-8, 8),
        w: bw * rand(0.3, 0.55),
        h: bh * rand(0.4, 0.7),
        color: b.color,
        life: 0,
        max: rand(0.7, 1.1),
      });
    }
  }
}

/** Confetti raining down over the whole screen. */
export function confetti(w, h) {
  for (let i = 0; i < 220; i++) {
    particles.push({
      kind: 'confetti',
      x: rand(-w / 2, w / 2),
      y: -h / 2 - rand(10, h * 1.4),
      vx: rand(-30, 30),
      vy: rand(90, 180),
      rot: rand(0, Math.PI * 2),
      vr: rand(-6, 6),
      phase: rand(0, Math.PI * 2),
      w: rand(6, 10),
      h: rand(10, 16),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life: 0,
      maxY: h / 2 + 30,
    });
  }
}

export function addShake(amount) {
  shake = Math.max(shake, amount);
}

export function shakeOffset() {
  if (shake < 0.3) return { x: 0, y: 0 };
  return { x: rand(-shake, shake), y: rand(-shake, shake) };
}

export function clear() {
  particles.length = 0;
  shake = 0;
}

export function update(dt) {
  shake *= Math.exp(-12 * dt);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    p.rot += p.vr * dt;
    if (p.kind === 'chunk') {
      const f = Math.exp(-2.5 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= f;
      p.vy *= f;
      if (p.life >= p.max) particles.splice(i, 1);
    } else {
      p.x += (p.vx + Math.sin(p.life * 4 + p.phase) * 40) * dt;
      p.y += p.vy * dt;
      if (p.y > p.maxY) particles.splice(i, 1);
    }
  }
}

export function draw(ctx) {
  for (const p of particles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'chunk') {
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    } else {
      // Fake a 3D flutter by squashing one axis.
      ctx.scale(1, Math.abs(Math.cos(p.life * 6 + p.phase)) * 0.8 + 0.2);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.restore();
  }
}
