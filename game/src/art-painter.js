// art-painter.js — the three painted rooms of Kestrel Quay and the harbour that ends the evening.
// paintBackground caches a room's architecture once per seed and lays the run's state over it;
// paintSceneState redraws only what a flag changes; paintAmbient moves the water, fire and
// starlight; paintFinaleHarbor paints the 00:04 climax in full. All of it is seeded, so two
// renders of one moment match to the pixel.

const W = 1280;
const H = 696;
const GY = 420; // where the flagstones meet the wall
const WL = 472; // the waterline in front of them
const TAU = Math.PI * 2;

export const STAGE_SIZE = { width: W, height: H };

const cache = new Map();

/** The painted room: architecture once per scene and seed, then the state the run is in. */
export function paintBackground(ctx, sceneId, seed, run) {
  const key = `${sceneId}:${seed}`;
  let plate = cache.get(key);
  if (!plate) {
    plate = document.createElement('canvas');
    plate.width = W;
    plate.height = H;
    const c = plate.getContext('2d');
    const rng = makeRng(seed * 2654435761);
    (ROOMS[sceneId] ?? paintCourtyard)(c, rng);
    grain(c, rng, 2400, 0.05);
    cache.set(key, plate);
  }
  ctx.drawImage(plate, 0, 0);
  paintSceneState(ctx, sceneId, run, 0);
}

/** Everything a flag changes: the gate and wheel, the shutter and drawer, the needle and prism. */
export function paintSceneState(ctx, sceneId, run, t = 0) {
  (STATE[sceneId] ?? STATE.courtyard)(ctx, run?.flags ?? {}, t);
}

/** Everything that moves: fire, water, vapour, embers, starlight, and the beam when it is lit. */
export function paintAmbient(ctx, sceneId, t, seed, run) {
  (AMBIENT[sceneId] ?? AMBIENT.courtyard)(ctx, t, makeRng(seed * 97 + 13), run?.flags ?? {});
}

/** Midnight and four minutes: the gate hoisted, the bell ringing, the harbour coming home. */
export function paintFinaleHarbor(ctx, t, run) {
  let plate = cache.get('finale');
  if (!plate) {
    plate = document.createElement('canvas');
    plate.width = W;
    plate.height = H;
    paintFinalePlate(plate.getContext('2d'), makeRng(777));
    cache.set('finale', plate);
  }
  ctx.drawImage(plate, 0, 0);
  // the harbour runs on past the stage's foot, so the plaque sits over water and never over black
  vgrad(ctx, 0, H, W, 104, [[0, '#040f18'], [1, '#030a12']]);
  finaleBell(ctx, t);
  finaleBoats(ctx, t);
  finaleWater(ctx, t);
  void run;
}

// ---------------------------------------------------------------- brushes

function makeRng(seed) {
  let a = (seed | 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lin = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};

const vgrad = (ctx, x, y, w, h, stops) => {
  ctx.fillStyle = lin(ctx, x, y, x, y + h, stops);
  ctx.fillRect(x, y, w, h);
};

const glow = (ctx, x, y, r, stops) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

const rect = (ctx, x, y, w, h, fill, r = 0) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
};

const ellipse = (ctx, cx, cy, rx, ry, fill, rot = 0) => {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
};

/** Fill an SVG path, optionally stroking it with a rim colour. */
const paint = (ctx, d, fill, stroke = null, width = 1.4) => {
  const p = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(p);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(p);
  }
};

const line = (ctx, d, stroke, width = 1) => {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(d));
};

/** A pool of light lying flat on the floor. */
function pool(ctx, x, y, rx, ry, stops) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  glow(ctx, 0, 0, rx, stops);
  ctx.restore();
}

/** Paper tooth: the speckle that keeps flat fills from reading as vector shapes. */
function grain(ctx, rng, n, a = 0.05) {
  const m = document.createElement('canvas');
  m.width = 160;
  m.height = 90;
  const k = m.getContext('2d');
  for (let i = 0; i < n; i++) {
    k.fillStyle = rng() > 0.5 ? `rgba(255,248,232,${a * rng()})` : `rgba(0,0,0,${a * 1.7 * rng()})`;
    k.fillRect(rng() * 160, rng() * 90, 0.2 + rng() * 0.3, 0.15 + rng() * 0.2);
  }
  ctx.drawImage(m, 0, 0, W, H);
}

/** Coursed masonry: bevelled blocks, mortar shadows, and damp rising from the foot of the wall. */
function ashlar(ctx, x, y, w, h, rng, o = {}) {
  const { bw = 52, bh = 28, tint = [40, 56, 64], stain = 0 } = o;
  const [r, g, b] = tint;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  vgrad(ctx, x, y, w, h, [[0, `rgb(${r},${g},${b})`], [1, `rgb(${r * 0.5},${g * 0.5},${b * 0.5})`]]);
  for (let row = 0, yy = y; yy < y + h; row++, yy += bh) {
    for (let xx = x - bw + (row % 2) * bw * 0.5; xx < x + w; xx += bw) {
      const j = rng();
      ctx.fillStyle = j > 0.5 ? `rgba(214,236,238,${(j - 0.5) * 0.16})` : `rgba(0,0,0,${(0.5 - j) * 0.36})`;
      ctx.fillRect(xx + 1.5, yy + 1.5, bw - 3, bh - 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(xx + 1.5, yy + 1.5, bw - 3, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(xx, yy + bh - 1.6, bw, 1.6);
      ctx.fillRect(xx + bw - 1.6, yy, 1.6, bh);
    }
  }
  if (stain) vgrad(ctx, x, y + h - stain, w, stain, [[0, 'rgba(6,22,20,0)'], [1, 'rgba(6,22,20,0.72)']]);
  ctx.restore();
}

/** Timber: a gradient, plank seams and wandering grain. */
function wood(ctx, x, y, w, h, rng, o = {}) {
  const { c0 = '#5a3d26', c1 = '#24160d', planks = 2, vertical = false } = o;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  vgrad(ctx, x, y, w, h, [[0, c0], [1, c1]]);
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const u = rng() * (vertical ? w : h);
    const v = rng() * (vertical ? h : w);
    const len = 18 + rng() * 60;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,222,176,0.07)' : 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(x + u, y + v);
      ctx.lineTo(x + u + (rng() - 0.5) * 3, y + v + len);
    } else {
      ctx.moveTo(x + v, y + u);
      ctx.lineTo(x + v + len, y + u + (rng() - 0.5) * 3);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let i = 1; i < planks; i++) {
    if (vertical) ctx.fillRect(x + (w / planks) * i, y, 1.4, h);
    else ctx.fillRect(x, y + (h / planks) * i, w, 1.4);
  }
  ctx.restore();
}

/** Stippled verdigris blown over a shape: the green bloom of old copper. */
function patina(ctx, d, rng, n, box) {
  ctx.save();
  ctx.clip(new Path2D(d));
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(${(120 + rng() * 70) | 0},${(206 + rng() * 40) | 0},${(176 + rng() * 50) | 0},${0.05 + rng() * 0.16})`;
    ctx.beginPath();
    ctx.arc(box[0] + rng() * box[2], box[1] + rng() * box[3], 0.8 + rng() * 3.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** A bevelled brass hoop with a specular arc riding on its lit side. */
function brassRing(ctx, cx, cy, rx, ry, w, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, 0, TAU);
  ctx.strokeStyle = lin(ctx, cx - rx, cy - ry, cx + rx, cy + ry, [[0, '#fbe6ae'], [0.45, '#b8862e'], [1, '#4e3210']]);
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, -2.6, -1.5);
  ctx.strokeStyle = 'rgba(255,250,226,0.7)';
  ctx.lineWidth = Math.max(0.8, w * 0.25);
  ctx.stroke();
}

/** Flagstones receding to one vanishing point: joints fan out and the courses widen. */
function flagstones(ctx, y0, y1, vx, o = {}) {
  const { stops = [[0, '#2a3840'], [1, '#0e161b']], gap = 84, alpha = 0.5 } = o;
  const vy = y0 - 300;
  vgrad(ctx, 0, y0, W, y1 - y0, stops);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, W, y1 - y0);
  ctx.clip();
  ctx.strokeStyle = `rgba(0,0,0,${alpha})`;
  ctx.lineWidth = 1.3;
  for (let i = -14; i <= 14; i++) {
    const xb = vx + i * gap * 1.7;
    ctx.beginPath();
    ctx.moveTo(vx + (xb - vx) * ((y0 - vy) / (y1 - vy)), y0);
    ctx.lineTo(xb, y1);
    ctx.stroke();
  }
  for (let yy = y0 + 5; yy < y1; yy += 5 + (yy - y0) * 0.3) {
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(W, yy);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(206,232,236,0.12)';
  ctx.fillRect(0, y0, W, 1.5);
}

function crescent(ctx, x, y, r, fill, lean = 0.85) {
  const a1 = lean - 0.85;
  const a2 = lean + 0.85;
  const ox = x - Math.cos(lean) * r * 0.5;
  const oy = y - Math.sin(lean) * r * 0.5;
  const p1 = [x + r * Math.cos(a1), y + r * Math.sin(a1)];
  const p2 = [x + r * Math.cos(a2), y + r * Math.sin(a2)];
  ctx.beginPath();
  ctx.arc(x, y, r, a1, a2);
  ctx.arc(ox, oy, Math.hypot(p1[0] - ox, p1[1] - oy), Math.atan2(p2[1] - oy, p2[0] - ox), Math.atan2(p1[1] - oy, p1[0] - ox), true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A cast bell: shoulder, waist, relief bands, stippled patina, a dark mouth, an optional crack. */
function bell(ctx, cx, top, w, h, o = {}) {
  const { rng = makeRng(31), lit = -1, pat = 30, crack = false } = o;
  const d = `M${cx - w * 0.25} ${top} C${cx - w * 0.29} ${top + h * 0.44} ${cx - w * 0.48} ${top + h * 0.72} ${cx - w * 0.5} ${top + h * 0.92} Q${cx} ${top + h * 1.03} ${cx + w * 0.5} ${top + h * 0.92} C${cx + w * 0.48} ${top + h * 0.72} ${cx + w * 0.29} ${top + h * 0.44} ${cx + w * 0.25} ${top} Z`;
  ctx.save();
  ctx.clip(new Path2D(d));
  ctx.fillStyle = lin(ctx, cx + lit * w * 0.5, 0, cx - lit * w * 0.5, 0, [[0, '#bdf2da'], [0.3, '#4f9a86'], [0.7, '#1e4a44'], [1, '#081a1c']]);
  ctx.fillRect(cx - w, top - 2, w * 2, h * 1.1);
  for (const [f, c, lw, dy] of [[0.16, 'rgba(6,24,24,0.6)', 2.2, 0], [0.24, 'rgba(6,24,24,0.6)', 2.2, 0], [0.7, 'rgba(6,24,24,0.6)', 2.6, 0], [0.78, 'rgba(6,24,24,0.6)', 2.6, 0], [0.17, 'rgba(200,250,226,0.4)', 1, 0], [0.71, 'rgba(200,250,226,0.4)', 1, 0]]) {
    const hw = w * 0.5 * (0.5 + 0.5 * Math.sin((Math.min(1, f / 0.92) * Math.PI) / 2));
    ctx.beginPath();
    ctx.ellipse(cx, top + h * f + dy, hw, h * 0.035, 0, 0, Math.PI);
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  patina(ctx, d, rng, pat, [cx - w / 2, top, w, h]);
  ellipse(ctx, cx + lit * w * 0.2, top + h * 0.42, w * 0.05, h * 0.3, 'rgba(232,255,246,0.24)', lit * 0.12);
  ctx.restore();
  ellipse(ctx, cx, top + h * 0.985, w * 0.5, h * 0.06, '#061416');
  ctx.beginPath();
  ctx.ellipse(cx, top + h * 0.985, w * 0.5, h * 0.06, 0, 0, TAU);
  ctx.strokeStyle = 'rgba(164,234,208,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (crack) {
    const jag = `M${cx - w * 0.06} ${top + h * 0.06} l${w * 0.06} ${h * 0.3} l${-w * 0.09} ${h * 0.2} l${w * 0.14} ${h * 0.22} l${-w * 0.07} ${h * 0.2}`;
    line(ctx, jag, '#03080a', 4.4);
    line(ctx, `M${cx - w * 0.06 + 1.6} ${top + h * 0.06} l${w * 0.06} ${h * 0.3} l${-w * 0.09} ${h * 0.2} l${w * 0.14} ${h * 0.22} l${-w * 0.07} ${h * 0.2}`, 'rgba(232,255,246,0.7)', 1.2);
  }
  return d;
}

function chain(ctx, x0, y0, x1, y1, sag, rgb = '#060b0e', n = 12) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.strokeStyle = rgb;
  ctx.lineWidth = 3;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    ctx.beginPath();
    ctx.ellipse(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag, 7, 4, a, 0, TAU);
    ctx.stroke();
  }
}

function stair(ctx, x, y, w, h, cool = false) {
  rect(ctx, x, y, w, h, 'rgba(8,12,16,0.95)');
  const n = 9;
  const sh = (h - 16) / n;
  for (let i = 0; i < n; i++) {
    const inset = i * 3;
    ctx.fillStyle = cool ? `rgb(${44 + i * 5},${50 + i * 5},${78 + i * 6})` : `rgb(${48 + i * 6},${58 + i * 5},${60 + i * 4})`;
    ctx.fillRect(x + 3 + inset, y + 12 + i * sh, w - 6 - inset, sh - 3);
    ctx.fillStyle = 'rgba(255,226,170,0.1)';
    ctx.fillRect(x + 3 + inset, y + 12 + i * sh, w - 6 - inset, 2);
  }
}

function vignette(ctx, cx, cy, r0, r1, alpha) {
  const g = ctx.createRadialGradient(cx, cy, r0, cx, cy + 20, r1);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(2,6,9,${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Tapered flickering tongues rather than ovals: each one leans, curls and fades at its tip. */
function flames(ctx, x, y, t, n = 9, s = 1) {
  for (let i = 0; i < n; i++) {
    const f = Math.sin(t * 6 + i * 1.7) * 0.5 + 0.5;
    const g = Math.sin(t * 9 + i * 2.9) * 0.5 + 0.5;
    const px = x + (i - (n - 1) / 2) * 4.6 * s;
    const hgt = (10 + f * 20) * s;
    const lean = (g - 0.5) * 7 * s;
    const wdt = (3.2 + f * 2.6) * s;
    paint(ctx, `M${px - wdt} ${y} Q${px - wdt * 0.9} ${y - hgt * 0.55} ${px + lean} ${y - hgt} Q${px + wdt * 1.1} ${y - hgt * 0.5} ${px + wdt} ${y} Q${px} ${y + wdt} ${px - wdt} ${y} Z`,
      `rgba(255,${(120 + f * 70) | 0},${(34 + g * 50) | 0},${0.5 + f * 0.35})`);
    paint(ctx, `M${px - wdt * 0.45} ${y} Q${px - wdt * 0.3} ${y - hgt * 0.36} ${px + lean * 0.6} ${y - hgt * 0.62} Q${px + wdt * 0.5} ${y - hgt * 0.3} ${px + wdt * 0.45} ${y} Z`,
      `rgba(255,${(214 + f * 34) | 0},${(130 + g * 60) | 0},${0.55 + g * 0.3})`);
  }
}

// ---------------------------------------------------------------- the Tide-Gate Courtyard

/** The quay's harbour water and its drifting ripples, from the waterline to the stage foot. */
function harbourWater(ctx, rng, stops) {
  vgrad(ctx, 0, WL, W, H - WL, stops);
  for (let i = 0; i < 40; i++) {
    const x = rng() * W;
    const y = WL + 10 + Math.pow(rng(), 0.6) * (H - WL - 14);
    line(ctx, `M${x} ${y} h${20 + rng() * 150}`, `rgba(150,220,215,${0.03 + rng() * 0.06})`, 1.4);
  }
}

function paintCourtyard(c, rng) {
  vgrad(c, 0, 0, W, 260, [[0, '#040b14'], [0.35, '#0b2233'], [0.72, '#17454d'], [1, '#2a6a6c']]);
  for (let i = 0; i < 46; i++) {
    c.fillStyle = `rgba(224,242,246,${0.14 + rng() * 0.5})`;
    c.fillRect(rng() * W, rng() * 180, 1.4, 1.4);
  }
  glow(c, 1012, 92, 170, [[0, 'rgba(206,240,232,0.36)'], [0.3, 'rgba(150,214,216,0.1)'], [1, 'rgba(0,0,0,0)']]);
  crescent(c, 1012, 92, 30, 'rgba(244,252,240,0.97)');
  for (let i = 0; i < 9; i++) {
    const x = rng() * W;
    const y = 46 + rng() * 130;
    const rx = 130 + rng() * 220;
    const ry = 15 + rng() * 24;
    ellipse(c, x, y, rx, ry, `rgba(8,22,32,${0.34 + rng() * 0.3})`);
    ellipse(c, x - rx * 0.15, y - ry * 0.5, rx * 0.72, ry * 0.45, `rgba(150,200,206,${0.04 + rng() * 0.07})`);
  }
  paint(c, 'M0 240 V206 Q120 188 250 204 Q380 222 520 208 Q700 190 860 206 Q1010 220 1120 196 Q1200 184 1280 198 V240 Z', '#06131b');
  for (let i = 0; i < 9; i++) {
    const x = 620 + i * 68 + rng() * 30;
    const y = 214 + rng() * 16;
    glow(c, x, y, 9, [[0, 'rgba(255,214,150,0.8)'], [1, 'rgba(255,160,60,0)']]);
    c.fillStyle = '#ffe6b0';
    c.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
  }
  // the bell-tower: shaft, belfry with its louvers and the bell inside, verdigris roof
  ashlar(c, 440, 112, 130, 128, rng, { bw: 32, bh: 18, tint: [34, 52, 60] });
  for (const px of [430, 568]) {
    rect(c, px, 112, 12, 128, 'rgba(8,14,20,0.6)');
    rect(c, px, 112, 2.5, 128, 'rgba(150,190,196,0.16)');
  }
  paint(c, 'M472 196 V138 Q505 110 538 138 V196 Z', '#03080c');
  for (let i = 0; i < 5; i++) line(c, `M476 ${144 + i * 10} H534`, 'rgba(104,140,150,0.55)', 3);
  bell(c, 505, 150, 34, 32, { rng, pat: 6 });
  rect(c, 426, 104, 158, 9, 'rgba(70,98,106,0.95)');
  const roof = 'M426 106 L505 56 L584 106 Z';
  paint(c, roof, lin(c, 426, 56, 584, 106, [[0, '#6fc4aa'], [0.5, '#2f7a6c'], [1, '#12332f']]));
  patina(c, roof, rng, 40, [426, 56, 158, 50]);
  line(c, 'M505 56 V48 M500 51 H510', '#0a1c1c', 2.4);
  // the quay wall
  ashlar(c, 0, 236, W, GY - 236, rng, { stain: 84 });
  rect(c, 0, 236, W, 5, 'rgba(130,164,170,0.4)');
  rect(c, 0, 302, W, 3, 'rgba(0,0,0,0.4)');
  for (const px of [340, 586, 820, 1104]) {
    rect(c, px, 240, 20, GY - 240, 'rgba(6,12,17,0.5)');
    rect(c, px, 240, 3, GY - 240, 'rgba(150,186,192,0.14)');
  }
  // the gate housing; its leaves and wheel belong to the state layer
  ashlar(c, 52, 226, 284, GY - 226, rng, { tint: [30, 46, 54], bw: 44, bh: 24 });
  paint(c, 'M86 438 V268 Q200 218 314 268 V438 Z', '#03080b');
  line(c, 'M86 438 V268 Q200 218 314 268 V438', 'rgba(140,176,182,0.5)', 8);
  for (const px of [62, 318]) {
    rect(c, px, 252, 20, 186, 'rgba(10,18,24,0.75)');
    rect(c, px, 252, 3, 186, 'rgba(160,196,200,0.16)');
  }
  // Hesper's ledger: a niche, a brass sconce, an oak lectern, the slate she read standing up
  paint(c, 'M388 440 V304 Q482 236 576 304 V440 Z', '#070f14');
  paint(c, 'M398 440 V310 Q482 250 566 310 V440 Z', lin(c, 398, 0, 566, 0, [[0, '#141e22'], [0.5, '#2e2c22'], [1, '#141e22']]));
  line(c, 'M388 440 V304 Q482 236 576 304 V440', 'rgba(150,184,188,0.55)', 7);
  line(c, 'M482 266 V288', '#a8792e', 3);
  paint(c, 'M472 288 H492 L488 298 H476 Z', '#c9a66a');
  rect(c, 452, 374, 60, 66, 'rgba(34,46,50,0.98)');
  rect(c, 442, 430, 80, 10, 'rgba(56,74,78,0.98)');
  wood(c, 416, 350, 132, 26, rng, { c0: '#6a4a2c', c1: '#2c1b0f', planks: 2 });
  paint(c, 'M434 298 L530 294 L538 350 L428 352 Z', lin(c, 434, 294, 538, 352, [[0, '#3c484a'], [1, '#151d20']]));
  for (let i = 0; i < 6; i++) line(c, `M442 ${306 + i * 7} H${i === 2 ? 522 : 470 + ((i * 23) % 44)}`, 'rgba(214,226,220,0.5)', 1.1);
  line(c, 'M442 320 H512', '#b2382a', 1.8);
  // the archway through to the foundry, lit from inside
  const arch = `M600 ${GY + 26} V300 Q700 196 800 300 V${GY + 26} Z`;
  c.save();
  c.clip(new Path2D(arch));
  paint(c, arch, '#04090d');
  vgrad(c, 600, 196, 200, 250, [[0, 'rgba(40,16,6,0.96)'], [0.45, 'rgba(132,64,22,0.9)'], [0.85, 'rgba(206,112,40,0.66)'], [1, 'rgba(120,52,18,0.5)']]);
  glow(c, 670, GY - 6, 90, [[0, 'rgba(255,200,124,0.8)'], [1, 'rgba(200,80,20,0)']]);
  rect(c, 626, 246, 24, 196, 'rgba(10,10,12,0.66)');
  rect(c, 746, 262, 22, 180, 'rgba(10,10,12,0.66)');
  rect(c, 600, 300, 200, 10, 'rgba(14,10,8,0.7)');
  c.restore();
  line(c, `M600 ${GY + 22} V300 Q700 196 800 300 V${GY + 22}`, 'rgba(150,182,188,0.6)', 12);
  line(c, `M593 ${GY + 22} V302 Q700 190 807 302 V${GY + 22}`, 'rgba(10,18,24,0.8)', 2);
  // the brazier by Ivo
  glow(c, 1068, GY - 20, 210, [[0, 'rgba(255,170,80,0.3)'], [0.5, 'rgba(200,90,30,0.12)'], [1, 'rgba(0,0,0,0)']]);
  line(c, 'M1050 440 L1062 400 M1086 440 L1074 400 M1068 440 V400', '#120d0b', 4);
  paint(c, 'M1040 396 H1096 Q1092 420 1068 422 Q1044 420 1040 396 Z', lin(c, 1040, 0, 1096, 0, [[0, '#3a2a20'], [0.5, '#1a1210'], [1, '#0a0706']]));
  line(c, 'M1040 396 H1096', 'rgba(232,160,90,0.7)', 2.5);
  ellipse(c, 1068, 392, 22, 6, '#2a1208');
  // the quay, the flood, and the pit the drain grate sits in
  flagstones(c, GY, WL, 640, { stops: [[0, '#2c3c44'], [1, '#101a20']] });
  pool(c, 1068, GY + 24, 210, 30, [[0, 'rgba(255,170,80,0.34)'], [1, 'rgba(255,120,40,0)']]);
  pool(c, 700, GY + 16, 170, 22, [[0, 'rgba(255,176,96,0.3)'], [1, 'rgba(255,140,60,0)']]);
  pool(c, 482, GY + 18, 150, 20, [[0, 'rgba(255,200,130,0.2)'], [1, 'rgba(255,160,80,0)']]);
  harbourWater(c, rng, [[0, '#154652'], [0.3, '#0d2c38'], [1, '#040f16']]);
  for (const [x, w, rgb, a] of [[200, 90, '190,240,225', 0.12], [700, 150, '255,176,96', 0.3], [1010, 120, '214,238,228', 0.12], [1068, 80, '255,170,80', 0.32]]) {
    // feathered bands rather than a box: each streak is an ellipse that narrows and fades
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      ellipse(c, x + Math.sin(i * 2.3) * 6, WL + 12 + k * (H - WL - 20), w * (0.42 + k * 0.5), 5 + k * 9, `rgba(${rgb},${a * (1 - k) * 0.5})`);
    }
  }
  rect(c, 918, 494, 186, 126, '#04090c', 4);
  line(c, 'M918 494 H1104 V620 H918 Z', 'rgba(120,150,150,0.4)', 4);
  // foreground: a mooring bollard and its chain, left and right
  paint(c, 'M22 696 V606 Q22 584 44 582 H78 Q100 584 100 606 V696 Z', '#04080b');
  ellipse(c, 61, 584, 44, 12, '#0b161a');
  chain(c, 100, 606, 236, 700, 16, '#04080b', 14);
  paint(c, 'M1204 696 V640 Q1204 622 1222 620 H1248 Q1266 622 1266 640 V696 Z', '#04080b');
  chain(c, 1204, 644, 1100, 700, 12, '#04080b', 12);
  vignette(c, W / 2, 320, 230, 880, 0.72);
}

function stateCourtyard(ctx, f) {
  const lift = f.gateUnlocked ? 36 : 0;
  for (let i = 0; i < 2; i++) {
    const x = 90 + i * 116;
    const y = 270 - lift;
    rect(ctx, x, y, 104, 168, lin(ctx, x, 0, x + 104, 0, [[0, '#26383c'], [0.5, '#162428'], [1, '#0b1518']]));
    for (let b = 0; b < 3; b++) rect(ctx, x + 4, y + 14 + b * 50, 96, 12, 'rgba(6,12,14,0.8)');
    for (let b = 0; b < 5; b++) line(ctx, `M${x + 10 + b * 21} ${y + 2} V${y + 166}`, 'rgba(120,160,160,0.25)', 2);
    line(ctx, `M${x} ${y + 1} H${x + 104}`, 'rgba(170,210,208,0.45)', 2);
    ellipse(ctx, x + 52, y + 164, 50, 9, 'rgba(52,110,92,0.4)');
    if (lift) {
      chain(ctx, x + 8, 232, x + 8, y, 0, '#101c20', 5);
      chain(ctx, x + 96, 232, x + 96, y, 0, '#101c20', 5);
    }
  }
  gateWheel(ctx, 200, 332, 60, f.wheelLoosened === true);
  drainGrate(ctx, f.forcedGrate === true);
}

function gateWheel(ctx, cx, cy, r, loose) {
  rect(ctx, cx - 14, cy + r - 8, 28, 66, 'rgba(26,38,42,0.98)');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = lin(ctx, cx - r, cy - r, cx + r, cy + r, loose ? [[0, '#f0d69a'], [0.45, '#a8762e'], [1, '#3a240e']] : [[0, '#6f9f94'], [0.5, '#31605c'], [1, '#10262a']]);
  ctx.fill();
  ctx.strokeStyle = loose ? 'rgba(255,240,200,0.8)' : 'rgba(150,220,200,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.64, 0, TAU);
  ctx.strokeStyle = 'rgba(10,24,26,0.85)';
  ctx.lineWidth = 9;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    line(ctx, `M${cx + Math.cos(a) * r * 0.16} ${cy + Math.sin(a) * r * 0.16} L${cx + Math.cos(a) * r * 0.96} ${cy + Math.sin(a) * r * 0.96}`, loose ? 'rgba(240,210,150,0.85)' : 'rgba(150,220,200,0.6)', 5);
  }
  ellipse(ctx, cx, cy, r * 0.2, r * 0.2, loose ? '#c99a4a' : '#2a5c56');
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const x = cx + Math.cos(a) * r * 0.64;
    const y = cy + Math.sin(a) * r * 0.64;
    ellipse(ctx, x, y, 6, 6, '#0c1a1c');
    if (loose) continue;
    for (let k = 0; k < 8; k++) {
      ellipse(ctx, x + Math.cos(k * 2.4) * (3 + k), y + Math.sin(k * 2.4) * (3 + k), 1.6 + (k % 3), 1.6 + (k % 3), `rgba(240,248,244,${0.5 + ((k * 37) % 10) / 22})`);
    }
  }
  if (!loose) {
    for (let i = 0; i < 48; i++) {
      const a = i * 2.4;
      const d = r * (0.3 + ((i * 13) % 20) / 28);
      ctx.fillStyle = `rgba(232,246,240,${0.25 + ((i * 7) % 10) / 25})`;
      ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.2, 2.2);
    }
  }
}

function drainGrate(ctx, open) {
  if (!open) {
    glow(ctx, 1010, 566, 46, [[0, 'rgba(255,214,150,0.5)'], [1, 'rgba(255,170,80,0)']]);
    ctx.strokeStyle = '#e8c579';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1010, 566, 9, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 7; i++) line(ctx, `M${934 + i * 26} 500 V616`, 'rgba(116,76,44,0.96)', 7);
    line(ctx, 'M924 558 H1098', 'rgba(96,62,38,0.96)', 7);
    for (let i = 0; i < 7; i++) ellipse(ctx, 934 + i * 26, 502, 5, 3, 'rgba(196,124,72,0.7)');
    return;
  }
  paint(ctx, 'M922 496 L966 462 L966 584 L922 618 Z', 'rgba(20,30,32,0.96)');
  for (let i = 0; i < 7; i++) line(ctx, `M${926 + i * 6} ${492 - i * 4.6} V${612 - i * 4.6}`, 'rgba(140,96,58,0.95)', 4);
  line(ctx, 'M922 556 L966 524', 'rgba(120,84,52,0.95)', 5);
  line(ctx, 'M922 496 V618', '#0c1416', 6);
  ellipse(ctx, 1020, 566, 62, 34, 'rgba(22,66,72,0.5)');
}

function ambientCourtyard(ctx, t, rng) {
  for (const [x, w, rgb, a] of [[200, 90, '190,240,225', 0.1], [700, 150, '255,176,96', 0.3], [1010, 120, '214,238,228', 0.12], [1068, 84, '255,170,80', 0.34]]) {
    for (let i = 0; i < 7; i++) {
      const ww = w * (0.5 + i * 0.14) * (0.8 + 0.2 * Math.sin(t * 2 + i * 1.7));
      ctx.fillStyle = `rgba(${rgb},${a * (1 - i * 0.11)})`;
      ctx.fillRect(x - ww / 2 + Math.sin(t * 1.1 + i * 2.3) * 6, WL + 8 + i * 26 + Math.sin(t * 1.4 + i) * 3, ww, 3 + i * 0.6);
    }
  }
  ctx.strokeStyle = 'rgba(160,230,225,0.12)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) {
    const ph = (t * 0.5 + rng()) % 1;
    ctx.globalAlpha = 0.5 * (1 - ph);
    ctx.beginPath();
    ctx.ellipse(60 + rng() * 1160, WL + 16 + rng() * 150, 10 + ph * 44, 2 + ph * 7, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 4; i++) ellipse(ctx, ((t * 14 + i * 320) % (W + 400)) - 200, 452 + i * 12, 220, 12, 'rgba(190,220,224,0.035)');
  flames(ctx, 1068, 388, t);
  glow(ctx, 1068, 386, 96 + Math.sin(t * 3) * 8, [[0, 'rgba(255,190,110,0.24)'], [1, 'rgba(0,0,0,0)']]);
  flames(ctx, 482, 284, t, 4, 0.6);
  glow(ctx, 482, 296, 70 + Math.sin(t * 4) * 5, [[0, 'rgba(255,200,124,0.3)'], [1, 'rgba(255,150,60,0)']]);
}

// ---------------------------------------------------------------- the Verdigris Bell-Foundry

function paintFoundry(c, rng) {
  vgrad(c, 0, 0, W, 240, [[0, '#050708'], [0.6, '#121a1b'], [1, '#22302e']]);
  for (let i = 0; i < 4; i++) {
    const x = -90 + i * 400;
    line(c, `M${x} -10 Q${x + 200} 250 ${x + 400} -10`, 'rgba(84,46,28,0.55)', 20);
    line(c, `M${x + 6} -10 Q${x + 200} 236 ${x + 394} -10`, 'rgba(214,134,72,0.12)', 3);
  }
  wood(c, 0, 34, W, 24, rng, { c0: '#4a3220', c1: '#1c120a', planks: 2 });
  for (const sx of [120, 470, 810, 1130]) rect(c, sx, 32, 10, 28, '#0c1214');
  for (const hx of [300, 980]) {
    chain(c, hx, 58, hx, 150, 0, '#0c1214', 9);
    line(c, `M${hx} 150 q0 18 -12 18 q-8 0 -8 -8`, '#0c1214', 5);
  }
  ashlar(c, 0, 236, W, GY - 236, rng, { bw: 46, bh: 16, tint: [62, 40, 32] });
  // the bell's bay, its oak headstock, and the great bell itself
  paint(c, 'M540 254 V124 Q640 44 740 124 V254 Z', '#04090b');
  line(c, 'M540 254 V124 Q640 44 740 124 V254', 'rgba(150,170,170,0.45)', 8);
  wood(c, 566, 86, 148, 18, rng, { c0: '#5a3d26', c1: '#2a1a0e', planks: 2 });
  for (const sx of [590, 684]) rect(c, sx, 84, 7, 22, '#0c1214');
  chain(c, 640, 58, 640, 86, 0, '#0c1214', 4);
  bell(c, 640, 102, 168, 144, { rng, pat: 46 });
  line(c, 'M640 244 V254', '#0b1517', 4);
  ellipse(c, 640, 256, 7, 7, '#16302e');
  rect(c, 536, 250, 208, 8, 'rgba(60,76,78,0.9)');  // the banked furnace: chimney breast, brick hearth, fire-bars, a bed of coal
  paint(c, 'M180 216 L198 40 H366 L384 216 Z', 'rgba(30,20,16,0.92)');
  ashlar(c, 132, 214, 300, GY - 214, rng, { bw: 40, bh: 15, tint: [74, 42, 30] });
  const mouth = 'M172 420 V318 Q282 246 392 318 V420 Z';
  c.save();
  c.clip(new Path2D(mouth));
  vgrad(c, 172, 250, 220, 170, [[0, 'rgba(60,18,6,0.92)'], [0.5, 'rgba(180,70,20,0.92)'], [1, 'rgba(255,190,90,0.96)']]);
  glow(c, 282, 404, 124, [[0, 'rgba(255,250,224,0.98)'], [0.3, 'rgba(255,198,100,0.9)'], [0.7, 'rgba(226,112,34,0.6)'], [1, 'rgba(86,28,8,0)']]);
  for (let i = 0; i < 5; i++) rect(c, 206 + i * 32, 330, 11, 90, 'rgba(30,12,6,0.75)');
  for (let i = 0; i < 9; i++) ellipse(c, 196 + i * 22, 412 + (i % 2) * 5, 13, 8, 'rgba(20,8,4,0.9)');
  c.restore();
  line(c, 'M166 420 V318 Q282 240 398 318 V420', 'rgba(160,98,58,0.7)', 11);
  // the cooling brine trough: riveted stone, timber rim, black brine
  rect(c, 424, 362, 208, 82, lin(c, 424, 0, 632, 0, [[0, '#3a4646'], [0.5, '#263030'], [1, '#141b1c']]), 5);
  for (let i = 0; i < 6; i++) ellipse(c, 436 + i * 37, 438, 2.2, 2.2, 'rgba(190,210,210,0.5)');
  rect(c, 420, 356, 216, 10, '#4a3422', 3);
  vgrad(c, 432, 368, 192, 20, [[0, '#1d4a4c'], [1, '#071a1e']]);
  line(c, 'M446 373 H498', 'rgba(190,226,220,0.14)', 1.4);
  // Mara's bench: tool board, wax moulds, oil lamp, and cabinetry under the top
  wood(c, 862, 252, 148, 62, rng, { c0: '#3c2a1c', c1: '#1e140c', planks: 4, vertical: true });
  for (const tx of [880, 898, 916]) line(c, `M${tx} 262 V${300 + (tx % 7)} M${tx - 4} ${300 + (tx % 7)} l4 -8 l4 8`, '#0d1315', 3);
  line(c, 'M950 262 V296 M942 296 Q950 310 958 296', '#a8792e', 2.5);
  wood(c, 852, 332, 196, 90, rng, { c0: '#4e3420', c1: '#22140b', planks: 3, vertical: true });
  wood(c, 846, 314, 208, 20, rng, { c0: '#7a5634', c1: '#3a2414', planks: 2 });
  for (let i = 0; i < 3; i++) rect(c, 870 + i * 26, 304, 20, 10, 'rgba(214,190,140,0.85)', 2);
  paint(c, 'M1012 314 H1034 L1030 296 H1016 Z', '#b8862e');
  glow(c, 1023, 288, 60, [[0, 'rgba(255,214,150,0.5)'], [1, 'rgba(255,160,70,0)']]);
  // the cracked resonator on its timber trestle
  wood(c, 1040, 392, 100, 14, rng, { c0: '#5a3d26', c1: '#2a1a0e', planks: 1 });
  for (const lx of [1048, 1124]) rect(c, lx, 404, 10, 40, '#2a1a0e');
  line(c, 'M1058 406 L1124 438 M1124 406 L1058 438', '#24160d', 5);
  bell(c, 1090, 262, 130, 128, { rng, pat: 30, crack: true });
  rect(c, 1082, 250, 16, 14, '#24160d');
  stair(c, 1170, 168, 96, GY - 168);
  // the arch back to the quay, cool night in it
  const arch = 'M18 440 V290 Q76 196 134 290 V440 Z';
  c.save();
  c.clip(new Path2D(arch));
  vgrad(c, 18, 210, 116, 230, [[0, 'rgba(70,134,152,0.5)'], [1, 'rgba(16,48,62,0.9)']]);
  glow(c, 60, 300, 60, [[0, 'rgba(200,236,236,0.3)'], [1, 'rgba(0,0,0,0)']]);
  c.restore();
  line(c, 'M18 440 V290 Q76 196 134 290 V440', 'rgba(140,160,166,0.55)', 10);
  // the casting floor, warm at the hearth and falling away into soot
  flagstones(c, GY, H, 282, { stops: [[0, '#3c362c'], [0.3, '#1c1a16'], [1, '#060606']], alpha: 0.6 });
  pool(c, 282, GY + 22, 280, 44, [[0, 'rgba(255,160,70,0.36)'], [1, 'rgba(255,120,40,0)']]);
  // foreground: casting hooks and tongs hanging into frame
  for (const [hx, s] of [[64, 1], [1214, -1]]) {
    chain(c, hx, 0, hx, 118, 0, '#030506', 8);
    line(c, `M${hx} 118 q0 40 ${-26 * s} 40 q-16 0 -16 -16`, '#030506', 9);
  }
  line(c, 'M1176 0 L1168 92 M1194 0 L1186 96', '#030506', 6);
  vignette(c, 380, 380, 200, 900, 0.8);
}

function stateFoundry(ctx, f) {
  const open = f.shutterOpen === true;
  const n = 6;
  const top = open ? 60 : 92;
  const span = open ? 30 : 104;
  // a riveted iron shutter that stops above the lip: the bell's skirt and clapper always show
  for (let i = 0; i < n; i++) {
    const y = top + (i * span) / n;
    rect(ctx, 550, y, 180, span / n - 2, lin(ctx, 550, 0, 730, 0, [[0, '#46565a'], [0.5, '#22302f'], [1, '#0e1518']]), 2);
    line(ctx, `M552 ${y + 1.5} H728`, 'rgba(180,208,212,0.34)', 1.4);
    for (const rx of [558, 722]) ellipse(ctx, rx, y + span / n / 2 - 1, 2, 'rgba(8,14,16,0.9)');
  }
  rect(ctx, 546, top - 6, 188, 8, '#141c1e', 2);
  rect(ctx, 546, top + span, 188, 7, '#141c1e', 2);
  // the forged clapper hangs clear of the skirt and takes the furnace's amber on its strike-ball
  rect(ctx, 636, 200, 8, 40, lin(ctx, 636, 0, 644, 0, [[0, '#e6a45a'], [0.5, '#7a4a20'], [1, '#2a160a']]), 3);
  ellipse(ctx, 640, 244, 12, 12, lin(ctx, 628, 232, 652, 256, [[0, '#ffd08a'], [0.5, '#a86a2c'], [1, '#3a1c0a']]));
  ellipse(ctx, 635, 239, 3.6, 3, 'rgba(255,240,206,0.9)');
  if (open) {
    paint(ctx, 'M596 96 H684 L724 250 H556 Z', lin(ctx, 640, 96, 640, 250, [[0, 'rgba(190,226,255,0.34)'], [1, 'rgba(150,200,255,0)']]));
    glow(ctx, 640, 150, 112, [[0, 'rgba(190,230,255,0.32)'], [1, 'rgba(120,180,255,0)']]);
  }
  if (f.rangCrackedBell) {
    glow(ctx, 1090, 330, 92, [[0, 'rgba(160,255,226,0.24)'], [1, 'rgba(120,220,200,0)']]);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(1090, 330, 78 + i * 18, 86 + i * 18, 0, 0, TAU);
      ctx.strokeStyle = `rgba(190,255,236,${0.22 - i * 0.06})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  // a cold wash of moonlight down the upper stair: feathered, so it reads as light and not as a box
  ctx.save();
  ctx.translate(1226, 232);
  ctx.rotate(-0.5);
  pool(ctx, 0, 0, 96, 150, [[0, 'rgba(196,226,255,0.26)'], [0.55, 'rgba(160,206,255,0.1)'], [1, 'rgba(150,200,255,0)']]);
  ctx.restore();
  benchDrawer(ctx, f);
}

function benchDrawer(ctx, f) {
  const x = 866;
  const y = 344;
  const w = 170;
  const h = 62;
  const rng = makeRng(4242);
  rect(ctx, x - 4, y - 3, w + 8, h + 6, '#150d08');
  if (!f.drawerOpen) {
    wood(ctx, x, y, w, h, rng, { c0: '#6a4a2e', c1: '#3a2414', planks: 1 });
    line(ctx, `M${x} ${y} H${x + w} V${y + h} H${x} Z`, 'rgba(0,0,0,0.55)', 2);
    ellipse(ctx, x + w / 2, y + h / 2, 9, 9, '#e8c579');
    rect(ctx, x + w / 2 - 1.5, y + h / 2 - 2, 3, 8, '#2a1a0e');
    return;
  }
  const d = 16;
  const k = 10;
  paint(ctx, `M${x} ${y} H${x + w} L${x + w + k} ${y + h + d} H${x + k - 6} Z`, '#0a0604');
  wood(ctx, x + k - 6, y + d, w, h, rng, { c0: '#6a4a2e', c1: '#3a2414', planks: 1 });
  line(ctx, `M${x + k - 6} ${y + d} H${x + w + k} V${y + h + d} H${x + k - 6} Z`, 'rgba(0,0,0,0.6)', 2);
  ellipse(ctx, x + w / 2 + k - 6, y + h / 2 + d, 9, 9, '#e8c579');
  if (!f.forcedDrawer) return;
  for (let i = 0; i < 9; i++) {
    const sx = x + k - 6 + ((i * 53) % w);
    const sy = y + d + (i % 2 ? 0 : h);
    paint(ctx, `M${sx} ${sy} l6 ${i % 2 ? 16 : -14} l4 2 l-5 ${i % 2 ? -10 : 9} Z`, 'rgba(214,170,112,0.9)');
  }
  line(ctx, `M${x + k - 6} ${y + d + 6} l18 10 l-10 12 l16 9`, '#0a0604', 2.4);
  paint(ctx, `M${x + w / 2 + 6} ${y + d + h - 4} l14 12 l-10 4 Z`, '#b8862e');
}

function ambientFoundry(ctx, t, rng, f) {
  const fl = 0.82 + Math.sin(t * 7.3) * 0.09 + Math.sin(t * 3.1) * 0.06;
  glow(ctx, 282, 396, 300 * fl, [[0, `rgba(255,200,130,${0.26 * fl})`], [0.5, `rgba(220,110,40,${0.12 * fl})`], [1, 'rgba(0,0,0,0)']]);
  glow(ctx, 282, 400, 130 * fl, [[0, `rgba(255,248,224,${0.22 * fl})`], [1, 'rgba(255,150,60,0)']]);
  for (let i = 0; i < 18; i++) {
    const life = (t * 0.42 + rng()) % 1;
    ellipse(ctx, 190 + rng() * 190 + Math.sin(life * 7 + i) * 14, 400 - life * 300, 1 + (1 - life) * 2, 1 + (1 - life) * 2, `rgba(255,${(172 + rng() * 60) | 0},94,${(1 - life) * 0.6})`);
  }
  for (let i = 0; i < 7; i++) {
    const life = (t * 0.22 + i / 7) % 1;
    ellipse(ctx, 462 + i * 22 + Math.sin(life * 6 + i) * 8, 362 - life * 62, 12 + life * 22, 8 + life * 14, `rgba(200,230,226,${0.1 * (1 - life)})`);
  }
  flames(ctx, 1023, 292, t, 4, 0.6);
  if (f.shutterOpen) {
    for (let i = 0; i < 14; i++) {
      const life = (t * 0.1 + rng()) % 1;
      ellipse(ctx, 576 + rng() * 130 + Math.sin(t + i) * 6, 96 + life * 150, 0.9 + rng() * 1.4, 0.9 + rng() * 1.4, `rgba(220,238,255,${0.14 + rng() * 0.26})`);
    }
  }
}

// ---------------------------------------------------------------- the Observatory Lens-Room

function paintObservatory(c, rng) {
  vgrad(c, 0, 0, W, 310, [[0, '#04030c'], [0.45, '#0d1030'], [0.8, '#1c2560'], [1, '#131c3c']]);
  glow(c, 700, 70, 330, [[0, 'rgba(120,140,220,0.18)'], [1, 'rgba(0,0,0,0)']]);
  for (let i = 0; i < 120; i++) {
    const r = rng();
    ellipse(c, rng() * W, rng() * 290, r > 0.93 ? 1.9 : 1, r > 0.93 ? 1.9 : 1, `rgba(${(204 + r * 50) | 0},${(214 + r * 40) | 0},255,${0.14 + rng() * 0.7})`);
  }
  glow(c, 761, 82, 120, [[0, 'rgba(214,226,255,0.32)'], [1, 'rgba(0,0,0,0)']]);
  crescent(c, 761, 82, 26, 'rgba(246,248,255,0.97)');
  line(c, 'M560 120 L604 96 L640 132 L676 104 M604 96 L618 60', 'rgba(190,206,255,0.28)', 1);
  // the dome: dark panels either side of the open meridian slit, brass ribs between them
  const px = 640;
  const py = 720;
  const R = 1200;
  const step = Math.PI / 16;
  for (let i = 0; i < 16; i++) {
    if (i >= 6 && i <= 10) continue;
    const a0 = Math.PI + i * step;
    const a1 = a0 + step;
    paint(c, `M${px} ${py} L${px + Math.cos(a0) * R} ${py + Math.sin(a0) * R} L${px + Math.cos(a1) * R} ${py + Math.sin(a1) * R} Z`, i % 2 ? 'rgba(16,15,28,0.97)' : 'rgba(23,21,36,0.97)');
  }
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI + i * step;
    const edge = i === 6 || i === 11;
    line(c, `M${px} ${py} L${px + Math.cos(a) * R} ${py + Math.sin(a) * R}`, edge ? 'rgba(232,197,121,0.75)' : 'rgba(204,174,114,0.26)', edge ? 6 : 3);
  }
  for (const rr of [330, 560, 820]) {
    c.beginPath();
    c.arc(px, py, rr, Math.PI, TAU);
    c.strokeStyle = 'rgba(204,174,114,0.22)';
    c.lineWidth = 3;
    c.stroke();
  }
  paint(c, 'M560 0 H780 L720 300 H500 Z', 'rgba(170,190,255,0.05)');
  // the gallery wall, its brass rail and instrument shelves
  ashlar(c, 0, 300, W, GY - 300, rng, { bw: 48, bh: 22, tint: [42, 46, 66] });
  line(c, 'M0 306 Q640 286 1280 306', 'rgba(204,174,114,0.45)', 4);
  for (const sx of [26, 762]) {
    rect(c, sx, 334, 100, 7, '#2a2018');
    line(c, `M${sx + 18} 334 l14 -28 l14 28`, '#b8862e', 2.4);
    line(c, `M${sx + 56} 334 l34 -22`, '#d8ba74', 5);
    line(c, `M${sx + 52} 330 l6 6`, '#8a6428', 3);
  }
  // the tidal orrery: gimbal pedestal and the frosted glass moon
  rect(c, 212, 356, 150, 64, lin(c, 212, 0, 362, 0, [[0, '#3a3428'], [0.5, '#1e1b16'], [1, '#0c0b09']]), 6);
  for (let i = 0; i < 4; i++) rect(c, 222 + i * 36, 372, 18, 30, 'rgba(204,168,96,0.22)', 3);
  rect(c, 280, 320, 16, 40, '#1a1712');
  glow(c, 288, 316, 38, [[0, 'rgba(214,232,255,0.95)'], [0.5, 'rgba(124,166,236,0.5)'], [1, 'rgba(40,60,120,0)']]);
  ellipse(c, 288, 316, 15, 15, 'rgba(230,240,255,0.92)');
  ellipse(c, 283, 311, 5, 4, 'rgba(255,255,255,0.8)');
  // the astrolabe: a geared base, beveled rings, engraved degrees, a glass sheen
  rect(c, 496, 356, 228, 64, lin(c, 496, 0, 724, 0, [[0, '#2a2620'], [0.5, '#1a1712'], [1, '#0c0a08']]), 6);
  for (let i = 0; i < 5; i++) ellipse(c, 520 + i * 45, 388, 10, 10, 'rgba(204,168,96,0.32)');
  ellipse(c, 610, 316, 118, 106, lin(c, 494, 210, 726, 422, [[0, '#f6dc9c'], [0.5, '#b07e30'], [1, '#4e3210']]));
  for (const [rx, ry, w] of [[118, 106, 5], [92, 82, 2.5], [58, 52, 2.5], [26, 23, 2]]) brassRing(c, 610, 316, rx, ry, w);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const long = i % 5 === 0;
    line(c, `M${610 + Math.cos(a) * 112} ${316 + Math.sin(a) * 100} L${610 + Math.cos(a) * (long ? 96 : 104)} ${316 + Math.sin(a) * (long ? 86 : 93)}`, 'rgba(42,28,10,0.85)', long ? 2 : 1);
  }
  paint(c, 'M520 270 Q560 214 640 214 Q580 236 540 300 Z', 'rgba(255,250,230,0.22)');
  // the star-glass pedestal: a velvet-lined cradle
  rect(c, 866, 362, 132, 58, lin(c, 866, 0, 998, 0, [[0, '#322c22'], [0.5, '#1a1712'], [1, '#0c0a08']]), 6);
  line(c, 'M890 362 Q932 322 974 362 M890 362 H974', '#d8ba74', 3);
  ellipse(c, 932, 356, 34, 9, '#3a1220');
  // the storm-shutter winch: hood, drum, worm-gear
  rect(c, 1036, 174, 128, 76, '#12161e', 6);
  for (let i = 0; i < 4; i++) rect(c, 1042, 182 + i * 15, 116, 10, `rgb(${48 + i * 6},${56 + i * 6},${66 + i * 6})`, 2);
  rect(c, 1040, 246, 120, GY - 246, lin(c, 1040, 0, 1160, 0, [[0, '#2a3238'], [1, '#10151a']]), 8);
  rect(c, 1062, 262, 76, 34, '#3a444a', 6);
  for (let i = 0; i < 6; i++) line(c, `M${1070 + i * 12} 262 V296`, 'rgba(0,0,0,0.4)', 2);
  c.beginPath();
  c.arc(1100, 344, 38, 0, TAU);
  c.strokeStyle = 'rgba(170,190,198,0.9)';
  c.lineWidth = 5;
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    line(c, `M${1100 + Math.cos(a) * 38} ${344 + Math.sin(a) * 38} L${1100 + Math.cos(a) * 46} ${344 + Math.sin(a) * 46}`, 'rgba(170,190,198,0.9)', 4);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    line(c, `M1100 344 L${1100 + Math.cos(a) * 38} ${344 + Math.sin(a) * 38}`, 'rgba(150,170,178,0.8)', 3);
  }
  ellipse(c, 1100, 344, 9, 9, '#4e5e66');
  stair(c, 1170, 168, 96, GY - 168, true);
  // the brass-inlaid floor, and the dome's lower ribs framing the view
  flagstones(c, GY, H, 640, { stops: [[0, '#2a3040'], [0.3, '#141824'], [1, '#05060c']] });
  c.beginPath();
  c.ellipse(640, GY + 18, 190, 18, 0, 0, Math.PI);
  c.strokeStyle = 'rgba(204,174,114,0.34)';
  c.lineWidth = 2;
  c.stroke();
  for (const s of [-1, 1]) line(c, `M${640 + s * 760} ${H + 40} Q${640 + s * 560} 380 ${640 + s * 330} ${H + 40}`, 'rgba(3,4,8,0.93)', 46);
  vignette(c, 640, 320, 240, 920, 0.78);
}

function stateObservatory(ctx, f) {
  const aligned = f.alignedByRubbing === true;
  const a = aligned ? Math.PI / 6 : -2.2;
  line(ctx, `M${610 - Math.cos(a) * 20} ${316 - Math.sin(a) * 18} L${610 + Math.cos(a) * 96} ${316 + Math.sin(a) * 86}`, '#2a1c0c', 6);
  line(ctx, `M610 316 L${610 + Math.cos(a) * 96} ${316 + Math.sin(a) * 86}`, 'rgba(255,244,214,0.6)', 1.4);
  ellipse(ctx, 610, 316, 9, 8, '#3c2c16');
  if (aligned) {
    ctx.save();
    ctx.translate(520, 374);
    ctx.rotate(-0.22);
    rect(ctx, -44, -30, 88, 60, 'rgba(238,228,200,0.94)', 2);
    line(ctx, 'M-34 -18 H30 M-34 -8 H22 M-34 2 H34 M-34 12 H18', 'rgba(60,50,40,0.6)', 1.4);
    line(ctx, 'M-20 18 Q4 24 24 6', '#b2382a', 2.2);
    ctx.restore();
  }
  if (f.beamAligned) paint(ctx, 'M668 244 L681 272 H655 Z', 'rgba(222,236,255,0.92)');
  if (!f.prismTaken) {
    paint(ctx, 'M932 300 L956 350 H908 Z', lin(ctx, 908, 300, 956, 350, [[0, '#f2f6ff'], [0.5, '#9ab8f6'], [1, '#3a4ca4']]));
    line(ctx, 'M932 300 L956 350 H908 Z M932 300 V350', 'rgba(244,248,255,0.95)', 1.3);
    glow(ctx, 932, 330, 60, [[0, 'rgba(200,224,255,0.45)'], [1, 'rgba(80,110,200,0)']]);
  } else {
    ellipse(ctx, 932, 356, 24, 6, 'rgba(10,2,6,0.85)');
    line(ctx, 'M910 356 Q932 364 954 356', 'rgba(120,40,60,0.6)', 1.4);
  }
  if (f.shutterOpen) {
    rect(ctx, 1040, 176, 120, 28, '#1c222a', 3);
    line(ctx, 'M1044 190 H1156', 'rgba(170,200,206,0.4)', 1.5);
  }
}

function ambientObservatory(ctx, t, rng, f) {
  for (let i = 0; i < 40; i++) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.7 + rng()) + i));
    ellipse(ctx, 430 + rng() * 500, rng() * 250, 1 + rng() * 1.2, 1 + rng() * 1.2, `rgba(228,238,255,${tw * 0.55})`);
  }
  for (const [rx, ry, sp, ph] of [[86, 38, 0.5, 0], [70, 60, -0.35, 1], [56, 28, 0.8, 2]]) brassRing(ctx, 288, 316, rx, ry, 3, t * sp + ph);
  if (!f.prismTaken) {
    const g = Math.abs(Math.sin(t * 1.3));
    glow(ctx, 932, 330, 36 + g * 30, [[0, `rgba(214,232,255,${0.2 + g * 0.2})`], [1, 'rgba(80,110,200,0)']]);
  }
  if (f.beamAligned) {
    const d = 'M668 258 L1100 344';
    line(ctx, d, 'rgba(255,214,130,0.2)', 18);
    line(ctx, d, 'rgba(255,236,180,0.5)', 6);
    line(ctx, d, 'rgba(255,252,236,0.96)', 1.8);
    glow(ctx, 668, 258, 42, [[0, 'rgba(255,244,206,0.9)'], [1, 'rgba(255,200,120,0)']]);
    glow(ctx, 1100, 344, 48, [[0, 'rgba(255,244,206,0.8)'], [1, 'rgba(255,200,120,0)']]);
  }
  for (let i = 0; i < 16; i++) {
    const life = (t * 0.1 + rng()) % 1;
    ellipse(ctx, 520 + rng() * 240 + Math.sin(t + i) * 6, 60 + life * 330, 0.9 + rng() * 1.6, 0.9 + rng() * 1.6, `rgba(255,238,194,${0.12 + rng() * 0.26})`);
  }
}

// ---------------------------------------------------------------- the climax

function paintFinalePlate(c, rng) {
  vgrad(c, 0, 0, W, 260, [[0, '#050a1c'], [0.4, '#0e2242'], [0.75, '#1d4a5e'], [1, '#3a7a78']]);
  for (let i = 0; i < 60; i++) {
    c.fillStyle = `rgba(226,240,255,${0.14 + rng() * 0.6})`;
    c.fillRect(rng() * W, rng() * 170, 1.5, 1.5);
  }
  glow(c, 1080, 88, 180, [[0, 'rgba(214,240,236,0.4)'], [0.3, 'rgba(150,214,216,0.12)'], [1, 'rgba(0,0,0,0)']]);
  crescent(c, 1080, 88, 32, 'rgba(246,252,242,0.97)');
  for (let i = 0; i < 7; i++) {
    const x = rng() * W;
    const y = 60 + rng() * 110;
    const rx = 140 + rng() * 200;
    const ry = 14 + rng() * 20;
    ellipse(c, x, y, rx, ry, `rgba(10,26,44,${0.3 + rng() * 0.25})`);
    ellipse(c, x - rx * 0.15, y - ry * 0.5, rx * 0.7, ry * 0.45, `rgba(255,226,170,${0.05 + rng() * 0.07})`);
  }
  paint(c, 'M0 250 V208 Q160 186 330 206 Q520 226 700 204 Q900 186 1080 208 Q1200 220 1280 200 V250 Z', '#071420');
  for (let i = 0; i < 12; i++) glow(c, 560 + i * 60 + rng() * 30, 216 + rng() * 18, 10, [[0, 'rgba(255,214,150,0.85)'], [1, 'rgba(255,160,60,0)']]);
  ashlar(c, 0, 236, W, GY - 236, rng, { stain: 84 });
  rect(c, 0, 236, W, 5, 'rgba(150,186,190,0.45)');
  for (let i = 0; i < 5; i++) {
    const x = 620 + i * 96;
    paint(c, `M${x} 360 V316 Q${x + 18} 296 ${x + 36} 316 V360 Z`, '#0a1418');
    glow(c, x + 18, 342, 34, [[0, 'rgba(255,206,130,0.5)'], [1, 'rgba(255,160,70,0)']]);
    rect(c, x + 6, 326, 24, 28, lin(c, x + 6, 326, x + 30, 354, [[0, '#fff0c4'], [1, '#d8873a']]), 2);
    line(c, `M${x + 18} 326 V354 M${x + 6} 340 H${x + 30}`, '#1a120a', 1.6);
  }
  // the tower with its shutters thrown wide and the bell bare to the night
  ashlar(c, 440, 112, 130, 128, rng, { bw: 32, bh: 18, tint: [42, 60, 68] });
  paint(c, 'M470 198 V134 Q505 104 540 134 V198 Z', '#1a1206');
  for (const s of [-1, 1]) paint(c, `M${505 + s * 34} 132 L${505 + s * 80} 114 V204 L${505 + s * 34} 196 Z`, 'rgba(52,72,78,0.96)');
  rect(c, 426, 104, 158, 9, 'rgba(80,108,114,0.95)');
  const roof = 'M426 106 L505 56 L584 106 Z';
  paint(c, roof, lin(c, 426, 56, 584, 106, [[0, '#8ad8bc'], [0.5, '#2f7a6c'], [1, '#12332f']]));
  patina(c, roof, rng, 36, [426, 56, 158, 50]);
  flagstones(c, GY, WL, 640, { stops: [[0, '#2e3e46'], [1, '#121c22']] });
  // the gate housing, the storm-gate hauled high on two taut chains, the channel beneath it
  ashlar(c, 52, 226, 284, GY - 226, rng, { tint: [34, 50, 58], bw: 44, bh: 24 });
  paint(c, 'M86 438 V268 Q200 218 314 268 V438 Z', '#061018');
  line(c, 'M86 438 V268 Q200 218 314 268 V438', 'rgba(150,186,190,0.55)', 8);
  paint(c, 'M92 420 H308 L380 472 H20 Z', 'rgba(22,72,88,0.92)');
  for (let i = 0; i < 2; i++) {
    const x = 90 + i * 116;
    rect(c, x, 228, 104, 62, lin(c, x, 0, x + 104, 0, [[0, '#2c4044'], [0.5, '#18282c'], [1, '#0c1619']]));
    for (let b = 0; b < 5; b++) line(c, `M${x + 10 + b * 21} 230 V288`, 'rgba(130,170,170,0.3)', 2);
    chain(c, x + 8, 232, x + 8, 262, 0, '#101c20', 4);
    chain(c, x + 96, 232, x + 96, 262, 0, '#101c20', 4);
  }
  harbourWater(c, rng, [[0, '#1a4c5a'], [0.3, '#0e2e3c'], [1, '#040f18']]);
  vignette(c, 640, 330, 260, 900, 0.6);
}

function finaleBell(ctx, t) {
  glow(ctx, 505, 150, 230 + Math.sin(t * 3) * 14, [[0, 'rgba(255,236,170,0.7)'], [0.35, 'rgba(255,190,96,0.26)'], [0.7, 'rgba(255,160,60,0.08)'], [1, 'rgba(255,160,60,0)']]);
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.42 + i * 0.25) % 1;
    ctx.beginPath();
    ctx.ellipse(505, 156, 60 + ph * 620, 34 + ph * 270, 0, 0, TAU);
    ctx.strokeStyle = `rgba(255,238,190,${0.34 * (1 - ph)})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(505, 122);
  ctx.rotate(Math.sin(t * 1.5) * 0.22);
  bell(ctx, 0, 0, 62, 58, { lit: 1, pat: 10 });
  ctx.restore();
  for (let i = 0; i < 26; i++) {
    const ph = (t * 0.16 + i * 0.137) % 1;
    ctx.fillStyle = `rgba(255,${210 + ((i * 7) % 40)},140,${0.8 * (1 - ph)})`;
    ctx.fillRect(505 + Math.sin(i * 2.3) * 60 + ph * (i % 2 ? 420 : -380), 136 - ph * 60 + Math.cos(i) * 40, 2, 2);
  }
}

function finaleBoats(ctx, t) {
  const order = [0, 1, 2, 3, 4, 5].sort((a, b) => ((t * 0.055 + a / 6) % 1) - ((t * 0.055 + b / 6) % 1));
  for (const i of order) {
    const p = (t * 0.055 + i / 6) % 1;
    const s = 0.3 + p * 0.9;
    ctx.save();
    // the whole fleet keeps to the open channel: no hull ever reaches the plaque's top edge
    ctx.translate(200 + Math.pow(p, 1.5) * 700, 446 + Math.pow(p, 1.25) * 84 + Math.sin(t * 2 + i) * 2 * s);
    ctx.scale(s, s);
    // the lantern's trail on the water reaches well down into the foreground
    for (let k = 0; k < 22; k++) {
      ctx.fillStyle = `rgba(255,206,130,${(0.3 - k * 0.013) * (1 - p * 0.3)})`;
      ctx.fillRect(-26 + Math.sin(t * 3 + k * 1.3 + i) * (5 + k * 0.5), 22 + k * 13, 52 - k * 1.6, 3);
    }
    paint(ctx, 'M-46 0 Q-40 20 0 22 Q40 20 50 -4 L40 -6 Q0 6 -40 -6 Z', lin(ctx, -46, 0, 50, 0, [[0, '#3a2414'], [0.5, '#6a4526'], [1, '#24140a']]));
    line(ctx, 'M-40 -6 Q0 6 40 -6', 'rgba(255,220,170,0.5)', 1.6);
    line(ctx, 'M34 -6 V-34', '#1a0f08', 3);
    paint(ctx, 'M-16 -8 L-8 -32 L4 -8 Z', 'rgba(232,222,198,0.55)');
    glow(ctx, 34, -36, 46, [[0, 'rgba(255,236,180,0.95)'], [0.3, 'rgba(255,180,90,0.45)'], [1, 'rgba(255,140,50,0)']]);
    ellipse(ctx, 34, -36, 5, 6, '#fff3cc');
    ctx.restore();
  }
}

function finaleWater(ctx, t) {
  for (let i = 0; i < 46; i++) {
    const y = WL + 10 + i * 7;
    const w = 130 + i * 16;
    ctx.fillStyle = `rgba(255,214,140,${(0.05 + 0.04 * Math.sin(t * 2 + i)) * (1 - i / 80)})`;
    ctx.fillRect(200 + Math.sin(t * 0.9 + i * 1.7) * 90 - w / 2 + i * 13, y, w, 2.4);
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = `rgba(150,220,225,${0.03 + 0.02 * Math.sin(t * 1.3 + i * 2)})`;
    ctx.fillRect(((i * 173 + t * 22) % (W + 300)) - 150, 708 + ((i * 37) % 86), 120 + ((i * 29) % 90), 1.6);
  }
}
// ---------------------------------------------------------------- tables

const ROOMS = { courtyard: paintCourtyard, foundry: paintFoundry, observatory: paintObservatory };
const STATE = { courtyard: stateCourtyard, foundry: stateFoundry, observatory: stateObservatory };
const AMBIENT = { courtyard: ambientCourtyard, foundry: ambientFoundry, observatory: ambientObservatory };
