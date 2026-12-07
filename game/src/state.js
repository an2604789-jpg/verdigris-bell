// state.js — one run of the investigation, and the small pure updates that change it. Every
// update returns a fresh run, so puzzles and dialogue can describe a change in one line and the
// caller keeps a value it can compare, log or throw away. Nothing here draws anything.

/** A run with nothing found yet, standing in the courtyard at the start of the evening. */
export function createRun(seed = 7) {
  return {
    seed,
    scene: 'courtyard',
    player: { x: 700, y: 442, facing: 1, walking: false, tx: 700, ty: 442 },
    inventory: [],
    selected: null,
    combineMode: false, // the next satchel click pairs with the held item instead of switching
    flags: {},
    memory: { ivo: [], mara: [] },
    clues: [],
    visited: { courtyard: true },
    dialogue: null,
    pending: null,
    journalOpen: false,
    hintOpen: false,
    inspectItem: null,
    hotspotPeekUntil: 0, // Space/Tab shimmers every hotspot until this time
    puzzle: null, // the Brass Astrolabe close-up while it is open
    muted: false,
    titleOpen: true,
    finale: null,
  };
}

const copyRun = (run) => ({
  ...run,
  player: { ...run.player },
  flags: { ...run.flags },
  memory: { ivo: [...run.memory.ivo], mara: [...run.memory.mara] },
  inventory: [...run.inventory],
  clues: [...run.clues],
  visited: { ...run.visited },
  puzzle: run.puzzle ? { ...run.puzzle } : null,
});

export const hasFlag = (run, flag) => run.flags[flag] === true;

export function withFlag(run, flag, value = true) {
  const next = copyRun(run);
  next.flags[flag] = value;
  return next;
}

/** Several flags in one fresh run, so a puzzle step reads as one line. */
export function withFlags(run, flags) {
  const next = copyRun(run);
  Object.assign(next.flags, flags);
  return next;
}

export const hasItem = (run, id) => run.inventory.includes(id);

export function withItem(run, id) {
  if (run.inventory.includes(id)) return run;
  const next = copyRun(run);
  next.inventory.push(id);
  return next;
}

export function withoutItem(run, id) {
  if (!run.inventory.includes(id)) return run;
  const next = copyRun(run);
  next.inventory = next.inventory.filter((held) => held !== id);
  if (next.selected === id) next.selected = null;
  return next;
}

/** Clicking a held item selects it; clicking it again, or Clear, puts it away. */
export function selectItem(run, id) {
  const next = copyRun(run);
  next.selected = next.selected === id ? null : id;
  next.combineMode = false;
  next.inspectItem = null;
  return next;
}

/** Arm the explicit combine mode: only now does a second satchel click try a pairing. */
export function armCombine(run, on = true) {
  const next = copyRun(run);
  next.combineMode = on === true;
  return next;
}

export function clearSelection(run) {
  if (run.selected === null && !run.combineMode) return run;
  const next = copyRun(run);
  next.selected = null;
  next.combineMode = false;
  return next;
}

export function inspectItem(run, id) {
  const next = copyRun(run);
  next.inspectItem = id;
  return next;
}

/** A clue is added once; the journal lists them in the order Corin worked them out. */
export function withClue(run, id, text) {
  if (run.clues.some((clue) => clue.id === id)) return run;
  const next = copyRun(run);
  next.clues.push({ id, text });
  return next;
}

/** An NPC remembers a thing Corin did; the dialogue box shows the newest as `Remembers: …`. */
export function remember(run, npc, tag) {
  if (!Array.isArray(run.memory[npc]) || run.memory[npc].includes(tag)) return run;
  const next = copyRun(run);
  next.memory[npc].push(tag);
  return next;
}

export const remembers = (run, npc, tag) => (run.memory[npc] ?? []).includes(tag);

/** The tag the dialogue box prints for an NPC: the newest thing they hold against Corin. */
export function memoryTag(run, npc) {
  const ledger = run.memory[npc] ?? [];
  return ledger.length === 0 ? null : ledger[ledger.length - 1];
}

export function withScene(run, sceneId) {
  const next = copyRun(run);
  next.scene = sceneId;
  next.visited[sceneId] = true;
  next.pending = null;
  return next;
}

export function withDialogue(run, npc, node) {
  const next = copyRun(run);
  next.dialogue = npc ? { npc, node } : null;
  return next;
}
