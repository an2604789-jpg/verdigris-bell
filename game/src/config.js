// config.js — the game's fixed numbers in one place: the 1280x800 layout boxes, the twilight
// palette, walk and timing constants, and the six items Corin can carry. Nothing here draws or
// decides anything; every other module reads these constants.

export const CANVAS = { width: 1280, height: 800 };

// Layout bands, top to bottom: a slim title bar, the painted stage (1280x696 of it), the dialogue
// card over the flooded foreground, and a slim satchel tray. The card is bottom-anchored just
// above the tray, so it never reaches a boot at GROUND_Y or a hotspot above the waterline.
export const TOPBAR = { x: 0, y: 0, w: 1280, h: 44 };
export const DIALOGUE = { x: 28, y: 512, w: 800, h: 204 };
export const INVENTORY = { x: 0, y: 726, w: 1280, h: 74 };

// The stage is a side-on terrace: characters stand with their feet on GROUND_Y, the flagstones
// run up to FLOOR_TOP, and the flood water lies in front of them.
export const GROUND_Y = 438;
export const FLOOR_TOP = 420;

export const FONT = {
  display: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
  ui: '"Segoe UI", "Trebuchet MS", system-ui, sans-serif',
};

export const PALETTE = {
  parchment: '#ecdcbe',
  brass1: '#9c7328',
  brass2: '#e8c579',
  verdigrisLit: '#8fd6bd',
};

export const SPEED = { walk: 560, snap: 2800, arrive: 5 };
export const TIMING = { toastSeconds: 3.8, maxDelta: 0.05, peekSeconds: 2.5 };
export const SLOTS = 6;

export const SCENE_TITLES = {
  courtyard: 'Tide-Gate Courtyard',
  foundry: 'Verdigris Bell-Foundry',
  observatory: 'Observatory Lens-Room',
};

export const SCENE_PILLS = { courtyard: 'Courtyard', foundry: 'Foundry', observatory: 'Observatory' };

// The six items, in the order the satchel fills. `blurb` is shown by the Inspect card.
export const ITEMS = {
  brassLoupe: {
    name: 'Brass Loupe',
    short: 'Loupe',
    blurb: 'A brass loupe on a chain, silt in its hinge and the initials K. M. cut under the rim. It magnifies what the eye refuses.',
  },
  saltVial: {
    name: 'Salt-Brine Vial',
    short: 'Brine',
    blurb: 'Brother Ivo’s vial of strong brine. Salt eats salt: it is the only thing on the quay that will wake rusted iron.',
  },
  tideRubbing: {
    name: 'Tide-Chart Rubbing',
    short: 'Rubbing',
    blurb: 'Charcoal on thin paper, copied off the tide ledger plate. Ragged ink, but the drowned quarter is marked on it.',
  },
  tuningFork: {
    name: 'Tuning Fork',
    short: 'Fork',
    blurb: 'Mara’s founder’s fork, steel and a little pitted. It will speak a bell’s own note if it is quenched before it is struck.',
  },
  starPrism: {
    name: 'Star-Glass Prism',
    short: 'Prism',
    blurb: 'A prism cut from star-glass, cold as a well-rope. It splits one star’s light into a blade long enough to find a track.',
  },
  gateKey: {
    name: 'Gate Release Key',
    short: 'Key',
    blurb: 'The tide archivist’s gate key. Long in the shank and green at the ward, cut for a lock the sea has been trying for decades.',
  },
};

export const VERB = { inspect: 'Inspect', talk: 'Talk', enter: 'Enter', ascend: 'Ascend', use: 'Use' };
