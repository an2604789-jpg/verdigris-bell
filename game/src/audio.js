// audio.js — every sound in the game is synthesised here with the Web Audio API: no file, no
// network, nothing to load. A context is only created after the first click or key (browsers
// require a gesture), and `M` mutes everything without losing the toggle.

let context = null;
let master = null;
let muted = false;
let ambience = null; // the live room bed: { scene, gain, nodes }
let wanted = null; // the room the bed should be playing, even before the first gesture

const LEVEL = 0.24;
const AC = () => {
  if (context) return context;
  const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor({ latencyHint: 'interactive' });
  master = context.createGain();
  master.gain.value = muted ? 0 : LEVEL;
  master.connect(context.destination);
  return context;
};

// ---------------------------------------------------------------- the room beds

/** One looping bed of filtered brown noise: surf, furnace roar, dome air. */
const BEDS = {
  courtyard: { from: 520, to: 150, q: 0.5, gain: 0.085, tone: 55, toneGain: 0.012, swell: 0.11 },
  foundry: { from: 210, to: 70, q: 0.8, gain: 0.11, tone: 41, toneGain: 0.03, swell: 0.07 },
  observatory: { from: 2400, to: 900, q: 1.5, gain: 0.022, tone: 660, toneGain: 0.004, swell: 0.16 },
};

/** Build the looping noise and its slow swell for one room. */
function buildAmbience(sceneId) {
  const ctx = AC();
  const bed = BEDS[sceneId];
  if (!ctx || !bed) return null;
  const seconds = 4;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = last * 0.985 + (Math.random() * 2 - 1) * 0.015;
    data[i] = last * 5.5;
  }
  // fade the seam so the loop never clicks
  const seam = Math.floor(ctx.sampleRate * 0.25);
  for (let i = 0; i < seam; i++) {
    const k = i / seam;
    data[i] = data[i] * k + data[data.length - seam + i] * (1 - k);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = bed.from;
  band.Q.value = bed.q;
  const out = ctx.createGain();
  out.gain.value = 0;
  const swell = ctx.createOscillator();
  swell.frequency.value = bed.swell;
  const depth = ctx.createGain();
  depth.gain.value = bed.gain * 0.45;
  swell.connect(depth).connect(out.gain);
  const hum = ctx.createOscillator();
  hum.type = sceneId === 'observatory' ? 'sine' : 'triangle';
  hum.frequency.value = bed.tone;
  const humGain = ctx.createGain();
  humGain.gain.value = bed.toneGain;
  noise.connect(band).connect(out);
  hum.connect(humGain).connect(out);
  out.connect(master);
  noise.start();
  swell.start();
  hum.start();
  return { scene: sceneId, out, nodes: [noise, swell, hum], level: bed.gain };
}

/** Fade the live bed out and stop its sources once the fade has finished. */
function stopAmbience(at) {
  if (!ambience || !context) return;
  const old = ambience;
  ambience = null;
  old.out.gain.cancelScheduledValues(at);
  old.out.gain.setValueAtTime(0.0001, at);
  old.nodes.forEach((node) => node.stop(at + 0.5));
}

/**
 * The room's continuous bed. Before the first gesture, or while muted, this only remembers what
 * was asked for; `unlock` and `setMuted` bring it up to date, so nothing is ever heard early.
 */
export function setAmbience(sceneId) {
  wanted = BEDS[sceneId] ? sceneId : null;
  if (!context || muted) {
    if (ambience) stopAmbience(context.currentTime);
    return;
  }
  if (ambience?.scene === wanted) return;
  const at = context.currentTime;
  stopAmbience(at);
  if (!wanted) return;
  ambience = buildAmbience(wanted);
  if (!ambience) return;
  ambience.out.gain.setValueAtTime(0.0001, context.currentTime);
  ambience.out.gain.linearRampToValueAtTime(ambience.level, context.currentTime + 1.4);
}

// ---------------------------------------------------------------- the one-shots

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
function hiss({ dur = 0.5, gain = 0.16, from = 2400, to = 400, q = 1.2, at = 0 }) {
  const ctx = AC();
  if (!ctx || muted) return;
  const start = ctx.currentTime + at;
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
  band.frequency.setValueAtTime(from, start);
  band.frequency.exponentialRampToValueAtTime(Math.max(60, to), start + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.05);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(band).connect(amp).connect(master);
  src.start(start);
  src.stop(start + dur + 0.02);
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
  // a brass detent dropping into its notch: the astrolabe's rings moving under the hand
  tick: () => {
    tone({ freq: 2100, type: 'triangle', dur: 0.035, gain: 0.07, sweep: -500 });
    hiss({ dur: 0.03, gain: 0.05, from: 5200, to: 2400, q: 2 });
    tone({ freq: 410, dur: 0.06, gain: 0.03 });
  },
  // the drowned quarter's harmonic ringing true when both rings sit on their marks
  chord: () => {
    [174, 261, 348, 522, 696].forEach((freq, i) => tone({ freq, dur: 2.6 - i * 0.3, gain: 0.13 / (i + 1), attack: 0.01, at: i * 0.035 }));
    hiss({ dur: 0.9, gain: 0.03, from: 3000, to: 600, q: 2 });
  },
  // the dial singing whatever pitch the needle or the tide ring has just landed on
  tone: (hz = 174) => {
    tone({ freq: hz, dur: 0.5, gain: 0.12, attack: 0.008 });
    tone({ freq: hz * 2.01, dur: 0.3, gain: 0.04 });
  },
};

/** Play one named effect; unknown names are ignored, so a typo can never break the loop. */
export function play(name, value) {
  const sound = SOUNDS[name];
  if (muted || !sound) return;
  try {
    sound(value);
  } catch {
    // A browser that refuses to start an audio node must not stop the game.
  }
}

/** Create the context on the first gesture; browsers block audio before one. */
export function unlock() {
  const ctx = AC();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  if (wanted) setAmbience(wanted);
}

export function setMuted(value) {
  muted = value === true;
  if (master) master.gain.value = muted ? 0 : LEVEL;
  if (muted) setAmbience(null);
  else if (wanted) setAmbience(wanted);
  return muted;
}

export const isMuted = () => muted;
