// puzzles.js — what every hotspot does, what each item does to it, which two items combine, and
// how the evening ends. The chain is clue-driven: brine eats salt, a quenched fork holds a true
// pitch, a fine reading needs a loupe or a founder's ear, and the bell lifts the gate that the
// wheel alone cannot. Nothing here draws; it changes the run and says a line about it.

import { ITEMS, VERB } from './config.js';
import { getScene } from './scenes.js';
import { giveLoupeBack, startDialogue } from './dialogue.js';
import { clearSelection, hasFlag, hasItem, withClue, withFlag, withFlags, withItem, withScene } from './state.js';

export const labelFor = (run, hotspot) => (typeof hotspot.label === 'function' ? hotspot.label(run) : hotspot.label);

/** The verb the cursor pill shows: a held item turns every hotspot into "Use <item>". */
export function verbFor(run, hotspot) {
  if (run.selected) return `${VERB.use} ${ITEMS[run.selected].name}`;
  if (hotspot.kind === 'talk') return VERB.talk;
  if (hotspot.kind === 'exit') return hotspot.exit === 'observatory' ? VERB.ascend : VERB.enter;
  return VERB.inspect;
}

export const pillText = (run, hotspot) => `${verbFor(run, hotspot)} · ${labelFor(run, hotspot)}`;

export function travelTo(game, sceneId) {
  const run = game.run;
  const scene = getScene(sceneId);
  const first = !run.visited[sceneId];
  const next = withScene(run, sceneId);
  next.player = { ...next.player, x: scene.entry.x, y: scene.entry.y, tx: scene.entry.x, ty: scene.entry.y, walking: false, facing: 1 };
  next.narration = null;
  next.pending = null;
  game.sfx('whoosh');
  game.setRun(first && sceneId === 'observatory' ? startDialogue(next, 'corin', 'observatory', game) : next);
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

  astrolabe(game, run) {
    if (hasFlag(run, 'alignedByRubbing')) return game.say(run, 'The needle stands at the drowned quarter and the dial holds it. It wants the star-glass now, and one star behind it.');
    if (hasFlag(run, 'harmonicClue')) return game.say(run, 'The graduations are fine, but Mara’s note is in my ear: one seven four. Brace the rubbing against the dial and set the needle by that.');
    if (hasItem(run, 'brassLoupe')) return game.say(run, 'Under the loupe the graduations come up sharp as herringbone. Now the chart, braced against the needle.');
    return game.say(run, 'A brass dial ringed with graduations finer than a hair, and no way for my eyes to read them. The loupe is Mara’s again, and her note has not been given.');
  },

  orrery(game, run) {
    return game.say(
      withClue(run, 'highWater', 'The orrery puts high water at 00:04: the gate must be free and the bell ringing before then.'),
      'Brass hoops, a glass moon, and a bead that slides to a stop at four minutes past midnight. The spring tide, on a platter.',
    );
  },

  starPedestal(game, run) {
    if (hasItem(run, 'starPrism') || hasFlag(run, 'prismTaken')) return game.say(run, 'The empty cradle of the star-glass pedestal, its felt worn to the shape of the thing it held.');
    game.sfx('chime');
    game.toast('Taken: Star-Glass Prism.');
    const next = withClue(withItem(withFlag(run, 'prismTaken'), 'starPrism'), 'prism', 'The star-glass prism splits one star into a blade long enough to find a track.');
    return game.say(next, 'The prism sits in its cradle like an egg in a spoon, cold as a well-rope. I take it, and the dome feels the loss.');
  },

  winch(game, run) {
    if (!hasFlag(run, 'beamAligned')) return game.say(run, 'A storm-shutter winch with its chain kinked and its worm-gear locked. It turns when the beacon’s beam lies along the track, and the beam is dark.');
    if (hasFlag(run, 'shutterOpen')) return game.say(run, 'The shutter stands open. The chain hangs slack and warm from the drum.');
    game.sfx('winch');
    const next = withClue(withFlag(run, 'shutterOpen'), 'shutterOpen', 'The storm shutter is up: the great bell can breathe, and be struck.');
    return game.say(next, 'The worm-gear takes the light and the chain walks link by link. The shutter grinds up, and the crown of the bell is bare to the night.');
  },
};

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

  astrolabe: {
    tideRubbing(game, run) {
      if (hasFlag(run, 'alignedByRubbing')) return game.say(run, 'The rubbing is braced and the needle set. Nothing to do but let one star through the glass.');
      if (!hasItem(run, 'brassLoupe') && !hasFlag(run, 'harmonicClue')) return game.say(run, 'The chart’s ink is coarse and the dial’s graduations finer than my eyes. I need the loupe — or an ear I trust.');
      game.sfx('chime');
      const next = withClue(withFlag(run, 'alignedByRubbing'), 'aligned', 'The astrolabe is aligned: the rubbing braced to the needle at the drowned quarter.');
      return game.say(
        next,
        hasItem(run, 'brassLoupe')
          ? 'Paper over brass, charcoal side down, and the loupe walks the graduations one by one. The needle comes down on the drowned quarter and stays there.'
          : 'Paper over brass, charcoal side down, and Mara’s note in my ear — one seven four. The needle comes down on the drowned quarter and stays.',
      );
    },
    starPrism(game, run) {
      if (!hasFlag(run, 'alignedByRubbing')) return game.say(run, 'The prism throws a smear of starlight across the dome until the dial holds an alignment. Set it first.');
      if (hasFlag(run, 'beamAligned')) return game.say(run, 'The beam already lies along the shutter’s track, thin and steady.');
      game.sfx('chime');
      const next = withClue(withFlag(run, 'beamAligned'), 'beam', 'The star-glass beam lies along the shutter’s track: the winch will turn now.');
      return game.say(next, 'Aligned, the prism splits one star into a blade that crosses the dome and lies flat along the shutter’s track. Light first. Iron after.');
    },
    brassLoupe(game, run) {
      if (hasFlag(run, 'alignedByRubbing')) return game.say(run, 'The needle is set; the loupe has done its work and can go back in my coat.');
      return game.say(run, 'The loupe shows me the graduations — but the dial still wants the chart braced against the needle before it will admit anything.');
    },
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

export function combine(game, first, second) {
  const recipe = COMBINATIONS[pairKey(first, second)];
  const run = clearSelection(game.run);
  if (!recipe) {
    game.sfx('fail');
    return game.say(run, `${ITEMS[first].name} and ${ITEMS[second].name} have no business with each other.`);
  }
  return game.say(recipe.apply(game, run), recipe.text);
}

// ---------------------------------------------------------------- the interaction itself

export function interact(game, hotspot) {
  const run = game.run;
  if (hotspot.kind === 'exit') return travelTo(game, hotspot.exit);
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
  returnedLoupe: 'Mara stood in the foundry door with her loupe in her fist and did not say thank you, and did not need to.',
  forcedDrawer: 'Mara will send the bill for the drawer runners to the investigator’s office, in person, in spring.',
  readLedgerBeforeAsking: 'Ivo told the story for years: the investigator who read Hesper’s ledger before he asked a single question.',
  rangCrackedBell: 'The cracked resonator keeps the note it gave you. It has one more crack now, and it is proud of it.',
  alignedByRubbing: 'The astrolabe needle has not moved since. The lens-room keeps your alignment the way a chapel keeps a psalm.',
};

/** The ending card: what the bell did, what Corin did to get it, and what the two of them remember. */
export function buildFinale(run) {
  const lines = ['Midnight and four minutes. The quay holds its breath, and the Verdigris Bell speaks at the drowned quarter.'];
  lines.push(
    hasFlag(run, 'gateUnlocked')
      ? 'The storm-gate walks up its thread of a chain, and the harbour comes through it in single file, every lantern lit.'
      : 'The gate grinds but does not clear, and the harbour waits for a wheel the salt never quite let go.',
  );
  if (hasFlag(run, 'shutterOpen')) lines.push('Above, the shutter stands open and the bell rings the whole flooded town like a wet glass.');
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
    verdict: hasFlag(run, 'forcedDrawer') ? 'Solved, and one drawer runner poorer for it.' : 'Solved without breaking anything that could not be mended.',
    score: [
      hasFlag(run, 'readLedgerBeforeAsking') ? 'Read the ledger first' : 'Asked before reading',
      hasFlag(run, 'returnedLoupe') ? 'Loupe returned' : 'Loupe kept',
      hasFlag(run, 'rangCrackedBell') ? 'Pitch found by ear' : 'Pitch guessed',
    ],
  };
}

// ---------------------------------------------------------------- the hint line

/** One nudge toward whatever the evening is waiting for, in the order a careful player meets it. */
export function nextHint(run) {
  const readLedger = run.clues.some((clue) => clue.id === 'ledger');
  if (!readLedger && !hasFlag(run, 'metIvo')) return 'Hesper’s tide ledger is cut into the stone under the arch. Read it before you ask anyone anything.';
  if (!hasFlag(run, 'metIvo')) return 'Brother Ivo stands by the brazier with the tide in his mouth. Talk to him.';
  if (!hasItem(run, 'saltVial')) return 'Ivo keeps a vial of strong brine, and brine is the only thing that eats rust. Ask for it.';
  if (!hasFlag(run, 'forcedGrate')) return 'Brine eats rust: try the vial on the iron drain grate.';
  if (!hasFlag(run, 'wheelLoosened')) return 'The gate wheel is fused with salt. Brine first, then the key Ivo keeps.';
  if (!hasFlag(run, 'drawerOpen')) return 'Mara keeps the founder’s fork in her bench drawer, and keeps her own counsel.';
  if (!hasFlag(run, 'temperedFork')) return 'Quench the fork in the cooling brine trough before it is struck.';
  if (!hasFlag(run, 'rangCrackedBell')) return 'Strike the cracked resonator bell with the quenched fork and learn the pitch.';
  if (!hasFlag(run, 'gateKeyGiven')) return 'Ivo said he would hand over the gate key once he had heard the note. Tell him.';
  if (!hasFlag(run, 'gateUnlocked')) return 'The trunnions are clear: turn the gate key on the sunken gate wheel.';
  if (!hasFlag(run, 'alignedByRubbing')) return 'The lens-room dial wants the tide-chart rubbing, braced at the drowned quarter.';
  if (!hasFlag(run, 'beamAligned')) return 'A prism on an aligned dial splits a star into a blade that finds the shutter track.';
  if (!hasFlag(run, 'shutterOpen')) return 'With the beam on its track, the storm shutter winch will turn.';
  return 'The shutter is up and the gate is free. Ring the great Verdigris Bell with the quenched fork.';
}

/** Where a hint would send Corin, so the hint card can also name the room to stand in. */
export function hintScene(run) {
  if (!hasFlag(run, 'drawerOpen') || !hasFlag(run, 'temperedFork') || !hasFlag(run, 'rangCrackedBell')) return 'foundry';
  if (!hasFlag(run, 'gateUnlocked') || !hasFlag(run, 'gateKeyGiven')) return 'courtyard';
  if (!hasFlag(run, 'shutterOpen')) return 'observatory';
  return 'foundry';
}
