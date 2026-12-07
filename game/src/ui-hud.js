// ui-hud.js — every surface the player reads: the top bar and its travel pills, the glow on a
// usable thing, the diegetic cursor with its action pill, the dialogue box with portrait and
// memory tag, the satchel that is always visible, the journal, the hint card, the title overlay
// and the ending card. All canvas; every control registers a rectangle hudHit() answers for.

import { CANVAS, DIALOGUE, FONT, INVENTORY, ITEMS, PALETTE as C, SCENE_PILLS, SCENE_TITLES, SLOTS, TOPBAR } from './config.js';
import { drawItemIcon, drawPortrait } from './art-characters.js';
import { dialogueView } from './dialogue.js';
import { getScene } from './scenes.js';
import { hintScene, nextHint, pillText } from './puzzles.js';
import { hasItem } from './state.js';

const regions = [];
export const resetHud = () => {
  regions.length = 0;
};

const addRegion = (id, rect, data = null) => regions.push({ id, x: rect.x, y: rect.y, w: rect.w, h: rect.h, data });

/** The topmost control under a stage point, or null. */
export function hudHit(x, y) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

const inside = (m, r) => m && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;

// ---------------------------------------------------------------- primitives

function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, opts.radius ?? 12);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, opts.top ?? 'rgba(11,24,30,0.94)');
  g.addColorStop(1, opts.bottom ?? 'rgba(5,13,18,0.96)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = opts.edge ?? 'rgba(109,167,155,0.55)';
  ctx.lineWidth = opts.width ?? 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 1.2);
  ctx.lineTo(x + w - 10, y + 1.2);
  ctx.strokeStyle = 'rgba(232,197,121,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** One line of text: size and colour by position, the rest optional. */
function text(ctx, content, x, y, size = 14, colour = C.parchment, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight ?? 400} ${size}px ${opts.font ?? FONT.ui}`;
  ctx.fillStyle = colour;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.shadow) {
    ctx.shadowColor = opts.shadow;
    ctx.shadowBlur = opts.blur ?? 8;
  }
  if (opts.spacing) ctx.letterSpacing = `${opts.spacing}px`;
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

function button(ctx, game, rect, opts) {
  const hot = inside(game.ui.mouse, rect) && !game.ui.shotMode;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, opts.radius ?? 8);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, opts.active ? 'rgba(94,141,120,0.62)' : hot ? 'rgba(46,78,86,0.95)' : 'rgba(15,32,40,0.94)');
  g.addColorStop(1, opts.active ? 'rgba(46,88,80,0.64)' : hot ? 'rgba(26,52,60,0.95)' : 'rgba(8,18,24,0.94)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = opts.active ? C.verdigrisLit : hot ? 'rgba(143,214,188,0.9)' : 'rgba(96,142,150,0.7)';
  ctx.lineWidth = opts.active ? 1.8 : 1.3;
  ctx.stroke();
  ctx.restore();
  if (opts.label) {
    text(ctx, opts.label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, opts.size ?? 13, opts.active ? '#eafff6' : C.parchment, {
      align: 'center',
      baseline: 'middle',
      weight: 600,
    });
  }
  if (opts.hotkey) text(ctx, opts.hotkey, rect.x + rect.w - 7, rect.y + 12, 10, 'rgba(210,230,225,0.6)', { align: 'right' });
  if (opts.id) addRegion(opts.id, rect, opts.data ?? null);
}

// ---------------------------------------------------------------- the glow on a usable thing

function drawHotspots(ctx, game) {
  const t = game.ui.time;
  for (const spot of getScene(game.run.scene).hotspots) {
    const hovered = game.ui.hover === spot;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + spot.rect.x * 0.01);
    const { x, y, w, h } = spot.rect;
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.72);
    g.addColorStop(0, hovered ? 'rgba(255,226,170,0.24)' : `rgba(143,214,188,${0.08 + pulse * 0.06})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.72, h * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    // a dashed outline that breathes: legible even at thumbnail size
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -t * 16;
    ctx.strokeStyle = hovered
      ? 'rgba(255,236,186,0.98)'
      : spot.kind === 'exit'
        ? `rgba(164,212,240,${0.46 + pulse * 0.14})`
        : `rgba(164,238,212,${0.46 + pulse * 0.16})`;
    ctx.lineWidth = hovered ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = hovered ? '#fff8d8' : `rgba(216,254,238,${0.6 + pulse * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(cx, y - 2);
    ctx.lineTo(cx + 7.5, y + 10);
    ctx.lineTo(cx, y + 22);
    ctx.lineTo(cx - 7.5, y + 10);
    ctx.closePath();
    ctx.fill();
    // no floating label here: drawCursor's pill already names the verb and the thing
    ctx.restore();
  }
}

// ---------------------------------------------------------------- the top bar

function drawTopBar(ctx, game) {
  const run = game.run;
  const scene = getScene(run.scene);
  const g = ctx.createLinearGradient(0, 0, 0, TOPBAR.h);
  g.addColorStop(0, 'rgba(9,20,26,0.98)');
  g.addColorStop(1, 'rgba(4,10,14,0.94)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, TOPBAR.h);
  ctx.fillStyle = 'rgba(232,197,121,0.3)';
  ctx.fillRect(0, TOPBAR.h - 1, CANVAS.width, 1);
  text(ctx, scene.title, 24, 26, 21, C.parchment, { font: FONT.display, weight: 600 });
  text(ctx, run.finale ? 'Kestrel Quay · 00:04 · the midnight spring tide' : scene.subtitle, 24, 44, 11.5, 'rgba(190,214,208,0.78)');
  let tx = 520;
  for (const id of ['courtyard', 'foundry', 'observatory']) {
    if (!run.visited[id]) continue;
    button(ctx, game, { x: tx, y: 14, w: 112, h: 28 }, { label: SCENE_PILLS[id], active: run.scene === id, size: 12, id: 'travel', data: id });
    tx += 120;
  }
  const buttons = [
    { id: 'journal', label: 'Journal', hotkey: 'J', w: 84, active: run.journalOpen },
    { id: 'audio', label: run.muted ? 'Muted' : 'Sound', hotkey: 'M', w: 76, active: run.muted },
    { id: 'hint', label: 'Hint', hotkey: '?', w: 66, active: run.hintOpen },
  ];
  let bx = CANVAS.width - 24;
  for (let i = buttons.length - 1; i >= 0; i--) {
    bx -= buttons[i].w;
    button(ctx, game, { x: bx, y: 14, w: buttons[i].w, h: 28 }, { ...buttons[i], size: 12, radius: 7 });
    bx -= 8;
  }
}

// ---------------------------------------------------------------- dialogue and narration

function drawDialogue(ctx, game) {
  const view = dialogueView(game.run);
  if (!view) return drawNarration(ctx, game);
  const b = DIALOGUE;
  panel(ctx, b.x, b.y, b.w, b.h);
  drawPortrait(ctx, view.portrait, b.x + 12, b.y + 12, 92, 104);
  text(ctx, view.speaker, b.x + 118, b.y + 32, 20, C.brass2, { font: FONT.display, weight: 600 });
  text(ctx, view.role, b.x + 120, b.y + 48, 10.5, 'rgba(180,204,198,0.72)');
  if (view.memory) {
    const label = `${view.memoryLabel}: ${view.memory}`;
    ctx.save();
    ctx.font = `600 11px ${FONT.ui}`;
    const w = ctx.measureText(label).width + 20;
    ctx.beginPath();
    ctx.roundRect(b.x + 320, b.y + 16, w, 21, 10);
    ctx.fillStyle = 'rgba(126,78,30,0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,206,132,0.92)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
    text(ctx, label, b.x + 330, b.y + 31, 11, '#ffe9bd', { weight: 600 });
  }
  wrap(ctx, view.text, b.w - 144, `400 16px ${FONT.ui}`)
    .slice(0, 3)
    .forEach((line, i) => text(ctx, line, b.x + 118, b.y + 70 + i * 20, 16, '#f3ead8'));
  // choices, two columns deep, each a button that answers for itself
  const colW = (b.w - 144) / 2;
  view.choices.slice(0, 6).forEach((choice, i) => {
    const rect = { x: b.x + 118 + (i % 2) * (colW + 10), y: b.y + 120 + Math.floor(i / 2) * 25, w: colW - 10, h: 21 };
    const hot = inside(game.ui.mouse, rect) && !game.ui.shotMode;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fillStyle = hot ? 'rgba(58,102,96,0.9)' : 'rgba(18,38,44,0.92)';
    ctx.fill();
    ctx.strokeStyle = hot ? C.verdigrisLit : 'rgba(104,150,156,0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
    text(ctx, '›', rect.x + 8, rect.y + 15, 12, 'rgba(232,197,121,0.95)');
    text(ctx, wrap(ctx, choice.label, rect.w - 28, `500 12.5px ${FONT.ui}`)[0] ?? '', rect.x + 20, rect.y + 15, 12.5, hot ? '#eafff7' : '#dfeae5', { weight: 500 });
    addRegion('choice', rect, choice.index);
  });
}

function drawNarration(ctx, game) {
  const line = game.run.narration;
  if (!line || game.ui.time > (game.ui.noteUntil ?? 0)) return;
  const b = DIALOGUE;
  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, ((game.ui.noteUntil ?? 0) - game.ui.time) / 0.9));
  panel(ctx, b.x, b.y, b.w, 112, { top: 'rgba(9,20,26,0.92)' });
  drawPortrait(ctx, 'corin', b.x + 12, b.y + 12, 62, 74);
  text(ctx, 'Corin', b.x + 88, b.y + 30, 17, C.brass2, { font: FONT.display, weight: 600 });
  text(ctx, 'thinking aloud', b.x + 90, b.y + 45, 10.5, 'rgba(180,204,198,0.7)');
  wrap(ctx, line, b.w - 116, `400 15px ${FONT.ui}`)
    .slice(0, 3)
    .forEach((l, i) => text(ctx, l, b.x + 88, b.y + 68 + i * 19, 15, '#f1e8d6'));
  ctx.restore();
}

// ---------------------------------------------------------------- the satchel

const slotRect = (index) => ({ x: 24 + index * 104, y: INVENTORY.y + 10, w: 96, h: 82 });

function drawInventory(ctx, game) {
  const run = game.run;
  const g = ctx.createLinearGradient(0, INVENTORY.y, 0, INVENTORY.y + INVENTORY.h);
  g.addColorStop(0, 'rgba(9,20,26,0.98)');
  g.addColorStop(1, 'rgba(4,10,14,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, INVENTORY.y, CANVAS.width, INVENTORY.h);
  ctx.fillStyle = 'rgba(232,197,121,0.3)';
  ctx.fillRect(0, INVENTORY.y, CANVAS.width, 1);
  text(ctx, 'SATCHEL', 26, INVENTORY.y - 6, 11, 'rgba(214,232,226,0.88)', { weight: 600, spacing: 2 });

  // held items stay packed from slot one, left to right, with no gaps
  for (let i = 0; i < SLOTS; i++) {
    const id = run.inventory[i];
    const rect = slotRect(i);
    const selected = id && run.selected === id;
    const hot = inside(game.ui.mouse, rect) && !game.ui.shotMode;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fillStyle = selected ? 'rgba(78,120,108,0.8)' : id ? (hot ? 'rgba(32,60,66,0.95)' : 'rgba(16,34,40,0.94)') : 'rgba(9,18,23,0.72)';
    ctx.fill();
    ctx.strokeStyle = selected ? C.brass2 : id ? (hot ? 'rgba(150,224,198,0.95)' : 'rgba(104,152,156,0.75)') : 'rgba(56,78,84,0.5)';
    ctx.lineWidth = selected ? 2.2 : 1.4;
    if (selected) {
      ctx.shadowColor = 'rgba(232,197,121,0.75)';
      ctx.shadowBlur = 16;
    }
    ctx.stroke();
    ctx.restore();
    text(ctx, String(i + 1), rect.x + 8, rect.y + 16, 11, id ? 'rgba(240,214,150,0.95)' : 'rgba(130,152,156,0.5)', { weight: 700 });
    if (id) {
      drawItemIcon(ctx, id, rect.x + rect.w / 2 - 24, rect.y + 8, 48);
      text(ctx, ITEMS[id].short, rect.x + rect.w / 2, rect.y + rect.h - 8, 12.5, selected ? '#fff6dc' : '#e2ece8', { align: 'center', weight: 600 });
    }
    addRegion('slot', rect, i);
  }

  if (run.finale) {
    text(ctx, 'Case solved · the Verdigris Bell has spoken.', 680, INVENTORY.y + 44, 13, '#ffe6b0', { weight: 600 });
    text(ctx, 'Your satchel, as you left it on the quay.', 680, INVENTORY.y + 66, 11.5, 'rgba(190,210,204,0.7)');
    return;
  }
  button(ctx, game, { x: 680, y: INVENTORY.y + 42, w: 108, h: 32 }, {
    label: run.selected ? `Inspect ${ITEMS[run.selected].short}` : 'Inspect',
    active: Boolean(run.selected),
    size: 12.5,
    id: 'inspect',
  });
  button(ctx, game, { x: 796, y: INVENTORY.y + 42, w: 96, h: 32 }, { label: 'Combine', size: 12.5, id: 'combine' });
  button(ctx, game, { x: 900, y: INVENTORY.y + 42, w: 74, h: 32 }, { label: 'Clear', size: 12.5, id: 'clear' });
  text(ctx, run.selected ? `${ITEMS[run.selected].name} in hand — choose a thing to use it on.` : 'Click an item to take it in hand · 1–6 hold it · right-click inspects.', 680, INVENTORY.y + 30, 11.5, run.selected ? '#ffe6b0' : 'rgba(196,216,210,0.78)');
  text(ctx, 'Walk: click the floor or a thing · J journal · M sound · ? help', 680, INVENTORY.y + 88, 11.5, 'rgba(176,200,194,0.72)');
}

// ---------------------------------------------------------------- the cursor

const TONES = {
  inspect: ['rgba(12,32,38,0.95)', 'rgba(150,224,198,0.95)', '#eafff7'],
  use: ['rgba(48,30,8,0.95)', 'rgba(240,206,132,0.98)', '#fff2d2'],
  talk: ['rgba(24,20,44,0.95)', 'rgba(180,170,246,0.95)', '#f2ecff'],
  exit: ['rgba(10,28,40,0.95)', 'rgba(154,204,234,0.95)', '#e8f4ff'],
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
  ctx.fillStyle = 'rgba(255,244,214,0.98)';
  ctx.strokeStyle = 'rgba(16,30,34,0.95)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(14, 5.5);
  ctx.lineTo(6, 8);
  ctx.lineTo(4.5, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,206,132,0.98)';
  ctx.beginPath();
  ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!label) return;

  const tone3 = TONES[tone] ?? TONES.inspect;
  ctx.save();
  ctx.font = `600 13px ${FONT.ui}`;
  const w = ctx.measureText(label).width + 28;
  let px = mouse.x + 18;
  let py = mouse.y + 14;
  if (hovered) {
    // sit the pill just outside the thing being pointed at, so no machinery is covered
    px = Math.max(12, Math.min(CANVAS.width - w - 12, hovered.rect.x + hovered.rect.w / 2 - w / 2));
    py = hovered.rect.y - 40;
    if (py < TOPBAR.h + 8) py = Math.min(CANVAS.height - 44, hovered.rect.y + hovered.rect.h + 12);
  } else {
    if (px + w > CANVAS.width - 12) px = mouse.x - w - 16;
    if (py + 27 > CANVAS.height - 12) py = mouse.y - 41;
  }
  ctx.beginPath();
  ctx.roundRect(px, py, w, 27, 13);
  ctx.fillStyle = tone3[0];
  ctx.fill();
  ctx.strokeStyle = tone3[1];
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  text(ctx, label, px + 14, py + 18, 13, tone3[2], { weight: 600 });
}

// ---------------------------------------------------------------- overlays

function veil(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,6,9,0.6)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.restore();
}

function drawJournal(ctx, game) {
  if (!game.run.journalOpen) return;
  const w = 760;
  const h = 520;
  const x = (CANVAS.width - w) / 2;
  const y = 96;
  veil(ctx);
  panel(ctx, x, y, w, h, { top: 'rgba(24,22,16,0.98)', bottom: 'rgba(12,12,10,0.99)', edge: 'rgba(232,197,121,0.6)' });
  text(ctx, 'Corin’s Journal', x + 28, y + 40, 24, C.brass2, { font: FONT.display, weight: 600 });
  text(ctx, 'What the quay has told me so far', x + 28, y + 60, 12, 'rgba(200,210,200,0.7)');
  let cy = y + 92;
  if (game.run.clues.length === 0) text(ctx, 'Nothing written yet. Read the harbor tide ledger, or talk to Brother Ivo.', x + 28, cy, 13, 'rgba(210,216,206,0.8)');
  for (const clue of game.run.clues.slice(-8)) {
    ctx.fillStyle = 'rgba(232,197,121,0.6)';
    ctx.beginPath();
    ctx.arc(x + 34, cy - 4, 2.6, 0, Math.PI * 2);
    ctx.fill();
    const lines = wrap(ctx, clue.text, w - 80, `400 13px ${FONT.ui}`).slice(0, 3);
    lines.forEach((line, i) => text(ctx, line, x + 48, cy + i * 18, 13, '#eae1cc'));
    cy += lines.length * 18 + 10;
    if (cy > y + h - 100) break;
  }
  const mem = [...game.run.memory.ivo.map((m) => `Ivo remembers: ${m}`), ...game.run.memory.mara.map((m) => `Mara remembers: ${m}`)];
  if (mem.length > 0) {
    text(ctx, 'REPUTATIONS', x + 28, y + h - 74, 11, 'rgba(232,197,121,0.85)', { spacing: 1.5 });
    mem.slice(0, 2).forEach((m, i) => text(ctx, m, x + 28, y + h - 54 + i * 17, 12, 'rgba(222,208,188,0.9)'));
  }
  button(ctx, game, { x: x + w - 118, y: y + h - 46, w: 90, h: 30 }, { label: 'Close', hotkey: 'J', size: 12, id: 'closeOverlay' });
}

function drawHint(ctx, game) {
  if (!game.run.hintOpen) return;
  const w = 700;
  const h = 290;
  const x = (CANVAS.width - w) / 2;
  const y = 150;
  veil(ctx);
  panel(ctx, x, y, w, h, { top: 'rgba(12,26,32,0.98)', bottom: 'rgba(6,14,18,0.99)' });
  text(ctx, 'How to Investigate', x + 28, y + 40, 23, C.brass2, { font: FONT.display, weight: 600 });
  const rows = [
    'Move — click the flagstones or the thing you want; a second click hurries him along.',
    'Look — click a glowing thing with empty hands; Use — hold an item, then click it on a thing.',
    'Combine — with an item in hand, click another item. Talk — click a person: they remember you.',
    'Keys — 1–6 take an item, J journal, M sound, ? this card, Esc puts things down.',
  ];
  rows.forEach((row, i) => text(ctx, row, x + 28, y + 74 + i * 24, 13, '#e8e0cc'));
  text(ctx, `Next, most likely: ${nextHint(game.run)}`, x + 28, y + 196, 13, '#ffe6b0', { weight: 600 });
  text(ctx, `Stand in the ${SCENE_TITLES[hintScene(game.run)].toLowerCase()}.`, x + 28, y + 216, 11.5, 'rgba(190,214,208,0.72)');
  button(ctx, game, { x: x + w - 118, y: y + h - 46, w: 90, h: 30 }, { label: 'Close', hotkey: '?', size: 12, id: 'closeOverlay' });
}

function drawInspect(ctx, game) {
  const id = game.run.inspectItem;
  if (!id) return;
  const item = ITEMS[id];
  const w = 560;
  const h = 230;
  const x = (CANVAS.width - w) / 2;
  const y = 230;
  veil(ctx);
  panel(ctx, x, y, w, h, { top: 'rgba(22,26,22,0.98)', bottom: 'rgba(9,14,12,0.99)', edge: 'rgba(232,197,121,0.55)' });
  drawItemIcon(ctx, id, x + 34, y + 34, 84);
  text(ctx, item.name, x + 142, y + 58, 22, C.brass2, { font: FONT.display, weight: 600 });
  wrap(ctx, item.blurb, w - 178, `400 14px ${FONT.ui}`)
    .slice(0, 5)
    .forEach((line, i) => text(ctx, line, x + 142, y + 88 + i * 20, 14, '#ece3cf'));
  if (hasItem(game.run, id)) button(ctx, game, { x: x + 34, y: y + h - 48, w: 120, h: 30 }, { label: 'Close', hotkey: 'Esc', size: 12, id: 'closeOverlay' });
}

function drawToast(ctx, game) {
  const toast = game.ui.toast;
  if (!toast || game.ui.time > toast.until) return;
  const fade = Math.min(1, (toast.until - game.ui.time) / 0.6);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = `600 13px ${FONT.ui}`;
  const w = ctx.measureText(toast.text).width + 40;
  ctx.beginPath();
  ctx.roundRect((CANVAS.width - w) / 2, 66, w, 30, 15);
  ctx.fillStyle = 'rgba(10,24,30,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,206,132,0.85)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  text(ctx, toast.text, CANVAS.width / 2, 86, 13, '#ffe9bd', { align: 'center', weight: 600 });
  ctx.restore();
}

function drawTitle(ctx, game) {
  if (!game.run.titleOpen) return;
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  g.addColorStop(0, 'rgba(3,8,11,0.94)');
  g.addColorStop(0.55, 'rgba(4,12,17,0.86)');
  g.addColorStop(1, 'rgba(2,6,9,0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.save();
  ctx.strokeStyle = 'rgba(143,214,188,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(CANVAS.width / 2, 330, 150 + i * 62 + Math.sin(game.ui.time * 0.6 + i) * 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  text(ctx, 'THE', CANVAS.width / 2, 214, 15, 'rgba(206,226,218,0.75)', { align: 'center', spacing: 8 });
  text(ctx, 'Verdigris Bell', CANVAS.width / 2, 292, 68, C.brass2, { font: FONT.display, align: 'center', weight: 600, shadow: 'rgba(232,197,121,0.45)', blur: 24 });
  text(ctx, 'A Kestrel Quay mystery in three rooms', CANVAS.width / 2, 330, 16, 'rgba(220,232,226,0.88)', { align: 'center' });
  text(ctx, 'The tide is twenty minutes out. The gate is seized. The bell will not ring.', CANVAS.width / 2, 386, 14, 'rgba(198,214,206,0.75)', { align: 'center' });
  button(ctx, game, { x: CANVAS.width / 2 - 130, y: 430, w: 260, h: 48 }, { label: 'Begin Investigation', size: 15, radius: 10, id: 'begin' });
  text(ctx, 'or press Enter', CANVAS.width / 2, 500, 11.5, 'rgba(190,210,204,0.65)', { align: 'center' });
}

function drawFinale(ctx, game) {
  const f = game.run.finale;
  if (!f) return;
  // a thin veil only: the ringing harbour above the card is half the reward
  ctx.save();
  ctx.fillStyle = 'rgba(2,6,10,0.34)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.restore();
  const w = 840;
  const h = 340;
  const x = 220;
  const y = 272;
  panel(ctx, x, y, w, h, { top: 'rgba(26,26,20,0.97)', bottom: 'rgba(9,12,12,0.99)', edge: 'rgba(232,197,121,0.65)', radius: 16 });
  text(ctx, f.title, x + 32, y + 42, 27, C.brass2, { font: FONT.display, weight: 600, shadow: 'rgba(232,197,121,0.4)', blur: 16 });
  text(ctx, f.subtitle, x + 34, y + 62, 11.5, 'rgba(206,216,206,0.72)');
  let ly = y + 88;
  for (const line of f.lines) {
    for (const l of wrap(ctx, line, w - 76, `400 13.5px ${FONT.ui}`)) {
      if (ly > y + 140) break;
      text(ctx, l, x + 34, ly, 13.5, '#f1e8d5');
      ly += 17;
    }
  }
  const memY = y + 160;
  text(ctx, 'WHAT THEY REMEMBER', x + 34, memY, 10.5, 'rgba(232,197,121,0.85)', { spacing: 2 });
  if (f.memories.length === 0) text(ctx, 'Nobody in Kestrel Quay remembers anything you did.', x + 34, memY + 17, 12, 'rgba(212,206,192,0.85)');
  f.memories.slice(0, 3).forEach((memory, i) => text(ctx, `${memory.npc} — ${memory.tag}`, x + 34, memY + 17 + i * 15, 12.5, '#e8dcc2'));
  f.epilogue
    .slice(0, 2)
    .forEach((line, i) => text(ctx, wrap(ctx, line, w - 260, `400 12.5px ${FONT.ui}`)[0] ?? '', x + 34, y + h - 112 + i * 20, 12.5, 'rgba(206,220,212,0.9)'));
  text(ctx, f.verdict, x + 34, y + h - 62, 12.5, '#ffe9bd', { weight: 600 });
  text(ctx, f.score.join(' · '), x + 34, y + h - 42, 11, 'rgba(190,210,204,0.75)');
  button(ctx, game, { x: x + w - 178, y: y + h - 74, w: 146, h: 42 }, { label: 'Play Again', size: 14, radius: 9, id: 'playAgain' });
}

// ---------------------------------------------------------------- the frame

export function drawHud(ctx, game) {
  const playing = !game.run.titleOpen && !game.run.finale;
  if (playing) drawHotspots(ctx, game);
  drawTopBar(ctx, game);
  if (playing) drawDialogue(ctx, game);
  drawInventory(ctx, game);
  drawToast(ctx, game);
  drawJournal(ctx, game);
  drawHint(ctx, game);
  drawInspect(ctx, game);
  drawTitle(ctx, game);
  drawFinale(ctx, game);
  drawCursor(ctx, game);
}
