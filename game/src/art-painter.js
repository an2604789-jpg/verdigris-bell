// art-painter.js — the three painted rooms. Each background is drawn once into an offscreen
// canvas and reused, so stonework, bronze and starlight cost one frame each; the water, fire,
// starlight and dust that move are painted fresh on top. A seeded generator keeps every speck
// deterministic, so two runs of the same scene match to the pixel.

const W = 1280;
const H = 696;
const GY = 420; // where the flagstones meet the wall
const WL = 472; // the waterline in front of them

export function makeRng(seed) {
  let a = (seed | 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const vgrad = (ctx, x, y, w, h, stops) => {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
};

const lin = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
};

const radial = (ctx, x, y, r, stops) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const box = (ctx, x, y, w, h, fill, r = 0) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
};

const path2 = (ctx, pts, fill) => {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
};

// ---------------------------------------------------------------- shared shapes

function stoneWall(ctx, x, y, w, h, rng, dark = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  vgrad(ctx, x, y, w, h, [[0, `rgba(38,54,64,${dark})`], [0.6, `rgba(26,38,46,${dark})`], [1, `rgba(14,21,27,${dark})`]]);
  for (let row = 0, yy = y; yy < y + h; row++, yy += 26) {
    for (let xx = x - 46 + (row % 2) * 23; xx < x + w; xx += 46) {
      ctx.fillStyle = `rgba(196,224,228,${0.02 + rng() * 0.05})`;
      ctx.fillRect(xx + 1.5, yy + 1.5, 43, 23);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(xx, yy + 25, 46, 1.6);
    }
  }
  ctx.restore();
}

/** A bell: straight crown, swelling shoulder, flared lip. */
function bellPath(ctx, cx, top, w, h) {
  const k = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx - k * 0.5, top);
  ctx.bezierCurveTo(cx - k * 0.58, top + h * 0.44, cx - k * 0.96, top + h * 0.72, cx - k, top + h * 0.92);
  ctx.quadraticCurveTo(cx, top + h * 1.03, cx + k, top + h * 0.92);
  ctx.bezierCurveTo(cx + k * 0.96, top + h * 0.72, cx + k * 0.58, top + h * 0.44, cx + k * 0.5, top);
  ctx.closePath();
}

/** A bronze bell with its patina gradient and lip line. */
function bellBody(ctx, cx, top, w, h, rimColour) {
  ctx.fillStyle = lin(ctx, cx - w / 2, top, cx + w / 2, top + h, [[0, '#57a08a'], [0.5, '#316c60'], [1, '#123430']]);
  bellPath(ctx, cx, top, w, h);
  ctx.fill();
  ctx.strokeStyle = rimColour;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(18,42,40,0.92)';
  ctx.beginPath();
  ctx.ellipse(cx, top + h * 0.99, w * 0.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(143,214,189,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bronzeWheel(ctx, cx, cy, r, rng) {
  ctx.fillStyle = lin(ctx, cx - r, cy - r, cx + r, cy + r, [[0, '#74b6a2'], [0.45, '#3d7d72'], [1, '#1b3b3e']]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9ce4c8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(22,54,54,0.92)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ctx.strokeStyle = 'rgba(168,236,214,0.62)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.16);
    ctx.lineTo(cx + Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.96);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a5c56';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c4f0dc';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.95;
    ctx.fillStyle = `rgba(190,246,222,${0.06 + rng() * 0.12})`;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function lanternPool(ctx, x, y, rx, ry, strength = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(255,208,146,${strength})`);
  g.addColorStop(0.5, `rgba(230,150,70,${strength * 0.35})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A stone stair, lit from one end. */
function stair(ctx, x, y, w, h, cool = false) {
  box(ctx, x, y, w, h, 'rgba(12,16,22,0.94)');
  for (let i = 0; i < 9; i++) {
    const inset = i * 3;
    const yy = y + 14 + i * ((h - 20) / 9);
    ctx.fillStyle = cool ? `rgba(${44 + i * 6},${44 + i * 4},${64 + i * 6},0.96)` : `rgba(${42 + i * 6},${60 + i * 5},${64 + i * 4},0.96)`;
    ctx.fillRect(x + 2 + inset, yy, w - 4 - inset, (h - 20) / 9 - 4);
    ctx.fillStyle = 'rgba(255,214,150,0.08)';
    ctx.fillRect(x + 2 + inset, yy, w - 4 - inset, 2.5);
  }
}

const vignette = (ctx, cx, cy, r0, r1, alpha) => {
  const g = ctx.createRadialGradient(cx, cy, r0, cx, cy + 20, r1);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(2,6,9,${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
};

// ---------------------------------------------------------------- the courtyard

function paintCourtyard(ctx, rng) {
  vgrad(ctx, 0, 0, W, 300, [[0, '#050d14'], [0.4, '#0b2331'], [0.75, '#16424a'], [1, '#20595a']]);
  for (let i = 0; i < 40; i++) box(ctx, rng() * W, rng() * 190, 1.5, 1.5, `rgba(224,242,246,${0.14 + rng() * 0.5})`);
  radial(ctx, 1010, 88, 84, [[0, 'rgba(226,240,225,0.55)'], [0.4, 'rgba(180,220,215,0.16)'], [1, 'rgba(0,0,0,0)']]);
  box(ctx, 991, 69, 38, 38, 'rgba(232,244,232,0.85)', 19);
  box(ctx, 990, 66, 34, 34, 'rgba(11,35,49,0.9)', 17);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = `rgba(26,55,68,${0.35 + rng() * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(rng() * W, 120 + rng() * 110, 90 + rng() * 170, 14 + rng() * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(0, 300);
  for (let x = 0; x <= W; x += 26) ctx.lineTo(x, 254 + Math.sin(x * 0.021 + 1.4) * 14 + Math.sin(x * 0.006) * 10);
  ctx.lineTo(W, 300);
  ctx.closePath();
  ctx.fillStyle = '#08161d';
  ctx.fill();
  box(ctx, 452, 126, 106, 176, '#0a1b22');
  path2(ctx, [444, 130, 505, 88, 566, 130], '#0a1b22');
  ctx.fillStyle = '#04090d';
  ctx.beginPath();
  ctx.moveTo(478, 218);
  ctx.lineTo(478, 172);
  ctx.quadraticCurveTo(505, 148, 532, 172);
  ctx.lineTo(532, 218);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(126,222,196,0.6)';
  bellPath(ctx, 505, 178, 34, 32);
  ctx.fill();
  box(ctx, 494, 236, 22, 28, 'rgba(255,190,110,0.35)', 4);
  for (let i = 0; i < 4; i++) {
    const x = 660 + i * 120 + rng() * 20;
    const top = 190 + rng() * 44;
    ctx.strokeStyle = 'rgba(6,14,19,0.92)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, 300);
    ctx.stroke();
  }

  // the abbey wall, its courses and pilasters
  stoneWall(ctx, 0, 236, W, GY - 236, rng);
  ctx.fillStyle = 'rgba(96,124,132,0.4)';
  ctx.fillRect(0, 300, W, 5);
  ctx.fillRect(0, 372, W, 4);
  for (const px of [340, 596, 1090]) {
    box(ctx, px, 236, 22, GY - 236, 'rgba(12,20,26,0.6)');
    box(ctx, px, 236, 4, GY - 236, 'rgba(126,156,166,0.14)');
  }

  // the archway through to the foundry: a lit threshold with warm depth beyond it
  const ax = 604;
  const aw = 190;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ax, GY + 26);
  ctx.lineTo(ax, 292);
  ctx.quadraticCurveTo(ax + aw / 2, 184, ax + aw, 292);
  ctx.lineTo(ax + aw, GY + 26);
  ctx.closePath();
  ctx.fillStyle = '#050b0f';
  ctx.fill();
  ctx.clip();
  vgrad(ctx, ax, 196, aw, GY - 176, [[0, 'rgba(38,16,6,0.96)'], [0.45, 'rgba(128,62,22,0.88)'], [0.8, 'rgba(196,104,38,0.62)'], [1, 'rgba(120,52,18,0.42)']]);
  radial(ctx, ax + 62, GY - 8, 74, [[0, 'rgba(255,196,120,0.78)'], [1, 'rgba(200,80,20,0)']]);
  box(ctx, ax + 24, 246, 26, GY - 246, 'rgba(10,10,12,0.66)');
  box(ctx, ax + aw - 52, 258, 22, GY - 258, 'rgba(10,10,12,0.66)');
  box(ctx, ax + 8, GY - 4, aw - 16, 32, 'rgba(12,10,10,0.55)');
  box(ctx, ax + 8, GY - 6, aw - 16, 4, 'rgba(255,180,96,0.18)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(138,168,176,0.6)';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(ax - 7, GY + 20);
  ctx.lineTo(ax - 7, 292);
  ctx.quadraticCurveTo(ax + aw / 2, 176, ax + aw + 7, 292);
  ctx.lineTo(ax + aw + 7, GY + 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(18,28,34,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Hesper's ledger on its plinth
  stoneWall(ctx, 396, 286, 170, 140, rng, 0.92);
  box(ctx, 392, 282, 178, 10, 'rgba(14,22,28,0.92)');
  ctx.save();
  ctx.translate(480, 306);
  ctx.rotate(-0.06);
  box(ctx, -70, -6, 140, 62, 'rgba(236,226,198,0.96)', 4);
  ctx.strokeStyle = 'rgba(128,106,68,0.9)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-58, 8 + i * 8);
    ctx.lineTo(-58 + (i === 2 ? 96 : 62 + ((i * 13) % 40)), 8 + i * 8);
    ctx.stroke();
  }
  box(ctx, -58, 24, 84, 2.2, 'rgba(168,66,54,0.95)');
  ctx.restore();

  // the storm-gate: stone frame, verdigris wheel, weed under the waterline
  stoneWall(ctx, 24, 236, 326, GY - 236, rng, 1.1);
  box(ctx, 52, 258, 272, GY - 254, 'rgba(8,14,18,0.94)', 6);
  ctx.strokeStyle = 'rgba(126,168,172,0.45)';
  ctx.lineWidth = 9;
  ctx.stroke();
  for (let i = 0; i < 2; i++) {
    box(ctx, 62 + i * 132, 292, 126, GY - 292, i === 0 ? 'rgba(32,54,54,0.96)' : 'rgba(26,46,47,0.96)');
    ctx.strokeStyle = 'rgba(96,148,138,0.32)';
    ctx.lineWidth = 2;
    for (let b = 0; b < 3; b++) ctx.strokeRect(66 + i * 132, 298 + b * 38, 118, 34);
    ctx.fillStyle = 'rgba(48,100,84,0.34)';
    ctx.beginPath();
    ctx.ellipse(126 + i * 132, GY - 2, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  bronzeWheel(ctx, 200, 330, 88, rng);
  lanternPool(ctx, 200, 246, 78, 50, 0.28);

  // the brazier beside Ivo
  radial(ctx, 1076, GY - 6, 190, [[0, 'rgba(255,170,80,0.32)'], [0.5, 'rgba(200,90,30,0.13)'], [1, 'rgba(0,0,0,0)']]);
  path2(ctx, [1046, GY - 22, 1106, GY - 22, 1098, GY + 18, 1054, GY + 18], 'rgba(26,20,18,0.96)');
  ctx.strokeStyle = 'rgba(132,104,64,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1050, GY - 18);
  ctx.lineTo(1102, GY - 18);
  ctx.stroke();
  radial(ctx, 1076, GY - 28, 46, [[0, 'rgba(255,240,196,0.98)'], [0.4, 'rgba(255,152,62,0.7)'], [1, 'rgba(180,60,10,0)']]);

  // the quay terrace, then the flooded foreground and what it reflects
  vgrad(ctx, 0, GY, W, WL - GY, [[0, '#22303a'], [1, '#101a21']]);
  box(ctx, 0, GY, W, 2, 'rgba(170,206,206,0.12)');
  ctx.strokeStyle = 'rgba(8,14,18,0.6)';
  ctx.lineWidth = 1.5;
  for (let x = -40; x < W + 60; x += 58) {
    ctx.beginPath();
    ctx.moveTo(x, GY);
    ctx.lineTo(x - 24, WL);
    ctx.stroke();
  }
  vgrad(ctx, 0, WL, W, H - WL, [[0, '#123a45'], [0.35, '#0d2b36'], [1, '#05121a']]);
  const reflect = (x, width, colour) => {
    const g = ctx.createLinearGradient(x, WL, x, H);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - width / 2, WL, width, H - WL);
  };
  reflect(699, 130, 'rgba(255,170,90,0.34)');
  reflect(1076, 70, 'rgba(255,170,80,0.36)');
  reflect(200, 74, 'rgba(200,240,220,0.16)');
  reflect(1010, 90, 'rgba(210,235,225,0.12)');
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 44; i++) {
    ctx.strokeStyle = `rgba(150,220,215,${0.03 + rng() * 0.06})`;
    const x = rng() * W;
    const y = WL + 10 + Math.pow(rng(), 0.6) * (H - WL - 12);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 20 + rng() * 150, y);
    ctx.stroke();
  }

  // the iron drain grate, half sunk, out to the right of the dialogue box
  box(ctx, 920, 500, 180, 120, 'rgba(6,10,13,0.94)', 6);
  ctx.strokeStyle = 'rgba(134,96,58,0.9)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(104,72,44,0.95)';
  ctx.lineWidth = 7;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(934 + i * 28, 508);
    ctx.lineTo(934 + i * 28, 612);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(924, 560);
  ctx.lineTo(1096, 560);
  ctx.stroke();
  box(ctx, 920, 578, 180, 42, 'rgba(6,20,26,0.6)');
  vignette(ctx, W / 2, 320, 220, 880, 0.74);
}

// ---------------------------------------------------------------- the foundry

function paintFoundry(ctx, rng) {
  vgrad(ctx, 0, 0, W, 260, [[0, '#080a0c'], [0.55, '#121a1c'], [1, '#20302f']]);
  ctx.strokeStyle = 'rgba(126,64,26,0.34)';
  ctx.lineWidth = 16;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-80 + i * 400, -20);
    ctx.quadraticCurveTo(120 + i * 400, 220, 320 + i * 400, -20);
    ctx.stroke();
  }
  stoneWall(ctx, 0, 236, W, GY - 236, rng, 0.88);

  // the furnace: brick arch, white-hot mouth, the light it throws
  radial(ctx, 250, 360, 330, [[0, 'rgba(255,150,60,0.34)'], [0.55, 'rgba(190,80,24,0.14)'], [1, 'rgba(0,0,0,0)']]);
  stoneWall(ctx, 92, 210, 340, GY - 210, rng, 1.15);
  ctx.fillStyle = 'rgba(52,28,20,0.96)';
  ctx.beginPath();
  ctx.moveTo(130, GY);
  ctx.lineTo(130, 304);
  ctx.quadraticCurveTo(250, 220, 396, 304);
  ctx.lineTo(396, GY);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(150, GY);
  ctx.lineTo(150, 314);
  ctx.quadraticCurveTo(262, 240, 376, 314);
  ctx.lineTo(376, GY);
  ctx.closePath();
  ctx.clip();
  radial(ctx, 262, GY - 24, 150, [[0, 'rgba(255,248,220,0.98)'], [0.28, 'rgba(255,198,100,0.94)'], [0.62, 'rgba(226,112,34,0.8)'], [1, 'rgba(86,28,8,0.88)']]);
  for (let i = 0; i < 4; i++) box(ctx, 196 + i * 34, GY - 62, 14, 56, 'rgba(40,16,6,0.7)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(158,96,54,0.6)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(140, GY);
  ctx.lineTo(140, 304);
  ctx.quadraticCurveTo(262, 226, 384, 304);
  ctx.lineTo(384, GY);
  ctx.stroke();

  // the storm shutter frame and the great bell behind it, symmetric about the bell's own crown
  box(ctx, 548, 72, 184, 178, 'rgba(10,16,18,0.96)', 8);
  ctx.strokeStyle = 'rgba(96,126,130,0.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(86,116,122,0.55)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(556, 88 + i * 24);
    ctx.lineTo(724, 88 + i * 24);
    ctx.stroke();
  }
  bellBody(ctx, 640, 88, 170, 148, 'rgba(143,214,189,0.6)');
  for (let i = 0; i < 20; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * 64;
    ctx.fillStyle = `rgba(178,240,210,${0.05 + rng() * 0.1})`;
    ctx.beginPath();
    ctx.arc(640 + Math.cos(a) * d, 140 + Math.sin(a) * d * 0.9, 1 + rng() * 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // the workbench and its locked drawer
  box(ctx, 854, 330, 186, GY - 330, 'rgba(48,34,24,0.97)');
  box(ctx, 846, 316, 202, 18, 'rgba(74,52,34,0.97)', 3);
  ctx.strokeStyle = 'rgba(158,118,70,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(854.5, 330.5, 185, GY - 332);
  box(ctx, 862, 348, 180, 92, 'rgba(60,42,28,0.99)', 2);
  ctx.strokeStyle = 'rgba(24,16,12,0.95)';
  ctx.lineWidth = 3;
  ctx.strokeRect(865, 351, 174, 86);
  box(ctx, 944.5, 386, 15, 15, 'rgba(240,206,132,0.92)', 8);
  box(ctx, 951, 394, 3, 9, 'rgba(40,28,18,0.96)');
  lanternPool(ctx, 952, 300, 126, 92, 0.22);

  // the cooling brine trough
  box(ctx, 430, 372, 200, 74, 'rgba(32,42,44,0.97)', 6);
  ctx.strokeStyle = 'rgba(118,154,154,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  vgrad(ctx, 438, 382, 184, 54, [[0, '#22565a'], [1, '#0a2228']]);
  lanternPool(ctx, 528, 406, 92, 26, 0.2);

  // the cracked resonator bell on its stand
  box(ctx, 1080, 380, 22, 62, 'rgba(46,34,24,0.96)');
  box(ctx, 1022, GY, 140, 12, 'rgba(46,34,24,0.96)');
  bellBody(ctx, 1090, 262, 132, 130, 'rgba(143,214,189,0.55)');
  ctx.strokeStyle = 'rgba(8,16,18,0.96)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(1082, 268);
  ctx.lineTo(1090, 306);
  ctx.lineTo(1078, 334);
  ctx.lineTo(1098, 362);
  ctx.lineTo(1086, 388);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224,255,242,0.4)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  stair(ctx, 1174, 174, 92, GY - 174);

  // the arch back to the courtyard, cool night through it
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(20, GY);
  ctx.lineTo(20, 286);
  ctx.quadraticCurveTo(75, 196, 130, 286);
  ctx.lineTo(130, GY);
  ctx.closePath();
  ctx.fillStyle = '#040a10';
  ctx.fill();
  ctx.clip();
  vgrad(ctx, 20, 210, 110, GY - 210, [[0, 'rgba(64,126,146,0.4)'], [1, 'rgba(16,48,62,0.8)']]);
  ctx.restore();
  ctx.strokeStyle = 'rgba(126,146,154,0.5)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(21, GY);
  ctx.lineTo(21, 286);
  ctx.quadraticCurveTo(75, 188, 130, 286);
  ctx.lineTo(130, GY);
  ctx.stroke();

  // the casting floor
  vgrad(ctx, 0, GY, W, WL - GY, [[0, '#2c2a22'], [1, '#141512']]);
  ctx.fillStyle = 'rgba(255,170,80,0.12)';
  ctx.beginPath();
  ctx.ellipse(262, GY + 12, 200, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,10,10,0.55)';
  ctx.lineWidth = 1.5;
  for (let x = -40; x < W + 60; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, GY);
    ctx.lineTo(x - 22, WL);
    ctx.stroke();
  }
  vgrad(ctx, 0, WL, W, H - WL, [[0, 'rgba(16,18,16,0.92)'], [1, 'rgba(4,6,6,1)']]);
  vignette(ctx, 360, 380, 200, 900, 0.8);
}

// ---------------------------------------------------------------- the observatory

function paintObservatory(ctx, rng) {
  vgrad(ctx, 0, 0, W, 330, [[0, '#05040e'], [0.45, '#0d1030'], [0.8, '#1b2358'], [1, '#101a34']]);
  for (let i = 0; i < 90; i++) {
    const x = rng() * W;
    const y = rng() * 300;
    const r = rng();
    ctx.fillStyle = `rgba(${204 + r * 50},${214 + r * 40},255,${0.14 + rng() * 0.7})`;
    ctx.beginPath();
    ctx.arc(x, y, r > 0.94 ? 1.9 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    ctx.strokeStyle = 'rgba(204,174,114,0.3)';
    ctx.lineWidth = i % 5 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(640, 640);
    ctx.lineTo(640 + Math.cos(a) * 860, 640 + Math.sin(a) * 860);
    ctx.stroke();
  }
  for (let i = 1; i <= 3; i++) {
    ctx.strokeStyle = `rgba(204,174,114,${0.24 - i * 0.05})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 640, 150 * i, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  path2(ctx, [860, 0, 1280, 0, 1280, 190, 860, 88], 'rgba(12,14,26,0.94)');

  // the wall ring, with its brass instrument shelf
  stoneWall(ctx, 0, 296, W, GY - 296, rng, 0.86);
  box(ctx, 0, 296, W, 4, 'rgba(204,174,114,0.2)');
  box(ctx, 150, 322, 120, 8, 'rgba(52,40,26,0.95)');
  for (let i = 0; i < 3; i++) box(ctx, 160 + i * 34, 296, 12, 24, 'rgba(204,168,96,0.6)', 2);

  // the golden beam through the open pane
  path2(ctx, [700, 56, 762, 56, 700, GY, 556, GY], lin(ctx, 700, 56, 640, GY, [[0, 'rgba(255,228,164,0.4)'], [0.6, 'rgba(255,206,132,0.16)'], [1, 'rgba(255,200,120,0.04)']]));

  // the astrolabe dial
  box(ctx, 496, 356, 228, 64, 'rgba(32,28,22,0.97)', 6);
  ctx.strokeStyle = 'rgba(166,132,74,0.5)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = lin(ctx, 500, 220, 720, 420, [[0, '#f0d086'], [0.55, '#ab7e30'], [1, '#5c3d14']]);
  ctx.beginPath();
  ctx.ellipse(610, 316, 116, 104, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,238,190,0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    ctx.strokeStyle = long ? 'rgba(42,28,10,0.95)' : 'rgba(42,28,10,0.5)';
    ctx.lineWidth = long ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(610 + Math.cos(a) * 96, 316 + Math.sin(a) * 88);
    ctx.lineTo(610 + Math.cos(a) * (long ? 70 : 80), 316 + Math.sin(a) * (long ? 64 : 73));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(62,42,16,0.8)';
  ctx.lineWidth = 2;
  for (const [rx, ry] of [[62, 56], [30, 27]]) {
    ctx.beginPath();
    ctx.ellipse(610, 316, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(42,32,20,0.98)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(610, 316);
  ctx.lineTo(676, 274);
  ctx.stroke();
  box(ctx, 602.5, 308.5, 15, 15, '#3c2c16', 8);
  radial(ctx, 566, 288, 92, [[0, 'rgba(255,230,176,0.18)'], [1, 'rgba(0,0,0,0)']]);

  // the tidal orrery
  box(ctx, 212, 356, 150, 64, 'rgba(30,26,22,0.97)', 6);
  ctx.strokeStyle = 'rgba(166,132,74,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(208,168,96,0.85)';
  ctx.lineWidth = 4;
  for (const [rx, ry, rot] of [[86, 40, -0.4], [72, 62, 0.5], [58, 30, 0.1]]) {
    ctx.beginPath();
    ctx.ellipse(288, 316, rx, ry, rot, 0, Math.PI * 2);
    ctx.stroke();
  }
  radial(ctx, 288, 316, 30, [[0, 'rgba(198,226,255,0.95)'], [0.5, 'rgba(124,166,236,0.55)'], [1, 'rgba(40,60,120,0)']]);
  box(ctx, 280, 318, 16, 44, 'rgba(30,26,22,0.96)');

  // the star-glass pedestal and its prism
  box(ctx, 866, 360, 132, 60, 'rgba(30,26,22,0.97)', 6);
  ctx.strokeStyle = 'rgba(166,132,74,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(216,186,116,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(890, 360);
  ctx.quadraticCurveTo(932, 326, 974, 360);
  ctx.moveTo(890, 360);
  ctx.lineTo(974, 360);
  ctx.stroke();
  path2(ctx, [932, 306, 956, 348, 908, 348], 'rgba(180,208,255,0.5)');
  ctx.strokeStyle = 'rgba(216,234,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  radial(ctx, 932, 326, 64, [[0, 'rgba(198,222,255,0.45)'], [1, 'rgba(80,110,200,0)']]);

  // the storm shutter hood, framed over its housing, and the winch below it
  box(ctx, 1036, 174, 128, 74, 'rgba(18,22,28,0.96)', 6);
  ctx.strokeStyle = 'rgba(126,146,156,0.42)';
  ctx.lineWidth = 3;
  ctx.stroke();
  box(ctx, 1040, 244, 120, GY - 244, 'rgba(18,22,28,0.97)', 8);
  ctx.strokeStyle = 'rgba(126,146,156,0.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 4; i++) box(ctx, 1042, 182 + i * 14, 116, 9, `rgba(${48 + i * 6},${56 + i * 6},${62 + i * 6},0.96)`, 2);
  ctx.strokeStyle = 'rgba(158,178,186,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(1100, 340, 38, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(1100, 340);
    ctx.lineTo(1100 + Math.cos(a) * 38, 340 + Math.sin(a) * 38);
    ctx.stroke();
  }
  box(ctx, 1091, 331, 18, 18, 'rgba(78,92,100,0.98)', 9);

  stair(ctx, 1174, 174, 92, GY - 174, true);

  // the brass-inlaid floor
  vgrad(ctx, 0, GY, W, WL - GY, [[0, '#262c38'], [1, '#12161f']]);
  ctx.strokeStyle = 'rgba(204,174,114,0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(640, GY + 18, 170, 16, 0, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(8,10,16,0.6)';
  ctx.lineWidth = 1.5;
  for (let x = -40; x < W + 60; x += 62) {
    ctx.beginPath();
    ctx.moveTo(x, GY);
    ctx.lineTo(x - 20, WL);
    ctx.stroke();
  }
  vgrad(ctx, 0, WL, W, H - WL, [[0, 'rgba(14,16,24,0.92)'], [1, 'rgba(4,5,10,1)']]);
  vignette(ctx, 640, 320, 240, 920, 0.78);
}

// ---------------------------------------------------------------- cache and public surface

const PAINTERS = { courtyard: paintCourtyard, foundry: paintFoundry, observatory: paintObservatory };
const cache = new Map();

/** The painted room, drawn once per scene and seed, then blitted. */
export function paintBackground(ctx, sceneId, seed) {
  const key = `${sceneId}:${seed}`;
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    (PAINTERS[sceneId] ?? paintCourtyard)(canvas.getContext('2d'), makeRng(seed * 2654435761));
    cache.set(key, canvas);
  }
  ctx.drawImage(canvas, 0, 0);
  return canvas;
}

/** Everything in the room that moves: water, fire, starlight, the beam and the dust. */
export function paintAmbient(ctx, sceneId, t, seed) {
  const rng = makeRng(seed * 97 + 13);
  if (sceneId === 'courtyard') {
    for (let i = 0; i < 3; i++) {
      const wob = Math.sin(t * 1.3 + i * 2) * 5;
      ctx.fillStyle = `rgba(255,180,100,${0.06 + 0.02 * Math.sin(t * 2 + i)})`;
      ctx.fillRect([200, 699, 1076][i] - 30 + wob, WL + 10, 60, 170);
    }
    ctx.strokeStyle = 'rgba(160,230,225,0.12)';
    for (let i = 0; i < 12; i++) {
      const x = 60 + rng() * 1160;
      const y = WL + 16 + rng() * 150;
      const phase = (t * 0.5 + rng()) % 1;
      ctx.globalAlpha = 0.5 * (1 - phase);
      ctx.beginPath();
      ctx.ellipse(x, y, 10 + phase * 44, 2 + phase * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const f = Math.sin(t * 6 + i * 1.7) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(255,${144 + f * 90},${64 + f * 60},${0.4 + f * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(1062 + i * 3.4, GY - 28 - f * 10, 3 + f * 3, 6 + f * 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    radial(ctx, 1076, GY - 30, 92 + Math.sin(t * 3) * 8, [[0, 'rgba(255,190,110,0.22)'], [1, 'rgba(0,0,0,0)']]);
  } else if (sceneId === 'foundry') {
    const flick = 0.82 + Math.sin(t * 7.3) * 0.09 + Math.sin(t * 3.1) * 0.06;
    radial(ctx, 262, GY - 20, 260 * flick, [[0, `rgba(255,210,140,${0.28 * flick})`], [0.5, `rgba(220,110,40,${0.13 * flick})`], [1, 'rgba(0,0,0,0)']]);
    radial(ctx, 262, GY - 20, 120 * flick, [[0, `rgba(255,248,224,${0.24 * flick})`], [1, 'rgba(255,150,60,0)']]);
    for (let i = 0; i < 16; i++) {
      const life = (t * 0.42 + rng()) % 1;
      ctx.fillStyle = `rgba(255,${172 + rng() * 60},94,${(1 - life) * 0.6})`;
      ctx.beginPath();
      ctx.arc(180 + rng() * 190 + Math.sin(life * 7 + i) * 14, GY - life * 300, 1 + (1 - life) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    radial(ctx, 640, 150, 120 + Math.sin(t * 1.4) * 10, [[0, 'rgba(143,214,189,0.15)'], [1, 'rgba(0,0,0,0)']]);
  } else {
    for (let i = 0; i < 48; i++) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.7 + rng()) + i));
      ctx.fillStyle = `rgba(228,238,255,${tw * 0.55})`;
      ctx.beginPath();
      ctx.arc(rng() * W, rng() * 300, 1 + rng() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const wobble = Math.sin(t * 0.9) * 0.04;
    ctx.save();
    ctx.globalAlpha = 0.42 + Math.sin(t * 1.7) * 0.1;
    path2(ctx, [700 + wobble * 60, 56, 762 + wobble * 60, 56, 700, GY, 556, GY], lin(ctx, 700, 56, 640, GY, [[0, 'rgba(255,234,176,0.36)'], [1, 'rgba(255,200,120,0.06)']]));
    ctx.restore();
    for (let i = 0; i < 18; i++) {
      const life = (t * 0.1 + rng()) % 1;
      ctx.fillStyle = `rgba(255,238,194,${0.12 + rng() * 0.26})`;
      ctx.beginPath();
      ctx.arc(576 + rng() * 130 + Math.sin(t + i) * 6, 84 + life * 330, 0.9 + rng() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const glint = Math.abs(Math.sin(t * 1.3));
    radial(ctx, 932, 326, 40 + glint * 30, [[0, `rgba(204,228,255,${0.2 + glint * 0.2})`], [1, 'rgba(80,110,200,0)']]);
  }
}

/** The bell ringing over a lit harbour, painted behind the ending card. */
export function paintFinaleGlow(ctx, t) {
  const pulse = (Math.sin(t * 1.5) * 0.5 + 0.5) * 0.6 + 0.4;
  radial(ctx, 505, 140, 420 * pulse, [[0, `rgba(255,228,156,${0.36 * pulse})`], [0.45, `rgba(255,176,90,${0.17 * pulse})`], [1, 'rgba(0,0,0,0)']]);
  for (let i = 0; i < 4; i++) {
    const phase = (t * 0.42 + i * 0.25) % 1;
    ctx.strokeStyle = `rgba(255,234,184,${0.32 * (1 - phase)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(505, 190, 80 + phase * 620, 40 + phase * 280, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(505, 132);
  ctx.rotate(Math.sin(t * 1.5) * 0.12);
  ctx.fillStyle = lin(ctx, -28, 16, 28, 74, [[0, '#9fe6cc'], [1, '#1e5148']]);
  bellPath(ctx, 0, 16, 54, 56);
  ctx.fill();
  ctx.strokeStyle = 'rgba(236,255,244,0.75)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 9; i++) {
    const lit = Math.max(0, Math.min(1, t * 0.4 - i * 0.12));
    radial(ctx, 60 + i * 138, 300, 60, [[0, `rgba(255,200,124,${0.36 * lit})`], [1, 'rgba(0,0,0,0)']]);
  }
}

export const STAGE_SIZE = { width: W, height: H };
