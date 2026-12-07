// ui-hud.js — every surface the player reads: the slim title bar, the hover rim and illustrated
// cursor with its verb pill, the portrait dialogue card, the satchel tray, the Brass Astrolabe
// close-up, the journal, the hint card, the title and the ending plaque. All canvas; every control
// registers a rectangle hudHit() answers for.

import { CANVAS, DIALOGUE, FONT, INVENTORY, ITEMS, PALETTE as C, SLOTS, TOPBAR } from './config.js';
import { drawItemIcon, drawPortrait } from './art-characters.js';
import { dialogueView } from './dialogue.js';
import { getScene, hotspotFocal } from './scenes.js';
import { ASTROLABE, ASTROLABE_VIEW, astrolabeStatus, hintScene, nextHint, pillText } from './puzzles.js';
import { hasFlag, hasItem } from './state.js';

const TAU = Math.PI * 2;
const regions = [];
const addRegion = (id, r, data = null) => regions.push({ id, x: r.x, y: r.y, w: r.w, h: r.h, data });
const inside = (m, r) => m && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
const at = (cx, cy, r, a) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;

export const resetHud = () => {
  regions.length = 0;
};

/** The topmost control under a stage point, or null. */
export function hudHit(x, y) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

/** The whole HUD for one frame, in the order it stacks. */
export function drawHud(ctx, game) {
  const run = game.run;
  const live = !run.titleOpen && !run.finale && !run.puzzle;
  if (live) drawHotspots(ctx, game);
  drawTopBar(ctx, game);
  if (live) drawDialogue(ctx, game);
  if (!run.finale) drawInventory(ctx, game);
  drawToast(ctx, game);
  if (run.journalOpen) drawJournal(ctx, game);
  if (run.hintOpen) drawHint(ctx, game);
  if (run.inspectItem) drawInspect(ctx, game);
  drawAstrolabeModal(ctx, game);
  if (run.titleOpen) drawTitle(ctx, game);
  drawFinale(ctx, game);
  drawCursor(ctx, game);
}

/** The Brass Astrolabe close-up: the dial, its live readouts, and the hands that turn it. */
export function drawAstrolabeModal(ctx, game) {
  const run = game.run;
  const p = run.puzzle;
  if (p?.id !== 'astrolabe') return;
  const { cx, cy, rOuter, rTide, rPitch, rHub } = ASTROLABE_VIEW;
  const onTide = p.tideAngle === ASTROLABE.tideTarget;
  const onPitch = p.pitchHz === ASTROLABE.hzTarget;
  const markA = (i) => (i / ASTROLABE.tideSteps) * TAU - Math.PI / 2;
  const hzA = (hz) => ((hz - ASTROLABE.hzMin) / (ASTROLABE.hzMax - ASTROLABE.hzMin)) * TAU - Math.PI / 2;
  const brass = (r, light = '#f6dc9c') => lin(ctx, cx - r, cy - r, cx + r, cy + r, [[0, light], [0.5, '#a8762c'], [1, '#3e280c']]);
  ctx.fillStyle = 'rgba(2,5,12,0.66)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  panel(ctx, 290, 92, 700, 570, { top: 'rgba(20,18,14,0.97)', bottom: 'rgba(7,8,10,0.99)', edge: 'rgba(232,197,121,0.75)', radius: 18 });
  text(ctx, 'The Brass Astrolabe', 322, 130, 22, C.brass2, { font: FONT.display, weight: 600 });
  text(ctx, 'Set the tide ring to the drowned quarter and the needle to the bell’s own pitch.', 322, 150, 12, 'rgba(206,216,206,0.74)');
  // the dial: plate, tide ring, harmonic scale, hub
  glow(ctx, cx, cy, rOuter + 40, [[0, 'rgba(255,214,140,0.2)'], [1, 'rgba(255,190,110,0)']]);
  ellipse(ctx, cx, cy, rOuter + 6, '#0a0806');
  ellipse(ctx, cx, cy, rOuter, brass(rOuter));
  ellipse(ctx, cx, cy, rTide - 4, lin(ctx, cx, cy - rTide, cx, cy + rTide, [[0, '#1c2a3c'], [1, '#0a101c']]));
  for (let i = 0; i < ASTROLABE.tideSteps; i++) {
    const a = markA(i);
    const mark = i === ASTROLABE.tideTarget;
    const hot = mark && onTide;
    const [x, y] = at(cx, cy, rTide + 21, a).split(' ');
    if (hot) glow(ctx, +x, +y, 22, [[0, 'rgba(255,236,170,0.85)'], [1, 'rgba(255,200,110,0)']]);
    text(ctx, `00:${String(i).padStart(2, '0')}`, +x, +y + 4, 11.5, hot ? '#fff6d6' : mark ? '#ffd98a' : 'rgba(214,224,236,0.62)', { align: 'center', weight: hot || mark ? 700 : 500 });
    line(ctx, `M${at(cx, cy, rTide - 14, a)} L${at(cx, cy, rTide - 4, a)}`, mark ? '#ffd98a' : 'rgba(214,224,236,0.4)', mark ? 3 : 1.4);
  }
  const [tx, ty] = at(cx, cy, rTide - 9, markA(p.tideAngle)).split(' ');
  ellipse(ctx, +tx, +ty, 13, '#3a280c');
  ellipse(ctx, +tx, +ty, 9.5, onTide ? '#fff0c0' : '#e8c579');
  ellipse(ctx, +tx, +ty, 4, '#3a280c');
  ellipse(ctx, cx, cy, rPitch, brass(rPitch, '#f2d48c'));
  ellipse(ctx, cx, cy, rPitch - 12, 'rgba(12,22,26,0.94)');
  for (let hz = 150; hz <= 198; hz += 4) {
    const mark = hz === ASTROLABE.hzTarget;
    line(ctx, `M${at(cx, cy, rPitch - 12, hzA(hz))} L${at(cx, cy, rPitch - (mark ? 2 : 6), hzA(hz))}`, mark ? '#8fd6bd' : 'rgba(20,30,30,0.8)', mark ? 3 : 1.2);
  }
  if (p.rubbingPlaced) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.2);
    rect(ctx, -70, -62, 140, 124, 'rgba(238,228,200,0.3)', 3);
    line(ctx, 'M-56 -42 H48 M-56 -30 H30 M-56 -18 H52 M-56 30 H22', 'rgba(40,34,28,0.5)', 1.6);
    line(ctx, 'M-46 12 q10 -12 20 0 t20 0 t20 0', 'rgba(30,26,22,0.7)', 2.6);
    line(ctx, `M${at(0, 0, 30, markA(p.tideAngle) + 0.2)} L${at(0, 0, 62, markA(p.tideAngle) + 0.2)}`, '#b2382a', 2.4);
    ctx.restore();
  }
  const pa = hzA(p.pitchHz);
  if (onPitch) {
    for (let i = 0; i < 3; i++) {
      const ph = (game.ui.time * 0.6 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rHub + ph * 46, pa - 0.5, pa + 0.5);
      ctx.strokeStyle = `rgba(190,255,226,${0.7 * (1 - ph)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const needle = `M${at(cx, cy, -18, pa)} L${at(cx, cy, rPitch - 8, pa)}`;
  line(ctx, needle, '#081012', 7);
  line(ctx, needle, onPitch ? '#c8ffe8' : '#8fd6bd', 3.4);
  // the 174 badge rides on the needle's tip, on a dark plate, so the figure never cuts the text
  const [bx, by] = at(cx, cy, rPitch - 26, pa).split(' ').map(Number);
  rect(ctx, bx - 21, by - 10, 42, 20, 'rgba(8,14,16,0.96)', 6);
  outline(ctx, bx - 21, by - 10, 42, 20, 6, onPitch ? '#c8ffe8' : 'rgba(143,214,189,0.6)');
  text(ctx, '174', bx, by + 4.5, 12, '#c8ffe8', { align: 'center', weight: 700 });
  ellipse(ctx, cx, cy, rHub, brass(rHub, '#f6dc9c'));
  ellipse(ctx, cx, cy, rHub - 12, '#1a140c');
  if (p.prismPlaced) {
    // one star falls from the dome into the glass, and leaves it on the 00:04 notch: never past the rim
    const [nx, ny] = at(cx, cy, rTide - 9, markA(ASTROLABE.tideTarget)).split(' ').map(Number);
    const sx = cx - 96;
    const sy = cy - 186;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [w, a] of [[11, 0.16], [2, 0.8]]) {
      const g = lin(ctx, sx, sy, cx, cy, [[0, 'rgba(214,234,255,0)'], [0.45, `rgba(214,234,255,${a * 0.5})`], [1, `rgba(232,242,255,${a})`]]);
      ctx.strokeStyle = g;
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(cx, cy); ctx.stroke();
    }
    ctx.restore();
    line(ctx, `M${cx} ${cy} L${nx} ${ny}`, 'rgba(255,226,150,0.24)', 12);
    line(ctx, `M${cx} ${cy} L${nx} ${ny}`, 'rgba(255,246,214,0.95)', 2.2);
    glow(ctx, nx, ny, 30, [[0, 'rgba(255,246,206,0.95)'], [1, 'rgba(255,200,120,0)']]);
    glow(ctx, cx, cy, 58, [[0, 'rgba(214,236,255,0.8)'], [1, 'rgba(120,170,255,0)']]);
    paint(ctx, `M${cx} ${cy - 26} L${cx + 24} ${cy + 18} H${cx - 24} Z`, lin(ctx, cx - 24, cy - 26, cx + 24, cy + 18, [[0, '#f2f6ff'], [0.5, '#9ab8f6'], [1, '#3a4ca4']]));
    line(ctx, `M${cx} ${cy - 26} L${cx + 24} ${cy + 18} H${cx - 24} Z M${cx} ${cy - 26} V${cy + 18}`, 'rgba(244,248,255,0.95)', 1.3);
  } else {
    text(ctx, p.rubbingPlaced ? 'star-glass' : 'rubbing', cx, cy + 4, 10, 'rgba(232,197,121,0.6)', { align: 'center', spacing: 1 });
  }
  // the control panel
  const px = 736;
  for (const [label, y, value, note, good] of [
    ['TIDE MARK', 196, `00:${String(p.tideAngle).padStart(2, '0')}`, onTide ? 'the drowned quarter' : 'not the flood', onTide],
    ['HARMONIC', 306, `${p.pitchHz} Hz`, onPitch ? 'the bell’s own note' : 'off the note', onPitch],
  ]) {
    text(ctx, label, px, y, 10.5, 'rgba(232,197,121,0.85)', { weight: 600, spacing: 2 });
    text(ctx, value, px, y + 30, 26, good ? (label === 'TIDE MARK' ? '#fff6d6' : '#c8ffe8') : C.parchment, { font: FONT.display, weight: 600 });
    text(ctx, note, px + (good ? 96 : 116), y + 28, 12, good ? '#ffd98a' : 'rgba(206,216,206,0.6)');
    for (const [dx, glyph, step] of [[0, '−', -1], [54, '+', 1]]) {
      button(ctx, game, { x: px + dx, y: y + 44, w: 46, h: 32 }, { label: glyph, size: 18, id: 'astro', data: { ring: label === 'TIDE MARK' ? 'tide' : 'pitch', step }, radius: 7 });
    }
  }
  // a seated item is an etched tick and nothing else; the button exists only while it is still to do
  let py = 404;
  for (const [done, action, name] of [[p.rubbingPlaced, 'Brace the rubbing  [R]', 'Rubbing braced'], [p.prismPlaced, 'Set the star-glass  [P]', 'Star-glass set']]) {
    if (done) badge(ctx, px, py, name);
    else button(ctx, game, { x: px, y: py, w: 222, h: 32 }, { label: action, size: 12.5, id: 'astro', data: { act: done ? null : name === 'Rubbing braced' ? 'rubbing' : 'prism' } });
    py += 38;
  }
  button(ctx, game, { x: px, y: 480, w: 222, h: 38 }, { label: p.solved ? 'Alignment held' : 'Lock alignment  [Enter]', size: 13.5, id: 'astro', data: { act: 'hold' }, active: !p.solved, disabled: p.solved });
  wrap(ctx, astrolabeStatus(run), 222, `600 12px ${FONT.ui}`)
    .slice(0, 2)
    .forEach((l, i) => text(ctx, l, px, 540 + i * 16, 12, p.solved ? '#c8ffe8' : '#ffe9bd', { weight: 600 }));
  text(ctx, 'Drag the rings, or ← → for the tide and ↑ ↓ for the pitch.', 322, 642, 11.5, 'rgba(206,216,206,0.68)');
  button(ctx, game, { x: px + 62, y: 606, w: 160, h: 30 }, { label: 'Step back  [Esc]', size: 12.5, id: 'astro', data: { act: 'close' } });
}

// ---------------------------------------------------------------- primitives

const lin = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};

const glow = (ctx, x, y, r, stops) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

const ellipse = (ctx, cx, cy, r, fill) => {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
};

const rect = (ctx, x, y, w, h, fill, r = 0) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
};

const outline = (ctx, x, y, w, h, r, stroke, width = 1) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
};

const line = (ctx, d, stroke, width = 1) => {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(d));
};

const paint = (ctx, d, fill) => {
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(d));
};

const veil = (ctx, a = 0.6) => {
  ctx.fillStyle = `rgba(2,6,9,${a})`;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
};

function panel(ctx, x, y, w, h, o = {}) {
  rect(ctx, x, y, w, h, lin(ctx, x, y, x, y + h, [[0, o.top ?? 'rgba(11,24,30,0.94)'], [1, o.bottom ?? 'rgba(5,13,18,0.96)']]), o.radius ?? 12);
  outline(ctx, x, y, w, h, o.radius ?? 12, o.edge ?? 'rgba(109,167,155,0.55)', o.width ?? 1.5);
  line(ctx, `M${x + 12} ${y + 1.3} H${x + w - 12}`, 'rgba(232,197,121,0.3)', 1);
}

/** One line of text: size and colour by position, the rest optional. */
function text(ctx, content, x, y, size = 14, colour = C.parchment, o = {}) {
  ctx.save();
  ctx.font = `${o.weight ?? 400} ${size}px ${o.font ?? FONT.ui}`;
  ctx.fillStyle = colour;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.baseline ?? 'alphabetic';
  if (o.shadow) {
    ctx.shadowColor = o.shadow;
    ctx.shadowBlur = o.blur ?? 8;
  }
  if (o.spacing) ctx.letterSpacing = `${o.spacing}px`;
  ctx.fillText(content, x, y);
  ctx.restore();
}

/** Greedy word wrap against a measured width. */
function wrap(ctx, content, maxWidth, font) {
  ctx.save();
  ctx.font = font;
  const lines = [];
  let line = '';
  for (const word of String(content).split(' ')) {
    const attempt = line ? `${line} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = attempt;
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines;
}

function button(ctx, game, r, o) {
  const hot = inside(game.ui.mouse, r) && !game.ui.shotMode;
  rect(ctx, r.x, r.y, r.w, r.h, lin(ctx, r.x, r.y, r.x, r.y + r.h, [[0, o.active ? 'rgba(112,84,30,0.9)' : hot ? 'rgba(46,78,86,0.95)' : 'rgba(15,32,40,0.94)'], [1, o.active ? 'rgba(64,46,16,0.92)' : hot ? 'rgba(26,52,60,0.95)' : 'rgba(8,18,24,0.94)']]), o.radius ?? 8);
  outline(ctx, r.x, r.y, r.w, r.h, o.radius ?? 8, o.active ? C.brass2 : hot ? 'rgba(143,214,188,0.9)' : 'rgba(96,142,150,0.7)', o.active ? 1.8 : 1.3);
  // the label and its shortcut tag share the button's centre line, and never share its width
  const mid = r.y + r.h / 2 + 0.5;
  if (o.label) text(ctx, o.label, r.x + r.w / 2 - (o.hotkey ? 7 : 0), mid, o.size ?? 13, o.disabled ? 'rgba(190,206,200,0.55)' : o.active ? '#fff2d2' : C.parchment, { align: 'center', baseline: 'middle', weight: 600 });
  if (o.hotkey) text(ctx, o.hotkey, r.x + r.w - 8, mid, 10, 'rgba(210,230,225,0.6)', { align: 'right', baseline: 'middle', weight: 600 });
  if (o.id) addRegion(o.id, r, o.data ?? null);
}

/** An etched tick for something already seated: it is not a button and must not look like one. */
function badge(ctx, x, y, name) {
  rect(ctx, x, y, 222, 32, 'rgba(22,40,36,0.55)', 8);
  line(ctx, `M${x + 22} ${y + 16} l5 5 l9 -10`, '#8fd6bd', 2.4);
  text(ctx, name, x + 46, y + 21, 12.5, '#c8ffe8', { weight: 600 });
}

/** A stamped brass-ink seal: the marginalia that says what somebody remembers. */
function seal(ctx, label, x, y, w) {
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.rotate(-0.035);
  ctx.setLineDash([5, 3]);
  outline(ctx, -w / 2, -11, w, 22, 4, 'rgba(240,206,132,0.92)', 1.3);
  ctx.restore();
  text(ctx, label, x + w / 2, y + 4, 11, '#ffe9bd', { align: 'center', weight: 600, spacing: 0.4 });
}

// ---------------------------------------------------------------- the hover rim and the peek

function drawHotspots(ctx, game) {
  const t = game.ui.time;
  const run = game.run;
  const until = run.hotspotPeekUntil ?? 0;
  const peek = t < until ? Math.min(1, (until - t) / 0.6) : 0;
  for (const spot of getScene(run.scene).hotspots) {
    const f = hotspotFocal(spot);
    const hovered = game.ui.hover === spot;
    if (peek > 0 && !hovered) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4 + f.x * 0.02);
      glow(ctx, f.x, f.y, f.r * 1.5, [[0, `rgba(255,226,170,${0.26 * peek})`], [1, 'rgba(255,200,120,0)']]);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (0.5 + pulse * 0.5), 0, TAU);
      ctx.strokeStyle = `rgba(255,232,180,${0.7 * peek * (1 - pulse * 0.6)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    if (!hovered) continue;
    const { x, y, w, h } = spot.rect;
    const k = Math.min(26, w * 0.2);
    glow(ctx, f.x, f.y, Math.max(f.r * 2.4, 60), [[0, 'rgba(255,226,170,0.32)'], [0.5, 'rgba(143,214,188,0.12)'], [1, 'rgba(0,0,0,0)']]);
    ctx.save();
    ctx.lineCap = 'round';
    for (const [sx, sy, dx, dy] of [[x + 4, y + 4, 1, 1], [x + w - 4, y + 4, -1, 1], [x + 4, y + h - 4, 1, -1], [x + w - 4, y + h - 4, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(sx + dx * k, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + dy * k);
      ctx.strokeStyle = 'rgba(255,236,186,0.95)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * (0.9 + 0.1 * Math.sin(t * 3)), 0, TAU);
    ctx.strokeStyle = 'rgba(255,236,186,0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- the top bar

const ICONS = {
  journal: 'M-6 -7 H4 L7 -4 V7 H-6 Z M-3 -2 H4 M-3 2 H4',
  audio: 'M-7 -3 H-3 L2 -7 V7 L-3 3 H-7 Z M5 -3 q3 3 0 6',
  hint: 'M0 -7 q6 0 6 5 q0 3 -3 4 v2 h-6 v-2 q-3 -1 -3 -4 q0 -5 6 -5 Z M-2 7 H2',
};

/** The title bar: room name and subtitle on the left, three icon buttons on the right. */
function drawTopBar(ctx, game) {
  const run = game.run;
  const scene = getScene(run.scene);
  rect(ctx, 0, 0, CANVAS.width, TOPBAR.h, '#08131a');
  rect(ctx, 0, TOPBAR.h - 1, CANVAS.width, 1, 'rgba(232,197,121,0.4)');
  text(ctx, run.finale ? 'The Verdigris Bell Rings' : scene.title, 22, 20, 17, C.parchment, { font: FONT.display, weight: 600 });
  text(ctx, run.finale ? 'Kestrel Quay · 00:04 · the midnight spring tide' : scene.subtitle, 22, 35, 10.5, 'rgba(190,214,208,0.74)');
  const buttons = [
    { id: 'journal', key: 'J', label: 'Journal', active: run.journalOpen },
    { id: 'audio', key: 'M', label: run.muted ? 'Muted' : 'Sound', active: run.muted },
    { id: 'hint', key: '?', label: 'Hint', active: run.hintOpen },
  ];
  let bx = CANVAS.width - 20;
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    const r = { x: (bx -= 104), y: 8, w: 100, h: 28 };
    const hot = inside(game.ui.mouse, r) && !game.ui.shotMode;
    const lit = b.active ? '#fff2d2' : C.parchment;
    rect(ctx, r.x, r.y, r.w, r.h, b.active ? 'rgba(112,84,30,0.85)' : hot ? 'rgba(40,70,78,0.95)' : 'rgba(14,28,34,0.9)', 7);
    outline(ctx, r.x, r.y, r.w, r.h, 7, b.active ? C.brass2 : hot ? 'rgba(143,214,188,0.9)' : 'rgba(96,142,150,0.55)', 1.2);
    ctx.save();
    ctx.translate(r.x + 18, r.y + 14);
    line(ctx, ICONS[b.id], b.active ? lit : 'rgba(232,197,121,0.95)', 1.5);
    ctx.restore();
    text(ctx, b.label, r.x + 32, r.y + 19, 12, lit, { weight: 600 });
    text(ctx, b.key, r.x + r.w - 8, r.y + 18, 10, 'rgba(210,230,225,0.55)', { align: 'right', weight: 600 });
    addRegion(b.id, r);
    bx -= 6;
  }
}

// ---------------------------------------------------------------- dialogue and narration

function drawDialogue(ctx, game) {
  const run = game.run;
  const view = dialogueView(run);
  if (!view) return drawNarration(ctx, game);
  const b = DIALOGUE;
  panel(ctx, b.x, b.y, b.w, b.h, { top: 'rgba(22,20,15,0.96)', bottom: 'rgba(8,10,10,0.98)', edge: 'rgba(232,197,121,0.7)' });
  const mood = view.portrait === 'mara' ? (hasFlag(run, 'forcedDrawer') ? 'angry' : hasFlag(run, 'returnedLoupe') ? 'warm' : 'neutral') : undefined;
  drawPortrait(ctx, view.portrait, b.x + 12, b.y + 16, 102, 130, { memory: view.memory, mood });
  const tx = b.x + 130;
  // the name on its own line, the role under it: the two can never collide
  text(ctx, view.speaker, tx, b.y + 30, 19, C.brass2, { font: FONT.display, weight: 600 });
  text(ctx, view.role, tx + 1, b.y + 46, 11, 'rgba(180,204,198,0.72)', { spacing: 0.6 });
  if (view.memory) {
    const label = `${view.npc === 'corin' ? 'Recalls' : view.speaker.split(' ').pop()} · ${view.memory}`;
    ctx.font = `600 11px ${FONT.ui}`;
    const w = ctx.measureText(label).width + 26;
    seal(ctx, label, b.x + b.w - w - 14, b.y + 25, w);
  }
  // the choices start below however much prose was written, so a third line never touches them
  const prose = wrap(ctx, view.text, b.w - 150, `400 15px ${FONT.ui}`).slice(0, 3);
  prose.forEach((l, i) => text(ctx, l, tx, b.y + 62 + i * 18, 15, '#f3ead8'));
  // the choices start below however much prose was written, so a third line never touches them
  const choiceY = b.y + 62 + prose.length * 18 + 8;
  const colW = (b.w - 150) / 2;
  view.choices.slice(0, 6).forEach((choice, i) => {
    const r = { x: tx + (i % 2) * colW, y: choiceY + Math.floor(i / 2) * 26, w: colW - 8, h: 24 };
    const hot = inside(game.ui.mouse, r) && !game.ui.shotMode;
    rect(ctx, r.x, r.y, r.w, r.h, hot ? 'rgba(58,92,84,0.9)' : 'rgba(20,34,38,0.72)', 5);
    outline(ctx, r.x, r.y, r.w, r.h, 5, hot ? C.verdigrisLit : 'rgba(232,197,121,0.4)');
    text(ctx, hot ? '▸' : '›', r.x + 8, r.y + 16.5, 12, hot ? '#fff2d2' : 'rgba(232,197,121,0.95)', { weight: 700 });
    text(ctx, choice.label, r.x + 20, r.y + 16.5, 12.5, hot ? '#fff2d2' : '#e4ede9', { weight: hot ? 600 : 500 });
    addRegion('choice', r, choice.index);
  });
}

function drawNarration(ctx, game) {
  const line = game.run.narration;
  if (!line || game.ui.time > (game.ui.noteUntil ?? 0)) return;
  const b = DIALOGUE;
  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, ((game.ui.noteUntil ?? 0) - game.ui.time) / 0.9));
  panel(ctx, b.x, b.y + 40, b.w, 108, { top: 'rgba(12,22,26,0.93)' });
  drawPortrait(ctx, 'corin', b.x + 12, b.y + 52, 80, 84);
  text(ctx, 'Corin', b.x + 108, b.y + 72, 16, C.brass2, { font: FONT.display, weight: 600 });
  text(ctx, 'thinking aloud', b.x + 172, b.y + 72, 11, 'rgba(180,204,198,0.7)');
  wrap(ctx, line, b.w - 138, `400 15px ${FONT.ui}`)
    .slice(0, 3)
    .forEach((l, i) => text(ctx, l, b.x + 108, b.y + 95 + i * 19, 15, '#f1e8d6'));
  ctx.restore();
}

// ---------------------------------------------------------------- the satchel

const slotRect = (i) => ({ x: 20 + i * 74, y: INVENTORY.y + 9, w: 66, h: 56 });

function drawInventory(ctx, game) {
  const run = game.run;
  const y0 = INVENTORY.y;
  rect(ctx, 0, y0, CANVAS.width, INVENTORY.h, lin(ctx, 0, y0, 0, y0 + INVENTORY.h, [[0, 'rgba(10,20,26,0.97)'], [1, 'rgba(4,9,13,1)']]));
  rect(ctx, 0, y0, CANVAS.width, 1.5, 'rgba(232,197,121,0.45)');
  rect(ctx, 0, y0 + 1.5, CANVAS.width, 3, 'rgba(0,0,0,0.5)');
  for (let i = 0; i < SLOTS; i++) {
    const id = run.inventory[i];
    const r = slotRect(i);
    const selected = id && run.selected === id;
    const hot = inside(game.ui.mouse, r) && !game.ui.shotMode;
    rect(ctx, r.x, r.y, r.w, r.h, selected ? 'rgba(96,74,26,0.85)' : id ? (hot ? 'rgba(32,60,66,0.95)' : 'rgba(16,34,40,0.94)') : 'rgba(9,18,23,0.72)', 7);
    outline(ctx, r.x, r.y, r.w, r.h, 7, selected && run.combineMode ? '#fff2d2' : selected ? C.brass2 : id ? (hot ? 'rgba(150,224,198,0.95)' : 'rgba(104,152,156,0.75)') : 'rgba(56,78,84,0.5)', selected ? 2 : 1.2);
    text(ctx, String(i + 1), r.x + 6, r.y + 13, 9.5, id ? 'rgba(240,214,150,0.9)' : 'rgba(130,152,156,0.5)', { weight: 700 });
    if (id) {
      drawItemIcon(ctx, id, r.x + r.w / 2 - 18, r.y + 4, 36);
      text(ctx, ITEMS[id].short, r.x + r.w / 2, r.y + r.h - 6, 10.5, selected ? '#fff6dc' : '#e2ece8', { align: 'center', weight: 600 });
    }
    addRegion('slot', r, i);
  }
  const bx = 480;
  const held = run.selected ? ITEMS[run.selected].name : null;
  text(ctx, run.combineMode ? `${held} in hand — click a second item to try them together.` : held ? `${held} in hand — click a thing to use it on.` : 'Click an item to take it in hand · 1–6 hold it · right-click inspects.', bx, y0 + 16, 11.5, held ? '#ffe6b0' : 'rgba(196,216,210,0.78)');
  button(ctx, game, { x: bx, y: y0 + 24, w: 96, h: 24 }, { label: run.selected ? `Inspect ${ITEMS[run.selected].short}` : 'Inspect', hotkey: 'I', size: 12, id: 'inspect', active: Boolean(run.selected) });
  button(ctx, game, { x: bx + 104, y: y0 + 24, w: 96, h: 24 }, { label: 'Combine', hotkey: 'C', size: 12, id: 'combine', active: run.combineMode });
  button(ctx, game, { x: bx + 208, y: y0 + 24, w: 70, h: 24 }, { label: 'Clear', size: 12, id: 'clear' });
  text(ctx, 'Click the flagstones to walk · J journal · M sound · ? help · Space shows what can be used', bx, y0 + 64, 10.5, 'rgba(176,200,194,0.66)');
}

// ---------------------------------------------------------------- the cursor

const TONES = {
  inspect: ['rgba(12,32,38,0.96)', 'rgba(150,224,198,0.95)', '#eafff7'],
  use: ['rgba(48,30,8,0.96)', 'rgba(240,206,132,0.98)', '#fff2d2'],
  talk: ['rgba(24,20,44,0.96)', 'rgba(180,170,246,0.95)', '#f2ecff'],
  exit: ['rgba(10,28,40,0.96)', 'rgba(154,204,234,0.95)', '#e8f4ff'],
};

const CURSORS = {
  inspect: 'M2 2 L12 6 L12 12 L6 12 Z M11 11 L19 19',
  use: 'M4 2 L8 12 L10 8 L14 6 Z M15 3 l1.6 3.4 l3.4 1.6 l-3.4 1.6 l-1.6 3.4 l-1.6 -3.4 l-3.4 -1.6 l3.4 -1.6 Z',
  talk: 'M3 16 Q5 6 17 3 Q15 12 8 14 L6 19 L5 14 Z',
  exit: 'M4 3 L12 10 L4 17 M11 3 L19 10 L11 17',
};

function drawCursor(ctx, game) {
  const mouse = game.ui.mouse;
  if (!mouse || (!game.ui.shotMode && !game.ui.pointerInside)) return;
  const hovered = game.ui.hover;
  const region = hudHit(mouse.x, mouse.y);
  let label = null;
  let tone = 'inspect';
  if (hovered) {
    label = pillText(game.run, hovered);
    tone = game.run.selected ? 'use' : hovered.kind === 'talk' ? 'talk' : hovered.kind === 'exit' ? 'exit' : 'inspect';
  } else if (region?.id === 'slot' && game.run.inventory[region.data]) {
    label = `Take ${ITEMS[game.run.inventory[region.data]].name}`;
  } else if (!region && game.ui.pointerInside && mouse.y > 400 && mouse.y < INVENTORY.y) {
    label = 'Walk here';
    tone = 'exit';
  }
  ctx.save();
  ctx.translate(mouse.x, mouse.y);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [stroke, width] of [['rgba(8,16,20,0.95)', 5], [tone === 'use' ? '#ffe9bd' : '#f2fff8', 2.2]]) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(CURSORS[tone]));
  }
  ctx.restore();
  if (!label) return;
  const tone3 = TONES[tone];
  ctx.font = `600 13px ${FONT.ui}`;
  const w = ctx.measureText(label).width + 30;
  let px = hovered ? hovered.rect.x + hovered.rect.w / 2 - w / 2 : mouse.x + 20;
  let py = hovered ? hovered.rect.y - 38 : mouse.y + 16;
  if (hovered && py < TOPBAR.h + 8) py = hovered.rect.y + hovered.rect.h + 12;
  if (!hovered && px + w > CANVAS.width - 12) px = mouse.x - w - 18;
  px = Math.max(10, Math.min(CANVAS.width - w - 10, px));
  py = Math.max(TOPBAR.h + 6, Math.min(CANVAS.height - 34, py));
  rect(ctx, px, py, w, 27, tone3[0], 13.5);
  outline(ctx, px, py, w, 27, 13.5, tone3[1], 1.5);
  text(ctx, label, px + 15, py + 18, 13, tone3[2], { weight: 600 });
}

// ---------------------------------------------------------------- overlays

/** One veiled card with a brass title, an optional sub-line, and a Close button. */
function card(ctx, game, w, h, y, o, body) {
  const x = (CANVAS.width - w) / 2;
  veil(ctx);
  panel(ctx, x, y, w, h, o.panel ?? {});
  text(ctx, o.title, x + 28, y + 40, o.size ?? 24, C.brass2, { font: FONT.display, weight: 600 });
  if (o.sub) text(ctx, o.sub, x + 28, y + 60, 12, 'rgba(200,210,200,0.7)');
  body(x + 28, y + 88, w - 56);
  button(ctx, game, { x: x + w - 118, y: y + h - 46, w: 90, h: 30 }, { label: 'Close', hotkey: o.key ?? 'Esc', size: 12, id: 'closeOverlay' });
}

function drawJournal(ctx, game) {
  const run = game.run;
  card(ctx, game, 760, 520, 96, { title: 'Corin’s Journal', sub: 'What the quay has told me so far', panel: { top: 'rgba(24,22,16,0.98)', bottom: 'rgba(12,12,10,0.99)', edge: 'rgba(232,197,121,0.6)' }, key: 'J' }, (x, y, w) => {
    if (run.clues.length === 0) text(ctx, 'Nothing written yet. Read the harbor tide ledger, or talk to Brother Ivo.', x, y, 13, 'rgba(210,216,206,0.8)');
    for (const clue of run.clues.slice(-8)) {
      ellipse(ctx, x + 6, y - 4, 2.6, 'rgba(232,197,121,0.6)');
      const lines = wrap(ctx, clue.text, w - 20, `400 13px ${FONT.ui}`).slice(0, 3);
      lines.forEach((l, i) => text(ctx, l, x + 20, y + i * 18, 13, '#eae1cc'));
      y += lines.length * 18 + 10;
      if (y > 480) break;
    }
    const mem = [...run.memory.ivo.map((m) => `Ivo remembers: ${m}`), ...run.memory.mara.map((m) => `Mara remembers: ${m}`)];
    if (mem.length === 0) return;
    text(ctx, 'REPUTATIONS', x, 546, 11, 'rgba(232,197,121,0.85)', { spacing: 1.5 });
    mem.slice(0, 2).forEach((m, i) => text(ctx, m, x, 566 + i * 17, 12, 'rgba(222,208,188,0.9)'));
  });
}

function drawHint(ctx, game) {
  card(ctx, game, 700, 290, 150, { title: 'How to Investigate', size: 23, key: '?' }, (x, y) => {
    [
      'Move — click the flagstones or the thing you want; a second click hurries him along.',
      'Look — click a glowing thing with empty hands; Use — hold an item, then click it on a thing.',
      'Combine — press Combine, then click a second item. Talk — click a person: they remember you.',
      'Keys — Tab cycles the things in a room, Space shows them all, Enter acts, Esc puts things down.',
    ].forEach((row, i) => text(ctx, row, x, y - 14 + i * 24, 13, '#e8e0cc'));
    text(ctx, `Next, most likely: ${nextHint(game.run)}`, x, y + 108, 13, '#ffe6b0', { weight: 600 });
    text(ctx, `Stand in the ${getScene(hintScene(game.run)).title.toLowerCase()}.`, x, y + 128, 11.5, 'rgba(190,214,208,0.72)');
  });
}

function drawInspect(ctx, game) {
  const id = game.run.inspectItem;
  card(ctx, game, 560, 230, 230, { title: ITEMS[id].name, size: 22, panel: { top: 'rgba(22,26,22,0.98)', bottom: 'rgba(9,14,12,0.99)', edge: 'rgba(232,197,121,0.55)' } }, (x, y, w) => {
    drawItemIcon(ctx, id, x + 6, y - 54, 84);
    wrap(ctx, ITEMS[id].blurb, w - 122, `400 14px ${FONT.ui}`)
      .slice(0, 5)
      .forEach((l, i) => text(ctx, l, x + 114, y + i * 20, 14, '#ece3cf'));
    if (hasItem(game.run, id)) button(ctx, game, { x: x + 6, y: y + 76, w: 120, h: 30 }, { label: 'Close', size: 12, id: 'closeOverlay' });
  });
}

function drawToast(ctx, game) {
  const toast = game.ui.toast;
  if (!toast || game.ui.time > toast.until) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (toast.until - game.ui.time) / 0.6);
  ctx.font = `600 13px ${FONT.ui}`;
  const w = ctx.measureText(toast.text).width + 40;
  const x = (CANVAS.width - w) / 2;
  rect(ctx, x, 54, w, 30, 'rgba(10,24,30,0.94)', 15);
  outline(ctx, x, 54, w, 30, 15, 'rgba(240,206,132,0.85)', 1.3);
  text(ctx, toast.text, CANVAS.width / 2, 74, 13, '#ffe9bd', { align: 'center', weight: 600 });
  ctx.restore();
}

function drawTitle(ctx, game) {
  const c = CANVAS.width / 2;
  rect(ctx, 0, 0, CANVAS.width, CANVAS.height, lin(ctx, 0, 0, 0, CANVAS.height, [[0, 'rgba(3,8,11,0.9)'], [0.55, 'rgba(4,12,17,0.78)'], [1, 'rgba(2,6,9,0.94)']]));
  ctx.strokeStyle = 'rgba(143,214,188,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(c, 330, 150 + i * 62 + Math.sin(game.ui.time * 0.6 + i) * 6, 0, TAU);
    ctx.stroke();
  }
  text(ctx, 'THE', c, 214, 15, 'rgba(206,226,218,0.75)', { align: 'center', spacing: 8 });
  text(ctx, 'Verdigris Bell', c, 292, 68, C.brass2, { font: FONT.display, align: 'center', weight: 600, shadow: 'rgba(232,197,121,0.45)', blur: 24 });
  text(ctx, 'A Kestrel Quay mystery in three rooms', c, 330, 16, 'rgba(220,232,226,0.88)', { align: 'center' });
  text(ctx, 'The tide is twenty minutes out. The gate is seized. The bell will not ring.', c, 386, 14, 'rgba(198,214,206,0.75)', { align: 'center' });
  button(ctx, game, { x: c - 130, y: 430, w: 260, h: 48 }, { label: 'Begin Investigation', size: 15, radius: 10, id: 'begin' });
  text(ctx, 'or press Enter', c, 500, 11.5, 'rgba(190,210,204,0.65)', { align: 'center' });
}

function drawFinale(ctx, game) {
  const f = game.run.finale;
  if (!f) return;
  const w = 800;
  const h = 186;
  const x = 240;
  const y = 590;
  panel(ctx, x, y, w, h, { top: 'rgba(26,24,18,0.93)', bottom: 'rgba(8,10,10,0.95)', edge: 'rgba(232,197,121,0.75)', radius: 14 });
  text(ctx, f.title, x + 26, y + 32, 23, C.brass2, { font: FONT.display, weight: 600, shadow: 'rgba(232,197,121,0.4)', blur: 14 });
  text(ctx, f.subtitle, x + 28, y + 49, 11, 'rgba(206,216,206,0.74)');
  // every epilogue line wraps in full: no sentence is ever cut at the plaque's edge
  let ly = y + 72;
  for (const line of f.lines.slice(0, 2)) {
    for (const l of wrap(ctx, line, w - 60, `400 12.5px ${FONT.ui}`).slice(0, 2)) {
      text(ctx, l, x + 28, ly, 12.5, '#f1e8d5');
      ly += 16;
    }
    ly += 3;
  }
  const mem = f.memories.length ? f.memories.map((m) => `${m.npc.replace('Brother ', '')}: ${m.tag}`).join('  ·  ') : 'Nobody on the quay remembers anything you did.';
  text(ctx, mem, x + 28, y + 134, 11.5, 'rgba(232,197,121,0.92)', { weight: 600 });
  text(ctx, f.verdict, x + 28, y + 154, 12.5, '#ffe9bd', { weight: 600 });
  text(ctx, f.score.join(' · '), x + 28, y + 171, 10.5, 'rgba(190,210,204,0.7)');
  button(ctx, game, { x: x + w - 156, y: y + h - 54, w: 130, h: 36 }, { label: 'Play Again', size: 13, radius: 8, id: 'playAgain' });
}
