# HANDOFF.md: current state

A snapshot of where the project stands, for whoever picks it up next. Edit it in place to keep it true; it is not a change log (use `git log` and the PRs for history). Protocol: `AGENTS.md` section 0.

**Last updated:** 2026-12-25. Everything below is on `main` and in the preview Artifact unless it says otherwise.
Legend: ✅ confirmed (checked in the repo or by running it) · ❓ unverified / assumption.

## Goal: a beta
The user set this finish line so the project stops feeling endless: the 10 current animals, a park that looks finished, about five plants, and polish. The rest (more species, browsing, weather, attractions) comes after.

| Piece | State |
|---|---|
| 10 animals, all animations | ✅ done |
| 8 fences, all buildings, labs, people, feeder, log, crates, keeper's cart | ✅ done |
| 5 plants | ✅ done (looks only) |
| **Ground, paths and water** | **next: still flat color with specks** |
| Polish | after that |

## Next step: ground, paths and water
- What's there now: the ground loop at the top of `draw()` in `src/view/renderer.js`, flat fills with per-tile specks from `hash(x, y)`. Colors are `PARK_GROUND`, `PARK_WATER` and each entry in `BIOMES` (`src/sim/data.js`: none, grassland, temperate, wetland, desert, tropical, boreal, tundra, sea).
- To draw: park turf, a varied fill for each biome (ground isn't paintable, one fill per biome), the guest path, the staff path (now grey with a yellow edge line), and shallow and deep water with shores. Water is only drawn a tile at a time; nothing blends or animates yet.
- Must keep working: pen ground runs in under fences (`floorAt`, `QUARTERS`) and the sea walls draw the pen's water raised (`drawTank`); both use the biome's flat colors today.
- Way of working that has gone well: show about three options in a real game screenshot, recommend one, let the user pick, then build it.
- ❓ Moving water would be an animation, so it needs a GIF and a yes.

## The user's taste
- Buildings: modern naturalist architecture "with a dash of official park facility sterility". Nothing kooky or theme-park, no worn rubble, and draw the real thing (sea walls that looked like "nautical themed fences" were turned down).
- Plants drawn by rule in Python were turned down twice as "way too flat and realistic". PixelLab with our own art as the style reference (`tools/sprites/plants.py`), asked for chunky, rounded, playful shapes with real light and shadow, was the answer. Try it early for anything organic.
- PixelLab output has stray pixels; clean it before showing it (`clean()` in `plants.py`).

## Rules that bite
- Every animation goes to the user as a GIF and waits for a yes before it is committed, pushed or published. A stop hook asks for uncommitted work to be committed; this rule wins.
- Don't merge or publish without the user's say-so. Only a Claude Code session can update the Artifact (`CLAUDE.md` "Publish").
- **Never regenerate animal frames** in `art/source/` with PixelLab or `rigclips.py`: all ten species are hand-cleaned or cleaned pixel by pixel. The user's own edits come through the Pixel Editor artifact (https://claude.ai/artifact/EM2pt152SMWcat2DraeLHj; loop in `tools/pixeled/README.md`) and `tools/sprites/pixelpull.py`, then `strips.py` rebuilds. The strip builder drops repeated end frames, so edits to a dropped source frame (e.g. rest-7, rest-8) never reach the game. The editor's pack must be rebuilt (`pixelpack.py`) and republished after source frames change.
- `SAVE_VERSION` is 6. New save fields get a default in `migrate()`; bump the version when an old save needs converting.
- A building's footprint is `bldSize(def, b.rot)` / `bldTiles`, never `def.w` x `def.h`; who uses it from where is `frontTiles` (grid.js).
- Keep `art/buildings/kiosk-back.png` and `kiosk-side.png`: the game doesn't load them, but `buildings.py` builds the stands from them.

## Good to know
- Plants are building types with `plant` and `anywhere` (Landscaping > Plants). They block their tiles and fade while an animal, or the spot being built on, is behind them (`plantFade`). Prices are guesses the user hasn't commented on.
- Staff walk staff paths, guest paths and open grass at the same speed. ❓ Whether staff should prefer or move faster on paths isn't decided.
- Read `docs/architecture.md` for the system you're touching; it is long but kept current. Its "Not built yet" section lists what's missing.
- PixelLab works only inside Claude Code's cloud proxy. `tests/smoke.js` needs Playwright and Chromium, which aren't in `package.json` (`AGENTS.md` section 3).

## After the beta
- Plant tags, browsing, hiding and the Cover meter; more plants (about 15 in the plan) and species (`docs/plan.md` roster).
- Staff morale and break rooms, museum and rides, custodians, power plants, weather.
- Offered, not answered: animals showing through the sea walls' front window, small crates on the cart too, an animated drone, a sitting pose for benches.

## Branches
- ✅ No open PRs. `claude/lucid-dijkstra-v3c23f` is merged into `main`.
- ✅ `claude/gifted-meitner-bae3jt` (an alternate Cotylorhynchus walk) is dead per the user; don't revive it. Every other branch on the remote is merged and safe to ignore.

## Tests
- ✅ 2026-12-25, with the plants and the fade in: `tests/sim.test.js` 58/58, `tests/smoke.js` ok (4 days, about 180 guests, 0 escapes, 0 starving). No build step.
- No known bugs.
