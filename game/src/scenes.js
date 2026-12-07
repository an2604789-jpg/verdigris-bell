// scenes.js — the three painted rooms of Kestrel Quay as data: walkable floor polygons, where
// Corin enters from each doorway, where each character stands, and the geometry, label, kind and
// glint point of every hotspot. A hotspot ends at or above 466, so the dialogue box (from 486)
// never covers one; only the drain grate sits low, out to the right of it.

import { FLOOR_TOP, GROUND_Y } from './config.js';

const terrace = (left, right) => [
  { x: left, y: FLOOR_TOP },
  { x: right, y: FLOOR_TOP },
  { x: right + 30, y: GROUND_Y + 34 },
  { x: left + 4, y: GROUND_Y + 34 },
];

const spot = (id, label, kind, x, y, w, h, ax, ay, focal, extra = {}) => ({ id, label, kind, rect: { x, y, w, h }, approach: { x: ax, y: ay }, focal, ...extra });

export const SCENES = {
  courtyard: {
    id: 'courtyard',
    title: 'Tide-Gate Courtyard',
    subtitle: 'Kestrel Quay · dusk, twenty minutes to the spring tide',
    floor: [terrace(36, 1244)],
    entry: { x: 700, y: GROUND_Y + 2 },
    // Corin comes back out of the foundry arch facing the brazier, or starts the evening mid-quay.
    entries: {
      foundry: { x: 704, y: GROUND_Y + 4, facing: 1 },
      start: { x: 640, y: GROUND_Y + 2, facing: 1 },
    },
    actors: { ivo: { x: 1160, y: GROUND_Y + 2 } },
    hotspots: [
      spot('gateWheel', 'Sunken Gate Wheel', 'inspect', 86, 226, 232, 212, 306, GROUND_Y + 12, { x: 200, y: 332, r: 54 }),
      spot('tideLedger', 'Harbor Tide Ledger', 'inspect', 384, 258, 196, 184, 470, GROUND_Y + 14, { x: 482, y: 330, r: 40 }),
      spot('foundryArch', 'Archway to Foundry', 'exit', 600, 208, 200, 232, 700, GROUND_Y + 6, { x: 700, y: 330, r: 58 }, { exit: 'foundry' }),
      spot('drainGrate', 'Iron Drain Grate', 'inspect', 918, 494, 186, 126, 1006, GROUND_Y + 30, { x: 1010, y: 556, r: 44 }),
      spot('ivo', 'Brother Ivo', 'talk', 1098, 216, 164, 246, 1052, GROUND_Y + 14, { x: 1160, y: 320, r: 46 }, { npc: 'ivo' }),
    ],
  },

  foundry: {
    id: 'foundry',
    title: 'Verdigris Bell-Foundry',
    subtitle: 'The casting hall · furnace still banked',
    floor: [terrace(66, 1216)],
    entry: { x: 186, y: GROUND_Y + 4 },
    // in from the courtyard arch he faces the furnace; up from the observatory he faces the hall.
    entries: {
      courtyard: { x: 186, y: GROUND_Y + 4, facing: 1 },
      observatory: { x: 1140, y: GROUND_Y + 8, facing: -1 },
    },
    actors: { mara: { x: 800, y: GROUND_Y + 2 } },
    hotspots: [
      spot('courtyardArch', 'Archway to Courtyard', 'exit', 18, 186, 116, 254, 178, GROUND_Y + 6, { x: 76, y: 320, r: 48 }, { exit: 'courtyard' }),
      spot('greatBell', 'Great Verdigris Bell', 'inspect', 540, 64, 200, 190, 640, GROUND_Y + 10, { x: 640, y: 150, r: 62 }),
      spot('brineTrough', 'Cooling Brine Trough', 'inspect', 424, 356, 208, 88, 524, GROUND_Y + 28, { x: 528, y: 396, r: 46 }),
      spot('mara', 'Mara', 'talk', 744, 226, 104, 236, 706, GROUND_Y + 18, { x: 800, y: 330, r: 44 }, { npc: 'mara' }),
      spot('benchDrawer', "Mara's Workbench Drawer", 'inspect', 862, 320, 190, 104, 940, GROUND_Y + 20, { x: 952, y: 388, r: 42 }),
      spot('resonator', 'Cracked Resonator Bell', 'inspect', 1022, 240, 142, 204, 1016, GROUND_Y + 18, { x: 1090, y: 336, r: 48 }),
      spot('stairUp', 'Stair to Observatory', 'exit', 1170, 168, 96, 296, 1156, GROUND_Y + 10, { x: 1218, y: 330, r: 50 }, { exit: 'observatory' }),
    ],
  },

  observatory: {
    id: 'observatory',
    title: 'Observatory Lens-Room',
    subtitle: 'The lens-room · dome open to cold starlight',
    floor: [terrace(120, 1150)],
    entry: { x: 1128, y: GROUND_Y + 10 },
    // he comes up the right-hand stair looking left across the dial, or down it from the gallery.
    entries: {
      foundry: { x: 1128, y: GROUND_Y + 10, facing: -1 },
      start: { x: 880, y: GROUND_Y + 12, facing: -1 },
    },
    actors: {},
    hotspots: [
      spot('stairDown', 'Stair to Foundry', 'exit', 1170, 168, 96, 296, 1144, GROUND_Y + 12, { x: 1218, y: 330, r: 50 }, { exit: 'foundry' }),
      spot('orrery', 'Tidal Orrery Pedestal', 'inspect', 182, 236, 212, 224, 292, GROUND_Y + 18, { x: 288, y: 318, r: 56 }),
      spot('astrolabe', 'Brass Astrolabe Dial', 'inspect', 478, 196, 264, 262, 612, GROUND_Y + 22, { x: 610, y: 316, r: 74 }),
      spot('starPedestal', 'Star-Glass Pedestal', 'inspect', 842, 290, 178, 168, 930, GROUND_Y + 22, { x: 932, y: 338, r: 44 }),
      spot('winch', 'Storm Shutter Winch', 'inspect', 1026, 166, 138, 290, 1000, GROUND_Y + 16, { x: 1100, y: 344, r: 46 }),
    ],
  },
};

export const getScene = (id) => SCENES[id] ?? SCENES.courtyard;

export const hotspotById = (scene, id) => scene.hotspots.find((spot) => spot.id === id) ?? null;

/**
 * Where Corin stands when he arrives in `sceneId` having come from `from`: each room names the
 * doorway and the way he should face, so he never walks in backwards.
 */
export function entryFor(sceneId, from) {
  const scene = getScene(sceneId);
  return scene.entries?.[from] ?? scene.entries?.start ?? { ...scene.entry, facing: 1 };
}

/** The topmost hotspot under a stage point: later entries paint over earlier ones. */
export function hotspotAt(scene, x, y) {
  for (let i = scene.hotspots.length - 1; i >= 0; i--) {
    const { rect } = scene.hotspots[i];
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return scene.hotspots[i];
  }
  return null;
}

/** The middle of a hotspot: the glow marker, and where a shot parks the pointer. */
export const hotspotCentre = (hotspot) => ({ x: hotspot.rect.x + hotspot.rect.w / 2, y: hotspot.rect.y + hotspot.rect.h / 2 });

/** The diegetic glint point of a hotspot: where a hover rim or shimmer should sit. */
export const hotspotFocal = (hotspot) => hotspot.focal ?? { ...hotspotCentre(hotspot), r: Math.min(hotspot.rect.w, hotspot.rect.h) * 0.32 };
