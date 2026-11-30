// Synthesized sound effects with the Web Audio API. No audio files needed.
// The AudioContext is created on the first user gesture, which iOS requires.

let ctx = null;
let muted = false;
let noiseBuffer = null;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

const ready = () => ctx && !muted && ctx.state === 'running';

function envelope(gain, t0, dur, peak) {
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
}

function tone({ freq, to, dur, type = 'sine', peak = 0.2, delay = 0 }) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  envelope(gain, t0, dur, peak);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur, peak = 0.3, type = 'bandpass', freq = 1000, to, q = 1, delay = 0 }) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t0);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  filter.Q.value = q;
  const gain = ctx.createGain();
  envelope(gain, t0, dur, peak);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export function whoosh() {
  if (!ready()) return;
  noise({ dur: 0.25, peak: 0.15, freq: 400, to: 2000, q: 0.8 });
}

export function thud() {
  if (!ready()) return;
  tone({ freq: 180, to: 60, dur: 0.25, peak: 0.5 });
  tone({ freq: 220, to: 110, dur: 0.18, type: 'square', peak: 0.05 });
}

export function crumble() {
  if (!ready()) return;
  noise({ dur: 0.6, peak: 0.45, type: 'lowpass', freq: 2500, to: 200, q: 0.7 });
  for (let k = 0; k < 5; k++) {
    noise({
      dur: 0.08,
      peak: 0.25,
      freq: 800 + Math.random() * 1500,
      q: 3,
      delay: k * 0.07 + Math.random() * 0.03,
    });
  }
  tone({ freq: 660, dur: 0.15, type: 'triangle', peak: 0.15 });
  tone({ freq: 990, dur: 0.2, type: 'triangle', peak: 0.12, delay: 0.08 });
}

export function fanfare() {
  if (!ready()) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tone({ freq, dur: i === 3 ? 0.7 : 0.18, type: 'triangle', peak: 0.25, delay: i * 0.14 });
  });
}
