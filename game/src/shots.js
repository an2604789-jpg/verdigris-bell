// shots.js — the deterministic stagings behind `?shot=…`. Each one builds a real run at a real
// moment of the investigation (never a mock drawing) and parks the pointer on the thing the
// screenshot is about, so the cover, the foundry, the lens-room and the ending are captured from
// the game's own code, with no title overlay and nothing to wait for.

import { GROUND_Y } from './config.js';
import { hotspotById, hotspotCentre, getScene } from './scenes.js';
import { buildFinale } from './puzzles.js';
import { createRun, remember, withClue, withDialogue, withFlag, withFlags, withItem, withScene } from './state.js';

export const SHOT_NAMES = ['courtyard', 'foundry', 'observatory', 'finale'];

/** Every flag an evening of careful work leaves behind; a shot takes the subset it needs. */
const CARE = {
  metIvo: true,
  metMara: true,
  readLedgerBeforeAsking: true,
  forcedGrate: true,
  returnedLoupe: true,
  harmonicClue: true,
  drawerOpen: true,
  temperedFork: true,
  rangCrackedBell: true,
  gateKeyGiven: true,
  wheelLoosened: true,
  gateUnlocked: true,
};

/** Which shot the page was asked for, and the seed that keeps its specks and ripples identical. */
export function readShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed'));
  return { shot: SHOT_NAMES.includes(shot) ? shot : null, seed: Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 7 };
}

const gear = (run, ids) => ids.reduce((acc, id) => withItem(acc, id), run);

const standAt = (run, x, facing = 1) => {
  run.player = { x, y: GROUND_Y + 4, tx: x, ty: GROUND_Y + 4, facing, walking: false };
  return run;
};

/** The cover: the moonlit courtyard, Ivo greeting Corin, the seized gate wheel under the cursor. */
function stageCourtyard(seed) {
  let run = withScene(createRun(seed), 'courtyard');
  run.titleOpen = false;
  // an early evening: only the courtyard has been seen, so nothing in the bar presumes other rooms
  run = withFlags(run, { metIvo: false, readLedgerBeforeAsking: true });
  run = gear(run, ['brassLoupe', 'saltVial']);
  run = withClue(run, 'ledger', 'Hesper’s ledger, third line: the gate lifts for a note, not a wheel.');
  run = withClue(run, 'loupe', 'A brass loupe lay in the silt under the drain grate, K. M. cut under the rim.');
  run = standAt(withDialogue(run, 'ivo', 'greet'), 890);
  return { run, hover: 'gateWheel' };
}

/** The foundry: the furnace against the verdigris, and Mara remembering her loupe. */
function stageFoundry(seed) {
  let run = withScene(createRun(seed), 'foundry');
  run.titleOpen = false;
  run.visited.courtyard = true;
  run.visited.observatory = true;
  run = withFlags(run, { ...CARE, temperedFork: false, rangCrackedBell: false, gateKeyGiven: false, gateUnlocked: false });
  run = gear(run, ['tuningFork', 'tideRubbing', 'saltVial']);
  run = remember(run, 'mara', 'Returned Loupe');
  run = withClue(run, 'harmonic', 'Mara: the great bell wants one hundred and seventy-four, the drowned quarter’s note.');
  run = withClue(run, 'quench', 'A quenched fork holds a true pitch; a warm one wavers.');
  run = standAt(withDialogue(run, 'mara', 'greet'), 490);
  return { run, hover: null };
}

/** The lens-room: the dial open at close range, both rings on their marks, ready to lock. */
function stageObservatory(seed) {
  let run = withScene(createRun(seed), 'observatory');
  run.titleOpen = false;
  run.visited.courtyard = true;
  run.visited.foundry = true;
  run = withFlags(run, CARE);
  run = gear(run, ['tideRubbing', 'saltVial', 'starPrism', 'tuningFork']);
  run = remember(run, 'mara', 'Returned Loupe');
  run = remember(run, 'ivo', 'You Rang the Cracked Bell');
  run = withClue(run, 'pitch', 'The cracked resonator answered at 174 — the drowned quarter. The great bell wants the same pitch.');
  run = standAt(run, 785);
  run.puzzle = { id: 'astrolabe', tideAngle: 4, pitchHz: 174, rubbingPlaced: true, prismPlaced: true, solved: false };
  run.dialogue = null;
  run.narration = null;
  return { run, hover: null };
}

/** The ending: the gate hoisted, the bell ringing, the harbour coming home under a small plaque. */
function stageFinale(seed) {
  let run = withScene(createRun(seed), 'courtyard');
  run.titleOpen = false;
  run.visited.foundry = true;
  run.visited.observatory = true;
  run = withFlags(withFlags(run, CARE), { alignedByRubbing: true, beamAligned: true, shutterOpen: true, bellRung: true });
  run = gear(run, ['saltVial', 'tideRubbing', 'tuningFork', 'starPrism', 'gateKey']);
  run = remember(run, 'ivo', 'Read the Ledger First');
  run = remember(run, 'ivo', 'You Rang the Cracked Bell');
  run = remember(run, 'mara', 'Returned Loupe');
  run = withClue(run, 'gateOpen', 'The storm-gate stands a hand’s width up. It rises for the bell’s note now.');
  run = withClue(run, 'shutterOpen', 'The storm shutter is up: the great bell can breathe, and be struck.');
  // Corin waits on the dry quay beside the gate housing, turned to watch the boats come in
  run = standAt(run, 420, -1);
  run.dialogue = null;
  run.narration = null;
  run.finale = buildFinale(run);
  return { run, hover: null };
}

const STAGERS = { courtyard: stageCourtyard, foundry: stageFoundry, observatory: stageObservatory, finale: stageFinale };

/** Put the game into exactly the state a shot name names, pointer and all. */
export function stageShot(game, name, seed = 7) {
  const staged = (STAGERS[name] ?? stageCourtyard)(seed);
  game.run = staged.run;
  game.ui.shotMode = true;
  game.ui.shot = name;
  game.ui.time = 1.35;
  game.ui.toast = null;
  game.ui.noteUntil = 0;
  const spot = staged.hover ? hotspotById(getScene(staged.run.scene), staged.hover) : null;
  game.ui.hover = spot;
  game.ui.mouse = spot ? hotspotCentre(spot) : null;
  game.ui.pointerInside = Boolean(spot);
  return game.run;
}
