// dialogue.js — who says what, and what they hold against Corin. Every line is a function of the
// run, so an NPC answers with what the investigator actually did earlier: Ivo notices a ledger
// read before the first question, Mara notices a returned loupe or a forced drawer. A choice
// carries its own state change, keeping a conversation's consequences beside its words.

import { hasFlag, hasItem, memoryTag, remember, remembers, withClue, withDialogue, withFlag, withFlags, withItem, withoutItem } from './state.js';

export const SPEAKERS = {
  ivo: { name: 'Brother Ivo', role: 'Tidal Archivist' },
  mara: { name: 'Mara', role: 'Bell-Founder' },
  corin: { name: 'Corin', role: 'Investigator' },
};

const say = (line) => (typeof line === 'function' ? line : () => line);

/** Mara's drawer, opened: the founder's fork and the tide-chart rubbing leave it together. */
function takeDrawer(game, run) {
  let next = withFlag(run, 'drawerOpen');
  for (const id of ['tuningFork', 'tideRubbing']) next = withItem(next, id);
  next = withClue(next, 'drawer', `Mara's drawer held the founder's fork and a rubbing off the tide-chart plate.`);
  game.sfx('page');
  return next;
}

export function giveLoupeBack(game, run) {
  let next = withoutItem(run, 'brassLoupe');
  next = withFlags(next, { returnedLoupe: true, harmonicClue: true, drawerOpen: true });
  next = remember(next, 'mara', 'Returned Loupe');
  next = withItem(withItem(next, 'tuningFork'), 'tideRubbing');
  next = withClue(next, 'harmonic', 'Mara: the great bell wants one hundred and seventy-four, the drowned quarter’s note.');
  next = withClue(next, 'drawer', 'Mara opened her drawer: the founder’s fork and the tide-chart rubbing are yours.');
  game.sfx('chime');
  game.toast('Mara takes her loupe back — and opens the drawer for you.');
  return next;
}

function forceDrawer(game, run) {
  const next = remember(withFlag(takeDrawer(game, run), 'forcedDrawer'), 'mara', 'Forced My Drawer');
  game.sfx('gate');
  game.toast('The drawer splinters open — Mara will remember this.');
  return next;
}

// ---------------------------------------------------------------- Brother Ivo

const ivoChoices = (run) => {
  const list = [
    {
      label: hasFlag(run, 'gateKeyGiven') ? '“The wheel — anything else?”' : '“The wheel — how do I free it?”',
      next: hasFlag(run, 'gateKeyGiven') ? 'wheelAfter' : 'wheel',
    },
    { label: '“What does the harbor ledger say?”', next: 'ledger' },
    { label: '“Who rings the great bell?”', next: 'bell' },
  ];
  if (hasItem(run, 'brassLoupe')) list.push({ label: '“I found something of Mara’s.”', next: 'loupe' });
  if (hasFlag(run, 'rangCrackedBell') && !hasFlag(run, 'gateKeyGiven')) list.push({ label: '“I rang the cracked resonator.”', next: 'key' });
  if (hasFlag(run, 'gateUnlocked')) list.push({ label: '“The gate wheel is free.”', next: 'gateFree' });
  // never more than six, and the way out is always the last word on the list
  return [...list.slice(0, 5), { label: '“Later, Brother.”', next: null }];
};

export const TREES = {
  ivo: {
    greet: {
      text: say((run) => {
        if (!hasFlag(run, 'metIvo')) {
          return hasFlag(run, 'readLedgerBeforeAsking')
            ? 'You went to Hesper’s ledger before you came to me, and that saves us the ten minutes we have not got. The spring tide rises in twenty, Corin, and the gate wheel is seized with salt.'
            : 'The spring tide rises in twenty minutes, Corin — and the gate wheel is seized with salt. Hesper kept the ledger under the arch, if you would rather read than listen.';
        }
        if (hasFlag(run, 'rangCrackedBell') && !hasFlag(run, 'gateKeyGiven')) return 'You have the note in your ear already, I can see it. Ask me the question and I will stop being mysterious.';
        return 'The tide has not waited for us, Corin. It never does, but tonight it is rude about it.';
      }),
      memory: (run) => (hasFlag(run, 'readLedgerBeforeAsking') ? 'Read the Ledger First' : null),
      choices: ivoChoices,
    },

    wheel: {
      text: say('Salt has fused the trunnions to their beds. Brine is the only thing that eats salt — take my vial, stand it on the rust a moment, and the iron will remember it was once a wheel.'),
      act: (game, run) => {
        game.sfx('page');
        const next = withClue(run, 'brine', 'Brother Ivo: salt-brine eats salt. The gate wheel turns once brine has stood on its trunnions.');
        // the vial changes hands once; coming back to this node only repeats the advice
        if (hasItem(run, 'saltVial')) return next;
        game.toast('Brother Ivo gives you the Salt-Brine Vial.');
        return withItem(next, 'saltVial');
      },
      choices: () => [
        { label: '“And then it will turn?”', next: 'wheelAfter' },
        { label: '“Where is the release key?”', next: 'lock' },
        { label: '“Thank you, Brother.”', next: null },
      ],
    },

    wheelAfter: {
      text: say((run) =>
        hasFlag(run, 'wheelLoosened')
          ? 'The trunnions are clear, then — I can hear the rim turning from here. What stops you now is the lock, and the lock is mine.'
          : 'The key is mine, and Hesper’s before me. Brine the trunnions first; a key in a seized wheel shears the ward, and then nobody swims home tonight.',
      ),
      choices: () => [
        { label: '“Then give me the key.”', next: 'lock' },
        { label: '“I will come back for it.”', next: null },
      ],
    },

    lock: {
      text: say((run) =>
        hasFlag(run, 'rangCrackedBell')
          ? 'You have rung the resonator. A man who has heard the note the bell wants is a man I can hand a lock to.'
          : 'I keep the gate key until an investigator has heard the note the great bell wants. Ring the cracked resonator and I will believe you know what you ask the tide for.',
      ),
      choices: () => [
        { label: '“The resonator, then.”', next: 'bell' },
        { label: '“Understood.”', next: null },
      ],
    },

    key: {
      text: say('You rang it, so you know: one hundred and seventy-four, the drowned quarter. Then this is yours — Hesper’s gate key, green at the ward, cut for a lock the sea has been trying for forty years.'),
      act: (game, run) => {
        game.sfx('chime');
        game.toast('Brother Ivo gives you the Gate Release Key.');
        return withClue(remember(withFlags(withItem(run, 'gateKey'), { gateKeyGiven: true }), 'ivo', 'You Rang the Cracked Bell'), 'key', 'Ivo handed over Hesper’s gate key once he had heard the resonator’s note.');
      },
      choices: () => [
        { label: '“The gate will hold?”', next: 'gateFree' },
        { label: '“Thank you, Brother.”', next: null },
      ],
    },

    gateFree: {
      text: say('The gate stands a hand’s width up, and every ship on the quay is looking at that hand. It will not rise further for a wheel. It rises for the bell — for the note you have in your ear.'),
      choices: () => [
        { label: '“Then I had better ring it.”', next: null },
        { label: '“Tell me about the shutter.”', next: 'shutter' },
      ],
    },

    shutter: {
      text: say('The bell is behind a storm shutter older than its own crown, worked from the lens-room by a winch on a worm-gear. The gear turns only when the beacon’s beam lies along its track. Light first. Iron after.'),
      act: (game, run) => withClue(run, 'shutter', 'Ivo: the shutter winch turns only when the beacon beam lies along its track.'),
      choices: () => [{ label: '“Light first. Iron after.”', next: null }],
    },

    ledger: {
      text: say('Hesper cut the tide ledger into the slab under the arch and read it standing up. Mind the third line: the gate does not lift for a wheel. It lifts for a note.'),
      act: (game, run) => withClue(run, 'ledgerHeard', 'Ivo: the gate does not lift for a wheel. It lifts for a note.'),
      choices: () => [
        { label: '“I will read it myself.”', next: null },
        { label: '“Who can ring it?”', next: 'bell' },
      ],
    },

    bell: {
      text: say('The Verdigris Bell answers a founder’s fork and nothing else — no rope, no hammer, no archivist with a good idea. The fork lives in Mara’s bench drawer, and Mara does not lend it twice in a lifetime.'),
      act: (game, run) => withClue(run, 'forkHint', 'Ivo: the great bell answers only a founder’s fork, and Mara keeps it in her drawer.'),
      choices: () => [
        { label: '“Then I will be worth it.”', next: null },
        { label: '“The wheel first.”', next: 'wheel' },
      ],
    },

    loupe: {
      text: say('That is Mara’s loupe — K. M. under the rim, and silt in the hinge where it lay in the drain. Give it back before you ask her for anything. She will remember that longer than she remembers the tide.'),
      act: (game, run) => withClue(run, 'loupeOwner', 'Ivo: the brass loupe is Mara’s, initialled K. M. Return it before asking for the fork.'),
      choices: () => [{ label: '“I will.”', next: null }],
    },
  },

  // ---------------------------------------------------------------- Mara

  mara: {
    greet: {
      text: say((run) => {
        if (hasFlag(run, 'returnedLoupe')) return 'You gave my loupe back before you asked me for a thing. So I will tell you what I would not tell the archivist: the Verdigris Bell wants one hundred and seventy-four, the drowned quarter’s note. Tune the fork to it and it will sing.';
        if (hasFlag(run, 'forcedDrawer')) return 'I heard my drawer splinter from the furnace, investigator. Whatever you took, you took it loudly, and the runners will want wax before the week is out.';
        return 'Mind the bells. Everything in this hall rings if you breathe on it wrong, and half of it rings wrong anyway.';
      }),
      memory: (run) => (hasFlag(run, 'returnedLoupe') ? 'Returned Loupe' : hasFlag(run, 'forcedDrawer') ? 'Forced My Drawer' : null),
      choices: (run) => {
        const list = [];
        if (hasItem(run, 'brassLoupe')) list.push({ label: '“Your loupe — I found it in the drain grate.”', next: 'returned', act: giveLoupeBack });
        list.push(hasFlag(run, 'drawerOpen') ? { label: '“About your drawer —”', next: 'drawerAfter' } : { label: '“I need what is in your bench drawer.”', next: 'drawer' });
        list.push({ label: '“What note does the resonator answer?”', next: 'resonator' });
        list.push({ label: '“Tell me about the great bell.”', next: 'great' });
        list.push({ label: '“Nothing. Not yet.”', next: null });
        return list;
      },
    },

    returned: {
      text: say('Keep the vial, I mean; the loupe stays with me. And take what the drawer holds: the founder’s fork and the rubbing off the tide-chart plate. Quench the fork in the trough before you strike anything — a warm fork lies, and a lied note cracks a bell.'),
      choices: () => [{ label: '“Thank you, Mara.”', next: null }],
    },

    drawer: {
      text: say('Locked, and the key is on my belt, and my belt is on me. Ask me for it properly, or do not ask — but do not stand there deciding loudly.'),
      choices: (run) => [
        hasFlag(run, 'returnedLoupe')
          ? { label: '“May I have the fork, then?”', next: 'drawerGiven', act: takeDrawer }
          : { label: '“May I have the fork?”', next: 'drawerRefused' },
        { label: '“Then I will open it myself.”', next: 'drawerForced', act: forceDrawer },
        { label: '“Another time.”', next: null },
      ],
    },

    drawerRefused: {
      text: say('No. Not for an investigator four minutes in my hall. Bring me back the thing I lost in the flood first — a brass loupe, K. M. under the rim — and then we will talk about my drawer.'),
      act: (game, run) => withClue(run, 'maraTerms', 'Mara: find her brass loupe before she lends the founder’s fork.'),
      choices: () => [{ label: '“I will find it.”', next: null }],
    },

    drawerGiven: {
      text: say('She lifts the key off her belt without looking at it. ‘Fork on the left, rubbing under it. Quench first. Put them back when the bell has spoken, and mind the crack.’'),
      choices: () => [{ label: '“I will put them back.”', next: null }],
    },

    drawerForced: {
      text: say('Mara does not turn round. ‘The runners are splintered,’ she says, to the furnace. ‘Add it to the list of things the tide will not pay for.’'),
      choices: () => [
        { label: '“I needed the fork.”', next: 'resonator' },
        { label: '“It was the fastest way.”', next: null },
      ],
    },

    drawerAfter: {
      text: say((run) =>
        hasFlag(run, 'forcedDrawer')
          ? 'The drawer still hangs open on its splinters. I have not fixed it. I wanted you to see it again.'
          : 'The drawer is open to you, and the fork is in your hand, and the tide is in neither of them.',
      ),
      choices: () => [
        { label: '“The resonator, then.”', next: 'resonator' },
        { label: '“Nothing else.”', next: null },
      ],
    },

    resonator: {
      text: say((run) =>
        hasFlag(run, 'rangCrackedBell')
          ? 'It has told you its note already: one hundred and seventy-four, and a crack wide enough to argue with. Charge the great bell the same, and pay in the same coin.'
          : 'It cracked the night the gate seized. Strike it with a quenched fork and it will tell you the pitch the great bell wants — and charge you a little more crack for the answer.',
      ),
      act: (game, run) => withClue(run, 'resonatorHint', 'Mara: quench the fork in the brine trough, then strike the cracked bell; it names the pitch.'),
      choices: (run) => [
        hasItem(run, 'tuningFork') && !hasFlag(run, 'temperedFork')
          ? { label: '“Quench the fork first, then.”', next: 'quench' }
          : { label: '“I will try the bell itself.”', next: null },
      ],
    },

    // Advice only: the fork is quenched in the trough or in the vial, never by talk.
    quench: {
      text: say('The trough. Cold brine, no ceremony, all the way under. A fork that goes in hot comes out honest, and a bell can hear the difference. Go and do it — I will not do it for you.'),
      act: (game, run) => withClue(run, 'quenchHint', 'Mara: a hot fork lies. Quench it under the brine trough before it is struck.'),
      choices: () => [{ label: '“Then I will quench it.”', next: null }],
    },

    great: {
      text: say('Twelve feet of bronze and four hundred years of green. It is not cracked; it is mute, because the storm shutter has been down since my grandmother’s time and the crown has not breathed since.'),
      act: (game, run) => withClue(run, 'greatBellHint', 'Mara: the great bell is mute because the storm shutter has been down.'),
      choices: () => [{ label: '“Where is the shutter worked from?”', next: 'shutter' }],
    },

    shutter: {
      text: say('The lens-room, up the stair. My grandfather built the winch to swing the beacon, not to open a bell. The worm-gear wants the beam along its track first — light first, then iron.'),
      act: (game, run) => withClue(run, 'shutter', 'Mara: the shutter winch turns once the beacon beam lies along its track.'),
      choices: () => [{ label: '“Light first. Iron after.”', next: null }],
    },
  },

  // ---------------------------------------------------------------- Corin, thinking aloud

  corin: {
    drawer: {
      text: say('Mara’s drawer. The lock is a brass escutcheon and the wood around it is older than the lock, and the tide is twenty minutes away and does not care about either.'),
      choices: () => [
        { label: '“Ask her for the key.”', next: null, act: (game, run) => withDialogue(run, 'mara', 'greet') },
        { label: '“Force it. The tide will not wait for manners.”', next: 'forced', act: forceDrawer },
        { label: '“Leave it.”', next: null },
      ],
    },

    forced: {
      text: say('The runners give with a sound like a small animal. Inside: a founder’s fork, a rubbing taken off a tide-chart plate, and a smell of brass and old rain.'),
      choices: () => [{ label: '“She will hear about this.”', next: null }],
    },

    observatory: {
      text: say((run) => {
        if (hasFlag(run, 'alignedByRubbing')) return 'The needle stands at the drowned quarter. The prism will do the rest.';
        if (hasFlag(run, 'harmonicClue')) return 'Mara’s note is in my ear — one hundred and seventy-four, the drowned quarter. The graduations are fine, but an ear I trust is finer.';
        if (hasItem(run, 'brassLoupe')) return 'The chart’s ink is coarse and the dial’s graduations finer than my eyes. The loupe will read what my eyes will not.';
        return 'The chart’s ink is coarse and the dial’s graduations finer than my eyes, and I gave the loupe back to the woman who cut her initials in it.';
      }),
      memory: (run) => (remembers(run, 'mara', 'Returned Loupe') ? 'Returned Loupe' : null),
      // every line here does the thing it says: the close-up stages the hands, the hints only point
      choices: (run) => [
        { label: '“Open the dial and set it by hand.”', next: null, act: (game, r) => (game.openPuzzle ? game.openPuzzle(r) : r) },
        { label: '“Brace the rubbing on the dial.”', next: 'rubbing', act: (game, r) => (hasItem(r, 'tideRubbing') && game.openPuzzle ? game.openPuzzle(r, { rubbing: true }) : r) },
        { label: '“Take the star-glass from its cradle.”', next: 'prism', act: (game, r) => (game.takePrism ? game.takePrism(r) : r) },
        { label: '“The beacon first. Then the iron.”', next: null },
      ],
    },

    rubbing: {
      text: say('Paper over brass, charcoal side down, and set the drowned quarter against the needle’s mark. The dial wants two hands and I have two. What it does not want is a guess.'),
      choices: () => [{ label: '“Then hold it steady.”', next: null }],
    },

    prism: {
      text: say('The star-glass sits in its cradle like an egg in a spoon, and it will split one star into a blade long enough to find the shutter’s track.'),
      choices: () => [{ label: '“One star is all I need.”', next: null }],
    },
  },
};

// ---------------------------------------------------------------- the conversation's surface

/** Show one node, running the state change that belongs to arriving at it. */
function enterNode(game, run, npc, nodeId) {
  const node = TREES[npc]?.[nodeId];
  const next = withDialogue(run, npc, nodeId);
  return node?.act ? node.act(game, next) ?? next : next;
}

/** A first meeting is only marked once Corin actually leaves the greeting. */
function markMet(run, npc) {
  if (npc === 'ivo' && !hasFlag(run, 'metIvo')) return withFlag(run, 'metIvo');
  if (npc === 'mara' && !hasFlag(run, 'metMara')) return withFlag(run, 'metMara');
  return run;
}

export function startDialogue(run, npc, node = null, game = null) {
  if (!TREES[npc]) return run;
  const entry = node ?? 'greet';
  return game ? enterNode(game, run, npc, entry) : withDialogue(run, npc, entry);
}

export function closeDialogue(run) {
  const npc = run.dialogue?.npc;
  return withDialogue(npc && run.dialogue.node === 'greet' ? markMet(run, npc) : run, null, null);
}

/** Everything the dialogue box needs to draw one node, or null when nobody is talking. */
export function dialogueView(run) {
  const open = run.dialogue;
  const node = open ? TREES[open.npc]?.[open.node] : null;
  if (!node) return null;
  const speaker = SPEAKERS[open.npc];
  return {
    npc: open.npc,
    node: open.node,
    speaker: speaker.name,
    role: speaker.role,
    portrait: open.npc,
    memoryLabel: open.npc === 'corin' ? 'Recalls' : 'Remembers',
    memory: node.memory ? node.memory(run) : memoryTag(run, open.npc),
    text: node.text(run),
    choices: (node.choices ? node.choices(run) : []).map((choice, index) => ({ index, label: choice.label })),
  };
}

/** A click on choice `index`: run its own state change, then show the node it leads to. */
export function chooseOption(game, index) {
  const open = game.run.dialogue;
  const node = open ? TREES[open.npc]?.[open.node] : null;
  const raw = node?.choices ? node.choices(game.run)[index] : null;
  if (!raw) return game.run;
  let run = open.node === 'greet' ? markMet(game.run, open.npc) : game.run;
  if (raw.act) run = raw.act(game, run) ?? run;
  if (raw.next) run = enterNode(game, run, open.npc, raw.next);
  else if (run.dialogue === open) run = closeDialogue(run);
  game.sfx('click');
  return run;
}
