# The Verdigris Bell

[![best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/an2604789-jpg/verdigris-bell/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/an2604789-jpg/verdigris-bell/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-2000)

A point-and-click mystery in three painted rooms, written as plain static files and drawn entirely
on one canvas: no library, no build step, no network request, no external font or asset.

**Dusk, Kestrel Quay.** A flooded coastal abbey town, twenty minutes from the midnight spring tide,
and the great Verdigris Tide-Bell has seized. The harbour ships are locked behind storm-gates that
only the bell's own note will lift. You are Investigator **Corin**, in a waxed storm coat and a
wide-brimmed hat, with a lantern and an evening that will not wait.

## Play it

```bash
node serve.ts            # then open http://127.0.0.1:8080
```

| | |
| --- | --- |
| Walk | click the flagstones, or the thing you want to reach |
| Look | click a thing with empty hands — the room itself is the only marker |
| Use | click an item in the satchel, then click the thing |
| Combine | press **Combine** (or `C`), then click a second item — an ordinary click just changes what is in hand |
| Talk | click a person — they remember what you have already done |
| Peek | `Space` glints everything in the room that can be used; `Tab` / `Shift+Tab` cycles them; `Enter` acts |
| Keys | `1`–`6` take an item · right-click inspects · `J` journal · `M` sound · `?` help · `Esc` puts things down |

## What is in it

Three interconnected rooms — the **Tide-Gate Courtyard**, the **Verdigris Bell-Foundry** and the
**Observatory Lens-Room** — each painted from layered paths in `game/src/art-painter.js`, with
characters drawn in `game/src/art-characters.js`.

- **World-state reactivity.** The rooms are repainted from the run's own flags: the gate wheel is
  crusted with salt until brine frees it, the storm-gate lifts, the drain grate swings open, the
  foundry shutter rises, Mara's drawer is closed, open or splintered, the astrolabe needle turns,
  and the prism leaves its cradle. Nothing is a separate illustration.
- **Bespoke half-body portraits.** Every speaker has a close-range painted portrait in an etched
  brass oval — never a scaled-up sprite — and the face answers the story: Ivo lifts his brow if
  you read the ledger first, Mara is stern over a forced drawer and warm over a returned loupe.
- **The Brass Astrolabe Dial.** A close-up instrument you work by hand: drag the tide ring to
  `00:04`, slide the harmonic needle to `174 Hz`, brace the rubbing, set the star-glass and lock
  the alignment. It answers with detent clicks and the pitch it lands on.
- **Synthesised sound, including ambience.** Every effect is Web Audio, and each room has its own
  continuous bed — harbour surf, furnace rumble, dome air — silent until the first gesture and
  whenever muted.

The puzzle chain is read from the story, never from trying everything on everything:

1. Hesper's **harbor tide ledger** says the gate lifts for a note, not a wheel.
2. Brother Ivo's **salt-brine** eats the rust on the **iron drain grate** and on the gate wheel's
   trunnions, and Mara's **brass loupe** comes out of the silt under the grate.
3. **Mara** will trade the founder's fork and the tide-chart rubbing for her loupe — or you can
   force her bench drawer and she will remember that instead.
4. A **quenched fork** struck on the **cracked resonator bell** names the pitch: one hundred and
   seventy-four, the drowned quarter's note.
5. Ivo hands over Hesper's **gate key** once he has heard that note; the **astrolabe** is aligned
   by hand in its close-up, with the rubbing braced and the needle on the bell's pitch; the
   **star-glass prism** lays a beam along the **storm shutter's** track; the winch turns; and the
   great bell answers at the drowned quarter.

Both NPCs keep a memory ledger (`game/src/state.js`): Ivo knows whether you read the ledger before
you asked him anything, and Mara knows whether you gave her loupe back or splintered her drawer.
Their dialogue branches, and the ending plaque reports what each of them remembers.

## The source, one job per file

| file | what it does |
| --- | --- |
| `game/src/config.js` | layout boxes, palette, timings, the six item definitions |
| `game/src/state.js` | the run state and the pure updates applied to it (flags, satchel, memory) |
| `game/src/scenes.js` | three rooms: walkable floors, per-doorway entries, hotspot geometry and glints |
| `game/src/dialogue.js` | branching conversations for Ivo and Mara, and Corin thinking aloud |
| `game/src/puzzles.js` | hotspots, item use, combinations, the astrolabe close-up, the ending, the hint |
| `game/src/pathing.js` | floor polygons, walk clamping, the snap on a second click |
| `game/src/art-painter.js` | the painted rooms, their world-state overlays, ambience and the finale harbour |
| `game/src/art-characters.js` | Corin, Ivo, Mara, the half-body portraits, the item icons |
| `game/src/ui-hud.js` | top bar, hover rim and cursor, dialogue card, satchel, astrolabe modal, overlays |
| `game/src/audio.js` | every sound and every room's ambience, synthesised with the Web Audio API |
| `game/src/shots.js` | the deterministic `?shot=` stagings used for the screenshots |
| `game/src/main.js` | canvas, input, the fixed-step loop, `__shotReady` |

`main.ts` copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's
vendored `buildDossier`; `shots.json` records the four screenshot stagings.

## Screenshots

`?shot=courtyard|foundry|observatory|finale` stages the game at a real moment of the story, ready
to capture at 1280×800; `screenshots/` holds the four renders of this code taken that way.

## Licence

MIT — see `LICENSE`.
