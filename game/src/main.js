// main.js — the bootstrap and the loop. It owns the canvas, maps mouse and keyboard onto the run,
// walks Corin at a fixed step, and paints each frame in one order: painted room, moving
// atmosphere, people, the bell's last light, then the whole HUD. Nothing here decides a puzzle;
// it asks puzzles.js, dialogue.js and ui-hud.js instead.

import { CANVAS, ITEMS, TIMING } from './config.js';
import { chooseOption, closeDialogue } from './dialogue.js';
import { drawCorin, drawIvo, drawMara } from './art-characters.js';
import { paintAmbient, paintBackground, paintFinaleGlow } from './art-painter.js';
import { createRun, clearSelection, hasItem, inspectItem, selectItem } from './state.js';
import { distance, standFor, startWalk, stepWalk } from './pathing.js';
import { getScene, hotspotAt } from './scenes.js';
import { buildFinale, combine, interact, travelTo } from './puzzles.js';
import { drawHud, hudHit, resetHud } from './ui-hud.js';
import { readShot, stageShot } from './shots.js';
import * as audio from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });

const game = {
  run: createRun(7),
  ui: { mouse: { x: 640, y: 400 }, pointerInside: false, hover: null, time: 0, toast: null, noteUntil: 0, shotMode: false, stepAt: 0 },
};

game.setRun = (run) => {
  if (run) game.run = run;
  return game.run;
};

/** Narration goes through the same dialogue box, in Corin's own voice. */
game.say = (run, line) => {
  game.ui.noteUntil = game.ui.time + 8;
  return { ...run, narration: line };
};

game.sfx = (name) => audio.play(name);

game.toast = (line) => {
  game.ui.toast = { text: line, until: game.ui.time + TIMING.toastSeconds };
};

game.reachFinale = (run) => {
  const next = { ...run, finale: buildFinale(run), dialogue: null, narration: null, pending: null };
  game.run = next;
  game.ui.toast = null;
  audio.play('bell');
  return next;
};

// ---------------------------------------------------------------- canvas size and pointer

let dpr = 1;

function fitCanvas() {
  dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  canvas.width = Math.round(CANVAS.width * dpr);
  canvas.height = Math.round(CANVAS.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const toStage = (event) => {
  const r = canvas.getBoundingClientRect();
  return { x: ((event.clientX - r.left) / r.width) * CANVAS.width, y: ((event.clientY - r.top) / r.height) * CANVAS.height };
};

// ---------------------------------------------------------------- the satchel, top bar and keys

function begin() {
  if (!game.run.titleOpen) return;
  audio.unlock();
  game.run = { ...game.run, titleOpen: false };
  audio.play('whoosh');
  game.toast('Kestrel Quay · twenty minutes to the spring tide.');
}

function restart() {
  game.run = { ...createRun(game.run.seed), titleOpen: false };
  game.ui.toast = null;
  game.ui.hover = null;
  game.ui.noteUntil = 0;
  audio.play('whoosh');
}

const toggle = (field) => {
  game.run = { ...game.run, [field]: !game.run[field] };
  audio.play('page');
};

function toggleSound() {
  game.run = { ...game.run, muted: audio.setMuted(!game.run.muted) };
  audio.play('click');
}

function inspectHeld() {
  if (!game.run.selected) {
    game.toast('Take an item in hand first — click it in the satchel.');
    audio.play('fail');
    return;
  }
  game.run = inspectItem(game.run, game.run.selected);
  audio.play('click');
}

function combineHint() {
  if (!game.run.selected) {
    game.toast('Take an item in hand, then click a second item to try them together.');
    audio.play('fail');
    return;
  }
  game.toast(`${ITEMS[game.run.selected].name} in hand — click a second item to combine the two.`);
  audio.play('click');
}

/** Slot `index` is an index into the run's own inventory, so held items stay packed from slot one. */
function slotClick(index) {
  const id = game.run.inventory[index];
  if (!id) {
    audio.play('fail');
    return;
  }
  if (game.run.selected && game.run.selected !== id) {
    game.run = combine(game, game.run.selected, id);
    return;
  }
  game.run = selectItem(game.run, id);
  audio.play('click');
}

// ---------------------------------------------------------------- walking

/** Walk to a hotspot and do the thing on arrival; a second click snaps him across. */
function approach(spot) {
  const run = game.run;
  const scene = getScene(run.scene);
  const stand = standFor(scene, spot);
  if (distance(run.player.x, run.player.y, stand.x, stand.y) < 30 && !run.player.walking) {
    interact(game, spot);
    return;
  }
  startWalk(run.player, scene, stand.x, stand.y, run.player.walking);
  run.pending = spot;
  game.run = { ...run };
  audio.play('step');
}

function walkTo(x, y) {
  const run = game.run;
  startWalk(run.player, getScene(run.scene), x, y, run.player.walking);
  run.pending = null;
  game.run = { ...run };
}

// ---------------------------------------------------------------- clicks

const isModalOpen = () => {
  const run = game.run;
  return run.titleOpen || Boolean(run.finale) || run.journalOpen || run.hintOpen || Boolean(run.inspectItem);
};

function handleRegion(region) {
  switch (region.id) {
    case 'travel':
      travelTo(game, region.data);
      break;
    case 'journal':
      toggle('journalOpen');
      break;
    case 'hint':
      toggle('hintOpen');
      break;
    case 'audio':
      toggleSound();
      break;
    case 'slot':
      slotClick(region.data);
      break;
    case 'inspect':
      inspectHeld();
      break;
    case 'combine':
      combineHint();
      break;
    case 'clear':
      game.run = clearSelection(game.run);
      audio.play('click');
      break;
    case 'choice':
      game.setRun(chooseOption(game, region.data));
      break;
    case 'closeOverlay':
      game.run = { ...game.run, journalOpen: false, hintOpen: false, inspectItem: null };
      audio.play('page');
      break;
    case 'begin':
      begin();
      break;
    case 'playAgain':
      restart();
      break;
  }
}

function onClick(event) {
  audio.unlock();
  const point = toStage(event);
  game.ui.mouse = point;
  game.ui.pointerInside = true;
  const run = game.run;

  if (run.titleOpen) return begin();
  if (run.finale) {
    if (hudHit(point.x, point.y)?.id === 'playAgain') restart();
    return;
  }
  if (run.inspectItem) {
    game.run = { ...run, inspectItem: null };
    return;
  }
  if (run.journalOpen || run.hintOpen) {
    const region = hudHit(point.x, point.y);
    if (!region || region.id === 'closeOverlay') {
      game.run = { ...run, journalOpen: false, hintOpen: false };
      audio.play('page');
    } else if (region.id !== 'slot') handleRegion(region);
    return;
  }
  const region = hudHit(point.x, point.y);
  if (region) return handleRegion(region);
  const spot = hotspotAt(getScene(run.scene), point.x, point.y);
  if (spot) return approach(spot);
  if (point.y > 400) walkTo(point.x, point.y);
}

function onRightClick(event) {
  event.preventDefault();
  const point = toStage(event);
  game.ui.mouse = point;
  const region = hudHit(point.x, point.y);
  if (region?.id === 'slot') {
    const id = game.run.inventory[region.data];
    if (id) {
      game.run = inspectItem(game.run, id);
      audio.play('click');
    }
    return;
  }
  game.run = clearSelection(game.run);
  const spot = hotspotAt(getScene(game.run.scene), point.x, point.y);
  if (spot && !isModalOpen()) approach(spot);
}

function onKey(event) {
  const key = event.key;
  if ((key === 'Enter' || key === ' ') && game.run.titleOpen) {
    event.preventDefault();
    return begin();
  }
  if (key === 'Escape') {
    if (game.run.inspectItem) game.run = { ...game.run, inspectItem: null };
    else if (game.run.journalOpen || game.run.hintOpen) game.run = { ...game.run, journalOpen: false, hintOpen: false };
    else if (game.run.dialogue) game.run = closeDialogue(game.run);
    else game.run = clearSelection(game.run);
    audio.play('page');
    return;
  }
  if (game.run.titleOpen || game.run.finale) return;
  if (key === 'j' || key === 'J') toggle('journalOpen');
  else if (key === 'm' || key === 'M') toggleSound();
  else if (key === '?' || key === 'h' || key === 'H') toggle('hintOpen');
  else if (key >= '1' && key <= '6') slotClick(Number(key) - 1);
  else if (key === 'c' || key === 'C') combineHint();
  else if (key === 'i' || key === 'I') inspectHeld();
}

// ---------------------------------------------------------------- the loop

const STEP = 1 / 120;
let accumulator = 0;
let lastTime = 0;
let frames = 0;

function updateHover() {
  if (game.ui.shotMode) return;
  if (isModalOpen() || !game.ui.pointerInside) {
    game.ui.hover = null;
    return;
  }
  const p = game.ui.mouse;
  game.ui.hover = hudHit(p.x, p.y) ? null : hotspotAt(getScene(game.run.scene), p.x, p.y);
}

function update(dt) {
  game.ui.time += dt;
  const run = game.run;
  if (run.titleOpen || run.finale) return;
  const arrived = stepWalk(run.player, getScene(run.scene), dt);
  if (run.player.walking && game.ui.time - game.ui.stepAt > 0.26) {
    game.ui.stepAt = game.ui.time;
    audio.play('step');
  }
  if (arrived) {
    const pending = run.pending;
    run.pending = null;
    if (pending) interact(game, pending);
  }
  updateHover();
}

function drawPeople() {
  const run = game.run;
  const scene = getScene(run.scene);
  const time = game.ui.time;
  if (scene.actors.ivo) drawIvo(ctx, scene.actors.ivo.x, scene.actors.ivo.y, { time, height: 200 });
  if (scene.actors.mara) drawMara(ctx, scene.actors.mara.x, scene.actors.mara.y, { time, height: 196 });
  drawCorin(ctx, run.player.x, run.player.y, { time, facing: run.player.facing, walking: run.player.walking });
}

function render() {
  resetHud();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  g.addColorStop(0, '#050d13');
  g.addColorStop(0.7, '#0a1a22');
  g.addColorStop(1, '#040a0e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  paintBackground(ctx, game.run.scene, game.run.seed);
  paintAmbient(ctx, game.run.scene, game.ui.time, game.run.seed);
  if (!game.run.titleOpen) drawPeople();
  if (game.run.finale) paintFinaleGlow(ctx, game.ui.time);
  drawHud(ctx, game);
  frames++;
  if (game.ui.shotMode && frames >= 2 && !window.__shotReady) window.__shotReady = true;
}

function frame(now) {
  const delta = lastTime === 0 ? STEP : Math.min(TIMING.maxDelta, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += delta;
  let guard = 0;
  while (accumulator >= STEP && guard < 8) {
    update(STEP);
    accumulator -= STEP;
    guard++;
  }
  render();
  window.requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- boot

function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  canvas.addEventListener('mousemove', (event) => {
    game.ui.mouse = toStage(event);
    game.ui.pointerInside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    game.ui.pointerInside = false;
    game.ui.hover = null;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 2) onRightClick(event);
    else if (event.button === 0) onClick(event);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', onKey);

  const { shot, seed } = readShot();
  game.run = createRun(seed);
  if (shot) stageShot(game, shot, seed);
  window.__game = game;
  window.requestAnimationFrame(frame);
}

boot();
