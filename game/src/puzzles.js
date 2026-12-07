// puzzles.js — what every hotspot does, what each item does to it, which two items combine, the
// Brass Astrolabe close-up, and how the evening ends. The chain is clue-driven: brine eats salt,
// a quenched fork holds a true pitch, a fine reading needs a loupe or a founder's ear, and the
// bell lifts the gate that the wheel alone cannot. Nothing here draws; it changes the run and
// says a line about it.

import { ITEMS, VERB } from './config.js';
import { entryFor, getScene } from './scenes.js';
import { giveLoupeBack, startDialogue } from './dialogue.js';
import { armCombine, clearSelection, hasFlag, hasItem, withClue, withFlag, withFlags, withItem, withScene } from './state.js';

export const labelFor = (run, hotspot) => (typeof hotspot.label === 'function' ? hotspot.label(run) : hotspot.label);

/** The verb the cursor pill shows: a held item turns every hotspot into "Use <item>". */
export function verbFor(run, hotspot) {
  if (run.selected) return `${VERB.use} ${ITEMS[run.selected].name}`;
  if (hotspot.kind === 'talk') return VERB.talk;
  if (hotspot.kind === 'exit') return hotspot.exit === 'observatory' ? VERB.ascend : VERB.enter;
  return VERB.inspect;
}

export const pillText = (run, hotspot) => `${verbFor(run, hotspot)} · ${labelFor(run, hotspot)}`;

/** Walk Corin through a doorway: he arrives at the entry that matches where he came from. */
export function travelTo(game, sceneId, from = game.run.scene) {
  const run = game.run;
  const scene = getScene(sceneId);
  const first = !run.visited[sceneId];
  const entry = entryFor(sceneId, from);
  const next = withScene(run, sceneId);
  next.player = { ...next.player, x: entry.x, y: entry.y, tx: entry.x, ty: entry.y, walking: false, facing: entry.facing };
  next.narration = null;
  next.pending = null;
  next.puzzle = null;
  game.sfx('whoosh');
  game.setRun(first && sceneId === 'observatory' ? startDialogue(next, 'corin', 'observatory', game) : next);
}

// ---------------------------------------------------------------- the Brass Astrolabe close-up

export const ASTROLABE = { tideSteps: 12, tideTarget: 4, hzMin: 140, hzMax: 208, hzStep: 2, hzTarget: 174 };

/** Where the close-up sits on the stage: the rings main.js hit-tests and ui-hud.js paints. */
export const ASTROLABE_VIEW = { cx: 535, cy: 366, rOuter: 164, rTide: 132, rPitch: 92, rHub: 46 };

export const freshPuzzle = () => ({ id: 'astrolabe', tideAngle: 0, pitchHz: 152, rubbingPlaced: false, prismPlaced: false, solved: false });

/** True when the rubbing is braced and both rings sit on their marks; the alignment can lock. */
export const puzzleSolved = (puzzle) =>
  Boolean(puzzle) && puzzle.rubbingPlaced && puzzle.tideAngle === ASTROLABE.tideTarget && puzzle.pitchHz === ASTROLABE.hzTarget;

/** The one-sentence status the close-up prints under the dial. */
export function astrolabeStatus(run) {
  const p = run.puzzle;
  if (!p) return '';
  if (p.solved) return 'Held. The dial keeps the drowned quarter.';
  const tide = p.tideAngle === ASTROLABE.tideTarget;
  const pitch = p.pitchHz === ASTROLABE.hzTarget;
  if (!p.rubbingPlaced) return 'Brace the rubbing to read the graduations.';
  if (tide && pitch) return 'Marks aligned · press Enter to lock.';
  if (!tide && !pitch) return 'Turn the ring to the flood and slide the needle to the pitch.';
  return tide ? 'Tide on its mark · the needle still wants the pitch.' : 'Pitch is true · the ring still wants the flood.';
}

/**
 * Open the dial. `opts.rubbing` / `opts.prism` seat those items first and `opts.say` is the line
 * Corin thinks on arrival, so an item used on the astrolabe lands in the close-up already holding
 * what was just used. Once the dial is held on the mark the close-up closes again, and only the
 * star-glass has anything left to do there.
 */
export function openAstrolabePuzzle(game, run, opts = {}) {
  if (hasFlag(run, 'alignedByRubbing')) {
    if (opts.say) return game.say(run, opts.say);
    if (opts.prism === true && hasItem(run, 'starPrism') && !hasFlag(run, 'beamAligned')) return alignBeam(game, run);
    return game.say(
      run,
      hasFlag(run, 'beamAligned')
        ? 'The beam already lies along the shutter’s track, thin and steady.'
        : 'The rubbing is braced and the needle set. Nothing to do but let one star through the glass.',
    );
  }
  game.sfx('page');
  let next = { ...run, puzzle: freshPuzzle(), dialogue: null, narration: opts.say ?? null, pending: null, selected: null, combineMode: false };
  if (opts.rubbing === true) next = placeRubbing(game, next);
  if (opts.prism === true) next = placePrism(game, next);
  return next;
}

/** Turn the Tide Ring by `steps` detents, or nudge the Harmonic Needle by `steps` of two hertz. */
export function adjustAstrolabe(game, run, ring, steps) {
  const puzzle = run.puzzle;
  if (!puzzle || puzzle.solved) return run;
  const to =
    ring === 'tide'
      ? Math.max(0, Math.min(ASTROLABE.tideSteps - 1, puzzle.tideAngle + Math.round(steps)))
      : Math.max(ASTROLABE.hzMin, Math.min(ASTROLABE.hzMax, puzzle.pitchHz + Math.round(steps) * ASTROLABE.hzStep));
  if (to === puzzle[ring === 'tide' ? 'tideAngle' : 'pitchHz']) return run;
  game.sfx('tick');
  game.tone(ring === 'tide' ? (to === ASTROLABE.tideTarget ? ASTROLABE.hzTarget : 120 + to * 9) : to);
  return { ...run, puzzle: { ...puzzle, [ring === 'tide' ? 'tideAngle' : 'pitchHz']: to } };
}

/** Lay the tide-chart rubbing on the brass, or refuse it when Corin cannot read the graduations. */
export function placeRubbing(game, run) {
  const puzzle = run.puzzle;
  if (!puzzle || puzzle.rubbingPlaced || !hasItem(run, 'tideRubbing')) return run;
  if (!hasItem(run, 'brassLoupe') && !hasFlag(run, 'harmonicClue')) {
    game.sfx('fail');
    return game.say(run, 'The chart’s ink is coarse and the dial’s graduations finer than my eyes. I need the loupe — or an ear I trust.');
  }
  game.sfx('page');
  return { ...run, puzzle: { ...puzzle, rubbingPlaced: true }, narration: 'Paper over brass, charcoal side down. The drowned quarter shows through the grain; now the tide ring and the needle.' };
}

/** Seat the star-glass in the dial's cradle. It only takes a beam once the dial is aligned. */
export function placePrism(game, run) {
  const puzzle = run.puzzle;
  if (!puzzle || puzzle.prismPlaced || !hasItem(run, 'starPrism')) return run;
  const next = { ...run, puzzle: { ...puzzle, prismPlaced: true, rubbingPlaced: true } };
  if (hasFlag(run, 'alignedByRubbing')) return alignBeam(game, next);
  game.sfx('chime');
  return game.say(next, 'The prism throws a smear of starlight across the dome until the dial holds an alignment. Set the tide ring and the needle first.');
}

/** Hold the dial: brace the rubbing, then lock the alignment when both rings sit on their marks. */
export function settleAstrolabe(game, run) {
  const braced = run.puzzle?.rubbingPlaced ? run : placeRubbing(game, run);
  const puzzle = braced.puzzle;
  if (!puzzle || puzzle.solved || !puzzleSolved(puzzle)) return braced;
  game.sfx('chord');
  game.toast('The astrolabe holds the drowned quarter.');
  let next = withClue(withFlag(braced, 'alignedByRubbing'), 'aligned', 'The astrolabe is aligned: the rubbing braced to the needle at the drowned quarter.');
  next = withClue(next, 'pitch', 'The dial’s harmonic needle settled at 174 — the drowned quarter’s note.');
  next = { ...next, puzzle: { ...puzzle, solved: true } };
  if (puzzle.prismPlaced) return alignBeam(game, next);
  return game.say(next, 'The needle comes down on the drowned quarter and stays. The dial holds it. It wants the star-glass now, and one star behind it.');
}

export function closeAstrolabePuzzle(game, run) {
  if (!run.puzzle) return run;
  game.sfx('page');
  return { ...run, puzzle: null };
}

/** Which control of the close-up a stage point falls on: one of the rings, or the hub. */
export function astrolabeHit(x, y) {
  const v = ASTROLABE_VIEW;
  const d = Math.hypot(x - v.cx, y - v.cy);
  if (d > v.rOuter) return null;
  if (d >= v.rTide) return 'tide';
  if (d >= v.rPitch) return 'pitch';
  return d <= v.rHub ? 'hub' : null;
}

/**
 * A press or a drag on the dial: the tide ring follows the pointer's bearing around it and the
 * harmonic needle follows its distance from the hub, so both can simply be dragged. A press on
 * the hub seats the star-glass, which is what the prism is for.
 */
export function astrolabePointer(game, run, x, y, drag = false) {
  const puzzle = run.puzzle;
  const hit = astrolabeHit(x, y);
  if (!puzzle || !hit) return run;
  if (hit === 'hub') return drag ? run : placePrism(game, run);
  const v = ASTROLABE_VIEW;
  const before = `${puzzle.tideAngle}:${puzzle.pitchHz}`;
  let next;
  if (hit === 'tide') {
    const bearing = (Math.atan2(x - v.cx, v.cy - y) + Math.PI * 2) % (Math.PI * 2);
    next = { ...run, puzzle: { ...puzzle, tideAngle: Math.round((bearing / (Math.PI * 2)) * ASTROLABE.tideSteps) % ASTROLABE.tideSteps } };
  } else {
    const k = Math.max(0, Math.min(1, (Math.hypot(x - v.cx, y - v.cy) - v.rPitch) / (v.rTide - v.rPitch)));
    const hz = ASTROLABE.hzMin + Math.round((k * (ASTROLABE.hzMax - ASTROLABE.hzMin)) / ASTROLABE.hzStep) * ASTROLABE.hzStep;
    next = { ...run, puzzle: { ...puzzle, pitchHz: hz } };
  }
  if (`${next.puzzle.tideAngle}:${next.puzzle.pitchHz}` === before) return run;
  game.sfx('tick');
  game.tone(hit === 'tide' ? (next.puzzle.tideAngle === ASTROLABE.tideTarget ? ASTROLABE.hzTarget : 120 + next.puzzle.tideAngle * 9) : next.puzzle.pitchHz);
  return next;
}

/** Arrow keys turn the rings, Enter holds the dial, R and P seat the rubbing and the prism. */
export function astrolabeKey(game, run, key) {
  if (!run.puzzle) return null;
  if (key === 'ArrowLeft' || key === 'ArrowRight') return adjustAstrolabe(game, run, 'tide', key === 'ArrowRight' ? 1 : -1);
  if (key === 'ArrowUp' || key === 'ArrowDown') return adjustAstrolabe(game, run, 'pitch', key === 'ArrowUp' ? 1 : -1);
  if (key === 'Enter') return settleAstrolabe(game, run);
  if (key === 'r' || key === 'R') return placeRubbing(game, run);
  if (key === 'p' || key === 'P') return placePrism(game, run);
  return null;
}

function alignBeam(game, run) {
  if (hasFlag(run, 'beamAligned')) return run;
  game.sfx('chime');
  const next = withClue(withFlag(run, 'beamAligned'), 'beam', 'The star-glass beam lies along the shutter’s track: the winch will turn now.');
  return game.say(next, 'Aligned, the prism splits one star into a blade that crosses the dome and lies flat along the shutter’s track. Light first. Iron after.');
}

// ---------------------------------------------------------------- inspecting a thing

const INSPECT = {
  gateWheel(game, run) {
    if (hasFlag(run, 'gateUnlocked')) return game.say(run, 'The rim turns in its clears; the storm-gate hangs a hand’s width up and waits for a note it can hear.');
    if (hasFlag(run, 'wheelLoosened')) return game.say(run, 'The brine has done its work: the rim turns to the end of its travel and the lock stops it. Ivo keeps the key.');
    return game.say(
      withClue(run, 'wheelSalt', 'The gate wheel is fused with salt. Brine is the only thing that will free the trunnions.'),
      'A verdigris drum of bronze on four trunnions, and salt has fused every one. Brine would eat that salt; muscle will only shear the wheel.',
    );
  },

  tideLedger(game, run) {
    const next = withClue(
      !hasFlag(run, 'metIvo') ? withFlag(run, 'readLedgerBeforeAsking') : run,
      'ledger',
      'Hesper’s ledger, third line: the Verdigris Bell lifts the storm-gate at the flood, and when its tongue is cracked the founder’s fork may speak in its place. High water 00:04.',
    );
    return game.say(
      next,
      'Hesper’s tide ledger, cut into the stone standing up, the way she read everything. “The Bell lifts the storm-gate at the flood; when its tongue is cracked, the founder’s fork may speak in its place.” High water, four minutes past midnight.',
    );
  },

  drainGrate(game, run) {
    if (hasFlag(run, 'forcedGrate')) return game.say(run, 'The grate hangs open on one hinge. Cold water beneath, a lost button, and nowhere else to look.');
    return game.say(
      withClue(run, 'grateRust', 'The drain grate is rusted shut, with something brass caught in the silt beneath.'),
      'Rust has welded the bars to their frame, and something brass glints in the silt underneath. Brine, not muscle — the bars would break before they lifted.',
    );
  },

  resonator(game, run) {
    if (hasFlag(run, 'rangCrackedBell')) return game.say(run, 'The resonator still holds the note in its crack: one hundred and seventy-four. It has been humming it since I struck it.');
    return game.say(run, 'A cracked bell the size of a washtub, split from crown to lip. It hums when the furnace breathes, as if it wants to be asked properly, in the right key.');
  },

  brineTrough(game, run) {
    return game.say(
      withClue(run, 'trough', 'The brine trough quenches bell-metal: a fork quenched here will hold a true pitch.'),
      'Cold brine, black as a well. Bell-metal is quenched here so it holds a true pitch instead of an opinion.',
    );
  },

  benchDrawer(game, run) {
    if (hasFlag(run, 'drawerOpen')) {
      return game.say(
        run,
        hasFlag(run, 'forcedDrawer')
          ? 'The drawer hangs open on its splinters. Mara has not repaired it, and I do not think she means to.'
          : 'The drawer stands open: fork gone, rubbing gone, and the runners waxed as if nothing had happened.',
      );
    }
    return startDialogue(run, 'corin', 'drawer', game);
  },

  greatBell(game, run) {
    if (!hasFlag(run, 'rangCrackedBell')) return game.say(run, 'The Verdigris Bell: twelve feet of bronze gone green, silent since the gate seized. I do not yet know what note it wants, and a bell asked wrongly is a bell cracked.');
    if (!hasFlag(run, 'shutterOpen')) return game.say(run, 'The storm shutter is down across the crown. Twelve feet of bronze with nothing to breathe, and a crank in the lens-room that will not turn in the dark.');
    if (!hasFlag(run, 'gateUnlocked')) return game.say(run, 'The shutter is up, but the gate below still hangs shut on its key and its salted trunnions. Ring now and I strike a note for nobody.');
    return game.say(run, 'The shutter is up and the gate is free. It wants one clean stroke of a quenched fork, at the drowned quarter, and it wants it now.');
  },

  // the dial opens as a close-up so the alignment is worked by hand, not granted by a click
  astrolabe(game, run) {
    if (hasFlag(run, 'beamAligned')) return game.say(run, 'The beam already lies along the shutter’s track, thin and steady, and the dial holds its alignment like a held breath.');
    if (hasFlag(run, 'alignedByRubbing')) {
      return hasItem(run, 'starPrism')
        ? openAstrolabePuzzle(game, run, { prism: true })
        : game.say(run, 'The needle stands at the drowned quarter and the dial holds it. It wants the star-glass now, and one star behind it.');
    }
    const blind = !hasItem(run, 'brassLoupe') && !hasFlag(run, 'harmonicClue');
    return openAstrolabePuzzle(
      game,
      run,
      blind ? { say: 'A brass dial ringed with graduations finer than a hair, and no way for my eyes to read them. The loupe is Mara’s again, and her note has not been given.' } : {},
    );
  },

  orrery(game, run) {
    return game.say(
      withClue(run, 'highWater', 'The orrery puts high water at 00:04: the gate must be free and the bell ringing before then.'),
      'Brass hoops, a glass moon, and a bead that slides to a stop at four minutes past midnight. The spring tide, on a platter.',
    );
  },

  starPedestal(game, run) {
    return takePrism(game, run);
  },

  winch(game, run) {
    if (!hasFlag(run, 'beamAligned')) return game.say(run, 'A storm-shutter winch with its chain kinked and its worm-gear locked. It turns when the beacon’s beam lies along the track, and the beam is dark.');
    if (hasFlag(run, 'shutterOpen')) return game.say(run, 'The shutter stands open. The chain hangs slack and warm from the drum.');
    game.sfx('winch');
    const next = withClue(withFlag(run, 'shutterOpen'), 'shutterOpen', 'The storm shutter is up: the great bell can breathe, and be struck.');
    return game.say(next, 'The worm-gear takes the light and the chain walks link by link. The shutter grinds up, and the crown of the bell is bare to the night.');
  },
};

/** Lift the star-glass out of its cradle; the pedestal and Corin's opening line share one rule. */
export function takePrism(game, run) {
  if (hasItem(run, 'starPrism') || hasFlag(run, 'prismTaken')) return game.say(run, 'The empty cradle of the star-glass pedestal, its felt worn to the shape of the thing it held.');
  game.sfx('chime');
  game.toast('Taken: Star-Glass Prism.');
  const next = withClue(withItem(withFlag(run, 'prismTaken'), 'starPrism'), 'prism', 'The star-glass prism splits one star into a blade long enough to find a track.');
  return game.say(next, 'The prism sits in its cradle like an egg in a spoon, cold as a well-rope. I take it, and the dome feels the loss.');
}

// ---------------------------------------------------------------- using an item on a thing

const NOT_WANTED = (game, run, hotspot) => game.say(run, `The ${labelFor(run, hotspot).toLowerCase()} has no use for that.`);

const USE = {
  gateWheel: {
    saltVial(game, run) {
      if (hasFlag(run, 'wheelLoosened')) return game.say(run, 'The trunnions are clear; more brine would only wet my boots.');
      game.sfx('salt');
      const next = withClue(withFlag(run, 'wheelLoosened'), 'wheelFree', 'Brine freed the gate wheel’s trunnions. Only the release lock stops it now.');
      return game.say(next, 'Brine sinks into the trunnions. Salt lets go of iron with a sound like a kiss, and the rim turns a finger’s width under my hand.');
    },
    gateKey(game, run) {
      if (!hasFlag(run, 'wheelLoosened')) return game.say(run, 'The key bites, and the rim will not turn: salt still holds the trunnions. Brine first, key after.');
      if (hasFlag(run, 'gateUnlocked')) return game.say(run, 'The gate stands on the bell now. The key has done its work.');
      game.sfx('gate');
      const next = withClue(withFlag(run, 'gateUnlocked'), 'gateOpen', 'The storm-gate is unlocked and standing a hand’s width up. It rises for the bell’s note now.');
      return game.say(next, 'The key bites; the wheel walks a quarter turn. The storm-gate shudders up a hand’s width and stops there, waiting for a note it can hear.');
    },
  },

  drainGrate: {
    saltVial(game, run) {
      if (hasFlag(run, 'forcedGrate')) return game.say(run, 'It is open already, and nothing in the silt is worth the wetting.');
      game.sfx('salt');
      game.toast('Found: Brass Loupe.');
      let next = withFlags(withItem(run, 'brassLoupe'), { forcedGrate: true });
      next = withClue(next, 'loupe', 'Brine lifted the drain grate; a brass loupe lay in the silt beneath it, K. M. cut under the rim.');
      return game.say(next, 'Brine eats the rust and the bars lift on one hinge. In the silt beneath: a brass loupe, K. M. cut under the rim. Mara’s, and she will want it back.');
    },
  },

  tideLedger: {
    brassLoupe(game, run) {
      const next = withClue(run, 'ledgerLoupe', 'Under the loupe, Hesper underlined one word twice: tongue. “When its tongue is cracked…”');
      return game.say(next, 'Under the loupe the third line sharpens, and Hesper has underlined one word twice: tongue. “When its tongue is cracked, the founder’s fork may speak in its place.”');
    },
  },

  resonator: {
    tuningFork(game, run) {
      if (!hasFlag(run, 'temperedFork')) return game.say(run, 'The fork is warm from my coat and the note wavers in it. It wants the trough first, or it will lie to a bell.');
      if (hasFlag(run, 'rangCrackedBell')) return game.say(run, 'The note is already in my ear, and the bell has paid for it in crack.');
      game.sfx('bell');
      const next = withClue(withFlag(run, 'rangCrackedBell'), 'pitch', 'The cracked resonator answered at 174 — the drowned quarter. The great bell wants the same pitch.');
      return game.say(next, 'I strike the quenched fork on the bell’s lip. The crack answers at once: one hundred and seventy-four — the drowned quarter’s note. The Verdigris Bell wants this pitch, and now I have it.');
    },
  },

  brineTrough: {
    tuningFork(game, run) {
      if (hasFlag(run, 'temperedFork')) return game.say(run, 'The fork is quenched already, and honest. The trough has nothing more to teach it.');
      game.sfx('salt');
      const next = withClue(withFlag(run, 'temperedFork'), 'quenched', 'The founder’s fork is quenched: it will hold the pitch it is struck at.');
      return game.say(next, 'I put the fork under the brine. The hiss dies, the steel goes still and certain, and the note in it settles like silt.');
    },
  },

  // every item used on the dial lands in the close-up already holding what was just used
  astrolabe: {
    tideRubbing: (game, run) => openAstrolabePuzzle(game, run, { rubbing: true }),
    starPrism: (game, run) => openAstrolabePuzzle(game, run, { prism: true }),
    brassLoupe: (game, run) =>
      openAstrolabePuzzle(game, run, { say: 'Under the loupe the graduations come up sharp as herringbone. Now the chart, braced against the needle.' }),
    tuningFork: (game, run) =>
      openAstrolabePuzzle(game, run, { say: 'The fork’s note is close enough to tune by, but the dial wants the harmonic needle set to the drowned quarter by hand.' }),
    saltVial: (game, run) =>
      openAstrolabePuzzle(game, run, { say: 'Brine on a four-hundred-year-old dial would be a short way to be asked to leave. The rings want a hand, not a solvent.' }),
    gateKey: (game, run) =>
      openAstrolabePuzzle(game, run, { say: 'The key fits no ward on the dial. It opens the gate below, and the gate is waiting on a note.' }),
  },

  greatBell: {
    tuningFork(game, run) {
      if (!hasFlag(run, 'rangCrackedBell')) return game.say(run, 'I do not know its note yet. The resonator in the foundry will tell me, and charge me a crack for it.');
      if (!hasFlag(run, 'temperedFork')) return game.say(run, 'A warm fork lies, and a lied note cracks a bell. The trough first.');
      if (!hasFlag(run, 'shutterOpen')) return game.say(run, 'The storm shutter stands between me and the crown. A bell will not answer through iron.');
      if (!hasFlag(run, 'gateUnlocked')) return game.say(run, 'The storm-gate below is still shut on its key. Ring for a gate that cannot rise, and I crack a four-hundred-year-old bell for nothing.');
      return game.reachFinale(run);
    },
  },

  ivo: {
    brassLoupe(game, run) {
      const next = withClue(run, 'loupeOwner', 'Ivo: the brass loupe is Mara’s, initialled K. M. Return it before asking her for the fork.');
      return game.say(next, 'Ivo turns the loupe over once. “K. M. — that is Mara’s mark. She will want it back, and she will remember who carried it up her stair.”');
    },
    saltVial(game, run) {
      return game.say(run, 'He waves the vial away. “It is yours. Brine is cheap; the tide is not.”');
    },
    gateKey(game, run) {
      return game.say(run, 'He puts his hand over the key in my palm, not to take it. “Hesper carried that to every gate on the quay. Turn it kindly.”');
    },
  },

  mara: {
    brassLoupe(game, run) {
      if (hasFlag(run, 'returnedLoupe')) return game.say(run, 'The loupe is already back where it belongs, and she has told me what it bought.');
      return startDialogue(giveLoupeBack(game, run), 'mara', 'returned');
    },
    tuningFork(game, run) {
      return game.say(run, 'Mara watches her own fork in my hand and says nothing at all, which is worse than a list of instructions.');
    },
    gateKey(game, run) {
      return game.say(run, 'She looks at the key and laughs once, without humour. “Ivo’s gate. Then he trusts you, and he does not trust the weather.”');
    },
    starPrism(game, run) {
      return game.say(run, '“That is star-glass,” Mara says. “It was cut for the beacon, not for a pocket. Mind it does not mind you.”');
    },
  },
};

const pairKey = (a, b) => [a, b].sort().join('+');

const COMBINATIONS = {
  [pairKey('saltVial', 'tuningFork')]: {
    text: 'I quench the fork in the vial. Salt and steel hiss at each other, and the note in the fork settles and stays.',
    apply(game, run) {
      if (hasFlag(run, 'temperedFork')) return run;
      game.sfx('salt');
      game.toast('The fork is quenched.');
      return withClue(withFlag(run, 'temperedFork'), 'quenched', 'The founder’s fork is quenched: it will hold the pitch it is struck at.');
    },
  },
  [pairKey('brassLoupe', 'tideRubbing')]: {
    text: 'Chart under loupe: the coarse ink goes sharp, and the drowned quarter sits exactly where the needle wants to fall.',
    apply(game, run) {
      game.sfx('chime');
      return withClue(run, 'chartLoupe', 'Chart and loupe together: the drowned quarter lies where the needle wants to fall.');
    },
  },
  [pairKey('starPrism', 'tideRubbing')]: { text: 'Starlight through paper is only a brighter page. The prism wants the dial.', apply: (game, run) => run },
  [pairKey('saltVial', 'tideRubbing')]: { text: 'Brine and charcoal: the rubbing would come away in one grey smear. Not this.', apply: (game, run) => run },
  [pairKey('gateKey', 'tuningFork')]: { text: 'A key is not a striker, and the fork is not a picklock.', apply: (game, run) => run },
};

/** Try two satchel items together. Only reached from the explicit combine mode. */
export function combine(game, first, second) {
  const recipe = COMBINATIONS[pairKey(first, second)];
  const run = clearSelection(game.run);
  if (!recipe) {
    game.sfx('fail');
    return game.say(run, `${ITEMS[first].name} and ${ITEMS[second].name} have no business with each other.`);
  }
  return game.say(recipe.apply(game, run), recipe.text);
}

/** A satchel click: switch what is in hand, or pair two things when the combine mode is armed. */
export function satchelClick(game, id) {
  const run = game.run;
  if (run.combineMode && run.selected && run.selected !== id) return combine(game, run.selected, id);
  return { ...run, combineMode: false, selected: run.selected === id ? null : id, inspectItem: null };
}

/** The Combine button: arm the mode so the next satchel click pairs with what is in hand. */
export function armCombineMode(game) {
  const run = game.run;
  if (!run.selected) {
    game.toast('Take an item in hand first — click it in the satchel.');
    game.sfx('fail');
    return run;
  }
  game.sfx('click');
  game.toast(`${ITEMS[run.selected].name} in hand — now click a second item to try them together.`);
  return armCombine(run, true);
}

// ---------------------------------------------------------------- the interaction itself

export function interact(game, hotspot) {
  const run = game.run;
  if (hotspot.kind === 'exit') return travelTo(game, hotspot.exit, run.scene);
  if (hotspot.kind === 'talk') {
    if (!run.selected) return game.setRun(startDialogue(run, hotspot.npc, null, game));
    const use = USE[hotspot.id]?.[run.selected];
    return game.setRun(use ? use(game, run) : NOT_WANTED(game, run, hotspot));
  }
  if (run.selected) {
    const use = USE[hotspot.id]?.[run.selected];
    if (!use) game.sfx('fail');
    return game.setRun(use ? use(game, run) : NOT_WANTED(game, run, hotspot));
  }
  const inspect = INSPECT[hotspot.id];
  return game.setRun(inspect ? inspect(game, run) : game.say(run, 'Nothing about it answers me.'));
}

// ---------------------------------------------------------------- the ending

const EPILOGUE = {
  returnedLoupe: 'Mara stood in the foundry door with her loupe in her fist, and did not say thank you, and did not need to.',
  forcedDrawer: 'Mara will send the bill for the drawer runners to the investigator’s office, in person, in spring.',
  readLedgerBeforeAsking: 'Ivo told it for years: the investigator who read Hesper’s ledger before he asked a single question.',
  rangCrackedBell: 'The cracked resonator keeps the note it gave you, and one more crack, and is proud of both.',
  alignedByRubbing: 'The astrolabe needle has not moved since. The lens-room keeps your alignment the way a chapel keeps a psalm.',
};

/** The ending card: two lines for the bell, what each of them remembers, and how it was done. */
export function buildFinale(run) {
  const lines = [
    'Midnight and four minutes. The Verdigris Bell speaks at the drowned quarter, and the storm-gate walks up its thread of a chain.',
    hasFlag(run, 'shutterOpen')
      ? 'The harbour comes through in single file, every lantern lit, under a shutter thrown wide to the night.'
      : 'The gate grinds but does not clear, and the harbour waits for a wheel the salt never quite let go.',
  ];
  const memories = [];
  for (const [npc, label] of [['ivo', 'Brother Ivo'], ['mara', 'Mara']]) {
    for (const tag of run.memory[npc]) memories.push({ npc: label, tag });
  }
  return {
    title: 'The Verdigris Bell Rings',
    subtitle: 'Kestrel Quay · 00:04 · the midnight spring tide',
    lines,
    epilogue: Object.entries(EPILOGUE).filter(([flag]) => hasFlag(run, flag)).map(([, line]) => line),
    memories,
    verdict: hasFlag(run, 'forcedDrawer')
      ? 'Solved, and one drawer runner poorer for it.'
      : hasFlag(run, 'returnedLoupe')
        ? 'Solved with nothing broken that was not already cracked.'
        : 'Solved, though Mara’s drawer will want wax before the week is out.',
    score: [
      hasFlag(run, 'readLedgerBeforeAsking') ? 'Read the ledger first' : 'Asked before reading',
      hasFlag(run, 'returnedLoupe') ? 'Loupe returned' : 'Loupe kept',
      hasFlag(run, 'rangCrackedBell') ? 'Pitch found by ear' : 'Pitch guessed',
    ],
  };
}

// ---------------------------------------------------------------- the hint line

/**
 * One nudge toward whatever the evening is waiting for, in the order a careful player meets it,
 * each paired with the room the step happens in. `hintScene` reads this table and nothing else,
 * so the card can never name a room the line does not mean.
 */
const HINT_STEPS = [
  ['courtyard', (run) => !run.clues.some((clue) => clue.id === 'ledger') && !hasFlag(run, 'metIvo'), 'Hesper’s tide ledger is cut into the stone under the arch. Read it before you ask anyone anything.'],
  ['courtyard', (run) => !hasFlag(run, 'metIvo'), 'Brother Ivo stands by the brazier with the tide in his mouth. Talk to him.'],
  ['courtyard', (run) => !hasItem(run, 'saltVial'), 'Ivo keeps a vial of strong brine, and brine is the only thing that eats rust. Ask for it.'],
  ['courtyard', (run) => !hasFlag(run, 'forcedGrate'), 'Brine eats rust: try the vial on the iron drain grate.'],
  ['courtyard', (run) => !hasFlag(run, 'wheelLoosened'), 'The gate wheel is fused with salt. Brine first, then the key Ivo keeps.'],
  ['foundry', (run) => !hasFlag(run, 'drawerOpen'), 'Mara keeps the founder’s fork in her bench drawer, and keeps her own counsel.'],
  ['foundry', (run) => !hasFlag(run, 'temperedFork'), 'Quench the fork in the cooling brine trough before it is struck.'],
  ['foundry', (run) => !hasFlag(run, 'rangCrackedBell'), 'Strike the cracked resonator bell with the quenched fork and learn the pitch.'],
  ['courtyard', (run) => !hasFlag(run, 'gateKeyGiven'), 'Ivo said he would hand over the gate key once he had heard the note. Tell him.'],
  ['courtyard', (run) => !hasFlag(run, 'gateUnlocked'), 'The trunnions are clear: turn the gate key on the sunken gate wheel.'],
  ['observatory', (run) => !hasFlag(run, 'alignedByRubbing'), 'The lens-room dial wants the tide-chart rubbing, braced at the drowned quarter.'],
  ['observatory', (run) => !hasFlag(run, 'beamAligned'), 'A prism on an aligned dial splits a star into a blade that finds the shutter track.'],
  ['observatory', (run) => !hasFlag(run, 'shutterOpen'), 'With the beam on its track, the storm shutter winch will turn.'],
  ['foundry', () => true, 'The shutter is up and the gate is free. Ring the great Verdigris Bell with the quenched fork.'],
];

const firstOpenStep = (run) => HINT_STEPS.find(([, open]) => open(run)) ?? HINT_STEPS[HINT_STEPS.length - 1];

export const nextHint = (run) => firstOpenStep(run)[2];

/** Where a hint would send Corin, so the hint card can also name the room to stand in. */
export const hintScene = (run) => firstOpenStep(run)[0];
