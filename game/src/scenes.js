// scenes.js — the three painted rooms of Kestrel Quay as data: walkable floor polygons, where
// Corin enters and each character stands, and the geometry, label and kind of every hotspot.
// A hotspot ends at or above 466, so the dialogue box (from 486) never covers one; only the
// drain grate sits low, out to the right of it.

import { FLOOR_TOP, GROUND_Y } from './config.js';

const terrace = (left, right) => [
  { x: left, y: FLOOR_TOP },
  { x: right, y: FLOOR_TOP },
  { x: right + 30, y: GROUND_Y + 34 },
  { x: left + 4, y: GROUND_Y + 34 },
];

export const SCENES = {
  courtyard: {
    id: 'courtyard',
    title: 'Tide-Gate Courtyard',
    subtitle: 'Kestrel Quay · dusk, twenty minutes to the spring tide',
    floor: [terrace(36, 1244)],
    entry: { x: 700, y: GROUND_Y + 2 },
    actors: { ivo: { x: 1156, y: GROUND_Y + 2 } },
    hotspots: [
      { id: 'gateWheel', label: 'Sunken Gate Wheel', kind: 'inspect', rect: { x: 92, y: 236, w: 218, h: 200 }, approach: { x: 300, y: GROUND_Y + 14 } },
      { id: 'tideLedger', label: 'Harbor Tide Ledger', kind: 'inspect', rect: { x: 390, y: 286, w: 186, h: 160 }, approach: { x: 470, y: GROUND_Y + 16 } },
      { id: 'foundryArch', label: 'Archway to Foundry', kind: 'exit', exit: 'foundry', rect: { x: 604, y: 224, w: 190, h: 224 }, approach: { x: 700, y: GROUND_Y + 6 } },
      { id: 'drainGrate', label: 'Iron Drain Grate', kind: 'inspect', rect: { x: 920, y: 500, w: 180, h: 120 }, approach: { x: 1006, y: GROUND_Y + 30 } },
      { id: 'ivo', label: 'Brother Ivo', kind: 'talk', npc: 'ivo', rect: { x: 1102, y: 220, w: 158, h: 242 }, approach: { x: 1054, y: GROUND_Y + 16 } },
    ],
  },

  foundry: {
    id: 'foundry',
    title: 'Verdigris Bell-Foundry',
    subtitle: 'The casting hall · furnace still banked',
    floor: [terrace(66, 1216)],
    entry: { x: 214, y: GROUND_Y + 4 },
    actors: { mara: { x: 796, y: GROUND_Y + 2 } },
    hotspots: [
      { id: 'courtyardArch', label: 'Archway to Courtyard', kind: 'exit', exit: 'courtyard', rect: { x: 20, y: 190, w: 112, h: 250 }, approach: { x: 176, y: GROUND_Y + 6 } },
      { id: 'greatBell', label: 'Great Verdigris Bell', kind: 'inspect', rect: { x: 548, y: 76, w: 184, h: 174 }, approach: { x: 646, y: GROUND_Y + 10 } },
      { id: 'brineTrough', label: 'Cooling Brine Trough', kind: 'inspect', rect: { x: 428, y: 366, w: 200, h: 80 }, approach: { x: 524, y: GROUND_Y + 28 } },
      { id: 'mara', label: 'Mara', kind: 'talk', npc: 'mara', rect: { x: 744, y: 232, w: 96, h: 230 }, approach: { x: 706, y: GROUND_Y + 20 } },
      { id: 'benchDrawer', label: "Mara's Workbench Drawer", kind: 'inspect', rect: { x: 866, y: 348, w: 150, h: 96 }, approach: { x: 940, y: GROUND_Y + 20 } },
      { id: 'resonator', label: 'Cracked Resonator Bell', kind: 'inspect', rect: { x: 1028, y: 252, w: 132, h: 196 }, approach: { x: 1020, y: GROUND_Y + 18 } },
      { id: 'stairUp', label: 'Stair to Observatory', kind: 'exit', exit: 'observatory', rect: { x: 1174, y: 174, w: 92, h: 292 }, approach: { x: 1158, y: GROUND_Y + 10 } },
    ],
  },

  observatory: {
    id: 'observatory',
    title: 'Observatory Lens-Room',
    subtitle: 'The lens-room · dome open to cold starlight',
    floor: [terrace(120, 1150)],
    entry: { x: 1120, y: GROUND_Y + 10 },
    actors: {},
    hotspots: [
      { id: 'stairDown', label: 'Stair to Foundry', kind: 'exit', exit: 'foundry', rect: { x: 1174, y: 174, w: 92, h: 292 }, approach: { x: 1146, y: GROUND_Y + 12 } },
      { id: 'orrery', label: 'Tidal Orrery Pedestal', kind: 'inspect', rect: { x: 188, y: 240, w: 200, h: 218 }, approach: { x: 288, y: GROUND_Y + 20 } },
      { id: 'astrolabe', label: 'Brass Astrolabe Dial', kind: 'inspect', rect: { x: 484, y: 204, w: 252, h: 252 }, approach: { x: 610, y: GROUND_Y + 22 } },
      { id: 'starPedestal', label: 'Star-Glass Pedestal', kind: 'inspect', rect: { x: 846, y: 306, w: 170, h: 152 }, approach: { x: 930, y: GROUND_Y + 22 } },
      { id: 'winch', label: 'Storm Shutter Winch', kind: 'inspect', rect: { x: 1030, y: 172, w: 132, h: 286 }, approach: { x: 1000, y: GROUND_Y + 16 } },
    ],
  },
};

export const getScene = (id) => SCENES[id] ?? SCENES.courtyard;

export const hotspotById = (scene, id) => scene.hotspots.find((spot) => spot.id === id) ?? null;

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
