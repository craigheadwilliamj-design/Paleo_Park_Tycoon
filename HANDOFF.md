# HANDOFF.md: current state

A snapshot of where the project stands, for whoever picks it up next. Edit it in place to keep it true; it is not a change log (use `git log` and the PRs for history). Protocol: `AGENTS.md` section 0.

**Last updated:** 2026-12-24 (animal sprites and animations only; the rest is from 2026-11-08), based on `main` = `738ba4e` (merge of PR #39), plus the approved bench perspective fix on `codex/bench-side-perspective`.
Legend: ✅ confirmed (checked in the repo or by running it) · ❓ unverified / assumption.

## Status
- ✅ Phase: between plan phases 3 (core systems) and 4 (content ramp). Core sim is in: grid and tools, fence-made exhibits with biomes, 8 fence types with tiers/wear/power/escapes, animals with needs/behavior/wellbeing/death, crates (crate, uncrate, move by keeper haul, sell), keepers/mechanics/guards on a job board, guests with stands/benches/bins/litter/rating, sandbox mode, all three labs (research tracks, Time Travel expeditions for genome, Genetics cloning), versioned saves.
- ✅ 10 species in `SPECIES`; all 10 have sprites and a full set of animations: Arthropleura, Dimetrodon, Cotylorhynchus, T. rex, Anomalocaris, Mosasaurus, Sacabambaspis, Dunkleosteus, Lystrosaurus, Tiktaalik. The roster in `docs/plan.md` is 100 species.
- ✅ All five guest amenities have user-approved sprites in `art/buildings/`: restroom, snack stand, gift stand, bench and trash bin. Other buildings and people remain placeholder art (blocks, flat colors).
- ✅ Not built yet: see `docs/architecture.md` "Not built yet" (plants/browsing, power plants, custodians, staff morale/break rooms, attractions and museum, Guests research track, vandalism, weather, mixed-pen predation, more animations, real art).

## Building fronts, turning and staff paths (PR #35)
- ✅ Buildings turn in quarter turns (`b.rot`, 0 south / 1 west / 2 north / 3 east) and are used only from their front: guests from a guest path in front, staff from a standable tile in front. Feeders and logs have `anySide`. Controls: R or right click (Shift for back) or the status bar's Turn button while placing (the ghost auto-faces a path until turned, its front tinted yellow), R or a right press while carrying with Move, or a tap or right click with Move turns it in place; right drag still pans elsewhere. `frontProblem` shows "No path at the front." / "Front is blocked." without refusing.
- ✅ Staff Path (`S_STAFF` = 4, Paths tray, $10/tile): staff walk it, guests never do, not a viewing spot. It gives staff no speed bonus: staff still walk open grass too, so it's guest separation and look only. ❓ The user may want staff to prefer or move faster on paths; not decided.
- ✅ `SAVE_VERSION` is 3: `migrate()` gives old buildings the turn that already faces a path (`autoRot`).
- ✅ Guest footprints: restroom, snack stand and gift stand are 2×2; bench is 2×1 (turn it to face a path running the other way: it's 1×2 then); trash bin is 1×1. Saves are version 4, which gives existing benches their second tile where it is free.
- ✅ All guest amenities have user-approved front/back/side views. East is a horizontal mirror of the west image. Kiosks now have separate colored rear and side views: blue restroom with privacy windows/vents, terracotta snack stand with exhaust, and plum gift stand with display windows. Front wall colors match; the restroom front is unchanged; the bench front/back art is unchanged, and its approved side view now shows the full seat length vertically from above, instead of a chair-like end profile. The bin is now a plain green trashcan: a front with an opening and one plain image reused for sides and back, as requested. Other buildings still use placeholders.

## Most recent state of `main`
Recent merges set the context for what's fresh and most likely to need follow-up (details in the PRs, not here):
- ✅ PR #39: blue restroom, terracotta snack stand and plum gift stand colors/details across all faces, including recolored snack/gift fronts.
- ✅ PR #38: approved guest back/side sprites, mirrored east views, and the simplified green bin with one plain image shared by sides and back.
- ✅ PR #37: labs use a stable tile anchor when turned, so full cycles and reverse turns no longer drift. Covered by a regression test including save/reload midway.
- ✅ PR #35: buildings turn and are used only from their front; Staff Path tool; save version 3 (details in the section above).
- ✅ PR #34: snack stand, gift stand, bench and trash bin sprites (approved), matching the restroom.
- ✅ PR #32: approved restroom sprite (`art/buildings/restroom.png`; buildings can now carry a `sprite` path).
- ✅ PR #31: T. rex walks at 2x (`speed: 2` in its `data.js` entry; per-species `speed` multiplier read in `animals.js`). Shipped without a GIF review at the user's say-so.
- ✅ PR #30: transport fixes. Deep-water hauls no longer retry forever; gate handoffs account for the animal and its tile (dangerous, swimmer, unwalkable); unloading rechecks movement, biome, exhibit and crate occupancy, and an invalid destination leaves a crate with the keeper and a reason in the bell. Covered by 3 regression tests.
- ✅ PR #28: crates sit on the map; sell animals; move animals with a crate ghost and keeper hauling.
- ✅ PR #27: destroy/sell crates with in-row confirm; sea animals only in sea exhibits; swimmers can't escape.
- ✅ PRs #24-#26: Sacabambaspis and Dunkleosteus added; Lystrosaurus and Tiktaalik sprites.

## In progress / outstanding
- T. rex walk nose cleanup was merged in PR #42. Approved follow-up on `codex/trex-walk-outline-pixel` fills the single missing dark outline pixel at the upper-right snout in all eight source frames, with matching east/west walk strips. Exactly one native pixel per frame changes from PR #42; all other pixels are preserved. User approved the corrected comparison GIF. Follow-up not merged or published. Validation: 52/52 simulation tests and browser smoke pass before and after (installed Chrome; unrelated favicon request suppressed by an external runner).
- Bench side perspective on `codex/bench-side-perspective`, prepared for review into `main`. Replaces only `art/buildings/bench-side.png`: a centered 10×30 drawing in a 32×32 transparent frame, with long north/south seat slats, a raised backrest along one edge and armrests at the ends, matching the user's reference. The existing renderer mirrors the west image for east. User approved the corrected view; front/back sprites, buildings, bin, footprint, simulation and saves are unchanged. All 51 simulation tests and the expanded browser smoke pass before and after. Park screenshots at zooms 2 and 4 and independent art review found no material issues. Smoke used installed Chrome with local-file interception; no test or dependency changes. Not merged or published.
- ✅ `claude/gifted-meitner-bae3jt` (an alternate Cotylorhynchus walk, never wired in) is dead per the user; don't revive it. If it still exists on the remote, it's waiting to be deleted.
- ✅ Many other `claude/*` and `ccr-*` branches exist on the remote; all are fully merged into `main` (stale, safe to ignore).
- ✅ The HANDOFF/AGENTS setup was merged in PR #29.


## Known issues
- ✅ No TODO/FIXME markers in `src/`, `tests/` or `tools/`.
- ✅ Environment gaps for non-Claude assistants: `tests/smoke.js` needs Playwright + Chromium, which aren't in `package.json`; PixelLab scripts (`tools/sprites/animate.py`, `skelwalk.py`) only authenticate inside Claude Code's cloud proxy. See `AGENTS.md` section 3.
- ✅ Hand-cleaning animal frames: the Pixel Editor artifact (https://claude.ai/artifact/EM2pt152SMWcat2DraeLHj) has a "Park frames" tab with every `art/source/<name>/<strip>-N.png` as one strip per animation (`js/v2pack.js`, built by `tools/sprites/pixelpack.py`; rebuild and republish the artifact after source frames change; the editor's source and the full loop are in `tools/pixeled/README.md`). Its Send (db collection `pixeled`) or a downloaded strip comes back through `tools/sprites/pixelpull.py <name> <strip> <file>`, which writes the numbered frames; then `strips.py` rebuilds. Hand-edited species: don't regenerate their source folder with PixelLab without asking. Dimetrodon is hand-cleaned (attack, eat, idle, rest, walk; lie and stand were fine as they were) and published; its source folder is hand-edited. A second pass on 2026-12-24 (on `claude/lucid-dijkstra-v3c23f`, approved from a GIF, not merged or published) fixed leftovers by exact pixel edits: idle frame 2's tail, sail outline nicks, the lie's sail top and tail tip, and the sleep's eye, which now stays shut. The Cotylorhynchus (all six strips: walk, idle, lie, rest, eat, attack; in rest the head and legs are locked to frame 0 and frames 3-5 are the same pose, a held breath; in eat, frames 9-12 mirror 7-4), and the T. rex eat (jaw and snout outline restored, mouth filled with the attack's dark red, back bump removed) were cleaned by exact pixel edits in the source frames and approved from GIFs on 2026-12-24, on `claude/lucid-dijkstra-v3c23f`, not merged or published; don't regenerate those frames. On the same branch, also approved from GIFs and not merged or published: the new Arthropleura (all strips), the Mosasaurus's PixelLab eat and attack, the Tiktaalik's PixelLab eat, lie and rest for the Dunkleosteus and Sacabambaspis, and exact pixel cleanups of the T. rex idle, lie, rest and attack, the Lystrosaurus, Anomalocaris, Sacabambaspis, Dunkleosteus, Mosasaurus and Tiktaalik (every strip that needed it). Don't regenerate any of these with PixelLab or `rigclips.py`: it would undo the cleanup. The strip builder drops repeated end frames, so edits to a dropped source frame (e.g. rest-7, rest-8) never reach the game.
- ✅ The published Artifact can only be updated from a Claude Code session (`CLAUDE.md` "Publish").
- ✅ 2026-12-24: everything through `74940d6` (all 10 animals animated and cleaned) is merged into `main` and published to the preview Artifact (every one of its 187 files matches the repo). This overrides older "not merged or published" notes in this file.
- ✅ 2026-12-24: all 8 fences have art, approved by the user, merged into `main` and published at `54a3ece`: clipped hedge, sharpened stakes (palisade), steel-framed glass, mossy boulders (stone), plain concrete slabs, steel posts with bare wires (electric, with a power-off sheet, `spriteOff`), and the aquarium hall for both sea walls (a raised tank with a window along the front, `drawTank`). Each has gates, chutes, worn and damaged versions (`tools/sprites/fences.py`, `art/fences/`). Offered, not answered: animals showing through the sea walls' front window.
- ✅ 2026-12-24: people art and building sizes, approved by the user, merged into `main` and published. People: the natural style (slim, dark outline), 40 guests, keeper (with and without a feed pail), mechanic and guard, 8-frame walk (`tools/sprites/people.py`, `art/people/`). Buildings: stands and food shed 4 x 4, labs 7 x 5, entrance 5 x 2, taller restroom doors, `SAVE_VERSION` 5 with a conversion for old saves (`growBuildings`). Still placeholder blocks: labs, feeder, log, crates. No sitting pose for the bench yet.
- ✅ 2026-12-25: entrance gate, food shed, snack stand, gift stand and restroom (`tools/sprites/buildings.py`), approved by the user, merged into `main` and published. New hires walk in through the gate and wait clear of it (`walkIn`, staff.js).
- ✅ 2026-12-25: trash bin and the three labs (`tools/sprites/labs.py`: Research greenhouse, Time Travel control center, Genetics clean lab, all sides), approved by the user, merged into `main` and published. The user wants modern naturalist architecture with a dash of official facility sterility, nothing kooky.
- ✅ 2026-12-25: feeder (shows its food and how full it is), two-tile enrichment log (save version 6, `growLogs`), crates and swimmers' tanks, approved by the user, merged into `main` and published.
- ✅ 2026-12-25: keepers push medium and bigger crates on a cart (`drawHaul`, renderer.js; `cart()`, buildings.py; staff.png row 4), GIF approved by the user, merged into `main` and published.
- In progress: five plants for the beta. The user turned down plants drawn by rule ("way too flat and realistic") and asked for PixelLab: chunky, rounded, playful, with real light and shadow. Three candidates each of horsetails, cycad, tree fern, monkey puzzle and scale tree are in `art/source/plants/` (`tools/sprites/plants.py`), shown to the user, awaiting a pick; drop the ones not picked. Not in the game yet: no planting tool, tags, browsing or Cover meter. After that: ground, paths and water.

## Next steps (as documented)
No prioritized task list is written down. What the docs point to:
- Phase 4 content ramp: more species from the roster in `docs/plan.md` (rigged in v1 first: the first 23 except Arthropleura, plus Estemmenosuchus and Dunkleosteus), each a `data.js` entry plus sprites.
- Plants (about 15 iconic ones, tagged), which unlock browsing and the Cover habitat meter.
- Systems still marked "coming back" in `docs/plan.md`: staff morale and break rooms, attractions (museum + flat rides), custodians, power plants.
- ❓ The user decides priorities; confirm before starting anything large.

## Build and test status
- ✅ 2026-11-08 at `0feade2`: `npm test` passes: `tests/sim.test.js` 50/50, smoke `ok` (now also checks turning by tap, R, Shift+R, right click, a right press while carrying and the Turn button, that right drag still pans, and painting a staff path).
- ✅ 2026-11-08 at `b76ed7f`: `npm test` passes: `tests/sim.test.js` 45/45, smoke test `ok` (day 4, ~180 guests (varies run to run: the page seeds new parks from `Date.now()`), 0 escapes, 0 starving). Run in Claude Code's cloud container (Node 22, preinstalled Playwright/Chromium).
- No build step; nothing to compile.

## Before you modify code
- Read `docs/architecture.md` for the system you're touching; it's long but accurate and kept current.
- Add new save fields with defaults in `migrate()`; `SAVE_VERSION` is 3.
- A building's footprint is `bldSize(def, b.rot)` / `bldTiles`, never `def.w` x `def.h`; who uses it from where is `frontTiles` (grid.js).
- Animations need the user's yes on GIFs before they're committed.
- Don't merge or publish without the user's say-so.
