// audio.js — every sound in the game is synthesised here with the Web Audio API: no file, no
// network, nothing to load. A context is only created after the first click or key (browsers
// require a gesture), and `M` mutes everything without losing the toggle.

let context = null;
let master = null;
let muted = false;

const AC = () => {
  if (context) return context;
  const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor({ latencyHint: 'interactive' });
  master = context.createGain();
  master.gain.value = 0.24;
  master.connect(context.destination);
  return context;
};

/** One shaped oscillator: the building block of chimes, footsteps and bell partials. */
function tone({ freq, type = 'sine', dur = 0.4, gain = 0.2, attack = 0.006, sweep = 0, detune = 0, at = 0 }) {
  const ctx = AC();
  if (!ctx || muted) return;
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (sweep !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + sweep), start + dur);
  if (detune !== 0) osc.detune.setValueAtTime(detune, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp).connect(master);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

/** A band of filtered noise: the sea, rust letting go, a quench trough hissing. */
function hiss({ dur = 0.5, gain = 0.16, from = 2400, to = 400, q = 1.2 }) {
  const ctx = AC();
  if (!ctx || muted) return;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frames; i++) {
    last = last * 0.72 + (Math.random() * 2 - 1) * 0.28;
    data[i] = last;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = q;
  band.frequency.setValueAtTime(from, ctx.currentTime);
  band.frequency.exponentialRampToValueAtTime(Math.max(60, to), ctx.currentTime + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.05);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(band).connect(amp).connect(master);
  src.start();
  src.stop(ctx.currentTime + dur + 0.02);
}

const ping = (freqs, dur, gain, type = 'sine', gap = 0.08) => freqs.forEach((freq, i) => tone({ freq, dur, gain, type, at: i * gap }));

const SOUNDS = {
  click: () => tone({ freq: 520, type: 'triangle', dur: 0.07, gain: 0.1, sweep: 120 }),
  step: () => {
    hiss({ dur: 0.09, gain: 0.07, from: 900, to: 180, q: 0.8 });
    tone({ freq: 132, dur: 0.1, gain: 0.05 });
  },
  salt: () => {
    hiss({ dur: 0.75, gain: 0.18, from: 4200, to: 320, q: 0.9 });
    tone({ freq: 210, dur: 0.5, gain: 0.06, sweep: -90 });
  },
  chime: () => ping([880, 1320], 0.7, 0.12, 'sine', 0.02),
  page: () => hiss({ dur: 0.22, gain: 0.06, from: 2600, to: 900, q: 1.4 }),
  whoosh: () => hiss({ dur: 0.4, gain: 0.09, from: 260, to: 1500, q: 1.1 }),
  success: () => ping([523.25, 659.25, 783.99], 0.5, 0.1),
  fail: () => {
    tone({ freq: 220, type: 'sawtooth', dur: 0.34, gain: 0.08, sweep: -110 });
    tone({ freq: 146, dur: 0.4, gain: 0.07, sweep: -50 });
  },
  gate: () => {
    hiss({ dur: 1.5, gain: 0.16, from: 700, to: 120, q: 2.4 });
    tone({ freq: 78, type: 'sawtooth', dur: 1.1, gain: 0.12, sweep: 26 });
  },
  winch: () => {
    ping([240, 262, 284, 306, 328], 0.1, 0.05, 'square', 0.13);
    hiss({ dur: 1.1, gain: 0.08, from: 1400, to: 300, q: 1.6 });
  },
  bell: () => {
    [1, 2.02, 2.98, 4.07, 5.42, 6.79].forEach((ratio, i) => tone({ freq: 174 * ratio, dur: 3.4 - i * 0.34, gain: 0.17 / (i + 1), attack: 0.004 }));
    hiss({ dur: 1.2, gain: 0.05, from: 1800, to: 200, q: 2 });
  },
};

/** Play one named effect; unknown names are ignored, so a typo can never break the loop. */
export function play(name) {
  const sound = SOUNDS[name];
  if (muted || !sound) return;
  try {
    sound();
  } catch {
    // A browser that refuses to start an audio node must not stop the game.
  }
}

/** Create the context on the first gesture; browsers block audio before one. */
export function unlock() {
  const ctx = AC();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function setMuted(value) {
  muted = value === true;
  if (master) master.gain.value = muted ? 0 : 0.24;
  return muted;
}

export const isMuted = () => muted;
